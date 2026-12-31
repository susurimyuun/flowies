(() => {
  "use strict";

  const canvas = document.getElementById("ascii-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const timerEl = document.getElementById("timer-text");
  const lettersEl = document.getElementById("stat-letters");
  const coloursEl = document.getElementById("stat-colours");
  const replayBtn = document.getElementById("replay-btn");
  const toggleModeBtn = document.getElementById("toggle-mode-btn");
  const greetingOverlay = document.getElementById("greeting-overlay");
  const doodlesLayer = document.getElementById("doodles-layer");

  let flowersOnlyMode = false;
  let greetingPopped = false;
  let bgGrad = null;

  // Lightweight New Year particle system (ambient stardust + gentle celebratory sparkle bursts)
  const PARTICLE_COLORS = [
    [248, 224, 166], // warm champagne gold
    [246, 236, 255], // pearlescent white
    [216, 146, 255], // soft luminous lavender
    [238, 126, 232], // orchid sparkle
    [255, 240, 198], // bright starlight gold
  ];

  const ambientParticles = [];
  const burstParticles = [];
  let nextBurstTime = 0.6;
  let lastParticleTick = performance.now();

  function initAmbientParticles() {
    ambientParticles.length = 0;
    const count = 48;
    for (let i = 0; i < count; i++) {
      const col = PARTICLE_COLORS[i % PARTICLE_COLORS.length];
      ambientParticles.push({
        x: Math.random(),
        y: Math.random(),
        vy: 0.018 + Math.random() * 0.032,
        vx: (Math.random() - 0.5) * 0.012,
        size: 1.2 + Math.random() * 2.1,
        phase: Math.random() * Math.PI * 2,
        speed: 1.8 + Math.random() * 2.8,
        star: Math.random() > 0.58,
        r: col[0],
        g: col[1],
        b: col[2],
      });
    }
  }

  function spawnSparkleBurst() {
    // Place delicate bursts in the upper/side framing around the greeting and bouquet
    const bx = 0.14 + Math.random() * 0.72;
    const by = 0.08 + Math.random() * 0.34;
    const count = 18 + Math.floor(Math.random() * 10);
    const colA = PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)];
    const colB = PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)];

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
      const spd = 0.045 + Math.random() * 0.095;
      const col = (i & 1) === 0 ? colA : colB;
      burstParticles.push({
        x: bx,
        y: by,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.85,
        age: 0,
        life: 1.1 + Math.random() * 0.8,
        size: 1.4 + Math.random() * 1.9,
        r: col[0],
        g: col[1],
        b: col[2],
      });
    }
  }

  function drawParticles(t, dt) {
    if (flowersOnlyMode) return;

    const w = canvas.width;
    const h = canvas.height;
    const minDim = Math.min(w, h);

    // Trigger occasional delicate New Year sparkle bursts
    if (t >= nextBurstTime) {
      spawnSparkleBurst();
      nextBurstTime = t + 1.5 + Math.random() * 1.6;
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // 1. Floating stardust & twinkling sparkles
    for (let i = 0; i < ambientParticles.length; i++) {
      const p = ambientParticles[i];
      p.y -= p.vy * dt;
      p.x += (p.vx + Math.sin(t * 0.7 + p.phase) * 0.005) * dt;
      if (p.y < -0.02) {
        p.y = 1.02;
        p.x = Math.random();
      }
      if (p.x < -0.02) p.x = 1.02;
      if (p.x > 1.02) p.x = -0.02;

      const twinkle = 0.32 + 0.68 * (0.5 + 0.5 * Math.sin(t * p.speed + p.phase));
      const px = p.x * w;
      const py = p.y * h;
      const rad = p.size * (minDim / 780);

      // Soft halo
      ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${(twinkle * 0.28).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, rad * 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Bright core
      ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${(twinkle * 0.92).toFixed(3)})`;
      if (p.star && twinkle > 0.62) {
        const arm = rad * 2.6;
        ctx.fillRect(px - arm, py - 0.6, arm * 2, 1.2);
        ctx.fillRect(px - 0.6, py - arm, 1.2, arm * 2);
      } else {
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Celebratory firework/sparkle bursts
    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const bp = burstParticles[i];
      bp.age += dt;
      if (bp.age >= bp.life) {
        burstParticles.splice(i, 1);
        continue;
      }
      const prog = bp.age / bp.life;
      const drag = Math.pow(0.96, dt * 30);
      bp.vx *= drag;
      bp.vy = bp.vy * drag + 0.024 * dt; // gentle gravity drift
      bp.x += bp.vx * dt;
      bp.y += bp.vy * dt;

      const alpha = (1 - prog) * (1 - prog);
      const px = bp.x * w;
      const py = bp.y * h;
      const rad = bp.size * (1 - 0.4 * prog) * (minDim / 780);

      ctx.fillStyle = `rgba(${bp.r},${bp.g},${bp.b},${(alpha * 0.30).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, rad * 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(${bp.r},${bp.g},${bp.b},${(alpha * 0.95).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  const RAMP = " .'`^,:;i!lI><~+_-?1tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@";
  const EDGE_CHARS = ["|", "-", "/", "\\"];
  const ALL_CHARS = RAMP + EDGE_CHARS.join("");

  const KEY_LIGHT = normalize3(-0.48, -0.58, 0.65);

  const PALETTES = [
    {
      stripe: [152, 22, 196],
      body: [204, 102, 242],
      edge: [248, 238, 255],
      speckle: [78, 8, 96],
      throat: [168, 228, 118],
    },
    {
      stripe: [128, 26, 212],
      body: [184, 108, 246],
      edge: [242, 234, 255],
      speckle: [62, 10, 108],
      throat: [158, 222, 116],
    },
    {
      stripe: [184, 24, 168],
      body: [224, 106, 218],
      edge: [252, 240, 252],
      speckle: [94, 8, 82],
      throat: [176, 232, 116],
    },
    {
      stripe: [166, 76, 224],
      body: [220, 174, 248],
      edge: [252, 248, 255],
      speckle: [96, 22, 124],
      throat: [174, 230, 124],
    },
    {
      stripe: [158, 20, 178],
      body: [206, 92, 226],
      edge: [248, 236, 252],
      speckle: [82, 8, 88],
      throat: [166, 226, 112],
    },
  ];

  const STEM_THEME = [
    [12, 48, 20],
    [32, 118, 50],
    [72, 188, 92],
    [144, 232, 148],
  ];

  const POT_THEME = [
    [28, 12, 48],
    [88, 40, 128],
    [164, 114, 208],
    [234, 214, 250],
  ];
  const POT_BAND_COLOR = [238, 214, 174];

  const LILIES = [
    {
      x: 0.01, y: -0.72, z: 0.14, scale: 0.25,
      yaw: 0.12, pitch: -0.26, roll: 0.08, bendX: -0.05, palette: 0,
      stemStart: 0.15, stemDur: 2.3, bloomStart: 2.1, bloomDur: 3.4, phase: 0.18,
    },
    {
      x: -0.52, y: -0.58, z: 0.05, scale: 0.23,
      yaw: -0.36, pitch: -0.22, roll: -0.34, bendX: -0.18, palette: 3,
      stemStart: 0.25, stemDur: 2.4, bloomStart: 2.5, bloomDur: 3.5, phase: 1.05,
    },
    {
      x: 0.50, y: -0.54, z: 0.06, scale: 0.235,
      yaw: 0.44, pitch: -0.20, roll: 0.28, bendX: 0.18, palette: 1,
      stemStart: 0.30, stemDur: 2.3, bloomStart: 2.8, bloomDur: 3.4, phase: 2.05,
    },
    {
      x: -0.34, y: -0.18, z: 0.30, scale: 0.275,
      yaw: -0.14, pitch: -0.05, roll: -0.14, bendX: -0.14, palette: 2,
      stemStart: 0.20, stemDur: 2.1, bloomStart: 1.9, bloomDur: 3.2, phase: 0.55,
    },
    {
      x: 0.19, y: -0.22, z: 0.25, scale: 0.26,
      yaw: 0.16, pitch: -0.08, roll: 0.12, bendX: 0.06, palette: 0,
      stemStart: 0.26, stemDur: 2.2, bloomStart: 2.3, bloomDur: 3.3, phase: 1.52,
    },
    {
      x: -0.80, y: -0.16, z: 0.02, scale: 0.215,
      yaw: -0.52, pitch: -0.06, roll: -0.40, bendX: -0.30, palette: 1,
      stemStart: 0.40, stemDur: 2.4, bloomStart: 3.3, bloomDur: 3.3, phase: 2.75,
    },
    {
      x: 0.78, y: -0.12, z: 0.02, scale: 0.22,
      yaw: 0.50, pitch: -0.05, roll: 0.36, bendX: 0.28, palette: 4,
      stemStart: 0.38, stemDur: 2.4, bloomStart: 3.1, bloomDur: 3.4, phase: 3.35,
    },
    {
      x: 0.50, y: 0.18, z: 0.18, scale: 0.235,
      yaw: 0.26, pitch: 0.08, roll: 0.22, bendX: 0.22, palette: 2,
      stemStart: 0.34, stemDur: 2.2, bloomStart: 2.9, bloomDur: 3.3, phase: 4.12,
    },
    {
      x: -0.56, y: 0.20, z: 0.20, scale: 0.235,
      yaw: -0.26, pitch: 0.10, roll: -0.24, bendX: -0.24, palette: 3,
      stemStart: 0.30, stemDur: 2.1, bloomStart: 2.6, bloomDur: 3.4, phase: 4.88,
    },
    {
      x: -0.08, y: 0.20, z: 0.36, scale: 0.235,
      yaw: -0.05, pitch: 0.08, roll: 0.16, bendX: -0.04, palette: 1,
      stemStart: 0.45, stemDur: 2.1, bloomStart: 3.5, bloomDur: 3.2, phase: 5.52,
    },
    {
      x: 0.26, y: 0.34, z: 0.28, scale: 0.22,
      yaw: 0.16, pitch: 0.14, roll: 0.08, bendX: 0.12, palette: 4,
      stemStart: 0.48, stemDur: 2.0, bloomStart: 3.7, bloomDur: 3.3, phase: 0.92,
    },
  ];

  const LEAVES = [
    { stemIdx: 1, u: 0.42, dir: -1, len: 0.28, arch: 0.10 },
    { stemIdx: 2, u: 0.45, dir: 1, len: 0.28, arch: 0.10 },
    { stemIdx: 5, u: 0.38, dir: -1, len: 0.30, arch: 0.12 },
    { stemIdx: 6, u: 0.36, dir: 1, len: 0.30, arch: 0.12 },
    { stemIdx: 8, u: 0.46, dir: -1, len: 0.26, arch: 0.09 },
    { stemIdx: 7, u: 0.44, dir: 1, len: 0.26, arch: 0.09 },
    { stemIdx: 9, u: 0.34, dir: -1, len: 0.24, arch: 0.08 },
    { stemIdx: 10, u: 0.32, dir: 1, len: 0.24, arch: 0.08 },
  ];

  // Offscreen canvases: crisp ASCII sheet + fast multi-mip bloom canvases (no slow ctx.filter!)
  const sheetCanvas = document.createElement("canvas");
  const sheetCtx = sheetCanvas.getContext("2d", { alpha: false });

  const bloomMidCanvas = document.createElement("canvas");
  const bloomMidCtx = bloomMidCanvas.getContext("2d", { alpha: false });

  const bloomWideCanvas = document.createElement("canvas");
  const bloomWideCtx = bloomWideCanvas.getContext("2d", { alpha: false });

  // Glyph bitmap atlas stored as flat indexed array for O(1) lookup (no Map.get in hot loop)
  let glyphW = 5;
  let glyphH = 7;
  let rampMasks = [];
  let edgeMasks = [];

  // Grid dimensions & typed buffers
  let cols = 0;
  let rows = 0;
  let cellCount = 0;
  let zBuf = null;
  let lightBuf = null;
  let rBuf = null;
  let gBuf = null;
  let bBuf = null;
  let kindBuf = null;

  // Pre-cached static ceramic pot cells (computed once on resize, copied in <0.05ms per frame)
  let potCellIdx = null;
  let potCellZ = null;
  let potCellLight = null;
  let potCellR = null;
  let potCellG = null;
  let potCellB = null;
  let potCellCount = 0;

  let sheetImg = null;
  let sheetPixels32 = null;

  // Reusable color-counting stamp table (zero GC allocation per frame)
  const colourStamp = new Int32Array(262144);
  let frameCounter = 0;

  // Pre-computed petal u-tables (invariant across frames!)
  const U_STEPS = 38;
  const V_STEPS = 13;
  const uVals = new Float32Array(U_STEPS + 1);
  const uContour = new Float32Array(U_STEPS + 1);
  const uSinPi = new Float32Array(U_STEPS + 1);
  const uCosPi = new Float32Array(U_STEPS + 1);
  const uPow155 = new Float32Array(U_STEPS + 1);
  const uPow200 = new Float32Array(U_STEPS + 1);
  const uPow205 = new Float32Array(U_STEPS + 1);
  const uPow105 = new Float32Array(U_STEPS + 1);
  const uPow300 = new Float32Array(U_STEPS + 1);
  const uThroatExp = new Float32Array(U_STEPS + 1);
  const uEdgeTip = new Float32Array(U_STEPS + 1);

  for (let iu = 0; iu <= U_STEPS; iu++) {
    const u = iu / U_STEPS;
    uVals[iu] = u;
    const belly = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.82)), 0.82);
    const tipPinch = 1.0 - 0.55 * smoothstep(0.52, 0.95, u);
    uContour[iu] = belly * tipPinch;
    uSinPi[iu] = Math.sin(Math.PI * u);
    uCosPi[iu] = Math.cos(Math.PI * u);
    uPow155[iu] = Math.pow(u, 1.55);
    uPow200[iu] = u * u;
    uPow205[iu] = Math.pow(u, 2.05);
    uPow105[iu] = Math.pow(u, 1.05);
    uPow300[iu] = u * u * u;
    uThroatExp[iu] = Math.exp(-u * 6.8);
    uEdgeTip[iu] = smoothstep(0.80, 0.98, u) * 0.85;
  }

  let centerCol = 0;
  let centerRow = 0;
  let scaleCol = 0;
  let scaleRow = 0;

  let startTime = performance.now();
  let lastFrameTime = 0;
  const TARGET_FPS = 30;
  const FRAME_INTERVAL = 1000 / TARGET_FPS;

  // Detect endianness once for fast Uint32Array RGBA writes
  const IS_LITTLE_ENDIAN = (() => {
    const b = new ArrayBuffer(4);
    new Uint32Array(b)[0] = 0x0a0b0c0d;
    return new Uint8Array(b)[0] === 0x0d;
  })();

  function normalize3(x, y, z) {
    const len = Math.hypot(x, y, z) || 1;
    return [x / len, y / len, z / len];
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function breeze(x, t) {
    const slow = Math.sin(t * 0.42 + x * 1.7);
    const quick = Math.sin(t * 1.30 + x * 5.3);
    const gust = Math.max(0, Math.sin(t * 0.21 - x));
    return 0.6 * slow + 0.1 * quick + 0.3 * gust * gust;
  }

  function sampleTheme(theme, v, out) {
    const t = clamp(v, 0, 1);
    let c0, c1, f;
    if (t < 0.38) {
      c0 = theme[0]; c1 = theme[1]; f = t / 0.38;
    } else if (t < 0.78) {
      c0 = theme[1]; c1 = theme[2]; f = (t - 0.38) / 0.40;
    } else {
      c0 = theme[2]; c1 = theme[3]; f = (t - 0.78) / 0.22;
    }
    out[0] = c0[0] + (c1[0] - c0[0]) * f;
    out[1] = c0[1] + (c1[1] - c0[1]) * f;
    out[2] = c0[2] + (c1[2] - c0[2]) * f;
  }

  function makeCharMask(tctx, w, h, ch) {
    tctx.clearRect(0, 0, w, h);
    tctx.fillStyle = "#ffffff";
    tctx.fillText(ch, w * 0.5, h * 0.54);
    const data = tctx.getImageData(0, 0, w, h).data;
    const mask = new Uint8Array(w * h);
    for (let p = 0; p < w * h; p++) {
      const a = data[p * 4 + 3];
      mask[p] = a > 18 ? Math.min(255, Math.round(a * 1.25)) : 0;
    }
    return mask;
  }

  function buildGlyphAtlas(w, h) {
    glyphW = w;
    glyphH = h;
    const tmp = document.createElement("canvas");
    tmp.width = w;
    tmp.height = h;
    const tctx = tmp.getContext("2d", { willReadFrequently: true });
    const fontSize = Math.round(h * 1.04);
    tctx.textAlign = "center";
    tctx.textBaseline = "middle";
    tctx.font = `600 ${fontSize}px ui-monospace, "JetBrains Mono", "Fira Code", Consolas, monospace`;

    rampMasks = new Array(RAMP.length);
    for (let i = 0; i < RAMP.length; i++) {
      rampMasks[i] = makeCharMask(tctx, w, h, RAMP[i]);
    }
    edgeMasks = new Array(EDGE_CHARS.length);
    for (let i = 0; i < EDGE_CHARS.length; i++) {
      edgeMasks[i] = makeCharMask(tctx, w, h, EDGE_CHARS[i]);
    }
  }

  // Pre-compute the static glazed plum-lavender ceramic pot into compact arrays on resize
  function buildPotCache() {
    clearBuffers();
    const potTopY = 0.64;
    const potBotY = 1.05;
    const potH = potBotY - potTopY;
    const potCenterZ = -0.52;

    const ySteps = 64;
    const aSteps = 76;

    // 1. Dark recessed interior opening ellipse
    for (let ir = 0; ir <= 14; ir++) {
      const rFrac = ir / 14;
      const rx = 0.255 * rFrac;
      const ry = 0.036 * rFrac;
      for (let ia = 0; ia < 52; ia++) {
        const ang = (ia / 52) * Math.PI * 2;
        const wx = Math.cos(ang) * rx;
        const wy = potTopY + 0.015 + Math.sin(ang) * ry;
        const wz = potCenterZ - 0.12 + Math.sin(ang) * 0.04;
        const col = Math.round(centerCol + wx * scaleCol);
        const row = Math.round(centerRow + wy * scaleRow);
        const shade = 0.14 + 0.08 * (1 - rFrac);
        plotCell(col, row, wz, shade, 26, 12, 40, 1);
      }
    }

    // 2. 3D lathe ceramic pot body
    for (let iy = 0; iy <= ySteps; iy++) {
      const v = iy / ySteps;
      const wy = potTopY + v * potH;

      let radius;
      if (v < 0.11) {
        const rv = v / 0.11;
        radius = 0.275 + 0.018 * Math.sin(rv * Math.PI);
      } else {
        const bv = (v - 0.11) / 0.89;
        radius = 0.260 + 0.052 * Math.sin(bv * Math.PI * 0.82) - 0.098 * Math.pow(bv, 1.35);
      }

      const dr =
        v < 0.11
          ? 0.018 * Math.cos((v / 0.11) * Math.PI) * 2.5
          : 0.052 * Math.cos(((v - 0.11) / 0.89) * Math.PI * 0.82) * 0.8 - 0.12 * v;

      const isRim = v < 0.095;
      const isGoldBand = v > 0.145 && v < 0.195;
      const isLowerGroove = v > 0.83 && v < 0.87;

      const startAng = isRim ? -Math.PI : 0;
      const endAng = Math.PI;

      for (let ia = 0; ia <= aSteps; ia++) {
        const ang = startAng + (ia / aSteps) * (endAng - startAng);
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);

        const wx = cosA * radius;
        const wyPersp = wy + sinA * 0.036 * (1 - 0.35 * v);
        const wz = potCenterZ + sinA * 0.22;

        const nx = cosA;
        const ny = -dr * 0.9 - (isRim ? 0.32 : 0);
        const nz = sinA;
        const nLen = Math.hypot(nx, ny, nz) || 1;

        const ndotl = Math.max(
          0,
          (nx / nLen) * KEY_LIGHT[0] +
            (ny / nLen) * KEY_LIGHT[1] +
            (nz / nLen) * KEY_LIGHT[2]
        );

        const spec = Math.pow(ndotl, 6.0) * 0.34;
        const rightRim = Math.pow(Math.max(0, cosA), 3.0) * 0.18;
        const bottomAO = 0.72 + 0.28 * (1 - v);

        const lum = clamp((0.18 + 0.74 * ndotl + spec + rightRim) * bottomAO, 0.10, 1.0);

        let r, g, b;
        if (isGoldBand) {
          const gShade = clamp(0.42 + 0.72 * ndotl + spec * 0.8, 0.22, 1.15);
          r = clamp(POT_BAND_COLOR[0] * gShade, 0, 255);
          g = clamp(POT_BAND_COLOR[1] * gShade, 0, 255);
          b = clamp(POT_BAND_COLOR[2] * gShade, 0, 255);
        } else {
          const colorT = clamp(lum + (isRim ? 0.14 : 0) - (isLowerGroove ? 0.16 : 0), 0.04, 1.0);
          sampleTheme(POT_THEME, colorT, tmpCol);
          r = tmpCol[0]; g = tmpCol[1]; b = tmpCol[2];
        }

        const col = Math.round(centerCol + wx * scaleCol);
        const row = Math.round(centerRow + wyPersp * scaleRow);
        plotCell(col, row, wz, lum, r | 0, g | 0, b | 0, 1);
      }
    }

    // Compact into flat arrays for ultra-fast per-frame stamp
    let count = 0;
    for (let i = 0; i < cellCount; i++) {
      if (kindBuf[i] !== 0) count++;
    }
    potCellCount = count;
    potCellIdx = new Int32Array(count);
    potCellZ = new Float32Array(count);
    potCellLight = new Float32Array(count);
    potCellR = new Uint8Array(count);
    potCellG = new Uint8Array(count);
    potCellB = new Uint8Array(count);

    let k = 0;
    for (let i = 0; i < cellCount; i++) {
      if (kindBuf[i] !== 0) {
        potCellIdx[k] = i;
        potCellZ[k] = zBuf[i];
        potCellLight[k] = lightBuf[i];
        potCellR[k] = rBuf[i];
        potCellG[k] = gBuf[i];
        potCellB[k] = bBuf[i];
        k++;
      }
    }
  }

  function stampPot(potAlpha) {
    if (potAlpha <= 0.01) return;
    if (potAlpha >= 0.999) {
      for (let k = 0; k < potCellCount; k++) {
        const idx = potCellIdx[k];
        zBuf[idx] = potCellZ[k];
        lightBuf[idx] = potCellLight[k];
        rBuf[idx] = potCellR[k];
        gBuf[idx] = potCellG[k];
        bBuf[idx] = potCellB[k];
        kindBuf[idx] = 1;
      }
    } else {
      for (let k = 0; k < potCellCount; k++) {
        const idx = potCellIdx[k];
        zBuf[idx] = potCellZ[k];
        lightBuf[idx] = potCellLight[k] * potAlpha;
        rBuf[idx] = (potCellR[k] * potAlpha) | 0;
        gBuf[idx] = (potCellG[k] * potAlpha) | 0;
        bBuf[idx] = (potCellB[k] * potAlpha) | 0;
        kindBuf[idx] = 1;
      }
    }
  }

  function resize() {
    // Cap DPR to 1.25 for crisp ASCII glyphs without 4x pixel-fill overhead on Retina/mobile
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);

    const minDim = Math.min(canvas.width, canvas.height);
    const targetCellH = clamp(Math.round(minDim / 155), 6, 8);
    const targetCellW = Math.max(4, Math.round(targetCellH * 0.66));

    if (targetCellW !== glyphW || targetCellH !== glyphH || rampMasks.length === 0) {
      buildGlyphAtlas(targetCellW, targetCellH);
    }

    cols = Math.max(60, Math.floor(canvas.width / glyphW));
    rows = Math.max(60, Math.floor(canvas.height / glyphH));
    cellCount = cols * rows;

    sheetCanvas.width = cols * glyphW;
    sheetCanvas.height = rows * glyphH;
    sheetImg = sheetCtx.createImageData(sheetCanvas.width, sheetCanvas.height);
    sheetPixels32 = new Uint32Array(sheetImg.data.buffer);

    // Two small mip canvases for GPU-accelerated bilinear bloom (replaces slow ctx.filter blur!)
    bloomMidCanvas.width = Math.max(32, Math.floor(sheetCanvas.width / 8));
    bloomMidCanvas.height = Math.max(32, Math.floor(sheetCanvas.height / 8));
    bloomMidCtx.imageSmoothingEnabled = true;

    bloomWideCanvas.width = Math.max(16, Math.floor(sheetCanvas.width / 20));
    bloomWideCanvas.height = Math.max(16, Math.floor(sheetCanvas.height / 20));
    bloomWideCtx.imageSmoothingEnabled = true;

    zBuf = new Float32Array(cellCount);
    lightBuf = new Float32Array(cellCount);
    rBuf = new Uint8Array(cellCount);
    gBuf = new Uint8Array(cellCount);
    bBuf = new Uint8Array(cellCount);
    kindBuf = new Uint8Array(cellCount);

    const aspectCell = glyphW / glyphH;
    const availH = rows * 0.405;
    const availW = (cols * 0.43) * aspectCell;
    const unit = Math.min(availH, availW);

    scaleRow = unit;
    scaleCol = unit / aspectCell;
    centerCol = cols * 0.5;
    centerRow = rows * 0.545;

    // Cache soft purple-pinkish twilight radial gradient background
    bgGrad = ctx.createRadialGradient(
      canvas.width * 0.5,
      canvas.height * 0.48,
      Math.min(canvas.width, canvas.height) * 0.04,
      canvas.width * 0.5,
      canvas.height * 0.5,
      Math.max(canvas.width, canvas.height) * 0.72
    );
    bgGrad.addColorStop(0.0, "#3a1242");
    bgGrad.addColorStop(0.38, "#250b30");
    bgGrad.addColorStop(0.75, "#14051d");
    bgGrad.addColorStop(1.0, "#0a0210");

    buildPotCache();
  }

  function clearBuffers() {
    zBuf.fill(-1e9);
    lightBuf.fill(0);
    kindBuf.fill(0);
  }

  function plotCell(col, row, z, light, r, g, b, kind) {
    if (col < 0 || col >= cols || row < 0 || row >= rows) return;
    const idx = row * cols + col;
    if (z >= zBuf[idx]) {
      zBuf[idx] = z;
      lightBuf[idx] = light;
      rBuf[idx] = r;
      gBuf[idx] = g;
      bBuf[idx] = b;
      kindBuf[idx] = kind;
    }
  }

  const tmpCol = [0, 0, 0];
  const tmpPos = [0, 0, 0];

  function evalStemPoint(lily, u, swayX, swayY, out) {
    const baseX = lily.x * 0.14;
    const baseY = 0.72;
    const baseZ = -0.54 + lily.z * 0.14;
    const tipX = lily.x + swayX;
    const tipY = lily.y + swayY;
    const tipZ = -0.44 + lily.z * 0.15;
    const ctrlX = (baseX + tipX) * 0.5 + lily.bendX * 0.60 + swayX * 0.45;
    const ctrlY = baseY * 0.46 + tipY * 0.54;
    const ctrlZ = (baseZ + tipZ) * 0.5 - 0.04;
    const inv = 1 - u;
    out[0] = inv * inv * baseX + 2 * inv * u * ctrlX + u * u * tipX;
    out[1] = inv * inv * baseY + 2 * inv * u * ctrlY + u * u * tipY;
    out[2] = inv * inv * baseZ + 2 * inv * u * ctrlZ + u * u * tipZ;
  }

  function renderStem(lily, stemProg, swayX, swayY) {
    if (stemProg <= 0.001) return;

    const baseX = lily.x * 0.14;
    const baseY = 0.72;
    const baseZ = -0.54 + lily.z * 0.14;
    const tipX = lily.x + swayX;
    const tipY = lily.y + swayY;
    const tipZ = -0.44 + lily.z * 0.15;
    const ctrlX = (baseX + tipX) * 0.5 + lily.bendX * 0.60 + swayX * 0.45;
    const ctrlY = baseY * 0.46 + tipY * 0.54;
    const ctrlZ = (baseZ + tipZ) * 0.5 - 0.04;

    const steps = 110;
    const maxStep = Math.floor(steps * stemProg);

    for (let s = 0; s <= maxStep; s++) {
      const u = s / steps;
      const inv = 1 - u;
      const px = inv * inv * baseX + 2 * inv * u * ctrlX + u * u * tipX;
      const py = inv * inv * baseY + 2 * inv * u * ctrlY + u * u * tipY;
      const pz = inv * inv * baseZ + 2 * inv * u * ctrlZ + u * u * tipZ;

      const tx = 2 * inv * (ctrlX - baseX) + 2 * u * (tipX - ctrlX);
      const ty = 2 * inv * (ctrlY - baseY) + 2 * u * (tipY - ctrlY);
      const tLen = Math.hypot(tx, ty) || 1;
      const nx2 = -ty / tLen;
      const ny2 = tx / tLen;

      const cCenter = centerCol + px * scaleCol;
      const rCenter = centerRow + py * scaleRow;
      const radiusCols = 1.05 - 0.30 * u;
      const bottomFade = smoothstep(0.0, 0.14, u);

      for (let off = -1.0; off <= 1.0; off += 0.66) {
        const c = (cCenter + nx2 * off * radiusCols + 0.5) | 0;
        const r = (rCenter + ny2 * off * radiusCols * 0.7 + 0.5) | 0;
        const nz = Math.sqrt(Math.max(0.05, 1 - off * off));
        const ndotl = Math.max(0, nx2 * off * KEY_LIGHT[0] + ny2 * off * KEY_LIGHT[1] + nz * KEY_LIGHT[2]);
        const lum = clamp((0.18 + 0.78 * ndotl) * (0.45 + 0.55 * bottomFade), 0.08, 0.96);
        sampleTheme(STEM_THEME, lum, tmpCol);
        plotCell(c, r, pz + nz * 0.015, lum * 0.82, tmpCol[0] | 0, tmpCol[1] | 0, tmpCol[2] | 0, 1);
      }
    }
  }

  function renderLeaf(leaf, lily, stemProg, swayX, swayY) {
    const leafProg = smoothstep(leaf.u, Math.min(1.0, leaf.u + 0.35), stemProg);
    if (leafProg <= 0.01) return;

    evalStemPoint(lily, leaf.u, swayX, swayY, tmpPos);
    const sx = tmpPos[0];
    const sy = tmpPos[1];
    const sz = tmpPos[2] - 0.04;
    const len = leaf.len * leafProg;
    const dir = leaf.dir;

    const uSteps = 26;
    const vSteps = 5;

    for (let iu = 0; iu <= uSteps; iu++) {
      const u = iu / uSteps;
      const px = sx + dir * len * u * 0.95;
      const py = sy - len * (0.42 * u - 0.62 * u * u) - leaf.arch * Math.sin(Math.PI * u);
      const pz = sz - 0.04 * u;
      const halfW = len * 0.13 * Math.sin(Math.PI * Math.pow(u, 0.78));

      for (let iv = -vSteps; iv <= vSteps; iv++) {
        const v = iv / vSteps;
        const col = Math.round(centerCol + (px - dir * v * halfW * 0.35) * scaleCol);
        const row = Math.round(centerRow + (py + v * halfW) * scaleRow);
        const shade = clamp(0.28 + 0.45 * (1 - Math.abs(v)) + 0.18 * (1 - u), 0.12, 0.84);
        sampleTheme(STEM_THEME, shade * 0.82, tmpCol);
        plotCell(col, row, pz, shade * 0.72, tmpCol[0] | 0, tmpCol[1] | 0, tmpCol[2] | 0, 1);
      }
    }
  }

  function renderLily(lily, t, bloom, swayX, swayY) {
    if (bloom <= 0.001) return;

    const pal = PALETTES[lily.palette % PALETTES.length];
    const cx = lily.x + swayX;
    const cy = lily.y + swayY;
    const cz = lily.z;

    const headSway = breeze(lily.x * 1.4, t + lily.phase);
    const yaw = lily.yaw + headSway * 0.075;
    const pitch = lily.pitch + headSway * 0.048;
    const roll = lily.roll + headSway * 0.055;

    const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
    const sinP = Math.sin(pitch), cosP = Math.cos(pitch);
    const sinR = Math.sin(roll), cosR = Math.cos(roll);

    // Pre-compute 3x3 rotation matrix entries once per lily (instead of 6 trig muls per sample)
    const m00 = cosY * cosR + sinY * sinP * sinR;
    const m01 = -cosY * sinR + sinY * sinP * cosR;
    const m02 = sinY * cosP;
    const m10 = cosP * sinR;
    const m11 = cosP * cosR;
    const m12 = -sinP;
    const m20 = -sinY * cosR + cosY * sinP * sinR;
    const m21 = sinY * sinR + cosY * sinP * cosR;
    const m22 = cosY * cosP;

    const openEased = smoothstep(0, 1, bloom);
    const size = lily.scale * (0.28 + 0.72 * openEased);
    const kx = KEY_LIGHT[0], ky = KEY_LIGHT[1], kz = KEY_LIGHT[2];

    const bodyR = pal.body[0], bodyG = pal.body[1], bodyB = pal.body[2];
    const strR = pal.stripe[0], strG = pal.stripe[1], strB = pal.stripe[2];
    const edgR = pal.edge[0], edgG = pal.edge[1], edgB = pal.edge[2];
    const thrR = pal.throat[0], thrG = pal.throat[1], thrB = pal.throat[2];
    const spkR = pal.speckle[0], spkG = pal.speckle[1], spkB = pal.speckle[2];

    for (let p = 0; p < 6; p++) {
      const isInner = (p & 1) === 1;
      const angle = (p * Math.PI) / 3 + lily.phase * 0.25;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      const bendSign = Math.sin(p * 2.1 + lily.phase * 1.7) >= 0 ? 1 : -1;
      const bendAmt = (0.095 + 0.045 * Math.abs(Math.cos(p * 1.7 + lily.phase))) * bendSign;

      const openAngle = (isInner ? 0.14 : 0.10) + openEased * (isInner ? 1.30 : 1.24);
      const sinOA = Math.sin(openAngle * 0.85);
      const cosOA = Math.cos(openAngle * 0.85);

      const petalLen = size * (isInner ? 1.38 : 1.30);
      const maxHalfW = petalLen * (isInner ? 0.175 : 0.155) * (0.45 + 0.55 * openEased);
      const zOffset = isInner ? 0.016 : -0.016;
      const cupScale = 0.032 * size * (0.45 + 0.55 * openEased);
      const midribScale = 0.018 * size;
      const throatBase = 0.55 + 0.45 * openEased;

      for (let iu = 0; iu <= U_STEPS; iu++) {
        const u = uVals[iu];
        const halfW = maxHalfW * uContour[iu];

        const radArch =
          u * petalLen * sinOA +
          0.14 * petalLen * openEased * uSinPi[iu] -
          0.07 * petalLen * openEased * uPow300[iu];
        const fwdArch =
          u * petalLen * cosOA -
          0.62 * petalLen * openEased * uPow205[iu] +
          zOffset;
        const sideCurve = bendAmt * petalLen * openEased * uPow155[iu];
        const gravityDroop = 0.13 * petalLen * openEased * uPow200[iu];

        const dRad =
          petalLen * sinOA +
          0.14 * Math.PI * petalLen * openEased * uCosPi[iu] -
          0.21 * petalLen * openEased * uPow200[iu];
        const dFwd =
          petalLen * cosOA -
          1.271 * petalLen * openEased * uPow105[iu];

        const nRad = -dFwd;
        const nFwd = Math.abs(dRad) + 0.06;
        const ruffleU = Math.sin(u * 13.0 + p * 2.3) * 0.018 * size * openEased;
        const stripeU = 1 - 0.35 * u;
        const throatU = uThroatExp[iu] * throatBase;
        const edgeTipU = uEdgeTip[iu];
        const canSpeckle = u > 0.14 && u < 0.64;
        const spU1 = canSpeckle ? Math.sin(u * 68.0 + p * 7.3) : 0;

        for (let iv = -V_STEPS; iv <= V_STEPS; iv++) {
          const v = iv / V_STEPS;
          const absV = v < 0 ? -v : v;
          const across = v * halfW + sideCurve;

          const expMid = Math.exp(-absV * 10.5);
          const localZ = fwdArch + (1 - v * v) * cupScale - expMid * midribScale + ruffleU * v * v;

          const lx = radArch * cosA - across * sinA;
          const ly = radArch * sinA + across * cosA + gravityDroop;
          const lz = localZ;

          const wx = cx + m00 * lx + m01 * ly + m02 * lz;
          const wy = cy + m10 * lx + m11 * ly + m12 * lz;
          const wz = cz + m20 * lx + m21 * ly + m22 * lz;

          const col = (centerCol + wx * scaleCol + 0.5) | 0;
          const row = (centerRow + wy * scaleRow + 0.5) | 0;
          if (col < 0 || col >= cols || row < 0 || row >= rows) continue;

          const idx = row * cols + col;
          if (wz < zBuf[idx]) continue; // Early Z-reject before lighting & color math!

          const dCupDv = -2 * v * cupScale + (v >= 0 ? 1 : -1) * expMid * 0.11 * size;
          const nAcr = -dCupDv * 3.8;
          const nlx = nRad * cosA - nAcr * sinA;
          const nly = nRad * sinA + nAcr * cosA;
          const nlz = nFwd;
          const invN = 1 / (Math.hypot(nlx, nly, nlz) || 1);

          const nx = (m00 * nlx + m01 * nly + m02 * nlz) * invN;
          const ny = (m10 * nlx + m11 * nly + m12 * nlz) * invN;
          const nz = (m20 * nlx + m21 * nly + m22 * nlz) * invN;

          const ndotl = Math.max(0, nx * kx + ny * ky + nz * kz);

          const stripeMix = Math.exp(-absV * 5.2) * stripeU;
          const edgeV = smoothstep(0.66, 0.94, absV);
          const edgeMix = edgeV > edgeTipU ? edgeV : edgeTipU;

          let pr = bodyR + (strR - bodyR) * stripeMix;
          let pg = bodyG + (strG - bodyG) * stripeMix;
          let pb = bodyB + (strB - bodyB) * stripeMix;

          pr += (edgR - pr) * edgeMix;
          pg += (edgG - pg) * edgeMix;
          pb += (edgB - pb) * edgeMix;

          const throatMask = throatU * Math.exp(-absV * 2.4);
          if (throatMask > 0.01) {
            pr += (thrR - pr) * throatMask;
            pg += (thrG - pg) * throatMask;
            pb += (thrB - pb) * throatMask;
          }

          let speckleDark = 0;
          if (canSpeckle && absV < 0.72) {
            if (spU1 * Math.cos(v * 34.0 + p * 4.1) > 0.72 && Math.sin(u * 96.0 - v * 28.0 + p * 3.7) > 0.25) {
              speckleDark = 0.72;
              pr += (spkR - pr) * 0.78;
              pg += (spkG - pg) * 0.78;
              pb += (spkB - pb) * 0.78;
            }
          }

          const shade = clamp(
            0.44 + 0.70 * ndotl + edgeMix * 0.22 + throatMask * 0.16 - speckleDark * 0.35,
            0.18,
            1.22
          );

          const rr = clamp((pr * shade) | 0, 0, 255);
          const gg = clamp((pg * shade) | 0, 0, 255);
          const bb = clamp((pb * shade) | 0, 0, 255);
          const lum = clamp(((0.24 * rr + 0.60 * gg + 0.16 * bb) / 255) * 0.92 + 0.12 * ndotl, 0.10, 1.0);

          zBuf[idx] = wz;
          lightBuf[idx] = lum;
          rBuf[idx] = rr;
          gBuf[idx] = gg;
          bBuf[idx] = bb;
          kindBuf[idx] = 2;
        }
      }
    }

    // Arching stamens + copper-burgundy anthers + pistil
    if (openEased > 0.24) {
      const stamenAlpha = smoothstep(0.24, 0.82, openEased);
      const stamenLen = size * 0.56 * stamenAlpha;

      for (let s = 0; s < 6; s++) {
        const ang = (s * Math.PI) / 3 + 0.32 + lily.phase * 0.25;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);

        for (let k = 0; k <= 16; k++) {
          const u = k / 16;
          const rad = stamenLen * (0.56 * u + 0.12 * Math.sin(Math.PI * u));
          const fwd = stamenLen * (0.78 * u - 0.12 * u * u) + 0.03 * size;
          const lx = rad * cosA;
          const ly = rad * sinA;
          const lz = fwd;

          const wx = cx + m00 * lx + m01 * ly + m02 * lz;
          const wy = cy + m10 * lx + m11 * ly + m12 * lz;
          const wz = cz + m20 * lx + m21 * ly + m22 * lz;

          const col = (centerCol + wx * scaleCol + 0.5) | 0;
          const row = (centerRow + wy * scaleRow + 0.5) | 0;

          if (k >= 13) {
            plotCell(col, row, wz + 0.04, 0.95, 226, 72, 46, 3);
            plotCell(col + 1, row, wz + 0.038, 0.86, 178, 42, 32, 3);
          } else {
            plotCell(col, row, wz + 0.035, 0.72 + 0.20 * u, 212, 240, 172, 3);
          }
        }
      }

      for (let k = 0; k <= 14; k++) {
        const u = k / 14;
        const lx = 0.04 * stamenLen * u;
        const ly = -0.06 * stamenLen * u;
        const lz = stamenLen * 0.92 * u + 0.03 * size;

        const wx = cx + m00 * lx + m01 * ly + m02 * lz;
        const wy = cy + m10 * lx + m11 * ly + m12 * lz;
        const wz = cz + m20 * lx + m21 * ly + m22 * lz;

        const col = (centerCol + wx * scaleCol + 0.5) | 0;
        const row = (centerRow + wy * scaleRow + 0.5) | 0;
        const isStigma = k >= 12;
        plotCell(
          col, row, wz + 0.042,
          isStigma ? 0.92 : 0.76,
          isStigma ? 210 : 184,
          isStigma ? 148 : 234,
          isStigma ? 228 : 148,
          3
        );
      }
    }
  }

  // Fast Uint32 glyph blitter
  function blitGlyphMask(col, row, mask, r, g, b) {
    const imgW = sheetCanvas.width;
    const x0 = col * glyphW;
    const y0 = row * glyphH;

    let srcIdx = 0;
    if (IS_LITTLE_ENDIAN) {
      for (let gy = 0; gy < glyphH; gy++) {
        let dstIdx = (y0 + gy) * imgW + x0;
        for (let gx = 0; gx < glyphW; gx++) {
          const a = mask[srcIdx++];
          if (a > 0) {
            const pr = (r * a) >> 8;
            const pg = (g * a) >> 8;
            const pb = (b * a) >> 8;
            sheetPixels32[dstIdx] = 0xff000000 | (pb << 16) | (pg << 8) | pr;
          }
          dstIdx++;
        }
      }
    } else {
      for (let gy = 0; gy < glyphH; gy++) {
        let dstIdx = (y0 + gy) * imgW + x0;
        for (let gx = 0; gx < glyphW; gx++) {
          const a = mask[srcIdx++];
          if (a > 0) {
            const pr = (r * a) >> 8;
            const pg = (g * a) >> 8;
            const pb = (b * a) >> 8;
            sheetPixels32[dstIdx] = (pr << 24) | (pg << 16) | (pb << 8) | 0xff;
          }
          dstIdx++;
        }
      }
    }
  }

  const stemProgs = new Float32Array(LILIES.length);
  const swayXs = new Float32Array(LILIES.length);
  const swayYs = new Float32Array(LILIES.length);

  function renderFrame(now) {
    requestAnimationFrame(renderFrame);

    if (now - lastFrameTime < FRAME_INTERVAL) return;
    lastFrameTime = now;
    frameCounter++;

    const t = (now - startTime) * 0.001;

    clearBuffers();

    // 0. Stamp cached ceramic pot (<0.05ms)
    stampPot(smoothstep(0.0, 0.7, t));

    // 1. Render 11 stems + 11 lilies
    for (let i = 0; i < LILIES.length; i++) {
      const lily = LILIES[i];
      const stemProg = smoothstep(lily.stemStart, lily.stemStart + lily.stemDur, t);
      const bloomProg = smoothstep(lily.bloomStart, lily.bloomStart + lily.bloomDur, t);

      const heightFactor = clamp((1.06 - lily.y) * 0.55, 0.15, 1.0);
      const wind = breeze(lily.x * 0.85, t);
      const swayX = wind * 0.045 * heightFactor;
      const swayY = Math.abs(wind) * 0.011 * heightFactor;

      stemProgs[i] = stemProg;
      swayXs[i] = swayX;
      swayYs[i] = swayY;

      renderStem(lily, stemProg, swayX, swayY);
      renderLily(lily, t, bloomProg, swayX, swayY);
    }

    // 1b. Render arching lily leaves
    for (let l = 0; l < LEAVES.length; l++) {
      const leaf = LEAVES[l];
      const idx = leaf.stemIdx;
      renderLeaf(leaf, LILIES[idx], stemProgs[idx], swayXs[idx], swayYs[idx]);
    }

    // 2. Clear pixel buffer to opaque pitch black in one native Uint32Array.fill
    sheetPixels32.fill(IS_LITTLE_ENDIAN ? 0xff000000 : 0x000000ff);

    // 3. Edge detection + ASCII density mapping + shimmer wave
    let activeLetters = 0;
    let uniqueCount = 0;
    const rampLen = RAMP.length - 1;
    const updateStats = (frameCounter % 3) === 0;
    const stampId = frameCounter;

    for (let row = 1; row < rows - 1; row++) {
      const rowOff = row * cols;
      for (let col = 1; col < cols - 1; col++) {
        const i = rowOff + col;
        const kind = kindBuf[i];
        if (kind === 0) continue;

        activeLetters++;

        const shim = 0.92 + 0.08 * Math.sin(t * 0.8 + i * 0.0736);
        const lum = clamp(lightBuf[i] * shim, 0.06, 1.0);

        const across = lightBuf[i + 1] - lightBuf[i - 1];
        const down = lightBuf[i + cols] - lightBuf[i - cols];
        const gradMag = (across < 0 ? -across : across) + (down < 0 ? -down : down);

        let mask;
        if (gradMag > 0.44 && kind !== 3) {
          const ang = Math.atan2(down, across);
          const absA = ang < 0 ? -ang : ang;
          if (absA < 0.39 || absA > 2.75) {
            mask = edgeMasks[0];
          } else if (absA > 1.18 && absA < 1.96) {
            mask = edgeMasks[1];
          } else if ((ang > 0 && ang < 1.57) || ang < -1.57) {
            mask = edgeMasks[2];
          } else {
            mask = edgeMasks[3];
          }
        } else {
          const idx = clamp((lum * rampLen + 0.5) | 0, 1, rampLen);
          mask = rampMasks[idx];
        }

        const r = clamp((rBuf[i] * shim + 0.5) | 0, 0, 255);
        const g = clamp((gBuf[i] * shim + 0.5) | 0, 0, 255);
        const b = clamp((bBuf[i] * shim + 0.5) | 0, 0, 255);

        if (updateStats) {
          const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
          if (colourStamp[key] !== stampId) {
            colourStamp[key] = stampId;
            uniqueCount++;
          }
        }

        blitGlyphMask(col, row, mask, r, g, b);
      }
    }

    sheetCtx.putImageData(sheetImg, 0, 0);

    // 4. Fast GPU-friendly compositing (purple-pinkish twilight bg + multi-mip bilinear bloom)
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = bgGrad || "#1a0724";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const drawX = ((canvas.width - sheetCanvas.width) * 0.5) | 0;
    const drawY = ((canvas.height - sheetCanvas.height) * 0.5) | 0;

    // Downsample to mid & wide bloom mips
    bloomMidCtx.drawImage(sheetCanvas, 0, 0, bloomMidCanvas.width, bloomMidCanvas.height);
    bloomWideCtx.drawImage(bloomMidCanvas, 0, 0, bloomWideCanvas.width, bloomWideCanvas.height);

    ctx.globalCompositeOperation = "lighter";

    // Wide atmospheric purple-pink aura (1/20 mip upscaled smoothly)
    ctx.globalAlpha = 0.36;
    ctx.drawImage(
      bloomWideCanvas,
      drawX - sheetCanvas.width * 0.05,
      drawY - sheetCanvas.height * 0.02,
      sheetCanvas.width * 1.10,
      sheetCanvas.height * 1.04
    );

    // Tighter petal bloom halo (1/8 mip upscaled smoothly)
    ctx.globalAlpha = 0.52;
    ctx.drawImage(bloomMidCanvas, drawX, drawY, sheetCanvas.width, sheetCanvas.height);

    const dt = clamp((now - lastParticleTick) * 0.001, 0.001, 0.1);
    lastParticleTick = now;

    // Crisp glowing ASCII sheet on top (pure black pixels become transparent under "lighter"!)
    ctx.globalAlpha = 1.0;
    ctx.drawImage(sheetCanvas, drawX, drawY);
    ctx.globalCompositeOperation = "source-over";

    // Trigger bendy greeting & character doodles pop-up as the lilies begin blooming (~2.0s)
    if (!greetingPopped && t >= 2.0) {
      greetingPopped = true;
      greetingOverlay.classList.add("is-popped");
      doodlesLayer.classList.add("is-popped");
    }

    // New Year celebratory sparkles & firework bursts (hidden in flowers-only mode)
    drawParticles(t, dt);

    // Update HUD smoothly
    timerEl.textContent = `${t.toFixed(2)} s`;
    if (updateStats) {
      lettersEl.textContent = activeLetters.toLocaleString();
      coloursEl.textContent = uniqueCount.toLocaleString();
    }
  }

  function resetPopAnimations() {
    greetingPopped = false;
    greetingOverlay.classList.remove("is-popped");
    doodlesLayer.classList.remove("is-popped");
    // Force reflow so CSS pop-up keyframes replay cleanly from the start
    void greetingOverlay.offsetWidth;
  }

  replayBtn.addEventListener("click", () => {
    startTime = performance.now();
    nextBurstTime = 2.0;
    burstParticles.length = 0;
    resetPopAnimations();
  });

  toggleModeBtn.addEventListener("click", () => {
    flowersOnlyMode = !flowersOnlyMode;
    greetingOverlay.classList.toggle("is-hidden", flowersOnlyMode);
    doodlesLayer.classList.toggle("is-hidden", flowersOnlyMode);
    toggleModeBtn.setAttribute("aria-pressed", String(flowersOnlyMode));
    toggleModeBtn.textContent = flowersOnlyMode ? "✦ show greeting" : "✦ flowers only";
    if (flowersOnlyMode) {
      burstParticles.length = 0;
    } else {
      nextBurstTime = (performance.now() - startTime) * 0.001 + 0.15;
    }
  });

  initAmbientParticles();
  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(renderFrame);
})();
