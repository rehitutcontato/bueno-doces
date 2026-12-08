import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FLAVORS } from '../data/catalog';

function createSoftShadowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(42, 24, 14, 0.32)');
  grad.addColorStop(0.45, 'rgba(42, 24, 14, 0.14)');
  grad.addColorStop(0.75, 'rgba(42, 24, 14, 0.03)');
  grad.addColorStop(1, 'rgba(42, 24, 14, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createBadgeTexture(logoImage) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Rich espresso brown circle base
  ctx.fillStyle = '#1E1410';
  ctx.fillRect(0, 0, size, size);

  if (logoImage) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.46, 0, Math.PI * 2);
    ctx.clip();
    const pad = size * 0.04;
    ctx.drawImage(logoImage, pad, pad, size - pad * 2, size - pad * 2);
    ctx.restore();
  } else {
    ctx.fillStyle = '#F3CFAE';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 92px Georgia, serif';
    ctx.fillText('Bueno', size / 2, size * 0.44);
    ctx.font = '600 36px sans-serif';
    ctx.fillText('DOCES', size / 2, size * 0.63);
  }

  // Subtle warm beige/gold hairline border
  ctx.strokeStyle = 'rgba(243, 207, 174, 0.55)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.46, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Enhance Forma-exported PBR materials and return badgeMesh for decal placement in spinner space
function enhanceModelMaterials(root) {
  let badgeMesh = null;

  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const meshName = (obj.name || '').toLowerCase();
    const matName = (obj.material?.name || '').toLowerCase();
    const key = `${meshName} ${matName}`;

    obj.castShadow = false;
    obj.receiveShadow = false;

    if (key.includes('pot_glass')) {
      obj.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#ffffff'),
        transparent: true,
        opacity: 0.24,
        roughness: 0.06,
        metalness: 0.0,
        reflectivity: 0.9,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        ior: 1.49,
        depthWrite: false,
        side: THREE.FrontSide,
      });
      obj.renderOrder = 3;
    } else if (key.includes('pot_rim')) {
      obj.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#faf6f0'),
        transparent: true,
        opacity: 0.42,
        roughness: 0.14,
        metalness: 0.0,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
        ior: 1.49,
        depthWrite: false,
      });
      obj.renderOrder = 4;
    } else if (key.includes('label_badge')) {
      obj.material = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#1e1410'),
        roughness: 0.42,
        metalness: 0.06,
      });
      obj.renderOrder = 5;
      badgeMesh = obj;
    } else if (
      key.includes('brigadeiro') ||
      key.includes('nutella') ||
      key.includes('drizzle') ||
      key.includes('split')
    ) {
      const baseColor = obj.material?.color ? obj.material.color.clone() : new THREE.Color('#3a1e12');
      obj.material = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        roughness: 0.19,
        metalness: 0.02,
        clearcoat: 0.72,
        clearcoatRoughness: 0.16,
      });
      obj.renderOrder = 2;
    } else if (key.includes('cream') || key.includes('ninho') || key.includes('beijinho') || key.includes('coconut_cream')) {
      const baseColor = obj.material?.color ? obj.material.color.clone() : new THREE.Color('#f7f1e7');
      obj.material = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        roughness: 0.34,
        metalness: 0.0,
        clearcoat: 0.28,
        clearcoatRoughness: 0.32,
        sheen: 0.35,
        sheenColor: new THREE.Color('#fff9f0'),
      });
      obj.renderOrder = 2;
    } else if (key.includes('sponge') || key.includes('crumb')) {
      const baseColor = obj.material?.color ? obj.material.color.clone() : new THREE.Color('#7a1520');
      obj.material = new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: 0.88,
        metalness: 0.0,
      });
      obj.renderOrder = 1;
    } else {
      obj.renderOrder = 2;
    }
  });

  return badgeMesh;
}

function attachLogoDecal(spinner, badgeMesh, badgeTexture) {
  if (!badgeMesh || !badgeTexture) return null;
  spinner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(badgeMesh);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const radius = Math.max(size.x, size.y) * 0.47;
  const decalGeo = new THREE.CircleGeometry(radius, 48);
  const decalMat = new THREE.MeshStandardMaterial({
    map: badgeTexture,
    roughness: 0.34,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  const decal = new THREE.Mesh(decalGeo, decalMat);
  decal.name = 'bueno_logo_decal';

  // Position flush on the front (+Z) face of the tilted badge in spinner's unscaled local space
  const frontZ = box.max.z - (size.z * 0.22);
  decal.position.set(center.x, center.y, frontZ + 0.0045);
  decal.rotation.x = THREE.MathUtils.degToRad(5.25);
  decal.renderOrder = 7;
  spinner.add(decal);
  return decal;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export default function CakeStage3D({ scrollProgressRef, activeFlavorIndex, onReady }) {
  const containerRef = useRef(null);
  const dragStateRef = useRef({
    dragging: false,
    startX: 0,
    targetYawOffset: 0,
    currentYawOffset: 0,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scene = new THREE.Scene();
    const initW = container.clientWidth || window.innerWidth;
    const initH = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(32, initW / initH, 0.05, 30);
    camera.position.set(0, 0.62, 2.55);
    camera.lookAt(0, 0.36, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight('#fffaf2', '#c8b09a', 1.18);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff5e8', 2.0);
    keyLight.position.set(2.4, 4.2, 3.1);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#f3dfc8', 0.95);
    fillLight.position.set(-3.2, 2.0, 2.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#ffebd2', 1.25);
    rimLight.position.set(-0.8, 3.2, -3.4);
    scene.add(rimLight);

    const shadowTex = createSoftShadowTexture();

    const flavorPivots = FLAVORS.map(() => {
      const pivot = new THREE.Group();
      pivot.visible = false;

      const shadowGeo = new THREE.PlaneGeometry(0.92, 0.92);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.rotation.x = -Math.PI / 2;
      shadowMesh.position.y = 0.002;
      shadowMesh.renderOrder = 0;
      pivot.add(shadowMesh);

      const spinner = new THREE.Group();
      pivot.add(spinner);

      scene.add(pivot);
      return { pivot, spinner, shadowMat, decal: null, loaded: false };
    });

    let badgeTexture = createBadgeTexture(null);
    const logoImg = new Image();
    logoImg.crossOrigin = 'anonymous';
    logoImg.src = '/images/bueno-doces-logo.webp';
    logoImg.onload = () => {
      const upgraded = createBadgeTexture(logoImg);
      badgeTexture.dispose();
      badgeTexture = upgraded;
      flavorPivots.forEach((slot) => {
        if (slot.decal?.material) {
          slot.decal.material.map = badgeTexture;
          slot.decal.material.needsUpdate = true;
        }
      });
    };

    const loader = new GLTFLoader();
    let disposed = false;
    let firstLoaded = false;

    FLAVORS.forEach((flavor, index) => {
      loader.load(
        flavor.modelUrl,
        (gltf) => {
          if (disposed) return;
          const model = gltf.scene;

          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          box.getSize(size);

          const targetHeight = 0.76;
          const scale = targetHeight / Math.max(size.y, 0.001);
          model.scale.setScalar(scale);

          model.updateMatrixWorld(true);
          const scaledBox = new THREE.Box3().setFromObject(model);
          const scaledCenter = new THREE.Vector3();
          scaledBox.getCenter(scaledCenter);
          model.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

          const badgeMesh = enhanceModelMaterials(model);
          flavorPivots[index].spinner.add(model);

          // Attach decal in spinner space (scale=1) after model is grounded!
          flavorPivots[index].decal = attachLogoDecal(
            flavorPivots[index].spinner,
            badgeMesh,
            badgeTexture
          );
          flavorPivots[index].loaded = true;

          if (index === 0 && !firstLoaded) {
            firstLoaded = true;
            onReady?.();
          }
        },
        undefined,
        (err) => {
          console.error(`Failed to load ${flavor.modelUrl}`, err);
        }
      );
    });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const onPointerDown = (e) => {
      dragStateRef.current.dragging = true;
      dragStateRef.current.startX = e.clientX;
    };
    const onPointerMove = (e) => {
      if (!dragStateRef.current.dragging) return;
      const dx = e.clientX - dragStateRef.current.startX;
      dragStateRef.current.startX = e.clientX;
      dragStateRef.current.targetYawOffset += dx * 0.0085;
    };
    const onPointerUp = () => {
      dragStateRef.current.dragging = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    container.addEventListener('pointerdown', onPointerDown, { passive: true });

    let smoothProgress = scrollProgressRef.current || 0;
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const targetProgress = scrollProgressRef.current || 0;
      const lerpFactor = prefersReducedMotion ? 0.35 : 1 - Math.exp(-8.5 * dt);
      smoothProgress += (targetProgress - smoothProgress) * lerpFactor;

      if (!dragStateRef.current.dragging) {
        dragStateRef.current.targetYawOffset *= Math.exp(-1.1 * dt);
      }
      dragStateRef.current.currentYawOffset +=
        (dragStateRef.current.targetYawOffset - dragStateRef.current.currentYawOffset) * (1 - Math.exp(-10 * dt));

      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const aspect = w / Math.max(h, 1);
      const isMobile = w < 860;
      const isShortDesktop = !isMobile && h < 790;

      const heroToShowcase = smoothstep(0.0, 0.92, smoothProgress);
      const exitPhase = smoothstep(4.05, 4.45, smoothProgress);

      // Pull camera back cleanly on narrow portrait screens so the pot always sits centered with generous side margins
      const mobileCamZ = clamp(1.52 / Math.max(aspect, 0.4), 2.95, 3.65);
      const desktopHeroCamZ = isShortDesktop ? 2.68 : 2.48;
      const desktopShowcaseCamZ = 2.52;

      const camZ = isMobile
        ? mobileCamZ
        : THREE.MathUtils.lerp(desktopHeroCamZ, desktopShowcaseCamZ, heroToShowcase);
      const camY = isMobile ? 0.64 : THREE.MathUtils.lerp(0.62, 0.68, heroToShowcase);
      const lookY = isMobile ? 0.24 : THREE.MathUtils.lerp(0.28, 0.36, heroToShowcase);
      camera.position.set(0, camY, camZ);
      camera.lookAt(0, lookY, 0);

      // Resting X/Y coordinates:
      // - Mobile: dead-center X=0, positioned in the upper ~48% of the screen cleanly above hero/flavor copy
      // - Desktop Hero: dead-center X=0, elevated cleanly above H1 even on 1280x720 screens
      // - Desktop Showcase: gracefully positioned on the right (X=+0.45) beside the left editorial copy
      const showcaseRestX = isMobile ? 0.0 : 0.45;
      const heroY = isMobile ? 0.26 : isShortDesktop ? 0.23 : 0.16;
      const showcaseY = isMobile ? 0.32 : 0.0;
      const slideSpan = isMobile ? 2.55 : 2.35;

      const flavorCursor = clamp(smoothProgress - 1.0, 0, FLAVORS.length - 1);

      flavorPivots.forEach((slot, i) => {
        if (!slot.loaded) {
          slot.pivot.visible = false;
          return;
        }

        const rel = i - flavorCursor;
        const absRel = Math.abs(rel);

        if (absRel > 1.2 || exitPhase >= 0.99) {
          slot.pivot.visible = false;
          return;
        }

        slot.pivot.visible = true;

        let xPos;
        if (i === 0 && smoothProgress < 1.0) {
          xPos = THREE.MathUtils.lerp(0, showcaseRestX, heroToShowcase);
        } else {
          xPos = showcaseRestX + rel * slideSpan;
        }

        const baseY =
          i === 0 && smoothProgress < 1.0 ? THREE.MathUtils.lerp(heroY, showcaseY, heroToShowcase) : showcaseY;
        const yPos = baseY + exitPhase * 0.22;

        const zPos = -absRel * 0.52 - exitPhase * 0.3;

        const mobileScale = 0.9;
        const desktopHeroScale = isShortDesktop ? 0.88 : 0.96;
        const desktopShowcaseScale = 0.98;
        const baseScale = isMobile
          ? mobileScale
          : i === 0
            ? THREE.MathUtils.lerp(desktopHeroScale, desktopShowcaseScale, heroToShowcase)
            : desktopShowcaseScale;

        const focusScale = THREE.MathUtils.lerp(baseScale, baseScale * 0.84, clamp(absRel, 0, 1));
        const finalScale = focusScale * (1 - exitPhase * 0.1);

        slot.pivot.position.set(xPos, yPos, zPos);
        slot.pivot.scale.setScalar(finalScale);

        // Keep front Bueno Doces emblem facing cleanly toward viewer with subtle sculptural angle
        const heroTurn = i === 0 ? THREE.MathUtils.lerp(0.0, 0.34, heroToShowcase) : 0;
        const scrollTurn = -rel * 0.82;
        const idleBreath = prefersReducedMotion ? 0 : Math.sin(elapsed * 0.65 + i * 1.4) * 0.07;
        const dragYaw = absRel < 0.5 ? dragStateRef.current.currentYawOffset : 0;

        slot.spinner.rotation.y = FLAVORS[i].defaultYaw * 0.65 + heroTurn + scrollTurn + idleBreath + dragYaw;

        const baseTilt = isMobile ? 0.15 : 0.13;
        slot.spinner.rotation.x = baseTilt + (i === 0 ? THREE.MathUtils.lerp(0.03, 0.0, heroToShowcase) : 0);
        slot.spinner.rotation.z = -rel * 0.05;

        slot.shadowMat.opacity = clamp((1 - absRel * 0.95) * (1 - exitPhase) * 0.85, 0, 0.85);
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointerdown', onPointerDown);
      pmrem.dispose();
      envTex.dispose();
      shadowTex.dispose();
      badgeTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgressRef, onReady]);

  return (
    <div
      ref={containerRef}
      className="cake-stage-3d"
      aria-hidden="true"
      data-active-flavor={activeFlavorIndex}
    />
  );
}
