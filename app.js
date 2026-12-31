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

  // Upper-left key light (matches the reel's 3D lighting direction)
  const KEY_LIGHT = normalize3(-0.52, -0.62, 0.58);

  // Purplish 4-stop luminance themes: [deep, main, bright, hot]
  // Varied across rich orchid, amethyst, royal violet, lavender, and plum-rose-purple
  const THEMES = [
    // 0: Classic Vivid Orchid-Purple
    [
      [48, 10, 86],
      [164, 52, 224],
      [228, 170, 255],
      [255, 245, 206],
    ],
    // 1: Royal Amethyst-Violet
    [
      [40, 14, 92],
      [142, 62, 232],
      [216, 178, 255],
      [255, 246, 214],
    ],
    // 2: Magenta-Orchid (closest to pink-purple crossover)
    [
      [66, 12, 82],
      [196, 56, 206],
      [242, 174, 244],
      [255, 242, 198],
    ],
    // 3: Soft Pastel Lavender-Lilac
    [
      [54, 22, 98],
      [162, 94, 236],
      [230, 204, 255],
      [255, 248, 224],
    ],
    // 4: Warm Plum-Violet with Golden Throat
    [
      [62, 12, 78],
      [182, 68, 212],
      [238, 186, 248],
      [255, 236, 184],
    ],
  ];

  // Stem theme: dark forest shadow -> emerald -> bright lime-emerald highlight
  const STEM_THEME = [
    [14, 50, 22],
    [34, 124, 54],
    [76, 206, 102],
    [156, 244, 168],
  ];

  // 11 Lily Bouquet Layout
  // Coordinates are in normalized bouquet space: x in [-1, 1], y in [-1, 1] (y=-1 top, y=1 bottom)
  // Stems converge tightly at bottom-center (0, 1.06)
  const LILIES = [
    // 1. Top-Center Crown (tallest)
    {
      x: 0.00, y: -0.72, z: 0.14,
      scale: 0.235,
      yaw: 0.08, pitch: -0.20, roll: 0.10,
      bendX: -0.05,
      theme: 0,
      stemStart: 0.0, stemDur: 2.3, bloomStart: 2.0, bloomDur: 3.4,
      phase: 0.2,
    },
    // 2. Upper-Left Peak
    {
      x: -0.52, y: -0.58, z: 0.06,
      scale: 0.215,
      yaw: -0.28, pitch: -0.16, roll: -0.32,
      bendX: -0.18,
      theme: 3,
      stemStart: 0.15, stemDur: 2.4, bloomStart: 2.4, bloomDur: 3.5,
      phase: 1.1,
    },
    // 3. Upper-Right Peak (3/4 profile facing right)
    {
      x: 0.50, y: -0.54, z: 0.05,
      scale: 0.22,
      yaw: 0.34, pitch: -0.14, roll: 0.26,
      bendX: 0.18,
      theme: 1,
      stemStart: 0.22, stemDur: 2.3, bloomStart: 2.7, bloomDur: 3.4,
      phase: 2.0,
    },
    // 4. Mid-Left Hero (large focal bloom facing forward)
    {
      x: -0.34, y: -0.16, z: 0.28,
      scale: 0.265,
      yaw: -0.14, pitch: -0.05, roll: -0.16,
      bendX: -0.14,
      theme: 2,
      stemStart: 0.1, stemDur: 2.1, bloomStart: 1.8, bloomDur: 3.2,
      phase: 0.65,
    },
    // 5. Center-Core Hero (large-medium focal bloom)
    {
      x: 0.18, y: -0.20, z: 0.24,
      scale: 0.245,
      yaw: 0.12, pitch: -0.06, roll: 0.08,
      bendX: 0.06,
      theme: 0,
      stemStart: 0.18, stemDur: 2.2, bloomStart: 2.2, bloomDur: 3.3,
      phase: 1.55,
    },
    // 6. Far-Left Mid
    {
      x: -0.80, y: -0.14, z: 0.02,
      scale: 0.20,
      yaw: -0.44, pitch: -0.04, roll: -0.38,
      bendX: -0.30,
      theme: 1,
      stemStart: 0.35, stemDur: 2.4, bloomStart: 3.2, bloomDur: 3.3,
      phase: 2.7,
    },
    // 7. Far-Right Mid
    {
      x: 0.78, y: -0.10, z: 0.02,
      scale: 0.205,
      yaw: 0.42, pitch: -0.04, roll: 0.34,
      bendX: 0.28,
      theme: 4,
      stemStart: 0.32, stemDur: 2.4, bloomStart: 3.0, bloomDur: 3.4,
      phase: 3.4,
    },
    // 8. Mid-Right Inner
    {
      x: 0.50, y: 0.22, z: 0.16,
      scale: 0.225,
      yaw: 0.24, pitch: 0.08, roll: 0.20,
      bendX: 0.22,
      theme: 2,
      stemStart: 0.28, stemDur: 2.2, bloomStart: 2.8, bloomDur: 3.3,
      phase: 4.1,
    },
    // 9. Lower-Left
    {
      x: -0.58, y: 0.28, z: 0.18,
      scale: 0.225,
      yaw: -0.24, pitch: 0.10, roll: -0.26,
      bendX: -0.24,
      theme: 3,
      stemStart: 0.24, stemDur: 2.1, bloomStart: 2.5, bloomDur: 3.4,
      phase: 4.9,
    },
    // 10. Lower-Center Front
    {
      x: -0.06, y: 0.26, z: 0.34,
      scale: 0.225,
      yaw: -0.04, pitch: 0.08, roll: 0.14,
      bendX: -0.04,
      theme: 1,
      stemStart: 0.40, stemDur: 2.1, bloomStart: 3.4, bloomDur: 3.2,
      phase: 5.5,
    },
    // 11. Lower-Right Front
    {
      x: 0.26, y: 0.48, z: 0.26,
      scale: 0.21,
      yaw: 0.16, pitch: 0.14, roll: 0.10,
      bendX: 0.12,
      theme: 4,
      stemStart: 0.44, stemDur: 2.0, bloomStart: 3.6, bloomDur: 3.3,
      phase: 0.9,
    },
  ];

  // Offscreen canvases for 3-pass compositing (crisp sheet + soft haze)
  const sheetCanvas = document.createElement("canvas");
  const sheetCtx = sheetCanvas.getContext("2d", { alpha: false });

  const hazeCanvas = document.createElement("canvas");
  const hazeCtx = hazeCanvas.getContext("2d", { alpha: true });

  // Glyph bitmap atlas (alpha masks per character for blazing-fast pixel-crisp rendering)
  let glyphW = 6;
  let glyphH = 8;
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
  let kindBuf = null; // 0 = empty, 1 = stem, 2 = petal, 3 = stamen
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

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  // Non-repeating organic breeze from the reel's formula
  function breeze(x, t) {
    const slow = Math.sin(t * 0.42 + x * 1.7);
    const quick = Math.sin(t * 1.30 + x * 5.3);
    const gust = Math.max(0, Math.sin(t * 0.21 - x));
    return 0.6 * slow + 0.1 * quick + 0.3 * gust * gust;
  }

  // 4-stop color ramp interpolation: theme(deep, main, bright, hot)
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
    const fontSize = Math.round(h * 1.02);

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
        // Boost glyph alpha slightly for crisp luminous legibility on black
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

    // Choose fine glyph cell size so we get a lush, high-density ASCII grid
    // (~9,000-13,000 active letters, matching the crisp fine-grain look of the reel)
    const minDim = Math.min(canvas.width, canvas.height);
    const targetCellH = clamp(Math.round(minDim / 165), 6, 8);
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

    // Fit bouquet nicely with breathing room top and bottom
    const aspectCell = glyphW / glyphH; // ~0.68
    const availH = rows * 0.44;
    const availW = (cols * 0.44) * aspectCell;
    const unit = Math.min(availH, availW);

    scaleRow = unit;
    scaleCol = unit / aspectCell;
    centerCol = cols * 0.5;
    centerRow = rows * 0.51;
  }

  function clearBuffers() {
    zBuf.fill(-1e9);
    lightBuf.fill(0);
    kindBuf.fill(0);
  }

  // Write a shaded sample into the ASCII cell z-buffer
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

  // Rotate a 3D vector by yaw (Y), pitch (X), roll (Z)
  function rotate3(x, y, z, sinY, cosY, sinP, cosP, sinR, cosR, out) {
    // Roll around Z
    const x1 = x * cosR - y * sinR;
    const y1 = x * sinR + y * cosR;
    const z1 = z;
    // Pitch around X
    const y2 = y1 * cosP - z1 * sinP;
    const z2 = y1 * sinP + z1 * cosP;
    const x2 = x1;
    // Yaw around Y
    out[0] = x2 * cosY + z2 * sinY;
    out[1] = y2;
    out[2] = -x2 * sinY + z2 * cosY;
  }

  const tmpCol = [0, 0, 0];
  const tmpPos = [0, 0, 0];
  const tmpNrm = [0, 0, 0];

  // Render a single slender curved green stem from bottom-center bundle to flower base
  function renderStem(lily, t, stemProg, swayX, swayY) {
    if (stemProg <= 0.001) return;

    const baseX = lily.x * 0.05; // tightly bundled at bottom-center
    const baseY = 1.06;
    const baseZ = -0.58 + lily.z * 0.15;

    const tipX = lily.x + swayX;
    const tipY = lily.y + swayY;
    const tipZ = -0.42 + lily.z * 0.15; // Keep stems cleanly behind all lily heads

    // Quadratic bezier control point for natural organic stem arch
    const ctrlX = (baseX + tipX) * 0.5 + lily.bendX * 0.65 + swayX * 0.45;
    const ctrlY = baseY * 0.42 + tipY * 0.58;
    const ctrlZ = (baseZ + tipZ) * 0.5 - 0.04;

    const steps = 150;
    const maxStep = Math.floor(steps * stemProg);

    for (let s = 0; s <= maxStep; s++) {
      const u = s / steps;
      const inv = 1 - u;

      const px = inv * inv * baseX + 2 * inv * u * ctrlX + u * u * tipX;
      const py = inv * inv * baseY + 2 * inv * u * ctrlY + u * u * tipY;
      const pz = inv * inv * baseZ + 2 * inv * u * ctrlZ + u * u * tipZ;

      // Tangent for stem normal
      const tx = 2 * inv * (ctrlX - baseX) + 2 * u * (tipX - ctrlX);
      const ty = 2 * inv * (ctrlY - baseY) + 2 * u * (tipY - ctrlY);
      const tLen = Math.hypot(tx, ty) || 1;
      const nx2 = -ty / tLen;
      const ny2 = tx / tLen;

      const cCenter = centerCol + px * scaleCol;
      const rCenter = centerRow + py * scaleRow;

      // Slender stem radius (slightly thicker at bottom bundle, tapering up)
      const radiusCols = 1.15 - 0.35 * u;

      for (let off = -1.2; off <= 1.2; off += 0.55) {
        const frac = off / 1.2;
        const c = Math.round(cCenter + nx2 * off * radiusCols);
        const r = Math.round(rCenter + ny2 * off * radiusCols * 0.7);
        const nz = Math.sqrt(Math.max(0.05, 1 - frac * frac));
        const nx = nx2 * frac;
        const ny = ny2 * frac;

        const ndotl = Math.max(0, nx * KEY_LIGHT[0] + ny * KEY_LIGHT[1] + nz * KEY_LIGHT[2]);
        // Slightly dimmer at very bottom so it fades naturally into the dark edge
        const bottomFade = smoothstep(0.0, 0.14, u);
        const lum = clamp((0.18 + 0.78 * ndotl) * (0.45 + 0.55 * bottomFade), 0.08, 0.96);

        sampleTheme(STEM_THEME, lum, tmpCol);
        plotCell(
          c,
          r,
          pz + nz * 0.02,
          lum * 0.85,
          tmpCol[0],
          tmpCol[1],
          tmpCol[2],
          1
        );
      }
    }
  }

  // Render a single 3D 6-petal lily (smoothly transitioning from tight bud to full open star bloom)
  function renderLily(lily, t, bloom, swayX, swayY) {
    if (bloom <= 0.001) return;

    const theme = THEMES[lily.theme % THEMES.length];
    const cx = lily.x + swayX;
    const cy = lily.y + swayY;
    const cz = lily.z;

    // Gentle breeze rotation on the flower head itself
    const headSway = breeze(lily.x * 1.4, t + lily.phase);
    const yaw = lily.yaw + headSway * 0.08;
    const pitch = lily.pitch + headSway * 0.05;
    const roll = lily.roll + headSway * 0.06;

    const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
    const sinP = Math.sin(pitch), cosP = Math.cos(pitch);
    const sinR = Math.sin(roll), cosR = Math.cos(roll);

    // Overall bud -> full bloom scale
    const openEased = smoothstep(0, 1, bloom);
    const size = lily.scale * (0.28 + 0.72 * openEased);

    // 6 petals: 3 inner (odd), 3 outer (even)
    const uSteps = 44;
    const vSteps = 22;

    for (let p = 0; p < 6; p++) {
      const isInner = (p % 2) === 1;
      const angle = (p * Math.PI) / 3 + lily.phase * 0.25;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      // Inner petals sit slightly further forward and open slightly wider at full bloom
      const openAngle = (isInner ? 0.16 : 0.10) + openEased * (isInner ? 1.24 : 1.18);
      const petalLen = size * (isInner ? 1.0 : 0.96);
      const maxHalfW = size * (isInner ? 0.30 : 0.27) * (0.52 + 0.48 * openEased);
      const zOffset = isInner ? 0.014 : -0.012;

      for (let iu = 0; iu <= uSteps; iu++) {
        const u = iu / uSteps;
        // Classic lily lanceolate petal profile: slender throat, graceful belly, pointed tip
        const belly = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.74)), 0.88);
        const halfW = maxHalfW * belly * (1 - 0.12 * u);

        // Radial extension and graceful recurve at petal tip
        const radial = u * petalLen * Math.sin(openAngle);
        const forward =
          u * petalLen * Math.cos(openAngle) -
          Math.pow(u, 2.3) * petalLen * 0.38 * openEased +
          zOffset;

        // Tangent along u (approximate derivative for crisp 3D shading)
        const dRad = petalLen * Math.sin(openAngle);
        const dFwd =
          petalLen * Math.cos(openAngle) -
          2.3 * Math.pow(u, 1.3) * petalLen * 0.38 * openEased;

        for (let iv = -vSteps; iv <= vSteps; iv++) {
          const v = iv / vSteps; // -1 .. 1 across width
          const across = v * halfW;

          // Cupping + central midrib crease (gives realistic lily petal light/shadow ridges)
          const absV = Math.abs(v);
          const cup = (1 - v * v) * 0.036 * size * (0.4 + 0.6 * openEased);
          const midrib = -Math.exp(-absV * 9.0) * 0.016 * size;
          const localZ = forward + cup + midrib;

          // Local 3D coordinates before flower rotation
          const lx = radial * cosA - across * sinA;
          const ly = radial * sinA + across * cosA;
          const lz = localZ;

          // Local surface normal from cross(dP/du, dP/dv)
          const dCupDv = -2 * v * 0.036 * size + (v >= 0 ? 1 : -1) * Math.exp(-absV * 9.0) * 0.09 * size;
          // In petal frame: radial axis = (cosA, sinA, 0), across axis = (-sinA, cosA, 0)
          const nRad = -dFwd;
          const nAcr = -dCupDv * 3.8;
          const nFwd = dRad;

          const nlx = nRad * cosA - nAcr * sinA;
          const nly = nRad * sinA + nAcr * cosA;
          const nlz = Math.abs(nFwd) + 0.08;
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

          // Upper-left key light + warm glowing lily throat + delicate petal vein highlights
          const ndotl = Math.max(
            0,
            tmpNrm[0] * KEY_LIGHT[0] + tmpNrm[1] * KEY_LIGHT[1] + tmpNrm[2] * KEY_LIGHT[2]
          );

          const throatGlow = Math.exp(-u * 4.4) * (0.42 + 0.34 * openEased);
          const edgeRim = Math.pow(absV, 3.0) * 0.14 * openEased;
          const midribShine = Math.exp(-absV * 11.0) * (1 - u) * 0.22;

          // Subtle darker speckles/freckles near the throat (classic stargazer/orchid lily detail)
          const speckle =
            u > 0.16 && u < 0.56 && absV < 0.55
              ? Math.sin(u * 62 + p * 7) * Math.cos(v * 34 + p * 5) > 0.86
                ? -0.14
                : 0
              : 0;

          const light = clamp(
            throatGlow + 0.14 + 0.78 * ndotl + edgeRim + midribShine + speckle,
            0.08,
            1.0
          );

          // Shift color hotter toward creamy-gold in the deep throat
          const colorVal = clamp(light * 0.88 + throatGlow * 0.42, 0.06, 1.0);
          sampleTheme(theme, colorVal, tmpCol);

          plotCell(col, row, wz, light, tmpCol[0], tmpCol[1], tmpCol[2], 2);
        }
      }
    }

    // Glowing stamens & golden anthers in the center once the lily begins opening
    if (openEased > 0.28) {
      const stamenAlpha = smoothstep(0.28, 0.85, openEased);
      const stamenLen = size * 0.42 * stamenAlpha;

      for (let s = 0; s < 6; s++) {
        const ang = (s * Math.PI) / 3 + 0.28 + lily.phase * 0.25;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);

        for (let k = 0; k <= 12; k++) {
          const u = k / 12;
          const rad = u * stamenLen * 0.62;
          const fwd = u * stamenLen * 0.82 + 0.04 * size;
          const lx = rad * cosA;
          const ly = rad * sinA;
          const lz = fwd;

          rotate3(lx, ly, lz, sinY, cosY, sinP, cosP, sinR, cosR, tmpPos);
          const col = Math.round(centerCol + (cx + tmpPos[0]) * scaleCol);
          const row = Math.round(centerRow + (cy + tmpPos[1]) * scaleRow);

          const isAnther = k >= 10;
          const light = isAnther ? 1.0 : 0.78 + 0.18 * u;
          const r = isAnther ? 255 : 255;
          const g = isAnther ? 244 : 230;
          const b = isAnther ? 190 : 210;

          plotCell(col, row, cz + tmpPos[2] + 0.025, light, r, g, b, 3);
        }
      }
    }
  }

  // Blit a single glyph from the alpha mask atlas into sheetPixels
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

    // 1. Render all 11 stems + 11 lilies into the 3D ASCII z-buffer
    for (let i = 0; i < LILIES.length; i++) {
      const lily = LILIES[i];
      const stemProg = smoothstep(lily.stemStart, lily.stemStart + lily.stemDur, t);
      const bloomProg = smoothstep(lily.bloomStart, lily.bloomStart + lily.bloomDur, t);

      // Height-weighted breeze sway (anchored at bottom bundle, freer at top)
      const heightFactor = clamp((1.06 - lily.y) * 0.55, 0.15, 1.0);
      const wind = breeze(lily.x * 0.85, t);
      const swayX = wind * 0.048 * heightFactor;
      const swayY = Math.abs(wind) * 0.012 * heightFactor;

      renderStem(lily, t, stemProg, swayX, swayY);
      renderLily(lily, t, bloomProg, swayX, swayY);
    }

    // 2. Clear pixel buffer to pure pitch black (#000000)
    sheetPixels.fill(0);
    // Set alpha to 255 for opaque black canvas
    for (let p = 3; p < sheetPixels.length; p += 4) {
      sheetPixels[p] = 255;
    }

    // 3. Edge detection + ASCII density mapping + shimmer wave (matches AsciiWall.java)
    let activeLetters = 0;
    const uniqueColours = new Set();
    const rampLen = RAMP.length - 1;

    for (let row = 1; row < rows - 1; row++) {
      const rowOff = row * cols;
      for (let col = 1; col < cols - 1; col++) {
        const i = rowOff + col;
        if (kindBuf[i] === 0) continue;

        activeLetters++;

        // Shimmer wave across ASCII cells
        const shim = 0.90 + 0.10 * Math.sin(t * 0.8 + i * 0.0736);
        const lum = clamp(lightBuf[i] * shim, 0.05, 1.0);

        // Finite-difference directional edge strokes
        const across = lightBuf[i + 1] - lightBuf[i - 1];
        const down = lightBuf[i + cols] - lightBuf[i - cols];
        const gradMag = Math.abs(across) + Math.abs(down);

        let ch;
        if (gradMag > 0.42 && kindBuf[i] !== 3) {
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

        // Quantize slightly when counting unique colours (matches the reel's ~2,000 colours readout)
        uniqueColours.add(((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2));

        blitGlyph(col, row, ch, r, g, b);
      }
    }

    sheetCtx.putImageData(sheetImg, 0, 0);

    // 4. Composite passes onto display canvas:
    //    Pass A: Pitch black base
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const drawX = Math.floor((canvas.width - sheetCanvas.width) * 0.5);
    const drawY = Math.floor((canvas.height - sheetCanvas.height) * 0.5);

    //    Pass B: Downsampled soft bloom haze (outer purplish glow)
    hazeCtx.clearRect(0, 0, hazeCanvas.width, hazeCanvas.height);
    hazeCtx.drawImage(sheetCanvas, 0, 0, hazeCanvas.width, hazeCanvas.height);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // Subtle wide horizontal atmospheric streak (like the faint horizontal glow in the reel)
    ctx.filter = "blur(28px)";
    ctx.globalAlpha = 0.42;
    ctx.drawImage(
      hazeCanvas,
      drawX - sheetCanvas.width * 0.08,
      drawY,
      sheetCanvas.width * 1.16,
      sheetCanvas.height
    );

    // Tighter luminous petal bloom halo
    ctx.filter = "blur(11px)";
    ctx.globalAlpha = 0.72;
    ctx.drawImage(hazeCanvas, drawX, drawY, sheetCanvas.width, sheetCanvas.height);

    //    Pass C: Crisp glowing ASCII sheet on top
    ctx.filter = "none";
    ctx.globalAlpha = 1.0;
    ctx.drawImage(sheetCanvas, drawX, drawY);

    //    Pass D: Subtle horizontal scanline shimmer across the dark canvas
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
    for (let y = 0; y < canvas.height; y += 4) {
      ctx.fillRect(0, y, canvas.width, 1);
    }
    ctx.restore();

    // Update HUD stats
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
