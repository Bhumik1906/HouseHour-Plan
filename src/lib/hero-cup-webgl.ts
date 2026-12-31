/**
 * Isolated Three.js scene builder for the HouseHour sculptural fluted jade cup.
 * Loaded STRICTLY via dynamic import inside the public hero component so Three.js
 * never enters owner, counter, auth, or guest pass bundles.
 */
import * as THREE from "three";

export interface CupSceneController {
  setOrientation(yaw: number, elevation: number): void;
  setMode(mode: "porcelain" | "particles"): void;
  renderNow(): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

function makeLatteTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const cx = size / 2;
  const cy = size / 2;
  const grad = ctx.createRadialGradient(cx * 0.9, cy * 0.85, 24, cx, cy, size * 0.5);
  grad.addColorStop(0, "#9c6840");
  grad.addColorStop(0.58, "#6a3d1f");
  grad.addColorStop(0.92, "#422410");
  grad.addColorStop(1, "#2f1809");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle crema micro-rings
  ctx.strokeStyle = "rgba(235, 212, 178, 0.08)";
  ctx.lineWidth = 3;
  for (let r = 80; r < 235; r += 26) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Heart rosetta latte art
  ctx.save();
  ctx.translate(cx, cy + 12);
  const drawHeart = (scale: number, color: string) => {
    ctx.beginPath();
    ctx.moveTo(0, 96 * scale);
    ctx.bezierCurveTo(-132 * scale, 18 * scale, -148 * scale, -96 * scale, -64 * scale, -108 * scale);
    ctx.bezierCurveTo(-18 * scale, -114 * scale, 0, -68 * scale, 0, -52 * scale);
    ctx.bezierCurveTo(0, -68 * scale, 18 * scale, -114 * scale, 64 * scale, -108 * scale);
    ctx.bezierCurveTo(148 * scale, -96 * scale, 132 * scale, 18 * scale, 0, 96 * scale);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  drawHeart(1.0, "rgba(241, 231, 211, 0.94)");
  drawHeart(0.68, "rgba(138, 86, 48, 0.24)");
  drawHeart(0.45, "rgba(245, 237, 222, 0.88)");

  // Delicate center pour streak
  ctx.strokeStyle = "rgba(125, 75, 40, 0.42)";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.lineTo(0, 108);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Build the 44-rib fluted jade cup BufferGeometry using custom turned profile. */
function buildFlutedCupGeometry(): THREE.BufferGeometry {
  const segR = 132; // 3 segments per rib × 44 ribs
  const segH = 34;
  const ribs = 44;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segH; iy++) {
    const v = iy / segH; // 0 = foot, 1 = rim
    const y = -0.82 + v * 1.48;
    // Graceful ceramic profile tapering toward foot
    const baseR =
      v < 0.08
        ? 0.56 + (v / 0.08) * 0.05
        : 0.61 + Math.pow(v, 0.72) * 0.44;
    // Rib amplitude fades smoothly at foot and lip
    const ribFade = Math.sin(Math.min(1, Math.max(0, (v - 0.06) / 0.86)) * Math.PI);

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const theta = u * Math.PI * 2;
      const flute = Math.cos(theta * ribs) * 0.017 * ribFade;
      const r = baseR + flute;
      positions.push(Math.cos(theta) * r, y, Math.sin(theta) * r);
      uvs.push(u, v);
    }
  }

  const row = segR + 1;
  for (let iy = 0; iy < segH; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * row + ix;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Deterministic seeded PRNG for stable particle positions. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createCupScene(canvas: HTMLCanvasElement, initialWidth: number, initialHeight: number): CupSceneController {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(initialWidth, initialHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, initialWidth / initialHeight, 0.1, 40);

  // Warm upper-left key light + soft opposing jade/ivory rim
  const ambient = new THREE.AmbientLight("#d7e2db", 0.65);
  const key = new THREE.DirectionalLight("#fff1d6", 2.35);
  key.position.set(-4.2, 5.2, 3.8);
  const rim = new THREE.DirectionalLight("#8cc4ae", 1.1);
  rim.position.set(4.5, 2.0, -3.5);
  const fill = new THREE.DirectionalLight("#eed5a0", 0.45);
  fill.position.set(2.0, -2.0, 4.0);
  scene.add(ambient, key, rim, fill);

  const root = new THREE.Group();
  root.rotation.z = 0.095; // subtle V2 signature roll
  scene.add(root);

  // Materials
  const jadeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#2b5647"),
    roughness: 0.24,
    metalness: 0.06,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
  });
  const ivoryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#f3eee1"),
    roughness: 0.28,
    metalness: 0.02,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#e8c882"),
    roughness: 0.26,
    metalness: 0.88,
  });
  const latteTex = makeLatteTexture();
  const coffeeMat = new THREE.MeshStandardMaterial({
    map: latteTex,
    roughness: 0.34,
    metalness: 0.04,
  });

  // Porcelain mesh group
  const porcelainGroup = new THREE.Group();
  root.add(porcelainGroup);

  const cupGeo = buildFlutedCupGeometry();
  const cupMesh = new THREE.Mesh(cupGeo, jadeMat);
  porcelainGroup.add(cupMesh);

  // Ivory rounded lip
  const lipGeo = new THREE.TorusGeometry(1.035, 0.042, 16, 80);
  const lipMesh = new THREE.Mesh(lipGeo, ivoryMat);
  lipMesh.rotation.x = Math.PI / 2;
  lipMesh.position.y = 0.66;
  porcelainGroup.add(lipMesh);

  // Gold bands (upper + foot)
  const topBandGeo = new THREE.TorusGeometry(0.995, 0.015, 10, 80);
  const topBand = new THREE.Mesh(topBandGeo, goldMat);
  topBand.rotation.x = Math.PI / 2;
  topBand.position.y = 0.51;
  porcelainGroup.add(topBand);

  const footBandGeo = new THREE.TorusGeometry(0.575, 0.016, 10, 64);
  const footBand = new THREE.Mesh(footBandGeo, goldMat);
  footBand.rotation.x = Math.PI / 2;
  footBand.position.y = -0.77;
  porcelainGroup.add(footBand);

  // Coffee liquid plane recessed cleanly inside rim
  const coffeeGeo = new THREE.CircleGeometry(0.985, 64);
  const coffeeMesh = new THREE.Mesh(coffeeGeo, coffeeMat);
  coffeeMesh.rotation.x = -Math.PI / 2;
  coffeeMesh.position.y = 0.61;
  porcelainGroup.add(coffeeMesh);

  // Swept curved handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.97, 0.42, 0),
    new THREE.Vector3(1.44, 0.36, 0),
    new THREE.Vector3(1.5, -0.06, 0),
    new THREE.Vector3(1.25, -0.42, 0),
    new THREE.Vector3(0.76, -0.46, 0),
  ]);
  const handleGeo = new THREE.TubeGeometry(handleCurve, 28, 0.092, 14, false);
  const handleMesh = new THREE.Mesh(handleGeo, jadeMat);
  porcelainGroup.add(handleMesh);

  // Shallow matching saucer
  const saucerPts = [
    new THREE.Vector2(0.0, -0.94),
    new THREE.Vector2(0.76, -0.94),
    new THREE.Vector2(1.06, -0.88),
    new THREE.Vector2(1.52, -0.71),
    new THREE.Vector2(1.56, -0.68),
    new THREE.Vector2(1.51, -0.65),
    new THREE.Vector2(1.02, -0.8),
    new THREE.Vector2(0.68, -0.84),
    new THREE.Vector2(0.0, -0.84),
  ];
  const saucerGeo = new THREE.LatheGeometry(saucerPts, 72);
  const saucerMesh = new THREE.Mesh(saucerGeo, jadeMat);
  porcelainGroup.add(saucerMesh);

  const saucerTrimGeo = new THREE.TorusGeometry(1.535, 0.015, 10, 88);
  const saucerTrim = new THREE.Mesh(saucerTrimGeo, goldMat);
  saucerTrim.rotation.x = Math.PI / 2;
  saucerTrim.position.y = -0.675;
  porcelainGroup.add(saucerTrim);

  // Build seeded Particle Cloud matching the exact silhouette (cup, handle, saucer, latte heart)
  const rand = mulberry32(44091);
  const ptPositions: number[] = [];
  const ptColors: number[] = [];
  const goldCol = new THREE.Color("#eed5a0");
  const jadeCol = new THREE.Color("#7ab59c");
  const cremaCol = new THREE.Color("#f3e3c6");

  // Sample cup body
  const cupPosAttr = cupGeo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < cupPosAttr.count; i += 2) {
    ptPositions.push(
      cupPosAttr.getX(i) + (rand() - 0.5) * 0.012,
      cupPosAttr.getY(i) + (rand() - 0.5) * 0.012,
      cupPosAttr.getZ(i) + (rand() - 0.5) * 0.012
    );
    const col = rand() > 0.72 ? goldCol : jadeCol;
    ptColors.push(col.r, col.g, col.b);
  }
  // Sample handle
  for (let i = 0; i < 240; i++) {
    const pt = handleCurve.getPoint(rand());
    ptPositions.push(pt.x + (rand() - 0.5) * 0.09, pt.y + (rand() - 0.5) * 0.09, pt.z + (rand() - 0.5) * 0.09);
    ptColors.push(goldCol.r, goldCol.g, goldCol.b);
  }
  // Sample saucer
  for (let i = 0; i < 650; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = 0.55 + Math.pow(rand(), 0.75) * 1.02;
    const y = -0.84 + Math.max(0, (rad - 0.75) * 0.21);
    ptPositions.push(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
    const col = rad > 1.48 ? goldCol : jadeCol;
    ptColors.push(col.r, col.g, col.b);
  }
  // Sample latte surface + heart
  for (let i = 0; i < 420; i++) {
    const t = rand() * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3) * 0.025;
    const hz = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.025;
    ptPositions.push(hx + (rand() - 0.5) * 0.04, 0.635, hz + (rand() - 0.5) * 0.04);
    ptColors.push(cremaCol.r, cremaCol.g, cremaCol.b);
  }

  const ptsGeo = new THREE.BufferGeometry();
  ptsGeo.setAttribute("position", new THREE.Float32BufferAttribute(ptPositions, 3));
  ptsGeo.setAttribute("color", new THREE.Float32BufferAttribute(ptColors, 3));
  const ptsMat = new THREE.PointsMaterial({
    size: 0.032,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const particleCloud = new THREE.Points(ptsGeo, ptsMat);
  particleCloud.visible = false;
  root.add(particleCloud);

  // Camera state
  let yaw = 0.19;
  let elev = 0.53;
  let morphTarget = 0; // 0 = porcelain, 1 = particles
  let morphCurrent = 0;
  let animRaf: number | null = null;
  let disposed = false;

  function applyCamera() {
    const dist = 5.45;
    const cy = Math.sin(elev) * dist;
    const hr = Math.cos(elev) * dist;
    camera.position.set(Math.sin(yaw) * hr, cy, Math.cos(yaw) * hr);
    camera.lookAt(0.08, -0.08, 0);
  }

  function renderFrame() {
    if (disposed) return;
    applyCamera();
    renderer.render(scene, camera);
  }

  function stepMorph() {
    if (disposed) return;
    const diff = morphTarget - morphCurrent;
    if (Math.abs(diff) < 0.015) {
      morphCurrent = morphTarget;
      animRaf = null;
    } else {
      morphCurrent += diff * 0.16;
      animRaf = requestAnimationFrame(stepMorph);
    }

    const showMesh = morphCurrent < 0.96;
    const showPts = morphCurrent > 0.02;
    porcelainGroup.visible = showMesh;
    particleCloud.visible = showPts;
    jadeMat.transparent = morphCurrent > 0.02;
    jadeMat.opacity = 1 - morphCurrent;
    ivoryMat.transparent = morphCurrent > 0.02;
    ivoryMat.opacity = 1 - morphCurrent;
    goldMat.transparent = morphCurrent > 0.02;
    goldMat.opacity = 1 - morphCurrent;
    coffeeMat.transparent = morphCurrent > 0.02;
    coffeeMat.opacity = 1 - morphCurrent;
    ptsMat.opacity = Math.min(1, morphCurrent * 1.15);

    renderFrame();
  }

  renderFrame();

  return {
    setOrientation(nextYaw, nextElev) {
      yaw = nextYaw;
      elev = Math.max(0.255, Math.min(0.88, nextElev));
      renderFrame();
    },
    setMode(mode) {
      morphTarget = mode === "particles" ? 1 : 0;
      if (animRaf === null) {
        animRaf = requestAnimationFrame(stepMorph);
      }
    },
    renderNow: renderFrame,
    resize(width, height) {
      if (disposed || width <= 0 || height <= 0) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderFrame();
    },
    dispose() {
      disposed = true;
      if (animRaf !== null) cancelAnimationFrame(animRaf);
      cupGeo.dispose();
      lipGeo.dispose();
      topBandGeo.dispose();
      footBandGeo.dispose();
      coffeeGeo.dispose();
      handleGeo.dispose();
      saucerGeo.dispose();
      saucerTrimGeo.dispose();
      ptsGeo.dispose();
      jadeMat.dispose();
      ivoryMat.dispose();
      goldMat.dispose();
      coffeeMat.dispose();
      latteTex.dispose();
      ptsMat.dispose();
      renderer.dispose();
    },
  };
}
