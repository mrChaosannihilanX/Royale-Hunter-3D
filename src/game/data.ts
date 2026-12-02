import type {
  ArenaDefinition,
  ArenaId,
  AuraEffect,
  GameModeDefinition,
  HeroDefinition,
  HeroId,
  HeroSkin,
  MobaLane,
  MobaStructureKind,
  MobaTeam,
  PerkDefinition,
  PetDefinition,
  PetId,
} from './types';

export interface MobaStructureSpawn {
  id: string;
  kind: MobaStructureKind;
  team: MobaTeam | 'neutral';
  lane?: MobaLane;
  label: string;
  x: number;
  z: number;
  radius: number;
  maxHp: number;
}

export interface MobaMapLayout {
  blueBase: { x: number; z: number };
  redBase: { x: number; z: number };
  lanes: Record<MobaLane, Array<{ x: number; z: number }>>;
  riverPoints: Array<{ x: number; z: number }>;
  structures: MobaStructureSpawn[];
  jungleMiniBossCamps: Array<{
    id: string;
    label: string;
    x: number;
    z: number;
    archetype: 'miniboss_ogre' | 'miniboss_lich' | 'miniboss_titan';
  }>;
  baronPit: { x: number; z: number };
  dragonPit: { x: number; z: number };
}

/**
 * Deterministic Summoner's Rift–inspired 3-lane MOBA layout scaled proportionally
 * to any biome's arenaRadius: Blue Team (SW) vs Red Team (NE), Top/Mid/Bot lanes,
 * diagonal River, Turrets, Inhibitors, Nexus Crystals, Jungle Power Crystals,
 * Jungle Mini-Boss Camps, and Baron/Dragon Epic Boss Pits.
 */
export function getMobaMapLayout(arenaRadius: number): MobaMapLayout {
  const R = arenaRadius;
  const blueBase = { x: -R * 0.54, z: R * 0.54 };
  const redBase = { x: R * 0.54, z: -R * 0.54 };

  const lanes: Record<MobaLane, Array<{ x: number; z: number }>> = {
    mid: [
      { x: blueBase.x, z: blueBase.z },
      { x: -R * 0.36, z: R * 0.36 },
      { x: -R * 0.18, z: R * 0.18 },
      { x: 0, z: 0 },
      { x: R * 0.18, z: -R * 0.18 },
      { x: R * 0.36, z: -R * 0.36 },
      { x: redBase.x, z: redBase.z },
    ],
    top: [
      { x: blueBase.x, z: blueBase.z },
      { x: -R * 0.64, z: R * 0.24 },
      { x: -R * 0.66, z: -R * 0.12 },
      { x: -R * 0.56, z: -R * 0.54 },
      { x: -R * 0.14, z: -R * 0.66 },
      { x: R * 0.24, z: -R * 0.64 },
      { x: redBase.x, z: redBase.z },
    ],
    bot: [
      { x: blueBase.x, z: blueBase.z },
      { x: -R * 0.24, z: R * 0.64 },
      { x: R * 0.14, z: R * 0.66 },
      { x: R * 0.56, z: R * 0.54 },
      { x: R * 0.66, z: R * 0.12 },
      { x: R * 0.64, z: -R * 0.24 },
      { x: redBase.x, z: redBase.z },
    ],
  };

  const riverPoints = [
    { x: -R * 0.64, z: -R * 0.64 },
    { x: -R * 0.34, z: -R * 0.34 },
    { x: 0, z: 0 },
    { x: R * 0.34, z: R * 0.34 },
    { x: R * 0.64, z: R * 0.64 },
  ];

  const structures: MobaStructureSpawn[] = [
    // Nexus Crystals
    {
      id: 'blue_nexus',
      kind: 'nexus',
      team: 'blue',
      label: 'Nexus Aliat',
      x: blueBase.x,
      z: blueBase.z,
      radius: 2.35,
      maxHp: 3200,
    },
    {
      id: 'red_nexus',
      kind: 'nexus',
      team: 'red',
      label: 'Nexus Inamic',
      x: redBase.x,
      z: redBase.z,
      radius: 2.35,
      maxHp: 3200,
    },
    // Base Inhibitor Crystals
    {
      id: 'blue_inhib',
      kind: 'inhibitor',
      team: 'blue',
      lane: 'mid',
      label: 'Inhibitor Aliat',
      x: -R * 0.37,
      z: R * 0.37,
      radius: 1.55,
      maxHp: 1450,
    },
    {
      id: 'red_inhib',
      kind: 'inhibitor',
      team: 'red',
      lane: 'mid',
      label: 'Inhibitor Inamic',
      x: R * 0.37,
      z: -R * 0.37,
      radius: 1.55,
      maxHp: 1450,
    },
    // Blue Team Lane Turrets
    {
      id: 'blue_turret_mid',
      kind: 'turret',
      team: 'blue',
      lane: 'mid',
      label: 'Turn Mid Aliat',
      x: -R * 0.22,
      z: R * 0.22,
      radius: 1.45,
      maxHp: 1150,
    },
    {
      id: 'blue_turret_top',
      kind: 'turret',
      team: 'blue',
      lane: 'top',
      label: 'Turn Top Aliat',
      x: -R * 0.62,
      z: R * 0.08,
      radius: 1.45,
      maxHp: 1150,
    },
    {
      id: 'blue_turret_bot',
      kind: 'turret',
      team: 'blue',
      lane: 'bot',
      label: 'Turn Bot Aliat',
      x: -R * 0.08,
      z: R * 0.62,
      radius: 1.45,
      maxHp: 1150,
    },
    // Red Team Lane Turrets
    {
      id: 'red_turret_mid',
      kind: 'turret',
      team: 'red',
      lane: 'mid',
      label: 'Turn Mid Inamic',
      x: R * 0.22,
      z: -R * 0.22,
      radius: 1.45,
      maxHp: 1150,
    },
    {
      id: 'red_turret_top',
      kind: 'turret',
      team: 'red',
      lane: 'top',
      label: 'Turn Top Inamic',
      x: R * 0.08,
      z: -R * 0.62,
      radius: 1.45,
      maxHp: 1150,
    },
    {
      id: 'red_turret_bot',
      kind: 'turret',
      team: 'red',
      lane: 'bot',
      label: 'Turn Bot Inamic',
      x: R * 0.62,
      z: -R * 0.08,
      radius: 1.45,
      maxHp: 1150,
    },
    // 4 Neutral Jungle Rune Power Crystals
    {
      id: 'crystal_west',
      kind: 'power_crystal',
      team: 'neutral',
      label: 'Cristal de Putere Vest',
      x: -R * 0.36,
      z: -R * 0.04,
      radius: 1.2,
      maxHp: 420,
    },
    {
      id: 'crystal_north',
      kind: 'power_crystal',
      team: 'neutral',
      label: 'Cristal de Putere Nord',
      x: -R * 0.04,
      z: -R * 0.36,
      radius: 1.2,
      maxHp: 420,
    },
    {
      id: 'crystal_east',
      kind: 'power_crystal',
      team: 'neutral',
      label: 'Cristal de Putere Est',
      x: R * 0.36,
      z: R * 0.04,
      radius: 1.2,
      maxHp: 420,
    },
    {
      id: 'crystal_south',
      kind: 'power_crystal',
      team: 'neutral',
      label: 'Cristal de Putere Sud',
      x: R * 0.04,
      z: R * 0.36,
      radius: 1.2,
      maxHp: 420,
    },
  ];

  const baronPit = { x: -R * 0.39, z: -R * 0.39 };
  const dragonPit = { x: R * 0.39, z: R * 0.39 };

  const jungleMiniBossCamps: MobaMapLayout['jungleMiniBossCamps'] = [
    {
      id: 'camp_red_buff',
      label: 'Gardianul Roșu al Junglei',
      x: -R * 0.3,
      z: R * 0.05,
      archetype: 'miniboss_ogre',
    },
    {
      id: 'camp_blue_buff',
      label: 'Gardianul Arcan al Junglei',
      x: R * 0.3,
      z: -R * 0.05,
      archetype: 'miniboss_lich',
    },
    {
      id: 'camp_dragon',
      label: 'Gardianul Râului',
      x: dragonPit.x,
      z: dragonPit.z,
      archetype: 'miniboss_titan',
    },
  ];

  return {
    blueBase,
    redBase,
    lanes,
    riverPoints,
    structures,
    jungleMiniBossCamps,
    baronPit,
    dragonPit,
  };
}

export const ARENAS: ArenaDefinition[] = [
  {
    id: 'sanctuary',
    name: 'Pădurea Smaraldului',
    subtitle: 'Rift Silvan · 3 Culoare',
    description:
      'Rift clasic în pădure seculară cu poteci de piatră acoperite de mușchi, poduri de lemn peste râu limpede, turnuri de strajă și mini-boși de junglă.',
    biomeBonus: '+25% Vindecare în Fântâni & Zone HP',
    arenaRadius: 37,
    sizeLabel: 'Medie (74m)',
    terrainProfile: 'Rift Silvan & Poduri de Lemn',
    elevationHeight: 1.05,
    accentHex: '#10b981',
    fogHex: 0x0f1f1a,
    skyTopHex: 0x08161a,
    skyMidHex: 0x16332c,
    skyHorizonHex: 0x2a4d3d,
    keyLightHex: 0xf7dca8,
    keyLightIntensity: 0.98,
    hemiSkyHex: 0x6ea68b,
    hemiGroundHex: 0x132219,
    hemiIntensity: 0.36,
    rimLightHex: 0x56a88a,
    rimLightIntensity: 0.28,
    ringHex: 0xd97706,
    runeHex: 0x10b981,
    flameHex: 0xfde047,
    flameEmissiveHex: 0xea580c,
    moteColors: [0x34d399, 0xfbbf24, 0x86efac],
  },
  {
    id: 'volcano',
    name: 'Craterul de Magmă',
    subtitle: 'Rift Vulcanic · 3 Culoare',
    description:
      'Calderă de obsidian cu râu incandescent de lavă, poduri de fier forjat, turnuri-forjă, cristale vulcanice și erupții active.',
    biomeBonus: 'Erupții de Magmă tactice în arenă',
    arenaRadius: 33,
    sizeLabel: 'Compactă (66m)',
    terrainProfile: 'Rift de Obsidian & Râu de Lavă',
    elevationHeight: 1.38,
    accentHex: '#f97316',
    fogHex: 0x1d0b0a,
    skyTopHex: 0x120405,
    skyMidHex: 0x33100d,
    skyHorizonHex: 0x5c2112,
    keyLightHex: 0xf59d62,
    keyLightIntensity: 0.96,
    hemiSkyHex: 0x9c4832,
    hemiGroundHex: 0x1f0906,
    hemiIntensity: 0.32,
    rimLightHex: 0xef4444,
    rimLightIntensity: 0.38,
    ringHex: 0xf97316,
    runeHex: 0xf97316,
    flameHex: 0xfef08a,
    flameEmissiveHex: 0xdc2626,
    moteColors: [0xf97316, 0xfbbf24, 0xef4444],
  },
  {
    id: 'frost',
    name: 'Citadela Gheții',
    subtitle: 'Rift Glacial · 3 Culoare',
    description:
      'Fortăreață arctică cu drumuri de gheață sculptată, râu înghețat crăpat, arcuri de cristal, turnuri glaciale și aurore boreale.',
    biomeBonus: '+18% Viteză de Mișcare pe Gheață',
    arenaRadius: 39,
    sizeLabel: 'Largă (78m)',
    terrainProfile: 'Rift Arctic & Poduri de Gheață',
    elevationHeight: 1.25,
    accentHex: '#38bdf8',
    fogHex: 0x0b1c2e,
    skyTopHex: 0x040d1d,
    skyMidHex: 0x0e2f4f,
    skyHorizonHex: 0x225073,
    keyLightHex: 0xc2def5,
    keyLightIntensity: 0.92,
    hemiSkyHex: 0x6caad4,
    hemiGroundHex: 0x112438,
    hemiIntensity: 0.36,
    rimLightHex: 0x38bdf8,
    rimLightIntensity: 0.34,
    ringHex: 0x38bdf8,
    runeHex: 0x67e8f9,
    flameHex: 0xa5f3fc,
    flameEmissiveHex: 0x0284c7,
    moteColors: [0xe0f2fe, 0x38bdf8, 0x67e8f9],
  },
  {
    id: 'desert',
    name: 'Ruinele Faraonului',
    subtitle: 'Rift Solar · 3 Culoare',
    description:
      'Deșert auriu sub soare arzător cu drumuri de gresie cu hieroglife, canal de oază cu palmieri, obeliscuri-turn și piramide uriașe.',
    biomeBonus: '+30% Cufere & Aur din Ruine',
    arenaRadius: 42,
    sizeLabel: 'Mare (84m)',
    terrainProfile: 'Rift de Gresie & Canal Oază',
    elevationHeight: 1.42,
    accentHex: '#eab308',
    fogHex: 0x2e1e10,
    skyTopHex: 0x1b1526,
    skyMidHex: 0x523118,
    skyHorizonHex: 0x8a5424,
    keyLightHex: 0xf7d28d,
    keyLightIntensity: 1.02,
    hemiSkyHex: 0xc9965b,
    hemiGroundHex: 0x2d1b0e,
    hemiIntensity: 0.35,
    rimLightHex: 0xf59e0b,
    rimLightIntensity: 0.3,
    ringHex: 0xfbbf24,
    runeHex: 0xfbbf24,
    flameHex: 0xfef08a,
    flameEmissiveHex: 0xd97706,
    moteColors: [0xfde68a, 0xf59e0b, 0xfcd34d],
  },
  {
    id: 'swamp',
    name: 'Mlaștina Otrăvită',
    subtitle: 'Rift Toxic · 3 Culoare',
    description:
      'Smârc dens cu pasarele suspendate din lemn putrezit, canal acid bioluminiscent, ciuperci gigantice luminoase și spori veninoși.',
    biomeBonus: '+25% Daune Otravă/Arsură & Spori Toxici',
    arenaRadius: 36,
    sizeLabel: 'Medie (72m)',
    terrainProfile: 'Pasarele de Lemn & Canal Acid',
    elevationHeight: 0.95,
    accentHex: '#84cc16',
    fogHex: 0x0a1a0e,
    skyTopHex: 0x040d07,
    skyMidHex: 0x0e2a16,
    skyHorizonHex: 0x1e4422,
    keyLightHex: 0xaed98c,
    keyLightIntensity: 0.86,
    hemiSkyHex: 0x4e8a4e,
    hemiGroundHex: 0x0d1c0e,
    hemiIntensity: 0.32,
    rimLightHex: 0x84cc16,
    rimLightIntensity: 0.36,
    ringHex: 0x84cc16,
    runeHex: 0xa3e635,
    flameHex: 0xd9f99d,
    flameEmissiveHex: 0x65a30d,
    moteColors: [0xa3e635, 0x34d399, 0xc084fc],
  },
  {
    id: 'crypt',
    name: 'Cripta Umbrelor',
    subtitle: 'Rift Gotic · 3 Culoare',
    description:
      'Necropolă sub lună argintie cu alei de ardezie, garduri din fier forjat, pietre funerare, râul sufletelor și turnuri gotice.',
    biomeBonus: '+25% XP & +15% Șansă Critică',
    arenaRadius: 34,
    sizeLabel: 'Compactă (68m)',
    terrainProfile: 'Necropolă Gotică & Râul Sufletelor',
    elevationHeight: 1.15,
    accentHex: '#a855f7',
    fogHex: 0x110b1f,
    skyTopHex: 0x060311,
    skyMidHex: 0x1a0f33,
    skyHorizonHex: 0x2c1a4f,
    keyLightHex: 0xbba4e8,
    keyLightIntensity: 0.86,
    hemiSkyHex: 0x67549c,
    hemiGroundHex: 0x100a1a,
    hemiIntensity: 0.3,
    rimLightHex: 0xa855f7,
    rimLightIntensity: 0.38,
    ringHex: 0xa855f7,
    runeHex: 0xc084fc,
    flameHex: 0xe9d5ff,
    flameEmissiveHex: 0x7e22ce,
    moteColors: [0xc084fc, 0x38bdf8, 0xf472b6],
  },
  {
    id: 'olympus',
    name: 'Templul Olimpului',
    subtitle: 'Rift Celest · 3 Culoare',
    description:
      'Acropolă elenă de marmură albă cu bulevarde aurite, apeduct celest, colonade dorice, chiparoși mediteraneeni și turnuri olimpice.',
    biomeBonus: '-20% Cooldown Puteri [R] și [E]',
    arenaRadius: 44,
    sizeLabel: 'Gigantică (88m)',
    terrainProfile: 'Acropolă de Marmură & Apeduct Celest',
    elevationHeight: 1.6,
    accentHex: '#f59e0b',
    fogHex: 0x1d2d4a,
    skyTopHex: 0x10254a,
    skyMidHex: 0x2a4f82,
    skyHorizonHex: 0x5c7ea8,
    keyLightHex: 0xf6e2bc,
    keyLightIntensity: 1.0,
    hemiSkyHex: 0x8ab4de,
    hemiGroundHex: 0x242e40,
    hemiIntensity: 0.38,
    rimLightHex: 0xeab308,
    rimLightIntensity: 0.3,
    ringHex: 0xfbbf24,
    runeHex: 0x38bdf8,
    flameHex: 0xfef08a,
    flameEmissiveHex: 0xf59e0b,
    moteColors: [0xfde047, 0x7dd3fc, 0xffffff],
  },
];

export function getArenaDef(id: ArenaId): ArenaDefinition {
  return ARENAS.find((a) => a.id === id) ?? ARENAS[0];
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic multi-level 3D ground elevation shared between terrain vertex displacement
 * in models.ts and character/monster/prop/effect grounding in engine.ts.
 * Sculpts authentic League of Legends MOBA terrain: raised Blue/Red Base plateaus,
 * flattened walkable Top/Mid/Bot lanes, a depressed diagonal River channel, and elevated
 * biome Jungle hills between lanes. Always flat (0) near center pedestal (r <= 4.4).
 */
export function getArenaGroundHeight(arenaId: ArenaId, x: number, z: number): number {
  const r = Math.hypot(x, z);
  const centerFade = smoothstep(4.4, 7.6, r);
  if (centerFade <= 0.001) return 0;

  const def = getArenaDef(arenaId);
  const maxR = def.arenaRadius;
  const edgeFade = 1 - smoothstep(maxR - 2.4, maxR + 1.8, r) * 0.4;
  const ang = Math.atan2(z, x);

  // Biome base organic relief (Jungle ridges & hills)
  let h = 0;
  if (arenaId === 'sanctuary') {
    const ringTerrace = smoothstep(12.0, 15.2, r) * (1 - smoothstep(23.5, 27.5, r));
    const outerRise = smoothstep(26.5, 31.0, r) * 0.4;
    const knolls = Math.sin(x * 0.145) * Math.cos(z * 0.145) * 0.36 + 0.36;
    const microMound = (Math.sin(x * 0.32 + z * 0.25) * 0.5 + 0.5) * 0.12;
    h = (ringTerrace * 0.72 + outerRise + knolls * 0.44 + microMound) * def.elevationHeight * 1.12;
  } else if (arenaId === 'volcano') {
    const rimRise = smoothstep(9.5, maxR - 3.5, r);
    const craterStep = smoothstep(16.5, 19.2, r) * 0.35;
    const ridges = Math.pow(Math.abs(Math.sin(ang * 4 + r * 0.11)), 1.35) * 0.44;
    const basaltCrag = (Math.sin(x * 0.26 - z * 0.21) * 0.5 + 0.5) * 0.15 * rimRise;
    h = (rimRise * 0.8 + craterStep + ridges * rimRise + basaltCrag) * def.elevationHeight * 1.12;
  } else if (arenaId === 'frost') {
    const lobes = Math.max(0, Math.cos(ang * 3 - 0.35));
    const plateau1 = smoothstep(0.22, 0.56, lobes) * smoothstep(8.2, 13.5, r);
    const plateau2 = smoothstep(0.55, 0.82, lobes) * smoothstep(15.0, 19.5, r) * 0.42;
    const drift = (Math.sin(x * 0.13 + z * 0.1) * 0.5 + 0.5) * 0.25;
    h = (plateau1 * 0.82 + plateau2 + drift * 0.28) * def.elevationHeight * 1.12;
  } else if (arenaId === 'desert') {
    const duneA = Math.pow(Math.sin(x * 0.13 + z * 0.08) * 0.5 + 0.5, 1.35);
    const duneB = Math.pow(Math.cos(x * 0.07 - z * 0.15) * 0.5 + 0.5, 1.25);
    const outerDune = smoothstep(11.0, 25.0, r) * 0.34;
    h = (duneA * 0.65 + duneB * 0.35 + outerDune) * def.elevationHeight * 1.15;
  } else if (arenaId === 'swamp') {
    const islandWave = Math.cos(ang * 4 + Math.sin(r * 0.12) * 0.35) * 0.5 + 0.5;
    const midBand = smoothstep(7.8, 12.2, r) * (1 - smoothstep(23.5, 29.0, r));
    const hummock = (Math.sin(x * 0.24) * Math.sin(z * 0.24) * 0.5 + 0.5) * 0.22;
    h = (smoothstep(0.3, 0.7, islandWave) * midBand * 0.96 + hummock * 0.45) * def.elevationHeight * 1.15;
  } else if (arenaId === 'crypt') {
    const crossAisle = Math.min(Math.abs(Math.sin(ang * 2)), 1);
    const balcony1 = smoothstep(0.28, 0.56, crossAisle) * smoothstep(9.0, 13.5, r) * 0.6;
    const balcony2 = smoothstep(0.58, 0.84, crossAisle) * smoothstep(16.5, 20.5, r) * 0.48;
    h = (balcony1 + balcony2) * def.elevationHeight * 1.15;
  } else if (arenaId === 'olympus') {
    const tier1 = smoothstep(10.5, 13.2, r) * 0.44;
    const tier2 = smoothstep(20.5, 23.4, r) * 0.4;
    const tier3 = smoothstep(30.0, 33.2, r) * 0.34;
    h = (tier1 + tier2 + tier3) * def.elevationHeight * 1.12;
  }

  let baseH = Math.max(0, h * centerFade * edgeFade);

  // MOBA 3-Lane Sculpting:
  // 1) Diagonal Mid Lane (x + z ≈ 0) flattened gently into a crisp combat corridor
  const distMid = Math.abs(x + z) * 0.7071;
  const midMask = 1 - smoothstep(2.4, 5.2, distMid);
  // 2) Diagonal River Channel (x - z ≈ 0) carved smoothly into a shallow valley
  const distRiver = Math.abs(x - z) * 0.7071;
  const riverMask = (1 - smoothstep(2.3, 5.0, distRiver)) * smoothstep(4.6, 8.0, r) * (1 - smoothstep(maxR * 0.78, maxR * 0.92, r));
  // 3) Outer Top & Bot curved lanes (ring corridor around r ≈ 0.66*R)
  const distOuterRing = Math.abs(r - maxR * 0.66);
  const outerLaneMask = (1 - smoothstep(2.2, 4.8, distOuterRing)) * (1 - riverMask * 0.6);

  const laneFlatten = Math.max(midMask, outerLaneMask);
  // Flatten lanes toward a smooth walkable elevation (+0.22)
  baseH = baseH * (1 - laneFlatten * 0.72) + 0.2 * laneFlatten * centerFade;
  // Depress river channel slightly below zero so the biome river surface gleams inside a valley
  baseH = baseH * (1 - riverMask * 0.85) - 0.26 * riverMask;

  // 4) Raised Blue Base (SW) & Red Base (NE) Sanctuary Plateaus
  const dBlue = Math.hypot(x + maxR * 0.54, z - maxR * 0.54);
  const dRed = Math.hypot(x - maxR * 0.54, z + maxR * 0.54);
  const basePlateau = Math.max(1 - smoothstep(4.6, 8.0, dBlue), 1 - smoothstep(4.6, 8.0, dRed));
  if (basePlateau > 0.001) {
    baseH = baseH * (1 - basePlateau) + 0.48 * basePlateau;
  }

  return baseH;
}

export const GAME_MODES: GameModeDefinition[] = [
  {
    id: 'hunt',
    name: 'Vânătoare Clasică',
    subtitle: '90s · Puncte & Mini-Boși',
    description:
      'Vânează monștri, distruge obstacole și înfruntă mini-boși pe măsură ce urci în nivel. Folosește fântânile de HP și domină clasamentul!',
    durationSeconds: 90,
    trophyRewardWin: 24,
    goldRewardWin: 150,
    gemRewardWin: 6,
    accentHex: '#f59e0b',
  },
  {
    id: 'bounty',
    name: 'Coroana de Aur',
    subtitle: '90s · Recompense 3x',
    description:
      'Liderul poartă Coroana de Aur și oferă puncte triple la eliminare. Fii vânătorul suprem al arenei!',
    durationSeconds: 90,
    trophyRewardWin: 30,
    goldRewardWin: 190,
    gemRewardWin: 8,
    accentHex: '#ef4444',
  },
  {
    id: 'royale',
    name: 'Boss & Furtună',
    subtitle: '105s · Supraviețuire',
    description:
      'Ceața Corupției se strânge spre centru unde veghează Gardianul Coroanei. Elimină rivalii sau doboară Boss-ul!',
    durationSeconds: 105,
    trophyRewardWin: 36,
    goldRewardWin: 230,
    gemRewardWin: 12,
    accentHex: '#a855f7',
  },
  {
    id: 'rounds',
    name: 'Runde Hunt Royale',
    subtitle: '5 Runde · Valuri & Boss Final',
    description:
      'Exact ca în temnițele Hunt Royale: curăță 5 runde progresive de inamici, primești vindecare și perk bonus între runde, apoi înfruntă Boss-ul Suprem în Runda 5!',
    durationSeconds: 210,
    trophyRewardWin: 44,
    goldRewardWin: 280,
    gemRewardWin: 16,
    accentHex: '#10b981',
  },
  {
    id: 'dungeon',
    name: 'Temnița Boss-ului',
    subtitle: '5 Etaje · Atacuri Telegrafiate & Loot',
    description:
      'Coboară 5 etaje de temniță cu Mini-Boși pe fiecare nivel și Mega-Boss în Etajul 5 cu atacuri telegrafiate pe sol. Recompense masive în Pietre de Putere și Aur!',
    durationSeconds: 240,
    trophyRewardWin: 55,
    goldRewardWin: 340,
    gemRewardWin: 22,
    accentHex: '#f43f5e',
  },
  {
    id: 'cathedral_siege',
    name: 'Asediul Catedralei',
    subtitle: '5 Valuri Boss Rush · Scuturi & Eclipsă',
    description:
      'Mod Boss Rush Gotic: 5 valuri de Mini-Boși și Arhiepiscopul Eclipsei în Valul 5. Evită zonele roșii telegrafiate și sparge scuturile de fază pentru Stance Break!',
    durationSeconds: 270,
    trophyRewardWin: 68,
    goldRewardWin: 410,
    gemRewardWin: 26,
    accentHex: '#dc2626',
  },
];

export const MATCH_RELICS: import('./types').MatchRelicDefinition[] = [
  {
    id: 'relic_vamp_blade',
    name: 'Lama Vampirului',
    slotTag: 'Atac · Vampirism',
    cost: 120,
    summary: '+24% Daune și +12% Lifesteal la fiecare lovitură.',
    accentHex: '#ef4444',
  },
  {
    id: 'relic_ether_clock',
    name: 'Ceasornicul de Eter',
    slotTag: 'Timp · Cooldown',
    cost: 135,
    summary: '-22% Cooldown la toate abilitățile & +20% Rezonanță.',
    accentHex: '#38bdf8',
  },
  {
    id: 'relic_obsidian_cloak',
    name: 'Mantia de Obsidian',
    slotTag: 'Apărare · Scut',
    cost: 130,
    summary: '+260 HP Maxim, -14% Daune Primite & Scut +160 la 12s.',
    accentHex: '#a855f7',
  },
  {
    id: 'relic_hunter_scope',
    name: 'Ochiul Vânătorului',
    slotTag: 'Critic · Precizie',
    cost: 145,
    summary: '+22% Șansă Critică & +22% Viteză de Atac.',
    accentHex: '#f59e0b',
  },
  {
    id: 'relic_moon_boots',
    name: 'Cizmele Lunii',
    slotTag: 'Mobilitate',
    cost: 110,
    summary: '+18% Viteză de Mișcare & -25% Cooldown Dash/Parry.',
    accentHex: '#2dd4bf',
  },
  {
    id: 'relic_alch_vial',
    name: 'Fiola Alchimică',
    slotTag: 'Otravă · Alchimie',
    cost: 125,
    summary: '+16% Daune & atacurile aplică Otravă Corozivă (+26 DPS).',
    accentHex: '#22c55e',
  },
  {
    id: 'relic_blood_chalice',
    name: 'Potirul Sângeriu',
    slotTag: 'Sustain · Supremae',
    cost: 155,
    summary: 'La fiecare ucidere: +12% HP vindecat și -1.5s Cooldown Supremă.',
    accentHex: '#f43f5e',
  },
  {
    id: 'relic_cathedral_crown',
    name: 'Coroana Catedralei',
    slotTag: 'Anti-Boss · Asediu',
    cost: 180,
    summary: '+32% Daune vs Boși, Scuturi de Fază și Structuri MOBA.',
    accentHex: '#eab308',
  },
];

export function getMatchRelicDef(id: import('./types').MatchRelicId): import('./types').MatchRelicDefinition {
  return MATCH_RELICS.find((r) => r.id === id) ?? MATCH_RELICS[0];
}

export const HEROES: HeroDefinition[] = [
  {
    id: 'kael',
    name: 'Kael',
    title: 'Arcașul Regal',
    role: 'Arcaș Lunetist',
    description:
      'Inspirat de Arcașul clasic: trage săgeți rapide cu ricoșeu, iar fiecare a 3-a lovitură perforantă străpunge toți inamicii din linie.',
    attackStyle: 'bow',
    unlockCostGold: 0,
    unlockTrophiesReq: 0,
    unlockLevelReq: 0,
    baseHp: 470,
    baseDamage: 48,
    attackSpeed: 1.7,
    attackRange: 10.8,
    moveSpeed: 7.5,
    skillName: 'Săgeți Ricochet',
    skillDesc: 'Lansează 3 săgeți de vânător care ricoșează de 3 ori între inamici și eliberează spini toxici.',
    skillCooldown: 5.8,
    ultimateName: 'Ploaie de Săgeți',
    ultimateDesc: 'Cheamă o ploaie densă de săgeți de smarald din cer și trage un evantai perforant de 9 săgeți.',
    ultimateCooldown: 8.5,
    passiveTitle: 'Săgeată Perforantă',
    passiveDesc: 'Fiecare al 3-lea atac trage o săgeată lunetistă perforantă cu +35% daune și rază extinsă.',
    resonanceTitle: 'Salve Spectrale de Smarald',
    resonanceDesc: 'În Ruptură de Timp, cele 2 Ecouri Spectrale trag simultan săgeți perforante sincronizate cu +35% viteză.',
    accentHex: '#22c55e',
    uniquePerkIds: ['kael_ricochet', 'kael_doubleshot', 'kael_poison'],
  },
  {
    id: 'bram',
    name: 'Bram',
    title: 'Regele Securiei',
    role: 'Berserker Bumerang',
    description:
      'Războinic blindat cu topoare duble: spintecă în față și aruncă o secure rotativă bumerang care lovește la dus și la întors.',
    attackStyle: 'axe',
    unlockCostGold: 0,
    unlockTrophiesReq: 0,
    unlockLevelReq: 0,
    baseHp: 690,
    baseDamage: 74,
    attackSpeed: 1.1,
    attackRange: 5.2,
    moveSpeed: 6.6,
    skillName: 'Vârtejul Regal',
    skillDesc: 'Intră într-un vârtej rotativ de 2.6s ce spintecă tot în jur și oferă +140 scut de fier.',
    skillCooldown: 6.5,
    ultimateName: 'Furtuna Securiei',
    ultimateDesc: 'Cutremură arena cu o undă seismică masivă și aruncă 8 topoare bumerang în toate direcțiile.',
    ultimateCooldown: 9.0,
    passiveTitle: 'Secure Bumerang',
    passiveDesc: 'Reduce daunele primite cu 12% și aruncă la fiecare atac un topor rotativ ce se întoarce la erou.',
    resonanceTitle: 'Seismul Ecourilor de Fier',
    resonanceDesc: 'Ecourile Spectrale zdrobesc garda inamicilor cu unde de șoc duble și oferă +18% furt de viață.',
    accentHex: '#f97316',
    uniquePerkIds: ['bram_whirl', 'bram_seismic', 'bram_fury'],
  },
  {
    id: 'lyra',
    name: 'Lyra',
    title: 'Vrăjitoarea de Foc',
    role: 'Piromant Invocator',
    description:
      'Vrăjitoare de foc cu familiar Fenix: sferele sale explozive lasă bălți de lavă arzătoare și invocă spirite de foc autonome.',
    attackStyle: 'fireball',
    unlockCostGold: 320,
    unlockTrophiesReq: 20,
    unlockLevelReq: 0,
    baseHp: 440,
    baseDamage: 62,
    attackSpeed: 1.25,
    attackRange: 9.8,
    moveSpeed: 7.0,
    skillName: 'Ploaie de Meteoriți',
    skillDesc: 'Cheamă 4 meteoriți incendiari care aprind bălți persistente de lavă sub inamici.',
    skillCooldown: 6.2,
    ultimateName: 'Infernul Fenixului',
    ultimateDesc: 'Detonează o Nova Solară și invocă 2 Spirite de Foc care urmăresc și explodează pe inamici.',
    ultimateCooldown: 9.2,
    passiveTitle: 'Familiar Fenix & Magmă',
    passiveDesc: 'Familiarul Fenix trage automat sfere de jar spre inamici, iar exploziile lasă bălți de lavă 4s.',
    resonanceTitle: 'Triplu Soare Incandescent',
    resonanceDesc: 'Ecourile de foc lansează sfere explozive sincronizate ce aprind automat Fractură de Gardă termică.',
    accentHex: '#fb7185',
    uniquePerkIds: ['lyra_orbit', 'lyra_burn', 'lyra_nova'],
  },
  {
    id: 'nyx',
    name: 'Nyx',
    title: 'Fantoma Ninja',
    role: 'Asasin Shinobi',
    description:
      'Ninja agilă cu twin katane și shuriken-uri: se teleportează în spatele țintei, lasă o clonă explozivă și aplică Marcajul Umbrei.',
    attackStyle: 'dagger',
    unlockCostGold: 560,
    unlockTrophiesReq: 50,
    unlockLevelReq: 0,
    baseHp: 450,
    baseDamage: 55,
    attackSpeed: 2.2,
    attackRange: 7.2,
    moveSpeed: 8.2,
    skillName: 'Pasul Umbrei',
    skillDesc: 'Se teleportează lângă țintă, lasă o clonă explozivă, aruncă 6 shuriken-uri și devine invulnerabilă.',
    skillCooldown: 5.2,
    ultimateName: 'Furtuna de Shuriken',
    ultimateDesc: 'Aruncă 14 shuriken-uri perforante și activează Mod Fantomă (+viteză și 100% critic 3.5s).',
    ultimateCooldown: 7.5,
    passiveTitle: 'Marcajul Umbrei',
    passiveDesc: 'Fiecare a 3-a lovitură declanșează o explozie critică umbrită cu vindecare; Dash ultra-rapid.',
    resonanceTitle: 'Mirajul celor Trei Umbre',
    resonanceDesc: 'Ecourile Shinobi execută tăieturi fulger cu 100% critic și reîncarcă instant Dash-ul după Parare Perfectă.',
    accentHex: '#c084fc',
    uniquePerkIds: ['nyx_fan', 'nyx_crit', 'nyx_vamp'],
  },
  {
    id: 'thorne',
    name: 'Thorne',
    title: 'Golemul Tesla',
    role: 'Tanc Electric',
    description:
      'Juggernaut cu bobine Tesla și scut-turn: electrocutează automat toți inamicii apropiați cu o Aură Statică permanentă.',
    attackStyle: 'shockorb',
    unlockCostGold: 850,
    unlockTrophiesReq: 90,
    unlockLevelReq: 0,
    baseHp: 760,
    baseDamage: 64,
    attackSpeed: 1.18,
    attackRange: 8.4,
    moveSpeed: 6.3,
    skillName: 'Câmp Tesla',
    skillDesc: 'Supraîncarcă Aura Statică timp de 4s (rază și daune duble), încetinește și ridică țepi de șoc.',
    skillCooldown: 6.4,
    ultimateName: 'Fortăreață Titanică',
    ultimateDesc: 'Activează +240 Scut Runic și descarcă 6 fulgere Tesla în lanț peste inamicii din arenă.',
    ultimateCooldown: 9.8,
    passiveTitle: 'Aură Statică',
    passiveDesc: 'Electrocută automat inamicii din jur la fiecare secundă și regenerează scut protector.',
    resonanceTitle: 'Rețea Tesla Tri-Polară',
    resonanceDesc: 'Între Thorne și cele 2 Ecouri se formează arcuri electrice continue ce zdrobesc garda și regenerează scut.',
    accentHex: '#38bdf8',
    uniquePerkIds: ['thorne_shield', 'thorne_thunder', 'thorne_fortress'],
  },
  // LEVEL-GATED EXCLUSIVE HEROES (UNLOCKABLE STRICTLY BY ACCOUNT LEVEL)
  {
    id: 'sylva',
    name: 'Sylva',
    title: 'Regina Gheții',
    role: 'Criomant Îngheț',
    description:
      'Deblocată la Nivel Cont 3. Lăncile sale glaciale aplică cumul de ger care ÎNGHEAȚĂ complet monștrii în cristal solid.',
    attackStyle: 'frostlance',
    unlockCostGold: 0,
    unlockTrophiesReq: 0,
    unlockLevelReq: 3,
    baseHp: 500,
    baseDamage: 58,
    attackSpeed: 1.5,
    attackRange: 10.4,
    moveSpeed: 7.2,
    skillName: 'Viscol de Cristale',
    skillDesc: 'Ridică 10 țepi de gheață 3D și creează o Zonă de Viscol care încetinește și îngheață inamicii.',
    skillCooldown: 5.6,
    ultimateName: 'Glaciațiune Absolută',
    ultimateDesc: 'Explozie polară uriașă cu 8 lănci glaciale perforante, îngheț instant și +150 Scut de Gheață.',
    ultimateCooldown: 8.6,
    passiveTitle: 'Îngheț Polar',
    passiveDesc: 'Fiecare a 3-a lovitură îngheață complet inamicii (1.4s) și provoacă +25% daune celor încetiniți.',
    resonanceTitle: 'Prismă Criogenică Absolută',
    resonanceDesc: 'Ecourile de cristal trag lănci convergente ce sparg instant inamicii înghețați cu daune pure.',
    accentHex: '#38bdf8',
    uniquePerkIds: ['sylva_shatter', 'sylva_glacier', 'sylva_blizzard'],
  },
  {
    id: 'drako',
    name: 'Drako',
    title: 'Cavalerul Dragon',
    role: 'Luptător Draconic',
    description:
      'Deblocat la Nivel Cont 5. Războinic cu aripi 3D și coadă de dragon: fiecare lovitură de sabie scuipă un con de flăcări draconice.',
    attackStyle: 'greatsword',
    unlockCostGold: 0,
    unlockTrophiesReq: 0,
    unlockLevelReq: 5,
    baseHp: 660,
    baseDamage: 78,
    attackSpeed: 1.25,
    attackRange: 5.8,
    moveSpeed: 7.2,
    skillName: 'Zbor Draconic',
    skillDesc: 'Își deschide aripile, se avântă în față lăsând foc, scuipă 7 sfere draconice și vindecă 15% HP.',
    skillCooldown: 5.8,
    ultimateName: 'Apocalipsa Dragonului',
    ultimateDesc: 'Cheamă 6 meteoriți ce lasă bălți de lavă, oferă +200 Scut Draconic și incinerează tot în jur.',
    ultimateCooldown: 9.0,
    passiveTitle: 'Suflu & Solzi de Dragon',
    passiveDesc: 'Loviturile scuipă un con de 3 flăcări draconice și oferă -50% rezistență la daunele de arsură.',
    resonanceTitle: 'Furia Dragonului Străvechi',
    resonanceDesc: 'Ecourile draconice suflă jeturi incandescente încrucișate și dublează daunele de Fractură de Gardă.',
    accentHex: '#ef4444',
    uniquePerkIds: ['drako_wings', 'drako_inferno', 'drako_scales'],
  },
  {
    id: 'zephyr',
    name: 'Zephyr',
    title: 'Zeul Furtunii',
    role: 'Zeus Fulger',
    description:
      'Deblocat la Nivel Cont 8. Plutește pe un nor de furtună cu lancea lui Zeus și aruncă fulgere ce sar automat în lanț între inamici.',
    attackStyle: 'stormbolt',
    unlockCostGold: 0,
    unlockTrophiesReq: 0,
    unlockLevelReq: 8,
    baseHp: 520,
    baseDamage: 68,
    attackSpeed: 1.75,
    attackRange: 9.8,
    moveSpeed: 8.0,
    skillName: 'Fulgerele lui Zeus',
    skillDesc: 'Descarcă 4 fulgere cerești 3D instant peste cei mai apropiați inamici cu undă de șoc electrică.',
    skillCooldown: 5.2,
    ultimateName: 'Furia Olimpului',
    ultimateDesc: 'Cheamă o furtună de 10 fulgere 3D în lanț și activează Suprasarcină Divină 4.5s (+viteză atac/mișcare).',
    ultimateCooldown: 8.5,
    passiveTitle: 'Fulger în Lanț & Vânt',
    passiveDesc: 'Atacurile sar prin fulgere 3D la încă 2 ținte și oferă +15% viteză de furtună la fiecare descărcare.',
    resonanceTitle: 'Tempestă Crono-Electrică',
    resonanceDesc: 'Ecourile lui Zeus trimit lanțuri de fulger sincronizate și cresc viteza de mișcare cu +30%.',
    accentHex: '#a78bfa',
    uniquePerkIds: ['zephyr_arc', 'zephyr_tempest', 'zephyr_volt'],
  },
  {
    id: 'vespera',
    name: 'Vespera',
    title: 'Regina Păianjen',
    role: 'Necromantă Venin',
    description:
      'Inspirată de Spider Queen: aruncă globuri toxice care infectează inamicii și invocă păianjeni spectrali din țintele eliminate.',
    attackStyle: 'venomorb',
    unlockCostGold: 360,
    unlockTrophiesReq: 20,
    unlockLevelReq: 0,
    baseHp: 500,
    baseDamage: 56,
    attackSpeed: 1.55,
    attackRange: 9.6,
    moveSpeed: 7.4,
    skillName: 'Pânză Veninoasă',
    skillDesc: 'Aruncă o plasă toxică AoE care încetinește grav inamicii, aplică otravă masivă și invocă 2 Păianjeni de Venin.',
    skillCooldown: 6.2,
    ultimateName: 'Armata Umbrelor',
    ultimateDesc: 'Invocă 4 Păianjeni Spectrali furioși și declanșează o explozie necrotic-veninoasă de 7.2m în jurul tău.',
    ultimateCooldown: 9.2,
    passiveTitle: 'Roiul Reginei',
    passiveDesc: 'Fiecare lovitură aplică otravă cumulativă, iar la fiecare 3 eliminări se naște automat un Păianjen Spectral aliat.',
    resonanceTitle: 'Veninul Rupturii Spectrale',
    resonanceDesc: 'Ecourile toxice detonează instant toate cumulurile de otravă la fiecare Fractură de Gardă.',
    accentHex: '#84cc16',
    uniquePerkIds: ['vespera_swarm', 'vespera_toxin', 'vespera_web'],
  },
  {
    id: 'valen',
    name: 'Valen',
    title: 'Paladinul Soarelui',
    role: 'Tanc Sacru & Vindecător',
    description:
      'Inspirat de Paladin: mânuiește un ciocan solar gigantic și scut de aur, vindecându-se continuu și zdrobind inamicii cu unde radiante.',
    attackStyle: 'holyhammer',
    unlockCostGold: 460,
    unlockTrophiesReq: 45,
    unlockLevelReq: 0,
    baseHp: 780,
    baseDamage: 68,
    attackSpeed: 1.15,
    attackRange: 5.5,
    moveSpeed: 6.7,
    skillName: 'Judecată Solară',
    skillDesc: 'Cheamă o coloană de lumină divină care amețește inamicii din jur, arde și vindecă instant 22% din HP.',
    skillCooldown: 6.4,
    ultimateName: 'Aegis Divin',
    ultimateDesc: 'Activează invulnerabilitate 2.2s, +260 Scut Solar și lansează un val de 10 sulițe de lumină perforante.',
    ultimateCooldown: 10.0,
    passiveTitle: 'Aură de Lumină',
    passiveDesc: 'Regenerează 12 HP/sec constant, primește -15% daune și fiecare al 4-lea atac declanșează o explozie solară AoE.',
    resonanceTitle: 'Bastion Solar Neînvins',
    resonanceDesc: 'Ecourile Paladinului emană unde vindecătoare constante și oferă +220 Scut Solar la activare.',
    accentHex: '#facc15',
    uniquePerkIds: ['valen_aegis', 'valen_smite', 'valen_radiance'],
  },
  {
    id: 'anubis',
    name: 'Anubis',
    title: 'Faraonul Nisipurilor',
    role: 'Mag Blestemat (Exclusiv Lv.10)',
    description:
      'Deblocat la Nivel Cont 10. Stăpânul etern al dunelor: lansează blesteme aurii perforante și invocă furtuni de nisip devastatoare.',
    attackStyle: 'sandcurse',
    unlockCostGold: 0,
    unlockTrophiesReq: 0,
    unlockLevelReq: 10,
    baseHp: 580,
    baseDamage: 76,
    attackSpeed: 1.5,
    attackRange: 10.6,
    moveSpeed: 7.5,
    skillName: 'Furtuna Dunelor',
    skillDesc: 'Creează o zonă de furtună de nisip aurie (4.8s) ce sfâșie inamicii, fură viață și aruncă 5 scarabei explozivi.',
    skillCooldown: 5.6,
    ultimateName: 'Mânia Faraonului',
    ultimateDesc: 'Invocă 5 meteoriți de nisip auriu, un fulger solar în lanț spre 6 ținte și +220 Scut al Piramidei.',
    ultimateCooldown: 9.0,
    passiveTitle: 'Blestemul Faraonului',
    passiveDesc: 'Atacurile aplică Blestem (+20% daune suferite) și vindecă 14% din daunele provocate monștrilor și boșilor.',
    resonanceTitle: 'Clepsidra Eternă a Dunelor',
    resonanceDesc: 'Ecourile Faraonului drenează 22% viață din fiecare lovitură și prelungesc încetinirea timpului.',
    accentHex: '#f59e0b',
    uniquePerkIds: ['anubis_scarab', 'anubis_curse', 'anubis_obelisk'],
  },
  // 5 TOP-TIER ELITE HEROES
  {
    id: 'kurogane',
    name: 'Kurogane',
    title: 'Samuraiul Ronin',
    role: 'Duelist Top Tier · Iaido',
    description:
      'Maestru samurai în armură O-Yoroi lăcuită cu Odachi: alunecă în gardă joasă și dezlănțuie unde tăioase de oțel la fiecare a 3-a lovitură.',
    attackStyle: 'roninblade',
    unlockCostGold: 0,
    unlockTrophiesReq: 0,
    unlockLevelReq: 0,
    baseHp: 610,
    baseDamage: 82,
    attackSpeed: 1.85,
    attackRange: 6.4,
    moveSpeed: 8.1,
    skillName: 'Tăietura Fulgurată',
    skillDesc: 'Se avântă fulgerător prin inamici cu 3 ecouri tăioase de sakura, aplică critic garantat și +130 scut de paradă.',
    skillCooldown: 5.0,
    ultimateName: 'Furtuna celor 1000 de Lame',
    ultimateDesc: 'Deschide domeniul roninului: lansează 12 unde de sabie perforante la 360° și intră în frenezie tăioasă 3.2s.',
    ultimateCooldown: 8.2,
    passiveTitle: 'Tăișul Iaido',
    passiveDesc: 'Fiecare a 3-a lovitură trimite o undă stacojie perforantă (+45% daune) și oferă +20% șansă de critic.',
    resonanceTitle: 'Domeniul Tăieturii Zero',
    resonanceDesc: 'Ecourile Iaido replică fiecare lovitură de Katana cu daune critice stacojii și +45% viteză de atac.',
    accentHex: '#e11d48',
    uniquePerkIds: ['kurogane_iaido', 'kurogane_sakura', 'kurogane_bushido'],
  },
  {
    id: 'aurelia',
    name: 'Aurelia',
    title: 'Arhanghelul Serafim',
    role: 'Valchirie Top Tier · Suport & DPS',
    description:
      'Arhanghel cu 4 aripi aurite în armură de marmură perlată: plutește deasupra arenei și străpunge inamicii cu lănci solare vindecătoare.',
    attackStyle: 'solarbeam',
    unlockCostGold: 480,
    unlockTrophiesReq: 30,
    unlockLevelReq: 0,
    baseHp: 640,
    baseDamage: 74,
    attackSpeed: 1.65,
    attackRange: 10.6,
    moveSpeed: 7.9,
    skillName: 'Binecuvântarea Serafimului',
    skillDesc: 'Invocă un sanctuar celest ce vindecă instant 24% HP, accelerează aliații și lovește inamicii cu 4 coloane solare.',
    skillCooldown: 5.8,
    ultimateName: 'Judecata Cerurilor',
    ultimateDesc: 'Se înalță pe aripi de lumină, cheamă 7 raze orbitale solare peste arena întreagă și primește +280 Scut Serafim.',
    ultimateCooldown: 8.8,
    passiveTitle: 'Aripi de Lumină',
    passiveDesc: 'Lăncile solare străpung 2 ținte, vindecă 10% din daune și reduc cooldown-urile la fiecare eliminare.',
    resonanceTitle: 'Corul Serafimilor Solari',
    resonanceDesc: 'Cele 2 Ecouri Serafim trag raze solare încrucișate care vindecă eroul și străpung armura boșilor.',
    accentHex: '#facc15',
    uniquePerkIds: ['aurelia_wings', 'aurelia_halo', 'aurelia_judgement'],
  },
  {
    id: 'mordekai',
    name: 'Mordekai',
    title: 'Stăpânul Abisului',
    role: 'Secerător Top Tier · Bruiser',
    description:
      'Colos în platoșă de obsidian crăpat cu Secera Abisului: seceră arcuri uriașe la 240°, atrage victimele și absoarbe suflete.',
    attackStyle: 'voidscythe',
    unlockCostGold: 620,
    unlockTrophiesReq: 55,
    unlockLevelReq: 0,
    baseHp: 820,
    baseDamage: 88,
    attackSpeed: 1.25,
    attackRange: 6.2,
    moveSpeed: 7.0,
    skillName: 'Ruptura Abisului',
    skillDesc: 'Deschide o falie gravitațională de vid care atrage toți inamicii din 7m, îi încetinește și explodează violet.',
    skillCooldown: 5.6,
    ultimateName: 'Tărâmul Morții',
    ultimateDesc: 'Dezlănțuie un cataclism abisal cu 8 seceri orbitale fantomatice, furt de viață masiv și +260 Scut al Vidului.',
    ultimateCooldown: 9.0,
    passiveTitle: 'Secera Sufletelor',
    passiveDesc: 'Loviturile vindecă 16% din daunele provocate, trag inamicii spre tine și oferă +4% daune per eliminare.',
    resonanceTitle: 'Eclipsa Secerătorului',
    resonanceDesc: 'Ecourile Abisului atrag inamicii în vortex și declanșează Fractură de Gardă la fiecare 3 lovituri.',
    accentHex: '#a855f7',
    uniquePerkIds: ['mordekai_reap', 'mordekai_rift', 'mordekai_souls'],
  },
  {
    id: 'ignis',
    name: 'Ignis',
    title: 'Titanul Forjei',
    role: 'Artilerie Top Tier · Siege',
    description:
      'Inginer infernal cu furnale pe umeri și Tun de Magmă: trage obuze explozive grele ce topesc armura turnurilor și boșilor.',
    attackStyle: 'magmacannon',
    unlockCostGold: 740,
    unlockTrophiesReq: 75,
    unlockLevelReq: 0,
    baseHp: 790,
    baseDamage: 92,
    attackSpeed: 1.18,
    attackRange: 10.2,
    moveSpeed: 6.5,
    skillName: 'Baraj de Artilerie',
    skillDesc: 'Lansează 5 obuze de mortier vulcanice care crăpă solul, aplică arsură grea și lasă bălți de magmă.',
    skillCooldown: 6.0,
    ultimateName: 'Erupția Titanului',
    ultimateDesc: 'Supraîncălzește furnalul: trage o salvă de 10 rachete topite, undă seismică și +270 Scut de Oțel Forjat.',
    ultimateCooldown: 9.2,
    passiveTitle: 'Inima Forjei',
    passiveDesc: 'Obuzele explodează AoE (+35% contra turnurilor/boșilor), iar fiecare al 4-lea foc declanșează o super-detonare.',
    resonanceTitle: 'Salva Forjei Supranaturale',
    resonanceDesc: 'Ecourile de Artilerie dublează bombardamentul de magmă și distrug instant scuturile și turnurile.',
    accentHex: '#fb923c',
    uniquePerkIds: ['ignis_salvo', 'ignis_furnace', 'ignis_siege'],
  },
  {
    id: 'celestia',
    name: 'Celestia',
    title: 'Împărăteasa Astrală',
    role: 'Cronomant Top Tier · Cosmic',
    description:
      'Suverană a cosmosului cu inele astrolab rotative: levitează fără gravitație, oprește timpul și cheamă ploi de comete stelare.',
    attackStyle: 'starcomet',
    unlockCostGold: 900,
    unlockTrophiesReq: 95,
    unlockLevelReq: 0,
    baseHp: 560,
    baseDamage: 84,
    attackSpeed: 1.72,
    attackRange: 11.4,
    moveSpeed: 8.0,
    skillName: 'Colaps Stelar',
    skillDesc: 'Creează o nebuloasă crono-gravitațională ce îngheață inamicii în timp și prăbușește 4 comete astrale.',
    skillCooldown: 5.4,
    ultimateName: 'Supernova Cosmică',
    ultimateDesc: 'Cheamă o ploaie de 9 meteoriți stelari, undă galactică uriașă și resetează instant cooldown-ul Puterii [R].',
    ultimateCooldown: 8.6,
    passiveTitle: 'Orbita Stelelor',
    passiveDesc: 'Cometele urmăresc ținta și explodează stelar; fiecare lovitură reduce cooldown-ul puterilor cu 0.25s.',
    resonanceTitle: 'Singularitate Astrală',
    resonanceDesc: 'Prelungește Ruptura de Timp cu +1.5s, iar Ecourile Cosmice lansează comete ce resetează abilitățile.',
    accentHex: '#38bdf8',
    uniquePerkIds: ['celestia_orbit', 'celestia_chrono', 'celestia_nova'],
  },
];

export const STARTER_PERK_POOL_IDS: string[] = [
  'u_vitality',
  'u_speed',
  'u_damage',
  'u_atkspd',
  'u_magnet',
  'u_demolisher',
  'u_lifesteal',
  'u_meteor',
  'u_lightning',
  'u_frostnova',
  'u_berserk',
  'u_twinnova',
];

export const PERKS: PerkDefinition[] = [
  // Core Universal Perks
  {
    id: 'u_damage',
    name: 'Forță Brută',
    description: '+22% Daune de atac la toate loviturile.',
    category: 'universal',
    maxStacks: 5,
    accentColor: '#ef4444',
    iconKey: 'sword',
  },
  {
    id: 'u_atkspd',
    name: 'Frenezie',
    description: '+20% Viteză de atac.',
    category: 'universal',
    maxStacks: 5,
    accentColor: '#f59e0b',
    iconKey: 'bolt',
  },
  {
    id: 'u_multishot',
    name: 'Tir Multiplu',
    description: '+1 Proiectil sau arc suplimentar la fiecare atac.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#38bdf8',
    iconKey: 'arrows',
  },
  {
    id: 'u_vitality',
    name: 'Inimă de Titan',
    description: '+140 HP Maxim și vindecă instant 35% din viață.',
    category: 'universal',
    maxStacks: 5,
    accentColor: '#22c55e',
    iconKey: 'heart',
  },
  {
    id: 'u_speed',
    name: 'Pas de Gepard',
    description: '+14% Viteză de mișcare și cooldown Dash redus.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#14b8a6',
    iconKey: 'wind',
  },
  {
    id: 'u_magnet',
    name: 'Atracție Runică',
    description: '+65% Rază de colectare XP și Aur + +15% XP câștigat.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#60a5fa',
    iconKey: 'magnet',
  },
  {
    id: 'u_orbit',
    name: 'Lame Orbitale',
    description: 'Invocă +2 lame energetice care se rotesc în jurul tău.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#a855f7',
    iconKey: 'orbit',
  },
  {
    id: 'u_lifesteal',
    name: 'Sete Vampirică',
    description: 'Vindecă +10% din daunele provocate la fiecare lovitură.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#f43f5e',
    iconKey: 'skull',
  },
  // Elemental & Tactical Powers
  {
    id: 'u_meteor',
    name: 'Ploaie de Meteoriți',
    description: 'La fiecare 4.5s invocă meteoriți din cer peste inamici cu explozie AoE masivă.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#f97316',
    iconKey: 'flame',
  },
  {
    id: 'u_lightning',
    name: 'Fulgere Cerești',
    description: 'Descarcă automat fulgere 3D din cer la fiecare 3.2s ce sar între 3 ținte.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#38bdf8',
    iconKey: 'bolt',
  },
  {
    id: 'u_frostnova',
    name: 'Inel de Gheață',
    description: 'Eliberează la fiecare 5s țepi de gheață 3D ce îngheață și încetinesc inamicii.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#67e8f9',
    iconKey: 'shield',
  },
  {
    id: 'u_phantom',
    name: 'Ecoul Fantomei',
    description: 'Dash-ul lasă o explozie arcanică în urmă și oferă +28% viteză de atac timp de 3s.',
    category: 'universal',
    maxStacks: 2,
    accentColor: '#c084fc',
    iconKey: 'wind',
  },
  {
    id: 'u_thorns',
    name: 'Scut de Oglindă',
    description: '+110 Scut Maxim și reflectă 45% din daunele primite într-o undă de șoc.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#fbbf24',
    iconKey: 'shield',
  },
  {
    id: 'u_corpse',
    name: 'Detonare Arcanică',
    description: 'Inamicii răpuși explodează violent, provocând daune AoE celor din jur.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#e879f9',
    iconKey: 'skull',
  },
  {
    id: 'u_sanctuary',
    name: 'Binecuvântarea Fântânii',
    description: '+75% Vindecare în Zonele de Recovery HP și +25% daune 4s după regenerare.',
    category: 'universal',
    maxStacks: 2,
    accentColor: '#10b981',
    iconKey: 'heart',
  },
  {
    id: 'u_overcharge',
    name: 'Suprasarcină Critică',
    description: '+15% Șansă de critic, iar loviturile critice scad cooldown-ul Supremei cu 0.6s.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#facc15',
    iconKey: 'crown',
  },
  // 6 NEW UNIVERSAL PERKS
  {
    id: 'u_berserk',
    name: 'Sete de Luptă',
    description: '+18% Viteză de mișcare și +24% viteză de atac timp de 3.5s după fiecare eliminare.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#f43f5e',
    iconKey: 'bolt',
  },
  {
    id: 'u_gravity',
    name: 'Singularitate',
    description: 'La fiecare 5.5s trage inamicii apropiați spre un vortex violet și le aplică daune AoE.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#a855f7',
    iconKey: 'orbit',
  },
  {
    id: 'u_demolisher',
    name: 'Distrugător de Arenă',
    description: '+120% Daune contra pietrelor, copacilor și cufere; distrugerea lor oferă scut și aur bonus.',
    category: 'universal',
    maxStacks: 2,
    accentColor: '#f59e0b',
    iconKey: 'sword',
  },
  {
    id: 'u_execute',
    name: 'Lovitură de Grație',
    description: '+45% Daune contra monștrilor, mini-boșilor și rivalilor aflați sub 35% HP.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#dc2626',
    iconKey: 'skull',
  },
  {
    id: 'u_firetrail',
    name: 'Pași de Lavă',
    description: 'Lasă în urmă explozii incandescente în timp ce alergi, arzând urmăritorii.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#fb923c',
    iconKey: 'flame',
  },
  {
    id: 'u_twinnova',
    name: 'Măiestrie Arcanică',
    description: 'Reduce cooldown-ul Puterii [R] și Supremei [E] cu 18% și le crește daunele cu +20%.',
    category: 'universal',
    maxStacks: 3,
    accentColor: '#38bdf8',
    iconKey: 'crown',
  },

  // Kael Unique Perks
  {
    id: 'kael_ricochet',
    name: 'Săgeți Ricochet',
    description: 'Săgețile ricoșează spre încă 2 inamici din apropiere.',
    category: 'hero',
    heroId: 'kael',
    maxStacks: 2,
    accentColor: '#22c55e',
    iconKey: 'ricochet',
  },
  {
    id: 'kael_doubleshot',
    name: 'Tir Silvan Dublu',
    description: 'Lansează 2 săgeți paralele cu +15% rază de atac.',
    category: 'hero',
    heroId: 'kael',
    maxStacks: 2,
    accentColor: '#4ade80',
    iconKey: 'arrows',
  },
  {
    id: 'kael_poison',
    name: 'Vârf Otrăvit',
    description: 'Săgețile aplică otravă ce produce daune continue timp de 3s.',
    category: 'hero',
    heroId: 'kael',
    maxStacks: 3,
    accentColor: '#84cc16',
    iconKey: 'skull',
  },

  // Bram Unique Perks
  {
    id: 'bram_whirl',
    name: 'Vârtej de Oțel',
    description: 'Securea lovește la 360° în jurul tău cu rază crescută.',
    category: 'hero',
    heroId: 'bram',
    maxStacks: 2,
    accentColor: '#f97316',
    iconKey: 'orbit',
  },
  {
    id: 'bram_seismic',
    name: 'Impact Seismic',
    description: 'Fiecare atac creează o undă de șoc ce încetinește inamicii.',
    category: 'hero',
    heroId: 'bram',
    maxStacks: 3,
    accentColor: '#fb923c',
    iconKey: 'bolt',
  },
  {
    id: 'bram_fury',
    name: 'Furia Berserkerului',
    description: 'Cu cât ai mai puțină viață, cu atât lovești mai tare (până la +55%).',
    category: 'hero',
    heroId: 'bram',
    maxStacks: 2,
    accentColor: '#ef4444',
    iconKey: 'sword',
  },

  // Lyra Unique Perks
  {
    id: 'lyra_orbit',
    name: 'Inel de Foc',
    description: '3 sfere solare ard continuu toți inamicii din jur.',
    category: 'hero',
    heroId: 'lyra',
    maxStacks: 3,
    accentColor: '#fb7185',
    iconKey: 'flame',
  },
  {
    id: 'lyra_burn',
    name: 'Cenușă Arzătoare',
    description: 'Exploziile sunt cu 40% mai mari și aplică arsuri intense.',
    category: 'hero',
    heroId: 'lyra',
    maxStacks: 3,
    accentColor: '#f97316',
    iconKey: 'flame',
  },
  {
    id: 'lyra_nova',
    name: 'Rezonanță Solară',
    description: 'Ultimate-ul are cooldown -25% și aruncă 4 meteoriți extra.',
    category: 'hero',
    heroId: 'lyra',
    maxStacks: 2,
    accentColor: '#fbbf24',
    iconKey: 'crown',
  },

  // Nyx Unique Perks
  {
    id: 'nyx_fan',
    name: 'Evantai de Pumnale',
    description: 'Aruncă +2 pumnale suplimentare în con frontal.',
    category: 'hero',
    heroId: 'nyx',
    maxStacks: 3,
    accentColor: '#c084fc',
    iconKey: 'arrows',
  },
  {
    id: 'nyx_crit',
    name: 'Execuție Critică',
    description: '+22% Șansă de critic și +45% daune critice.',
    category: 'hero',
    heroId: 'nyx',
    maxStacks: 3,
    accentColor: '#e879f9',
    iconKey: 'bolt',
  },
  {
    id: 'nyx_vamp',
    name: 'Umbră Sângeroasă',
    description: 'Dash-ul lasă un val de lame și vindecă la fiecare eliminare.',
    category: 'hero',
    heroId: 'nyx',
    maxStacks: 2,
    accentColor: '#f43f5e',
    iconKey: 'skull',
  },

  // Thorne Unique Perks
  {
    id: 'thorne_shield',
    name: 'Scut Runic',
    description: '+120 Scut maxim și regenerare dublă a scutului.',
    category: 'hero',
    heroId: 'thorne',
    maxStacks: 3,
    accentColor: '#38bdf8',
    iconKey: 'shield',
  },
  {
    id: 'thorne_thunder',
    name: 'Arc Electromagnetic',
    description: 'Sferele descarcă fulgere în lanț spre încă 2 ținte.',
    category: 'hero',
    heroId: 'thorne',
    maxStacks: 3,
    accentColor: '#60a5fa',
    iconKey: 'bolt',
  },
  {
    id: 'thorne_fortress',
    name: 'Fortăreață Vie',
    description: '+180 HP, +20% dimensiune și +25% daune AoE.',
    category: 'hero',
    heroId: 'thorne',
    maxStacks: 2,
    accentColor: '#fbbf24',
    iconKey: 'crown',
  },

  // Sylva Unique Perks
  {
    id: 'sylva_shatter',
    name: 'Spargere de Cristal',
    description: 'Lăncile de gheață explodează AoE la impact și provoacă +30% daune celor înghețați.',
    category: 'hero',
    heroId: 'sylva',
    maxStacks: 3,
    accentColor: '#38bdf8',
    iconKey: 'arrows',
  },
  {
    id: 'sylva_glacier',
    name: 'Mantia Ghețarului',
    description: '+140 Scut glacial și +2 lame orbitale de gheață.',
    category: 'hero',
    heroId: 'sylva',
    maxStacks: 2,
    accentColor: '#67e8f9',
    iconKey: 'shield',
  },
  {
    id: 'sylva_blizzard',
    name: 'Viscol Etern',
    description: 'Declanșează automat un inel de țepi de gheață la fiecare 4s.',
    category: 'hero',
    heroId: 'sylva',
    maxStacks: 3,
    accentColor: '#06b6d4',
    iconKey: 'crown',
  },

  // Drako Unique Perks
  {
    id: 'drako_wings',
    name: 'Aripi de Jar',
    description: 'Crește raza sabiei cu +30% și lasă o undă de flăcări la fiecare Dash.',
    category: 'hero',
    heroId: 'drako',
    maxStacks: 2,
    accentColor: '#ef4444',
    iconKey: 'wind',
  },
  {
    id: 'drako_inferno',
    name: 'Sabie de Magmă',
    description: 'Fiecare lovitură de sabie aruncă +2 sfere de foc în față și arde intens.',
    category: 'hero',
    heroId: 'drako',
    maxStacks: 3,
    accentColor: '#f97316',
    iconKey: 'flame',
  },
  {
    id: 'drako_scales',
    name: 'Solzi de Dragon',
    description: '+170 HP Maxim și reduce toate daunele primite cu 15%.',
    category: 'hero',
    heroId: 'drako',
    maxStacks: 3,
    accentColor: '#fbbf24',
    iconKey: 'shield',
  },

  // Zephyr Unique Perks
  {
    id: 'zephyr_arc',
    name: 'Lanț de Înaltă Tensiune',
    description: 'Proiectilele electrice sar spre încă +2 ținte apropiate cu 80% daune.',
    category: 'hero',
    heroId: 'zephyr',
    maxStacks: 3,
    accentColor: '#a78bfa',
    iconKey: 'bolt',
  },
  {
    id: 'zephyr_tempest',
    name: 'Ochiul Furtunii',
    description: '+25% Viteză de atac și +15% viteză de mișcare.',
    category: 'hero',
    heroId: 'zephyr',
    maxStacks: 3,
    accentColor: '#38bdf8',
    iconKey: 'wind',
  },
  {
    id: 'zephyr_volt',
    name: 'Descărcare Supremă',
    description: 'Fiecare al 4-lea atac cheamă un fulger ceresc 3D direct peste țintă.',
    category: 'hero',
    heroId: 'zephyr',
    maxStacks: 2,
    accentColor: '#c084fc',
    iconKey: 'crown',
  },

  // Vespera Unique Perks
  {
    id: 'vespera_swarm',
    name: 'Cuibul Reginei',
    description: 'Invocă +2 Păianjeni Spectrali suplimentari la fiecare putere [R] și [E].',
    category: 'hero',
    heroId: 'vespera',
    maxStacks: 3,
    accentColor: '#84cc16',
    iconKey: 'skull',
  },
  {
    id: 'vespera_toxin',
    name: 'Venin Concentrat',
    description: '+40% Daune de otravă și globurile veninoase explodează AoE la impact.',
    category: 'hero',
    heroId: 'vespera',
    maxStacks: 3,
    accentColor: '#a3e635',
    iconKey: 'flame',
  },
  {
    id: 'vespera_web',
    name: 'Pânză Letală',
    description: 'Lansează +2 globuri toxice laterale și încetinește inamicii cu 35%.',
    category: 'hero',
    heroId: 'vespera',
    maxStacks: 2,
    accentColor: '#c084fc',
    iconKey: 'arrows',
  },

  // Valen Unique Perks
  {
    id: 'valen_aegis',
    name: 'Scutul Soarelui',
    description: '+160 Scut Solar maxim și +15 HP/sec regenerare sacră.',
    category: 'hero',
    heroId: 'valen',
    maxStacks: 3,
    accentColor: '#facc15',
    iconKey: 'shield',
  },
  {
    id: 'valen_smite',
    name: 'Ciocanul Judecății',
    description: 'Fiecare atac trimite o undă solară perforantă cu +28% daune critice.',
    category: 'hero',
    heroId: 'valen',
    maxStacks: 3,
    accentColor: '#f59e0b',
    iconKey: 'sword',
  },
  {
    id: 'valen_radiance',
    name: 'Aură Divină',
    description: 'Arde automat toți inamicii aflați la 5.5m și oferă +180 HP Maxim.',
    category: 'hero',
    heroId: 'valen',
    maxStacks: 2,
    accentColor: '#fde047',
    iconKey: 'crown',
  },

  // Anubis Unique Perks
  {
    id: 'anubis_scarab',
    name: 'Roi de Scarabei',
    description: 'Fiecare atac lansează +2 scarabei aurii care ricoșează între inamici.',
    category: 'hero',
    heroId: 'anubis',
    maxStacks: 3,
    accentColor: '#f59e0b',
    iconKey: 'ricochet',
  },
  {
    id: 'anubis_curse',
    name: 'Blestemul Etern',
    description: '+30% Daune blestem și +12% furt de viață la fiecare lovitură.',
    category: 'hero',
    heroId: 'anubis',
    maxStacks: 3,
    accentColor: '#a855f7',
    iconKey: 'skull',
  },
  {
    id: 'anubis_obelisk',
    name: 'Puterea Piramidei',
    description: '+180 Scut de Aur și reduce cooldown-ul puterilor cu 18%.',
    category: 'hero',
    heroId: 'anubis',
    maxStacks: 2,
    accentColor: '#fbbf24',
    iconKey: 'crown',
  },

  // Kurogane Unique Perks
  {
    id: 'kurogane_iaido',
    name: 'Tăișul Dragonului',
    description: 'Fiecare atac trimite o undă stacojie suplimentară + +25% daune critice.',
    category: 'hero',
    heroId: 'kurogane',
    maxStacks: 3,
    accentColor: '#e11d48',
    iconKey: 'sword',
  },
  {
    id: 'kurogane_sakura',
    name: 'Dansul Petalei',
    description: '+20% Viteză de atac și Tăietura Fulgurată [R] lasă 2 ecouri suplimentare.',
    category: 'hero',
    heroId: 'kurogane',
    maxStacks: 3,
    accentColor: '#fb7185',
    iconKey: 'wind',
  },
  {
    id: 'kurogane_bushido',
    name: 'Codul Bushido',
    description: '+150 Scut de paradă la fiecare putere și +14% furt de viață.',
    category: 'hero',
    heroId: 'kurogane',
    maxStacks: 2,
    accentColor: '#f59e0b',
    iconKey: 'shield',
  },

  // Aurelia Unique Perks
  {
    id: 'aurelia_wings',
    name: 'Aripi de Serafim',
    description: '+16% Viteză de zbor și lăncile solare ricoșează spre încă 2 ținte.',
    category: 'hero',
    heroId: 'aurelia',
    maxStacks: 3,
    accentColor: '#facc15',
    iconKey: 'ricochet',
  },
  {
    id: 'aurelia_halo',
    name: 'Aureolă Vindecătoare',
    description: '+25 HP/sec regenerare divină și +180 Scut Celest maxim.',
    category: 'hero',
    heroId: 'aurelia',
    maxStacks: 3,
    accentColor: '#fde047',
    iconKey: 'heart',
  },
  {
    id: 'aurelia_judgement',
    name: 'Focul Cerurilor',
    description: 'Judecata Cerurilor [E] cheamă +4 raze orbitale și reduce cooldown cu 20%.',
    category: 'hero',
    heroId: 'aurelia',
    maxStacks: 2,
    accentColor: '#f59e0b',
    iconKey: 'crown',
  },

  // Mordekai Unique Perks
  {
    id: 'mordekai_reap',
    name: 'Secerare Abisală',
    description: '+35% Rază de secerare și +15% furt de viață la fiecare lovitură.',
    category: 'hero',
    heroId: 'mordekai',
    maxStacks: 3,
    accentColor: '#a855f7',
    iconKey: 'skull',
  },
  {
    id: 'mordekai_rift',
    name: 'Vortexul Vidului',
    description: 'Ruptura Abisului [R] are rază +35% și provoacă +40% daune explozive.',
    category: 'hero',
    heroId: 'mordekai',
    maxStacks: 3,
    accentColor: '#c084fc',
    iconKey: 'orbit',
  },
  {
    id: 'mordekai_souls',
    name: 'Armură de Suflete',
    description: '+220 HP Maxim și invocă +2 seceri orbitale permanente.',
    category: 'hero',
    heroId: 'mordekai',
    maxStacks: 2,
    accentColor: '#e879f9',
    iconKey: 'shield',
  },

  // Ignis Unique Perks
  {
    id: 'ignis_salvo',
    name: 'Țeavă Dublă',
    description: 'Tunul de Magmă lansează +1 obuz exploziv suplimentar la fiecare foc.',
    category: 'hero',
    heroId: 'ignis',
    maxStacks: 3,
    accentColor: '#fb923c',
    iconKey: 'arrows',
  },
  {
    id: 'ignis_furnace',
    name: 'Furnal Supraîncins',
    description: '+40% Rază explozie obuze și bălți de lavă mai arzătoare.',
    category: 'hero',
    heroId: 'ignis',
    maxStacks: 3,
    accentColor: '#ef4444',
    iconKey: 'flame',
  },
  {
    id: 'ignis_siege',
    name: 'Blindaj de Asediu',
    description: '+200 Scut de Oțel și +45% daune contra turnurilor, cristalelor și boșilor.',
    category: 'hero',
    heroId: 'ignis',
    maxStacks: 2,
    accentColor: '#f59e0b',
    iconKey: 'shield',
  },

  // Celestia Unique Perks
  {
    id: 'celestia_orbit',
    name: 'Constelație Vie',
    description: 'Invocă +2 comete orbitale și lansează +1 cometă suplimentară la atac.',
    category: 'hero',
    heroId: 'celestia',
    maxStacks: 3,
    accentColor: '#38bdf8',
    iconKey: 'orbit',
  },
  {
    id: 'celestia_chrono',
    name: 'Distorsiune Temporală',
    description: 'Colaps Stelar [R] îngheață inamicii cu 1.2s mai mult și scade cooldown cu 20%.',
    category: 'hero',
    heroId: 'celestia',
    maxStacks: 3,
    accentColor: '#818cf8',
    iconKey: 'bolt',
  },
  {
    id: 'celestia_nova',
    name: 'Explozie Galactică',
    description: 'Cometele au +45% rază de explozie și Supernova [E] cheamă +4 meteoriți.',
    category: 'hero',
    heroId: 'celestia',
    maxStacks: 2,
    accentColor: '#e879f9',
    iconKey: 'crown',
  },
];

export const SKINS: HeroSkin[] = [
  // KAEL
  {
    id: 'kael_classic',
    heroId: 'kael',
    name: 'Pădurea Veche',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0x26543f,
    secondaryColor: 0x3e2c1e,
    accentColor: 0x3fa370,
    emissiveColor: 0x22c55e,
    metalColor: 0x94a3b8,
    swatchHex: '#26543f',
    accentHex: '#3fa370',
  },
  {
    id: 'kael_gold',
    heroId: 'kael',
    name: 'Săgetar Regal',
    rarity: 'Rar',
    costGold: 220,
    costGems: 0,
    primaryColor: 0x1b3374,
    secondaryColor: 0x5c2b10,
    accentColor: 0xd99b26,
    emissiveColor: 0xf59e0b,
    metalColor: 0xd4af37,
    swatchHex: '#1b3374',
    accentHex: '#d99b26',
  },
  {
    id: 'kael_frost',
    heroId: 'kael',
    name: 'Vânător Glacial',
    rarity: 'Epic',
    costGold: 420,
    costGems: 12,
    primaryColor: 0x0e3e4d,
    secondaryColor: 0x182230,
    accentColor: 0x38bdf8,
    emissiveColor: 0x0ea5e9,
    metalColor: 0xb0c4de,
    swatchHex: '#0e3e4d',
    accentHex: '#38bdf8',
  },
  {
    id: 'kael_crimson',
    heroId: 'kael',
    name: 'Stăpânul Lunii Sângerii',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 25,
    primaryColor: 0x450a0a,
    secondaryColor: 0x18181b,
    accentColor: 0xe11d48,
    emissiveColor: 0xf43f5e,
    metalColor: 0xc2858c,
    swatchHex: '#7f1d1d',
    accentHex: '#e11d48',
  },

  // BRAM
  {
    id: 'bram_classic',
    heroId: 'bram',
    name: 'Oțel de Fier',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0x475569,
    secondaryColor: 0x5c2410,
    accentColor: 0xea580c,
    emissiveColor: 0xf97316,
    metalColor: 0x9ca3af,
    swatchHex: '#475569',
    accentHex: '#ea580c',
  },
  {
    id: 'bram_magma',
    heroId: 'bram',
    name: 'Forja Vulcanică',
    rarity: 'Rar',
    costGold: 240,
    costGems: 0,
    primaryColor: 0x222226,
    secondaryColor: 0x3d1706,
    accentColor: 0xdc2626,
    emissiveColor: 0xea580c,
    metalColor: 0x52525b,
    swatchHex: '#222226',
    accentHex: '#dc2626',
  },
  {
    id: 'bram_paladin',
    heroId: 'bram',
    name: 'Paladinul Zorilor',
    rarity: 'Epic',
    costGold: 450,
    costGems: 14,
    primaryColor: 0x94a3b8,
    secondaryColor: 0x1e3a8a,
    accentColor: 0xd97706,
    emissiveColor: 0xf59e0b,
    metalColor: 0xd4af37,
    swatchHex: '#94a3b8',
    accentHex: '#d97706',
  },
  {
    id: 'bram_obsidian',
    heroId: 'bram',
    name: 'Titan de Obsidian',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 28,
    primaryColor: 0x0f172a,
    secondaryColor: 0x3b0764,
    accentColor: 0xa855f7,
    emissiveColor: 0x9333ea,
    metalColor: 0x64748b,
    swatchHex: '#1e1b4b',
    accentHex: '#a855f7',
  },

  // LYRA
  {
    id: 'lyra_classic',
    heroId: 'lyra',
    name: 'Robă Solară',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0x831834,
    secondaryColor: 0x3f0817,
    accentColor: 0xeab308,
    emissiveColor: 0xea580c,
    metalColor: 0xd4af37,
    swatchHex: '#831834',
    accentHex: '#eab308',
  },
  {
    id: 'lyra_arcane',
    heroId: 'lyra',
    name: 'Flacără Azurie',
    rarity: 'Rar',
    costGold: 260,
    costGems: 0,
    primaryColor: 0x1d4ed8,
    secondaryColor: 0x0f172a,
    accentColor: 0x38bdf8,
    emissiveColor: 0x0891b2,
    metalColor: 0x94a3b8,
    swatchHex: '#1d4ed8',
    accentHex: '#38bdf8',
  },
  {
    id: 'lyra_void',
    heroId: 'lyra',
    name: 'Steaua Vidului',
    rarity: 'Epic',
    costGold: 480,
    costGems: 15,
    primaryColor: 0x4c1d95,
    secondaryColor: 0x1e1b4b,
    accentColor: 0xd946ef,
    emissiveColor: 0xa855f7,
    metalColor: 0xa78bfa,
    swatchHex: '#4c1d95',
    accentHex: '#d946ef',
  },
  {
    id: 'lyra_celestial',
    heroId: 'lyra',
    name: 'Împărăteasa Soarelui',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 30,
    primaryColor: 0xb45309,
    secondaryColor: 0x78350f,
    accentColor: 0xf59e0b,
    emissiveColor: 0xd97706,
    metalColor: 0xd4af37,
    swatchHex: '#b45309',
    accentHex: '#f59e0b',
  },

  // NYX
  {
    id: 'nyx_classic',
    heroId: 'nyx',
    name: 'Umbra Nopții',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0x2a2768,
    secondaryColor: 0x0f172a,
    accentColor: 0x9333ea,
    emissiveColor: 0xa855f7,
    metalColor: 0x7c8ca1,
    swatchHex: '#2a2768',
    accentHex: '#a855f7',
  },
  {
    id: 'nyx_venom',
    heroId: 'nyx',
    name: 'Vipera de Smarald',
    rarity: 'Rar',
    costGold: 280,
    costGems: 0,
    primaryColor: 0x064e3b,
    secondaryColor: 0x09090b,
    accentColor: 0x10b981,
    emissiveColor: 0x059669,
    metalColor: 0x4d9c7e,
    swatchHex: '#064e3b',
    accentHex: '#10b981',
  },
  {
    id: 'nyx_neon',
    heroId: 'nyx',
    name: 'Fantomă Cyber',
    rarity: 'Epic',
    costGold: 520,
    costGems: 16,
    primaryColor: 0x18181b,
    secondaryColor: 0x0f172a,
    accentColor: 0x06b6d4,
    emissiveColor: 0x0891b2,
    metalColor: 0xdb2777,
    swatchHex: '#18181b',
    accentHex: '#06b6d4',
  },
  {
    id: 'nyx_crimson',
    heroId: 'nyx',
    name: 'Trandafirul Sângeriu',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 32,
    primaryColor: 0x70102e,
    secondaryColor: 0x18181b,
    accentColor: 0xe11d48,
    emissiveColor: 0xf43f5e,
    metalColor: 0xd4af37,
    swatchHex: '#70102e',
    accentHex: '#e11d48',
  },

  // THORNE
  {
    id: 'thorne_classic',
    heroId: 'thorne',
    name: 'Bazalt Runic',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0x3b4859,
    secondaryColor: 0x1a2433,
    accentColor: 0x0284c7,
    emissiveColor: 0x0ea5e9,
    metalColor: 0x7c8ca1,
    swatchHex: '#3b4859',
    accentHex: '#0ea5e9',
  },
  {
    id: 'thorne_jade',
    heroId: 'thorne',
    name: 'Monolit de Jad',
    rarity: 'Rar',
    costGold: 300,
    costGems: 0,
    primaryColor: 0x065f46,
    secondaryColor: 0x1e293b,
    accentColor: 0x10b981,
    emissiveColor: 0x059669,
    metalColor: 0xd4af37,
    swatchHex: '#065f46',
    accentHex: '#10b981',
  },
  {
    id: 'thorne_gold',
    heroId: 'thorne',
    name: 'Colosul Aurit',
    rarity: 'Epic',
    costGold: 560,
    costGems: 18,
    primaryColor: 0x9a5b13,
    secondaryColor: 0x451a03,
    accentColor: 0xf59e0b,
    emissiveColor: 0xd97706,
    metalColor: 0xd4af37,
    swatchHex: '#9a5b13',
    accentHex: '#f59e0b',
  },
  {
    id: 'thorne_infernal',
    heroId: 'thorne',
    name: 'Golem Infernal',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 35,
    primaryColor: 0x1c1917,
    secondaryColor: 0x450a0a,
    accentColor: 0xea580c,
    emissiveColor: 0xdc2626,
    metalColor: 0x6b645e,
    swatchHex: '#292524',
    accentHex: '#dc2626',
  },

  // SYLVA (Lv.3 Exclusive)
  {
    id: 'sylva_classic',
    heroId: 'sylva',
    name: 'Coroană de Gheață',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0x164e63,
    secondaryColor: 0x0f172a,
    accentColor: 0x38bdf8,
    emissiveColor: 0x0284c7,
    metalColor: 0x94a3b8,
    swatchHex: '#164e63',
    accentHex: '#38bdf8',
  },
  {
    id: 'sylva_aurora',
    heroId: 'sylva',
    name: 'Aurora Boreală',
    rarity: 'Epic',
    costGold: 420,
    costGems: 10,
    primaryColor: 0x115e59,
    secondaryColor: 0x1e1b4b,
    accentColor: 0x2dd4bf,
    emissiveColor: 0x14b8a6,
    metalColor: 0xa7f3d0,
    swatchHex: '#115e59',
    accentHex: '#2dd4bf',
  },
  {
    id: 'sylva_bloodfrost',
    heroId: 'sylva',
    name: 'Gheață Purpurie',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 26,
    primaryColor: 0x3b0764,
    secondaryColor: 0x0f172a,
    accentColor: 0xf43f5e,
    emissiveColor: 0xe11d48,
    metalColor: 0x94a3b8,
    swatchHex: '#3b0764',
    accentHex: '#f43f5e',
  },

  // DRAKO (Lv.5 Exclusive)
  {
    id: 'drako_classic',
    heroId: 'drako',
    name: 'Solzi de Rubin',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0x7f1d1d,
    secondaryColor: 0x1c1917,
    accentColor: 0xf97316,
    emissiveColor: 0xea580c,
    metalColor: 0xb45309,
    swatchHex: '#7f1d1d',
    accentHex: '#f97316',
  },
  {
    id: 'drako_emerald',
    heroId: 'drako',
    name: 'Dragonul de Jad',
    rarity: 'Epic',
    costGold: 480,
    costGems: 14,
    primaryColor: 0x065f46,
    secondaryColor: 0x18181b,
    accentColor: 0x34d399,
    emissiveColor: 0x10b981,
    metalColor: 0xd4af37,
    swatchHex: '#065f46',
    accentHex: '#34d399',
  },
  {
    id: 'drako_void',
    heroId: 'drako',
    name: 'Dragonul Eclipsei',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 32,
    primaryColor: 0x1e1b4b,
    secondaryColor: 0x09090b,
    accentColor: 0xc084fc,
    emissiveColor: 0x9333ea,
    metalColor: 0x94a3b8,
    swatchHex: '#1e1b4b',
    accentHex: '#c084fc',
  },

  // ZEPHYR (Lv.8 Exclusive)
  {
    id: 'zephyr_classic',
    heroId: 'zephyr',
    name: 'Arhitectul Tunetului',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0x312e81,
    secondaryColor: 0x0f172a,
    accentColor: 0x818cf8,
    emissiveColor: 0x6366f1,
    metalColor: 0x94a3b8,
    swatchHex: '#312e81',
    accentHex: '#818cf8',
  },
  {
    id: 'zephyr_solar',
    heroId: 'zephyr',
    name: 'Furtună Solară',
    rarity: 'Epic',
    costGold: 520,
    costGems: 16,
    primaryColor: 0x78350f,
    secondaryColor: 0x18181b,
    accentColor: 0xfbbf24,
    emissiveColor: 0xd97706,
    metalColor: 0xd4af37,
    swatchHex: '#78350f',
    accentHex: '#fbbf24',
  },
  {
    id: 'zephyr_plasma',
    heroId: 'zephyr',
    name: 'Suveranul Plasmei',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 36,
    primaryColor: 0x0c4a6e,
    secondaryColor: 0x020617,
    accentColor: 0x22d3ee,
    emissiveColor: 0x06b6d4,
    metalColor: 0xe2e8f0,
    swatchHex: '#0c4a6e',
    accentHex: '#22d3ee',
  },

  // VESPERA
  {
    id: 'vespera_classic',
    heroId: 'vespera',
    name: 'Văduva de Smarald',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0x1a2e1a,
    secondaryColor: 0x111827,
    accentColor: 0x84cc16,
    emissiveColor: 0x65a30d,
    metalColor: 0x64748b,
    swatchHex: '#1a2e1a',
    accentHex: '#84cc16',
  },
  {
    id: 'vespera_amethyst',
    heroId: 'vespera',
    name: 'Regina Ametistului',
    rarity: 'Epic',
    costGold: 420,
    costGems: 10,
    primaryColor: 0x3b0764,
    secondaryColor: 0x0f172a,
    accentColor: 0xd946ef,
    emissiveColor: 0xa855f7,
    metalColor: 0xc084fc,
    swatchHex: '#3b0764',
    accentHex: '#d946ef',
  },
  {
    id: 'vespera_crimson',
    heroId: 'vespera',
    name: 'Păianjenul Sângeriu',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 28,
    primaryColor: 0x450a0a,
    secondaryColor: 0x09090b,
    accentColor: 0xf43f5e,
    emissiveColor: 0xe11d48,
    metalColor: 0xd4af37,
    swatchHex: '#450a0a',
    accentHex: '#f43f5e',
  },

  // VALEN
  {
    id: 'valen_classic',
    heroId: 'valen',
    name: 'Armura Soarelui',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0xdbe4ef,
    secondaryColor: 0x1e3a8a,
    accentColor: 0xfacc15,
    emissiveColor: 0xeab308,
    metalColor: 0xd4af37,
    swatchHex: '#dbe4ef',
    accentHex: '#facc15',
  },
  {
    id: 'valen_obsidian',
    heroId: 'valen',
    name: 'Templierul de Obsidian',
    rarity: 'Epic',
    costGold: 480,
    costGems: 14,
    primaryColor: 0x1e293b,
    secondaryColor: 0x450a0a,
    accentColor: 0xf97316,
    emissiveColor: 0xea580c,
    metalColor: 0xb45309,
    swatchHex: '#1e293b',
    accentHex: '#f97316',
  },
  {
    id: 'valen_celestial',
    heroId: 'valen',
    name: 'Arhanghelul Celest',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 32,
    primaryColor: 0x0f172a,
    secondaryColor: 0x0c4a6e,
    accentColor: 0x38bdf8,
    emissiveColor: 0x0ea5e9,
    metalColor: 0xfef08a,
    swatchHex: '#0c4a6e',
    accentHex: '#38bdf8',
  },

  // ANUBIS (Lv.10 Exclusive)
  {
    id: 'anubis_classic',
    heroId: 'anubis',
    name: 'Gardianul Piramidei',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0x1c1917,
    secondaryColor: 0x78350f,
    accentColor: 0xf59e0b,
    emissiveColor: 0xd97706,
    metalColor: 0xeab308,
    swatchHex: '#1c1917',
    accentHex: '#f59e0b',
  },
  {
    id: 'anubis_jade',
    heroId: 'anubis',
    name: 'Faraonul de Smarald',
    rarity: 'Epic',
    costGold: 540,
    costGems: 16,
    primaryColor: 0x064e3b,
    secondaryColor: 0x111827,
    accentColor: 0x34d399,
    emissiveColor: 0x10b981,
    metalColor: 0xd4af37,
    swatchHex: '#064e3b',
    accentHex: '#34d399',
  },
  {
    id: 'anubis_eclipse',
    heroId: 'anubis',
    name: 'Zeul Eclipsei',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 38,
    primaryColor: 0x1e1b4b,
    secondaryColor: 0x09090b,
    accentColor: 0xc084fc,
    emissiveColor: 0x9333ea,
    metalColor: 0xfbbf24,
    swatchHex: '#1e1b4b',
    accentHex: '#c084fc',
  },

  // KUROGANE (Top Tier Samurai)
  {
    id: 'kurogane_classic',
    heroId: 'kurogane',
    name: 'Lac Stacojiu O-Yoroi',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0x6b111c,
    secondaryColor: 0x18181b,
    accentColor: 0xe11d48,
    emissiveColor: 0xf43f5e,
    metalColor: 0xd4a438,
    swatchHex: '#7f1d1d',
    accentHex: '#e11d48',
  },
  {
    id: 'kurogane_shogun',
    heroId: 'kurogane',
    name: 'Shogunul de Jad',
    rarity: 'Epic',
    costGold: 460,
    costGems: 12,
    primaryColor: 0x0f3d32,
    secondaryColor: 0x111827,
    accentColor: 0x34d399,
    emissiveColor: 0x10b981,
    metalColor: 0xeab308,
    swatchHex: '#0f3d32',
    accentHex: '#34d399',
  },
  {
    id: 'kurogane_oni',
    heroId: 'kurogane',
    name: 'Oni al Lunii Negre',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 34,
    primaryColor: 0x111118,
    secondaryColor: 0x3b0764,
    accentColor: 0x38bdf8,
    emissiveColor: 0x0ea5e9,
    metalColor: 0xc084fc,
    swatchHex: '#111118',
    accentHex: '#38bdf8',
  },

  // AURELIA (Top Tier Seraphim)
  {
    id: 'aurelia_classic',
    heroId: 'aurelia',
    name: 'Marmură Serafim',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0xd8d2c5,
    secondaryColor: 0x854d0e,
    accentColor: 0xfacc15,
    emissiveColor: 0xeab308,
    metalColor: 0xd4a438,
    swatchHex: '#d8d2c5',
    accentHex: '#facc15',
  },
  {
    id: 'aurelia_valkyrie',
    heroId: 'aurelia',
    name: 'Valchiria Aurorei',
    rarity: 'Epic',
    costGold: 520,
    costGems: 14,
    primaryColor: 0x164e63,
    secondaryColor: 0x0f172a,
    accentColor: 0x38bdf8,
    emissiveColor: 0x0284c7,
    metalColor: 0xe2e8f0,
    swatchHex: '#164e63',
    accentHex: '#38bdf8',
  },
  {
    id: 'aurelia_eclipse',
    heroId: 'aurelia',
    name: 'Serafimul Sângeriu',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 36,
    primaryColor: 0x26121a,
    secondaryColor: 0x4c0519,
    accentColor: 0xf43f5e,
    emissiveColor: 0xe11d48,
    metalColor: 0xd4a438,
    swatchHex: '#4c0519',
    accentHex: '#f43f5e',
  },

  // MORDEKAI (Top Tier Abyssal Reaper)
  {
    id: 'mordekai_classic',
    heroId: 'mordekai',
    name: 'Obsidian Abisal',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0x1c1829,
    secondaryColor: 0x09090b,
    accentColor: 0xa855f7,
    emissiveColor: 0x9333ea,
    metalColor: 0x525266,
    swatchHex: '#1c1829',
    accentHex: '#a855f7',
  },
  {
    id: 'mordekai_soulfire',
    heroId: 'mordekai',
    name: 'Secerătorul Spectral',
    rarity: 'Epic',
    costGold: 560,
    costGems: 16,
    primaryColor: 0x0d2b2b,
    secondaryColor: 0x09090b,
    accentColor: 0x2dd4bf,
    emissiveColor: 0x14b8a6,
    metalColor: 0x64748b,
    swatchHex: '#0d2b2b',
    accentHex: '#2dd4bf',
  },
  {
    id: 'mordekai_bloodlord',
    heroId: 'mordekai',
    name: 'Lordul Sângelui',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 38,
    primaryColor: 0x290c10,
    secondaryColor: 0x0f0708,
    accentColor: 0xef4444,
    emissiveColor: 0xdc2626,
    metalColor: 0xb45309,
    swatchHex: '#290c10',
    accentHex: '#ef4444',
  },

  // IGNIS (Top Tier Forge Titan)
  {
    id: 'ignis_classic',
    heroId: 'ignis',
    name: 'Furnalul Vulcanic',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0x332c2a,
    secondaryColor: 0x1c1917,
    accentColor: 0xf97316,
    emissiveColor: 0xea580c,
    metalColor: 0x78716c,
    swatchHex: '#332c2a',
    accentHex: '#f97316',
  },
  {
    id: 'ignis_brass',
    heroId: 'ignis',
    name: 'Colosul de Bronz',
    rarity: 'Epic',
    costGold: 580,
    costGems: 16,
    primaryColor: 0x5c3a1a,
    secondaryColor: 0x29180a,
    accentColor: 0xfbbf24,
    emissiveColor: 0xd97706,
    metalColor: 0xd4a438,
    swatchHex: '#5c3a1a',
    accentHex: '#fbbf24',
  },
  {
    id: 'ignis_cryo',
    heroId: 'ignis',
    name: 'Artilerie Criogenică',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 38,
    primaryColor: 0x1e293b,
    secondaryColor: 0x0c4a6e,
    accentColor: 0x38bdf8,
    emissiveColor: 0x0284c7,
    metalColor: 0x94a3b8,
    swatchHex: '#0c4a6e',
    accentHex: '#38bdf8',
  },

  // CELESTIA (Top Tier Astral Empress)
  {
    id: 'celestia_classic',
    heroId: 'celestia',
    name: 'Nebuloasa Regală',
    rarity: 'Comun',
    costGold: 0,
    costGems: 0,
    primaryColor: 0x172554,
    secondaryColor: 0x0b1026,
    accentColor: 0x38bdf8,
    emissiveColor: 0x6366f1,
    metalColor: 0xd4a438,
    swatchHex: '#172554',
    accentHex: '#38bdf8',
  },
  {
    id: 'celestia_supernova',
    heroId: 'celestia',
    name: 'Supernova de Aur',
    rarity: 'Epic',
    costGold: 620,
    costGems: 18,
    primaryColor: 0x451a03,
    secondaryColor: 0x18100a,
    accentColor: 0xfbbf24,
    emissiveColor: 0xf59e0b,
    metalColor: 0xfde047,
    swatchHex: '#451a03',
    accentHex: '#fbbf24',
  },
  {
    id: 'celestia_voidstar',
    heroId: 'celestia',
    name: 'Împărăteasa Galaxiei',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 40,
    primaryColor: 0x2e1065,
    secondaryColor: 0x090514,
    accentColor: 0xe879f9,
    emissiveColor: 0xc026d3,
    metalColor: 0xe2e8f0,
    swatchHex: '#2e1065',
    accentHex: '#e879f9',
  },
  // EXCLUSIVE TROPHY ROAD GOTHIC SKINS
  {
    id: 'kael_eclipse_hunter',
    heroId: 'kael',
    name: 'Inchizitorul Eclipsei',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 0,
    trophyExclusive: true,
    primaryColor: 0x161b26,
    secondaryColor: 0x450a0a,
    accentColor: 0xf43f5e,
    emissiveColor: 0xe11d48,
    metalColor: 0xd4a438,
    swatchHex: '#450a0a',
    accentHex: '#f43f5e',
  },
  {
    id: 'mordekai_blood_sovereign',
    heroId: 'mordekai',
    name: 'Suveranul Lunii Sângerii',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 0,
    trophyExclusive: true,
    primaryColor: 0x1a090d,
    secondaryColor: 0x5b0c18,
    accentColor: 0xff2d55,
    emissiveColor: 0xdc2626,
    metalColor: 0xe5b84b,
    swatchHex: '#5b0c18',
    accentHex: '#ff2d55',
  },
  {
    id: 'vespera_crimson_countess',
    heroId: 'vespera',
    name: 'Contesa Catedralei',
    rarity: 'Legendar',
    costGold: 0,
    costGems: 0,
    trophyExclusive: true,
    primaryColor: 0x260914,
    secondaryColor: 0x0c0a12,
    accentColor: 0xfb7185,
    emissiveColor: 0xe11d48,
    metalColor: 0xfbbf24,
    swatchHex: '#260914',
    accentHex: '#fb7185',
  },
];

export const PETS: PetDefinition[] = [
  {
    id: 'pet_dragon',
    name: 'Ignis Jr.',
    role: 'Pui de Dragon · Atac AoE',
    powerName: 'Suflare de Magmă',
    powerDesc: 'Scuipă periodic sfere de foc incendiare către cel mai apropiat inamic, provocând daune AoE și arsură.',
    passiveBonusText: '+8% Daune de Atac (+2% / nivel)',
    synergyName: 'Ploaie de Meteoriți Draconici',
    synergyDesc: 'Când activezi Suprema [E], Ignis Jr. invocă 4 meteoriți de magmă peste cei mai apropiați inamici.',
    costGold: 0,
    costGems: 0,
    primaryHex: '#b91c1c',
    accentHex: '#f97316',
    primaryColor: 0xb91c1c,
    secondaryColor: 0x292524,
    accentColor: 0xf97316,
    baseDamage: 42,
    cooldownSec: 2.3,
  },
  {
    id: 'pet_wolf',
    name: 'Fenrir Spectral',
    role: 'Lup Alfa · Critic & Viteză',
    powerName: 'Colți Fantomă',
    powerDesc: 'Se năpustește cu o mușcătură critică spre ținte și mărește viteza eroului în arenă.',
    passiveBonusText: '+10% Viteză & +8% Critic (+1.5% / nivel)',
    synergyName: 'Urletul Haitei Fantomă',
    synergyDesc: 'La Suprema [E], Fenrir oferă +100% Critic garantat 3.5s, Viteză +35% și o undă spectrală tăioasă.',
    costGold: 260,
    costGems: 0,
    primaryHex: '#334155',
    accentHex: '#38bdf8',
    primaryColor: 0x334155,
    secondaryColor: 0x0f172a,
    accentColor: 0x38bdf8,
    baseDamage: 48,
    cooldownSec: 2.0,
  },
  {
    id: 'pet_wisp',
    name: 'Lumina Vie',
    role: 'Spirit Vindecător · Suport',
    powerName: 'Puls de Viață',
    powerDesc: 'Vindecă eroul periodic cu o rază de smarald și încarcă un scut protector în luptă.',
    passiveBonusText: '+12% HP Maxim & Vindecare Periodic (+3% / nivel)',
    synergyName: 'Sanctuarul de Smarald',
    synergyDesc: 'La Suprema [E], Lumina Vie te vindecă 28% HP, acordă Scut +220 și purifică efectele negative.',
    costGold: 340,
    costGems: 0,
    primaryHex: '#065f46',
    accentHex: '#34d399',
    primaryColor: 0x065f46,
    secondaryColor: 0x022c22,
    accentColor: 0x34d399,
    baseDamage: 32,
    cooldownSec: 3.4,
  },
  {
    id: 'pet_owl',
    name: 'Boreas',
    role: 'Bufniță Glacială · Control',
    powerName: 'Săgeată de Gheață',
    powerDesc: 'Lansează cristale glaciare care încetinesc grav inamicii și îi îngheață periodic pe loc.',
    passiveBonusText: '+20% Daune vs Inamici Încetiniți (+3% / nivel)',
    synergyName: 'Eclipsă Glacială',
    synergyDesc: 'La Suprema [E], Boreas declanșează o Novă de Gheață de 8m ce îngheață complet inamicii 2.2s.',
    costGold: 420,
    costGems: 8,
    primaryHex: '#1e3a5f',
    accentHex: '#67e8f9',
    primaryColor: 0x1e3a5f,
    secondaryColor: 0xdbeafe,
    accentColor: 0x67e8f9,
    baseDamage: 40,
    cooldownSec: 2.4,
  },
  {
    id: 'pet_golem',
    name: 'Midas',
    role: 'Golem de Aur · Farm & Scut',
    powerName: 'Magnet de Comori',
    powerDesc: 'Atrage XP și Aur de la distanță extinsă și declanșează unde seismice aurii ce resping inamicii.',
    passiveBonusText: '+25% Aur & +4m Rază Magnet (+4% / nivel)',
    synergyName: 'Bastionul lui Midas',
    synergyDesc: 'La Suprema [E], Midas zguduie arena cu un impact auriu, oferă +240 Scut și +45 Aur de Meci.',
    costGold: 520,
    costGems: 12,
    primaryHex: '#92400e',
    accentHex: '#fbbf24',
    primaryColor: 0x92400e,
    secondaryColor: 0x451a03,
    accentColor: 0xfbbf24,
    baseDamage: 52,
    cooldownSec: 2.8,
  },
  {
    id: 'pet_falcon',
    name: 'Voltrix',
    role: 'Șoim de Fulger · Legendar',
    powerName: 'Arc Electric 3D',
    powerDesc: 'Lovește până la 3 inamici simultan cu fulgere 3D în lanț și scurtează cooldown-ul puterilor.',
    passiveBonusText: '-10% Cooldown Puteri & Fulger 3x (+2% / nivel)',
    synergyName: 'Furtuna de Fulgere 6x',
    synergyDesc: 'La Suprema [E], Voltrix cheamă 6 fulgere cerești în lanț și resetează Cooldown-ul Puterii Tactice [R].',
    costGold: 0,
    costGems: 24,
    primaryHex: '#312e81',
    accentHex: '#a78bfa',
    primaryColor: 0x312e81,
    secondaryColor: 0x1e1b4b,
    accentColor: 0xa78bfa,
    baseDamage: 58,
    cooldownSec: 2.2,
  },
];

export function getPetDef(petId: PetId): PetDefinition {
  return PETS.find((p) => p.id === petId) ?? PETS[0];
}

export function getPetUpgradeCostGold(currentLevel: number): number {
  return Math.round(75 * Math.pow(1.4, currentLevel - 1));
}

export function getPetStatMultiplier(level: number): { powerMult: number; passiveMult: number } {
  return {
    powerMult: 1 + (level - 1) * 0.2,
    passiveMult: 1 + (level - 1) * 0.16,
  };
}

export const AURAS: AuraEffect[] = [
  {
    id: 'aura_none',
    name: 'Fără Aură',
    description: 'Aspect curat, fără particule orbitale.',
    costGold: 0,
    costGems: 0,
    color: 0xffffff,
    colorHex: '#94a3b8',
  },
  {
    id: 'aura_royal',
    name: 'Coroană Solară',
    description: 'Inel de scântei aurii ce orbitează la picioare.',
    costGold: 280,
    costGems: 0,
    color: 0xf59e0b,
    colorHex: '#f59e0b',
  },
  {
    id: 'aura_emerald',
    name: 'Vârtej Silvan',
    description: 'Rune de smarald plutitoare în jurul eroului.',
    costGold: 400,
    costGems: 10,
    color: 0x10b981,
    colorHex: '#10b981',
  },
  {
    id: 'aura_abyss',
    name: 'Flacără Abisală',
    description: 'Cristale violete de energie întunecată.',
    costGold: 0,
    costGems: 22,
    color: 0xa855f7,
    colorHex: '#a855f7',
  },
];

export function getHeroDef(heroId: HeroId): HeroDefinition {
  return HEROES.find((h) => h.id === heroId) ?? HEROES[0];
}

export function getSkinDef(skinId: string): HeroSkin {
  return SKINS.find((s) => s.id === skinId) ?? SKINS[0];
}

export function getAuraDef(auraId: string): AuraEffect {
  return AURAS.find((a) => a.id === auraId) ?? AURAS[0];
}

export function getUpgradeCostGold(currentLevel: number): number {
  return Math.round(90 * Math.pow(1.42, currentLevel - 1));
}

export function getHeroStatMultiplier(level: number): {
  hpMult: number;
  dmgMult: number;
} {
  return {
    hpMult: 1 + (level - 1) * 0.14,
    dmgMult: 1 + (level - 1) * 0.12,
  };
}

/** Account XP required to go from `accountLevel` to `accountLevel + 1` (Lv.1..30 smooth curve) */
export function getAccountXpRequired(accountLevel: number): number {
  const lvl = Math.max(1, Math.min(30, accountLevel));
  return Math.round(145 + (lvl - 1) * 75 + Math.pow(lvl - 1, 1.42) * 20);
}

/** Automatic Gold & Gems bonus granted every time your Account Level increases */
export function getAccountLevelUpReward(newLevel: number): { gold: number; gems: number } {
  return {
    gold: 120 + newLevel * 45,
    gems: newLevel % 3 === 0 ? 12 : 6,
  };
}

/** Max simultaneous Starter Perks equippable before entering the arena */
export function getMaxStarterPerkSlots(accountLevel: number): number {
  if (accountLevel >= 6) return 3;
  if (accountLevel >= 3) return 2;
  return 2;
}

/** Shop pricing for buying Starter Perks directly with Gold / Gems */
export function getStarterPerkShopPrice(perkId: string): { gold: number; gems: number } {
  const idx = STARTER_PERK_POOL_IDS.indexOf(perkId);
  if (idx <= 1) return { gold: 0, gems: 0 };
  if (idx <= 4) return { gold: 180 + idx * 35, gems: 0 };
  if (idx <= 8) return { gold: 320 + (idx - 4) * 45, gems: 5 };
  return { gold: 480, gems: 12 };
}

export const BIOME_ROSTER: Record<ArenaId, import('./types').BiomeRosterDef> = {
  sanctuary: {
    arenaId: 'sanctuary',
    biomeLabel: 'Sanctuarul Smaraldului',
    palette: {
      primary: 0x2f5e3e,
      secondary: 0x3b2c1d,
      accent: 0x22c55e,
      metal: 0x7c8f7d,
      emissive: 0x10b981,
    },
    territoryNames: ['Altarul Frunzei', 'Bastionul Codrului', 'Piatra Runică'],
    enemyNames: {
      goblin: 'Goblin de Pădure',
      wolf: 'Lup Silvan Alfa',
      skeleton: 'Străjer de Rădăcini',
      golem: 'Golem de Mușchi',
      wyvern: 'Wyvern de Smarald',
      shadowknight: 'Cavalerul Spinos',
      miniboss_ogre: 'Căpetenia Ogre Silvan',
      miniboss_lich: 'Druidul Corupt',
      miniboss_titan: 'Colosul Codrului',
      boss: 'Regele Smaraldului',
    },
    regularPool: ['goblin', 'wolf', 'golem', 'skeleton', 'wyvern', 'shadowknight'],
    bossSubtitle: 'Suveranul Pădurii Antice',
  },
  volcano: {
    arenaId: 'volcano',
    biomeLabel: 'Caldera de Magmă',
    palette: {
      primary: 0x3a201c,
      secondary: 0x1e1312,
      accent: 0xf97316,
      metal: 0x4b4340,
      emissive: 0xea580c,
    },
    territoryNames: ['Forja de Obsidian', 'Craterul Arzător', 'Turnul de Bazalt'],
    enemyNames: {
      goblin: 'Imp de Magmă',
      wolf: 'Fiara de Jar',
      skeleton: 'Schelet Calcinat',
      golem: 'Golem de Obsidian',
      wyvern: 'Draconid Vulcanic',
      shadowknight: 'Cavalerul Cenușii',
      miniboss_ogre: 'Bruta de Lavă',
      miniboss_lich: 'Piromantul Calderelor',
      miniboss_titan: 'Titanul de Obsidian',
      boss: 'Stăpânul Calderelor',
    },
    regularPool: ['goblin', 'golem', 'wyvern', 'wolf', 'shadowknight', 'skeleton'],
    bossSubtitle: 'Împăratul Focului Subteran',
  },
  frost: {
    arenaId: 'frost',
    biomeLabel: 'Bastionul Polar',
    palette: {
      primary: 0x2c4b66,
      secondary: 0x182b3e,
      accent: 0x38bdf8,
      metal: 0x94b8d0,
      emissive: 0x0ea5e9,
    },
    territoryNames: ['Vârful Cristalului', 'Citadela Gerului', 'Pilonul Boreal'],
    enemyNames: {
      goblin: 'Goblin de Zăpadă',
      wolf: 'Lup Polar Feroce',
      skeleton: 'Războinic Înghețat',
      golem: 'Golem de Ghețar',
      wyvern: 'Wyvern de Gheață',
      shadowknight: 'Cavalerul Viscolului',
      miniboss_ogre: 'Yeti Distrugător',
      miniboss_lich: 'Arhilichul Gheții',
      miniboss_titan: 'Colosul Polar',
      boss: 'Împăratul Gerului',
    },
    regularPool: ['wolf', 'goblin', 'golem', 'skeleton', 'wyvern', 'shadowknight'],
    bossSubtitle: 'Monarhul Iernii Eterne',
  },
  desert: {
    arenaId: 'desert',
    biomeLabel: 'Dunele Faraonului',
    palette: {
      primary: 0x7c5a2b,
      secondary: 0x3d2814,
      accent: 0xf59e0b,
      metal: 0xd4af37,
      emissive: 0xd97706,
    },
    territoryNames: ['Obeliscul Soarelui', 'Oaza Regală', 'Poarta Dunelor'],
    enemyNames: {
      goblin: 'Jefuitor al Dunelor',
      wolf: 'Șacal de Nisip',
      skeleton: 'Mumie Faraonică',
      golem: 'Golem de Gresie',
      wyvern: 'Vultur Solar',
      shadowknight: 'Gardianul Piramidei',
      miniboss_ogre: 'Călăul Deșertului',
      miniboss_lich: 'Marele Preot al Dunelor',
      miniboss_titan: 'Sfinxul de Aur',
      boss: 'Faraonul Etern',
    },
    regularPool: ['skeleton', 'goblin', 'wolf', 'golem', 'shadowknight', 'wyvern'],
    bossSubtitle: 'Domnul Nisipurilor Aurii',
  },
  swamp: {
    arenaId: 'swamp',
    biomeLabel: 'Mlaștina Toxică',
    palette: {
      primary: 0x2d4a26,
      secondary: 0x1c2817,
      accent: 0x84cc16,
      metal: 0x5d6e54,
      emissive: 0x65a30d,
    },
    territoryNames: ['Izvorul Veninos', 'Insula Sporilor', 'Totemul Smârcului'],
    enemyNames: {
      goblin: 'Hibrid de Mlaștină',
      wolf: 'Bestia Smârcului',
      skeleton: 'Hoit Putrezit',
      golem: 'Golem de Acid',
      wyvern: 'Viespe Uriașă',
      shadowknight: 'Stalker Veninos',
      miniboss_ogre: 'Trolul Mlaștinii',
      miniboss_lich: 'Vrăjitoarea Sporilor',
      miniboss_titan: 'Behemothul Toxic',
      boss: 'Hidra Mlaștinii',
    },
    regularPool: ['goblin', 'wolf', 'golem', 'wyvern', 'skeleton', 'shadowknight'],
    bossSubtitle: 'Matriarha Veninului',
  },
  crypt: {
    arenaId: 'crypt',
    biomeLabel: 'Cripta Necropolei',
    palette: {
      primary: 0x2f2547,
      secondary: 0x161224,
      accent: 0xa855f7,
      metal: 0x6b6782,
      emissive: 0x9333ea,
    },
    territoryNames: ['Sarcofagul Nopții', 'Altarul Sufletelor', 'Poarta Umbrelor'],
    enemyNames: {
      goblin: 'Ghoul al Criptei',
      wolf: 'Câine Spectral',
      skeleton: 'Schelet Blestemat',
      golem: 'Golem de Oase',
      wyvern: 'Gargui al Abisului',
      shadowknight: 'Cavalerul Umbrei',
      miniboss_ogre: 'Măcelarul Criptei',
      miniboss_lich: 'Necromantul Suprem',
      miniboss_titan: 'Gardianul Necropolei',
      boss: 'Lordul Necropolei',
    },
    regularPool: ['skeleton', 'shadowknight', 'goblin', 'wolf', 'wyvern', 'golem'],
    bossSubtitle: 'Stăpânul Morților Vii',
  },
  olympus: {
    arenaId: 'olympus',
    biomeLabel: 'Sanctuarul Olimpului',
    palette: {
      primary: 0x606b82,
      secondary: 0x2b364d,
      accent: 0x38bdf8,
      metal: 0xe6c35c,
      emissive: 0x60a5fa,
    },
    territoryNames: ['Templul Fulgerului', 'Acropola de Aur', 'Pilonul Cerului'],
    enemyNames: {
      goblin: 'Satir de Bronz',
      wolf: 'Leu Celest',
      skeleton: 'Hoplit de Marmură',
      golem: 'Automaton de Aur',
      wyvern: 'Grifon al Norilor',
      shadowknight: 'Campionul Olimpului',
      miniboss_ogre: 'Ciclopul Olimpului',
      miniboss_lich: 'Oracolul Furtunii',
      miniboss_titan: 'Titanul de Marmură',
      boss: 'Gardianul Olimpului',
    },
    regularPool: ['skeleton', 'shadowknight', 'wyvern', 'golem', 'wolf', 'goblin'],
    bossSubtitle: 'Colosul Cerurilor',
  },
};

export function getBiomeRoster(arenaId: ArenaId): import('./types').BiomeRosterDef {
  return BIOME_ROSTER[arenaId] ?? BIOME_ROSTER.sanctuary;
}

// ============================================================
// GEAR, POWER STONES, QUESTS, TROPHY ROAD & AWAKENING DATA
// ============================================================

export const GEAR_SLOTS: import('./types').GearDefinition[] = [
  {
    id: 'weapon',
    name: 'Armă Regală',
    subtitle: 'Crește atacul de bază al tuturor eroilor',
    accentHex: '#f43f5e',
    statLabel: '+10% Atac / Lv',
  },
  {
    id: 'armor',
    name: 'Armură de Titan',
    subtitle: 'Crește viața maximă și rezistența în arenă',
    accentHex: '#10b981',
    statLabel: '+95 HP Maxim / Lv',
  },
  {
    id: 'ring',
    name: 'Inelul Vânătorului',
    subtitle: 'Crește șansa de lovitură critică și agilitatea',
    accentHex: '#f59e0b',
    statLabel: '+3.5% Crit / Lv',
  },
  {
    id: 'amulet',
    name: 'Amuleta Coroanei',
    subtitle: 'Crește viteza de mișcare și viteza de atac',
    accentHex: '#38bdf8',
    statLabel: '+4% Viteză & Atac / Lv',
  },
];

export const POWER_STONES: import('./types').PowerStoneDefinition[] = [
  {
    id: 'stone_fire',
    name: 'Piatra de Foc',
    element: 'Incendiar',
    description: 'Atacurile aprind inamicii, provocând daune continue de arsură.',
    accentHex: '#f97316',
    effectPerLevel: '+18% Arsură DPS / Lv',
  },
  {
    id: 'stone_poison',
    name: 'Piatra de Venin',
    element: 'Toxic',
    description: 'Aplică stive de otravă letală ce slăbesc boșii rapid.',
    accentHex: '#84cc16',
    effectPerLevel: '+22% Otravă Cumulativă / Lv',
  },
  {
    id: 'stone_vamp',
    name: 'Piatra Sângelui',
    element: 'Vampiric',
    description: 'Furt de viață la fiecare lovitură pentru supraviețuire în temniță.',
    accentHex: '#e11d48',
    effectPerLevel: '+4.5% Furt de Viață / Lv',
  },
  {
    id: 'stone_tentacle',
    name: 'Piatra Tentaculelor',
    element: 'Abisal',
    description: 'Șansă de a declanșa lovituri suplimentare multi-țintă la fiecare atac.',
    accentHex: '#a855f7',
    effectPerLevel: '+14% Șansă Multi-Atac / Lv',
  },
  {
    id: 'stone_storm',
    name: 'Piatra Furtunii',
    element: 'Fulger',
    description: 'Descarcă fulgere în lanț și crește viteza de atac.',
    accentHex: '#38bdf8',
    effectPerLevel: '+12% Fulger & Viteză / Lv',
  },
  {
    id: 'stone_crit',
    name: 'Piatra Critică',
    element: 'Solar',
    description: 'Amplifică masiv șansa de critic și daunele loviturilor critice.',
    accentHex: '#facc15',
    effectPerLevel: '+7% Crit & +20% Crit DMG / Lv',
  },
];

export function getGearUpgradeCost(level: number): { gold: number; gems: number } {
  return {
    gold: Math.round(110 * Math.pow(1.42, level - 1)),
    gems: level >= 5 ? (level - 3) * 3 : 0,
  };
}

export function getStoneFuseCost(level: number): { shards: number; gold: number } {
  return {
    shards: level * 4,
    gold: level * 140,
  };
}

export function getAwakeningCost(): { gold: number; gems: number } {
  return { gold: 900, gems: 25 };
}

export function computeGearAndStoneBonuses(save: import('./types').SaveData) {
  const wLv = save.gear.weapon?.level ?? 1;
  const aLv = save.gear.armor?.level ?? 1;
  const rLv = save.gear.ring?.level ?? 1;
  const mLv = save.gear.amulet?.level ?? 1;

  let flatHp = (aLv - 1) * 95;
  let dmgMult = 1 + (wLv - 1) * 0.1;
  let critChance = (rLv - 1) * 0.035;
  let critDmgBonus = 0;
  let moveSpeedMult = 1 + (mLv - 1) * 0.035;
  let attackSpeedMult = 1 + (mLv - 1) * 0.04;
  let lifesteal = 0;
  let fireBurnPower = 0;
  let poisonPower = 0;
  let tentacleChance = 0;
  let stormChainPower = 0;

  for (const slot of Object.values(save.gear)) {
    const stoneId = slot?.socketedStoneId;
    if (!stoneId) continue;
    const stLv = save.stones[stoneId]?.level ?? 1;
    if (stoneId === 'stone_fire') fireBurnPower += stLv * 0.18;
    else if (stoneId === 'stone_poison') poisonPower += stLv * 0.22;
    else if (stoneId === 'stone_vamp') lifesteal += stLv * 0.045;
    else if (stoneId === 'stone_tentacle') tentacleChance += stLv * 0.14;
    else if (stoneId === 'stone_storm') {
      stormChainPower += stLv * 0.2;
      attackSpeedMult += stLv * 0.06;
    } else if (stoneId === 'stone_crit') {
      critChance += stLv * 0.07;
      critDmgBonus += stLv * 0.2;
    }
  }

  return {
    flatHp,
    dmgMult,
    critChance,
    critDmgBonus,
    moveSpeedMult,
    attackSpeedMult,
    lifesteal,
    fireBurnPower,
    poisonPower,
    tentacleChance,
    stormChainPower,
  };
}

export const QUEST_DEFS: import('./types').QuestDefinition[] = [
  {
    id: 'q_kills',
    title: 'Vânător Neînduplecat',
    description: 'Elimină monștri, mini-boși sau rivali în orice arenă.',
    baseTarget: 15,
    stepPerTier: 12,
    accentHex: '#f43f5e',
  },
  {
    id: 'q_territories',
    title: 'Cuceritor de Teritorii',
    description: 'Capturează zone teritoriale în timpul meciurilor.',
    baseTarget: 2,
    stepPerTier: 2,
    accentHex: '#10b981',
  },
  {
    id: 'q_bosses',
    title: 'Ucigașul de Boși',
    description: 'Învinge Mini-Boși sau Boși de Biom.',
    baseTarget: 2,
    stepPerTier: 2,
    accentHex: '#a855f7',
  },
  {
    id: 'q_dungeon',
    title: 'Exploratorul Temniței',
    description: 'Curăță etaje în modul Temnița Boss-ului.',
    baseTarget: 2,
    stepPerTier: 2,
    accentHex: '#f59e0b',
  },
  {
    id: 'q_matches',
    title: 'Campionul Arenei',
    description: 'Finalizează meciuri complete în orice mod de joc.',
    baseTarget: 2,
    stepPerTier: 2,
    accentHex: '#38bdf8',
  },
  {
    id: 'q_siege',
    title: 'Stăpânul Catedralei',
    description: 'Curăță valuri de Boss Rush în modul Asediul Catedralei.',
    baseTarget: 3,
    stepPerTier: 3,
    accentHex: '#dc2626',
  },
  {
    id: 'q_eclipse',
    title: 'Vânător al Lunii Sângerii',
    description: 'Învinge Lordul Eclipsei apărut în timpul Lunii Sângerii.',
    baseTarget: 1,
    stepPerTier: 1,
    accentHex: '#e11d48',
  },
];

export function getQuestTarget(def: import('./types').QuestDefinition, tier: number): number {
  return def.baseTarget + Math.max(0, tier - 1) * def.stepPerTier;
}

export function getQuestReward(def: import('./types').QuestDefinition, tier: number): {
  gold: number;
  gems: number;
  xp: number;
  shards: number;
} {
  const mult = 1 + (tier - 1) * 0.35;
  const baseGold =
    def.id === 'q_dungeon' || def.id === 'q_bosses' || def.id === 'q_siege' || def.id === 'q_eclipse'
      ? 230
      : 150;
  return {
    gold: Math.round(baseGold * mult),
    gems: Math.round(5 + tier * 2),
    xp: Math.round(65 * mult),
    shards: Math.max(2, Math.round(2 + tier)),
  };
}

export const TROPHY_DIVISIONS: import('./types').TrophyDivision[] = [
  { name: 'Ucenic al Nopții', minTrophies: 0, nextTrophies: 120, accentHex: '#94a3b8' },
  { name: 'Vânător de Umbre', minTrophies: 120, nextTrophies: 450, accentHex: '#38bdf8' },
  { name: 'Inchizitor Regal', minTrophies: 450, nextTrophies: 1200, accentHex: '#f59e0b' },
  { name: 'Lord al Catedralei', minTrophies: 1200, nextTrophies: 2200, accentHex: '#f43f5e' },
  { name: 'Suveran al Eclipsei', minTrophies: 2200, nextTrophies: null, accentHex: '#eab308' },
];

export function getTrophyDivision(trophies: number): import('./types').TrophyDivision {
  let current = TROPHY_DIVISIONS[0];
  for (const div of TROPHY_DIVISIONS) {
    if (trophies >= div.minTrophies) current = div;
  }
  return current;
}

export const TROPHY_ROAD_MILESTONES: import('./types').TrophyMilestoneDefinition[] = [
  { id: 'tr_50', trophiesRequired: 50, title: 'Cufăr de Început', rewardGold: 220, rewardGems: 8, rewardShards: 3, accentHex: '#22c55e' },
  { id: 'tr_120', trophiesRequired: 120, title: 'Tezaurul Inchizitorului', rewardGold: 320, rewardGems: 12, rewardShards: 4, rewardSkinId: 'kael_eclipse_hunter', accentHex: '#38bdf8' },
  { id: 'tr_250', trophiesRequired: 250, title: 'Cufăr de Pietre Elementale', rewardGold: 440, rewardGems: 16, rewardShards: 6, accentHex: '#a855f7' },
  { id: 'tr_450', trophiesRequired: 450, title: 'Comoara Contesei', rewardGold: 600, rewardGems: 22, rewardShards: 8, rewardSkinId: 'vespera_crimson_countess', accentHex: '#f59e0b' },
  { id: 'tr_750', trophiesRequired: 750, title: 'Seiful Temniței', rewardGold: 850, rewardGems: 30, rewardShards: 12, accentHex: '#f97316' },
  { id: 'tr_1200', trophiesRequired: 1200, title: 'Cufărul Suveranului', rewardGold: 1200, rewardGems: 40, rewardShards: 16, rewardSkinId: 'mordekai_blood_sovereign', accentHex: '#f43f5e' },
  { id: 'tr_1800', trophiesRequired: 1800, title: 'Coroana Legendelor', rewardGold: 1800, rewardGems: 55, rewardShards: 22, accentHex: '#eab308' },
  { id: 'tr_2500', trophiesRequired: 2500, title: 'Tezaurul Suprem al Regelui', rewardGold: 2600, rewardGems: 80, rewardShards: 30, accentHex: '#ec4899' },
];

// ============================================================
// REFACTORED XP RANKS, ROYAL PASS & FAIR-PLAY ECONOMY
// ============================================================

export const ROYAL_PASS_COST_GEMS = 120;
export const XP_BOOSTER_COST_GOLD = 360;
export const XP_BOOSTER_COST_GEMS = 22;
export const XP_BOOSTER_MATCHES = 5;
export const BRONZE_CHEST_COST_GOLD = 280;
export const ROYAL_CHEST_COST_GEMS = 35;

export const ACCOUNT_RANK_TIERS: import('./types').AccountRankTier[] = [
  { minLevel: 1, nameRo: 'Novice al Coroanei', nameEn: 'Crown Initiate', accentHex: '#94a3b8' },
  { minLevel: 4, nameRo: 'Cercetaș de Elită', nameEn: 'Vanguard Scout', accentHex: '#38bdf8' },
  { minLevel: 8, nameRo: 'Vânător Imperial', nameEn: 'Imperial Hunter', accentHex: '#22c55e' },
  { minLevel: 13, nameRo: 'Comandant Runic', nameEn: 'Runic Commander', accentHex: '#a855f7' },
  { minLevel: 19, nameRo: 'Campion al Eclipsei', nameEn: 'Eclipse Champion', accentHex: '#f59e0b' },
  { minLevel: 25, nameRo: 'Suveran Nemuritor', nameEn: 'Immortal Sovereign', accentHex: '#f43f5e' },
];

export function getAccountRankTier(accountLevel: number): import('./types').AccountRankTier {
  let current = ACCOUNT_RANK_TIERS[0];
  for (const tier of ACCOUNT_RANK_TIERS) {
    if (accountLevel >= tier.minLevel) current = tier;
  }
  return current;
}

export const DAILY_REWARDS: import('./types').DailyRewardDef[] = [
  { day: 1, gold: 180, gems: 6, shards: 2 },
  { day: 2, gold: 240, gems: 8, shards: 3 },
  { day: 3, gold: 320, gems: 10, shards: 4 },
  { day: 4, gold: 380, gems: 12, shards: 5, boosterMatches: 2 },
  { day: 5, gold: 460, gems: 16, shards: 6 },
  { day: 6, gold: 560, gems: 20, shards: 8 },
  { day: 7, gold: 850, gems: 35, shards: 12, boosterMatches: 5 },
];

export const ROYAL_PASS_TIERS: import('./types').RoyalPassTierDef[] = [
  { tier: 1, requiredLevel: 1, freeGold: 180, freeGems: 5, freeShards: 2, premiumGold: 320, premiumGems: 15, premiumShards: 4, premiumBoosterMatches: 3 },
  { tier: 2, requiredLevel: 2, freeGold: 220, freeGems: 6, freeShards: 2, premiumGold: 380, premiumGems: 18, premiumShards: 5 },
  { tier: 3, requiredLevel: 3, freeGold: 260, freeGems: 8, freeShards: 3, premiumGold: 450, premiumGems: 20, premiumShards: 6 },
  { tier: 4, requiredLevel: 5, freeGold: 320, freeGems: 10, freeShards: 4, premiumGold: 540, premiumGems: 24, premiumShards: 7, premiumBoosterMatches: 3 },
  { tier: 5, requiredLevel: 7, freeGold: 380, freeGems: 12, freeShards: 4, premiumGold: 640, premiumGems: 28, premiumShards: 8 },
  { tier: 6, requiredLevel: 9, freeGold: 450, freeGems: 14, freeShards: 5, premiumGold: 760, premiumGems: 32, premiumShards: 10 },
  { tier: 7, requiredLevel: 12, freeGold: 540, freeGems: 16, freeShards: 6, premiumGold: 900, premiumGems: 38, premiumShards: 12, premiumBoosterMatches: 5 },
  { tier: 8, requiredLevel: 15, freeGold: 650, freeGems: 20, freeShards: 7, premiumGold: 1100, premiumGems: 44, premiumShards: 14 },
  { tier: 9, requiredLevel: 18, freeGold: 780, freeGems: 24, freeShards: 8, premiumGold: 1320, premiumGems: 50, premiumShards: 16 },
  { tier: 10, requiredLevel: 21, freeGold: 950, freeGems: 28, freeShards: 10, premiumGold: 1600, premiumGems: 58, premiumShards: 20, premiumBoosterMatches: 5 },
  { tier: 11, requiredLevel: 25, freeGold: 1200, freeGems: 34, freeShards: 12, premiumGold: 2000, premiumGems: 70, premiumShards: 24 },
  { tier: 12, requiredLevel: 30, freeGold: 1600, freeGems: 45, freeShards: 16, premiumGold: 2800, premiumGems: 100, premiumShards: 32, premiumBoosterMatches: 10 },
];

export const SHOP_BUNDLES: import('./types').ShopBundleDef[] = [
  {
    id: 'bundle_alchemist',
    nameRo: 'Pachetul Alchimistului',
    nameEn: "Alchemist's Stash",
    descRo: 'Convertește Aur în 12 Geme + 4 Fragmente de Piatră.',
    descEn: 'Convert Gold into 12 Gems + 4 Power Stone Shards.',
    costCurrency: 'gold',
    costAmount: 520,
    rewardGold: 0,
    rewardGems: 12,
    rewardShards: 4,
    rewardBoosterMatches: 0,
    accentHex: '#38bdf8',
    tagRo: 'SCHIMB AUR -> GEME',
    tagEn: 'GOLD -> GEMS',
  },
  {
    id: 'bundle_treasury_gold',
    nameRo: 'Rezerva Regală de Aur',
    nameEn: 'Royal Gold Reserve',
    descRo: 'Primești instant +950 Aur + 4 Fragmente pentru upgrade-uri rapide.',
    descEn: 'Instantly receive +950 Gold + 4 Shards for fast hero & gear upgrades.',
    costCurrency: 'gems',
    costAmount: 25,
    rewardGold: 950,
    rewardGems: 0,
    rewardShards: 4,
    rewardBoosterMatches: 0,
    accentHex: '#f59e0b',
    tagRo: 'POPULAR',
    tagEn: 'POPULAR',
  },
  {
    id: 'bundle_hunter_sprint',
    nameRo: 'Pachetul Sprint Vânător',
    nameEn: 'Hunter Sprint Pack',
    descRo: '5 Meciuri XP 2x + 650 Aur + 8 Fragmente Elementale.',
    descEn: '5 Matches 2x XP + 650 Gold + 8 Elemental Stone Shards.',
    costCurrency: 'gems',
    costAmount: 42,
    rewardGold: 650,
    rewardGems: 0,
    rewardShards: 8,
    rewardBoosterMatches: 5,
    accentHex: '#a855f7',
    tagRo: 'VALOARE 2X',
    tagEn: '2X VALUE',
  },
  {
    id: 'bundle_eclipse_vault',
    nameRo: 'Seiful Eclipsei Supreme',
    nameEn: 'Supreme Eclipse Vault',
    descRo: '2.400 Aur + 18 Fragmente de Piatră + 10 Meciuri XP 2x!',
    descEn: '2,400 Gold + 18 Power Stone Shards + 10 Matches 2x XP!',
    costCurrency: 'gems',
    costAmount: 85,
    rewardGold: 2400,
    rewardGems: 0,
    rewardShards: 18,
    rewardBoosterMatches: 10,
    accentHex: '#f43f5e',
    tagRo: 'OFERTĂ REGALĂ',
    tagEn: 'ROYAL VALUE',
  },
];


