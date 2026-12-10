#!/usr/bin/env python3
"""Portfolio Compass — optional local quote service (stateless, zero pip deps).

Ported from the investment platform server.py market-data logic: Yahoo Finance
v8 chart quotes, USD/TWD + JPY/TWD FX (JPY via USD/TWD / JPY=X cross-rate),
and symbol resolution. Strictly stateless: performs no disk I/O and never
persists anything; the browser localStorage ledger remains the sole owner.

Endpoints
  GET  /api/health
  POST /api/portfolio/quotes   body: {"instruments": [{"market": .., "symbol": ..}]}
  GET  /api/portfolio/resolve?symbol=2330&market=AUTO

Run:  python scripts/quote_server.py [--host ::] [--port 4173]
"""
from __future__ import annotations

import argparse
import contextlib
import importlib.util
import json
import math
import os
import re
import socket
import threading
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

VALID_PORTFOLIO_MARKETS = ("TW", "TWO", "US", "JP")
PORTFOLIO_MARKET_CURRENCY = {"TW": "TWD", "TWO": "TWD", "US": "USD", "JP": "JPY"}

CACHE_TTL = 60.0
UPSTREAM_TIMEOUT = 10.0
MAX_POST_BODY_BYTES = 128 * 1024
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/124.0 Safari/537.36"
)
YAHOO_HOSTS = ("https://query1.finance.yahoo.com", "https://query2.finance.yahoo.com")

# Internal display symbol -> Yahoo symbol
SYMBOL_MAP: dict[str, str] = {
    "TXF": "^TWII",
    "TAIEX": "^TWII",
    "TWII": "^TWII",
    "SOX": "^SOX",
    "SPX": "^GSPC",
    "GSPC": "^GSPC",
    "NDX": "^NDX",
    "DJI": "^DJI",
    "USD/TWD": "TWD=X",
    "USDTWD": "TWD=X",
    "US10Y": "^TNX",
    "TNX": "^TNX",
    "VIX": "^VIX",
    "DXY": "DX-Y.NYB",
    "KOSPI": "^KS11",
    "KS11": "^KS11",
    "WTI": "CL=F",
    "OIL": "CL=F",
    "CL": "CL=F",
    "GOLD": "GC=F",
    "XAU": "GC=F",
    "GC": "GC=F",
    "BTC": "BTC-USD",
    "BITCOIN": "BTC-USD",
    "N225": "^N225",
    "NK225": "^N225",
    "NIKKEI": "^N225",
    "NIKKEI225": "^N225",
}
SYMBOL_RE = re.compile(r"^[A-Za-z0-9^=.\-/:]{1,20}$")


def _is_finite_num(v: object) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def _is_valid_iso_date(s: object) -> bool:
    if not isinstance(s, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", s):
        return False
    try:
        datetime.strptime(s, "%Y-%m-%d")
        return True
    except ValueError:
        return False


def _normalize_raw_symbol(symbol: str) -> str:
    s = unicodedata.normalize("NFKC", symbol).strip().upper()
    s = re.sub(r"\s*:\s*", ":", s)
    m = re.fullmatch(r"(?:TYO|TSE|JP|JPX):([0-9A-Z]{4})", s)
    if m:
        return f"{m.group(1)}.T"
    m = re.fullmatch(r"(?:TW|TWSE|TPE):(\d{4,6}[A-Z]?)", s)
    if m:
        return f"{m.group(1)}.TW"
    m = re.fullmatch(r"(?:TWO|TPEX|OTC):(\d{4,6}[A-Z]?)", s)
    if m:
        return f"{m.group(1)}.TWO"
    m = re.fullmatch(r"([0-9A-Z]{4})\.(?:JP|TYO|TSE|JPX)", s)
    if m:
        return f"{m.group(1)}.T"
    if re.fullmatch(r"\d(?=[0-9A-Z]*[A-Z])[0-9A-Z]{3}", s):
        return f"{s}.T"
    return s


def to_yahoo(symbol: str) -> str:
    s = _normalize_raw_symbol(symbol)
    if s in SYMBOL_MAP:
        return SYMBOL_MAP[s]
    if re.fullmatch(r"\d{4,6}[A-Z]?", s):  # Taiwan numeric code, e.g. 2330 / 00878 / 00632R
        return s + ".TW"
    return s


_resolved: dict[str, str] = {}


def resolve_yahoo(symbol: str) -> str:
    """Map to a Yahoo symbol; bare 4-digit codes probe .TW -> .TWO -> .T (TSE)."""
    norm = _normalize_raw_symbol(symbol)
    if norm in SYMBOL_MAP:
        return SYMBOL_MAP[norm]
    if re.fullmatch(r"\d{4}", norm):
        cache_key = norm
        candidates = [f"{norm}.TW", f"{norm}.TWO", f"{norm}.T"]
    elif re.fullmatch(r"\d{4,6}[A-Z]?", norm):
        cache_key = norm
        candidates = [f"{norm}.TW", f"{norm}.TWO"]
    elif norm.endswith(".TW"):
        cache_key = norm
        candidates = [norm, norm[:-3] + ".TWO"]
    else:
        return norm

    if cache_key in _resolved:
        return _resolved[cache_key]
    last: UpstreamError | None = None
    for cand in candidates:
        try:
            if parse_bars(fetch_yahoo_chart(cand, "1d", "5d")):
                _resolved[cache_key] = cand
                return cand
            last = UpstreamError(404, f"no data for {cand}")
        except UpstreamError as e:
            if e.status != 404:
                raise
            last = e
    raise UpstreamError(404, f"unknown symbol {symbol} (tried {', '.join(candidates)})") from last


# ---------------------------------------------------------------- cache / fetch
_cache: dict[str, tuple[float, object]] = {}
_cache_lock = threading.Lock()
_CACHE = _cache
_CACHE_LOCK = _cache_lock


class UpstreamError(Exception):
    """Upstream failure carrying an HTTP status.

    Accepts the source order UpstreamError(status, message) and, for
    convenience, UpstreamError(message, status) with an int second arg.
    """

    def __init__(self, status, message=None):
        if isinstance(status, str) and isinstance(message, int):
            status, message = message, status
        elif message is None:
            message = str(status)
            status = 502
        super().__init__(message)
        self.status = int(status)


def _http_text(url: str, extra_headers: dict[str, str] | None = None, timeout: float = UPSTREAM_TIMEOUT) -> str:
    headers = {"User-Agent": USER_AGENT, "Accept": "*/*"}
    if extra_headers:
        headers.update(extra_headers)
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def _http_json(url: str, extra_headers: dict[str, str] | None = None, timeout: float = UPSTREAM_TIMEOUT) -> dict:
    headers = {"Accept": "application/json"}
    if extra_headers:
        headers.update(extra_headers)
    return json.loads(_http_text(url, extra_headers=headers, timeout=timeout))


def _cached(key: str, ttl: float, loader):
    now = time.monotonic()
    with _cache_lock:
        hit = _cache.get(key)
        if hit and now - hit[0] < ttl:
            return hit[1]
    val = loader()
    with _cache_lock:
        _cache[key] = (time.monotonic(), val)
    return val


def fetch_yahoo_chart(ysym: str, interval: str, rng: str) -> dict:
    key = f"{ysym}|{interval}|{rng}"
    now = time.monotonic()
    with _cache_lock:
        hit = _cache.get(key)
        if hit and now - hit[0] < CACHE_TTL:
            return hit[1]  # type: ignore[return-value]

    q = urllib.parse.urlencode({"interval": interval, "range": rng, "includePrePost": "false", "events": "div,split"})
    path = f"/v8/finance/chart/{urllib.parse.quote(ysym, safe='')}?{q}"
    last_err: Exception | None = None
    for host in YAHOO_HOSTS:
        try:
            data = _http_json(host + path)
            break
        except urllib.error.HTTPError as e:
            if e.code == 404:
                raise UpstreamError(404, f"unknown symbol {ysym}") from e
            if e.code == 429:
                raise UpstreamError(429, f"rate limited by upstream for {ysym}") from e
            last_err = e
        except Exception as e:  # network / timeout / json
            last_err = e
    else:
        raise UpstreamError(502, f"upstream fetch failed for {ysym}: {last_err}")

    chart = data.get("chart") or {}
    if chart.get("error"):
        err = chart["error"]
        code = 404 if (err.get("code") or "").lower() == "not found" else 502
        raise UpstreamError(code, f"{ysym}: {err.get('description') or err.get('code')}")
    result = (chart.get("result") or [None])[0]
    if not result:
        raise UpstreamError(404, f"no data for {ysym}")

    with _cache_lock:
        _cache[key] = (time.monotonic(), result)
    return result


# ---------------------------------------------------------------- normalisation
def _round(v, nd=4):
    return None if v is None else round(float(v), nd)


def parse_bars(result: dict) -> list[dict]:
    meta = result.get("meta") or {}
    tz = timezone(timedelta(seconds=int(meta.get("gmtoffset") or 0)))
    ts = result.get("timestamp") or []
    quote = ((result.get("indicators") or {}).get("quote") or [{}])[0]
    o, h, l, c, v = (quote.get(k) or [] for k in ("open", "high", "low", "close", "volume"))

    def ok(x) -> bool:
        return isinstance(x, (int, float)) and math.isfinite(x) and x > 0

    by_date: dict[str, dict] = {}
    for i, t in enumerate(ts):
        if t is None:
            continue
        op, hi, lo, cl = (arr[i] if i < len(arr) else None for arr in (o, h, l, c))
        if not (ok(op) and ok(hi) and ok(lo) and ok(cl)):
            continue  # drop null / NaN / zero bars entirely
        vol = v[i] if i < len(v) else None
        date = datetime.fromtimestamp(t, tz).strftime("%Y-%m-%d")
        by_date[date] = {  # later duplicate (live bar) wins
            "date": date,
            "time": int(t),
            "open": _round(op),
            "high": _round(max(hi, op, cl)),
            "low": _round(min(lo, op, cl)),
            "close": _round(cl),
            "volume": int(vol) if isinstance(vol, (int, float)) and math.isfinite(vol) and vol > 0 else 0,
        }
    bars = [by_date[d] for d in sorted(by_date)]
    # Yahoo appends a trailing "live" bar (stamped with regularMarketTime) to weekly/monthly
    # series; fold it into the period it belongs to so there is exactly one bar per period.
    interval = meta.get("dataGranularity")
    if interval in ("1wk", "1mo") and len(bars) >= 2:
        prev, last = bars[-2], bars[-1]
        same = (
            last["time"] - prev["time"] < 7 * 86400
            if interval == "1wk"
            else last["date"][:7] == prev["date"][:7]
        )
        if same:
            prev["close"] = last["close"]
            prev["high"] = max(prev["high"], last["high"])
            prev["low"] = min(prev["low"], last["low"])
            prev["volume"] = max(prev["volume"], last["volume"])
            bars.pop()
    return bars


def build_quote(symbol: str) -> dict:
    """Spot / prevClose / change derived from recent DAILY bars (correct for any chart interval)."""
    ysym = resolve_yahoo(symbol)
    result = fetch_yahoo_chart(ysym, "1d", "5d")
    meta = result.get("meta") or {}
    bars = parse_bars(result)
    tzoff = int(meta.get("gmtoffset") or 0)
    tz = timezone(timedelta(seconds=tzoff))
    spot = meta.get("regularMarketPrice")
    mtime = meta.get("regularMarketTime")
    if spot is None and bars:
        spot = bars[-1]["close"]
    if mtime is None and bars:
        mtime = bars[-1]["time"]
    mdate = datetime.fromtimestamp(mtime, tz).strftime("%Y-%m-%d") if mtime else None

    prev = None
    if bars:
        if bars[-1]["date"] == mdate and len(bars) >= 2:
            prev = bars[-2]["close"]
        elif bars[-1]["date"] != mdate:
            prev = bars[-1]["close"]
    if prev is None:
        prev = meta.get("previousClose") or meta.get("chartPreviousClose")

    chg = (spot - prev) if (spot is not None and prev) else None
    updated = datetime.fromtimestamp(mtime, tz) if mtime else None
    return {
        "symbol": symbol,
        "yahooSymbol": ysym,
        "name": meta.get("shortName") or meta.get("longName") or ysym,
        "exchange": meta.get("fullExchangeName") or meta.get("exchangeName"),
        "currency": meta.get("currency"),
        "spot": _round(spot),
        "prevClose": _round(prev),
        "chg": _round(chg),
        "chgPct": _round(chg / prev * 100, 4) if chg is not None else None,
        "dayHigh": _round(meta.get("regularMarketDayHigh")),
        "dayLow": _round(meta.get("regularMarketDayLow")),
        "volume": meta.get("regularMarketVolume"),
        "regularMarketTime": mtime,
        "updatedAt": updated.isoformat() if updated else None,
        "updatedAtLocal": updated.strftime("%m-%d %H:%M") if updated else None,
        "exchangeTimezone": meta.get("exchangeTimezoneName"),
        "gmtoffset": tzoff,
        "marketState": "REGULAR" if mtime and time.time() - mtime < 15 * 60 else "CLOSED",
        "source": "live",
    }


# ---------------------------------------------------------------- optional yfinance fallback
def _is_yfinance_available() -> bool:
    return importlib.util.find_spec("yfinance") is not None


def _fetch_yfinance_spot(ysym: str) -> tuple[float, str, str | None] | None:
    """Lazily import optional yfinance; return (price, asOfTaipei, name) or None.

    Only called when the stdlib Yahoo Finance v8 path fails with a non-429
    error or yields no valid spot. Never invoked on HTTP 429.
    """
    try:
        import yfinance as yf  # type: ignore[import-not-found]
    except ImportError:
        return None
    try:
        ticker = yf.Ticker(ysym)
        price: float | None = None
        name: str | None = None
        as_of: str | None = None
        try:
            fast_info = getattr(ticker, "fast_info", None) or {}
            last_price = fast_info.get("lastPrice") if hasattr(fast_info, "get") else None
            if _is_finite_num(last_price) and float(last_price) > 0:
                price = float(last_price)
            name = fast_info.get("shortName") if hasattr(fast_info, "get") else None
        except Exception:
            pass
        try:
            hist = ticker.history(period="5d")
            if hist is not None and len(hist) > 0:
                close_series = hist["Close"]
                last_close = float(close_series.iloc[-1])
                if _is_finite_num(last_close) and last_close > 0:
                    price = last_close
                idx = hist.index[-1]
                try:
                    stamp = idx.to_pydatetime()  # pandas Timestamp
                except Exception:
                    stamp = idx
                if isinstance(stamp, datetime):
                    as_of = stamp.astimezone(timezone(timedelta(hours=8))).strftime("%Y-%m-%d")
        except Exception:
            pass
        if price is None or not _is_finite_num(price) or price <= 0:
            return None
        if not as_of:
            as_of = datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d")
        return (float(price), as_of, name if isinstance(name, str) and name else None)
    except Exception:
        return None


# ---------------------------------------------------------------- portfolio quotes / resolve
def _portfolio_candidate_yahoos(market: str, symbol: str) -> list[str]:
    sym = unicodedata.normalize("NFKC", symbol).strip().upper()
    base = re.sub(r"\.(TW|TWO|T)$", "", sym)
    if market == "TW":
        return [f"{base}.TW", f"{base}.TWO"]
    if market == "TWO":
        return [f"{base}.TWO", f"{base}.TW"]
    if market == "JP":
        return [f"{base}.T"]
    cands = [base]
    if "." in base and not base.endswith(".US"):
        cands.append(base.replace(".", "-"))
    return cands


def _extract_yahoo_spot_and_date(result: dict) -> tuple[float, str]:
    meta = result.get("meta") or {}
    bars = parse_bars(result)
    spot = meta.get("regularMarketPrice")
    if not _is_finite_num(spot) or spot <= 0:
        spot = bars[-1]["close"] if bars else None
    if not _is_finite_num(spot) or spot <= 0:
        raise UpstreamError(502, "missing positive quote price")

    mtime = meta.get("regularMarketTime")
    tz_tw = timezone(timedelta(hours=8))
    if isinstance(mtime, (int, float)) and mtime > 0:
        as_of = datetime.fromtimestamp(mtime, tz_tw).strftime("%Y-%m-%d")
    elif bars:
        as_of = bars[-1]["date"]
    else:
        as_of = datetime.now(tz_tw).strftime("%Y-%m-%d")
    return float(spot), as_of


def _quote_as_of_taipei(q: dict) -> str:
    tz_tw = timezone(timedelta(hours=8))
    mtime = q.get("regularMarketTime")
    if isinstance(mtime, (int, float)) and mtime > 0:
        return datetime.fromtimestamp(mtime, tz_tw).strftime("%Y-%m-%d")
    updated_at = q.get("updatedAt")
    if isinstance(updated_at, str) and len(updated_at) >= 10 and _is_valid_iso_date(updated_at[:10]):
        return updated_at[:10]
    return datetime.now(tz_tw).strftime("%Y-%m-%d")


def _fetch_portfolio_instrument_quote(market: str, sym: str) -> dict:
    last_err: Exception | None = None
    candidates = _portfolio_candidate_yahoos(market, sym)
    for cand in candidates:
        try:
            q = build_quote(cand)
            spot = q.get("spot")
            if _is_finite_num(spot) and float(spot) > 0:
                return {
                    "market": market,
                    "symbol": sym,
                    "currency": PORTFOLIO_MARKET_CURRENCY[market],
                    "price": round(float(spot), 4),
                    "asOf": _quote_as_of_taipei(q),
                    "source": "K棒即時報價 (Yahoo)",
                    "name": q.get("name") or sym,
                    "yahooSymbol": q.get("yahooSymbol") or cand,
                }
        except UpstreamError as exc:
            if exc.status == 429:
                raise
            last_err = exc
        except Exception as exc:
            last_err = exc

        # 5d 查無資料時（例如連假期間）改以 1mo 備援
        try:
            res = fetch_yahoo_chart(cand, "1d", "1mo")
            price, as_of = _extract_yahoo_spot_and_date(res)
            meta = res.get("meta") or {}
            return {
                "market": market,
                "symbol": sym,
                "currency": PORTFOLIO_MARKET_CURRENCY[market],
                "price": round(price, 4),
                "asOf": as_of,
                "source": "K棒即時報價 (Yahoo)",
                "name": meta.get("shortName") or meta.get("longName") or sym,
                "yahooSymbol": cand,
            }
        except UpstreamError as exc:
            if exc.status == 429:
                raise
            last_err = exc
        except Exception as exc:
            last_err = exc

    # Optional yfinance fallback: only reached on non-429 failures / no spot.
    for cand in candidates:
        spot_info = _fetch_yfinance_spot(cand)
        if spot_info is not None:
            price, as_of, name = spot_info
            return {
                "market": market,
                "symbol": sym,
                "currency": PORTFOLIO_MARKET_CURRENCY[market],
                "price": round(float(price), 4),
                "asOf": as_of,
                "source": "K棒即時報價 (Yahoo)",
                "name": name or sym,
                "yahooSymbol": cand,
            }

    raise UpstreamError(404, f"{last_err or 'no quote data'}")


def _resolve_portfolio_candidates(raw_symbol: str, raw_market: str = "AUTO") -> tuple[str, list[tuple[str, str]]]:
    s = unicodedata.normalize("NFKC", raw_symbol).strip().upper()
    s = re.sub(r"\s*:\s*", ":", s)
    if not s or not SYMBOL_RE.match(s):
        raise UpstreamError(400, "invalid symbol")

    mkt = unicodedata.normalize("NFKC", raw_market or "AUTO").strip().upper() or "AUTO"
    if mkt not in ("AUTO", *VALID_PORTFOLIO_MARKETS):
        mkt = "AUTO"

    # Respect explicit market prefix/suffix first
    m = re.fullmatch(r"(?:TYO|TSE|JP|JPX):([0-9A-Z]+)", s)
    if m:
        base = m.group(1)
        return base, [("JP", f"{base}.T")]
    m = re.fullmatch(r"(?:TW|TWSE|TPE):([0-9A-Z]+)", s)
    if m:
        base = m.group(1)
        return base, [("TW", f"{base}.TW"), ("TWO", f"{base}.TWO")]
    m = re.fullmatch(r"(?:TWO|TPEX|OTC):([0-9A-Z]+)", s)
    if m:
        base = m.group(1)
        return base, [("TWO", f"{base}.TWO"), ("TW", f"{base}.TW")]
    m = re.fullmatch(r"([0-9A-Z]+)\.(?:T|JP|TYO|TSE|JPX)", s)
    if m:
        base = m.group(1)
        return base, [("JP", f"{base}.T")]
    if s.endswith(".TWO"):
        base = s[:-4]
        return base, [("TWO", f"{base}.TWO"), ("TW", f"{base}.TW")]
    if s.endswith(".TW"):
        base = s[:-3]
        return base, [("TW", f"{base}.TW"), ("TWO", f"{base}.TWO")]

    base = s
    if mkt == "JP":
        return base, [("JP", f"{base}.T")]
    if mkt == "TW":
        return base, [("TW", f"{base}.TW"), ("TWO", f"{base}.TWO")]
    if mkt == "TWO":
        return base, [("TWO", f"{base}.TWO"), ("TW", f"{base}.TW")]
    if mkt == "US":
        cands = [("US", base)]
        if "." in base and not base.endswith(".US"):
            cands.append(("US", base.replace(".", "-")))
        return base, cands

    # AUTO mode: scan TWSE (.TW) / TPEx (.TWO) for numeric/TW ETF codes, US for others; never scan JP unless specified
    if re.fullmatch(r"\d{4,6}[A-Z]?", base):
        return base, [("TW", f"{base}.TW"), ("TWO", f"{base}.TWO")]
    cands = [("US", base)]
    if "." in base and not base.endswith(".US"):
        cands.append(("US", base.replace(".", "-")))
    return base, cands


def resolve_portfolio_instrument(raw_symbol: str, raw_market: str = "AUTO") -> dict:
    base, candidates = _resolve_portfolio_candidates(raw_symbol, raw_market)
    last_err: Exception | None = None
    for resolved_mkt, ysym in candidates:
        try:
            q = build_quote(ysym)
            spot = q.get("spot")
            if _is_finite_num(spot) and float(spot) > 0:
                actual_ysym = str(q.get("yahooSymbol") or ysym).upper()
                if actual_ysym.endswith(".TWO"):
                    resolved_mkt = "TWO"
                elif actual_ysym.endswith(".TW"):
                    resolved_mkt = "TW"
                elif actual_ysym.endswith(".T"):
                    resolved_mkt = "JP"
                return {
                    "ok": True,
                    "market": resolved_mkt,
                    "symbol": base,
                    "yahooSymbol": actual_ysym,
                    "name": q.get("name") or base,
                    "currency": PORTFOLIO_MARKET_CURRENCY[resolved_mkt],
                    "price": round(float(spot), 4),
                    "asOf": _quote_as_of_taipei(q),
                    "source": "K棒即時報價 (Yahoo)",
                }
        except UpstreamError as exc:
            if exc.status == 429:
                raise
            last_err = exc
        except Exception as exc:
            last_err = exc

        try:
            res = fetch_yahoo_chart(ysym, "1d", "1mo")
            price, as_of = _extract_yahoo_spot_and_date(res)
            meta = res.get("meta") or {}
            return {
                "ok": True,
                "market": resolved_mkt,
                "symbol": base,
                "yahooSymbol": ysym,
                "name": meta.get("shortName") or meta.get("longName") or base,
                "currency": PORTFOLIO_MARKET_CURRENCY[resolved_mkt],
                "price": round(price, 4),
                "asOf": as_of,
                "source": "K棒即時報價 (Yahoo)",
            }
        except UpstreamError as exc:
            if exc.status == 429:
                raise
            last_err = exc
        except Exception as exc:
            last_err = exc

    raise UpstreamError(404, f"找不到標的 {raw_symbol}（已嘗試 {', '.join(y for _, y in candidates)}）：{last_err or 'no data'}")


def fetch_portfolio_market_snapshot(instruments) -> dict:
    """Fetch live quotes + FX for instrument dicts. Stateless: no disk I/O.

    Accepts a list of {"market", "symbol"} dicts, or (for compatibility) a
    raw JSON bytes body of the form {"instruments": [...]}.
    """
    if isinstance(instruments, (bytes, bytearray)):
        raw_body = bytes(instruments)
        if len(raw_body) > MAX_POST_BODY_BYTES:
            raise UpstreamError(413, "request too large")
        try:
            payload = json.loads(raw_body.decode("utf-8")) if raw_body else {}
        except Exception as exc:
            raise UpstreamError(400, f"invalid json: {exc}") from exc
        if not isinstance(payload, dict):
            raise UpstreamError(400, "invalid payload")
        instruments = payload.get("instruments")
        if not isinstance(instruments, list):
            raise UpstreamError(400, "instruments must be a list")
    elif not isinstance(instruments, list):
        raise UpstreamError(400, "instruments must be a list")

    targets: list[tuple[str, str]] = []
    seen_req: set[str] = set()
    for item in instruments[:80]:
        if not isinstance(item, dict):
            continue
        market = str(item.get("market") or "").strip().upper()
        sym = str(item.get("symbol") or "").strip().upper()
        if market not in VALID_PORTFOLIO_MARKETS or not sym:
            continue
        key = f"{market}:{sym}"
        if key in seen_req:
            continue
        seen_req.add(key)
        targets.append((market, sym))

    fresh_quotes: list[dict] = []
    errors: list[dict] = []
    rate_limited = False

    def _run_quote(item: tuple[str, str]):
        market, sym = item
        try:
            return ("ok", item, _fetch_portfolio_instrument_quote(market, sym))
        except UpstreamError as exc:
            return ("429" if exc.status == 429 else "err", item, str(exc))
        except Exception as exc:
            return ("err", item, str(exc))

    if targets:
        with ThreadPoolExecutor(max_workers=8) as pool:
            for status_kind, (market, sym), res in pool.map(_run_quote, targets):
                if status_kind == "ok":
                    fresh_quotes.append(res)
                elif status_kind == "429":
                    if not rate_limited:
                        rate_limited = True
                        errors.append({"message": "行情來源速率受限 (HTTP 429)，已保留先前快取報價"})
                else:
                    errors.append({"symbol": f"{market}:{sym}", "message": f"無法取得 {market}:{sym} 行情：{res}"})

    fx_rates: dict[str, float] = {"TWD": 1.0}
    fx_as_of = datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d")

    if not rate_limited:
        try:
            usd_q = build_quote("USD/TWD")
            usd_spot = usd_q.get("spot")
            if _is_finite_num(usd_spot) and float(usd_spot) > 0:
                fx_rates["USD"] = round(float(usd_spot), 6)
                fx_as_of = _quote_as_of_taipei(usd_q)
            else:
                usd_res = fetch_yahoo_chart("TWD=X", "1d", "1mo")
                usd_price, usd_date = _extract_yahoo_spot_and_date(usd_res)
                fx_rates["USD"] = round(usd_price, 6)
                fx_as_of = usd_date
        except UpstreamError as exc:
            if exc.status == 429:
                rate_limited = True
                errors.append({"message": "匯率來源速率受限 (HTTP 429)，已保留先前快取匯率"})
            else:
                errors.append({"symbol": "USD/TWD", "message": f"無法取得 USD/TWD 匯率：{exc}"})
        except Exception as exc:
            errors.append({"symbol": "USD/TWD", "message": f"無法取得 USD/TWD 匯率：{exc}"})

    if not rate_limited:
        jpy_ok = False
        for jpy_sym in ("JPYTWD=X",):
            try:
                jpy_q = build_quote(jpy_sym)
                jpy_spot = jpy_q.get("spot")
                if _is_finite_num(jpy_spot) and float(jpy_spot) > 0:
                    fx_rates["JPY"] = round(float(jpy_spot), 6)
                    fx_as_of = _quote_as_of_taipei(jpy_q)
                    jpy_ok = True
                    break
            except UpstreamError as exc:
                if exc.status == 429:
                    rate_limited = True
                    errors.append({"message": "匯率來源速率受限 (HTTP 429)，已保留先前快取匯率"})
                    break
            except Exception:
                pass
            if not jpy_ok and not rate_limited:
                try:
                    jpy_res = fetch_yahoo_chart(jpy_sym, "1d", "1mo")
                    jpy_price, jpy_date = _extract_yahoo_spot_and_date(jpy_res)
                    fx_rates["JPY"] = round(jpy_price, 6)
                    fx_as_of = jpy_date
                    jpy_ok = True
                except UpstreamError as exc:
                    if exc.status == 429:
                        rate_limited = True
                        errors.append({"message": "匯率來源速率受限 (HTTP 429)，已保留先前快取匯率"})
                except Exception:
                    pass

        if not jpy_ok and not rate_limited and "USD" in fx_rates:
            try:
                usdjpy_q = build_quote("JPY=X")
                usdjpy_spot = usdjpy_q.get("spot")
                if _is_finite_num(usdjpy_spot) and float(usdjpy_spot) > 0:
                    fx_rates["JPY"] = round(fx_rates["USD"] / float(usdjpy_spot), 6)
                    fx_as_of = _quote_as_of_taipei(usdjpy_q)
                    jpy_ok = True
                else:
                    usdjpy_res = fetch_yahoo_chart("JPY=X", "1d", "1mo")
                    usdjpy_price, usdjpy_date = _extract_yahoo_spot_and_date(usdjpy_res)
                    if usdjpy_price > 0:
                        fx_rates["JPY"] = round(fx_rates["USD"] / usdjpy_price, 6)
                        fx_as_of = usdjpy_date
                        jpy_ok = True
            except UpstreamError as exc:
                if exc.status == 429:
                    rate_limited = True
                    errors.append({"message": "匯率來源速率受限 (HTTP 429)，已保留先前快取匯率"})
            except Exception:
                pass

        if not jpy_ok and not rate_limited:
            errors.append({"symbol": "JPY/TWD", "message": "無法取得 JPY/TWD 匯率"})

    fresh_fx = (
        {"base": "TWD", "rates": fx_rates, "asOf": fx_as_of, "source": "K棒即時匯率 (Yahoo)"}
        if ("USD" in fx_rates or "JPY" in fx_rates)
        else None
    )
    fetched_at = datetime.now(timezone.utc).isoformat()

    return {
        "ok": True,
        "quotes": fresh_quotes,
        "fx": fresh_fx,
        "errors": errors,
        "fetchedAt": fetched_at,
        "rateLimited": rate_limited,
    }


# ---------------------------------------------------------------- HTTP server
class QuoteRequestHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):  # keep test/server output quiet
        pass

    def _json(self, status: int, payload: object):
        body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept")
        self.send_header("Access-Control-Max-Age", "600")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _read_body(self) -> bytes:
        raw_len = self.headers.get("Content-Length")
        if not raw_len:
            return b""
        try:
            length = max(0, int(raw_len))
        except ValueError:
            return b""
        if length > MAX_POST_BODY_BYTES:
            # Drain (bounded) so the client reliably receives the 413 response.
            remaining = min(length, 4 * 1024 * 1024)
            while remaining > 0:
                chunk = self.rfile.read(min(65536, remaining))
                if not chunk:
                    break
                remaining -= len(chunk)
            raise UpstreamError(413, "request too large")
        return self.rfile.read(length) if length > 0 else b""

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        try:
            if parsed.path == "/api/portfolio/quotes":
                body = self._read_body()
                try:
                    payload = json.loads(body.decode("utf-8")) if body else {}
                except Exception as exc:
                    return self._json(400, {"error": f"invalid json: {exc}", "source": "error"})
                if not isinstance(payload, dict):
                    return self._json(400, {"error": "invalid payload", "source": "error"})
                instruments = payload.get("instruments")
                if not isinstance(instruments, list):
                    return self._json(400, {"error": "instruments must be a list", "source": "error"})
                return self._json(200, fetch_portfolio_market_snapshot(instruments))
            return self._json(404, {"error": "unknown endpoint", "source": "error"})
        except UpstreamError as e:
            return self._json(e.status, {"error": str(e), "source": "error"})
        except Exception as e:  # pragma: no cover
            return self._json(500, {"error": f"internal: {e}", "source": "error"})

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        qs = urllib.parse.parse_qs(parsed.query)
        try:
            if parsed.path == "/api/health":
                return self._json(
                    200,
                    {
                        "ok": True,
                        "service": "portfolio-compass-quotes",
                        "cacheEntries": len(_cache),
                        "ttl": CACHE_TTL,
                        "yfinanceAvailable": _is_yfinance_available(),
                    },
                )
            if parsed.path == "/api/portfolio/resolve":
                symbol = unicodedata.normalize("NFKC", (qs.get("symbol") or [""])[0]).strip()
                market = unicodedata.normalize("NFKC", (qs.get("market") or ["AUTO"])[0]).strip() or "AUTO"
                return self._json(200, resolve_portfolio_instrument(symbol, market))
            return self._json(404, {"error": "unknown endpoint", "source": "error"})
        except UpstreamError as e:
            return self._json(e.status, {"error": str(e), "symbol": (qs.get("symbol") or [""])[0], "source": "error"})
        except Exception as e:  # pragma: no cover
            return self._json(500, {"error": f"internal: {e}", "source": "error"})


class DualStackServer(ThreadingHTTPServer):
    """Listen on both ::1 and 127.0.0.1 so http://localhost works regardless of resolver order."""

    address_family = socket.AF_INET6
    daemon_threads = True

    def server_bind(self):
        with contextlib.suppress(Exception):
            self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        super().server_bind()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=int(os.environ.get("QUOTE_SERVER_PORT", "4173")))
    ap.add_argument("--host", default="::")
    args = ap.parse_args()
    httpd = None
    if ":" in args.host:
        try:
            httpd = DualStackServer((args.host, args.port), QuoteRequestHandler)
        except OSError:
            httpd = None
    if httpd is None:
        host = "0.0.0.0" if ":" in args.host else args.host
        httpd = ThreadingHTTPServer((host, args.port), QuoteRequestHandler)
        httpd.daemon_threads = True
    print(f"Portfolio Compass quote service on http://localhost:{args.port}", flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
