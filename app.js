(() => {
  "use strict";

  const canvas = document.getElementById("ascii-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const timerEl = document.getElementById("timer-text");
  const lettersEl = document.getElementById("stat-letters");
  const coloursEl = document.getElementById("stat-colours");
  const replayBtn = document.getElementById("replay-btn");

  // Density ramp from faintest dot to brightest dense glyph
  const RAMP = " .'`^,:;i!lI><~+_-?1tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@";
  const EDGE_CHARS = ["|", "-", "/", "\\"];
  const ALL_CHARS = RAMP + EDGE_CHARS.join("");

  // Upper-left key light for rich 3D trumpet & petal curvature
  const KEY_LIGHT = normalize3(-0.48, -0.58, 0.65);

  // Purplish Stargazer Lily palettes:
  // stripe = deep central midrib stripe, body = mid petal, edge = crisp white/lilac margin,
  // speckle = dark plum freckles, throat = fresh lime-green lily center star
  const PALETTES = [
    // 0: Classic Purple Stargazer (rich orchid-violet stripe, crisp lavender-white edge)
    {
      stripe: [152, 22, 196],
      body: [204, 102, 242],
      edge: [248, 238, 255],
      speckle: [78, 8, 96],
      throat: [168, 228, 118],
    },
    // 1: Deep Royal Amethyst Stargazer
    {
      stripe: [128, 26, 212],
      body: [184, 108, 246],
      edge: [242, 234, 255],
      speckle: [62, 10, 108],
      throat: [158, 222, 116],
    },
    // 2: Magenta-Orchid Stargazer (purplish-pink crossover like photo 1 & 3)
    {
      stripe: [184, 24, 168],
      body: [224, 106, 218],
      edge: [252, 240, 252],
      speckle: [94, 8, 82],
      throat: [176, 232, 116],
    },
    // 3: Soft White-Lavender Oriental Lily (delicate pale blush-lilac like photo 4 & 5)
    {
      stripe: [166, 76, 224],
      body: [220, 174, 248],
      edge: [252, 248, 255],
      speckle: [96, 22, 124],
      throat: [174, 230, 124],
    },
    // 4: Plum-Violet Stargazer
    {
      stripe: [158, 20, 178],
      body: [206, 92, 226],
      edge: [248, 236, 252],
      speckle: [82, 8, 88],
      throat: [166, 226, 112],
    },
  ];

  // Stem & leaf green ramp
  const STEM_THEME = [
    [12, 48, 20],
    [32, 118, 50],
    [72, 188, 92],
    [144, 232, 148],
  ];

  // Glazed plum-lavender ceramic pot palette (harmonizes with the purple lilies)
  const POT_THEME = [
    [28, 12, 48],     // deep midnight-plum shadow
    [88, 40, 128],    // smoked amethyst-violet body
    [164, 114, 208],  // satin lavender-lilac lit curve
    [234, 214, 250],  // soft pearlescent ceramic highlight
  ];
  const POT_BAND_COLOR = [238, 214, 174]; // warm champagne-gold accent band

  // 11 Lily Bouquet Layout (arranged above the ceramic pot with natural 3D angles)
  const LILIES = [
    // 1. Top-Center Crown (tallest, tilted slightly upward)
    {
      x: 0.01, y: -0.72, z: 0.14,
      scale: 0.25,
      yaw: 0.12, pitch: -0.26, roll: 0.08,
      bendX: -0.05,
      palette: 0,
      stemStart: 0.15, stemDur: 2.3, bloomStart: 2.1, bloomDur: 3.4,
      phase: 0.18,
    },
    // 2. Upper-Left Peak (tilted outward left)
    {
      x: -0.52, y: -0.58, z: 0.05,
      scale: 0.23,
      yaw: -0.36, pitch: -0.22, roll: -0.34,
      bendX: -0.18,
      palette: 3,
      stemStart: 0.25, stemDur: 2.4, bloomStart: 2.5, bloomDur: 3.5,
      phase: 1.05,
    },
    // 3. Upper-Right Peak (3/4 trumpet profile facing right)
    {
      x: 0.50, y: -0.54, z: 0.06,
      scale: 0.235,
      yaw: 0.44, pitch: -0.20, roll: 0.28,
      bendX: 0.18,
      palette: 1,
      stemStart: 0.30, stemDur: 2.3, bloomStart: 2.8, bloomDur: 3.4,
      phase: 2.05,
    },
    // 4. Mid-Left Hero (large focal Stargazer facing almost straight forward)
    {
      x: -0.34, y: -0.18, z: 0.30,
      scale: 0.275,
      yaw: -0.14, pitch: -0.05, roll: -0.14,
      bendX: -0.14,
      palette: 2,
      stemStart: 0.20, stemDur: 2.1, bloomStart: 1.9, bloomDur: 3.2,
      phase: 0.55,
    },
    // 5. Center-Core Hero (large-medium focal bloom)
    {
      x: 0.19, y: -0.22, z: 0.25,
      scale: 0.26,
      yaw: 0.16, pitch: -0.08, roll: 0.12,
      bendX: 0.06,
      palette: 0,
      stemStart: 0.26, stemDur: 2.2, bloomStart: 2.3, bloomDur: 3.3,
      phase: 1.52,
    },
    // 6. Far-Left Mid (graceful outward profile)
    {
      x: -0.80, y: -0.16, z: 0.02,
      scale: 0.215,
      yaw: -0.52, pitch: -0.06, roll: -0.40,
      bendX: -0.30,
      palette: 1,
      stemStart: 0.40, stemDur: 2.4, bloomStart: 3.3, bloomDur: 3.3,
      phase: 2.75,
    },
    // 7. Far-Right Mid (graceful outward profile)
    {
      x: 0.78, y: -0.12, z: 0.02,
      scale: 0.22,
      yaw: 0.50, pitch: -0.05, roll: 0.36,
      bendX: 0.28,
      palette: 4,
      stemStart: 0.38, stemDur: 2.4, bloomStart: 3.1, bloomDur: 3.4,
      phase: 3.35,
    },
    // 8. Mid-Right Inner
    {
      x: 0.50, y: 0.18, z: 0.18,
      scale: 0.235,
      yaw: 0.26, pitch: 0.08, roll: 0.22,
      bendX: 0.22,
      palette: 2,
      stemStart: 0.34, stemDur: 2.2, bloomStart: 2.9, bloomDur: 3.3,
      phase: 4.12,
    },
    // 9. Lower-Left
    {
      x: -0.56, y: 0.20, z: 0.20,
      scale: 0.235,
      yaw: -0.26, pitch: 0.10, roll: -0.24,
      bendX: -0.24,
      palette: 3,
      stemStart: 0.30, stemDur: 2.1, bloomStart: 2.6, bloomDur: 3.4,
      phase: 4.88,
    },
    // 10. Lower-Center Front
    {
      x: -0.08, y: 0.20, z: 0.36,
      scale: 0.235,
      yaw: -0.05, pitch: 0.08, roll: 0.16,
      bendX: -0.04,
      palette: 1,
      stemStart: 0.45, stemDur: 2.1, bloomStart: 3.5, bloomDur: 3.2,
      phase: 5.52,
    },
    // 11. Lower-Right Front (positioned cleanly above the pot rim)
    {
      x: 0.26, y: 0.34, z: 0.28,
      scale: 0.22,
      yaw: 0.16, pitch: 0.14, roll: 0.08,
      bendX: 0.12,
      palette: 4,
      stemStart: 0.48, stemDur: 2.0, bloomStart: 3.7, bloomDur: 3.3,
      phase: 0.92,
    },
  ];

  // Slender arching lily leaves along the stems (behind the blooms)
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

  // Offscreen canvases for 3-pass compositing (crisp sheet + soft haze)
  const sheetCanvas = document.createElement("canvas");
  const sheetCtx = sheetCanvas.getContext("2d", { alpha: false });

  const hazeCanvas = document.createElement("canvas");
  const hazeCtx = hazeCanvas.getContext("2d", { alpha: true });

  // Glyph bitmap atlas
  let glyphW = 5;
  let glyphH = 7;
  let glyphMasks = new Map();

  // Grid dimensions & typed buffers
  let cols = 0;
  let rows = 0;
  let cellCount = 0;
  let zBuf = null;
  let lightBuf = null;
  let rBuf = null;
  let gBuf = null;
  let bBuf = null;
  let kindBuf = null; // 0 = empty, 1 = stem/leaf, 2 = petal, 3 = stamen/anther
  let sheetImg = null;
  let sheetPixels = null;

  // Viewport transform from bouquet space [-1, 1] to grid space
  let centerCol = 0;
  let centerRow = 0;
  let scaleCol = 0;
  let scaleRow = 0;

  // Timing state
  let startTime = performance.now();
  let lastFrameTime = 0;
  const TARGET_FPS = 30;
  const FRAME_INTERVAL = 1000 / TARGET_FPS;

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
      c0 = theme[0];
      c1 = theme[1];
      f = t / 0.38;
    } else if (t < 0.78) {
      c0 = theme[1];
      c1 = theme[2];
      f = (t - 0.38) / 0.40;
    } else {
      c0 = theme[2];
      c1 = theme[3];
      f = (t - 0.78) / 0.22;
    }
    out[0] = c0[0] + (c1[0] - c0[0]) * f;
    out[1] = c0[1] + (c1[1] - c0[1]) * f;
    out[2] = c0[2] + (c1[2] - c0[2]) * f;
  }

  function buildGlyphAtlas(w, h) {
    glyphW = w;
    glyphH = h;
    glyphMasks = new Map();

    const tmp = document.createElement("canvas");
    tmp.width = w;
    tmp.height = h;
    const tctx = tmp.getContext("2d", { willReadFrequently: true });
    const fontSize = Math.round(h * 1.04);

    tctx.textAlign = "center";
    tctx.textBaseline = "middle";
    tctx.font = `600 ${fontSize}px ui-monospace, "JetBrains Mono", "Fira Code", Consolas, monospace`;

    for (let i = 0; i < ALL_CHARS.length; i++) {
      const ch = ALL_CHARS[i];
      if (glyphMasks.has(ch)) continue;

      tctx.clearRect(0, 0, w, h);
      tctx.fillStyle = "#ffffff";
      tctx.fillText(ch, w * 0.5, h * 0.54);

      const data = tctx.getImageData(0, 0, w, h).data;
      const mask = new Uint8Array(w * h);
      for (let p = 0; p < w * h; p++) {
        const a = data[p * 4 + 3];
        mask[p] = a > 18 ? Math.min(255, Math.round(a * 1.25)) : 0;
      }
      glyphMasks.set(ch, mask);
    }
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);

    const minDim = Math.min(canvas.width, canvas.height);
    const targetCellH = clamp(Math.round(minDim / 170), 6, 8);
    const targetCellW = Math.max(4, Math.round(targetCellH * 0.66));

    if (targetCellW !== glyphW || targetCellH !== glyphH || glyphMasks.size === 0) {
      buildGlyphAtlas(targetCellW, targetCellH);
    }

    cols = Math.max(60, Math.floor(canvas.width / glyphW));
    rows = Math.max(60, Math.floor(canvas.height / glyphH));
    cellCount = cols * rows;

    sheetCanvas.width = cols * glyphW;
    sheetCanvas.height = rows * glyphH;
    sheetImg = sheetCtx.createImageData(sheetCanvas.width, sheetCanvas.height);
    sheetPixels = sheetImg.data;

    hazeCanvas.width = Math.max(64, Math.floor(sheetCanvas.width * 0.25));
    hazeCanvas.height = Math.max(64, Math.floor(sheetCanvas.height * 0.25));

    zBuf = new Float32Array(cellCount);
    lightBuf = new Float32Array(cellCount);
    rBuf = new Uint8Array(cellCount);
    gBuf = new Uint8Array(cellCount);
    bBuf = new Uint8Array(cellCount);
    kindBuf = new Uint8Array(cellCount);

    const aspectCell = glyphW / glyphH;
    const availH = rows * 0.425;
    const availW = (cols * 0.43) * aspectCell;
    const unit = Math.min(availH, availW);

    scaleRow = unit;
    scaleCol = unit / aspectCell;
    centerCol = cols * 0.5;
    centerRow = rows * 0.495;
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

  function rotate3(x, y, z, sinY, cosY, sinP, cosP, sinR, cosR, out) {
    const x1 = x * cosR - y * sinR;
    const y1 = x * sinR + y * cosR;
    const z1 = z;
    const y2 = y1 * cosP - z1 * sinP;
    const z2 = y1 * sinP + z1 * cosP;
    const x2 = x1;
    out[0] = x2 * cosY + z2 * sinY;
    out[1] = y2;
    out[2] = -x2 * sinY + z2 * cosY;
  }

  const tmpCol = [0, 0, 0];
  const tmpPos = [0, 0, 0];
  const tmpNrm = [0, 0, 0];

  // Evaluate a point on a lily's stem bezier curve (anchored inside the ceramic pot)
  function evalStemPoint(lily, u, swayX, swayY, out) {
    const baseX = lily.x * 0.14;
    const baseY = 0.72; // stems emerge cleanly from inside the pot opening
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

  // Render slender curved green stem emerging from inside the ceramic pot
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

    const steps = 150;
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

      for (let off = -1.1; off <= 1.1; off += 0.55) {
        const frac = off / 1.1;
        const c = Math.round(cCenter + nx2 * off * radiusCols);
        const r = Math.round(rCenter + ny2 * off * radiusCols * 0.7);
        const nz = Math.sqrt(Math.max(0.05, 1 - frac * frac));
        const nx = nx2 * frac;
        const ny = ny2 * frac;

        const ndotl = Math.max(0, nx * KEY_LIGHT[0] + ny * KEY_LIGHT[1] + nz * KEY_LIGHT[2]);
        const bottomFade = smoothstep(0.0, 0.14, u);
        const lum = clamp((0.18 + 0.78 * ndotl) * (0.45 + 0.55 * bottomFade), 0.08, 0.96);

        sampleTheme(STEM_THEME, lum, tmpCol);
        plotCell(c, r, pz + nz * 0.015, lum * 0.82, tmpCol[0], tmpCol[1], tmpCol[2], 1);
      }
    }
  }

  // Render a slender arching lily leaf attached to a stem
  function renderLeaf(leaf, lily, stemProg, swayX, swayY) {
    const leafProg = smoothstep(leaf.u, Math.min(1.0, leaf.u + 0.35), stemProg);
    if (leafProg <= 0.01) return;

    evalStemPoint(lily, leaf.u, swayX, swayY, tmpPos);
    const sx = tmpPos[0];
    const sy = tmpPos[1];
    const sz = tmpPos[2] - 0.04;

    const len = leaf.len * leafProg;
    const dir = leaf.dir;

    const uSteps = 36;
    const vSteps = 7;

    for (let iu = 0; iu <= uSteps; iu++) {
      const u = iu / uSteps;
      // Graceful arching lanceolate lily leaf curve
      const px = sx + dir * len * u * 0.95;
      const py = sy - len * (0.42 * u - 0.62 * u * u) - leaf.arch * Math.sin(Math.PI * u);
      const pz = sz - 0.04 * u;

      // Tapered leaf blade width
      const halfW = len * 0.13 * Math.sin(Math.PI * Math.pow(u, 0.78));

      for (let iv = -vSteps; iv <= vSteps; iv++) {
        const v = iv / vSteps;
        const wx = px - dir * v * halfW * 0.35;
        const wy = py + v * halfW;

        const col = Math.round(centerCol + wx * scaleCol);
        const row = Math.round(centerRow + wy * scaleRow);

        // Subtle midrib crease lighting on leaf
        const shade = clamp(0.28 + 0.45 * (1 - Math.abs(v)) + 0.18 * (1 - u), 0.12, 0.84);
        sampleTheme(STEM_THEME, shade * 0.82, tmpCol);
        plotCell(col, row, pz, shade * 0.72, tmpCol[0], tmpCol[1], tmpCol[2], 1);
      }
    }
  }

  // Render a glazed plum-lavender artisan ceramic pot holding the bouquet
  function renderPot(potAlpha) {
    if (potAlpha <= 0.01) return;

    const potTopY = 0.64;
    const potBotY = 1.05;
    const potH = potBotY - potTopY;
    const potCenterZ = -0.52;

    const ySteps = 72;
    const aSteps = 84;

    // 1. Dark recessed soil/interior opening ellipse (behind stems)
    for (let ir = 0; ir <= 16; ir++) {
      const rFrac = ir / 16;
      const rx = 0.255 * rFrac;
      const ry = 0.036 * rFrac;
      for (let ia = 0; ia < 60; ia++) {
        const ang = (ia / 60) * Math.PI * 2;
        const wx = Math.cos(ang) * rx;
        const wy = potTopY + 0.015 + Math.sin(ang) * ry;
        const wz = potCenterZ - 0.12 + Math.sin(ang) * 0.04;
        const col = Math.round(centerCol + wx * scaleCol);
        const row = Math.round(centerRow + wy * scaleRow);
        const shade = (0.14 + 0.08 * (1 - rFrac)) * potAlpha;
        plotCell(col, row, wz, shade, 26 * potAlpha, 12 * potAlpha, 40 * potAlpha, 1);
      }
    }

    // 2. Sculpted 3D lathe ceramic pot body (back rim sits behind stems, front wall sits in front of stems!)
    for (let iy = 0; iy <= ySteps; iy++) {
      const v = iy / ySteps; // 0 = top rolled rim, 1 = tapered base foot
      const wy = potTopY + v * potH;

      // Graceful artisan planter/vase profile:
      // flared rolled lip (v=0..0.11), slight neck tuck (v=0.14), rounded belly (v=0.40), tapered foot (v=1.0)
      let radius;
      if (v < 0.11) {
        const rv = v / 0.11;
        radius = 0.275 + 0.018 * Math.sin(rv * Math.PI);
      } else {
        const bv = (v - 0.11) / 0.89;
        radius = 0.260 + 0.052 * Math.sin(bv * Math.PI * 0.82) - 0.098 * Math.pow(bv, 1.35);
      }

      // Approximate slope dr/dy for 3D surface normal
      const dr =
        v < 0.11
          ? 0.018 * Math.cos((v / 0.11) * Math.PI) * 2.5
          : 0.052 * Math.cos(((v - 0.11) / 0.89) * Math.PI * 0.82) * 0.8 - 0.12 * v;

      // Subtle decorative bands on the ceramic glaze
      const isRim = v < 0.095;
      const isGoldBand = v > 0.145 && v < 0.195;
      const isLowerGroove = v > 0.83 && v < 0.87;

      // Draw full 360° for the top rim (so back rim peeks behind stems), front 180° for the pot wall
      const startAng = isRim ? -Math.PI : 0;
      const endAng = Math.PI;

      for (let ia = 0; ia <= aSteps; ia++) {
        const ang = startAng + (ia / aSteps) * (endAng - startAng);
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang); // > 0 is front wall, < 0 is back rim

        const wx = cosA * radius;
        // Slight elliptical perspective foreshortening vertically
        const wyPersp = wy + sinA * 0.036 * (1 - 0.35 * v);
        // Front wall of pot sits in front of stems (baseZ ~ -0.54) so stems emerge from inside!
        const wz = potCenterZ + sinA * 0.22;

        // 3D outward surface normal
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

        // Soft glossy ceramic specular sheen on the upper-left curve
        const spec = Math.pow(ndotl, 6.0) * 0.34;
        // Gentle rim-light on right edge so the silhouette reads cleanly against pure black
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
          const colorT = clamp(
            lum + (isRim ? 0.14 : 0) - (isLowerGroove ? 0.16 : 0),
            0.04,
            1.0
          );
          sampleTheme(POT_THEME, colorT, tmpCol);
          r = tmpCol[0];
          g = tmpCol[1];
          b = tmpCol[2];
        }

        const col = Math.round(centerCol + wx * scaleCol);
        const row = Math.round(centerRow + wyPersp * scaleRow);

        plotCell(
          col,
          row,
          wz,
          lum * potAlpha,
          Math.round(r * potAlpha),
          Math.round(g * potAlpha),
          Math.round(b * potAlpha),
          1
        );
      }
    }
  }

  // Render a botanical 3D 6-petal Stargazer lily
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

    const openEased = smoothstep(0, 1, bloom);
    const size = lily.scale * (0.28 + 0.72 * openEased);

    // 6 distinct long lanceolate petals (3 inner slightly wider, 3 outer slightly narrower & behind)
    const uSteps = 58;
    const vSteps = 20;

    for (let p = 0; p < 6; p++) {
      const isInner = (p % 2) === 1;
      const angle = (p * Math.PI) / 3 + lily.phase * 0.25;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      // Organic per-petal lateral bend direction so petals curve gracefully instead of pointing straight
      const bendSign = Math.sin(p * 2.1 + lily.phase * 1.7) >= 0 ? 1 : -1;
      const bendAmt = (0.095 + 0.045 * Math.abs(Math.cos(p * 1.7 + lily.phase))) * bendSign;

      // Trumpet unfurl angle: closed teardrop bud -> gracefully bent & recurved Stargazer petals
      const openAngle = (isInner ? 0.14 : 0.10) + openEased * (isInner ? 1.30 : 1.24);
      const petalLen = size * (isInner ? 1.38 : 1.30);
      // Slimmer petal aspect ratio so all 6 petals have wide, crisp dark spaces between them
      const maxHalfW = petalLen * (isInner ? 0.175 : 0.155) * (0.45 + 0.55 * openEased);
      const zOffset = isInner ? 0.016 : -0.016;

      for (let iu = 0; iu <= uSteps; iu++) {
        const u = iu / uSteps;

        // Authentic Oriental lily acuminate petal contour:
        // curved, fuller inner/mid belly (u~0.20..0.55) that pinches smoothly into a long pointed tip
        const belly = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.82)), 0.82);
        const tipPinch = 1.0 - 0.55 * smoothstep(0.52, 0.95, u);
        const contour = belly * tipPinch;
        const halfW = maxHalfW * contour;

        // Pronounced 3D trumpet arch + bent/recurved tip + subtle lateral organic sweep
        const radArch =
          u * petalLen * Math.sin(openAngle * 0.85) +
          0.14 * petalLen * openEased * Math.sin(Math.PI * u) -
          0.07 * petalLen * openEased * Math.pow(u, 3.0);
        const fwdArch =
          u * petalLen * Math.cos(openAngle * 0.85) -
          0.62 * petalLen * openEased * Math.pow(u, 2.05) +
          zOffset;
        const sideCurve =
          bendAmt * petalLen * openEased * Math.pow(u, 1.55);
        // Gentle downward gravity bow on the outer half of each petal
        const gravityDroop =
          0.13 * petalLen * openEased * Math.pow(u, 2.0);

        // Approximate derivatives along u for crisp 3D surface normals
        const dRad =
          petalLen * Math.sin(openAngle * 0.85) +
          0.14 * Math.PI * petalLen * openEased * Math.cos(Math.PI * u) -
          0.21 * petalLen * openEased * u * u;
        const dFwd =
          petalLen * Math.cos(openAngle * 0.85) -
          0.62 * 2.05 * petalLen * openEased * Math.pow(u, 1.05);

        for (let iv = -vSteps; iv <= vSteps; iv++) {
          const v = iv / vSteps; // -1 .. 1 across width
          const absV = Math.abs(v);
          const across = v * halfW + sideCurve;

          // Subtle organic ruffled margin + central midrib groove (classic Stargazer lily)
          const ruffle =
            Math.sin(u * 13.0 + p * 2.3) * 0.018 * size * (v * v) * openEased;
          const cup = (1 - v * v) * 0.032 * size * (0.45 + 0.55 * openEased);
          const midrib = -Math.exp(-absV * 10.5) * 0.018 * size;
          const localZ = fwdArch + cup + midrib + ruffle;

          const lx = radArch * cosA - across * sinA;
          const ly = radArch * sinA + across * cosA + gravityDroop;
          const lz = localZ;

          // Surface normal
          const dCupDv =
            -2 * v * 0.030 * size +
            (v >= 0 ? 1 : -1) * Math.exp(-absV * 10.5) * 0.11 * size;
          const nRad = -dFwd;
          const nAcr = -dCupDv * 3.8;
          const nFwd = Math.abs(dRad) + 0.06;

          const nlx = nRad * cosA - nAcr * sinA;
          const nly = nRad * sinA + nAcr * cosA;
          const nlz = nFwd;
          const nLen = Math.hypot(nlx, nly, nlz) || 1;

          rotate3(lx, ly, lz, sinY, cosY, sinP, cosP, sinR, cosR, tmpPos);
          rotate3(
            nlx / nLen,
            nly / nLen,
            nlz / nLen,
            sinY, cosY, sinP, cosP, sinR, cosR,
            tmpNrm
          );

          const wx = cx + tmpPos[0];
          const wy = cy + tmpPos[1];
          const wz = cz + tmpPos[2];

          const col = Math.round(centerCol + wx * scaleCol);
          const row = Math.round(centerRow + wy * scaleRow);

          // --- Authentic Purplish Stargazer Botanical Color Pattern ---
          // 1. Central deep-purple midrib stripe -> orchid body -> crisp white/lilac outer edge
          const stripeMix = Math.exp(-absV * 5.2) * (1 - 0.35 * u);
          const edgeMix = Math.max(
            smoothstep(0.66, 0.94, absV),
            smoothstep(0.80, 0.98, u) * 0.85
          );

          let pr = lerp(pal.body[0], pal.stripe[0], stripeMix);
          let pg = lerp(pal.body[1], pal.stripe[1], stripeMix);
          let pb = lerp(pal.body[2], pal.stripe[2], stripeMix);

          pr = lerp(pr, pal.edge[0], edgeMix);
          pg = lerp(pg, pal.edge[1], edgeMix);
          pb = lerp(pb, pal.edge[2], edgeMix);

          // 2. Fresh lime-green star throat right at the center base (signature real lily trait!)
          const throatMask = Math.exp(-u * 6.8) * Math.exp(-absV * 2.4) * (0.55 + 0.45 * openEased);
          pr = lerp(pr, pal.throat[0], throatMask);
          pg = lerp(pg, pal.throat[1], throatMask);
          pb = lerp(pb, pal.throat[2], throatMask);

          // 3. Dark plum-burgundy Stargazer speckles/freckles on inner half of petal
          let speckleDark = 0;
          if (u > 0.14 && u < 0.64 && absV < 0.72) {
            const sp1 = Math.sin(u * 68.0 + p * 7.3) * Math.cos(v * 34.0 + p * 4.1);
            const sp2 = Math.sin(u * 96.0 - v * 28.0 + p * 3.7);
            if (sp1 > 0.72 && sp2 > 0.25) {
              speckleDark = 0.72;
              pr = lerp(pr, pal.speckle[0], 0.78);
              pg = lerp(pg, pal.speckle[1], 0.78);
              pb = lerp(pb, pal.speckle[2], 0.78);
            }
          }

          // 4. 3D directional lighting + luminous white-edge rim
          const ndotl = Math.max(
            0,
            tmpNrm[0] * KEY_LIGHT[0] + tmpNrm[1] * KEY_LIGHT[1] + tmpNrm[2] * KEY_LIGHT[2]
          );

          const shade = clamp(
            0.44 + 0.70 * ndotl + edgeMix * 0.22 + throatMask * 0.16 - speckleDark * 0.35,
            0.18,
            1.22
          );

          const rr = clamp(Math.round(pr * shade), 0, 255);
          const gg = clamp(Math.round(pg * shade), 0, 255);
          const bb = clamp(Math.round(pb * shade), 0, 255);

          // Luminance drives the ASCII density glyph
          const lum = clamp(
            (0.24 * rr + 0.60 * gg + 0.16 * bb) / 255 * 0.92 + 0.12 * ndotl,
            0.10,
            1.0
          );

          plotCell(col, row, wz, lum, rr, gg, bb, 2);
        }
      }
    }

    // Prominent arching lily stamens with elongated dark rust-red / burgundy-amber anthers
    if (openEased > 0.24) {
      const stamenAlpha = smoothstep(0.24, 0.82, openEased);
      const stamenLen = size * 0.56 * stamenAlpha;

      // 6 slender arching filaments + elongated bold anthers
      for (let s = 0; s < 6; s++) {
        const ang = (s * Math.PI) / 3 + 0.32 + lily.phase * 0.25;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);

        for (let k = 0; k <= 18; k++) {
          const u = k / 18;
          // Graceful upward/outward filament curve
          const rad = stamenLen * (0.56 * u + 0.12 * Math.sin(Math.PI * u));
          const fwd = stamenLen * (0.78 * u - 0.12 * u * u) + 0.03 * size;

          const lx = rad * cosA;
          const ly = rad * sinA;
          const lz = fwd;

          rotate3(lx, ly, lz, sinY, cosY, sinP, cosP, sinR, cosR, tmpPos);
          const col = Math.round(centerCol + (cx + tmpPos[0]) * scaleCol);
          const row = Math.round(centerRow + (cy + tmpPos[1]) * scaleRow);

          const isAnther = k >= 14;
          if (isAnther) {
            // Bold elongated copper-burgundy pollen anther (just like photos 1, 2, 3!)
            plotCell(col, row, cz + tmpPos[2] + 0.04, 0.95, 226, 72, 46, 3);
            plotCell(col + 1, row, cz + tmpPos[2] + 0.038, 0.86, 178, 42, 32, 3);
          } else {
            // Slender pale lime-cream filament
            const lum = 0.72 + 0.20 * u;
            plotCell(col, row, cz + tmpPos[2] + 0.035, lum, 212, 240, 172, 3);
          }
        }
      }

      // Central pistil (slightly longer than stamens, pale green with soft plum stigma tip)
      for (let k = 0; k <= 16; k++) {
        const u = k / 16;
        const fwd = stamenLen * 0.92 * u + 0.03 * size;
        const lx = 0.04 * stamenLen * u;
        const ly = -0.06 * stamenLen * u;
        rotate3(lx, ly, fwd, sinY, cosY, sinP, cosP, sinR, cosR, tmpPos);
        const col = Math.round(centerCol + (cx + tmpPos[0]) * scaleCol);
        const row = Math.round(centerRow + (cy + tmpPos[1]) * scaleRow);
        const isStigma = k >= 14;
        plotCell(
          col,
          row,
          cz + tmpPos[2] + 0.042,
          isStigma ? 0.92 : 0.76,
          isStigma ? 210 : 184,
          isStigma ? 148 : 234,
          isStigma ? 228 : 148,
          3
        );
      }
    }
  }

  function blitGlyph(col, row, ch, r, g, b) {
    const mask = glyphMasks.get(ch);
    if (!mask) return;

    const imgW = sheetCanvas.width;
    const x0 = col * glyphW;
    const y0 = row * glyphH;

    for (let gy = 0; gy < glyphH; gy++) {
      let dstIdx = ((y0 + gy) * imgW + x0) * 4;
      let srcIdx = gy * glyphW;
      for (let gx = 0; gx < glyphW; gx++) {
        const a = mask[srcIdx++];
        if (a > 0) {
          const af = a / 255;
          sheetPixels[dstIdx] = (r * af) | 0;
          sheetPixels[dstIdx + 1] = (g * af) | 0;
          sheetPixels[dstIdx + 2] = (b * af) | 0;
          sheetPixels[dstIdx + 3] = 255;
        }
        dstIdx += 4;
      }
    }
  }

  function renderFrame(now) {
    requestAnimationFrame(renderFrame);

    if (now - lastFrameTime < FRAME_INTERVAL) return;
    lastFrameTime = now;

    const t = (now - startTime) * 0.001;
    timerEl.textContent = `${t.toFixed(2)} s`;

    clearBuffers();

    const stemProgs = new Float32Array(LILIES.length);
    const swayXs = new Float32Array(LILIES.length);
    const swayYs = new Float32Array(LILIES.length);

    // 0. Render the glazed plum-lavender ceramic pot holding the bouquet
    const potAlpha = smoothstep(0.0, 0.7, t);
    renderPot(potAlpha);

    // 1. Render all 11 stems + 11 Stargazer lilies into the 3D ASCII z-buffer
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

    // 1b. Render arching green lily leaves along the stems
    for (let l = 0; l < LEAVES.length; l++) {
      const leaf = LEAVES[l];
      const idx = leaf.stemIdx;
      renderLeaf(leaf, LILIES[idx], stemProgs[idx], swayXs[idx], swayYs[idx]);
    }

    // 2. Clear pixel buffer to pure pitch black
    sheetPixels.fill(0);
    for (let p = 3; p < sheetPixels.length; p += 4) {
      sheetPixels[p] = 255;
    }

    // 3. Edge detection + ASCII density mapping + shimmer wave
    let activeLetters = 0;
    const uniqueColours = new Set();
    const rampLen = RAMP.length - 1;

    for (let row = 1; row < rows - 1; row++) {
      const rowOff = row * cols;
      for (let col = 1; col < cols - 1; col++) {
        const i = rowOff + col;
        if (kindBuf[i] === 0) continue;

        activeLetters++;

        const shim = 0.92 + 0.08 * Math.sin(t * 0.8 + i * 0.0736);
        const lum = clamp(lightBuf[i] * shim, 0.06, 1.0);

        const across = lightBuf[i + 1] - lightBuf[i - 1];
        const down = lightBuf[i + cols] - lightBuf[i - cols];
        const gradMag = Math.abs(across) + Math.abs(down);

        let ch;
        if (gradMag > 0.44 && kindBuf[i] !== 3) {
          const ang = Math.atan2(down, across);
          const absA = Math.abs(ang);
          if (absA < 0.39 || absA > 2.75) {
            ch = "|";
          } else if (absA > 1.18 && absA < 1.96) {
            ch = "-";
          } else if ((ang > 0 && ang < 1.57) || (ang < -1.57)) {
            ch = "/";
          } else {
            ch = "\\";
          }
        } else {
          const idx = clamp(Math.round(lum * rampLen), 1, rampLen);
          ch = RAMP[idx];
        }

        const r = clamp(Math.round(rBuf[i] * shim), 0, 255);
        const g = clamp(Math.round(gBuf[i] * shim), 0, 255);
        const b = clamp(Math.round(bBuf[i] * shim), 0, 255);

        uniqueColours.add(((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2));
        blitGlyph(col, row, ch, r, g, b);
      }
    }

    sheetCtx.putImageData(sheetImg, 0, 0);

    // 4. Composite passes onto display canvas
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const drawX = Math.floor((canvas.width - sheetCanvas.width) * 0.5);
    const drawY = Math.floor((canvas.height - sheetCanvas.height) * 0.5);

    hazeCtx.clearRect(0, 0, hazeCanvas.width, hazeCanvas.height);
    hazeCtx.drawImage(sheetCanvas, 0, 0, hazeCanvas.width, hazeCanvas.height);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // Wide atmospheric purple glow
    ctx.filter = "blur(26px)";
    ctx.globalAlpha = 0.36;
    ctx.drawImage(
      hazeCanvas,
      drawX - sheetCanvas.width * 0.08,
      drawY,
      sheetCanvas.width * 1.16,
      sheetCanvas.height
    );

    // Tighter petal bloom halo
    ctx.filter = "blur(10px)";
    ctx.globalAlpha = 0.58;
    ctx.drawImage(hazeCanvas, drawX, drawY, sheetCanvas.width, sheetCanvas.height);

    // Crisp glowing ASCII sheet
    ctx.filter = "none";
    ctx.globalAlpha = 1.0;
    ctx.drawImage(sheetCanvas, drawX, drawY);

    // Subtle horizontal scanline texture
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
    for (let y = 0; y < canvas.height; y += 4) {
      ctx.fillRect(0, y, canvas.width, 1);
    }
    ctx.restore();

    lettersEl.textContent = activeLetters.toLocaleString();
    coloursEl.textContent = uniqueColours.size.toLocaleString();
  }

  replayBtn.addEventListener("click", () => {
    startTime = performance.now();
  });

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(renderFrame);
})();
