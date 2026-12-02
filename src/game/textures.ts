import * as THREE from 'three';
import type { ArenaId } from './types';

export interface ArenaFloorTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface StoneTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface ArmorTextureSet {
  /** Subtle neutral albedo variation map for hammered/engraved armor steel */
  armorMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  /** Woven royal cloth / tunic / cape PBR maps */
  fabricMap: THREE.CanvasTexture;
  fabricNormalMap: THREE.CanvasTexture;
  fabricRoughnessMap: THREE.CanvasTexture;
  /** Pebbled stitched battle leather PBR maps */
  leatherMap: THREE.CanvasTexture;
  leatherNormalMap: THREE.CanvasTexture;
  /** Subtle organic skin albedo micro-variation & pore normal map */
  skinMap: THREE.CanvasTexture;
  skinNormalMap: THREE.CanvasTexture;
  /** Interlocking reptilian / dragon / wyvern scales PBR maps */
  scaleMap: THREE.CanvasTexture;
  scaleNormalMap: THREE.CanvasTexture;
  scaleRoughnessMap: THREE.CanvasTexture;
  /** Layered directional beast fur & plumage PBR maps */
  furMap: THREE.CanvasTexture;
  furNormalMap: THREE.CanvasTexture;
  /** Weathered porous bone / chitin / ivory PBR maps */
  boneMap: THREE.CanvasTexture;
  boneNormalMap: THREE.CanvasTexture;
  /** Faceted arcane crystal & gemstone PBR maps (Heroes, Pets, Boss Cores) */
  crystalMap: THREE.CanvasTexture;
  crystalNormalMap: THREE.CanvasTexture;
  /** Battle-scarred obsidian / chitin plated carapace PBR maps (Bosses & Mini-Bosses) */
  bossChitinMap: THREE.CanvasTexture;
  bossChitinNormalMap: THREE.CanvasTexture;
  /** Samurai O-Yoroi lacquered lamellar plate + braided silk lacing PBR maps */
  lacquerPlateMap: THREE.CanvasTexture;
  lacquerPlateNormalMap: THREE.CanvasTexture;
  /** Fluted celestial marble & golden cathedral filigree plate PBR maps */
  celestialMarbleMap: THREE.CanvasTexture;
  celestialMarbleNormalMap: THREE.CanvasTexture;
  /** Cracked abyssal obsidian-iron with etched geometric runes & heavy rivets PBR maps */
  abyssalRuneMap: THREE.CanvasTexture;
  abyssalRuneNormalMap: THREE.CanvasTexture;
  /** Midnight astral brocade velvet with constellation gold-thread embroidery PBR maps */
  cosmicSilkMap: THREE.CanvasTexture;
  cosmicSilkNormalMap: THREE.CanvasTexture;
  /** Weathered timber wood planks with grain, knots & iron nails for bridges & swamp boardwalks */
  woodPlankMap: THREE.CanvasTexture;
  woodPlankNormalMap: THREE.CanvasTexture;
  /** Victorian gothic charcoal-velvet baroque floral damask jacquard PBR maps */
  gothicDamaskMap: THREE.CanvasTexture;
  gothicDamaskNormalMap: THREE.CanvasTexture;
  gothicDamaskRoughnessMap: THREE.CanvasTexture;
  /** Painterly hand-brushed distressed dark gothic coat & harness leather PBR maps */
  painterlyLeatherMap: THREE.CanvasTexture;
  painterlyLeatherNormalMap: THREE.CanvasTexture;
  /** Layered bird / owl / falcon overlapping plumage feathers with rachis shafts & barbs */
  featherMap: THREE.CanvasTexture;
  featherNormalMap: THREE.CanvasTexture;
  featherRoughnessMap: THREE.CanvasTexture;
  /** Leathery veined dragon & wyvern wing membrane with cartilage ridges & organic pores */
  wingMembraneMap: THREE.CanvasTexture;
  wingMembraneNormalMap: THREE.CanvasTexture;
  /** Deeply furrowed ancient tree bark & mossy crevices for Sanctuary / Swamp / Frost biomes */
  barkMap: THREE.CanvasTexture;
  barkNormalMap: THREE.CanvasTexture;
  barkRoughnessMap: THREE.CanvasTexture;
  /** Organic pebbled & scarred beast/ogre/goblin hide PBR maps */
  monsterHideMap: THREE.CanvasTexture;
  monsterHideNormalMap: THREE.CanvasTexture;
  /** Subsurface-fractured glacier ice & frost-veined crystal PBR maps */
  iceCrystalMap: THREE.CanvasTexture;
  iceCrystalNormalMap: THREE.CanvasTexture;
  iceCrystalRoughnessMap: THREE.CanvasTexture;
}

/** Deterministic PRNG for crisp, artifact-free procedural textures */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fast tileable 2D value-noise hash in [0, 1] with exact period wrapping */
function tileHash2D(ix: number, iy: number, period: number, seed: number): number {
  const wx = ((ix % period) + period) % period;
  const wy = ((iy % period) + period) % period;
  let h = (wx * 374761393 + wy * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Tileable smooth 2D value noise in [0, 1] */
function tileNoise2D(u: number, v: number, freq: number, seed: number): number {
  const x = u * freq;
  const y = v * freq;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = tileHash2D(ix, iy, freq, seed);
  const n10 = tileHash2D(ix + 1, iy, freq, seed);
  const n01 = tileHash2D(ix, iy + 1, freq, seed);
  const n11 = tileHash2D(ix + 1, iy + 1, freq, seed);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

/** Tileable multi-octave fractal Brownian motion (fBm) in [0, 1] */
function tileFbm2D(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let o = 0; o < octaves; o++) {
    sum += tileNoise2D(u, v, freq, seed + o * 97) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

/** Tileable Voronoi edge distance (F2 - F1) for photorealistic stone/ice/basalt/cracked earth cells */
function tileVoronoiEdge(u: number, v: number, cells: number, seed: number): { f1: number; edge: number } {
  const x = u * cells;
  const y = v * cells;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let d1 = 9;
  let d2 = 9;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = ix + dx;
      const cy = iy + dy;
      const ox = tileHash2D(cx, cy, cells, seed);
      const oy = tileHash2D(cx, cy, cells, seed + 511);
      const dist = Math.hypot(cx + ox - x, cy + oy - y);
      if (dist < d1) {
        d2 = d1;
        d1 = dist;
      } else if (dist < d2) {
        d2 = dist;
      }
    }
  }
  return { f1: Math.min(1, d1), edge: Math.min(1, d2 - d1) };
}

/**
 * Injects pixel-accurate AAA multi-octave fBm + Voronoi cellular surface micro-relief,
 * crevice ambient occlusion, and physically accurate wet/dry roughness modulation
 * directly into biome floor textures.
 */
function applyBiomeMicroDetailPass(
  mapCanvas: HTMLCanvasElement,
  heightCanvas: HTMLCanvasElement,
  roughCanvas: HTMLCanvasElement,
  arenaId: ArenaId,
  seed: number,
): void {
  const mw = mapCanvas.width;
  const mh = mapCanvas.height;
  const hw = heightCanvas.width;
  const hh = heightCanvas.height;
  const mctx = mapCanvas.getContext('2d')!;
  const hctx = heightCanvas.getContext('2d')!;
  const rctx = roughCanvas.getContext('2d')!;

  const mImg = mctx.getImageData(0, 0, mw, mh);
  const hImg = hctx.getImageData(0, 0, hw, hh);
  const rImg = rctx.getImageData(0, 0, hw, hh);
  const md = mImg.data;
  const hd = hImg.data;
  const rd = rImg.data;

  // Compute tileable micro-relief at 512x512 and apply cleanly to height, roughness, and 1024x1024 albedo
  for (let y = 0; y < hh; y++) {
    const v = y / hh;
    for (let x = 0; x < hw; x++) {
      const u = x / hw;
      const fbmCoarse = tileFbm2D(u, v, 8, 3, seed);
      const fbmFine = tileFbm2D(u, v, 32, 2, seed + 131);
      let heightDelta = (fbmCoarse - 0.5) * 44 + (fbmFine - 0.5) * 28;
      let aoMul = 0.88 + fbmCoarse * 0.22 + (fbmFine - 0.5) * 0.1;
      let roughDelta = (fbmFine - 0.5) * 30;
      let tintR = 0;
      let tintG = 0;
      let tintB = 0;

      if (arenaId === 'volcano') {
        const vor = tileVoronoiEdge(u, v, 10, seed + 19);
        const fissure = vor.edge < 0.085 ? (0.085 - vor.edge) / 0.085 : 0;
        heightDelta -= fissure * 78;
        if (fissure > 0.35 && fbmCoarse > 0.44) {
          const glow = (fissure - 0.35) / 0.65;
          tintR += glow * 92;
          tintG += glow * 26;
          tintB += glow * 4;
          roughDelta -= glow * 110;
        } else {
          aoMul *= 1 - fissure * 0.45;
        }
      } else if (arenaId === 'frost') {
        const vor = tileVoronoiEdge(u, v, 9, seed + 29);
        const crack = vor.edge < 0.07 ? (0.07 - vor.edge) / 0.07 : 0;
        heightDelta -= crack * 52;
        const icePatch = fbmCoarse > 0.56 ? (fbmCoarse - 0.56) / 0.44 : 0;
        roughDelta -= icePatch * 135; // wet-glaze glacier ice specular vs dry snow
        tintB += icePatch * 18 + crack * 24;
        tintG += icePatch * 10 + crack * 14;
      } else if (arenaId === 'desert') {
        // Wind-sculpted sand ripples + sun-baked sandstone strata
        const ripple = Math.sin((u * 18 + fbmCoarse * 2.2) * Math.PI * 2) * 0.5 + 0.5;
        heightDelta += (ripple - 0.5) * 34;
        aoMul *= 0.91 + ripple * 0.16;
        roughDelta += 14 - ripple * 16;
      } else if (arenaId === 'swamp') {
        // Wet peat-bog puddles vs mossy mud ridges
        const puddle = fbmCoarse < 0.36 ? (0.36 - fbmCoarse) / 0.36 : 0;
        heightDelta -= puddle * 46;
        roughDelta -= puddle * 165; // slick mirror-wet mire water
        tintG += puddle * 14;
        tintB += puddle * 8;
        aoMul *= 1 - puddle * 0.25;
      } else if (arenaId === 'crypt') {
        // Wet cathedral flagstone wear + damp stone mortar
        const vor = tileVoronoiEdge(u, v, 8, seed + 47);
        const mortar = vor.edge < 0.065 ? (0.065 - vor.edge) / 0.065 : 0;
        const damp = fbmCoarse < 0.38 ? (0.38 - fbmCoarse) / 0.38 : 0;
        heightDelta -= mortar * 62;
        aoMul *= 1 - mortar * 0.42;
        roughDelta -= damp * 120;
      } else if (arenaId === 'olympus') {
        // Polished marble mineral veining + subtle gold-leaf micro-flecks
        const vein = Math.abs(Math.sin((u * 5 + v * 3 + fbmCoarse * 2.6) * Math.PI * 2));
        const veinMask = vein < 0.09 ? (0.09 - vein) / 0.09 : 0;
        heightDelta -= veinMask * 18;
        tintR += veinMask * 24;
        tintG += veinMask * 18;
        tintB += veinMask * 6;
        roughDelta -= 28 + (1 - veinMask) * 26;
      } else {
        // Sanctuary: rich forest loam, mossy flagstone cracks & dew moisture
        const vor = tileVoronoiEdge(u, v, 10, seed + 71);
        const crevice = vor.edge < 0.08 ? (0.08 - vor.edge) / 0.08 : 0;
        heightDelta -= crevice * 42;
        const moss = fbmCoarse > 0.54 ? (fbmCoarse - 0.54) / 0.46 : 0;
        tintG += moss * 18 + crevice * 10;
        tintR -= moss * 6;
        aoMul *= 1 - crevice * 0.32;
        roughDelta += moss * 24 - (fbmCoarse < 0.32 ? 90 : 0);
      }

      const hi = (y * hw + x) * 4;
      const nh = Math.max(0, Math.min(255, Math.round(hd[hi] + heightDelta)));
      hd[hi] = nh;
      hd[hi + 1] = nh;
      hd[hi + 2] = nh;

      const nr = Math.max(42, Math.min(250, Math.round(rd[hi] + roughDelta)));
      rd[hi] = nr;
      rd[hi + 1] = nr;
      rd[hi + 2] = nr;

      // Apply micro-AO & biome tint onto the 2x2 block of 1024x1024 albedo pixels
      const mx0 = x * 2;
      const my0 = y * 2;
      for (let sy = 0; sy < 2; sy++) {
        const rowOff = (my0 + sy) * mw;
        for (let sx = 0; sx < 2; sx++) {
          const mi = (rowOff + mx0 + sx) * 4;
          const jitter = ((sx ^ sy) === 0 ? 1.018 : 0.982) * aoMul;
          md[mi] = Math.max(0, Math.min(255, Math.round(md[mi] * jitter + tintR)));
          md[mi + 1] = Math.max(0, Math.min(255, Math.round(md[mi + 1] * jitter + tintG)));
          md[mi + 2] = Math.max(0, Math.min(255, Math.round(md[mi + 2] * jitter + tintB)));
        }
      }
    }
  }

  mctx.putImageData(mImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
}

/**
 * Converts a grayscale heightmap canvas into a seamless wrapping tangent-space Normal Map
 * using a 3x3 Sobel filter for genuine AAA surface micro-relief.
 */
function heightCanvasToNormalMap(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const hy = ((y % h) + h) % h;
    return srcData[(hy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  const normalMap = new THREE.CanvasTexture(outCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeatX, repeatY);
  normalMap.anisotropy = Math.min(8, maxAnisotropy);
  normalMap.needsUpdate = true;
  return normalMap;
}

/**
 * Generates high-detail AAA PBR Albedo + Sobel Normal + Roughness maps tailored to each arena biome.
 */
export function createArenaFloorTextures(
  maxAnisotropy: number,
  arenaId: ArenaId = 'sanctuary',
  arenaRadius = 36,
): ArenaFloorTextureSet {
  const size = 1024;
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = size;
  mapCanvas.height = size;
  const ctx = mapCanvas.getContext('2d')!;

  const hSize = 512;
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = hSize;
  heightCanvas.height = hSize;
  const hctx = heightCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = hSize;
  roughCanvas.height = hSize;
  const rctx = roughCanvas.getContext('2d')!;

  const rand = mulberry32(
    arenaId === 'volcano'
      ? 101
      : arenaId === 'frost'
        ? 202
        : arenaId === 'desert'
          ? 303
          : arenaId === 'swamp'
            ? 404
            : arenaId === 'crypt'
              ? 505
              : arenaId === 'olympus'
                ? 606
                : 707,
  );

  // Neutral starting elevation & realistic matte dielectric roughness
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, hSize, hSize);
  rctx.fillStyle = '#eaeaea';
  rctx.fillRect(0, 0, hSize, hSize);

  const scaleH = hSize / size;

  if (arenaId === 'volcano') {
    // Scorched Volcanic Basalt + Weathered Ash Crust + Glowing Recessed Magma Fissures
    ctx.fillStyle = '#191416';
    ctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#e6e6e6';
    rctx.fillRect(0, 0, hSize, hSize);

    for (let i = 0; i < 520; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 16 + rand() * 56;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      const warm = rand() > 0.55;
      grad.addColorStop(0, warm ? 'rgba(54, 34, 28, 0.36)' : 'rgba(14, 10, 13, 0.44)');
      grad.addColorStop(1, 'rgba(25, 20, 22, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      hctx.fillStyle = warm ? 'rgba(170, 170, 170, 0.28)' : 'rgba(84, 84, 84, 0.28)';
      hctx.beginPath();
      hctx.arc(x * scaleH, y * scaleH, r * scaleH, 0, Math.PI * 2);
      hctx.fill();
    }

    // Beveled Basalt Paving Slabs with baked crevice AO
    const tile = 128;
    for (let gx = 0; gx < size; gx += tile) {
      for (let gy = 0; gy < size; gy += tile) {
        const jx = (rand() - 0.5) * 6;
        const jy = (rand() - 0.5) * 6;
        const shade = 28 + Math.floor(rand() * 14);
        ctx.fillStyle = `rgba(${shade + 6}, ${shade}, ${shade + 3}, 0.62)`;
        ctx.fillRect(gx + 5 + jx, gy + 5 + jy, tile - 10, tile - 10);
        // Dark mortar AO shadow
        ctx.strokeStyle = 'rgba(6, 4, 5, 0.88)';
        ctx.lineWidth = 6;
        ctx.strokeRect(gx + 4 + jx, gy + 4 + jy, tile - 8, tile - 8);
        // Subtle chipped mineral edge highlight
        ctx.strokeStyle = 'rgba(84, 68, 66, 0.24)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(gx + 8 + jx, gy + 8 + jy, tile - 16, tile - 16);

        hctx.fillStyle = '#bababa';
        hctx.fillRect((gx + 6 + jx) * scaleH, (gy + 6 + jy) * scaleH, (tile - 12) * scaleH, (tile - 12) * scaleH);
        hctx.strokeStyle = '#1e1e1e';
        hctx.lineWidth = 3.5;
        hctx.strokeRect((gx + 4 + jx) * scaleH, (gy + 4 + jy) * scaleH, (tile - 8) * scaleH, (tile - 8) * scaleH);

        rctx.fillStyle = rand() > 0.72 ? '#a8a8a8' : '#dcdcdc';
        rctx.fillRect((gx + 6 + jx) * scaleH, (gy + 6 + jy) * scaleH, (tile - 12) * scaleH, (tile - 12) * scaleH);
      }
    }

    // Deep Glowing Magma Fissures (controlled ember warmth, zero white washout)
    for (let i = 0; i < 32; i++) {
      let cx = rand() * size;
      let cy = rand() * size;
      ctx.beginPath();
      hctx.beginPath();
      rctx.beginPath();
      ctx.moveTo(cx, cy);
      hctx.moveTo(cx * scaleH, cy * scaleH);
      rctx.moveTo(cx * scaleH, cy * scaleH);
      for (let s = 0; s < 6; s++) {
        cx += (rand() - 0.5) * 105;
        cy += (rand() - 0.5) * 105;
        ctx.lineTo(cx, cy);
        hctx.lineTo(cx * scaleH, cy * scaleH);
        rctx.lineTo(cx * scaleH, cy * scaleH);
      }
      ctx.strokeStyle = 'rgba(18, 6, 4, 0.85)';
      ctx.lineWidth = 9.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(210, 72, 14, 0.62)';
      ctx.lineWidth = 5.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(248, 198, 88, 0.82)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      hctx.strokeStyle = '#101010';
      hctx.lineWidth = 4.5;
      hctx.stroke();

      rctx.strokeStyle = '#585858';
      rctx.lineWidth = 3;
      rctx.stroke();
    }
  } else if (arenaId === 'frost') {
    // Natural Arctic Slate-Ice + Compacted Wind-Swept Snow Drifts (physically balanced albedo, zero glare!)
    ctx.fillStyle = '#5f809b';
    ctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#9e9e9e'; // natural frosted glacier ice (not mirror chrome)
    rctx.fillRect(0, 0, hSize, hSize);

    // Compacted snow drift mounds (matte rough) vs exposed dark-teal glacier sheets
    for (let i = 0; i < 380; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 22 + rand() * 64;
      const isSnow = rand() > 0.44;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, isSnow ? 'rgba(176, 198, 214, 0.50)' : 'rgba(54, 90, 118, 0.48)');
      grad.addColorStop(1, 'rgba(95, 128, 155, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      hctx.fillStyle = isSnow ? 'rgba(216, 216, 216, 0.36)' : 'rgba(78, 78, 78, 0.34)';
      hctx.beginPath();
      hctx.arc(x * scaleH, y * scaleH, r * scaleH, 0, Math.PI * 2);
      hctx.fill();

      rctx.fillStyle = isSnow ? 'rgba(244, 244, 244, 0.65)' : 'rgba(116, 116, 116, 0.55)';
      rctx.beginPath();
      rctx.arc(x * scaleH, y * scaleH, r * scaleH, 0, Math.PI * 2);
      rctx.fill();
    }

    // Wind-carved frost sastrugi ripples
    for (let y = 0; y < size; y += 26) {
      ctx.beginPath();
      hctx.beginPath();
      for (let x = 0; x <= size; x += 32) {
        const wy = y + Math.sin(x * 0.015 + y * 0.04) * 8;
        if (x === 0) {
          ctx.moveTo(x, wy);
          hctx.moveTo(x * scaleH, wy * scaleH);
        } else {
          ctx.lineTo(x, wy);
          hctx.lineTo(x * scaleH, wy * scaleH);
        }
      }
      ctx.strokeStyle = 'rgba(42, 68, 92, 0.24)';
      ctx.lineWidth = 5;
      ctx.stroke();
      hctx.strokeStyle = 'rgba(190, 190, 190, 0.35)';
      hctx.lineWidth = 4;
      hctx.stroke();
    }

    // Deep Glacial Pressure Cracks
    for (let i = 0; i < 44; i++) {
      let cx = rand() * size;
      let cy = rand() * size;
      ctx.beginPath();
      hctx.beginPath();
      ctx.moveTo(cx, cy);
      hctx.moveTo(cx * scaleH, cy * scaleH);
      for (let s = 0; s < 5; s++) {
        cx += (rand() - 0.5) * 120;
        cy += (rand() - 0.5) * 120;
        ctx.lineTo(cx, cy);
        hctx.lineTo(cx * scaleH, cy * scaleH);
      }
      ctx.strokeStyle = 'rgba(22, 48, 72, 0.64)';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(176, 214, 236, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      hctx.strokeStyle = '#1a1a1a';
      hctx.lineWidth = 2.8;
      hctx.stroke();
    }
  } else if (arenaId === 'desert') {
    // Rich Sun-Baked Ochre Sandstone + Wind-Sculpted Dune Ripples + Half-Buried Temple Blocks
    ctx.fillStyle = '#9c7442';
    ctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#ededed';
    rctx.fillRect(0, 0, hSize, hSize);

    // Subtle desert soil & pebble tonal mottling
    for (let i = 0; i < 360; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 18 + rand() * 58;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, rand() > 0.5 ? 'rgba(126, 88, 44, 0.32)' : 'rgba(182, 140, 82, 0.24)');
      grad.addColorStop(1, 'rgba(156, 116, 66, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wind-carved sand ripples in both Albedo & Height
    for (let y = 0; y < size; y += 20) {
      ctx.beginPath();
      hctx.beginPath();
      for (let x = 0; x <= size; x += 28) {
        const wy = y + Math.sin(x * 0.018 + y * 0.05) * 8.5;
        if (x === 0) {
          ctx.moveTo(x, wy);
          hctx.moveTo(x * scaleH, wy * scaleH);
        } else {
          ctx.lineTo(x, wy);
          hctx.lineTo(x * scaleH, wy * scaleH);
        }
      }
      ctx.strokeStyle = 'rgba(104, 68, 30, 0.38)';
      ctx.lineWidth = 6.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(204, 168, 108, 0.24)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      hctx.strokeStyle = '#cfcfcf';
      hctx.lineWidth = 5;
      hctx.stroke();
    }

    // Half-buried carved temple sandstone blocks with crevice AO
    const tile = 128;
    for (let gx = 0; gx < size; gx += tile) {
      for (let gy = 0; gy < size; gy += tile) {
        if (rand() > 0.42) continue;
        ctx.fillStyle = 'rgba(138, 102, 58, 0.58)';
        ctx.fillRect(gx + 10, gy + 10, tile - 20, tile - 20);
        ctx.strokeStyle = 'rgba(68, 44, 20, 0.68)';
        ctx.lineWidth = 4;
        ctx.strokeRect(gx + 10, gy + 10, tile - 20, tile - 20);

        hctx.fillStyle = '#d4d4d4';
        hctx.fillRect((gx + 10) * scaleH, (gy + 10) * scaleH, (tile - 20) * scaleH, (tile - 20) * scaleH);
        hctx.strokeStyle = '#242424';
        hctx.lineWidth = 2.5;
        hctx.strokeRect((gx + 10) * scaleH, (gy + 10) * scaleH, (tile - 20) * scaleH, (tile - 20) * scaleH);

        rctx.fillStyle = '#cbcbcb';
        rctx.fillRect((gx + 10) * scaleH, (gy + 10) * scaleH, (tile - 20) * scaleH, (tile - 20) * scaleH);
      }
    }
  } else if (arenaId === 'swamp') {
    // Deep Peat Marsh Mire + Damp Acidic Pools + Mossy Stepping Flagstones
    ctx.fillStyle = '#192618';
    ctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#e4e4e4';
    rctx.fillRect(0, 0, hSize, hSize);

    for (let i = 0; i < 460; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 16 + rand() * 54;
      const isAcid = rand() > 0.76;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(
        0,
        isAcid
          ? 'rgba(86, 152, 24, 0.40)'
          : rand() > 0.5
            ? 'rgba(36, 62, 28, 0.50)'
            : 'rgba(12, 22, 12, 0.56)',
      );
      grad.addColorStop(1, 'rgba(25, 38, 24, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      if (isAcid) {
        hctx.fillStyle = 'rgba(36, 36, 36, 0.55)';
        hctx.beginPath();
        hctx.arc(x * scaleH, y * scaleH, r * scaleH * 0.8, 0, Math.PI * 2);
        hctx.fill();

        rctx.fillStyle = 'rgba(84, 84, 84, 0.72)';
        rctx.beginPath();
        rctx.arc(x * scaleH, y * scaleH, r * scaleH * 0.85, 0, Math.PI * 2);
        rctx.fill();
      }
    }

    // Raised mossy flagstones with dark mud borders
    for (let i = 0; i < 72; i++) {
      const sx = rand() * size;
      const sy = rand() * size;
      const sw = 42 + rand() * 50;
      const sh = 36 + rand() * 42;
      ctx.fillStyle = 'rgba(48, 60, 46, 0.72)';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = 'rgba(10, 16, 10, 0.82)';
      ctx.lineWidth = 4;
      ctx.strokeRect(sx, sy, sw, sh);

      hctx.fillStyle = '#cccccc';
      hctx.fillRect(sx * scaleH, sy * scaleH, sw * scaleH, sh * scaleH);
      rctx.fillStyle = '#c4c4c4';
      rctx.fillRect(sx * scaleH, sy * scaleH, sw * scaleH, sh * scaleH);
    }
  } else if (arenaId === 'crypt') {
    // Gothic Necropolis Slate Slabs + Deep Mortar AO + Etched Runic Cracks
    ctx.fillStyle = '#181424';
    ctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#cccccc';
    rctx.fillRect(0, 0, hSize, hSize);

    const tile = 128;
    for (let gx = 0; gx < size; gx += tile) {
      for (let gy = 0; gy < size; gy += tile) {
        const shade = 26 + Math.floor(rand() * 18);
        ctx.fillStyle = `rgb(${shade + 5}, ${shade}, ${shade + 18})`;
        ctx.fillRect(gx + 5, gy + 5, tile - 10, tile - 10);
        ctx.strokeStyle = 'rgba(7, 4, 14, 0.92)';
        ctx.lineWidth = 7;
        ctx.strokeRect(gx + 3, gy + 3, tile - 6, tile - 6);

        ctx.strokeStyle = 'rgba(104, 88, 142, 0.22)';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(gx + 10, gy + 10, tile - 20, tile - 20);

        hctx.fillStyle = '#c8c8c8';
        hctx.fillRect((gx + 6) * scaleH, (gy + 6) * scaleH, (tile - 12) * scaleH, (tile - 12) * scaleH);
        hctx.strokeStyle = '#181818';
        hctx.lineWidth = 3.5;
        hctx.strokeRect((gx + 3) * scaleH, (gy + 3) * scaleH, (tile - 6) * scaleH, (tile - 6) * scaleH);

        rctx.fillStyle = rand() > 0.5 ? '#a6a6a6' : '#cccccc';
        rctx.fillRect((gx + 6) * scaleH, (gy + 6) * scaleH, (tile - 12) * scaleH, (tile - 12) * scaleH);
      }
    }

    // Subtle Recessed Necrotic Fissures
    for (let i = 0; i < 24; i++) {
      let cx = rand() * size;
      let cy = rand() * size;
      ctx.beginPath();
      hctx.beginPath();
      ctx.moveTo(cx, cy);
      hctx.moveTo(cx * scaleH, cy * scaleH);
      for (let s = 0; s < 5; s++) {
        cx += (rand() - 0.5) * 115;
        cy += (rand() - 0.5) * 115;
        ctx.lineTo(cx, cy);
        hctx.lineTo(cx * scaleH, cy * scaleH);
      }
      ctx.strokeStyle = 'rgba(138, 68, 212, 0.42)';
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(202, 168, 240, 0.48)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      hctx.strokeStyle = '#121212';
      hctx.lineWidth = 3.2;
      hctx.stroke();
    }
  } else if (arenaId === 'olympus') {
    // Weathered Pentelic Travertine Ivory Marble + Antique Bronze-Gold Grout (realistic limestone sheen, zero white blowout!)
    ctx.fillStyle = '#a9b3c2';
    ctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#a2a2a2';
    rctx.fillRect(0, 0, hSize, hSize);

    const tile = 128;
    for (let gx = 0; gx < size; gx += tile) {
      for (let gy = 0; gy < size; gy += tile) {
        const bright = 160 + Math.floor(rand() * 24);
        ctx.fillStyle = `rgb(${bright}, ${bright + 3}, ${bright + 9})`;
        ctx.fillRect(gx + 5, gy + 5, tile - 10, tile - 10);
        // Recessed shadow + inlaid antique gold seam
        ctx.strokeStyle = 'rgba(66, 56, 40, 0.68)';
        ctx.lineWidth = 6;
        ctx.strokeRect(gx + 3, gy + 3, tile - 6, tile - 6);
        ctx.strokeStyle = 'rgba(184, 140, 44, 0.55)';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(gx + 4, gy + 4, tile - 8, tile - 8);

        hctx.fillStyle = '#d4d4d4';
        hctx.fillRect((gx + 5) * scaleH, (gy + 5) * scaleH, (tile - 10) * scaleH, (tile - 10) * scaleH);
        hctx.strokeStyle = '#2c2c2c';
        hctx.lineWidth = 3.5;
        hctx.strokeRect((gx + 3) * scaleH, (gy + 3) * scaleH, (tile - 6) * scaleH, (tile - 6) * scaleH);

        rctx.fillStyle = rand() > 0.5 ? '#949494' : '#b2b2b2';
        rctx.fillRect((gx + 6) * scaleH, (gy + 6) * scaleH, (tile - 12) * scaleH, (tile - 12) * scaleH);
        rctx.strokeStyle = '#e0e0e0';
        rctx.lineWidth = 3;
        rctx.strokeRect((gx + 3) * scaleH, (gy + 3) * scaleH, (tile - 6) * scaleH, (tile - 6) * scaleH);
      }
    }

    // Natural Pentelic marble mineral veins
    for (let i = 0; i < 48; i++) {
      let cx = rand() * size;
      let cy = rand() * size;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rand() - 0.5) * 145;
        cy += (rand() - 0.5) * 145;
        ctx.lineTo(cx, cy);
      }
      ctx.strokeStyle = rand() > 0.35 ? 'rgba(84, 102, 128, 0.34)' : 'rgba(176, 138, 52, 0.28)';
      ctx.lineWidth = 1.9;
      ctx.stroke();
    }
  } else {
    // Sanctuary: Rich Woodland Meadow Turf + Soil Clumps + Weathered Ancient Flagstones
    ctx.fillStyle = '#203826';
    ctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#ebebeb';
    rctx.fillRect(0, 0, hSize, hSize);

    for (let i = 0; i < 660; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 16 + rand() * 54;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      const pick = rand();
      grad.addColorStop(
        0,
        pick > 0.58
          ? 'rgba(46, 88, 52, 0.38)'
          : pick > 0.25
            ? 'rgba(18, 38, 24, 0.45)'
            : 'rgba(62, 76, 44, 0.30)',
      );
      grad.addColorStop(1, 'rgba(32, 56, 38, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      hctx.fillStyle = pick > 0.5 ? 'rgba(162, 162, 162, 0.24)' : 'rgba(92, 92, 92, 0.24)';
      hctx.beginPath();
      hctx.arc(x * scaleH, y * scaleH, r * scaleH, 0, Math.PI * 2);
      hctx.fill();
    }

    // Weathered mossy flagstones with deep root-shadow mortar
    const tile = 128;
    for (let gx = 0; gx < size; gx += tile) {
      for (let gy = 0; gy < size; gy += tile) {
        if (rand() > 0.46) continue;
        const inset = 12 + rand() * 8;
        const st = 64 + Math.floor(rand() * 22);
        ctx.fillStyle = `rgba(${st}, ${st + 8}, ${st + 6}, 0.58)`;
        ctx.fillRect(gx + inset, gy + inset, tile - inset * 2, tile - inset * 2);
        ctx.strokeStyle = 'rgba(12, 24, 15, 0.72)';
        ctx.lineWidth = 4;
        ctx.strokeRect(gx + inset, gy + inset, tile - inset * 2, tile - inset * 2);

        hctx.fillStyle = '#c8c8c8';
        hctx.fillRect(
          (gx + inset) * scaleH,
          (gy + inset) * scaleH,
          (tile - inset * 2) * scaleH,
          (tile - inset * 2) * scaleH,
        );
        hctx.strokeStyle = '#222222';
        hctx.lineWidth = 2.5;
        hctx.strokeRect(
          (gx + inset) * scaleH,
          (gy + inset) * scaleH,
          (tile - inset * 2) * scaleH,
          (tile - inset * 2) * scaleH,
        );
        rctx.fillStyle = '#c6c6c6';
        rctx.fillRect(
          (gx + inset) * scaleH,
          (gy + inset) * scaleH,
          (tile - inset * 2) * scaleH,
          (tile - inset * 2) * scaleH,
        );
      }
    }

    // Dense organic grass blades & moss tufts
    for (let i = 0; i < 3600; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.strokeStyle = rand() > 0.45 ? 'rgba(62, 110, 62, 0.40)' : 'rgba(14, 34, 18, 0.46)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 9, y - 4 - rand() * 9);
      ctx.stroke();
    }

    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(218, 178, 42, 0.50)' : 'rgba(156, 204, 224, 0.46)';
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size, 2.0 + rand() * 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Biome-specific high-frequency signature detail pass
  if (arenaId === 'olympus') {
    ctx.strokeStyle = 'rgba(184, 140, 44, 0.34)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 8; i++) {
      const p = i * 128 + 64;
      ctx.beginPath();
      ctx.arc(p, p, 36, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (arenaId === 'desert') {
    ctx.strokeStyle = 'rgba(98, 58, 18, 0.45)';
    ctx.lineWidth = 2.0;
    for (let i = 0; i < 42; i++) {
      const rx = rand() * size;
      const ry = rand() * size;
      ctx.strokeRect(rx, ry, 18 + rand() * 24, 6 + rand() * 8);
    }
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = 'rgba(212, 186, 122, 0.34)';
      ctx.fillRect(rand() * size, rand() * size, 2.0, 2.0);
    }
  } else if (arenaId === 'frost') {
    for (let i = 0; i < 420; i++) {
      const sx = rand() * size;
      const sy = rand() * size;
      ctx.fillStyle = rand() > 0.4 ? 'rgba(212, 232, 246, 0.45)' : 'rgba(54, 128, 176, 0.35)';
      ctx.fillRect(sx, sy, 2.4, 2.4);
      rctx.fillStyle = '#707070';
      rctx.fillRect(sx * scaleH, sy * scaleH, 2.5, 2.5);
    }
  } else if (arenaId === 'volcano') {
    for (let i = 0; i < 180; i++) {
      const vx = rand() * size;
      const vy = rand() * size;
      ctx.fillStyle = rand() > 0.74 ? 'rgba(220, 112, 38, 0.55)' : 'rgba(10, 8, 10, 0.62)';
      ctx.beginPath();
      ctx.arc(vx, vy, 1.8 + rand() * 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (arenaId === 'crypt') {
    ctx.strokeStyle = 'rgba(154, 104, 206, 0.28)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 28; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      ctx.beginPath();
      ctx.arc(cx, cy, 10 + rand() * 16, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (arenaId === 'swamp') {
    for (let i = 0; i < 95; i++) {
      const sx = rand() * size;
      const sy = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(128, 186, 42, 0.44)' : 'rgba(42, 162, 118, 0.34)';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.8 + rand() * 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Multi-scale pebble/crevice micro-grain & subtle surface AO pass across all biomes
  for (let i = 0; i < 6400; i++) {
    const gx = rand() * hSize;
    const gy = rand() * hSize;
    const v = Math.floor(78 + rand() * 106);
    hctx.fillStyle = `rgba(${v},${v},${v},0.46)`;
    hctx.fillRect(gx, gy, 2.5, 2.5);
    if (i < 2400) {
      const dark = rand() > 0.42;
      ctx.fillStyle = dark ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.045)';
      ctx.fillRect(gx / scaleH, gy / scaleH, 3.5, 3.5);
    }
  }

  // AAA pixel-level seamless fBm + Voronoi biome relief, crevice AO & wet/dry roughness modulation
  applyBiomeMicroDetailPass(
    mapCanvas,
    heightCanvas,
    roughCanvas,
    arenaId,
    arenaId === 'volcano'
      ? 1101
      : arenaId === 'frost'
        ? 1202
        : arenaId === 'desert'
          ? 1303
          : arenaId === 'swamp'
            ? 1404
            : arenaId === 'crypt'
              ? 1505
              : arenaId === 'olympus'
                ? 1606
                : 1707,
  );

  // Scale texture tiling dynamically with arenaRadius so large arenas stay tack-sharp!
  const repeat = Math.max(8, Math.round((arenaRadius / 36) * 11));
  const map = new THREE.CanvasTexture(mapCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.anisotropy = Math.min(16, maxAnisotropy);
  map.needsUpdate = true;

  const normalStrength =
    arenaId === 'volcano' || arenaId === 'crypt'
      ? 3.6
      : arenaId === 'olympus'
        ? 2.85
        : arenaId === 'frost'
          ? 3.05
          : 3.35;
  const normalMap = heightCanvasToNormalMap(heightCanvas, normalStrength, repeat, repeat, maxAnisotropy);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat, repeat);
  roughnessMap.anisotropy = Math.min(16, maxAnisotropy);
  roughnessMap.needsUpdate = true;

  return { map, normalMap, roughnessMap };
}

/**
 * Generates a soft radial alpha shadow sprite for grounding characters, monsters, and props.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(3, 6, 14, 0.78)');
  grad.addColorStop(0.52, 'rgba(3, 6, 14, 0.42)');
  grad.addColorStop(0.82, 'rgba(3, 6, 14, 0.12)');
  grad.addColorStop(1, 'rgba(3, 6, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft circular luminous sprite for AAA atmospheric motes (fireflies, snow, volcanic embers).
 */
export function createSoftGlowParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.65)');
  grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.2)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a full 512px PBR sculpted carved-stone texture set (Albedo + Crevice AO + Sobel Normal + Roughness)
 * for pedestals, monoliths, temple arches, and rock outcrops.
 */
export function createStoneTextureSet(maxAnisotropy: number): StoneTextureSet {
  const size = 512;
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = size;
  mapCanvas.height = size;
  const ctx = mapCanvas.getContext('2d')!;

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hctx = heightCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  const rand = mulberry32(909);

  ctx.fillStyle = '#4c5564';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#888888';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#dfdfdf';
  rctx.fillRect(0, 0, size, size);

  // Chiseled ashlar stone block courses with beveled edges & mortar AO
  const rows = 4;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const offset = (r % 2) * 128;
    for (let c = -1; c <= 2; c++) {
      const x = c * 256 + offset;
      const shade = 72 + Math.floor(rand() * 28);
      ctx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 12})`;
      ctx.fillRect(x + 5, y + 5, 246, rowH - 10);
      // Dark mortar groove AO
      ctx.strokeStyle = 'rgba(14, 18, 26, 0.85)';
      ctx.lineWidth = 6;
      ctx.strokeRect(x + 3, y + 3, 250, rowH - 6);
      // Subtle top bevel catchlight
      ctx.strokeStyle = 'rgba(164, 174, 188, 0.18)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 8, y + 8, 240, rowH - 16);

      hctx.fillStyle = '#c4c4c4';
      hctx.fillRect(x + 7, y + 7, 242, rowH - 14);
      hctx.strokeStyle = '#1a1a1a';
      hctx.lineWidth = 6;
      hctx.strokeRect(x + 3, y + 3, 250, rowH - 6);

      const rough = 192 + Math.floor(rand() * 48);
      rctx.fillStyle = `rgb(${rough},${rough},${rough})`;
      rctx.fillRect(x + 7, y + 7, 242, rowH - 14);
    }
  }

  // Sedimentary rock pitting, chisel marks & weathered mineral staining
  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 4 + rand() * 20;
    const h = 3 + rand() * 11;
    const shade = 52 + Math.floor(rand() * 54);
    ctx.fillStyle = `rgba(${shade}, ${shade + 4}, ${shade + 8}, 0.28)`;
    ctx.fillRect(x, y, w, h);

    const hv = Math.floor(72 + rand() * 110);
    hctx.fillStyle = `rgba(${hv},${hv},${hv},0.36)`;
    hctx.fillRect(x, y, w, h);
  }

  // Sharp weathered stone fractures
  ctx.strokeStyle = 'rgba(12, 16, 22, 0.72)';
  hctx.strokeStyle = '#121212';
  for (let i = 0; i < 28; i++) {
    let x = rand() * size;
    let y = rand() * size;
    ctx.beginPath();
    hctx.beginPath();
    ctx.moveTo(x, y);
    hctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 68;
      y += (rand() - 0.5) * 68;
      ctx.lineTo(x, y);
      hctx.lineTo(x, y);
    }
    ctx.lineWidth = 1.8;
    ctx.stroke();
    hctx.lineWidth = 2.6;
    hctx.stroke();
  }

  // AAA sedimentary fBm mineral grain & mortar micro-AO pass for photorealistic chiseled stone
  const sMImg = ctx.getImageData(0, 0, size, size);
  const sHImg = hctx.getImageData(0, 0, size, size);
  const sRImg = rctx.getImageData(0, 0, size, size);
  const smd = sMImg.data;
  const shd = sHImg.data;
  const srd = sRImg.data;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const g1 = tileFbm2D(u, v, 10, 3, 919);
      const g2 = tileFbm2D(u, v, 36, 2, 977);
      const idx = (y * size + x) * 4;
      const mul = 0.86 + g1 * 0.24 + (g2 - 0.5) * 0.14;
      smd[idx] = Math.max(0, Math.min(255, Math.round(smd[idx] * mul)));
      smd[idx + 1] = Math.max(0, Math.min(255, Math.round(smd[idx + 1] * mul)));
      smd[idx + 2] = Math.max(0, Math.min(255, Math.round(smd[idx + 2] * mul)));
      const nh = Math.max(0, Math.min(255, Math.round(shd[idx] + (g1 - 0.5) * 34 + (g2 - 0.5) * 26)));
      shd[idx] = nh;
      shd[idx + 1] = nh;
      shd[idx + 2] = nh;
      const nr = Math.max(120, Math.min(252, Math.round(srd[idx] + (g2 - 0.5) * 44)));
      srd[idx] = nr;
      srd[idx + 1] = nr;
      srd[idx + 2] = nr;
    }
  }
  ctx.putImageData(sMImg, 0, 0);
  hctx.putImageData(sHImg, 0, 0);
  rctx.putImageData(sRImg, 0, 0);

  const map = new THREE.CanvasTexture(mapCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = Math.min(16, maxAnisotropy);
  map.needsUpdate = true;

  const normalMap = heightCanvasToNormalMap(heightCanvas, 3.15, 1, 1, maxAnisotropy);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = Math.min(16, maxAnisotropy);
  roughnessMap.needsUpdate = true;

  return { map, normalMap, roughnessMap };
}

/**
 * Generates a maximum-realism 512px Hero, Pet & Monster PBR material texture library:
 * - Forged Damascus & Filigree Engraved Armor Steel (albedo + crevice patina AO + Sobel normal + realistic roughness)
 * - Woven Royal Brocade Cloth / Cape Fabric (warp/weft micro-AO + herringbone grain + matte roughness)
 * - Pebbled Stitched Battle Leather (organic hide cells + crease shadows + recessed stitching)
 * - Natural Organic Skin Pores (256px micro-bump normal)
 * - Keratinous Interlocking Dragon/Reptile Scales (central scale keel + tucked shadow AO + realistic roughness)
 * - Multi-Layered Directional Beast Fur & Plumage (dark undercoat + tapered guard hairs)
 * - Aged Porous Bone / Ivory (trabecular streaks + hairline cracks)
 * - Deep Faceted Mineral Crystal (internal facet refraction + sharp ridge normals)
 * - Battle-Scarred Obsidian / Chitin Carapace (beveled plates + forged seam AO + battle gouges)
 */
export function createArmorMetalTextures(maxAnisotropy: number): ArmorTextureSet {
  const size = 512;

  // 1. MASTERWORK FORGED DAMASCUS & FILIGREE ARMOR METAL (512px)
  const armorAlbedoCanvas = document.createElement('canvas');
  armorAlbedoCanvas.width = size;
  armorAlbedoCanvas.height = size;
  const aactx = armorAlbedoCanvas.getContext('2d')!;

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hctx = heightCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  const rand = mulberry32(4242);

  // Realistic forged steel mid-tone albedo (never blinding white) & satin metal roughness
  aactx.fillStyle = '#c4cbd4';
  aactx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#9e9e9e';
  rctx.fillRect(0, 0, size, size);

  // Folded Damascus steel wave bands + subtle forged hammer-peen dimples
  for (let band = 0; band < 52; band++) {
    const baseY = (band / 52) * size;
    const shade = band % 2 === 0 ? 208 : 166;
    const hVal = band % 2 === 0 ? 148 : 108;
    aactx.strokeStyle = `rgba(${shade},${shade + 2},${shade + 5},0.28)`;
    aactx.lineWidth = 4.2;
    hctx.strokeStyle = `rgba(${hVal},${hVal},${hVal},0.34)`;
    hctx.lineWidth = 4.0;
    aactx.beginPath();
    hctx.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const wy = baseY + Math.sin(x * 0.032 + band * 0.65) * 9 + Math.cos(x * 0.07 - band) * 3.5;
      if (x === 0) {
        aactx.moveTo(x, wy);
        hctx.moveTo(x, wy);
      } else {
        aactx.lineTo(x, wy);
        hctx.lineTo(x, wy);
      }
    }
    aactx.stroke();
    hctx.stroke();
  }

  // Subtle hand-hammered blacksmith dimples & anisotropic brush streaks
  for (let i = 0; i < 220; i++) {
    const hx = rand() * size;
    const hy = rand() * size;
    const hr = 8 + rand() * 18;
    const hg = hctx.createRadialGradient(hx, hy, 1, hx, hy, hr);
    hg.addColorStop(0, 'rgba(98, 98, 98, 0.25)');
    hg.addColorStop(1, 'rgba(136, 136, 136, 0)');
    hctx.fillStyle = hg;
    hctx.beginPath();
    hctx.arc(hx, hy, hr, 0, Math.PI * 2);
    hctx.fill();
  }

  for (let i = 0; i < 2800; i++) {
    const y = rand() * size;
    const x = rand() * size;
    const len = 16 + rand() * 100;
    const av = Math.floor(172 + rand() * 48);
    aactx.fillStyle = `rgba(${av},${av + 2},${av + 4},0.22)`;
    aactx.fillRect(x, y, len, 1.2);

    const v = Math.floor(92 + rand() * 76);
    hctx.fillStyle = `rgba(${v},${v},${v},0.42)`;
    hctx.fillRect(x, y, len, 1.2);

    const rv = Math.floor(118 + rand() * 96);
    rctx.fillStyle = `rgba(${rv},${rv},${rv},0.35)`;
    rctx.fillRect(x, y, len, 1.4);
  }

  // Ornamental royal filigree scroll engravings with recessed dark patina
  for (let p = 0; p < 4; p++) {
    const px = (p % 2) * (size / 2);
    const py = Math.floor(p / 2) * (size / 2);
    aactx.strokeStyle = 'rgba(72, 78, 88, 0.55)';
    aactx.lineWidth = 4.2;
    aactx.strokeRect(px + 14, py + 14, size / 2 - 28, size / 2 - 28);
    aactx.strokeStyle = 'rgba(232, 224, 206, 0.42)';
    aactx.lineWidth = 1.6;
    aactx.strokeRect(px + 16, py + 16, size / 2 - 32, size / 2 - 32);

    hctx.strokeStyle = '#d8d8d8';
    hctx.lineWidth = 2.6;
    hctx.strokeRect(px + 14, py + 14, size / 2 - 28, size / 2 - 28);
    rctx.strokeStyle = '#727272';
    rctx.lineWidth = 2.2;
    rctx.strokeRect(px + 14, py + 14, size / 2 - 28, size / 2 - 28);

    const cx = px + size / 4;
    const cy = py + size / 4;
    aactx.strokeStyle = 'rgba(84, 90, 102, 0.52)';
    aactx.lineWidth = 2.4;
    aactx.beginPath();
    hctx.beginPath();
    aactx.moveTo(cx, cy - 28);
    aactx.lineTo(cx + 22, cy);
    aactx.lineTo(cx, cy + 28);
    aactx.lineTo(cx - 22, cy);
    aactx.closePath();
    aactx.stroke();
    hctx.moveTo(cx, cy - 28);
    hctx.lineTo(cx + 22, cy);
    hctx.lineTo(cx, cy + 28);
    hctx.lineTo(cx - 22, cy);
    hctx.closePath();
    hctx.stroke();
  }

  // Battle micro-scratches & realistic forged edge wear
  for (let i = 0; i < 84; i++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const ang = (rand() - 0.5) * 1.8;
    const len = 12 + rand() * 44;
    aactx.strokeStyle = 'rgba(224, 228, 234, 0.32)';
    aactx.lineWidth = 1.0;
    aactx.beginPath();
    aactx.moveTo(sx, sy);
    aactx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    aactx.stroke();

    hctx.strokeStyle = '#242424';
    hctx.lineWidth = 1.6;
    hctx.beginPath();
    hctx.moveTo(sx, sy);
    hctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    hctx.stroke();
  }

  // Deep beveled plate seams with baked crevice AO & weathered rivets
  aactx.strokeStyle = 'rgba(42, 48, 58, 0.78)';
  aactx.lineWidth = 4.5;
  aactx.strokeRect(4, 4, size - 8, size - 8);
  aactx.beginPath();
  aactx.moveTo(0, size / 2);
  aactx.lineTo(size, size / 2);
  aactx.moveTo(size / 2, 0);
  aactx.lineTo(size / 2, size);
  aactx.stroke();

  hctx.strokeStyle = '#181818';
  hctx.lineWidth = 5.0;
  hctx.strokeRect(4, 4, size - 8, size - 8);
  hctx.beginPath();
  hctx.moveTo(0, size / 2);
  hctx.lineTo(size, size / 2);
  hctx.moveTo(size / 2, 0);
  hctx.lineTo(size / 2, size);
  hctx.stroke();

  rctx.strokeStyle = '#e0e0e0';
  rctx.lineWidth = 5.0;
  rctx.strokeRect(4, 4, size - 8, size - 8);

  const rivets = [
    [22, 22],
    [size - 22, 22],
    [22, size - 22],
    [size - 22, size - 22],
    [size / 2 - 22, 22],
    [size / 2 + 22, 22],
    [22, size / 2 - 22],
    [size - 22, size / 2 - 22],
    [22, size / 2 + 22],
    [size - 22, size / 2 + 22],
  ];
  for (const [rx, ry] of rivets) {
    // Dark rivet shadow ring AO
    aactx.fillStyle = 'rgba(32, 36, 44, 0.65)';
    aactx.beginPath();
    aactx.arc(rx, ry, 6.6, 0, Math.PI * 2);
    aactx.fill();
    aactx.fillStyle = 'rgba(216, 220, 228, 0.72)';
    aactx.beginPath();
    aactx.arc(rx - 0.8, ry - 0.8, 4.2, 0, Math.PI * 2);
    aactx.fill();

    hctx.fillStyle = '#f4f4f4';
    hctx.beginPath();
    hctx.arc(rx, ry, 5.0, 0, Math.PI * 2);
    hctx.fill();
  }

  const armorMap = new THREE.CanvasTexture(armorAlbedoCanvas);
  armorMap.colorSpace = THREE.SRGBColorSpace;
  armorMap.wrapS = THREE.RepeatWrapping;
  armorMap.wrapT = THREE.RepeatWrapping;
  armorMap.repeat.set(2, 2);
  armorMap.anisotropy = Math.min(16, maxAnisotropy);
  armorMap.needsUpdate = true;

  const normalMap = heightCanvasToNormalMap(heightCanvas, 2.25, 2, 2, maxAnisotropy);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);
  roughnessMap.anisotropy = Math.min(16, maxAnisotropy);
  roughnessMap.needsUpdate = true;

  // 2. WOVEN ROYAL BROCADE CLOTH / CAPE FABRIC (512px)
  const fabCanvas = document.createElement('canvas');
  fabCanvas.width = size;
  fabCanvas.height = size;
  const fctx = fabCanvas.getContext('2d')!;

  const fabHCanvas = document.createElement('canvas');
  fabHCanvas.width = size;
  fabHCanvas.height = size;
  const fhctx = fabHCanvas.getContext('2d')!;

  const fabRCanvas = document.createElement('canvas');
  fabRCanvas.width = size;
  fabRCanvas.height = size;
  const frctx = fabRCanvas.getContext('2d')!;

  fctx.fillStyle = '#b8b8bc';
  fctx.fillRect(0, 0, size, size);
  fhctx.fillStyle = '#787878';
  fhctx.fillRect(0, 0, size, size);
  frctx.fillStyle = '#e6e6e6';
  frctx.fillRect(0, 0, size, size);

  // Tight twill/herringbone woven threads with inter-thread crevice AO
  const step = 4;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const parity = ((x / step) + (y / step)) % 2 === 0;
      const jitter = Math.floor((rand() - 0.5) * 18);
      const tone = (parity ? 202 : 162) + jitter;
      fctx.fillStyle = `rgb(${tone},${tone},${tone})`;
      fctx.fillRect(x, y, step - 1, step - 1);

      const ht = (parity ? 174 : 88) + jitter;
      fhctx.fillStyle = `rgb(${ht},${ht},${ht})`;
      fhctx.fillRect(x, y, step - 1, step - 1);

      const rt = parity ? 222 : 246;
      frctx.fillStyle = `rgb(${rt},${rt},${rt})`;
      frctx.fillRect(x, y, step, step);
    }
  }
  // Organic cloth fold shading & woven royal diamond brocade embroidery
  for (let i = 0; i < 42; i++) {
    const fx = rand() * size;
    const fy = rand() * size;
    const fr = 24 + rand() * 54;
    const fg = fctx.createRadialGradient(fx, fy, 2, fx, fy, fr);
    fg.addColorStop(0, rand() > 0.5 ? 'rgba(20, 20, 26, 0.16)' : 'rgba(235, 235, 240, 0.1)');
    fg.addColorStop(1, 'rgba(180, 180, 180, 0)');
    fctx.fillStyle = fg;
    fctx.beginPath();
    fctx.arc(fx, fy, fr, 0, Math.PI * 2);
    fctx.fill();
  }
  // Subtle woven royal trellis brocade motif for realistic cape & tunic depth
  fctx.strokeStyle = 'rgba(232, 224, 202, 0.22)';
  fctx.lineWidth = 1.6;
  fhctx.strokeStyle = 'rgba(220, 220, 220, 0.42)';
  fhctx.lineWidth = 1.8;
  for (let y = 32; y < size; y += 64) {
    for (let x = 32; x < size; x += 64) {
      fctx.beginPath();
      fhctx.beginPath();
      fctx.moveTo(x, y - 20);
      fctx.lineTo(x + 20, y);
      fctx.lineTo(x, y + 20);
      fctx.lineTo(x - 20, y);
      fctx.closePath();
      fctx.stroke();
      fhctx.moveTo(x, y - 20);
      fhctx.lineTo(x + 20, y);
      fhctx.lineTo(x, y + 20);
      fhctx.lineTo(x - 20, y);
      fhctx.closePath();
      fhctx.stroke();
    }
  }
  fctx.strokeStyle = 'rgba(72, 72, 78, 0.48)';
  fctx.lineWidth = 3;
  fctx.strokeRect(4, 4, size - 8, size - 8);

  const fabricMap = new THREE.CanvasTexture(fabCanvas);
  fabricMap.colorSpace = THREE.SRGBColorSpace;
  fabricMap.wrapS = THREE.RepeatWrapping;
  fabricMap.wrapT = THREE.RepeatWrapping;
  fabricMap.repeat.set(3, 3);
  fabricMap.anisotropy = Math.min(16, maxAnisotropy);
  fabricMap.needsUpdate = true;

  const fabricNormalMap = heightCanvasToNormalMap(fabHCanvas, 1.95, 3, 3, maxAnisotropy);

  const fabricRoughnessMap = new THREE.CanvasTexture(fabRCanvas);
  fabricRoughnessMap.wrapS = THREE.RepeatWrapping;
  fabricRoughnessMap.wrapT = THREE.RepeatWrapping;
  fabricRoughnessMap.repeat.set(3, 3);
  fabricRoughnessMap.anisotropy = Math.min(16, maxAnisotropy);
  fabricRoughnessMap.needsUpdate = true;

  // 3. PEBBLED STITCHED BATTLE LEATHER (512px)
  const lthCanvas = document.createElement('canvas');
  lthCanvas.width = size;
  lthCanvas.height = size;
  const lctx = lthCanvas.getContext('2d')!;

  const lthHCanvas = document.createElement('canvas');
  lthHCanvas.width = size;
  lthHCanvas.height = size;
  const lhctx = lthHCanvas.getContext('2d')!;

  lctx.fillStyle = '#aba39b';
  lctx.fillRect(0, 0, size, size);
  lhctx.fillStyle = '#686868';
  lhctx.fillRect(0, 0, size, size);

  // Natural leather grain pebbles + crease micro-wrinkles
  for (let i = 0; i < 2400; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 1.6 + rand() * 3.6;
    const shade = Math.floor(148 + rand() * 64);
    lctx.fillStyle = `rgba(${shade},${shade - 3},${shade - 7},0.48)`;
    lctx.beginPath();
    lctx.arc(px, py, pr, 0, Math.PI * 2);
    lctx.fill();

    const hv = Math.floor(112 + rand() * 102);
    lhctx.fillStyle = `rgba(${hv},${hv},${hv},0.55)`;
    lhctx.beginPath();
    lhctx.arc(px, py, pr, 0, Math.PI * 2);
    lhctx.fill();
  }
  // Organic hide creases
  lctx.strokeStyle = 'rgba(54, 46, 40, 0.34)';
  lhctx.strokeStyle = '#2a2a2a';
  for (let i = 0; i < 42; i++) {
    let lx = rand() * size;
    let ly = rand() * size;
    lctx.beginPath();
    lhctx.beginPath();
    lctx.moveTo(lx, ly);
    lhctx.moveTo(lx, ly);
    for (let s = 0; s < 4; s++) {
      lx += (rand() - 0.5) * 44;
      ly += (rand() - 0.5) * 44;
      lctx.lineTo(lx, ly);
      lhctx.lineTo(lx, ly);
    }
    lctx.lineWidth = 1.4;
    lctx.stroke();
    lhctx.lineWidth = 1.8;
    lhctx.stroke();
  }
  // Recessed saddle-stitch border
  lctx.strokeStyle = 'rgba(40, 32, 26, 0.65)';
  lctx.lineWidth = 4;
  lctx.strokeRect(8, 8, size - 16, size - 16);
  lctx.strokeStyle = 'rgba(218, 200, 170, 0.52)';
  lctx.setLineDash([7, 5]);
  lctx.lineWidth = 1.8;
  lctx.strokeRect(10, 10, size - 20, size - 20);
  lctx.setLineDash([]);

  const leatherMap = new THREE.CanvasTexture(lthCanvas);
  leatherMap.colorSpace = THREE.SRGBColorSpace;
  leatherMap.wrapS = THREE.RepeatWrapping;
  leatherMap.wrapT = THREE.RepeatWrapping;
  leatherMap.repeat.set(2, 2);
  leatherMap.anisotropy = Math.min(16, maxAnisotropy);
  leatherMap.needsUpdate = true;

  const leatherNormalMap = heightCanvasToNormalMap(lthHCanvas, 2.2, 2, 2, maxAnisotropy);

  // 4. NATURAL ORGANIC SKIN MICRO-VARIATION & PORES (256px)
  const skACanvas = document.createElement('canvas');
  skACanvas.width = 256;
  skACanvas.height = 256;
  const skactx = skACanvas.getContext('2d')!;
  skactx.fillStyle = '#e8e2dd';
  skactx.fillRect(0, 0, 256, 256);

  // Subtle subsurface warmth mottling so faces never look flat-shaded plastic
  for (let i = 0; i < 65; i++) {
    const sx = rand() * 256;
    const sy = rand() * 256;
    const sr = 12 + rand() * 34;
    const warm = rand() > 0.45;
    const sg = skactx.createRadialGradient(sx, sy, 1, sx, sy, sr);
    sg.addColorStop(0, warm ? 'rgba(246, 214, 198, 0.18)' : 'rgba(196, 178, 174, 0.14)');
    sg.addColorStop(1, 'rgba(232, 226, 221, 0)');
    skactx.fillStyle = sg;
    skactx.beginPath();
    skactx.arc(sx, sy, sr, 0, Math.PI * 2);
    skactx.fill();
  }

  const skHCanvas = document.createElement('canvas');
  skHCanvas.width = 256;
  skHCanvas.height = 256;
  const skctx = skHCanvas.getContext('2d')!;
  skctx.fillStyle = '#808080';
  skctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const px = rand() * 256;
    const py = rand() * 256;
    const v = Math.floor(96 + rand() * 64);
    skctx.fillStyle = `rgb(${v},${v},${v})`;
    skctx.fillRect(px, py, 2.0, 2.0);
    if (i % 3 === 0) {
      const av = Math.floor(214 + rand() * 26);
      skactx.fillStyle = `rgba(${av},${av - 5},${av - 9},0.22)`;
      skactx.fillRect(px, py, 1.8, 1.8);
    }
  }
  const skinMap = new THREE.CanvasTexture(skACanvas);
  skinMap.colorSpace = THREE.SRGBColorSpace;
  skinMap.wrapS = THREE.RepeatWrapping;
  skinMap.wrapT = THREE.RepeatWrapping;
  skinMap.repeat.set(2, 2);
  skinMap.anisotropy = Math.min(8, maxAnisotropy);
  skinMap.needsUpdate = true;

  const skinNormalMap = heightCanvasToNormalMap(skHCanvas, 1.45, 3, 3, maxAnisotropy);

  // 5. KERATINOUS INTERLOCKING REPTILIAN / DRAGON SCALES (512px)
  const scCanvas = document.createElement('canvas');
  scCanvas.width = size;
  scCanvas.height = size;
  const sctx = scCanvas.getContext('2d')!;

  const scHCanvas = document.createElement('canvas');
  scHCanvas.width = size;
  scHCanvas.height = size;
  const shctx = scHCanvas.getContext('2d')!;

  const scRCanvas = document.createElement('canvas');
  scRCanvas.width = size;
  scRCanvas.height = size;
  const srctx = scRCanvas.getContext('2d')!;

  sctx.fillStyle = '#6c7480';
  sctx.fillRect(0, 0, size, size);
  shctx.fillStyle = '#242424';
  shctx.fillRect(0, 0, size, size);
  srctx.fillStyle = '#dadada';
  srctx.fillRect(0, 0, size, size);

  const scaleR = 16;
  const rowStep = 14;
  for (let row = -1; row <= Math.ceil(size / rowStep) + 1; row++) {
    const offsetX = (row % 2) * scaleR;
    for (let col = -1; col <= Math.ceil(size / (scaleR * 2)) + 1; col++) {
      const cx = col * scaleR * 2 + offsetX;
      const cy = row * rowStep;

      const alGrad = sctx.createRadialGradient(cx, cy - 4, 2, cx, cy, scaleR);
      const tone = 186 + Math.floor(rand() * 34);
      alGrad.addColorStop(0, `rgb(${tone},${tone},${tone})`);
      alGrad.addColorStop(0.72, `rgb(${tone - 44},${tone - 44},${tone - 40})`);
      alGrad.addColorStop(1, 'rgb(52, 56, 64)');
      sctx.fillStyle = alGrad;
      sctx.beginPath();
      sctx.arc(cx, cy, scaleR, 0, Math.PI * 2);
      sctx.fill();
      sctx.strokeStyle = 'rgba(22, 26, 32, 0.78)';
      sctx.lineWidth = 2.0;
      sctx.stroke();

      // Longitudinal central keratin keel ridge on every scale!
      sctx.strokeStyle = `rgba(${Math.min(240, tone + 24)},${Math.min(240, tone + 24)},${Math.min(240, tone + 24)},0.35)`;
      sctx.lineWidth = 1.6;
      sctx.beginPath();
      sctx.moveTo(cx, cy - scaleR * 0.65);
      sctx.lineTo(cx, cy + scaleR * 0.65);
      sctx.stroke();

      const hGrad = shctx.createRadialGradient(cx, cy - 3, 2, cx, cy, scaleR);
      hGrad.addColorStop(0, '#f4f4f4');
      hGrad.addColorStop(0.76, '#969696');
      hGrad.addColorStop(1, '#1a1a1a');
      shctx.fillStyle = hGrad;
      shctx.beginPath();
      shctx.arc(cx, cy, scaleR, 0, Math.PI * 2);
      shctx.fill();
      shctx.strokeStyle = '#ffffff';
      shctx.lineWidth = 1.6;
      shctx.beginPath();
      shctx.moveTo(cx, cy - scaleR * 0.6);
      shctx.lineTo(cx, cy + scaleR * 0.6);
      shctx.stroke();

      // Realistic keratin satin roughness (not glossy plastic)
      srctx.fillStyle = rand() > 0.45 ? '#a2a2a2' : '#c0c0c0';
      srctx.beginPath();
      srctx.arc(cx, cy, scaleR - 2, 0, Math.PI * 2);
      srctx.fill();
    }
  }

  const scaleMap = new THREE.CanvasTexture(scCanvas);
  scaleMap.colorSpace = THREE.SRGBColorSpace;
  scaleMap.wrapS = THREE.RepeatWrapping;
  scaleMap.wrapT = THREE.RepeatWrapping;
  scaleMap.repeat.set(2, 2);
  scaleMap.anisotropy = Math.min(16, maxAnisotropy);
  scaleMap.needsUpdate = true;

  const scaleNormalMap = heightCanvasToNormalMap(scHCanvas, 2.85, 2, 2, maxAnisotropy);

  const scaleRoughnessMap = new THREE.CanvasTexture(scRCanvas);
  scaleRoughnessMap.wrapS = THREE.RepeatWrapping;
  scaleRoughnessMap.wrapT = THREE.RepeatWrapping;
  scaleRoughnessMap.repeat.set(2, 2);
  scaleRoughnessMap.anisotropy = Math.min(16, maxAnisotropy);
  scaleRoughnessMap.needsUpdate = true;

  // 6. MULTI-LAYERED DIRECTIONAL BEAST FUR & PLUMAGE (512px)
  const furCanvas = document.createElement('canvas');
  furCanvas.width = size;
  furCanvas.height = size;
  const furctx = furCanvas.getContext('2d')!;

  const furHCanvas = document.createElement('canvas');
  furHCanvas.width = size;
  furHCanvas.height = size;
  const furhctx = furHCanvas.getContext('2d')!;

  // Dark dense undercoat base for realistic depth
  furctx.fillStyle = '#78787c';
  furctx.fillRect(0, 0, size, size);
  furhctx.fillStyle = '#484848';
  furhctx.fillRect(0, 0, size, size);

  // Layer 1: Soft dark-mid fur clumps
  for (let i = 0; i < 1800; i++) {
    const fx = rand() * size;
    const fy = rand() * size;
    const len = 14 + rand() * 24;
    const drift = (rand() - 0.5) * 6.0;
    const tone = Math.floor(118 + rand() * 68);
    furctx.strokeStyle = `rgba(${tone},${tone},${tone},0.62)`;
    furctx.lineWidth = 2.4 + rand() * 1.4;
    furctx.beginPath();
    furctx.moveTo(fx, fy);
    furctx.lineTo(fx + drift, fy + len);
    furctx.stroke();

    const hv = Math.floor(92 + rand() * 92);
    furhctx.strokeStyle = `rgba(${hv},${hv},${hv},0.65)`;
    furhctx.lineWidth = 2.6;
    furhctx.beginPath();
    furhctx.moveTo(fx, fy);
    furhctx.lineTo(fx + drift, fy + len);
    furhctx.stroke();
  }
  // Layer 2: Crisp fine guard hairs
  for (let i = 0; i < 2400; i++) {
    const fx = rand() * size;
    const fy = rand() * size;
    const len = 8 + rand() * 18;
    const drift = (rand() - 0.5) * 4.0;
    const tone = Math.floor(168 + rand() * 64);
    furctx.strokeStyle = `rgba(${tone},${tone},${tone},0.52)`;
    furctx.lineWidth = 1.0 + rand() * 0.8;
    furctx.beginPath();
    furctx.moveTo(fx, fy);
    furctx.lineTo(fx + drift, fy + len);
    furctx.stroke();

    const hv = Math.floor(156 + rand() * 94);
    furhctx.strokeStyle = `rgba(${hv},${hv},${hv},0.68)`;
    furhctx.lineWidth = 1.2;
    furhctx.beginPath();
    furhctx.moveTo(fx, fy);
    furhctx.lineTo(fx + drift, fy + len);
    furhctx.stroke();
  }

  const furMap = new THREE.CanvasTexture(furCanvas);
  furMap.colorSpace = THREE.SRGBColorSpace;
  furMap.wrapS = THREE.RepeatWrapping;
  furMap.wrapT = THREE.RepeatWrapping;
  furMap.repeat.set(2, 2);
  furMap.anisotropy = Math.min(16, maxAnisotropy);
  furMap.needsUpdate = true;

  const furNormalMap = heightCanvasToNormalMap(furHCanvas, 2.55, 2, 2, maxAnisotropy);

  // 7. WEATHERED POROUS BONE / IVORY (512px)
  const boneCanvas = document.createElement('canvas');
  boneCanvas.width = size;
  boneCanvas.height = size;
  const bctx = boneCanvas.getContext('2d')!;

  const boneHCanvas = document.createElement('canvas');
  boneHCanvas.width = size;
  boneHCanvas.height = size;
  const bhctx = boneHCanvas.getContext('2d')!;

  bctx.fillStyle = '#c8c0b0';
  bctx.fillRect(0, 0, size, size);
  bhctx.fillStyle = '#8a8a8a';
  bhctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const bx = rand() * size;
    const by = rand() * size;
    const bw = 2 + rand() * 9;
    const bh = 6 + rand() * 24;
    const shade = Math.floor(158 + rand() * 58);
    bctx.fillStyle = `rgba(${shade},${shade - 6},${shade - 14},0.38)`;
    bctx.fillRect(bx, by, bw, bh);

    const hv = Math.floor(78 + rand() * 100);
    bhctx.fillStyle = `rgba(${hv},${hv},${hv},0.46)`;
    bhctx.fillRect(bx, by, bw, bh);
  }
  bctx.strokeStyle = 'rgba(64, 54, 44, 0.58)';
  bhctx.strokeStyle = '#181818';
  for (let i = 0; i < 24; i++) {
    let cx = rand() * size;
    let cy = rand() * size;
    bctx.beginPath();
    bhctx.beginPath();
    bctx.moveTo(cx, cy);
    bhctx.moveTo(cx, cy);
    for (let s = 0; s < 4; s++) {
      cx += (rand() - 0.5) * 38;
      cy += (rand() - 0.5) * 44;
      bctx.lineTo(cx, cy);
      bhctx.lineTo(cx, cy);
    }
    bctx.lineWidth = 1.3;
    bctx.stroke();
    bhctx.lineWidth = 1.8;
    bhctx.stroke();
  }

  const boneMap = new THREE.CanvasTexture(boneCanvas);
  boneMap.colorSpace = THREE.SRGBColorSpace;
  boneMap.wrapS = THREE.RepeatWrapping;
  boneMap.wrapT = THREE.RepeatWrapping;
  boneMap.repeat.set(2, 2);
  boneMap.anisotropy = Math.min(16, maxAnisotropy);
  boneMap.needsUpdate = true;

  const boneNormalMap = heightCanvasToNormalMap(boneHCanvas, 2.35, 2, 2, maxAnisotropy);

  // 8. DEEP FACETED MINERAL CRYSTAL & GEMSTONE PBR (512px, balanced depth without white glare)
  const crystalCanvas = document.createElement('canvas');
  crystalCanvas.width = size;
  crystalCanvas.height = size;
  const crctx = crystalCanvas.getContext('2d')!;

  const crystalHCanvas = document.createElement('canvas');
  crystalHCanvas.width = size;
  crystalHCanvas.height = size;
  const crhctx = crystalHCanvas.getContext('2d')!;

  crctx.fillStyle = '#8fa8c4';
  crctx.fillRect(0, 0, size, size);
  crhctx.fillStyle = '#787878';
  crhctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 72; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r1 = 20 + rand() * 54;
    const sides = 3 + Math.floor(rand() * 3);
    const rot = rand() * Math.PI * 2;
    const lum = Math.floor(124 + rand() * 94);
    const hlum = Math.floor(54 + rand() * 190);

    crctx.fillStyle = `rgba(${lum},${Math.min(232, lum + 10)},${Math.min(242, lum + 22)},0.52)`;
    crctx.strokeStyle = 'rgba(218, 232, 248, 0.42)';
    crctx.lineWidth = 1.4;
    crhctx.fillStyle = `rgba(${hlum},${hlum},${hlum},0.72)`;
    crhctx.strokeStyle = '#ffffff';
    crhctx.lineWidth = 2.0;

    crctx.beginPath();
    crhctx.beginPath();
    for (let s = 0; s < sides; s++) {
      const a = rot + (s / sides) * Math.PI * 2;
      const vx = cx + Math.cos(a) * r1;
      const vy = cy + Math.sin(a) * r1;
      if (s === 0) {
        crctx.moveTo(vx, vy);
        crhctx.moveTo(vx, vy);
      } else {
        crctx.lineTo(vx, vy);
        crhctx.lineTo(vx, vy);
      }
    }
    crctx.closePath();
    crctx.fill();
    crctx.stroke();
    crhctx.closePath();
    crhctx.fill();
    crhctx.stroke();
  }

  const crystalMap = new THREE.CanvasTexture(crystalCanvas);
  crystalMap.colorSpace = THREE.SRGBColorSpace;
  crystalMap.wrapS = THREE.RepeatWrapping;
  crystalMap.wrapT = THREE.RepeatWrapping;
  crystalMap.repeat.set(2, 2);
  crystalMap.anisotropy = Math.min(16, maxAnisotropy);
  crystalMap.needsUpdate = true;

  const crystalNormalMap = heightCanvasToNormalMap(crystalHCanvas, 2.7, 2, 2, maxAnisotropy);

  // 9. BATTLE-SCARRED BOSS OBSIDIAN / CHITIN CARAPACE PBR (512px)
  const chitinCanvas = document.createElement('canvas');
  chitinCanvas.width = size;
  chitinCanvas.height = size;
  const chctx = chitinCanvas.getContext('2d')!;

  const chitinHCanvas = document.createElement('canvas');
  chitinHCanvas.width = size;
  chitinHCanvas.height = size;
  const chhctx = chitinHCanvas.getContext('2d')!;

  chctx.fillStyle = '#8c94a0';
  chctx.fillRect(0, 0, size, size);
  chhctx.fillStyle = '#5c5c5c';
  chhctx.fillRect(0, 0, size, size);

  const plateRows = 8;
  const plateCols = 6;
  const pW = size / plateCols;
  const pH = size / plateRows;
  for (let r = -1; r <= plateRows; r++) {
    for (let c = -1; c <= plateCols; c++) {
      const px = c * pW + (r % 2 === 0 ? 0 : pW * 0.5);
      const py = r * pH;
      const g = chctx.createLinearGradient(px, py, px, py + pH);
      g.addColorStop(0, '#c2cad4');
      g.addColorStop(0.55, '#969fa9');
      g.addColorStop(1, '#4c525c');
      chctx.fillStyle = g;

      const hg = chhctx.createLinearGradient(px, py, px, py + pH);
      hg.addColorStop(0, '#f0f0f0');
      hg.addColorStop(0.7, '#9a9a9a');
      hg.addColorStop(1, '#1e1e1e');
      chhctx.fillStyle = hg;

      chctx.beginPath();
      chhctx.beginPath();
      chctx.moveTo(px + pW * 0.5, py);
      chctx.lineTo(px + pW, py + pH * 0.45);
      chctx.lineTo(px + pW * 0.82, py + pH);
      chctx.lineTo(px + pW * 0.18, py + pH);
      chctx.lineTo(px, py + pH * 0.45);
      chctx.closePath();
      chctx.fill();
      chctx.strokeStyle = 'rgba(22, 26, 34, 0.88)';
      chctx.lineWidth = 3.0;
      chctx.stroke();

      chhctx.moveTo(px + pW * 0.5, py);
      chhctx.lineTo(px + pW, py + pH * 0.45);
      chhctx.lineTo(px + pW * 0.82, py + pH);
      chhctx.lineTo(px + pW * 0.18, py + pH);
      chhctx.lineTo(px, py + pH * 0.45);
      chhctx.closePath();
      chhctx.fill();
      chhctx.strokeStyle = '#141414';
      chhctx.lineWidth = 3.4;
      chhctx.stroke();
    }
  }

  for (let i = 0; i < 36; i++) {
    let fx = rand() * size;
    let fy = rand() * size;
    chctx.strokeStyle = 'rgba(20, 24, 30, 0.65)';
    chctx.lineWidth = 1.8;
    chhctx.strokeStyle = '#101010';
    chhctx.lineWidth = 2.6;
    chctx.beginPath();
    chhctx.beginPath();
    chctx.moveTo(fx, fy);
    chhctx.moveTo(fx, fy);
    for (let s = 0; s < 4; s++) {
      fx += (rand() - 0.5) * 48;
      fy += (rand() - 0.5) * 48;
      chctx.lineTo(fx, fy);
      chhctx.lineTo(fx, fy);
    }
    chctx.stroke();
    chhctx.stroke();
  }

  const bossChitinMap = new THREE.CanvasTexture(chitinCanvas);
  bossChitinMap.colorSpace = THREE.SRGBColorSpace;
  bossChitinMap.wrapS = THREE.RepeatWrapping;
  bossChitinMap.wrapT = THREE.RepeatWrapping;
  bossChitinMap.repeat.set(2, 2);
  bossChitinMap.anisotropy = Math.min(16, maxAnisotropy);
  bossChitinMap.needsUpdate = true;

  const bossChitinNormalMap = heightCanvasToNormalMap(chitinHCanvas, 3.0, 2, 2, maxAnisotropy);

  // 10. SAMURAI O-YOROI LACQUERED LAMELLAR PLATE + SILK ODOSHI LACING (512px)
  const lacCanvas = document.createElement('canvas');
  lacCanvas.width = size;
  lacCanvas.height = size;
  const lacCtx = lacCanvas.getContext('2d')!;
  const lacHCanvas = document.createElement('canvas');
  lacHCanvas.width = size;
  lacHCanvas.height = size;
  const lacHctx = lacHCanvas.getContext('2d')!;
  lacCtx.fillStyle = '#aeb4bc';
  lacCtx.fillRect(0, 0, size, size);
  lacHctx.fillStyle = '#707070';
  lacHctx.fillRect(0, 0, size, size);
  const lameRows = 12;
  const lameH = size / lameRows;
  for (let r = 0; r < lameRows; r++) {
    const y = r * lameH;
    const g = lacCtx.createLinearGradient(0, y, 0, y + lameH);
    g.addColorStop(0, '#d2d6dc');
    g.addColorStop(0.75, '#9ea4ae');
    g.addColorStop(1, '#343840');
    lacCtx.fillStyle = g;
    lacCtx.fillRect(0, y, size, lameH - 3);
    lacCtx.fillStyle = 'rgba(18, 20, 26, 0.85)';
    lacCtx.fillRect(0, y + lameH - 4, size, 4);

    lacHctx.fillStyle = '#dadada';
    lacHctx.fillRect(0, y + 2, size, lameH - 7);
    lacHctx.fillStyle = '#181818';
    lacHctx.fillRect(0, y + lameH - 5, size, 5);

    // Vertical silk odoshi lacing cords across every lamellar tier
    for (let x = 24; x < size; x += 48) {
      lacCtx.fillStyle = 'rgba(220, 205, 175, 0.72)';
      lacCtx.fillRect(x, y + 4, 8, lameH - 9);
      lacCtx.strokeStyle = 'rgba(20, 22, 28, 0.7)';
      lacCtx.lineWidth = 1.5;
      lacCtx.strokeRect(x, y + 4, 8, lameH - 9);
      lacHctx.fillStyle = '#f8f8f8';
      lacHctx.fillRect(x, y + 4, 8, lameH - 9);
    }
  }
  const lacquerPlateMap = new THREE.CanvasTexture(lacCanvas);
  lacquerPlateMap.colorSpace = THREE.SRGBColorSpace;
  lacquerPlateMap.wrapS = THREE.RepeatWrapping;
  lacquerPlateMap.wrapT = THREE.RepeatWrapping;
  lacquerPlateMap.repeat.set(2, 2);
  lacquerPlateMap.anisotropy = Math.min(16, maxAnisotropy);
  lacquerPlateMap.needsUpdate = true;
  const lacquerPlateNormalMap = heightCanvasToNormalMap(lacHCanvas, 2.8, 2, 2, maxAnisotropy);

  // 11. FLUTED CELESTIAL MARBLE & GOLDEN FILIGREE ARMOR PLATE (512px)
  const celCanvas = document.createElement('canvas');
  celCanvas.width = size;
  celCanvas.height = size;
  const cctx = celCanvas.getContext('2d')!;
  const celHCanvas = document.createElement('canvas');
  celHCanvas.width = size;
  celHCanvas.height = size;
  const ch2ctx = celHCanvas.getContext('2d')!;
  cctx.fillStyle = '#d4d6db';
  cctx.fillRect(0, 0, size, size);
  ch2ctx.fillStyle = '#909090';
  ch2ctx.fillRect(0, 0, size, size);
  // Fluted vertical angelic channels + feathered chevron filigree
  for (let x = 0; x < size; x += 32) {
    const fg = cctx.createLinearGradient(x, 0, x + 32, 0);
    fg.addColorStop(0, '#9fa6b2');
    fg.addColorStop(0.5, '#e2e5ea');
    fg.addColorStop(1, '#9fa6b2');
    cctx.fillStyle = fg;
    cctx.fillRect(x, 0, 32, size);
    const hfg = ch2ctx.createLinearGradient(x, 0, x + 32, 0);
    hfg.addColorStop(0, '#444444');
    hfg.addColorStop(0.5, '#eaeaea');
    hfg.addColorStop(1, '#444444');
    ch2ctx.fillStyle = hfg;
    ch2ctx.fillRect(x, 0, 32, size);
  }
  // Engraved feather-arc gold filigree reliefs
  cctx.strokeStyle = 'rgba(196, 158, 62, 0.58)';
  cctx.lineWidth = 3.2;
  ch2ctx.strokeStyle = '#ffffff';
  ch2ctx.lineWidth = 3.2;
  for (let y = 32; y < size; y += 64) {
    for (let x = 32; x < size; x += 64) {
      cctx.beginPath();
      ch2ctx.beginPath();
      cctx.arc(x, y, 22, 0, Math.PI);
      ch2ctx.arc(x, y, 22, 0, Math.PI);
      cctx.stroke();
      ch2ctx.stroke();
    }
  }
  const celestialMarbleMap = new THREE.CanvasTexture(celCanvas);
  celestialMarbleMap.colorSpace = THREE.SRGBColorSpace;
  celestialMarbleMap.wrapS = THREE.RepeatWrapping;
  celestialMarbleMap.wrapT = THREE.RepeatWrapping;
  celestialMarbleMap.repeat.set(2, 2);
  celestialMarbleMap.anisotropy = Math.min(16, maxAnisotropy);
  celestialMarbleMap.needsUpdate = true;
  const celestialMarbleNormalMap = heightCanvasToNormalMap(celHCanvas, 2.35, 2, 2, maxAnisotropy);

  // 12. ABYSSAL RUNE-CARVED OBSIDIAN-IRON FORGE PLATE (512px)
  const abyCanvas = document.createElement('canvas');
  abyCanvas.width = size;
  abyCanvas.height = size;
  const abctx = abyCanvas.getContext('2d')!;
  const abyHCanvas = document.createElement('canvas');
  abyHCanvas.width = size;
  abyHCanvas.height = size;
  const abhctx = abyHCanvas.getContext('2d')!;
  abctx.fillStyle = '#8b909a';
  abctx.fillRect(0, 0, size, size);
  abhctx.fillStyle = '#9a9a9a';
  abhctx.fillRect(0, 0, size, size);
  // Heavy riveted forge iron grid plates
  for (let y = 0; y < size; y += 128) {
    for (let x = 0; x < size; x += 128) {
      const sh = 122 + Math.floor(rand() * 28);
      abctx.fillStyle = `rgb(${sh},${sh + 2},${sh + 6})`;
      abctx.fillRect(x + 5, y + 5, 118, 118);
      abctx.strokeStyle = 'rgba(18, 20, 26, 0.9)';
      abctx.lineWidth = 6;
      abctx.strokeRect(x + 3, y + 3, 122, 122);
      abhctx.fillStyle = '#c8c8c8';
      abhctx.fillRect(x + 6, y + 6, 116, 116);
      abhctx.strokeStyle = '#181818';
      abhctx.lineWidth = 6;
      abhctx.strokeRect(x + 3, y + 3, 122, 122);
      // Corner forged bolts
      for (const [bx, by] of [
        [x + 16, y + 16],
        [x + 112, y + 16],
        [x + 16, y + 112],
        [x + 112, y + 112],
      ]) {
        abctx.fillStyle = '#d8dce4';
        abctx.beginPath();
        abctx.arc(bx, by, 5.2, 0, Math.PI * 2);
        abctx.fill();
        abhctx.fillStyle = '#ffffff';
        abhctx.beginPath();
        abhctx.arc(bx, by, 5.2, 0, Math.PI * 2);
        abhctx.fill();
      }
      // Etched central runic diamond sigil
      abctx.strokeStyle = 'rgba(32, 34, 44, 0.78)';
      abctx.lineWidth = 3.2;
      abhctx.strokeStyle = '#1c1c1c';
      abhctx.lineWidth = 3.8;
      abctx.beginPath();
      abhctx.beginPath();
      abctx.moveTo(x + 64, y + 26);
      abctx.lineTo(x + 96, y + 64);
      abctx.lineTo(x + 64, y + 102);
      abctx.lineTo(x + 32, y + 64);
      abctx.closePath();
      abctx.stroke();
      abhctx.moveTo(x + 64, y + 26);
      abhctx.lineTo(x + 96, y + 64);
      abhctx.lineTo(x + 64, y + 102);
      abhctx.lineTo(x + 32, y + 64);
      abhctx.closePath();
      abhctx.stroke();
    }
  }
  const abyssalRuneMap = new THREE.CanvasTexture(abyCanvas);
  abyssalRuneMap.colorSpace = THREE.SRGBColorSpace;
  abyssalRuneMap.wrapS = THREE.RepeatWrapping;
  abyssalRuneMap.wrapT = THREE.RepeatWrapping;
  abyssalRuneMap.repeat.set(2, 2);
  abyssalRuneMap.anisotropy = Math.min(16, maxAnisotropy);
  abyssalRuneMap.needsUpdate = true;
  const abyssalRuneNormalMap = heightCanvasToNormalMap(abyHCanvas, 3.0, 2, 2, maxAnisotropy);

  // 13. COSMIC ASTRAL BROCADE VELVET WITH CONSTELLATION GOLD EMBROIDERY (512px)
  const cosCanvas = document.createElement('canvas');
  cosCanvas.width = size;
  cosCanvas.height = size;
  const coctx = cosCanvas.getContext('2d')!;
  const cosHCanvas = document.createElement('canvas');
  cosHCanvas.width = size;
  cosHCanvas.height = size;
  const cohctx = cosHCanvas.getContext('2d')!;
  coctx.fillStyle = '#adb4c6';
  coctx.fillRect(0, 0, size, size);
  cohctx.fillStyle = '#787878';
  cohctx.fillRect(0, 0, size, size);
  // Subtle woven silk diagonal brocade + golden celestial circles & constellations
  coctx.strokeStyle = 'rgba(218, 224, 240, 0.2)';
  coctx.lineWidth = 1.5;
  for (let i = -size; i < size * 2; i += 14) {
    coctx.beginPath();
    coctx.moveTo(i, 0);
    coctx.lineTo(i + size, size);
    coctx.stroke();
  }
  coctx.strokeStyle = 'rgba(232, 198, 108, 0.62)';
  coctx.lineWidth = 2.4;
  cohctx.strokeStyle = '#e8e8e8';
  cohctx.lineWidth = 2.8;
  for (let y = 64; y < size; y += 128) {
    for (let x = 64; x < size; x += 128) {
      coctx.beginPath();
      cohctx.beginPath();
      coctx.arc(x, y, 36, 0, Math.PI * 2);
      cohctx.arc(x, y, 36, 0, Math.PI * 2);
      coctx.stroke();
      cohctx.stroke();
      // 4-point star emblem inside
      coctx.fillStyle = 'rgba(245, 224, 152, 0.78)';
      coctx.beginPath();
      coctx.arc(x, y, 5, 0, Math.PI * 2);
      coctx.fill();
      cohctx.fillStyle = '#ffffff';
      cohctx.beginPath();
      cohctx.arc(x, y, 5.5, 0, Math.PI * 2);
      cohctx.fill();
    }
  }
  for (let i = 0; i < 160; i++) {
    const sx = rand() * size;
    const sy = rand() * size;
    coctx.fillStyle = 'rgba(255, 246, 214, 0.72)';
    coctx.fillRect(sx, sy, 2.2, 2.2);
  }
  const cosmicSilkMap = new THREE.CanvasTexture(cosCanvas);
  cosmicSilkMap.colorSpace = THREE.SRGBColorSpace;
  cosmicSilkMap.wrapS = THREE.RepeatWrapping;
  cosmicSilkMap.wrapT = THREE.RepeatWrapping;
  cosmicSilkMap.repeat.set(2, 2);
  cosmicSilkMap.anisotropy = Math.min(16, maxAnisotropy);
  cosmicSilkMap.needsUpdate = true;
  const cosmicSilkNormalMap = heightCanvasToNormalMap(cosHCanvas, 2.2, 2, 2, maxAnisotropy);

  // 14. WEATHERED TIMBER WOOD PLANKS (Swamp boardwalks, Sanctuary bridges & medieval props)
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = size;
  woodCanvas.height = size;
  const wctx = woodCanvas.getContext('2d')!;
  const woodHCanvas = document.createElement('canvas');
  woodHCanvas.width = size;
  woodHCanvas.height = size;
  const whctx = woodHCanvas.getContext('2d')!;
  wctx.fillStyle = '#634832';
  wctx.fillRect(0, 0, size, size);
  whctx.fillStyle = '#909090';
  whctx.fillRect(0, 0, size, size);
  const planks = 6;
  const plH = size / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * plH;
    const tone = 82 + Math.floor(rand() * 28);
    wctx.fillStyle = `rgb(${tone + 18}, ${tone}, ${Math.max(24, tone - 22)})`;
    wctx.fillRect(0, y + 3, size, plH - 6);
    wctx.fillStyle = 'rgba(18, 12, 8, 0.88)';
    wctx.fillRect(0, y + plH - 4, size, 4);
    whctx.fillStyle = '#c8c8c8';
    whctx.fillRect(0, y + 4, size, plH - 8);
    whctx.fillStyle = '#141414';
    whctx.fillRect(0, y + plH - 5, size, 5);
    // Longitudinal wood grain fibers
    for (let g = 0; g < 18; g++) {
      const gy = y + 5 + rand() * (plH - 12);
      wctx.strokeStyle = rand() > 0.5 ? 'rgba(34, 22, 12, 0.36)' : 'rgba(138, 108, 76, 0.24)';
      wctx.lineWidth = 1.4 + rand() * 1.4;
      wctx.beginPath();
      wctx.moveTo(0, gy);
      wctx.bezierCurveTo(size * 0.33, gy + (rand() - 0.5) * 8, size * 0.66, gy + (rand() - 0.5) * 8, size, gy);
      wctx.stroke();
      whctx.strokeStyle = rand() > 0.5 ? 'rgba(72, 72, 72, 0.45)' : 'rgba(210, 210, 210, 0.35)';
      whctx.lineWidth = 1.6;
      whctx.beginPath();
      whctx.moveTo(0, gy);
      whctx.lineTo(size, gy);
      whctx.stroke();
    }
  }
  const woodPlankMap = new THREE.CanvasTexture(woodCanvas);
  woodPlankMap.colorSpace = THREE.SRGBColorSpace;
  woodPlankMap.wrapS = THREE.RepeatWrapping;
  woodPlankMap.wrapT = THREE.RepeatWrapping;
  woodPlankMap.repeat.set(2, 2);
  woodPlankMap.anisotropy = Math.min(16, maxAnisotropy);
  woodPlankMap.needsUpdate = true;
  const woodPlankNormalMap = heightCanvasToNormalMap(woodHCanvas, 2.7, 2, 2, maxAnisotropy);

  // 15. VICTORIAN GOTHIC BAROQUE FLORAL DAMASK VELVET JACQUARD (512px)
  // Matte dark velvet ground with glossy satin baroque acanthus/fleur-de-lis embroidery & painterly shading
  const damCanvas = document.createElement('canvas');
  damCanvas.width = size;
  damCanvas.height = size;
  const dctx = damCanvas.getContext('2d')!;
  const damHCanvas = document.createElement('canvas');
  damHCanvas.width = size;
  damHCanvas.height = size;
  const dhctx = damHCanvas.getContext('2d')!;
  const damRCanvas = document.createElement('canvas');
  damRCanvas.width = size;
  damRCanvas.height = size;
  const drctx = damRCanvas.getContext('2d')!;

  // Rich mid-neutral velvet base (tinted per-hero via material color) + matte velvet roughness
  dctx.fillStyle = '#9aa0ac';
  dctx.fillRect(0, 0, size, size);
  dhctx.fillStyle = '#5c5c5c';
  dhctx.fillRect(0, 0, size, size);
  drctx.fillStyle = '#e4e4e4';
  drctx.fillRect(0, 0, size, size);

  // Painterly subtle hand-brushed velvet shading clouds
  for (let i = 0; i < 95; i++) {
    const bx = rand() * size;
    const by = rand() * size;
    const br = 22 + rand() * 58;
    const dark = rand() > 0.45;
    const bg = dctx.createRadialGradient(bx, by, 2, bx, by, br);
    bg.addColorStop(0, dark ? 'rgba(28, 32, 42, 0.24)' : 'rgba(220, 224, 232, 0.14)');
    bg.addColorStop(1, 'rgba(140, 145, 155, 0)');
    dctx.fillStyle = bg;
    dctx.beginPath();
    dctx.arc(bx, by, br, 0, Math.PI * 2);
    dctx.fill();
  }

  // Fine vertical velvet pile weave streaks
  for (let i = 0; i < 2200; i++) {
    const vx = rand() * size;
    const vy = rand() * size;
    const tone = Math.floor(126 + rand() * 48);
    dctx.fillStyle = `rgba(${tone},${tone + 2},${tone + 5},0.18)`;
    dctx.fillRect(vx, vy, 1.5, 9 + rand() * 14);
  }

  // Ornate repeating baroque damask medallions & curling acanthus scrollwork
  const tile = 128;
  for (let row = -1; row <= size / tile + 1; row++) {
    for (let col = -1; col <= size / tile + 1; col++) {
      const cx = col * tile + (row % 2 === 0 ? 0 : tile * 0.5);
      const cy = row * tile;

      // Draw identical baroque crest on albedo (satin highlight), height (raised embroidery), roughness (glossy satin thread)
      const drawBaroqueMotif = (
        ctx: CanvasRenderingContext2D,
        stroke: string,
        fill: string,
        lineW: number,
      ) => {
        ctx.strokeStyle = stroke;
        ctx.fillStyle = fill;
        ctx.lineWidth = lineW;
        // Central gothic ogee diamond frame
        ctx.beginPath();
        ctx.moveTo(cx, cy - 46);
        ctx.bezierCurveTo(cx + 28, cy - 28, cx + 38, cy - 12, cx + 44, cy);
        ctx.bezierCurveTo(cx + 38, cy + 12, cx + 28, cy + 28, cx, cy + 46);
        ctx.bezierCurveTo(cx - 28, cy + 28, cx - 38, cy + 12, cx - 44, cy);
        ctx.bezierCurveTo(cx - 38, cy - 12, cx - 28, cy - 28, cx, cy - 46);
        ctx.closePath();
        ctx.stroke();

        // Symmetrical curling acanthus scrolls left & right
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(cx, cy - 16);
          ctx.bezierCurveTo(cx + s * 22, cy - 34, cx + s * 34, cy - 10, cx + s * 18, cy + 4);
          ctx.bezierCurveTo(cx + s * 32, cy + 14, cx + s * 20, cy + 34, cx, cy + 22);
          ctx.stroke();

          // Small side fleur scroll
          ctx.beginPath();
          ctx.arc(cx + s * 28, cy, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        // Central gothic fleur-de-lis spearhead
        ctx.beginPath();
        ctx.moveTo(cx, cy - 28);
        ctx.lineTo(cx + 9, cy);
        ctx.lineTo(cx, cy + 28);
        ctx.lineTo(cx - 9, cy);
        ctx.closePath();
        ctx.fill();
      };

      // Subtle dark outline shadow for painterly depth on albedo
      drawBaroqueMotif(dctx, 'rgba(34, 38, 48, 0.52)', 'rgba(34, 38, 48, 0.35)', 5.2);
      // Satin raised brocade highlight on albedo
      drawBaroqueMotif(dctx, 'rgba(228, 224, 212, 0.68)', 'rgba(218, 212, 198, 0.58)', 2.8);
      // Raised relief heightmap
      drawBaroqueMotif(dhctx, '#e8e8e8', '#ffffff', 3.4);
      // Glossy low-roughness silk thread vs matte velvet background
      drawBaroqueMotif(drctx, '#585858', '#4c4c4c', 3.6);
    }
  }

  const gothicDamaskMap = new THREE.CanvasTexture(damCanvas);
  gothicDamaskMap.colorSpace = THREE.SRGBColorSpace;
  gothicDamaskMap.wrapS = THREE.RepeatWrapping;
  gothicDamaskMap.wrapT = THREE.RepeatWrapping;
  gothicDamaskMap.repeat.set(2.5, 2.5);
  gothicDamaskMap.anisotropy = Math.min(16, maxAnisotropy);
  gothicDamaskMap.needsUpdate = true;

  const gothicDamaskNormalMap = heightCanvasToNormalMap(damHCanvas, 2.65, 2.5, 2.5, maxAnisotropy);

  const gothicDamaskRoughnessMap = new THREE.CanvasTexture(damRCanvas);
  gothicDamaskRoughnessMap.wrapS = THREE.RepeatWrapping;
  gothicDamaskRoughnessMap.wrapT = THREE.RepeatWrapping;
  gothicDamaskRoughnessMap.repeat.set(2.5, 2.5);
  gothicDamaskRoughnessMap.anisotropy = Math.min(16, maxAnisotropy);
  gothicDamaskRoughnessMap.needsUpdate = true;

  // 16. PAINTERLY HAND-BRUSHED DISTRESSED GOTHIC LEATHER (512px)
  const pLthCanvas = document.createElement('canvas');
  pLthCanvas.width = size;
  pLthCanvas.height = size;
  const plctx = pLthCanvas.getContext('2d')!;
  const pLthHCanvas = document.createElement('canvas');
  pLthHCanvas.width = size;
  pLthHCanvas.height = size;
  const plhctx = pLthHCanvas.getContext('2d')!;

  plctx.fillStyle = '#928c88';
  plctx.fillRect(0, 0, size, size);
  plhctx.fillStyle = '#707070';
  plhctx.fillRect(0, 0, size, size);

  // Broad directional Arcane/Dishonored painterly brush strokes & leather wear
  for (let i = 0; i < 620; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const len = 18 + rand() * 54;
    const ang = (rand() - 0.5) * 0.7;
    const tone = Math.floor(110 + rand() * 76);
    plctx.strokeStyle = `rgba(${tone},${tone - 3},${tone - 6},0.34)`;
    plctx.lineWidth = 3.5 + rand() * 7.5;
    plctx.beginPath();
    plctx.moveTo(px, py);
    plctx.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
    plctx.stroke();

    const hv = Math.floor(86 + rand() * 88);
    plhctx.strokeStyle = `rgba(${hv},${hv},${hv},0.38)`;
    plhctx.lineWidth = 3.0 + rand() * 5.0;
    plhctx.beginPath();
    plhctx.moveTo(px, py);
    plhctx.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
    plhctx.stroke();
  }
  // Crisp tailored gothic coat panel seams & double saddle-stitching
  for (const pos of [0, size * 0.5]) {
    plctx.strokeStyle = 'rgba(26, 22, 20, 0.76)';
    plctx.lineWidth = 4.2;
    plctx.beginPath();
    plctx.moveTo(pos + 6, 0);
    plctx.lineTo(pos + 6, size);
    plctx.moveTo(0, pos + 6);
    plctx.lineTo(size, pos + 6);
    plctx.stroke();

    plhctx.strokeStyle = '#181818';
    plhctx.lineWidth = 4.5;
    plhctx.beginPath();
    plhctx.moveTo(pos + 6, 0);
    plhctx.lineTo(pos + 6, size);
    plhctx.moveTo(0, pos + 6);
    plhctx.lineTo(size, pos + 6);
    plhctx.stroke();

    plctx.strokeStyle = 'rgba(222, 204, 174, 0.52)';
    plctx.setLineDash([6, 6]);
    plctx.lineWidth = 1.6;
    plctx.beginPath();
    plctx.moveTo(pos + 13, 0);
    plctx.lineTo(pos + 13, size);
    plctx.stroke();
    plctx.setLineDash([]);
  }

  const painterlyLeatherMap = new THREE.CanvasTexture(pLthCanvas);
  painterlyLeatherMap.colorSpace = THREE.SRGBColorSpace;
  painterlyLeatherMap.wrapS = THREE.RepeatWrapping;
  painterlyLeatherMap.wrapT = THREE.RepeatWrapping;
  painterlyLeatherMap.repeat.set(2, 2);
  painterlyLeatherMap.anisotropy = Math.min(16, maxAnisotropy);
  painterlyLeatherMap.needsUpdate = true;

  const painterlyLeatherNormalMap = heightCanvasToNormalMap(pLthHCanvas, 2.35, 2, 2, maxAnisotropy);

  // 17. LAYERED OVERLAPPING BIRD / OWL / FALCON PLUMAGE FEATHERS PBR (512px)
  const fthCanvas = document.createElement('canvas');
  fthCanvas.width = size;
  fthCanvas.height = size;
  const fthCtx = fthCanvas.getContext('2d')!;
  const fthHCanvas = document.createElement('canvas');
  fthHCanvas.width = size;
  fthHCanvas.height = size;
  const fthHCtx = fthHCanvas.getContext('2d')!;
  const fthRCanvas = document.createElement('canvas');
  fthRCanvas.width = size;
  fthRCanvas.height = size;
  const fthRCtx = fthRCanvas.getContext('2d')!;

  fthCtx.fillStyle = '#6c727e';
  fthCtx.fillRect(0, 0, size, size);
  fthHCtx.fillStyle = '#404040';
  fthHCtx.fillRect(0, 0, size, size);
  fthRCtx.fillStyle = '#d4d4d4';
  fthRCtx.fillRect(0, 0, size, size);

  const fRows = 10;
  const fCols = 8;
  const fw = size / fCols;
  const fh = size / fRows;
  for (let row = -1; row <= fRows + 1; row++) {
    for (let col = -1; col <= fCols + 1; col++) {
      const fx = col * fw + (row % 2 === 0 ? 0 : fw * 0.5);
      const fy = row * fh;
      const tipTone = Math.floor(182 + rand() * 54);
      const baseTone = Math.floor(96 + rand() * 34);

      // Soft ambient occlusion shadow beneath each overlapping feather tip
      fthCtx.fillStyle = 'rgba(18, 22, 30, 0.52)';
      fthCtx.beginPath();
      fthCtx.ellipse(fx, fy + fh * 0.72, fw * 0.56, fh * 0.78, 0, 0, Math.PI * 2);
      fthCtx.fill();

      // Feather vane gradient (base -> pale scalloped rim)
      const fg = fthCtx.createLinearGradient(fx, fy - fh * 0.2, fx, fy + fh * 1.15);
      fg.addColorStop(0, `rgb(${baseTone},${baseTone + 2},${baseTone + 5})`);
      fg.addColorStop(0.72, `rgb(${tipTone - 18},${tipTone - 14},${tipTone - 8})`);
      fg.addColorStop(1, `rgb(${tipTone},${tipTone},${tipTone})`);
      fthCtx.fillStyle = fg;
      fthCtx.beginPath();
      fthCtx.moveTo(fx, fy - fh * 0.22);
      fthCtx.quadraticCurveTo(fx + fw * 0.58, fy + fh * 0.35, fx + fw * 0.42, fy + fh * 0.96);
      fthCtx.quadraticCurveTo(fx, fy + fh * 1.24, fx - fw * 0.42, fy + fh * 0.96);
      fthCtx.quadraticCurveTo(fx - fw * 0.58, fy + fh * 0.35, fx, fy - fh * 0.22);
      fthCtx.closePath();
      fthCtx.fill();

      // Height relief for overlapping shingle silhouette
      const hg = fthHCtx.createLinearGradient(fx, fy - fh * 0.2, fx, fy + fh * 1.15);
      hg.addColorStop(0, '#5a5a5a');
      hg.addColorStop(0.65, '#c8c8c8');
      hg.addColorStop(1, '#f4f4f4');
      fthHCtx.fillStyle = hg;
      fthHCtx.beginPath();
      fthHCtx.moveTo(fx, fy - fh * 0.22);
      fthHCtx.quadraticCurveTo(fx + fw * 0.58, fy + fh * 0.35, fx + fw * 0.42, fy + fh * 0.96);
      fthHCtx.quadraticCurveTo(fx, fy + fh * 1.24, fx - fw * 0.42, fy + fh * 0.96);
      fthHCtx.quadraticCurveTo(fx - fw * 0.58, fy + fh * 0.35, fx, fy - fh * 0.22);
      fthHCtx.closePath();
      fthHCtx.fill();

      // Subtle glossy keratin sheen along mid-vane vs matte downy base
      fthRCtx.fillStyle = rand() > 0.5 ? '#a2a2a2' : '#bcbcbc';
      fthRCtx.beginPath();
      fthRCtx.ellipse(fx, fy + fh * 0.65, fw * 0.34, fh * 0.48, 0, 0, Math.PI * 2);
      fthRCtx.fill();

      // Central rachis shaft + diagonal fine keratin barbs
      fthCtx.strokeStyle = 'rgba(235, 232, 224, 0.58)';
      fthCtx.lineWidth = 1.6;
      fthCtx.beginPath();
      fthCtx.moveTo(fx, fy - fh * 0.14);
      fthCtx.lineTo(fx, fy + fh * 1.06);
      fthCtx.stroke();

      fthHCtx.strokeStyle = '#ffffff';
      fthHCtx.lineWidth = 2.0;
      fthHCtx.beginPath();
      fthHCtx.moveTo(fx, fy - fh * 0.14);
      fthHCtx.lineTo(fx, fy + fh * 1.06);
      fthHCtx.stroke();

      fthCtx.strokeStyle = 'rgba(42, 46, 54, 0.32)';
      fthCtx.lineWidth = 0.85;
      fthHCtx.strokeStyle = 'rgba(220, 220, 220, 0.55)';
      fthHCtx.lineWidth = 0.9;
      for (let b = 0; b < 7; b++) {
        const by = fy + fh * (0.08 + b * 0.14);
        const bw = fw * (0.36 - Math.abs(b - 3) * 0.04);
        fthCtx.beginPath();
        fthCtx.moveTo(fx, by);
        fthCtx.lineTo(fx + bw, by + fh * 0.18);
        fthCtx.moveTo(fx, by);
        fthCtx.lineTo(fx - bw, by + fh * 0.18);
        fthCtx.stroke();

        fthHCtx.beginPath();
        fthHCtx.moveTo(fx, by);
        fthHCtx.lineTo(fx + bw, by + fh * 0.18);
        fthHCtx.moveTo(fx, by);
        fthHCtx.lineTo(fx - bw, by + fh * 0.18);
        fthHCtx.stroke();
      }
    }
  }

  const featherMap = new THREE.CanvasTexture(fthCanvas);
  featherMap.colorSpace = THREE.SRGBColorSpace;
  featherMap.wrapS = THREE.RepeatWrapping;
  featherMap.wrapT = THREE.RepeatWrapping;
  featherMap.repeat.set(2, 2);
  featherMap.anisotropy = Math.min(16, maxAnisotropy);
  featherMap.needsUpdate = true;

  const featherNormalMap = heightCanvasToNormalMap(fthHCanvas, 2.75, 2, 2, maxAnisotropy);

  const featherRoughnessMap = new THREE.CanvasTexture(fthRCanvas);
  featherRoughnessMap.wrapS = THREE.RepeatWrapping;
  featherRoughnessMap.wrapT = THREE.RepeatWrapping;
  featherRoughnessMap.repeat.set(2, 2);
  featherRoughnessMap.anisotropy = Math.min(16, maxAnisotropy);
  featherRoughnessMap.needsUpdate = true;

  // 18. LEATHERY VEINED DRAGON & WYVERN WING MEMBRANE PBR (512px)
  const wmCanvas = document.createElement('canvas');
  wmCanvas.width = size;
  wmCanvas.height = size;
  const wmCtx = wmCanvas.getContext('2d')!;
  const wmHCanvas = document.createElement('canvas');
  wmHCanvas.width = size;
  wmHCanvas.height = size;
  const wmHCtx = wmHCanvas.getContext('2d')!;

  wmCtx.fillStyle = '#8e7468';
  wmCtx.fillRect(0, 0, size, size);
  wmHCtx.fillStyle = '#787878';
  wmHCtx.fillRect(0, 0, size, size);

  // Organic leathery subsurface skin blotches + tension folds
  for (let i = 0; i < 240; i++) {
    const wx = rand() * size;
    const wy = rand() * size;
    const wr = 14 + rand() * 44;
    const warm = rand() > 0.45;
    const g = wmCtx.createRadialGradient(wx, wy, 2, wx, wy, wr);
    g.addColorStop(0, warm ? 'rgba(182, 134, 108, 0.28)' : 'rgba(64, 46, 42, 0.3)');
    g.addColorStop(1, 'rgba(130, 104, 92, 0)');
    wmCtx.fillStyle = g;
    wmCtx.beginPath();
    wmCtx.arc(wx, wy, wr, 0, Math.PI * 2);
    wmCtx.fill();
  }
  // Stretched cartilage/skin tension striations
  for (let i = 0; i < 160; i++) {
    const sy = rand() * size;
    wmCtx.strokeStyle = 'rgba(48, 34, 30, 0.24)';
    wmCtx.lineWidth = 1.6;
    wmCtx.beginPath();
    wmCtx.moveTo(0, sy);
    wmCtx.bezierCurveTo(size * 0.33, sy + (rand() - 0.5) * 34, size * 0.66, sy + (rand() - 0.5) * 34, size, sy);
    wmCtx.stroke();

    wmHCtx.strokeStyle = 'rgba(164, 164, 164, 0.36)';
    wmHCtx.lineWidth = 2.0;
    wmHCtx.beginPath();
    wmHCtx.moveTo(0, sy);
    wmHCtx.bezierCurveTo(size * 0.33, sy + (rand() - 0.5) * 34, size * 0.66, sy + (rand() - 0.5) * 34, size, sy);
    wmHCtx.stroke();
  }
  // Branching organic wing veins (raised in normal map, dark crimson-brown in albedo)
  for (let v = 0; v < 26; v++) {
    let vx = rand() * size;
    let vy = rand() * size;
    wmCtx.strokeStyle = 'rgba(72, 32, 28, 0.52)';
    wmCtx.lineWidth = 2.2;
    wmHCtx.strokeStyle = '#d6d6d6';
    wmHCtx.lineWidth = 2.8;
    wmCtx.beginPath();
    wmHCtx.beginPath();
    wmCtx.moveTo(vx, vy);
    wmHCtx.moveTo(vx, vy);
    for (let s = 0; s < 6; s++) {
      vx += (rand() - 0.35) * 58;
      vy += (rand() - 0.5) * 44;
      wmCtx.lineTo(vx, vy);
      wmHCtx.lineTo(vx, vy);
    }
    wmCtx.stroke();
    wmHCtx.stroke();
  }

  const wingMembraneMap = new THREE.CanvasTexture(wmCanvas);
  wingMembraneMap.colorSpace = THREE.SRGBColorSpace;
  wingMembraneMap.wrapS = THREE.RepeatWrapping;
  wingMembraneMap.wrapT = THREE.RepeatWrapping;
  wingMembraneMap.repeat.set(2, 2);
  wingMembraneMap.anisotropy = Math.min(16, maxAnisotropy);
  wingMembraneMap.needsUpdate = true;

  const wingMembraneNormalMap = heightCanvasToNormalMap(wmHCanvas, 2.45, 2, 2, maxAnisotropy);

  // 19. DEEPLY FURROWED ANCIENT TREE BARK & MOSSY CREVICES PBR (512px)
  const barkCanvas = document.createElement('canvas');
  barkCanvas.width = size;
  barkCanvas.height = size;
  const bkCtx = barkCanvas.getContext('2d')!;
  const barkHCanvas = document.createElement('canvas');
  barkHCanvas.width = size;
  barkHCanvas.height = size;
  const bkHCtx = barkHCanvas.getContext('2d')!;
  const barkRCanvas = document.createElement('canvas');
  barkRCanvas.width = size;
  barkRCanvas.height = size;
  const bkRCtx = barkRCanvas.getContext('2d')!;

  const bkMImg = bkCtx.createImageData(size, size);
  const bkHImg = bkHCtx.createImageData(size, size);
  const bkRImg = bkRCtx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Stretched vertical bark plates via anisotropic fBm
      const ridge = tileFbm2D(u, v * 0.25, 16, 4, 3101);
      const grain = tileFbm2D(u, v, 32, 2, 3199);
      const fissure = ridge < 0.34 ? (0.34 - ridge) / 0.34 : 0;
      const moss = fissure > 0.42 && grain > 0.56 ? (fissure - 0.42) * 1.4 : 0;

      const base = 76 + ridge * 68 + (grain - 0.5) * 28 - fissure * 56;
      const r = Math.max(18, Math.min(220, Math.round(base * 1.06 - moss * 26)));
      const g = Math.max(18, Math.min(220, Math.round(base * 0.88 + moss * 42)));
      const b = Math.max(14, Math.min(200, Math.round(base * 0.72 - moss * 14)));
      const h = Math.max(0, Math.min(255, Math.round(ridge * 220 + (grain - 0.5) * 44 - fissure * 96)));
      const rg = Math.max(165, Math.min(252, Math.round(218 + fissure * 28 + (grain - 0.5) * 24)));

      const i = (y * size + x) * 4;
      bkMImg.data[i] = r;
      bkMImg.data[i + 1] = g;
      bkMImg.data[i + 2] = b;
      bkMImg.data[i + 3] = 255;
      bkHImg.data[i] = h;
      bkHImg.data[i + 1] = h;
      bkHImg.data[i + 2] = h;
      bkHImg.data[i + 3] = 255;
      bkRImg.data[i] = rg;
      bkRImg.data[i + 1] = rg;
      bkRImg.data[i + 2] = rg;
      bkRImg.data[i + 3] = 255;
    }
  }
  bkCtx.putImageData(bkMImg, 0, 0);
  bkHCtx.putImageData(bkHImg, 0, 0);
  bkRCtx.putImageData(bkRImg, 0, 0);

  const barkMap = new THREE.CanvasTexture(barkCanvas);
  barkMap.colorSpace = THREE.SRGBColorSpace;
  barkMap.wrapS = THREE.RepeatWrapping;
  barkMap.wrapT = THREE.RepeatWrapping;
  barkMap.repeat.set(2, 2);
  barkMap.anisotropy = Math.min(16, maxAnisotropy);
  barkMap.needsUpdate = true;

  const barkNormalMap = heightCanvasToNormalMap(barkHCanvas, 3.3, 2, 2, maxAnisotropy);

  const barkRoughnessMap = new THREE.CanvasTexture(barkRCanvas);
  barkRoughnessMap.wrapS = THREE.RepeatWrapping;
  barkRoughnessMap.wrapT = THREE.RepeatWrapping;
  barkRoughnessMap.repeat.set(2, 2);
  barkRoughnessMap.anisotropy = Math.min(16, maxAnisotropy);
  barkRoughnessMap.needsUpdate = true;

  // 20. ORGANIC PEBBLED & SCARRED MONSTER / BEAST HIDE PBR (512px)
  const mhCanvas = document.createElement('canvas');
  mhCanvas.width = size;
  mhCanvas.height = size;
  const mhCtx = mhCanvas.getContext('2d')!;
  const mhHCanvas = document.createElement('canvas');
  mhHCanvas.width = size;
  mhHCanvas.height = size;
  const mhHCtx = mhHCanvas.getContext('2d')!;

  const mhMImg = mhCtx.createImageData(size, size);
  const mhHImg = mhHCtx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const vor = tileVoronoiEdge(u, v, 22, 4103);
      const fbm = tileFbm2D(u, v, 12, 3, 4159);
      const cellBump = Math.min(1, vor.edge * 2.2);
      const shade = Math.max(46, Math.min(228, Math.round(112 + cellBump * 62 + (fbm - 0.5) * 52)));
      const h = Math.max(0, Math.min(255, Math.round(48 + cellBump * 164 + (fbm - 0.5) * 44)));
      const i = (y * size + x) * 4;
      mhMImg.data[i] = shade;
      mhMImg.data[i + 1] = Math.max(40, shade - 4);
      mhMImg.data[i + 2] = Math.max(36, shade - 8);
      mhMImg.data[i + 3] = 255;
      mhHImg.data[i] = h;
      mhHImg.data[i + 1] = h;
      mhHImg.data[i + 2] = h;
      mhHImg.data[i + 3] = 255;
    }
  }
  mhCtx.putImageData(mhMImg, 0, 0);
  mhHCtx.putImageData(mhHImg, 0, 0);

  // Subtle battle scars across beast hide
  for (let sc = 0; sc < 14; sc++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const ang = rand() * Math.PI * 2;
    const len = 26 + rand() * 54;
    mhCtx.strokeStyle = 'rgba(220, 194, 184, 0.36)';
    mhCtx.lineWidth = 2.4;
    mhCtx.beginPath();
    mhCtx.moveTo(sx, sy);
    mhCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    mhCtx.stroke();

    mhHCtx.strokeStyle = '#181818';
    mhHCtx.lineWidth = 3.0;
    mhHCtx.beginPath();
    mhHCtx.moveTo(sx, sy);
    mhHCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    mhHCtx.stroke();
  }

  const monsterHideMap = new THREE.CanvasTexture(mhCanvas);
  monsterHideMap.colorSpace = THREE.SRGBColorSpace;
  monsterHideMap.wrapS = THREE.RepeatWrapping;
  monsterHideMap.wrapT = THREE.RepeatWrapping;
  monsterHideMap.repeat.set(2, 2);
  monsterHideMap.anisotropy = Math.min(16, maxAnisotropy);
  monsterHideMap.needsUpdate = true;

  const monsterHideNormalMap = heightCanvasToNormalMap(mhHCanvas, 2.85, 2, 2, maxAnisotropy);

  // 21. SUBSURFACE-FRACTURED GLACIER ICE & FROST CRYSTAL PBR (512px)
  const iceCanvas = document.createElement('canvas');
  iceCanvas.width = size;
  iceCanvas.height = size;
  const iceCtx = iceCanvas.getContext('2d')!;
  const iceHCanvas = document.createElement('canvas');
  iceHCanvas.width = size;
  iceHCanvas.height = size;
  const iceHCtx = iceHCanvas.getContext('2d')!;
  const iceRCanvas = document.createElement('canvas');
  iceRCanvas.width = size;
  iceRCanvas.height = size;
  const iceRCtx = iceRCanvas.getContext('2d')!;

  const icMImg = iceCtx.createImageData(size, size);
  const icHImg = iceHCtx.createImageData(size, size);
  const icRImg = iceRCtx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const vor = tileVoronoiEdge(u, v, 8, 5209);
      const fbm = tileFbm2D(u, v, 14, 3, 5281);
      const fracture = vor.edge < 0.09 ? (0.09 - vor.edge) / 0.09 : 0;
      const r = Math.max(92, Math.min(238, Math.round(134 + fbm * 42 + fracture * 68)));
      const g = Math.max(128, Math.min(248, Math.round(176 + fbm * 36 + fracture * 54)));
      const b = Math.max(164, Math.min(255, Math.round(206 + fbm * 28 + fracture * 42)));
      const h = Math.max(0, Math.min(255, Math.round(140 + (fbm - 0.5) * 60 - fracture * 110)));
      const rg = Math.max(32, Math.min(210, Math.round(52 + fbm * 58 + fracture * 115)));
      const i = (y * size + x) * 4;
      icMImg.data[i] = r;
      icMImg.data[i + 1] = g;
      icMImg.data[i + 2] = b;
      icMImg.data[i + 3] = 255;
      icHImg.data[i] = h;
      icHImg.data[i + 1] = h;
      icHImg.data[i + 2] = h;
      icHImg.data[i + 3] = 255;
      icRImg.data[i] = rg;
      icRImg.data[i + 1] = rg;
      icRImg.data[i + 2] = rg;
      icRImg.data[i + 3] = 255;
    }
  }
  iceCtx.putImageData(icMImg, 0, 0);
  iceHCtx.putImageData(icHImg, 0, 0);
  iceRCtx.putImageData(icRImg, 0, 0);

  const iceCrystalMap = new THREE.CanvasTexture(iceCanvas);
  iceCrystalMap.colorSpace = THREE.SRGBColorSpace;
  iceCrystalMap.wrapS = THREE.RepeatWrapping;
  iceCrystalMap.wrapT = THREE.RepeatWrapping;
  iceCrystalMap.repeat.set(2, 2);
  iceCrystalMap.anisotropy = Math.min(16, maxAnisotropy);
  iceCrystalMap.needsUpdate = true;

  const iceCrystalNormalMap = heightCanvasToNormalMap(iceHCanvas, 2.9, 2, 2, maxAnisotropy);

  const iceCrystalRoughnessMap = new THREE.CanvasTexture(iceRCanvas);
  iceCrystalRoughnessMap.wrapS = THREE.RepeatWrapping;
  iceCrystalRoughnessMap.wrapT = THREE.RepeatWrapping;
  iceCrystalRoughnessMap.repeat.set(2, 2);
  iceCrystalRoughnessMap.anisotropy = Math.min(16, maxAnisotropy);
  iceCrystalRoughnessMap.needsUpdate = true;

  return {
    armorMap,
    normalMap,
    roughnessMap,
    fabricMap,
    fabricNormalMap,
    fabricRoughnessMap,
    leatherMap,
    leatherNormalMap,
    skinMap,
    skinNormalMap,
    scaleMap,
    scaleNormalMap,
    scaleRoughnessMap,
    furMap,
    furNormalMap,
    boneMap,
    boneNormalMap,
    crystalMap,
    crystalNormalMap,
    bossChitinMap,
    bossChitinNormalMap,
    lacquerPlateMap,
    lacquerPlateNormalMap,
    celestialMarbleMap,
    celestialMarbleNormalMap,
    abyssalRuneMap,
    abyssalRuneNormalMap,
    cosmicSilkMap,
    cosmicSilkNormalMap,
    woodPlankMap,
    woodPlankNormalMap,
    gothicDamaskMap,
    gothicDamaskNormalMap,
    gothicDamaskRoughnessMap,
    painterlyLeatherMap,
    painterlyLeatherNormalMap,
    featherMap,
    featherNormalMap,
    featherRoughnessMap,
    wingMembraneMap,
    wingMembraneNormalMap,
    barkMap,
    barkNormalMap,
    barkRoughnessMap,
    monsterHideMap,
    monsterHideNormalMap,
    iceCrystalMap,
    iceCrystalNormalMap,
    iceCrystalRoughnessMap,
  };
}

/** Backwards-compatible single stone albedo helper */
export function createStoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const set = createStoneTextureSet(maxAnisotropy);
  set.normalMap.dispose();
  set.roughnessMap.dispose();
  return set.map;
}
