import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = '/home/antigravity/rehitutcontato/bueno-doces';
const FORMA_DIR = path.join(ROOT, 'scripts/forma');
const MODELS_DIR = path.join(ROOT, 'public/models');
const PREVIEWS_DIR = path.join(ROOT, 'scripts/forma/previews');

fs.mkdirSync(MODELS_DIR, { recursive: true });
fs.mkdirSync(PREVIEWS_DIR, { recursive: true });

// Smooth 48-point rounded-square contour (12 pts per corner -> zero visible faceting)
function roundedSquareLoop(hw, cr, waveAmp = 0, wavePhase = 0, ptsPerCorner = 12) {
  const pts = [];
  const inner = hw - cr;
  const corners = [
    { cx: inner, cy: inner, a0: 0, a1: Math.PI / 2 },
    { cx: -inner, cy: inner, a0: Math.PI / 2, a1: Math.PI },
    { cx: -inner, cy: -inner, a0: Math.PI, a1: (3 * Math.PI) / 2 },
    { cx: inner, cy: -inner, a0: (3 * Math.PI) / 2, a1: 2 * Math.PI },
  ];
  for (const c of corners) {
    for (let i = 0; i < ptsPerCorner; i++) {
      const t = i / ptsPerCorner;
      const a = c.a0 + (c.a1 - c.a0) * t;
      const w = waveAmp ? Math.sin(a * 4 + wavePhase) * waveAmp : 0;
      const x = c.cx + (cr + w) * Math.cos(a);
      const y = c.cy + (cr + w) * Math.sin(a);
      pts.push([+x.toFixed(3), +y.toFixed(3)]);
    }
  }
  return pts;
}

function fmtPts(pts) {
  return '[' + pts.map(([x, y]) => `(${x},${y})`).join(',') + ']';
}

function potOuterHW(z) {
  const t = Math.max(0, Math.min(1, z / 76));
  return 26.5 + 7.0 * t;
}

function potOuterCR(z) {
  const t = Math.max(0, Math.min(1, z / 76));
  return 9.6 + 2.8 * t;
}

function buildLayerLoft(name, z0, z1, matStr, inset = 1.8, ampTop = 0, seed = 0) {
  const steps = 4;
  const slices = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const z = z0 + (z1 - z0) * u;
    const hw = potOuterHW(z) - inset;
    const cr = potOuterCR(z) - inset * 0.45;
    const wave = ampTop > 0 && u > 0.25 ? ampTop * Math.sin(u * Math.PI) : 0;
    const pts = roundedSquareLoop(hw, cr, wave, seed + u * 2.1, 12);
    slices.push(`(${z.toFixed(2)}, ${fmtPts(pts)})`);
  }
  return `${name} = loft([${slices.join(', ')}], segs=48)\n  | smooth(angle=55)\n  | ${matStr}`;
}

function buildPotShell() {
  const outerSlices = [0, 2.5, 18, 45, 68, 76].map((z) => {
    const shrink = z === 0 ? 1.5 : 0;
    const hw = potOuterHW(z) - shrink;
    const cr = potOuterCR(z) - shrink * 0.45;
    return `(${z.toFixed(2)}, ${fmtPts(roundedSquareLoop(hw, cr, 0, 0, 12))})`;
  });

  const rimOuterPts = roundedSquareLoop(potOuterHW(76) + 2.3, potOuterCR(76) + 1.3, 0, 0, 12);
  const rimInnerPts = roundedSquareLoop(potOuterHW(76) - 0.9, potOuterCR(76) - 0.5, 0, 0, 12);

  const frontY = -(potOuterHW(36) + 0.65);

  return `
units("mm")

pot_glass = loft([${outerSlices.join(', ')}], segs=48)
  | shell(1.45, open_top=true)
  | smooth(angle=55)
  | mat("pot_glass", color=(0.98, 0.99, 1.0), metallic=0.0, roughness=0.06, alpha=0.20, transmission=0.90, ior=1.48)

pot_rim = extrude2d(${fmtPts(rimOuterPts)}, 67.5, 76.8, holes=[${fmtPts(rimInnerPts)}])
  | smooth(angle=50)
  | mat("pot_rim", color=(0.97, 0.96, 0.95), metallic=0.0, roughness=0.14, alpha=0.35, transmission=0.70, ior=1.48)

label_badge = cyl(15.2, 1.0, segs=48, axis=y)
  | rot(-5.25, 0, 0)
  | move(0, ${frontY.toFixed(2)}, 36.0)
  | mat("label_badge", color=(0.13, 0.09, 0.07), metallic=0.04, roughness=0.40)
`;
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Exact upper surface Z of our 5-pillow piped crown so every topping sits flush on top (never buried!)
function crownSurfaceZ(x, y, baseZ, pillowRadius, pillowHeight) {
  let maxZ = baseZ;
  const rx = pillowRadius * 1.06;
  const rz = pillowRadius * pillowHeight;
  const pillows = [
    [-12.2, -12.2, baseZ, rx, rz],
    [12.2, -12.2, baseZ, rx, rz],
    [-12.2, 12.2, baseZ, rx, rz],
    [12.2, 12.2, baseZ, rx, rz],
    [0, 0, baseZ + 1.8, pillowRadius * 1.12, pillowRadius * 1.12 * pillowHeight * 1.08],
  ];
  for (const [cx, cy, cz, rxy, rh] of pillows) {
    const d2 = ((x - cx) ** 2 + (y - cy) ** 2) / (rxy * rxy);
    if (d2 < 1) {
      const z = cz + rh * Math.sqrt(1 - d2);
      if (z > maxZ) maxZ = z;
    }
  }
  return maxZ;
}

function buildPipedCrown(prefix, baseZ, matStr, pillowRadius = 15.8, pillowHeight = 0.52) {
  const offs = [
    [-12.2, -12.2],
    [12.2, -12.2],
    [-12.2, 12.2],
    [12.2, 12.2],
  ];
  const parts = [];
  offs.forEach(([x, y], i) => {
    parts.push(
      `${prefix}_pillow_${i} = sphere(${pillowRadius}) | scale(1.06, 1.06, ${pillowHeight}) | move(${x}, ${y}, ${baseZ}) | smooth(angle=60) | ${matStr}`
    );
  });
  parts.push(
    `${prefix}_center = sphere(${(pillowRadius * 1.12).toFixed(2)}) | scale(1.0, 1.0, ${(pillowHeight * 1.08).toFixed(2)}) | move(0, 0, ${(baseZ + 1.8).toFixed(2)}) | smooth(angle=60) | ${matStr}`
  );
  return parts.join('\n');
}

// 1. RED VELVET
function redVelvetScript() {
  const rng = makeRng(101);
  const baseZ = 74.6;
  const pr = 15.6;
  const ph = 0.50;
  const crumbPos = [];
  const crumbRot = [];
  const crumbScale = [];
  for (let i = 0; i < 64; i++) {
    const r = Math.pow(rng(), 0.62) * 23.0;
    const a = rng() * Math.PI * 2;
    const x = r * Math.cos(a);
    const y = r * Math.sin(a);
    const z = crownSurfaceZ(x, y, baseZ, pr, ph) + 0.6 + rng() * 1.1;
    crumbPos.push(`(${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)})`);
    crumbRot.push(`(${(rng() * 180).toFixed(1)},${(rng() * 180).toFixed(1)},${(rng() * 180).toFixed(1)})`);
    const sx = (0.75 + rng() * 1.05).toFixed(2);
    const sy = (0.70 + rng() * 0.95).toFixed(2);
    const sz = (0.55 + rng() * 0.75).toFixed(2);
    crumbScale.push(`(${sx},${sy},${sz})`);
  }

  const creamMat = 'mat("cream_cheese", color=(0.98, 0.95, 0.90), metallic=0.0, roughness=0.26)';
  const spongeMat = 'mat("red_velvet_sponge", color=(0.64, 0.09, 0.14), metallic=0.0, roughness=0.86)';
  const crumbMat = 'mat("red_velvet_crumb", color=(0.56, 0.07, 0.11), metallic=0.0, roughness=0.90)';

  return `${buildPotShell()}

${buildLayerLoft('layer_1_cream', 1.9, 16.5, creamMat, 1.75, 0.35, 0.4)}
${buildLayerLoft('layer_2_sponge', 15.8, 33.8, spongeMat, 1.8, 0.65, 1.7)}
${buildLayerLoft('layer_3_cream', 33.0, 48.0, creamMat, 1.75, 0.45, 2.9)}
${buildLayerLoft('layer_4_sponge', 47.2, 64.0, spongeMat, 1.8, 0.7, 4.1)}
${buildLayerLoft('layer_5_cream_top', 63.2, 74.8, creamMat, 1.75, 0.3, 0.8)}

${buildPipedCrown('crown', baseZ, creamMat, pr, ph)}

_crumb = box(2.8, 2.3, 1.9) | bevel(all, 0.5, segs=1) | ${crumbMat}
garnish_crumbs = inst(_crumb, at=[${crumbPos.join(',')}], rot=[${crumbRot.join(',')}], scale=[${crumbScale.join(',')}], name="rv_crumb")
`;
}

// 2. BRIGADEIRO (faithful to image_4.png)
function brigadeiroScript() {
  const rng = makeRng(202);
  const baseZ = 74.4;
  const pr = 16.2;
  const ph = 0.52;
  const splitPos = [];
  const splitRot = [];
  const splitScale = [];
  for (let i = 0; i < 64; i++) {
    const r = Math.pow(rng(), 0.72) * 16.5;
    const a = rng() * Math.PI * 2;
    const x = r * Math.cos(a);
    const y = r * Math.sin(a);
    const mound = Math.max(0, 1 - (r / 17.5) ** 2) * 3.8;
    const z = crownSurfaceZ(x, y, baseZ, pr, ph) + 0.5 + mound + rng() * 1.4;
    splitPos.push(`(${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)})`);
    splitRot.push(`(${(rng() * 140 - 70).toFixed(1)},${(rng() * 140 - 70).toFixed(1)},${(rng() * 360).toFixed(1)})`);
    const sx = (0.85 + rng() * 0.45).toFixed(2);
    const sy = (0.8 + rng() * 0.45).toFixed(2);
    const sz = (0.75 + rng() * 0.45).toFixed(2);
    splitScale.push(`(${sx},${sy},${sz})`);
  }

  const brigMat = 'mat("brigadeiro_cream", color=(0.35, 0.19, 0.12), metallic=0.04, roughness=0.17)';
  const spongeMat = 'mat("cocoa_sponge", color=(0.21, 0.11, 0.07), metallic=0.0, roughness=0.88)';
  const splitMat = 'mat("belgian_split", color=(0.12, 0.06, 0.04), metallic=0.06, roughness=0.20)';

  return `${buildPotShell()}

${buildLayerLoft('layer_1_brig', 1.9, 17.5, brigMat, 1.75, 0.4, 0.6)}
${buildLayerLoft('layer_2_sponge', 16.8, 33.8, spongeMat, 1.8, 0.65, 2.0)}
${buildLayerLoft('layer_3_brig', 33.0, 50.5, brigMat, 1.75, 0.5, 3.3)}
${buildLayerLoft('layer_4_sponge', 49.8, 63.5, spongeMat, 1.8, 0.65, 4.7)}
${buildLayerLoft('layer_5_brig_top', 62.8, 74.5, brigMat, 1.75, 0.3, 1.2)}

${buildPipedCrown('crown', baseZ, brigMat, pr, ph)}

_split = box(3.6, 2.4, 1.4) | bevel(all, 0.25, segs=1) | ${splitMat}
garnish_splits = inst(_split, at=[${splitPos.join(',')}], rot=[${splitRot.join(',')}], scale=[${splitScale.join(',')}], name="choc_split")
`;
}

// 3. NINHO COM NUTELLA (faithful to image_2.png & image_5.png + sculpted Nutella ribbon right on top!)
function ninhoNutellaScript() {
  const rng = makeRng(303);
  const baseZ = 74.8;
  const pr = 16.0;
  const ph = 0.46;

  // Glossy Nutella swirl floating cleanly right on top of the Ninho pillow crown
  const swirlPts = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const angle = t * Math.PI * 3.4;
    const r = 1.8 + t * 18.8;
    const x = r * Math.cos(angle);
    const y = r * Math.sin(angle);
    const z = crownSurfaceZ(x, y, baseZ, pr, ph) + 1.05;
    swirlPts.push(`(${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)})`);
  }

  // Roasted hazelnut / chocolate drops accents on top
  const dropPos = [];
  const dropScale = [];
  for (let i = 0; i < 18; i++) {
    const r = 4 + Math.sqrt(rng()) * 17;
    const a = rng() * Math.PI * 2;
    const x = r * Math.cos(a);
    const y = r * Math.sin(a);
    const z = crownSurfaceZ(x, y, baseZ, pr, ph) + 0.8;
    dropPos.push(`(${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)})`);
    const s = (0.8 + rng() * 0.7).toFixed(2);
    dropScale.push(`(${s},${s},${(s * 0.75).toFixed(2)})`);
  }

  const ninhoMat = 'mat("ninho_cream", color=(0.98, 0.95, 0.87), metallic=0.0, roughness=0.28)';
  const spongeMat = 'mat("cocoa_sponge", color=(0.36, 0.22, 0.15), metallic=0.0, roughness=0.86)';
  const nutellaMat = 'mat("nutella_cream", color=(0.18, 0.08, 0.04), metallic=0.06, roughness=0.12)';
  const hazelnutMat = 'mat("hazelnut_bit", color=(0.56, 0.36, 0.20), metallic=0.0, roughness=0.52)';

  return `${buildPotShell()}

${buildLayerLoft('layer_1_ninho', 1.9, 15.8, ninhoMat, 1.75, 0.35, 0.2)}
${buildLayerLoft('layer_2_sponge', 15.0, 29.8, spongeMat, 1.8, 0.6, 1.5)}
${buildLayerLoft('layer_3_nutella', 29.0, 49.8, nutellaMat, 1.75, 0.55, 2.8)}
${buildLayerLoft('layer_4_sponge', 49.0, 62.5, spongeMat, 1.8, 0.65, 3.9)}
${buildLayerLoft('layer_5_ninho_top', 61.8, 75.2, ninhoMat, 1.75, 0.3, 0.5)}

${buildPipedCrown('crown', baseZ, ninhoMat, pr, ph)}

garnish_swirl = tube([${swirlPts.join(',')}], r=1.55) | smooth(angle=55) | ${nutellaMat}

_drop = sphere(1.25) | ${hazelnutMat}
garnish_hazelnuts = inst(_drop, at=[${dropPos.join(',')}], scale=[${dropScale.join(',')}], name="hazelnut_drop")
`;
}

// 4. PRESTIGIO (faithful to image_2.png: white coconut beijinho + dark chocolate sponge + snowy coconut shavings + dark chocolate drizzle on top!)
function prestigioScript() {
  const rng = makeRng(404);
  const baseZ = 74.6;
  const pr = 15.8;
  const ph = 0.48;

  const flakePos = [];
  const flakeRot = [];
  const flakeScale = [];
  for (let i = 0; i < 66; i++) {
    const r = Math.pow(rng(), 0.65) * 23.0;
    const a = rng() * Math.PI * 2;
    const x = r * Math.cos(a);
    const y = r * Math.sin(a);
    const z = crownSurfaceZ(x, y, baseZ, pr, ph) + 0.75 + rng() * 1.2;
    flakePos.push(`(${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)})`);
    flakeRot.push(`(${(rng() * 50 - 25).toFixed(1)},${(rng() * 50 - 25).toFixed(1)},${(rng() * 360).toFixed(1)})`);
    const sx = (0.9 + rng() * 0.9).toFixed(2);
    const sy = (0.55 + rng() * 0.6).toFixed(2);
    const sz = (0.65 + rng() * 0.4).toFixed(2);
    flakeScale.push(`(${sx},${sy},${sz})`);
  }

  // Glossy dark chocolate zigzag drizzle sitting cleanly ON TOP of the coconut crown
  const drizzlePts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const x = -19 + t * 38;
    const y = Math.sin(t * Math.PI * 3) * 12.0;
    const z = crownSurfaceZ(x, y, baseZ, pr, ph) + 1.05;
    drizzlePts.push(`(${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)})`);
  }

  const beijinhoMat = 'mat("coconut_cream", color=(0.98, 0.96, 0.92), metallic=0.0, roughness=0.30)';
  const spongeMat = 'mat("dark_chocolate_sponge", color=(0.20, 0.10, 0.06), metallic=0.0, roughness=0.88)';
  const flakeMat = 'mat("coconut_flake", color=(0.99, 0.99, 0.97), metallic=0.0, roughness=0.58)';
  const chocoDrizzleMat = 'mat("dark_choc_drizzle", color=(0.15, 0.07, 0.04), metallic=0.05, roughness=0.14)';

  return `${buildPotShell()}

${buildLayerLoft('layer_1_beijinho', 1.9, 16.5, beijinhoMat, 1.75, 0.35, 0.9)}
${buildLayerLoft('layer_2_sponge', 15.8, 34.0, spongeMat, 1.8, 0.65, 2.2)}
${buildLayerLoft('layer_3_beijinho', 33.2, 51.0, beijinhoMat, 1.75, 0.45, 3.5)}
${buildLayerLoft('layer_4_sponge', 50.2, 63.8, spongeMat, 1.8, 0.65, 4.9)}
${buildLayerLoft('layer_5_beijinho_top', 63.0, 74.8, beijinhoMat, 1.75, 0.3, 1.1)}

${buildPipedCrown('crown', baseZ, beijinhoMat, pr, ph)}

garnish_drizzle = tube([${drizzlePts.join(',')}], r=1.25) | smooth(angle=55) | ${chocoDrizzleMat}

_flake = box(4.8, 1.7, 0.65) | bevel(all, 0.16, segs=1) | ${flakeMat}
garnish_flakes = inst(_flake, at=[${flakePos.join(',')}], rot=[${flakeRot.join(',')}], scale=[${flakeScale.join(',')}], name="coco_flake")
`;
}

const MODELS = [
  { id: 'bolo-red-velvet', script: redVelvetScript() },
  { id: 'bolo-brigadeiro', script: brigadeiroScript() },
  { id: 'bolo-ninho-nutella', script: ninhoNutellaScript() },
  { id: 'bolo-prestigio', script: prestigioScript() },
];

for (const m of MODELS) {
  const scriptPath = path.join(FORMA_DIR, `${m.id}.forma`);
  const glbPath = path.join(MODELS_DIR, `${m.id}.glb`);
  const pngPath = path.join(PREVIEWS_DIR, `${m.id}.png`);
  fs.writeFileSync(scriptPath, m.script, 'utf8');
  console.log(`\n=== Building ${m.id} ===`);
  const out = execFileSync(
    'npx',
    ['-y', 'forma-3d', 'eval', '--strict', '--scene', '--out', glbPath, '--render', pngPath, '--view', 'iso', scriptPath],
    { encoding: 'utf8' }
  );
  console.log(out.split('\n')[0]);
  const stat = fs.statSync(glbPath);
  console.log(`GLB size: ${(stat.size / 1024).toFixed(1)} KB`);
}
