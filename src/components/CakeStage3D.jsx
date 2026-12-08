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
  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(38, 20, 10, 0.34)');
  grad.addColorStop(0.45, 'rgba(38, 20, 10, 0.15)');
  grad.addColorStop(0.76, 'rgba(38, 20, 10, 0.03)');
  grad.addColorStop(1, 'rgba(38, 20, 10, 0.0)');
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

  ctx.strokeStyle = 'rgba(243, 207, 174, 0.58)';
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

// Generate seamless cylindrical + planar top UVs directly on Forma polyhedral meshes so real cake textures wrap without seams
function applyCakeUVs(geometry, repeatU = 2.6, repeatV = 1.25, topScale = 18.0) {
  const pos = geometry.attributes.position;
  if (!pos) return;
  if (!geometry.attributes.normal) {
    geometry.computeVertexNormals();
  }
  const norm = geometry.attributes.normal;
  geometry.computeBoundingBox();
  const bbox = geometry.boundingBox;
  const cx = (bbox.min.x + bbox.max.x) * 0.5;
  const cz = (bbox.min.z + bbox.max.z) * 0.5;
  const minY = bbox.min.y;
  const spanY = Math.max(0.001, bbox.max.y - bbox.min.y);
  const spanXZ = Math.max(0.001, Math.max(bbox.max.x - bbox.min.x, bbox.max.z - bbox.min.z));

  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) - cx;
    const y = pos.getY(i);
    const z = pos.getZ(i) - cz;
    const ny = norm ? Math.abs(norm.getY(i)) : 0;

    if (ny > 0.62) {
      // Top / bottom surfaces: smooth planar projection so frosting swirls & crumbs look natural
      uvs[i * 2] = (x / spanXZ) * (topScale * 0.08) + 0.5;
      uvs[i * 2 + 1] = (z / spanXZ) * (topScale * 0.08) + 0.5;
    } else {
      // Side walls: wrap smoothly around pot perimeter
      const angle = Math.atan2(x, z);
      const u = (angle / (Math.PI * 2) + 0.5) * repeatU;
      const v = ((y - minY) / spanY) * repeatV;
      uvs[i * 2] = u;
      uvs[i * 2 + 1] = v;
    }
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

function loadTextureSet(texLoader, renderer) {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const load = (url, isColor) => {
    const tex = texLoader.load(url);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = maxAniso;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    redVelvet: {
      map: load('/textures/red-velvet-sponge.webp', true),
      bumpMap: load('/textures/red-velvet-sponge-bump.webp', false),
    },
    chocoSponge: {
      map: load('/textures/chocolate-sponge.webp', true),
      bumpMap: load('/textures/chocolate-sponge-bump.webp', false),
    },
    cream: {
      map: load('/textures/cream-frosting.webp', true),
      bumpMap: load('/textures/cream-frosting-bump.webp', false),
    },
    brigadeiro: {
      map: load('/textures/brigadeiro-ganache.webp', true),
      bumpMap: load('/textures/brigadeiro-ganache-bump.webp', false),
    },
    beijinho: {
      map: load('/textures/coconut-beijinho.webp', true),
      bumpMap: load('/textures/coconut-beijinho-bump.webp', false),
    },
  };
}

// Apply photorealistic macro food PBR textures + micro-relief bump maps to every part of the Forma cake pot
function enhanceModelMaterials(root, textures) {
  let badgeMesh = null;

  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const meshName = (obj.name || '').toLowerCase();
    const matName = (obj.material?.name || '').toLowerCase();
    const key = `${meshName} ${matName}`;

    obj.castShadow = false;
    obj.receiveShadow = false;

    if (key.includes('pot_glass')) {
      // Ultra-clear acrylic wall: crisp corner highlights without washing out the rich dark cake textures inside
      obj.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#fffdf9'),
        transparent: true,
        opacity: 0.11,
        roughness: 0.04,
        metalness: 0.0,
        reflectivity: 1.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.025,
        ior: 1.5,
        envMapIntensity: 1.9,
        depthWrite: false,
        side: THREE.FrontSide,
      });
      obj.renderOrder = 3;
    } else if (key.includes('pot_rim')) {
      obj.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#faf6ef'),
        transparent: true,
        opacity: 0.34,
        roughness: 0.12,
        metalness: 0.0,
        clearcoat: 0.95,
        clearcoatRoughness: 0.06,
        ior: 1.49,
        envMapIntensity: 1.5,
        depthWrite: false,
      });
      obj.renderOrder = 4;
    } else if (key.includes('label_badge')) {
      obj.material = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#1c120e'),
        roughness: 0.4,
        metalness: 0.06,
      });
      obj.renderOrder = 5;
      badgeMesh = obj;
    } else if (key.includes('red_velvet_sponge') || key.includes('red_velvet_crumb')) {
      const isCrumb = key.includes('crumb');
      applyCakeUVs(obj.geometry, isCrumb ? 1.0 : 3.2, isCrumb ? 1.0 : 1.05, 14);
      obj.material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(isCrumb ? '#d6b4b8' : '#edd4d7'),
        map: textures.redVelvet.map,
        bumpMap: textures.redVelvet.bumpMap,
        bumpScale: isCrumb ? 0.008 : 0.016,
        roughness: 0.92,
        metalness: 0.0,
      });
      obj.renderOrder = isCrumb ? 3 : 1;
    } else if (key.includes('cocoa_sponge') || key.includes('dark_chocolate_sponge')) {
      applyCakeUVs(obj.geometry, 3.2, 1.05, 14);
      obj.material = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#e8d8ce'),
        map: textures.chocoSponge.map,
        bumpMap: textures.chocoSponge.bumpMap,
        bumpScale: 0.017,
        roughness: 0.9,
        metalness: 0.0,
      });
      obj.renderOrder = 1;
    } else if (key.includes('brigadeiro') || key.includes('nutella') || key.includes('drizzle')) {
      const isCrown = meshName.includes('crown');
      const isNutella = key.includes('nutella');
      applyCakeUVs(obj.geometry, 2.2, 0.95, isCrown ? 11 : 14);
      obj.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(isNutella ? '#c8aa9c' : '#efe2da'),
        map: textures.brigadeiro.map,
        bumpMap: textures.brigadeiro.bumpMap,
        bumpScale: isCrown ? 0.011 : 0.013,
        roughness: isNutella ? 0.14 : 0.18,
        metalness: 0.02,
        clearcoat: 0.84,
        clearcoatRoughness: 0.12,
        envMapIntensity: 1.25,
      });
      obj.renderOrder = 2;
    } else if (key.includes('split')) {
      // Chunky Belgian chocolate splits on top of Brigadeiro
      obj.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#20100a'),
        roughness: 0.22,
        metalness: 0.04,
        clearcoat: 0.65,
        clearcoatRoughness: 0.18,
      });
      obj.renderOrder = 3;
    } else if (key.includes('coconut_cream') || key.includes('beijinho')) {
      const isCrown = meshName.includes('crown');
      applyCakeUVs(obj.geometry, 2.6, 1.0, isCrown ? 12 : 14);
      obj.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#fffdf8'),
        map: textures.beijinho.map,
        bumpMap: textures.beijinho.bumpMap,
        bumpScale: 0.014,
        roughness: 0.42,
        metalness: 0.0,
        clearcoat: 0.24,
        clearcoatRoughness: 0.34,
        sheen: 0.25,
        sheenColor: new THREE.Color('#ffffff'),
      });
      obj.renderOrder = 2;
    } else if (key.includes('cream_cheese') || key.includes('ninho_cream')) {
      const isCrown = meshName.includes('crown');
      const isNinho = key.includes('ninho');
      applyCakeUVs(obj.geometry, 2.2, 0.95, isCrown ? 10 : 14);
      obj.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(isNinho ? '#fdf8ec' : '#fffcf7'),
        map: textures.cream.map,
        bumpMap: textures.cream.bumpMap,
        bumpScale: isCrown ? 0.01 : 0.012,
        roughness: 0.34,
        metalness: 0.0,
        clearcoat: 0.28,
        clearcoatRoughness: 0.28,
        sheen: 0.3,
        sheenColor: new THREE.Color('#fffaf0'),
      });
      obj.renderOrder = 2;
    } else if (key.includes('coconut_flake')) {
      obj.material = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#fcfaf4'),
        roughness: 0.62,
        metalness: 0.0,
      });
      obj.renderOrder = 3;
    } else if (key.includes('hazelnut')) {
      obj.material = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#8e5c34'),
        roughness: 0.48,
        metalness: 0.02,
      });
      obj.renderOrder = 3;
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

  const frontZ = box.max.z - size.z * 0.22;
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
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    // Warm food-photography studio lighting (raking side key brings out real cake sponge pores!)
    const hemi = new THREE.HemisphereLight('#fffaf0', '#b89a7e', 1.02);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff2e0', 2.35);
    keyLight.position.set(2.9, 3.8, 2.8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#f2dcc3', 0.85);
    fillLight.position.set(-3.4, 1.8, 2.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#ffe6c6', 1.35);
    rimLight.position.set(-1.1, 3.4, -3.2);
    scene.add(rimLight);

    const shadowTex = createSoftShadowTexture();
    const texLoader = new THREE.TextureLoader();
    const textures = loadTextureSet(texLoader, renderer);

    const flavorPivots = FLAVORS.map(() => {
      const pivot = new THREE.Group();
      pivot.visible = false;

      const shadowGeo = new THREE.PlaneGeometry(0.94, 0.94);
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

          const badgeMesh = enhanceModelMaterials(model, textures);
          flavorPivots[index].spinner.add(model);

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
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(container);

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

    // Dwell curve: gives each flavor a generous centered resting window before sliding smoothly to the next
    const dwellCursor = (raw) => {
      const idx = Math.floor(raw);
      const frac = raw - idx;
      const eased = smoothstep(0.22, 0.78, frac);
      return idx + eased;
    };

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const targetProgress = scrollProgressRef.current || 0;
      const lerpFactor = prefersReducedMotion ? 0.45 : 1 - Math.exp(-10.5 * dt);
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

      const heroToShowcase = smoothstep(0.08, 0.88, smoothProgress);
      const exitPhase = smoothstep(4.05, 4.45, smoothProgress);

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

      const showcaseRestX = isMobile ? 0.0 : 0.45;
      const heroY = isMobile ? 0.26 : isShortDesktop ? 0.23 : 0.16;
      const showcaseY = isMobile ? 0.32 : 0.0;
      const slideSpan = isMobile ? 2.55 : 2.35;

      const rawCursor = clamp(smoothProgress - 1.0, 0, FLAVORS.length - 1);
      const flavorCursor = dwellCursor(rawCursor);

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
      ro?.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointerdown', onPointerDown);
      Object.values(textures).forEach((t) => {
        t.map.dispose();
        t.bumpMap.dispose();
      });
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
