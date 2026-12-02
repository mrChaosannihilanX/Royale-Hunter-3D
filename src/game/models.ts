import * as THREE from 'three';
import {
  getArenaDef,
  getArenaGroundHeight,
  getAuraDef,
  getBiomeRoster,
  getMobaMapLayout,
  getPetDef,
  getSkinDef,
} from './data';
import {
  type SkyDomeOptions,
  createHealingBeamMaterial,
  createHealingZoneGroundMaterial,
  createLavaMoatMaterial,
  createSkyDomeMaterial,
  createVolumetricShaftMaterial,
} from './shaders';
import type { ArenaFloorTextureSet, ArmorTextureSet, StoneTextureSet } from './textures';
import type {
  ArenaId,
  HeroId,
  LaneMinionKind,
  MobaStructureKind,
  MobaTeam,
  MonsterArchetype,
  PetId,
} from './types';

export interface MobaStructureVisual {
  root: THREE.Group;
  crystalCore: THREE.Object3D;
  orbitRing: THREE.Object3D | null;
  secondaryRing: THREE.Object3D | null;
  rangeRingMesh: THREE.Mesh | null;
  beamOriginY: number;
  flashMeshes: THREE.Mesh[];
}

export interface LaneMinionRig {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  flashMeshes: THREE.Mesh[];
}

export interface PetRig {
  root: THREE.Group;
  body: THREE.Group;
  leftWing: THREE.Object3D | null;
  rightWing: THREE.Object3D | null;
  tail: THREE.Object3D | null;
  orbitRing: THREE.Object3D | null;
  isFlying: boolean;
}

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  weaponGroup: THREE.Group;
  auraGroup: THREE.Group;
  crownGroup: THREE.Group;
  shieldMesh: THREE.Mesh;
  capeOrTrail: THREE.Object3D | null;
  leftWing: THREE.Object3D | null;
  rightWing: THREE.Object3D | null;
  tail: THREE.Object3D | null;
  familiar: THREE.Object3D | null;
  isFloating: boolean;
  floatingAccents: THREE.Object3D[];
  flashMeshes: THREE.Mesh[];
  chestCoreMesh: THREE.Mesh;
  weaponAuraMesh: THREE.Mesh;
  resonanceRingGroup: THREE.Group;
}

export interface HealingZoneVisual {
  group: THREE.Group;
  x: number;
  z: number;
  radius: number;
  groundMat: THREE.ShaderMaterial;
  beamMat: THREE.ShaderMaterial;
  crystal: THREE.Mesh;
  ringMesh: THREE.Mesh;
  pointLight: THREE.PointLight | null;
}

export interface CaptureZoneVisual {
  group: THREE.Group;
  x: number;
  z: number;
  radius: number;
  name: string;
  outerRingMat: THREE.MeshBasicMaterial;
  fillRing: THREE.Mesh;
  fillRingMat: THREE.MeshBasicMaterial;
  crystal: THREE.Mesh;
  crystalMat: THREE.MeshPhysicalMaterial;
  banner: THREE.Group;
  bannerMat: THREE.MeshStandardMaterial;
  beam: THREE.Mesh;
  beamMat: THREE.ShaderMaterial;
  pointLight: THREE.PointLight | null;
}

export interface StealthBushVisual {
  group: THREE.Group;
  x: number;
  z: number;
  radius: number;
}

export type DestructibleKind = 'rock' | 'tree' | 'pillar';

export interface DestructibleVisual {
  root: THREE.Group;
  body: THREE.Group;
  flashMeshes: THREE.Mesh[];
  primaryDebrisColor: number;
  secondaryDebrisColor: number;
}

function makeRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function makeTwinAxeBladeShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0.14);
  s.quadraticCurveTo(0.28, 0.28, 0.48, 0.52);
  s.quadraticCurveTo(0.62, 0, 0.48, -0.52);
  s.quadraticCurveTo(0.28, -0.28, 0, -0.14);
  s.quadraticCurveTo(-0.28, -0.28, -0.48, -0.52);
  s.quadraticCurveTo(-0.62, 0, -0.48, 0.52);
  s.quadraticCurveTo(-0.28, 0.28, 0, 0.14);
  s.closePath();
  return s;
}

function makeKatanaBladeShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.025, 0);
  s.lineTo(0.035, 0);
  s.quadraticCurveTo(0.065, 0.45, 0.01, 0.88);
  s.lineTo(-0.045, 0.78);
  s.quadraticCurveTo(-0.005, 0.4, -0.025, 0);
  s.closePath();
  return s;
}

function makeGreatswordShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.12, 0);
  s.lineTo(0.12, 0);
  s.lineTo(0.17, 0.96);
  s.lineTo(0, 1.32);
  s.lineTo(-0.17, 0.96);
  s.closePath();
  return s;
}

function makeLightningSpearShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.12, 0.36);
  s.lineTo(0.02, 0.38);
  s.lineTo(0.16, 0.78);
  s.lineTo(0.03, 0.8);
  s.lineTo(0.11, 1.32);
  s.lineTo(-0.11, 0.84);
  s.lineTo(0.0, 0.82);
  s.lineTo(-0.14, 0.42);
  s.lineTo(-0.03, 0.4);
  s.lineTo(-0.1, 0);
  s.closePath();
  return s;
}

function makeTowerShieldShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.34, 0.46);
  s.lineTo(0, 0.54);
  s.lineTo(0.34, 0.46);
  s.lineTo(0.38, -0.08);
  s.quadraticCurveTo(0.24, -0.42, 0, -0.58);
  s.quadraticCurveTo(-0.24, -0.42, -0.38, -0.08);
  s.closePath();
  return s;
}

function makeDragonWingShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.68, 0.58);
  s.lineTo(1.18, 0.24);
  s.quadraticCurveTo(0.84, 0.04, 0.78, -0.36);
  s.quadraticCurveTo(0.5, -0.16, 0.36, -0.5);
  s.quadraticCurveTo(0.16, -0.22, 0, -0.18);
  s.closePath();
  return s;
}

function makeCapeShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.28, 0);
  s.lineTo(0.28, 0);
  s.lineTo(0.42, -0.84);
  s.lineTo(0.15, -0.72);
  s.lineTo(0, -0.9);
  s.lineTo(-0.15, -0.72);
  s.lineTo(-0.42, -0.84);
  s.closePath();
  return s;
}

function makeScytheBladeShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.42, 0.14, 0.96, -0.22);
  s.quadraticCurveTo(1.18, -0.44, 1.24, -0.78);
  s.quadraticCurveTo(0.92, -0.42, 0.48, -0.22);
  s.quadraticCurveTo(0.18, -0.14, -0.06, -0.16);
  s.closePath();
  return s;
}

function makeFeatherWingShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.45, 0.62, 1.18, 0.48);
  s.lineTo(1.38, 0.22);
  s.lineTo(1.1, 0.12);
  s.lineTo(1.24, -0.08);
  s.lineTo(0.94, -0.1);
  s.lineTo(1.02, -0.3);
  s.lineTo(0.68, -0.24);
  s.lineTo(0.7, -0.44);
  s.quadraticCurveTo(0.32, -0.22, 0, -0.16);
  s.closePath();
  return s;
}

function makeCurvedTube(
  points: THREE.Vector3[],
  radius: number,
  tubularSegments = 14,
  radialSegments = 7,
): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
}

/**
 * Builds an anatomically sculpted heroic head with wider temples/cranium,
 * brow ridge, shallow eye sockets, tapered cheekbones, and a defined chin.
 */
function makeSculptedHeadGeometry(rx: number, ry: number, rz: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 24, 18);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Fuller upper cranium & narrower athletic jawline tapering to chin
    if (y > 0.12) {
      const craniumBoost = 1 + 0.06 * Math.sin(((y - 0.12) / 0.88) * Math.PI);
      x *= craniumBoost;
      z *= 1 + 0.04 * (y - 0.12);
    } else {
      const jawT = Math.min(1, Math.max(0, (-y + 0.12) / 1.12));
      const taper = 1 - 0.27 * Math.pow(jawT, 1.25);
      x *= taper;
      // Subtle sculpted chin projection on front lower third
      if (z > 0.2) {
        z += 0.085 * Math.pow(jawT, 1.35) * Math.max(0, 1 - Math.abs(x) * 1.45);
      } else if (z < -0.15) {
        // Taper back of skull into nape
        z *= 1 - 0.18 * jawT;
      }
    }

    // Subtle brow ridge & recessed eye socket contour for realistic facial light/shadow
    if (z > 0.35) {
      const browMask = Math.exp(-Math.pow((y - 0.24) / 0.16, 2)) * Math.exp(-Math.pow(x / 0.72, 2));
      z += 0.055 * browMask;
      const eyeSocketL = Math.exp(-Math.pow((x + 0.34) / 0.22, 2) - Math.pow((y - 0.06) / 0.15, 2));
      const eyeSocketR = Math.exp(-Math.pow((x - 0.34) / 0.22, 2) - Math.pow((y - 0.06) / 0.15, 2));
      z -= 0.065 * (eyeSocketL + eyeSocketR);
      // Cheekbone lift
      const cheekL = Math.exp(-Math.pow((x + 0.5) / 0.24, 2) - Math.pow((y + 0.14) / 0.2, 2));
      const cheekR = Math.exp(-Math.pow((x - 0.5) / 0.24, 2) - Math.pow((y + 0.14) / 0.2, 2));
      z += 0.045 * (cheekL + cheekR);
    }

    pos.setXYZ(i, x * rx, y * ry, z * rz);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an anatomically V-tapered heroic torso cuirass with pectoral volume,
 * athletic waist taper, shoulder trapezius slope, and sculpted dorsal spine contour.
 */
function makeSculptedCuirassGeometry(
  chestW: number,
  waistW: number,
  height: number,
  chestD: number,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(1, 1, height, 24, 14, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);
    const t = Math.min(1, Math.max(0, uy / height + 0.5)); // 0 = waist, 1 = collarbone

    // Smooth heroic V-taper from waist to chest, curving inward cleanly at shoulder collar
    let widthScale: number;
    let depthScale: number;
    if (t < 0.78) {
      const k = t / 0.78;
      const ease = k * k * (3 - 2 * k);
      widthScale = waistW + (chestW - waistW) * ease;
      depthScale = chestD * (0.76 + 0.24 * ease);
    } else {
      const k = (t - 0.78) / 0.22;
      widthScale = chestW * (1 - 0.36 * k * k);
      depthScale = chestD * (1 - 0.26 * k * k);
    }

    let x = ux * widthScale * 0.5;
    let z = uz * depthScale * 0.5;

    // Sculpted pectoral shelf in front & subtle dorsal spine channel in back
    if (uz > 0.15) {
      const pecHeight = Math.exp(-Math.pow((t - 0.66) / 0.2, 2));
      const pecSide = Math.sin(Math.min(1, Math.abs(ux)) * Math.PI);
      z += 0.036 * pecHeight * (0.45 + 0.55 * pecSide) * uz;
    } else if (uz < -0.15) {
      const backShelf = Math.exp(-Math.pow((t - 0.68) / 0.24, 2));
      const spineDip = Math.exp(-Math.pow(ux / 0.22, 2));
      z -= (0.028 * backShelf * (1 - 0.65 * spineDip)) * Math.abs(uz);
    }

    pos.setXYZ(i, x, uy, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an anatomically contoured limb segment (thigh, greave, bicep, or vambrace)
 * via LatheGeometry centered at Y=0.
 */
function makeSculptedLimbLathe(profile: Array<[number, number]>, segs = 14): THREE.LatheGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, segs);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a high-detail 3D pleated, billowing cloth cape BufferGeometry with
 * tapered shoulders, flared royal swallowtail hem, sinusoidal folds, and clean UVs.
 */
function makePleatedCapeGeometry(
  topW = 0.54,
  bottomW = 0.92,
  length = 0.96,
  pleats = 5,
  billowZ = 0.22,
): THREE.BufferGeometry {
  const cols = 18;
  const rows = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rows; r++) {
    const v = r / rows; // 0 = shoulder top, 1 = bottom hem
    const flare = Math.pow(v, 0.88);
    const halfW = (topW + (bottomW - topW) * flare) * 0.5;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols; // 0..1 left to right
      const nu = u * 2 - 1; // -1..1
      // Subtle notched royal swallowtail hem at bottom
      const hemCurve = 1 + 0.08 * Math.cos(nu * Math.PI * 1.5) * Math.pow(v, 2.2);
      const x = nu * halfW;
      const y = -v * length * hemCurve;
      // Graceful outward cape drape + deep vertical cloth pleats that catch light/shadow
      const foldWave = Math.sin(nu * pleats * Math.PI * 0.5) * 0.044 * Math.pow(v, 0.82);
      const wrapArc = -0.055 * (1 - nu * nu) * (1 - v * 0.55);
      const z = -billowZ * Math.pow(v, 1.3) + foldWave + wrapArc;
      positions.push(x, y, z);
      uvs.push(u, 1 - v);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const d = a + (cols + 1);
      const e = d + 1;
      indices.push(a, d, b);
      indices.push(b, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Constructs a sculpted double-sided 3D pleated cape with embroidered bottom hem trim
 * and twin embossed metallic shoulder clasps.
 */
function makeHeroCapeGroup(
  clothMat: THREE.MeshPhysicalMaterial,
  trimMat: THREE.Material,
  reg: (mesh: THREE.Mesh, cast?: boolean) => THREE.Mesh,
  opts?: {
    topW?: number;
    bottomW?: number;
    length?: number;
    pleats?: number;
    billowZ?: number;
    withClasps?: boolean;
  },
): THREE.Group {
  const topW = opts?.topW ?? 0.54;
  const bottomW = opts?.bottomW ?? 0.92;
  const length = opts?.length ?? 0.96;
  const pleats = opts?.pleats ?? 5;
  const billowZ = opts?.billowZ ?? 0.22;

  const capeGroup = new THREE.Group();
  const doubleClothMat = clothMat.clone();
  doubleClothMat.side = THREE.DoubleSide;
  doubleClothMat.sheen = Math.max(0.32, doubleClothMat.sheen || 0);
  doubleClothMat.sheenRoughness = 0.68;

  const clothGeo = makePleatedCapeGeometry(topW, bottomW, length, pleats, billowZ);
  const clothMesh = reg(new THREE.Mesh(clothGeo, doubleClothMat));
  capeGroup.add(clothMesh);

  // Curved gold-embroidered hem border following the pleated bottom silhouette
  const hemPts: THREE.Vector3[] = [];
  const segs = 10;
  for (let i = 0; i <= segs; i++) {
    const nu = (i / segs) * 2 - 1;
    const hemCurve = 1 + 0.08 * Math.cos(nu * Math.PI * 1.5);
    const foldWave = Math.sin(nu * pleats * Math.PI * 0.5) * 0.044;
    const wrapArc = -0.055 * (1 - nu * nu) * 0.45;
    hemPts.push(new THREE.Vector3(nu * bottomW * 0.5, -length * hemCurve, -billowZ + foldWave + wrapArc));
  }
  const hemTrim = reg(new THREE.Mesh(makeCurvedTube(hemPts, 0.016, 18, 6), trimMat), false);
  capeGroup.add(hemTrim);

  // Sculpted shoulder clasps pinning the cape onto the hero's mantle
  if (opts?.withClasps !== false) {
    for (const s of [-1, 1]) {
      const clasp = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.032, 10), trimMat), false);
      clasp.rotation.x = Math.PI / 2;
      clasp.position.set(s * (topW * 0.42), -0.02, 0.03);
      capeGroup.add(clasp);
    }
  }
  return capeGroup;
}

/**
 * Builds a tailored Victorian Gothic flared longcoat skirt (open front V-split showing
 * tall boots & trousers, dramatic crimson/gold piped hem & lapel borders, soft pleats).
 */
function makeGothicCoattailGroup(
  coatMat: THREE.MeshPhysicalMaterial,
  pipingMat: THREE.Material,
  reg: (mesh: THREE.Mesh, cast?: boolean) => THREE.Mesh,
  opts?: {
    waistR?: number;
    bottomR?: number;
    length?: number;
    frontGapRad?: number;
    pleats?: number;
  },
): THREE.Group {
  const waistR = opts?.waistR ?? 0.24;
  const bottomR = opts?.bottomR ?? 0.44;
  const length = opts?.length ?? 0.78;
  const frontGapRad = opts?.frontGapRad ?? 0.72;
  const pleats = opts?.pleats ?? 7;

  const group = new THREE.Group();
  const cols = 22;
  const rows = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const startAngle = frontGapRad * 0.5;
  const span = Math.PI * 2 - frontGapRad;

  for (let r = 0; r <= rows; r++) {
    const v = r / rows; // 0 = waist, 1 = knee/calf hem
    const flare = Math.pow(v, 0.92);
    const baseR = waistR + (bottomR - waistR) * flare;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      // Angle around waist: 0 is front (+Z), PI is back (-Z)
      const theta = startAngle + u * span;
      // Front panels part slightly wider as they descend (classic Victorian frock-coat V-opening)
      const edgeT = Math.min(u, 1 - u);
      const vPart = edgeT < 0.14 ? (1 - edgeT / 0.14) * 0.18 * v : 0;
      const effTheta = theta + (u < 0.5 ? vPart : -vPart);
      const fold = Math.sin(u * pleats * Math.PI) * 0.026 * flare;
      const rad = baseR + fold;
      const x = Math.sin(effTheta) * rad;
      const z = Math.cos(effTheta) * rad;
      const y = -v * length;
      positions.push(x, y, z);
      uvs.push(u * 2.2, 1 - v);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const d = a + (cols + 1);
      const e = d + 1;
      indices.push(a, b, d);
      indices.push(b, e, d);
    }
  }

  const coatGeo = new THREE.BufferGeometry();
  coatGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  coatGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  coatGeo.setIndex(indices);
  coatGeo.computeVertexNormals();

  const dsCoatMat = coatMat.clone();
  dsCoatMat.side = THREE.DoubleSide;
  const coatMesh = reg(new THREE.Mesh(coatGeo, dsCoatMat));
  group.add(coatMesh);

  // Crimson / gold piped vertical front edges & lower hem border
  for (const side of [-1, 1] as const) {
    const edgePts: THREE.Vector3[] = [];
    for (let r = 0; r <= 6; r++) {
      const v = r / 6;
      const rad = waistR + (bottomR - waistR) * Math.pow(v, 0.92);
      const theta = side * (startAngle + 0.18 * v);
      edgePts.push(new THREE.Vector3(Math.sin(theta) * rad, -v * length, Math.cos(theta) * rad));
    }
    const edgeTrim = reg(new THREE.Mesh(makeCurvedTube(edgePts, 0.013, 12, 5), pipingMat), false);
    group.add(edgeTrim);
  }
  const hemPts: THREE.Vector3[] = [];
  for (let c = 0; c <= 14; c++) {
    const u = c / 14;
    const theta = startAngle + u * span;
    const edgeT = Math.min(u, 1 - u);
    const vPart = edgeT < 0.14 ? (1 - edgeT / 0.14) * 0.18 : 0;
    const effTheta = theta + (u < 0.5 ? vPart : -vPart);
    const fold = Math.sin(u * pleats * Math.PI) * 0.026;
    const rad = bottomR + fold;
    hemPts.push(new THREE.Vector3(Math.sin(effTheta) * rad, -length, Math.cos(effTheta) * rad));
  }
  const hemTrim = reg(new THREE.Mesh(makeCurvedTube(hemPts, 0.014, 20, 5), pipingMat), false);
  group.add(hemTrim);

  return group;
}

/**
 * Builds a dramatic turned-up Victorian Gothic vampire / sorceress collar
 * framing the nape and jawline with crimson/gold piped trim.
 */
function makeGothicCollarGroup(
  outerMat: THREE.MeshPhysicalMaterial,
  pipingMat: THREE.Material,
  reg: (mesh: THREE.Mesh, cast?: boolean) => THREE.Mesh,
  height = 0.24,
  topRadius = 0.27,
  bottomRadius = 0.17,
  scalloped = false,
): THREE.Group {
  const g = new THREE.Group();
  const cols = 16;
  const rows = 5;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const span = Math.PI * 1.48; // wraps around back & sides, open at throat front
  const startA = Math.PI - span * 0.5;

  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const rad = bottomRadius + (topRadius - bottomRadius) * Math.pow(v, 0.85);
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const a = startA + u * span;
      // Peaks taller behind the head & dips gracefully toward front lapels
      const arch = Math.sin(u * Math.PI);
      const scallop = scalloped ? 1 + 0.16 * Math.abs(Math.sin(u * Math.PI * 5)) * v : 1;
      const h = v * height * (0.45 + 0.65 * Math.pow(arch, 0.7)) * scallop;
      const x = Math.sin(a) * rad;
      const z = Math.cos(a) * rad;
      positions.push(x, h, z);
      uvs.push(u * 2, v);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const d = a + (cols + 1);
      const e = d + 1;
      indices.push(a, d, b);
      indices.push(b, d, e);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const dsMat = outerMat.clone();
  dsMat.side = THREE.DoubleSide;
  g.add(reg(new THREE.Mesh(geo, dsMat), false));

  // Piped upper collar rim catching studio rim-light
  const rimPts: THREE.Vector3[] = [];
  for (let c = 0; c <= 12; c++) {
    const u = c / 12;
    const a = startA + u * span;
    const arch = Math.sin(u * Math.PI);
    const h = height * (0.45 + 0.65 * Math.pow(arch, 0.7));
    rimPts.push(new THREE.Vector3(Math.sin(a) * topRadius, h, Math.cos(a) * topRadius));
  }
  g.add(reg(new THREE.Mesh(makeCurvedTube(rimPts, 0.013, 18, 5), pipingMat), false));
  return g;
}

export function createContactShadowMesh(
  shadowTex: THREE.Texture,
  radius = 0.85,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.64,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  return mesh;
}

export function buildHeroModel(
  heroId: HeroId,
  skinId: string,
  auraId: string,
  shadowTex: THREE.Texture,
  armorTex?: ArmorTextureSet,
  awakened = false,
): CharacterRig {
  const skin = getSkinDef(skinId);
  const aura = getAuraDef(auraId);

  const root = new THREE.Group();
  const flashMeshes: THREE.Mesh[] = [];
  const floatingAccents: THREE.Object3D[] = [];
  let capeOrTrail: THREE.Object3D | null = null;
  let leftWing: THREE.Object3D | null = null;
  let rightWing: THREE.Object3D | null = null;
  let tail: THREE.Object3D | null = null;
  let familiar: THREE.Object3D | null = null;
  const isFloating = heroId === 'zephyr' || heroId === 'aurelia' || heroId === 'celestia';

  const shadowMesh = createContactShadowMesh(
    shadowTex,
    heroId === 'thorne' || heroId === 'ignis'
      ? 1.32
      : heroId === 'bram' || heroId === 'drako' || heroId === 'mordekai'
        ? 1.16
        : 0.96,
  );
  root.add(shadowMesh);

  // --- DARK-FANTASY VICTORIAN GOTHIC PBR MATERIAL LIBRARY (MATCHING PAINTERLY CONCEPT ART) ---
  // Archetypes directly channeling the gothic reference palette:
  // Baroque Damask Coat Aristocrats, Crimson Corset Sorceresses, Steampunk Hunters, and Savage Alchemical Beasts
  const isGothicSorceress =
    heroId === 'lyra' || heroId === 'vespera' || heroId === 'sylva' || heroId === 'aurelia' || heroId === 'celestia';
  const isBeastTitan =
    heroId === 'bram' || heroId === 'drako' || heroId === 'thorne' || heroId === 'ignis' || heroId === 'anubis';
  const isSteampunkHunter = heroId === 'kael';
  const isVampireAristocrat =
    heroId === 'mordekai' || heroId === 'nyx' || heroId === 'kurogane' || heroId === 'valen' || heroId === 'zephyr';

  // Harmonize every skin color into rich, moody dark-fantasy gothic tones (charcoal velvet, oxblood, antique brass, slate)
  const gothicPrimaryCol = new THREE.Color(skin.primaryColor).lerp(new THREE.Color(0x1b2029), 0.42);
  const gothicSecondaryCol = new THREE.Color(skin.secondaryColor).lerp(new THREE.Color(0x161922), 0.38);
  const gothicPipingCol =
    heroId === 'kael'
      ? 0xc86422 // burnt hunter amber-orange
      : heroId === 'sylva' || heroId === 'zephyr' || heroId === 'thorne'
        ? 0x38bdf8 // moonlit arcane frost/cyan
        : heroId === 'valen' || heroId === 'aurelia' || heroId === 'anubis'
          ? 0xc9963b // tarnished cathedral gold
          : heroId === 'vespera'
            ? 0x9f1239 // dark crimson-blood
            : 0xa61c28; // gothic oxblood crimson piping (signature of reference coat & corset)

  const primaryAlbedo = isVampireAristocrat || isGothicSorceress
    ? (armorTex?.gothicDamaskMap ?? armorTex?.fabricMap ?? null)
    : isSteampunkHunter
      ? (armorTex?.painterlyLeatherMap ?? armorTex?.leatherMap ?? null)
      : heroId === 'drako'
        ? (armorTex?.scaleMap ?? null)
        : (armorTex?.abyssalRuneMap ?? armorTex?.armorMap ?? null);

  const primaryNormal = isVampireAristocrat || isGothicSorceress
    ? (armorTex?.gothicDamaskNormalMap ?? armorTex?.fabricNormalMap ?? null)
    : isSteampunkHunter
      ? (armorTex?.painterlyLeatherNormalMap ?? armorTex?.leatherNormalMap ?? null)
      : heroId === 'drako'
        ? (armorTex?.scaleNormalMap ?? null)
        : (armorTex?.abyssalRuneNormalMap ?? armorTex?.normalMap ?? null);

  const primaryRoughMap = isVampireAristocrat || isGothicSorceress
    ? (armorTex?.gothicDamaskRoughnessMap ?? armorTex?.fabricRoughnessMap ?? null)
    : heroId === 'drako'
      ? (armorTex?.scaleRoughnessMap ?? null)
      : (armorTex?.roughnessMap ?? null);

  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: gothicPrimaryCol,
    map: primaryAlbedo,
    normalMap: primaryNormal,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: primaryRoughMap,
    roughness: isVampireAristocrat || isGothicSorceress ? 0.78 : isSteampunkHunter ? 0.72 : 0.56,
    metalness: isBeastTitan ? 0.36 : 0.08,
    clearcoat: isVampireAristocrat ? 0.14 : isBeastTitan ? 0.12 : 0.06,
    clearcoatRoughness: 0.45,
    sheen: isVampireAristocrat || isGothicSorceress ? 0.62 : 0.24,
    sheenRoughness: 0.56,
    sheenColor: new THREE.Color(gothicPrimaryCol).lerp(new THREE.Color(0x94b8c8), 0.35),
    envMapIntensity: isBeastTitan ? 1.12 : 0.92,
  });

  const secondaryMat = new THREE.MeshPhysicalMaterial({
    color: gothicSecondaryCol,
    map: armorTex?.gothicDamaskMap ?? armorTex?.fabricMap ?? null,
    normalMap: armorTex?.gothicDamaskNormalMap ?? armorTex?.fabricNormalMap ?? null,
    normalScale: new THREE.Vector2(1.12, 1.12),
    roughnessMap: armorTex?.gothicDamaskRoughnessMap ?? armorTex?.fabricRoughnessMap ?? null,
    roughness: 0.82,
    metalness: 0.06,
    sheen: 0.45,
    sheenRoughness: 0.64,
    sheenColor: new THREE.Color(gothicSecondaryCol).lerp(new THREE.Color(0x94a3b8), 0.3),
    envMapIntensity: 0.68,
  });

  const crimsonPipingMat = new THREE.MeshPhysicalMaterial({
    color: gothicPipingCol,
    map: armorTex?.fabricMap ?? null,
    normalMap: armorTex?.fabricNormalMap ?? null,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.54,
    metalness: 0.1,
    sheen: 0.55,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(gothicPipingCol).lerp(new THREE.Color(0xffffff), 0.25),
    envMapIntensity: 0.85,
  });

  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: isSteampunkHunter ? 0x3b2a1e : heroId === 'mordekai' ? 0x1a171f : 0x261e1a,
    map: armorTex?.painterlyLeatherMap ?? armorTex?.leatherMap ?? null,
    normalMap: armorTex?.painterlyLeatherNormalMap ?? armorTex?.leatherNormalMap ?? null,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughness: 0.72,
    metalness: 0.06,
    clearcoat: 0.1,
    clearcoatRoughness: 0.55,
    envMapIntensity: 0.72,
  });

  const metalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(skin.metalColor).lerp(new THREE.Color(0x3a4250), 0.35),
    map: isBeastTitan ? (armorTex?.abyssalRuneMap ?? armorTex?.armorMap ?? null) : (armorTex?.armorMap ?? null),
    normalMap: isBeastTitan
      ? (armorTex?.abyssalRuneNormalMap ?? armorTex?.normalMap ?? null)
      : (armorTex?.normalMap ?? null),
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: armorTex?.roughnessMap ?? null,
    roughness: 0.42,
    metalness: 0.88,
    anisotropy: 0.65,
    anisotropyRotation: 0.35,
    clearcoat: 0.12,
    clearcoatRoughness: 0.36,
    envMapIntensity: 1.32,
  });

  // Tarnished Victorian Antique Brass / Aged Gothic Gold (never loud yellow plastic!)
  const goldTrimMat = new THREE.MeshPhysicalMaterial({
    color: heroId === 'mordekai' ? 0x9b7c42 : heroId === 'ignis' ? 0xb56a2c : 0xb88f44,
    map: armorTex?.armorMap ?? null,
    normalMap: armorTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: armorTex?.roughnessMap ?? null,
    roughness: 0.36,
    metalness: 0.92,
    anisotropy: 0.58,
    clearcoat: 0.1,
    clearcoatRoughness: 0.36,
    envMapIntensity: 1.38,
  });

  const accentMat = new THREE.MeshPhysicalMaterial({
    color: skin.accentColor,
    map: armorTex?.crystalMap ?? null,
    normalMap: armorTex?.crystalNormalMap ?? null,
    normalScale: new THREE.Vector2(1.0, 1.0),
    emissive: skin.emissiveColor,
    emissiveIntensity: 0.62,
    roughness: 0.2,
    metalness: 0.16,
    clearcoat: 0.62,
    clearcoatRoughness: 0.14,
    iridescence: 0.32,
    iridescenceIOR: 1.44,
    envMapIntensity: 1.15,
  });

  const furManeMat = new THREE.MeshPhysicalMaterial({
    color: heroId === 'drako' ? 0x2c1b18 : heroId === 'anubis' ? 0x1c1c22 : 0x383e48,
    map: armorTex?.furMap ?? null,
    normalMap: armorTex?.furNormalMap ?? null,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughness: 0.86,
    metalness: 0.04,
    sheen: 0.42,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0x94b8c8),
    envMapIntensity: 0.65,
  });

  const isDrakoSkin = heroId === 'drako';
  const isAnubisSkin = heroId === 'anubis';
  const isThorneSkin = heroId === 'thorne';
  const isSylvaSkin = heroId === 'sylva';
  const isMordekaiSkin = heroId === 'mordekai';
  const isIgnisSkin = heroId === 'ignis';
  const isCelestiaSkin = heroId === 'celestia';
  const isAureliaSkin = heroId === 'aurelia';
  const isBramLycan = heroId === 'bram';
  // Pale moonlit gothic alabaster skin for vampires/sorceresses, slate fur-hide for beasts, weathered hunter skin for Kael
  const skinToneMat = new THREE.MeshPhysicalMaterial({
    color: isThorneSkin
      ? 0x4b5768
      : isBramLycan
        ? 0x3f4752
        : isSylvaSkin
          ? 0xcbd8e8
          : isDrakoSkin
            ? 0x5c2416
            : isMordekaiSkin
              ? 0xc2cbd4
              : isIgnisSkin
                ? 0x4c3024
                : isCelestiaSkin || heroId === 'vespera' || heroId === 'lyra'
                  ? 0xc6cdd6
                  : isAureliaSkin
                    ? 0xd9c5b4
                    : isAnubisSkin
                      ? 0x1f2228
                      : heroId === 'kael'
                        ? 0xba8d72
                        : 0xc2b6b0,
    map: isDrakoSkin
      ? (armorTex?.scaleMap ?? null)
      : isAnubisSkin || isBramLycan
        ? (armorTex?.furMap ?? null)
        : isThorneSkin || isIgnisSkin
          ? (armorTex?.abyssalRuneMap ?? armorTex?.armorMap ?? null)
          : (armorTex?.skinMap ?? null),
    normalMap: isDrakoSkin
      ? (armorTex?.scaleNormalMap ?? null)
      : isAnubisSkin || isBramLycan
        ? (armorTex?.furNormalMap ?? null)
        : isThorneSkin || isIgnisSkin
          ? (armorTex?.abyssalRuneNormalMap ?? armorTex?.normalMap ?? null)
          : (armorTex?.skinNormalMap ?? null),
    normalScale: new THREE.Vector2(
      isDrakoSkin || isAnubisSkin || isBramLycan || isThorneSkin || isIgnisSkin ? 1.2 : 0.78,
      isDrakoSkin || isAnubisSkin || isBramLycan || isThorneSkin || isIgnisSkin ? 1.2 : 0.78,
    ),
    roughnessMap: isDrakoSkin
      ? (armorTex?.scaleRoughnessMap ?? null)
      : isThorneSkin || isIgnisSkin
        ? (armorTex?.roughnessMap ?? null)
        : null,
    roughness: isThorneSkin
      ? 0.44
      : isIgnisSkin
        ? 0.56
        : isDrakoSkin
          ? 0.62
          : isAnubisSkin || isBramLycan
            ? 0.82
            : 0.74,
    metalness: isThorneSkin ? 0.74 : isIgnisSkin ? 0.34 : isDrakoSkin ? 0.14 : 0.0,
    emissive: isIgnisSkin ? 0x451205 : 0x000000,
    emissiveIntensity: isIgnisSkin ? 0.24 : 0,
    clearcoat: isDrakoSkin ? 0.14 : 0.0,
    clearcoatRoughness: 0.55,
    sheen: isBramLycan || isAnubisSkin ? 0.38 : 0.18,
    sheenRoughness: 0.74,
    sheenColor: new THREE.Color(0x9ac5d8),
    envMapIntensity: isThorneSkin ? 1.15 : 0.52,
  });
  const darkEyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x090d16,
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
  });

  const reg = (mesh: THREE.Mesh, cast = true) => {
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    flashMeshes.push(mesh);
    return mesh;
  };

  const scaleFactor =
    heroId === 'thorne' || heroId === 'ignis'
      ? 1.14
      : heroId === 'bram' || heroId === 'drako'
        ? 1.11
        : heroId === 'valen' || heroId === 'mordekai' || heroId === 'anubis'
          ? 1.07
          : heroId === 'aurelia' || heroId === 'kurogane'
            ? 1.03
            : 1.0;
  const bodyGroup = new THREE.Group();
  bodyGroup.scale.setScalar(scaleFactor);
  root.add(bodyGroup);

  // --- FLOATING HEROES PEDESTAL EFFECTS (ZEPHYR / AURELIA / CELESTIA) ---
  if (heroId === 'aurelia') {
    const seraphBaseRing = new THREE.Group();
    seraphBaseRing.position.set(0, 0.18, 0);
    const haloBase = reg(new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.024, 8, 28), goldTrimMat), false);
    haloBase.rotation.x = Math.PI / 2;
    const innerLight = reg(new THREE.Mesh(new THREE.RingGeometry(0.28, 0.5, 24), accentMat), false);
    innerLight.rotation.x = -Math.PI / 2;
    seraphBaseRing.add(haloBase, innerLight);
    bodyGroup.add(seraphBaseRing);
    floatingAccents.push(seraphBaseRing);
  } else if (heroId === 'celestia') {
    const zodiacDisc = new THREE.Group();
    zodiacDisc.position.set(0, 0.18, 0);
    const outerBand = reg(new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.022, 8, 32), goldTrimMat), false);
    outerBand.rotation.x = Math.PI / 2;
    const innerBand = reg(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.016, 6, 24), accentMat), false);
    innerBand.rotation.x = Math.PI / 2;
    zodiacDisc.add(outerBand, innerBand);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const starPin = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), accentMat), false);
      starPin.position.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6);
      zodiacDisc.add(starPin);
    }
    bodyGroup.add(zodiacDisc);
    floatingAccents.push(zodiacDisc);
  }

  // --- ZEPHYR: FLOATING STORM-CLOUD PEDESTAL ---
  if (heroId === 'zephyr') {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.28,
      roughness: 0.92,
      metalness: 0.02,
    });
    const cloudGroup = new THREE.Group();
    cloudGroup.position.set(0, 0.18, 0);
    const puffs = [
      [0, 0, 0, 0.36],
      [-0.3, -0.04, 0.12, 0.26],
      [0.3, -0.04, 0.12, 0.26],
      [-0.2, -0.05, -0.22, 0.24],
      [0.2, -0.05, -0.22, 0.24],
    ];
    for (const [px, py, pz, pr] of puffs) {
      const puff = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(pr, 1), cloudMat), false);
      puff.position.set(px, py, pz);
      puff.scale.set(1.15, 0.48, 1.15);
      cloudGroup.add(puff);
    }
    const cloudRing = reg(new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.024, 6, 22), accentMat), false);
    cloudRing.rotation.x = Math.PI / 2;
    cloudRing.position.y = -0.02;
    cloudGroup.add(cloudRing);
    floatingAccents.push(cloudRing);
    bodyGroup.add(cloudGroup);
  }

  // --- TALL REALISTIC-STYLIZED ARTICULATED GOTHIC LEGS (6.5-HEAD PROPORTIONS!) ---
  const legSpread = isBeastTitan ? 0.185 : isGothicSorceress ? 0.125 : 0.145;
  const legLift = isFloating ? 0.14 : 0;
  const hipY = 0.86 + legLift;
  const waistY = 0.9 + legLift;

  const thighR = isBeastTitan ? 0.118 : isGothicSorceress ? 0.088 : 0.098;
  const thighGeo = makeSculptedLimbLathe(
    [
      [thighR * 0.72, -0.21],
      [thighR * 0.88, -0.08],
      [thighR * 1.04, 0.08],
      [thighR * 0.96, 0.21],
    ],
    14,
  );
  const kneeJointGeo = new THREE.SphereGeometry(thighR * 0.78, 12, 10);
  const calfGeo = makeSculptedLimbLathe(
    [
      [thighR * 0.62, -0.19],
      [thighR * 0.86, -0.02],
      [thighR * 0.95, 0.1],
      [thighR * 0.78, 0.21],
    ],
    14,
  );
  const bootCuffGeo = new THREE.CylinderGeometry(thighR * 1.05, thighR * 0.9, 0.11, 14);
  const ankleStrapGeo = new THREE.TorusGeometry(thighR * 0.72, 0.016, 6, 14);
  const bootFootGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(thighR * 1.55, 0.3, 0.045), {
    depth: 0.095,
    bevelEnabled: true,
    bevelSize: 0.016,
    bevelThickness: 0.016,
    bevelSegments: 2,
  });
  bootFootGeo.rotateX(Math.PI / 2);
  const bootHeelGeo = new THREE.BoxGeometry(thighR * 1.45, 0.045, 0.11);
  const toeCapGeo = new THREE.SphereGeometry(thighR * 0.76, 10, 8);

  const makeLeg = (xOffset: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, hipY, 0);
    const legSide = xOffset < 0 ? -1 : 1;

    const trouserMat = isBeastTitan ? secondaryMat : leatherMat;
    const bootMat = isBeastTitan && heroId !== 'bram' ? metalMat : leatherMat;

    const hipJoint = reg(new THREE.Mesh(kneeJointGeo, trouserMat));
    const thigh = reg(new THREE.Mesh(thighGeo, trouserMat));
    thigh.position.y = -0.21;

    // Fitted Gothic Leather Holster / Thigh Strap + Antique Brass Buckle
    const thighStrap = reg(new THREE.Mesh(new THREE.TorusGeometry(thighR * 0.95, 0.015, 6, 14), leatherMat));
    thighStrap.rotation.x = Math.PI / 2;
    thighStrap.position.set(0, -0.17, 0);
    const strapBuckle = reg(new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.042, 0.025), goldTrimMat), false);
    strapBuckle.position.set(legSide * thighR * 0.98, -0.17, 0.02);

    // Knee Pivot -> Tall Victorian Riding Boot / Armored Gothic Greave
    const shin = new THREE.Group();
    shin.position.set(0, -0.42, 0);
    const kneeBall = reg(new THREE.Mesh(kneeJointGeo, bootMat));
    const kneeGuard = reg(
      new THREE.Mesh(
        new THREE.SphereGeometry(thighR * 0.85, 10, 8, -Math.PI * 0.42, Math.PI * 0.84, 0.2, Math.PI * 0.65),
        isBeastTitan || heroId === 'valen' ? metalMat : leatherMat,
      ),
    );
    kneeGuard.position.set(0, 0.01, 0.022);
    const bootCuff = reg(new THREE.Mesh(bootCuffGeo, bootMat));
    bootCuff.position.set(0, -0.055, 0);
    const bootCuffRim = reg(new THREE.Mesh(new THREE.TorusGeometry(thighR * 1.03, 0.013, 6, 14), isVampireAristocrat ? crimsonPipingMat : goldTrimMat));
    bootCuffRim.rotation.x = Math.PI / 2;
    bootCuffRim.position.set(0, -0.005, 0);

    const greave = reg(new THREE.Mesh(calfGeo, bootMat));
    greave.position.set(0, -0.21, 0);
    // Double Victorian Boot Buckles along outer calf
    for (const by of [-0.12, -0.24]) {
      const bStrap = reg(new THREE.Mesh(new THREE.TorusGeometry(thighR * 0.86, 0.012, 6, 14), goldTrimMat), false);
      bStrap.rotation.x = Math.PI / 2;
      bStrap.position.set(0, by, 0);
      shin.add(bStrap);
    }
    const ankleCuff = reg(new THREE.Mesh(ankleStrapGeo, goldTrimMat));
    ankleCuff.rotation.x = Math.PI / 2;
    ankleCuff.position.set(0, -0.35, 0);

    const boot = reg(new THREE.Mesh(bootFootGeo, bootMat));
    boot.position.set(0, -0.34, 0.055);
    const heel = reg(new THREE.Mesh(bootHeelGeo, leatherMat));
    heel.position.set(0, -0.42, -0.045);
    const toeCap = reg(new THREE.Mesh(toeCapGeo, metalMat));
    toeCap.scale.set(0.95, 0.52, 1.05);
    toeCap.position.set(0, -0.4, 0.185);

    shin.add(kneeBall, kneeGuard, bootCuff, bootCuffRim, greave, ankleCuff, boot, heel, toeCap);
    leg.add(hipJoint, thigh, thighStrap, strapBuckle, shin);
    return { leg, shin };
  };

  const leftLegBuilt = makeLeg(-legSpread);
  const rightLegBuilt = makeLeg(legSpread);
  const leftLeg = leftLegBuilt.leg;
  const rightLeg = rightLegBuilt.leg;
  const leftShin = leftLegBuilt.shin;
  const rightShin = rightLegBuilt.shin;
  bodyGroup.add(leftLeg, rightLeg);

  // Sculpted Tailored Pelvis / Hip Girdle
  const pelvisW = isBeastTitan ? 0.29 : isGothicSorceress ? 0.22 : 0.24;
  const pelvis = reg(new THREE.Mesh(new THREE.CylinderGeometry(pelvisW * 0.92, pelvisW, 0.16, 14), leatherMat));
  pelvis.position.y = hipY + 0.02;
  bodyGroup.add(pelvis);

  // --- ARTICULATED UPPER-BODY TORSO GROUP (TALL VICTORIAN GOTHIC / DARK-FANTASY SILHOUETTE) ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, waistY, 0);
  bodyGroup.add(torsoGroup);

  const torsoLocalY = 0.36; // waist (0) to collar (0.72), world 0.90..1.62
  const chestW = isBeastTitan ? 0.68 : isGothicSorceress ? 0.46 : 0.56;
  const waistW = isBeastTitan ? 0.46 : isGothicSorceress ? 0.3 : 0.37;
  const chestH = 0.7;
  const chestD = isBeastTitan ? 0.42 : isGothicSorceress ? 0.31 : 0.34;

  if (isGothicSorceress) {
    // --- GOTHIC BLOOD SORCERESS / ROYALTY: HOURGLASS CORSET + SCALLOPED CRIMSON COLLAR + SPLIT BAROQUE SKIRT ---
    // Dramatic full-length gothic flared velvet skirt with crimson silk inner lining
    const skirtGroup = makeGothicCoattailGroup(primaryMat, crimsonPipingMat, reg, {
      waistR: waistW * 0.54,
      bottomR: 0.48,
      length: 0.84,
      frontGapRad: 0.58,
      pleats: 9,
    });
    skirtGroup.position.set(0, 0.02, 0);
    torsoGroup.add(skirtGroup);

    // Sculpted Hourglass Dark-Damask Corset Bodice
    const bodiceGeo = makeSculptedCuirassGeometry(chestW, waistW, chestH, chestD);
    const upperBodice = reg(new THREE.Mesh(bodiceGeo, primaryMat));
    upperBodice.position.set(0, torsoLocalY, 0);
    torsoGroup.add(upperBodice);

    // Crimson/Gold Sculpted Corset Boning Overlay & Pointed Basque Waist Front (matching center-right sorceress!)
    const corsetFront = reg(
      new THREE.Mesh(
        new THREE.CylinderGeometry(chestW * 0.44, waistW * 0.46, 0.46, 12, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
        crimsonPipingMat,
      ),
    );
    corsetFront.position.set(0, torsoLocalY - 0.04, 0.022);
    const corsetPoint = reg(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 4), crimsonPipingMat));
    corsetPoint.rotation.x = Math.PI;
    corsetPoint.scale.set(1.0, 1.0, 0.35);
    corsetPoint.position.set(0, -0.02, chestD * 0.48);
    torsoGroup.add(corsetFront, corsetPoint);

    // Vertical Antique-Gold Corset Boning Ribs & Filigree Stitching
    for (const bx of [-0.08, 0, 0.08]) {
      const rib = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.44, 6), goldTrimMat), false);
      rib.position.set(bx, torsoLocalY - 0.03, chestD * 0.49 - Math.abs(bx) * 0.25);
      torsoGroup.add(rib);
    }

    // Dramatic High Scalloped Crimson/Velvet Fan Collar behind Neck & Shoulders (Signature of Blood Sorceress!)
    const fanCollar = makeGothicCollarGroup(crimsonPipingMat, goldTrimMat, reg, 0.28, 0.3, 0.16, true);
    fanCollar.position.set(0, 0.64, -0.02);
    torsoGroup.add(fanCollar);

    // Ruby/Arcane Throat Choker & Jewel Pendant
    const choker = reg(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 6, 16), leatherMat), false);
    choker.rotation.x = Math.PI / 2;
    choker.position.set(0, 0.75, 0);
    const pendant = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), accentMat), false);
    pendant.scale.set(0.85, 1.3, 0.55);
    pendant.position.set(0, 0.71, 0.125);
    torsoGroup.add(choker, pendant);
  } else if (isBeastTitan) {
    // --- SAVAGE LYCAN / ALCHEMICAL TITAN: MUSCULAR TORSO + CROSSED LEATHER HARNESS + GLOWING REACTOR CORE + WOLF FUR MANE ---
    const cuirassGeo = makeSculptedCuirassGeometry(chestW, waistW, chestH, chestD);
    const torso = reg(
      new THREE.Mesh(cuirassGeo, heroId === 'bram' || heroId === 'drako' ? skinToneMat : primaryMat),
    );
    torso.position.y = torsoLocalY + 0.02;
    torsoGroup.add(torso);

    // Heavy Crossed Distressed Leather Chest Harness (matching the Lycan werewolf in the reference!)
    for (const s of [-1, 1] as const) {
      const harnessStrap = reg(
        new THREE.Mesh(
          makeCurvedTube(
            [
              new THREE.Vector3(s * chestW * 0.36, torsoLocalY + 0.32, chestD * 0.22),
              new THREE.Vector3(0, torsoLocalY + 0.08, chestD * 0.52),
              new THREE.Vector3(-s * chestW * 0.34, torsoLocalY - 0.22, chestD * 0.24),
              new THREE.Vector3(-s * chestW * 0.32, torsoLocalY - 0.16, -chestD * 0.36),
            ],
            0.032,
            14,
            6,
          ),
          leatherMat,
        ),
      );
      torsoGroup.add(harnessStrap);
    }
    // Horizontal Upper Chest Leather Strap
    const chestBand = reg(new THREE.Mesh(new THREE.TorusGeometry(chestW * 0.44, 0.028, 8, 20), leatherMat));
    chestBand.scale.set(1.0, 0.68, 1.0);
    chestBand.rotation.x = Math.PI / 2;
    chestBand.position.set(0, torsoLocalY + 0.09, 0.02);
    torsoGroup.add(chestBand);

    // Oversized Riveted Brass Alchemical Chest Medallion (Glowing Emerald/Amber Core from reference werewolf!)
    const medRing = reg(new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.028, 8, 16), goldTrimMat));
    medRing.position.set(0, torsoLocalY + 0.09, chestD * 0.52);
    const medGlow = reg(new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), accentMat), false);
    medGlow.scale.set(1.0, 1.0, 0.55);
    medGlow.position.set(0, torsoLocalY + 0.09, chestD * 0.53);
    torsoGroup.add(medRing, medGlow);

    // Jagged Layered Wolf / Beast Fur Shoulder Mane encircling Upper Back & Neck
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * 0.18 + (i / 8) * Math.PI * 1.64;
      const tuft = reg(new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.32, 5), furManeMat));
      tuft.position.set(Math.sin(a) * (chestW * 0.44), 0.68 + Math.sin(i * 1.4) * 0.04, Math.cos(a) * (chestD * 0.48) - 0.04);
      tuft.rotation.z = -Math.sin(a) * 0.68;
      tuft.rotation.x = Math.cos(a) * 0.45 - 0.25;
      torsoGroup.add(tuft);
    }

    // Subtle Glowing Alchemical Energy Cracks across Muscular Chest
    for (const s of [-1, 1]) {
      const vein = reg(
        new THREE.Mesh(
          makeCurvedTube(
            [
              new THREE.Vector3(s * 0.08, torsoLocalY + 0.08, chestD * 0.51),
              new THREE.Vector3(s * 0.22, torsoLocalY - 0.02, chestD * 0.44),
              new THREE.Vector3(s * 0.26, torsoLocalY - 0.18, chestD * 0.34),
            ],
            0.008,
            8,
            4,
          ),
          accentMat,
        ),
        false,
      );
      torsoGroup.add(vein);
    }
  } else {
    // --- VICTORIAN GOTHIC VAMPIRE ARISTOCRAT / STEAMPUNK HUNTER: BAROQUE FROCK COAT + DOUBLE-BREASTED WAISTCOAT + HIGH COLLAR ---
    // Tailored Flared Split Gothic Longcoat Coattails with Crimson/Amber Piped Edges
    const coattail = makeGothicCoattailGroup(primaryMat, crimsonPipingMat, reg, {
      waistR: waistW * 0.58,
      bottomR: 0.44,
      length: isSteampunkHunter ? 0.62 : 0.78,
      frontGapRad: 0.78,
      pleats: 7,
    });
    coattail.position.set(0, 0.04, 0);
    torsoGroup.add(coattail);

    // Sculpted Structured Frock Coat Torso
    const cuirassGeo = makeSculptedCuirassGeometry(chestW, waistW, chestH, chestD);
    const torso = reg(new THREE.Mesh(cuirassGeo, primaryMat));
    torso.position.y = torsoLocalY;
    torsoGroup.add(torso);

    // Inner Tailored Double-Breasted Waistcoat Panel (Dark Burgundy/Emerald Velvet)
    const vestMat = isSteampunkHunter
      ? new THREE.MeshPhysicalMaterial({
          color: 0x165336,
          map: armorTex?.fabricMap ?? null,
          normalMap: armorTex?.fabricNormalMap ?? null,
          roughness: 0.78,
          sheen: 0.35,
        })
      : secondaryMat;
    const waistcoat = reg(
      new THREE.Mesh(
        new THREE.CylinderGeometry(chestW * 0.36, waistW * 0.46, 0.54, 10, 1, false, -Math.PI * 0.28, Math.PI * 0.56),
        vestMat,
      ),
    );
    waistcoat.position.set(0, torsoLocalY - 0.04, 0.028);
    torsoGroup.add(waistcoat);

    // 4 Horizontal Antique-Brass Frog Clasps & Buttons down Waistcoat (Iconic Vampire Lord coat detail!)
    for (let b = 0; b < 4; b++) {
      const by = torsoLocalY + 0.14 - b * 0.095;
      const frogBar = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.13, 6), goldTrimMat), false);
      frogBar.rotation.z = Math.PI / 2;
      frogBar.position.set(0, by, chestD * 0.495);
      torsoGroup.add(frogBar);
      for (const s of [-1, 1]) {
        const btn = reg(new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), goldTrimMat), false);
        btn.position.set(s * 0.068, by, chestD * 0.49);
        torsoGroup.add(btn);
      }
    }

    // Dramatic V-Folded Gothic Frock-Coat Lapels with Crisp Crimson/Amber Piped Borders
    for (const s of [-1, 1] as const) {
      const lapel = reg(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.042), primaryMat));
      lapel.position.set(s * 0.135, torsoLocalY + 0.15, chestD * 0.45);
      lapel.rotation.z = -s * 0.32;
      lapel.rotation.y = s * 0.24;
      const lapelPipe = reg(
        new THREE.Mesh(
          makeCurvedTube(
            [
              new THREE.Vector3(s * 0.16, torsoLocalY + 0.36, chestD * 0.36),
              new THREE.Vector3(s * 0.19, torsoLocalY + 0.18, chestD * 0.49),
              new THREE.Vector3(s * 0.09, torsoLocalY - 0.04, chestD * 0.49),
            ],
            0.014,
            10,
            5,
          ),
          crimsonPipingMat,
        ),
        false,
      );
      torsoGroup.add(lapel, lapelPipe);
    }

    // Ruffled Crimson Silk Cravat / Burnt-Orange Hunter Scarf + Ornate Ruby/Brass Pin at Throat
    const cravat = reg(new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.24, 8), crimsonPipingMat));
    cravat.rotation.x = Math.PI;
    cravat.scale.set(1.0, 1.0, 0.58);
    cravat.position.set(0, torsoLocalY + 0.25, chestD * 0.42);
    const cravatPin = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), goldTrimMat), false);
    cravatPin.position.set(0, torsoLocalY + 0.29, chestD * 0.48);
    torsoGroup.add(cravat, cravatPin);

    // High Turned-Up Gothic Aristocrat Collar framing the Jaw & Neck (exact silhouette of Vampire Lord!)
    const collar = makeGothicCollarGroup(primaryMat, crimsonPipingMat, reg, isSteampunkHunter ? 0.15 : 0.25, 0.24, 0.155, false);
    collar.position.set(0, 0.65, -0.01);
    torsoGroup.add(collar);

    // For Steampunk Hunter (Kael): Layered Victorian Mantle Shoulder Capelet + Ammo Bandolier!
    if (isSteampunkHunter) {
      const shoulderMantle = reg(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.19, 0.39, 0.26, 16, 1, true),
          primaryMat,
        ),
      );
      shoulderMantle.position.set(0, 0.59, 0);
      const mantleTrim = reg(new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.014, 6, 20), goldTrimMat), false);
      mantleTrim.rotation.x = Math.PI / 2;
      mantleTrim.position.set(0, 0.465, 0);
      torsoGroup.add(shoulderMantle, mantleTrim);
    }
  }

  // Sculpted Anatomical Neck Column
  const neckMesh = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.102, 0.2, 14), skinToneMat));
  neckMesh.position.set(0, 0.76, 0);
  torsoGroup.add(neckMesh);

  // Heavy Gothic Cinched Waist Belt + Oversized Angular Crest Buckle (signature across all 4 characters in image!)
  const beltRadius = waistW * 0.54;
  const belt = reg(new THREE.Mesh(new THREE.CylinderGeometry(beltRadius, beltRadius * 1.05, 0.115, 16), leatherMat));
  belt.position.y = 0.01;
  const buckleFrame = reg(new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.145, 0.048), isBeastTitan ? metalMat : goldTrimMat));
  buckleFrame.position.set(0, 0.01, beltRadius + 0.018);
  const buckleGem = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), accentMat), false);
  buckleGem.scale.set(0.8, 1.25, 0.55);
  buckleGem.position.set(0, 0.01, beltRadius + 0.048);
  torsoGroup.add(belt, buckleFrame, buckleGem);

  // Hunter Brass Bullet/Vial Loops on Kael's Belt
  if (isSteampunkHunter) {
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const a = i * 0.22;
      const shell = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.075, 6), goldTrimMat), false);
      shell.position.set(Math.sin(a) * (beltRadius + 0.02), 0.01, Math.cos(a) * (beltRadius + 0.02));
      torsoGroup.add(shell);
    }
  }

  // --- TAILORED STRUCTURED GOTHIC SHOULDERS & EPAULETTES (MOUNTED ON TORSO) ---
  const shoulderX = chestW * 0.5 + 0.035;
  const shoulderLocalY = 0.65; // world 1.55 + legLift

  const makePauldron = (side: -1 | 1) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(side * shoulderX, shoulderLocalY, 0);

    if (isVampireAristocrat || isSteampunkHunter) {
      // Crisp Tailored Structured Victorian Coat Shoulder with Gold Epaulette Braid & Crimson Piping
      const cap = reg(
        new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), primaryMat),
      );
      cap.scale.set(1.12, 0.82, 1.08);
      cap.rotation.z = -side * 0.32;
      const epPad = reg(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.028, 0.11), leatherMat));
      epPad.position.set(side * 0.01, 0.072, 0);
      epPad.rotation.z = -side * 0.22;
      const epRim = reg(new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.015, 6, 16, Math.PI), crimsonPipingMat), false);
      epRim.rotation.y = Math.PI / 2;
      epRim.position.set(side * 0.04, 0.02, 0);
      const brassButton = reg(new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), goldTrimMat), false);
      brassButton.position.set(-side * 0.04, 0.095, 0);
      pGroup.add(cap, epPad, epRim, brassButton);
    } else if (isGothicSorceress) {
      // Sculpted Gothic Velvet & Crimson Scalloped Shoulder Cap with Lace Filigree
      const cap = reg(
        new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), crimsonPipingMat),
      );
      cap.rotation.z = -side * 0.35;
      const rim = reg(new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.014, 6, 16), goldTrimMat), false);
      rim.rotation.y = Math.PI / 2;
      rim.position.set(side * 0.025, 0, 0);
      pGroup.add(cap, rim);
    } else {
      // Heavy Gothic Beast/Titan Layered Pauldron with Fur Trim & Forged Iron Spikes
      const baseR = 0.21;
      const upperCap = reg(
        new THREE.Mesh(new THREE.SphereGeometry(baseR, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), metalMat),
      );
      upperCap.rotation.z = -side * 0.42;
      const lame = reg(
        new THREE.Mesh(
          new THREE.CylinderGeometry(baseR * 0.88, baseR * 1.04, 0.085, 12, 1, false, -Math.PI * 0.55, Math.PI * 1.1),
          leatherMat,
        ),
      );
      lame.rotation.y = side * Math.PI * 0.5;
      lame.rotation.z = -side * 0.32;
      lame.position.set(side * 0.04, -0.06, 0);
      const rim = reg(new THREE.Mesh(new THREE.TorusGeometry(baseR * 0.94, 0.024, 8, 16, Math.PI * 1.15), goldTrimMat));
      rim.rotation.y = Math.PI / 2;
      rim.position.set(side * 0.035, 0.015, 0);
      pGroup.add(upperCap, lame, rim);

      if (heroId === 'thorne') {
        const boltShaft = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.32, 10), goldTrimMat));
        boltShaft.position.set(side * 0.11, 0.24, 0);
        boltShaft.rotation.z = -side * 0.35;
        const coilTip = reg(new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), accentMat), false);
        coilTip.position.set(side * 0.16, 0.38, 0);
        pGroup.add(boltShaft, coilTip);
      } else {
        const spike = reg(new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.28, 6), metalMat));
        spike.position.set(side * 0.14, 0.17, 0);
        spike.rotation.z = -side * 0.56;
        pGroup.add(spike);
      }
    }
    return pGroup;
  };
  const leftShoulder = makePauldron(-1);
  const rightShoulder = makePauldron(1);
  torsoGroup.add(leftShoulder, rightShoulder);

  // --- CHISELED REALISTIC-STYLIZED GOTHIC HEAD, EYES, LIPS & SWEPT-BACK HAIR (6.5-HEAD SCALE!) ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.89, 0); // world 1.79 + legLift
  torsoGroup.add(headGroup);

  const headRadiusX = isBeastTitan ? 0.172 : isGothicSorceress ? 0.148 : 0.158;
  const headRadiusY = isBeastTitan ? 0.208 : isGothicSorceress ? 0.192 : 0.204;
  const headRadiusZ = isBeastTitan ? 0.184 : isGothicSorceress ? 0.164 : 0.174;
  const headGeo = makeSculptedHeadGeometry(headRadiusX, headRadiusY, headRadiusZ);
  const headMesh = reg(new THREE.Mesh(headGeo, skinToneMat));
  headGroup.add(headMesh);

  const isFullHelmet = heroId === 'valen' || heroId === 'ignis' || heroId === 'thorne' || heroId === 'drako' || heroId === 'anubis' || heroId === 'bram';
  const eyeZ = headRadiusZ * 0.89;

  if (!isFullHelmet) {
    // Sharp Aristocratic Nose Bridge
    const nose = reg(new THREE.Mesh(new THREE.ConeGeometry(0.021, 0.078, 5), skinToneMat), false);
    nose.position.set(0, -0.012, headRadiusZ * 0.99);
    nose.rotation.x = 0.2;
    headGroup.add(nose);

    // Sculpted Gothic Mouth / Crimson Lips (Sorceresses) or Stern Vampire/Hunter Expression
    const lipMat = new THREE.MeshPhysicalMaterial({
      color: isGothicSorceress ? 0x7f1124 : 0x3b2226,
      roughness: isGothicSorceress ? 0.28 : 0.65,
      clearcoat: isGothicSorceress ? 0.45 : 0.0,
    });
    const lips = reg(
      new THREE.Mesh(
        makeCurvedTube(
          [
            new THREE.Vector3(-0.042, -0.078, headRadiusZ * 0.88),
            new THREE.Vector3(0, -0.074, headRadiusZ * 0.95),
            new THREE.Vector3(0.042, -0.078, headRadiusZ * 0.88),
          ],
          isGothicSorceress ? 0.013 : 0.01,
          8,
          5,
        ),
        lipMat,
      ),
      false,
    );
    headGroup.add(lips);

    // Sculpted Ears (Delicate Pointed Gothic/Vampire Ears on Sorceresses & Aristocrats)
    const isPointedEar = isGothicSorceress || heroId === 'mordekai';
    for (const s of [-1, 1]) {
      const ear = reg(
        new THREE.Mesh(
          isPointedEar ? new THREE.ConeGeometry(0.026, 0.115, 5) : new THREE.SphereGeometry(0.032, 8, 6),
          skinToneMat,
        ),
        false,
      );
      if (isPointedEar) {
        ear.position.set(s * (headRadiusX + 0.028), 0.01, -0.01);
        ear.rotation.z = -s * 1.15;
        ear.rotation.y = -s * 0.25;
      } else {
        ear.scale.set(0.5, 1.18, 0.7);
        ear.position.set(s * (headRadiusX * 0.96), -0.01, -0.02);
      }
      headGroup.add(ear);
    }
  }

  // Intense Gothic Kohl-Rimmed Glowing Eyes (signature crimson/amber/emerald stare from reference!)
  const glowingEyes =
    heroId === 'mordekai' ||
    heroId === 'vespera' ||
    heroId === 'lyra' ||
    heroId === 'bram' ||
    heroId === 'drako' ||
    heroId === 'thorne' ||
    heroId === 'ignis' ||
    heroId === 'nyx' ||
    heroId === 'sylva' ||
    heroId === 'zephyr' ||
    heroId === 'anubis';

  const gothicEyeGlowHex: Record<HeroId, number> = {
    kael: 0x10b981,
    bram: 0xf59e0b,
    lyra: 0xef4444,
    nyx: 0xc084fc,
    thorne: 0x38bdf8,
    sylva: 0x67e8f9,
    drako: 0xf97316,
    zephyr: 0x38bdf8,
    vespera: 0xe11d48,
    valen: 0xfacc15,
    anubis: 0xf59e0b,
    kurogane: 0xe11d48,
    aurelia: 0xf59e0b,
    mordekai: 0xef4444,
    ignis: 0xff6b2b,
    celestia: 0x818cf8,
  };
  const eyeGlowMat = new THREE.MeshPhysicalMaterial({
    color: gothicEyeGlowHex[heroId],
    emissive: gothicEyeGlowHex[heroId],
    emissiveIntensity: 1.15,
    roughness: 0.12,
    clearcoat: 0.95,
  });
  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    clearcoat: 0.9,
  });
  const kohlSocketMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e16,
    roughness: 0.85,
  });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  for (const s of [-1, 1]) {
    // Smoky gothic kohl eye-socket liner
    const eyeSocket = reg(new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), kohlSocketMat), false);
    eyeSocket.scale.set(1.28, 0.58, 0.42);
    eyeSocket.position.set(s * 0.058, 0.018, eyeZ - 0.005);
    headGroup.add(eyeSocket);

    if (glowingEyes) {
      const optic = reg(new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), eyeGlowMat), false);
      optic.scale.set(1.3, 0.52, 0.55);
      optic.position.set(s * 0.058, 0.018, eyeZ + 0.006);
      headGroup.add(optic);
    } else {
      const sclera = reg(new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), scleraMat), false);
      sclera.scale.set(1.2, 0.65, 0.55);
      sclera.position.set(s * 0.058, 0.018, eyeZ + 0.002);
      const iris = reg(new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), eyeGlowMat), false);
      iris.scale.set(1.0, 1.0, 0.52);
      iris.position.set(s * 0.058, 0.018, eyeZ + 0.012);
      const pupil = reg(new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), darkEyeMat), false);
      pupil.position.set(s * 0.058, 0.018, eyeZ + 0.017);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), glintMat);
      glint.position.set(s * 0.058 + 0.007, 0.024, eyeZ + 0.021);
      headGroup.add(sclera, iris, pupil, glint);
    }

    // Sharp Dramatic Gothic Eyebrows
    const browCurve = makeCurvedTube(
      [
        new THREE.Vector3(s * 0.02, 0.056, eyeZ + 0.01),
        new THREE.Vector3(s * 0.058, 0.068, eyeZ + 0.012),
        new THREE.Vector3(s * 0.098, 0.054, eyeZ - 0.006),
      ],
      0.011,
      8,
      5,
    );
    headGroup.add(reg(new THREE.Mesh(browCurve, kohlSocketMat), false));
  }

  // Swept-Back Painterly Gothic Hair (Raven/Silver/Auburn Waves catching Moonlit Rim Light!)
  const hairColorMap: Partial<Record<HeroId, number>> = {
    kael: 0x2c1b12,
    lyra: 0x18151d,
    sylva: 0xcbd5e1,
    zephyr: 0xdbeafe,
    vespera: 0x16141d,
    aurelia: 0xdcc292,
    celestia: 0x1d1c30,
    mordekai: 0x14171f,
  };
  const hairHex = hairColorMap[heroId];
  if (hairHex !== undefined) {
    const hairMat = new THREE.MeshPhysicalMaterial({
      color: hairHex,
      map: armorTex?.furMap ?? null,
      normalMap: armorTex?.furNormalMap ?? null,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughness: 0.52,
      metalness: 0.1,
      sheen: 0.58,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(0x94c8dc), // moonlit cyan sheen along hair strands!
      envMapIntensity: 0.85,
    });
    const hairCap = reg(
      new THREE.Mesh(new THREE.SphereGeometry(headRadiusX * 1.09, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat),
      false,
    );
    hairCap.position.set(0, 0.032, -0.015);
    hairCap.rotation.x = -0.24;
    headGroup.add(hairCap);

    // Swept-back gothic hair waves & shoulder-length locks
    const lockCount = isGothicSorceress ? 7 : 5;
    for (let i = 0; i < lockCount; i++) {
      const frac = (i / (lockCount - 1)) * 2 - 1;
      const lockCurve = makeCurvedTube(
        [
          new THREE.Vector3(frac * 0.11, 0.15, 0.04 - Math.abs(frac) * 0.04),
          new THREE.Vector3(frac * 0.15, 0.05, -0.17),
          new THREE.Vector3(frac * 0.17, isGothicSorceress ? -0.26 : -0.2, -0.18),
        ],
        isGothicSorceress ? 0.034 : 0.038,
        10,
        6,
      );
      headGroup.add(reg(new THREE.Mesh(lockCurve, hairMat), false));
    }
    // Dramatic windswept temple strands framing cheekbones
    for (const s of [-1, 1]) {
      const sideLock = makeCurvedTube(
        [
          new THREE.Vector3(s * 0.135, 0.12, 0.06),
          new THREE.Vector3(s * 0.155, -0.02, 0.075),
          new THREE.Vector3(s * 0.13, isGothicSorceress ? -0.2 : -0.12, 0.04),
        ],
        0.022,
        8,
        5,
      );
      headGroup.add(reg(new THREE.Mesh(sideLock, hairMat), false));
    }
    // Ornate Gold & Crimson Gothic Hairpins on Sorceresses
    if (isGothicSorceress) {
      for (const s of [-1, 1]) {
        const pin = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), goldTrimMat), false);
        pin.position.set(s * 0.13, 0.15, 0.03);
        headGroup.add(pin);
      }
    }
  }

  // --- HERO-SPECIFIC ICONIC DARK-FANTASY GOTHIC HEADGEAR, WINGS, CLOAKS & BACK GEAR ---
  if (heroId === 'kael') {
    // Steampunk Victorian Monster Hunter (Left Character in Reference):
    // Wide-brimmed dark slate-blue hunter hat + twin glowing emerald brass goggles + handlebar mustache & goatee
    const hunterHatMat = new THREE.MeshPhysicalMaterial({
      color: 0x354659,
      map: armorTex?.painterlyLeatherMap ?? null,
      normalMap: armorTex?.painterlyLeatherNormalMap ?? null,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.68,
      metalness: 0.08,
      sheen: 0.3,
      sheenColor: new THREE.Color(0x6c8ca8),
    });
    const hatBrim = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.024, 18), hunterHatMat));
    hatBrim.position.set(0, 0.135, 0.015);
    hatBrim.rotation.x = 0.09;
    const hatCrown = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.17, 0.18, 16), hunterHatMat));
    hatCrown.position.set(0, 0.225, 0.0);
    hatCrown.rotation.x = 0.06;
    const hatBand = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.174, 0.036, 16), leatherMat));
    hatBand.position.set(0, 0.156, 0.005);
    hatBand.rotation.x = 0.06;
    headGroup.add(hatBrim, hatCrown, hatBand);

    // Twin Glowing Emerald Brass Steampunk Goggles resting on hat front
    const goggleLensMat = new THREE.MeshPhysicalMaterial({
      color: 0x22c55e,
      emissive: 0x10b981,
      emissiveIntensity: 1.35,
      roughness: 0.1,
      metalness: 0.1,
      clearcoat: 1.0,
    });
    for (const s of [-1, 1]) {
      const gRim = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.055, 14), goldTrimMat), false);
      gRim.rotation.x = Math.PI / 2 + 0.06;
      gRim.position.set(s * 0.064, 0.188, 0.158);
      const gLens = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 14), goggleLensMat), false);
      gLens.rotation.x = Math.PI / 2 + 0.06;
      gLens.position.set(s * 0.064, 0.188, 0.162);
      headGroup.add(gRim, gLens);
    }
    const gBridge = reg(new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.018, 0.025), goldTrimMat), false);
    gBridge.position.set(0, 0.188, 0.172);
    headGroup.add(gBridge);

    // Sculpted Dark-Brown Handlebar Mustache & Goatee
    const facialHairMat = new THREE.MeshStandardMaterial({
      color: 0x3b2216,
      map: armorTex?.furMap ?? null,
      roughness: 0.82,
    });
    for (const s of [-1, 1]) {
      const stache = makeCurvedTube(
        [
          new THREE.Vector3(0, -0.048, eyeZ + 0.012),
          new THREE.Vector3(s * 0.048, -0.054, eyeZ + 0.008),
          new THREE.Vector3(s * 0.095, -0.082, eyeZ - 0.022),
        ],
        0.02,
        8,
        6,
      );
      headGroup.add(reg(new THREE.Mesh(stache, facialHairMat), false));
    }
    const goatee = reg(new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.095, 8), facialHairMat), false);
    goatee.position.set(0, -0.145, eyeZ - 0.018);
    goatee.rotation.x = Math.PI;
    headGroup.add(goatee);

    // Victorian Slate-Blue Caped Trench Mantle & Back Leather Alchemical Satchel
    const cape = makeHeroCapeGroup(primaryMat, leatherMat, reg, {
      topW: 0.44,
      bottomW: 0.72,
      length: 0.88,
      pleats: 5,
      billowZ: 0.16,
    });
    cape.position.set(0, 0.67, -0.18);
    cape.rotation.x = 0.06;
    capeOrTrail = cape;

    const satchel = reg(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.12), leatherMat));
    satchel.position.set(-0.14, 0.14, -0.2);
    satchel.rotation.z = 0.18;
    torsoGroup.add(cape, satchel);
  } else if (heroId === 'bram') {
    // Savage Alchemical Lycan / Werewolf Beast (Right Character in Reference):
    // Snarling dark-charcoal wolf snout, bared ivory fangs, jagged furry wolf ears, heavy fur neck tufts
    const snoutUpper = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.112, 0.24, 10), skinToneMat), false);
    snoutUpper.rotation.x = Math.PI / 2 + 0.08;
    snoutUpper.position.set(0, -0.015, 0.21);
    const snoutBridge = reg(new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.052, 0.18), furManeMat), false);
    snoutBridge.position.set(0, 0.026, 0.17);
    const wolfNose = reg(new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), darkEyeMat), false);
    wolfNose.scale.set(1.2, 0.8, 0.9);
    wolfNose.position.set(0, -0.01, 0.33);
    const lowerJaw = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.085, 0.2, 8), skinToneMat), false);
    lowerJaw.rotation.x = Math.PI / 2 + 0.28;
    lowerJaw.position.set(0, -0.088, 0.18);
    headGroup.add(snoutUpper, snoutBridge, wolfNose, lowerJaw);

    // Bared Ivory Wolf Fangs
    const fangMat = new THREE.MeshPhysicalMaterial({
      color: 0xeae2cf,
      roughness: 0.28,
      clearcoat: 0.45,
    });
    for (const s of [-1, 1]) {
      const upperFang = reg(new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.056, 5), fangMat), false);
      upperFang.position.set(s * 0.044, -0.054, 0.265);
      upperFang.rotation.x = Math.PI;
      const lowerFang = reg(new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.044, 5), fangMat), false);
      lowerFang.position.set(s * 0.038, -0.072, 0.25);
      const backTooth = reg(new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.032, 4), fangMat), false);
      backTooth.position.set(s * 0.062, -0.046, 0.21);
      backTooth.rotation.x = Math.PI;
      headGroup.add(upperFang, lowerFang, backTooth);

      // Tall Jagged Pointed Werewolf Ears
      const wolfEar = reg(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.25, 6), furManeMat), false);
      wolfEar.position.set(s * 0.125, 0.21, -0.03);
      wolfEar.rotation.z = -s * 0.36;
      wolfEar.rotation.x = -0.22;
      const innerEar = reg(new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.17, 5), skinToneMat), false);
      innerEar.position.set(s * 0.125, 0.2, -0.006);
      innerEar.rotation.z = -s * 0.36;
      innerEar.rotation.x = -0.22;

      // Cheek Wolf Fur Ruffs
      const cheekTuft = reg(new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.16, 5), furManeMat), false);
      cheekTuft.position.set(s * 0.165, -0.045, 0.02);
      cheekTuft.rotation.z = -s * 1.18;
      headGroup.add(wolfEar, innerEar, cheekTuft);
    }

    // Swept Back Jagged Wolf Mane Crest behind Head
    for (let i = 0; i < 4; i++) {
      const tuft = reg(new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.22, 5), furManeMat), false);
      tuft.position.set((i - 1.5) * 0.065, 0.12 - Math.abs(i - 1.5) * 0.02, -0.14);
      tuft.rotation.x = -0.82;
      headGroup.add(tuft);
    }

    // Tattered Dark Wolf-Hide Battle Pelt over back
    const pelt = makeHeroCapeGroup(furManeMat, leatherMat, reg, {
      topW: 0.56,
      bottomW: 0.78,
      length: 0.72,
      pleats: 5,
      billowZ: 0.16,
    });
    pelt.position.set(0, 0.66, -0.23);
    pelt.rotation.x = 0.1;
    capeOrTrail = pelt;
    torsoGroup.add(pelt);
  } else if (heroId === 'lyra') {
    // Gothic Blood-Ember Sorceress Witch: Refined Tilted Baroque Witch Hat + Orbiting Phoenix Flame Familiar
    const hatPoints = [
      new THREE.Vector2(0.34, 0.0),
      new THREE.Vector2(0.31, 0.03),
      new THREE.Vector2(0.165, 0.075),
      new THREE.Vector2(0.135, 0.26),
      new THREE.Vector2(0.065, 0.45),
      new THREE.Vector2(0.015, 0.60),
    ];
    const hatMesh = reg(new THREE.Mesh(new THREE.LatheGeometry(hatPoints, 16), primaryMat));
    hatMesh.position.set(0, 0.135, -0.015);
    hatMesh.rotation.x = -0.16;
    const hatBand = reg(new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.022, 8, 18), goldTrimMat));
    hatBand.rotation.x = Math.PI / 2 - 0.16;
    hatBand.position.set(0, 0.185, 0.005);
    const hatBuckle = reg(new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.044, 0.022), goldTrimMat));
    hatBuckle.position.set(0, 0.195, 0.175);
    const hatFlame = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), accentMat), false);
    hatFlame.position.set(0, 0.71, -0.12);
    headGroup.add(hatMesh, hatBand, hatBuckle, hatFlame);

    // Orbiting Crimson-Amber Flame Familiar
    const famGroup = new THREE.Group();
    famGroup.position.set(0, 1.68 + legLift, 0);
    const wisp = new THREE.Group();
    wisp.position.set(-0.74, 0.18, 0.12);
    const wispCore = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), accentMat));
    const wispWingL = reg(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 4), accentMat));
    wispWingL.position.set(-0.13, 0.04, 0);
    wispWingL.rotation.z = 1.1;
    const wispWingR = reg(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 4), accentMat));
    wispWingR.position.set(0.13, 0.04, 0);
    wispWingR.rotation.z = -1.1;
    wisp.add(wispCore, wispWingL, wispWingR);
    famGroup.add(wisp);
    familiar = famGroup;
    bodyGroup.add(famGroup);
  } else if (heroId === 'nyx') {
    // Gothic Nightblade Assassin: Fitted Shadow Cowl, Tarnished Silver Forehead Crest, Crossed Scabbards, Twin Ribbons
    const cowl = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.195, 0.24, 14), secondaryMat));
    cowl.position.set(0, -0.02, -0.01);
    const headband = reg(new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.02, 8, 18), crimsonPipingMat));
    headband.rotation.x = Math.PI / 2;
    headband.position.set(0, 0.095, 0);
    const plate = reg(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.056, 0.036), metalMat));
    plate.position.set(0, 0.095, eyeZ + 0.018);
    headGroup.add(cowl, headband, plate);

    // Crossed Twin Shadow-Katana Scabbards on Back
    const scabbardGeo = new THREE.CylinderGeometry(0.028, 0.022, 0.88, 8);
    const sc1 = reg(new THREE.Mesh(scabbardGeo, leatherMat));
    sc1.position.set(0, 0.44, -0.21);
    sc1.rotation.z = 0.58;
    const sc2 = reg(new THREE.Mesh(scabbardGeo, leatherMat));
    sc2.position.set(0, 0.44, -0.24);
    sc2.rotation.z = -0.58;
    torsoGroup.add(sc1, sc2);

    // Flowing Twin Assassin Ribbons
    const scarfGroup = new THREE.Group();
    scarfGroup.position.set(0, 0.68, -0.19);
    const ribbon1 = reg(
      new THREE.Mesh(
        makeCurvedTube(
          [
            new THREE.Vector3(-0.06, 0, 0),
            new THREE.Vector3(-0.16, -0.12, -0.34),
            new THREE.Vector3(-0.1, -0.28, -0.72),
          ],
          0.04,
        ),
        accentMat,
      ),
    );
    const ribbon2 = reg(
      new THREE.Mesh(
        makeCurvedTube(
          [
            new THREE.Vector3(0.06, 0, 0),
            new THREE.Vector3(0.19, -0.16, -0.3),
            new THREE.Vector3(0.14, -0.32, -0.64),
          ],
          0.036,
        ),
        crimsonPipingMat,
      ),
    );
    scarfGroup.add(ribbon1, ribbon2);
    capeOrTrail = scarfGroup;
    torsoGroup.add(scarfGroup);
  } else if (heroId === 'thorne') {
    // Gothic Ironclad Storm-Alchemist Titan: Riveted Iron Browplate, Glowing Visor Slit, Back Tesla Coil Pack
    const ironCap = reg(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.36), metalMat));
    ironCap.position.set(0, 0.14, -0.01);
    const browTrim = reg(new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.028, 0.37), goldTrimMat));
    browTrim.position.set(0, 0.08, -0.01);
    const visor = reg(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.056, 0.045), accentMat), false);
    visor.position.set(0, 0.022, eyeZ + 0.015);
    headGroup.add(ironCap, browTrim, visor);

    // Back Alchemical Tesla Generator Pack
    const pack = reg(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.22), metalMat));
    pack.position.set(0, 0.42, -0.28);
    const packCore = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.38, 12), accentMat), false);
    packCore.position.set(0, 0.44, -0.38);
    torsoGroup.add(pack, packCore);
  } else if (heroId === 'sylva') {
    // Gothic Frost Empress: Delicate 5-Spire Faceted Ice Crown + Floating Snowflake Mandala behind back
    for (let i = -2; i <= 2; i++) {
      const h = 0.28 - Math.abs(i) * 0.05;
      const spire = reg(new THREE.Mesh(new THREE.ConeGeometry(0.036, h, 4), accentMat));
      spire.position.set(i * 0.078, 0.20 + h * 0.35, 0.045 - Math.abs(i) * 0.022);
      spire.rotation.z = -i * 0.14;
      headGroup.add(spire);
    }
    const crystalHalo = new THREE.Group();
    crystalHalo.position.set(0, 0.78, -0.34);
    const snowflakeRing = reg(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.02, 6, 20), accentMat));
    crystalHalo.add(snowflakeRing);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sh = reg(new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.3, 4), accentMat));
      sh.position.set(Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0);
      sh.rotation.z = a - Math.PI / 2;
      crystalHalo.add(sh);
    }
    floatingAccents.push(crystalHalo);
    torsoGroup.add(crystalHalo);
  } else if (heroId === 'drako') {
    // Gothic Obsidian Dragon-Knight: Sculpted Horned Dragon Helm, Articulated Flapping 3D Wings, Spiked Dragon Tail
    const snoutHelm = reg(new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.32, 6), metalMat));
    snoutHelm.rotation.x = Math.PI / 2;
    snoutHelm.position.set(0, 0.035, 0.1);
    const crest = reg(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 5), accentMat));
    crest.position.set(0, 0.21, -0.03);
    crest.rotation.x = -0.45;
    for (const s of [-1, 1]) {
      const horn = reg(
        new THREE.Mesh(
          makeCurvedTube(
            [
              new THREE.Vector3(s * 0.13, 0.16, 0),
              new THREE.Vector3(s * 0.29, 0.32, -0.14),
              new THREE.Vector3(s * 0.35, 0.44, -0.34),
            ],
            0.042,
          ),
          accentMat,
        ),
      );
      headGroup.add(horn);
    }
    headGroup.add(snoutHelm, crest);

    // Articulated Left & Right 3D Dragon Wings
    const wingGeo = new THREE.ExtrudeGeometry(makeDragonWingShape(), {
      depth: 0.045,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.012,
      bevelSegments: 1,
    });
    const rWingPivot = new THREE.Group();
    rWingPivot.position.set(0.18, 0.58, -0.22);
    const rWingMesh = reg(new THREE.Mesh(wingGeo, primaryMat));
    const rWingVein = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.86, 6), accentMat));
    rWingVein.rotation.z = -0.85;
    rWingVein.position.set(0.36, 0.3, 0.04);
    rWingPivot.add(rWingMesh, rWingVein);
    rWingPivot.rotation.y = -0.35;

    const lWingPivot = new THREE.Group();
    lWingPivot.position.set(-0.18, 0.58, -0.22);
    const lWingMesh = reg(new THREE.Mesh(wingGeo, primaryMat));
    lWingMesh.scale.x = -1;
    const lWingVein = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.86, 6), accentMat));
    lWingVein.rotation.z = 0.85;
    lWingVein.position.set(-0.36, 0.3, 0.04);
    lWingPivot.add(lWingMesh, lWingVein);
    lWingPivot.rotation.y = 0.35;

    leftWing = lWingPivot;
    rightWing = rWingPivot;
    torsoGroup.add(lWingPivot, rWingPivot);

    // Curved Spiked Dragon Tail
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, -0.02, -0.21);
    const tailMesh = reg(
      new THREE.Mesh(
        makeCurvedTube(
          [
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, -0.14, -0.42),
            new THREE.Vector3(0.06, -0.05, -0.84),
            new THREE.Vector3(0, 0.14, -1.1),
          ],
          0.058,
        ),
        primaryMat,
      ),
    );
    const tailTip = reg(new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 4), accentMat));
    tailTip.position.set(0, 0.18, -1.18);
    tailTip.rotation.x = -Math.PI / 2.2;
    tailGroup.add(tailMesh, tailTip);
    tail = tailGroup;
    torsoGroup.add(tailGroup);
  } else if (heroId === 'zephyr') {
    // Gothic Storm Aristocrat: Antique-Gold Laurel Circlet, Sculpted Silver Goatee, Storm Halo, Flowing Coat-Cape
    const laurel = reg(new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.024, 8, 20), goldTrimMat));
    laurel.rotation.x = Math.PI / 2 - 0.1;
    laurel.position.set(0, 0.145, 0);
    const silverBeardMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.68 });
    const beard = reg(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.15, 7), silverBeardMat), false);
    beard.position.set(0, -0.17, 0.11);
    beard.rotation.x = Math.PI;
    headGroup.add(laurel, beard);

    const stormRing = new THREE.Group();
    stormRing.position.set(0, 0.84, -0.34);
    const outerRing = reg(new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.024, 8, 24), accentMat));
    stormRing.add(outerRing);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const coil = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), goldTrimMat));
      coil.position.set(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0);
      stormRing.add(coil);
    }
    floatingAccents.push(stormRing);

    const cape = makeHeroCapeGroup(primaryMat, goldTrimMat, reg, {
      topW: 0.46,
      bottomW: 0.84,
      length: 0.96,
      pleats: 5,
      billowZ: 0.22,
    });
    cape.position.set(0, 0.67, -0.19);
    cape.rotation.x = 0.08;
    capeOrTrail = cape;
    torsoGroup.add(stormRing, cape);
  } else if (heroId === 'vespera') {
    // Gothic Blood-Countess Sorceress (Center-Right Character in Reference):
    // Sleek dark-metal scalloped blood-crown circlet + delicate gold/ruby ear-drops + arched obsidian filigree spider legs + velvet cape
    const tiaraBand = reg(new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.018, 8, 18), metalMat));
    tiaraBand.rotation.x = Math.PI / 2 - 0.16;
    tiaraBand.position.set(0, 0.14, 0.015);
    headGroup.add(tiaraBand);
    for (const s of [-1, 1]) {
      const crownSpike = reg(new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.16, 5), crimsonPipingMat));
      crownSpike.position.set(s * 0.095, 0.23, 0.095);
      crownSpike.rotation.z = -s * 0.28;
      // Ruby gothic ear pendants matching reference
      const earring = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), goldTrimMat), false);
      earring.position.set(s * (headRadiusX + 0.025), -0.06, 0.01);
      headGroup.add(crownSpike, earring);
    }

    // 4 Refined Arching Obsidian-Filigree Spider Back Spines
    const makeSpiderLegWing = (side: -1 | 1) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.16, 0.64, -0.2);
      for (let k = 0; k < 2; k++) {
        const legCurve = makeCurvedTube(
          [
            new THREE.Vector3(0, k * 0.12, 0),
            new THREE.Vector3(side * (0.42 + k * 0.1), 0.3 + k * 0.18, -0.16),
            new THREE.Vector3(side * (0.74 + k * 0.08), 0.02 + k * 0.16, -0.3),
            new THREE.Vector3(side * (0.68 + k * 0.06), -0.4 + k * 0.12, -0.14),
          ],
          0.026,
          14,
          6,
        );
        const legMesh = reg(new THREE.Mesh(legCurve, metalMat));
        const tipGlow = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), accentMat), false);
        tipGlow.position.set(side * (0.68 + k * 0.06), -0.4 + k * 0.12, -0.14);
        wg.add(legMesh, tipGlow);
      }
      return wg;
    };
    leftWing = makeSpiderLegWing(-1);
    rightWing = makeSpiderLegWing(1);
    const cape = makeHeroCapeGroup(secondaryMat, crimsonPipingMat, reg, {
      topW: 0.42,
      bottomW: 0.78,
      length: 0.94,
      pleats: 5,
      billowZ: 0.2,
    });
    cape.position.set(0, 0.66, -0.19);
    cape.rotation.x = 0.08;
    capeOrTrail = cape;
    torsoGroup.add(leftWing, rightWing, cape);
  } else if (heroId === 'valen') {
    // Gothic Cathedral Paladin: Fitted Domed Knight Greathelm + Tarnished Gold T-Visor Cross + Sweeping Crimson Plume
    const helm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.20, 0.30, 16), metalMat));
    helm.position.set(0, 0.03, 0);
    const helmDome = reg(new THREE.Mesh(new THREE.SphereGeometry(0.178, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), metalMat));
    helmDome.position.set(0, 0.17, 0);
    const visorSlit = reg(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.042, 0.1), accentMat), false);
    visorSlit.position.set(0, 0.04, 0.15);
    const visorCrossV = reg(new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.24, 0.04), goldTrimMat));
    visorCrossV.position.set(0, 0.03, 0.195);
    const visorCrossH = reg(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.04), goldTrimMat));
    visorCrossH.position.set(0, 0.082, 0.19);
    const plume = reg(
      new THREE.Mesh(
        makeCurvedTube(
          [
            new THREE.Vector3(0, 0.26, 0.08),
            new THREE.Vector3(0, 0.40, -0.04),
            new THREE.Vector3(0, 0.33, -0.25),
            new THREE.Vector3(0, 0.16, -0.33),
          ],
          0.042,
          14,
          7,
        ),
        crimsonPipingMat,
      ),
    );
    headGroup.add(helm, helmDome, visorSlit, visorCrossV, visorCrossH, plume);

    const sunHalo = new THREE.Group();
    sunHalo.position.set(0, 0.86, -0.28);
    const haloRing = reg(new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 8, 24), goldTrimMat));
    sunHalo.add(haloRing);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ray = reg(new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.22, 4), accentMat));
      ray.position.set(Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0);
      ray.rotation.z = a - Math.PI / 2;
      sunHalo.add(ray);
    }
    floatingAccents.push(sunHalo);

    const cape = makeHeroCapeGroup(secondaryMat, goldTrimMat, reg, {
      topW: 0.48,
      bottomW: 0.86,
      length: 0.96,
      pleats: 5,
      billowZ: 0.22,
    });
    cape.position.set(0, 0.67, -0.2);
    cape.rotation.x = 0.08;
    capeOrTrail = cape;
    torsoGroup.add(sunHalo, cape);
  } else if (heroId === 'anubis') {
    // Gothic Obsidian Pharaoh-Jackal: Tapered Jackal Snout, Tall Pointed Ears, Nemes Headdress, Floating Scarabs
    const snout = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.086, 0.23, 10), skinToneMat));
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.032, 0.19);
    const noseTip = reg(new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), darkEyeMat), false);
    noseTip.position.set(0, -0.022, 0.30);
    const nemesHood = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.34, 0.36, 12), goldTrimMat));
    nemesHood.position.set(0, 0.035, -0.06);
    const ureas = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), accentMat), false);
    ureas.position.set(0, 0.20, 0.175);
    headGroup.add(snout, noseTip, nemesHood, ureas);
    for (const s of [-1, 1]) {
      const ear = reg(new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.34, 5), skinToneMat));
      ear.position.set(s * 0.115, 0.33, -0.015);
      ear.rotation.z = -s * 0.14;
      const earGold = reg(new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.25, 5), goldTrimMat));
      earGold.position.set(s * 0.115, 0.31, 0.02);
      earGold.rotation.z = -s * 0.14;
      const nemesFlap = reg(new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.28, 0.06), goldTrimMat));
      nemesFlap.position.set(s * 0.175, -0.14, 0.06);
      nemesFlap.rotation.z = s * 0.12;
      headGroup.add(ear, earGold, nemesFlap);
    }

    const pharaohHalo = new THREE.Group();
    pharaohHalo.position.set(0, 0.84, -0.32);
    const disk = reg(new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.03, 8, 22), goldTrimMat));
    pharaohHalo.add(disk);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const scarab = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), accentMat));
      scarab.position.set(Math.cos(a) * 0.50, Math.sin(a) * 0.50, 0.04);
      pharaohHalo.add(scarab);
    }
    floatingAccents.push(pharaohHalo);

    const cape = makeHeroCapeGroup(secondaryMat, goldTrimMat, reg, {
      topW: 0.48,
      bottomW: 0.84,
      length: 0.94,
      pleats: 5,
      billowZ: 0.2,
    });
    cape.position.set(0, 0.67, -0.22);
    cape.rotation.x = 0.08;
    capeOrTrail = cape;
    torsoGroup.add(pharaohHalo, cape);
  } else if (heroId === 'kurogane') {
    // Gothic Crimson Ronin: Fitted Lacquered Kabuto Dome + Golden Kuwagata Horns + Crimson Oni Menpo + Sode
    const kabutoDome = reg(new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), primaryMat));
    kabutoDome.position.set(0, 0.06, 0);
    const kabutoRim = reg(new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.016, 8, 22), goldTrimMat));
    kabutoRim.rotation.x = Math.PI / 2;
    kabutoRim.position.set(0, 0.045, 0);
    const shikoro = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.30, 0.18, 14, 1, true, Math.PI * 0.2, Math.PI * 1.6), primaryMat));
    shikoro.position.set(0, -0.015, -0.03);
    shikoro.rotation.y = Math.PI;
    const oniMask = reg(
      new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.13, 0.12, 12, 1, false, -Math.PI * 0.45, Math.PI * 0.9), crimsonPipingMat),
    );
    oniMask.position.set(0, -0.06, 0.036);
    const crestCenter = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), goldTrimMat));
    crestCenter.position.set(0, 0.175, 0.175);
    headGroup.add(kabutoDome, kabutoRim, shikoro, oniMask, crestCenter);
    for (const s of [-1, 1]) {
      const horn = reg(
        new THREE.Mesh(
          makeCurvedTube(
            [
              new THREE.Vector3(s * 0.03, 0.175, 0.17),
              new THREE.Vector3(s * 0.19, 0.32, 0.13),
              new THREE.Vector3(s * 0.31, 0.48, 0.05),
            ],
            0.024,
          ),
          goldTrimMat,
        ),
      );
      headGroup.add(horn);
      const sode = reg(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.30, 0.28), primaryMat));
      sode.position.set(s * (shoulderX + 0.07), 0.56, 0);
      sode.rotation.z = -s * 0.22;
      const sodeTrim = reg(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.30), goldTrimMat));
      sodeTrim.position.set(s * (shoulderX + 0.08), 0.44, 0);
      sodeTrim.rotation.z = -s * 0.22;
      torsoGroup.add(sode, sodeTrim);
    }
    const saya = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.98, 8), leatherMat));
    saya.position.set(-0.09, 0.32, -0.21);
    saya.rotation.z = 0.65;
    const haoriSash = makeHeroCapeGroup(secondaryMat, goldTrimMat, reg, {
      topW: 0.44,
      bottomW: 0.72,
      length: 0.88,
      pleats: 4,
      billowZ: 0.18,
    });
    haoriSash.position.set(0, 0.66, -0.19);
    haoriSash.rotation.x = 0.08;
    capeOrTrail = haoriSash;
    torsoGroup.add(saya, haoriSash);
  } else if (heroId === 'aurelia') {
    // Gothic Seraphim Valkyrie: Fitted Winged Antique-Gold Tiara + Radiant Halo + 4 Articulated Feathered Wings
    const tiara = reg(new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.02, 8, 18), goldTrimMat));
    tiara.rotation.x = Math.PI / 2 - 0.14;
    tiara.position.set(0, 0.14, 0.015);
    const haloHead = reg(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.018, 8, 22), accentMat), false);
    haloHead.position.set(0, 0.24, -0.14);
    haloHead.rotation.x = 0.25;
    headGroup.add(tiara, haloHead);
    for (const s of [-1, 1]) {
      const earWing = reg(new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.21, 4), goldTrimMat));
      earWing.position.set(s * 0.185, 0.19, -0.015);
      earWing.rotation.z = -s * 0.65;
      headGroup.add(earWing);
    }

    const featherGeo = new THREE.ExtrudeGeometry(makeFeatherWingShape(), {
      depth: 0.032,
      bevelEnabled: true,
      bevelSize: 0.01,
      bevelThickness: 0.01,
      bevelSegments: 1,
    });
    const buildSeraphWing = (side: -1 | 1) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.16, 0.62, -0.2);
      const upper = reg(new THREE.Mesh(featherGeo, goldTrimMat));
      if (side < 0) upper.scale.x = -1;
      upper.scale.y = 1.12;
      upper.position.set(0, 0.06, 0);
      const lower = reg(new THREE.Mesh(featherGeo, accentMat));
      lower.scale.set(side * 0.78, 0.75, 0.85);
      lower.position.set(0, -0.18, -0.04);
      lower.rotation.z = -side * 0.42;
      wg.add(upper, lower);
      wg.rotation.y = -side * 0.28;
      return wg;
    };
    leftWing = buildSeraphWing(-1);
    rightWing = buildSeraphWing(1);
    const stole = makeHeroCapeGroup(primaryMat, goldTrimMat, reg, {
      topW: 0.40,
      bottomW: 0.74,
      length: 0.96,
      pleats: 5,
      billowZ: 0.2,
    });
    stole.position.set(0, 0.66, -0.19);
    stole.rotation.x = 0.08;
    capeOrTrail = stole;
    torsoGroup.add(leftWing, rightWing, stole);
  } else if (heroId === 'mordekai') {
    // Gothic Vampire Aristocrat Lord (Center Character in Reference!):
    // Uncovered pale moonlit face, slicked-back raven hair & high baroque crimson-piped collar take center stage!
    // Subtle dark gothic collar brooch + elegant folding obsidian-shadow back ribs + velvet-crimson aristocrat cloak
    const makeAbyssRibs = (side: -1 | 1) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.15, 0.60, -0.21);
      for (let k = 0; k < 2; k++) {
        const rib = reg(
          new THREE.Mesh(
            makeCurvedTube(
              [
                new THREE.Vector3(0, k * 0.12, 0),
                new THREE.Vector3(side * (0.36 + k * 0.08), 0.24 + k * 0.14, -0.18),
                new THREE.Vector3(side * (0.52 + k * 0.06), -0.18 + k * 0.10, -0.12),
              ],
              0.024,
            ),
            metalMat,
          ),
        );
        const emberTip = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), crimsonPipingMat), false);
        emberTip.position.set(side * (0.52 + k * 0.06), -0.18 + k * 0.10, -0.12);
        wg.add(rib, emberTip);
      }
      return wg;
    };
    leftWing = makeAbyssRibs(-1);
    rightWing = makeAbyssRibs(1);
    const shroud = makeHeroCapeGroup(secondaryMat, crimsonPipingMat, reg, {
      topW: 0.48,
      bottomW: 0.90,
      length: 1.0,
      pleats: 6,
      billowZ: 0.22,
    });
    shroud.position.set(0, 0.67, -0.20);
    shroud.rotation.x = 0.08;
    capeOrTrail = shroud;
    torsoGroup.add(leftWing, rightWing, shroud);
  } else if (heroId === 'ignis') {
    // Gothic Forge-Titan: Fitted Furnace-Visor Helm + Brass Vertical Grate Bars + Twin Back Smokestacks
    const helm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.225, 0.30, 14), metalMat));
    helm.position.set(0, 0.04, 0);
    const helmDome = reg(new THREE.Mesh(new THREE.SphereGeometry(0.198, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), metalMat));
    helmDome.position.set(0, 0.185, 0);
    const visorGrille = reg(new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.08, 0.1), accentMat), false);
    visorGrille.position.set(0, 0.04, 0.165);
    for (const bx of [-0.065, 0, 0.065]) {
      const bar = reg(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.036), goldTrimMat));
      bar.position.set(bx, 0.04, 0.215);
      headGroup.add(bar);
    }
    const anvilCrest = reg(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.32), goldTrimMat));
    anvilCrest.position.set(0, 0.27, -0.015);
    headGroup.add(helm, helmDome, visorGrille, anvilCrest);

    for (const s of [-1, 1]) {
      const stack = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.13, 0.62, 10), metalMat));
      stack.position.set(s * 0.22, 0.82, -0.24);
      stack.rotation.z = -s * 0.18;
      stack.rotation.x = -0.16;
      const collar = reg(new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.026, 8, 14), goldTrimMat));
      collar.rotation.x = Math.PI / 2;
      collar.position.set(s * 0.27, 1.1, -0.29);
      const glowMouth = reg(new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 8), accentMat), false);
      glowMouth.position.set(s * 0.27, 1.13, -0.29);
      torsoGroup.add(stack, collar, glowMouth);
    }
    const forgeApron = makeHeroCapeGroup(leatherMat, goldTrimMat, reg, {
      topW: 0.52,
      bottomW: 0.80,
      length: 0.80,
      pleats: 4,
      billowZ: 0.16,
    });
    forgeApron.position.set(0, 0.60, -0.23);
    forgeApron.rotation.x = 0.06;
    capeOrTrail = forgeApron;
    torsoGroup.add(forgeApron);
  } else if (heroId === 'celestia') {
    // Gothic Moonlit Astral Empress: Fitted Crescent Moon Diadem + Brass Astrolabe Halo + Starlight Ribbon Wings
    const diadem = reg(new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.018, 8, 18), goldTrimMat));
    diadem.rotation.x = Math.PI / 2 - 0.14;
    diadem.position.set(0, 0.135, 0.015);
    const crescent = reg(new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.018, 6, 16, Math.PI * 1.35), goldTrimMat));
    crescent.position.set(0, 0.26, 0.1);
    crescent.rotation.z = Math.PI * 0.82;
    const starJewel = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), accentMat), false);
    starJewel.position.set(0, 0.26, 0.115);
    headGroup.add(diadem, crescent, starJewel);

    const astrolabe = new THREE.Group();
    astrolabe.position.set(0, 0.86, -0.32);
    const outerAstro = reg(new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.022, 8, 28), goldTrimMat));
    const innerAstro = reg(new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.018, 8, 24), accentMat));
    innerAstro.rotation.x = 0.55;
    astrolabe.add(outerAstro, innerAstro);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const planet = reg(new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), i % 2 === 0 ? accentMat : goldTrimMat), false);
      planet.position.set(Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0);
      astrolabe.add(planet);
    }
    floatingAccents.push(astrolabe);

    const makeStarRibbon = (side: -1 | 1) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.18, 0.62, -0.19);
      const ribbon = reg(
        new THREE.Mesh(
          makeCurvedTube(
            [
              new THREE.Vector3(0, 0, 0),
              new THREE.Vector3(side * 0.48, 0.32, -0.12),
              new THREE.Vector3(side * 0.82, 0.04, -0.22),
              new THREE.Vector3(side * 0.64, -0.38, -0.06),
            ],
            0.028,
          ),
          accentMat,
        ),
        false,
      );
      wg.add(ribbon);
      return wg;
    };
    leftWing = makeStarRibbon(-1);
    rightWing = makeStarRibbon(1);
    const cosmicCloak = makeHeroCapeGroup(primaryMat, goldTrimMat, reg, {
      topW: 0.46,
      bottomW: 0.88,
      length: 0.98,
      pleats: 5,
      billowZ: 0.22,
    });
    cosmicCloak.position.set(0, 0.67, -0.19);
    cosmicCloak.rotation.x = 0.08;
    capeOrTrail = cosmicCloak;
    torsoGroup.add(astrolabe, leftWing, rightWing, cosmicCloak);
  }

  // --- 2-SEGMENT ARTICULATED REALISTIC 6.5-HEAD GOTHIC ARMS (TAILORED COAT CUFFS / CRIMSON GAUNTLETS / ALCHEMICAL BRACERS) ---
  const armR = isGothicSorceress ? 0.062 : isBeastTitan ? 0.095 : 0.074;
  const upperArmGeo = makeSculptedLimbLathe(
    [
      [armR * 0.84, -0.155],
      [armR * 1.0, -0.02],
      [armR * 1.08, 0.07],
      [armR * 0.94, 0.155],
    ],
    14,
  );
  const elbowBallGeo = new THREE.SphereGeometry(armR * 0.9, 12, 10);
  const elbowCuffGeo = new THREE.TorusGeometry(armR * 1.04, 0.016, 8, 16);
  const forearmGeo = isGothicSorceress
    ? makeSculptedLimbLathe(
        [
          [armR * 0.82, -0.15],
          [armR * 0.92, -0.04],
          [armR * 1.0, 0.06],
          [armR * 0.94, 0.15],
        ],
        14,
      )
    : makeSculptedLimbLathe(
        [
          [armR * 1.24, -0.15], // Flared Victorian turned-back coat cuff or heavy beast bracer!
          [armR * 1.12, -0.04],
          [armR * 0.96, 0.06],
          [armR * 0.88, 0.15],
        ],
        14,
      );
  const handPalmGeo = new THREE.BoxGeometry(armR * 1.15, armR * 1.35, armR * 0.95);
  const gauntletBackGeo = new THREE.SphereGeometry(armR * 0.72, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const fingerCurlGeo = new THREE.CylinderGeometry(armR * 0.44, armR * 0.4, armR * 1.15, 8);
  const thumbGeo = new THREE.CapsuleGeometry(armR * 0.24, armR * 0.56, 4, 8);

  const alchemicalVialMat = new THREE.MeshPhysicalMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.25,
    roughness: 0.1,
    clearcoat: 1.0,
  });

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * (shoulderX + 0.015), shoulderLocalY - 0.04, 0);
    const upperMat = isBeastTitan ? skinToneMat : primaryMat;
    const deltoid = reg(new THREE.Mesh(elbowBallGeo, upperMat));
    const upper = reg(new THREE.Mesh(upperArmGeo, upperMat));
    upper.position.y = -0.155;
    const armBand = reg(new THREE.Mesh(new THREE.TorusGeometry(armR * 1.04, 0.013, 6, 14), goldTrimMat));
    armBand.rotation.x = Math.PI / 2;
    armBand.position.y = -0.18;

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.30, 0);
    const elbowBall = reg(new THREE.Mesh(elbowBallGeo, isGothicSorceress ? crimsonPipingMat : isBeastTitan ? skinToneMat : secondaryMat));
    const forearmMat = isGothicSorceress
      ? crimsonPipingMat
      : isBeastTitan || isSteampunkHunter
        ? leatherMat
        : primaryMat;
    const gauntlet = reg(new THREE.Mesh(forearmGeo, forearmMat));
    gauntlet.position.y = -0.15;

    // Gothic archetype-specific forearm details
    if (isVampireAristocrat || isSteampunkHunter) {
      // Turned-back Victorian baroque coat cuff with oxblood crimson piping & brass buttons
      const cuffTop = reg(new THREE.Mesh(new THREE.TorusGeometry(armR * 1.14, 0.018, 8, 16), crimsonPipingMat));
      cuffTop.rotation.x = Math.PI / 2;
      cuffTop.position.y = -0.17;
      const cuffHem = reg(new THREE.Mesh(new THREE.TorusGeometry(armR * 1.26, 0.016, 8, 16), crimsonPipingMat));
      cuffHem.rotation.x = Math.PI / 2;
      cuffHem.position.y = -0.28;
      forearm.add(cuffTop, cuffHem);
    } else if (isGothicSorceress) {
      // Segmented crimson elbow-length gauntlets with antique brass joint rings (reference center-right!)
      for (const ringY of [-0.04, -0.14, -0.25]) {
        const seg = reg(new THREE.Mesh(new THREE.TorusGeometry(armR * 0.96, 0.012, 6, 14), goldTrimMat));
        seg.rotation.x = Math.PI / 2;
        seg.position.y = ringY;
        forearm.add(seg);
      }
    } else if (isBeastTitan) {
      // Heavy buckled leather alchemical bracers + glowing green canister vial (reference right!)
      for (const strapY of [-0.08, -0.22]) {
        const strap = reg(new THREE.Mesh(new THREE.TorusGeometry(armR * 1.18, 0.018, 6, 14), goldTrimMat));
        strap.rotation.x = Math.PI / 2;
        strap.position.y = strapY;
        forearm.add(strap);
      }
      const vialBezel = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 10), goldTrimMat));
      vialBezel.rotation.z = Math.PI / 2;
      vialBezel.position.set(side * (armR * 1.16), -0.16, 0.02);
      const vialCore = reg(new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), heroId === 'bram' ? alchemicalVialMat : accentMat), false);
      vialCore.position.set(side * (armR * 1.24), -0.16, 0.02);
      forearm.add(vialBezel, vialCore);
    }

    const elbowCuff = reg(new THREE.Mesh(elbowCuffGeo, goldTrimMat));
    elbowCuff.rotation.x = Math.PI / 2;
    const wristRing = reg(new THREE.Mesh(new THREE.TorusGeometry(armR * 0.92, 0.013, 6, 14), goldTrimMat));
    wristRing.rotation.x = Math.PI / 2;
    wristRing.position.y = -0.285;

    // Slender Sculpted Gothic Hand (Pale aristocratic / gloved / clawed werewolf fingers)
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.32, 0.012);
    const handMat = isSteampunkHunter || heroId === 'nyx' ? leatherMat : skinToneMat;
    const palm = reg(new THREE.Mesh(handPalmGeo, handMat));
    const backPlate = reg(new THREE.Mesh(gauntletBackGeo, isGothicSorceress ? crimsonPipingMat : isBeastTitan ? leatherMat : handMat));
    backPlate.rotation.x = Math.PI / 2;
    backPlate.position.set(0, 0.005, armR * 0.36);
    const fingers = reg(new THREE.Mesh(fingerCurlGeo, handMat));
    fingers.rotation.z = Math.PI / 2;
    fingers.position.set(0, -armR * 0.56, armR * 0.34);
    const thumb = reg(new THREE.Mesh(thumbGeo, handMat));
    thumb.position.set(-side * armR * 0.65, -armR * 0.16, armR * 0.42);
    thumb.rotation.z = side * 0.55;
    handGroup.add(palm, backPlate, fingers, thumb);

    if (isBeastTitan) {
      // Razor dark-iron werewolf claws on fingertips
      for (let c = -1; c <= 1; c++) {
        const claw = reg(new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.085, 4), metalMat), false);
        claw.position.set(c * 0.028, -armR * 1.05, armR * 0.46);
        claw.rotation.x = Math.PI - 0.35;
        handGroup.add(claw);
      }
    }

    forearm.add(elbowBall, elbowCuff, gauntlet, wristRing, handGroup);
    arm.add(deltoid, upper, armBand, forearm);
    return { arm, forearm };
  };

  const leftArmBuilt = makeArm(-1);
  const rightArmBuilt = makeArm(1);
  const leftArm = leftArmBuilt.arm;
  const rightArm = rightArmBuilt.arm;
  const leftForearm = leftArmBuilt.forearm;
  const rightForearm = rightArmBuilt.forearm;
  torsoGroup.add(leftArm, rightArm);

  // --- ICONIC DARK-FANTASY GOTHIC HERO WEAPONS & OFFHAND RELICS ---
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.31, 0.14);
  rightForearm.add(weaponGroup);

  if (heroId === 'kael') {
    // Steampunk Brass-and-Walnut Ether Rifle (Left Character in Reference!):
    // Sculpted walnut stock, gunmetal barrel, brass collars, glowing teal alchemical pressure tube, white pressure gauge dial!
    const walnutStockMat = new THREE.MeshPhysicalMaterial({
      color: 0x5c361d,
      map: armorTex?.woodPlankMap ?? null,
      normalMap: armorTex?.woodPlankNormalMap ?? null,
      roughness: 0.58,
      metalness: 0.05,
    });
    const etherTubeMat = new THREE.MeshPhysicalMaterial({
      color: 0x2dd4bf,
      emissive: 0x14b8a6,
      emissiveIntensity: 1.45,
      roughness: 0.08,
      clearcoat: 1.0,
    });
    const gaugeFaceMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.35 });

    const stock = reg(new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.12, 0.46), walnutStockMat));
    stock.position.set(0, -0.025, -0.14);
    stock.rotation.x = 0.08;
    const receiver = reg(new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.125, 0.42), goldTrimMat));
    receiver.position.set(0, 0.015, 0.22);
    const barrel = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.96, 12), metalMat));
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.035, 0.72);
    const muzzleFlange = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.09, 12), goldTrimMat));
    muzzleFlange.rotation.x = Math.PI / 2;
    muzzleFlange.position.set(0, 0.035, 1.18);
    const barrelCollar = reg(new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.014, 8, 14), goldTrimMat));
    barrelCollar.position.set(0, 0.035, 0.78);
    // Glowing Teal Alchemical Ether Cylinder mounted atop receiver
    const etherCylinder = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.34, 12), etherTubeMat), false);
    etherCylinder.rotation.x = Math.PI / 2;
    etherCylinder.position.set(0, 0.105, 0.42);
    for (const capZ of [0.24, 0.60]) {
      const cap = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.035, 10), goldTrimMat));
      cap.rotation.x = Math.PI / 2;
      cap.position.set(0, 0.105, capZ);
      weaponGroup.add(cap);
    }
    // Iconic Round White Pressure Gauge Dial with dark needle on side of rifle
    const gaugeRim = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.032, 16), goldTrimMat));
    gaugeRim.rotation.z = Math.PI / 2;
    gaugeRim.position.set(0.056, 0.048, 0.24);
    const gaugeDial = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.036, 16), gaugeFaceMat), false);
    gaugeDial.rotation.z = Math.PI / 2;
    gaugeDial.position.set(0.058, 0.048, 0.24);
    const gaugeNeedle = reg(new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.008, 0.046), darkEyeMat), false);
    gaugeNeedle.position.set(0.062, 0.056, 0.248);
    gaugeNeedle.rotation.x = -0.55;
    weaponGroup.add(stock, receiver, barrel, muzzleFlange, barrelCollar, etherCylinder, gaugeRim, gaugeDial, gaugeNeedle);
  } else if (heroId === 'bram') {
    // Alchemical Riveted-Iron Lycan War Cleaver + Offhand Alchemical Hatchet
    const shaft = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.04, 1.44, 8), leatherMat));
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.42;
    const axeHead = reg(
      new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeTwinAxeBladeShape(), {
          depth: 0.072,
          bevelEnabled: true,
          bevelSize: 0.022,
          bevelThickness: 0.022,
          bevelSegments: 2,
        }),
        metalMat,
      ),
    );
    axeHead.rotation.y = Math.PI / 2;
    axeHead.position.set(-0.036, 0, 0.90);
    const runeCore = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.135, 0), alchemicalVialMat), false);
    runeCore.position.set(0, 0, 0.90);
    weaponGroup.add(shaft, axeHead, runeCore);

    // Offhand Throwing Hatchet on Left Forearm
    const offShaft = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.68, 6), leatherMat));
    offShaft.rotation.x = Math.PI / 2;
    offShaft.position.set(0, -0.30, 0.30);
    const offBlade = reg(
      new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeTwinAxeBladeShape(), {
          depth: 0.045,
          bevelEnabled: true,
          bevelSize: 0.012,
          bevelThickness: 0.012,
          bevelSegments: 1,
        }),
        metalMat,
      ),
    );
    offBlade.scale.setScalar(0.54);
    offBlade.rotation.y = Math.PI / 2;
    offBlade.position.set(-0.022, -0.30, 0.56);
    leftForearm.add(offShaft, offBlade);
  } else if (heroId === 'lyra') {
    // Gnarled Gothic Blood-Flame Staff + Levitating Crimson Crystal above Left Palm
    const gnarledStaff = reg(
      new THREE.Mesh(
        makeCurvedTube(
          [
            new THREE.Vector3(0, 0, -0.35),
            new THREE.Vector3(0.03, 0.02, 0.25),
            new THREE.Vector3(-0.04, 0.05, 0.75),
            new THREE.Vector3(0.07, 0.13, 1.06),
          ],
          0.036,
        ),
        leatherMat,
      ),
    );
    const orb = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), accentMat), false);
    orb.scale.set(0.85, 1.35, 0.85);
    orb.position.set(0, 0.06, 1.06);
    const cage = reg(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 18), goldTrimMat));
    cage.position.set(0, 0.06, 1.06);
    floatingAccents.push(cage);
    weaponGroup.add(gnarledStaff, orb, cage);

    // Levitating Pulsing Faceted Blood-Flame Crystal over Left Palm (reference center-right!)
    const levCrystal = new THREE.Group();
    levCrystal.position.set(0, -0.22, 0.28);
    const shardMat = new THREE.MeshPhysicalMaterial({
      color: 0xe11d48,
      emissive: 0xdc2626,
      emissiveIntensity: 1.45,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
    });
    const bloodCrystal = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), shardMat), false);
    bloodCrystal.scale.set(0.68, 1.65, 0.68);
    const wispHalo = reg(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 6, 16), accentMat), false);
    wispHalo.rotation.x = Math.PI / 2 - 0.35;
    levCrystal.add(bloodCrystal, wispHalo);
    floatingAccents.push(levCrystal);
    leftForearm.add(levCrystal);
  } else if (heroId === 'nyx') {
    // Dual Curved Beveled Shadow-Katanas (Right & Left Hands!)
    const katanaGeo = new THREE.ExtrudeGeometry(makeKatanaBladeShape(), {
      depth: 0.03,
      bevelEnabled: true,
      bevelSize: 0.009,
      bevelThickness: 0.009,
      bevelSegments: 1,
    });
    const rBlade = reg(new THREE.Mesh(katanaGeo, accentMat));
    rBlade.rotation.x = Math.PI / 2;
    rBlade.position.set(-0.015, 0, 0.06);
    const rGuard = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.034, 8), goldTrimMat));
    rGuard.rotation.x = Math.PI / 2;
    rGuard.position.set(0, 0, 0.06);
    weaponGroup.add(rBlade, rGuard);

    const lBlade = reg(new THREE.Mesh(katanaGeo, accentMat));
    lBlade.rotation.x = Math.PI / 2;
    lBlade.position.set(-0.015, -0.30, 0.22);
    const lGuard = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.034, 8), goldTrimMat));
    lGuard.rotation.x = Math.PI / 2;
    lGuard.position.set(0, -0.30, 0.22);
    leftForearm.add(lBlade, lGuard);
  } else if (heroId === 'thorne') {
    // Colossal Tesla War-Hammer (Right Arm) + Extruded Runic Tower Shield (Left Arm)!
    const handle = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.04, 8), metalMat));
    handle.rotation.x = Math.PI / 2;
    handle.position.z = 0.28;
    const headBlock = reg(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.52), primaryMat));
    headBlock.position.set(0, 0, 0.78);
    const core = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), accentMat), false);
    core.position.set(0, 0, 1.08);
    const coilRing = reg(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.028, 8, 16), accentMat));
    coilRing.position.set(0, 0, 0.78);
    floatingAccents.push(coilRing);
    weaponGroup.add(handle, headBlock, core, coilRing);

    const towerGeo = new THREE.ExtrudeGeometry(makeTowerShieldShape(), {
      depth: 0.08,
      bevelEnabled: true,
      bevelSize: 0.022,
      bevelThickness: 0.022,
      bevelSegments: 2,
    });
    const shieldPlate = reg(new THREE.Mesh(towerGeo, metalMat));
    shieldPlate.position.set(-0.14, -0.18, 0.22);
    shieldPlate.rotation.y = -0.35;
    const shieldRune = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), accentMat), false);
    shieldRune.position.set(-0.18, -0.14, 0.32);
    leftForearm.add(shieldPlate, shieldRune);
  } else if (heroId === 'sylva') {
    // Ornate Glacial Scepter with Rotating Multi-Facet Ice Prism
    const shaft = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 1.54, 8), metalMat));
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.36;
    const prism = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), accentMat));
    prism.scale.set(0.78, 0.78, 1.6);
    prism.position.z = 1.22;
    const frostGuard = reg(new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.026, 6, 14), accentMat));
    frostGuard.position.z = 0.94;
    floatingAccents.push(frostGuard);
    weaponGroup.add(shaft, prism, frostGuard);
  } else if (heroId === 'drako') {
    // Colossal Molten-Core Dragonblade
    const grip = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.42, 8), leatherMat));
    grip.rotation.x = Math.PI / 2;
    grip.position.z = -0.04;
    const crossguard = reg(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.12), goldTrimMat));
    crossguard.position.z = 0.18;
    const bladeGeo = new THREE.ExtrudeGeometry(makeGreatswordShape(), {
      depth: 0.055,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 1,
    });
    const blade = reg(new THREE.Mesh(bladeGeo, metalMat));
    blade.rotation.x = Math.PI / 2;
    blade.position.set(0, 0.028, 0.22);
    const emberCore = reg(new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.082, 0.92), accentMat), false);
    emberCore.position.set(0, 0, 0.72);
    weaponGroup.add(grip, crossguard, blade, emberCore);
  } else if (heroId === 'zephyr') {
    // Forged Zigzag Storm Spear + Offhand Thunder Orb!
    const boltGeo = new THREE.ExtrudeGeometry(makeLightningSpearShape(), {
      depth: 0.055,
      bevelEnabled: true,
      bevelSize: 0.014,
      bevelThickness: 0.014,
      bevelSegments: 2,
    });
    boltGeo.center();
    const boltSpear = reg(new THREE.Mesh(boltGeo, accentMat));
    boltSpear.rotation.x = Math.PI / 2;
    boltSpear.position.set(0, 0, 0.56);
    const boltRing = reg(new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.022, 6, 16), goldTrimMat));
    boltRing.position.set(0, 0, 0.28);
    floatingAccents.push(boltRing);
    weaponGroup.add(boltSpear, boltRing);

    const lOrb = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), accentMat), false);
    lOrb.position.set(0, -0.30, 0.30);
    const lRing = reg(new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.02, 6, 14), goldTrimMat));
    lRing.position.set(0, -0.30, 0.30);
    floatingAccents.push(lRing);
    leftForearm.add(lOrb, lRing);
  } else if (heroId === 'vespera') {
    // Gothic Blood-Sorceress Scepter + Levitating Glowing Crimson Blood-Crystal over Left Palm (Center-Right in Reference!)
    const staffShaft = reg(
      new THREE.Mesh(
        makeCurvedTube(
          [
            new THREE.Vector3(0, 0, -0.35),
            new THREE.Vector3(0.035, 0.02, 0.3),
            new THREE.Vector3(-0.045, 0.05, 0.85),
            new THREE.Vector3(0.05, 0.13, 1.18),
          ],
          0.032,
        ),
        metalMat,
      ),
    );
    const fangL = reg(new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.36, 5), crimsonPipingMat));
    fangL.position.set(-0.15, 0.09, 1.22);
    fangL.rotation.set(Math.PI / 2, 0, 0.52);
    const fangR = reg(new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.36, 5), crimsonPipingMat));
    fangR.position.set(0.15, 0.09, 1.22);
    fangR.rotation.set(Math.PI / 2, 0, -0.52);
    const venomCore = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), accentMat), false);
    venomCore.scale.set(0.75, 1.4, 0.75);
    venomCore.position.set(0, 0.09, 1.18);
    weaponGroup.add(staffShaft, fangL, fangR, venomCore);

    // Signature Levitating Faceted Crimson Blood-Crystal hovering above her left hand!
    const bloodCrystalGroup = new THREE.Group();
    bloodCrystalGroup.position.set(0, -0.20, 0.28);
    const rubyCrystalMat = new THREE.MeshPhysicalMaterial({
      color: 0xe11d48,
      emissive: 0xdc2626,
      emissiveIntensity: 1.55,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
    });
    const mainShard = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.125, 0), rubyCrystalMat), false);
    mainShard.scale.set(0.65, 1.85, 0.65);
    const microShard1 = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), rubyCrystalMat), false);
    microShard1.position.set(0.12, 0.08, 0.04);
    const microShard2 = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), rubyCrystalMat), false);
    microShard2.position.set(-0.11, -0.04, -0.05);
    bloodCrystalGroup.add(mainShard, microShard1, microShard2);
    floatingAccents.push(bloodCrystalGroup);
    leftForearm.add(bloodCrystalGroup);
  } else if (heroId === 'valen') {
    // Gilded Gothic Cathedral War-Hammer + Radiant Tower Shield
    const handle = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.042, 1.44, 8), leatherMat));
    handle.rotation.x = Math.PI / 2;
    handle.position.z = 0.42;
    const head = reg(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.38, 0.40), goldTrimMat));
    head.position.set(0, 0, 1.00);
    const sunCore = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), accentMat), false);
    sunCore.position.set(0, 0, 1.00);
    const spikeTop = reg(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 4), metalMat));
    spikeTop.rotation.x = Math.PI / 2;
    spikeTop.position.set(0, 0, 1.34);
    weaponGroup.add(handle, head, sunCore, spikeTop);

    const shieldGeo = new THREE.ExtrudeGeometry(makeTowerShieldShape(), {
      depth: 0.075,
      bevelEnabled: true,
      bevelSize: 0.022,
      bevelThickness: 0.022,
      bevelSegments: 2,
    });
    const shield = reg(new THREE.Mesh(shieldGeo, goldTrimMat));
    shield.position.set(-0.14, -0.18, 0.24);
    shield.rotation.y = -0.35;
    const shieldCross = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), accentMat), false);
    shieldCross.position.set(-0.18, -0.13, 0.34);
    leftForearm.add(shield, shieldCross);
  } else if (heroId === 'anubis') {
    // Sacred Golden Ankh Pharaoh Scepter + Offhand Sand-Hourglass Relic
    const shaft = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 1.54, 8), goldTrimMat));
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.38;
    const ankhBar = reg(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.072, 0.072), goldTrimMat));
    ankhBar.position.set(0, 0, 0.98);
    const ankhLoop = reg(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.036, 8, 18), accentMat));
    ankhLoop.rotation.x = Math.PI / 2;
    ankhLoop.position.set(0, 0, 1.20);
    const ankhGem = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), accentMat), false);
    ankhGem.position.set(0, 0, 0.98);
    weaponGroup.add(shaft, ankhBar, ankhLoop, ankhGem);

    const relicTop = reg(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.20, 4), accentMat));
    relicTop.position.set(0, -0.22, 0.30);
    relicTop.rotation.x = Math.PI;
    const relicBot = reg(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.20, 4), goldTrimMat));
    relicBot.position.set(0, -0.38, 0.30);
    leftForearm.add(relicTop, relicBot);
  } else if (heroId === 'kurogane') {
    // Masterwork Long Curved Odachi Katana (Right) + Wakizashi Blade (Left)
    const odachiGeo = new THREE.ExtrudeGeometry(makeKatanaBladeShape(), {
      depth: 0.032,
      bevelEnabled: true,
      bevelSize: 0.009,
      bevelThickness: 0.009,
      bevelSegments: 1,
    });
    const tsuka = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.03, 0.40, 8), leatherMat));
    tsuka.rotation.x = Math.PI / 2;
    tsuka.position.z = -0.14;
    const tsuba = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.034, 12), goldTrimMat));
    tsuba.rotation.x = Math.PI / 2;
    tsuba.position.z = 0.08;
    const odachiBlade = reg(new THREE.Mesh(odachiGeo, metalMat));
    odachiBlade.scale.set(1.05, 1.40, 1);
    odachiBlade.rotation.x = Math.PI / 2;
    odachiBlade.position.set(-0.016, 0, 0.08);
    const crimsonEdge = reg(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.036, 1.22), accentMat), false);
    crimsonEdge.position.set(0, 0.036, 0.70);
    weaponGroup.add(tsuka, tsuba, odachiBlade, crimsonEdge);

    const wakiBlade = reg(new THREE.Mesh(odachiGeo, metalMat));
    wakiBlade.scale.set(0.82, 0.76, 0.82);
    wakiBlade.rotation.x = Math.PI / 2;
    wakiBlade.position.set(-0.012, -0.30, 0.20);
    const wakiTsuba = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.028, 10), goldTrimMat));
    wakiTsuba.rotation.x = Math.PI / 2;
    wakiTsuba.position.set(0, -0.30, 0.20);
    leftForearm.add(wakiBlade, wakiTsuba);
  } else if (heroId === 'aurelia') {
    // Ornate Celestial Solar Halberd + Offhand Radiant Seraphim Aegis Orb
    const shaft = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.030, 1.84, 10), goldTrimMat));
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.42;
    const spearTip = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), accentMat));
    spearTip.scale.set(0.60, 0.60, 2.15);
    spearTip.position.z = 1.40;
    const sunCollar = reg(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 8, 18), goldTrimMat));
    sunCollar.position.z = 1.10;
    for (const s of [-1, 1]) {
      const wingBlade = reg(new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.42, 4), goldTrimMat));
      wingBlade.position.set(s * 0.18, 0, 1.14);
      wingBlade.rotation.set(Math.PI / 2, 0, -s * 0.48);
      weaponGroup.add(wingBlade);
    }
    floatingAccents.push(sunCollar);
    weaponGroup.add(shaft, spearTip, sunCollar);

    const aegisOrb = reg(new THREE.Mesh(new THREE.IcosahedronGeometry(0.135, 1), accentMat), false);
    aegisOrb.position.set(0, -0.30, 0.30);
    const aegisRing = reg(new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.018, 6, 16), goldTrimMat), false);
    aegisRing.position.set(0, -0.30, 0.30);
    floatingAccents.push(aegisRing);
    leftForearm.add(aegisOrb, aegisRing);
  } else if (heroId === 'mordekai') {
    // Etched Dark-Steel Vampiric Gothic Greatsword (Center Character in Reference!) + Offhand Soul-Harvest Lantern
    const grip = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.030, 0.44, 10), leatherMat));
    grip.rotation.x = Math.PI / 2;
    grip.position.z = -0.06;
    // Ornate Winged Gothic Crossguard with Crimson Ruby Center Jewel
    const crossBar = reg(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.055, 0.075), goldTrimMat));
    crossBar.position.set(0, 0, 0.16);
    for (const s of [-1, 1]) {
      const guardFin = reg(new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.18, 4), metalMat));
      guardFin.position.set(s * 0.30, 0, 0.21);
      guardFin.rotation.z = -s * Math.PI / 2;
      guardFin.rotation.y = s * 0.35;
      weaponGroup.add(guardFin);
    }
    const rubyCrossGem = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), crimsonPipingMat), false);
    rubyCrossGem.scale.set(0.9, 1.25, 0.65);
    rubyCrossGem.position.set(0, 0, 0.175);
    // Long Etched Dark-Steel Vampiric Blade with Serrated Spine Teeth
    const bladeGeo = new THREE.ExtrudeGeometry(makeGreatswordShape(), {
      depth: 0.042,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.012,
      bevelSegments: 2,
    });
    const swordBlade = reg(new THREE.Mesh(bladeGeo, metalMat));
    swordBlade.scale.set(0.86, 1.24, 1);
    swordBlade.rotation.x = Math.PI / 2;
    swordBlade.position.set(0, 0.022, 0.20);
    const fullerGroove = reg(new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.052, 0.96), crimsonPipingMat), false);
    fullerGroove.position.set(0, 0, 0.72);
    weaponGroup.add(grip, crossBar, rubyCrossGem, swordBlade, fullerGroove);

    // Offhand Gothic Soul-Harvest Lantern Cage
    const lanternCage = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.26, 6, 1, true), metalMat));
    lanternCage.position.set(0, -0.40, 0.26);
    const lanternSoul = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.092, 0), crimsonPipingMat), false);
    lanternSoul.position.set(0, -0.40, 0.26);
    leftForearm.add(lanternCage, lanternSoul);
  } else if (heroId === 'ignis') {
    // Massive Forged Runic Magma Siege Cannon (Right) + Heavy Obsidian Forge Buckler (Left)
    const cannonBody = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 1.14, 8), metalMat));
    cannonBody.rotation.x = Math.PI / 2;
    cannonBody.position.set(0, 0, 0.54);
    const muzzleFlange = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.20, 0.18, 8), goldTrimMat));
    muzzleFlange.rotation.x = Math.PI / 2;
    muzzleFlange.position.set(0, 0, 1.10);
    const magmaBore = reg(new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 8), accentMat), false);
    magmaBore.position.set(0, 0, 1.16);
    const pressureRing = reg(new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.034, 8, 16), goldTrimMat));
    pressureRing.position.set(0, 0, 0.62);
    floatingAccents.push(pressureRing);
    weaponGroup.add(cannonBody, muzzleFlange, magmaBore, pressureRing);

    const buckler = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 8), metalMat));
    buckler.rotation.z = Math.PI / 2;
    buckler.position.set(-0.14, -0.22, 0.22);
    const bucklerCore = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.125, 0), accentMat), false);
    bucklerCore.position.set(-0.20, -0.22, 0.22);
    leftForearm.add(buckler, bucklerCore);
  } else if (heroId === 'celestia') {
    // Planetary Astral Scepter (Right) + Hovering Starlight Prism Constellation (Left)
    const shaft = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 1.64, 10), goldTrimMat));
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.40;
    const gimbalOuter = reg(new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.02, 8, 22), goldTrimMat));
    gimbalOuter.position.z = 1.24;
    const gimbalInner = reg(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.015, 6, 18), accentMat));
    gimbalInner.position.z = 1.24;
    gimbalInner.rotation.x = Math.PI / 2;
    const miniSun = reg(new THREE.Mesh(new THREE.IcosahedronGeometry(0.115, 1), accentMat), false);
    miniSun.position.z = 1.24;
    floatingAccents.push(gimbalOuter);
    weaponGroup.add(shaft, gimbalOuter, gimbalInner, miniSun);

    const starPrism = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.135, 0), accentMat), false);
    starPrism.position.set(0, -0.30, 0.30);
    const starHalo = reg(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.016, 6, 16), goldTrimMat), false);
    starHalo.position.set(0, -0.30, 0.30);
    floatingAccents.push(starHalo);
    leftForearm.add(starPrism, starHalo);
  }

  // --- CUSTOMIZABLE AURA RING & ORBITING CRYSTALS ---
  const auraGroup = new THREE.Group();
  auraGroup.position.y = 0.14;
  root.add(auraGroup);
  if (auraId !== 'aura_none') {
    const auraMat = new THREE.MeshBasicMaterial({
      color: aura.color,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.78, 1.0, 32), auraMat);
    ring.rotation.x = -Math.PI / 2;
    auraGroup.add(ring);

    const shardMat = new THREE.MeshStandardMaterial({
      color: aura.color,
      emissive: aura.color,
      emissiveIntensity: 0.55,
      roughness: 0.32,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), shardMat);
      shard.position.set(Math.cos(a) * 1.0, 0.22 + (i % 2) * 0.16, Math.sin(a) * 1.0);
      auraGroup.add(shard);
    }
  }

  // --- HERO-SPECIFIC SIGNATURE 3D POWER CREST / ELEMENTAL VISUALS ---
  const sigPowerColor =
    heroId === 'kael'
      ? 0x2dd4bf
      : heroId === 'bram'
        ? 0x22c55e
        : heroId === 'lyra'
          ? 0xe11d48
          : heroId === 'nyx'
            ? 0xa855f7
            : heroId === 'thorne'
              ? 0x38bdf8
              : heroId === 'sylva'
                ? 0x67e8f9
                : heroId === 'drako'
                  ? 0xef4444
                  : heroId === 'zephyr'
                    ? 0x22d3ee
                    : heroId === 'vespera'
                      ? 0xe11d48
                      : heroId === 'valen'
                        ? 0xfacc15
                        : heroId === 'kurogane'
                          ? 0xe11d48
                          : heroId === 'aurelia'
                            ? 0xfde047
                            : heroId === 'mordekai'
                              ? 0xdc2626
                              : heroId === 'ignis'
                                ? 0xff6b2b
                                : heroId === 'celestia'
                                  ? 0x818cf8
                                  : 0xf59e0b;
  const sigGlowMat = new THREE.MeshPhysicalMaterial({
    color: sigPowerColor,
    emissive: sigPowerColor,
    emissiveIntensity: 0.62,
    roughness: 0.26,
    metalness: 0.16,
    clearcoat: 0.35,
    transparent: true,
    opacity: 0.85,
  });
  const sigRingMat = new THREE.MeshBasicMaterial({
    color: sigPowerColor,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const sigGroup = new THREE.Group();
  sigGroup.position.set(0, (1.18 + legLift) * scaleFactor, 0);
  if (heroId === 'kael') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.016, 6, 28), sigRingMat);
    ring.rotation.x = Math.PI / 2 - 0.16;
    sigGroup.add(ring);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const dart = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.24, 4), sigGlowMat);
      dart.position.set(Math.cos(a) * 0.86, Math.sin(a) * 0.14, Math.sin(a) * 0.86);
      dart.rotation.z = -Math.PI / 2;
      dart.rotation.y = -a;
      sigGroup.add(dart);
    }
  } else if (heroId === 'bram' || heroId === 'drako') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.02, 6, 26), sigRingMat);
    ring.rotation.x = Math.PI / 2 + 0.2;
    sigGroup.add(ring);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), sigGlowMat);
      ember.scale.set(0.75, 1.5, 0.75);
      ember.position.set(Math.cos(a) * 0.92, (i % 2) * 0.18 - 0.05, Math.sin(a) * 0.92);
      sigGroup.add(ember);
    }
  } else if (heroId === 'lyra') {
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.015, 6, 28), sigRingMat);
    r1.rotation.set(Math.PI / 2.4, 0.3, 0);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.015, 6, 28), sigRingMat);
    r2.rotation.set(Math.PI / 2.4, -0.3, Math.PI / 2);
    const orb1 = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), sigGlowMat);
    orb1.position.set(0.88, 0.16, 0);
    const frostOrbMat = sigGlowMat.clone();
    frostOrbMat.color.setHex(0x38bdf8);
    frostOrbMat.emissive.setHex(0x38bdf8);
    const orb2 = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), frostOrbMat);
    orb2.position.set(-0.88, -0.1, 0);
    sigGroup.add(r1, r2, orb1, orb2);
  } else if (heroId === 'nyx') {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), sigGlowMat);
      star.scale.set(1.5, 0.25, 1.5);
      star.position.set(Math.cos(a) * 0.85, 0.05, Math.sin(a) * 0.85);
      sigGroup.add(star);
    }
  } else if (heroId === 'thorne') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.30, 0.05), sigGlowMat);
      plate.position.set(Math.cos(a) * 1.02, 0, Math.sin(a) * 1.02);
      plate.lookAt(0, 0, 0);
      sigGroup.add(plate);
    }
  } else if (heroId === 'sylva') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.018, 6, 24), sigRingMat);
    ring.rotation.x = Math.PI / 2;
    sigGroup.add(ring);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.28, 4), sigGlowMat);
      icicle.position.set(Math.cos(a) * 0.88, 0.14, Math.sin(a) * 0.88);
      icicle.rotation.x = Math.PI;
      sigGroup.add(icicle);
    }
  } else if (heroId === 'zephyr') {
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.016, 6, 26), sigRingMat);
      ring.rotation.set(Math.PI / 2 + (i === 0 ? 0.35 : -0.35), i * 1.1, 0);
      sigGroup.add(ring);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), sigGlowMat);
      bolt.scale.set(0.5, 1.8, 0.5);
      bolt.position.set(Math.cos(a) * 0.92, 0.1, Math.sin(a) * 0.92);
      sigGroup.add(bolt);
    }
  } else if (heroId === 'vespera') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.016, 6, 24), sigRingMat);
    ring.rotation.x = Math.PI / 2 - 0.14;
    sigGroup.add(ring);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const spore = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), sigGlowMat);
      spore.scale.set(0.7, 1.45, 0.7);
      spore.position.set(Math.cos(a) * 0.86, Math.sin(a * 2) * 0.16, Math.sin(a) * 0.86);
      sigGroup.add(spore);
    }
  } else if (heroId === 'valen') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.02, 6, 30), sigRingMat);
    halo.rotation.x = Math.PI / 2;
    sigGroup.add(halo);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), sigGlowMat);
      prism.scale.set(0.65, 1.7, 0.65);
      prism.position.set(Math.cos(a) * 0.94, 0.16, Math.sin(a) * 0.94);
      sigGroup.add(prism);
    }
  } else if (heroId === 'kurogane') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.90, 0.016, 6, 30), sigRingMat);
    ring.rotation.x = Math.PI / 2 - 0.24;
    sigGroup.add(ring);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.28, 3), sigGlowMat);
      petal.scale.set(0.45, 1.2, 1.1);
      petal.position.set(Math.cos(a) * 0.90, Math.sin(a) * 0.2, Math.sin(a) * 0.90);
      petal.rotation.set(0, -a, Math.PI / 2);
      sigGroup.add(petal);
    }
  } else if (heroId === 'aurelia') {
    for (const tilt of [0.22, -0.22]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.018, 6, 30), sigRingMat);
      ring.rotation.set(Math.PI / 2 + tilt, tilt, 0);
      sigGroup.add(ring);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), sigGlowMat);
      f.scale.set(0.42, 1.85, 0.28);
      f.position.set(Math.cos(a) * 0.96, 0.18, Math.sin(a) * 0.96);
      sigGroup.add(f);
    }
  } else if (heroId === 'mordekai') {
    const rift = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.018, 6, 26), sigRingMat);
    rift.rotation.x = Math.PI / 2 + 0.18;
    sigGroup.add(rift);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const wisp = new THREE.Mesh(new THREE.OctahedronGeometry(0.078, 0), sigGlowMat);
      wisp.scale.set(0.72, 1.55, 0.72);
      wisp.position.set(Math.cos(a) * 0.92, Math.sin(a * 2) * 0.18, Math.sin(a) * 0.92);
      sigGroup.add(wisp);
    }
  } else if (heroId === 'ignis') {
    const forgeRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.024, 6, 24), sigRingMat);
    forgeRing.rotation.x = Math.PI / 2;
    sigGroup.add(forgeRing);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const slag = new THREE.Mesh(new THREE.DodecahedronGeometry(0.092, 0), sigGlowMat);
      slag.position.set(Math.cos(a) * 1.02, (i % 2) * 0.14, Math.sin(a) * 1.02);
      sigGroup.add(slag);
    }
  } else if (heroId === 'celestia') {
    const ecliptic = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.016, 6, 32), sigRingMat);
    ecliptic.rotation.set(Math.PI / 2 - 0.28, 0.24, 0);
    sigGroup.add(ecliptic);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), sigGlowMat);
      star.position.set(Math.cos(a) * 0.96, Math.sin(a) * 0.26, Math.sin(a) * 0.96);
      sigGroup.add(star);
    }
  } else {
    const disc = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.022, 6, 28), sigRingMat);
    disc.rotation.x = Math.PI / 2 + 0.18;
    sigGroup.add(disc);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const scarab = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), sigGlowMat);
      scarab.position.set(Math.cos(a) * 0.92, (i % 2) * 0.2, Math.sin(a) * 0.92);
      sigGroup.add(scarab);
    }
  }
  root.add(sigGroup);
  floatingAccents.push(sigGroup);

  // --- GOLDEN LEADER CROWN ---
  const crownGroup = new THREE.Group();
  crownGroup.position.y = (2.36 + legLift) * scaleFactor;
  crownGroup.visible = false;
  const crownMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4a438,
    emissive: 0xb45309,
    emissiveIntensity: 0.25,
    roughness: 0.32,
    metalness: 0.88,
    clearcoat: 0.1,
  });
  const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.15, 10), crownMat);
  crownGroup.add(crownBand);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.17, 4), crownMat);
    spike.position.set(Math.cos(a) * 0.18, 0.14, Math.sin(a) * 0.18);
    crownGroup.add(spike);
  }
  root.add(crownGroup);

  // --- ENERGY SHIELD BUBBLE ---
  const shieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.26 * scaleFactor, 2),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      wireframe: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  shieldMesh.position.y = (1.14 + legLift) * scaleFactor;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  // --- AWAKENED LV.10 RADIANT CELESTIAL HALO ---
  if (awakened) {
    const awakeGroup = new THREE.Group();
    awakeGroup.position.set(0, (2.22 + legLift) * scaleFactor, -0.14);
    const haloMat = new THREE.MeshPhysicalMaterial({
      color: 0xeab308,
      emissive: 0xd97706,
      emissiveIntensity: 0.78,
      roughness: 0.26,
      metalness: 0.88,
      clearcoat: 0.3,
    });
    const outerHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.38 * scaleFactor, 0.03 * scaleFactor, 10, 28),
      haloMat,
    );
    outerHalo.rotation.x = Math.PI * 0.42;
    awakeGroup.add(outerHalo);

    const innerHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.24 * scaleFactor, 0.018 * scaleFactor, 8, 22),
      new THREE.MeshBasicMaterial({
        color: 0xfde68a,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    innerHalo.rotation.x = Math.PI * 0.42;
    awakeGroup.add(innerHalo);

    const shardGeo = new THREE.OctahedronGeometry(0.072 * scaleFactor, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const shard = new THREE.Mesh(shardGeo, haloMat);
      shard.position.set(
        Math.cos(a) * 0.50 * scaleFactor,
        Math.sin(a) * 0.13 * scaleFactor,
        Math.sin(a) * 0.50 * scaleFactor,
      );
      awakeGroup.add(shard);
    }
    root.add(awakeGroup);
    floatingAccents.push(awakeGroup);
  }

  // --- GOTHIC CHEST MEDALLION / ALCHEMICAL REACTOR CORE (CLEANLY INTEGRATED INTO COAT / CORSET / HARNESS) ---
  const coreZ = chestD * 0.52 + (isBeastTitan ? 0.04 : 0.018);
  const coreY = isBeastTitan ? 0.40 : 0.56;
  const coreScale = isBeastTitan ? 1.15 : 0.68;
  const coreBezel = reg(
    new THREE.Mesh(new THREE.TorusGeometry(0.068 * coreScale, 0.014 * coreScale, 8, 16), goldTrimMat),
  );
  coreBezel.position.set(0, coreY, coreZ);
  torsoGroup.add(coreBezel);

  const chestCoreMat = new THREE.MeshPhysicalMaterial({
    color: sigPowerColor,
    emissive: sigPowerColor,
    emissiveIntensity: isBeastTitan ? 1.15 : 0.72,
    roughness: 0.1,
    metalness: 0.14,
    clearcoat: 0.95,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.25,
  });
  const chestCoreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.056 * coreScale, 0), chestCoreMat);
  chestCoreMesh.scale.set(0.95, 1.25, 0.65);
  chestCoreMesh.position.set(0, coreY, coreZ + 0.015);
  torsoGroup.add(chestCoreMesh);

  // Masterwork Forged Pommel Cap & Hilt Guard Collar on Weapon Grip
  if (heroId !== 'kael') {
    const pommelCap = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.046, 0), goldTrimMat), false);
    pommelCap.position.set(0, 0, -0.26);
    const hiltCollar = reg(new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.013, 6, 12), goldTrimMat), false);
    hiltCollar.position.set(0, 0, 0.04);
    weaponGroup.add(pommelCap, hiltCollar);
  }

  // --- DYNAMIC HARMONIC WEAPON ENERGY AURA (IGNITES WITH CHRONO-RESONANCE TIER) ---
  const weaponAuraMat = new THREE.MeshBasicMaterial({
    color: sigPowerColor,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const weaponAuraMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.14, 1.38, 10, 1, true),
    weaponAuraMat,
  );
  weaponAuraMesh.rotation.x = Math.PI / 2;
  weaponAuraMesh.position.set(0, 0, 0.78);
  weaponAuraMesh.visible = false;
  weaponGroup.add(weaponAuraMesh);

  // --- CHRONO-RESONANCE GROUND HALO (ROTATING CLOCKWORK RUNE RING) ---
  const resonanceRingGroup = new THREE.Group();
  resonanceRingGroup.position.y = 0.09;
  resonanceRingGroup.visible = false;
  const chronoRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const chronoOuter = new THREE.Mesh(new THREE.RingGeometry(1.06, 1.2, 36), chronoRingMat);
  chronoOuter.rotation.x = -Math.PI / 2;
  resonanceRingGroup.add(chronoOuter);

  const chronoInnerMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const chronoTicks = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(i % 3 === 0 ? 0.065 : 0.035, 0.02, i % 3 === 0 ? 0.24 : 0.14),
      chronoInnerMat,
    );
    tick.position.set(Math.cos(a) * 1.12, 0.02, Math.sin(a) * 1.12);
    tick.rotation.y = -a + Math.PI / 2;
    chronoTicks.add(tick);
  }
  resonanceRingGroup.add(chronoTicks);
  resonanceRingGroup.userData = { outerMat: chronoRingMat, innerMat: chronoInnerMat, ticks: chronoTicks };
  root.add(resonanceRingGroup);

  return {
    root,
    bodyGroup,
    torsoGroup,
    headGroup,
    leftShoulder,
    rightShoulder,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    leftLeg,
    rightLeg,
    leftShin,
    rightShin,
    weaponGroup,
    auraGroup,
    crownGroup,
    shieldMesh,
    capeOrTrail,
    leftWing,
    rightWing,
    tail,
    familiar,
    isFloating,
    floatingAccents,
    flashMeshes,
    chestCoreMesh,
    weaponAuraMesh,
    resonanceRingGroup,
  };
}

/**
 * Builds a translucent holographic 3D Spectral Echo Clone of the player's hero
 * for the Ruptură de Timp [C] Chrono-Overdrive mechanic.
 */
export function buildSpectralEchoModel(heroId: HeroId, accentHex: string): THREE.Group {
  const group = new THREE.Group();
  const baseCol = new THREE.Color(accentHex);
  const holoCol = baseCol.clone().lerp(new THREE.Color(0x38bdf8), 0.45);

  const holoMat = new THREE.MeshBasicMaterial({
    color: holoCol,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.34,
    wireframe: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Ground energy vortex disc
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.62, 24),
    new THREE.MeshBasicMaterial({
      color: holoCol,
      transparent: true,
      opacity: 0.46,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.08;
  group.add(baseRing);

  // Sculpted spectral torso + faceted energy shell
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.19, 0.78, 8), holoMat);
  torso.position.y = 1.02;
  const torsoWire = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.21, 0.8, 8), wireMat);
  torsoWire.position.y = 1.02;
  group.add(torso, torsoWire);

  // Flowing spectral lower trail
  const lower = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.64, 8), holoMat);
  lower.rotation.x = Math.PI;
  lower.position.y = 0.42;
  group.add(lower);

  // Head + radiant visor crown
  const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), holoMat);
  head.position.y = 1.62;
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 16), wireMat);
  crown.rotation.x = Math.PI / 2 - 0.18;
  crown.position.y = 1.82;
  group.add(head, crown);

  // Hero-silhouette shoulder pauldrons or wings
  const hasWings = heroId === 'aurelia' || heroId === 'drako' || heroId === 'celestia' || heroId === 'zephyr';
  for (const s of [-1, 1]) {
    if (hasWings) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.92, 4), holoMat);
      wing.position.set(s * 0.48, 1.32, -0.22);
      wing.rotation.z = -s * 0.95;
      wing.rotation.x = -0.25;
      group.add(wing);
    } else {
      const pauldron = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), holoMat);
      pauldron.position.set(s * 0.36, 1.34, 0);
      group.add(pauldron);
    }
  }

  // Articulated spectral weapon arm that swings during attacks
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.38, 1.24, 0.14);
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.1, 1.15, 4), holoMat);
  blade.rotation.x = Math.PI / 2;
  blade.position.z = 0.62;
  const bladeEdge = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.18, 4), wireMat);
  bladeEdge.rotation.x = Math.PI / 2;
  bladeEdge.position.z = 0.62;
  weaponPivot.add(blade, bladeEdge);
  group.add(weaponPivot);

  group.userData = { weaponPivot, baseRing, swingPhase: 0 };
  return group;
}

export type { MonsterArchetype };

export interface MonsterRig {
  root: THREE.Group;
  body: THREE.Group;
  flashMeshes: THREE.Mesh[];
  floatingParts: THREE.Object3D[];
  leftLimb?: THREE.Object3D;
  rightLimb?: THREE.Object3D;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  jawOrHead?: THREE.Object3D;
  shieldDome?: THREE.Mesh;
  shieldMat?: THREE.MeshPhysicalMaterial;
}

export function buildMonsterModel(
  type: MonsterArchetype,
  shadowTex: THREE.Texture,
  arenaId: ArenaId = 'sanctuary',
  armorTex?: ArmorTextureSet,
  stoneTex?: StoneTextureSet,
): MonsterRig {
  const biome = getBiomeRoster(arenaId);
  const pal = biome.palette;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const flashMeshes: THREE.Mesh[] = [];
  const floatingParts: THREE.Object3D[] = [];
  let leftLimb: THREE.Object3D | undefined;
  let rightLimb: THREE.Object3D | undefined;
  let leftWing: THREE.Object3D | undefined;
  let rightWing: THREE.Object3D | undefined;
  let jawOrHead: THREE.Object3D | undefined;

  const reg = (m: THREE.Mesh) => {
    m.castShadow = true;
    m.receiveShadow = true;
    flashMeshes.push(m);
    return m;
  };

  if (type === 'goblin') {
    // Biome-Adapted Goblin / Imp / Satyr / Ghoul Marauder (AAA Organic Hide + Leather + Forged Iron)
    root.add(createContactShadowMesh(shadowTex, 0.72));
    const skinMat = new THREE.MeshPhysicalMaterial({
      color: pal.primary,
      map: armorTex?.monsterHideMap ?? armorTex?.skinMap ?? null,
      normalMap: armorTex?.monsterHideNormalMap ?? armorTex?.skinNormalMap ?? null,
      normalScale: new THREE.Vector2(1.28, 1.28),
      roughness: 0.82,
      metalness: 0.03,
      sheen: 0.14,
      sheenRoughness: 0.85,
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: pal.secondary,
      map: armorTex?.leatherMap ?? null,
      normalMap: armorTex?.leatherNormalMap ?? null,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.88,
      metalness: 0.04,
    });
    const ironMat = new THREE.MeshPhysicalMaterial({
      color: pal.metal,
      map: armorTex?.armorMap ?? null,
      normalMap: armorTex?.normalMap ?? null,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: armorTex?.roughnessMap ?? null,
      roughness: 0.48,
      metalness: 0.82,
      clearcoat: 0.06,
    });
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xd6c9b2,
      map: armorTex?.boneMap ?? null,
      normalMap: armorTex?.boneNormalMap ?? null,
      normalScale: new THREE.Vector2(0.92, 0.92),
      roughness: 0.72,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: pal.accent,
      emissive: pal.emissive,
      emissiveIntensity: 0.65,
    });

    // Legs
    const legGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.28, 7);
    const lLeg = reg(new THREE.Mesh(legGeo, skinMat));
    lLeg.position.set(-0.12, 0.16, 0);
    const rLeg = reg(new THREE.Mesh(legGeo, skinMat));
    rLeg.position.set(0.12, 0.16, 0);

    // Armored Torso + Belt
    const torso = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.21, 0.5, 8), leatherMat));
    torso.position.y = 0.5;
    const belt = reg(new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.04, 6, 12), ironMat));
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.34;
    const pauldron = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), boneMat));
    pauldron.position.set(-0.3, 0.7, 0);
    const pSpike = reg(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 5), ironMat));
    pSpike.position.set(-0.38, 0.82, 0);
    pSpike.rotation.z = 0.6;

    // Expressive Head with Long Pointed Ears, Nose & Tusks
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 0.92, 0.04);
    const head = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 1), skinMat));
    head.scale.set(1.06, 0.94, 1.0);
    const nose = reg(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 5), skinMat));
    nose.rotation.x = Math.PI / 2 + 0.2;
    nose.position.set(0, -0.02, 0.26);
    const earGeo = new THREE.ConeGeometry(0.08, 0.34, 5);
    const lEar = reg(new THREE.Mesh(earGeo, skinMat));
    lEar.position.set(-0.28, 0.04, -0.02);
    lEar.rotation.z = 1.25;
    const rEar = reg(new THREE.Mesh(earGeo, skinMat));
    rEar.position.set(0.28, 0.04, -0.02);
    rEar.rotation.z = -1.25;
    const tuskGeo = new THREE.ConeGeometry(0.028, 0.12, 4);
    const lTusk = reg(new THREE.Mesh(tuskGeo, boneMat));
    lTusk.position.set(-0.08, -0.1, 0.22);
    lTusk.rotation.x = 0.3;
    const rTusk = reg(new THREE.Mesh(tuskGeo, boneMat));
    rTusk.position.set(0.08, -0.1, 0.22);
    rTusk.rotation.x = 0.3;
    const eyeL = reg(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.05, 0.04), eyeMat));
    eyeL.position.set(-0.09, 0.04, 0.23);
    eyeL.rotation.z = -0.2;
    const eyeR = reg(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.05, 0.04), eyeMat));
    eyeR.position.set(0.09, 0.04, 0.23);
    eyeR.rotation.z = 0.2;
    headGrp.add(head, nose, lEar, rEar, lTusk, rTusk, eyeL, eyeR);
    jawOrHead = headGrp;

    // Articulated Left Buckler Arm + Right Spiked Club Arm
    const lArm = new THREE.Group();
    lArm.position.set(-0.32, 0.66, 0.02);
    const lArmMesh = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.32, 6), skinMat));
    lArmMesh.position.y = -0.14;
    const buckler = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 7), leatherMat));
    buckler.rotation.x = Math.PI / 2;
    buckler.position.set(-0.04, -0.22, 0.14);
    lArm.add(lArmMesh, buckler);

    const rArm = new THREE.Group();
    rArm.position.set(0.32, 0.66, 0.02);
    const rArmMesh = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.32, 6), skinMat));
    rArmMesh.position.y = -0.14;
    const club = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.045, 0.68, 7), leatherMat));
    club.position.set(0.04, -0.14, 0.24);
    club.rotation.x = 0.95;
    const clubBand = reg(new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 5, 10), ironMat));
    clubBand.position.set(0.04, -0.02, 0.42);
    const spike1 = reg(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 4), ironMat));
    spike1.position.set(0.04, 0.06, 0.5);
    rArm.add(rArmMesh, club, clubBand, spike1);

    leftLimb = lArm;
    rightLimb = rArm;
    body.add(lLeg, rLeg, torso, belt, pauldron, pSpike, headGrp, lArm, rArm);
  } else if (type === 'wolf') {
    // Biome-Adapted Dire Beast with Layered Fur PBR + Velvet Sheen
    root.add(createContactShadowMesh(shadowTex, 0.92));
    const furMat = new THREE.MeshPhysicalMaterial({
      color: pal.primary,
      map: armorTex?.furMap ?? null,
      normalMap: armorTex?.furNormalMap ?? null,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughness: 0.9,
      sheen: 0.32,
      sheenRoughness: 0.78,
    });
    const maneMat = new THREE.MeshPhysicalMaterial({
      color: pal.secondary,
      map: armorTex?.furMap ?? null,
      normalMap: armorTex?.furNormalMap ?? null,
      normalScale: new THREE.Vector2(1.12, 1.12),
      roughness: 0.94,
      sheen: 0.26,
      sheenRoughness: 0.82,
    });
    const fangMat = new THREE.MeshStandardMaterial({
      color: 0xdbe0e6,
      map: armorTex?.boneMap ?? null,
      normalMap: armorTex?.boneNormalMap ?? null,
      roughness: 0.56,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: pal.accent,
      emissive: pal.emissive,
      emissiveIntensity: 0.68,
    });

    const chest = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), maneMat));
    chest.scale.set(0.92, 0.88, 1.15);
    chest.position.set(0, 0.56, 0.24);
    const haunch = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 1), furMat));
    haunch.scale.set(0.86, 0.85, 1.25);
    haunch.position.set(0, 0.52, -0.26);

    // Articulated Front & Back Leg Pairs
    const frontLegs = new THREE.Group();
    frontLegs.position.set(0, 0.42, 0.34);
    const backLegs = new THREE.Group();
    backLegs.position.set(0, 0.42, -0.34);
    const legGeo = new THREE.CylinderGeometry(0.085, 0.055, 0.44, 7);
    const pawGeo = new THREE.BoxGeometry(0.12, 0.08, 0.16);
    for (const sx of [-0.22, 0.22]) {
      const fl = reg(new THREE.Mesh(legGeo, maneMat));
      fl.position.set(sx, -0.18, 0);
      const fp = reg(new THREE.Mesh(pawGeo, furMat));
      fp.position.set(sx, -0.38, 0.05);
      frontLegs.add(fl, fp);

      const bl = reg(new THREE.Mesh(legGeo, furMat));
      bl.position.set(sx, -0.18, 0);
      const bp = reg(new THREE.Mesh(pawGeo, maneMat));
      bp.position.set(sx, -0.38, 0.05);
      backLegs.add(bl, bp);
    }
    leftLimb = frontLegs;
    rightLimb = backLegs;

    // Glowing Crimson Spine Ridges
    for (let i = 0; i < 4; i++) {
      const sp = reg(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24 - i * 0.02, 4), eyeMat));
      sp.position.set(0, 0.86 - i * 0.04, 0.28 - i * 0.22);
      sp.rotation.x = -0.38;
      body.add(sp);
    }

    // Wolf Head with Pointed Ears & Fangs
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 0.72, 0.62);
    const cranium = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), maneMat));
    cranium.scale.set(1.0, 0.9, 1.12);
    const snout = reg(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 6), furMat));
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.04, 0.28);
    const lEar = reg(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), maneMat));
    lEar.position.set(-0.14, 0.22, -0.02);
    lEar.rotation.z = 0.22;
    const rEar = reg(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), maneMat));
    rEar.position.set(0.14, 0.22, -0.02);
    rEar.rotation.z = -0.22;
    const lFang = reg(new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.1, 4), fangMat));
    lFang.position.set(-0.06, -0.12, 0.34);
    lFang.rotation.x = Math.PI;
    const rFang = reg(new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.1, 4), fangMat));
    rFang.position.set(0.06, -0.12, 0.34);
    rFang.rotation.x = Math.PI;
    const lEye = reg(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.05, 0.04), eyeMat));
    lEye.position.set(-0.11, 0.06, 0.18);
    const rEye = reg(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.05, 0.04), eyeMat));
    rEye.position.set(0.11, 0.06, 0.18);
    headGrp.add(cranium, snout, lEar, rEar, lFang, rFang, lEye, rEye);
    jawOrHead = headGrp;

    // Curved Bushy Tail
    const tail = reg(
      new THREE.Mesh(
        makeCurvedTube(
          [
            new THREE.Vector3(0, 0.58, -0.52),
            new THREE.Vector3(0, 0.68, -0.82),
            new THREE.Vector3(0, 0.9, -0.98),
          ],
          0.085,
        ),
        maneMat,
      ),
    );
    body.add(chest, haunch, frontLegs, backLegs, headGrp, tail);
  } else if (type === 'skeleton') {
    // Biome-Adapted Undead Warrior with Porous Weathered Bone + Damascus Steel PBR
    root.add(createContactShadowMesh(shadowTex, 0.8));
    const boneMat = new THREE.MeshStandardMaterial({
      color: arenaId === 'desert' ? 0xc8b28d : arenaId === 'olympus' ? 0xd4dbe6 : 0xc9d3df,
      map: armorTex?.boneMap ?? null,
      normalMap: armorTex?.boneNormalMap ?? null,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughness: 0.74,
    });
    const darkSteel = new THREE.MeshPhysicalMaterial({
      color: pal.metal,
      map: armorTex?.armorMap ?? null,
      normalMap: armorTex?.normalMap ?? null,
      normalScale: new THREE.Vector2(0.92, 0.92),
      roughnessMap: armorTex?.roughnessMap ?? null,
      roughness: 0.46,
      metalness: 0.84,
      anisotropy: 0.48,
      clearcoat: 0.08,
    });
    const soulGlow = new THREE.MeshPhysicalMaterial({
      color: pal.accent,
      emissive: pal.emissive,
      emissiveIntensity: 0.68,
      roughness: 0.24,
      clearcoat: 0.35,
      iridescence: 0.24,
    });

    // Skeletal Legs + Greaves
    for (const sx of [-0.14, 0.14]) {
      const leg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.48, 6), boneMat));
      leg.position.set(sx, 0.24, 0);
      const boot = reg(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.2), darkSteel));
      boot.position.set(sx, 0.08, 0.04);
      body.add(leg, boot);
    }

    // Spine + Layered Ribs + Glowing Soul Core inside ribcage
    const spine = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.56, 6), boneMat));
    spine.position.y = 0.74;
    for (let r = 0; r < 3; r++) {
      const rib = reg(new THREE.Mesh(new THREE.TorusGeometry(0.2 - r * 0.02, 0.032, 6, 12), boneMat));
      rib.rotation.x = Math.PI / 2;
      rib.position.y = 0.92 - r * 0.13;
      body.add(rib);
    }
    const soulCore = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), soulGlow));
    soulCore.position.y = 0.8;
    floatingParts.push(soulCore);

    const armor = reg(new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.2, 0.36), darkSteel));
    armor.position.y = 1.04;

    // Skull with Crowned Steel Helm & Glowing Sockets
    const skullGrp = new THREE.Group();
    skullGrp.position.set(0, 1.34, 0);
    const skull = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), boneMat));
    const helm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.16, 8), darkSteel));
    helm.position.y = 0.12;
    const jaw = reg(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.2), boneMat));
    jaw.position.set(0, -0.14, 0.08);
    const visor = reg(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.06), soulGlow));
    visor.position.set(0, 0.02, 0.21);
    skullGrp.add(skull, helm, jaw, visor);
    jawOrHead = skullGrp;

    // Articulated Shield Arm & Runic Sword Arm
    const lArm = new THREE.Group();
    lArm.position.set(-0.38, 1.02, 0);
    const lBone = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.42, 6), boneMat));
    lBone.position.y = -0.2;
    const shield = reg(
      new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeTowerShieldShape(), {
          depth: 0.06,
          bevelEnabled: true,
          bevelSize: 0.015,
          bevelThickness: 0.015,
          bevelSegments: 1,
        }),
        darkSteel,
      ),
    );
    shield.scale.setScalar(0.62);
    shield.position.set(-0.08, -0.22, 0.16);
    const shieldBoss = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), soulGlow));
    shieldBoss.position.set(-0.08, -0.2, 0.22);
    lArm.add(lBone, shield, shieldBoss);

    const rArm = new THREE.Group();
    rArm.position.set(0.38, 1.02, 0);
    const rBone = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.42, 6), boneMat));
    rBone.position.y = -0.2;
    const sword = reg(
      new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeKatanaBladeShape(), {
          depth: 0.035,
          bevelEnabled: true,
          bevelSize: 0.01,
          bevelThickness: 0.01,
          bevelSegments: 1,
        }),
        soulGlow,
      ),
    );
    sword.rotation.x = Math.PI / 2;
    sword.position.set(0, -0.34, 0.12);
    rArm.add(rBone, sword);

    leftLimb = lArm;
    rightLimb = rArm;
    body.add(spine, soulCore, armor, skullGrp, lArm, rArm);
  } else if (type === 'golem') {
    // Biome-Adapted Runic Golem with Chiseled Stone PBR + Glowing Rune Crystal Core
    root.add(createContactShadowMesh(shadowTex, 1.28));
    const rockMat = new THREE.MeshPhysicalMaterial({
      color: pal.secondary,
      map:
        arenaId === 'frost'
          ? (armorTex?.iceCrystalMap ?? stoneTex?.map ?? null)
          : arenaId === 'olympus'
            ? (armorTex?.celestialMarbleMap ?? stoneTex?.map ?? null)
            : arenaId === 'volcano'
              ? (armorTex?.abyssalRuneMap ?? stoneTex?.map ?? null)
              : (stoneTex?.map ?? null),
      normalMap:
        arenaId === 'frost'
          ? (armorTex?.iceCrystalNormalMap ?? stoneTex?.normalMap ?? null)
          : arenaId === 'olympus'
            ? (armorTex?.celestialMarbleNormalMap ?? stoneTex?.normalMap ?? null)
            : arenaId === 'volcano'
              ? (armorTex?.abyssalRuneNormalMap ?? stoneTex?.normalMap ?? null)
              : (stoneTex?.normalMap ?? null),
      normalScale: new THREE.Vector2(1.38, 1.38),
      roughnessMap:
        arenaId === 'frost'
          ? (armorTex?.iceCrystalRoughnessMap ?? stoneTex?.roughnessMap ?? null)
          : (stoneTex?.roughnessMap ?? null),
      roughness: arenaId === 'frost' ? 0.36 : arenaId === 'olympus' ? 0.56 : 0.88,
      metalness: arenaId === 'olympus' ? 0.24 : arenaId === 'frost' ? 0.12 : 0.06,
      clearcoat: arenaId === 'frost' ? 0.52 : arenaId === 'olympus' ? 0.22 : 0.04,
      iridescence: arenaId === 'frost' ? 0.28 : 0,
    });
    const mossMat = new THREE.MeshStandardMaterial({
      color: pal.primary,
      map: armorTex?.barkMap ?? stoneTex?.map ?? null,
      normalMap: armorTex?.barkNormalMap ?? armorTex?.skinNormalMap ?? null,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: armorTex?.barkRoughnessMap ?? null,
      roughness: 0.9,
    });
    const runeMat = new THREE.MeshPhysicalMaterial({
      color: pal.accent,
      emissive: pal.emissive,
      emissiveIntensity: 0.68,
      roughness: 0.26,
      clearcoat: 0.32,
      iridescence: 0.22,
    });

    for (const sx of [-0.34, 0.34]) {
      const leg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.56, 6), rockMat));
      leg.position.set(sx, 0.28, 0);
      body.add(leg);
    }

    const chest = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.7, 0), rockMat));
    chest.scale.set(1.15, 0.95, 0.95);
    chest.position.y = 1.1;
    const mossCap = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), mossMat));
    mossCap.scale.set(1.4, 0.45, 1.1);
    mossCap.position.set(0, 1.54, -0.05);

    const headGrp = new THREE.Group();
    headGrp.position.set(0, 1.78, 0.08);
    const head = reg(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.46), rockMat));
    const visor = reg(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.08), runeMat));
    visor.position.set(0, 0.02, 0.22);
    const hornL = reg(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 5), runeMat));
    hornL.position.set(-0.26, 0.24, 0);
    hornL.rotation.z = 0.45;
    const hornR = reg(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 5), runeMat));
    hornR.position.set(0.26, 0.24, 0);
    hornR.rotation.z = -0.45;
    headGrp.add(head, visor, hornL, hornR);
    jawOrHead = headGrp;

    const makeGolemArm = (side: -1 | 1) => {
      const grp = new THREE.Group();
      grp.position.set(side * 0.88, 1.32, 0.04);
      const shoulder = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), mossMat));
      const forearm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.62, 6), rockMat));
      forearm.position.y = -0.34;
      const fist = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), rockMat));
      fist.position.set(0, -0.7, 0.1);
      const knuckleRune = reg(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.14), runeMat));
      knuckleRune.position.set(0, -0.7, 0.36);
      grp.add(shoulder, forearm, fist, knuckleRune);
      return grp;
    };
    leftLimb = makeGolemArm(-1);
    rightLimb = makeGolemArm(1);

    const core = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), runeMat));
    core.position.set(0, 1.1, 0.62);
    const coreRing = reg(new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 6, 14), runeMat));
    coreRing.position.set(0, 1.1, 0.58);
    floatingParts.push(core, coreRing);
    body.add(chest, mossCap, headGrp, leftLimb, rightLimb, core, coreRing);
  } else if (type === 'wyvern') {
    // Biome-Adapted Winged Predator with Interlocking Reptilian Scales + Pebbled Wing Leather
    root.add(createContactShadowMesh(shadowTex, 1.15));
    const scaleMat = new THREE.MeshPhysicalMaterial({
      color: pal.primary,
      map: armorTex?.scaleMap ?? null,
      normalMap: armorTex?.scaleNormalMap ?? null,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: armorTex?.scaleRoughnessMap ?? null,
      roughness: 0.62,
      metalness: 0.14,
      clearcoat: 0.14,
      clearcoatRoughness: 0.48,
      iridescence: 0.18,
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: pal.metal,
      map: armorTex?.boneMap ?? null,
      normalMap: armorTex?.boneNormalMap ?? null,
      roughness: 0.76,
    });
    const wingMat = new THREE.MeshPhysicalMaterial({
      color: pal.secondary,
      map: armorTex?.wingMembraneMap ?? armorTex?.leatherMap ?? null,
      normalMap: armorTex?.wingMembraneNormalMap ?? armorTex?.leatherNormalMap ?? null,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughness: 0.72,
      metalness: 0.04,
      sheen: 0.22,
      sheenRoughness: 0.75,
      clearcoat: 0.14,
      side: THREE.DoubleSide,
    });
    const fireMat = new THREE.MeshPhysicalMaterial({
      color: pal.accent,
      emissive: pal.emissive,
      emissiveIntensity: 0.68,
      roughness: 0.24,
      clearcoat: 0.32,
    });

    const torso = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), scaleMat));
    torso.scale.set(0.86, 0.78, 1.45);
    torso.position.y = 1.18;
    const belly = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.9, 7), bellyMat));
    belly.rotation.x = Math.PI / 2;
    belly.position.set(0, 0.96, 0.05);

    const neck = reg(
      new THREE.Mesh(
        makeCurvedTube(
          [
            new THREE.Vector3(0, 1.24, 0.45),
            new THREE.Vector3(0, 1.48, 0.72),
            new THREE.Vector3(0, 1.62, 0.96),
          ],
          0.16,
        ),
        scaleMat,
      ),
    );
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 1.62, 1.02);
    const skull = reg(new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 6), scaleMat));
    skull.rotation.x = Math.PI / 2;
    skull.position.z = 0.22;
    const lHorn = reg(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 5), fireMat));
    lHorn.position.set(-0.15, 0.14, -0.14);
    lHorn.rotation.x = -0.95;
    lHorn.rotation.z = 0.3;
    const rHorn = reg(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 5), fireMat));
    rHorn.position.set(0.15, 0.14, -0.14);
    rHorn.rotation.x = -0.95;
    rHorn.rotation.z = -0.3;
    const eyeL = reg(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.06), fireMat));
    eyeL.position.set(-0.14, 0.06, 0.16);
    const eyeR = reg(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.06), fireMat));
    eyeR.position.set(0.14, 0.06, 0.16);
    headGrp.add(skull, lHorn, rHorn, eyeL, eyeR);
    jawOrHead = headGrp;

    const tail = reg(
      new THREE.Mesh(
        makeCurvedTube(
          [
            new THREE.Vector3(0, 1.1, -0.52),
            new THREE.Vector3(0.08, 0.92, -1.02),
            new THREE.Vector3(0, 1.08, -1.48),
          ],
          0.1,
        ),
        scaleMat,
      ),
    );
    const tailTip = reg(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 4), fireMat));
    tailTip.rotation.x = -Math.PI / 2;
    tailTip.position.set(0, 1.1, -1.58);

    const glowCore = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), fireMat));
    glowCore.position.set(0, 0.96, 0.48);
    floatingParts.push(glowCore);

    const wingGeo = new THREE.ExtrudeGeometry(makeDragonWingShape(), { depth: 0.045, bevelEnabled: false });
    const lWingPivot = new THREE.Group();
    lWingPivot.position.set(-0.24, 1.32, 0.12);
    const lW = reg(new THREE.Mesh(wingGeo, wingMat));
    lW.scale.set(-1.35, 1.25, 1);
    const lBone = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 1.15, 6), fireMat));
    lBone.rotation.z = 0.85;
    lBone.position.set(-0.5, 0.38, 0.04);
    lWingPivot.add(lW, lBone);

    const rWingPivot = new THREE.Group();
    rWingPivot.position.set(0.24, 1.32, 0.12);
    const rW = reg(new THREE.Mesh(wingGeo, wingMat));
    rW.scale.set(1.35, 1.25, 1);
    const rBone = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 1.15, 6), fireMat));
    rBone.rotation.z = -0.85;
    rBone.position.set(0.5, 0.38, 0.04);
    rWingPivot.add(rW, rBone);

    leftWing = lWingPivot;
    rightWing = rWingPivot;
    body.add(torso, belly, neck, headGrp, tail, tailTip, glowCore, lWingPivot, rWingPivot);
  } else if (type === 'shadowknight') {
    // Biome-Adapted Elite Knight with Anisotropic Damascus Plate + Woven Cloak PBR
    root.add(createContactShadowMesh(shadowTex, 1.05));
    const darkPlate = new THREE.MeshPhysicalMaterial({
      color: pal.primary,
      map: armorTex?.armorMap ?? null,
      normalMap: armorTex?.normalMap ?? null,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: armorTex?.roughnessMap ?? null,
      roughness: 0.44,
      metalness: 0.84,
      anisotropy: 0.52,
      clearcoat: 0.08,
      clearcoatRoughness: 0.42,
    });
    const cloakMat = new THREE.MeshPhysicalMaterial({
      color: pal.secondary,
      map: armorTex?.gothicDamaskMap ?? armorTex?.fabricMap ?? null,
      normalMap: armorTex?.gothicDamaskNormalMap ?? armorTex?.fabricNormalMap ?? null,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: armorTex?.gothicDamaskRoughnessMap ?? armorTex?.fabricRoughnessMap ?? null,
      roughness: 0.86,
      sheen: 0.36,
      sheenRoughness: 0.72,
    });
    const voidEdge = new THREE.MeshPhysicalMaterial({
      color: pal.accent,
      emissive: pal.emissive,
      emissiveIntensity: 0.68,
      roughness: 0.24,
      clearcoat: 0.35,
      iridescence: 0.24,
    });

    for (const sx of [-0.2, 0.2]) {
      const leg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.56, 7), darkPlate));
      leg.position.set(sx, 0.28, 0);
      body.add(leg);
    }
    const torso = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.32, 0.92, 8), darkPlate));
    torso.position.y = 0.96;
    const chestCore = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), voidEdge));
    chestCore.position.set(0, 1.06, 0.36);
    const shoulders = reg(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.32, 0.52), darkPlate));
    shoulders.position.y = 1.4;
    const cape = reg(new THREE.Mesh(new THREE.ExtrudeGeometry(makeCapeShape(), { depth: 0.04, bevelEnabled: false }), cloakMat));
    cape.position.set(0, 1.38, -0.28);
    cape.rotation.x = 0.22;

    const headGrp = new THREE.Group();
    headGrp.position.set(0, 1.76, 0);
    const helm = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), darkPlate));
    const visor = reg(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.085, 0.1), voidEdge));
    visor.position.set(0, 0, 0.26);
    const lHorn = reg(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 5), voidEdge));
    lHorn.position.set(-0.26, 0.22, 0);
    lHorn.rotation.z = 0.55;
    const rHorn = reg(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 5), voidEdge));
    rHorn.position.set(0.26, 0.22, 0);
    rHorn.rotation.z = -0.55;
    headGrp.add(helm, visor, lHorn, rHorn);
    jawOrHead = headGrp;

    const lArm = new THREE.Group();
    lArm.position.set(-0.62, 1.3, 0);
    const lPlate = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.52, 7), darkPlate));
    lPlate.position.y = -0.24;
    lArm.add(lPlate);

    const rArm = new THREE.Group();
    rArm.position.set(0.62, 1.3, 0);
    const rPlate = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.52, 7), darkPlate));
    rPlate.position.y = -0.24;
    const blade = reg(
      new THREE.Mesh(
        new THREE.ExtrudeGeometry(makeGreatswordShape(), {
          depth: 0.07,
          bevelEnabled: true,
          bevelSize: 0.015,
          bevelThickness: 0.015,
          bevelSegments: 1,
        }),
        voidEdge,
      ),
    );
    blade.rotation.x = Math.PI / 2;
    blade.scale.setScalar(1.18);
    blade.position.set(0, -0.36, 0.24);
    rArm.add(rPlate, blade);

    leftLimb = lArm;
    rightLimb = rArm;
    body.add(torso, chestCore, shoulders, cape, headGrp, lArm, rArm);
  } else if (type === 'miniboss_ogre') {
    // BIOME MINI-BOSS TIER 1 (AAA Textured Hide/Fur, Forged Damascus Armor & Carved Bone)
    root.add(createContactShadowMesh(shadowTex, 1.65));
    const skinMat = new THREE.MeshPhysicalMaterial({
      color: pal.primary,
      map: arenaId === 'frost' ? (armorTex?.furMap ?? null) : (armorTex?.leatherMap ?? null),
      normalMap:
        arenaId === 'frost'
          ? (armorTex?.furNormalMap ?? null)
          : arenaId === 'volcano' || arenaId === 'swamp'
            ? (armorTex?.scaleNormalMap ?? null)
            : (armorTex?.bossChitinNormalMap ?? armorTex?.skinNormalMap ?? null),
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughness: 0.82,
      metalness: 0.04,
      clearcoat: arenaId === 'volcano' || arenaId === 'swamp' ? 0.1 : 0.0,
      sheen: arenaId === 'frost' ? 0.34 : 0.08,
      sheenRoughness: 0.82,
    });
    const ironMat = new THREE.MeshPhysicalMaterial({
      color: pal.metal,
      map: armorTex?.bossChitinMap ?? armorTex?.armorMap ?? null,
      normalMap: armorTex?.bossChitinNormalMap ?? armorTex?.normalMap ?? null,
      normalScale: new THREE.Vector2(1.12, 1.12),
      roughnessMap: armorTex?.roughnessMap ?? null,
      roughness: 0.44,
      metalness: 0.84,
      anisotropy: 0.52,
      clearcoat: 0.08,
    });
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xd6c9b2,
      map: armorTex?.boneMap ?? null,
      normalMap: armorTex?.boneNormalMap ?? null,
      normalScale: new THREE.Vector2(1.08, 1.08),
      roughness: 0.7,
    });
    const furyMat = new THREE.MeshPhysicalMaterial({
      color: pal.accent,
      map: armorTex?.crystalMap ?? null,
      normalMap: armorTex?.crystalNormalMap ?? null,
      normalScale: new THREE.Vector2(1.0, 1.0),
      emissive: pal.emissive,
      emissiveIntensity: 0.72,
      roughness: 0.24,
      clearcoat: 0.36,
      iridescence: 0.26,
    });

    for (const sx of [-0.46, 0.46]) {
      const leg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.72, 8), ironMat));
      leg.position.set(sx, 0.36, 0);
      body.add(leg);
    }
    const belly = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 1), skinMat));
    belly.scale.set(1.06, 0.96, 0.98);
    belly.position.y = 1.24;
    const belt = reg(new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.12, 8, 18), ironMat));
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.88;
    const buckle = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), furyMat));
    buckle.position.set(0, 0.88, 0.94);

    const armor = reg(new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.5, 0.9), ironMat));
    armor.position.y = 1.84;
    for (const sx of [-0.95, 0.95]) {
      const sp = reg(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 5), boneMat));
      sp.position.set(sx, 2.24, 0);
      sp.rotation.z = -Math.sign(sx) * 0.45;
      body.add(sp);
    }

    const headGrp = new THREE.Group();
    headGrp.position.set(0, 2.34, 0.08);
    const head = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), skinMat));
    const lHorn = reg(
      new THREE.Mesh(
        makeCurvedTube(
          [new THREE.Vector3(-0.32, 0.16, 0), new THREE.Vector3(-0.62, 0.34, 0.08), new THREE.Vector3(-0.56, 0.66, 0.18)],
          0.09,
        ),
        furyMat,
      ),
    );
    const rHorn = reg(
      new THREE.Mesh(
        makeCurvedTube(
          [new THREE.Vector3(0.32, 0.16, 0), new THREE.Vector3(0.62, 0.34, 0.08), new THREE.Vector3(0.56, 0.66, 0.18)],
          0.09,
        ),
        furyMat,
      ),
    );
    const visor = reg(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.14), furyMat));
    visor.position.set(0, 0.04, 0.38);
    headGrp.add(head, lHorn, rHorn, visor);
    jawOrHead = headGrp;

    const lArm = new THREE.Group();
    lArm.position.set(-1.12, 1.78, 0);
    const lUpper = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.84, 7), skinMat));
    lUpper.position.y = -0.38;
    const lFist = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), ironMat));
    lFist.position.y = -0.84;
    lArm.add(lUpper, lFist);

    const rArm = new THREE.Group();
    rArm.position.set(1.12, 1.78, 0);
    const rUpper = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.84, 7), skinMat));
    rUpper.position.y = -0.38;
    const clubShaft = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 2.0, 7), ironMat));
    clubShaft.position.set(0.06, -0.76, 0.65);
    clubShaft.rotation.x = 1.05;
    const clubHead = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), ironMat));
    clubHead.position.set(0.06, -0.36, 1.38);
    const clubCore = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), furyMat));
    clubCore.position.set(0.06, -0.36, 1.66);
    rArm.add(rUpper, clubShaft, clubHead, clubCore);

    const ring = reg(new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.065, 8, 20), furyMat));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.95;
    floatingParts.push(ring);

    leftLimb = lArm;
    rightLimb = rArm;
    body.add(belly, belt, buckle, armor, headGrp, lArm, rArm, ring);
  } else if (type === 'miniboss_lich') {
    // BIOME MINI-BOSS TIER 2 (Woven Necromantic Robes, Anisotropic Trim & Porous Skull)
    root.add(createContactShadowMesh(shadowTex, 1.56));
    const robeMat = new THREE.MeshPhysicalMaterial({
      color: pal.secondary,
      map: armorTex?.fabricMap ?? null,
      normalMap: armorTex?.fabricNormalMap ?? null,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: armorTex?.fabricRoughnessMap ?? null,
      roughness: 0.9,
      sheen: 0.3,
      sheenRoughness: 0.8,
    });
    const trimMat = new THREE.MeshPhysicalMaterial({
      color: pal.metal,
      map: armorTex?.armorMap ?? null,
      normalMap: armorTex?.normalMap ?? null,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: armorTex?.roughnessMap ?? null,
      roughness: 0.38,
      metalness: 0.88,
      anisotropy: 0.52,
      clearcoat: 0.1,
    });
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xc9d3df,
      map: armorTex?.boneMap ?? null,
      normalMap: armorTex?.boneNormalMap ?? null,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 0.68,
    });
    const frostGlow = new THREE.MeshPhysicalMaterial({
      color: pal.accent,
      map: armorTex?.crystalMap ?? null,
      normalMap: armorTex?.crystalNormalMap ?? null,
      normalScale: new THREE.Vector2(1.05, 1.05),
      emissive: pal.emissive,
      emissiveIntensity: 0.72,
      roughness: 0.24,
      clearcoat: 0.38,
      iridescence: 0.28,
    });

    const robe = reg(new THREE.Mesh(new THREE.ConeGeometry(0.92, 2.15, 10), robeMat));
    robe.position.y = 1.32;
    const waistRing = reg(new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.07, 8, 18), frostGlow));
    waistRing.rotation.x = Math.PI / 2;
    waistRing.position.y = 0.75;
    const mantle = reg(new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.18, 8, 16), trimMat));
    mantle.rotation.x = Math.PI / 2;
    mantle.position.y = 1.98;

    const headGrp = new THREE.Group();
    headGrp.position.set(0, 2.48, 0);
    const skull = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 1), boneMat));
    const crown = reg(new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 6, 14), frostGlow));
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.26;
    const eyes = reg(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.1), frostGlow));
    eyes.position.set(0, 0.04, 0.34);
    headGrp.add(skull, crown, eyes);
    jawOrHead = headGrp;

    const lArm = new THREE.Group();
    lArm.position.set(-0.78, 1.92, 0.1);
    const lClaw = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), frostGlow));
    lClaw.position.set(0, -0.35, 0.32);
    lArm.add(lClaw);

    const rArm = new THREE.Group();
    rArm.position.set(0.78, 1.92, 0.1);
    const staff = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 2.2, 8), trimMat));
    staff.position.set(0.1, -0.25, 0.42);
    staff.rotation.x = 0.35;
    const staffPrism = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), frostGlow));
    staffPrism.position.set(0.1, 0.82, 0.8);
    rArm.add(staff, staffPrism);

    const halo = new THREE.Group();
    halo.position.set(0, 2.2, -0.64);
    halo.add(reg(new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 8, 22), frostGlow)));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ic = reg(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.52, 4), frostGlow));
      ic.position.set(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0);
      ic.rotation.z = a - Math.PI / 2;
      halo.add(ic);
    }
    floatingParts.push(halo, waistRing);
    leftLimb = lArm;
    rightLimb = rArm;
    body.add(robe, waistRing, mantle, headGrp, lArm, rArm, halo);
  } else if (type === 'miniboss_titan') {
    // BIOME MINI-BOSS TIER 3 (Sculpted Obsidian/Marble Stone + Engraved Plate + Radiant Core)
    root.add(createContactShadowMesh(shadowTex, 1.86));
    const obsidian = new THREE.MeshPhysicalMaterial({
      color: pal.secondary,
      map: armorTex?.bossChitinMap ?? stoneTex?.map ?? armorTex?.armorMap ?? null,
      normalMap: armorTex?.bossChitinNormalMap ?? stoneTex?.normalMap ?? armorTex?.normalMap ?? null,
      normalScale: new THREE.Vector2(1.3, 1.3),
      roughnessMap: stoneTex?.roughnessMap ?? armorTex?.roughnessMap ?? null,
      roughness: 0.54,
      metalness: 0.58,
      anisotropy: 0.42,
      clearcoat: 0.1,
      clearcoatRoughness: 0.45,
    });
    const lava = new THREE.MeshPhysicalMaterial({
      color: pal.accent,
      map: armorTex?.crystalMap ?? null,
      normalMap: armorTex?.crystalNormalMap ?? null,
      normalScale: new THREE.Vector2(1.05, 1.05),
      emissive: pal.emissive,
      emissiveIntensity: 0.76,
      roughness: 0.24,
      clearcoat: 0.36,
      iridescence: 0.26,
    });

    for (const sx of [-0.55, 0.55]) {
      const leg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.88, 7), obsidian));
      leg.position.set(sx, 0.44, 0);
      const kneeGlow = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), lava));
      kneeGlow.position.set(sx, 0.52, 0.34);
      body.add(leg, kneeGlow);
    }

    const torso = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(1.12, 0), obsidian));
    torso.position.y = 1.62;
    const shoulders = reg(new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.62, 1.04), obsidian));
    shoulders.position.y = 2.28;
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 2.84, 0.08);
    const head = reg(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.58, 0.66), obsidian));
    const visor = reg(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.15, 0.16), lava));
    visor.position.set(0, 0.02, 0.32);
    const crest = reg(new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.6, 5), lava));
    crest.position.set(0, 0.52, 0);
    headGrp.add(head, visor, crest);
    jawOrHead = headGrp;

    const makeTitanArm = (side: -1 | 1) => {
      const arm = new THREE.Group();
      arm.position.set(side * 1.42, 2.16, 0.08);
      const upper = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.92, 7), obsidian));
      upper.position.y = -0.42;
      const fist = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), obsidian));
      fist.position.set(0, -0.98, 0.14);
      const fistCore = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), lava));
      fistCore.position.set(0, -0.98, 0.52);
      arm.add(upper, fist, fistCore);
      return arm;
    };
    leftLimb = makeTitanArm(-1);
    rightLimb = makeTitanArm(1);

    const core = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), lava));
    core.position.set(0, 1.62, 0.92);
    const orbitRing = new THREE.Group();
    orbitRing.position.set(0, 1.75, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const chunk = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), lava));
      chunk.position.set(Math.cos(a) * 1.65, 0, Math.sin(a) * 1.65);
      orbitRing.add(chunk);
    }
    floatingParts.push(core, orbitRing);
    body.add(torso, shoulders, headGrp, leftLimb, rightLimb, core, orbitRing);
  } else {
    // BIOME SOVEREIGN / GOTHIC CATHEDRAL FINAL BOSS (Baroque Damask Mantle + Tarnished Brass + Gargoyle Spires + Breakable Rune Dome)
    root.add(createContactShadowMesh(shadowTex, 2.35));
    const darkArmor = new THREE.MeshPhysicalMaterial({
      color: pal.primary,
      map: armorTex?.gothicDamaskMap ?? armorTex?.bossChitinMap ?? armorTex?.armorMap ?? null,
      normalMap: armorTex?.gothicDamaskNormalMap ?? armorTex?.bossChitinNormalMap ?? armorTex?.normalMap ?? null,
      normalScale: new THREE.Vector2(1.35, 1.35),
      roughnessMap: armorTex?.gothicDamaskRoughnessMap ?? armorTex?.roughnessMap ?? null,
      roughness: 0.48,
      metalness: 0.62,
      anisotropy: 0.45,
      clearcoat: 0.14,
      clearcoatRoughness: 0.36,
    });
    const leatherWrap = new THREE.MeshStandardMaterial({
      color: pal.secondary,
      map: armorTex?.painterlyLeatherMap ?? armorTex?.leatherMap ?? null,
      normalMap: armorTex?.painterlyLeatherNormalMap ?? armorTex?.leatherNormalMap ?? null,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughness: 0.78,
      metalness: 0.12,
    });
    const goldTrim = new THREE.MeshPhysicalMaterial({
      color: 0xc99c3c,
      map: armorTex?.armorMap ?? null,
      normalMap: armorTex?.normalMap ?? null,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: armorTex?.roughnessMap ?? null,
      roughness: 0.32,
      metalness: 0.92,
      anisotropy: 0.55,
      clearcoat: 0.12,
      clearcoatRoughness: 0.3,
    });
    const voidGlow = new THREE.MeshPhysicalMaterial({
      color: pal.accent,
      map: armorTex?.crystalMap ?? null,
      normalMap: armorTex?.crystalNormalMap ?? null,
      normalScale: new THREE.Vector2(1.05, 1.05),
      emissive: pal.emissive,
      emissiveIntensity: 0.86,
      roughness: 0.22,
      metalness: 0.2,
      clearcoat: 0.38,
      iridescence: 0.32,
    });

    for (const sx of [-0.52, 0.52]) {
      const leg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.94, 8), darkArmor));
      leg.position.set(sx, 0.47, 0);
      const trim = reg(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 6, 12), goldTrim));
      trim.rotation.x = Math.PI / 2;
      trim.position.set(sx, 0.68, 0);
      body.add(leg, trim);
    }

    // Long Gothic Damask Greatcoat Skirt & Armored Corset
    const coatSkirt = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.18, 1.02, 10, 1, true), leatherWrap));
    coatSkirt.position.y = 0.72;
    const torso = reg(new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.66, 1.72, 8), darkArmor));
    torso.position.y = 1.62;
    const shoulders = reg(new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.52, 1.06), goldTrim));
    shoulders.position.y = 2.34;
    // Upturned Victorian Gothic Collar Framing the Boss Head
    const collar = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.56, 0.64, 8, 1, true, Math.PI * 0.22, Math.PI * 1.56), darkArmor));
    collar.position.set(0, 2.66, -0.06);
    collar.rotation.y = Math.PI;
    // Shoulder Gothic Cathedral Spires
    for (const sx of [-1.24, 1.24]) {
      const spire = reg(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.88, 5), goldTrim));
      spire.position.set(sx, 2.86, -0.04);
      spire.rotation.z = sx < 0 ? 0.28 : -0.28;
      body.add(spire);
    }

    const headGrp = new THREE.Group();
    headGrp.position.set(0, 2.94, 0);
    const head = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.54, 0), darkArmor));
    const visor = reg(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.22), voidGlow));
    visor.position.set(0, 0, 0.45);
    // Twin Curved Gargoyle Horns on Boss Helm
    for (const s of [-1, 1]) {
      const horn = reg(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.72, 5), goldTrim));
      horn.position.set(s * 0.36, 0.48, -0.06);
      horn.rotation.z = -s * 0.42;
      horn.rotation.x = -0.22;
      headGrp.add(horn);
    }
    headGrp.add(head, visor);
    jawOrHead = headGrp;

    const crown = reg(new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.08, 8, 22), goldTrim));
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 3.62;
    floatingParts.push(crown);

    const core = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), voidGlow));
    core.position.set(0, 1.66, 0.92);
    floatingParts.push(core);

    const lWingGrp = new THREE.Group();
    lWingGrp.position.set(-0.6, 2.26, -0.76);
    const rWingGrp = new THREE.Group();
    rWingGrp.position.set(0.6, 2.26, -0.76);
    for (let idx = 0; idx < 3; idx++) {
      const lShard = reg(new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.44 - idx * 0.18, 4), voidGlow));
      lShard.position.set(-(0.55 + idx * 0.45), 0.35 - idx * 0.32, -idx * 0.12);
      lShard.rotation.z = 0.58 + idx * 0.24;
      lWingGrp.add(lShard);

      const rShard = reg(new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.44 - idx * 0.18, 4), voidGlow));
      rShard.position.set(0.55 + idx * 0.45, 0.35 - idx * 0.32, -idx * 0.12);
      rShard.rotation.z = -(0.58 + idx * 0.24);
      rWingGrp.add(rShard);
    }
    leftWing = lWingGrp;
    rightWing = rWingGrp;

    const makeBossArm = (side: -1 | 1) => {
      const arm = new THREE.Group();
      arm.position.set(side * 1.44, 2.16, 0.12);
      const upper = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.84, 8), darkArmor));
      upper.position.y = -0.38;
      const cuff = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.22, 8), goldTrim));
      cuff.position.y = -0.74;
      const blade = reg(new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.98, 4), voidGlow));
      blade.position.set(0, -0.76, 0.74);
      blade.rotation.x = Math.PI * 0.6;
      arm.add(upper, cuff, blade);
      return arm;
    };
    leftLimb = makeBossArm(-1);
    rightLimb = makeBossArm(1);

    body.add(coatSkirt, torso, shoulders, collar, headGrp, crown, core, lWingGrp, rWingGrp, leftLimb, rightLimb);
  }

  // Attach Breakable Gothic Rune Phase Shield Dome on all Bosses & Mini-Bosses
  let shieldDome: THREE.Mesh | undefined;
  let shieldMat: THREE.MeshPhysicalMaterial | undefined;
  if (type === 'boss' || type.startsWith('miniboss_')) {
    const domeRadius = type === 'boss' ? 2.55 : 2.05;
    shieldMat = new THREE.MeshPhysicalMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.2,
      transparent: true,
      opacity: 0.26,
      wireframe: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    shieldDome = new THREE.Mesh(new THREE.IcosahedronGeometry(domeRadius, 1), shieldMat);
    shieldDome.position.y = type === 'boss' ? 1.85 : 1.5;
    shieldDome.visible = false;
    const runeBand = new THREE.Mesh(
      new THREE.TorusGeometry(domeRadius * 0.96, 0.06, 6, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.75 }),
    );
    runeBand.rotation.x = Math.PI / 2;
    shieldDome.add(runeBand);
    root.add(shieldDome);
  }

  return { root, body, flashMeshes, floatingParts, leftLimb, rightLimb, leftWing, rightWing, jawOrHead, shieldDome, shieldMat };
}

export function buildDestructiblePropModel(
  kind: DestructibleKind,
  stoneTex: THREE.Texture,
  shadowTex: THREE.Texture,
  arenaId: ArenaId = 'sanctuary',
): DestructibleVisual {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const flashMeshes: THREE.Mesh[] = [];

  const reg = (m: THREE.Mesh) => {
    m.castShadow = true;
    m.receiveShadow = true;
    flashMeshes.push(m);
    return m;
  };

  if (kind === 'tree') {
    root.add(createContactShadowMesh(shadowTex, 1.25));

    if (arenaId === 'desert') {
      // Desert Oasis Palm Tree (curved trunk + 5 arched fronds + golden coconuts)
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c4a25, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f7d3a, roughness: 0.74 });
      const nutMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });
      const seg1 = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.4, 7), trunkMat));
      seg1.position.y = 0.7;
      seg1.rotation.z = 0.08;
      const seg2 = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.45, 7), trunkMat));
      seg2.position.set(-0.1, 2.0, 0);
      seg2.rotation.z = 0.14;
      body.add(seg1, seg2);

      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const frond = reg(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 1.55), leafMat));
        frond.position.set(-0.18 + Math.sin(a) * 0.68, 2.65, Math.cos(a) * 0.68);
        frond.rotation.y = a;
        frond.rotation.x = 0.36;
        body.add(frond);
      }
      const nut = reg(new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), nutMat));
      nut.position.set(-0.12, 2.48, 0.14);
      body.add(nut);

      return {
        root,
        body,
        flashMeshes,
        primaryDebrisColor: 0x7c4a25,
        secondaryDebrisColor: 0x4d9344,
      };
    }

    if (arenaId === 'volcano') {
      // Volcanic Charred Magma Spire / Ember Deadwood
      const charMat = new THREE.MeshStandardMaterial({ color: 0x292020, roughness: 0.92 });
      const emberMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.15,
        roughness: 0.3,
      });
      const trunk = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.44, 2.3, 6), charMat));
      trunk.position.y = 1.15;
      const branch1 = reg(new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.4, 5), charMat));
      branch1.position.set(0.42, 1.85, 0.12);
      branch1.rotation.z = -0.52;
      const branch2 = reg(new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.25, 5), charMat));
      branch2.position.set(-0.38, 1.62, -0.14);
      branch2.rotation.z = 0.58;
      const core = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), emberMat));
      core.position.y = 2.48;
      body.add(trunk, branch1, branch2, core);

      return {
        root,
        body,
        flashMeshes,
        primaryDebrisColor: 0x292020,
        secondaryDebrisColor: 0xf97316,
      };
    }

    if (arenaId === 'swamp') {
      // Giant Bioluminescent Poison Mushroom (Curved stalk + domed toxic cap + glowing spots)
      const stalkMat = new THREE.MeshStandardMaterial({ color: 0xb7c29f, roughness: 0.82 });
      const capMat = new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.68 });
      const glowMat = new THREE.MeshStandardMaterial({
        color: 0xa3e635,
        emissive: 0x65a30d,
        emissiveIntensity: 1.15,
        roughness: 0.25,
      });
      const stalk = reg(
        new THREE.Mesh(
          makeCurvedTube(
            [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.14, 1.1, 0.06), new THREE.Vector3(0, 2.25, 0)],
            0.26,
          ),
          stalkMat,
        ),
      );
      const cap = reg(new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), capMat));
      cap.position.y = 2.05;
      const gill = reg(new THREE.Mesh(new THREE.CylinderGeometry(1.12, 0.32, 0.16, 12), glowMat));
      gill.position.y = 2.02;
      body.add(stalk, cap, gill);
      for (let s = 0; s < 5; s++) {
        const a = (s / 5) * Math.PI * 2;
        const spot = reg(new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), glowMat));
        spot.position.set(Math.cos(a) * 0.72, 2.55 + (s % 2) * 0.18, Math.sin(a) * 0.72);
        body.add(spot);
      }
      return {
        root,
        body,
        flashMeshes,
        primaryDebrisColor: 0x4d7c0f,
        secondaryDebrisColor: 0xa3e635,
      };
    }

    if (arenaId === 'crypt') {
      // Gnarled Haunted Deadwood Tree with Hanging Spectral Soul Lantern
      const deadMat = new THREE.MeshStandardMaterial({ color: 0x262135, roughness: 0.94 });
      const soulMat = new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x9333ea,
        emissiveIntensity: 1.2,
        roughness: 0.22,
      });
      const trunk = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 2.4, 7), deadMat));
      trunk.position.y = 1.2;
      const b1 = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 1.4, 6), deadMat));
      b1.position.set(0.45, 2.2, 0.1);
      b1.rotation.z = -0.68;
      const b2 = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.15, 1.25, 6), deadMat));
      b2.position.set(-0.42, 1.95, -0.1);
      b2.rotation.z = 0.72;
      const lantern = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), soulMat));
      lantern.position.set(0.86, 2.15, 0.1);
      body.add(trunk, b1, b2, lantern);
      return {
        root,
        body,
        flashMeshes,
        primaryDebrisColor: 0x262135,
        secondaryDebrisColor: 0xc084fc,
      };
    }

    if (arenaId === 'olympus') {
      // Sacred Golden Olympus Olive Tree (Ivory trunk + lush gold-trimmed canopy)
      const barkMat = new THREE.MeshStandardMaterial({ color: 0x78685a, roughness: 0.86 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b6e52, roughness: 0.72 });
      const goldLeafMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xb45309,
        emissiveIntensity: 0.45,
        roughness: 0.42,
        metalness: 0.5,
      });
      const trunk = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.7, 8), barkMat));
      trunk.position.y = 0.85;
      const crown1 = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), leafMat));
      crown1.position.set(0, 2.35, 0);
      crown1.scale.set(1.15, 0.78, 1.15);
      const crown2 = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), goldLeafMat));
      crown2.position.set(0.4, 2.75, 0.25);
      body.add(trunk, crown1, crown2);
      return {
        root,
        body,
        flashMeshes,
        primaryDebrisColor: 0x78685a,
        secondaryDebrisColor: 0xfbbf24,
      };
    }

    const isFrost = arenaId === 'frost';
    const trunkMat = new THREE.MeshStandardMaterial({
      color: isFrost ? 0x3b2f2f : 0x54351e,
      roughness: 0.92,
    });
    const leafDark = new THREE.MeshStandardMaterial({
      color: isFrost ? 0x255470 : 0x1b4332,
      roughness: 0.82,
    });
    const leafLight = new THREE.MeshStandardMaterial({
      color: isFrost ? 0xbce3f7 : 0x2d6a4f,
      roughness: isFrost ? 0.55 : 0.78,
    });

    const trunk = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.55, 7), trunkMat));
    trunk.position.y = 0.77;
    const rootStub1 = reg(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.65), trunkMat));
    rootStub1.position.set(0.2, 0.12, 0.12);
    rootStub1.rotation.y = 0.6;
    const tier1 = reg(new THREE.Mesh(new THREE.ConeGeometry(1.38, 2.0, 7), leafDark));
    tier1.position.y = 2.05;
    const tier2 = reg(new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.7, 7), leafLight));
    tier2.position.y = 3.25;
    body.add(trunk, rootStub1, tier1, tier2);

    return {
      root,
      body,
      flashMeshes,
      primaryDebrisColor: isFrost ? 0x475569 : 0x5c3a21,
      secondaryDebrisColor: isFrost ? 0xbae6fd : 0x2d6a4f,
    };
  }

  if (kind === 'pillar') {
    root.add(createContactShadowMesh(shadowTex, 1.1));
    const stoneColor =
      arenaId === 'volcano'
        ? 0x2e2326
        : arenaId === 'frost'
          ? 0x4e7496
          : arenaId === 'desert'
            ? 0xa17d4f
            : arenaId === 'swamp'
              ? 0x2d4a35
              : arenaId === 'crypt'
                ? 0x322845
                : arenaId === 'olympus'
                  ? 0xdce4f0
                  : 0x475569;
    const runeColor =
      arenaId === 'volcano'
        ? 0xf97316
        : arenaId === 'frost'
          ? 0x38bdf8
          : arenaId === 'desert'
            ? 0xfbbf24
            : arenaId === 'swamp'
              ? 0xa3e635
              : arenaId === 'crypt'
                ? 0xc084fc
                : arenaId === 'olympus'
                  ? 0xfbbf24
                  : 0xf59e0b;

    const stoneMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      color: stoneColor,
      roughness: arenaId === 'frost' || arenaId === 'olympus' ? 0.38 : 0.86,
      metalness: arenaId === 'frost' ? 0.24 : arenaId === 'olympus' ? 0.16 : 0.1,
    });
    const seamMat = new THREE.MeshStandardMaterial({
      color: runeColor,
      emissive: runeColor,
      emissiveIntensity: 0.78,
      roughness: 0.3,
    });

    if (arenaId === 'crypt') {
      // Gothic Carved Tombstone / Sarcophagus Marker
      const plinth = reg(new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.36, 0.9), stoneMat));
      plinth.position.y = 0.18;
      const slab = reg(new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.7, 0.42), stoneMat));
      slab.position.y = 1.18;
      const cap = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.42, 12), stoneMat));
      cap.rotation.x = Math.PI / 2;
      cap.position.y = 2.02;
      const crossV = reg(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.08), seamMat));
      crossV.position.set(0, 1.25, 0.24);
      const crossH = reg(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.08), seamMat));
      crossH.position.set(0, 1.42, 0.24);
      body.add(plinth, slab, cap, crossV, crossH);
    } else {
      const base = reg(new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.42, 1.35), stoneMat));
      base.position.y = 0.21;
      const colLow = reg(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.46, 0.52, 1.1, arenaId === 'olympus' ? 12 : 6),
          stoneMat,
        ),
      );
      colLow.position.y = 0.96;
      const runeBand = reg(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 14), seamMat));
      runeBand.rotation.x = Math.PI / 2;
      runeBand.position.y = 1.52;
      const colTop = reg(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.44, 0.46, 0.88, arenaId === 'olympus' ? 12 : 6),
          stoneMat,
        ),
      );
      colTop.position.set(arenaId === 'olympus' ? 0 : 0.05, 1.98, 0.03);
      colTop.rotation.z = arenaId === 'olympus' ? 0 : -0.14;
      body.add(base, colLow, runeBand, colTop);
      if (arenaId === 'olympus') {
        const capital = reg(new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.24, 1.22), stoneMat));
        capital.position.y = 2.48;
        body.add(capital);
      }
    }

    return {
      root,
      body,
      flashMeshes,
      primaryDebrisColor: stoneColor,
      secondaryDebrisColor: runeColor,
    };
  }

  // 'rock': Multi-part faceted crystal / basalt / glacial / sandstone / toxic / soul / celestial outcrop
  root.add(createContactShadowMesh(shadowTex, 1.25));
  const rockColor =
    arenaId === 'volcano'
      ? 0x2c2224
      : arenaId === 'frost'
        ? 0x5680a0
        : arenaId === 'desert'
          ? 0x9b7242
          : arenaId === 'swamp'
            ? 0x27402a
            : arenaId === 'crypt'
              ? 0x2a223b
              : arenaId === 'olympus'
                ? 0xcbd5e1
                : 0x52525b;
  const crystalColor =
    arenaId === 'volcano'
      ? 0xf97316
      : arenaId === 'frost'
        ? 0x7dd3fc
        : arenaId === 'desert'
          ? 0xfbbf24
          : arenaId === 'swamp'
            ? 0x84cc16
            : arenaId === 'crypt'
              ? 0xc084fc
              : arenaId === 'olympus'
                ? 0x38bdf8
                : 0x38bdf8;

  const rockMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: rockColor,
    roughness: arenaId === 'frost' || arenaId === 'olympus' ? 0.35 : 0.9,
    metalness: arenaId === 'frost' ? 0.2 : 0.08,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: crystalColor,
    emissive: crystalColor,
    emissiveIntensity: 0.82,
    roughness: 0.22,
  });

  const mainRock = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), rockMat));
  mainRock.position.set(0, 0.65, 0);
  mainRock.scale.set(1.15, 0.82, 1.0);
  const sideRock = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), rockMat));
  sideRock.position.set(0.68, 0.4, 0.32);
  const shard1 = reg(new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72, 5), crystalMat));
  shard1.position.set(-0.28, 1.22, 0.18);
  shard1.rotation.z = 0.32;
  const shard2 = reg(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.54, 5), crystalMat));
  shard2.position.set(0.32, 1.05, -0.22);
  shard2.rotation.z = -0.45;
  body.add(mainRock, sideRock, shard1, shard2);

  return {
    root,
    body,
    flashMeshes,
    primaryDebrisColor: rockColor,
    secondaryDebrisColor: crystalColor,
  };
}

export function buildArenaEnvironment(
  scene: THREE.Scene,
  arenaRadius: number,
  arenaId: ArenaId,
  floorTextures: ArenaFloorTextureSet,
  stoneTex: THREE.Texture,
  shadowTex: THREE.Texture,
  isSoftwareGl: boolean,
  stoneSet?: StoneTextureSet,
  particleSpriteTex?: THREE.Texture,
  armorTex?: ArmorTextureSet,
): {
  envRoot: THREE.Group;
  pedestal: THREE.Group;
  monoliths: THREE.Group[];
  healingZones: HealingZoneVisual[];
  captureZones: CaptureZoneVisual[];
  stealthBushes: StealthBushVisual[];
  fireflies: THREE.Points;
  brazierFlames: THREE.Mesh[];
  lavaMoatMat: THREE.ShaderMaterial | null;
  skyMat: THREE.ShaderMaterial;
  volumetricMats: THREE.ShaderMaterial[];
  gothicLanternMats: THREE.MeshStandardMaterial[];
  gothicLanternHalos: THREE.MeshBasicMaterial[];
  groundMistMeshes: THREE.Mesh[];
  groundMistMat: THREE.MeshBasicMaterial | null;
  disposables: Array<{ dispose: () => void }>;
} {
  const arenaDef = getArenaDef(arenaId);
  const envRoot = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const volumetricMats: THREE.ShaderMaterial[] = [];

  // 1. AAA Animated Procedural Atmospheric Sky Dome (Biome Sun/Moon, Clouds, Stars, Aurora, Ember Haze)
  const skyOptions: SkyDomeOptions =
    arenaId === 'volcano'
      ? {
          sunDir: new THREE.Vector3(0.45, 0.26, -0.75),
          sunColorHex: 0xff7a3d,
          cloudColorHex: 0x5c2e28,
          cloudDensity: 0.68,
          starIntensity: 0.22,
          emberIntensity: 1.0,
        }
      : arenaId === 'frost'
        ? {
            sunDir: new THREE.Vector3(-0.55, 0.32, -0.68),
            sunColorHex: 0xdbeafe,
            cloudColorHex: 0x7ea6c8,
            cloudDensity: 0.45,
            starIntensity: 0.72,
            auroraIntensity: 1.0,
          }
        : arenaId === 'desert'
          ? {
              sunDir: new THREE.Vector3(0.62, 0.48, -0.52),
              sunColorHex: 0xffd584,
              cloudColorHex: 0xe6b980,
              cloudDensity: 0.34,
              starIntensity: 0.05,
            }
          : arenaId === 'swamp'
            ? {
                sunDir: new THREE.Vector3(-0.42, 0.35, -0.72),
                sunColorHex: 0xbef264,
                cloudColorHex: 0x3b593a,
                cloudDensity: 0.65,
                starIntensity: 0.28,
              }
            : arenaId === 'crypt'
              ? {
                  sunDir: new THREE.Vector3(-0.35, 0.46, -0.78),
                  sunColorHex: 0xd8b4fe,
                  cloudColorHex: 0x453264,
                  cloudDensity: 0.58,
                  starIntensity: 0.92,
                }
              : arenaId === 'olympus'
                ? {
                    sunDir: new THREE.Vector3(0.5, 0.56, -0.62),
                    sunColorHex: 0xfff3c4,
                    cloudColorHex: 0xe2ecfa,
                    cloudDensity: 0.62,
                    starIntensity: 0.08,
                  }
                : {
                    sunDir: new THREE.Vector3(0.52, 0.42, -0.65),
                    sunColorHex: 0xffe5a8,
                    cloudColorHex: 0x769ec4,
                    cloudDensity: 0.52,
                    starIntensity: 0.38,
                  };

  const skyGeo = new THREE.SphereGeometry(132, 32, 20);
  const skyMat = createSkyDomeMaterial(
    arenaDef.skyTopHex,
    arenaDef.skyMidHex,
    arenaDef.skyHorizonHex,
    skyOptions,
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  envRoot.add(skyDome);
  disposables.push(skyGeo, skyMat);

  // 2. Sculpted Multi-Level 3D Biome Terrain with 112x112 Relief, Slope/Elevation Vertex Shading & Sobel Normals
  const terrainSegs = isSoftwareGl ? 60 : 112;
  const groundGeo = new THREE.PlaneGeometry(216, 216, terrainSegs, terrainSegs);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = getArenaGroundHeight(arenaId, vx, vz);
    posAttr.setY(i, vy);
  }
  posAttr.needsUpdate = true;
  groundGeo.computeVertexNormals();

  // Compute elevation & slope-aware vertex colors (AO shadows in valleys, exposed rock/cliff tint on steep slopes, warm highlights on ridges)
  const normAttr = groundGeo.attributes.normal as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const maxH = Math.max(0.8, arenaDef.elevationHeight * 1.4);
  const lowTint = new THREE.Color(
    arenaId === 'volcano'
      ? 0x9c7c72
      : arenaId === 'frost'
        ? 0x8eaac8
        : arenaId === 'desert'
          ? 0xbda078
          : arenaId === 'swamp'
            ? 0x768f6c
            : arenaId === 'crypt'
              ? 0x7c7296
              : arenaId === 'olympus'
                ? 0xb4c0d0
                : 0x859c85,
  );
  const highTint = new THREE.Color(
    arenaId === 'volcano'
      ? 0xdec0a4
      : arenaId === 'frost'
        ? 0xdce4ee
        : arenaId === 'desert'
          ? 0xe8dcc4
          : arenaId === 'swamp'
            ? 0xbad29e
            : arenaId === 'crypt'
              ? 0xbdb2d6
              : arenaId === 'olympus'
                ? 0xe0e4ec
                : 0xd4e2c6,
  );
  const slopeTint = new THREE.Color(
    arenaId === 'volcano'
      ? 0x76493c
      : arenaId === 'frost'
        ? 0x679bc2
        : arenaId === 'desert'
          ? 0xaa7f4c
          : arenaId === 'olympus'
            ? 0xa4b0c4
            : 0x646b68,
  );
  const tmpCol = new THREE.Color();
  for (let i = 0; i < posAttr.count; i++) {
    const vy = posAttr.getY(i);
    const ny = normAttr.getY(i);
    const hNorm = Math.max(0, Math.min(1, vy / maxH));
    const slope = Math.max(0, Math.min(1, (1 - ny) * 4.5));
    tmpCol.copy(lowTint).lerp(highTint, hNorm);
    if (slope > 0.04) {
      tmpCol.lerp(slopeTint, slope * 0.58);
    }
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  groundGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const groundMat = new THREE.MeshPhysicalMaterial({
    map: floorTextures.map,
    normalMap: floorTextures.normalMap,
    normalScale: new THREE.Vector2(1.75, 1.75),
    roughnessMap: floorTextures.roughnessMap,
    vertexColors: true,
    roughness: arenaId === 'frost' ? 0.68 : arenaId === 'olympus' ? 0.66 : arenaId === 'swamp' ? 0.72 : 0.9,
    metalness: arenaId === 'frost' || arenaId === 'olympus' ? 0.06 : 0.02,
    clearcoat:
      arenaId === 'frost'
        ? 0.28
        : arenaId === 'swamp'
          ? 0.22
          : arenaId === 'olympus'
            ? 0.16
            : arenaId === 'crypt'
              ? 0.12
              : 0.0,
    clearcoatRoughness: arenaId === 'frost' ? 0.35 : 0.45,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  envRoot.add(ground);
  disposables.push(groundGeo, groundMat);

  // Biome Perimeter Ring (Animated GLSL Lava Moat in Volcano / Acid Moat in Swamp!)
  let lavaMoatMat: THREE.ShaderMaterial | null = null;
  const sampleEdgeY = getArenaGroundHeight(arenaId, arenaRadius, 0);
  if (arenaId === 'volcano') {
    const moatGeo = new THREE.RingGeometry(arenaRadius - 0.25, arenaRadius + 4.4, 72);
    lavaMoatMat = createLavaMoatMaterial();
    const moatMesh = new THREE.Mesh(moatGeo, lavaMoatMat);
    moatMesh.rotation.x = -Math.PI / 2;
    moatMesh.position.y = Math.max(0.05, sampleEdgeY * 0.65);
    envRoot.add(moatMesh);
    disposables.push(moatGeo, lavaMoatMat);
  } else if (arenaId === 'swamp') {
    const acidGeo = new THREE.RingGeometry(arenaRadius - 0.2, arenaRadius + 4.6, 72);
    const acidMat = new THREE.MeshStandardMaterial({
      color: 0x3f6212,
      emissive: 0x65a30d,
      emissiveIntensity: 0.68,
      roughness: 0.25,
      metalness: 0.15,
    });
    const acidMoat = new THREE.Mesh(acidGeo, acidMat);
    acidMoat.rotation.x = -Math.PI / 2;
    acidMoat.position.y = 0.05;
    envRoot.add(acidMoat);
    disposables.push(acidGeo, acidMat);
  }

  // Terrain-hugging 3D glowing perimeter border ribbon
  const ringPts: THREE.Vector3[] = [];
  const ringSteps = 84;
  for (let i = 0; i <= ringSteps; i++) {
    const a = (i / ringSteps) * Math.PI * 2;
    const rx = Math.cos(a) * arenaRadius;
    const rz = Math.sin(a) * arenaRadius;
    ringPts.push(new THREE.Vector3(rx, getArenaGroundHeight(arenaId, rx, rz) + 0.12, rz));
  }
  const ringCurve = new THREE.CatmullRomCurve3(ringPts, true);
  const ringGeo = new THREE.TubeGeometry(ringCurve, 96, 0.16, 6, true);
  const ringMat = new THREE.MeshBasicMaterial({
    color: arenaDef.ringHex,
    transparent: true,
    opacity: 0.65,
  });
  const arenaRing = new THREE.Mesh(ringGeo, ringMat);
  envRoot.add(arenaRing);
  disposables.push(ringGeo, ringMat);

  // 3. Ornate Central Runic Pedestal
  const pedestal = new THREE.Group();
  const pedColor =
    arenaId === 'volcano'
      ? 0x2c2023
      : arenaId === 'frost'
        ? 0x456987
        : arenaId === 'desert'
          ? 0x9b7444
          : arenaId === 'swamp'
            ? 0x2b4530
            : arenaId === 'crypt'
              ? 0x2d2240
              : arenaId === 'olympus'
                ? 0xdce4f0
                : 0x4b5563;
  const pedBaseGeo = new THREE.CylinderGeometry(2.75, 3.25, 0.24, 16);
  const pedMat = new THREE.MeshStandardMaterial({
    map: stoneSet?.map ?? stoneTex,
    normalMap: stoneSet?.normalMap ?? null,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: stoneSet?.roughnessMap ?? null,
    color: pedColor,
    roughness: arenaId === 'frost' || arenaId === 'olympus' ? 0.68 : 0.88,
    metalness: 0.06,
  });
  const pedBase = new THREE.Mesh(pedBaseGeo, pedMat);
  pedBase.position.y = 0.12;
  pedBase.receiveShadow = true;

  const pedTrimGeo = new THREE.TorusGeometry(2.72, 0.08, 10, 36);
  const pedTrimMat = new THREE.MeshPhysicalMaterial({
    color: arenaDef.ringHex,
    emissive: arenaDef.ringHex,
    emissiveIntensity: 0.38,
    roughness: 0.34,
    metalness: 0.86,
    clearcoat: 0.12,
  });
  const pedTrim = new THREE.Mesh(pedTrimGeo, pedTrimMat);
  pedTrim.rotation.x = Math.PI / 2;
  pedTrim.position.y = 0.24;

  // Volumetric Showcase Sanctuary Light Cone rising softly above the central pedestal
  const pedShaftGeo = new THREE.CylinderGeometry(2.15, 2.95, 7.6, 28, 1, true);
  const pedShaftMat = createVolumetricShaftMaterial(arenaDef.ringHex, 0.11);
  const pedShaft = new THREE.Mesh(pedShaftGeo, pedShaftMat);
  pedShaft.position.y = 4.0;
  volumetricMats.push(pedShaftMat);

  pedestal.add(pedBase, pedTrim, pedShaft);
  envRoot.add(pedestal);
  disposables.push(pedBaseGeo, pedMat, pedTrimGeo, pedTrimMat, pedShaftGeo, pedShaftMat);

  // 4. THREE ANCIENT HP RECOVERY SANCTUARIES (scaled by biome arenaRadius & grounded on 3D terrain)
  const scaleR = arenaRadius / 36;
  const healingZones: HealingZoneVisual[] = [];
  const healRadius = 3.8;
  const sanctuaryAngles = [Math.PI / 6, (5 * Math.PI) / 6, (3 * Math.PI) / 2];
  const sanctuaryDist = 17.5 * scaleR;

  const healFloorGeo = new THREE.PlaneGeometry(healRadius * 2, healRadius * 2);
  const healBeamGeo = new THREE.CylinderGeometry(healRadius * 0.62, healRadius * 0.88, 6.2, 24, 1, true);
  const shrineStoneGeo = new THREE.CylinderGeometry(0.68, 0.9, 0.55, 8);
  const shrineCrystalGeo = new THREE.OctahedronGeometry(0.46, 0);
  const shrineRingGeo = new THREE.TorusGeometry(0.76, 0.055, 8, 20);
  const shrineStoneMat = new THREE.MeshStandardMaterial({
    map: stoneSet?.map ?? stoneTex,
    normalMap: stoneSet?.normalMap ?? null,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: stoneSet?.roughnessMap ?? null,
    color: pedColor,
    roughness: 0.9,
    metalness: 0.04,
  });
  const shrineCrystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.68,
    roughness: 0.24,
    metalness: 0.18,
    clearcoat: 0.3,
  });
  disposables.push(
    healFloorGeo,
    healBeamGeo,
    shrineStoneGeo,
    shrineCrystalGeo,
    shrineRingGeo,
    shrineStoneMat,
    shrineCrystalMat,
  );

  for (const ang of sanctuaryAngles) {
    const hx = Math.cos(ang) * sanctuaryDist;
    const hz = Math.sin(ang) * sanctuaryDist;
    const hy = getArenaGroundHeight(arenaId, hx, hz);

    const group = new THREE.Group();
    group.position.set(hx, hy, hz);

    const groundMat = createHealingZoneGroundMaterial();
    const disc = new THREE.Mesh(healFloorGeo, groundMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.08;
    group.add(disc);

    const beamMat = createHealingBeamMaterial();
    const beam = new THREE.Mesh(healBeamGeo, beamMat);
    beam.position.y = 3.1;
    group.add(beam);

    const altarBase = new THREE.Mesh(shrineStoneGeo, shrineStoneMat);
    altarBase.position.y = 0.275;
    altarBase.castShadow = true;
    altarBase.receiveShadow = true;
    group.add(altarBase);

    const crystalMat = shrineCrystalMat.clone();
    const crystal = new THREE.Mesh(shrineCrystalGeo, crystalMat);
    crystal.position.y = 1.55;
    group.add(crystal);

    const ringMesh = new THREE.Mesh(shrineRingGeo, shrineCrystalMat);
    ringMesh.position.y = 1.55;
    group.add(ringMesh);

    let pointLight: THREE.PointLight | null = null;
    if (!isSoftwareGl) {
      pointLight = new THREE.PointLight(0x10b981, 0.95, 8.5, 2);
      pointLight.position.set(0, 2.0, 0);
      group.add(pointLight);
    }

    envRoot.add(group);
    disposables.push(groundMat, beamMat, crystalMat);

    healingZones.push({
      group,
      x: hx,
      z: hz,
      radius: healRadius,
      groundMat,
      beamMat,
      crystal,
      ringMesh,
      pointLight,
    });
  }

  // 4b. THREE INTERACTIVE 3D TERRITORIAL CAPTURE BEACONS (ZONE DE OCUPARE TERITORIALĂ)
  const captureZones: CaptureZoneVisual[] = [];
  const biomeRoster = getBiomeRoster(arenaId);
  const captureRadius = 4.2;
  const captureAngles = [Math.PI / 2, (7 * Math.PI) / 6, (11 * Math.PI) / 6];
  const captureDist = 15.2 * scaleR;

  const capDaisGeo = new THREE.CylinderGeometry(1.15, 1.48, 0.34, 8);
  const capMastGeo = new THREE.CylinderGeometry(0.11, 0.16, 4.1, 8);
  const capBaseRingGeo = new THREE.RingGeometry(captureRadius - 0.24, captureRadius, 40);
  const capFillGeo = new THREE.CircleGeometry(captureRadius - 0.26, 36);
  const capCrystalGeo = new THREE.OctahedronGeometry(0.42, 0);
  const capBeamGeo = new THREE.CylinderGeometry(0.32, 0.52, 6.8, 16, 1, true);
  const capBannerGeo = new THREE.BoxGeometry(1.25, 0.72, 0.06);
  const capBarGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.45, 6);
  const capPathTileGeo = new THREE.BoxGeometry(1.35, 0.07, 1.1);
  const capMetalMat = new THREE.MeshPhysicalMaterial({
    color: 0x94a3b8,
    roughness: 0.32,
    metalness: 0.85,
  });
  disposables.push(
    capDaisGeo,
    capMastGeo,
    capBaseRingGeo,
    capFillGeo,
    capCrystalGeo,
    capBeamGeo,
    capBannerGeo,
    capBarGeo,
    capPathTileGeo,
    capMetalMat,
  );

  for (let i = 0; i < captureAngles.length; i++) {
    const ang = captureAngles[i];
    const cx = Math.cos(ang) * captureDist;
    const cz = Math.sin(ang) * captureDist;
    const cy = getArenaGroundHeight(arenaId, cx, cz);

    const group = new THREE.Group();
    group.position.set(cx, cy, cz);

    const outerRingMat = new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const outerRing = new THREE.Mesh(capBaseRingGeo, outerRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.05;
    group.add(outerRing);

    const fillRingMat = new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const fillRing = new THREE.Mesh(capFillGeo, fillRingMat);
    fillRing.rotation.x = -Math.PI / 2;
    fillRing.position.y = 0.042;
    fillRing.scale.setScalar(0.06);
    group.add(fillRing);

    const dais = new THREE.Mesh(capDaisGeo, shrineStoneMat);
    dais.position.y = 0.17;
    dais.castShadow = true;
    dais.receiveShadow = true;
    const mast = new THREE.Mesh(capMastGeo, capMetalMat);
    mast.position.y = 2.15;
    mast.castShadow = true;
    group.add(dais, mast);

    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      emissive: 0x64748b,
      emissiveIntensity: 0.55,
      roughness: 0.24,
      metalness: 0.2,
      clearcoat: 0.3,
    });
    const crystal = new THREE.Mesh(capCrystalGeo, crystalMat);
    crystal.position.y = 4.65;
    group.add(crystal);

    const beamMat = createVolumetricShaftMaterial(0x94a3b8, 0.1);
    volumetricMats.push(beamMat);
    const beam = new THREE.Mesh(capBeamGeo, beamMat);
    beam.position.y = 3.5;
    group.add(beam);

    // Rising 3D Heraldic Territory Banner
    const banner = new THREE.Group();
    banner.position.set(0, 1.1, 0);
    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x334155,
      emissiveIntensity: 0.22,
      roughness: 0.78,
      metalness: 0.08,
    });
    const crossBar = new THREE.Mesh(capBarGeo, capMetalMat);
    crossBar.rotation.z = Math.PI / 2;
    crossBar.position.set(0.68, 0.36, 0);
    const cloth = new THREE.Mesh(capBannerGeo, bannerMat);
    cloth.position.set(0.7, 0, 0);
    cloth.castShadow = true;
    banner.add(crossBar, cloth);
    group.add(banner);

    let pointLight: THREE.PointLight | null = null;
    if (!isSoftwareGl) {
      pointLight = new THREE.PointLight(0x94a3b8, 0.75, 8.5, 2);
      pointLight.position.set(0, 4.2, 0);
      group.add(pointLight);
    }

    envRoot.add(group);
    disposables.push(outerRingMat, fillRingMat, crystalMat, bannerMat, beamMat);

    captureZones.push({
      group,
      x: cx,
      z: cz,
      radius: captureRadius,
      name: biomeRoster.territoryNames[i] ?? `Teritoriu ${i + 1}`,
      outerRingMat,
      fillRing,
      fillRingMat,
      crystal,
      crystalMat,
      banner,
      bannerMat,
      beam,
      beamMat,
      pointLight,
    });
  }

  // 4c. 3D Sculpted Radial Stone Pathways linking Central Pedestal to Sanctuaries & Territories
  const allPathAngles = [...sanctuaryAngles, ...captureAngles];
  const pathTileCount = allPathAngles.length * 5;
  const pathInst = new THREE.InstancedMesh(capPathTileGeo, pedMat, pathTileCount);
  pathInst.receiveShadow = true;
  const pathDummy = new THREE.Object3D();
  let pIdx = 0;
  for (const ang of allPathAngles) {
    for (let step = 0; step < 5; step++) {
      const dist = (4.4 + step * 2.15) * scaleR;
      const px = Math.cos(ang) * dist;
      const pz = Math.sin(ang) * dist;
      const py = getArenaGroundHeight(arenaId, px, pz);
      pathDummy.position.set(px, py + 0.035, pz);
      pathDummy.rotation.set(0, -ang + Math.PI / 2, 0);
      pathDummy.scale.set(0.95 + (step % 2) * 0.14, 1, 0.9 + (step % 2) * 0.12);
      pathDummy.updateMatrix();
      pathInst.setMatrixAt(pIdx++, pathDummy.matrix);
    }
  }
  pathInst.instanceMatrix.needsUpdate = true;
  pathInst.computeBoundingSphere();
  envRoot.add(pathInst);

  // 5. SIX INTERACTIVE HUNT ROYALE STEALTH CAMOUFLAGE BUSHES
  const stealthBushes: StealthBushVisual[] = [];
  const bushRadius = 2.15;
  const bushPositions: Array<[number, number]> = [
    [9.2 * scaleR, 0],
    [-9.2 * scaleR, 0],
    [0, 10.2 * scaleR],
    [0, -10.2 * scaleR],
    [16.5 * scaleR, -9.8 * scaleR],
    [-16.5 * scaleR, 9.8 * scaleR],
  ];
  const bushColorA =
    arenaId === 'volcano'
      ? 0x3b2220
      : arenaId === 'frost'
        ? 0x5c8fa8
        : arenaId === 'desert'
          ? 0x557a3b
          : arenaId === 'swamp'
            ? 0x2b4c1d
            : arenaId === 'crypt'
              ? 0x2e1f47
              : arenaId === 'olympus'
                ? 0x2d6a4f
                : 0x166534;
  const bushColorB =
    arenaId === 'volcano'
      ? 0x7c2d12
      : arenaId === 'frost'
        ? 0x9bd3ec
        : arenaId === 'desert'
          ? 0x7ca146
          : arenaId === 'swamp'
            ? 0x84cc16
            : arenaId === 'crypt'
              ? 0x7e22ce
              : arenaId === 'olympus'
                ? 0xeab308
                : 0x22c55e;

  const bushMatA = new THREE.MeshStandardMaterial({
    color: bushColorA,
    map: armorTex?.barkMap ?? null,
    normalMap: armorTex?.barkNormalMap ?? null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.88,
  });
  const bushMatB = new THREE.MeshStandardMaterial({
    color: bushColorB,
    map: armorTex?.fabricMap ?? null,
    normalMap: armorTex?.fabricNormalMap ?? null,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.8,
  });
  const bushRingGeo = new THREE.RingGeometry(bushRadius - 0.14, bushRadius, 28);
  const bushRingMat = new THREE.MeshBasicMaterial({
    color: bushColorB,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const bushTuftGeo = new THREE.ConeGeometry(0.68, 1.32, 6);
  const bushClumpGeo = new THREE.DodecahedronGeometry(0.64, 0);
  disposables.push(bushMatA, bushMatB, bushRingGeo, bushRingMat, bushTuftGeo, bushClumpGeo);

  for (const [bx, bz] of bushPositions) {
    const bg = new THREE.Group();
    bg.position.set(bx, getArenaGroundHeight(arenaId, bx, bz), bz);

    const ring = new THREE.Mesh(bushRingGeo, bushRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    bg.add(ring);

    for (let t = 0; t < 7; t++) {
      const a = (t / 7) * Math.PI * 2 + (t % 2) * 0.25;
      const r = t === 0 ? 0.1 : 0.72 + (t % 3) * 0.25;
      const tuft = new THREE.Mesh(
        t % 2 === 0 ? bushTuftGeo : bushClumpGeo,
        t % 2 === 0 ? bushMatA : bushMatB,
      );
      tuft.position.set(Math.cos(a) * r, t % 2 === 0 ? 0.62 : 0.48, Math.sin(a) * r);
      tuft.rotation.y = a;
      tuft.scale.setScalar(0.85 + (t % 3) * 0.16);
      tuft.castShadow = true;
      tuft.receiveShadow = true;
      bg.add(tuft);
    }

    envRoot.add(bg);
    stealthBushes.push({ group: bg, x: bx, z: bz, radius: bushRadius });
  }

  // 6. Six Composite Biome Monoliths / Obelisks
  const monoliths: THREE.Group[] = [];
  const monoPositions: Array<[number, number]> = [
    [13.5 * scaleR, 13.5 * scaleR],
    [-13.5 * scaleR, 13.5 * scaleR],
    [13.5 * scaleR, -13.5 * scaleR],
    [-13.5 * scaleR, -13.5 * scaleR],
    [23.5 * scaleR, 0],
    [-23.5 * scaleR, 0],
  ];
  const monoStoneMat = new THREE.MeshPhysicalMaterial({
    map:
      arenaId === 'frost'
        ? (armorTex?.iceCrystalMap ?? stoneSet?.map ?? stoneTex)
        : arenaId === 'olympus'
          ? (armorTex?.celestialMarbleMap ?? stoneSet?.map ?? stoneTex)
          : arenaId === 'volcano'
            ? (armorTex?.abyssalRuneMap ?? stoneSet?.map ?? stoneTex)
            : (stoneSet?.map ?? stoneTex),
    normalMap:
      arenaId === 'frost'
        ? (armorTex?.iceCrystalNormalMap ?? stoneSet?.normalMap ?? null)
        : arenaId === 'olympus'
          ? (armorTex?.celestialMarbleNormalMap ?? stoneSet?.normalMap ?? null)
          : arenaId === 'volcano'
            ? (armorTex?.abyssalRuneNormalMap ?? stoneSet?.normalMap ?? null)
            : (stoneSet?.normalMap ?? null),
    normalScale: new THREE.Vector2(1.28, 1.28),
    roughnessMap:
      arenaId === 'frost'
        ? (armorTex?.iceCrystalRoughnessMap ?? stoneSet?.roughnessMap ?? null)
        : (stoneSet?.roughnessMap ?? null),
    color: pedColor,
    roughness: arenaId === 'frost' ? 0.32 : arenaId === 'olympus' ? 0.44 : 0.86,
    metalness: arenaId === 'frost' ? 0.14 : arenaId === 'olympus' ? 0.14 : 0.1,
    clearcoat: arenaId === 'frost' ? 0.56 : arenaId === 'olympus' ? 0.24 : 0.0,
    iridescence: arenaId === 'frost' ? 0.28 : 0.0,
  });
  const monoRuneMat = new THREE.MeshStandardMaterial({
    color: arenaDef.runeHex,
    emissive: arenaDef.runeHex,
    emissiveIntensity: 1.05,
    roughness: 0.24,
  });
  const plinthGeo = new THREE.CylinderGeometry(1.18, 1.42, 0.48, arenaId === 'desert' ? 4 : 6);
  const shaftGeo = new THREE.CylinderGeometry(
    arenaId === 'desert' ? 0.48 : 0.65,
    0.9,
    arenaId === 'desert' ? 3.2 : 2.8,
    arenaId === 'desert' ? 4 : 6,
  );
  const collarGeo = new THREE.TorusGeometry(0.84, 0.08, 8, 12);
  const crystalGeo = new THREE.OctahedronGeometry(0.46, 0);
  disposables.push(monoStoneMat, monoRuneMat, plinthGeo, shaftGeo, collarGeo, crystalGeo);

  for (const [mx, mz] of monoPositions) {
    const g = new THREE.Group();
    g.position.set(mx, getArenaGroundHeight(arenaId, mx, mz), mz);
    g.add(createContactShadowMesh(shadowTex, 1.55));
    const plinth = new THREE.Mesh(plinthGeo, monoStoneMat);
    plinth.position.y = 0.24;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const shaft = new THREE.Mesh(shaftGeo, monoStoneMat);
    shaft.position.y = arenaId === 'desert' ? 1.95 : 1.75;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    const collar = new THREE.Mesh(collarGeo, monoRuneMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 2.95;
    const crystal = new THREE.Mesh(crystalGeo, monoRuneMat);
    crystal.position.y = 3.82;
    g.add(plinth, shaft, collar, crystal);
    g.userData.crystal = crystal;
    g.userData.radius = 1.25;
    envRoot.add(g);
    monoliths.push(g);
  }

  // 7. Perimeter Glowing Rune Braziers
  const brazierFlames: THREE.Mesh[] = [];
  const brazierBaseGeo = new THREE.CylinderGeometry(0.42, 0.62, 1.5, 8);
  const brazierBowlGeo = new THREE.CylinderGeometry(0.72, 0.35, 0.42, 8);
  const flameGeo = new THREE.OctahedronGeometry(0.42, 1);
  const flameMat = new THREE.MeshStandardMaterial({
    color: arenaDef.flameHex,
    emissive: arenaDef.flameEmissiveHex,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });
  disposables.push(brazierBaseGeo, brazierBowlGeo, flameGeo, flameMat);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const bx = Math.cos(a) * (arenaRadius + 1.2);
    const bz = Math.sin(a) * (arenaRadius + 1.2);
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    const base = new THREE.Mesh(brazierBaseGeo, monoStoneMat);
    base.position.y = 0.75;
    const bowl = new THREE.Mesh(brazierBowlGeo, pedTrimMat);
    bowl.position.y = 1.65;
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = 2.15;
    bg.add(base, bowl, flame);
    envRoot.add(bg);
    brazierFlames.push(flame);
  }

  // 8. Biome Perimeter Flora / Obsidian Spires / Ice Crystals / Desert Palms (InstancedMesh)
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();

  if (arenaId === 'volcano') {
    // Jagged Volcanic Obsidian Spires with molten tips
    const spireCount = 74;
    const spireGeo = new THREE.ConeGeometry(1.15, 5.4, 5);
    const spireMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.28,
    });
    const spireInst = new THREE.InstancedMesh(spireGeo, spireMat, spireCount);
    spireInst.castShadow = true;
    spireInst.receiveShadow = true;
    for (let i = 0; i < spireCount; i++) {
      const angle = (i / spireCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      const dist = arenaRadius + 4.8 + Math.random() * 24;
      const s = 0.7 + Math.random() * 1.15;
      dummy.position.set(Math.cos(angle) * dist, 2.2 * s, Math.sin(angle) * dist);
      dummy.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.25);
      dummy.scale.set(s * 0.85, s * 1.25, s * 0.85);
      dummy.updateMatrix();
      spireInst.setMatrixAt(i, dummy.matrix);
      const v = 0.14 + Math.random() * 0.14;
      c.setRGB(v * 1.35, v * 0.82, v * 0.82);
      spireInst.setColorAt(i, c);
    }
    spireInst.instanceMatrix.needsUpdate = true;
    if (spireInst.instanceColor) spireInst.instanceColor.needsUpdate = true;
    spireInst.computeBoundingSphere();
    envRoot.add(spireInst);
    disposables.push(spireGeo, spireMat);
  } else if (arenaId === 'swamp') {
    // Giant Bioluminescent Mushroom Forest around the Poison Marsh perimeter
    const mushCount = 68;
    const stalkGeo = new THREE.CylinderGeometry(0.34, 0.52, 3.2, 8);
    const stalkMat = new THREE.MeshStandardMaterial({ color: 0xb7c29f, roughness: 0.84 });
    const capGeo = new THREE.SphereGeometry(2.15, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x3f6212,
      emissiveIntensity: 0.42,
      roughness: 0.55,
    });
    const stalkInst = new THREE.InstancedMesh(stalkGeo, stalkMat, mushCount);
    const capInst = new THREE.InstancedMesh(capGeo, capMat, mushCount);
    stalkInst.castShadow = true;
    capInst.castShadow = true;
    for (let i = 0; i < mushCount; i++) {
      const angle = (i / mushCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
      const dist = arenaRadius + 5.2 + Math.random() * 22;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const s = 0.72 + Math.random() * 0.85;
      dummy.position.set(x, 1.55 * s, z);
      dummy.rotation.set((Math.random() - 0.5) * 0.18, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.18);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      stalkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 2.9 * s, z);
      dummy.scale.set(s * 1.1, s * 0.82, s * 1.1);
      dummy.updateMatrix();
      capInst.setMatrixAt(i, dummy.matrix);
      if (i % 3 === 0) c.setHSL(0.78, 0.52, 0.36);
      else c.setHSL(0.26 + (Math.random() - 0.5) * 0.06, 0.65, 0.34 + Math.random() * 0.12);
      capInst.setColorAt(i, c);
    }
    stalkInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    if (capInst.instanceColor) capInst.instanceColor.needsUpdate = true;
    stalkInst.computeBoundingSphere();
    capInst.computeBoundingSphere();
    envRoot.add(stalkInst, capInst);
    disposables.push(stalkGeo, stalkMat, capGeo, capMat);
  } else if (arenaId === 'crypt') {
    // Perimeter Gothic Tombstones & Iron Necropolis Spires
    const tombCount = 72;
    const tombGeo = new THREE.BoxGeometry(1.5, 3.6, 0.6);
    const tombMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.22,
    });
    const tombInst = new THREE.InstancedMesh(tombGeo, tombMat, tombCount);
    tombInst.castShadow = true;
    tombInst.receiveShadow = true;
    for (let i = 0; i < tombCount; i++) {
      const angle = (i / tombCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      const dist = arenaRadius + 3.6 + Math.random() * 22;
      const s = 0.72 + Math.random() * 0.95;
      dummy.position.set(Math.cos(angle) * dist, 1.65 * s, Math.sin(angle) * dist);
      dummy.rotation.set((Math.random() - 0.5) * 0.18, -angle + Math.PI / 2, (Math.random() - 0.5) * 0.18);
      dummy.scale.set(s, s * (0.9 + Math.random() * 0.5), s);
      dummy.updateMatrix();
      tombInst.setMatrixAt(i, dummy.matrix);
      const v = 0.22 + Math.random() * 0.16;
      c.setRGB(v * 0.92, v * 0.8, v * 1.25);
      tombInst.setColorAt(i, c);
    }
    tombInst.instanceMatrix.needsUpdate = true;
    if (tombInst.instanceColor) tombInst.instanceColor.needsUpdate = true;
    tombInst.computeBoundingSphere();
    envRoot.add(tombInst);
    disposables.push(tombGeo, tombMat);
  } else if (arenaId === 'olympus') {
    // Floating Olympus Sky-Cloud Ring + Perimeter Fluted Marble Columns
    const cloudCount = 48;
    const cloudGeo = new THREE.DodecahedronGeometry(2.6, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.12,
      roughness: 0.92,
    });
    const cloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
    for (let i = 0; i < cloudCount; i++) {
      const angle = (i / cloudCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      const dist = arenaRadius + 5.0 + Math.random() * 20;
      const s = 0.9 + Math.random() * 1.25;
      dummy.position.set(Math.cos(angle) * dist, 0.9 + (i % 3) * 1.4, Math.sin(angle) * dist);
      dummy.rotation.set(0, Math.random() * Math.PI, 0);
      dummy.scale.set(s * 1.45, s * 0.55, s * 1.2);
      dummy.updateMatrix();
      cloudInst.setMatrixAt(i, dummy.matrix);
    }
    cloudInst.instanceMatrix.needsUpdate = true;
    cloudInst.computeBoundingSphere();
    envRoot.add(cloudInst);
    disposables.push(cloudGeo, cloudMat);
  } else {
    const treeCount = 86;
    const trunkGeo = new THREE.CylinderGeometry(
      arenaId === 'desert' ? 0.2 : 0.28,
      arenaId === 'desert' ? 0.34 : 0.44,
      arenaId === 'desert' ? 3.2 : 2.0,
      7,
    );
    const trunkMat = new THREE.MeshStandardMaterial({
      color: arenaId === 'desert' ? 0x9b6538 : arenaId === 'frost' ? 0x5c5056 : 0x7c5434,
      map: armorTex?.barkMap ?? null,
      normalMap: armorTex?.barkNormalMap ?? null,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: armorTex?.barkRoughnessMap ?? null,
      roughness: 0.92,
    });
    const canopyLowGeo =
      arenaId === 'desert'
        ? new THREE.CylinderGeometry(2.1, 0.25, 0.65, 7)
        : new THREE.ConeGeometry(1.85, 3.2, 7);
    const canopyHighGeo =
      arenaId === 'desert'
        ? new THREE.ConeGeometry(1.45, 0.9, 7)
        : new THREE.ConeGeometry(1.3, 2.6, 7);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: armorTex?.featherMap ?? armorTex?.fabricMap ?? null,
      normalMap: armorTex?.barkNormalMap ?? armorTex?.fabricNormalMap ?? null,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: arenaId === 'frost' ? 0.56 : 0.84,
    });

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const canopyLowInst = new THREE.InstancedMesh(canopyLowGeo, canopyMat, treeCount);
    const canopyHighInst = new THREE.InstancedMesh(canopyHighGeo, canopyMat, treeCount);
    trunkInst.castShadow = true;
    canopyLowInst.castShadow = true;
    canopyLowInst.receiveShadow = true;
    canopyHighInst.castShadow = true;

    for (let i = 0; i < treeCount; i++) {
      const angle = (i / treeCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      const dist = arenaRadius + 3.2 + Math.random() * 24;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const s = 0.85 + Math.random() * 0.52;

      dummy.position.set(x, (arenaId === 'desert' ? 1.55 : 1.0) * s, z);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, arenaId === 'desert' ? (Math.random() - 0.5) * 0.18 : 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, (arenaId === 'desert' ? 3.25 : 2.8) * s, z);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
      dummy.scale.set(s, s * 1.1, s);
      dummy.updateMatrix();
      canopyLowInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, (arenaId === 'desert' ? 3.85 : 4.55) * s, z);
      dummy.scale.set(s, s * 1.1, s);
      dummy.updateMatrix();
      canopyHighInst.setMatrixAt(i, dummy.matrix);

      if (arenaId === 'frost') {
        c.setHSL(0.56 + (Math.random() - 0.5) * 0.04, 0.42, 0.28 + Math.random() * 0.08);
        canopyLowInst.setColorAt(i, c);
        c.setHSL(0.55, 0.55, 0.72 + Math.random() * 0.14);
        canopyHighInst.setColorAt(i, c);
      } else if (arenaId === 'desert') {
        c.setHSL(0.28 + (Math.random() - 0.5) * 0.05, 0.44, 0.25 + Math.random() * 0.09);
        canopyLowInst.setColorAt(i, c);
        c.offsetHSL(0.02, 0.05, 0.06);
        canopyHighInst.setColorAt(i, c);
      } else {
        c.setHSL(0.39 + (Math.random() - 0.5) * 0.06, 0.48, 0.19 + Math.random() * 0.08);
        canopyLowInst.setColorAt(i, c);
        c.offsetHSL(0.01, 0.04, 0.04);
        canopyHighInst.setColorAt(i, c);
      }
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyLowInst.instanceMatrix.needsUpdate = true;
    canopyHighInst.instanceMatrix.needsUpdate = true;
    if (canopyLowInst.instanceColor) canopyLowInst.instanceColor.needsUpdate = true;
    if (canopyHighInst.instanceColor) canopyHighInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    canopyLowInst.computeBoundingSphere();
    canopyHighInst.computeBoundingSphere();
    envRoot.add(trunkInst, canopyLowInst, canopyHighInst);
    disposables.push(trunkGeo, trunkMat, canopyLowGeo, canopyHighGeo, canopyMat);
  }

  // 8b. BESPOKE SIGNATURE 3D ARCHITECTURAL LANDMARKS PER ARENA (Every arena unmistakably unique!)
  const landmarkCount = arenaId === 'olympus' ? 6 : 4;
  const landmarkColGeo = new THREE.CylinderGeometry(
    arenaId === 'olympus' ? 0.62 : 0.72,
    arenaId === 'olympus' ? 0.72 : 0.88,
    arenaId === 'olympus' ? 7.6 : 6.2,
    arenaId === 'olympus' ? 12 : 6,
  );
  const landmarkBeamGeo = new THREE.BoxGeometry(6.8, 1.05, 1.45);
  const pyramidGeo = new THREE.ConeGeometry(8.5, 11.5, 4);
  const pyramidCapGeo = new THREE.ConeGeometry(2.1, 2.8, 4);
  const iceShardGeo = new THREE.ConeGeometry(1.5, 8.8, 5);
  disposables.push(landmarkColGeo, landmarkBeamGeo, pyramidGeo, pyramidCapGeo, iceShardGeo);

  for (let i = 0; i < landmarkCount; i++) {
    const a = (i / landmarkCount) * Math.PI * 2;
    const dist = arenaRadius + (arenaId === 'desert' ? 9.5 : 3.2);
    const lg = new THREE.Group();
    lg.position.set(Math.cos(a) * dist, 0, Math.sin(a) * dist);
    lg.rotation.y = -a + Math.PI / 2;

    if (arenaId === 'desert') {
      // Monumental Pharaoh Sandstone Pyramids with Glowing Golden Capstones
      const pyr = new THREE.Mesh(pyramidGeo, monoStoneMat);
      pyr.position.y = 5.75;
      pyr.rotation.y = Math.PI / 4;
      pyr.castShadow = true;
      const cap = new THREE.Mesh(pyramidCapGeo, pedTrimMat);
      cap.position.y = 10.6;
      cap.rotation.y = Math.PI / 4;
      lg.add(pyr, cap);
    } else if (arenaId === 'frost') {
      // Towering Faceted Glacial Crystal Archways
      const leftIce = new THREE.Mesh(iceShardGeo, monoStoneMat);
      leftIce.position.set(-2.5, 4.0, 0);
      leftIce.rotation.z = -0.22;
      const rightIce = new THREE.Mesh(iceShardGeo, monoStoneMat);
      rightIce.position.set(2.5, 4.0, 0);
      rightIce.rotation.z = 0.22;
      const gem = new THREE.Mesh(crystalGeo, monoRuneMat);
      gem.scale.setScalar(1.8);
      gem.position.set(0, 6.4, 0);
      lg.add(leftIce, rightIce, gem);
    } else {
      // Monumental Stone Ruin Arches (Sanctuary), Obsidian Gates (Volcano), Mossy Totem Arches (Swamp),
      // Gothic Crypt Gates (Crypt), or Fluted Marble Greek Temple Colonnades (Olympus)
      const colL = new THREE.Mesh(landmarkColGeo, monoStoneMat);
      colL.position.set(-2.6, arenaId === 'olympus' ? 3.8 : 3.1, 0);
      colL.castShadow = true;
      const colR = new THREE.Mesh(landmarkColGeo, monoStoneMat);
      colR.position.set(2.6, arenaId === 'olympus' ? 3.8 : 3.1, 0);
      colR.castShadow = true;
      const beam = new THREE.Mesh(landmarkBeamGeo, monoStoneMat);
      beam.position.set(0, arenaId === 'olympus' ? 7.8 : 6.4, 0);
      beam.castShadow = true;
      const crest = new THREE.Mesh(crystalGeo, monoRuneMat);
      crest.scale.setScalar(1.55);
      crest.position.set(0, arenaId === 'olympus' ? 9.1 : 7.6, 0);
      lg.add(colL, colR, beam, crest);

      if (arenaId === 'olympus') {
        const pediment = new THREE.Mesh(pyramidCapGeo, pedTrimMat);
        pediment.scale.set(2.6, 0.72, 0.65);
        pediment.rotation.y = Math.PI / 4;
        pediment.position.set(0, 8.95, 0);
        lg.add(pediment);
      }
    }
    envRoot.add(lg);
  }

  // 9. Perimeter Cliffs / Rock Outcrops + Multi-Layered Distant Horizon Silhouette Ring
  const rockCount = 54;
  const rockGeo = new THREE.DodecahedronGeometry(1.3, 0);
  const rockMat = new THREE.MeshPhysicalMaterial({
    map:
      arenaId === 'frost'
        ? (armorTex?.iceCrystalMap ?? stoneSet?.map ?? stoneTex)
        : arenaId === 'olympus'
          ? (armorTex?.celestialMarbleMap ?? stoneSet?.map ?? stoneTex)
          : (stoneSet?.map ?? stoneTex),
    normalMap:
      arenaId === 'frost'
        ? (armorTex?.iceCrystalNormalMap ?? stoneSet?.normalMap ?? null)
        : arenaId === 'olympus'
          ? (armorTex?.celestialMarbleNormalMap ?? stoneSet?.normalMap ?? null)
          : (stoneSet?.normalMap ?? null),
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap:
      arenaId === 'frost'
        ? (armorTex?.iceCrystalRoughnessMap ?? stoneSet?.roughnessMap ?? null)
        : (stoneSet?.roughnessMap ?? null),
    color: 0xffffff,
    roughness: arenaId === 'frost' ? 0.34 : arenaId === 'olympus' ? 0.46 : 0.9,
    clearcoat: arenaId === 'frost' ? 0.48 : arenaId === 'olympus' ? 0.16 : 0,
  });
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  for (let i = 0; i < rockCount; i++) {
    const angle = (i / rockCount) * Math.PI * 2 + 0.08;
    const dist = arenaRadius + (arenaId === 'volcano' || arenaId === 'swamp' ? 4.8 : 1.8) + Math.random() * 14;
    const sx = 0.85 + Math.random() * 1.3;
    const sy = 0.7 + Math.random() * 1.15;
    dummy.position.set(Math.cos(angle) * dist, 0.45 * sy, Math.sin(angle) * dist);
    dummy.rotation.set(Math.random(), Math.random(), Math.random());
    dummy.scale.set(sx, sy, sx);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);

    const shade = 0.26 + Math.random() * 0.16;
    if (arenaId === 'volcano') c.setRGB(shade * 1.1, shade * 0.65, shade * 0.68);
    else if (arenaId === 'frost') c.setRGB(shade * 0.9, shade * 1.25, shade * 1.55);
    else if (arenaId === 'desert') c.setRGB(shade * 1.75, shade * 1.32, shade * 0.85);
    else if (arenaId === 'swamp') c.setRGB(shade * 0.65, shade * 1.05, shade * 0.62);
    else if (arenaId === 'crypt') c.setRGB(shade * 0.82, shade * 0.68, shade * 1.15);
    else if (arenaId === 'olympus') c.setRGB(shade * 1.95, shade * 1.98, shade * 2.1);
    else c.setRGB(shade, shade * 1.04, shade * 1.14);
    rockInst.setColorAt(i, c);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  envRoot.add(rockInst);
  disposables.push(rockGeo, rockMat);

  // Multi-Layered Distant Biome Horizon Silhouette Ring (vast AAA panoramic depth)
  const peakCount = 34;
  const peakGeo =
    arenaId === 'desert'
      ? new THREE.ConeGeometry(11.5, 16, 4)
      : arenaId === 'crypt'
        ? new THREE.ConeGeometry(5.8, 24, 6)
        : arenaId === 'olympus'
          ? new THREE.CylinderGeometry(5.5, 8.2, 20, 8)
          : new THREE.ConeGeometry(10.5, 22, 5);
  const peakMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(arenaDef.skyHorizonHex).lerp(new THREE.Color(pedColor), 0.35),
    roughness: 0.94,
    metalness: 0.06,
  });
  const peakInst = new THREE.InstancedMesh(peakGeo, peakMat, peakCount);
  for (let i = 0; i < peakCount; i++) {
    const a = (i / peakCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
    const outerLayer = i % 2 === 0;
    const dist = (outerLayer ? 78 : 62) + Math.random() * 14;
    const s = (outerLayer ? 1.15 : 0.72) + Math.random() * 0.65;
    dummy.position.set(Math.cos(a) * dist, (outerLayer ? 8.5 : 5.4) * s, Math.sin(a) * dist);
    dummy.rotation.set(0, Math.random() * Math.PI, 0);
    dummy.scale.set(s * 1.35, s * (outerLayer ? 1.18 : 0.92), s * 1.25);
    dummy.updateMatrix();
    peakInst.setMatrixAt(i, dummy.matrix);
  }
  peakInst.instanceMatrix.needsUpdate = true;
  peakInst.computeBoundingSphere();
  envRoot.add(peakInst);
  disposables.push(peakGeo, peakMat);

  // 10. AAA Soft-Sprite Atmospheric Biome Weather Motes (Snowflakes, Rising Embers, Fireflies, Arcane Wisps)
  const moteCount = 220;
  const motePos = new Float32Array(moteCount * 3);
  const moteColors = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 2 + Math.random() * (arenaRadius + 10);
    motePos[i * 3] = Math.cos(a) * r;
    motePos[i * 3 + 1] = 0.5 + Math.random() * 8.5;
    motePos[i * 3 + 2] = Math.sin(a) * r;

    const palettePick = i % 3;
    c.setHex(arenaDef.moteColors[palettePick]);
    moteColors[i * 3] = c.r;
    moteColors[i * 3 + 1] = c.g;
    moteColors[i * 3 + 2] = c.b;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('color', new THREE.BufferAttribute(moteColors, 3));
  const moteMat = new THREE.PointsMaterial({
    size: arenaId === 'frost' ? 0.54 : arenaId === 'volcano' ? 0.46 : 0.42,
    map: particleSpriteTex ?? null,
    alphaTest: 0.01,
    vertexColors: true,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const fireflies = new THREE.Points(moteGeo, moteMat);
  envRoot.add(fireflies);
  disposables.push(moteGeo, moteMat);

  // 11. League of Legends MOBA Rift Architecture — Dramatically Differentiated Realistic Biome Editions
  //     Every arena features unique lane roads, sculpted 3D river bridges, biome pit monuments,
  //     architecturally distinct team bases, and bespoke biome ambush cover.
  const mobaLayout = getMobaMapLayout(arenaRadius);

  // 11a. Biome-Unique MOBA Lane Roads (Boardwalk Timber in Swamp, White Marble Boulevard in Olympus,
  //      Basalt + Lava Grates in Volcano, Glacial Ice Slabs in Frost, Gold-Inlaid Sandstone in Desert,
  //      Gothic Slate in Crypt, Mossy Flagstones in Sanctuary)
  const lanePaverTransforms: Array<{ x: number; y: number; z: number; rotY: number; sx: number; sz: number }> = [];
  const laneCurbTransforms: Array<{ x: number; y: number; z: number; rotY: number }> = [];
  const laneKeys: Array<'top' | 'mid' | 'bot'> = ['top', 'mid', 'bot'];
  const isBoardwalkBiome = arenaId === 'swamp';
  const isRectTileBiome = arenaId === 'desert' || arenaId === 'olympus' || arenaId === 'crypt';
  for (const laneKey of laneKeys) {
    const pts = mobaLayout.lanes[laneKey];
    for (let s = 0; s < pts.length - 1; s++) {
      const a = pts[s];
      const b = pts[s + 1];
      const segLen = Math.hypot(b.x - a.x, b.z - a.z);
      const stepDist = isBoardwalkBiome ? 1.35 : isRectTileBiome ? 1.85 : 1.95;
      const steps = Math.max(2, Math.floor(segLen / stepDist));
      const dirAngle = Math.atan2(b.x - a.x, b.z - a.z);
      const perpX = Math.cos(dirAngle);
      const perpZ = -Math.sin(dirAngle);
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps;
        const cx = a.x + (b.x - a.x) * t;
        const cz = a.z + (b.z - a.z) * t;
        // Keep central 4.45m title showcase pedestal pristine
        if (Math.hypot(cx, cz) < 4.45) continue;

        if (isBoardwalkBiome) {
          // Elevated weathered swamp timber boardwalk planks spanning the lane width
          const py = getArenaGroundHeight(arenaId, cx, cz);
          lanePaverTransforms.push({
            x: cx,
            y: py + 0.16,
            z: cz,
            rotY: dirAngle + ((k % 3) - 1) * 0.03,
            sx: 1.0,
            sz: 1.0,
          });
          if (k % 3 === 0) {
            for (const side of [-1.88, 1.88]) {
              const px = cx + perpX * side;
              const pz = cz + perpZ * side;
              laneCurbTransforms.push({
                x: px,
                y: getArenaGroundHeight(arenaId, px, pz) + 0.34,
                z: pz,
                rotY: dirAngle,
              });
            }
          }
        } else {
          for (const side of [-0.95, 0.95]) {
            const px = cx + perpX * side;
            const pz = cz + perpZ * side;
            const py = getArenaGroundHeight(arenaId, px, pz);
            lanePaverTransforms.push({
              x: px,
              y: py + 0.045,
              z: pz,
              rotY: dirAngle + (isRectTileBiome ? 0 : (k + s) % 2 === 0 ? 0.07 : -0.07),
              sx: isRectTileBiome ? 1.0 : 1.48 + ((k * 7) % 3) * 0.1,
              sz: isRectTileBiome ? 1.0 : 1.38 + ((k * 5) % 3) * 0.08,
            });
          }
          // Biome lane edge curb accents (Lava grates, Golden marble trim, Crypt iron posts, Snowbanks)
          if (k % 3 === 0) {
            const curbSide = arenaId === 'volcano' ? 0 : (k % 6 === 0 ? -2.05 : 2.05);
            const px = cx + perpX * curbSide;
            const pz = cz + perpZ * curbSide;
            laneCurbTransforms.push({
              x: px,
              y: getArenaGroundHeight(arenaId, px, pz) + (arenaId === 'volcano' ? 0.08 : 0.24),
              z: pz,
              rotY: dirAngle,
            });
          }
        }
      }
    }
  }

  if (lanePaverTransforms.length > 0) {
    const paverGeo = isBoardwalkBiome
      ? new THREE.BoxGeometry(3.6, 0.16, 1.08)
      : isRectTileBiome
        ? new THREE.BoxGeometry(1.78, 0.14, 1.72)
        : arenaId === 'frost'
          ? new THREE.CylinderGeometry(0.78, 0.88, 0.16, 5)
          : new THREE.CylinderGeometry(0.76, 0.84, 0.14, 6);
    const paverTint =
      arenaId === 'volcano'
        ? 0x2c2424
        : arenaId === 'frost'
          ? 0x7cb3d4
          : arenaId === 'desert'
            ? 0xb89662
            : arenaId === 'swamp'
              ? 0x6b5139
              : arenaId === 'crypt'
                ? 0x3b354c
                : arenaId === 'olympus'
                  ? 0xe0e5ee
                  : 0x6c756c;
    const paverMat = new THREE.MeshPhysicalMaterial({
      color: paverTint,
      map: isBoardwalkBiome
        ? (armorTex?.woodPlankMap ?? stoneSet?.map ?? stoneTex)
        : arenaId === 'olympus'
          ? (armorTex?.celestialMarbleMap ?? stoneSet?.map ?? stoneTex)
          : (stoneSet?.map ?? stoneTex),
      normalMap: isBoardwalkBiome
        ? (armorTex?.woodPlankNormalMap ?? stoneSet?.normalMap ?? null)
        : arenaId === 'olympus'
          ? (armorTex?.celestialMarbleNormalMap ?? stoneSet?.normalMap ?? null)
          : (stoneSet?.normalMap ?? null),
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: isBoardwalkBiome ? null : (stoneSet?.roughnessMap ?? null),
      roughness: arenaId === 'frost' ? 0.34 : arenaId === 'olympus' ? 0.44 : isBoardwalkBiome ? 0.86 : 0.88,
      metalness: arenaId === 'frost' ? 0.12 : arenaId === 'olympus' ? 0.08 : 0.04,
      clearcoat: arenaId === 'frost' ? 0.45 : arenaId === 'olympus' ? 0.16 : 0.0,
      clearcoatRoughness: 0.25,
    });
    const paverInst = new THREE.InstancedMesh(paverGeo, paverMat, lanePaverTransforms.length);
    paverInst.receiveShadow = true;
    paverInst.castShadow = isBoardwalkBiome;
    for (let i = 0; i < lanePaverTransforms.length; i++) {
      const tr = lanePaverTransforms[i];
      dummy.position.set(tr.x, tr.y, tr.z);
      dummy.rotation.set(0, tr.rotY, 0);
      dummy.scale.set(tr.sx, 1, tr.sz);
      dummy.updateMatrix();
      paverInst.setMatrixAt(i, dummy.matrix);
    }
    paverInst.instanceMatrix.needsUpdate = true;
    paverInst.computeBoundingSphere();
    envRoot.add(paverInst);
    disposables.push(paverGeo, paverMat);
  }

  if (laneCurbTransforms.length > 0) {
    const curbGeo =
      arenaId === 'volcano'
        ? new THREE.BoxGeometry(0.64, 0.08, 1.45)
        : arenaId === 'swamp'
          ? new THREE.CylinderGeometry(0.14, 0.18, 0.82, 7)
          : arenaId === 'crypt'
            ? new THREE.CylinderGeometry(0.08, 0.12, 1.25, 6)
            : arenaId === 'olympus'
              ? new THREE.BoxGeometry(0.32, 0.34, 1.65)
              : arenaId === 'desert'
                ? new THREE.CylinderGeometry(0.16, 0.28, 0.65, 4)
                : arenaId === 'frost'
                  ? new THREE.OctahedronGeometry(0.42, 0)
                  : new THREE.BoxGeometry(0.28, 0.26, 1.35);
    const curbMat = new THREE.MeshStandardMaterial({
      color:
        arenaId === 'volcano'
          ? 0xea580c
          : arenaId === 'olympus' || arenaId === 'desert'
            ? 0xd4a438
            : arenaId === 'frost'
              ? 0xbae6fd
              : arenaId === 'crypt'
                ? 0x2e2a3b
                : 0x5c4430,
      emissive: arenaId === 'volcano' ? 0xc2410c : arenaId === 'frost' ? 0x0284c7 : 0x000000,
      emissiveIntensity: arenaId === 'volcano' ? 0.82 : arenaId === 'frost' ? 0.18 : 0,
      roughness: arenaId === 'olympus' || arenaId === 'desert' ? 0.36 : 0.78,
      metalness: arenaId === 'olympus' || arenaId === 'desert' || arenaId === 'crypt' ? 0.72 : 0.08,
    });
    const curbInst = new THREE.InstancedMesh(curbGeo, curbMat, laneCurbTransforms.length);
    curbInst.castShadow = arenaId !== 'volcano';
    curbInst.receiveShadow = true;
    for (let i = 0; i < laneCurbTransforms.length; i++) {
      const tr = laneCurbTransforms[i];
      dummy.position.set(tr.x, tr.y, tr.z);
      dummy.rotation.set(0, tr.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      curbInst.setMatrixAt(i, dummy.matrix);
    }
    curbInst.instanceMatrix.needsUpdate = true;
    curbInst.computeBoundingSphere();
    envRoot.add(curbInst);
    disposables.push(curbGeo, curbMat);
  }

  // 11b. Diagonal Biome River Channel + Sculpted 3D Biome Bridges + Riverbank Landmarks
  const riverColor =
    arenaId === 'volcano'
      ? 0xd9480f
      : arenaId === 'frost'
        ? 0x7dd3fc
        : arenaId === 'desert'
          ? 0x0d9488
          : arenaId === 'swamp'
            ? 0x4d7c0f
            : arenaId === 'crypt'
              ? 0x6d28d9
              : arenaId === 'olympus'
                ? 0x38bdf8
                : 0x0284c7;
  const riverEmissive =
    arenaId === 'volcano'
      ? 0xb43403
      : arenaId === 'swamp'
        ? 0x365314
        : arenaId === 'crypt'
          ? 0x4c1d95
          : arenaId === 'frost'
            ? 0x0369a1
            : 0x0c4a6e;
  const riverMat = new THREE.MeshPhysicalMaterial({
    color: riverColor,
    emissive: riverEmissive,
    emissiveIntensity: arenaId === 'volcano' ? 0.65 : arenaId === 'crypt' ? 0.34 : 0.2,
    roughness: arenaId === 'frost' ? 0.14 : arenaId === 'volcano' ? 0.48 : 0.22,
    metalness: arenaId === 'frost' ? 0.16 : 0.1,
    clearcoat: arenaId === 'volcano' ? 0.0 : 0.62,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: arenaId === 'frost' ? 0.88 : 0.8,
  });
  const halfRiverLen = arenaRadius * 0.74;
  const riverArmGeo = new THREE.PlaneGeometry(4.8, halfRiverLen);
  riverArmGeo.rotateX(-Math.PI / 2);
  const nwRiver = new THREE.Mesh(riverArmGeo, riverMat);
  const nwMidDist = 4.9 + halfRiverLen * 0.5;
  nwRiver.position.set(-nwMidDist * 0.7071, -0.05, -nwMidDist * 0.7071);
  nwRiver.rotation.y = Math.PI / 4;
  nwRiver.receiveShadow = true;
  const seRiver = new THREE.Mesh(riverArmGeo, riverMat);
  seRiver.position.set(nwMidDist * 0.7071, -0.05, nwMidDist * 0.7071);
  seRiver.rotation.y = Math.PI / 4;
  seRiver.receiveShadow = true;
  envRoot.add(nwRiver, seRiver);
  disposables.push(riverArmGeo, riverMat);

  // Sculpted 3D Biome Bridges crossing the NW & SE river channels
  const bridgeDeckGeo = new THREE.BoxGeometry(5.8, 0.28, 3.6);
  const bridgeRailGeo = new THREE.BoxGeometry(5.6, 0.22, 0.22);
  const bridgePostGeo =
    arenaId === 'olympus'
      ? new THREE.CylinderGeometry(0.18, 0.22, 1.45, 10)
      : arenaId === 'desert'
        ? new THREE.CylinderGeometry(0.14, 0.28, 1.35, 4)
        : arenaId === 'crypt'
          ? new THREE.ConeGeometry(0.18, 1.45, 5)
          : new THREE.BoxGeometry(0.26, 1.15, 0.26);
  const useWoodBridge = arenaId === 'sanctuary' || arenaId === 'swamp';
  const bridgeDeckMat = new THREE.MeshPhysicalMaterial({
    color: useWoodBridge
      ? 0x6b4c32
      : arenaId === 'volcano'
        ? 0x2b2323
        : arenaId === 'frost'
          ? 0x8cc8e8
          : arenaId === 'desert'
            ? 0xb89660
            : arenaId === 'crypt'
              ? 0x3b354c
              : 0xe2e8f0,
    map: useWoodBridge
      ? (armorTex?.woodPlankMap ?? stoneSet?.map ?? stoneTex)
      : arenaId === 'olympus'
        ? (armorTex?.celestialMarbleMap ?? stoneSet?.map ?? stoneTex)
        : (stoneSet?.map ?? stoneTex),
    normalMap: useWoodBridge
      ? (armorTex?.woodPlankNormalMap ?? stoneSet?.normalMap ?? null)
      : arenaId === 'olympus'
        ? (armorTex?.celestialMarbleNormalMap ?? stoneSet?.normalMap ?? null)
        : (stoneSet?.normalMap ?? null),
    roughness: arenaId === 'frost' ? 0.28 : arenaId === 'olympus' ? 0.42 : 0.84,
    metalness: arenaId === 'volcano' ? 0.22 : 0.06,
    clearcoat: arenaId === 'frost' ? 0.5 : 0.0,
  });
  const bridgeAccentMat = new THREE.MeshStandardMaterial({
    color:
      arenaId === 'olympus' || arenaId === 'desert'
        ? 0xd4a438
        : arenaId === 'volcano'
          ? 0xf97316
          : arenaId === 'crypt'
            ? 0x9333ea
            : arenaId === 'frost'
              ? 0x38bdf8
              : 0x4b3624,
    emissive:
      arenaId === 'volcano'
        ? 0xc2410c
        : arenaId === 'crypt'
          ? 0x6b21a8
          : arenaId === 'frost'
            ? 0x0284c7
            : 0x000000,
    emissiveIntensity: arenaId === 'volcano' ? 0.68 : arenaId === 'crypt' ? 0.55 : 0.25,
    roughness: 0.44,
    metalness: 0.52,
  });
  const bridgeDists = [arenaRadius * 0.27, arenaRadius * 0.66];
  for (const sign of [-1, 1]) {
    for (const bd of bridgeDists) {
      const bx = sign * bd * 0.7071;
      const bz = sign * bd * 0.7071;
      const by = getArenaGroundHeight(arenaId, bx, bz);
      const bGrp = new THREE.Group();
      bGrp.position.set(bx, Math.max(0.06, by + 0.08), bz);
      bGrp.rotation.y = Math.PI / 4;

      const deck = new THREE.Mesh(bridgeDeckGeo, bridgeDeckMat);
      deck.castShadow = true;
      deck.receiveShadow = true;
      bGrp.add(deck);

      for (const rz of [-1.62, 1.62]) {
        const rail = new THREE.Mesh(bridgeRailGeo, bridgeAccentMat);
        rail.position.set(0, 0.72, rz);
        rail.castShadow = true;
        bGrp.add(rail);
        for (const px of [-2.45, 0, 2.45]) {
          const post = new THREE.Mesh(bridgePostGeo, bridgeDeckMat);
          post.position.set(px, 0.62, rz);
          post.castShadow = true;
          bGrp.add(post);
        }
      }
      envRoot.add(bGrp);
    }
  }
  disposables.push(bridgeDeckGeo, bridgeRailGeo, bridgePostGeo, bridgeDeckMat, bridgeAccentMat);

  // Baron Pit (NW) & Dragon Pit (SE) — Biome-Themed Boss Pit Monuments
  const pitRingGeo = new THREE.TorusGeometry(4.45, 0.36, 8, arenaId === 'desert' ? 4 : 28);
  pitRingGeo.rotateX(Math.PI / 2);
  const pitRuneGeo = new THREE.RingGeometry(3.55, 4.15, 28);
  pitRuneGeo.rotateX(-Math.PI / 2);
  const pitStoneMat = new THREE.MeshStandardMaterial({
    color:
      arenaId === 'olympus'
        ? 0xdce3ee
        : arenaId === 'desert'
          ? 0xb5915b
          : arenaId === 'volcano'
            ? 0x2e2424
            : arenaId === 'frost'
              ? 0x7db3d4
              : 0x475569,
    map: arenaId === 'olympus' ? (armorTex?.celestialMarbleMap ?? stoneSet?.map ?? stoneTex) : (stoneSet?.map ?? stoneTex),
    normalMap: stoneSet?.normalMap ?? null,
    roughness: arenaId === 'frost' ? 0.36 : arenaId === 'olympus' ? 0.45 : 0.84,
    metalness: 0.12,
  });
  const pitPillarGeo =
    arenaId === 'volcano'
      ? new THREE.ConeGeometry(0.42, 2.8, 5)
      : arenaId === 'frost'
        ? new THREE.OctahedronGeometry(0.65, 0)
        : arenaId === 'desert'
          ? new THREE.CylinderGeometry(0.12, 0.48, 2.9, 4)
          : arenaId === 'swamp'
            ? new THREE.CylinderGeometry(0.75, 0.24, 1.9, 8)
            : arenaId === 'crypt'
              ? new THREE.BoxGeometry(0.54, 2.5, 0.26)
              : arenaId === 'olympus'
                ? new THREE.CylinderGeometry(0.3, 0.34, 3.1, 12)
                : new THREE.CylinderGeometry(0.32, 0.46, 2.4, 6);
  const baronRuneMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const dragonRuneMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });

  const buildBossPitMonument = (px: number, pz: number, runeMat: THREE.Material) => {
    const py = getArenaGroundHeight(arenaId, px, pz);
    const pGrp = new THREE.Group();
    pGrp.position.set(px, py, pz);
    const ring = new THREE.Mesh(pitRingGeo, pitStoneMat);
    ring.position.y = 0.14;
    const rune = new THREE.Mesh(pitRuneGeo, runeMat);
    rune.position.y = 0.08;
    pGrp.add(ring, rune);
    // 5 Biome-Distinct Perimeter Monuments Framing Each Boss Pit
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 1.55 - Math.PI * 0.78;
      const mon = new THREE.Mesh(pitPillarGeo, pitStoneMat);
      mon.position.set(Math.cos(a) * 4.75, arenaId === 'frost' ? 1.15 : 1.35, Math.sin(a) * 4.75);
      if (arenaId === 'frost') mon.scale.set(0.8, 2.4, 0.8);
      mon.rotation.y = -a;
      mon.castShadow = true;
      mon.receiveShadow = true;
      pGrp.add(mon);
    }
    envRoot.add(pGrp);
  };
  buildBossPitMonument(mobaLayout.baronPit.x, mobaLayout.baronPit.z, baronRuneMat);
  buildBossPitMonument(mobaLayout.dragonPit.x, mobaLayout.dragonPit.z, dragonRuneMat);
  disposables.push(pitRingGeo, pitRuneGeo, pitPillarGeo, pitStoneMat, baronRuneMat, dragonRuneMat);

  // 11c. Blue Team Base (SW) & Red Team Base (NE) Sanctuary Fountain Platforms (Biome-Styled Architecture)
  const baseSides = arenaId === 'desert' ? 4 : arenaId === 'crypt' ? 8 : 12;
  const baseSlabGeo = new THREE.CylinderGeometry(5.6, 6.2, 0.38, baseSides);
  const baseOuterRingGeo = new THREE.TorusGeometry(5.55, 0.18, 8, 32);
  baseOuterRingGeo.rotateX(Math.PI / 2);
  const baseAuraGeo = new THREE.RingGeometry(4.1, 5.2, 32);
  baseAuraGeo.rotateX(-Math.PI / 2);
  const basePillarGeo =
    arenaId === 'desert'
      ? new THREE.CylinderGeometry(0.18, 0.44, 2.7, 4)
      : arenaId === 'olympus'
        ? new THREE.CylinderGeometry(0.32, 0.36, 3.0, 12)
        : arenaId === 'volcano'
          ? new THREE.ConeGeometry(0.44, 2.7, 5)
          : new THREE.CylinderGeometry(0.32, 0.42, 2.35, 6);
  const baseCapGeo = new THREE.OctahedronGeometry(0.38, 0);

  const baseStoneMat = new THREE.MeshStandardMaterial({
    color:
      arenaId === 'olympus'
        ? 0xdce4f0
        : arenaId === 'desert'
          ? 0xb5915b
          : arenaId === 'volcano'
            ? 0x2f2525
            : arenaId === 'frost'
              ? 0x6f9ec2
              : arenaId === 'swamp'
                ? 0x4b5c49
                : arenaId === 'crypt'
                  ? 0x3b354d
                  : 0x54625a,
    map: arenaId === 'olympus' ? (armorTex?.celestialMarbleMap ?? stoneSet?.map ?? stoneTex) : (stoneSet?.map ?? stoneTex),
    normalMap: stoneSet?.normalMap ?? null,
    roughnessMap: stoneSet?.roughnessMap ?? null,
    roughness: arenaId === 'olympus' ? 0.42 : arenaId === 'frost' ? 0.38 : 0.82,
    metalness: 0.12,
  });
  const blueGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
    roughness: 0.32,
    metalness: 0.25,
  });
  const redGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf87171,
    emissive: 0xdc2626,
    emissiveIntensity: 0.65,
    roughness: 0.32,
    metalness: 0.25,
  });
  const blueAuraMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const redAuraMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });

  const buildBasePlatform = (
    bx: number,
    bz: number,
    glowMat: THREE.Material,
    auraMat: THREE.Material,
  ) => {
    const by = getArenaGroundHeight(arenaId, bx, bz);
    const grp = new THREE.Group();
    grp.position.set(bx, by, bz);

    const slab = new THREE.Mesh(baseSlabGeo, baseStoneMat);
    slab.position.y = 0.08;
    slab.receiveShadow = true;
    const outerRing = new THREE.Mesh(baseOuterRingGeo, glowMat);
    outerRing.position.y = 0.28;
    const aura = new THREE.Mesh(baseAuraGeo, auraMat);
    aura.position.y = 0.29;
    grp.add(slab, outerRing, aura);

    const pillarCount = arenaId === 'olympus' ? 6 : 4;
    for (let k = 0; k < pillarCount; k++) {
      const ang = (k / pillarCount) * Math.PI * 2 + Math.PI / 4;
      const pil = new THREE.Mesh(basePillarGeo, baseStoneMat);
      pil.position.set(Math.cos(ang) * 5.2, arenaId === 'olympus' ? 1.5 : 1.25, Math.sin(ang) * 5.2);
      pil.castShadow = true;
      pil.receiveShadow = true;
      const cap = new THREE.Mesh(baseCapGeo, glowMat);
      cap.position.set(Math.cos(ang) * 5.2, arenaId === 'olympus' ? 3.2 : 2.62, Math.sin(ang) * 5.2);
      grp.add(pil, cap);
    }
    envRoot.add(grp);
  };

  buildBasePlatform(mobaLayout.blueBase.x, mobaLayout.blueBase.z, blueGlowMat, blueAuraMat);
  buildBasePlatform(mobaLayout.redBase.x, mobaLayout.redBase.z, redGlowMat, redAuraMat);
  disposables.push(
    baseSlabGeo,
    baseOuterRingGeo,
    baseAuraGeo,
    basePillarGeo,
    baseCapGeo,
    baseStoneMat,
    blueGlowMat,
    redGlowMat,
    blueAuraMat,
    redAuraMat,
  );

  // 11d. Strategic LoL River & Lane-Side Ambush Stealth Cover (Biome-Unique Geometry & Silhouettes!)
  const mobaBushSpots = [
    { x: -arenaRadius * 0.16, z: -arenaRadius * 0.16 }, // Mid-River NW ambush cover
    { x: arenaRadius * 0.16, z: arenaRadius * 0.16 }, // Mid-River SE ambush cover
    { x: -arenaRadius * 0.56, z: -arenaRadius * 0.26 }, // Top-River side ambush cover
    { x: arenaRadius * 0.56, z: arenaRadius * 0.26 }, // Bot-River side ambush cover
  ];
  const mobaBushLeafGeo =
    arenaId === 'volcano'
      ? new THREE.ConeGeometry(0.68, 1.65, 5)
      : arenaId === 'frost'
        ? new THREE.OctahedronGeometry(0.84, 0)
        : arenaId === 'swamp'
          ? new THREE.CylinderGeometry(0.88, 0.22, 1.12, 8)
          : arenaId === 'olympus'
            ? new THREE.CylinderGeometry(0.76, 0.84, 1.18, 10)
            : arenaId === 'desert'
              ? new THREE.ConeGeometry(0.84, 1.48, 6)
              : arenaId === 'crypt'
                ? new THREE.TetrahedronGeometry(0.95, 0)
                : new THREE.DodecahedronGeometry(0.95, 0);
  const mobaBushRingGeo = new THREE.RingGeometry(1.7, 2.15, 18);
  mobaBushRingGeo.rotateX(-Math.PI / 2);
  const mobaBushMat = new THREE.MeshStandardMaterial({
    color:
      arenaId === 'volcano'
        ? 0x4a2620
        : arenaId === 'frost'
          ? 0x6fb7db
          : arenaId === 'desert'
            ? 0x5c8036
            : arenaId === 'swamp'
              ? 0x65a30d
              : arenaId === 'crypt'
                ? 0x4c2d6e
                : arenaId === 'olympus'
                  ? 0x2f7048
                  : 0x1e5c3a,
    emissive:
      arenaId === 'volcano'
        ? 0x9a3412
        : arenaId === 'swamp'
          ? 0x365314
          : arenaId === 'crypt'
            ? 0x3b0764
            : 0x000000,
    emissiveIntensity: arenaId === 'volcano' ? 0.34 : arenaId === 'swamp' || arenaId === 'crypt' ? 0.26 : 0,
    roughness: arenaId === 'frost' ? 0.36 : 0.88,
    metalness: 0.05,
  });
  const mobaBushRingMat = new THREE.MeshBasicMaterial({
    color: arenaId === 'volcano' ? 0xfb923c : arenaId === 'crypt' ? 0xc084fc : 0x2dd4bf,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  for (const spot of mobaBushSpots) {
    const by = getArenaGroundHeight(arenaId, spot.x, spot.z);
    const bushGrp = new THREE.Group();
    bushGrp.position.set(spot.x, by, spot.z);
    const clumpCount = arenaId === 'swamp' || arenaId === 'volcano' ? 5 : 4;
    for (let k = 0; k < clumpCount; k++) {
      const a = (k / clumpCount) * Math.PI * 2 + 0.4;
      const tuft = new THREE.Mesh(mobaBushLeafGeo, mobaBushMat);
      tuft.position.set(Math.cos(a) * 0.84, 0.62 + (k % 2) * 0.16, Math.sin(a) * 0.84);
      tuft.rotation.y = a;
      tuft.scale.set(
        1.0 + (k % 2) * 0.14,
        arenaId === 'frost' ? 1.35 : 0.84 + (k % 2) * 0.18,
        1.0 + (k % 2) * 0.14,
      );
      tuft.castShadow = true;
      tuft.receiveShadow = true;
      bushGrp.add(tuft);
    }
    const rMesh = new THREE.Mesh(mobaBushRingGeo, mobaBushRingMat);
    rMesh.position.y = 0.05;
    bushGrp.add(rMesh);
    envRoot.add(bushGrp);
    stealthBushes.push({ group: bushGrp, x: spot.x, z: spot.z, radius: 2.35 });
  }
  disposables.push(mobaBushLeafGeo, mobaBushRingGeo, mobaBushMat, mobaBushRingMat);

  // 11e. Victorian Wrought-Iron Gothic Street Lanterns & Volumetric Ground Mist Layers
  const gothicLanternMats: THREE.MeshStandardMaterial[] = [];
  const gothicLanternHalos: THREE.MeshBasicMaterial[] = [];
  const groundMistMeshes: THREE.Mesh[] = [];

  const lanternIronMat = new THREE.MeshStandardMaterial({
    color: 0x1b2029,
    map: armorTex?.armorMap ?? null,
    normalMap: armorTex?.normalMap ?? null,
    roughness: 0.46,
    metalness: 0.84,
  });
  const lanternBrassMat = new THREE.MeshStandardMaterial({
    color: 0xc29842,
    roughness: 0.36,
    metalness: 0.88,
  });
  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b5,
    emissive: arenaId === 'frost' ? 0x38bdf8 : arenaId === 'crypt' ? 0xc084fc : 0xf59e0b,
    emissiveIntensity: 1.45,
    roughness: 0.2,
    metalness: 0.05,
  });
  const lanternHaloMat = new THREE.MeshBasicMaterial({
    color: arenaId === 'frost' ? 0x7dd3fc : arenaId === 'crypt' ? 0xd8b4fe : 0xfbbf24,
    map: particleSpriteTex ?? null,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  gothicLanternMats.push(lanternGlassMat);
  gothicLanternHalos.push(lanternHaloMat);

  const lanternBaseGeo = new THREE.CylinderGeometry(0.24, 0.36, 0.62, 6);
  const lanternPoleGeo = new THREE.CylinderGeometry(0.065, 0.1, 3.65, 6);
  const lanternArmGeo = new THREE.BoxGeometry(0.75, 0.07, 0.07);
  const lanternCageGeo = new THREE.CylinderGeometry(0.24, 0.16, 0.52, 6);
  const lanternCapGeo = new THREE.ConeGeometry(0.32, 0.34, 6);
  const lanternHaloGeo = new THREE.PlaneGeometry(2.6, 2.6);

  const lanternCount = 8;
  const lanternRingR = arenaRadius * 0.44;
  for (let li = 0; li < lanternCount; li++) {
    const ang = (li / lanternCount) * Math.PI * 2 + Math.PI / 8;
    const lx = Math.cos(ang) * lanternRingR;
    const lz = Math.sin(ang) * lanternRingR;
    const ly = getArenaGroundHeight(arenaId, lx, lz);
    const lGrp = new THREE.Group();
    lGrp.position.set(lx, ly, lz);
    lGrp.rotation.y = -ang + Math.PI;

    const base = new THREE.Mesh(lanternBaseGeo, lanternIronMat);
    base.position.y = 0.31;
    base.castShadow = true;
    const pole = new THREE.Mesh(lanternPoleGeo, lanternIronMat);
    pole.position.y = 2.15;
    pole.castShadow = true;
    const arm = new THREE.Mesh(lanternArmGeo, lanternBrassMat);
    arm.position.set(0.32, 3.88, 0);
    const cage = new THREE.Mesh(lanternCageGeo, lanternGlassMat);
    cage.position.set(0.62, 3.56, 0);
    const cap = new THREE.Mesh(lanternCapGeo, lanternIronMat);
    cap.position.set(0.62, 3.96, 0);
    const halo = new THREE.Mesh(lanternHaloGeo, lanternHaloMat);
    halo.position.set(0.62, 3.56, 0);
    halo.rotation.x = -Math.PI / 5;
    lGrp.add(base, pole, arm, cage, cap, halo);
    envRoot.add(lGrp);
  }
  disposables.push(
    lanternIronMat,
    lanternBrassMat,
    lanternGlassMat,
    lanternHaloMat,
    lanternBaseGeo,
    lanternPoleGeo,
    lanternArmGeo,
    lanternCageGeo,
    lanternCapGeo,
    lanternHaloGeo,
  );

  // Drifting Volumetric Ground Mist Planes (tinted dynamically during Lunar Cycle & Blood Moon!)
  const mistGeo = new THREE.PlaneGeometry(arenaRadius * 0.72, arenaRadius * 0.72);
  mistGeo.rotateX(-Math.PI / 2);
  const mistMat = new THREE.MeshBasicMaterial({
    color: arenaId === 'volcano' ? 0x7c2d12 : arenaId === 'frost' ? 0x93c5fd : 0x5eead4,
    map: particleSpriteTex ?? null,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const mistCount = 6;
  for (let mi = 0; mi < mistCount; mi++) {
    const a = (mi / mistCount) * Math.PI * 2;
    const r = arenaRadius * (0.22 + (mi % 2) * 0.24);
    const mMesh = new THREE.Mesh(mistGeo, mistMat);
    const mx = Math.cos(a) * r;
    const mz = Math.sin(a) * r;
    mMesh.position.set(mx, getArenaGroundHeight(arenaId, mx, mz) + 0.32 + (mi % 3) * 0.14, mz);
    mMesh.rotation.y = a;
    mMesh.userData = { baseX: mx, baseZ: mz, phase: mi * 1.15, orbitSpeed: 0.14 + (mi % 3) * 0.04 };
    envRoot.add(mMesh);
    groundMistMeshes.push(mMesh);
  }
  disposables.push(mistGeo, mistMat);

  scene.add(envRoot);

  return {
    envRoot,
    pedestal,
    monoliths,
    healingZones,
    captureZones,
    stealthBushes,
    fireflies,
    brazierFlames,
    lavaMoatMat,
    skyMat,
    volumetricMats,
    gothicLanternMats,
    gothicLanternHalos,
    groundMistMeshes,
    groundMistMat: mistMat,
    disposables,
  };
}

/**
 * Builds an articulated AAA 3D Pet Companion rig (6 distinct Hunt Royale-style pets).
 * At Lv.10, pets unlock a visible Gothic Evolution Crown & orbiting runic halo.
 */
export function buildPetModel(
  petId: PetId,
  shadowTex: THREE.Texture,
  armorTex?: ArmorTextureSet,
  stoneTex?: StoneTextureSet,
  level = 1,
): PetRig {
  const def = getPetDef(petId);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  root.add(createContactShadowMesh(shadowTex, 0.56));

  // AAA Photorealistic Animal & Companion PBR Material Rig (Scales, Veined Wing Membrane, Multi-Layer Fur, Layered Bird Plumage Feathers, Faceted Ice/Arcane Crystal, Carved Runic Basalt)
  const useScales = petId === 'pet_dragon';
  const useFur = petId === 'pet_wolf';
  const useFeathers = petId === 'pet_owl' || petId === 'pet_falcon';
  const useCrystal = petId === 'pet_wisp';
  const useStone = petId === 'pet_golem';
  const useArmorFalcon = petId === 'pet_falcon';

  const mainMat = new THREE.MeshPhysicalMaterial({
    color: def.primaryColor,
    map: useScales
      ? (armorTex?.scaleMap ?? null)
      : useFur
        ? (armorTex?.furMap ?? null)
        : useFeathers
          ? (armorTex?.featherMap ?? armorTex?.furMap ?? null)
          : useCrystal
            ? (armorTex?.iceCrystalMap ?? armorTex?.crystalMap ?? null)
            : useStone
              ? (armorTex?.abyssalRuneMap ?? stoneTex?.map ?? armorTex?.bossChitinMap ?? null)
              : null,
    normalMap: useScales
      ? (armorTex?.scaleNormalMap ?? null)
      : useFur
        ? (armorTex?.furNormalMap ?? null)
        : useFeathers
          ? (armorTex?.featherNormalMap ?? armorTex?.furNormalMap ?? null)
          : useCrystal
            ? (armorTex?.iceCrystalNormalMap ?? armorTex?.crystalNormalMap ?? null)
            : useStone
              ? (armorTex?.abyssalRuneNormalMap ?? stoneTex?.normalMap ?? null)
              : (armorTex?.normalMap ?? null),
    normalScale: new THREE.Vector2(
      useScales || useFur || useFeathers || useStone ? 1.42 : 1.15,
      useScales || useFur || useFeathers || useStone ? 1.42 : 1.15,
    ),
    roughnessMap: useScales
      ? (armorTex?.scaleRoughnessMap ?? null)
      : useFeathers
        ? (armorTex?.featherRoughnessMap ?? null)
        : useCrystal
          ? (armorTex?.iceCrystalRoughnessMap ?? null)
          : useStone
            ? (stoneTex?.roughnessMap ?? null)
            : null,
    roughness: useCrystal ? 0.18 : useStone ? 0.72 : useFur ? 0.88 : useFeathers ? 0.68 : 0.46,
    metalness: useArmorFalcon ? 0.34 : useStone ? 0.22 : useScales ? 0.18 : useCrystal ? 0.12 : 0.03,
    anisotropy: useArmorFalcon ? 0.45 : 0,
    sheen: useFur ? 0.56 : useFeathers ? 0.48 : 0,
    sheenRoughness: useFur ? 0.72 : 0.62,
    clearcoat: useCrystal ? 0.72 : useScales ? 0.28 : useArmorFalcon ? 0.18 : 0,
    clearcoatRoughness: useCrystal ? 0.14 : 0.32,
    iridescence: useCrystal ? 0.52 : useScales ? 0.34 : useFeathers ? 0.22 : 0,
  });

  const secMat = new THREE.MeshPhysicalMaterial({
    color: def.secondaryColor,
    map: useScales
      ? (armorTex?.wingMembraneMap ?? armorTex?.leatherMap ?? null)
      : useFur
        ? (armorTex?.furMap ?? null)
        : useFeathers
          ? (armorTex?.featherMap ?? null)
          : (armorTex?.leatherMap ?? armorTex?.fabricMap ?? null),
    normalMap: useScales
      ? (armorTex?.wingMembraneNormalMap ?? armorTex?.leatherNormalMap ?? null)
      : useFur
        ? (armorTex?.furNormalMap ?? null)
        : useFeathers
          ? (armorTex?.featherNormalMap ?? null)
          : (armorTex?.leatherNormalMap ?? armorTex?.fabricNormalMap ?? null),
    normalScale: new THREE.Vector2(1.3, 1.3),
    roughness: useScales ? 0.68 : useFeathers ? 0.72 : 0.86,
    metalness: useArmorFalcon ? 0.42 : 0.04,
    sheen: useFur ? 0.48 : useFeathers ? 0.38 : 0.18,
    clearcoat: useScales ? 0.14 : 0.04,
    side: useScales ? THREE.DoubleSide : THREE.FrontSide,
  });

  const keratinMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b1d24,
    map: armorTex?.boneMap ?? null,
    normalMap: armorTex?.boneNormalMap ?? null,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.28,
    metalness: 0.06,
    clearcoat: 0.78,
    clearcoatRoughness: 0.18,
  });

  const glowMat = new THREE.MeshPhysicalMaterial({
    color: def.accentColor,
    map: armorTex?.crystalMap ?? null,
    normalMap: armorTex?.crystalNormalMap ?? null,
    normalScale: new THREE.Vector2(1.05, 1.05),
    emissive: def.accentColor,
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.16,
    clearcoat: 0.48,
    iridescence: 0.36,
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4a438,
    map: armorTex?.armorMap ?? null,
    normalMap: armorTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: armorTex?.roughnessMap ?? null,
    roughness: 0.3,
    metalness: 0.92,
    anisotropy: 0.55,
    clearcoat: 0.12,
  });

  let leftWing: THREE.Object3D | null = null;
  let rightWing: THREE.Object3D | null = null;
  let tail: THREE.Object3D | null = null;
  let orbitRing: THREE.Object3D | null = null;
  const isFlying = petId !== 'pet_wolf';

  const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    return m;
  };

  if (petId === 'pet_dragon') {
    // AAA Sculpted Ember Drake: layered scale torso, ribbed belly plates, sculpted snout/jaw, horned crest, veined bat wings & dorsal spine ridge
    const torso = mk(new THREE.SphereGeometry(0.28, 16, 12), mainMat);
    torso.scale.set(0.92, 0.84, 1.38);
    const chest = mk(new THREE.SphereGeometry(0.22, 14, 10), mainMat);
    chest.position.set(0, 0.04, 0.22);
    chest.scale.set(0.96, 0.9, 1.05);
    const belly = mk(new THREE.SphereGeometry(0.21, 12, 10), goldMat);
    belly.position.set(0, -0.09, 0.06);
    belly.scale.set(0.84, 0.64, 1.24);
    const neck = mk(new THREE.CylinderGeometry(0.11, 0.16, 0.32, 10), mainMat);
    neck.position.set(0, 0.16, 0.3);
    neck.rotation.x = 0.55;

    // Sculpted draconic head + upper/lower jaw + nostrils + brow ridges
    const cranium = mk(new THREE.SphereGeometry(0.16, 12, 10), mainMat);
    cranium.position.set(0, 0.26, 0.42);
    cranium.scale.set(1.02, 0.88, 1.22);
    const upperSnout = mk(new THREE.CylinderGeometry(0.068, 0.115, 0.26, 8), mainMat);
    upperSnout.rotation.x = Math.PI / 2 + 0.08;
    upperSnout.position.set(0, 0.24, 0.58);
    const lowerJaw = mk(new THREE.CylinderGeometry(0.055, 0.09, 0.22, 7), goldMat);
    lowerJaw.rotation.x = Math.PI / 2 - 0.12;
    lowerJaw.position.set(0, 0.175, 0.55);
    body.add(torso, chest, belly, neck, cranium, upperSnout, lowerJaw);

    // Dorsal scale spines along back & neck
    for (let i = 0; i < 5; i++) {
      const sp = mk(new THREE.ConeGeometry(0.032, 0.11 - i * 0.01, 5), goldMat);
      sp.position.set(0, 0.24 - i * 0.015, 0.22 - i * 0.13);
      sp.rotation.x = -0.35;
      body.add(sp);
    }

    for (const s of [-1, 1]) {
      const brow = mk(new THREE.BoxGeometry(0.06, 0.03, 0.12), mainMat);
      brow.position.set(s * 0.1, 0.31, 0.48);
      brow.rotation.z = -s * 0.22;
      const eye = mk(new THREE.SphereGeometry(0.042, 8, 8), glowMat, false);
      eye.position.set(s * 0.105, 0.275, 0.51);
      const hornBase = mk(new THREE.ConeGeometry(0.048, 0.24, 6), keratinMat);
      hornBase.position.set(s * 0.11, 0.38, 0.32);
      hornBase.rotation.set(-0.62, 0, -s * 0.3);
      const cheekSpike = mk(new THREE.ConeGeometry(0.028, 0.12, 5), keratinMat);
      cheekSpike.position.set(s * 0.15, 0.22, 0.38);
      cheekSpike.rotation.set(-0.2, 0, -s * 1.1);
      // Tucked clawed dragon hind legs
      const thigh = mk(new THREE.SphereGeometry(0.095, 8, 8), mainMat);
      thigh.position.set(s * 0.2, -0.1, -0.12);
      const claw = mk(new THREE.ConeGeometry(0.024, 0.09, 5), keratinMat);
      claw.position.set(s * 0.2, -0.2, -0.06);
      claw.rotation.x = 0.6;
      body.add(brow, eye, hornBase, cheekSpike, thigh, claw);
    }

    // Veined dragon bat wings with sculpted bone leading spar & thumb claw
    const wingGeo = new THREE.ExtrudeGeometry(makeDragonWingShape(), {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
    });
    const makeDragonWing = (side: -1 | 1) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.21, 0.14, 0.02);
      const membrane = mk(wingGeo, secMat);
      membrane.scale.set(side * 0.48, 0.48, 0.48);
      const spar = mk(new THREE.CylinderGeometry(0.024, 0.036, 0.56, 7), mainMat);
      spar.rotation.z = -side * 1.05;
      spar.position.set(side * 0.22, 0.18, 0.02);
      const thumbClaw = mk(new THREE.ConeGeometry(0.024, 0.1, 5), keratinMat);
      thumbClaw.position.set(side * 0.42, 0.32, 0.05);
      thumbClaw.rotation.z = -side * 0.35;
      wg.add(membrane, spar, thumbClaw);
      return wg;
    };
    leftWing = makeDragonWing(-1);
    rightWing = makeDragonWing(1);

    const tg = new THREE.Group();
    tg.position.set(0, 0.0, -0.34);
    const tSeg1 = mk(new THREE.CylinderGeometry(0.06, 0.1, 0.32, 8), mainMat);
    tSeg1.rotation.x = Math.PI / 2 + 0.14;
    tSeg1.position.set(0, 0.02, -0.14);
    const tSeg2 = mk(new THREE.ConeGeometry(0.062, 0.38, 7), mainMat);
    tSeg2.rotation.x = -Math.PI / 2 - 0.24;
    tSeg2.position.set(0, 0.08, -0.44);
    const tTip = mk(new THREE.OctahedronGeometry(0.09, 0), glowMat);
    tTip.scale.set(0.75, 0.75, 1.4);
    tTip.position.set(0, 0.14, -0.62);
    tg.add(tSeg1, tSeg2, tTip);
    tail = tg;
    body.add(leftWing, rightWing, tg);
    body.position.y = 1.18;
  } else if (petId === 'pet_wolf') {
    // AAA Sculpted Dire Frostwolf: anatomical muscular barrel chest, layered ruff mane, tapered canine skull/snout, wet black nose, articulated legs/paws, bushy tail
    const ribcage = mk(new THREE.SphereGeometry(0.24, 14, 12), mainMat);
    ribcage.position.set(0, 0.4, 0.1);
    ribcage.scale.set(0.86, 0.88, 1.24);
    const pelvis = mk(new THREE.SphereGeometry(0.19, 12, 10), mainMat);
    pelvis.position.set(0, 0.37, -0.18);
    pelvis.scale.set(0.84, 0.84, 1.16);
    const chestMane = mk(new THREE.DodecahedronGeometry(0.25, 1), secMat);
    chestMane.position.set(0, 0.44, 0.24);
    chestMane.scale.set(1.06, 1.0, 0.92);
    const neck = mk(new THREE.CylinderGeometry(0.13, 0.18, 0.24, 10), mainMat);
    neck.position.set(0, 0.5, 0.3);
    neck.rotation.x = 0.5;

    // Sculpted wolf cranium, cheekbones, muzzle, wet black nose & fangs
    const cranium = mk(new THREE.SphereGeometry(0.165, 14, 12), mainMat);
    cranium.position.set(0, 0.58, 0.42);
    cranium.scale.set(1.02, 0.9, 1.16);
    const muzzle = mk(new THREE.CylinderGeometry(0.062, 0.105, 0.25, 9), secMat);
    muzzle.rotation.x = Math.PI / 2 + 0.08;
    muzzle.position.set(0, 0.535, 0.58);
    const wetNose = mk(new THREE.SphereGeometry(0.044, 10, 8), keratinMat);
    wetNose.position.set(0, 0.545, 0.71);
    wetNose.scale.set(1.1, 0.82, 0.9);
    const collar = mk(new THREE.TorusGeometry(0.185, 0.032, 8, 20), goldMat);
    collar.position.set(0, 0.47, 0.28);
    collar.rotation.x = Math.PI / 2 - 0.34;
    const collarGem = mk(new THREE.OctahedronGeometry(0.055, 0), glowMat);
    collarGem.position.set(0, 0.41, 0.44);
    body.add(ribcage, pelvis, chestMane, neck, cranium, muzzle, wetNose, collar, collarGem);

    for (const s of [-1, 1]) {
      const cheekTuft = mk(new THREE.ConeGeometry(0.055, 0.13, 5), secMat);
      cheekTuft.position.set(s * 0.15, 0.54, 0.4);
      cheekTuft.rotation.z = -s * 1.15;
      const ear = mk(new THREE.ConeGeometry(0.062, 0.2, 6), mainMat);
      ear.position.set(s * 0.11, 0.74, 0.37);
      ear.rotation.z = -s * 0.16;
      const innerEar = mk(new THREE.ConeGeometry(0.032, 0.13, 5), secMat);
      innerEar.position.set(s * 0.11, 0.72, 0.39);
      innerEar.rotation.z = -s * 0.16;
      const eye = mk(new THREE.SphereGeometry(0.036, 8, 8), glowMat, false);
      eye.position.set(s * 0.095, 0.605, 0.54);
      body.add(cheekTuft, ear, innerEar, eye);

      // Articulated haunch + lower leg + sculpted paw + claws
      for (const lz of [-0.22, 0.2]) {
        const upperLeg = mk(new THREE.CylinderGeometry(0.068, 0.052, 0.18, 8), mainMat);
        upperLeg.position.set(s * 0.14, 0.25, lz);
        const lowerLeg = mk(new THREE.CylinderGeometry(0.048, 0.042, 0.17, 8), secMat);
        lowerLeg.position.set(s * 0.14, 0.11, lz + (lz < 0 ? -0.02 : 0.02));
        const paw = mk(new THREE.SphereGeometry(0.056, 8, 6), secMat);
        paw.scale.set(1.0, 0.55, 1.35);
        paw.position.set(s * 0.14, 0.032, lz + 0.04);
        body.add(upperLeg, lowerLeg, paw);
      }
    }

    // Multi-layered bushy wolf tail
    const tg = new THREE.Group();
    tg.position.set(0, 0.4, -0.32);
    const tBase = mk(new THREE.SphereGeometry(0.095, 10, 8), mainMat);
    tBase.scale.set(0.9, 0.9, 1.65);
    tBase.position.set(0, 0.05, -0.14);
    tBase.rotation.x = 0.38;
    const tPlume = mk(new THREE.ConeGeometry(0.09, 0.34, 8), glowMat);
    tPlume.rotation.x = -Math.PI / 2 + 0.48;
    tPlume.position.set(0, 0.16, -0.34);
    tg.add(tBase, tPlume);
    tail = tg;
    body.add(tg);
  } else if (petId === 'pet_wisp') {
    // AAA Sculpted Astral Crystal Spirit: faceted glacier core, engraved astrolabe gimbal rings, crystalline seraph wings
    const core = mk(new THREE.IcosahedronGeometry(0.23, 2), glowMat);
    const shell = mk(new THREE.OctahedronGeometry(0.32, 0), mainMat);
    shell.scale.set(0.86, 1.18, 0.86);
    const crownShard = mk(new THREE.ConeGeometry(0.08, 0.24, 6), mainMat);
    crownShard.position.y = 0.36;
    const tailShard = mk(new THREE.ConeGeometry(0.07, 0.22, 6), mainMat);
    tailShard.rotation.x = Math.PI;
    tailShard.position.y = -0.34;
    const halo = mk(new THREE.TorusGeometry(0.44, 0.03, 10, 28), goldMat);
    halo.rotation.x = Math.PI / 2.6;
    const halo2 = mk(new THREE.TorusGeometry(0.35, 0.022, 8, 22), glowMat);
    halo2.rotation.y = Math.PI / 3;
    const ringGroup = new THREE.Group();
    ringGroup.add(halo, halo2);
    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * Math.PI * 2;
      const node = mk(new THREE.OctahedronGeometry(0.052, 0), goldMat);
      node.position.set(Math.cos(ang) * 0.44, 0, Math.sin(ang) * 0.44);
      ringGroup.add(node);
    }
    orbitRing = ringGroup;

    const makeCrystalWing = (side: -1 | 1) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.22, 0.04, -0.05);
      for (let f = 0; f < 3; f++) {
        const blade = mk(new THREE.OctahedronGeometry(0.16 - f * 0.024, 0), f === 0 ? mainMat : glowMat);
        blade.scale.set(1.75 - f * 0.2, 0.42, 0.16);
        blade.position.set(side * (0.2 + f * 0.06), 0.12 - f * 0.12, -f * 0.04);
        blade.rotation.z = side * (0.34 - f * 0.28);
        wg.add(blade);
      }
      return wg;
    };
    leftWing = makeCrystalWing(-1);
    rightWing = makeCrystalWing(1);
    body.add(core, shell, crownShard, tailShard, ringGroup, leftWing, rightWing);
    body.position.y = 1.28;
  } else if (petId === 'pet_owl') {
    // AAA Sculpted Nocturne Owl: layered bird plumage feathers, sculpted facial ruff, hooked golden beak, raptor talons & fanned pinion wings!
    const torso = mk(new THREE.SphereGeometry(0.26, 16, 12), mainMat);
    torso.scale.set(0.94, 1.18, 0.96);
    const breast = mk(new THREE.SphereGeometry(0.21, 14, 10), secMat);
    breast.position.set(0, -0.04, 0.12);
    breast.scale.set(0.92, 1.04, 0.85);
    const head = mk(new THREE.SphereGeometry(0.225, 14, 12), mainMat);
    head.position.set(0, 0.29, 0.04);
    head.scale.set(1.06, 0.92, 0.96);
    // Sculpted curved raptor beak
    const beakTop = mk(new THREE.ConeGeometry(0.052, 0.16, 6), goldMat);
    beakTop.rotation.x = Math.PI / 2 + 0.22;
    beakTop.position.set(0, 0.255, 0.26);
    const beakTip = mk(new THREE.ConeGeometry(0.026, 0.08, 5), keratinMat);
    beakTip.rotation.x = Math.PI * 0.72;
    beakTip.position.set(0, 0.215, 0.31);
    body.add(torso, breast, head, beakTop, beakTip);

    for (const s of [-1, 1]) {
      // Facial feather disc rings + intense glowing eyes + swept ear tufts + raptor talons
      const eyeDisc = mk(new THREE.CylinderGeometry(0.085, 0.085, 0.025, 12), secMat);
      eyeDisc.rotation.x = Math.PI / 2;
      eyeDisc.position.set(s * 0.095, 0.3, 0.21);
      const eye = mk(new THREE.SphereGeometry(0.048, 10, 10), glowMat, false);
      eye.position.set(s * 0.095, 0.3, 0.232);
      const tuft = mk(new THREE.ConeGeometry(0.052, 0.22, 6), secMat);
      tuft.position.set(s * 0.15, 0.46, 0.02);
      tuft.rotation.set(-0.18, 0, -s * 0.46);
      const talon = mk(new THREE.ConeGeometry(0.032, 0.12, 5), keratinMat);
      talon.position.set(s * 0.1, -0.32, 0.06);
      talon.rotation.x = 0.25;
      body.add(eyeDisc, eye, tuft, talon);
    }

    // Layered multi-feather avian wings (covert shoulder + 4 fanned flight pinions)
    const makeOwlWing = (side: -1 | 1) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.23, 0.1, -0.02);
      const covert = mk(new THREE.SphereGeometry(0.18, 10, 8), mainMat);
      covert.scale.set(1.65, 0.28, 0.92);
      covert.position.set(side * 0.2, 0.02, -0.02);
      wg.add(covert);
      for (let p = 0; p < 4; p++) {
        const pinion = mk(new THREE.ConeGeometry(0.065, 0.38 - p * 0.03, 5), p === 0 ? glowMat : secMat);
        pinion.scale.set(1.0, 1.0, 0.26);
        pinion.rotation.z = -side * (Math.PI / 2 + 0.08 - p * 0.14);
        pinion.rotation.y = side * (0.08 + p * 0.12);
        pinion.position.set(side * (0.42 - p * 0.04), -p * 0.015, -0.06 - p * 0.065);
        wg.add(pinion);
      }
      return wg;
    };
    leftWing = makeOwlWing(-1);
    rightWing = makeOwlWing(1);

    const tg = new THREE.Group();
    tg.position.set(0, -0.18, -0.22);
    for (let f = -1; f <= 1; f++) {
      const tf = mk(new THREE.ConeGeometry(0.06, 0.28, 5), secMat);
      tf.scale.set(1, 1, 0.22);
      tf.rotation.x = -Math.PI / 2 + 0.35;
      tf.rotation.z = f * 0.24;
      tf.position.set(f * 0.07, -0.04, -0.12);
      tg.add(tf);
    }
    tail = tg;
    body.add(leftWing, rightWing, tg);
    body.position.y = 1.24;
  } else if (petId === 'pet_golem') {
    // AAA Sculpted Runic Basalt Mini-Golem: beveled obsidian chest, gilded filigree pauldrons, recessed rune heart & floating armored gauntlets
    const chest = mk(new THREE.DodecahedronGeometry(0.32, 0), mainMat);
    chest.scale.set(1.12, 1.0, 0.92);
    const chestTrim = mk(new THREE.TorusGeometry(0.24, 0.036, 8, 18), goldMat);
    chestTrim.position.set(0, 0.04, 0.22);
    const core = mk(new THREE.OctahedronGeometry(0.16, 0), glowMat);
    core.position.set(0, 0.04, 0.27);
    const head = mk(new THREE.CylinderGeometry(0.14, 0.18, 0.22, 6), mainMat);
    head.position.set(0, 0.36, 0.02);
    const helmCrest = mk(new THREE.ConeGeometry(0.06, 0.18, 5), goldMat);
    helmCrest.position.set(0, 0.5, 0.02);
    const visor = mk(new THREE.BoxGeometry(0.22, 0.055, 0.08), glowMat, false);
    visor.position.set(0, 0.37, 0.14);
    for (const s of [-1, 1]) {
      const pauldron = mk(new THREE.DodecahedronGeometry(0.16, 0), goldMat);
      pauldron.position.set(s * 0.34, 0.22, 0);
      body.add(pauldron);
    }
    const fistGroup = new THREE.Group();
    for (const s of [-1, 1]) {
      const fist = mk(new THREE.DodecahedronGeometry(0.16, 0), mainMat);
      fist.position.set(s * 0.52, -0.02, 0.12);
      const knuckle = mk(new THREE.OctahedronGeometry(0.07, 0), glowMat);
      knuckle.position.set(s * 0.52, -0.02, 0.27);
      const cuff = mk(new THREE.TorusGeometry(0.12, 0.025, 6, 12), goldMat);
      cuff.position.set(s * 0.52, 0.08, 0.08);
      cuff.rotation.x = Math.PI / 2;
      fistGroup.add(fist, knuckle, cuff);
    }
    const baseRing = mk(new THREE.TorusGeometry(0.36, 0.032, 8, 20), glowMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = -0.34;
    fistGroup.add(baseRing);
    orbitRing = fistGroup;
    body.add(chest, chestTrim, core, head, helmCrest, visor, fistGroup);
    body.position.y = 1.02;
  } else {
    // pet_falcon (Voltrix): AAA Sculpted Storm Falcon with layered feathered plumage, gilded raptor crest, hooked beak & swept flight pinions
    const torso = mk(new THREE.SphereGeometry(0.21, 14, 12), mainMat);
    torso.scale.set(0.86, 0.82, 1.58);
    const breastPlate = mk(new THREE.SphereGeometry(0.17, 12, 10), goldMat);
    breastPlate.position.set(0, -0.04, 0.16);
    breastPlate.scale.set(0.84, 0.72, 1.05);
    const head = mk(new THREE.SphereGeometry(0.145, 12, 10), mainMat);
    head.position.set(0, 0.1, 0.34);
    head.scale.set(0.92, 0.88, 1.15);
    const crest = mk(new THREE.ConeGeometry(0.065, 0.26, 5), goldMat);
    crest.rotation.x = -Math.PI / 3;
    crest.position.set(0, 0.21, 0.28);
    const beak = mk(new THREE.ConeGeometry(0.048, 0.17, 6), goldMat);
    beak.rotation.x = Math.PI / 2 + 0.18;
    beak.position.set(0, 0.075, 0.49);
    body.add(torso, breastPlate, head, crest, beak);

    for (const s of [-1, 1]) {
      const eye = mk(new THREE.SphereGeometry(0.032, 8, 8), glowMat, false);
      eye.position.set(s * 0.085, 0.12, 0.42);
      const talon = mk(new THREE.ConeGeometry(0.028, 0.11, 5), keratinMat);
      talon.position.set(s * 0.08, -0.18, -0.02);
      talon.rotation.x = 0.45;
      body.add(eye, talon);
    }

    const makeFalconWing = (side: -1 | 1) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.16, 0.06, 0.06);
      const shoulder = mk(new THREE.SphereGeometry(0.14, 10, 8), mainMat);
      shoulder.scale.set(1.7, 0.24, 0.85);
      shoulder.position.set(side * 0.18, 0, -0.04);
      wg.add(shoulder);
      for (let p = 0; p < 4; p++) {
        const feather = mk(new THREE.ConeGeometry(0.056, 0.44 - p * 0.04, 5), p < 2 ? glowMat : secMat);
        feather.scale.set(1, 1, 0.22);
        feather.rotation.z = -side * (Math.PI / 2 + 0.05 - p * 0.1);
        feather.rotation.y = side * (0.24 + p * 0.12);
        feather.position.set(side * (0.42 - p * 0.05), 0.01 - p * 0.01, -0.1 - p * 0.06);
        wg.add(feather);
      }
      return wg;
    };
    leftWing = makeFalconWing(-1);
    rightWing = makeFalconWing(1);

    const tg = new THREE.Group();
    tg.position.set(0, 0, -0.32);
    for (const s of [-1, 0, 1]) {
      const tFan = mk(new THREE.ConeGeometry(0.06, 0.36, 5), s === 0 ? mainMat : glowMat);
      tFan.scale.set(1, 1, 0.22);
      tFan.rotation.x = -Math.PI / 2;
      tFan.rotation.z = s * 0.22;
      tFan.position.set(s * 0.08, 0, -0.16);
      tg.add(tFan);
    }
    tail = tg;
    body.add(leftWing, rightWing, tg);
    body.position.y = 1.32;
  }

  // Lv.10 Visual Pet Evolution: Antique-Gold Gothic Crown + Orbiting Runic Halo & Radiant Aura!
  if (level >= 10) {
    glowMat.emissiveIntensity = 1.12;
    body.scale.setScalar(1.16);
    const evoCrown = new THREE.Group();
    const crownY = petId === 'pet_wolf' ? 0.88 : 0.56;
    evoCrown.position.set(0, crownY, petId === 'pet_wolf' ? 0.36 : 0.04);
    const band = mk(new THREE.TorusGeometry(0.18, 0.026, 6, 16), goldMat, false);
    band.rotation.x = Math.PI / 2;
    evoCrown.add(band);
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      const spike = mk(new THREE.ConeGeometry(0.036, 0.14, 4), goldMat, false);
      spike.position.set(Math.cos(a) * 0.17, 0.08, Math.sin(a) * 0.17);
      evoCrown.add(spike);
    }
    const evoHaloGrp = new THREE.Group();
    evoHaloGrp.position.set(0, petId === 'pet_wolf' ? 0.42 : 0.04, 0);
    const outerHalo = mk(new THREE.TorusGeometry(0.56, 0.024, 6, 24), glowMat, false);
    outerHalo.rotation.x = Math.PI / 2;
    evoHaloGrp.add(outerHalo);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const gem = mk(new THREE.OctahedronGeometry(0.075, 0), goldMat, false);
      gem.position.set(Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56);
      evoHaloGrp.add(gem);
    }
    body.add(evoCrown, evoHaloGrp);
    if (!orbitRing) {
      orbitRing = evoHaloGrp;
    } else {
      orbitRing.add(evoHaloGrp);
    }
  }

  return {
    root,
    body,
    leftWing,
    rightWing,
    tail,
    orbitRing,
    isFlying,
  };
}

/**
 * Builds realistic multi-part 3D League of Legends MOBA Structures:
 * - Lane Turrets (fluted stone spire + armored collar + floating crystal emitter + ground range ring)
 * - Inhibitor Crystals (hexagonal runic dais + 3 carved prongs + levitating faceted crystal)
 * - Nexus Crystals (monumental circular dais + 4 arched buttresses + giant spinning crystal core + twin gimbal rings)
 * - Jungle Power Crystals (clustered glowing rune crystals rooted in fractured stone)
 */
export function buildMobaStructureModel(
  kind: MobaStructureKind,
  team: MobaTeam | 'neutral',
  arenaId: ArenaId,
  stoneSet: StoneTextureSet,
  armorTex: ArmorTextureSet,
  shadowTex: THREE.Texture,
): MobaStructureVisual {
  const root = new THREE.Group();
  const flashMeshes: THREE.Mesh[] = [];

  const reg = (m: THREE.Mesh, cast = true) => {
    m.castShadow = cast;
    m.receiveShadow = true;
    flashMeshes.push(m);
    return m;
  };

  const teamMainHex =
    team === 'blue' ? 0x38bdf8 : team === 'red' ? 0xef4444 : 0x22d3ee;
  const teamEmissiveHex =
    team === 'blue' ? 0x0284c7 : team === 'red' ? 0xb91c1c : 0x0891b2;
  const teamMetalHex =
    team === 'blue' ? 0x60a5fa : team === 'red' ? 0xd97706 : 0xf59e0b;

  const stoneBaseHex =
    arenaId === 'volcano'
      ? 0x2e2424
      : arenaId === 'frost'
        ? 0x73a2c4
        : arenaId === 'desert'
          ? 0xb5915b
          : arenaId === 'swamp'
            ? 0x4c5d49
            : arenaId === 'crypt'
              ? 0x3b354d
              : arenaId === 'olympus'
                ? 0xe2e8f2
                : 0x5c6670;

  const stoneMat = new THREE.MeshPhysicalMaterial({
    color: stoneBaseHex,
    map: arenaId === 'olympus' ? armorTex.celestialMarbleMap : arenaId === 'volcano' ? armorTex.abyssalRuneMap : stoneSet.map,
    normalMap: arenaId === 'olympus' ? armorTex.celestialMarbleNormalMap : arenaId === 'volcano' ? armorTex.abyssalRuneNormalMap : stoneSet.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: stoneSet.roughnessMap,
    roughness: arenaId === 'frost' ? 0.36 : arenaId === 'olympus' ? 0.44 : 0.84,
    metalness: arenaId === 'volcano' ? 0.24 : 0.08,
    clearcoat: arenaId === 'frost' ? 0.45 : arenaId === 'olympus' ? 0.16 : 0.0,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: teamMetalHex,
    map: armorTex.armorMap,
    normalMap: armorTex.normalMap,
    roughnessMap: armorTex.roughnessMap,
    roughness: 0.4,
    metalness: 0.8,
  });

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: teamMainHex,
    map: armorTex.crystalMap,
    normalMap: armorTex.crystalNormalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    emissive: teamEmissiveHex,
    emissiveIntensity: 0.72,
    roughness: 0.24,
    metalness: 0.16,
    clearcoat: 0.4,
    clearcoatRoughness: 0.22,
  });

  let crystalCore: THREE.Object3D = new THREE.Group();
  let orbitRing: THREE.Object3D | null = null;
  let secondaryRing: THREE.Object3D | null = null;
  let rangeRingMesh: THREE.Mesh | null = null;
  let beamOriginY = 3.85;

  const spireSides = arenaId === 'desert' ? 4 : arenaId === 'olympus' ? 12 : arenaId === 'crypt' ? 6 : 8;

  if (kind === 'turret') {
    root.add(createContactShadowMesh(shadowTex, 1.85));

    // Biome-Styled Heavy Stone Base Plinth & Carved Spire Shaft
    const plinth = reg(new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.66, 0.72, spireSides), stoneMat));
    plinth.position.y = 0.36;
    const collarLow = reg(new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.34, 0.32, spireSides), trimMat));
    collarLow.position.y = 0.86;
    const shaft = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.08, 2.38, spireSides), stoneMat));
    shaft.position.y = 2.08;
    const crown = reg(new THREE.Mesh(new THREE.CylinderGeometry(1.12, 0.82, 0.38, spireSides), trimMat));
    crown.position.y = 3.28;
    root.add(plinth, collarLow, shaft, crown);

    // Biome-Unique Turret Crown Prongs / Architectural Silhouette
    const prongCount = arenaId === 'desert' || arenaId === 'olympus' ? 4 : 3;
    for (let i = 0; i < prongCount; i++) {
      const ang = (i / prongCount) * Math.PI * 2;
      const prongGeo =
        arenaId === 'volcano' || arenaId === 'crypt'
          ? new THREE.ConeGeometry(0.22, 1.42, 4)
          : arenaId === 'frost'
            ? new THREE.OctahedronGeometry(0.32, 0)
            : arenaId === 'olympus'
              ? new THREE.CylinderGeometry(0.14, 0.16, 1.28, 10)
              : new THREE.BoxGeometry(0.24, 1.15, 0.3);
      const prong = reg(new THREE.Mesh(prongGeo, stoneMat));
      prong.position.set(Math.cos(ang) * 0.84, 3.86, Math.sin(ang) * 0.84);
      if (arenaId === 'frost') prong.scale.set(0.65, 2.2, 0.65);
      prong.rotation.y = -ang;
      prong.rotation.z = arenaId === 'olympus' ? 0 : -0.18;
      root.add(prong);
    }

    // Floating spinning diamond turret crystal
    const crystal = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), crystalMat), false);
    crystal.scale.set(0.82, 1.35, 0.82);
    crystal.position.y = 4.18;
    crystalCore = crystal;
    root.add(crystal);

    const halo = reg(new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.065, 8, 24), trimMat), false);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 4.14;
    orbitRing = halo;
    root.add(halo);

    // Subtle ground attack-range ring so players can read turret dive boundaries
    const rangeGeo = new THREE.RingGeometry(8.95, 9.25, 44);
    rangeGeo.rotateX(-Math.PI / 2);
    const rangeMat = new THREE.MeshBasicMaterial({
      color: teamMainHex,
      transparent: true,
      opacity: team === 'red' ? 0.24 : 0.14,
      depthWrite: false,
    });
    rangeRingMesh = new THREE.Mesh(rangeGeo, rangeMat);
    rangeRingMesh.position.y = 0.08;
    root.add(rangeRingMesh);
    beamOriginY = 4.15;
  } else if (kind === 'inhibitor') {
    root.add(createContactShadowMesh(shadowTex, 2.0));

    const dais = reg(new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.82, 0.48, 6), stoneMat));
    dais.position.y = 0.24;
    const trimRing = reg(new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.1, 8, 24), trimMat));
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = 0.5;
    root.add(dais, trimRing);

    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const arch = reg(new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.85, 0.42), stoneMat));
      arch.position.set(Math.cos(ang) * 1.12, 1.25, Math.sin(ang) * 1.12);
      arch.rotation.y = -ang;
      arch.rotation.z = 0.28;
      root.add(arch);
    }

    const crystal = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.84, 0), crystalMat), false);
    crystal.scale.set(0.9, 1.32, 0.9);
    crystal.position.y = 1.92;
    crystalCore = crystal;
    root.add(crystal);

    const halo = reg(new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.065, 8, 26), trimMat), false);
    halo.rotation.x = Math.PI / 2.4;
    halo.position.y = 1.92;
    orbitRing = halo;
    root.add(halo);
    beamOriginY = 1.92;
  } else if (kind === 'nexus') {
    root.add(createContactShadowMesh(shadowTex, 2.85));

    const step1 = reg(new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.68, 0.44, 12), stoneMat));
    step1.position.y = 0.22;
    const step2 = reg(new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.15, 0.42, 12), trimMat));
    step2.position.y = 0.62;
    root.add(step1, step2);

    // 4 monumental arched stone buttresses around the Nexus crystal
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const pillar = reg(new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.85, 0.56), stoneMat));
      pillar.position.set(Math.cos(ang) * 1.65, 1.72, Math.sin(ang) * 1.65);
      pillar.rotation.y = -ang;
      pillar.rotation.z = 0.24;
      const cap = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), crystalMat), false);
      cap.position.set(Math.cos(ang) * 1.32, 3.18, Math.sin(ang) * 1.32);
      root.add(pillar, cap);
    }

    // Colossal spinning multi-faceted Nexus Crystal Core
    const coreGrp = new THREE.Group();
    coreGrp.position.y = 2.68;
    const mainGem = reg(new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 0), crystalMat), false);
    mainGem.scale.set(0.88, 1.52, 0.88);
    const innerGem = reg(new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 0), trimMat), false);
    coreGrp.add(mainGem, innerGem);
    crystalCore = coreGrp;
    root.add(coreGrp);

    // Twin counter-rotating metallic gimbal rings
    const ring1 = reg(new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.085, 10, 32), trimMat), false);
    ring1.position.y = 2.68;
    ring1.rotation.x = Math.PI / 3;
    const ring2 = reg(new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.065, 8, 32), crystalMat), false);
    ring2.position.y = 2.68;
    ring2.rotation.y = Math.PI / 3;
    orbitRing = ring1;
    secondaryRing = ring2;
    root.add(ring1, ring2);
    beamOriginY = 2.68;
  } else {
    // Jungle Rune Power Crystal Cluster
    root.add(createContactShadowMesh(shadowTex, 1.4));

    const rockBase = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(1.02, 0), stoneMat));
    rockBase.scale.set(1.22, 0.56, 1.12);
    rockBase.position.y = 0.36;
    root.add(rockBase);

    const cluster = new THREE.Group();
    cluster.position.y = 1.2;
    const mainSpike = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), crystalMat), false);
    mainSpike.scale.set(0.74, 1.85, 0.74);
    cluster.add(mainSpike);
    const offsets: Array<[number, number, number, number, number]> = [
      [-0.46, -0.25, 0.24, 0.36, 0.62],
      [0.48, -0.22, -0.2, -0.34, 0.58],
      [0.1, -0.28, 0.48, 0.22, 0.52],
    ];
    for (const [ox, oy, oz, rz, sc] of offsets) {
      const sp = reg(new THREE.Mesh(new THREE.OctahedronGeometry(0.42 * sc, 0), crystalMat), false);
      sp.scale.set(0.75, 1.65, 0.75);
      sp.position.set(ox, oy, oz);
      sp.rotation.z = rz;
      cluster.add(sp);
    }
    crystalCore = cluster;
    root.add(cluster);

    const halo = reg(new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.05, 6, 22), trimMat), false);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.95;
    orbitRing = halo;
    root.add(halo);
    beamOriginY = 1.35;
  }

  return {
    root,
    crystalCore,
    orbitRing,
    secondaryRing,
    rangeRingMesh,
    beamOriginY,
    flashMeshes,
  };
}

/**
 * Builds crisp articulated Victorian Gothic & Steampunk Lane Minion rigs
 * (Blue Team vs Red Team): Gothic Spectral Knight (Melee), Moon Cultist Acolyte (Caster),
 * and Riveted Steampunk Siege Cannon (Cannon).
 */
export function buildLaneMinionModel(
  team: MobaTeam,
  kind: LaneMinionKind,
  armorTex: ArmorTextureSet,
  shadowTex: THREE.Texture,
): LaneMinionRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const shadowR = kind === 'cannon' ? 0.92 : 0.58;
  root.add(createContactShadowMesh(shadowTex, shadowR));

  const flashMeshes: THREE.Mesh[] = [];
  const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    flashMeshes.push(m);
    return m;
  };

  const cloakColor = team === 'blue' ? 0x16365e : 0x6b1220;
  const trimColor = team === 'blue' ? 0xb59b5c : 0xc8963e;
  const visorColor = team === 'blue' ? 0x5eead4 : 0xf43f5e;
  const darkMetal = 0x1d222c;

  const cloakMat = new THREE.MeshStandardMaterial({
    color: cloakColor,
    map: armorTex.gothicDamaskMap ?? armorTex.fabricMap,
    normalMap: armorTex.gothicDamaskNormalMap ?? armorTex.fabricNormalMap,
    roughnessMap: armorTex.gothicDamaskRoughnessMap ?? null,
    roughness: 0.78,
    metalness: 0.14,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: team === 'blue' ? 0x222c3c : 0x36191f,
    map: armorTex.painterlyLeatherMap ?? armorTex.leatherMap,
    normalMap: armorTex.painterlyLeatherNormalMap ?? armorTex.leatherNormalMap,
    roughness: 0.76,
    metalness: 0.1,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    map: armorTex.armorMap,
    normalMap: armorTex.normalMap,
    roughness: 0.36,
    metalness: 0.86,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: darkMetal,
    map: armorTex.armorMap,
    normalMap: armorTex.normalMap,
    roughness: 0.46,
    metalness: 0.82,
  });
  const dialMat = new THREE.MeshStandardMaterial({
    color: 0xf1ece1,
    roughness: 0.4,
    metalness: 0.1,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: visorColor,
    emissive: visorColor,
    emissiveIntensity: 0.92,
    roughness: 0.22,
  });

  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();

  if (kind === 'cannon') {
    // Steampunk Riveted Brass & Iron Siege Cannon with Pressure Gauge & Twin Smokestacks
    const chassis = mk(new THREE.BoxGeometry(0.94, 0.52, 1.12), leatherMat);
    chassis.position.y = 0.54;
    const boiler = mk(new THREE.CylinderGeometry(0.38, 0.44, 0.86, 10), ironMat);
    boiler.rotation.x = Math.PI / 2;
    boiler.position.set(0, 0.92, -0.08);
    // Brass Boiler Bands
    for (const bz of [-0.32, 0.12]) {
      const band = mk(new THREE.TorusGeometry(0.42, 0.042, 6, 16), metalMat);
      band.position.set(0, 0.92, bz);
      body.add(band);
    }
    // White Circular Pressure Gauge Dial on Side
    for (const s of [-1, 1]) {
      const dialRim = mk(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), metalMat);
      dialRim.rotation.z = Math.PI / 2;
      dialRim.position.set(s * 0.48, 0.64, 0.1);
      const dialFace = mk(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12), dialMat, false);
      dialFace.rotation.z = Math.PI / 2;
      dialFace.position.set(s * 0.49, 0.64, 0.1);
      // Rear Brass Smokestacks
      const stack = mk(new THREE.CylinderGeometry(0.07, 0.09, 0.66, 8), metalMat);
      stack.position.set(s * 0.26, 1.38, -0.36);
      const stackTop = mk(new THREE.TorusGeometry(0.08, 0.025, 6, 10), ironMat);
      stackTop.rotation.x = Math.PI / 2;
      stackTop.position.set(s * 0.26, 1.71, -0.36);
      body.add(dialRim, dialFace, stack, stackTop);
    }
    const coreLens = mk(new THREE.SphereGeometry(0.18, 10, 8), glowMat, false);
    coreLens.position.set(0, 0.92, 0.36);
    body.add(chassis, boiler, coreLens);

    // Dual Brass-Banded Ether Cannon Barrels + Spoked Siege Wheels
    for (const s of [-1, 1]) {
      const barrel = mk(new THREE.CylinderGeometry(0.11, 0.14, 0.92, 8), ironMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(s * 0.3, 0.76, 0.62);
      const muzzle = mk(new THREE.TorusGeometry(0.125, 0.036, 6, 12), glowMat, false);
      muzzle.position.set(s * 0.3, 0.76, 1.06);
      body.add(barrel, muzzle);

      const wheelGrp = s < 0 ? leftLeg : rightLeg;
      wheelGrp.position.set(s * 0.58, 0.34, 0);
      const wheelRim = mk(new THREE.TorusGeometry(0.3, 0.065, 6, 12), metalMat);
      wheelRim.rotation.y = Math.PI / 2;
      const hub = mk(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 8), ironMat);
      hub.rotation.z = Math.PI / 2;
      wheelGrp.add(wheelRim, hub);
      body.add(wheelGrp);
    }

    leftArm.position.set(-0.52, 0.82, 0.1);
    rightArm.position.set(0.52, 0.82, 0.1);
    body.add(leftArm, rightArm);
  } else {
    const isCaster = kind === 'caster';
    // Victorian Gothic Minion: Spectral Knight (Melee) or Moon Cultist Acolyte (Caster)
    const coat = mk(
      new THREE.CylinderGeometry(0.21, isCaster ? 0.44 : 0.38, 0.86, 8),
      cloakMat,
    );
    coat.position.y = 0.6;
    const corset = mk(new THREE.BoxGeometry(0.42, 0.36, 0.3), isCaster ? leatherMat : ironMat);
    corset.position.set(0, 0.78, 0.05);
    // Upturned Victorian Gothic Collar
    const collar = mk(
      new THREE.CylinderGeometry(0.28, 0.2, 0.22, 8, 1, true, Math.PI * 0.22, Math.PI * 1.56),
      cloakMat,
    );
    collar.position.set(0, 1.06, -0.02);
    collar.rotation.y = Math.PI;
    const buckle = mk(new THREE.BoxGeometry(0.14, 0.12, 0.06), metalMat);
    buckle.position.set(0, 0.58, 0.22);

    const head = mk(
      isCaster ? new THREE.ConeGeometry(0.32, 0.62, 7) : new THREE.DodecahedronGeometry(0.25, 0),
      isCaster ? cloakMat : ironMat,
    );
    head.position.set(0, isCaster ? 1.32 : 1.18, 0);
    if (!isCaster) {
      const helmCrest = mk(new THREE.ConeGeometry(0.07, 0.28, 4), metalMat);
      helmCrest.position.set(0, 1.44, -0.02);
      body.add(helmCrest);
    }
    const faceShadow = mk(new THREE.SphereGeometry(0.18, 8, 6), ironMat, false);
    faceShadow.position.set(0, 1.12, 0.07);
    const eyeL = mk(new THREE.SphereGeometry(0.042, 6, 6), glowMat, false);
    eyeL.position.set(-0.075, 1.13, 0.23);
    const eyeR = mk(new THREE.SphereGeometry(0.042, 6, 6), glowMat, false);
    eyeR.position.set(0.075, 1.13, 0.23);
    body.add(coat, corset, collar, buckle, head, faceShadow, eyeL, eyeR);

    // Legs
    leftLeg.position.set(-0.14, 0.28, 0);
    rightLeg.position.set(0.14, 0.28, 0);
    const lFoot = mk(new THREE.BoxGeometry(0.14, 0.28, 0.2), leatherMat);
    lFoot.position.y = -0.12;
    const rFoot = mk(new THREE.BoxGeometry(0.14, 0.28, 0.2), leatherMat);
    rFoot.position.y = -0.12;
    leftLeg.add(lFoot);
    rightLeg.add(rFoot);

    // Arms + Gothic Weapons
    leftArm.position.set(-0.33, 0.9, 0);
    rightArm.position.set(0.33, 0.9, 0);
    const lArmM = mk(new THREE.BoxGeometry(0.12, 0.36, 0.12), cloakMat);
    lArmM.position.y = -0.15;
    const rArmM = mk(new THREE.BoxGeometry(0.12, 0.36, 0.12), cloakMat);
    rArmM.position.y = -0.15;
    leftArm.add(lArmM);
    rightArm.add(rArmM);

    if (isCaster) {
      // Gothic Brass Lantern Staff
      const staff = mk(new THREE.CylinderGeometry(0.032, 0.04, 1.18, 6), metalMat);
      staff.position.set(0.04, 0.08, 0.24);
      staff.rotation.x = 0.24;
      const cage = mk(new THREE.CylinderGeometry(0.14, 0.11, 0.26, 6), glowMat, false);
      cage.position.set(0.04, 0.68, 0.38);
      const cap = mk(new THREE.ConeGeometry(0.17, 0.16, 6), ironMat);
      cap.position.set(0.04, 0.87, 0.38);
      rightArm.add(staff, cage, cap);
    } else {
      // Gothic Knight Heater Shield with Brass Cross + Halberd Broadblade
      const shield = mk(new THREE.BoxGeometry(0.1, 0.62, 0.46), ironMat);
      shield.position.set(-0.09, -0.06, 0.16);
      const crossV = mk(new THREE.BoxGeometry(0.12, 0.44, 0.07), metalMat);
      crossV.position.set(-0.09, -0.06, 0.18);
      const crossH = mk(new THREE.BoxGeometry(0.12, 0.07, 0.32), metalMat);
      crossH.position.set(-0.09, 0.02, 0.18);
      leftArm.add(shield, crossV, crossH);

      const haft = mk(new THREE.CylinderGeometry(0.03, 0.035, 0.95, 6), leatherMat);
      haft.position.set(0, -0.04, 0.34);
      haft.rotation.x = Math.PI / 3;
      const blade = mk(new THREE.ConeGeometry(0.11, 0.46, 4), metalMat);
      blade.position.set(0, 0.2, 0.64);
      blade.rotation.x = Math.PI / 3;
      rightArm.add(haft, blade);
    }

    body.add(leftLeg, rightLeg, leftArm, rightArm);
  }

  return {
    root,
    body,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    flashMeshes,
  };
}
