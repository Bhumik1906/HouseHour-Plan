"use client";

import { useEffect, useRef, useState } from "react";
import type * as THREE_TYPES from "three";

interface Hero3DSceneProps {
  /** Scroll progress across the hero section (0 = top, 1 = scrolled past hero). */
  scrollProgress?: number;
  /** Whether the visitor flipped the pass card to inspect terms. */
  flipped?: boolean;
}

/**
 * Genuine studio-lit Three.js WebGL hero centerpiece for HouseHour.
 *
 * Composition (all real 3D geometry + PBR materials + soft shadows):
 *  - Architectural matte travertine plinth grounded in warm studio light
 *  - Sculptural porcelain espresso cup + saucer + handle + glossy dark coffee crema
 *  - Anodized charcoal quiet-hour clock dial with highlighted 2–5 pm clay/olive arc
 *  - Physical paper paid receipt morphing into a translucent frosted glass return pass
 *  - Subtle floating studio budget slab
 *
 * Responds smoothly to pointer movement and scroll progress.
 * Gracefully falls back to a crisp editorial composition when WebGL is unavailable
 * or prefers-reduced-motion is enabled.
 */
export function Hero3DScene({ scrollProgress = 0, flipped = false }: Hero3DSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ scroll: 0, flipped: false, ptrX: 0, ptrY: 0 });
  const [webglReady, setWebglReady] = useState(false);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    stateRef.current.scroll = scrollProgress;
    stateRef.current.flipped = flipped;
  }, [scrollProgress, flipped]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      queueMicrotask(() => setFallback(true));
      return;
    }

    let disposed = false;
    let rafId = 0;
    let cleanupFn: (() => void) | null = null;

    const init = async () => {
      try {
        const THREE = await import("three");
        if (disposed || !container || !canvas) return;

        const w = Math.max(320, container.clientWidth);
        const h = Math.max(320, container.clientHeight);

        const renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        renderer.outputColorSpace = THREE.SRGBColorSpace;

        const scene = new THREE.Scene();

        const camera = new THREE.PerspectiveCamera(30, w / h, 0.1, 45);
        camera.position.set(0.25, 2.05, 8.7);
        camera.lookAt(0, -0.02, 0.12);

        // Studio three-point lighting + warm hemisphere bounce
        const hemi = new THREE.HemisphereLight(0xfaf6ee, 0x3b352d, 0.95);
        scene.add(hemi);

        const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.1);
        keyLight.position.set(4.6, 5.8, 4.2);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 18;
        keyLight.shadow.camera.left = -4.5;
        keyLight.shadow.camera.right = 4.5;
        keyLight.shadow.camera.top = 4.5;
        keyLight.shadow.camera.bottom = -4.5;
        keyLight.shadow.radius = 4;
        keyLight.shadow.bias = -0.0005;
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xd9e1cf, 0.9);
        rimLight.position.set(-4.5, 2.4, -3.5);
        scene.add(rimLight);

        const warmFill = new THREE.PointLight(0xd99f7c, 1.2, 12);
        warmFill.position.set(-2.4, 0.9, 3.0);
        scene.add(warmFill);

        // Root group for gentle parallax & breathing motion
        const stage = new THREE.Group();
        scene.add(stage);

        // Helper: create crisp CanvasTexture for receipt / pass / clock
        const makeReceiptTexture = () => {
          const c = document.createElement("canvas");
          c.width = 512;
          c.height = 700;
          const ctx = c.getContext("2d")!;
          ctx.fillStyle = "#FBFAF6";
          ctx.fillRect(0, 0, c.width, c.height);

          // Subtle cotton paper grain
          ctx.fillStyle = "rgba(37, 39, 34, 0.025)";
          for (let i = 0; i < 650; i++) {
            ctx.fillRect((i * 89) % 512, (i * 53) % 700, 2, 2);
          }

          ctx.strokeStyle = "#C6BEB0";
          ctx.setLineDash([7, 7]);
          ctx.lineWidth = 2;

          ctx.fillStyle = "#5A5D54";
          ctx.font = "600 22px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.fillText("PAID BILL · SAMPLE", 44, 72);

          ctx.beginPath();
          ctx.moveTo(44, 98);
          ctx.lineTo(468, 98);
          ctx.stroke();

          ctx.fillStyle = "#252722";
          ctx.font = "500 26px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.fillText("2× Cold coffee", 44, 158);
          ctx.fillText("₹360", 392, 158);

          ctx.fillStyle = "#6F7269";
          ctx.font = "400 22px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.fillText("Mon · 4:15 pm IST", 44, 206);
          ctx.fillText("PAID", 408, 206);

          ctx.beginPath();
          ctx.moveTo(44, 252);
          ctx.lineTo(468, 252);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = "#4E5642";
          ctx.font = "700 24px system-ui, -apple-system, sans-serif";
          ctx.fillText("90s return invite issued", 44, 312);

          ctx.fillStyle = "#252722";
          ctx.font = "400 44px Georgia, serif";
          ctx.fillText("See you", 44, 410);
          ctx.fillStyle = "#A87153";
          ctx.font = "italic 46px Georgia, serif";
          ctx.fillText("Wednesday.", 44, 462);

          // Barcode strips at base
          ctx.fillStyle = "#252722";
          for (let x = 44; x < 460; x += 10) {
            const bw = (x * 7) % 13 < 6 ? 3 : 6;
            ctx.fillRect(x, 540, bw, 84);
          }
          ctx.fillStyle = "#73756C";
          ctx.font = "500 18px ui-monospace, monospace";
          ctx.fillText("HOUSEHOUR · SAMPLE-ALKA", 44, 658);

          const tex = new THREE.CanvasTexture(c);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          return tex;
        };

        const makePassTexture = () => {
          const c = document.createElement("canvas");
          c.width = 768;
          c.height = 480;
          const ctx = c.getContext("2d")!;

          // Warm translucent frosted card surface
          const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
          grad.addColorStop(0, "rgba(252, 250, 245, 0.96)");
          grad.addColorStop(1, "rgba(237, 232, 222, 0.92)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, c.width, c.height);

          // Delicate outer inset hairline
          ctx.strokeStyle = "rgba(168, 113, 83, 0.35)";
          ctx.lineWidth = 3;
          ctx.strokeRect(20, 20, c.width - 40, c.height - 40);

          // Quiet-hour olive pill
          ctx.fillStyle = "#E6E9E0";
          ctx.beginPath();
          ctx.roundRect(48, 52, 214, 44, 22);
          ctx.fill();
          ctx.fillStyle = "#4E5642";
          ctx.font = "600 20px system-ui, -apple-system, sans-serif";
          ctx.fillText("Wed · 2–5 pm IST", 68, 81);

          ctx.fillStyle = "#73756C";
          ctx.font = "600 18px system-ui, -apple-system, sans-serif";
          ctx.fillText("SAMPLE PASS", 588, 81);

          // Brand & reward headline
          ctx.fillStyle = "#5A5D54";
          ctx.font = "500 22px system-ui, -apple-system, sans-serif";
          ctx.fillText("Alkapuri Roast House · Illustrative", 48, 152);

          ctx.fillStyle = "#252722";
          ctx.font = "400 58px Georgia, serif";
          ctx.fillText("One mini brownie", 48, 224);
          ctx.fillStyle = "#87533B";
          ctx.font = "italic 54px Georgia, serif";
          ctx.fillText("with two cold coffees.", 48, 286);

          // Perforated divider
          ctx.strokeStyle = "#BFB7A8";
          ctx.setLineDash([10, 9]);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(48, 336);
          ctx.lineTo(720, 336);
          ctx.stroke();
          ctx.setLineDash([]);

          // Mini crisp QR-style square matrix
          ctx.fillStyle = "#252722";
          const qx = 610;
          const qy = 358;
          ctx.fillRect(qx, qy, 92, 92);
          ctx.fillStyle = "#FBFAF6";
          ctx.fillRect(qx + 6, qy + 6, 80, 80);
          ctx.fillStyle = "#252722";
          for (let r = 0; r < 7; r++) {
            for (let col = 0; col < 7; col++) {
              const corner =
                (r < 2 && col < 2) || (r < 2 && col > 4) || (r > 4 && col < 2);
              const fill = corner || ((r * 13 + col * 7) % 3 === 0);
              if (fill) ctx.fillRect(qx + 12 + col * 10, qy + 12 + r * 10, 8, 8);
            }
          }

          ctx.fillStyle = "#252722";
          ctx.font = "600 22px system-ui, -apple-system, sans-serif";
          ctx.fillText("Single-use · No app required", 48, 392);
          ctx.fillStyle = "#5A5D54";
          ctx.font = "500 18px ui-monospace, monospace";
          ctx.fillText("BACKUP: SAMPLE-ALKA · ₹20 CAP HOLD", 48, 428);

          const tex = new THREE.CanvasTexture(c);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          return tex;
        };

        const makePassBackTexture = () => {
          const c = document.createElement("canvas");
          c.width = 768;
          c.height = 480;
          const ctx = c.getContext("2d")!;
          ctx.fillStyle = "#252722";
          ctx.fillRect(0, 0, c.width, c.height);

          ctx.strokeStyle = "rgba(199, 150, 122, 0.4)";
          ctx.lineWidth = 3;
          ctx.strokeRect(22, 22, c.width - 44, c.height - 44);

          ctx.fillStyle = "#C7967A";
          ctx.font = "600 19px system-ui, -apple-system, sans-serif";
          ctx.fillText("COUNTER VALIDATION & CONDITIONS", 52, 78);

          ctx.fillStyle = "#F3F0E9";
          ctx.font = "400 32px Georgia, serif";
          const lines = [
            "• Two paid cold coffees on one bill",
            "• Valid Wed 2:00 pm – 5:00 pm IST",
            "• Confirmed manually at counter",
            "• Expired passes release ₹20 once",
          ];
          lines.forEach((line, idx) => {
            ctx.fillText(line, 52, 160 + idx * 58);
          });

          ctx.fillStyle = "#B8C0A8";
          ctx.font = "600 20px ui-monospace, monospace";
          ctx.fillText("APPROVED = SPENT + RESERVED + AVAILABLE", 52, 422);

          const tex = new THREE.CanvasTexture(c);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          return tex;
        };

        const makeClockFaceTexture = () => {
          const c = document.createElement("canvas");
          c.width = 512;
          c.height = 512;
          const ctx = c.getContext("2d")!;
          ctx.fillStyle = "#F4F1EA";
          ctx.beginPath();
          ctx.arc(256, 256, 252, 0, Math.PI * 2);
          ctx.fill();

          // Highlighted 2 pm -> 5 pm quiet-hour sector arc
          ctx.strokeStyle = "#A87153";
          ctx.lineWidth = 24;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.arc(256, 256, 206, -Math.PI / 6, Math.PI / 3);
          ctx.stroke();

          // Subtle hour tick marks
          for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
            const r1 = i % 3 === 0 ? 156 : 172;
            const r2 = 186;
            ctx.strokeStyle = i >= 2 && i <= 5 ? "#87533B" : "#252722";
            ctx.lineWidth = i % 3 === 0 ? 6 : 3;
            ctx.beginPath();
            ctx.moveTo(256 + Math.cos(ang) * r1, 256 + Math.sin(ang) * r1);
            ctx.lineTo(256 + Math.cos(ang) * r2, 256 + Math.sin(ang) * r2);
            ctx.stroke();
          }

          ctx.fillStyle = "#4E5642";
          ctx.font = "600 22px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("2–5 PM", 256, 336);
          ctx.fillStyle = "#73756C";
          ctx.font = "600 16px ui-monospace, monospace";
          ctx.fillText("QUIET HOUR", 256, 362);

          const tex = new THREE.CanvasTexture(c);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          return tex;
        };

        const makeBudgetTexture = () => {
          const c = document.createElement("canvas");
          c.width = 512;
          c.height = 176;
          const ctx = c.getContext("2d")!;
          ctx.fillStyle = "#252722";
          ctx.fillRect(0, 0, c.width, c.height);

          ctx.fillStyle = "#BFB7A8";
          ctx.font = "600 18px system-ui, sans-serif";
          ctx.fillText("REWARD BUDGET · SAMPLE", 32, 42);
          ctx.fillStyle = "#F3F0E9";
          ctx.font = "600 19px ui-monospace, monospace";
          ctx.fillText("₹1,200 cap", 364, 42);

          // Segmented bar
          ctx.fillStyle = "#F3F0E9";
          ctx.fillRect(32, 64, 298, 16);
          ctx.fillStyle = "#A87153";
          ctx.fillRect(334, 64, 110, 16);
          ctx.fillStyle = "#777D69";
          ctx.fillRect(448, 64, 32, 16);

          ctx.fillStyle = "#A6A89F";
          ctx.font = "500 15px system-ui, sans-serif";
          ctx.fillText("SPENT", 32, 116);
          ctx.fillText("RESERVED", 206, 116);
          ctx.fillText("FREE", 412, 116);

          ctx.fillStyle = "#F3F0E9";
          ctx.font = "700 26px ui-monospace, monospace";
          ctx.fillText("₹800", 32, 148);
          ctx.fillStyle = "#DDA98E";
          ctx.fillText("₹300", 206, 148);
          ctx.fillStyle = "#BAC3A9";
          ctx.fillText("₹100", 408, 148);

          const tex = new THREE.CanvasTexture(c);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          return tex;
        };

        // 1. Matte warm travertine plinth (grounded café counter surface)
        const plinthGeo = new THREE.CylinderGeometry(2.55, 2.68, 0.22, 64);
        const plinthMat = new THREE.MeshStandardMaterial({
          color: 0xe6dfd3,
          roughness: 0.88,
          metalness: 0.03,
        });
        const plinth = new THREE.Mesh(plinthGeo, plinthMat);
        plinth.position.set(0, -1.05, 0);
        plinth.receiveShadow = true;
        stage.add(plinth);

        // Dark espresso accent ring inlay on plinth
        const inlayGeo = new THREE.RingGeometry(2.22, 2.26, 64);
        const inlayMat = new THREE.MeshStandardMaterial({
          color: 0x87533b,
          roughness: 0.5,
          metalness: 0.25,
          side: THREE.DoubleSide,
        });
        const inlay = new THREE.Mesh(inlayGeo, inlayMat);
        inlay.rotation.x = -Math.PI / 2;
        inlay.position.set(0, -0.935, 0);
        stage.add(inlay);

        // 2. Sculptural Porcelain Espresso Cup & Saucer (front-left, handle angled cleanly out)
        const cupGroup = new THREE.Group();
        cupGroup.position.set(-1.92, -0.94, 0.56);
        cupGroup.rotation.y = Math.PI * 0.88;
        stage.add(cupGroup);

        const porcelainMat = new THREE.MeshPhysicalMaterial({
          color: 0xf6f3ec,
          roughness: 0.28,
          metalness: 0.01,
          clearcoat: 0.48,
          clearcoatRoughness: 0.24,
        });

        // Saucer lathe (softened rim)
        const saucerPts = [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.42, 0.01),
          new THREE.Vector2(0.72, 0.08),
          new THREE.Vector2(0.8, 0.13),
          new THREE.Vector2(0.74, 0.135),
          new THREE.Vector2(0.38, 0.05),
          new THREE.Vector2(0, 0.04),
        ];
        const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 48), porcelainMat);
        saucer.castShadow = true;
        saucer.receiveShadow = true;
        cupGroup.add(saucer);

        // Espresso cup lathe
        const cupPts = [
          new THREE.Vector2(0, 0.04),
          new THREE.Vector2(0.32, 0.04),
          new THREE.Vector2(0.42, 0.45),
          new THREE.Vector2(0.47, 0.78),
          new THREE.Vector2(0.43, 0.78),
          new THREE.Vector2(0.38, 0.46),
          new THREE.Vector2(0.28, 0.1),
          new THREE.Vector2(0, 0.1),
        ];
        const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 48), porcelainMat);
        cup.castShadow = true;
        cup.receiveShadow = true;
        cupGroup.add(cup);

        // Handle
        const handleGeo = new THREE.TorusGeometry(0.18, 0.048, 14, 32, Math.PI * 1.15);
        const handle = new THREE.Mesh(handleGeo, porcelainMat);
        handle.position.set(0.43, 0.45, 0);
        handle.rotation.z = -Math.PI * 0.56;
        handle.castShadow = true;
        cupGroup.add(handle);

        // Espresso liquid surface with warm crema sheen
        const coffeeGeo = new THREE.CircleGeometry(0.4, 36);
        const coffeeMat = new THREE.MeshPhysicalMaterial({
          color: 0x382112,
          roughness: 0.14,
          metalness: 0.05,
          clearcoat: 0.85,
        });
        const coffee = new THREE.Mesh(coffeeGeo, coffeeMat);
        coffee.rotation.x = -Math.PI / 2;
        coffee.position.set(0, 0.67, 0);
        cupGroup.add(coffee);

        // 3. Sculptural Quiet-Hour Clock (back-right, clearly visible past the return pass)
        const clockGroup = new THREE.Group();
        clockGroup.position.set(1.88, 0.56, -0.72);
        clockGroup.rotation.y = -0.3;
        clockGroup.rotation.x = -0.06;
        stage.add(clockGroup);

        const metalBezelMat = new THREE.MeshStandardMaterial({
          color: 0x363732,
          roughness: 0.38,
          metalness: 0.48,
        });
        const clockCase = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 0.95, 0.18, 56),
          metalBezelMat
        );
        clockCase.rotation.x = Math.PI / 2;
        clockCase.castShadow = true;
        clockCase.receiveShadow = true;
        clockGroup.add(clockCase);

        const clockFaceTex = makeClockFaceTexture();
        const clockFace = new THREE.Mesh(
          new THREE.CircleGeometry(0.84, 56),
          new THREE.MeshStandardMaterial({ map: clockFaceTex, roughness: 0.75 })
        );
        clockFace.position.z = 0.095;
        clockGroup.add(clockFace);

        // Brass center pin + hands
        const brassMat = new THREE.MeshStandardMaterial({
          color: 0xb98567,
          roughness: 0.28,
          metalness: 0.82,
        });
        const handPivot = new THREE.Group();
        handPivot.position.z = 0.125;
        clockGroup.add(handPivot);

        const handMesh = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.54, 0.025), metalBezelMat);
        handMesh.position.y = 0.24;
        handPivot.add(handMesh);

        const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.36, 0.025), brassMat);
        hourHand.position.set(0.14, 0.08, 0.12);
        hourHand.rotation.z = -Math.PI / 3;
        clockGroup.add(hourHand);

        const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 24), brassMat);
        centerCap.rotation.x = Math.PI / 2;
        centerCap.position.z = 0.135;
        clockGroup.add(centerCap);

        // 4. Physical Paper Paid Receipt (curling & gliding left)
        const receiptTex = makeReceiptTexture();
        const receiptGeo = new THREE.PlaneGeometry(1.42, 1.94, 18, 24);
        const rPos = receiptGeo.attributes.position as THREE_TYPES.BufferAttribute;
        for (let i = 0; i < rPos.count; i++) {
          const x = rPos.getX(i);
          const y = rPos.getY(i);
          const curl = Math.sin((y + 0.97) * 2.2) * 0.075 + Math.pow(Math.abs(x), 2) * 0.06;
          rPos.setZ(i, curl);
        }
        receiptGeo.computeVertexNormals();
        const receiptMat = new THREE.MeshStandardMaterial({
          map: receiptTex,
          roughness: 0.9,
          metalness: 0.01,
          side: THREE.DoubleSide,
        });
        const receipt = new THREE.Mesh(receiptGeo, receiptMat);
        receipt.position.set(-1.32, 0.7, -0.28);
        receipt.rotation.set(-0.08, 0.28, 0.11);
        receipt.castShadow = true;
        stage.add(receipt);

        // 5. Hero Glass Return Pass Slab (physical bevelled card in center front)
        const passTex = makePassTexture();
        const passBackTex = makePassBackTexture();
        const passGroup = new THREE.Group();
        passGroup.position.set(-0.02, 0.34, 0.72);
        stage.add(passGroup);

        const passEdgeMat = new THREE.MeshPhysicalMaterial({
          color: 0xe6dfd3,
          roughness: 0.18,
          metalness: 0.08,
          transmission: 0.2,
          clearcoat: 1.0,
          clearcoatRoughness: 0.12,
        });
        const passBody = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.52, 0.055), [
          passEdgeMat,
          passEdgeMat,
          passEdgeMat,
          passEdgeMat,
          new THREE.MeshPhysicalMaterial({
            map: passTex,
            roughness: 0.24,
            metalness: 0.04,
            clearcoat: 0.85,
            clearcoatRoughness: 0.14,
          }),
          new THREE.MeshPhysicalMaterial({
            map: passBackTex,
            roughness: 0.3,
            metalness: 0.08,
            clearcoat: 0.6,
          }),
        ]);
        passBody.castShadow = true;
        passBody.receiveShadow = true;
        passGroup.add(passBody);

        // 6. Floating Mini Budget Ledger Slab (front bottom right)
        const budgetTex = makeBudgetTexture();
        const budgetMat = new THREE.MeshPhysicalMaterial({
          map: budgetTex,
          roughness: 0.28,
          metalness: 0.12,
          clearcoat: 0.65,
        });
        // 6. Floating Mini Budget Ledger Slab (cleanly elevated above plinth — ZERO clipping!)
        const budgetSlab = new THREE.Mesh(
          new THREE.BoxGeometry(1.94, 0.68, 0.048),
          [
            metalBezelMat,
            metalBezelMat,
            metalBezelMat,
            metalBezelMat,
            budgetMat,
            metalBezelMat,
          ]
        );
        budgetSlab.position.set(1.16, -0.44, 1.56);
        budgetSlab.rotation.set(-0.12, -0.18, 0.015);
        budgetSlab.castShadow = true;
        stage.add(budgetSlab);

        // Pointer handler for natural depth feel
        const onPointerMove = (e: PointerEvent) => {
          if (e.pointerType !== "mouse") return;
          const rect = container.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
          const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
          stateRef.current.ptrX = Math.max(-1, Math.min(1, nx));
          stateRef.current.ptrY = Math.max(-1, Math.min(1, ny));
        };
        window.addEventListener("pointermove", onPointerMove, { passive: true });

        const onResize = () => {
          if (disposed || !container) return;
          const nw = Math.max(320, container.clientWidth);
          const nh = Math.max(320, container.clientHeight);
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh, false);
        };
        const ro = new ResizeObserver(onResize);
        ro.observe(container);

        // Smooth animation loop (pauses when tab is hidden)
        let curPtrX = 0;
        let curPtrY = 0;
        let curScroll = 0;
        let curFlip = 0;
        const startT = performance.now();

        const animate = (now: number) => {
          if (disposed) return;
          rafId = requestAnimationFrame(animate);
          if (document.hidden) return;

          const t = (now - startT) / 1000;
          const st = stateRef.current;

          curPtrX += (st.ptrX - curPtrX) * 0.055;
          curPtrY += (st.ptrY - curPtrY) * 0.055;
          curScroll += (st.scroll - curScroll) * 0.08;
          const targetFlip = st.flipped ? Math.PI : 0;
          curFlip += (targetFlip - curFlip) * 0.1;

          // Subtle camera & stage studio orbit — wide enough for full plinth breathing room
          const narrowBoost = camera.aspect < 1.05 ? 2.25 : 0;
          camera.position.x = 0.25 + curPtrX * 0.42 + curScroll * 0.25;
          camera.position.y = 2.02 - curPtrY * 0.22 - curScroll * 0.22;
          camera.position.z = 8.65 + narrowBoost - curScroll * 0.5;
          camera.lookAt(0, -0.02, 0.12);

          // Clock minute hand sweeps quietly through the 2–5 pm window
          const sweep = (Math.sin(t * 0.55) * 0.5 + 0.5) * 1.55;
          handPivot.rotation.z = -(Math.PI / 3) - sweep;

          // Physical receipt subtly lifts & slides toward the digital return pass on scroll
          receipt.position.x = -1.32 + curScroll * 0.55;
          receipt.position.y = 0.7 + Math.sin(t * 1.1) * 0.04 - curScroll * 0.08;
          receipt.rotation.y = 0.28 - curScroll * 0.3;
          receipt.rotation.z = 0.11 - curScroll * 0.1;

          // Hero glass return pass gently breathes & rotates with pointer/flip
          passGroup.position.y = 0.34 + Math.sin(t * 0.9 + 0.8) * 0.045 + curScroll * 0.14;
          passGroup.position.z = 0.72 + curScroll * 0.2;
          passGroup.rotation.y = curFlip - 0.1 + curPtrX * 0.18;
          passGroup.rotation.x = -0.04 + curPtrY * 0.1;

          // Floating budget slab hovers cleanly above the plinth surface
          budgetSlab.position.y = -0.44 + Math.sin(t * 1.2 + 2.0) * 0.032;
          budgetSlab.rotation.y = -0.18 + curPtrX * 0.1;

          renderer.render(scene, camera);
        };

        setWebglReady(true);
        rafId = requestAnimationFrame(animate);

        cleanupFn = () => {
          window.removeEventListener("pointermove", onPointerMove);
          ro.disconnect();
          renderer.dispose();
          plinthGeo.dispose();
          plinthMat.dispose();
          inlayGeo.dispose();
          inlayMat.dispose();
          receiptGeo.dispose();
          receiptMat.dispose();
          receiptTex.dispose();
          passTex.dispose();
          passBackTex.dispose();
          clockFaceTex.dispose();
          budgetTex.dispose();
          coffeeGeo.dispose();
          coffeeMat.dispose();
          handleGeo.dispose();
          porcelainMat.dispose();
          metalBezelMat.dispose();
          brassMat.dispose();
          passEdgeMat.dispose();
          budgetMat.dispose();
        };
      } catch {
        if (!disposed) setFallback(true);
      }
    };

    void Promise.resolve().then(() => {
      // Yield one short beat on fresh launch so the opening screen renders smoothly first
      const delay = document.documentElement.getAttribute("data-hh-intro") === "playing" ? 180 : 0;
      window.setTimeout(() => {
        if (!disposed) void init();
      }, delay);
    });
    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      cleanupFn?.();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[380px] sm:h-[460px] lg:h-[540px] select-none"
      aria-label="Interactive 3D scene showing a café receipt transforming into a HouseHour return pass beside an espresso cup and quiet-hour clock"
    >
      {/* Live WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className={`w-full h-full block transition-opacity duration-500 ${
          webglReady && !fallback ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Graceful fallback shown before WebGL mounts or when WebGL/reduced-motion blocks 3D */}
      {(!webglReady || fallback) && (
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <div className="w-full max-w-[360px] hh-glass-light rounded-[24px] p-6 space-y-4">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="px-2.5 py-1 rounded-full bg-[#E6E9E0] text-[#4E5642]">
                Wed · 2–5 pm IST
              </span>
              <span className="text-[#73756C] uppercase tracking-wider">Sample pass</span>
            </div>
            <div>
              <p className="text-[12px] text-[#5A5D54]">Alkapuri Roast House · Illustrative</p>
              <p className="font-display text-[32px] leading-[1.06] text-[#252722] mt-1">
                One mini brownie <em className="italic text-[#87533B]">with two cold coffees.</em>
              </p>
            </div>
            <div className="pt-3 border-t border-dashed border-[#BFB7A8] flex items-center justify-between text-[12px] font-mono tabular-nums text-[#252722]">
              <span>₹1,200 cap</span>
              <span className="text-[#4E5642]">₹100 free</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
