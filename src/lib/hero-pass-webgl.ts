import * as THREE from "three";

export interface PaperPassController {
  setTilt(normX: number, normY: number, lift?: number): void;
  setFlipped(flipped: boolean): void;
  triggerFlecks(): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

/**
 * Lightweight, demand-rendered Three.js mesh for the interactive paper return pass.
 *
 * - Sits purely as a tactile visual plane behind aligned accessible DOM text.
 * - Zero idle GPU loop: renders ONLY while tilting, lifting, flipping, or scattering flecks.
 * - Capped DPR (<= 2), small procedural cotton fibre texture, baked contact shadow.
 * - Full resource disposal on unmount.
 */
export function createPaperPassScene(
  canvas: HTMLCanvasElement,
  width: number,
  height: number
): PaperPassController {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, width / Math.max(1, height), 0.1, 20);
  camera.position.set(0, 0, 5.2);

  // Warm afternoon lighting matching the photographed table (upper-right key)
  const ambient = new THREE.AmbientLight(0xf6efe2, 0.85);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffdfad, 0.9);
  keyLight.position.set(3.2, 2.8, 3.6);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd5ab67, 0.35);
  rimLight.position.set(-2.5, -1.5, 2.0);
  scene.add(rimLight);

  // Small procedural cotton-paper fibre texture (256x160)
  const texCanvas = document.createElement("canvas");
  texCanvas.width = 256;
  texCanvas.height = 160;
  const ctx = texCanvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#FAF5EA";
    ctx.fillRect(0, 0, 256, 160);
    // Warm sunlit subtle diagonal gradient
    const grad = ctx.createLinearGradient(0, 0, 256, 160);
    grad.addColorStop(0, "rgba(255, 251, 240, 0.7)");
    grad.addColorStop(0.55, "rgba(246, 238, 224, 0.4)");
    grad.addColorStop(1, "rgba(232, 219, 198, 0.8)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 160);
    // Tiny organic cotton fibres
    ctx.strokeStyle = "rgba(120, 96, 72, 0.08)";
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 90; i++) {
      const x = (i * 47) % 256;
      const y = (i * 73) % 160;
      const a = (i * 1.9) % (Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 4);
      ctx.stroke();
    }
    // Faint brass border inset
    ctx.strokeStyle = "rgba(157, 114, 47, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(6, 6, 244, 148);
  }
  const paperTex = new THREE.CanvasTexture(texCanvas);
  paperTex.colorSpace = THREE.SRGBColorSpace;

  // Slightly curled paper geometry with punched edge feeling
  const passW = 3.2;
  const passH = 1.95;
  const geometry = new THREE.PlaneGeometry(passW, passH, 16, 10);
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Gentle paper curl lifting slightly toward upper-right corner
    const nx = Math.max(0, Math.min(1, (x + passW / 2) / passW));
    const ny = Math.max(0, Math.min(1, (y + passH / 2) / passH));
    const curl = Math.pow(nx * ny, 2.2) * 0.14 + Math.sin(nx * Math.PI) * 0.03;
    pos.setZ(i, curl);
  }
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    map: paperTex,
    roughness: 0.92,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  // Soft baked directional contact shadow underneath the ticket
  const shadowGeo = new THREE.PlaneGeometry(passW * 1.04, passH * 1.04);
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 128;
  shadowCanvas.height = 80;
  const sCtx = shadowCanvas.getContext("2d");
  if (sCtx) {
    const sg = sCtx.createRadialGradient(64, 40, 10, 64, 40, 60);
    sg.addColorStop(0, "rgba(27, 20, 16, 0.34)");
    sg.addColorStop(1, "rgba(27, 20, 16, 0)");
    sCtx.fillStyle = sg;
    sCtx.fillRect(0, 0, 128, 80);
  }
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.set(-0.08, -0.1, -0.22);
  scene.add(shadowMesh);

  // Tiny fleck scatter pool (plays only briefly when punched)
  const fleckCount = 12;
  const fleckGeo = new THREE.BufferGeometry();
  const fleckPositions = new Float32Array(fleckCount * 3);
  const fleckVel: { x: number; y: number; z: number }[] = [];
  for (let i = 0; i < fleckCount; i++) {
    fleckPositions[i * 3] = -passW / 2;
    fleckPositions[i * 3 + 1] = 0;
    fleckPositions[i * 3 + 2] = 0.05;
    fleckVel.push({ x: 0, y: 0, z: 0 });
  }
  fleckGeo.setAttribute("position", new THREE.BufferAttribute(fleckPositions, 3));
  const fleckMat = new THREE.PointsMaterial({
    color: 0xd5ab67,
    size: 0.045,
    transparent: true,
    opacity: 0,
  });
  const flecks = new THREE.Points(fleckGeo, fleckMat);
  scene.add(flecks);

  let targetRotX = 0;
  let targetRotY = 0;
  let targetLift = 0;
  let currentRotX = 0;
  let currentRotY = 0;
  let currentLift = 0;
  let isFlipped = false;
  let fleckTimer = 0;
  let rafId: number | null = null;
  let disposed = false;

  const renderOnce = () => {
    if (disposed) return;
    mesh.rotation.x = currentRotX;
    mesh.rotation.y = currentRotY;
    mesh.position.z = currentLift * 0.25;
    shadowMesh.position.x = -0.08 - currentRotY * 0.22;
    shadowMesh.position.y = -0.1 - currentRotX * 0.16 - currentLift * 0.06;
    renderer.render(scene, camera);
  };

  const step = () => {
    rafId = null;
    if (disposed || document.hidden) return;

    const flipOffset = isFlipped ? Math.PI : 0;
    const goalY = targetRotY + flipOffset;
    currentRotX += (targetRotX - currentRotX) * 0.18;
    currentRotY += (goalY - currentRotY) * 0.18;
    currentLift += (targetLift - currentLift) * 0.18;

    let animating =
      Math.abs(targetRotX - currentRotX) > 0.002 ||
      Math.abs(goalY - currentRotY) > 0.002 ||
      Math.abs(targetLift - currentLift) > 0.002;

    if (fleckTimer > 0) {
      fleckTimer -= 1;
      const arr = fleckGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < fleckCount; i++) {
        arr.setXYZ(
          i,
          arr.getX(i) + fleckVel[i]!.x,
          arr.getY(i) + fleckVel[i]!.y,
          arr.getZ(i) + fleckVel[i]!.z
        );
      }
      arr.needsUpdate = true;
      fleckMat.opacity = Math.max(0, fleckTimer / 26);
      animating = true;
    }

    renderOnce();
    if (animating) {
      rafId = window.requestAnimationFrame(step);
    }
  };

  const schedule = () => {
    if (disposed || rafId !== null || document.hidden) return;
    rafId = window.requestAnimationFrame(step);
  };

  renderOnce();

  return {
    setTilt(normX: number, normY: number, lift = 0) {
      targetRotY = Math.max(-0.26, Math.min(0.26, normX * 0.24));
      targetRotX = Math.max(-0.2, Math.min(0.2, normY * 0.18));
      targetLift = Math.max(0, Math.min(1, lift));
      schedule();
    },
    setFlipped(flipped: boolean) {
      isFlipped = flipped;
      schedule();
    },
    triggerFlecks() {
      const arr = fleckGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < fleckCount; i++) {
        arr.setXYZ(i, -passW / 2 + 0.1, (Math.random() - 0.5) * 0.4, 0.08);
        fleckVel[i] = {
          x: -0.02 - Math.random() * 0.035,
          y: (Math.random() - 0.5) * 0.03,
          z: Math.random() * 0.02,
        };
      }
      arr.needsUpdate = true;
      fleckMat.opacity = 0.85;
      fleckTimer = 26;
      schedule();
    },
    resize(nextW: number, nextH: number) {
      if (disposed) return;
      camera.aspect = nextW / Math.max(1, nextH);
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH, false);
      renderOnce();
    },
    dispose() {
      disposed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      geometry.dispose();
      material.dispose();
      paperTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      fleckGeo.dispose();
      fleckMat.dispose();
      renderer.dispose();
    },
  };
}
