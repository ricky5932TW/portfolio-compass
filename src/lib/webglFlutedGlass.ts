export const FLUTED_GLASS_PRESET = Object.freeze({
  ribFreq: 220,
  ribWarp: 2.15,
  driftSpeed: 0.20,
  contactRadius: 0.90,
  openRate: 0.450,
  recoveryRate: 0.004,
  recoveryIrreg: 1.80,
  refraction: 0.005,
  frostBlur: 0.002,
  chroma: 0.0025,
  frostVeil: 0.28,
} as const);

export interface CoverPosterHolding {
  indexLabel: string;
  name: string;
  marketLabel: string;
  weightLabel: string;
}

export interface CoverPosterData {
  totalValueTwd: number;
  holdingCount: number;
  cashSharePct: number;
  modeLabel: string;
  asOfDate: string;
  topHoldings: CoverPosterHolding[];
}

export interface FlutedGlassMountOptions {
  isSumi: boolean;
  posterData: CoverPosterData;
}

export interface FlutedGlassController {
  setTheme(isSumi: boolean): void;
  updatePoster(data: CoverPosterData): void;
  triggerBreath(): void;
  setActive(active: boolean): void;
  setPointer(normX: number, normY: number): void;
  setPointerDown(down: boolean): void;
  setPointerInside(inside: boolean): void;
  destroy(): void;
}

const POSTER_W = 1600;
const POSTER_H = 1000;
const TRAIL_LEN = 14;

const VERTEX_SHADER_SRC = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_SRC = `
  precision highp float;
  varying vec2 v_uv;
  uniform sampler2D u_art;
  uniform vec2 u_res;
  uniform float u_time;
  uniform float u_dark;
  uniform float u_ribFreq;
  uniform float u_ribWarp;
  uniform float u_driftSpeed;
  uniform float u_contactRadius;
  uniform float u_recoveryIrreg;
  uniform float u_refraction;
  uniform float u_frostBlur;
  uniform float u_chroma;
  uniform float u_frostVeil;
  uniform vec3 u_trail[14];

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = m * p * 2.04;
      a *= 0.5;
    }
    return v;
  }

  float smoother(float e0, float e1, float x) {
    float t = clamp((x - e0) / max(e1 - e0, 0.0001), 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  }

  float getContact(vec2 p, float aspect, float t) {
    float nLarge = fbm(p * 3.1 + vec2(t * 0.14, -t * 0.11)) - 0.5;
    float nFine = fbm(p * 7.8 - vec2(t * 0.22, t * 0.18)) - 0.5;
    float irregField = (nLarge * 0.72 + nFine * 0.28);
    float c = 0.0;
    for (int i = 0; i < 14; i++) {
      vec2 tp = (u_trail[i].xy - 0.5) * vec2(aspect, 1.0);
      float w = u_trail[i].z;
      if (w <= 0.002) continue;
      float ageFactor = 1.0 - clamp(w, 0.0, 1.0);
      float warpAmt = u_recoveryIrreg * (0.09 + 0.24 * ageFactor);
      float dist = length((p - tp) * vec2(0.84, 1.04)) + irregField * warpAmt;
      c = max(c, (1.0 - smoother(0.03, u_contactRadius, dist)) * w);
    }
    float edgeMask = 4.0 * c * (1.0 - c);
    return clamp(c + irregField * u_recoveryIrreg * 0.22 * edgeMask, 0.0, 1.0);
  }

  void main() {
    float aspect = u_res.x / max(u_res.y, 1.0);
    vec2 uv = v_uv;
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    float td = u_time * u_driftSpeed;

    float contact = getContact(p, aspect, u_time);
    float airGap = 1.0 - contact;
    float halo = 4.0 * contact * (1.0 - contact);

    float ribNoise1 = fbm(vec2(p.x * 2.2 + td * 0.22, p.y * 1.9 - td * 0.34)) - 0.5;
    float ribNoise2 = sin(p.y * 4.2 + td * 1.1 + p.x * 2.5) * 0.35;
    float phaseWarp = (ribNoise1 * 2.6 + ribNoise2) * u_ribWarp;

    float phase = p.x * u_ribFreq + phaseWarp;
    float fluteSin = sin(phase);
    float fluteCos = cos(phase);

    float warpSlopeY = cos(p.y * 4.2 + td * 1.1 + p.x * 2.5) * u_ribWarp * 0.14;
    float refractX = fluteSin * u_refraction * pow(airGap, 1.12);
    float refractY = warpSlopeY * u_refraction * 0.38 * pow(airGap, 1.15);
    float disp = fluteSin * (u_chroma * 0.55 * airGap + u_chroma * 0.85 * halo);

    float blurR = u_frostBlur * pow(airGap, 1.3);
    vec3 col = vec3(0.0);
    float totalW = 0.0;
    for (int i = -4; i <= 4; i++) {
      float fi = float(i);
      float weight = exp(-fi * fi * 0.18);
      vec2 baseUV = vec2(uv.x + refractX, uv.y + refractY) + vec2(fi * blurR * 0.44, fi * blurR * 0.18);
      col += vec3(
        texture2D(u_art, clamp(baseUV + vec2(disp, 0.0), 0.001, 0.999)).r,
        texture2D(u_art, clamp(baseUV, 0.001, 0.999)).g,
        texture2D(u_art, clamp(baseUV - vec2(disp, 0.0), 0.001, 0.999)).b
      ) * weight;
      totalW += weight;
    }
    col /= totalW;

    float ridgeLight = pow(max(0.0, cos(phase - 0.65)), 10.0);
    float valleyShade = max(0.0, -fluteCos);
    vec3 frostCol = u_dark > 0.5 ? vec3(0.09, 0.10, 0.12) : vec3(0.96, 0.95, 0.93);
    col = mix(col, frostCol, airGap * u_frostVeil);
    col += vec3(1.0) * ridgeLight * (0.048 * airGap + 0.038 * halo) * (u_dark > 0.5 ? 0.72 : 1.0);
    col *= (1.0 - valleyShade * 0.045 * airGap);
    float caustic = sin(p.x * 4.5 + phaseWarp * 0.4 + td * 0.6) * cos(p.y * 3.2 - td * 0.45);
    col += vec3(1.0, 0.99, 0.96) * max(0.0, caustic) * 0.022 * airGap;

    gl_FragColor = vec4(col, 1.0);
  }
`;

let cachedGrainCanvas: HTMLCanvasElement | null = null;

function getGrainCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const grain = document.createElement('canvas');
  grain.width = 256;
  grain.height = 256;
  const gCtx = grain.getContext('2d');
  if (!gCtx) return null;
  const gImg = gCtx.createImageData(256, 256);
  for (let i = 0; i < gImg.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 26;
    gImg.data[i] = v;
    gImg.data[i + 1] = v;
    gImg.data[i + 2] = v - 2;
    gImg.data[i + 3] = 15;
  }
  gCtx.putImageData(gImg, 0, 0);
  cachedGrainCanvas = grain;
  return grain;
}

function formatPosterTwd(value: number): string {
  if (!Number.isFinite(value)) return 'NT$ —';
  return `NT$ ${Math.round(value).toLocaleString('zh-TW')}`;
}

export function drawPortfolioCoverPoster(
  ctx: CanvasRenderingContext2D,
  isSumi: boolean,
  data: CoverPosterData,
): void {
  const bg = isSumi ? '#0c0d0f' : '#ece8df';
  const ink = isSumi ? '#efece6' : '#141413';
  const muted = isSumi ? 'rgba(239,236,230,0.52)' : 'rgba(20,20,19,0.52)';
  const line = isSumi ? 'rgba(239,236,230,0.13)' : 'rgba(20,20,19,0.13)';
  const accent = isSumi ? '#df5b38' : '#b83218';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, POSTER_W, POSTER_H);

  const grainCanvas = getGrainCanvas();
  if (grainCanvas) {
    const grainPat = ctx.createPattern(grainCanvas, 'repeat');
    if (grainPat) {
      ctx.fillStyle = grainPat;
      ctx.fillRect(0, 0, POSTER_W, POSTER_H);
    }
  }

  const wash = ctx.createRadialGradient(
    POSTER_W * 0.25,
    POSTER_H * 0.35,
    40,
    POSTER_W * 0.35,
    POSTER_H * 0.45,
    920,
  );
  wash.addColorStop(0, isSumi ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.62)');
  wash.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, POSTER_W, POSTER_H);

  // Swiss 1px architectural grid lines
  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(96, 138);
  ctx.lineTo(POSTER_W - 96, 138);
  ctx.moveTo(96, POSTER_H - 144);
  ctx.lineTo(POSTER_W - 96, POSTER_H - 144);
  ctx.moveTo(POSTER_W * 0.58, 138);
  ctx.lineTo(POSTER_W * 0.58, POSTER_H - 144);
  ctx.stroke();

  // Eyebrow
  ctx.textAlign = 'left';
  ctx.fillStyle = accent;
  ctx.font = '600 13px Menlo, monospace';
  ctx.fillText('LOCAL-FIRST PORTFOLIO  //  TAIPEI', 96, 194);

  // Monumental display title
  ctx.fillStyle = ink;
  ctx.font = '300 144px Inter, "Helvetica Neue", sans-serif';
  ctx.fillText('PORTFOLIO', 88, 362);
  ctx.font = '700 144px Inter, "Helvetica Neue", sans-serif';
  ctx.fillText('COMPASS', 88, 502);

  // Serif valuation subtitle
  ctx.fillStyle = ink;
  ctx.font = '400 24px Georgia, "Noto Serif TC", serif';
  const cashPctText = Number.isFinite(data.cashSharePct) ? `${data.cashSharePct.toFixed(1)}%` : '0.0%';
  ctx.fillText(
    `總資產估值 ${formatPosterTwd(data.totalValueTwd)} · ${data.holdingCount} 筆核心標的 · 現金 ${cashPctText}`,
    96,
    586,
  );

  // Top 3 holdings index rows on left column
  const rows = data.topHoldings.slice(0, 3);
  if (rows.length > 0) {
    rows.forEach((h, i) => {
      const y = 668 + i * 54;
      ctx.strokeStyle = line;
      ctx.beginPath();
      ctx.moveTo(96, y - 24);
      ctx.lineTo(POSTER_W * 0.58 - 44, y - 24);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.font = '600 12px Menlo, monospace';
      ctx.fillText(h.indexLabel, 96, y);

      ctx.fillStyle = ink;
      ctx.font = '600 15px Inter, "Noto Sans TC", sans-serif';
      const trimmedName = h.name.length > 26 ? `${h.name.slice(0, 26)}…` : h.name;
      ctx.fillText(trimmedName.toUpperCase(), 138, y);

      ctx.fillStyle = muted;
      ctx.font = '500 11px Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${h.marketLabel} · ${h.weightLabel}`, POSTER_W * 0.58 - 44, y);
      ctx.textAlign = 'left';
    });
  } else {
    const y = 668;
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.moveTo(96, y - 24);
    ctx.lineTo(POSTER_W * 0.58 - 44, y - 24);
    ctx.stroke();
    ctx.fillStyle = muted;
    ctx.font = '500 13px Menlo, monospace';
    ctx.fillText('00 // NO HOLDINGS RECORDED — OPEN VAULT TO ADD POSITIONS', 96, y);
  }

  // Right column accent bar & allocation discipline summary
  const rx = POSTER_W * 0.58 + 56;
  const rw = POSTER_W - 96 - rx;
  ctx.fillStyle = accent;
  ctx.fillRect(rx, 194, 10, 326);

  ctx.fillStyle = ink;
  ctx.font = '600 12px Menlo, monospace';
  ctx.fillText('ALLOCATION DISCIPLINE', rx + 34, 212);

  const summaryLines = [
    `01 / Total Assets: ${formatPosterTwd(data.totalValueTwd)}`,
    `02 / Positions Indexed: ${String(data.holdingCount).padStart(2, '0')} Holdings`,
    `03 / Cash Reserve Share: ${cashPctText}`,
    '04 / Whole-Share Rebalance Engine',  ];
  ctx.font = '400 17px Inter, "Noto Sans TC", sans-serif';
  summaryLines.forEach((entry, i) => {
    ctx.fillStyle = i === 0 ? ink : muted;
    ctx.fillText(entry, rx + 34, 258 + i * 38);
  });

  // Compass concentric crosshair geometry
  const cx = rx + rw * 0.54;
  const cy = 532;
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy - 104);
  ctx.lineTo(cx, cy + 104);
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.beginPath();
  ctx.moveTo(cx - 104, cy);
  ctx.lineTo(cx + 104, cy);
  ctx.stroke();

  // Mode & asOf footer metadata
  ctx.fillStyle = muted;
  ctx.font = '600 11px Menlo, monospace';
  ctx.fillText(`MODE // ${data.modeLabel.toUpperCase()}`, rx + 34, 678);
  ctx.fillStyle = ink;
  ctx.font = '500 14px Menlo, monospace';
  ctx.fillText(`AS OF ${data.asOfDate || 'LOCAL'} · 100% BROWSER STORAGE`, rx + 34, 706);
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function mountFlutedGlassEngine(
  canvas: HTMLCanvasElement,
  options: FlutedGlassMountOptions,
): FlutedGlassController {
  let isSumi = options.isSumi;
  let posterData = options.posterData;
  let isActive = true;
  let destroyed = false;
  let rafId: number | null = null;

  const artCanvas = document.createElement('canvas');
  artCanvas.width = POSTER_W;
  artCanvas.height = POSTER_H;
  const artCtx = artCanvas.getContext('2d');

  const gl = canvas.getContext('webgl', { antialias: true, alpha: false });

  const render2DFallback = () => {
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d || !artCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    canvas.width = w;
    canvas.height = h;
    drawPortfolioCoverPoster(artCtx, isSumi, posterData);
    ctx2d.clearRect(0, 0, w, h);
    ctx2d.drawImage(artCanvas, 0, 0, w, h);
  };

  if (!gl || !artCtx) {
    render2DFallback();
    const onResizeFallback = () => { if (!destroyed) render2DFallback(); };
    window.addEventListener('resize', onResizeFallback);
    return {
      setTheme(nextSumi: boolean) {
        isSumi = nextSumi;
        if (!destroyed) render2DFallback();
      },
      updatePoster(nextData: CoverPosterData) {
        posterData = nextData;
        if (!destroyed) render2DFallback();
      },
      triggerBreath() {},
      setActive(active: boolean) {
        isActive = active;
      },
      setPointer() {},
      setPointerDown() {},
      setPointerInside() {},
      destroy() {
        destroyed = true;
        window.removeEventListener('resize', onResizeFallback);
      },
    };
  }

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
  const program = gl.createProgram();

  if (!vs || !fs || !program) {
    render2DFallback();
    return {
      setTheme(nextSumi: boolean) { isSumi = nextSumi; render2DFallback(); },
      updatePoster(nextData: CoverPosterData) { posterData = nextData; render2DFallback(); },
      triggerBreath() {},
      setActive(active: boolean) { isActive = active; },
      setPointer() {},
      setPointerDown() {},
      setPointerInside() {},
      destroy() { destroyed = true; },
    };
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.useProgram(program);

  const vertexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const artTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, artTex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const locs = {
    art: gl.getUniformLocation(program, 'u_art'),
    res: gl.getUniformLocation(program, 'u_res'),
    time: gl.getUniformLocation(program, 'u_time'),
    dark: gl.getUniformLocation(program, 'u_dark'),
    ribFreq: gl.getUniformLocation(program, 'u_ribFreq'),
    ribWarp: gl.getUniformLocation(program, 'u_ribWarp'),
    driftSpeed: gl.getUniformLocation(program, 'u_driftSpeed'),
    contactRadius: gl.getUniformLocation(program, 'u_contactRadius'),
    recoveryIrreg: gl.getUniformLocation(program, 'u_recoveryIrreg'),
    refraction: gl.getUniformLocation(program, 'u_refraction'),
    frostBlur: gl.getUniformLocation(program, 'u_frostBlur'),
    chroma: gl.getUniformLocation(program, 'u_chroma'),
    frostVeil: gl.getUniformLocation(program, 'u_frostVeil'),
    trail: gl.getUniformLocation(program, 'u_trail'),
  };

  const trailX = new Float32Array(TRAIL_LEN);
  const trailY = new Float32Array(TRAIL_LEN);
  const trailW = new Float32Array(TRAIL_LEN);
  const nodeSeed = new Float32Array(TRAIL_LEN);
  const trailUniform = new Float32Array(TRAIL_LEN * 3);

  for (let i = 0; i < TRAIL_LEN; i++) {
    trailX[i] = 0.35;
    trailY[i] = 0.52;
    trailW[i] = 0;
    const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
    nodeSeed[i] = s - Math.floor(s);
  }

  const coverState = {
    mx: 0.5,
    my: 0.5,
    inStage: false,
    down: false,
    breathActive: true,
    breathPhase: 0.0,
  };

  const uploadCover = () => {
    drawPortfolioCoverPoster(artCtx, isSumi, posterData);
    gl.bindTexture(gl.TEXTURE_2D, artTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, artCanvas);
  };

  const onResize = () => {
    if (destroyed) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  window.addEventListener('resize', onResize);
  onResize();
  uploadCover();

  let lastNow = performance.now();

  const renderFrame = (now: number) => {
    if (destroyed || !isActive) {
      rafId = null;
      return;
    }
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) * 0.001));
    lastNow = now;
    const t = now * 0.001;

    let targetX = coverState.mx;
    let targetY = coverState.my;
    let targetW = coverState.inStage ? (coverState.down ? 1.25 : 0.96) : 0.0;

    if (coverState.breathActive) {
      coverState.breathPhase += dt * 0.34;
      targetX = 0.14 + Math.sin(coverState.breathPhase * Math.PI) * 0.68;
      targetY = 0.56 - Math.sin(coverState.breathPhase * Math.PI * 2.0) * 0.08;
      targetW = Math.sin(Math.min(1.0, coverState.breathPhase) * Math.PI) * 0.95;
      if (coverState.breathPhase >= 1.0) {
        coverState.breathActive = false;
      }
    }

    const posFollow = Math.min(0.45, 0.05 + FLUTED_GLASS_PRESET.openRate * 0.65);
    trailX[0] += (targetX - trailX[0]) * posFollow;
    trailY[0] += (targetY - trailY[0]) * posFollow;
    const headRate = targetW > trailW[0] ? FLUTED_GLASS_PRESET.openRate : FLUTED_GLASS_PRESET.recoveryRate;
    trailW[0] += (targetW - trailW[0]) * headRate;

    for (let i = 1; i < TRAIL_LEN; i++) {
      const seed = nodeSeed[i];
      const irregMod =
        1.0 + Math.sin(t * (1.2 + seed * 1.8) + i * 2.1) * 0.45 * Math.min(1.2, FLUTED_GLASS_PRESET.recoveryIrreg);
      const followPos = 0.18 + seed * 0.09;
      trailX[i] += (trailX[i - 1] - trailX[i]) * followPos;
      trailY[i] += (trailY[i - 1] - trailY[i]) * followPos;

      if (trailW[i] > 0.01 && trailW[i] < 0.85) {
        const driftAmt = 0.00045 * FLUTED_GLASS_PRESET.recoveryIrreg * (1.0 - trailW[i]);
        trailX[i] += Math.sin(t * 1.5 + seed * 6.28) * driftAmt;
        trailY[i] += Math.cos(t * 1.3 + seed * 6.28) * driftAmt;
      }

      const nodeTarget = trailW[i - 1] * (0.93 - seed * 0.05 * Math.min(1.0, FLUTED_GLASS_PRESET.recoveryIrreg));
      const relax =
        nodeTarget > trailW[i]
          ? Math.min(0.55, FLUTED_GLASS_PRESET.openRate * 1.15)
          : Math.max(0.002, Math.min(0.25, FLUTED_GLASS_PRESET.recoveryRate * irregMod));
      trailW[i] += (nodeTarget - trailW[i]) * relax;
    }

    for (let i = 0; i < TRAIL_LEN; i++) {
      trailUniform[i * 3] = trailX[i];
      trailUniform[i * 3 + 1] = trailY[i];
      trailUniform[i * 3 + 2] = Math.max(0, trailW[i]);
    }

    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, artTex);
    gl.uniform1i(locs.art, 0);
    gl.uniform2f(locs.res, canvas.width, canvas.height);
    gl.uniform1f(locs.time, t);
    gl.uniform1f(locs.dark, isSumi ? 1.0 : 0.0);
    gl.uniform1f(locs.ribFreq, FLUTED_GLASS_PRESET.ribFreq);
    gl.uniform1f(locs.ribWarp, FLUTED_GLASS_PRESET.ribWarp);
    gl.uniform1f(locs.driftSpeed, FLUTED_GLASS_PRESET.driftSpeed);
    gl.uniform1f(locs.contactRadius, FLUTED_GLASS_PRESET.contactRadius);
    gl.uniform1f(locs.recoveryIrreg, FLUTED_GLASS_PRESET.recoveryIrreg);
    gl.uniform1f(locs.refraction, FLUTED_GLASS_PRESET.refraction);
    gl.uniform1f(locs.frostBlur, FLUTED_GLASS_PRESET.frostBlur);
    gl.uniform1f(locs.chroma, FLUTED_GLASS_PRESET.chroma);
    gl.uniform1f(locs.frostVeil, FLUTED_GLASS_PRESET.frostVeil);
    gl.uniform3fv(locs.trail, trailUniform);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    rafId = requestAnimationFrame(renderFrame);
  };

  const startLoop = () => {
    if (destroyed || !isActive || rafId !== null) return;
    lastNow = performance.now();
    rafId = requestAnimationFrame(renderFrame);
  };

  const stopLoop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  startLoop();

  return {
    setTheme(nextSumi: boolean) {
      if (destroyed) return;
      isSumi = nextSumi;
      uploadCover();
    },
    updatePoster(nextData: CoverPosterData) {
      if (destroyed) return;
      posterData = nextData;
      uploadCover();
    },
    triggerBreath() {
      if (destroyed) return;
      coverState.breathActive = true;
      coverState.breathPhase = 0.0;
      if (isActive) startLoop();
    },
    setActive(active: boolean) {
      if (destroyed) return;
      isActive = active;
      if (isActive) {
        onResize();
        startLoop();
      } else {
        stopLoop();
      }
    },
    setPointer(normX: number, normY: number) {
      if (destroyed || !isActive) return;
      coverState.inStage = true;
      coverState.breathActive = false;
      coverState.mx = Math.max(0, Math.min(1, normX));
      coverState.my = Math.max(0, Math.min(1, normY));
    },
    setPointerDown(down: boolean) {
      if (destroyed) return;
      coverState.down = down;
      if (down) {
        coverState.inStage = true;
        coverState.breathActive = false;
      }
    },
    setPointerInside(inside: boolean) {
      if (destroyed) return;
      coverState.inStage = inside;
      if (!inside) coverState.down = false;
    },
    destroy() {
      destroyed = true;
      stopLoop();
      window.removeEventListener('resize', onResize);
      gl.deleteTexture(artTex);
      gl.deleteBuffer(vertexBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}
