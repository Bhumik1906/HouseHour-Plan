/**
 * Lightweight Canvas 2D projected point-cloud fallback for the fluted jade cup.
 * Runs cleanly with zero WebGL / zero Three.js when WebGL is disabled or lost.
 * Matches the same default pose (yaw 0.19, elev 0.53, roll 0.095) and supports
 * drag, arrow keys, Home reset, and smooth Porcelain ↔ Particle switching.
 */

export interface Canvas2DCupController {
  setOrientation: (yaw: number, elev: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

interface CloudPoint {
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
  size: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildCupCloud(): CloudPoint[] {
  const rng = mulberry32(20270106);
  const pts: CloudPoint[] = [];

  // Cup fluted body (44 flutes)
  const bodyCount = 920;
  for (let i = 0; i < bodyCount; i++) {
    const t = rng();
    const ang = rng() * Math.PI * 2;
    const flute = Math.sin(ang * 44) * 0.022;
    const rad = 0.56 + 0.34 * Math.pow(t, 0.72) + flute;
    const y = -0.58 + t * 1.18;
    const shade = 0.72 + 0.28 * Math.sin(ang * 44);
    pts.push({
      x: Math.cos(ang) * rad,
      y,
      z: Math.sin(ang) * rad,
      r: Math.round(78 * shade + 12),
      g: Math.round(138 * shade + 16),
      b: Math.round(115 * shade + 12),
      size: 1.55,
    });
  }

  // Ivory lip & gold top band
  for (let i = 0; i < 220; i++) {
    const ang = (i / 220) * Math.PI * 2;
    const isGold = i % 3 === 0;
    const rad = 0.9;
    pts.push({
      x: Math.cos(ang) * rad,
      y: isGold ? 0.53 : 0.6,
      z: Math.sin(ang) * rad,
      r: isGold ? 238 : 246,
      g: isGold ? 213 : 240,
      b: isGold ? 156 : 226,
      size: isGold ? 1.85 : 1.7,
    });
  }

  // Coffee surface & heart rosetta
  for (let i = 0; i < 380; i++) {
    const u = Math.sqrt(rng()) * 0.84;
    const ang = rng() * Math.PI * 2;
    const x = Math.cos(ang) * u;
    const z = Math.sin(ang) * u;
    // Heart region near center
    const hx = x / 0.32;
    const hz = -(z - 0.06) / 0.32;
    const eq = Math.pow(hx * hx + hz * hz - 1, 3) - hx * hx * hz * hz * hz;
    const isFoam = eq <= 0.06;
    pts.push({
      x,
      y: 0.54,
      z,
      r: isFoam ? 242 : 132,
      g: isFoam ? 232 : 82,
      b: isFoam ? 210 : 48,
      size: isFoam ? 1.75 : 1.35,
    });
  }

  // Swept handle
  for (let i = 0; i < 160; i++) {
    const s = i / 159;
    const a = -Math.PI * 0.45 + s * Math.PI * 0.92;
    const hx = 0.84 + Math.cos(a) * 0.46;
    const hy = 0.08 + Math.sin(a) * 0.42;
    pts.push({
      x: hx + (rng() - 0.5) * 0.05,
      y: hy + (rng() - 0.5) * 0.05,
      z: (rng() - 0.5) * 0.14,
      r: 222,
      g: 196,
      b: 142,
      size: 1.5,
    });
  }

  // Matching wide saucer + gold edge
  for (let i = 0; i < 420; i++) {
    const isEdge = i < 140;
    const ang = isEdge ? (i / 140) * Math.PI * 2 : rng() * Math.PI * 2;
    const rad = isEdge ? 1.48 : 0.62 + rng() * 0.86;
    const y = -0.68 + Math.pow((rad - 0.55) / 0.95, 2) * 0.16;
    pts.push({
      x: Math.cos(ang) * rad,
      y,
      z: Math.sin(ang) * rad,
      r: isEdge ? 238 : 66,
      g: isEdge ? 213 : 114,
      b: isEdge ? 156 : 96,
      size: isEdge ? 1.75 : 1.4,
    });
  }

  return pts;
}

const SHARED_CLOUD = buildCupCloud();

export function createCanvas2DCup(
  canvas: HTMLCanvasElement,
  initialWidth: number,
  initialHeight: number
): Canvas2DCupController {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D unavailable");
  }

  let width = Math.max(240, Math.round(initialWidth));
  let height = Math.max(240, Math.round(initialHeight));
  let yaw = 0.19;
  let elev = 0.53;
  const roll = 0.095;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  function configureSize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }

  function render() {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const cx = width * 0.5;
    const cy = height * 0.53;
    const scale = Math.min(width, height) * 0.27;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosE = Math.cos(elev);
    const sinE = Math.sin(elev);
    const cosR = Math.cos(roll);
    const sinR = Math.sin(roll);

    // Subtle soft ground shadow ellipse
    const grad = ctx.createRadialGradient(cx, cy + scale * 0.9, 6, cx, cy + scale * 0.9, scale * 1.45);
    grad.addColorStop(0, "rgba(2, 11, 9, 0.55)");
    grad.addColorStop(1, "rgba(2, 11, 9, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + scale * 0.9, scale * 1.45, scale * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Project points back-to-front
    const projected = SHARED_CLOUD.map((p) => {
      // Yaw around Y
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.x * sinY + p.z * cosY;
      // Elevation around X
      const y2 = p.y * cosE - z1 * sinE;
      const z2 = p.y * sinE + z1 * cosE;
      // Subtle roll
      const x3 = x1 * cosR - y2 * sinR;
      const y3 = x1 * sinR + y2 * cosR;
      const depth = 4.6 / (4.6 - z2);
      return {
        sx: cx + x3 * scale * depth,
        sy: cy - y3 * scale * depth,
        z: z2,
        r: p.r,
        g: p.g,
        b: p.b,
        size: p.size * depth,
      };
    });

    projected.sort((a, b) => a.z - b.z);

    for (const p of projected) {
      const alpha = Math.max(0.28, Math.min(0.95, 0.6 + p.z * 0.28));
      ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  configureSize();
  render();

  return {
    setOrientation(nextYaw, nextElev) {
      yaw = nextYaw;
      elev = Math.max(0.255, Math.min(0.88, nextElev));
      render();
    },
    resize(nextW, nextH) {
      width = Math.max(240, Math.round(nextW));
      height = Math.max(240, Math.round(nextH));
      configureSize();
      render();
    },
    dispose() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
