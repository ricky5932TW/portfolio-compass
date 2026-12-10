"""Offline unit + HTTP contract tests for scripts/quote_server.py.

All upstream Yahoo/yfinance access is mocked; no network calls are made.
Run: python -m unittest -v tests/test_quote_server.py
"""
from __future__ import annotations

import http.client
import json
import sys
import threading
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import quote_server as qs  # noqa: E402

TS = 1765324800  # fixed epoch for deterministic Taipei asOf dates
SOURCE_PATH = Path(__file__).resolve().parent.parent / "scripts" / "quote_server.py"


def make_quote(symbol, spot, yahoo=None, name="Mock Co"):
    return {
        "symbol": symbol,
        "yahooSymbol": yahoo or symbol,
        "name": name,
        "spot": spot,
        "regularMarketTime": TS,
        "currency": "TWD",
    }


def chart_result(price, name="Mock Co"):
    return {
        "meta": {
            "regularMarketPrice": price,
            "regularMarketTime": TS,
            "gmtoffset": 28800,
            "shortName": name,
            "currency": "TWD",
            "dataGranularity": "1d",
        },
        "timestamp": [TS - 86400, TS],
        "indicators": {
            "quote": [
                {
                    "open": [price, price],
                    "high": [price, price],
                    "low": [price, price],
                    "close": [price - 1, price],
                    "volume": [100, 120],
                }
            ]
        },
    }


def empty_chart_result():
    return {
        "meta": {"gmtoffset": 28800, "dataGranularity": "1d"},
        "timestamp": [],
        "indicators": {"quote": [{"open": [], "high": [], "low": [], "close": [], "volume": []}]},
    }


def make_build_quote(mapping):
    def _build(symbol):
        val = mapping.get(symbol)
        if val is None:
            raise qs.UpstreamError(404, f"unknown symbol {symbol}")
        if isinstance(val, BaseException):
            raise val
        return val

    return _build


def make_fetch(mapping):
    """mapping: (ysym, rng) -> chart dict | exception; default 404."""

    def _fetch(ysym, interval, rng):
        val = mapping.get((ysym, rng), mapping.get(ysym))
        if val is None:
            raise qs.UpstreamError(404, f"unknown symbol {ysym}")
        if isinstance(val, BaseException):
            raise val
        return val

    return _fetch


def fx_mapping(jpy_direct=True):
    m = {
        "USD/TWD": make_quote("USD/TWD", 32.15, yahoo="TWD=X"),
        "JPY=X": make_quote("JPY=X", 150.0, yahoo="JPY=X"),
    }
    if jpy_direct:
        m["JPYTWD=X"] = make_quote("JPYTWD=X", 0.215, yahoo="JPYTWD=X")
    else:
        m["JPYTWD=X"] = qs.UpstreamError(404, "no direct JPYTWD")
    return m


class QuoteServerHttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = qs.ThreadingHTTPServer(("127.0.0.1", 0), qs.QuoteRequestHandler)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        qs._cache.clear()
        qs._resolved.clear()

    def call(self, method, path, body=None, raw=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        data = raw
        headers = {}
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        elif raw is not None:
            headers["Content-Type"] = "application/json"
        conn.request(method, path, body=data, headers=headers)
        resp = conn.getresponse()
        payload = resp.read()
        hdrs = {k.lower(): v for k, v in resp.getheaders()}
        status = resp.status
        conn.close()
        parsed = json.loads(payload.decode("utf-8")) if payload else None
        return status, hdrs, parsed

    # ------------------------------------------------------------- health / CORS
    def test_health_contract_and_cors(self):
        status, hdrs, body = self.call("GET", "/api/health")
        self.assertEqual(status, 200)
        self.assertTrue(body["ok"])
        self.assertEqual(body["service"], "portfolio-compass-quotes")
        self.assertEqual(body["ttl"], 60.0)
        self.assertIn("cacheEntries", body)
        self.assertIn("yfinanceAvailable", body)
        self.assertEqual(hdrs.get("access-control-allow-origin"), "*")

    def test_options_preflight_cors(self):
        status, hdrs, _ = self.call("OPTIONS", "/api/portfolio/quotes")
        self.assertEqual(status, 204)
        self.assertEqual(hdrs.get("access-control-allow-origin"), "*")
        self.assertIn("POST", hdrs.get("access-control-allow-methods", ""))
        self.assertIn("GET", hdrs.get("access-control-allow-methods", ""))
        self.assertIn("Content-Type", hdrs.get("access-control-allow-headers", ""))
        self.assertEqual(hdrs.get("access-control-max-age"), "600")

    def test_locked_constants(self):
        self.assertEqual(qs.CACHE_TTL, 60.0)
        source = SOURCE_PATH.read_text(encoding="utf-8")
        self.assertIn("CACHE_TTL = 60.0", source)
        self.assertIn("ThreadPoolExecutor(max_workers=8)", source)

    # ------------------------------------------------------------- quotes + FX
    def test_quotes_multi_market_and_fx_cross_rate(self):
        mapping = fx_mapping(jpy_direct=False)
        mapping.update(
            {
                "2330.TW": make_quote("2330.TW", 1000.0, name="TSMC"),
                "AAPL": make_quote("AAPL", 250.0, name="Apple"),
                "7203.T": make_quote("7203.T", 3000.0, name="Toyota"),
            }
        )
        fetch_map = {("JPYTWD=X", "1mo"): qs.UpstreamError(404, "no JPYTWD chart")}
        with patch.object(qs, "build_quote", side_effect=make_build_quote(mapping)), patch.object(
            qs, "fetch_yahoo_chart", side_effect=make_fetch(fetch_map)
        ):
            status, _, body = self.call(
                "POST",
                "/api/portfolio/quotes",
                {
                    "instruments": [
                        {"market": "TW", "symbol": "2330"},
                        {"market": "US", "symbol": "AAPL"},
                        {"market": "JP", "symbol": "7203"},
                    ]
                },
            )
        self.assertEqual(status, 200)
        self.assertTrue(body["ok"])
        self.assertFalse(body["rateLimited"])
        by_key = {(q["market"], q["symbol"]): q for q in body["quotes"]}
        self.assertEqual(by_key[("TW", "2330")]["price"], 1000.0)
        self.assertEqual(by_key[("TW", "2330")]["currency"], "TWD")
        self.assertEqual(by_key[("US", "AAPL")]["currency"], "USD")
        self.assertEqual(by_key[("JP", "7203")]["currency"], "JPY")
        self.assertEqual(by_key[("JP", "7203")]["yahooSymbol"], "7203.T")
        self.assertEqual(body["fx"]["rates"]["USD"], 32.15)
        self.assertEqual(body["fx"]["rates"]["JPY"], round(32.15 / 150.0, 6))
        self.assertEqual(body["errors"], [])

    def test_1mo_holiday_fallback(self):
        mapping = fx_mapping(jpy_direct=True)
        mapping["2330.TW"] = qs.UpstreamError(502, "upstream down on 5d")
        mapping["2330.TWO"] = qs.UpstreamError(404, "unknown 2330.TWO")
        fetch_map = {("2330.TW", "1mo"): chart_result(999.0, name="TSMC 1MO")}
        with patch.object(qs, "build_quote", side_effect=make_build_quote(mapping)), patch.object(
            qs, "fetch_yahoo_chart", side_effect=make_fetch(fetch_map)
        ):
            status, _, body = self.call(
                "POST", "/api/portfolio/quotes", {"instruments": [{"market": "TW", "symbol": "2330"}]}
            )
        self.assertEqual(status, 200)
        self.assertEqual(len(body["quotes"]), 1)
        self.assertEqual(body["quotes"][0]["price"], 999.0)
        self.assertEqual(body["quotes"][0]["yahooSymbol"], "2330.TW")

    def test_both_ranges_empty_per_symbol_error_still_http_200(self):
        mapping = fx_mapping(jpy_direct=True)
        mapping["2330.TW"] = qs.UpstreamError(404, "no 5d bars")
        mapping["2330.TWO"] = qs.UpstreamError(404, "no 5d bars")
        mapping["AAPL"] = make_quote("AAPL", 250.0, name="Apple")
        fetch_map = {
            ("2330.TW", "1mo"): empty_chart_result(),
            ("2330.TWO", "1mo"): empty_chart_result(),
        }
        with patch.object(qs, "build_quote", side_effect=make_build_quote(mapping)), patch.object(
            qs, "fetch_yahoo_chart", side_effect=make_fetch(fetch_map)
        ), patch.object(qs, "_fetch_yfinance_spot", return_value=None):
            status, _, body = self.call(
                "POST",
                "/api/portfolio/quotes",
                {"instruments": [{"market": "TW", "symbol": "2330"}, {"market": "US", "symbol": "AAPL"}]},
            )
        self.assertEqual(status, 200)  # never a whole-request 500 for a single miss
        self.assertEqual(len(body["quotes"]), 1)
        self.assertEqual(body["quotes"][0]["symbol"], "AAPL")
        err_symbols = [e.get("symbol") for e in body["errors"]]
        self.assertIn("TW:2330", err_symbols)
        self.assertEqual(body["fx"]["rates"]["USD"], 32.15)
        self.assertEqual(body["fx"]["rates"]["JPY"], 0.215)

    def test_429_sets_rate_limited_and_never_invokes_yfinance(self):
        mapping = fx_mapping(jpy_direct=True)
        mapping["2330.TW"] = qs.UpstreamError(429, "rate limited")
        mapping["2330.TWO"] = qs.UpstreamError(429, "rate limited")
        yf_mock = patch.object(qs, "_fetch_yfinance_spot", return_value=(123.0, "2026-12-10", "Nope"))
        with patch.object(qs, "build_quote", side_effect=make_build_quote(mapping)), patch.object(
            qs, "fetch_yahoo_chart", side_effect=make_fetch({})
        ), yf_mock as mock_yf:
            status, _, body = self.call(
                "POST", "/api/portfolio/quotes", {"instruments": [{"market": "TW", "symbol": "2330"}]}
            )
        self.assertEqual(status, 200)
        self.assertTrue(body["rateLimited"])
        self.assertEqual(body["quotes"], [])
        self.assertTrue(any("429" in e.get("message", "") for e in body["errors"]))
        mock_yf.assert_not_called()

    def test_yfinance_fallback_on_non_429_error(self):
        mapping = fx_mapping(jpy_direct=True)
        mapping["2330.TW"] = qs.UpstreamError(502, "v8 down")
        mapping["2330.TWO"] = qs.UpstreamError(502, "v8 down")
        with patch.object(qs, "build_quote", side_effect=make_build_quote(mapping)), patch.object(
            qs, "fetch_yahoo_chart", side_effect=make_fetch({})
        ), patch.object(
            qs, "_fetch_yfinance_spot", return_value=(777.0, "2026-12-10", "TSMC via yfinance")
        ) as mock_yf:
            status, _, body = self.call(
                "POST", "/api/portfolio/quotes", {"instruments": [{"market": "TW", "symbol": "2330"}]}
            )
        self.assertEqual(status, 200)
        self.assertEqual(len(body["quotes"]), 1)
        self.assertEqual(body["quotes"][0]["price"], 777.0)
        self.assertEqual(body["quotes"][0]["name"], "TSMC via yfinance")
        self.assertGreaterEqual(mock_yf.call_count, 1)

    def test_malformed_json_and_non_list_instruments_return_400(self):
        status, _, _ = self.call("POST", "/api/portfolio/quotes", raw=b"{not json")
        self.assertEqual(status, 400)
        status, _, _ = self.call("POST", "/api/portfolio/quotes", {"instruments": "nope"})
        self.assertEqual(status, 400)
        status, _, _ = self.call("POST", "/api/portfolio/quotes", {})
        self.assertEqual(status, 400)

    def test_oversized_body_returns_413(self):
        big = {"instruments": [], "pad": "x" * 200_000}
        raw = json.dumps(big).encode("utf-8")
        self.assertGreater(len(raw), 128 * 1024)
        status, _, _ = self.call("POST", "/api/portfolio/quotes", raw=raw)
        self.assertEqual(status, 413)

    def test_well_formed_body_under_limit_processed(self):
        mapping = fx_mapping(jpy_direct=True)
        with patch.object(qs, "build_quote", side_effect=make_build_quote(mapping)), patch.object(
            qs, "fetch_yahoo_chart", side_effect=make_fetch({})
        ):
            status, _, body = self.call("POST", "/api/portfolio/quotes", {"instruments": []})
        self.assertEqual(status, 200)
        self.assertEqual(body["fx"]["rates"]["USD"], 32.15)

    # ------------------------------------------------------------- resolve
    def _resolve_mapping(self):
        m = fx_mapping(jpy_direct=True)
        m.update(
            {
                "2330.TW": make_quote("2330.TW", 1000.0, name="TSMC"),
                "7203.T": make_quote("7203.T", 3000.0, name="Toyota"),
                "NVDA": make_quote("NVDA", 180.0, name="NVIDIA"),
            }
        )
        return m

    def test_resolve_auto_tw_jp_us(self):
        with patch.object(qs, "build_quote", side_effect=make_build_quote(self._resolve_mapping())), patch.object(
            qs, "fetch_yahoo_chart", side_effect=make_fetch({})
        ):
            status, _, body = self.call("GET", "/api/portfolio/resolve?symbol=2330&market=AUTO")
            self.assertEqual(status, 200)
            self.assertEqual((body["market"], body["symbol"], body["yahooSymbol"], body["currency"]), ("TW", "2330", "2330.TW", "TWD"))
            self.assertEqual(body["price"], 1000.0)

            status, _, body = self.call("GET", "/api/portfolio/resolve?symbol=7203.T&market=AUTO")
            self.assertEqual(status, 200)
            self.assertEqual((body["market"], body["symbol"], body["yahooSymbol"], body["currency"]), ("JP", "7203", "7203.T", "JPY"))

            status, _, body = self.call("GET", "/api/portfolio/resolve?symbol=NVDA&market=AUTO")
            self.assertEqual(status, 200)
            self.assertEqual((body["market"], body["symbol"], body["yahooSymbol"], body["currency"]), ("US", "NVDA", "NVDA", "USD"))

    def test_resolve_explicit_us_market_never_misclassifies_as_tw(self):
        # Upstream succeeds only for 2330.TW; explicit US must return 404, never TW.
        with patch.object(qs, "build_quote", side_effect=make_build_quote(self._resolve_mapping())), patch.object(
            qs, "fetch_yahoo_chart", side_effect=make_fetch({})
        ):
            status, _, body = self.call("GET", "/api/portfolio/resolve?symbol=2330&market=US")
        self.assertEqual(status, 404)
        self.assertNotEqual((body or {}).get("market"), "TW")

    def test_resolve_error_classification_400_404_429(self):
        with patch.object(qs, "build_quote", side_effect=make_build_quote(self._resolve_mapping())), patch.object(
            qs, "fetch_yahoo_chart", side_effect=make_fetch({})
        ):
            status, _, _ = self.call("GET", "/api/portfolio/resolve?market=AUTO")
            self.assertEqual(status, 400)
            status, _, _ = self.call("GET", "/api/portfolio/resolve?symbol=%21%21%21&market=AUTO")
            self.assertEqual(status, 400)
            status, _, _ = self.call("GET", "/api/portfolio/resolve?symbol=ZZZZ&market=AUTO")
            self.assertEqual(status, 404)

        mapping429 = self._resolve_mapping()
        mapping429["2330.TW"] = qs.UpstreamError(429, "rate limited")
        with patch.object(qs, "build_quote", side_effect=make_build_quote(mapping429)), patch.object(
            qs, "fetch_yahoo_chart", side_effect=make_fetch({})
        ):
            status, _, _ = self.call("GET", "/api/portfolio/resolve?symbol=2330&market=AUTO")
            self.assertEqual(status, 429)

    # ------------------------------------------------------------- statelessness
    def test_stateless_source_has_no_ledger_reference(self):
        source = SOURCE_PATH.read_text(encoding="utf-8")
        self.assertNotIn("portfolio_ledger" + ".json", source)

    def test_quotes_post_creates_no_files(self):
        import os

        mapping = fx_mapping(jpy_direct=True)
        before = set(os.listdir("."))
        with patch.object(qs, "build_quote", side_effect=make_build_quote(mapping)), patch.object(
            qs, "fetch_yahoo_chart", side_effect=make_fetch({})
        ):
            status, _, _ = self.call("POST", "/api/portfolio/quotes", {"instruments": []})
        after = set(os.listdir("."))
        self.assertEqual(status, 200)
        self.assertEqual(before, after)


if __name__ == "__main__":
    unittest.main()
