import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { soundSynth } from './audio';
import {
  GAME_MODES,
  HEROES,
  type MobaMapLayout,
  PERKS,
  SKINS,
  computeGearAndStoneBonuses,
  getArenaDef,
  getArenaGroundHeight,
  getBiomeRoster,
  getHeroDef,
  getHeroStatMultiplier,
  getMatchRelicDef,
  getMobaMapLayout,
  getPetDef,
  getPetStatMultiplier,
} from './data';
import {
  type CaptureZoneVisual,
  type CharacterRig,
  type DestructibleKind,
  type DestructibleVisual,
  type HealingZoneVisual,
  type LaneMinionRig,
  type MobaStructureVisual,
  type MonsterArchetype,
  type MonsterRig,
  type PetRig,
  type StealthBushVisual,
  buildArenaEnvironment,
  buildDestructiblePropModel,
  buildHeroModel,
  buildLaneMinionModel,
  buildMobaStructureModel,
  buildMonsterModel,
  buildPetModel,
  buildSpectralEchoModel,
} from './models';
import {
  createCinematicPostShader,
  createStormBarrierMaterial,
  createTargetLockMaterial,
  createTelegraphMaterial,
} from './shaders';
import { DEFAULT_SETTINGS } from './storage';
import {
  type ArenaFloorTextureSet,
  type ArmorTextureSet,
  type StoneTextureSet,
  createArenaFloorTextures,
  createArmorMetalTextures,
  createContactShadowTexture,
  createSoftGlowParticleTexture,
  createStoneTextureSet,
} from './textures';
import type {
  ArenaId,
  GameModeId,
  GameSettings,
  HUDState,
  HeroId,
  LaneMinionKind,
  LeaderboardEntry,
  LunarPhase,
  MatchRelicId,
  MatchResult,
  MobaLane,
  MobaStructureKind,
  MobaTeam,
  PerkDefinition,
  PetId,
  RadarBlip,
  SaveData,
} from './types';

// Pre-allocated math helpers (zero GC in render loop)
const _proj = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _mouseNdc = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _mouseHit = new THREE.Vector3();

const RIVAL_NAMES = ['Vexar', 'Sorin', 'Kira', 'Draven', 'Mira', 'Orin', 'Talia'];

interface HunterEntity {
  id: string;
  name: string;
  heroId: HeroId;
  skinId: string;
  auraId: string;
  isPlayer: boolean;
  rig: CharacterRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  shieldRegenTimer: number;
  xp: number;
  xpToNext: number;
  level: number;
  score: number;
  kills: number;
  goldCollected: number;
  alive: boolean;
  respawnTimer: number;
  invulnTimer: number;
  attackTimer: number;
  dashCooldown: number;
  dashTimer: number;
  dashDirX: number;
  dashDirZ: number;
  skillCooldown: number;
  ultCooldown: number;
  permDamageMult: number;
  permHpMult: number;
  permLevel: number;
  perks: Record<string, number>;
  flashTimer: number;
  swingTimer: number;
  walkPhase: number;
  orbitMeshes: THREE.Mesh[];
  orbitAngle: number;
  burnTimer: number;
  burnDps: number;
  poisonTimer: number;
  poisonDps: number;
  slowTimer: number;
  // Auto-power timers & buffs
  meteorTimer: number;
  lightningTimer: number;
  frostNovaTimer: number;
  gravityTimer: number;
  fireTrailTimer: number;
  berserkBuffTimer: number;
  phantomBuffTimer: number;
  sanctuaryBuffTimer: number;
  attackCounter: number;
  miniBossesKilled: number;
  propsDestroyed: number;
  territoriesCaptured: number;
  healFloatAccum: number;
  aiTargetTimer: number;
  aiWanderAngle: number;
  // Hunt Royale gameplay state
  inStealthBush: boolean;
  stealthRevealTimer: number;
  isStandingStill: boolean;
  killStreak: number;
  // Hunt Royale Hero Signature State
  whirlwindTimer: number;
  whirlwindTickAccum: number;
  teslaOverchargeTimer: number;
  staticAuraTimer: number;
  zeusOverchargeTimer: number;
  nyxCritBuffTimer: number;
  nyxHitCounter: number;
  phoenixShootTimer: number;
  zephyrSwiftTimer: number;
  awakened: boolean;
  // Distinct per-hero combat pose & passive VFX state
  castAnimTimer: number;
  castAnimDuration: number;
  castAnimKind: 'none' | 'skill' | 'ultimate';
  passiveVfxTimer: number;
  // League of Legends MOBA team & lane state
  team: MobaTeam;
  assignedLane: MobaLane;
  crystalBuffTimer: number;
  // Unprecedented Chrono-Resonance, Perfect Time-Parry & Time Rift state
  resonance: number;
  comboCount: number;
  comboTimer: number;
  parryWindowTimer: number;
  timeRiftTimer: number;
  timeRiftMax: number;
  riftHitAccum: number;
}

interface MobaStructureEntity {
  id: string;
  kind: MobaStructureKind;
  team: MobaTeam | 'neutral';
  lane?: MobaLane;
  label: string;
  x: number;
  z: number;
  radius: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  attackCooldown: number;
  flashTimer: number;
  visual: MobaStructureVisual;
  beamLine: THREE.Line | null;
  beamPosAttr: THREE.BufferAttribute | null;
  lockedTargetId: string | null;
}

interface LaneMinionEntity {
  id: string;
  team: MobaTeam;
  lane: MobaLane;
  kind: LaneMinionKind;
  rig: LaneMinionRig;
  x: number;
  z: number;
  facing: number;
  radius: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  attackRange: number;
  attackCooldown: number;
  walkPhase: number;
  swingTimer: number;
  flashTimer: number;
  waypointIndex: number;
  alive: boolean;
}

interface MobaShotEntity {
  mesh: THREE.Mesh;
  team: MobaTeam;
  x: number;
  y: number;
  z: number;
  targetKind: 'hunter' | 'lane_minion' | 'structure';
  targetId: string;
  damage: number;
  speed: number;
  color: number;
  life: number;
}

interface TelegraphZoneEntity {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  x: number;
  z: number;
  radius: number;
  elapsed: number;
  duration: number;
  kind: 'monster' | 'geyser' | 'spore' | 'frost' | 'sand' | 'lightning' | 'curse' | 'boss_slam';
  damage: number;
  ownerMonsterId?: string;
}

interface HealingZoneState {
  visual: HealingZoneVisual;
  charge: number; // 0..1
  recharging: boolean;
  particleTimer: number;
}

interface CaptureZoneState {
  visual: CaptureZoneVisual;
  owner: 'neutral' | 'player' | 'rival';
  capturingBy: 'none' | 'player' | 'rival';
  progress: number; // 0..1
  contested: boolean;
  scoreTickAccum: number;
}

interface MonsterEntity {
  id: string;
  type: MonsterArchetype;
  rig: MonsterRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  radius: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  scoreValue: number;
  xpCount: number;
  alive: boolean;
  attackCooldown: number;
  windupTimer: number;
  flashTimer: number;
  burnTimer: number;
  burnDps: number;
  poisonTimer: number;
  poisonDps: number;
  slowTimer: number;
  freezeTimer: number;
  frostStacks: number;
  lastAttackerId: string | null;
  // Tactical minion archetype role & boss reinforcement phases
  minionRole: 'swarmer' | 'caster' | 'charger' | 'boss';
  roleCooldown: number;
  chargeTimer: number;
  chargeDirX: number;
  chargeDirZ: number;
  bossSummonPhase: number;
  // Breakable Phase Boss Shields & Blood Moon Eclipse Boss flags
  phaseShieldHp: number;
  phaseShieldMaxHp: number;
  shieldPhaseTriggered: number;
  isEclipseBoss?: boolean;
  customDisplayName?: string;
}

interface ChestEntity {
  mesh: THREE.Group;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  flashTimer: number;
}

interface DestructiblePropEntity {
  id: string;
  kind: DestructibleKind;
  visual: DestructibleVisual;
  x: number;
  z: number;
  radius: number;
  hp: number;
  maxHp: number;
  flashTimer: number;
  wobbleTimer: number;
  wobbleAngle: number;
}

interface DebrisChunkEntity {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface ProjectileEntity {
  mesh: THREE.Mesh;
  ownerId: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  isCrit: boolean;
  radius: number;
  life: number;
  aoeRadius: number;
  ricochetsLeft: number;
  chainLeft: number;
  applyBurn: number;
  applyPoison: number;
  applySlow: number;
  trailColor: number;
  trailAccum: number;
  hitIds: Set<string>;
  piercing: boolean;
  leaveLavaPool: boolean;
  applyFrostStack: boolean;
  nyxMark: boolean;
  isEnemyBolt?: boolean;
  boomerang?: {
    returning: boolean;
    startX: number;
    startZ: number;
    maxDist: number;
    spinSpeed: number;
  };
}

interface HazardZoneEntity {
  mesh: THREE.Mesh;
  ring: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  ringMat: THREE.MeshBasicMaterial;
  ownerId: string;
  kind: 'lava' | 'blizzard' | 'sandstorm' | 'venom';
  x: number;
  z: number;
  radius: number;
  life: number;
  maxLife: number;
  dps: number;
  tickAccum: number;
}

interface MinionEntity {
  mesh: THREE.Group;
  ownerId: string;
  kind: 'fire' | 'spider' | 'scarab';
  x: number;
  z: number;
  speed: number;
  damage: number;
  life: number;
  maxLife: number;
  bobPhase: number;
  limbs?: THREE.Object3D[];
}

interface ActivePetEntity {
  petId: PetId;
  level: number;
  rig: PetRig;
  x: number;
  z: number;
  facing: number;
  cooldown: number;
  powerMult: number;
}

interface MeteorEntity {
  mesh: THREE.Mesh;
  warningMesh: THREE.Mesh;
  ownerId: string;
  x: number;
  y: number;
  z: number;
  vy: number;
  damage: number;
  radius: number;
}

interface LightningBoltEntity {
  line: THREE.Line;
  life: number;
  maxLife: number;
}

interface FrostSpikeEntity {
  group: THREE.Group;
  life: number;
  maxLife: number;
}

interface SlashArcEntity {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  spinSpeed: number;
}

interface PickupEntity {
  mesh: THREE.Mesh;
  kind: 'xp' | 'gold' | 'heal';
  x: number;
  z: number;
  value: number;
  life: number;
  bobOffset: number;
}

interface ParticleEntity {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  gravity: number;
  rotX?: number;
  rotY?: number;
  rotZ?: number;
  spiralSpeed?: number;
  orbitAngle?: number;
  orbitRadius?: number;
  originX?: number;
  originZ?: number;
}

interface ShockRingEntity {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface FloatingText {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  big: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HUDState) => void;
  onLevelUpDraft: (options: PerkDefinition[]) => void;
  onMatchEnd: (result: MatchResult) => void;
  onPauseRequest: () => void;
  onRelicShopToggle?: () => void;
}

export class CrownHuntEngine {
  private container: HTMLElement;
  private overlayCanvas: HTMLCanvasElement;
  private overlayCtx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private cinematicPass: ShaderPass | null = null;
  private fxaaPass: ShaderPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private contextLost = false;

  private floorTextures!: ArenaFloorTextureSet;
  private stoneSet!: StoneTextureSet;
  private stoneTex!: THREE.CanvasTexture;
  private armorTex!: ArmorTextureSet;
  private particleSpriteTex!: THREE.CanvasTexture;
  private shadowTex!: THREE.CanvasTexture;
  private envRoot: THREE.Group | null = null;
  private envDisposables: Array<{ dispose: () => void }> = [];

  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private studioKeySoftbox: THREE.RectAreaLight | null = null;
  private studioRimSoftbox: THREE.RectAreaLight | null = null;
  private currentShadowHalfExtent = 30;

  private pedestal!: THREE.Group;
  private monoliths: THREE.Group[] = [];
  private healingZones: HealingZoneState[] = [];
  private captureZones: CaptureZoneState[] = [];
  private stealthBushes: StealthBushVisual[] = [];
  private fireflies!: THREE.Points;
  private settings: GameSettings = { ...DEFAULT_SETTINGS };
  private maxParticles = 180;
  private brazierFlames: THREE.Mesh[] = [];
  private lavaMoatMat: THREE.ShaderMaterial | null = null;
  private skyMat: THREE.ShaderMaterial | null = null;
  private volumetricMats: THREE.ShaderMaterial[] = [];
  private gothicLanternMats: THREE.MeshStandardMaterial[] = [];
  private gothicLanternHalos: THREE.MeshBasicMaterial[] = [];
  private groundMistMeshes: THREE.Mesh[] = [];
  private groundMistMat: THREE.MeshBasicMaterial | null = null;
  private stormMesh!: THREE.Mesh;
  private stormMat!: THREE.ShaderMaterial;
  private rangeRingMesh!: THREE.Mesh;
  private rangeRingMat!: THREE.MeshBasicMaterial;
  private targetLockMesh!: THREE.Mesh;
  private targetLockMat!: THREE.ShaderMaterial;
  private telegraphGeo = new THREE.PlaneGeometry(2, 2);

  // In-Match Gothic Relic Shop, Lunar Cycle & Pet Synergy State
  private matchGold = 0;
  private ownedRelicIds: MatchRelicId[] = [];
  private obsidianShieldTimer = 0;
  private lunarPhase: LunarPhase = 'dusk';
  private lunarPhaseTimer = 26;
  private eclipseBossSpawnedThisCycle = false;
  private eclipseBossesKilled = 0;
  private petSynergyBanner: string | null = null;
  private petSynergyBannerTimer = 0;
  private tmpColorA = new THREE.Color();
  private tmpColorB = new THREE.Color();

  // League of Legends MOBA Arena State (Structures, Lane Minions, Turret/Caster Shots)
  private mobaLayout: MobaMapLayout = getMobaMapLayout(37);
  private mobaStructures: MobaStructureEntity[] = [];
  private laneMinions: LaneMinionEntity[] = [];
  private mobaShots: MobaShotEntity[] = [];
  private mobaWaveTimer = 1.8;
  private mobaWaveNumber = 0;
  private mobaCampRespawnTimer = 18;
  private mobaMinionsSlain = 0;
  private mobaCrystalsDestroyed = 0;
  private mobaVictoryOverride: boolean | null = null;
  private mobaMinionIdSeq = 0;

  // Dynamic GPU-only accent lights
  private heroLight: THREE.PointLight | null = null;
  private flashLight: THREE.PointLight | null = null;
  private flashLightIntensity = 0;

  // Showcase state (supports smooth 360° drag rotation & dynamic lobby/selection framing)
  private showcaseRig: CharacterRig | null = null;
  private showcasePetRig: PetRig | null = null;
  private showcaseAngle = 0;
  private showcaseHeroId: HeroId = 'kael';
  private showcaseEnterAnim = 1;
  private showcasePowerTimer = 0;
  private showcasePowerDuration = 0.7;
  private showcasePowerKind: 'none' | 'skill' | 'ultimate' = 'none';
  private showcaseDragActive = false;
  private showcaseDragStartX = 0;
  private showcaseUserYaw = 0;
  private showcaseTargetYaw = 0;
  private showcaseFocusMode: 'lobby' | 'selection' = 'lobby';
  private showcaseLookOffsetX = 0;
  private showcaseEchoPreviewTimer = 0;
  private showcaseEchoMeshes: THREE.Group[] = [];

  // Unprecedented Chrono-Resonance, Perfect Time-Parry & Spectral Echo Combat Engine
  private timeDilationTimer = 0;
  private combatCallout: string | null = null;
  private combatCalloutTimer = 0;
  private perfectParries = 0;
  private stanceBreaks = 0;
  private maxCombo = 0;
  private resonanceNotified = false;
  private spectralEchoes: Array<{
    mesh: THREE.Group;
    side: -1 | 1;
    swingTimer: number;
    x: number;
    z: number;
  }> = [];
  private echoTetherLines: THREE.Line[] = [];

  // Game mode / loop state
  private phase: 'title' | 'playing' | 'paused' | 'levelup' | 'gameover' = 'title';
  private activeMode: GameModeId = 'hunt';
  private activeArenaId: ArenaId = 'sanctuary';
  private arenaRadius = 37;
  private matchTimeRemaining = 90;
  private matchElapsed = 0;
  private stormRadius = 41;
  private hitstopTimer = 0;
  private cameraShake = 0;
  private fovKick = 0;
  private chromaticPulse = 0;
  private hudSyncTimer = 0;
  private announcement: string | null = null;
  private announcementTimer = 0;

  // Hunt Royale 5-Round & Dungeon 5-Floor Mode state
  private currentRound = 1;
  private totalRounds = 5;
  private roundEnemiesTotal = 0;
  private roundEnemiesKilled = 0;
  private roundEnemiesToSpawn: MonsterArchetype[] = [];
  private roundSpawnAccum = 0;
  private roundTitle = '';
  private roundBreakTimer = 0;
  private roundsCleared = 0;

  // Gear & Power Stones, Dynamic Events, Boss Telegraphs & Telemetry
  private playerGearBonuses: ReturnType<typeof computeGearAndStoneBonuses> = {
    flatHp: 0,
    dmgMult: 1,
    critChance: 0,
    critDmgBonus: 0,
    moveSpeedMult: 1,
    attackSpeedMult: 1,
    lifesteal: 0,
    fireBurnPower: 0,
    poisonPower: 0,
    tentacleChance: 0,
    stormChainPower: 0,
  };
  private activeEventBanner: string | null = null;
  private activeEventBannerTimer = 0;
  private dynamicEventTimer = 14;
  private chestsOpened = 0;
  private stoneShardsEarned = 0;
  private bossesKilled = 0;
  private dungeonBossSlamTimer = 3.2;
  private currentMusicMode: 'silent' | 'menu' | 'battle' | 'boss' = 'menu';

  // Input state (Keyboard + Mobile Joystick + PC Mouse 3D Raycast)
  private heldKeys = new Set<string>();
  private virtualMoveX = 0;
  private virtualMoveZ = 0;
  private mouseHolding = false;
  private mouseTargetX: number | null = null;
  private mouseTargetZ: number | null = null;
  private mouseClientX = 0;
  private mouseClientY = 0;
  private mouseMarkerMesh!: THREE.Mesh;
  private mouseMarkerMat!: THREE.MeshBasicMaterial;

  // Entities
  private hunters: HunterEntity[] = [];
  private activePet: ActivePetEntity | null = null;
  private monsters: MonsterEntity[] = [];
  private chests: ChestEntity[] = [];
  private destructibles: DestructiblePropEntity[] = [];
  private debrisChunks: DebrisChunkEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private meteors: MeteorEntity[] = [];
  private lightningBolts: LightningBoltEntity[] = [];
  private frostSpikes: FrostSpikeEntity[] = [];
  private slashArcs: SlashArcEntity[] = [];
  private pickups: PickupEntity[] = [];
  private particles: ParticleEntity[] = [];
  private shockRings: ShockRingEntity[] = [];
  private telegraphs: TelegraphZoneEntity[] = [];
  private hazardZones: HazardZoneEntity[] = [];
  private minions: MinionEntity[] = [];
  private floatingTexts: FloatingText[] = [];

  private monsterSpawnTimer = 0;
  private chestSpawnTimer = 5;
  private propRespawnTimer = 14;
  private volcanoGeyserTimer = 4.5;
  private swampSporeTimer = 5.5;
  private lockedTargetInfo: { name: string; hpRatio: number } | null = null;
  private spawnedMiniBossLevels = new Set<number>();
  private bossSpawned = false;
  private inThornsReflect = false;
  private nextEntityId = 1;
  private saveSnapshot!: SaveData;

  // Shared Geometries & Materials
  private sharedGeos: THREE.BufferGeometry[] = [];
  private sharedMats: THREE.Material[] = [];
  private sharedGeosSet = new Set<THREE.BufferGeometry>();
  private sharedMatsSet = new Set<THREE.Material>();
  private particleMats = new Map<number, THREE.MeshBasicMaterial>();
  private frostIceMat = new THREE.MeshPhysicalMaterial({
    color: 0x93d5eb,
    emissive: 0x0891b2,
    emissiveIntensity: 0.68,
    roughness: 0.26,
    metalness: 0.1,
    clearcoat: 0.35,
    transparent: true,
    opacity: 0.86,
  });

  private arrowGeo = new THREE.ConeGeometry(0.12, 0.78, 5);
  private orbGeo = new THREE.SphereGeometry(0.26, 12, 10);
  private daggerGeo = new THREE.OctahedronGeometry(0.22, 0);
  private axeProjGeo = new THREE.TorusGeometry(0.36, 0.1, 6, 10);
  private hazardGeo = new THREE.CircleGeometry(1, 26);
  private minionBodyGeo = new THREE.OctahedronGeometry(0.36, 1);
  private minionFlameGeo = new THREE.ConeGeometry(0.26, 0.62, 6);
  private gemGeo = new THREE.OctahedronGeometry(0.24, 0);
  private particleGeo = new THREE.DodecahedronGeometry(0.16, 0);
  private critShardGeo = new THREE.OctahedronGeometry(0.18, 0);
  private ultRibbonGeo = new THREE.ConeGeometry(0.14, 0.72, 4);
  private sparkGeo = new THREE.BoxGeometry(0.08, 0.42, 0.08);
  private shockGeo = new THREE.RingGeometry(0.68, 1.0, 32);
  private meteorGeo = new THREE.DodecahedronGeometry(0.65, 1);
  private spikeGeo = new THREE.ConeGeometry(0.24, 1.65, 5);
  private slashGeo = new THREE.RingGeometry(1.1, 2.35, 20, 1, -Math.PI * 0.45, Math.PI * 0.9);
  private debrisRockGeo = new THREE.DodecahedronGeometry(0.32, 0);
  private debrisLogGeo = new THREE.BoxGeometry(0.24, 0.56, 0.24);

  constructor(
    container: HTMLElement,
    overlayCanvas: HTMLCanvasElement,
    initialSave: SaveData,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.overlayCanvas = overlayCanvas;
    this.overlayCtx = overlayCanvas.getContext('2d')!;
    this.saveSnapshot = initialSave;
    this.callbacks = callbacks;

    // 1. Software WebGL detection
    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;

    // 2. Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.8;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    // 3. Scene & Camera
    this.scene = new THREE.Scene();
    const bgHex = 0x0d1724;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, 0.013);

    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.5, 180);
    this.camera.position.set(0, 3.6, 6.8);
    this.camera.lookAt(0, 1.3, 0);

    // 4. Calibrated Studio Environment Reflection (subtle specular depth without washing out colors)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.22;
    pmrem.dispose();

    // 5. AAA GPU Post-Processing Stack (RenderPass -> Selective HDR Bloom -> OutputPass -> Cinematic Grade -> FXAA)
    if (!this.isSoftwareGl) {
      const pr = this.renderer.getPixelRatio();
      this.composer = new EffectComposer(this.renderer);
      this.composer.setPixelRatio(pr);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        0.14, // restrained filmic glow — zero blow-out on characters or terrain
        0.28, // tight optical halo radius
        1.28, // threshold: strictly bright HDR spells & explosions
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
      this.cinematicPass = new ShaderPass(createCinematicPostShader());
      this.composer.addPass(this.cinematicPass);
      this.fxaaPass = new ShaderPass(FXAAShader);
      this.fxaaPass.uniforms['resolution'].value.set(1 / (w * pr), 1 / (h * pr));
      this.composer.addPass(this.fxaaPass);
    }

    // 6. Sculpted 3-Point Warm/Cool Lighting Rig + Dynamic Accent & Title Studio Softbox Lights
    this.hemiLight = new THREE.HemisphereLight(0x6e8fb2, 0x161f2f, 0.34);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffdfb0, 0.96);
    this.keyLight.position.set(20, 34, 18);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    const d = 22;
    this.currentShadowHalfExtent = d;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 4;
    this.keyLight.shadow.camera.far = 85;
    this.keyLight.shadow.bias = -0.00045;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x5fd4e8, 0.56);
    this.rimLight.position.set(-18, 16, -18);
    this.scene.add(this.rimLight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      this.studioKeySoftbox = new THREE.RectAreaLight(0xffe9cc, 0.84, 4.6, 3.6);
      this.studioKeySoftbox.position.set(2.9, 3.6, 3.4);
      this.studioKeySoftbox.lookAt(0, 1.46, 0);
      this.scene.add(this.studioKeySoftbox);

      this.studioRimSoftbox = new THREE.RectAreaLight(0x56cfe1, 1.05, 4.6, 3.6);
      this.studioRimSoftbox.position.set(-3.1, 3.2, -2.5);
      this.studioRimSoftbox.lookAt(0, 1.46, 0);
      this.scene.add(this.studioRimSoftbox);

      this.heroLight = new THREE.PointLight(0xfbbf24, 0.42, 7.8, 2);
      this.heroLight.position.set(0, 2.45, 1.65);
      this.scene.add(this.heroLight);

      this.flashLight = new THREE.PointLight(0xf97316, 0, 16, 2);
      this.flashLight.position.set(0, 3.0, 0);
      this.scene.add(this.flashLight);
    }

    // 7. Procedural AAA PBR Texture Sets & Biome Arena Environment
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.stoneSet = createStoneTextureSet(maxAniso);
    this.stoneTex = this.stoneSet.map;
    this.armorTex = createArmorMetalTextures(maxAniso);
    this.particleSpriteTex = createSoftGlowParticleTexture();
    this.shadowTex = createContactShadowTexture();
    this.activeArenaId = initialSave.selectedArenaId || 'sanctuary';
    this.applyArenaEnvironment(this.activeArenaId);

    // Custom GLSL Storm Barrier Wall
    const stormGeo = new THREE.CylinderGeometry(1, 1, 7.0, 64, 1, true);
    this.stormMat = createStormBarrierMaterial();
    this.stormMesh = new THREE.Mesh(stormGeo, this.stormMat);
    this.stormMesh.position.y = 3.5;
    this.stormMesh.visible = false;
    this.scene.add(this.stormMesh);

    // Player Attack Range Ring (Hunt Royale Focus Stance indicator)
    const rangeGeo = new THREE.RingGeometry(0.955, 1.0, 64);
    this.rangeRingMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.rangeRingMesh = new THREE.Mesh(rangeGeo, this.rangeRingMat);
    this.rangeRingMesh.rotation.x = -Math.PI / 2;
    this.rangeRingMesh.position.y = 0.045;
    this.rangeRingMesh.visible = false;
    this.scene.add(this.rangeRingMesh);

    // Hunt Royale Rotating Target-Lock Reticle under locked enemy
    const lockGeo = new THREE.PlaneGeometry(2.3, 2.3);
    this.targetLockMat = createTargetLockMaterial();
    this.targetLockMesh = new THREE.Mesh(lockGeo, this.targetLockMat);
    this.targetLockMesh.rotation.x = -Math.PI / 2;
    this.targetLockMesh.position.y = 0.065;
    this.targetLockMesh.visible = false;
    this.scene.add(this.targetLockMesh);

    // PC Mouse Click/Hold Ground Movement Waypoint Marker
    const mouseMarkerGeo = new THREE.RingGeometry(0.42, 0.62, 24);
    this.mouseMarkerMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.mouseMarkerMesh = new THREE.Mesh(mouseMarkerGeo, this.mouseMarkerMat);
    this.mouseMarkerMesh.rotation.x = -Math.PI / 2;
    this.mouseMarkerMesh.position.y = 0.06;
    this.mouseMarkerMesh.visible = false;
    this.scene.add(this.mouseMarkerMesh);

    this.sharedGeos.push(
      stormGeo,
      rangeGeo,
      lockGeo,
      mouseMarkerGeo,
      this.telegraphGeo,
      this.arrowGeo,
      this.orbGeo,
      this.daggerGeo,
      this.axeProjGeo,
      this.hazardGeo,
      this.minionBodyGeo,
      this.minionFlameGeo,
      this.gemGeo,
      this.particleGeo,
      this.critShardGeo,
      this.ultRibbonGeo,
      this.sparkGeo,
      this.shockGeo,
      this.meteorGeo,
      this.spikeGeo,
      this.slashGeo,
      this.debrisRockGeo,
      this.debrisLogGeo,
    );
    this.sharedMats.push(
      this.stormMat,
      this.rangeRingMat,
      this.targetLockMat,
      this.mouseMarkerMat,
      this.frostIceMat,
    );
    for (const g of this.sharedGeos) this.sharedGeosSet.add(g);
    for (const m of this.sharedMats) this.sharedMatsSet.add(m);

    // 8. Showcase hero & persisted user settings
    this.updateShowcaseHero(initialSave);
    this.applySettings(initialSave.settings ?? DEFAULT_SETTINGS);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.handleResize();

    this.clock.start();
    this.tick();
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    const dom = this.renderer.domElement;
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);
    dom.addEventListener('contextmenu', this.handleContextMenu);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = () => {
    this.contextLost = false;
    this.handleResize();
  };

  private clearMouseMoveTarget() {
    this.mouseHolding = false;
    this.mouseTargetX = null;
    this.mouseTargetZ = null;
    if (this.mouseMarkerMesh) this.mouseMarkerMesh.visible = false;
  }

  private raycastGroundFromClient(clientX: number, clientY: number): boolean {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    _mouseNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    _raycaster.setFromCamera(_mouseNdc, this.camera);
    if (_raycaster.ray.intersectPlane(_groundPlane, _mouseHit)) {
      const dist = Math.hypot(_mouseHit.x, _mouseHit.z);
      const maxR = this.arenaRadius - 0.8;
      if (dist > maxR) {
        this.mouseTargetX = (_mouseHit.x / dist) * maxR;
        this.mouseTargetZ = (_mouseHit.z / dist) * maxR;
      } else {
        this.mouseTargetX = _mouseHit.x;
        this.mouseTargetZ = _mouseHit.z;
      }
      return true;
    }
    return false;
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (this.phase === 'title') {
      if (e.button === 0) {
        this.showcaseDragActive = true;
        this.showcaseDragStartX = e.clientX;
      }
      return;
    }
    if (this.phase !== 'playing') return;
    // Ignore touch events here so mobile uses the floating virtual joystick cleanly
    if (e.pointerType === 'touch') return;
    if (e.button === 1) {
      e.preventDefault();
      this.triggerSkill();
      return;
    }
    if (e.button !== 0) return;

    this.mouseClientX = e.clientX;
    this.mouseClientY = e.clientY;
    this.mouseHolding = true;
    if (this.raycastGroundFromClient(e.clientX, e.clientY) && this.mouseTargetX !== null && this.mouseTargetZ !== null) {
      this.mouseMarkerMesh.position.set(this.mouseTargetX, 0.06, this.mouseTargetZ);
      this.mouseMarkerMesh.visible = true;
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.phase === 'title' && this.showcaseDragActive) {
      const dx = e.clientX - this.showcaseDragStartX;
      this.showcaseDragStartX = e.clientX;
      this.showcaseTargetYaw += dx * 0.012;
      return;
    }
    if (this.phase !== 'playing' || !this.mouseHolding || e.pointerType === 'touch') return;
    this.mouseClientX = e.clientX;
    this.mouseClientY = e.clientY;
    this.raycastGroundFromClient(e.clientX, e.clientY);
  };

  private handlePointerUp = (e: PointerEvent) => {
    this.showcaseDragActive = false;
    if (e.pointerType === 'touch') return;
    if (e.button === 0 || !e.buttons) {
      this.mouseHolding = false;
    }
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    if (this.phase === 'playing') {
      this.triggerUltimate();
    }
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const pr = this.renderer.getPixelRatio();
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
    if (this.fxaaPass) {
      this.fxaaPass.uniforms['resolution'].value.set(1 / Math.max(1, w * pr), 1 / Math.max(1, h * pr));
    }
    this.overlayCanvas.width = w;
    this.overlayCanvas.height = h;
  };

  private handleBlur = () => {
    this.heldKeys.clear();
    this.virtualMoveX = 0;
    this.virtualMoveZ = 0;
    this.clearMouseMoveTarget();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    this.heldKeys.add(e.code);

    if (
      e.code === 'KeyW' ||
      e.code === 'KeyA' ||
      e.code === 'KeyS' ||
      e.code === 'KeyD' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      this.clearMouseMoveTarget();
    }

    if (this.phase === 'playing') {
      if (e.code === 'Space') {
        e.preventDefault();
        this.triggerDash();
      } else if (e.code === 'KeyR' || e.code === 'KeyF') {
        e.preventDefault();
        this.triggerSkill();
      } else if (e.code === 'KeyE' || e.code === 'KeyQ' || e.code === 'ShiftLeft') {
        e.preventDefault();
        this.triggerUltimate();
      } else if (e.code === 'KeyC' || e.code === 'KeyX') {
        e.preventDefault();
        this.triggerTimeRift();
      } else if (e.code === 'KeyB') {
        e.preventDefault();
        this.callbacks.onRelicShopToggle?.();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        this.callbacks.onPauseRequest();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  public setVirtualJoystick(nx: number, nz: number) {
    this.virtualMoveX = nx;
    this.virtualMoveZ = nz;
    if (Math.hypot(nx, nz) > 0.05) {
      this.clearMouseMoveTarget();
    }
  }

  public updateShowcaseHero(save: SaveData) {
    this.saveSnapshot = save;
    const heroId = save.selectedHeroId;
    const prog = save.heroes[heroId];
    this.previewShowcaseHero(
      heroId,
      prog.equippedSkinId,
      prog.equippedAuraId,
      Boolean(prog.awakened),
    );
    this.previewShowcasePet(
      save.selectedPetId,
      save.selectedPetId ? save.pets[save.selectedPetId]?.level ?? 1 : 1,
    );
  }

  public previewShowcaseHero(
    heroId: HeroId,
    skinId: string,
    auraId: string,
    awakened?: boolean,
  ) {
    if (this.showcaseRig) {
      this.scene.remove(this.showcaseRig.root);
      this.disposeObjectTree(this.showcaseRig.root);
      this.showcaseRig = null;
    }
    this.showcaseHeroId = heroId;
    this.showcaseEnterAnim = 0;
    this.showcasePowerTimer = 0;
    this.showcasePowerKind = 'none';
    const isAwakened = awakened ?? Boolean(this.saveSnapshot.heroes[heroId]?.awakened);
    this.showcaseRig = buildHeroModel(
      heroId,
      skinId,
      auraId,
      this.shadowTex,
      this.armorTex,
      isAwakened,
    );
    this.showcaseRig.root.position.set(0, 0.24, 0);
    this.showcaseRig.root.scale.setScalar(0.68);
    this.showcaseRig.root.visible = this.phase === 'title';
    this.scene.add(this.showcaseRig.root);

    const def = getHeroDef(heroId);
    if (this.heroLight) {
      this.heroLight.color.set(def.accentHex);
    }
    if (this.phase === 'title') {
      const accentHex = new THREE.Color(def.accentHex).getHex();
      this.spawnShockRing(0, 0, 2.25, accentHex);
      this.spawnParticles(0, 0.5, 0, accentHex, 12, -2.5, 3.2);
      this.triggerFlashLight(0, 0, accentHex, 3.4);
    }
  }

  public previewShowcasePet(petId: PetId | null, level?: number) {
    if (this.showcasePetRig) {
      this.scene.remove(this.showcasePetRig.root);
      this.disposeObjectTree(this.showcasePetRig.root);
      this.showcasePetRig = null;
    }
    if (!petId) return;
    const resolvedLevel = level ?? this.saveSnapshot?.pets?.[petId]?.level ?? 1;
    this.showcasePetRig = buildPetModel(petId, this.shadowTex, this.armorTex, this.stoneSet, resolvedLevel);
    this.showcasePetRig.root.position.set(-1.38, 0.26, 0.52);
    this.showcasePetRig.root.rotation.y = 0.42;
    this.showcasePetRig.root.visible = this.phase === 'title';
    this.scene.add(this.showcasePetRig.root);
  }

  /** Smoothly adjusts showcase framing between clean center Lobby and left-stage Selection Menu */
  public setShowcaseFocus(mode: 'lobby' | 'selection') {
    this.showcaseFocusMode = mode;
  }

  /** Plays a live 3D visual demonstration of Chrono-Resonance Ruptură de Timp on the title pedestal */
  public previewHeroResonance(heroId: HeroId) {
    if (this.phase !== 'title') return;
    const def = getHeroDef(heroId);
    const col = new THREE.Color(def.accentHex).getHex();
    this.showcaseHeroId = heroId;
    this.showcasePowerKind = 'ultimate';
    this.showcasePowerDuration = 1.25;
    this.showcasePowerTimer = 1.25;
    this.showcaseEchoPreviewTimer = 2.6;

    this.clearShowcaseEchoes();
    for (const side of [-1, 1] as const) {
      const echo = buildSpectralEchoModel(heroId, def.accentHex);
      echo.position.set(side * 1.45, 0.22, -0.35);
      echo.rotation.y = -side * 0.25;
      this.scene.add(echo);
      this.showcaseEchoMeshes.push(echo);
    }

    soundSynth.playTimeRiftStart();
    this.spawnShockRing(0, 0, 3.6, 0x38bdf8);
    this.spawnShockRing(0, 0, 2.5, col);
    this.spawnParticles(0, 1.2, 0, col, 24, -2.5, 4.2);
    this.spawnParticles(0, 1.1, 0, 0x38bdf8, 18, -2.0, 3.6);
    this.triggerFlashLight(0, 0, 0x38bdf8, 4.8);
  }

  private clearShowcaseEchoes() {
    for (const m of this.showcaseEchoMeshes) {
      this.scene.remove(m);
      this.disposeObjectTree(m);
    }
    this.showcaseEchoMeshes = [];
  }

  /** Plays a live 3D visual demonstration of a Hero's specific Skill [R] or Ultimate [E] on the title pedestal */
  public previewHeroPower(heroId: HeroId, kind: 'skill' | 'ultimate') {
    if (this.phase !== 'title') return;
    const def = getHeroDef(heroId);
    const col = new THREE.Color(def.accentHex).getHex();
    const isUlt = kind === 'ultimate';
    const radius = isUlt ? 3.8 : 2.5;

    // Trigger real hero-specific 3D pose animation on pedestal rig
    this.showcaseHeroId = heroId;
    this.showcasePowerKind = kind;
    this.showcasePowerDuration = isUlt ? 1.05 : 0.65;
    this.showcasePowerTimer = this.showcasePowerDuration;

    if (isUlt) {
      soundSynth.playUltimate();
      this.spawnCritParticles(0, 1.35, 0, col);
      this.spawnShockRing(0, 0, radius * 1.25, 0xffffff);
    } else {
      soundSynth.playAttack(def.attackStyle);
    }

    this.spawnShockRing(0, 0, radius, col);
    this.triggerFlashLight(0, 0, col, isUlt ? 5.6 : 3.5);

    if (heroId === 'kael') {
      // Emerald arrow barrage raining from sky
      for (let i = 0; i < (isUlt ? 8 : 4); i++) {
        const a = (i / (isUlt ? 8 : 4)) * Math.PI * 2;
        const r = 1.6 + (i % 2) * 0.8;
        this.spawnParticles(Math.cos(a) * r, 3.6, Math.sin(a) * r, 0x4ade80, 5, 22, -5.2);
      }
    } else if (heroId === 'bram') {
      // Dual blazing spinning axe cleave arcs
      this.spawnSlashArc(0, 0, 0.2, 0xf97316, isUlt ? 2.4 : 1.7);
      this.spawnSlashArc(0, 0, Math.PI + 0.2, 0xfef08a, isUlt ? 2.2 : 1.5);
      this.spawnParticles(0, 1.0, 0, 0xf97316, isUlt ? 34 : 18, 4.5, 4.4);
    } else if (heroId === 'lyra') {
      // Rising Phoenix fire pillar + ember rain
      this.spawnParticles(0, 0.5, 0, 0xfb7185, isUlt ? 36 : 20, -4.5, 6.2);
      this.spawnParticles(0, 1.4, 0, 0xfbbf24, isUlt ? 20 : 12, -2.5, 4.8);
    } else if (heroId === 'nyx') {
      // Violet twin-dagger shadow cross-slashes
      this.spawnSlashArc(0, 0, 0.6, 0xc084fc, isUlt ? 2.1 : 1.4);
      this.spawnSlashArc(0, 0, -0.6, 0xe879f9, isUlt ? 2.1 : 1.4);
      this.spawnParticles(0, 1.1, 0, 0xa855f7, isUlt ? 30 : 18, -1.0, 3.6);
    } else if (heroId === 'thorne') {
      // Hexagonal Tesla cage arcing from gauntlets
      for (let i = 0; i < (isUlt ? 6 : 3); i++) {
        const a = (i / (isUlt ? 6 : 3)) * Math.PI * 2;
        const a2 = ((i + 1) / (isUlt ? 6 : 3)) * Math.PI * 2;
        this.spawnLightningBolt(Math.cos(a) * 1.9, 1.2, Math.sin(a) * 1.9, Math.cos(a2) * 1.9, 1.2, Math.sin(a2) * 1.9, 0x38bdf8);
      }
      this.spawnParticles(0, 1.2, 0, 0x7dd3fc, isUlt ? 26 : 14, 1.2, 3.5);
    } else if (heroId === 'sylva') {
      // Crystalline glacial ice-spike crown
      this.spawnShockRing(0, 0, radius * 0.6, 0xe0f2fe);
      for (let i = 0; i < (isUlt ? 8 : 5); i++) {
        const a = (i / (isUlt ? 8 : 5)) * Math.PI * 2;
        this.spawnParticles(Math.cos(a) * 1.75, 0.4, Math.sin(a) * 1.75, 0x38bdf8, 5, -3.5, 5.0);
      }
    } else if (heroId === 'drako') {
      // Draconic inferno wing blast + crimson shockwaves
      this.spawnSlashArc(0, 0, 0, 0xef4444, isUlt ? 2.5 : 1.8);
      this.spawnShockRing(0, 0, radius * 0.72, 0xf97316);
      this.spawnParticles(0, 1.3, 0, 0xf97316, isUlt ? 36 : 20, 6.0, 5.5);
    } else if (heroId === 'zephyr') {
      // Zeus sky-thunderbolt columns
      for (let i = 0; i < (isUlt ? 6 : 3); i++) {
        const a = (i / (isUlt ? 6 : 3)) * Math.PI * 2;
        const tx = Math.cos(a) * 1.9;
        const tz = Math.sin(a) * 1.9;
        this.spawnLightningBolt(tx, 7.6, tz, tx, 0.35, tz, 0x818cf8);
      }
      this.spawnParticles(0, 1.5, 0, 0xc7d2fe, isUlt ? 28 : 16, -1.5, 4.4);
    } else if (heroId === 'vespera') {
      // Venomous spider-queen ritual dome
      this.spawnShockRing(0, 0, radius * 0.65, 0xc084fc);
      this.spawnParticles(0, 0.5, 0, 0x10b981, isUlt ? 34 : 20, -2.6, 3.8);
    } else if (heroId === 'valen') {
      // Golden solar cathedral sky-pillar + radiant hammer arc
      this.spawnLightningBolt(0, 8.5, 0, 0, 0.3, 0, 0xfde047);
      this.spawnSlashArc(0, 0, 0, 0xfde047, isUlt ? 2.2 : 1.6);
      this.spawnParticles(0, 1.1, 0, 0xfef08a, isUlt ? 32 : 18, -3.0, 5.2);
    } else if (heroId === 'kurogane') {
      // Crimson Iaido Ronin cross-slashes + sakura petal whirlwind
      for (let k = 0; k < (isUlt ? 4 : 2); k++) {
        this.spawnSlashArc(0, 0, (k * Math.PI) / 2, k % 2 === 0 ? 0xf43f5e : 0xfda4af, isUlt ? 2.4 : 1.75);
      }
      this.spawnShockRing(0, 0, radius * 0.7, 0xf43f5e);
      this.spawnParticles(0, 1.1, 0, 0xfda4af, isUlt ? 34 : 20, -1.8, 4.8);
    } else if (heroId === 'aurelia') {
      // Seraphim Archangel heavenly golden sky-beams + winged halo burst
      for (let i = 0; i < (isUlt ? 5 : 2); i++) {
        const a = (i / (isUlt ? 5 : 2)) * Math.PI * 2;
        this.spawnLightningBolt(Math.cos(a) * 1.4, 9.2, Math.sin(a) * 1.4, Math.cos(a) * 1.4, 0.25, Math.sin(a) * 1.4, 0xfde047);
      }
      this.spawnShockRing(0, 0, radius * 0.78, 0xfef08a);
      this.spawnParticles(0, 1.4, 0, 0xfde047, isUlt ? 36 : 22, -2.6, 5.2);
    } else if (heroId === 'mordekai') {
      // Abyssal Lord void-scythe cleave + violet soul-rift vortex
      this.spawnSlashArc(0, 0, 0, 0xc084fc, isUlt ? 2.6 : 1.85);
      this.spawnShockRing(0, 0, radius * 0.75, 0x9333ea);
      this.spawnParticles(0, 0.9, 0, 0xc084fc, isUlt ? 34 : 20, -2.2, 4.4);
    } else if (heroId === 'ignis') {
      // Forge Titan volcanic magma barrage + incandescent slag shockwave
      this.spawnShockRing(0, 0, radius * 0.82, 0xff6b2b);
      this.spawnShockRing(0, 0, radius * 0.48, 0xfef08a);
      this.spawnParticles(0, 1.2, 0, 0xff6b2b, isUlt ? 38 : 22, 10.5, 6.0);
    } else if (heroId === 'celestia') {
      // Astral Empress cosmic supernova ring + twin star-comet columns
      this.spawnShockRing(0, 0, radius * 0.84, 0x818cf8);
      this.spawnShockRing(0, 0, radius * 0.5, 0xfde047);
      this.spawnLightningBolt(0, 9.0, 0, 0, 0.3, 0, 0xa5b4fc);
      this.spawnParticles(0, 1.3, 0, 0x818cf8, isUlt ? 36 : 22, -2.4, 5.0);
    } else {
      // Anubis golden sandstorm & turquoise obelisk curse
      this.spawnShockRing(0, 0, radius * 0.7, 0x06b6d4);
      this.spawnLightningBolt(0, 7.4, 0, 0, 0.3, 0, 0xf59e0b);
      this.spawnParticles(0, 0.9, 0, 0xf59e0b, isUlt ? 34 : 20, -1.8, 4.4);
    }
  }

  /** Plays a live 3D visual demonstration of a Pet's active combat power on the title pedestal */
  public previewPetPower(petId: PetId) {
    if (this.phase !== 'title') return;
    const def = getPetDef(petId);
    const px = -1.38;
    const pz = 0.52;
    soundSynth.playLevelUp();
    this.spawnShockRing(px, pz, 2.3, def.accentColor);
    this.triggerFlashLight(px, pz, def.accentColor, 3.6);
    if (petId === 'pet_falcon') {
      this.spawnLightningBolt(px, 5.8, pz, px, 0.6, pz, def.accentColor);
      this.spawnLightningBolt(px, 1.1, pz, 0.2, 1.2, 0.2, def.accentColor);
    } else if (petId === 'pet_wolf') {
      this.spawnSlashArc(px, pz, 0.4, def.accentColor, 1.35);
    }
    this.spawnParticles(px, 1.15, pz, def.accentColor, 20, 0.8, 3.4);
  }

  public applySettings(next: GameSettings) {
    this.settings = { ...DEFAULT_SETTINGS, ...next };
    soundSynth.setVolume(this.settings.sfxVolume);

    if (!this.isSoftwareGl) {
      const q = this.settings.graphicsQuality;
      const maxDpr = q === 'low' ? 1 : q === 'medium' ? 1.35 : q === 'high' ? 1.75 : 2;
      const nextPr = Math.min(window.devicePixelRatio || 1, maxDpr);
      this.renderer.setPixelRatio(nextPr);
      const shadowsOn = q !== 'low';
      this.renderer.shadowMap.enabled = shadowsOn;
      if (this.keyLight) this.keyLight.castShadow = shadowsOn;
      if (this.bloomPass) {
        this.bloomPass.enabled = q !== 'low';
        this.bloomPass.strength = q === 'ultra' ? 0.18 : q === 'high' ? 0.14 : 0.09;
      }
      if (this.cinematicPass) {
        this.cinematicPass.enabled = q !== 'low';
      }
      if (this.fxaaPass) {
        this.fxaaPass.enabled = q === 'high' || q === 'ultra';
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        this.fxaaPass.uniforms['resolution'].value.set(
          1 / Math.max(1, w * nextPr),
          1 / Math.max(1, h * nextPr),
        );
      }
      if (this.composer) {
        this.composer.setPixelRatio(nextPr);
      }
      this.maxParticles = q === 'low' ? 70 : q === 'medium' ? 130 : q === 'high' ? 200 : 280;
    } else {
      this.maxParticles = 60;
    }

    if (this.rangeRingMesh) {
      this.rangeRingMesh.visible = this.phase === 'playing' && this.settings.showRangeRing;
    }
  }

  public setArena(arenaId: ArenaId) {
    if (this.activeArenaId === arenaId && this.envRoot) return;
    this.activeArenaId = arenaId;
    this.applyArenaEnvironment(arenaId);
  }

  private applyArenaEnvironment(arenaId: ArenaId) {
    // Cleanly dispose previous biome arena geometry, materials, and floor PBR maps
    if (this.envRoot) {
      this.scene.remove(this.envRoot);
      this.envRoot = null;
    }
    for (const d of this.envDisposables) d.dispose();
    this.envDisposables = [];

    if (this.floorTextures) {
      this.floorTextures.map.dispose();
      this.floorTextures.normalMap.dispose();
      this.floorTextures.roughnessMap.dispose();
    }

    const arenaDef = getArenaDef(arenaId);
    this.arenaRadius = arenaDef.arenaRadius;
    this.scene.background = new THREE.Color(arenaDef.fogHex);
    this.scene.fog = new THREE.FogExp2(arenaDef.fogHex, 0.012);
    this.hemiLight.color.setHex(arenaDef.hemiSkyHex);
    this.hemiLight.groundColor.setHex(arenaDef.hemiGroundHex);
    this.hemiLight.intensity = arenaDef.hemiIntensity;
    this.keyLight.color.setHex(arenaDef.keyLightHex);
    this.keyLight.intensity = arenaDef.keyLightIntensity;
    this.rimLight.color.setHex(arenaDef.rimLightHex);
    this.rimLight.intensity = arenaDef.rimLightIntensity;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.floorTextures = createArenaFloorTextures(maxAniso, arenaId, this.arenaRadius);

    const env = buildArenaEnvironment(
      this.scene,
      this.arenaRadius,
      arenaId,
      this.floorTextures,
      this.stoneTex,
      this.shadowTex,
      this.isSoftwareGl,
      this.stoneSet,
      this.particleSpriteTex,
      this.armorTex,
    );
    this.envRoot = env.envRoot;
    this.pedestal = env.pedestal;
    this.monoliths = env.monoliths;
    this.stealthBushes = env.stealthBushes;
    this.fireflies = env.fireflies;
    this.brazierFlames = env.brazierFlames;
    this.lavaMoatMat = env.lavaMoatMat;
    this.skyMat = env.skyMat;
    this.volumetricMats = env.volumetricMats;
    this.gothicLanternMats = env.gothicLanternMats;
    this.gothicLanternHalos = env.gothicLanternHalos;
    this.groundMistMeshes = env.groundMistMeshes;
    this.groundMistMat = env.groundMistMat;
    this.envDisposables = env.disposables;
    this.healingZones = env.healingZones.map((visual) => ({
      visual,
      charge: 1.0,
      recharging: false,
      particleTimer: 0,
    }));
    this.captureZones = env.captureZones.map((visual) => ({
      visual,
      owner: 'neutral',
      capturingBy: 'none',
      progress: 0,
      contested: false,
      scoreTickAccum: 0,
    }));
  }

  public setPhase(phase: 'title' | 'playing' | 'paused' | 'levelup' | 'gameover') {
    this.phase = phase;
    if (this.studioKeySoftbox) this.studioKeySoftbox.visible = phase === 'title';
    if (this.studioRimSoftbox) this.studioRimSoftbox.visible = phase === 'title';
    if (phase !== 'playing') {
      this.clearMouseMoveTarget();
    }
    if (phase === 'title') {
      this.clearMatchEntities();
      this.stormMesh.visible = false;
      this.rangeRingMesh.visible = false;
      this.targetLockMesh.visible = false;
      this.lockedTargetInfo = null;
      this.fovKick = 0;
      this.chromaticPulse = 0;
      this.updateShowcaseHero(this.saveSnapshot);
      this.setMusicMode('menu');
      this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
    } else {
      if (this.showcaseRig) this.showcaseRig.root.visible = false;
      if (this.showcasePetRig) this.showcasePetRig.root.visible = false;
    }
  }

  private setMusicMode(mode: 'silent' | 'menu' | 'battle' | 'boss') {
    if (this.currentMusicMode === mode) return;
    this.currentMusicMode = mode;
    soundSynth.setMusicMode(mode);
  }

  public startMatch(save: SaveData, modeId: GameModeId, arenaId?: ArenaId) {
    this.clearMouseMoveTarget();
    this.swampSporeTimer = 5.5;
    this.saveSnapshot = save;
    this.activeMode = modeId;
    const targetArena = arenaId ?? save.selectedArenaId ?? 'sanctuary';
    this.setArena(targetArena);

    this.clearMatchEntities();
    if (this.showcaseRig) this.showcaseRig.root.visible = false;
    if (this.showcasePetRig) this.showcasePetRig.root.visible = false;
    if (this.studioKeySoftbox) this.studioKeySoftbox.visible = false;
    if (this.studioRimSoftbox) this.studioRimSoftbox.visible = false;

    // Reset all 3 HP Recovery Sanctuaries to 100%
    for (const hz of this.healingZones) {
      hz.charge = 1.0;
      hz.recharging = false;
      hz.particleTimer = 0;
    }

    // Reset all 3 Territorial Capture Beacons to Neutral
    for (const cz of this.captureZones) {
      cz.owner = 'neutral';
      cz.capturingBy = 'none';
      cz.progress = 0;
      cz.contested = false;
      cz.scoreTickAccum = 0;
      cz.visual.fillRing.scale.setScalar(0.06);
      cz.visual.banner.position.y = 1.1;
      cz.visual.outerRingMat.color.setHex(0x94a3b8);
      cz.visual.fillRingMat.color.setHex(0x94a3b8);
      cz.visual.crystalMat.color.setHex(0x94a3b8);
      cz.visual.crystalMat.emissive.setHex(0x475569);
      cz.visual.bannerMat.color.setHex(0x475569);
      cz.visual.bannerMat.emissive.setHex(0x1e293b);
      (cz.visual.beamMat.uniforms.uColor.value as THREE.Color).setHex(0x94a3b8);
      cz.visual.beamMat.uniforms.uOpacity.value = 0.08;
      if (cz.visual.pointLight) {
        cz.visual.pointLight.color.setHex(0x94a3b8);
        cz.visual.pointLight.intensity = 0.8;
      }
    }

    const modeDef = GAME_MODES.find((m) => m.id === modeId) ?? GAME_MODES[0];
    const arenaDef = getArenaDef(this.activeArenaId);
    this.matchTimeRemaining = modeDef.durationSeconds;
    this.matchElapsed = 0;
    this.stormRadius = modeId === 'royale' ? this.arenaRadius + 2 : this.arenaRadius + 12;
    this.stormMesh.visible = modeId === 'royale';
    this.stormMesh.scale.set(this.stormRadius, 1, this.stormRadius);
    this.rangeRingMesh.visible = this.settings.showRangeRing;
    this.targetLockMesh.visible = false;
    this.lockedTargetInfo = null;
    this.bossSpawned = false;
    this.spawnedMiniBossLevels.clear();
    this.monsterSpawnTimer = 0.5;
    this.chestSpawnTimer = this.activeArenaId === 'desert' ? 4.2 : 6;
    this.propRespawnTimer = 14;
    this.volcanoGeyserTimer = 4.8;
    this.hitstopTimer = 0;
    this.cameraShake = 0;
    this.timeDilationTimer = 0;
    this.combatCallout = null;
    this.combatCalloutTimer = 0;
    this.perfectParries = 0;
    this.stanceBreaks = 0;
    this.maxCombo = 0;
    this.resonanceNotified = false;
    this.clearShowcaseEchoes();

    // Reset Hunt Royale 5-Round & Dungeon 5-Floor state
    this.currentRound = 1;
    this.totalRounds = 5;
    this.roundEnemiesTotal = 0;
    this.roundEnemiesKilled = 0;
    this.roundEnemiesToSpawn = [];
    this.roundSpawnAccum = 0;
    this.roundTitle = '';
    this.roundBreakTimer = 0;
    this.roundsCleared = 0;

    // Compute Gear & Power Stone combat bonuses from player SaveData
    this.playerGearBonuses = computeGearAndStoneBonuses(save);
    this.activeEventBanner = null;
    this.activeEventBannerTimer = 0;
    this.dynamicEventTimer = 13.5;
    this.chestsOpened = 0;
    this.stoneShardsEarned = 0;
    this.bossesKilled = 0;
    this.dungeonBossSlamTimer = 3.2;
    this.matchGold = modeId === 'cathedral_siege' ? 95 : 50;
    this.ownedRelicIds = [];
    this.obsidianShieldTimer = 0;
    this.lunarPhase = 'dusk';
    this.lunarPhaseTimer = 26;
    this.eclipseBossSpawnedThisCycle = false;
    this.eclipseBossesKilled = 0;
    this.petSynergyBanner = null;
    this.petSynergyBannerTimer = 0;

    const isWaveMode = modeId === 'rounds' || modeId === 'dungeon' || modeId === 'cathedral_siege';
    const starterPerks = save.equippedStarterPerkIds || [];
    this.announcement =
      modeId === 'cathedral_siege'
        ? `ASEDIUL CATEDRALEI · VAL 1/5 — ${arenaDef.name.toUpperCase()}`
        : modeId === 'dungeon'
          ? `TEMNIȚA BOSS-ULUI · ETAJ 1/5 — ${arenaDef.name.toUpperCase()}`
          : modeId === 'rounds'
            ? `RUNDA 1/5 — ${arenaDef.name.toUpperCase()} (${arenaDef.sizeLabel})`
            : starterPerks.length > 0
              ? `${arenaDef.name.toUpperCase()} · ${starterPerks.length} PERK-URI START ACTIVE!`
              : `${arenaDef.name.toUpperCase()} (${arenaDef.sizeLabel}) — ${arenaDef.biomeBonus.toUpperCase()}!`;
    this.announcementTimer = 3.8;

    this.mobaLayout = getMobaMapLayout(this.arenaRadius);
    this.mobaWaveTimer = 1.6;
    this.mobaWaveNumber = 0;
    this.mobaCampRespawnTimer = 20;
    this.mobaMinionsSlain = 0;
    this.mobaCrystalsDestroyed = 0;
    this.mobaVictoryOverride = null;

    // Spawn all MOBA Rift Structures: Blue/Red Nexus, Inhibitors, 6 Lane Turrets, 4 Jungle Power Crystals
    this.spawnMobaStructures();

    const totalHunters = isWaveMode ? 1 : 6;
    const playerIndex = 0;
    const allHeroIds = HEROES.map((h) => h.id);
    const blueSlots: Array<{ x: number; z: number; lane: MobaLane }> = [
      { x: this.mobaLayout.blueBase.x + 2.8, z: this.mobaLayout.blueBase.z - 2.8, lane: 'mid' },
      { x: this.mobaLayout.blueBase.x - 1.4, z: this.mobaLayout.blueBase.z - 4.2, lane: 'top' },
      { x: this.mobaLayout.blueBase.x + 4.2, z: this.mobaLayout.blueBase.z + 1.4, lane: 'bot' },
    ];
    const redSlots: Array<{ x: number; z: number; lane: MobaLane }> = [
      { x: this.mobaLayout.redBase.x - 2.8, z: this.mobaLayout.redBase.z + 2.8, lane: 'mid' },
      { x: this.mobaLayout.redBase.x - 4.2, z: this.mobaLayout.redBase.z - 1.4, lane: 'top' },
      { x: this.mobaLayout.redBase.x + 1.4, z: this.mobaLayout.redBase.z + 4.2, lane: 'bot' },
    ];

    for (let i = 0; i < totalHunters; i++) {
      const isPlayer = i === playerIndex;
      const team: MobaTeam = isWaveMode || i < 3 ? 'blue' : 'red';
      const slot = team === 'blue' ? blueSlots[i % blueSlots.length] : redSlots[(i - 3) % redSlots.length];
      const sx = slot.x;
      const sz = slot.z;

      const heroId = isPlayer
        ? save.selectedHeroId
        : allHeroIds[(i + Math.floor(Math.random() * allHeroIds.length)) % allHeroIds.length];

      const heroProg = save.heroes[heroId];
      const skinCandidates = SKINS.filter((s) => s.heroId === heroId);
      const skinId = isPlayer
        ? heroProg.equippedSkinId
        : skinCandidates[i % skinCandidates.length].id;
      const auraId = isPlayer ? heroProg.equippedAuraId : 'aura_none';
      const permLevel = isPlayer
        ? heroProg.level
        : Math.max(1, Math.min(5, Math.floor(save.heroes[save.selectedHeroId].level * 0.7)));
      const awakened = isPlayer ? Boolean(heroProg.awakened) : false;

      const hunter = this.createHunter(
        isPlayer ? 'player' : `bot_${i}`,
        isPlayer ? 'Tu' : team === 'blue' ? `Aliat ${RIVAL_NAMES[i % RIVAL_NAMES.length]}` : RIVAL_NAMES[i % RIVAL_NAMES.length],
        heroId,
        skinId,
        auraId,
        isPlayer,
        sx,
        sz,
        permLevel,
        awakened,
        team,
        slot.lane,
      );

      // Apply Equipped Earned Starter Perks to the player immediately at match start!
      if (isPlayer && starterPerks.length > 0) {
        for (const perkId of starterPerks) {
          this.grantPerkToHunter(hunter, perkId);
        }
      }
      this.hunters.push(hunter);
    }

    // Spawn Player's Equipped 3D Companion Pet & Apply Passive Stat Scaling!
    const playerEntity = this.hunters.find((h) => h.isPlayer) ?? null;
    if (playerEntity && save.selectedPetId && save.pets[save.selectedPetId]?.unlocked) {
      const petLevel = save.pets[save.selectedPetId].level;
      this.spawnActivePet(save.selectedPetId, petLevel, playerEntity);
    }

    // Spawn Destructible 3D Arena Props (scaled with arena size)
    const propCount = Math.round(12 + (this.arenaRadius - 30) * 0.45);
    for (let i = 0; i < propCount; i++) {
      this.spawnDestructibleProp();
    }

    // Launch First Wave of Blue & Red MOBA Lane Minions immediately!
    this.spawnMobaMinionWave();

    if (modeId === 'cathedral_siege') {
      this.startCathedralSiegeWave(1);
    } else if (modeId === 'dungeon') {
      this.startDungeonFloor(1);
    } else if (modeId === 'rounds') {
      this.startHuntRoyaleRound(1);
    } else {
      // Spawn initial Jungle Camps (2 Jungle Mini-Bosses + Dragon Pit Guardian + Jungle Mobs)
      for (const camp of this.mobaLayout.jungleMiniBossCamps) {
        this.spawnMonster(camp.archetype, camp.x, camp.z);
      }
      for (let i = 0; i < 6; i++) {
        this.spawnMonster(i % 2 === 0 ? 'wolf' : 'goblin');
      }
    }
    this.spawnChest();
    this.spawnChest();

    this.phase = 'playing';
    this.setMusicMode(modeId === 'dungeon' || modeId === 'cathedral_siege' ? 'boss' : 'battle');
    this.syncHudNow();
  }

  private hasRelic(relicId: MatchRelicId): boolean {
    return this.ownedRelicIds.includes(relicId);
  }

  public buyMatchRelic(relicId: MatchRelicId): boolean {
    if (this.phase !== 'playing') return false;
    if (this.ownedRelicIds.length >= 6) return false;
    if (this.ownedRelicIds.includes(relicId)) return false;
    const def = getMatchRelicDef(relicId);
    if (this.matchGold < def.cost) return false;

    const player = this.hunters.find((h) => h.isPlayer);
    if (!player) return false;

    this.matchGold -= def.cost;
    this.ownedRelicIds = [...this.ownedRelicIds, relicId];

    if (relicId === 'relic_obsidian_cloak') {
      player.maxHp += 260;
      player.hp = Math.min(player.maxHp, player.hp + 260);
      player.maxShield = Math.max(player.maxShield, 160);
      player.shield = Math.min(player.maxShield, player.shield + 160);
      this.obsidianShieldTimer = 12;
    }

    soundSynth.playChestOpen();
    soundSynth.triggerHaptic('light');
    this.spawnShockRing(player.x, player.z, 3.6, new THREE.Color(def.accentHex).getHex());
    this.addFloatingText(player.x, 2.55, player.z, `RELICVĂ: ${def.name.toUpperCase()}!`, def.accentHex, true);
    this.syncHudNow();
    return true;
  }

  private spawnActivePet(petId: PetId, level: number, player: HunterEntity) {
    const { powerMult, passiveMult } = getPetStatMultiplier(level);
    const rig = buildPetModel(petId, this.shadowTex, this.armorTex, this.stoneSet, level);
    const px = player.x - 1.5;
    const pz = player.z + 1.1;
    const py = getArenaGroundHeight(this.activeArenaId, px, pz);
    rig.root.position.set(px, py, pz);
    this.scene.add(rig.root);

    // Apply immediate MaxHP / Shield pet passives
    if (petId === 'pet_wisp') {
      const hpBonus = Math.round(player.maxHp * (0.14 * passiveMult));
      player.maxHp += hpBonus;
      player.hp = player.maxHp;
    }

    const def = getPetDef(petId);
    this.activePet = {
      petId,
      level,
      rig,
      x: px,
      z: pz,
      facing: player.facing,
      cooldown: Math.max(1.2, def.cooldownSec * 0.5),
      powerMult,
    };
  }

  private startHuntRoyaleRound(roundNum: number) {
    this.currentRound = roundNum;
    const roster = getBiomeRoster(this.activeArenaId);
    const reg = roster.regularPool;
    const queue: MonsterArchetype[] = [];

    if (roundNum === 1) {
      this.roundTitle = 'Valul de Recunoaștere';
      for (let i = 0; i < 8; i++) queue.push(reg[i % 3]);
    } else if (roundNum === 2) {
      this.roundTitle = 'Haita Biomului';
      for (let i = 0; i < 11; i++) queue.push(reg[i % reg.length]);
    } else if (roundNum === 3) {
      this.roundTitle = `Asaltul Mini-Boss (${roster.enemyNames.miniboss_ogre})`;
      for (let i = 0; i < 9; i++) queue.push(reg[i % reg.length]);
      queue.push('miniboss_ogre');
    } else if (roundNum === 4) {
      this.roundTitle = 'Legiunea de Elită & 2 Mini-Boși';
      for (let i = 0; i < 10; i++) queue.push(reg[(i + 2) % reg.length]);
      queue.push('miniboss_lich', 'miniboss_titan');
    } else {
      this.roundTitle = `BOSS FINAL: ${roster.enemyNames.boss}`;
      for (let i = 0; i < 8; i++) queue.push(reg[(i + 3) % reg.length]);
      queue.push('boss');
      this.bossSpawned = true;
    }

    this.roundEnemiesToSpawn = queue;
    this.roundEnemiesTotal = queue.length;
    this.roundEnemiesKilled = 0;
    this.roundSpawnAccum = 0.25;
    this.roundBreakTimer = 0;

    // Spawn initial burst immediately so action starts right away
    const initialBurst = Math.min(5, this.roundEnemiesToSpawn.length);
    for (let i = 0; i < initialBurst; i++) {
      const nextType = this.roundEnemiesToSpawn.shift();
      if (nextType) this.spawnMonster(nextType);
    }

    this.announcement = `RUNDA ${roundNum}/${this.totalRounds}: ${this.roundTitle.toUpperCase()}!`;
    this.announcementTimer = 3.8;
    if (roundNum >= 3) {
      soundSynth.playUltimate();
      this.cameraShake = Math.max(this.cameraShake, 0.35);
    }
  }

  private startDungeonFloor(floorNum: number) {
    this.currentRound = floorNum;
    const roster = getBiomeRoster(this.activeArenaId);
    const reg = roster.regularPool;
    const queue: MonsterArchetype[] = [];

    if (floorNum === 1) {
      this.roundTitle = `Etaj 1 · ${roster.enemyNames.miniboss_ogre}`;
      for (let i = 0; i < 5; i++) queue.push(reg[i % reg.length]);
      queue.push('miniboss_ogre');
    } else if (floorNum === 2) {
      this.roundTitle = `Etaj 2 · ${roster.enemyNames.miniboss_lich}`;
      for (let i = 0; i < 6; i++) queue.push(reg[(i + 1) % reg.length]);
      queue.push('miniboss_lich');
    } else if (floorNum === 3) {
      this.roundTitle = `Etaj 3 · ${roster.enemyNames.miniboss_titan}`;
      for (let i = 0; i < 7; i++) queue.push(reg[(i + 2) % reg.length]);
      queue.push('miniboss_titan');
    } else if (floorNum === 4) {
      this.roundTitle = 'Etaj 4 · Garda Dublă de Boși';
      for (let i = 0; i < 6; i++) queue.push(reg[(i + 3) % reg.length]);
      queue.push('miniboss_ogre', 'miniboss_titan');
    } else {
      this.roundTitle = `MEGA-BOSS ETAJ 5 · ${roster.enemyNames.boss}`;
      for (let i = 0; i < 5; i++) queue.push(reg[(i + 2) % reg.length]);
      queue.push('boss');
      this.bossSpawned = true;
    }

    this.roundEnemiesToSpawn = queue;
    this.roundEnemiesTotal = queue.length;
    this.roundEnemiesKilled = 0;
    this.roundSpawnAccum = 0.2;
    this.roundBreakTimer = 0;

    const initialBurst = Math.min(4, this.roundEnemiesToSpawn.length);
    for (let i = 0; i < initialBurst; i++) {
      const nextType = this.roundEnemiesToSpawn.shift();
      if (nextType) {
        this.spawnMonster(nextType);
        const spawned = this.monsters[this.monsters.length - 1];
        if (spawned) {
          const floorScale = 1 + (floorNum - 1) * 0.2;
          spawned.maxHp = Math.round(spawned.maxHp * floorScale * (floorNum === 5 && nextType === 'boss' ? 1.45 : 1));
          spawned.hp = spawned.maxHp;
          spawned.damage = Math.round(spawned.damage * (1 + (floorNum - 1) * 0.14));
        }
      }
    }

    this.announcement = `TEMNIȚĂ ETAJ ${floorNum}/5: ${this.roundTitle.toUpperCase()}!`;
    this.announcementTimer = 3.8;
    soundSynth.playUltimate();
    soundSynth.triggerHaptic('boss');
    this.cameraShake = Math.max(this.cameraShake, 0.35);
    this.setMusicMode('boss');
  }

  private startCathedralSiegeWave(waveNum: number) {
    this.currentRound = waveNum;
    const roster = getBiomeRoster(this.activeArenaId);
    const reg = roster.regularPool;
    const queue: MonsterArchetype[] = [];

    if (waveNum === 1) {
      this.roundTitle = 'Val 1 · Inchizitorul Porților';
      for (let i = 0; i < 4; i++) queue.push(reg[i % reg.length]);
      queue.push('miniboss_ogre');
    } else if (waveNum === 2) {
      this.roundTitle = 'Val 2 · Necromantul Catedralei';
      for (let i = 0; i < 5; i++) queue.push(reg[(i + 1) % reg.length]);
      queue.push('miniboss_lich');
    } else if (waveNum === 3) {
      this.roundTitle = 'Val 3 · Garguiul de Obsidian';
      for (let i = 0; i < 5; i++) queue.push(reg[(i + 2) % reg.length]);
      queue.push('miniboss_titan');
    } else if (waveNum === 4) {
      this.roundTitle = 'Val 4 · Consiliul Sângeriu (2 Mini-Boși)';
      for (let i = 0; i < 5; i++) queue.push(reg[(i + 3) % reg.length]);
      queue.push('miniboss_lich', 'miniboss_titan');
    } else {
      this.roundTitle = 'VAL 5 FINAL · ARHIEPISCOPUL ECLIPSEI';
      for (let i = 0; i < 4; i++) queue.push(reg[(i + 1) % reg.length]);
      queue.push('boss');
      this.bossSpawned = true;
      // Trigger Blood Moon Climax immediately on Wave 5!
      this.lunarPhase = 'blood_moon';
      this.lunarPhaseTimer = 45;
      this.eclipseBossSpawnedThisCycle = true;
    }

    this.roundEnemiesToSpawn = queue;
    this.roundEnemiesTotal = queue.length;
    this.roundEnemiesKilled = 0;
    this.roundSpawnAccum = 0.2;
    this.roundBreakTimer = 0;

    const initialBurst = Math.min(4, this.roundEnemiesToSpawn.length);
    for (let i = 0; i < initialBurst; i++) {
      const nextType = this.roundEnemiesToSpawn.shift();
      if (nextType) {
        this.spawnMonster(nextType);
        const spawned = this.monsters[this.monsters.length - 1];
        if (spawned) {
          const waveScale = 1 + (waveNum - 1) * 0.22;
          spawned.maxHp = Math.round(spawned.maxHp * waveScale * (waveNum === 5 && nextType === 'boss' ? 1.55 : 1.08));
          spawned.hp = spawned.maxHp;
          spawned.damage = Math.round(spawned.damage * (1 + (waveNum - 1) * 0.14));
          if (waveNum === 5 && nextType === 'boss') {
            spawned.customDisplayName = 'Arhiepiscopul Eclipsei';
            spawned.isEclipseBoss = true;
          }
        }
      }
    }

    this.announcement =
      waveNum === 5
        ? 'LUNA SÂNGERIE RĂSARE — ARHIEPISCOPUL ECLIPSEI A INTRAT ÎN ARENĂ!'
        : `ASEDIUL CATEDRALEI · VAL ${waveNum}/5: ${this.roundTitle.toUpperCase()}!`;
    this.announcementTimer = 4.2;
    soundSynth.playUltimate();
    soundSynth.triggerHaptic('boss');
    this.cameraShake = Math.max(this.cameraShake, 0.42);
    this.setMusicMode('boss');
  }

  private createHunter(
    id: string,
    name: string,
    heroId: HeroId,
    skinId: string,
    auraId: string,
    isPlayer: boolean,
    x: number,
    z: number,
    permLevel: number,
    awakened = false,
    team: MobaTeam = 'blue',
    assignedLane: MobaLane = 'mid',
  ): HunterEntity {
    const def = getHeroDef(heroId);
    const { hpMult, dmgMult } = getHeroStatMultiplier(permLevel);
    const awakeHpMult = awakened ? 1.2 : 1.0;
    const awakeDmgMult = awakened ? 1.2 : 1.0;
    const rig = buildHeroModel(heroId, skinId, auraId, this.shadowTex, this.armorTex, awakened);
    const gy = getArenaGroundHeight(this.activeArenaId, x, z);
    rig.root.position.set(x, gy, z);
    this.scene.add(rig.root);

    const gearHpBonus = isPlayer ? this.playerGearBonuses.flatHp : 0;
    const maxHp = Math.round(def.baseHp * hpMult * awakeHpMult) + gearHpBonus;
    const initialShield =
      heroId === 'thorne'
        ? Math.round(130 * hpMult * awakeHpMult)
        : heroId === 'valen'
          ? Math.round(145 * hpMult * awakeHpMult)
          : heroId === 'ignis'
            ? Math.round(165 * hpMult * awakeHpMult)
            : heroId === 'aurelia'
              ? Math.round(115 * hpMult * awakeHpMult)
              : 0;

    return {
      id,
      name,
      heroId,
      skinId,
      auraId,
      isPlayer,
      rig,
      x,
      z,
      vx: 0,
      vz: 0,
      facing: 0,
      hp: maxHp,
      maxHp,
      shield: initialShield,
      maxShield: initialShield,
      shieldRegenTimer: 0,
      xp: 0,
      xpToNext: 50,
      level: 1,
      score: 0,
      kills: 0,
      goldCollected: 0,
      alive: true,
      respawnTimer: 0,
      invulnTimer: 1.5,
      attackTimer: 0,
      dashCooldown: 0,
      dashTimer: 0,
      dashDirX: 0,
      dashDirZ: 1,
      skillCooldown: 0,
      ultCooldown: 0,
      permDamageMult: dmgMult * awakeDmgMult,
      permHpMult: hpMult * awakeHpMult,
      permLevel,
      perks: {},
      flashTimer: 0,
      swingTimer: 0,
      walkPhase: 0,
      orbitMeshes: [],
      orbitAngle: 0,
      burnTimer: 0,
      burnDps: 0,
      poisonTimer: 0,
      poisonDps: 0,
      slowTimer: 0,
      meteorTimer: 2.0,
      lightningTimer: 1.8,
      frostNovaTimer: 2.5,
      gravityTimer: 3.0,
      fireTrailTimer: 0,
      berserkBuffTimer: 0,
      phantomBuffTimer: 0,
      sanctuaryBuffTimer: 0,
      attackCounter: 0,
      miniBossesKilled: 0,
      propsDestroyed: 0,
      territoriesCaptured: 0,
      healFloatAccum: 0,
      aiTargetTimer: 0,
      aiWanderAngle: Math.random() * Math.PI * 2,
      inStealthBush: false,
      stealthRevealTimer: 0,
      isStandingStill: true,
      killStreak: 0,
      whirlwindTimer: 0,
      whirlwindTickAccum: 0,
      teslaOverchargeTimer: 0,
      staticAuraTimer: 0.8,
      zeusOverchargeTimer: 0,
      nyxCritBuffTimer: 0,
      nyxHitCounter: 0,
      phoenixShootTimer: 1.5,
      zephyrSwiftTimer: 0,
      awakened,
      castAnimTimer: 0,
      castAnimDuration: 0.55,
      castAnimKind: 'none',
      passiveVfxTimer: 0.35,
      team,
      assignedLane,
      crystalBuffTimer: 0,
      resonance: 0,
      comboCount: 0,
      comboTimer: 0,
      parryWindowTimer: 0,
      timeRiftTimer: 0,
      timeRiftMax: heroId === 'celestia' ? 7.0 : 5.5,
      riftHitAccum: 0,
    };
  }

  public applyPlayerPerk(perkId: string) {
    if (this.phase !== 'levelup') return;
    const player = this.hunters.find((h) => h.isPlayer);
    if (!player) return;
    this.grantPerkToHunter(player, perkId);
    soundSynth.playClick();

    if (player.xp >= player.xpToNext) {
      this.processHunterLevelUp(player);
    } else {
      this.phase = 'playing';
    }
    this.syncHudNow();
  }

  private grantPerkToHunter(h: HunterEntity, perkId: string) {
    h.perks[perkId] = (h.perks[perkId] || 0) + 1;

    if (perkId === 'u_vitality') {
      h.maxHp += 140;
      h.hp = Math.min(h.maxHp, h.hp + 140 + h.maxHp * 0.25);
    } else if (perkId === 'drako_scales') {
      h.maxHp += 170;
      h.hp = Math.min(h.maxHp, h.hp + 170);
    } else if (perkId === 'thorne_fortress' || perkId === 'ignis_furnace') {
      h.maxHp += 180;
      h.hp = Math.min(h.maxHp, h.hp + 180);
      if (perkId === 'thorne_fortress') {
        h.rig.bodyGroup.scale.multiplyScalar(1.08);
      } else {
        h.maxShield += 150;
        h.shield = h.maxShield;
      }
    } else if (perkId === 'kurogane_bushido' || perkId === 'mordekai_souls') {
      h.maxHp += 150;
      h.hp = Math.min(h.maxHp, h.hp + 150);
      if (perkId === 'kurogane_bushido') {
        h.maxShield += 120;
        h.shield = h.maxShield;
      }
    } else if (
      perkId === 'thorne_shield' ||
      perkId === 'u_thorns' ||
      perkId === 'sylva_glacier' ||
      perkId === 'valen_aegis' ||
      perkId === 'aurelia_halo'
    ) {
      const addShield =
        perkId === 'valen_aegis' || perkId === 'aurelia_halo'
          ? 180
          : perkId === 'sylva_glacier'
            ? 140
            : perkId === 'thorne_shield'
              ? 120
              : 110;
      h.maxShield += addShield;
      h.shield = h.maxShield;
    }

    if (
      perkId === 'u_orbit' ||
      perkId === 'lyra_orbit' ||
      perkId === 'sylva_glacier' ||
      perkId === 'valen_radiance' ||
      perkId === 'aurelia_halo' ||
      perkId === 'celestia_orbit'
    ) {
      const addCount = perkId === 'lyra_orbit' || perkId === 'celestia_orbit' ? 3 : 2;
      const isFire = perkId === 'lyra_orbit';
      const isIce = perkId === 'sylva_glacier';
      const isSun = perkId === 'valen_radiance' || perkId === 'aurelia_halo';
      const isStar = perkId === 'celestia_orbit';
      const mat = new THREE.MeshStandardMaterial({
        color: isSun ? 0xfde047 : isStar ? 0x818cf8 : isFire ? 0xf97316 : isIce ? 0x38bdf8 : 0xc084fc,
        emissive: isSun ? 0xf59e0b : isStar ? 0x6366f1 : isFire ? 0xea580c : isIce ? 0x0284c7 : 0xa855f7,
        emissiveIntensity: 1.2,
        roughness: 0.18,
      });
      const geo = isFire || isSun
        ? new THREE.SphereGeometry(0.25, 10, 8)
        : new THREE.OctahedronGeometry(0.26, 0);
      for (let i = 0; i < addCount; i++) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.y = 0.95;
        this.scene.add(mesh);
        h.orbitMeshes.push(mesh);
      }
    }
  }

  public triggerDash() {
    if (this.phase !== 'playing') return;
    const player = this.hunters.find((h) => h.isPlayer);
    if (!player || !player.alive || player.dashCooldown > 0) return;

    const speedBonus = (player.perks['u_speed'] || 0) * 0.45;
    const nyxBonus = player.heroId === 'nyx' ? 0.65 : 0;
    const bootsMult = this.hasRelic('relic_moon_boots') ? 0.75 : 1.0;
    const maxCd = Math.max(1.0, (3.0 - speedBonus - nyxBonus) * bootsMult);

    let dx = this.virtualMoveX;
    let dz = this.virtualMoveZ;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) dz -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) dz += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) dx -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) dx += 1;

    const len = Math.hypot(dx, dz);
    if (len > 0.1) {
      player.dashDirX = dx / len;
      player.dashDirZ = dz / len;
    } else {
      player.dashDirX = Math.sin(player.facing);
      player.dashDirZ = Math.cos(player.facing);
    }

    const startX = player.x;
    const startZ = player.z;

    player.dashTimer = 0.21;
    player.invulnTimer = Math.max(player.invulnTimer, 0.28);
    player.parryWindowTimer = 0.36; // Opens Perfect Chrono-Parry counter window!
    player.dashCooldown = maxCd;

    soundSynth.playDash();
    soundSynth.triggerHaptic('dash');
    this.fovKick = Math.max(this.fovKick, 2.5);
    this.spawnShockRing(startX, startZ, 2.2, 0x38bdf8);
    this.spawnParticles(startX, 0.85, startZ, 0x38bdf8, 12);

    // Instant Chrono-Parry check against imminent incoming shots, projectiles, or boss telegraphs!
    let immediateParryThreat = false;
    for (const p of this.projectiles) {
      if (p.ownerId === player.id) continue;
      const projOwner = this.hunters.find((h) => h.id === p.ownerId);
      if (projOwner && projOwner.team === player.team) continue;
      if (Math.hypot(p.x - startX, p.z - startZ) <= 4.1) {
        immediateParryThreat = true;
        break;
      }
    }
    if (!immediateParryThreat) {
      for (const ms of this.mobaShots) {
        if (ms.team === player.team) continue;
        if (Math.hypot(ms.x - startX, ms.z - startZ) <= 4.1) {
          immediateParryThreat = true;
          break;
        }
      }
    }
    if (!immediateParryThreat) {
      for (const tg of this.telegraphs) {
        if (tg.elapsed / Math.max(0.1, tg.duration) >= 0.45) {
          if (Math.hypot(tg.x - startX, tg.z - startZ) <= tg.radius + 1.1) {
            immediateParryThreat = true;
            break;
          }
        }
      }
    }
    if (!immediateParryThreat) {
      for (const m of this.monsters) {
        if (!m.alive) continue;
        if (Math.hypot(m.x - startX, m.z - startZ) <= m.radius + 2.6 && m.attackCooldown < 0.35) {
          immediateParryThreat = true;
          break;
        }
      }
    }
    if (immediateParryThreat) {
      this.executePerfectParry(player);
    }

    if ((player.perks['u_phantom'] || 0) > 0) {
      const stacks = player.perks['u_phantom'];
      player.phantomBuffTimer = 3.0;
      const dmg = this.getHunterBaseDamage(player) * (1.2 + stacks * 0.45);
      this.spawnShockRing(startX, startZ, 4.4, 0xc084fc);
      this.spawnParticles(startX, 1.0, startZ, 0xc084fc, 16);
      this.applyRadialDamage(player, startX, startZ, 4.4, dmg, true, 1.0);
    }

    if ((player.perks['nyx_vamp'] || 0) > 0) {
      this.fireRadialDaggers(player, 6, 0.75);
    }
    if ((player.perks['drako_wings'] || 0) > 0) {
      this.spawnShockRing(startX, startZ, 4.6, 0xf97316);
      this.applyRadialDamage(
        player,
        startX,
        startZ,
        4.6,
        this.getHunterBaseDamage(player) * 1.15,
        false,
        0,
        20,
      );
    }
  }

  /**
   * UNPRECEDENTED COMBAT MECHANIC #1: PERFECT CHRONO-PARRY (Time-Dilation Counter)
   * Slows down the entire world to 0.26x speed while the player surges forward, reflects projectiles,
   * stuns nearby attackers, restores HP, cuts cooldowns, and grants +32% Chrono-Resonance!
   */
  private executePerfectParry(player: HunterEntity) {
    if (player.parryWindowTimer <= 0) return;
    player.parryWindowTimer = 0; // consume once per dash
    this.perfectParries += 1;
    this.timeDilationTimer = 0.68;
    player.invulnTimer = Math.max(player.invulnTimer, 0.72);
    player.dashCooldown = player.heroId === 'nyx' ? 0 : player.dashCooldown * 0.45;
    player.skillCooldown = player.skillCooldown * 0.55;
    player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.08));

    this.addCombatResonance(player, 32, 3);

    // Reflect enemy projectiles right back at their senders at 2.2x damage!
    for (const p of this.projectiles) {
      if (p.ownerId === player.id) continue;
      const projOwner = this.hunters.find((h) => h.id === p.ownerId);
      if (projOwner && projOwner.team === player.team) continue;
      if (Math.hypot(p.x - player.x, p.z - player.z) <= 6.2) {
        p.ownerId = player.id;
        p.hitIds.clear();
        p.vx = -p.vx * 1.7;
        p.vz = -p.vz * 1.7;
        p.damage *= 2.2;
        p.isCrit = true;
        p.life = Math.max(p.life, 1.3);
        this.spawnParticles(p.x, 1.1, p.z, 0xfbbf24, 6, -1.5, 2.5);
      }
    }

    // Radial Chrono-Counter Shockwave that staggers & damages nearby foes
    const counterDmg = this.getHunterBaseDamage(player) * 1.85;
    this.applyRadialDamage(player, player.x, player.z, 5.8, counterDmg, true, 2.2, 0);
    for (const m of this.monsters) {
      if (m.alive && Math.hypot(m.x - player.x, m.z - player.z) <= 5.8 + m.radius) {
        m.freezeTimer = Math.max(m.freezeTimer, 1.15);
        m.slowTimer = Math.max(m.slowTimer, 2.4);
      }
    }

    soundSynth.playPerfectParry();
    this.fovKick = Math.max(this.fovKick, 4.2);
    this.chromaticPulse = Math.max(this.chromaticPulse, 0.011);
    this.cameraShake = Math.max(this.cameraShake, 0.34);
    this.spawnShockRing(player.x, player.z, 5.8, 0x38bdf8);
    this.spawnShockRing(player.x, player.z, 3.8, 0xfbbf24);
    this.spawnParticles(player.x, 1.25, player.z, 0xfde047, 22, -2.0, 4.4);
    this.triggerFlashLight(player.x, player.z, 0x38bdf8, 5.4);
    this.combatCallout = 'PARARE PERFECTĂ · TIMP ÎNCETINIT!';
    this.combatCalloutTimer = 2.2;
    this.addFloatingText(player.x, 2.65, player.z, 'PARARE PERFECTĂ!', '#38bdf8', true);
  }

  /** Charges player's Chrono-Resonance Gauge (0..100%) and updates Combo Chain */
  private addCombatResonance(h: HunterEntity, amount: number, comboGain = 1) {
    if (!h.isPlayer) return;
    h.comboCount += comboGain;
    h.comboTimer = 4.2;
    if (h.isPlayer && h.comboCount > this.maxCombo) {
      this.maxCombo = h.comboCount;
    }
    if (h.timeRiftTimer > 0) return; // doesn't refill while already in Time Rift
    const prev = h.resonance;
    h.resonance = Math.min(100, h.resonance + amount);
    if (prev < 100 && h.resonance >= 100 && !this.resonanceNotified) {
      this.resonanceNotified = true;
      soundSynth.playResonanceReady();
      this.spawnShockRing(h.x, h.z, 3.4, 0xfbbf24);
      this.combatCallout = 'RUPTURĂ DE TIMP PREGĂTITĂ [C]!';
      this.combatCalloutTimer = 2.6;
      this.addFloatingText(h.x, 2.6, h.z, 'REZONANȚĂ 100% [C]!', '#fbbf24', true);
    }
  }

  /**
   * UNPRECEDENTED COMBAT MECHANIC #2: RUPTURĂ DE TIMP [C] (Chrono-Echo Overdrive)
   * Spawns 2 Living 3D Spectral Echo Clones tethered to the hero with glowing harmonic beams!
   * Echoes mirror every weapon swing, fire synchronized strikes, and shatter enemy stance every 4th hit!
   */
  public triggerTimeRift() {
    if (this.phase !== 'playing') return;
    const player = this.hunters.find((h) => h.isPlayer);
    if (!player || !player.alive) return;
    if (player.resonance < 100 || player.timeRiftTimer > 0) return;

    const def = getHeroDef(player.heroId);
    const duration = player.heroId === 'celestia' ? 7.0 : 5.5;
    player.resonance = 0;
    this.resonanceNotified = false;
    player.timeRiftMax = duration;
    player.timeRiftTimer = duration;
    player.riftHitAccum = 0;
    player.invulnTimer = Math.max(player.invulnTimer, 0.55);

    // Hero-specific activation signature bonuses
    if (player.heroId === 'valen' || player.heroId === 'thorne' || player.heroId === 'ignis') {
      const bonusShield = player.heroId === 'valen' ? 220 : 170;
      player.maxShield = Math.max(player.maxShield, bonusShield);
      player.shield = Math.min(player.maxShield, player.shield + bonusShield);
    }
    if (player.heroId === 'celestia') {
      player.skillCooldown = 0;
    }

    this.clearSpectralEchoes();
    const gy = getArenaGroundHeight(this.activeArenaId, player.x, player.z);
    for (const side of [-1, 1] as const) {
      const echoMesh = buildSpectralEchoModel(player.heroId, def.accentHex);
      const ex = player.x + Math.cos(player.facing) * side * 2.1;
      const ez = player.z - Math.sin(player.facing) * side * 2.1;
      echoMesh.position.set(ex, gy, ez);
      this.scene.add(echoMesh);
      this.spectralEchoes.push({ mesh: echoMesh, side, swingTimer: 0, x: ex, z: ez });

      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(player.x, gy + 1.15, player.z),
        new THREE.Vector3(ex, gy + 1.15, ez),
      ]);
      const mat = new THREE.LineBasicMaterial({
        color: new THREE.Color(def.accentHex).lerp(new THREE.Color(0x38bdf8), 0.5),
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
      });
      const line = new THREE.Line(geo, mat);
      this.scene.add(line);
      this.echoTetherLines.push(line);
    }

    // Activation radial Chrono-Wave
    soundSynth.playTimeRiftStart();
    this.timeDilationTimer = Math.max(this.timeDilationTimer, 0.42);
    this.fovKick = Math.max(this.fovKick, 5.2);
    this.chromaticPulse = Math.max(this.chromaticPulse, 0.012);
    this.cameraShake = Math.max(this.cameraShake, 0.42);
    const colHex = new THREE.Color(def.accentHex).getHex();
    this.spawnShockRing(player.x, player.z, 6.8, 0x38bdf8);
    this.spawnShockRing(player.x, player.z, 4.8, colHex);
    this.spawnParticles(player.x, 1.2, player.z, colHex, 28, -2.8, 4.8);
    this.applyRadialDamage(player, player.x, player.z, 6.2, this.getHunterBaseDamage(player) * 1.45, true, 1.5, 0);
    this.triggerFlashLight(player.x, player.z, colHex, 6.0);
    this.combatCallout = `RUPTURĂ DE TIMP · ${def.resonanceTitle.toUpperCase()}!`;
    this.combatCalloutTimer = 2.8;
    this.addFloatingText(player.x, 2.8, player.z, 'RUPTURĂ DE TIMP!', '#fbbf24', true);
  }

  private clearSpectralEchoes() {
    for (const e of this.spectralEchoes) {
      this.scene.remove(e.mesh);
      this.disposeObjectTree(e.mesh);
    }
    this.spectralEchoes = [];
    for (const line of this.echoTetherLines) {
      this.scene.remove(line);
      line.geometry.dispose();
      (line.material as THREE.Material).dispose();
    }
    this.echoTetherLines = [];
  }

  /** Updates the 2 Living 3D Spectral Echo Clones & Harmonic Tether Beams during Time Rift */
  private updateSpectralEchoes(player: HunterEntity, dt: number, elapsed: number) {
    if (player.timeRiftTimer <= 0 || !player.alive) {
      if (this.spectralEchoes.length > 0) this.clearSpectralEchoes();
      return;
    }

    const pGy = getArenaGroundHeight(this.activeArenaId, player.x, player.z);
    for (let i = 0; i < this.spectralEchoes.length; i++) {
      const echo = this.spectralEchoes[i];
      const orbitAngle = player.facing + (echo.side * Math.PI) * 0.56 + Math.sin(elapsed * 2.6 + i) * 0.14;
      const dist = 2.05;
      const tx = player.x + Math.sin(orbitAngle) * dist;
      const tz = player.z + Math.cos(orbitAngle) * dist;

      echo.x = THREE.MathUtils.damp(echo.x, tx, 10, dt);
      echo.z = THREE.MathUtils.damp(echo.z, tz, 10, dt);
      const eGy = getArenaGroundHeight(this.activeArenaId, echo.x, echo.z);
      echo.mesh.position.set(echo.x, eGy + 0.12 + Math.sin(elapsed * 5.2 + i * Math.PI) * 0.1, echo.z);
      echo.mesh.rotation.y = player.facing;

      const ud = echo.mesh.userData as { weaponPivot?: THREE.Group; baseRing?: THREE.Mesh };
      if (ud.baseRing) ud.baseRing.rotation.z = elapsed * 4.5 * echo.side;
      if (ud.weaponPivot) {
        if (echo.swingTimer > 0) {
          echo.swingTimer = Math.max(0, echo.swingTimer - dt);
          const arc = Math.sin((echo.swingTimer / 0.24) * Math.PI);
          ud.weaponPivot.rotation.x = -0.35 - arc * 1.45;
          ud.weaponPivot.rotation.y = echo.side * arc * 0.8;
        } else {
          ud.weaponPivot.rotation.x = THREE.MathUtils.damp(ud.weaponPivot.rotation.x, -0.25, 10, dt);
          ud.weaponPivot.rotation.y = THREE.MathUtils.damp(ud.weaponPivot.rotation.y, 0, 10, dt);
        }
      }

      const tether = this.echoTetherLines[i];
      if (tether) {
        const pos = tether.geometry.getAttribute('position') as THREE.BufferAttribute;
        pos.setXYZ(0, player.x, pGy + 1.15, player.z);
        pos.setXYZ(1, echo.x, eGy + 1.18, echo.z);
        pos.needsUpdate = true;
      }
    }
  }

  /** Fires synchronized Spectral Echo strikes + checks Stance-Break Shatter (Fractură de Gardă) */
  private triggerSpectralEchoVolley(
    player: HunterEntity,
    target: {
      x: number;
      z: number;
      kind: 'hunter' | 'monster' | 'lane_minion' | 'structure' | 'chest' | 'prop';
      id?: string;
    },
  ) {
    if (this.spectralEchoes.length === 0) return;
    const def = getHeroDef(player.heroId);
    const colHex = new THREE.Color(def.accentHex).getHex();
    const echoDmg = this.getHunterBaseDamage(player) * 0.38;

    const targetMonster =
      target.kind === 'monster' && target.id
        ? this.monsters.find((m) => m.id === target.id && m.alive) ?? null
        : null;
    const targetHunter =
      target.kind === 'hunter' && target.id
        ? this.hunters.find((h) => h.id === target.id && h.alive) ?? null
        : null;
    const targetMinion =
      target.kind === 'lane_minion' && target.id
        ? this.laneMinions.find((m) => m.id === target.id && m.alive) ?? null
        : null;
    const targetStructure =
      target.kind === 'structure' && target.id
        ? this.mobaStructures.find((s) => s.id === target.id && s.alive) ?? null
        : null;

    for (const echo of this.spectralEchoes) {
      echo.swingTimer = 0.24;
      const aim = Math.atan2(target.x - echo.x, target.z - echo.z);
      this.spawnLightningBolt(echo.x, 1.25, echo.z, target.x, 1.05, target.z, colHex);
      this.spawnSlashArc(echo.x, echo.z, aim, 0x38bdf8, 1.05);
      if (targetMonster && targetMonster.alive) {
        this.damageMonster(targetMonster, echoDmg, player, true, true);
      } else if (targetHunter && targetHunter.alive) {
        this.damageHunter(targetHunter, echoDmg, player, true, true);
      } else if (targetMinion && targetMinion.alive) {
        this.damageLaneMinion(targetMinion, echoDmg, player, true);
      } else if (targetStructure && targetStructure.alive) {
        this.damageMobaStructure(targetStructure, echoDmg, player, true);
      }
    }

    // Hero-specific Time Rift sustain procs
    if (
      player.heroId === 'valen' ||
      player.heroId === 'aurelia' ||
      player.heroId === 'anubis' ||
      player.heroId === 'bram'
    ) {
      player.hp = Math.min(player.maxHp, player.hp + Math.round(echoDmg * 0.24));
    }

    // Stance-Break Shatter (Fractură de Gardă!) every 4th volley (3rd for Mordekai)
    player.riftHitAccum += 1;
    const threshold = player.heroId === 'mordekai' ? 3 : 4;
    if (player.riftHitAccum >= threshold) {
      player.riftHitAccum = 0;
      this.stanceBreaks += 1;
      const shatterDmg =
        targetMonster && targetMonster.alive
          ? Math.min(420, Math.round(targetMonster.maxHp * 0.11 + this.getHunterBaseDamage(player) * 1.4))
          : Math.round(this.getHunterBaseDamage(player) * 1.85);

      if (targetMonster && targetMonster.alive) {
        this.damageMonster(targetMonster, shatterDmg, player, true);
        targetMonster.freezeTimer = Math.max(targetMonster.freezeTimer, 0.9);
      } else if (targetHunter && targetHunter.alive) {
        this.damageHunter(targetHunter, shatterDmg, player, true);
        targetHunter.slowTimer = Math.max(targetHunter.slowTimer, 1.8);
      } else if (targetMinion && targetMinion.alive) {
        this.damageLaneMinion(targetMinion, shatterDmg, player, true);
      } else if (targetStructure && targetStructure.alive) {
        this.damageMobaStructure(targetStructure, shatterDmg, player, true);
      }
      this.applyRadialDamage(player, target.x, target.z, 3.8, shatterDmg * 0.45, true, 1.2, 0);
      soundSynth.playStanceBreak();
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.055);
      this.cameraShake = Math.max(this.cameraShake, 0.34);
      this.chromaticPulse = Math.max(this.chromaticPulse, 0.008);
      this.spawnShockRing(target.x, target.z, 4.2, 0xfbbf24);
      this.spawnShockRing(target.x, target.z, 2.8, 0x38bdf8);
      this.spawnCritParticles(target.x, 1.4, target.z, 0x38bdf8);
      this.combatCallout = 'FRACTURĂ DE GARDĂ!';
      this.combatCalloutTimer = 1.8;
      this.addFloatingText(target.x, 2.5, target.z, `FRACTURĂ -${shatterDmg}!`, '#38bdf8', true);
    }
  }

  public triggerSkill() {
    if (this.phase !== 'playing') return;
    const player = this.hunters.find((h) => h.isPlayer);
    if (!player || !player.alive || player.skillCooldown > 0) return;
    this.executeSkill(player);
  }

  private executeSkill(h: HunterEntity) {
    const def = getHeroDef(h.heroId);
    const twinStacks = h.perks['u_twinnova'] || 0;
    const olympusCdMult = this.activeArenaId === 'olympus' ? 0.8 : 1.0;
    const petFalconCdMult =
      h.isPlayer && this.activePet?.petId === 'pet_falcon'
        ? Math.max(0.72, 1 - 0.1 * getPetStatMultiplier(this.activePet.level).passiveMult)
        : 1.0;
    const awakeCdMult = h.awakened ? 0.85 : 1.0;
    const relicCdMult = h.isPlayer && this.hasRelic('relic_ether_clock') ? 0.78 : 1.0;
    const cdMult = Math.pow(0.82, twinStacks) * olympusCdMult * petFalconCdMult * awakeCdMult * relicCdMult;
    const dmgBonus = 1 + twinStacks * 0.2;
    h.skillCooldown = def.skillCooldown * cdMult;
    const baseDmg = this.getHunterBaseDamage(h) * dmgBonus;
    h.castAnimKind = 'skill';
    h.castAnimDuration = 0.6;
    h.castAnimTimer = 0.6;

    if (h.isPlayer) {
      soundSynth.playSkill();
      soundSynth.triggerHaptic('light');
      this.cameraShake = Math.max(this.cameraShake, 0.22);
      this.addFloatingText(h.x, 2.35, h.z, def.skillName.toUpperCase(), def.accentHex, true);
    }

    if (h.heroId === 'kael') {
      this.spawnShockRing(h.x, h.z, 5.0, 0x22c55e);
      this.spawnParticles(h.x, 0.7, h.z, 0x4ade80, 16);
      this.applyRadialDamage(h, h.x, h.z, 5.0, baseDmg * 1.1, false, 2.2, 0, 22);
      for (let i = -1; i <= 1; i++) {
        const a = h.facing + i * 0.24;
        this.spawnProjectile(h, a, baseDmg * 1.15, 25, 0x4ade80, 0, true, 'arrow', 0, 18, 3, 0, 1.2);
      }
    } else if (h.heroId === 'bram') {
      h.maxShield = Math.max(h.maxShield, Math.round(140 * h.permHpMult));
      h.shield = Math.min(h.maxShield, h.shield + 140);
      h.whirlwindTimer = 2.6;
      h.whirlwindTickAccum = 0;
      this.spawnShockRing(h.x, h.z, 5.4, 0xf97316);
      this.spawnSlashArc(h.x, h.z, h.facing, 0xf97316, 1.65);
      this.triggerFlashLight(h.x, h.z, 0xf97316, 5.5);
      this.applyRadialDamage(h, h.x, h.z, 5.2, baseDmg * 1.15, true, 1.0, 14);
    } else if (h.heroId === 'lyra') {
      this.callMeteorsForHunter(h, 4, baseDmg * 1.45);
    } else if (h.heroId === 'nyx') {
      const ox = h.x;
      const oz = h.z;
      this.spawnShockRing(ox, oz, 4.4, 0xc084fc);
      this.spawnParticles(ox, 1.0, oz, 0xa855f7, 18);
      this.applyRadialDamage(h, ox, oz, 4.4, baseDmg * 1.25, true, 1.0);

      const blinkTarget = this.findNearestTarget(h, 11.5);
      let nx = h.x + Math.sin(h.facing) * 6.5;
      let nz = h.z + Math.cos(h.facing) * 6.5;
      if (blinkTarget) {
        const a = Math.atan2(blinkTarget.x - h.x, blinkTarget.z - h.z);
        const dist = Math.min(7.5, Math.hypot(blinkTarget.x - h.x, blinkTarget.z - h.z) + 1.8);
        nx = h.x + Math.sin(a) * dist;
        nz = h.z + Math.cos(a) * dist;
        h.facing = Math.atan2(blinkTarget.x - nx, blinkTarget.z - nz);
      }
      const clampD = Math.hypot(nx, nz);
      if (clampD > this.arenaRadius - 1.5) {
        nx = (nx / clampD) * (this.arenaRadius - 1.5);
        nz = (nz / clampD) * (this.arenaRadius - 1.5);
      }
      h.x = nx;
      h.z = nz;
      h.rig.root.position.set(h.x, getArenaGroundHeight(this.activeArenaId, h.x, h.z), h.z);
      h.invulnTimer = Math.max(h.invulnTimer, 0.8);
      this.spawnSlashArc(h.x, h.z, h.facing, 0xe879f9, 1.45);
      this.spawnShockRing(h.x, h.z, 3.6, 0xe879f9);
      this.fireRadialDaggers(h, 6, 1.15);
    } else if (h.heroId === 'thorne') {
      h.teslaOverchargeTimer = 4.0;
      this.triggerFrostNova(h, 5.5, baseDmg * 1.3);
      this.triggerSkyLightning(h, baseDmg * 1.25, 3);
    } else if (h.heroId === 'sylva') {
      this.triggerFrostNova(h, 6.2, baseDmg * 1.45);
      this.spawnHazardZone(h.id, 'blizzard', h.x, h.z, 4.8, 4.5, baseDmg * 0.58);
    } else if (h.heroId === 'drako') {
      h.dashDirX = Math.sin(h.facing);
      h.dashDirZ = Math.cos(h.facing);
      h.dashTimer = Math.max(h.dashTimer, 0.24);
      h.invulnTimer = Math.max(h.invulnTimer, 0.35);
      h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.15);
      for (let i = 0; i < 7; i++) {
        const a = h.facing - 0.56 + (i / 6) * 1.12;
        this.spawnProjectile(h, a, baseDmg * 1.05, 19.5, 0xf97316, 2.0, false, 'orb', 24);
      }
      this.spawnSlashArc(h.x, h.z, h.facing, 0xef4444, 1.75);
      this.triggerFlashLight(h.x, h.z, 0xf97316, 5.8);
    } else if (h.heroId === 'zephyr') {
      this.spawnShockRing(h.x, h.z, 5.6, 0x818cf8);
      this.triggerSkyLightning(h, baseDmg * 1.4, 4);
      this.applyRadialDamage(h, h.x, h.z, 5.6, baseDmg * 1.1, false, 1.2);
    } else if (h.heroId === 'vespera') {
      // Hunt Royale Spider Queen: Pânza Veninoasă — toxic snare zone + 2 Spider Minions!
      const webRadius = 5.4 + (h.perks['vespera_web'] || 0) * 1.2;
      const poisonDps = 28 + (h.perks['vespera_toxin'] || 0) * 14;
      this.spawnShockRing(h.x, h.z, webRadius, 0x10b981);
      this.spawnHazardZone(h.id, 'venom', h.x, h.z, webRadius * 0.9, 5.0, baseDmg * 0.55);
      this.applyRadialDamage(h, h.x, h.z, webRadius, baseDmg * 1.15, false, 2.8, 0, poisonDps);
      const count = 2 + (h.perks['vespera_swarm'] || 0);
      for (let i = 0; i < count; i++) {
        const a = h.facing + (i - (count - 1) / 2) * 0.9;
        this.spawnSpiderMinion(h, h.x + Math.sin(a) * 1.8, h.z + Math.cos(a) * 1.8, baseDmg * 1.35);
      }
      this.triggerFlashLight(h.x, h.z, 0x10b981, 5.8);
    } else if (h.heroId === 'valen') {
      // Hunt Royale Paladin: Judecată Solară — 22% HP heal + radiant hammer slam + slow/burn!
      const healAmt = Math.round(h.maxHp * 0.22);
      h.hp = Math.min(h.maxHp, h.hp + healAmt);
      if (h.isPlayer) {
        soundSynth.playHealTick();
        this.addFloatingText(h.x, 2.5, h.z, `+${healAmt} HP`, '#fde047', true);
      }
      const rad = 5.6;
      this.spawnShockRing(h.x, h.z, rad, 0xfde047);
      this.spawnSlashArc(h.x, h.z, h.facing, 0xfacc15, 1.8);
      this.spawnParticles(h.x, 1.1, h.z, 0xfef08a, 20);
      this.applyRadialDamage(h, h.x, h.z, rad, baseDmg * 1.55, true, 1.8, 18);
      this.triggerFlashLight(h.x, h.z, 0xfde047, 6.2);
    } else if (h.heroId === 'anubis') {
      // Hunt Royale Pharaoh: Furtuna Dunelor — lingering golden sandstorm + 5 ricochet scarabs + 2 Golden Scarab Minions!
      const rad = 5.4;
      this.spawnShockRing(h.x, h.z, rad, 0xf59e0b);
      this.spawnShockRing(h.x, h.z, rad * 0.55, 0x06b6d4);
      this.spawnHazardZone(h.id, 'sandstorm', h.x, h.z, rad, 5.0, baseDmg * 0.65);
      this.applyRadialDamage(h, h.x, h.z, rad, baseDmg * 1.2, false, 2.0, 16);
      const scarabCount = 5 + (h.perks['anubis_scarab'] || 0) * 2;
      for (let i = 0; i < scarabCount; i++) {
        const a = (i / scarabCount) * Math.PI * 2 + h.facing;
        this.spawnProjectile(h, a, baseDmg * 0.95, 21, 0xf59e0b, 1.4, true, 'dagger', 12, 12, 3, 0, 1.2);
      }
      this.spawnScarabMinion(h, h.x + Math.sin(h.facing + 0.7) * 1.8, h.z + Math.cos(h.facing + 0.7) * 1.8, baseDmg * 1.25);
      this.spawnScarabMinion(h, h.x + Math.sin(h.facing - 0.7) * 1.8, h.z + Math.cos(h.facing - 0.7) * 1.8, baseDmg * 1.25);
      this.triggerFlashLight(h.x, h.z, 0xf59e0b, 6.0);
    } else if (h.heroId === 'kurogane') {
      // Samuraiul Ronin: Vârtej Sakura — swift Iaido dash-cut + crimson twin-arc slash + brief invulnerability!
      h.dashDirX = Math.sin(h.facing);
      h.dashDirZ = Math.cos(h.facing);
      h.dashTimer = 0.24;
      h.invulnTimer = Math.max(h.invulnTimer, 0.55);
      h.nyxCritBuffTimer = Math.max(h.nyxCritBuffTimer, 2.8);
      const rad = 5.4 + (h.perks['kurogane_sakura'] || 0) * 0.9;
      this.spawnSlashArc(h.x, h.z, h.facing, 0xf43f5e, 2.15);
      this.spawnSlashArc(h.x, h.z, h.facing + Math.PI, 0xfda4af, 1.9);
      this.spawnShockRing(h.x, h.z, rad, 0xf43f5e);
      this.applyRadialDamage(h, h.x, h.z, rad, baseDmg * 1.7, true, 0.8, 18);
      for (let i = 0; i < 3 + (h.perks['kurogane_iaido'] || 0); i++) {
        const off = (i - 1) * 0.24;
        this.spawnProjectile(h, h.facing + off, baseDmg * 1.05, 27, 0xf43f5e, 0, true, 'dagger', 14, 0, 0, 0, 0, {
          piercing: true,
        });
      }
      this.triggerFlashLight(h.x, h.z, 0xf43f5e, 6.0);
    } else if (h.heroId === 'aurelia') {
      // Arhanghelul Serafim: Binecuvântarea Serafimului — 26% HP heal + +180 Golden Shield + radiant purifying shockwave!
      const healAmt = Math.round(h.maxHp * 0.26);
      h.hp = Math.min(h.maxHp, h.hp + healAmt);
      h.maxShield = Math.max(h.maxShield, Math.round(180 * h.permHpMult));
      h.shield = Math.min(h.maxShield, h.shield + 180);
      if (h.isPlayer) {
        soundSynth.playHealTick();
        this.addFloatingText(h.x, 2.55, h.z, `+${healAmt} HP`, '#fde047', true);
      }
      const rad = 6.2 + (h.perks['aurelia_wings'] || 0) * 0.85;
      this.spawnShockRing(h.x, h.z, rad, 0xfde047);
      this.spawnShockRing(h.x, h.z, rad * 0.52, 0xffffff);
      this.applyRadialDamage(h, h.x, h.z, rad, baseDmg * 1.5, true, 1.4, 18);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + h.facing;
        this.spawnProjectile(h, a, baseDmg * 0.95, 25, 0xfde047, 0, true, 'arrow', 14, 0, 0, 0, 0.8, {
          piercing: true,
        });
      }
      this.triggerFlashLight(h.x, h.z, 0xfde047, 6.4);
    } else if (h.heroId === 'mordekai') {
      // Stăpânul Abisului: Falia Abisului — pulls nearby enemies inward + void vortex damage + instant soul drain!
      const rad = 6.2 + (h.perks['mordekai_rift'] || 0) * 1.1;
      for (const m of this.monsters) {
        if (!m.alive) continue;
        const d = Math.hypot(m.x - h.x, m.z - h.z);
        if (d > 1.4 && d <= rad) {
          m.x += ((h.x - m.x) / d) * Math.min(2.8, d - 1.2);
          m.z += ((h.z - m.z) / d) * Math.min(2.8, d - 1.2);
        }
      }
      this.spawnShockRing(h.x, h.z, rad, 0x9333ea);
      this.spawnSlashArc(h.x, h.z, h.facing, 0xc084fc, 2.25);
      this.spawnHazardZone(h.id, 'venom', h.x, h.z, rad * 0.78, 4.5, baseDmg * 0.65);
      this.applyRadialDamage(h, h.x, h.z, rad, baseDmg * 1.65, true, 2.0, 0, 22);
      const soulHeal = Math.round(h.maxHp * 0.14);
      h.hp = Math.min(h.maxHp, h.hp + soulHeal);
      this.triggerFlashLight(h.x, h.z, 0xc084fc, 6.2);
    } else if (h.heroId === 'ignis') {
      // Titanul Forjei: Baraj de Magmă — 5 explosive magma siege shells + lava pool + +140 forge shield!
      h.maxShield = Math.max(h.maxShield, Math.round(180 * h.permHpMult));
      h.shield = Math.min(h.maxShield, h.shield + 140);
      const shellCount = 5 + (h.perks['ignis_salvo'] || 0) * 2;
      for (let i = 0; i < shellCount; i++) {
        const off = (i - (shellCount - 1) / 2) * 0.2;
        this.spawnProjectile(h, h.facing + off, baseDmg * 1.25, 19, 0xff6b2b, 2.8, true, 'orb', 24, 0, 0, 0, 1.0, {
          leaveLavaPool: i % 2 === 0,
        });
      }
      this.spawnShockRing(h.x, h.z, 4.4, 0xff6b2b);
      this.triggerFlashLight(h.x, h.z, 0xff6b2b, 6.2);
    } else if (h.heroId === 'celestia') {
      // Împărăteasa Astrală: Distorsiune Stelară — chrono-slow dome + 6 ricocheting star-comets!
      const rad = 6.5;
      this.spawnShockRing(h.x, h.z, rad, 0x818cf8);
      this.spawnShockRing(h.x, h.z, rad * 0.55, 0xfde047);
      this.applyRadialDamage(h, h.x, h.z, rad, baseDmg * 1.35, false, 2.8);
      for (const m of this.monsters) {
        if (m.alive && Math.hypot(m.x - h.x, m.z - h.z) <= rad + m.radius) {
          m.freezeTimer = Math.max(m.freezeTimer, 1.15);
        }
      }
      const cometCount = 6 + (h.perks['celestia_orbit'] || 0) * 2;
      for (let i = 0; i < cometCount; i++) {
        const a = (i / cometCount) * Math.PI * 2 + h.facing;
        this.spawnProjectile(h, a, baseDmg * 1.05, 24, 0xa5b4fc, 1.6, true, 'orb', 0, 0, 2, 1, 1.4);
      }
      this.triggerFlashLight(h.x, h.z, 0x818cf8, 6.2);
    }
  }

  public triggerUltimate() {
    if (this.phase !== 'playing') return;
    const player = this.hunters.find((h) => h.isPlayer);
    if (!player || !player.alive || player.ultCooldown > 0) return;
    this.executeUltimate(player);
  }

  private executeUltimate(h: HunterEntity) {
    const def = getHeroDef(h.heroId);
    const twinStacks = h.perks['u_twinnova'] || 0;
    const lyraMult =
      h.heroId === 'lyra' && h.perks['lyra_nova']
        ? Math.pow(0.75, h.perks['lyra_nova'])
        : 1;
    const olympusUltMult = this.activeArenaId === 'olympus' ? 0.8 : 1.0;
    const petFalconCdMult =
      h.isPlayer && this.activePet?.petId === 'pet_falcon'
        ? Math.max(0.72, 1 - 0.1 * getPetStatMultiplier(this.activePet.level).passiveMult)
        : 1.0;
    const awakeCdMult = h.awakened ? 0.85 : 1.0;
    const relicCdMult = h.isPlayer && this.hasRelic('relic_ether_clock') ? 0.78 : 1.0;
    h.ultCooldown =
      def.ultimateCooldown *
      lyraMult *
      Math.pow(0.82, twinStacks) *
      olympusUltMult *
      petFalconCdMult *
      awakeCdMult *
      relicCdMult;

    h.castAnimKind = 'ultimate';
    h.castAnimDuration = 0.96;
    h.castAnimTimer = 0.96;

    if (h.isPlayer) {
      soundSynth.playUltimate();
      soundSynth.triggerHaptic('ultimate');
      this.cameraShake = Math.max(this.cameraShake, 0.48);
      this.fovKick = Math.max(this.fovKick, 3.8);
      this.chromaticPulse = Math.max(this.chromaticPulse, 0.0052);
      this.addFloatingText(h.x, 2.5, h.z, def.ultimateName.toUpperCase(), '#fbbf24', true);
    }

    // Hero-Unique 3D Ultimate Particle Choreography & Signature Geometry Burst!
    this.spawnUltimateParticles(h);

    const baseDmg = this.getHunterBaseDamage(h) * (1 + twinStacks * 0.2);

    if (h.heroId === 'kael') {
      const count = 9;
      for (let i = 0; i < count; i++) {
        const a = h.facing - 0.65 + (i / (count - 1)) * 1.3;
        this.spawnProjectile(h, a, baseDmg * 1.45, 25, 0x4ade80, 0, true, 'arrow', 0, 16, 0, 0, 0, {
          piercing: true,
        });
      }
      for (let r = 0; r < 8; r++) {
        const a = (r / 8) * Math.PI * 2 + Math.random() * 0.35;
        const dist = 2.8 + (r % 3) * 2.2;
        const rx = h.x + Math.cos(a) * dist;
        const rz = h.z + Math.sin(a) * dist;
        this.spawnShockRing(rx, rz, 2.6, 0x22c55e);
        this.spawnParticles(rx, 2.6, rz, 0x86efac, 8, 22, -4.5);
        this.applyRadialDamage(h, rx, rz, 2.6, baseDmg * 1.15, true, 1.0, 0, 14);
      }
      this.spawnShockRing(h.x, h.z, 4.4, 0x22c55e);
      this.triggerFlashLight(h.x, h.z, 0x22c55e, 5.5);
    } else if (h.heroId === 'bram') {
      const slamRadius = 7.0;
      this.spawnShockRing(h.x, h.z, slamRadius, 0xf97316);
      this.spawnShockRing(h.x, h.z, slamRadius * 0.6, 0xfef08a);
      this.spawnParticles(h.x, 0.6, h.z, 0xf97316, 22);
      this.triggerFlashLight(h.x, h.z, 0xf97316, 6.5);
      this.applyRadialDamage(h, h.x, h.z, slamRadius, baseDmg * 1.9, true, 2.2);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + h.facing;
        this.spawnProjectile(h, a, baseDmg * 1.15, 16.5, 0xf97316, 0, true, 'axe', 0, 0, 0, 0, 0, {
          piercing: true,
          boomerang: { returning: false, startX: h.x, startZ: h.z, maxDist: 7.5, spinSpeed: 20 },
        });
      }
    } else if (h.heroId === 'lyra') {
      const novaRadius = 7.2;
      this.spawnShockRing(h.x, h.z, novaRadius, 0xfb7185);
      this.spawnShockRing(h.x, h.z, novaRadius * 0.55, 0xfbbf24);
      this.spawnParticles(h.x, 1.0, h.z, 0xf97316, 24);
      this.triggerFlashLight(h.x, h.z, 0xfb7185, 6.5);
      this.applyRadialDamage(h, h.x, h.z, novaRadius, baseDmg * 1.85, true, 0, 26);
      const extraMeteors = 3 + (h.perks['lyra_nova'] || 0) * 2;
      this.callMeteorsForHunter(h, extraMeteors, baseDmg * 1.35);
      this.spawnFireSpiritMinion(h, h.x + 1.5, h.z + 0.8, baseDmg * 1.75);
      this.spawnFireSpiritMinion(h, h.x - 1.5, h.z - 0.8, baseDmg * 1.75);
    } else if (h.heroId === 'nyx') {
      h.invulnTimer = Math.max(h.invulnTimer, 0.95);
      h.nyxCritBuffTimer = Math.max(h.nyxCritBuffTimer, 3.5);
      h.phantomBuffTimer = Math.max(h.phantomBuffTimer, 3.5);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + h.facing;
        this.spawnProjectile(h, a, baseDmg * 1.25, 22, 0xc084fc, 0, true, 'dagger', 0, 0, 0, 0, 0, {
          piercing: true,
          nyxMark: true,
        });
      }
      this.spawnShockRing(h.x, h.z, 5.2, 0xc084fc);
      this.spawnSlashArc(h.x, h.z, h.facing, 0xe879f9, 1.8);
      this.triggerFlashLight(h.x, h.z, 0xc084fc, 5.8);
    } else if (h.heroId === 'thorne') {
      h.maxShield = Math.max(h.maxShield, Math.round(240 * h.permHpMult));
      h.shield = h.maxShield;
      const rad = 7.0;
      this.spawnShockRing(h.x, h.z, rad, 0x38bdf8);
      this.triggerFlashLight(h.x, h.z, 0x38bdf8, 6.5);
      this.triggerSkyLightning(h, baseDmg * 1.45, 6);
      this.applyRadialDamage(h, h.x, h.z, rad, baseDmg * 1.75, true, 1.8);
    } else if (h.heroId === 'sylva') {
      h.maxShield = Math.max(h.maxShield, Math.round(150 * h.permHpMult));
      h.shield = Math.min(h.maxShield, h.shield + 150);
      this.triggerFrostNova(h, 7.6, baseDmg * 1.85);
      for (const m of this.monsters) {
        if (m.alive && Math.hypot(m.x - h.x, m.z - h.z) <= 7.6 + m.radius) {
          m.freezeTimer = Math.max(m.freezeTimer, 1.6);
          m.frostStacks = 0;
        }
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + h.facing;
        this.spawnProjectile(h, a, baseDmg * 1.2, 23, 0x38bdf8, 1.6, true, 'arrow', 0, 0, 0, 0, 2.8, {
          piercing: true,
          applyFrostStack: true,
        });
      }
      this.triggerFlashLight(h.x, h.z, 0x38bdf8, 6.2);
    } else if (h.heroId === 'drako') {
      h.maxShield = Math.max(h.maxShield, Math.round(200 * h.permHpMult));
      h.shield = Math.min(h.maxShield, h.shield + 200);
      this.spawnShockRing(h.x, h.z, 7.2, 0xef4444);
      this.spawnSlashArc(h.x, h.z, h.facing, 0xf97316, 2.0);
      this.applyRadialDamage(h, h.x, h.z, 7.0, baseDmg * 1.85, true, 1.0, 28);
      this.callMeteorsForHunter(h, 6, baseDmg * 1.45);
      this.triggerFlashLight(h.x, h.z, 0xef4444, 6.5);
    } else if (h.heroId === 'zephyr') {
      h.zeusOverchargeTimer = Math.max(h.zeusOverchargeTimer, 4.5);
      h.phantomBuffTimer = Math.max(h.phantomBuffTimer, 4.5);
      this.spawnShockRing(h.x, h.z, 7.8, 0x818cf8);
      this.triggerSkyLightning(h, baseDmg * 1.55, 10);
      this.applyRadialDamage(h, h.x, h.z, 6.2, baseDmg * 1.4, true, 1.6);
      this.triggerFlashLight(h.x, h.z, 0x818cf8, 6.8);
    } else if (h.heroId === 'vespera') {
      // Roiul Reginei: Summons 4 venomous spiderlings + massive toxic nova + 10 venom bolts!
      const novaRad = 7.4;
      this.spawnShockRing(h.x, h.z, novaRad, 0x10b981);
      this.spawnShockRing(h.x, h.z, novaRad * 0.55, 0xc084fc);
      this.spawnHazardZone(h.id, 'venom', h.x, h.z, 5.5, 6.0, baseDmg * 0.72);
      this.applyRadialDamage(h, h.x, h.z, novaRad, baseDmg * 1.6, true, 2.2, 0, 32);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + h.facing;
        this.spawnSpiderMinion(h, h.x + Math.cos(a) * 2.0, h.z + Math.sin(a) * 2.0, baseDmg * 1.55);
      }
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + h.facing;
        this.spawnProjectile(h, a, baseDmg * 1.0, 20, 0x10b981, 1.5, true, 'orb', 0, 26, 0, 0, 1.5);
      }
      this.triggerFlashLight(h.x, h.z, 0x10b981, 6.8);
    } else if (h.heroId === 'valen') {
      // Aegis Divin: 2.2s invulnerability + +260 Solar Shield + 10 piercing golden spears!
      h.invulnTimer = Math.max(h.invulnTimer, 2.2);
      h.maxShield = Math.max(h.maxShield, Math.round(260 * h.permHpMult));
      h.shield = h.maxShield;
      h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.25);
      this.spawnShockRing(h.x, h.z, 7.6, 0xfde047);
      this.spawnShockRing(h.x, h.z, 4.4, 0xffffff);
      this.applyRadialDamage(h, h.x, h.z, 7.2, baseDmg * 1.8, true, 1.8, 22);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + h.facing;
        this.spawnProjectile(h, a, baseDmg * 1.35, 24, 0xfde047, 0, true, 'arrow', 18, 0, 0, 0, 0, {
          piercing: true,
        });
      }
      this.triggerFlashLight(h.x, h.z, 0xfde047, 7.2);
    } else if (h.heroId === 'anubis') {
      // Mânia Faraonului: 5 Golden Obelisk Meteors + 6-target golden lightning + 3 Sand Scarab Minions + +220 Pharaoh Shield!
      h.maxShield = Math.max(h.maxShield, Math.round(220 * h.permHpMult));
      h.shield = Math.min(h.maxShield, h.shield + 220);
      this.spawnShockRing(h.x, h.z, 7.8, 0xf59e0b);
      this.spawnShockRing(h.x, h.z, 4.6, 0x06b6d4);
      this.callMeteorsForHunter(h, 5 + (h.perks['anubis_obelisk'] || 0) * 2, baseDmg * 1.55);
      this.triggerSkyLightning(h, baseDmg * 1.5, 6);
      this.applyRadialDamage(h, h.x, h.z, 6.8, baseDmg * 1.75, true, 2.0, 20, 20);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + h.facing;
        this.spawnScarabMinion(h, h.x + Math.cos(a) * 2.1, h.z + Math.sin(a) * 2.1, baseDmg * 1.45);
      }
      this.triggerFlashLight(h.x, h.z, 0xf59e0b, 7.2);
    } else if (h.heroId === 'kurogane') {
      // O Mie de Tăieturi: 1.25s phantom untargetable blade-storm + 12 piercing sakura waves + massive critical cleave!
      h.invulnTimer = Math.max(h.invulnTimer, 1.25);
      h.nyxCritBuffTimer = Math.max(h.nyxCritBuffTimer, 4.5);
      h.maxShield = Math.max(h.maxShield, Math.round(200 * h.permHpMult));
      h.shield = Math.min(h.maxShield, h.shield + 200);
      const rad = 7.6;
      this.spawnShockRing(h.x, h.z, rad, 0xf43f5e);
      this.spawnShockRing(h.x, h.z, rad * 0.55, 0xfda4af);
      this.applyRadialDamage(h, h.x, h.z, rad, baseDmg * 2.15, true, 1.4, 26);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + h.facing;
        this.spawnProjectile(h, a, baseDmg * 1.35, 28, i % 2 === 0 ? 0xf43f5e : 0xfda4af, 0, true, 'dagger', 18, 0, 0, 0, 0, {
          piercing: true,
        });
      }
      this.triggerFlashLight(h.x, h.z, 0xf43f5e, 7.2);
    } else if (h.heroId === 'aurelia') {
      // Judecata Arhanghelului: 2.0s angelic invulnerability + 35% HP heal + +280 shield + 8 heavenly golden pillars!
      h.invulnTimer = Math.max(h.invulnTimer, 2.0);
      h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.35);
      h.maxShield = Math.max(h.maxShield, Math.round(280 * h.permHpMult));
      h.shield = h.maxShield;
      const rad = 8.0;
      this.spawnShockRing(h.x, h.z, rad, 0xfde047);
      this.spawnShockRing(h.x, h.z, rad * 0.52, 0xffffff);
      this.triggerSkyLightning(h, baseDmg * 1.65, 8 + (h.perks['aurelia_judgement'] || 0) * 2);
      this.applyRadialDamage(h, h.x, h.z, rad, baseDmg * 1.9, true, 1.8, 24);
      this.triggerFlashLight(h.x, h.z, 0xfde047, 7.5);
    } else if (h.heroId === 'mordekai') {
      // Recolta Sufletelor: Massive abyssal gravity pull + colossal void cleave + 28% maxHP soul drain + void bolts!
      const rad = 8.4;
      for (const m of this.monsters) {
        if (!m.alive) continue;
        const d = Math.hypot(m.x - h.x, m.z - h.z);
        if (d > 1.5 && d <= rad) {
          m.x += ((h.x - m.x) / d) * Math.min(4.2, d - 1.3);
          m.z += ((h.z - m.z) / d) * Math.min(4.2, d - 1.3);
        }
      }
      h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.28);
      h.maxShield = Math.max(h.maxShield, Math.round(220 * h.permHpMult));
      h.shield = Math.min(h.maxShield, h.shield + 220);
      this.spawnShockRing(h.x, h.z, rad, 0x9333ea);
      this.spawnShockRing(h.x, h.z, rad * 0.52, 0xc084fc);
      this.applyRadialDamage(h, h.x, h.z, rad, baseDmg * 2.2, true, 2.4, 0, 32);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + h.facing;
        this.spawnProjectile(h, a, baseDmg * 1.25, 22, 0xc084fc, 1.6, true, 'orb', 0, 26, 0, 0, 1.6);
      }
      this.triggerFlashLight(h.x, h.z, 0x9333ea, 7.4);
    } else if (h.heroId === 'ignis') {
      // Cataclismul Forjei: +300 Forge Shield + 7 Volcanic Siege Meteors + 360° ring of 10 explosive magma shells!
      h.maxShield = Math.max(h.maxShield, Math.round(300 * h.permHpMult));
      h.shield = h.maxShield;
      const rad = 7.8;
      this.spawnShockRing(h.x, h.z, rad, 0xff6b2b);
      this.spawnShockRing(h.x, h.z, rad * 0.52, 0xfef08a);
      this.callMeteorsForHunter(h, 7 + (h.perks['ignis_siege'] || 0) * 2, baseDmg * 1.65);
      this.applyRadialDamage(h, h.x, h.z, rad, baseDmg * 1.95, true, 1.6, 30);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + h.facing;
        this.spawnProjectile(h, a, baseDmg * 1.25, 19, 0xff6b2b, 2.6, true, 'orb', 24, 0, 0, 0, 1.0, {
          leaveLavaPool: i % 2 === 0,
        });
      }
      this.triggerFlashLight(h.x, h.z, 0xff6b2b, 7.5);
    } else if (h.heroId === 'celestia') {
      // Supernova Galactică: 8.6m cosmic blast + 6 astral meteors + 12 piercing star-comets + 40% skill cooldown refund!
      h.skillCooldown *= 0.6;
      const rad = 8.6 + (h.perks['celestia_nova'] || 0) * 1.0;
      this.spawnShockRing(h.x, h.z, rad, 0x818cf8);
      this.spawnShockRing(h.x, h.z, rad * 0.56, 0xfde047);
      this.callMeteorsForHunter(h, 6 + (h.perks['celestia_nova'] || 0) * 2, baseDmg * 1.6);
      this.applyRadialDamage(h, h.x, h.z, rad, baseDmg * 2.0, true, 2.4);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + h.facing;
        this.spawnProjectile(h, a, baseDmg * 1.3, 25, i % 2 === 0 ? 0x818cf8 : 0xfde047, 1.8, true, 'orb', 0, 0, 2, 1, 1.4, {
          piercing: true,
        });
      }
      this.triggerFlashLight(h.x, h.z, 0x818cf8, 7.5);
    }

    // Trigger Unique Hero + Pet Synergy Burst when player casts Ultimate [E]!
    if (h.isPlayer && this.activePet) {
      this.triggerHeroPetSynergy(h, this.activePet, baseDmg);
    }
  }

  private triggerHeroPetSynergy(h: HunterEntity, pet: ActivePetEntity, baseDmg: number) {
    const petDef = getPetDef(pet.petId);
    const evoMult = pet.level >= 10 ? 1.35 : 1.0;
    const synDmg = baseDmg * 0.9 * pet.powerMult * evoMult;
    const accentHex = new THREE.Color(petDef.accentHex).getHex();

    this.petSynergyBanner = `SINERGIE ${petDef.name.toUpperCase()}: ${petDef.synergyName.toUpperCase()}!`;
    this.petSynergyBannerTimer = 3.0;
    this.spawnShockRing(pet.x, pet.z, 5.4, accentHex);
    this.spawnParticles(pet.x, 1.3, pet.z, accentHex, 16, 1, 3.8);
    this.addFloatingText(pet.x, 2.4, pet.z, `SINERGIE: ${petDef.synergyName}!`, petDef.accentHex, true);

    if (pet.petId === 'pet_dragon') {
      this.callMeteorsForHunter(h, pet.level >= 10 ? 5 : 4, synDmg * 1.15);
    } else if (pet.petId === 'pet_wolf') {
      h.nyxCritBuffTimer = Math.max(h.nyxCritBuffTimer, 3.5);
      h.phantomBuffTimer = Math.max(h.phantomBuffTimer, 3.5);
      this.spawnSlashArc(h.x, h.z, h.facing, 0x38bdf8, 1.9);
      this.applyRadialDamage(h, h.x, h.z, 6.2, synDmg, true, 1.4);
    } else if (pet.petId === 'pet_wisp') {
      h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.28));
      h.maxShield = Math.max(h.maxShield, Math.round(220 * evoMult));
      h.shield = Math.min(h.maxShield, h.shield + Math.round(220 * evoMult));
      h.burnTimer = 0;
      h.poisonTimer = 0;
      h.slowTimer = 0;
    } else if (pet.petId === 'pet_owl') {
      this.triggerFrostNova(h, 8.0, synDmg * 1.1);
      for (const m of this.monsters) {
        if (m.alive && Math.hypot(m.x - h.x, m.z - h.z) <= 8.2 + m.radius) {
          m.freezeTimer = Math.max(m.freezeTimer, 2.2);
          m.slowTimer = Math.max(m.slowTimer, 3.5);
        }
      }
    } else if (pet.petId === 'pet_golem') {
      h.maxShield = Math.max(h.maxShield, Math.round(240 * evoMult));
      h.shield = Math.min(h.maxShield, h.shield + Math.round(240 * evoMult));
      const bonusGold = pet.level >= 10 ? 60 : 45;
      this.matchGold += bonusGold;
      h.goldCollected += bonusGold;
      this.applyRadialDamage(h, h.x, h.z, 6.8, synDmg * 1.15, true, 1.6);
    } else if (pet.petId === 'pet_falcon') {
      h.skillCooldown = 0;
      this.triggerSkyLightning(h, synDmg * 1.1, pet.level >= 10 ? 8 : 6);
    }
  }

  private getHunterBaseDamage(h: HunterEntity): number {
    const def = getHeroDef(h.heroId);
    const dmgPerk = 1 + (h.perks['u_damage'] || 0) * 0.22;
    const sanctBuff = h.sanctuaryBuffTimer > 0 ? 1 + 0.25 * (h.perks['u_sanctuary'] || 1) : 1;
    let territoryMult = 1;
    if (h.isPlayer) {
      let owned = 0;
      for (const cz of this.captureZones) {
        if (cz.owner === 'player') owned++;
      }
      territoryMult += owned * 0.12;
    }
    const gearDmgMult = h.isPlayer ? this.playerGearBonuses.dmgMult : 1;
    const crystalMult = h.crystalBuffTimer > 0 ? 1.24 : 1;
    const bloodMoonMult = this.lunarPhase === 'blood_moon' ? 1.2 : 1;
    const relicDmgMult =
      h.isPlayer
        ? (this.hasRelic('relic_vamp_blade') ? 1.24 : 1) * (this.hasRelic('relic_alch_vial') ? 1.16 : 1)
        : 1;
    return (
      def.baseDamage *
      h.permDamageMult *
      gearDmgMult *
      dmgPerk *
      sanctBuff *
      territoryMult *
      crystalMult *
      bloodMoonMult *
      relicDmgMult
    );
  }

  private callMeteorsForHunter(h: HunterEntity, count: number, damage: number) {
    const targets: Array<{ x: number; z: number }> = [];
    for (const m of this.monsters) {
      if (m.alive && Math.hypot(m.x - h.x, m.z - h.z) < 16) {
        targets.push({ x: m.x, z: m.z });
      }
    }
    for (const other of this.hunters) {
      if (other.alive && other.id !== h.id && Math.hypot(other.x - h.x, other.z - h.z) < 16) {
        targets.push({ x: other.x, z: other.z });
      }
    }

    for (let i = 0; i < count; i++) {
      let tx: number;
      let tz: number;
      if (i < targets.length) {
        tx = targets[i].x + (Math.random() - 0.5) * 1.4;
        tz = targets[i].z + (Math.random() - 0.5) * 1.4;
      } else {
        const a = Math.random() * Math.PI * 2;
        const d = 3.5 + Math.random() * 7.5;
        tx = h.x + Math.cos(a) * d;
        tz = h.z + Math.sin(a) * d;
      }
      this.spawnMeteor(h.id, tx, tz, damage, 3.6);
    }
  }

  private spawnMeteor(ownerId: string, x: number, z: number, damage: number, radius: number) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 2.2,
      roughness: 0.25,
    });
    const mesh = new THREE.Mesh(this.meteorGeo, mat);
    mesh.position.set(x, 16 + Math.random() * 4, z);
    this.scene.add(mesh);

    const warnMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const warningMesh = new THREE.Mesh(this.shockGeo, warnMat);
    warningMesh.rotation.x = -Math.PI / 2;
    warningMesh.position.set(x, 0.06, z);
    warningMesh.scale.setScalar(radius);
    this.scene.add(warningMesh);

    this.meteors.push({
      mesh,
      warningMesh,
      ownerId,
      x,
      y: mesh.position.y,
      z,
      vy: 28,
      damage,
      radius,
    });
  }

  private triggerSkyLightning(h: HunterEntity, damage: number, maxTargets: number) {
    const candidates: Array<{ x: number; z: number; monster?: MonsterEntity; hunter?: HunterEntity; dist: number }> = [];
    for (const m of this.monsters) {
      if (!m.alive) continue;
      const d = Math.hypot(m.x - h.x, m.z - h.z);
      if (d < 15) candidates.push({ x: m.x, z: m.z, monster: m, dist: d });
    }
    for (const other of this.hunters) {
      if (!other.alive || other.id === h.id) continue;
      const d = Math.hypot(other.x - h.x, other.z - h.z);
      if (d < 15) candidates.push({ x: other.x, z: other.z, hunter: other, dist: d });
    }
    candidates.sort((a, b) => a.dist - b.dist);
    const chosen = candidates.slice(0, maxTargets);
    if (chosen.length === 0) return;

    if (h.isPlayer) soundSynth.playLightning();

    let prevX = chosen[0].x;
    let prevY = 16;
    let prevZ = chosen[0].z;

    for (let i = 0; i < chosen.length; i++) {
      const t = chosen[i];
      this.spawnLightningBolt(prevX, prevY, prevZ, t.x, 1.0, t.z, 0x7dd3fc);
      this.spawnShockRing(t.x, t.z, 2.2, 0x38bdf8);
      this.spawnParticles(t.x, 1.1, t.z, 0x7dd3fc, 8);
      this.triggerFlashLight(t.x, t.z, 0x38bdf8, 5.5);

      if (t.monster) this.damageMonster(t.monster, damage, h, true);
      if (t.hunter) this.damageHunter(t.hunter, damage, h, true);

      prevX = t.x;
      prevY = 1.1;
      prevZ = t.z;
    }
  }

  private spawnLightningBolt(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    color: number,
  ) {
    const segments = 9;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const jitter = i === 0 || i === segments ? 0 : 0.55;
      pts.push(
        new THREE.Vector3(
          THREE.MathUtils.lerp(x1, x2, t) + (Math.random() - 0.5) * jitter,
          THREE.MathUtils.lerp(y1, y2, t) + (Math.random() - 0.5) * jitter * 0.6,
          THREE.MathUtils.lerp(z1, z2, t) + (Math.random() - 0.5) * jitter,
        ),
      );
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 1.0,
    });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.lightningBolts.push({ line, life: 0.24, maxLife: 0.24 });
  }

  private triggerFrostNova(h: HunterEntity, radius: number, damage: number) {
    if (h.isPlayer) soundSynth.playFrostNova();

    const gy = getArenaGroundHeight(this.activeArenaId, h.x, h.z);
    const group = new THREE.Group();
    group.position.set(h.x, gy, h.z);
    const spikeCount = 10;
    for (let i = 0; i < spikeCount; i++) {
      const a = (i / spikeCount) * Math.PI * 2;
      const spike = new THREE.Mesh(this.spikeGeo, this.frostIceMat);
      spike.position.set(Math.cos(a) * (radius * 0.62), 0.72, Math.sin(a) * (radius * 0.62));
      spike.rotation.z = -Math.cos(a) * 0.42;
      spike.rotation.x = Math.sin(a) * 0.42;
      group.add(spike);
    }
    this.scene.add(group);
    this.frostSpikes.push({ group, life: 0.65, maxLife: 0.65 });

    this.spawnShockRing(h.x, h.z, radius, 0x67e8f9);
    this.spawnParticles(h.x, gy + 0.8, h.z, 0xa5f3fc, 16);
    this.applyRadialDamage(h, h.x, h.z, radius, damage, false, 2.8);
  }

  private spawnSlashArc(x: number, z: number, angle: number, color: number, scale = 1.0) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(this.slashGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = -angle + Math.PI / 2;
    mesh.position.set(x, getArenaGroundHeight(this.activeArenaId, x, z) + 0.92, z);
    mesh.scale.setScalar(scale);
    this.scene.add(mesh);
    this.slashArcs.push({ mesh, life: 0.22, maxLife: 0.22, spinSpeed: 8.5 });
  }

  private triggerFlashLight(x: number, z: number, color: number, intensity: number) {
    if (!this.flashLight) return;
    this.flashLight.position.set(x, getArenaGroundHeight(this.activeArenaId, x, z) + 2.8, z);
    this.flashLight.color.setHex(color);
    this.flashLightIntensity = Math.max(this.flashLightIntensity, Math.min(2.8, intensity * 0.38));
  }

  private fireRadialDaggers(h: HunterEntity, count: number, dmgScale: number) {
    const dmg = this.getHunterBaseDamage(h) * dmgScale;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + h.facing;
      this.spawnProjectile(h, a, dmg, 20, 0xc084fc, 0, true, 'dagger');
    }
  }

  private getMonsterDisplayName(type: MonsterArchetype): string {
    return getBiomeRoster(this.activeArenaId).enemyNames[type] ?? type;
  }

  private checkMiniBossSpawnForLevel(playerLevel: number) {
    let mbType: MonsterArchetype | null = null;
    if (playerLevel === 3 && !this.spawnedMiniBossLevels.has(3)) {
      mbType = 'miniboss_ogre';
      this.spawnedMiniBossLevels.add(3);
    } else if (playerLevel === 5 && !this.spawnedMiniBossLevels.has(5)) {
      mbType = 'miniboss_lich';
      this.spawnedMiniBossLevels.add(5);
    } else if (playerLevel >= 7 && playerLevel % 2 === 1 && !this.spawnedMiniBossLevels.has(playerLevel)) {
      mbType = 'miniboss_titan';
      this.spawnedMiniBossLevels.add(playerLevel);
    }

    if (mbType) {
      this.spawnMonster(mbType);
      this.announcement = `MINI-BOSS APĂRUT: ${this.getMonsterDisplayName(mbType).toUpperCase()}!`;
      this.announcementTimer = 3.8;
      this.cameraShake = Math.max(this.cameraShake, 0.42);
      soundSynth.playUltimate();
    }
  }

  private spawnDestructibleProp() {
    if (this.destructibles.length >= 20) return;

    const kinds: DestructibleKind[] = ['rock', 'tree', 'tree', 'rock', 'pillar'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];

    let x = 0;
    let z = 0;
    let valid = false;
    const maxDist = Math.max(10, Math.min(this.arenaRadius - 3.5, this.stormRadius - 3.5));

    for (let attempt = 0; attempt < 18; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 6.2 + Math.random() * (maxDist - 6.2);
      const cx = Math.cos(angle) * dist;
      const cz = Math.sin(angle) * dist;

      let blocked = false;
      for (const m of this.monoliths) {
        if (Math.hypot(cx - m.position.x, cz - m.position.z) < 3.0) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        for (const hz of this.healingZones) {
          if (Math.hypot(cx - hz.visual.x, cz - hz.visual.z) < hz.visual.radius + 1.8) {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked) {
        for (const capZone of this.captureZones) {
          if (Math.hypot(cx - capZone.visual.x, cz - capZone.visual.z) < capZone.visual.radius + 1.8) {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked) {
        for (const existing of this.destructibles) {
          if (Math.hypot(cx - existing.x, cz - existing.z) < 3.2) {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked) {
        for (const h of this.hunters) {
          if (h.alive && Math.hypot(cx - h.x, cz - h.z) < 3.2) {
            blocked = true;
            break;
          }
        }
      }

      if (!blocked) {
        x = cx;
        z = cz;
        valid = true;
        break;
      }
    }

    if (!valid) return;

    const visual = buildDestructiblePropModel(
      kind,
      this.stoneTex,
      this.shadowTex,
      this.activeArenaId,
    );
    const propY = getArenaGroundHeight(this.activeArenaId, x, z);
    visual.root.position.set(x, propY, z);
    visual.root.rotation.y = Math.random() * Math.PI * 2;
    this.scene.add(visual.root);

    const maxHp = kind === 'pillar' ? 145 : kind === 'rock' ? 115 : 85;
    const radius = kind === 'pillar' ? 1.05 : kind === 'rock' ? 1.1 : 0.92;

    this.destructibles.push({
      id: `prop_${this.nextEntityId++}`,
      kind,
      visual,
      x,
      z,
      radius,
      hp: maxHp,
      maxHp,
      flashTimer: 0,
      wobbleTimer: 0,
      wobbleAngle: Math.random() * Math.PI * 2,
    });
  }

  private damageDestructible(index: number, amount: number, attacker: HunterEntity | null) {
    const prop = this.destructibles[index];
    if (!prop) return;

    const demoMult = attacker && (attacker.perks['u_demolisher'] || 0) > 0
      ? 1 + attacker.perks['u_demolisher'] * 1.2
      : 1;
    const finalDmg = amount * demoMult;
    prop.hp -= finalDmg;
    prop.flashTimer = 0.08;
    prop.wobbleTimer = 0.24;
    prop.wobbleAngle = Math.random() * Math.PI * 2;
    this.setFlash(prop.visual.flashMeshes, true);

    // Small chip particles on impact
    this.spawnParticles(prop.x, 0.9, prop.z, prop.visual.primaryDebrisColor, 4, 15, 2.8);

    if (prop.hp <= 0) {
      this.scene.remove(prop.visual.root);
      this.disposeObjectTree(prop.visual.root);
      this.destructibles.splice(index, 1);

      soundSynth.playShatter(prop.kind);
      this.spawnDebrisExplosion(
        prop.x,
        prop.z,
        prop.visual.primaryDebrisColor,
        prop.visual.secondaryDebrisColor,
        prop.kind,
      );
      this.spawnShockRing(prop.x, prop.z, 2.4, prop.visual.secondaryDebrisColor);
      this.spawnParticles(prop.x, 0.9, prop.z, prop.visual.primaryDebrisColor, 12, 14, 3.6);

      const demoStacks = attacker ? attacker.perks['u_demolisher'] || 0 : 0;
      const bonusLoot = demoStacks > 0 ? 1 : 0;
      const xpDrops = (prop.kind === 'pillar' ? 2 : 1) + bonusLoot;
      for (let i = 0; i < xpDrops; i++) {
        this.spawnPickup(
          'xp',
          prop.x + (Math.random() - 0.5) * 1.5,
          prop.z + (Math.random() - 0.5) * 1.5,
          16,
        );
      }
      if (Math.random() < 0.55 + bonusLoot * 0.3) {
        const desertGoldMult = this.activeArenaId === 'desert' ? 1.35 : 1.0;
        this.spawnPickup(
          'gold',
          prop.x + (Math.random() - 0.5) * 1.1,
          prop.z,
          Math.round((8 + demoStacks * 6) * desertGoldMult),
        );
      }
      if (Math.random() < 0.22 + bonusLoot * 0.2) {
        this.spawnPickup('heal', prop.x, prop.z + 0.4, 55);
      }

      if (attacker) {
        attacker.propsDestroyed += 1;
        attacker.score += 30;
        if (demoStacks > 0) {
          attacker.maxShield = Math.max(attacker.maxShield, 80 * demoStacks);
          attacker.shield = Math.min(attacker.maxShield, attacker.shield + 40 * demoStacks);
        }
        if (attacker.isPlayer) {
          this.cameraShake = Math.max(this.cameraShake, 0.16);
          this.addFloatingText(prop.x, 1.85, prop.z, '+30 DISTRUS!', '#cbd5e1', false);
        }
      }
    }
  }

  private spawnDebrisExplosion(
    x: number,
    z: number,
    primaryColor: number,
    secondaryColor: number,
    kind: DestructibleKind,
  ) {
    const count = kind === 'pillar' ? 12 : 10;
    for (let i = 0; i < count; i++) {
      if (this.debrisChunks.length > 90) {
        const old = this.debrisChunks.shift()!;
        this.scene.remove(old.mesh);
        (old.mesh.material as THREE.Material).dispose();
      }
      const isSecondary = i >= Math.floor(count * 0.55);
      const color = isSecondary ? secondaryColor : primaryColor;
      const geo = kind === 'tree' && !isSecondary ? this.debrisLogGeo : this.debrisRockGeo;
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.82,
        metalness: kind === 'pillar' ? 0.18 : 0.06,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const baseScale = 0.55 + Math.random() * 0.72;
      mesh.scale.set(
        baseScale * (0.75 + Math.random() * 0.5),
        baseScale * (0.75 + Math.random() * 0.5),
        baseScale * (0.75 + Math.random() * 0.5),
      );
      mesh.position.set(
        x + (Math.random() - 0.5) * 0.7,
        0.55 + Math.random() * 1.25,
        z + (Math.random() - 0.5) * 0.7,
      );
      mesh.castShadow = !this.isSoftwareGl;
      this.scene.add(mesh);

      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      const horizSpeed = 2.8 + Math.random() * 5.2;
      this.debrisChunks.push({
        mesh,
        vx: Math.cos(angle) * horizSpeed,
        vy: 4.5 + Math.random() * 4.8,
        vz: Math.sin(angle) * horizSpeed,
        rx: (Math.random() - 0.5) * 11,
        ry: (Math.random() - 0.5) * 11,
        rz: (Math.random() - 0.5) * 11,
        life: 1.55 + Math.random() * 0.65,
        maxLife: 2.2,
        baseScale,
      });
    }
  }

  private updateDestructiblesAndDebris(dt: number) {
    for (const prop of this.destructibles) {
      if (prop.flashTimer > 0) {
        prop.flashTimer -= dt;
        if (prop.flashTimer <= 0) {
          this.setFlash(prop.visual.flashMeshes, false);
        }
      }
      if (prop.wobbleTimer > 0) {
        prop.wobbleTimer -= dt;
        const mag = (prop.wobbleTimer / 0.24) * 0.14 * Math.sin(prop.wobbleTimer * 48);
        prop.visual.body.rotation.x = Math.cos(prop.wobbleAngle) * mag;
        prop.visual.body.rotation.z = Math.sin(prop.wobbleAngle) * mag;
        if (prop.wobbleTimer <= 0) {
          prop.visual.body.rotation.set(0, 0, 0);
        }
      }
    }

    for (let i = this.debrisChunks.length - 1; i >= 0; i--) {
      const ch = this.debrisChunks[i];
      ch.life -= dt;
      ch.vy -= 18.5 * dt;
      ch.mesh.position.x += ch.vx * dt;
      ch.mesh.position.y += ch.vy * dt;
      ch.mesh.position.z += ch.vz * dt;

      if (ch.mesh.position.y <= 0.16) {
        ch.mesh.position.y = 0.16;
        if (Math.abs(ch.vy) > 1.0) {
          ch.vy = -ch.vy * 0.42;
          ch.vx *= 0.72;
          ch.vz *= 0.72;
        } else {
          ch.vy = 0;
          ch.vx *= 0.84;
          ch.vz *= 0.84;
          ch.rx *= 0.82;
          ch.ry *= 0.82;
          ch.rz *= 0.82;
        }
      }

      ch.mesh.rotation.x += ch.rx * dt;
      ch.mesh.rotation.y += ch.ry * dt;
      ch.mesh.rotation.z += ch.rz * dt;

      if (ch.life < 0.45) {
        const s = Math.max(0.01, (ch.life / 0.45) * ch.baseScale);
        ch.mesh.scale.setScalar(s);
      }

      if (ch.life <= 0) {
        this.scene.remove(ch.mesh);
        (ch.mesh.material as THREE.Material).dispose();
        this.debrisChunks.splice(i, 1);
      }
    }
  }

  private resolvePropCollision(entity: { x: number; z: number }, entityRadius: number) {
    for (const prop of this.destructibles) {
      const dx = entity.x - prop.x;
      const dz = entity.z - prop.z;
      const dist = Math.hypot(dx, dz);
      const minD = prop.radius + entityRadius;
      if (dist < minD && dist > 0.001) {
        entity.x = prop.x + (dx / dist) * minD;
        entity.z = prop.z + (dz / dist) * minD;
      }
    }
  }

  private spawnMonster(forceType?: MonsterArchetype, customX?: number, customZ?: number) {
    const isSpecial =
      forceType === 'boss' ||
      forceType === 'miniboss_ogre' ||
      forceType === 'miniboss_lich' ||
      forceType === 'miniboss_titan';
    if (this.monsters.length >= 24 && !isSpecial) return;

    const player = this.hunters.find((h) => h.isPlayer);
    const pLevel = player?.level ?? 1;
    const biomeRoster = getBiomeRoster(this.activeArenaId);

    // Biome-specific regular enemy pool scaled dynamically with hero level & match time!
    const pool: MonsterArchetype[] = biomeRoster.regularPool.slice(0, 3);
    if (pLevel >= 2 || this.matchElapsed > 16) pool.push(...biomeRoster.regularPool.slice(2, 5));
    if (pLevel >= 3 || this.matchElapsed > 30) pool.push(...biomeRoster.regularPool);
    if (pLevel >= 4 || this.matchElapsed > 45) pool.push('wyvern', 'golem');
    if (pLevel >= 5 || this.matchElapsed > 60) pool.push('shadowknight', 'shadowknight');

    const type = forceType ?? pool[Math.floor(Math.random() * pool.length)];

    let x = customX ?? 0;
    let z = customZ ?? 0;
    if (customX === undefined || customZ === undefined) {
      if (type === 'boss') {
        x = this.mobaLayout.baronPit.x;
        z = this.mobaLayout.baronPit.z;
      } else if (type.startsWith('miniboss_') && player && player.alive) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 12 + Math.random() * 4;
        x = player.x + Math.cos(angle) * dist;
        z = player.z + Math.sin(angle) * dist;
        const dCenter = Math.hypot(x, z);
        const maxR = Math.min(this.arenaRadius - 3, this.stormRadius - 3);
        if (dCenter > maxR) {
          x = (x / dCenter) * maxR;
          z = (z / dCenter) * maxR;
        }
      } else {
        const angle = Math.random() * Math.PI * 2;
        const maxDist = Math.max(9, Math.min(this.arenaRadius - 3, this.stormRadius - 3));
        const dist = 7 + Math.random() * (maxDist - 7);
        x = Math.cos(angle) * dist;
        z = Math.sin(angle) * dist;
      }
    }

    const rig = buildMonsterModel(type, this.shadowTex, this.activeArenaId, this.armorTex, this.stoneSet);
    const monY = getArenaGroundHeight(this.activeArenaId, x, z);
    rig.root.position.set(x, monY, z);
    this.scene.add(rig.root);

    const waveScale = 1 + this.matchElapsed * 0.011 + (pLevel - 1) * 0.08;
    const statsTable: Record<
      MonsterArchetype,
      { hp: number; dmg: number; spd: number; rad: number; score: number; xp: number }
    > = {
      goblin: { hp: 105, dmg: 17, spd: 4.1, rad: 0.65, score: 25, xp: 2 },
      wolf: { hp: 155, dmg: 24, spd: 5.5, rad: 0.78, score: 40, xp: 3 },
      skeleton: { hp: 190, dmg: 28, spd: 4.6, rad: 0.76, score: 55, xp: 3 },
      golem: { hp: 330, dmg: 38, spd: 2.9, rad: 1.05, score: 85, xp: 5 },
      wyvern: { hp: 250, dmg: 36, spd: 5.9, rad: 0.96, score: 95, xp: 5 },
      shadowknight: { hp: 410, dmg: 44, spd: 4.4, rad: 0.98, score: 130, xp: 6 },
      miniboss_ogre: { hp: 1180, dmg: 52, spd: 3.4, rad: 1.38, score: 340, xp: 11 },
      miniboss_lich: { hp: 1480, dmg: 58, spd: 3.7, rad: 1.35, score: 420, xp: 13 },
      miniboss_titan: { hp: 1850, dmg: 68, spd: 3.3, rad: 1.52, score: 520, xp: 15 },
      boss: { hp: 2450, dmg: 68, spd: 3.5, rad: 1.65, score: 650, xp: 16 },
    };
    const stats = statsTable[type];

    if (type.startsWith('miniboss_') || type === 'boss') {
      const mbColor = biomeRoster.palette.accent;
      this.spawnShockRing(x, z, type === 'boss' ? 7.2 : 5.5, mbColor);
      this.spawnParticles(x, 1.4, z, mbColor, type === 'boss' ? 24 : 18);
      this.triggerFlashLight(x, z, mbColor, type === 'boss' ? 7.5 : 6.0);
    }

    const minionRole: MonsterEntity['minionRole'] =
      type === 'boss'
        ? 'boss'
        : type === 'skeleton' || type === 'wyvern' || type === 'miniboss_lich'
          ? 'caster'
          : type === 'golem' || type === 'shadowknight' || type === 'miniboss_ogre' || type === 'miniboss_titan'
            ? 'charger'
            : 'swarmer';

    this.monsters.push({
      id: `m_${this.nextEntityId++}`,
      type,
      rig,
      x,
      z,
      vx: 0,
      vz: 0,
      facing: Math.random() * Math.PI * 2,
      radius: stats.rad,
      hp: Math.round(stats.hp * waveScale),
      maxHp: Math.round(stats.hp * waveScale),
      damage: Math.round(stats.dmg * (1 + this.matchElapsed * 0.0055)),
      speed: stats.spd,
      scoreValue: stats.score,
      xpCount: stats.xp,
      alive: true,
      attackCooldown: 0.65,
      windupTimer: 0,
      flashTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      poisonTimer: 0,
      poisonDps: 0,
      slowTimer: 0,
      freezeTimer: 0,
      frostStacks: 0,
      lastAttackerId: null,
      minionRole,
      roleCooldown: 1.6 + Math.random() * 1.4,
      chargeTimer: 0,
      chargeDirX: 0,
      chargeDirZ: 1,
      bossSummonPhase: 0,
      phaseShieldHp: 0,
      phaseShieldMaxHp: 0,
      shieldPhaseTriggered: 0,
    });
  }

  private spawnChest() {
    if (this.chests.length >= 4) return;
    const angle = Math.random() * Math.PI * 2;
    const maxSafeDist = Math.max(2.5, Math.min(this.arenaRadius - 5, this.stormRadius - 4));
    const minDist = Math.min(6, maxSafeDist * 0.4);
    const dist = minDist + Math.random() * Math.max(0.5, maxSafeDist - minDist);
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;

    const group = new THREE.Group();
    group.position.set(x, getArenaGroundHeight(this.activeArenaId, x, z), z);
    group.add(createContactShadowTextureMesh(this.shadowTex, 0.88));

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x623015,
      map: this.armorTex.leatherMap,
      normalMap: this.armorTex.leatherNormalMap,
      roughness: 0.86,
    });
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9a430,
      map: this.armorTex.armorMap,
      normalMap: this.armorTex.normalMap,
      emissive: 0xb45309,
      emissiveIntensity: 0.36,
      roughness: 0.34,
      metalness: 0.88,
      clearcoat: 0.12,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.72, 0.85), woodMat);
    base.position.y = 0.36;
    base.castShadow = true;
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.44, 1.14, 8, 1, false, 0, Math.PI),
      goldMat,
    );
    lid.rotation.z = Math.PI / 2;
    lid.rotation.y = Math.PI / 2;
    lid.position.y = 0.72;
    const lock = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), goldMat);
    lock.position.set(0, 0.65, 0.48);
    // Subtle golden sky-beacon pillar so Royal Treasure Chests are readable without glare
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.56, 7.5, 10, 1, true), beaconMat);
    beacon.position.y = 3.9;
    group.add(base, lid, lock, beacon);
    this.scene.add(group);

    this.chests.push({
      mesh: group,
      x,
      z,
      hp: 150,
      maxHp: 150,
      flashTimer: 0,
    });
  }

  private spawnPickup(kind: 'xp' | 'gold' | 'heal', x: number, z: number, value: number) {
    if (this.pickups.length > 90) return;
    const color =
      kind === 'xp' ? 0x38bdf8 : kind === 'gold' ? 0xfbbf24 : 0x10b981;
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.68,
      roughness: 0.28,
      metalness: 0.35,
    });
    const mesh = new THREE.Mesh(this.gemGeo, mat);
    mesh.position.set(x, getArenaGroundHeight(this.activeArenaId, x, z) + 0.42, z);
    if (kind === 'gold') mesh.scale.set(1.15, 0.75, 1.15);
    this.scene.add(mesh);

    this.pickups.push({
      mesh,
      kind,
      x,
      z,
      value,
      life: 24,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  private spawnProjectile(
    owner: HunterEntity,
    angle: number,
    damage: number,
    speed: number,
    color: number,
    aoeRadius: number,
    isCrit: boolean,
    shape: 'arrow' | 'orb' | 'dagger' | 'axe',
    burnDps = 0,
    poisonDps = 0,
    ricochets = 0,
    chains = 0,
    applySlow = 0,
    opts?: {
      piercing?: boolean;
      leaveLavaPool?: boolean;
      applyFrostStack?: boolean;
      nyxMark?: boolean;
      boomerang?: {
        returning: boolean;
        startX: number;
        startZ: number;
        maxDist: number;
        spinSpeed: number;
      };
    },
  ) {
    const geo =
      shape === 'arrow'
        ? this.arrowGeo
        : shape === 'dagger'
          ? this.daggerGeo
          : shape === 'axe'
            ? this.axeProjGeo
            : this.orbGeo;
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.85,
      roughness: 0.26,
      metalness: shape === 'axe' ? 0.72 : 0.2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    const sx = owner.x + Math.sin(angle) * 0.72;
    const sz = owner.z + Math.cos(angle) * 0.72;
    mesh.position.set(sx, getArenaGroundHeight(this.activeArenaId, sx, sz) + 0.96, sz);
    mesh.rotation.y = angle;
    if (shape === 'arrow') mesh.rotation.x = Math.PI / 2;
    if (shape === 'axe') mesh.rotation.x = Math.PI / 2;
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      ownerId: owner.id,
      x: sx,
      y: 0.96,
      z: sz,
      vx: Math.sin(angle) * speed,
      vz: Math.cos(angle) * speed,
      damage,
      isCrit,
      radius: shape === 'axe' ? 0.56 : shape === 'orb' ? 0.46 : 0.34,
      life: opts?.boomerang ? 2.1 : 1.2,
      aoeRadius,
      ricochetsLeft: ricochets,
      chainLeft: chains,
      applyBurn: burnDps,
      applyPoison: poisonDps,
      applySlow,
      trailColor: color,
      trailAccum: 0,
      hitIds: new Set<string>(),
      piercing: Boolean(opts?.piercing),
      leaveLavaPool: Boolean(opts?.leaveLavaPool),
      applyFrostStack: Boolean(opts?.applyFrostStack),
      nyxMark: Boolean(opts?.nyxMark),
      boomerang: opts?.boomerang,
    });
  }

  private spawnHazardZone(
    ownerId: string,
    kind: 'lava' | 'blizzard' | 'sandstorm' | 'venom',
    x: number,
    z: number,
    radius: number,
    duration: number,
    dps: number,
  ) {
    if (this.hazardZones.length >= 10) {
      const oldest = this.hazardZones.shift()!;
      this.scene.remove(oldest.mesh, oldest.ring);
      oldest.mat.dispose();
      oldest.ringMat.dispose();
    }
    const baseColor =
      kind === 'lava'
        ? 0xea580c
        : kind === 'blizzard'
          ? 0x38bdf8
          : kind === 'sandstorm'
            ? 0xd97706
            : 0x10b981;
    const ringColor =
      kind === 'lava'
        ? 0xfbbf24
        : kind === 'blizzard'
          ? 0xbae6fd
          : kind === 'sandstorm'
            ? 0xfde047
            : 0x6ee7b7;
    const gy = getArenaGroundHeight(this.activeArenaId, x, z);
    const mat = new THREE.MeshBasicMaterial({
      color: baseColor,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(this.hazardGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, gy + 0.05, z);
    mesh.scale.setScalar(radius);

    const ringMat = new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(this.shockGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, gy + 0.065, z);
    ring.scale.setScalar(radius);

    this.scene.add(mesh, ring);
    this.hazardZones.push({
      mesh,
      ring,
      mat,
      ringMat,
      ownerId,
      kind,
      x,
      z,
      radius,
      life: duration,
      maxLife: duration,
      dps,
      tickAccum: 0.15,
    });
  }

  private spawnEnemyBolt(m: MonsterEntity, angle: number, color: number, speed = 13.5, damageMult = 0.85) {
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.95,
      roughness: 0.24,
      metalness: 0.22,
    });
    const mesh = new THREE.Mesh(this.orbGeo, mat);
    const sx = m.x + Math.sin(angle) * (m.radius + 0.45);
    const sz = m.z + Math.cos(angle) * (m.radius + 0.45);
    mesh.position.set(sx, getArenaGroundHeight(this.activeArenaId, sx, sz) + 1.05, sz);
    mesh.scale.setScalar(m.type.startsWith('miniboss_') || m.type === 'boss' ? 1.35 : 0.95);
    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      ownerId: m.id,
      x: sx,
      y: 1.05,
      z: sz,
      vx: Math.sin(angle) * speed,
      vz: Math.cos(angle) * speed,
      damage: Math.round(m.damage * damageMult),
      isCrit: false,
      radius: m.type.startsWith('miniboss_') || m.type === 'boss' ? 0.52 : 0.38,
      life: 1.85,
      aoeRadius: 0,
      ricochetsLeft: 0,
      chainLeft: 0,
      applyBurn: this.activeArenaId === 'volcano' ? 10 : 0,
      applyPoison: this.activeArenaId === 'swamp' || this.activeArenaId === 'crypt' ? 10 : 0,
      applySlow: this.activeArenaId === 'frost' || m.type === 'miniboss_lich' ? 1.4 : 0,
      trailColor: color,
      trailAccum: 0,
      hitIds: new Set<string>(),
      piercing: false,
      leaveLavaPool: false,
      applyFrostStack: false,
      nyxMark: false,
      isEnemyBolt: true,
    });
  }

  private spawnFireSpiritMinion(owner: HunterEntity, x: number, z: number, damage: number) {
    if (this.minions.length >= 10) return;
    const group = new THREE.Group();
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0xfde047,
      emissive: 0xea580c,
      emissiveIntensity: 0.85,
      roughness: 0.28,
      clearcoat: 0.25,
    });
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xc2410c,
      emissiveIntensity: 0.72,
      roughness: 0.35,
    });
    const core = new THREE.Mesh(this.minionBodyGeo, coreMat);
    core.position.y = 0.72;
    const flame = new THREE.Mesh(this.minionFlameGeo, flameMat);
    flame.position.y = 1.12;
    const wingGeo = new THREE.BoxGeometry(0.42, 0.06, 0.2);
    const lWing = new THREE.Mesh(wingGeo, flameMat);
    lWing.position.set(-0.34, 0.78, -0.05);
    const rWing = new THREE.Mesh(wingGeo, flameMat);
    rWing.position.set(0.34, 0.78, -0.05);
    group.add(core, flame, lWing, rWing);
    group.position.set(x, getArenaGroundHeight(this.activeArenaId, x, z), z);
    this.scene.add(group);
    this.spawnShockRing(x, z, 1.8, 0xf97316);

    this.minions.push({
      mesh: group,
      ownerId: owner.id,
      kind: 'fire',
      x,
      z,
      speed: 9.6,
      damage,
      life: 7.5,
      maxLife: 7.5,
      bobPhase: Math.random() * Math.PI * 2,
      limbs: [lWing, rWing],
    });
  }

  private spawnSpiderMinion(owner: HunterEntity, x: number, z: number, damage: number) {
    if (this.minions.length >= 10) return;
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e1b2e,
      map: this.armorTex.bossChitinMap,
      normalMap: this.armorTex.bossChitinNormalMap,
      roughness: 0.56,
      metalness: 0.22,
      clearcoat: 0.14,
    });
    const venomMat = new THREE.MeshPhysicalMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.82,
      roughness: 0.24,
      clearcoat: 0.32,
    });
    const abdomen = new THREE.Mesh(this.minionBodyGeo, bodyMat);
    abdomen.scale.set(0.95, 0.72, 1.18);
    abdomen.position.set(0, 0.38, -0.14);
    const head = new THREE.Mesh(this.minionBodyGeo, bodyMat);
    head.scale.set(0.62, 0.56, 0.65);
    head.position.set(0, 0.34, 0.22);
    const glowMark = new THREE.Mesh(this.minionFlameGeo, venomMat);
    glowMark.scale.set(0.75, 0.52, 0.75);
    glowMark.position.set(0, 0.56, -0.14);

    // 6 Articulated spider legs that scuttle during movement
    const legGeo = new THREE.BoxGeometry(0.36, 0.055, 0.06);
    const limbs: THREE.Object3D[] = [];
    for (const side of [-1, 1]) {
      for (let idx = -1; idx <= 1; idx++) {
        const legPivot = new THREE.Group();
        legPivot.position.set(side * 0.2, 0.3, idx * 0.18);
        const legMesh = new THREE.Mesh(legGeo, bodyMat);
        legMesh.position.set(side * 0.18, -0.1, 0);
        legMesh.rotation.z = -side * 0.45;
        legPivot.add(legMesh);
        group.add(legPivot);
        limbs.push(legPivot);
      }
    }
    group.add(abdomen, head, glowMark);
    group.position.set(x, getArenaGroundHeight(this.activeArenaId, x, z), z);
    this.scene.add(group);
    this.spawnShockRing(x, z, 1.5, 0x10b981);

    this.minions.push({
      mesh: group,
      ownerId: owner.id,
      kind: 'spider',
      x,
      z,
      speed: 11.0,
      damage,
      life: 8.2,
      maxLife: 8.2,
      bobPhase: Math.random() * Math.PI * 2,
      limbs,
    });
  }

  private spawnScarabMinion(owner: HunterEntity, x: number, z: number, damage: number) {
    if (this.minions.length >= 10) return;
    const group = new THREE.Group();
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xd4a438,
      map: this.armorTex.armorMap,
      normalMap: this.armorTex.normalMap,
      roughness: 0.34,
      metalness: 0.88,
      clearcoat: 0.12,
    });
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.78,
      roughness: 0.24,
      clearcoat: 0.32,
    });
    const shell = new THREE.Mesh(this.minionBodyGeo, goldMat);
    shell.scale.set(0.95, 0.62, 1.24);
    shell.position.set(0, 0.56, 0);
    const coreGem = new THREE.Mesh(this.minionFlameGeo, gemMat);
    coreGem.scale.set(0.65, 0.48, 0.65);
    coreGem.position.set(0, 0.72, 0.05);
    const wingGeo = new THREE.BoxGeometry(0.46, 0.04, 0.22);
    const lWing = new THREE.Mesh(wingGeo, gemMat);
    lWing.position.set(-0.34, 0.64, -0.05);
    const rWing = new THREE.Mesh(wingGeo, gemMat);
    rWing.position.set(0.34, 0.64, -0.05);
    group.add(shell, coreGem, lWing, rWing);
    group.position.set(x, getArenaGroundHeight(this.activeArenaId, x, z), z);
    this.scene.add(group);
    this.spawnShockRing(x, z, 1.6, 0xf59e0b);

    this.minions.push({
      mesh: group,
      ownerId: owner.id,
      kind: 'scarab',
      x,
      z,
      speed: 10.8,
      damage,
      life: 7.8,
      maxLife: 7.8,
      bobPhase: Math.random() * Math.PI * 2,
      limbs: [lWing, rWing],
    });
  }

  private getParticleMaterial(color: number): THREE.MeshBasicMaterial {
    let mat = this.particleMats.get(color);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color });
      this.particleMats.set(color, mat);
    }
    return mat;
  }

  private spawnParticles(
    x: number,
    y: number,
    z: number,
    color: number,
    count: number,
    gravity = 14,
    riseSpeed = 3.2,
  ) {
    if (this.particles.length > this.maxParticles) return;
    const mat = this.getParticleMaterial(color);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      const a = Math.random() * Math.PI * 2;
      const spd = gravity < 0 ? 0.4 + Math.random() * 1.2 : 2.5 + Math.random() * 5.8;
      this.particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: riseSpeed + Math.random() * 3.5,
        vz: Math.sin(a) * spd,
        life: 0.38 + Math.random() * 0.28,
        maxLife: 0.62,
        scale: 0.55 + Math.random() * 0.85,
        gravity,
      });
    }
  }

  private spawnCritParticles(x: number, y: number, z: number, accentColor = 0xfbbf24) {
    if (this.particles.length > this.maxParticles + 36) return;
    const goldMat = this.getParticleMaterial(accentColor);
    const whiteMat = this.getParticleMaterial(0xffffff);
    const sparkMat = this.getParticleMaterial(0xfef08a);

    // 1. Explosive 3D faceted crit starburst shards
    const shardCount = this.isSoftwareGl ? 6 : 12;
    for (let i = 0; i < shardCount; i++) {
      const mesh = new THREE.Mesh(this.critShardGeo, i % 3 === 0 ? whiteMat : goldMat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      const a = (i / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = 4.6 + Math.random() * 5.2;
      this.particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 3.4 + Math.random() * 4.2,
        vz: Math.sin(a) * spd,
        life: 0.42 + Math.random() * 0.24,
        maxLife: 0.66,
        scale: 0.78 + Math.random() * 0.65,
        gravity: 16,
        rotX: (Math.random() - 0.5) * 18,
        rotY: (Math.random() - 0.5) * 18,
        rotZ: (Math.random() - 0.5) * 18,
      });
    }

    // 2. High-velocity radial metallic spark needles
    const sparkCount = this.isSoftwareGl ? 4 : 8;
    for (let i = 0; i < sparkCount; i++) {
      const mesh = new THREE.Mesh(this.sparkGeo, sparkMat);
      const a = (i / sparkCount) * Math.PI * 2 + Math.random() * 0.4;
      mesh.position.set(x, y, z);
      mesh.rotation.set(Math.PI / 2, a, 0);
      this.scene.add(mesh);
      const spd = 7.5 + Math.random() * 4.5;
      this.particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 1.8 + Math.random() * 2.4,
        vz: Math.sin(a) * spd,
        life: 0.26 + Math.random() * 0.14,
        maxLife: 0.4,
        scale: 0.9 + Math.random() * 0.5,
        gravity: 9,
        rotX: 12,
        rotY: 14,
      });
    }

    this.spawnShockRing(x, z, 2.35, accentColor);
    this.triggerFlashLight(x, z, accentColor, 5.2);
    this.chromaticPulse = Math.max(this.chromaticPulse, 0.0026);
  }

  private spawnUltimateParticles(h: HunterEntity) {
    const def = getHeroDef(h.heroId);
    const primaryHex = new THREE.Color(def.accentHex).getHex();
    const gy = getArenaGroundHeight(this.activeArenaId, h.x, h.z);
    const secondaryHex =
      h.heroId === 'lyra' || h.heroId === 'drako' || h.heroId === 'bram' || h.heroId === 'valen'
        ? 0xfef08a
        : h.heroId === 'sylva' || h.heroId === 'thorne' || h.heroId === 'zephyr'
          ? 0xe0f2fe
          : h.heroId === 'anubis'
            ? 0x06b6d4
            : 0xf5d0fe;

    const primMat = this.getParticleMaterial(primaryHex);
    const secMat = this.getParticleMaterial(secondaryHex);
    const density = this.isSoftwareGl ? 0.5 : 1.0;

    // Hero-Unique Signature 3D Ultimate Choreography (zero copy-paste effects across all 11 heroes!)
    if (h.heroId === 'kael') {
      // Sky-falling emerald arrow columns around Kael
      const cols = Math.round(14 * density);
      for (let i = 0; i < cols; i++) {
        const a = (i / cols) * Math.PI * 2;
        const r = 2.0 + (i % 3) * 1.4;
        const mesh = new THREE.Mesh(this.ultRibbonGeo, i % 2 === 0 ? primMat : secMat);
        mesh.position.set(h.x + Math.cos(a) * r, gy + 5.6 + (i % 3), h.z + Math.sin(a) * r);
        this.scene.add(mesh);
        this.particles.push({
          mesh,
          vx: 0,
          vy: -13.5,
          vz: 0,
          life: 0.45 + (i % 3) * 0.08,
          maxLife: 0.65,
          scale: 1.25,
          gravity: 16,
          rotX: 0,
          rotY: 6,
          rotZ: 0,
        });
      }
    } else if (h.heroId === 'bram') {
      // Twin blazing horizontal whirlwind axe rings
      this.spawnSlashArc(h.x, h.z, h.facing, 0xf97316, 2.6);
      this.spawnSlashArc(h.x, h.z, h.facing + Math.PI, 0xfef08a, 2.4);
      const count = Math.round(22 * density);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const mesh = new THREE.Mesh(this.critShardGeo, i % 2 === 0 ? primMat : secMat);
        mesh.position.set(h.x + Math.cos(a) * 1.8, gy + 0.9, h.z + Math.sin(a) * 1.8);
        this.scene.add(mesh);
        this.particles.push({
          mesh,
          vx: Math.cos(a) * 4.5,
          vy: 1.8 + Math.random() * 1.8,
          vz: Math.sin(a) * 4.5,
          life: 0.68,
          maxLife: 0.68,
          scale: 1.3,
          gravity: 4,
          rotX: 12,
          rotY: 18,
          rotZ: 12,
          spiralSpeed: 10.5,
          orbitAngle: a,
          orbitRadius: 2.6,
          originX: h.x,
          originZ: h.z,
        });
      }
    } else if (h.heroId === 'lyra') {
      // Towering Rising Phoenix Flame Pillar
      const count = Math.round(26 * density);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const mesh = new THREE.Mesh(this.ultRibbonGeo, i % 3 === 0 ? secMat : primMat);
        mesh.position.set(h.x + Math.cos(a) * 1.2, gy + 0.25, h.z + Math.sin(a) * 1.2);
        this.scene.add(mesh);
        this.particles.push({
          mesh,
          vx: Math.cos(a) * 1.2,
          vy: 7.2 + Math.random() * 4.5,
          vz: Math.sin(a) * 1.2,
          life: 0.85,
          maxLife: 0.85,
          scale: 1.35,
          gravity: -2.2,
          rotX: 5,
          rotY: 14,
          rotZ: 5,
          spiralSpeed: 7.5,
          orbitAngle: a,
          orbitRadius: 1.5 + (i % 3) * 0.55,
          originX: h.x,
          originZ: h.z,
        });
      }
    } else if (h.heroId === 'nyx') {
      // Shadow Phantom Star-Cross Slashes + Violet Smoke Implosion
      for (let k = 0; k < 4; k++) {
        this.spawnSlashArc(h.x, h.z, h.facing + (k * Math.PI) / 2, k % 2 === 0 ? 0xc084fc : 0xe879f9, 2.2);
      }
      this.spawnParticles(h.x, gy + 1.1, h.z, 0xa855f7, Math.round(26 * density), -1.5, 4.2);
    } else if (h.heroId === 'thorne') {
      // Hexagonal High-Voltage Tesla Fortress Dome
      for (let i = 0; i < 6; i++) {
        const a1 = (i / 6) * Math.PI * 2;
        const a2 = ((i + 1) / 6) * Math.PI * 2;
        const r = 3.8;
        this.spawnLightningBolt(
          h.x + Math.cos(a1) * r,
          gy + 1.3,
          h.z + Math.sin(a1) * r,
          h.x + Math.cos(a2) * r,
          gy + 1.3,
          h.z + Math.sin(a2) * r,
          0x38bdf8,
        );
        this.spawnLightningBolt(h.x, gy + 2.4, h.z, h.x + Math.cos(a1) * r, gy + 0.4, h.z + Math.sin(a1) * r, 0xe0f2fe);
      }
    } else if (h.heroId === 'sylva') {
      // Expanding Ring of Crystalline Frost Spikes
      const spikes = Math.round(18 * density);
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2;
        const mesh = new THREE.Mesh(this.critShardGeo, i % 2 === 0 ? primMat : secMat);
        mesh.position.set(h.x + Math.cos(a) * 2.2, gy + 0.35, h.z + Math.sin(a) * 2.2);
        this.scene.add(mesh);
        this.particles.push({
          mesh,
          vx: Math.cos(a) * 7.8,
          vy: 5.5 + (i % 3) * 1.4,
          vz: Math.sin(a) * 7.8,
          life: 0.72,
          maxLife: 0.72,
          scale: 1.55,
          gravity: 11,
          rotX: 4,
          rotY: 10,
          rotZ: 4,
        });
      }
    } else if (h.heroId === 'drako') {
      // Draconic Wing-Spread Molten Crater & Flame Shockwave
      this.spawnSlashArc(h.x, h.z, h.facing, 0xef4444, 2.75);
      this.spawnParticles(h.x, gy + 1.6, h.z, 0xf97316, Math.round(28 * density), 12, 6.2);
      this.spawnParticles(h.x, gy + 0.6, h.z, 0xfef08a, Math.round(16 * density), 8, 5.0);
    } else if (h.heroId === 'zephyr') {
      // Zeus Sky-Crown of 8 Vertical Thunderbolts
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const tx = h.x + Math.cos(a) * 3.2;
        const tz = h.z + Math.sin(a) * 3.2;
        this.spawnLightningBolt(tx, gy + 11.5, tz, tx, gy + 0.25, tz, i % 2 === 0 ? 0x818cf8 : 0xe0f2fe);
      }
    } else if (h.heroId === 'vespera') {
      // Rising Emerald & Violet Necromantic Web-Spore Dome
      const count = Math.round(24 * density);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const mesh = new THREE.Mesh(this.critShardGeo, i % 2 === 0 ? primMat : secMat);
        mesh.position.set(h.x + Math.cos(a) * 2.5, gy + 0.2, h.z + Math.sin(a) * 2.5);
        this.scene.add(mesh);
        this.particles.push({
          mesh,
          vx: Math.cos(a) * 3.2,
          vy: 3.4 + Math.random() * 2.4,
          vz: Math.sin(a) * 3.2,
          life: 0.88,
          maxLife: 0.88,
          scale: 1.15,
          gravity: -1.6,
          rotX: 8,
          rotY: 14,
          rotZ: 6,
          spiralSpeed: -6.5,
          orbitAngle: a,
          orbitRadius: 2.8,
          originX: h.x,
          originZ: h.z,
        });
      }
    } else if (h.heroId === 'valen') {
      // Towering Golden Cathedral Light Pillar + Consecration Ring
      this.spawnLightningBolt(h.x, gy + 13.5, h.z, h.x, gy + 0.2, h.z, 0xfde047);
      this.spawnLightningBolt(h.x + 0.35, gy + 12.5, h.z, h.x + 0.35, gy + 0.2, h.z, 0xffffff);
      this.spawnParticles(h.x, gy + 0.6, h.z, 0xfef08a, Math.round(28 * density), -3.5, 6.2);
    } else if (h.heroId === 'kurogane') {
      // Ronin Cross-Cut Sakura Steel Storm: 6 interlaced crimson crescent arcs + drifting cherry petals
      for (let k = 0; k < 6; k++) {
        this.spawnSlashArc(h.x, h.z, h.facing + (k * Math.PI) / 3, k % 2 === 0 ? 0xf43f5e : 0xfda4af, 2.55);
      }
      this.spawnParticles(h.x, gy + 1.2, h.z, 0xfda4af, Math.round(30 * density), -2.0, 5.6);
    } else if (h.heroId === 'aurelia') {
      // Seraphim Archangel 6-Pillar Heavenly Choir Halo
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const tx = h.x + Math.cos(a) * 2.8;
        const tz = h.z + Math.sin(a) * 2.8;
        this.spawnLightningBolt(tx, gy + 13.0, tz, tx, gy + 0.2, tz, i % 2 === 0 ? 0xfde047 : 0xffffff);
      }
      this.spawnParticles(h.x, gy + 1.3, h.z, 0xfef08a, Math.round(28 * density), -3.2, 5.8);
    } else if (h.heroId === 'mordekai') {
      // Abyssal Singularity: Inward-spiraling violet soul-wraith vortex + twin scythe arcs
      this.spawnSlashArc(h.x, h.z, h.facing, 0x9333ea, 2.8);
      this.spawnSlashArc(h.x, h.z, h.facing + Math.PI, 0xc084fc, 2.5);
      this.spawnParticles(h.x, gy + 1.0, h.z, 0xc084fc, Math.round(32 * density), -2.6, 5.0);
    } else if (h.heroId === 'ignis') {
      // Volcanic Forge Eruption: twin magma geysers + glowing iron slag shower
      this.spawnParticles(h.x, gy + 1.2, h.z, 0xff6b2b, Math.round(34 * density), 14, 6.8);
      this.spawnParticles(h.x, gy + 0.6, h.z, 0xfef08a, Math.round(18 * density), 10, 5.4);
    } else if (h.heroId === 'celestia') {
      // Galactic Supernova Spiral: rotating golden-indigo starlight ribbons
      this.spawnLightningBolt(h.x, gy + 13.5, h.z, h.x, gy + 0.2, h.z, 0x818cf8);
      this.spawnParticles(h.x, gy + 1.3, h.z, 0xa5b4fc, Math.round(30 * density), -2.4, 5.8);
      this.spawnParticles(h.x, gy + 1.0, h.z, 0xfde047, Math.round(18 * density), -1.8, 4.6);
    } else {
      // Anubis: Desert Obelisk Sand Vortex + Turquoise Pharaoh Runes
      this.spawnLightningBolt(h.x, gy + 11.0, h.z, h.x, gy + 0.2, h.z, 0xf59e0b);
      const count = Math.round(24 * density);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const mesh = new THREE.Mesh(this.ultRibbonGeo, i % 2 === 0 ? primMat : secMat);
        mesh.position.set(h.x + Math.cos(a) * 2.1, gy + 0.3, h.z + Math.sin(a) * 2.1);
        this.scene.add(mesh);
        this.particles.push({
          mesh,
          vx: Math.cos(a) * 2.4,
          vy: 5.2 + Math.random() * 2.6,
          vz: Math.sin(a) * 2.4,
          life: 0.9,
          maxLife: 0.9,
          scale: 1.25,
          gravity: -1.4,
          rotX: 5,
          rotY: 16,
          rotZ: 5,
          spiralSpeed: 8.2,
          orbitAngle: a,
          orbitRadius: 2.4,
          originX: h.x,
          originZ: h.z,
        });
      }
    }

    this.spawnShockRing(h.x, h.z, 5.6, primaryHex);
    this.spawnShockRing(h.x, h.z, 3.2, secondaryHex);
    this.triggerFlashLight(h.x, h.z, primaryHex, 8.2);
  }

  private spawnShockRing(x: number, z: number, maxScale: number, color: number) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(this.shockGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, getArenaGroundHeight(this.activeArenaId, x, z) + 0.08, z);
    this.scene.add(mesh);
    this.shockRings.push({
      mesh,
      life: 0.36,
      maxLife: 0.36,
      maxScale,
    });
  }

  private addFloatingText(
    x: number,
    y: number,
    z: number,
    text: string,
    color: string,
    big = false,
  ) {
    if (this.floatingTexts.length > 38) this.floatingTexts.shift();
    this.floatingTexts.push({
      x,
      y,
      z,
      text,
      color,
      life: big ? 1.15 : 0.72,
      maxLife: big ? 1.15 : 0.72,
      big,
    });
  }

  private tick = () => {
    if (this.disposed) return;
    if (this.contextLost) {
      this.frameId = requestAnimationFrame(this.tick);
      return;
    }

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.elapsedTime;

    // Ambient World Motion (Monoliths, Braziers, Biome Weather, Procedural Sky & Volumetrics)
    for (let i = 0; i < this.monoliths.length; i++) {
      const cry = this.monoliths[i].userData.crystal as THREE.Mesh | undefined;
      if (cry) {
        cry.rotation.y = elapsed * 1.1 + i;
        cry.position.y = 3.72 + Math.sin(elapsed * 2.2 + i) * 0.16;
      }
    }

    for (let i = 0; i < this.brazierFlames.length; i++) {
      const fl = this.brazierFlames[i];
      fl.rotation.y = elapsed * 2.5 + i;
      const sc = 0.88 + Math.sin(elapsed * 11 + i * 2) * 0.16;
      fl.scale.set(sc, 1.15 + Math.cos(elapsed * 9 + i) * 0.2, sc);
    }

    if (this.fireflies) {
      const posAttr = this.fireflies.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const isSnow = this.activeArenaId === 'frost';
      const isEmber = this.activeArenaId === 'volcano';
      const isDesert = this.activeArenaId === 'desert';
      for (let i = 0; i < posAttr.count; i++) {
        const yIdx = i * 3 + 1;
        if (isSnow) {
          arr[yIdx] -= dt * (1.25 + (i % 4) * 0.28);
          if (arr[yIdx] < 0.3) arr[yIdx] = 9.0;
        } else if (isEmber) {
          arr[yIdx] += dt * (1.45 + (i % 4) * 0.35);
          if (arr[yIdx] > 9.5) arr[yIdx] = 0.4;
        } else {
          arr[yIdx] += Math.sin(elapsed * 1.6 + i * 0.7) * dt * 0.32;
        }
      }
      posAttr.needsUpdate = true;
      this.fireflies.rotation.y = elapsed * (isDesert ? 0.085 : 0.035);
    }

    if (this.skyMat) {
      this.skyMat.uniforms.uTime.value = elapsed;
    }
    for (let i = 0; i < this.volumetricMats.length; i++) {
      this.volumetricMats[i].uniforms.uTime.value = elapsed + i * 0.85;
    }
    this.stormMat.uniforms.uTime.value = elapsed;
    this.targetLockMat.uniforms.uTime.value = elapsed;
    if (this.lavaMoatMat) {
      this.lavaMoatMat.uniforms.uTime.value = elapsed;
    }

    // Smoothly decay dynamic FOV kick & chromatic impact pulse
    this.fovKick = THREE.MathUtils.damp(this.fovKick, 0, 7.5, dt);
    const desiredFov = 45 + this.fovKick;
    if (Math.abs(this.camera.fov - desiredFov) > 0.015) {
      this.camera.fov = desiredFov;
      this.camera.updateProjectionMatrix();
    }
    this.chromaticPulse = THREE.MathUtils.damp(this.chromaticPulse, 0, 10.0, dt);
    if (this.cinematicPass) {
      this.cinematicPass.uniforms.uChromatic.value = this.chromaticPulse > 0.00015 ? this.chromaticPulse : 0;
    }

    // Gentle organic breeze sway on Hunt Royale Stealth Bushes
    for (let i = 0; i < this.stealthBushes.length; i++) {
      const bush = this.stealthBushes[i];
      bush.group.rotation.z = Math.sin(elapsed * 2.1 + i * 1.3) * 0.035;
      bush.group.rotation.x = Math.cos(elapsed * 1.7 + i * 0.9) * 0.025;
    }

    // Animate Healing Sanctuaries shaders & crystals even on Title screen
    for (let i = 0; i < this.healingZones.length; i++) {
      const hz = this.healingZones[i];
      hz.visual.groundMat.uniforms.uTime.value = elapsed + i * 1.1;
      hz.visual.groundMat.uniforms.uCharge.value = hz.charge;
      hz.visual.beamMat.uniforms.uTime.value = elapsed + i * 1.1;
      hz.visual.beamMat.uniforms.uCharge.value = hz.charge;
      hz.visual.crystal.rotation.y = elapsed * 1.6 + i;
      hz.visual.crystal.position.y = 1.25 + hz.charge * 0.45 + Math.sin(elapsed * 3 + i) * 0.12;
      hz.visual.ringMesh.rotation.x = elapsed * 1.3 + i;
      hz.visual.ringMesh.rotation.y = elapsed * 1.1;
      hz.visual.ringMesh.position.y = hz.visual.crystal.position.y;
      const cMat = hz.visual.crystal.material as THREE.MeshPhysicalMaterial;
      cMat.emissiveIntensity = hz.recharging ? 0.14 : 0.72;
      if (hz.visual.pointLight) {
        hz.visual.pointLight.intensity = hz.recharging ? 0.2 : 1.05 * hz.charge;
      }
    }

    // Animate 3D Territorial Capture Beacons gently even on Title screen
    for (let i = 0; i < this.captureZones.length; i++) {
      const cz = this.captureZones[i];
      cz.visual.crystal.rotation.y = elapsed * 1.5 + i * 1.2;
      cz.visual.crystal.position.y = 4.25 + Math.sin(elapsed * 2.6 + i) * 0.14;
      cz.visual.banner.rotation.y = Math.sin(elapsed * 2.4 + i) * 0.18;
    }

    // Decay dynamic explosion flash light
    if (this.flashLight && this.flashLightIntensity > 0) {
      this.flashLightIntensity = Math.max(0, this.flashLightIntensity - dt * 18);
      this.flashLight.intensity = this.flashLightIntensity;
    }

    if (this.phase === 'title') {
      this.updateTitleShowcase(dt, elapsed);
      this.updateEffects(dt);
    } else if (this.phase === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        let simDt = dt;
        if (this.timeDilationTimer > 0) {
          this.timeDilationTimer = Math.max(0, this.timeDilationTimer - dt);
          simDt = dt * 0.28; // True Bullet-Time Slow-Mo on Perfect Chrono-Parry!
        }
        this.updateMatch(simDt, elapsed, dt);
      }
      this.updateCameraFollow(dt);
    }

    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.phase === 'playing' || this.phase === 'paused' || this.phase === 'levelup') {
      this.render2DOverlay();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateTitleShowcase(dt: number, elapsed: number) {
    this.showcaseAngle += dt * 0.36;
    if (this.showcaseRig) {
      const rig = this.showcaseRig;

      // Smooth 3D Hero Pedestal Zoom-In & Rise Entrance Animation on hero selection!
      if (this.showcaseEnterAnim < 1) {
        this.showcaseEnterAnim = Math.min(1, this.showcaseEnterAnim + dt * 2.75);
      }
      const et = this.showcaseEnterAnim;
      // Smooth elastic ease-out back curve (0.68 -> 1.025 -> 1.0)
      const c1 = 1.70158;
      const c3 = c1 + 1;
      const easeOutBack = 1 + c3 * Math.pow(et - 1, 3) + c1 * Math.pow(et - 1, 2);
      const enterScale = 0.68 + 0.32 * easeOutBack;
      const enterRise = (1 - Math.pow(1 - et, 3)) * 0.24;
      const enterSpin = (1 - Math.pow(1 - et, 3)) * 0.65 - 0.65;
      rig.root.scale.setScalar(enterScale);
      rig.root.position.y = enterRise;

      this.showcaseUserYaw = THREE.MathUtils.damp(this.showcaseUserYaw, this.showcaseTargetYaw, 8, dt);
      rig.root.rotation.y = Math.sin(elapsed * 0.55) * 0.28 + enterSpin + this.showcaseUserYaw;
      rig.bodyGroup.position.y = rig.isFloating
        ? 0.14 + Math.sin(elapsed * 2.8) * 0.08
        : Math.sin(elapsed * 2.4) * 0.04;
      rig.auraGroup.rotation.y = elapsed * 1.5;

      // Animate Heroic Chest Resonance Core & Chrono Halo on the showcase pedestal
      rig.chestCoreMesh.rotation.y = elapsed * 2.6;
      const showRift = this.showcaseEchoPreviewTimer > 0;
      rig.resonanceRingGroup.visible = showRift;
      rig.weaponAuraMesh.visible = showRift;
      if (showRift) {
        this.showcaseEchoPreviewTimer = Math.max(0, this.showcaseEchoPreviewTimer - dt);
        rig.resonanceRingGroup.rotation.y = elapsed * 3.2;
        (rig.weaponAuraMesh.material as THREE.MeshBasicMaterial).opacity = 0.42;
        for (let i = 0; i < this.showcaseEchoMeshes.length; i++) {
          const em = this.showcaseEchoMeshes[i];
          const side = i === 0 ? -1 : 1;
          em.position.y = 0.22 + Math.sin(elapsed * 4.8 + i * Math.PI) * 0.12;
          em.rotation.y = -side * 0.25 + Math.sin(elapsed * 2.5) * 0.18;
        }
        if (this.showcaseEchoPreviewTimer <= 0) {
          this.clearShowcaseEchoes();
        }
      }

      if (this.showcasePowerTimer > 0 && this.showcasePowerKind !== 'none') {
        this.showcasePowerTimer = Math.max(0, this.showcasePowerTimer - dt);
        const norm = 1 - this.showcasePowerTimer / Math.max(0.1, this.showcasePowerDuration);
        this.applyHeroPowerPose(rig, this.showcaseHeroId, this.showcasePowerKind, norm, 1.0, elapsed);
        if (this.showcasePowerTimer <= 0) {
          this.showcasePowerKind = 'none';
          rig.bodyGroup.scale.setScalar(1.0);
        }
      } else {
        // Hero-Unique Realistic Biomechanical Idle Stance (all 16 heroes look & breathe distinctly!)
        this.applyHeroIdlePose(rig, this.showcaseHeroId, elapsed, dt, 1.0, true);
      }

      if (rig.familiar) {
        const fa = elapsed * 1.9;
        rig.familiar.position.set(
          Math.cos(fa) * 0.92,
          1.42 + Math.sin(elapsed * 4.2) * 0.12,
          Math.sin(fa) * 0.92,
        );
        rig.familiar.rotation.y = -fa;
      }
      for (const acc of rig.floatingAccents) {
        acc.rotation.z += dt * 1.1;
      }
    }
    if (this.showcasePetRig) {
      const pr = this.showcasePetRig;
      pr.body.position.y = (pr.isFlying ? 0.14 : 0.02) + Math.sin(elapsed * 3.6) * (pr.isFlying ? 0.09 : 0.03);
      pr.root.rotation.y = 0.42 + Math.sin(elapsed * 1.1) * 0.22;
      if (pr.leftWing && pr.rightWing) {
        const flap = Math.sin(elapsed * 8.2) * 0.42;
        pr.leftWing.rotation.y = 0.24 + flap;
        pr.leftWing.rotation.z = flap * 0.5;
        pr.rightWing.rotation.y = -0.24 - flap;
        pr.rightWing.rotation.z = -flap * 0.5;
      }
      if (pr.tail) pr.tail.rotation.y = Math.sin(elapsed * 5.2) * 0.35;
      if (pr.orbitRing) {
        pr.orbitRing.rotation.z = elapsed * 2.2;
        pr.orbitRing.rotation.x = Math.PI / 2 + Math.sin(elapsed * 2.4) * 0.22;
      }
    }
    if (this.heroLight) {
      this.heroLight.position.set(Math.sin(elapsed) * 1.4, 2.4, 1.8);
    }
    this.syncDynamicShadowFrustum(0, 0, 7.2);

    const targetLookX = this.showcaseFocusMode === 'selection' ? 1.44 : 0.0;
    this.showcaseLookOffsetX = THREE.MathUtils.damp(this.showcaseLookOffsetX, targetLookX, 5.5, dt);
    const camX = Math.sin(this.showcaseAngle * 0.3) * 1.32 + this.showcaseLookOffsetX * 0.44;
    const camZ = this.showcaseFocusMode === 'selection' ? 6.18 : 5.68;
    const camY = 2.84;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 4.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camY, 4.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 4.5, dt);
    this.camera.lookAt(this.showcaseLookOffsetX, 1.46, 0);
  }

  /**
   * Centers the directional sun shadow frustum around the active focal point,
   * snapping to the shadow texel grid to guarantee razor-sharp shadows with zero swimming.
   */
  private syncDynamicShadowFrustum(focusX: number, focusZ: number, halfExtent: number) {
    if (this.isSoftwareGl || !this.keyLight.castShadow) return;
    if (Math.abs(this.currentShadowHalfExtent - halfExtent) > 0.25) {
      this.currentShadowHalfExtent = halfExtent;
      const sc = this.keyLight.shadow.camera;
      sc.left = -halfExtent;
      sc.right = halfExtent;
      sc.top = halfExtent;
      sc.bottom = -halfExtent;
      sc.updateProjectionMatrix();
    }
    const texelSize = (halfExtent * 2) / 2048;
    const snappedX = Math.round(focusX / texelSize) * texelSize;
    const snappedZ = Math.round(focusZ / texelSize) * texelSize;
    this.keyLight.target.position.set(snappedX, 0, snappedZ);
    this.keyLight.position.set(snappedX + 20, 34, snappedZ + 18);
  }

  private updateCameraFollow(dt: number) {
    const player = this.hunters.find((h) => h.isPlayer);
    if (!player) return;

    const zoomZ =
      this.settings.cameraZoom === 'close'
        ? 11.8
        : this.settings.cameraZoom === 'wide'
          ? 18.0
          : 14.5;
    const zoomY =
      this.settings.cameraZoom === 'close'
        ? 14.8
        : this.settings.cameraZoom === 'wide'
          ? 22.2
          : 18.0;

    const groundY = getArenaGroundHeight(this.activeArenaId, player.x, player.z);
    const targetX = player.x;
    const targetZ = player.z + zoomZ;
    const targetY = zoomY + groundY;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 7.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetY, 7.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 7.5, dt);

    if (this.heroLight) {
      this.heroLight.position.set(player.x, groundY + 2.6, player.z);
    }
    this.syncDynamicShadowFrustum(player.x, player.z, 21.5);

    let shakeX = 0;
    let shakeY = 0;
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.8);
      if (this.settings.screenShake) {
        shakeX = (Math.random() - 0.5) * this.cameraShake;
        shakeY = (Math.random() - 0.5) * this.cameraShake;
      }
    }

    this.camera.lookAt(
      this.camera.position.x + shakeX,
      groundY + 0.8 + shakeY,
      this.camera.position.z - zoomZ,
    );
  }

  private updateMatch(dt: number, elapsed: number, realDt = dt) {
    this.matchElapsed += dt;
    this.matchTimeRemaining = Math.max(0, this.matchTimeRemaining - dt);

    if (this.announcementTimer > 0) {
      this.announcementTimer -= realDt;
      if (this.announcementTimer <= 0) this.announcement = null;
    }

    if (this.activeEventBannerTimer > 0) {
      this.activeEventBannerTimer -= realDt;
      if (this.activeEventBannerTimer <= 0) this.activeEventBanner = null;
    }

    if (this.combatCalloutTimer > 0) {
      this.combatCalloutTimer -= realDt;
      if (this.combatCalloutTimer <= 0) this.combatCallout = null;
    }

    if (this.petSynergyBannerTimer > 0) {
      this.petSynergyBannerTimer -= realDt;
      if (this.petSynergyBannerTimer <= 0) this.petSynergyBanner = null;
    }

    // Update Lunar Cycle (Amurg -> Lună Plină -> Lună Sângerie), Volumetric Ground Mist & Gothic Lanterns
    this.updateLunarCycleAndAtmosphere(dt, elapsed);

    if (this.activeMode === 'royale') {
      const progress = Math.min(1, this.matchElapsed / 85);
      this.stormRadius = THREE.MathUtils.lerp(this.arenaRadius, 7.5, progress);
      this.stormMesh.scale.set(this.stormRadius, 1, this.stormRadius);
    }

    if (this.activeMode === 'rounds' || this.activeMode === 'dungeon' || this.activeMode === 'cathedral_siege') {
      this.updateHuntRoyaleRounds(dt);
    } else {
      // Spawn the Epic River Boss (Baron Pit) in non-round modes
      const playerRef = this.hunters.find((h) => h.isPlayer);
      const shouldSpawnBoss =
        !this.bossSpawned &&
        (this.activeMode === 'royale'
          ? this.matchElapsed >= 14
          : this.matchElapsed >= 36 || (playerRef !== undefined && playerRef.level >= 5));
      if (shouldSpawnBoss) {
        this.bossSpawned = true;
        this.spawnMonster('boss', this.mobaLayout.baronPit.x, this.mobaLayout.baronPit.z);
        const bossName = this.getMonsterDisplayName('boss');
        this.announcement = `BARONUL RÂULUI A APĂRUT: ${bossName.toUpperCase()}!`;
        this.announcementTimer = 4.2;
        this.cameraShake = 0.5;
        soundSynth.playUltimate();
        soundSynth.triggerHaptic('boss');
      }

      // Periodically respawn Jungle Mini-Bosses at their MOBA Jungle / Dragon camps
      this.mobaCampRespawnTimer -= dt;
      if (this.mobaCampRespawnTimer <= 0) {
        this.mobaCampRespawnTimer = 24;
        const aliveMinis = this.monsters.filter((m) => m.alive && m.type.startsWith('miniboss_')).length;
        if (aliveMinis < 2) {
          const camp =
            this.mobaLayout.jungleMiniBossCamps[
              Math.floor(Math.random() * this.mobaLayout.jungleMiniBossCamps.length)
            ];
          this.spawnMonster(camp.archetype, camp.x, camp.z);
        }
      }

      this.monsterSpawnTimer -= dt;
      if (this.monsterSpawnTimer <= 0) {
        this.monsterSpawnTimer = this.activeMode === 'royale' ? 3.2 : 2.8;
        this.spawnMonster();
      }
    }

    // Periodic MOBA Lane Minion Waves (Blue & Red marching on Top, Mid, Bot!)
    this.mobaWaveTimer -= dt;
    if (this.mobaWaveTimer <= 0) {
      this.mobaWaveTimer = 13.5;
      this.spawnMobaMinionWave();
    }

    // Dynamic Soundtrack Adaptation: Switch to Boss theme while any Boss or Mini-Boss is active!
    const hasBossAlive = this.monsters.some(
      (m) => m.alive && (m.type === 'boss' || m.type.startsWith('miniboss_')),
    );
    this.setMusicMode(
      hasBossAlive || this.activeMode === 'dungeon' || this.activeMode === 'cathedral_siege' ? 'boss' : 'battle',
    );

    // Boss, Dungeon & Cathedral Siege Telegraphed Crimson Danger Zone Barrage!
    const activeBoss =
      this.monsters.find((m) => m.alive && m.type === 'boss') ??
      (this.activeMode === 'cathedral_siege'
        ? this.monsters.find((m) => m.alive && m.type.startsWith('miniboss_'))
        : undefined);
    if (activeBoss) {
      this.dungeonBossSlamTimer -= dt;
      if (this.dungeonBossSlamTimer <= 0) {
        const isCathedral = this.activeMode === 'cathedral_siege';
        this.dungeonBossSlamTimer = isCathedral ? 2.9 : this.activeMode === 'dungeon' ? 3.4 : 4.8;
        const player = this.hunters.find((h) => h.isPlayer && h.alive);
        if (player) {
          const ringCount = isCathedral ? (activeBoss.type === 'boss' ? 4 : 3) : this.activeMode === 'dungeon' ? 3 : 2;
          for (let r = 0; r < ringCount; r++) {
            const angle = (r / Math.max(1, ringCount - 1)) * Math.PI * 2 + elapsed;
            const ox = r === 0 ? 0 : Math.cos(angle) * (isCathedral ? 4.4 : 4.8);
            const oz = r === 0 ? 0 : Math.sin(angle) * (isCathedral ? 4.4 : 4.8);
            this.spawnTelegraph(
              player.x + ox,
              player.z + oz,
              isCathedral ? 3.5 : 3.4,
              isCathedral ? 1.25 : 1.3,
              'boss_slam',
              Math.round(activeBoss.damage * (isCathedral ? 1.22 : 1.15)),
            );
          }
          soundSynth.playTelegraphWarn();
          this.activeEventBanner = isCathedral
            ? 'ZONA CATEDRALEI TELEGRAFIATĂ — DASH SAU PARRY [SPACE]!'
            : 'ATAC DE BOSS TELEGRAFIAT — FOLOSEȘTE DASH!';
          this.activeEventBannerTimer = 2.6;
        }
      }
    }

    // Periodic Unique Random Biome Events (3 Signature Events per Biome across all 7 Biomes!)
    this.dynamicEventTimer -= dt;
    if (this.dynamicEventTimer <= 0) {
      this.dynamicEventTimer = 15.5 + Math.random() * 4.0;
      this.triggerUniqueBiomeRandomEvent();
    }

    this.chestSpawnTimer -= dt;
    if (this.chestSpawnTimer <= 0) {
      this.chestSpawnTimer = this.activeArenaId === 'desert' ? 8.0 : 11.0;
      this.spawnChest();
    }

    // Volcano Arena Hazard: Periodic Telegraphed Magma Geyser Eruptions!
    if (this.activeArenaId === 'volcano') {
      this.volcanoGeyserTimer -= dt;
      if (this.volcanoGeyserTimer <= 0) {
        this.volcanoGeyserTimer = 5.4;
        const aliveList = this.hunters.filter((h) => h.alive);
        const geyserCount = 2;
        for (let g = 0; g < geyserCount; g++) {
          let gx: number;
          let gz: number;
          if (g === 0 && aliveList.length > 0) {
            const pick = aliveList[Math.floor(Math.random() * aliveList.length)];
            gx = pick.x + (Math.random() - 0.5) * 4.5;
            gz = pick.z + (Math.random() - 0.5) * 4.5;
          } else {
            const a = Math.random() * Math.PI * 2;
            const r = 6 + Math.random() * (this.arenaRadius - 10);
            gx = Math.cos(a) * r;
            gz = Math.sin(a) * r;
          }
          const d = Math.hypot(gx, gz);
          if (d > this.arenaRadius - 3.5) {
            gx = (gx / d) * (this.arenaRadius - 3.5);
            gz = (gz / d) * (this.arenaRadius - 3.5);
          }
          this.spawnTelegraph(gx, gz, 3.2, 1.35, 'geyser', 54);
        }
      }
    }

    // Swamp Arena Hazard: Periodic Telegraphed Toxic Spore Cloud Bursts!
    if (this.activeArenaId === 'swamp') {
      this.swampSporeTimer -= dt;
      if (this.swampSporeTimer <= 0) {
        this.swampSporeTimer = 5.8;
        const aliveList = this.hunters.filter((h) => h.alive);
        for (let s = 0; s < 2; s++) {
          let sx: number;
          let sz: number;
          if (s === 0 && aliveList.length > 0) {
            const pick = aliveList[Math.floor(Math.random() * aliveList.length)];
            sx = pick.x + (Math.random() - 0.5) * 5.2;
            sz = pick.z + (Math.random() - 0.5) * 5.2;
          } else {
            const a = Math.random() * Math.PI * 2;
            const r = 6 + Math.random() * (this.arenaRadius - 10);
            sx = Math.cos(a) * r;
            sz = Math.sin(a) * r;
          }
          const d = Math.hypot(sx, sz);
          if (d > this.arenaRadius - 3.5) {
            sx = (sx / d) * (this.arenaRadius - 3.5);
            sz = (sz / d) * (this.arenaRadius - 3.5);
          }
          this.spawnTelegraph(sx, sz, 3.5, 1.45, 'spore', 36);
        }
      }
    }

    this.propRespawnTimer -= dt;
    if (this.propRespawnTimer <= 0) {
      this.propRespawnTimer = 9.5;
      if (this.destructibles.length < 12) {
        this.spawnDestructibleProp();
      }
    }

    // Update HP Recovery Zones & Territorial Capture Beacons
    this.updateHealingZones(dt);
    this.updateCaptureZones(dt, elapsed);

    // Determine Crown Leader
    let topScore = 0;
    let leaderId: string | null = null;
    for (const h of this.hunters) {
      if (h.score > topScore) {
        topScore = h.score;
        leaderId = h.id;
      }
    }
    for (const h of this.hunters) {
      h.rig.crownGroup.visible = h.id === leaderId && topScore > 0;
      if (h.rig.crownGroup.visible) {
        h.rig.crownGroup.rotation.y = elapsed * 1.8;
      }
    }

    for (const h of this.hunters) {
      // During Perfect Chrono-Parry time-dilation, the player moves & attacks at swift bullet-time speed!
      const hDt = h.isPlayer && this.timeDilationTimer > 0 ? realDt * 1.18 : dt;
      this.updateHunter(h, hDt, elapsed);
      if (h.isPlayer) {
        this.updateSpectralEchoes(h, realDt, elapsed);
      }
    }

    // Update Player's Active 3D Combat Pet!
    this.updateActivePet(dt, elapsed);

    for (const m of this.monsters) {
      this.updateMonster(m, dt, elapsed);
    }
    this.monsters = this.monsters.filter((m) => m.alive);

    for (const c of this.chests) {
      if (c.flashTimer > 0) c.flashTimer -= dt;
    }

    this.updateMobaStructures(dt, elapsed);
    this.updateLaneMinions(dt, elapsed);
    this.updateMobaShots(dt);
    this.updateDestructiblesAndDebris(dt);
    this.updateTelegraphs(dt);
    this.updateHazardZones(dt, elapsed);
    this.updateMinions(dt, elapsed);
    this.updateProjectiles(dt);
    this.updateMeteors(dt);
    this.updatePickups(dt, elapsed);
    this.updateEffects(dt);

    if (this.mobaVictoryOverride === true) {
      this.finishMatch('Nexus-ul inamic a fost distrus! Victorie MOBA!');
      return;
    }
    if (this.mobaVictoryOverride === false) {
      this.finishMatch('Nexus-ul aliaților a căzut!');
      return;
    }

    if (this.activeMode === 'royale') {
      const player = this.hunters.find((h) => h.isPlayer);
      const aliveHunters = this.hunters.filter((h) => h.alive);
      if (player && !player.alive) {
        this.finishMatch('Eliminat în luptă!');
        return;
      }
      if (aliveHunters.length <= 1) {
        this.finishMatch('Ultimul vânător în viață!');
        return;
      }
    }

    if (this.activeMode === 'rounds' || this.activeMode === 'dungeon' || this.activeMode === 'cathedral_siege') {
      const player = this.hunters.find((h) => h.isPlayer);
      if (player && !player.alive) {
        this.finishMatch(
          this.activeMode === 'cathedral_siege'
            ? `Căzut în Valul ${this.currentRound}/5 din Asediul Catedralei!`
            : this.activeMode === 'dungeon'
              ? `Căzut la Etajul ${this.currentRound}/5 din Temniță!`
              : `Căzut în Runda ${this.currentRound}/${this.totalRounds}!`,
        );
        return;
      }
    }

    if (this.matchTimeRemaining <= 0) {
      this.finishMatch('Timpul s-a scurs!');
      return;
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.1) {
      this.hudSyncTimer = 0;
      this.syncHudNow();
    }
  }

  private updateLunarCycleAndAtmosphere(dt: number, elapsed: number) {
    this.lunarPhaseTimer -= dt;
    if (this.lunarPhaseTimer <= 0) {
      if (this.lunarPhase === 'dusk') {
        this.lunarPhase = 'full_moon';
        this.lunarPhaseTimer = 26;
        this.activeEventBanner = 'LUNĂ PLINĂ GOTICĂ — VIZIBILITATE & FELINARE APRINSE';
        this.activeEventBannerTimer = 3.2;
      } else if (this.lunarPhase === 'full_moon') {
        this.lunarPhase = 'blood_moon';
        this.lunarPhaseTimer = 22;
        this.eclipseBossSpawnedThisCycle = false;
        this.announcement = 'ECLIPSĂ · LUNĂ SÂNGERIE! +20% DAUNE & +15% LIFESTEAL!';
        this.announcementTimer = 4.2;
        this.activeEventBanner = 'LORDUL LUNII SÂNGERII S-A TREZIT ÎN CENTRUL ARENEI!';
        this.activeEventBannerTimer = 4.2;
        soundSynth.playUltimate();
        soundSynth.triggerHaptic('boss');
        this.cameraShake = Math.max(this.cameraShake, 0.36);

        // Awaken secret Eclipse Boss if not already active
        const hasEclipse = this.monsters.some((m) => m.alive && m.isEclipseBoss);
        if (!hasEclipse && !this.eclipseBossSpawnedThisCycle) {
          this.eclipseBossSpawnedThisCycle = true;
          this.spawnMonster('miniboss_titan', 0, -2.5);
          const spawned = this.monsters[this.monsters.length - 1];
          if (spawned) {
            spawned.isEclipseBoss = true;
            spawned.customDisplayName = 'Lordul Lunii Sângerii';
            spawned.maxHp = Math.round(spawned.maxHp * 1.35);
            spawned.hp = spawned.maxHp;
            spawned.scoreValue = 620;
            this.spawnShockRing(spawned.x, spawned.z, 7.6, 0xe11d48);
          }
        }
      } else {
        this.lunarPhase = 'dusk';
        this.lunarPhaseTimer = 26;
      }
    }

    // Smooth atmospheric color interpolation for Fog, Key/Rim Lights, Lanterns & Volumetric Ground Mist
    const arenaDef = getArenaDef(this.activeArenaId);
    const lerpRate = Math.min(1, dt * 1.4);
    const targetFogHex =
      this.lunarPhase === 'blood_moon'
        ? 0x240912
        : this.lunarPhase === 'full_moon'
          ? 0x0b1a29
          : arenaDef.fogHex;
    const targetKeyHex =
      this.lunarPhase === 'blood_moon'
        ? 0xf43f5e
        : this.lunarPhase === 'full_moon'
          ? 0x93c5fd
          : arenaDef.keyLightHex;
    const targetRimHex =
      this.lunarPhase === 'blood_moon'
        ? 0xfb7185
        : this.lunarPhase === 'full_moon'
          ? 0x5eead4
          : arenaDef.rimLightHex;

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.tmpColorA.setHex(targetFogHex);
      this.scene.fog.color.lerp(this.tmpColorA, lerpRate);
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.lerp(this.tmpColorA, lerpRate);
      }
      const targetDensity = this.lunarPhase === 'blood_moon' ? 0.0145 : 0.0118;
      this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, targetDensity, lerpRate);
    }
    this.tmpColorA.setHex(targetKeyHex);
    this.keyLight.color.lerp(this.tmpColorA, lerpRate);
    this.tmpColorB.setHex(targetRimHex);
    this.rimLight.color.lerp(this.tmpColorB, lerpRate);

    // Flare Victorian Gothic Street Lanterns (warm amber at dusk -> cyan moonlit -> crimson eclipse)
    const lanternTargetHex =
      this.lunarPhase === 'blood_moon'
        ? 0xf43f5e
        : this.lunarPhase === 'full_moon'
          ? 0x67e8f9
          : 0xf59e0b;
    this.tmpColorA.setHex(lanternTargetHex);
    const lanternPulse = (this.lunarPhase === 'blood_moon' ? 2.1 : 1.45) + Math.sin(elapsed * 4.5) * 0.2;
    for (const mat of this.gothicLanternMats) {
      mat.emissive.lerp(this.tmpColorA, lerpRate);
      mat.emissiveIntensity = lanternPulse;
    }
    for (const hMat of this.gothicLanternHalos) {
      hMat.color.lerp(this.tmpColorA, lerpRate);
      hMat.opacity = this.lunarPhase === 'blood_moon' ? 0.5 : 0.32;
    }

    // Animate Drifting Volumetric Ground Mist Planes
    if (this.groundMistMat) {
      const mistHex =
        this.lunarPhase === 'blood_moon'
          ? 0xbe123c
          : this.lunarPhase === 'full_moon'
            ? 0x5eead4
            : 0x334155;
      this.tmpColorA.setHex(mistHex);
      this.groundMistMat.color.lerp(this.tmpColorA, lerpRate);
      this.groundMistMat.opacity =
        (this.lunarPhase === 'blood_moon' ? 0.17 : 0.1) + Math.sin(elapsed * 1.4) * 0.02;
    }
    for (const mMesh of this.groundMistMeshes) {
      const ud = mMesh.userData as { baseX: number; baseZ: number; phase: number; orbitSpeed: number };
      if (ud) {
        mMesh.position.x = ud.baseX + Math.sin(elapsed * ud.orbitSpeed + ud.phase) * 3.4;
        mMesh.position.z = ud.baseZ + Math.cos(elapsed * ud.orbitSpeed * 0.8 + ud.phase) * 3.4;
        mMesh.rotation.y = elapsed * 0.05 + ud.phase;
      }
    }
  }

  private updateHuntRoyaleRounds(dt: number) {
    const isDungeon = this.activeMode === 'dungeon';
    const isCathedral = this.activeMode === 'cathedral_siege';
    if (this.roundBreakTimer > 0) {
      this.roundBreakTimer -= dt;
      if (this.roundBreakTimer <= 0) {
        if (isCathedral) {
          this.startCathedralSiegeWave(this.currentRound + 1);
        } else if (isDungeon) {
          this.startDungeonFloor(this.currentRound + 1);
        } else {
          this.startHuntRoyaleRound(this.currentRound + 1);
        }
      }
      return;
    }

    // Stream remaining wave enemies smoothly
    if (this.roundEnemiesToSpawn.length > 0 && this.monsters.length < 14) {
      this.roundSpawnAccum -= dt;
      if (this.roundSpawnAccum <= 0) {
        this.roundSpawnAccum = isCathedral ? 0.85 : isDungeon ? 0.95 : 1.05;
        const nextType = this.roundEnemiesToSpawn.shift();
        if (nextType) {
          this.spawnMonster(nextType);
          if (isDungeon || isCathedral) {
            const spawned = this.monsters[this.monsters.length - 1];
            if (spawned) {
              const floorScale = 1 + (this.currentRound - 1) * (isCathedral ? 0.22 : 0.2);
              spawned.maxHp = Math.round(
                spawned.maxHp * floorScale * (this.currentRound === 5 && nextType === 'boss' ? (isCathedral ? 1.55 : 1.45) : 1),
              );
              spawned.hp = spawned.maxHp;
              spawned.damage = Math.round(spawned.damage * (1 + (this.currentRound - 1) * 0.14));
              if (isCathedral && this.currentRound === 5 && nextType === 'boss') {
                spawned.customDisplayName = 'Arhiepiscopul Eclipsei';
                spawned.isEclipseBoss = true;
              }
            }
          }
        }
      }
    }

    // Check if current round/floor/wave is completely cleared!
    const aliveMonsters = this.monsters.filter((m) => m.alive && !(!isCathedral && m.isEclipseBoss)).length;
    if (this.roundEnemiesToSpawn.length === 0 && aliveMonsters === 0) {
      this.roundsCleared = this.currentRound;
      const player = this.hunters.find((h) => h.isPlayer);
      if (player) {
        const bonusGold = (isCathedral ? 85 : isDungeon ? 60 : 45) + this.currentRound * 22;
        player.score += (isCathedral ? 380 : isDungeon ? 320 : 250) * this.currentRound;
        player.goldCollected += bonusGold;
        this.matchGold += bonusGold;
        player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.5));
        if (isDungeon || isCathedral) {
          this.stoneShardsEarned += 1 + (this.currentRound >= 4 ? 1 : 0);
        }
        this.spawnShockRing(player.x, player.z, 5.2, 0xfbbf24);
        soundSynth.playTerritoryCapture();
        soundSynth.triggerHaptic('boss');
      }

      if (this.currentRound >= this.totalRounds) {
        this.finishMatch(
          isCathedral
            ? 'VICTORIE GOTICĂ! Asediul Catedralei a fost cucerit!'
            : isDungeon
              ? 'VICTORIE SUPREMĂ! Temnița de 5 Etaje a fost cucerită!'
              : 'VICTORIE! Toate cele 5 Runde Hunt Royale curățate!',
        );
        return;
      }

      // Inter-round / Inter-floor recovery & Perk Draft reward!
      this.roundBreakTimer = 2.4;
      this.announcement = isCathedral
        ? `VAL ${this.currentRound}/5 CURĂȚAT! +${85 + this.currentRound * 22} AUR PENTRU RELICVE [B]!`
        : isDungeon
          ? `ETAJ ${this.currentRound}/5 CURĂȚAT! +${60 + this.currentRound * 18} AUR & CIURURI PIATRĂ!`
          : `RUNDA ${this.currentRound} CURĂȚATĂ! +${45 + this.currentRound * 15} AUR & VINDECARE!`;
      this.announcementTimer = 2.8;
      if (player && player.alive) {
        const options = this.rollPerkDraftOptions(player);
        if (options.length > 0) {
          this.phase = 'levelup';
          this.heldKeys.clear();
          this.callbacks.onLevelUpDraft(options);
        }
      }
    }
  }

  private updateActivePet(dt: number, elapsed: number) {
    const pet = this.activePet;
    if (!pet) return;
    const player = this.hunters.find((h) => h.isPlayer);
    if (!player || !player.alive) {
      pet.rig.root.visible = false;
      return;
    }
    pet.rig.root.visible = true;

    // Follow offset slightly behind/left of player
    const desiredX = player.x - Math.cos(player.facing) * 1.65 - Math.sin(player.facing) * 0.9;
    const desiredZ = player.z + Math.sin(player.facing) * 1.65 - Math.cos(player.facing) * 0.9;
    const dx = desiredX - pet.x;
    const dz = desiredZ - pet.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.25) {
      const followSpd = Math.min(18, 6.2 + dist * 1.9);
      pet.x += (dx / dist) * followSpd * dt;
      pet.z += (dz / dist) * followSpd * dt;
      pet.facing = this.lerpAngle(pet.facing, Math.atan2(dx, dz), Math.min(1, dt * 10));
    } else {
      pet.facing = this.lerpAngle(pet.facing, player.facing, Math.min(1, dt * 6));
    }

    const gy = getArenaGroundHeight(this.activeArenaId, pet.x, pet.z);
    pet.rig.root.position.set(pet.x, gy, pet.z);
    pet.rig.root.rotation.y = pet.facing;
    pet.rig.body.position.y =
      (pet.rig.isFlying ? 0.15 : 0.02) + Math.sin(elapsed * 4.4) * (pet.rig.isFlying ? 0.1 : 0.04);

    if (pet.rig.leftWing && pet.rig.rightWing) {
      const flap = Math.sin(elapsed * 9.5) * 0.48;
      pet.rig.leftWing.rotation.y = 0.24 + flap;
      pet.rig.leftWing.rotation.z = flap * 0.55;
      pet.rig.rightWing.rotation.y = -0.24 - flap;
      pet.rig.rightWing.rotation.z = -flap * 0.55;
    }
    if (pet.rig.tail) pet.rig.tail.rotation.y = Math.sin(elapsed * 6.5) * 0.4;
    if (pet.rig.orbitRing) {
      pet.rig.orbitRing.rotation.z = elapsed * 2.6;
      pet.rig.orbitRing.rotation.x = Math.PI / 2 + Math.sin(elapsed * 3.0) * 0.24;
    }

    pet.cooldown -= dt;
    if (pet.cooldown > 0) return;

    const def = getPetDef(pet.petId);
    const baseDmg = this.getHunterBaseDamage(player) * pet.powerMult;
    const target = this.findNearestTarget(player, 11.5);

    if (pet.petId === 'pet_wisp') {
      // Lumina Vie: Heal + Shield pulse whenever HP or Shield isn't full
      const healAmt = Math.round((48 + player.maxHp * 0.06) * pet.powerMult);
      const shieldAdd = Math.round(45 * pet.powerMult);
      player.hp = Math.min(player.maxHp, player.hp + healAmt);
      player.maxShield = Math.max(player.maxShield, Math.round(90 * pet.powerMult));
      player.shield = Math.min(player.maxShield, player.shield + shieldAdd);
      this.spawnShockRing(player.x, player.z, 2.8, 0x10b981);
      this.spawnParticles(pet.x, gy + 0.9, pet.z, 0x6ee7b7, 10, -2.0, 2.2);
      this.addFloatingText(player.x, gy + 2.3, player.z, `PET +${healAmt} HP`, '#34d399', false);
      pet.cooldown = def.cooldownSec;
    } else if (target) {
      const aimAngle = Math.atan2(target.x - pet.x, target.z - pet.z);
      pet.facing = aimAngle;
      if (pet.petId === 'pet_dragon') {
        this.spawnProjectile(player, aimAngle, baseDmg * 0.95, 21, 0xf97316, 2.3, false, 'orb', 20 * pet.powerMult);
        this.spawnParticles(pet.x, gy + 0.85, pet.z, 0xfbbf24, 6);
        pet.cooldown = def.cooldownSec;
      } else if (pet.petId === 'pet_wolf') {
        this.spawnShockRing(target.x, target.z, 2.8, 0x38bdf8);
        this.spawnSlashArc(target.x, target.z, aimAngle, 0x38bdf8, 1.25);
        this.applyRadialDamage(player, target.x, target.z, 2.8, baseDmg * 1.3, true, 0.8);
        pet.cooldown = def.cooldownSec;
      } else if (pet.petId === 'pet_owl') {
        this.spawnProjectile(player, aimAngle, baseDmg * 0.88, 22, 0x67e8f9, 2.6, false, 'arrow', 0, 0, 0, 0, 2.6, {
          applyFrostStack: true,
        });
        this.spawnShockRing(pet.x, pet.z, 1.8, 0x67e8f9);
        pet.cooldown = def.cooldownSec;
      } else if (pet.petId === 'pet_golem') {
        this.spawnShockRing(pet.x, pet.z, 4.2, 0xfbbf24);
        this.applyRadialDamage(player, pet.x, pet.z, 4.2, baseDmg * 1.15, false, 1.2);
        player.goldCollected += Math.round(5 * pet.powerMult);
        this.addFloatingText(pet.x, gy + 1.5, pet.z, `+${Math.round(5 * pet.powerMult)} AUR`, '#fbbf24', false);
        pet.cooldown = def.cooldownSec;
      } else if (pet.petId === 'pet_falcon') {
        this.triggerSkyLightning(player, baseDmg * 1.05, 3);
        this.spawnShockRing(pet.x, pet.z, 2.0, 0xa855f7);
        pet.cooldown = def.cooldownSec;
      }
    }
  }

  private updateCaptureZones(dt: number, elapsed: number) {
    const player = this.hunters.find((h) => h.isPlayer) ?? null;

    for (const cz of this.captureZones) {
      let playerInside = false;
      let rivalInside: HunterEntity | null = null;

      for (const h of this.hunters) {
        if (!h.alive) continue;
        if (Math.hypot(h.x - cz.visual.x, h.z - cz.visual.z) <= cz.visual.radius) {
          if (h.isPlayer) {
            playerInside = true;
          } else if (!rivalInside) {
            rivalInside = h;
          }
        }
      }

      cz.contested = playerInside && rivalInside !== null;

      if (!cz.contested) {
        if (playerInside) {
          cz.capturingBy = 'player';
          if (cz.owner === 'player') {
            cz.progress = 1;
          } else if (cz.owner === 'rival') {
            cz.progress = Math.max(0, cz.progress - dt * 0.42);
            if (cz.progress <= 0) cz.owner = 'neutral';
          } else {
            cz.progress = Math.min(1, cz.progress + dt * 0.34);
            if (cz.progress >= 1 && player) {
              cz.owner = 'player';
              player.score += 120;
              player.goldCollected += 15;
              player.territoriesCaptured += 1;
              for (let i = 0; i < 4; i++) {
                this.spawnPickup(
                  'xp',
                  cz.visual.x + (Math.random() - 0.5) * 2.2,
                  cz.visual.z + (Math.random() - 0.5) * 2.2,
                  18,
                );
              }
              this.spawnShockRing(cz.visual.x, cz.visual.z, cz.visual.radius * 1.35, 0x22c55e);
              this.spawnCritParticles(cz.visual.x, 1.5, cz.visual.z, 0x22c55e);
              soundSynth.playTerritoryCapture();
              this.announcement = `TERITORIU CUCERIT: ${cz.visual.name.toUpperCase()} (+12% DAUNE)!`;
              this.announcementTimer = 3.2;
              this.addFloatingText(cz.visual.x, 2.7, cz.visual.z, '+120 TERITORIU!', '#4ade80', true);
            }
          }
        } else if (rivalInside) {
          cz.capturingBy = 'rival';
          if (cz.owner === 'rival') {
            cz.progress = 1;
          } else if (cz.owner === 'player') {
            cz.progress = Math.max(0, cz.progress - dt * 0.32);
            if (cz.progress <= 0) {
              cz.owner = 'neutral';
              this.announcement = `TERITORIU PIERDUT: ${cz.visual.name.toUpperCase()}!`;
              this.announcementTimer = 2.6;
            }
          } else {
            cz.progress = Math.min(1, cz.progress + dt * 0.26);
            if (cz.progress >= 1) {
              cz.owner = 'rival';
              rivalInside.score += 90;
              this.spawnShockRing(cz.visual.x, cz.visual.z, cz.visual.radius * 1.2, 0xf43f5e);
            }
          }
        } else {
          cz.capturingBy = 'none';
          if (cz.owner === 'neutral' && cz.progress > 0) {
            cz.progress = Math.max(0, cz.progress - dt * 0.14);
          }
        }
      }

      // Passive score tick for territory owners (+12 PTS every 2.0s)
      if (cz.owner !== 'neutral') {
        cz.scoreTickAccum += dt;
        if (cz.scoreTickAccum >= 2.0) {
          cz.scoreTickAccum -= 2.0;
          if (cz.owner === 'player' && player && player.alive) {
            player.score += 12;
          } else if (cz.owner === 'rival') {
            const topRival = this.hunters.find((h) => !h.isPlayer && h.alive);
            if (topRival) topRival.score += 8;
          }
        }
      }

      // Live 3D Capture Beacon Visuals (progress disc, rising banner, emissive crystal & beam)
      const activeHex = cz.contested
        ? 0xf59e0b
        : cz.owner === 'player'
          ? 0x22c55e
          : cz.owner === 'rival'
            ? 0xf43f5e
            : cz.capturingBy === 'player'
              ? 0x4ade80
              : cz.capturingBy === 'rival'
                ? 0xfb7185
                : 0x94a3b8;

      cz.visual.fillRing.scale.setScalar(Math.max(0.06, cz.progress));
      cz.visual.banner.position.y = 1.1 + cz.progress * 2.15;
      cz.visual.outerRingMat.color.setHex(activeHex);
      cz.visual.fillRingMat.color.setHex(activeHex);
      cz.visual.fillRingMat.opacity = 0.14 + cz.progress * 0.24;
      cz.visual.crystalMat.color.setHex(activeHex);
      cz.visual.crystalMat.emissive.setHex(activeHex);
      cz.visual.crystalMat.emissiveIntensity =
        cz.owner !== 'neutral' ? 0.78 + Math.sin(elapsed * 4) * 0.12 : 0.38;
      cz.visual.bannerMat.color.setHex(activeHex);
      cz.visual.bannerMat.emissive.setHex(activeHex);
      cz.visual.bannerMat.emissiveIntensity = cz.owner !== 'neutral' ? 0.26 : 0.08;
      (cz.visual.beamMat.uniforms.uColor.value as THREE.Color).setHex(activeHex);
      cz.visual.beamMat.uniforms.uOpacity.value = cz.owner !== 'neutral' ? 0.18 : 0.06 + cz.progress * 0.11;
      if (cz.visual.pointLight) {
        cz.visual.pointLight.color.setHex(activeHex);
        cz.visual.pointLight.intensity = cz.owner !== 'neutral' ? 1.05 : 0.45 + cz.progress * 0.55;
      }
    }
  }

  private updateHealingZones(dt: number) {
    for (const hz of this.healingZones) {
      if (hz.recharging) {
        hz.charge = Math.min(1.0, hz.charge + dt / 12.0);
        if (hz.charge >= 1.0) {
          hz.recharging = false;
          this.spawnShockRing(hz.visual.x, hz.visual.z, hz.visual.radius, 0x34d399);
          this.spawnParticles(hz.visual.x, 0.8, hz.visual.z, 0x6ee7b7, 10, -3.5, 2.2);
        }
        continue;
      }

      // Ambient rising green motes while active
      hz.particleTimer -= dt;
      if (hz.particleTimer <= 0) {
        hz.particleTimer = 0.25;
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * (hz.visual.radius * 0.8);
        this.spawnParticles(
          hz.visual.x + Math.cos(a) * r,
          0.25,
          hz.visual.z + Math.sin(a) * r,
          0x34d399,
          1,
          -2.5,
          1.8,
        );
      }

      let someoneHealed = false;
      for (const h of this.hunters) {
        if (!h.alive) continue;
        const d = Math.hypot(h.x - hz.visual.x, h.z - hz.visual.z);
        if (d <= hz.visual.radius) {
          // Cleanse DoTs immediately inside healing sanctuary
          if (h.burnTimer > 0) h.burnTimer = 0;
          if (h.poisonTimer > 0) h.poisonTimer = 0;

          if ((h.perks['u_sanctuary'] || 0) > 0) {
            h.sanctuaryBuffTimer = 4.0;
          }

          if (h.hp < h.maxHp) {
            const perkMult = 1 + (h.perks['u_sanctuary'] || 0) * 0.75;
            const biomeHealMult = this.activeArenaId === 'sanctuary' ? 1.25 : 1.0;
            const healAmount = 48 * perkMult * biomeHealMult * dt;
            h.hp = Math.min(h.maxHp, h.hp + healAmount);
            someoneHealed = true;

            h.healFloatAccum += healAmount;
            if (h.healFloatAccum >= 22) {
              const show = Math.round(h.healFloatAccum);
              h.healFloatAccum = 0;
              if (h.isPlayer) {
                soundSynth.playHealTick();
                this.addFloatingText(h.x, 2.25, h.z, `+${show} HP`, '#34d399', false);
              }
              this.spawnParticles(h.x, 0.7, h.z, 0x6ee7b7, 4, -3.0, 2.5);
            }
          }
        }
      }

      if (someoneHealed) {
        hz.charge = Math.max(0, hz.charge - dt * 0.14);
        if (hz.charge <= 0) {
          hz.recharging = true;
        }
      } else if (hz.charge < 1.0) {
        // Slowly top off partially used shrines
        hz.charge = Math.min(1.0, hz.charge + dt * 0.04);
      }
    }
  }

  private updateHunter(h: HunterEntity, dt: number, elapsed: number) {
    if (!h.alive) {
      if (this.activeMode !== 'royale' && this.activeMode !== 'rounds' && this.activeMode !== 'dungeon') {
        h.respawnTimer -= dt;
        if (h.respawnTimer <= 0) {
          const base = h.team === 'blue' ? this.mobaLayout.blueBase : this.mobaLayout.redBase;
          const ox = h.team === 'blue' ? 2.5 : -2.5;
          const oz = h.team === 'blue' ? -2.5 : 2.5;
          h.x = base.x + ox + (Math.random() - 0.5) * 1.4;
          h.z = base.z + oz + (Math.random() - 0.5) * 1.4;
          h.hp = h.maxHp;
          h.shield = h.maxShield;
          h.alive = true;
          h.invulnTimer = 2.2;
          h.rig.root.visible = true;
          h.rig.root.position.set(h.x, getArenaGroundHeight(this.activeArenaId, h.x, h.z), h.z);
          this.spawnShockRing(h.x, h.z, 2.5, h.team === 'blue' ? 0x38bdf8 : 0xef4444);
        }
      }
      return;
    }

    const def = getHeroDef(h.heroId);

    // MOBA Base Fountain Rapid Healing & Shield Restoration (Blue SW / Red NE)
    const ownBase = h.team === 'blue' ? this.mobaLayout.blueBase : this.mobaLayout.redBase;
    if (Math.hypot(h.x - ownBase.x, h.z - ownBase.z) <= 5.6) {
      const fHeal = h.maxHp * 0.16 * dt;
      if (h.hp < h.maxHp) {
        h.hp = Math.min(h.maxHp, h.hp + fHeal);
        h.healFloatAccum += fHeal;
        if (h.isPlayer && h.healFloatAccum >= 40) {
          this.addFloatingText(h.x, 2.35, h.z, `+${Math.round(h.healFloatAccum)} BAZĂ`, '#38bdf8', false);
          h.healFloatAccum = 0;
        }
      }
      if (h.shield < h.maxShield) {
        h.shield = Math.min(h.maxShield, h.shield + h.maxShield * 0.28 * dt);
      }
    }

    // Valen & Aurelia Passives: Continuous Solar / Seraphim Regeneration
    if ((h.heroId === 'valen' || h.heroId === 'aurelia') && h.hp < h.maxHp) {
      const regenRate = h.heroId === 'aurelia' ? 14 : 12;
      h.hp = Math.min(h.maxHp, h.hp + regenRate * h.permHpMult * dt);
    }

    if (h.invulnTimer > 0) h.invulnTimer -= dt;
    if (h.crystalBuffTimer > 0) h.crystalBuffTimer = Math.max(0, h.crystalBuffTimer - dt);
    if (h.dashCooldown > 0) h.dashCooldown = Math.max(0, h.dashCooldown - dt);
    if (h.skillCooldown > 0) h.skillCooldown = Math.max(0, h.skillCooldown - dt);
    if (h.ultCooldown > 0) h.ultCooldown = Math.max(0, h.ultCooldown - dt);
    if (h.attackTimer > 0) h.attackTimer = Math.max(0, h.attackTimer - dt);
    if (h.slowTimer > 0) h.slowTimer = Math.max(0, h.slowTimer - dt);
    if (h.phantomBuffTimer > 0) h.phantomBuffTimer = Math.max(0, h.phantomBuffTimer - dt);
    if (h.sanctuaryBuffTimer > 0) h.sanctuaryBuffTimer = Math.max(0, h.sanctuaryBuffTimer - dt);
    if (h.berserkBuffTimer > 0) h.berserkBuffTimer = Math.max(0, h.berserkBuffTimer - dt);
    if (h.stealthRevealTimer > 0) h.stealthRevealTimer = Math.max(0, h.stealthRevealTimer - dt);
    if (h.whirlwindTimer > 0) h.whirlwindTimer = Math.max(0, h.whirlwindTimer - dt);
    if (h.teslaOverchargeTimer > 0) h.teslaOverchargeTimer = Math.max(0, h.teslaOverchargeTimer - dt);
    if (h.zeusOverchargeTimer > 0) h.zeusOverchargeTimer = Math.max(0, h.zeusOverchargeTimer - dt);
    if (h.nyxCritBuffTimer > 0) h.nyxCritBuffTimer = Math.max(0, h.nyxCritBuffTimer - dt);
    if (h.zephyrSwiftTimer > 0) h.zephyrSwiftTimer = Math.max(0, h.zephyrSwiftTimer - dt);
    if (h.parryWindowTimer > 0) h.parryWindowTimer = Math.max(0, h.parryWindowTimer - dt);
    if (h.timeRiftTimer > 0) h.timeRiftTimer = Math.max(0, h.timeRiftTimer - dt);
    if (h.comboTimer > 0) {
      h.comboTimer = Math.max(0, h.comboTimer - dt);
      if (h.comboTimer <= 0) h.comboCount = 0;
    }

    // Lyra Passive: Orbiting Phoenix Familiar autonomously shoots homing embers at nearby enemies!
    if (h.heroId === 'lyra') {
      h.phoenixShootTimer -= dt;
      if (h.phoenixShootTimer <= 0) {
        const famTarget = this.findNearestTarget(h, 9.5);
        if (famTarget) {
          h.phoenixShootTimer = 2.05;
          const a = Math.atan2(famTarget.x - h.x, famTarget.z - h.z);
          this.spawnProjectile(
            h,
            a,
            this.getHunterBaseDamage(h) * 0.58,
            21,
            0xfb7185,
            1.4,
            false,
            'orb',
            12,
          );
          this.spawnParticles(h.x, 1.85, h.z, 0xfbbf24, 4, -1.5, 1.6);
        } else {
          h.phoenixShootTimer = 0.45;
        }
      }
    }

    // Bram [R] Vârtejul Regal: 360° Spin-to-Win periodic cleave!
    if (h.whirlwindTimer > 0) {
      h.whirlwindTickAccum -= dt;
      if (h.whirlwindTickAccum <= 0) {
        h.whirlwindTickAccum = 0.26;
        const spinDmg = this.getHunterBaseDamage(h) * 0.72;
        this.spawnSlashArc(h.x, h.z, elapsed * 14, 0xf97316, 1.55);
        this.applyRadialDamage(h, h.x, h.z, 4.4, spinDmg, false, 0.5, 10);
      }
    }

    // Thorne Passive (Frankenstein Static Aura) + [R] Tesla Field Overcharge
    if (h.heroId === 'thorne') {
      h.staticAuraTimer -= dt;
      const isOvercharged = h.teslaOverchargeTimer > 0;
      if (h.staticAuraTimer <= 0) {
        h.staticAuraTimer = isOvercharged ? 0.55 : 1.05;
        const zapRadius = isOvercharged ? 8.0 : 5.2;
        const maxZaps = isOvercharged ? 4 : 2;
        const zapDmg = this.getHunterBaseDamage(h) * (isOvercharged ? 0.85 : 0.52);
        let zapped = 0;
        for (const m of this.monsters) {
          if (!m.alive || zapped >= maxZaps) continue;
          if (Math.hypot(m.x - h.x, m.z - h.z) <= zapRadius + m.radius) {
            this.spawnLightningBolt(h.x, 1.35, h.z, m.x, 1.0, m.z, 0x38bdf8);
            this.damageMonster(m, zapDmg, h, isOvercharged);
            if (isOvercharged) m.slowTimer = Math.max(m.slowTimer, 1.2);
            zapped++;
          }
        }
        for (const other of this.hunters) {
          if (!other.alive || other.id === h.id || zapped >= maxZaps) continue;
          if (Math.hypot(other.x - h.x, other.z - h.z) <= zapRadius) {
            this.spawnLightningBolt(h.x, 1.35, h.z, other.x, 1.0, other.z, 0x38bdf8);
            this.damageHunter(other, zapDmg, h, isOvercharged);
            if (isOvercharged) other.slowTimer = Math.max(other.slowTimer, 1.0);
            zapped++;
          }
        }
        if (zapped > 0) {
          this.spawnShockRing(h.x, h.z, isOvercharged ? 3.2 : 2.1, 0x38bdf8);
        }
      }
    }

    // Zephyr Zeus Overcharge ambient electric sparks
    if (h.zeusOverchargeTimer > 0 && Math.random() < 0.35) {
      this.spawnParticles(h.x, 1.15, h.z, 0x7dd3fc, 1, -1.2, 1.6);
    }

    // Auto-Triggered Extreme Elemental Perks!
    if ((h.perks['u_meteor'] || 0) > 0) {
      h.meteorTimer -= dt;
      if (h.meteorTimer <= 0) {
        const stacks = h.perks['u_meteor'];
        h.meteorTimer = Math.max(2.6, 4.8 - stacks * 0.5);
        this.callMeteorsForHunter(h, stacks, this.getHunterBaseDamage(h) * 1.45);
      }
    }

    if ((h.perks['u_lightning'] || 0) > 0) {
      h.lightningTimer -= dt;
      if (h.lightningTimer <= 0) {
        const stacks = h.perks['u_lightning'];
        h.lightningTimer = Math.max(1.8, 3.4 - stacks * 0.4);
        this.triggerSkyLightning(h, this.getHunterBaseDamage(h) * (1.1 + stacks * 0.25), 2 + stacks);
      }
    }

    if ((h.perks['u_frostnova'] || 0) > 0 || (h.perks['sylva_blizzard'] || 0) > 0) {
      h.frostNovaTimer -= dt;
      if (h.frostNovaTimer <= 0) {
        const stacks = (h.perks['u_frostnova'] || 0) + (h.perks['sylva_blizzard'] || 0);
        h.frostNovaTimer = Math.max(2.9, 5.0 - stacks * 0.55);
        this.triggerFrostNova(h, 4.6 + stacks * 0.7, this.getHunterBaseDamage(h) * (1.0 + stacks * 0.3));
      }
    }

    // Puț Gravitațional (u_gravity)
    if ((h.perks['u_gravity'] || 0) > 0) {
      h.gravityTimer -= dt;
      if (h.gravityTimer <= 0) {
        const stacks = h.perks['u_gravity'];
        h.gravityTimer = Math.max(3.6, 5.6 - stacks * 0.6);
        const pullRadius = 6.8 + stacks * 1.1;
        this.spawnShockRing(h.x, h.z, pullRadius, 0xa855f7);
        this.spawnParticles(h.x, 1.0, h.z, 0xc084fc, 14);
        for (const m of this.monsters) {
          if (!m.alive) continue;
          const d = Math.hypot(m.x - h.x, m.z - h.z);
          if (d < pullRadius && d > 1.8) {
            const pull = Math.min(2.6, d - 1.8);
            m.x -= ((m.x - h.x) / d) * pull;
            m.z -= ((m.z - h.z) / d) * pull;
          }
        }
        this.applyRadialDamage(h, h.x, h.z, pullRadius, this.getHunterBaseDamage(h) * (0.95 + stacks * 0.3), false, 1.2);
      }
    }

    // Shield regen
    if (h.maxShield > 0 && h.shield < h.maxShield) {
      h.shieldRegenTimer += dt;
      const regenInterval = h.perks['thorne_shield'] ? 3.0 : 5.5;
      if (h.shieldRegenTimer >= regenInterval) {
        h.shieldRegenTimer = 0;
        h.shield = Math.min(h.maxShield, h.shield + Math.round(h.maxShield * 0.35));
      }
    }
    h.rig.shieldMesh.visible = h.shield > 0;
    if (h.rig.shieldMesh.visible) {
      h.rig.shieldMesh.rotation.y = elapsed * 1.1;
    }

    // DoT Burn / Poison (Swamp amplifies DoTs by +25%, Drako takes -50% burn damage!)
    const swampDotMult = this.activeArenaId === 'swamp' ? 1.25 : 1.0;
    if (h.burnTimer > 0) {
      h.burnTimer -= dt;
      const drakoResist = h.heroId === 'drako' ? 0.5 : 1.0;
      this.damageHunter(h, h.burnDps * swampDotMult * drakoResist * dt, null, false, true);
    }
    if (h.poisonTimer > 0) {
      h.poisonTimer -= dt;
      this.damageHunter(h, h.poisonDps * swampDotMult * dt, null, false, true);
    }
    if (!h.alive) return;

    // Storm damage in Royale mode
    const distFromCenter = Math.hypot(h.x, h.z);
    if (this.activeMode === 'royale' && distFromCenter > this.stormRadius) {
      this.damageHunter(h, 28 * dt, null, false, true);
      if (!h.alive) return;
    }

    // Periodic Obsidian Cloak Relic Shield Refresh (every 12s)
    if (h.isPlayer && this.hasRelic('relic_obsidian_cloak')) {
      this.obsidianShieldTimer -= dt;
      if (this.obsidianShieldTimer <= 0) {
        this.obsidianShieldTimer = 12;
        h.maxShield = Math.max(h.maxShield, 160);
        h.shield = Math.min(h.maxShield, h.shield + 160);
        this.spawnShockRing(h.x, h.z, 2.2, 0xa855f7);
      }
    }

    // Movement Input
    let moveX = 0;
    let moveZ = 0;
    const frostSpeedBonus = this.activeArenaId === 'frost' ? 1.18 : 1.0;
    const petWolfSpeedBonus =
      h.isPlayer && this.activePet?.petId === 'pet_wolf'
        ? 0.1 * getPetStatMultiplier(this.activePet.level).passiveMult
        : 0;
    const bootsSpeedBonus = h.isPlayer && this.hasRelic('relic_moon_boots') ? 0.18 : 0;
    const speedMult =
      (1 +
        (h.perks['u_speed'] || 0) * 0.14 +
        (h.perks['zephyr_tempest'] || 0) * 0.15 +
        (h.zeusOverchargeTimer > 0 ? 0.25 : 0) +
        (h.zephyrSwiftTimer > 0 ? 0.15 : 0) +
        (h.whirlwindTimer > 0 ? 0.16 : 0) +
        petWolfSpeedBonus +
        bootsSpeedBonus +
        (h.berserkBuffTimer > 0 ? 0.18 * (h.perks['u_berserk'] || 1) : 0)) *
      frostSpeedBonus *
      (h.slowTimer > 0 ? 0.65 : 1);
    const moveSpeed = def.moveSpeed * speedMult;

    if (h.dashTimer > 0) {
      h.dashTimer -= dt;
      moveX = h.dashDirX * 22.5;
      moveZ = h.dashDirZ * 22.5;
      if (Math.random() < 0.6) {
        this.spawnParticles(h.x, 0.9, h.z, 0x38bdf8, 1, 2, 1.0);
      }
    } else if (h.isPlayer) {
      let ix = this.virtualMoveX;
      let iz = this.virtualMoveZ;
      if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) iz -= 1;
      if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) iz += 1;
      if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) ix -= 1;
      if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) ix += 1;
      const len = Math.hypot(ix, iz);
      if (len > 0.05) {
        const scale = Math.min(1, len);
        moveX = (ix / len) * moveSpeed * scale;
        moveZ = (iz / len) * moveSpeed * scale;
      } else {
        // PC Mouse Controls: Hold-LMB smooth follow OR Click-to-Move ground waypoint!
        if (this.mouseHolding) {
          this.raycastGroundFromClient(this.mouseClientX, this.mouseClientY);
        }
        if (this.mouseTargetX !== null && this.mouseTargetZ !== null) {
          const dx = this.mouseTargetX - h.x;
          const dz = this.mouseTargetZ - h.z;
          const dTarget = Math.hypot(dx, dz);
          if (dTarget > 0.55) {
            const ramp = Math.min(1, dTarget / 1.4);
            moveX = (dx / dTarget) * moveSpeed * ramp;
            moveZ = (dz / dTarget) * moveSpeed * ramp;
            this.mouseMarkerMesh.visible = true;
            const markerY = getArenaGroundHeight(this.activeArenaId, this.mouseTargetX, this.mouseTargetZ);
            this.mouseMarkerMesh.position.set(this.mouseTargetX, markerY + 0.06, this.mouseTargetZ);
            this.mouseMarkerMesh.rotation.z = elapsed * 3.4;
            const pulse = 0.88 + Math.sin(elapsed * 9) * 0.14;
            this.mouseMarkerMesh.scale.setScalar(pulse);
            this.mouseMarkerMat.opacity = this.mouseHolding ? 0.55 : 0.82;
          } else {
            if (!this.mouseHolding) {
              this.mouseTargetX = null;
              this.mouseTargetZ = null;
            }
            this.mouseMarkerMesh.visible = false;
          }
        } else {
          this.mouseMarkerMesh.visible = false;
        }
      }
    } else {
      const ai = this.computeAiMove(h, dt, moveSpeed);
      moveX = ai.vx;
      moveZ = ai.vz;
    }

    h.x += moveX * dt;
    h.z += moveZ * dt;

    // Urme de Magmă (u_firetrail)
    if ((h.perks['u_firetrail'] || 0) > 0 && Math.hypot(moveX, moveZ) > 1.2) {
      h.fireTrailTimer -= dt;
      if (h.fireTrailTimer <= 0) {
        h.fireTrailTimer = 0.24;
        const stacks = h.perks['u_firetrail'];
        this.spawnParticles(h.x, 0.25, h.z, 0xf97316, 3, -1.5, 1.4);
        this.applyRadialDamage(
          h,
          h.x,
          h.z,
          2.0,
          this.getHunterBaseDamage(h) * (0.35 + stacks * 0.18),
          false,
          0,
          12 * stacks,
        );
      }
    }

    const clampDist = Math.hypot(h.x, h.z);
    const maxR = this.arenaRadius - 1.0;
    if (clampDist > maxR) {
      h.x = (h.x / clampDist) * maxR;
      h.z = (h.z / clampDist) * maxR;
    }
    this.resolveMonolithCollision(h);
    this.resolvePropCollision(h, 0.62);
    this.resolveStructureCollision(h);

    const hunterY = getArenaGroundHeight(this.activeArenaId, h.x, h.z);
    h.rig.root.position.set(h.x, hunterY, h.z);

    // Subtle icy skate motes in Citadela Gheții while moving
    const speedMagCheck = Math.hypot(moveX, moveZ);
    if (this.activeArenaId === 'frost' && speedMagCheck > 2.2 && Math.random() < 0.22) {
      this.spawnParticles(h.x, hunterY + 0.16, h.z, 0xbae6fd, 1, 4, 0.65);
    }

    // Hunt Royale Stealth Bush Detection & Visual Cloaking
    let insideBush = false;
    for (const bush of this.stealthBushes) {
      if (Math.hypot(h.x - bush.x, h.z - bush.z) <= bush.radius) {
        insideBush = true;
        break;
      }
    }
    const nextStealth = insideBush && h.stealthRevealTimer <= 0;
    if (nextStealth !== h.inStealthBush) {
      h.inStealthBush = nextStealth;
      this.setStealthVisual(h, nextStealth);
    }

    h.isStandingStill = speedMagCheck < 0.45 && h.dashTimer <= 0;

    // Auto-attack nearest target inside range
    const extraRange =
      h.heroId === 'kael'
        ? (h.perks['kael_doubleshot'] ? 1.5 : 0) + (h.permLevel >= 3 ? 1.2 : 0)
        : 0;
    const attackRange =
      (def.attackRange + extraRange) *
      (h.perks['bram_whirl'] ? 1.2 : 1) *
      (1 + (h.perks['drako_wings'] || 0) * 0.3);

    const target = this.findNearestTarget(h, attackRange, true);

    if (h.isPlayer) {
      this.rangeRingMesh.position.set(h.x, hunterY + 0.05, h.z);
      this.rangeRingMesh.scale.setScalar(attackRange);
      if (h.inStealthBush) {
        this.rangeRingMat.color.setHex(0x34d399);
        this.rangeRingMat.opacity = 0.28;
      } else if (h.isStandingStill) {
        this.rangeRingMat.color.setHex(0xfbbf24);
        this.rangeRingMat.opacity = 0.44;
      } else {
        this.rangeRingMat.color.setHex(0x7dd3fc);
        this.rangeRingMat.opacity = 0.2;
      }

      if (target) {
        this.targetLockMesh.visible = true;
        const targetY = getArenaGroundHeight(this.activeArenaId, target.x, target.z);
        this.targetLockMesh.position.set(target.x, targetY + 0.07, target.z);
        const lockScale = target.kind === 'monster' ? 1.15 : 0.95;
        this.targetLockMesh.scale.setScalar(lockScale);
        this.lockedTargetInfo = this.describeTarget(target);
      } else {
        this.targetLockMesh.visible = false;
        this.lockedTargetInfo = null;
      }
    }

    if (target && h.attackTimer <= 0) {
      const aimAngle = Math.atan2(target.x - h.x, target.z - h.z);
      h.facing = aimAngle;
      // Attacking briefly reveals hunter from Stealth Bush
      if (h.inStealthBush) {
        h.stealthRevealTimer = 1.1;
        h.inStealthBush = false;
        this.setStealthVisual(h, false);
      }
      this.performAttack(h, aimAngle, target);
      if (h.isPlayer) {
        this.addCombatResonance(h, 6.5, 1);
        if (h.timeRiftTimer > 0) {
          this.triggerSpectralEchoVolley(h, target);
        }
      }
      const focusCadenceMult = h.isStandingStill ? 1.06 : 0.54;
      const resonanceSpdBonus =
        h.timeRiftTimer > 0
          ? h.heroId === 'kurogane'
            ? 0.45
            : 0.34
          : h.resonance >= 80
            ? 0.24
            : h.resonance >= 40
              ? 0.12
              : 0;
      const relicAtkSpd = h.isPlayer && this.hasRelic('relic_hunter_scope') ? 0.22 : 0;
      const atkSpdMult =
        (1 +
          resonanceSpdBonus +
          relicAtkSpd +
          (h.perks['u_atkspd'] || 0) * 0.2 +
          (h.perks['zephyr_tempest'] || 0) * 0.25 +
          (h.zeusOverchargeTimer > 0 ? 0.45 : 0) +
          (h.berserkBuffTimer > 0 ? 0.24 * (h.perks['u_berserk'] || 1) : 0)) *
        (h.phantomBuffTimer > 0 ? 1.28 : 1) *
        focusCadenceMult;
      h.attackTimer = 1 / (def.attackSpeed * atkSpdMult);
      h.swingTimer = 0.22;
    } else if (speedMagCheck > 0.4) {
      const desired = Math.atan2(moveX, moveZ);
      h.facing = this.lerpAngle(h.facing, desired, Math.min(1, dt * 14));
    }

    if (h.whirlwindTimer > 0) {
      h.rig.root.rotation.y += dt * 18;
    } else {
      h.rig.root.rotation.y = h.facing;
    }

    // Hero-Specific Realistic Biomechanical Locomotion & Idle Kinematics (unique for all 16 heroes!)
    const speedMag = Math.hypot(moveX, moveZ);
    const isMoving = speedMag > 0.5;
    const baseScale =
      (h.heroId === 'thorne' || h.heroId === 'ignis'
        ? 1.2
        : h.heroId === 'bram' || h.heroId === 'drako' || h.heroId === 'mordekai'
          ? 1.1
          : 1.0) * Math.pow(1.08, h.perks['thorne_fortress'] || 0);

    const isUpperBodyAction =
      (h.castAnimTimer > 0 && h.castAnimKind !== 'none') ||
      h.whirlwindTimer > 0 ||
      h.swingTimer > 0;

    if (isMoving) {
      this.applyHeroLocomotionPose(h, speedMag, elapsed, dt, !isUpperBodyAction);
    } else {
      this.applyHeroIdlePose(h.rig, h.heroId, elapsed, dt, baseScale, !isUpperBodyAction);
    }

    if (h.rig.familiar) {
      const fa = elapsed * 2.4;
      h.rig.familiar.position.set(
        Math.cos(fa) * 0.92,
        1.42 + Math.sin(elapsed * 4.8) * 0.12,
        Math.sin(fa) * 0.92,
      );
      h.rig.familiar.rotation.y = -fa;
    }

    for (const acc of h.rig.floatingAccents) {
      acc.rotation.z += dt * (h.heroId === 'celestia' ? 1.85 : 1.4);
    }

    // Continuous Visible Hero-Specific Passive Visual Signatures in Combat!
    h.passiveVfxTimer -= dt;
    if (h.passiveVfxTimer <= 0) {
      h.passiveVfxTimer = h.heroId === 'bram' || h.heroId === 'drako' || h.heroId === 'ignis' ? 0.45 : 0.62;
      const py = hunterY + 0.9;
      if (h.heroId === 'kael' && h.isStandingStill) {
        this.spawnParticles(h.x, py + 0.35, h.z, 0x4ade80, 2, -1.8, 1.2);
      } else if (h.heroId === 'bram' && h.hp / h.maxHp < 0.72) {
        this.spawnParticles(h.x, py, h.z, 0xef4444, 3, -2.5, 2.2);
      } else if (h.heroId === 'lyra') {
        this.spawnParticles(h.x, py + 0.4, h.z, 0xfb7185, 2, -1.6, 1.6);
      } else if (h.heroId === 'nyx') {
        this.spawnParticles(h.x, hunterY + 0.4, h.z, 0xa855f7, 2, -1.0, 0.9);
      } else if (h.heroId === 'thorne') {
        this.spawnParticles(h.x, py + 0.25, h.z, 0x38bdf8, 2, -0.5, 1.1);
      } else if (h.heroId === 'sylva') {
        this.spawnParticles(h.x, py + 0.45, h.z, 0xbae6fd, 2, -1.2, 0.8);
      } else if (h.heroId === 'drako') {
        this.spawnParticles(h.x - Math.sin(h.facing) * 0.45, py + 0.2, h.z - Math.cos(h.facing) * 0.45, 0xf97316, 2, -2.2, 1.8);
      } else if (h.heroId === 'zephyr') {
        this.spawnParticles(h.x, hunterY + 0.25, h.z, 0x818cf8, 2, -1.4, 1.3);
      } else if (h.heroId === 'vespera') {
        this.spawnParticles(h.x, hunterY + 0.35, h.z, 0x10b981, 2, -1.2, 1.1);
      } else if (h.heroId === 'valen') {
        this.spawnParticles(h.x, py + 0.3, h.z, 0xfde047, 2, -2.4, 1.5);
      } else if (h.heroId === 'kurogane') {
        this.spawnParticles(h.x, py + 0.15, h.z, 0xfda4af, 2, -1.5, 1.2);
      } else if (h.heroId === 'aurelia') {
        this.spawnParticles(h.x, py + 0.45, h.z, 0xfde047, 2, -2.2, 1.3);
      } else if (h.heroId === 'mordekai') {
        this.spawnParticles(h.x, hunterY + 0.4, h.z, 0xc084fc, 2, -1.4, 1.1);
      } else if (h.heroId === 'ignis') {
        this.spawnParticles(h.x, py + 0.55, h.z, 0xff6b2b, 2, -2.8, 1.9);
      } else if (h.heroId === 'celestia') {
        this.spawnParticles(h.x, py + 0.35, h.z, 0x818cf8, 2, -1.8, 1.2);
      } else if (h.heroId === 'anubis') {
        this.spawnParticles(h.x, py, h.z, 0xf59e0b, 2, -1.6, 1.2);
      }
    }

    if (h.castAnimTimer > 0 && h.castAnimKind !== 'none') {
      h.castAnimTimer = Math.max(0, h.castAnimTimer - dt);
      const norm = 1 - h.castAnimTimer / Math.max(0.1, h.castAnimDuration);
      this.applyHeroPowerPose(h.rig, h.heroId, h.castAnimKind, norm, baseScale, elapsed);
      if (h.castAnimTimer <= 0) {
        h.castAnimKind = 'none';
        h.rig.bodyGroup.scale.setScalar(baseScale);
      }
    } else if (h.whirlwindTimer > 0) {
      h.rig.rightArm.rotation.x = -Math.PI * 0.48;
      h.rig.leftArm.rotation.x = -Math.PI * 0.48;
      if (h.rig.rightForearm) h.rig.rightForearm.rotation.x = -0.18;
      if (h.rig.leftForearm) h.rig.leftForearm.rotation.x = -0.18;
      h.rig.bodyGroup.scale.setScalar(baseScale);
    } else if (h.swingTimer > 0) {
      h.swingTimer = Math.max(0, h.swingTimer - dt);
      const p = h.swingTimer / 0.22;
      const arc = Math.sin(p * Math.PI);
      this.applyHeroAttackPose(h.rig, h.heroId, arc, h.attackCounter, baseScale);
    } else {
      h.rig.bodyGroup.scale.setScalar(baseScale);
    }

    h.rig.auraGroup.rotation.y = elapsed * 1.7;

    // Live 3D Hero Chrono-Resonance Visuals (Chest Core Pulse, Weapon Harmonic Aura, Ground Chrono Ring)
    const inRift = h.timeRiftTimer > 0;
    const resNorm = inRift ? 1.0 : h.resonance / 100;
    h.rig.chestCoreMesh.rotation.y = elapsed * (2.2 + resNorm * 6.5);
    const coreMat = h.rig.chestCoreMesh.material as THREE.MeshPhysicalMaterial;
    coreMat.emissiveIntensity = 0.45 + resNorm * 1.15 + (inRift ? Math.sin(elapsed * 14) * 0.35 : 0);

    const showWeaponAura = inRift || h.resonance >= 40;
    h.rig.weaponAuraMesh.visible = showWeaponAura;
    if (showWeaponAura) {
      const wMat = h.rig.weaponAuraMesh.material as THREE.MeshBasicMaterial;
      wMat.opacity = inRift ? 0.48 : h.resonance >= 80 ? 0.32 : 0.18;
      wMat.color.setHex(inRift ? 0x38bdf8 : h.resonance >= 80 ? 0xfbbf24 : new THREE.Color(def.accentHex).getHex());
      h.rig.weaponAuraMesh.rotation.y = elapsed * 6.0;
    }

    const showChronoRing = inRift || h.resonance >= 40;
    h.rig.resonanceRingGroup.visible = showChronoRing;
    if (showChronoRing) {
      h.rig.resonanceRingGroup.rotation.y = elapsed * (inRift ? 3.4 : 1.5);
      const rUd = h.rig.resonanceRingGroup.userData as {
        outerMat?: THREE.MeshBasicMaterial;
        innerMat?: THREE.MeshBasicMaterial;
      };
      if (rUd.outerMat && rUd.innerMat) {
        const ringColor = inRift ? 0x38bdf8 : h.resonance >= 100 ? 0xfde047 : h.resonance >= 80 ? 0xf59e0b : 0x38bdf8;
        rUd.outerMat.color.setHex(ringColor);
        rUd.outerMat.opacity = inRift ? 0.62 : 0.25 + resNorm * 0.35;
        rUd.innerMat.opacity = inRift ? 0.72 : 0.2 + resNorm * 0.42;
      }
    }

    if (h.flashTimer > 0) {
      h.flashTimer -= dt;
      if (h.flashTimer <= 0) this.setFlash(h.rig.flashMeshes, false);
    }

    // Orbiting Blades / Solar Spheres
    if (h.orbitMeshes.length > 0) {
      h.orbitAngle += dt * 3.6;
      const orbitR = 2.4;
      for (let i = 0; i < h.orbitMeshes.length; i++) {
        const a = h.orbitAngle + (i / h.orbitMeshes.length) * Math.PI * 2;
        const ox = h.x + Math.cos(a) * orbitR;
        const oz = h.z + Math.sin(a) * orbitR;
        const mesh = h.orbitMeshes[i];
        mesh.position.set(ox, 0.96, oz);
        mesh.rotation.y = -a;
      }
      if (Math.floor((elapsed - dt) * 3) !== Math.floor(elapsed * 3)) {
        const orbitDmg = 26 * h.permDamageMult * (1 + (h.perks['u_damage'] || 0) * 0.2);
        this.applyRadialDamage(h, h.x, h.z, orbitR + 0.85, orbitDmg, false, 0);
      }
    }
  }

  private computeAiMove(
    h: HunterEntity,
    dt: number,
    moveSpeed: number,
  ): { vx: number; vz: number } {
    h.aiTargetTimer -= dt;
    if (h.aiTargetTimer <= 0) {
      h.aiTargetTimer = 0.45 + Math.random() * 0.35;
      h.aiWanderAngle += (Math.random() - 0.5) * 1.4;
    }

    const distCenter = Math.hypot(h.x, h.z);
    if (this.activeMode === 'royale' && distCenter > this.stormRadius - 4) {
      const toCenter = Math.atan2(-h.x, -h.z);
      return { vx: Math.sin(toCenter) * moveSpeed, vz: Math.cos(toCenter) * moveSpeed };
    }

    // AI Tactical Retreat to Team Base Fountain or Healing Sanctuary when < 36% HP
    if (h.hp < h.maxHp * 0.36) {
      const ownBase = h.team === 'blue' ? this.mobaLayout.blueBase : this.mobaLayout.redBase;
      const distBase = Math.hypot(ownBase.x - h.x, ownBase.z - h.z);
      if (distBase < 3.4) return { vx: 0, vz: 0 };
      const a = Math.atan2(ownBase.x - h.x, ownBase.z - h.z);
      return { vx: Math.sin(a) * moveSpeed, vz: Math.cos(a) * moveSpeed };
    }

    // Respect Enemy Turrets: back off if inside enemy turret range with no allied minions tanking!
    for (const st of this.mobaStructures) {
      if (!st.alive || st.kind !== 'turret' || st.team === 'neutral' || st.team === h.team) continue;
      const dTurret = Math.hypot(st.x - h.x, st.z - h.z);
      if (dTurret < 9.3) {
        const hasAlliedMinionUnderTurret = this.laneMinions.some(
          (m) => m.alive && m.team === h.team && Math.hypot(m.x - st.x, m.z - st.z) < 8.8,
        );
        if (!hasAlliedMinionUnderTurret) {
          const away = Math.atan2(h.x - st.x, h.z - st.z);
          return { vx: Math.sin(away) * moveSpeed, vz: Math.cos(away) * moveSpeed };
        }
      }
    }

    // AI uses tactical skill & ultimate
    if (h.skillCooldown <= 0 && Math.random() < 0.025) {
      const near = this.findNearestTarget(h, 7.8);
      if (near) this.executeSkill(h);
    }
    if (h.ultCooldown <= 0 && Math.random() < 0.018) {
      const near = this.findNearestTarget(h, 7.0);
      if (near) this.executeUltimate(h);
    }

    // Grab nearby XP/Gold/Heal pickups
    let bestPickup: PickupEntity | null = null;
    let bestDist = 9.5;
    for (const p of this.pickups) {
      const d = Math.hypot(p.x - h.x, p.z - h.z);
      if (d < bestDist) {
        bestDist = d;
        bestPickup = p;
      }
    }
    if (bestPickup) {
      const a = Math.atan2(bestPickup.x - h.x, bestPickup.z - h.z);
      return { vx: Math.sin(a) * moveSpeed, vz: Math.cos(a) * moveSpeed };
    }

    // Fight nearby enemy champion, lane minion, jungle power crystal, or enemy turret!
    const nearest = this.findNearestTarget(h, 16);
    if (nearest) {
      const d = Math.hypot(nearest.x - h.x, nearest.z - h.z);
      const def = getHeroDef(h.heroId);
      const idealDist = Math.max(2.4, def.attackRange * 0.72);
      const a = Math.atan2(nearest.x - h.x, nearest.z - h.z);
      if (d > idealDist) {
        return { vx: Math.sin(a) * moveSpeed, vz: Math.cos(a) * moveSpeed };
      }
      return {
        vx: Math.sin(a + Math.PI / 2) * moveSpeed * 0.55,
        vz: Math.cos(a + Math.PI / 2) * moveSpeed * 0.55,
      };
    }

    // March along assigned MOBA lane waypoints toward Enemy Nexus!
    const rawPts = this.mobaLayout.lanes[h.assignedLane];
    const pts = h.team === 'blue' ? rawPts : [...rawPts].reverse();
    let targetWp = pts[pts.length - 1];
    for (let i = 0; i < pts.length; i++) {
      const wp = pts[i];
      const distEnd = Math.hypot(pts[pts.length - 1].x - h.x, pts[pts.length - 1].z - h.z);
      const wpDistEnd = Math.hypot(pts[pts.length - 1].x - wp.x, pts[pts.length - 1].z - wp.z);
      if (wpDistEnd < distEnd - 3.2) {
        targetWp = wp;
        break;
      }
    }
    const laneAngle = Math.atan2(targetWp.x - h.x, targetWp.z - h.z);
    return {
      vx: Math.sin(laneAngle) * moveSpeed * 0.88,
      vz: Math.cos(laneAngle) * moveSpeed * 0.88,
    };
  }

  private findNearestTarget(
    h: HunterEntity,
    maxRange: number,
    includeProps = false,
  ): {
    x: number;
    z: number;
    kind: 'hunter' | 'monster' | 'lane_minion' | 'structure' | 'chest' | 'prop';
    id?: string;
  } | null {
    let best: {
      x: number;
      z: number;
      kind: 'hunter' | 'monster' | 'lane_minion' | 'structure' | 'chest' | 'prop';
      id?: string;
    } | null = null;
    let bestDist = maxRange;

    // 1. Opposing Team Champions
    for (const other of this.hunters) {
      if (other.id === h.id || !other.alive || other.team === h.team) continue;
      const d = Math.hypot(other.x - h.x, other.z - h.z);
      if (other.inStealthBush && d > 2.5) continue;
      if (d < bestDist) {
        bestDist = d;
        best = { x: other.x, z: other.z, kind: 'hunter', id: other.id };
      }
    }

    // 2. Opposing Lane Minions
    for (const lm of this.laneMinions) {
      if (!lm.alive || lm.team === h.team) continue;
      const d = Math.hypot(lm.x - h.x, lm.z - h.z) - lm.radius * 0.4;
      if (d < bestDist) {
        bestDist = d;
        best = { x: lm.x, z: lm.z, kind: 'lane_minion', id: lm.id };
      }
    }

    // 3. Jungle Monsters, Mini-Bosses & Epic River Boss
    for (const m of this.monsters) {
      if (!m.alive) continue;
      const d = Math.hypot(m.x - h.x, m.z - h.z) - m.radius * 0.5;
      if (d < bestDist) {
        bestDist = d;
        best = { x: m.x, z: m.z, kind: 'monster', id: m.id };
      }
    }

    // 4. Opposing MOBA Structures (Turrets, Inhibitor, Nexus) & Neutral Jungle Power Crystals
    for (const st of this.mobaStructures) {
      if (!st.alive || st.team === h.team) continue;
      const d = Math.hypot(st.x - h.x, st.z - h.z) - st.radius * 0.55;
      if (d < bestDist) {
        bestDist = d;
        best = { x: st.x, z: st.z, kind: 'structure', id: st.id };
      }
    }

    // 5. Treasure Chests
    for (const c of this.chests) {
      const d = Math.hypot(c.x - h.x, c.z - h.z);
      if (d < bestDist) {
        bestDist = d;
        best = { x: c.x, z: c.z, kind: 'chest' };
      }
    }

    // 6. Destructible Props (lowest priority)
    if (!best && includeProps) {
      let bestPropDist = maxRange;
      for (const prop of this.destructibles) {
        const d = Math.hypot(prop.x - h.x, prop.z - h.z) - prop.radius * 0.5;
        if (d < bestPropDist) {
          bestPropDist = d;
          best = { x: prop.x, z: prop.z, kind: 'prop', id: prop.id };
        }
      }
    }

    return best;
  }

  private performAttack(
    h: HunterEntity,
    aimAngle: number,
    _target: { x: number; z: number },
  ) {
    h.attackCounter += 1;
    const def = getHeroDef(h.heroId);
    if (h.isPlayer) soundSynth.playAttack(def.attackStyle);

    let dmg = this.getHunterBaseDamage(h);
    // Hunt Royale Focus Stance bonus (+20% damage when planted & firing)
    if (h.isStandingStill) {
      dmg *= 1.2;
    }

    if (h.heroId === 'bram' && h.perks['bram_fury']) {
      const missingRatio = 1 - h.hp / h.maxHp;
      dmg *= 1 + missingRatio * 0.55 * h.perks['bram_fury'];
    }

    let critChance =
      0.08 + (h.perks['u_overcharge'] || 0) * 0.15 + (this.activeArenaId === 'crypt' ? 0.15 : 0);
    if (h.heroId === 'nyx') critChance += 0.22 + (h.perks['nyx_crit'] || 0) * 0.2;
    if (h.heroId === 'kael' && h.permLevel >= 3) critChance += 0.15;
    if (h.awakened) critChance += 0.15;
    if (h.isPlayer) {
      critChance += this.playerGearBonuses.critChance;
      if (this.hasRelic('relic_hunter_scope')) critChance += 0.22;
    }
    if (h.isPlayer && this.activePet?.petId === 'pet_wolf') {
      critChance += 0.12 * getPetStatMultiplier(this.activePet.level).passiveMult;
    }
    if (h.nyxCritBuffTimer > 0) critChance = 1.0;
    const isCrit = Math.random() < critChance;
    if (isCrit) {
      const stoneCritBonus = h.isPlayer ? this.playerGearBonuses.critDmgBonus : 0;
      const critMult =
        (h.heroId === 'nyx' ? 1.8 + (h.perks['nyx_crit'] || 0) * 0.4 : 1.65) + stoneCritBonus;
      dmg *= critMult;
      if ((h.perks['u_overcharge'] || 0) > 0) {
        h.ultCooldown = Math.max(0, h.ultCooldown - 0.6 * h.perks['u_overcharge']);
      }
    }

    const multishot = h.perks['u_multishot'] || 0;

    if (
      def.attackStyle === 'axe' ||
      def.attackStyle === 'greatsword' ||
      def.attackStyle === 'holyhammer' ||
      def.attackStyle === 'roninblade' ||
      def.attackStyle === 'voidscythe'
    ) {
      const isDrako = def.attackStyle === 'greatsword';
      const isValen = def.attackStyle === 'holyhammer';
      const isKurogane = def.attackStyle === 'roninblade';
      const isMordekai = def.attackStyle === 'voidscythe';
      const isWhirl = !isDrako && !isValen && !isKurogane && !isMordekai && (h.perks['bram_whirl'] || 0) > 0;
      const cleaveRange =
        def.attackRange *
        (isWhirl ? 1.25 : isMordekai ? 1.18 : isDrako || isKurogane ? 1.15 : isValen ? 1.12 : 1.0) *
        (1 + (h.perks['drako_wings'] || 0) * 0.3 + (h.perks['mordekai_reap'] || 0) * 0.16);
      const shockColor = isCrit
        ? 0xfbbf24
        : isValen
          ? 0xfde047
          : isKurogane
            ? 0xf43f5e
            : isMordekai
              ? 0xc084fc
              : isDrako
                ? 0xef4444
                : 0xf97316;
      this.spawnSlashArc(
        h.x,
        h.z,
        aimAngle,
        shockColor,
        isWhirl || isMordekai ? 1.72 : isDrako || isValen || isKurogane ? 1.52 : 1.2,
      );
      this.spawnShockRing(
        h.x + (isWhirl ? 0 : Math.sin(aimAngle) * 1.4),
        h.z + (isWhirl ? 0 : Math.cos(aimAngle) * 1.4),
        cleaveRange * 0.85,
        shockColor,
      );

      const hitX = isWhirl ? h.x : h.x + Math.sin(aimAngle) * 1.35;
      const hitZ = isWhirl ? h.z : h.z + Math.cos(aimAngle) * 1.35;
      const slowDur =
        (h.perks['bram_seismic'] || 0) * 1.2 +
        (isValen ? 0.6 : 0) +
        (isMordekai ? 0.9 : 0);
      const burnDps = isDrako
        ? 16 + (h.perks['drako_inferno'] || 0) * 10
        : isValen
          ? 12 + (h.perks['valen_smite'] || 0) * 10
          : isKurogane
            ? 14 + (h.perks['kurogane_sakura'] || 0) * 10
            : 0;
      const poisonDps = isMordekai ? 16 + (h.perks['mordekai_reap'] || 0) * 10 : 0;
      this.applyRadialDamage(h, hitX, hitZ, cleaveRange, dmg, isCrit, slowDur, burnDps, poisonDps);

      // Kurogane (Ronin Samurai): Every 3rd slash (2nd with Iaido perk) fires a piercing crimson crescent wave!
      if (isKurogane) {
        const iaidoStep = (h.perks['kurogane_iaido'] || 0) > 0 ? 2 : 3;
        if (h.attackCounter % iaidoStep === 0) {
          this.spawnSlashArc(h.x, h.z, aimAngle + 0.35, 0xfda4af, 1.85);
          const waveCount = 1 + Math.min(2, multishot);
          for (let i = 0; i < waveCount; i++) {
            const off = waveCount === 1 ? 0 : (i - (waveCount - 1) / 2) * 0.2;
            this.spawnProjectile(h, aimAngle + off, dmg * 1.32, 28, 0xf43f5e, 0, true, 'dagger', 16, 0, 0, 0, 0, {
              piercing: true,
            });
          }
        }
        return;
      }

      // Mordekai (Abyssal Lord): Sweeping Void Scythe gently pulls nearby monsters inward + fires amethyst rift wave!
      if (isMordekai) {
        for (const m of this.monsters) {
          if (!m.alive) continue;
          const d = Math.hypot(m.x - hitX, m.z - hitZ);
          if (d > 1.2 && d <= cleaveRange + 1.2) {
            m.x += ((h.x - m.x) / d) * 0.85;
            m.z += ((h.z - m.z) / d) * 0.85;
          }
        }
        this.spawnProjectile(h, aimAngle, dmg * 0.65, 20, 0xc084fc, 1.6, isCrit, 'orb', 0, 14, 0, 0, 0.9);
        return;
      }

      // Valen (Paladin): Golden solar wave projectile + every 4th strike triggers Solar Burst!
      if (isValen) {
        const waveCount = 1 + Math.min(2, multishot);
        for (let i = 0; i < waveCount; i++) {
          const offset = waveCount === 1 ? 0 : (i - (waveCount - 1) / 2) * 0.24;
          this.spawnProjectile(h, aimAngle + offset, dmg * 0.65, 20, 0xfde047, 1.6, isCrit, 'orb', 10);
        }
        if (h.attackCounter % 4 === 0 || (h.perks['valen_smite'] || 0) > 0) {
          const burstRad = 4.2 + (h.perks['valen_smite'] || 0) * 0.8;
          this.spawnShockRing(h.x, h.z, burstRad, 0xfde047);
          this.applyRadialDamage(h, h.x, h.z, burstRad, dmg * 0.72, true, 1.0, 14);
        }
        return;
      }

      if (!isDrako) {
        const axeCount = 1 + Math.min(2, multishot);
        for (let i = 0; i < axeCount; i++) {
          const offset = axeCount === 1 ? 0 : (i - (axeCount - 1) / 2) * 0.24;
          this.spawnProjectile(
            h,
            aimAngle + offset,
            dmg * 0.68,
            16.5,
            0xf97316,
            0,
            isCrit,
            'axe',
            0,
            0,
            0,
            0,
            slowDur * 0.5,
            {
              piercing: true,
              boomerang: {
                returning: false,
                startX: h.x,
                startZ: h.z,
                maxDist: 6.8,
                spinSpeed: 18,
              },
            },
          );
        }
      }

      if (isDrako) {
        const waveCount = 3 + (h.perks['drako_inferno'] || 0);
        for (let i = 0; i < waveCount; i++) {
          const offset = (i - (waveCount - 1) / 2) * 0.22;
          this.spawnProjectile(h, aimAngle + offset, dmg * 0.52, 18.5, 0xf97316, 1.75, false, 'orb', 16);
        }
      }
      return;
    }

    let count = 1 + multishot;
    if (h.heroId === 'kael' && h.perks['kael_doubleshot']) count += h.perks['kael_doubleshot'];
    if (h.heroId === 'nyx' && h.perks['nyx_fan']) count += h.perks['nyx_fan'] * 2;
    if (h.heroId === 'sylva' && h.perks['sylva_shatter']) count += 1;
    if (h.heroId === 'anubis' && h.perks['anubis_scarab']) count += h.perks['anubis_scarab'];
    if (h.heroId === 'ignis' && h.perks['ignis_salvo']) count += h.perks['ignis_salvo'];
    if (h.heroId === 'celestia') count += 1 + (h.perks['celestia_orbit'] || 0);

    const isKaelSniper = h.heroId === 'kael' && h.attackCounter % 3 === 0;
    const isIgnisOvercharge = h.heroId === 'ignis' && h.attackCounter % 4 === 0;
    if (isKaelSniper) {
      dmg *= 1.35;
      this.spawnShockRing(h.x, h.z, 1.85, 0xa3e635);
    } else if (isIgnisOvercharge) {
      dmg *= 1.55;
      this.spawnShockRing(h.x, h.z, 2.4, 0xff6b2b);
    }

    const spread = h.heroId === 'celestia' ? 0.14 : 0.16;
    const shape =
      def.attackStyle === 'bow' || def.attackStyle === 'frostlance' || def.attackStyle === 'solarbeam'
        ? 'arrow'
        : def.attackStyle === 'dagger' || def.attackStyle === 'sandcurse'
          ? 'dagger'
          : 'orb';
    const color =
      def.attackStyle === 'bow'
        ? isKaelSniper
          ? 0xa3e635
          : 0x4ade80
        : def.attackStyle === 'frostlance'
          ? 0x38bdf8
          : def.attackStyle === 'stormbolt'
            ? 0x7dd3fc
            : def.attackStyle === 'fireball'
              ? 0xf97316
              : def.attackStyle === 'dagger'
                ? 0xc084fc
                : def.attackStyle === 'venomorb'
                  ? 0x10b981
                  : def.attackStyle === 'sandcurse'
                    ? 0xf59e0b
                    : def.attackStyle === 'solarbeam'
                      ? 0xfde047
                      : def.attackStyle === 'magmacannon'
                        ? isIgnisOvercharge
                          ? 0xfef08a
                          : 0xff6b2b
                        : def.attackStyle === 'starcomet'
                          ? 0x818cf8
                          : 0x38bdf8;
    const spd =
      def.attackStyle === 'bow'
        ? isKaelSniper
          ? 29
          : 23
        : def.attackStyle === 'solarbeam'
          ? 28
          : def.attackStyle === 'starcomet'
            ? 25
            : def.attackStyle === 'frostlance'
              ? 23
              : def.attackStyle === 'stormbolt' || def.attackStyle === 'sandcurse'
                ? 24
                : def.attackStyle === 'dagger'
                  ? 21
                  : def.attackStyle === 'venomorb' || def.attackStyle === 'magmacannon'
                    ? 19
                    : 16;
    const aoe =
      def.attackStyle === 'fireball'
        ? 2.2 * (1 + (h.perks['lyra_burn'] || 0) * 0.35) + (h.perks['thorne_fortress'] || 0) * 0.6
        : def.attackStyle === 'magmacannon'
          ? (isIgnisOvercharge ? 3.5 : 2.65) + (h.perks['ignis_siege'] || 0) * 0.55
          : def.attackStyle === 'starcomet'
            ? 1.55 + (h.perks['celestia_nova'] || 0) * 0.4
            : def.attackStyle === 'venomorb'
              ? 2.1 + (h.perks['vespera_toxin'] || 0) * 0.45
              : def.attackStyle === 'frostlance' && (h.perks['sylva_shatter'] || 0) > 0
                ? 1.8 + h.perks['sylva_shatter'] * 0.55
                : (h.perks['thorne_fortress'] || 0) > 0
                  ? 1.8
                  : 0;
    const burn =
      def.attackStyle === 'fireball'
        ? 10 + (h.perks['lyra_burn'] || 0) * 12
        : def.attackStyle === 'magmacannon'
          ? 18 + (h.perks['ignis_furnace'] || 0) * 12
          : def.attackStyle === 'solarbeam'
            ? 12 + (h.perks['aurelia_judgement'] || 0) * 10
            : def.attackStyle === 'sandcurse'
              ? 12 + (h.perks['anubis_curse'] || 0) * 10
              : 0;
    const poison =
      (h.perks['kael_poison'] || 0) * 14 +
      (def.attackStyle === 'venomorb' ? 20 + (h.perks['vespera_toxin'] || 0) * 14 : 0);
    const ricochets =
      (h.perks['kael_ricochet'] || 0) * 2 +
      (def.attackStyle === 'starcomet' ? 2 : 0) +
      (def.attackStyle === 'sandcurse' && (h.perks['anubis_scarab'] || 0) > 0 ? 2 : 0);
    const chains =
      (h.perks['thorne_thunder'] || 0) * 2 +
      (def.attackStyle === 'stormbolt' ? 2 + (h.perks['zephyr_arc'] || 0) * 2 : 0) +
      (def.attackStyle === 'starcomet' ? 1 : 0) +
      (def.attackStyle === 'sandcurse' ? 1 + (h.perks['anubis_curse'] || 0) * 2 : 0);
    const applySlow =
      def.attackStyle === 'frostlance'
        ? 2.2
        : def.attackStyle === 'starcomet'
          ? 0.9
          : def.attackStyle === 'venomorb'
            ? 1.2 + (h.perks['vespera_web'] || 0) * 0.9
            : 0;

    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : (i - (count - 1) / 2) * spread;
      this.spawnProjectile(
        h,
        aimAngle + offset,
        dmg,
        isKaelSniper ? spd * 1.24 : spd,
        color,
        aoe,
        isCrit || isKaelSniper || isIgnisOvercharge,
        shape,
        burn,
        poison,
        ricochets,
        chains,
        applySlow,
        {
          piercing: isKaelSniper || def.attackStyle === 'sandcurse' || def.attackStyle === 'solarbeam',
          leaveLavaPool: (h.heroId === 'lyra' || (h.heroId === 'ignis' && isIgnisOvercharge)) && i === 0,
          applyFrostStack: h.heroId === 'sylva',
          nyxMark: h.heroId === 'nyx',
        },
      );
    }

    if (h.heroId === 'aurelia') {
      // Seraphim passive: each piercing solar lance restores a whisper of light HP
      h.hp = Math.min(h.maxHp, h.hp + 10 + (h.perks['aurelia_wings'] || 0) * 6);
    } else if (h.heroId === 'celestia') {
      // Astral Chrono passive: every star-comet volley trims skill cooldown
      const cdTrim = 0.22 + (h.perks['celestia_chrono'] || 0) * 0.14;
      h.skillCooldown = Math.max(0, h.skillCooldown - cdTrim);
    }

    if (isKaelSniper) {
      this.spawnShockRing(h.x, h.z, 1.75, 0xfbbf24);
    }

    if (h.heroId === 'zephyr') {
      h.zephyrSwiftTimer = 1.8;
    }

    if (h.heroId === 'zephyr' && (h.perks['zephyr_volt'] || 0) > 0 && h.attackCounter % 4 === 0) {
      const stacks = h.perks['zephyr_volt'];
      this.triggerSkyLightning(h, dmg * (1.2 + stacks * 0.35), 2 + stacks);
    }
  }

  private applyRadialDamage(
    attacker: HunterEntity,
    cx: number,
    cz: number,
    radius: number,
    damage: number,
    isCrit: boolean,
    slowDuration = 0,
    burnDps = 0,
    poisonDps = 0,
  ) {
    let hitAny = false;

    for (const m of this.monsters) {
      if (!m.alive) continue;
      if (Math.hypot(m.x - cx, m.z - cz) <= radius + m.radius) {
        this.damageMonster(m, damage, attacker, isCrit);
        if (slowDuration > 0) m.slowTimer = Math.max(m.slowTimer, slowDuration);
        if (burnDps > 0) {
          m.burnTimer = 3.0;
          m.burnDps = Math.max(m.burnDps, burnDps);
        }
        if (poisonDps > 0) {
          m.poisonTimer = 3.0;
          m.poisonDps = Math.max(m.poisonDps, poisonDps);
        }
        hitAny = true;
      }
    }

    for (const other of this.hunters) {
      if (!other.alive || other.id === attacker.id || other.team === attacker.team) continue;
      if (Math.hypot(other.x - cx, other.z - cz) <= radius + 0.75) {
        this.damageHunter(other, damage, attacker, isCrit);
        if (slowDuration > 0) other.slowTimer = Math.max(other.slowTimer, slowDuration);
        if (burnDps > 0) {
          other.burnTimer = 3.0;
          other.burnDps = Math.max(other.burnDps, burnDps);
        }
        if (poisonDps > 0) {
          other.poisonTimer = 3.0;
          other.poisonDps = Math.max(other.poisonDps, poisonDps);
        }
        hitAny = true;
      }
    }

    for (const lm of this.laneMinions) {
      if (!lm.alive || lm.team === attacker.team) continue;
      if (Math.hypot(lm.x - cx, lm.z - cz) <= radius + lm.radius) {
        this.damageLaneMinion(lm, damage, attacker, isCrit);
        hitAny = true;
      }
    }

    for (const st of this.mobaStructures) {
      if (!st.alive || st.team === attacker.team) continue;
      if (Math.hypot(st.x - cx, st.z - cz) <= radius + st.radius) {
        this.damageMobaStructure(st, damage, attacker, isCrit);
        hitAny = true;
      }
    }

    for (let i = this.chests.length - 1; i >= 0; i--) {
      const c = this.chests[i];
      if (Math.hypot(c.x - cx, c.z - cz) <= radius + 0.8) {
        this.damageChest(i, damage, attacker);
        hitAny = true;
      }
    }

    for (let i = this.destructibles.length - 1; i >= 0; i--) {
      const prop = this.destructibles[i];
      if (Math.hypot(prop.x - cx, prop.z - cz) <= radius + prop.radius) {
        this.damageDestructible(i, damage, attacker);
        hitAny = true;
      }
    }

    if (hitAny && attacker.isPlayer && isCrit) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);
      this.cameraShake = Math.max(this.cameraShake, 0.18);
    }
  }

  private updateMonster(m: MonsterEntity, dt: number, elapsed: number) {
    if (!m.alive) return;

    if (m.flashTimer > 0) {
      m.flashTimer -= dt;
      if (m.flashTimer <= 0) this.setFlash(m.rig.flashMeshes, false);
    }
    if (m.slowTimer > 0) m.slowTimer -= dt;
    if (m.attackCooldown > 0) m.attackCooldown -= dt;

    for (const part of m.rig.floatingParts) {
      part.rotation.y += dt * 1.4;
    }

    const swampDotMult = this.activeArenaId === 'swamp' ? 1.25 : 1.0;
    if (m.burnTimer > 0) {
      m.burnTimer -= dt;
      this.damageMonster(m, m.burnDps * swampDotMult * dt, null, false, true);
    }
    if (m.poisonTimer > 0) {
      m.poisonTimer -= dt;
      this.damageMonster(m, m.poisonDps * swampDotMult * dt, null, false, true);
    }
    if (!m.alive) return;

    // Sylva Solid Freeze: freezes monster completely in place with icy shimmer!
    if (m.freezeTimer > 0) {
      m.freezeTimer = Math.max(0, m.freezeTimer - dt);
      m.windupTimer = 0;
      m.rig.body.scale.setScalar(1.0);
      if (Math.random() < 0.28) {
        this.spawnParticles(m.x, 0.9, m.z, 0x67e8f9, 1, 2, 0.9);
      }
      return;
    }

    const isBoss = m.type === 'boss';
    const isMiniBoss = m.type.startsWith('miniboss_');
    const biomeRoster = getBiomeRoster(this.activeArenaId);

    // Boss & Mini-Boss Minion Reinforcement Summons at HP Thresholds!
    const hpRatio = m.hp / Math.max(1, m.maxHp);
    if (isBoss && ((m.bossSummonPhase === 0 && hpRatio < 0.66) || (m.bossSummonPhase === 1 && hpRatio < 0.32))) {
      m.bossSummonPhase += 1;
      const summonCount = m.bossSummonPhase === 1 ? 3 : 4;
      const pool = biomeRoster.regularPool;
      this.spawnShockRing(m.x, m.z, 6.2, biomeRoster.palette.accent);
      this.triggerFlashLight(m.x, m.z, biomeRoster.palette.accent, 6.8);
      for (let s = 0; s < summonCount; s++) {
        const sa = (s / summonCount) * Math.PI * 2 + elapsed;
        const nextType = pool[s % Math.min(3, pool.length)];
        this.spawnMonster(nextType);
        const added = this.monsters[this.monsters.length - 1];
        if (added) {
          added.x = m.x + Math.cos(sa) * 3.4;
          added.z = m.z + Math.sin(sa) * 3.4;
          added.rig.root.position.set(added.x, getArenaGroundHeight(this.activeArenaId, added.x, added.z), added.z);
          this.spawnShockRing(added.x, added.z, 2.0, biomeRoster.palette.accent);
        }
      }
      this.activeEventBanner = `BOSS-UL CHEAMĂ ÎNTĂRIRI (${summonCount} MINIONI)!`;
      this.activeEventBannerTimer = 3.0;
      soundSynth.playTelegraphWarn();
    } else if (isMiniBoss && m.bossSummonPhase === 0 && hpRatio < 0.5) {
      m.bossSummonPhase = 1;
      const pool = biomeRoster.regularPool;
      for (let s = 0; s < 2; s++) {
        const sa = s * Math.PI + m.facing;
        this.spawnMonster(pool[s % Math.min(2, pool.length)]);
        const added = this.monsters[this.monsters.length - 1];
        if (added) {
          added.x = m.x + Math.cos(sa) * 2.8;
          added.z = m.z + Math.sin(sa) * 2.8;
          added.rig.root.position.set(added.x, getArenaGroundHeight(this.activeArenaId, added.x, added.z), added.z);
          this.spawnShockRing(added.x, added.z, 1.8, biomeRoster.palette.accent);
        }
      }
    }

    let target: HunterEntity | null = null;
    let bestDist = isBoss || isMiniBoss ? 40 : 16;
    for (const h of this.hunters) {
      if (!h.alive) continue;
      const d = Math.hypot(h.x - m.x, h.z - m.z);
      // Hunt Royale Stealth Bush: monsters lose aggro beyond 2.4 units
      if (h.inStealthBush && d > 2.4) continue;
      if (d < bestDist) {
        bestDist = d;
        target = h;
      }
    }

    if (m.roleCooldown > 0) m.roleCooldown -= dt;

    let isMoving = false;
    if (target) {
      const a = Math.atan2(target.x - m.x, target.z - m.z);
      m.facing = a;
      m.rig.root.rotation.y = a;

      // Active Charger Lunge Motion
      if (m.chargeTimer > 0) {
        m.chargeTimer -= dt;
        isMoving = true;
        const chargeSpd = m.speed * 2.45;
        m.x += m.chargeDirX * chargeSpd * dt;
        m.z += m.chargeDirZ * chargeSpd * dt;
        const chargeDist = Math.hypot(m.x, m.z);
        const maxChargeDist = this.arenaRadius - 1.2;
        if (chargeDist > maxChargeDist) {
          const s = maxChargeDist / chargeDist;
          m.x *= s;
          m.z *= s;
          m.chargeTimer = 0;
        }
        if (Math.random() < 0.5) {
          this.spawnParticles(m.x, getArenaGroundHeight(this.activeArenaId, m.x, m.z) + 0.4, m.z, biomeRoster.palette.accent, 1, 5, 1.4);
        }
        for (const h of this.hunters) {
          if (h.alive && Math.hypot(h.x - m.x, h.z - m.z) <= m.radius + 1.05) {
            this.damageHunter(h, m.damage * 1.15, null, true);
            m.chargeTimer = 0;
            m.attackCooldown = 1.25;
            this.spawnShockRing(m.x, m.z, m.radius + 1.6, biomeRoster.palette.accent);
            break;
          }
        }
      } else {
        const strikeDist = m.radius + (isBoss || isMiniBoss ? 1.45 : 1.05);

        // Tactical Ranged Caster Minions (Skeleton, Wyvern, Mini-Boss Lich): fire dodgeable glowing biome bolts!
        if (m.minionRole === 'caster' && bestDist > strikeDist + 1.5 && bestDist < 12.5 && m.roleCooldown <= 0 && m.windupTimer <= 0) {
          m.roleCooldown = isMiniBoss ? 2.4 : 3.2;
          const boltCol = biomeRoster.palette.accent;
          const count = isMiniBoss ? 3 : 1;
          for (let b = 0; b < count; b++) {
            const offset = count === 1 ? 0 : (b - 1) * 0.28;
            this.spawnEnemyBolt(m, a + offset, boltCol, isMiniBoss ? 14.5 : 12.2, isMiniBoss ? 0.9 : 0.72);
          }
          this.spawnParticles(m.x, getArenaGroundHeight(this.activeArenaId, m.x, m.z) + 1.1, m.z, boltCol, 6, 1, 2.0);
        }

        // Tactical Charger Bruisers (Golem, Shadowknight, Mini-Boss Ogre/Titan): telegraphed forward charge!
        if (m.minionRole === 'charger' && bestDist > strikeDist + 2.2 && bestDist < 10.0 && m.roleCooldown <= 0 && m.windupTimer <= 0) {
          m.roleCooldown = isMiniBoss ? 4.4 : 5.2;
          m.chargeDirX = Math.sin(a);
          m.chargeDirZ = Math.cos(a);
          m.chargeTimer = 0.52;
          this.spawnShockRing(m.x, m.z, 2.4, biomeRoster.palette.accent);
        }

        const preferRange = m.minionRole === 'caster' && !isMiniBoss ? 6.2 : strikeDist;
        if (bestDist > preferRange && m.windupTimer <= 0) {
          isMoving = true;
          const spd = m.speed * (m.slowTimer > 0 ? 0.52 : 1);
          // Swarmers weave slightly while closing in so packs flank organically!
          const flankOffset = m.minionRole === 'swarmer' ? Math.sin(elapsed * 3.8 + m.radius * 7) * 0.34 : 0;
          const moveAng = a + flankOffset;
          m.x += Math.sin(moveAng) * spd * dt;
          m.z += Math.cos(moveAng) * spd * dt;
          m.rig.body.position.y = Math.abs(Math.sin(elapsed * 7.5)) * (m.type === 'wyvern' ? 0.2 : 0.09);

          // Monsters & mini-bosses smash destructible trees/rocks blocking their charge!
          if (m.attackCooldown <= 0) {
            for (let pi = this.destructibles.length - 1; pi >= 0; pi--) {
              const prop = this.destructibles[pi];
              if (Math.hypot(prop.x - m.x, prop.z - m.z) <= m.radius + prop.radius + 0.45) {
                this.damageDestructible(pi, m.damage * (isBoss || isMiniBoss ? 1.8 : 0.9), null);
                m.attackCooldown = 0.7;
                break;
              }
            }
          }
        } else if (bestDist <= strikeDist + 0.6 && m.attackCooldown <= 0) {
          if (m.windupTimer <= 0) {
            const windupDur = isBoss ? 0.62 : isMiniBoss ? 0.54 : 0.38;
            m.windupTimer = windupDur;
            const reach = isBoss ? 4.2 : isMiniBoss ? 3.6 : m.radius + 1.45;
            // Hunt Royale Red Expanding Ground Telegraph Disc!
            this.spawnTelegraph(m.x, m.z, reach, windupDur, 'monster', 0, m.id);
            if (isBoss || isMiniBoss) {
              const ringColor =
                m.type === 'miniboss_ogre'
                  ? 0xf59e0b
                  : m.type === 'miniboss_lich'
                    ? 0x38bdf8
                    : m.type === 'miniboss_titan'
                      ? 0xf97316
                      : 0xe879f9;
              this.spawnShockRing(m.x, m.z, reach, ringColor);
            }
          }
        }
      }

      if (m.windupTimer > 0) {
        m.windupTimer -= dt;
        m.rig.body.scale.setScalar(1.0 + 0.14 * Math.sin(elapsed * 22));
        if (m.windupTimer <= 0) {
          m.rig.body.scale.setScalar(1);
          m.attackCooldown = isBoss ? 1.48 : isMiniBoss ? 1.32 : 1.15;
          const reach = isBoss ? 4.2 : isMiniBoss ? 3.6 : m.radius + 1.45;
          for (const h of this.hunters) {
            if (!h.alive) continue;
            if (Math.hypot(h.x - m.x, h.z - m.z) <= reach) {
              this.damageHunter(h, m.damage, null, false);
              if (m.type === 'miniboss_lich') {
                h.slowTimer = Math.max(h.slowTimer, 1.8);
              } else if (m.type === 'miniboss_titan') {
                h.burnTimer = 2.5;
                h.burnDps = Math.max(h.burnDps, 14);
              }
            }
          }
          // Enemy strikes also shatter nearby destructible arena decor!
          for (let pi = this.destructibles.length - 1; pi >= 0; pi--) {
            const prop = this.destructibles[pi];
            if (Math.hypot(prop.x - m.x, prop.z - m.z) <= reach + prop.radius) {
              this.damageDestructible(pi, m.damage * 1.45, null);
            }
          }
        }
      }
    } else {
      m.rig.body.position.y = Math.sin(elapsed * 2.5) * (m.type === 'wyvern' ? 0.16 : 0.04);
    }

    // Articulated Monster Rig Limb, Wing & Head Animations!
    const swingFreq = isMoving ? 9.0 : 2.6;
    const swingAmp = m.windupTimer > 0 ? 0.85 : isMoving ? 0.52 : 0.12;
    if (m.rig.leftLimb) {
      m.rig.leftLimb.rotation.x =
        m.windupTimer > 0 ? -0.95 : Math.sin(elapsed * swingFreq) * swingAmp;
    }
    if (m.rig.rightLimb) {
      m.rig.rightLimb.rotation.x =
        m.windupTimer > 0 ? -1.15 : -Math.sin(elapsed * swingFreq) * swingAmp;
    }
    if (m.rig.leftWing && m.rig.rightWing) {
      const flap = Math.sin(elapsed * (isMoving ? 11.5 : 5.5)) * (isMoving ? 0.48 : 0.22);
      m.rig.leftWing.rotation.y = 0.25 + flap;
      m.rig.leftWing.rotation.z = flap * 0.65;
      m.rig.rightWing.rotation.y = -0.25 - flap;
      m.rig.rightWing.rotation.z = -flap * 0.65;
    }
    if (m.rig.jawOrHead) {
      m.rig.jawOrHead.rotation.x = m.windupTimer > 0 ? -0.22 : Math.sin(elapsed * 3.2) * 0.06;
    }

    // Animate Breakable Phase Boss Shield Dome if active
    if (m.rig.shieldDome) {
      const shielded = m.phaseShieldHp > 0;
      m.rig.shieldDome.visible = shielded;
      if (shielded) {
        m.rig.shieldDome.rotation.y = elapsed * 1.4;
        m.rig.shieldDome.rotation.x = Math.sin(elapsed * 2.1) * 0.12;
        if (m.rig.shieldMat) {
          const ratio = m.phaseShieldHp / Math.max(1, m.phaseShieldMaxHp);
          m.rig.shieldMat.opacity = 0.16 + ratio * 0.22 + Math.sin(elapsed * 9) * 0.04;
        }
      }
    }

    const dCenter = Math.hypot(m.x, m.z);
    if (dCenter > this.arenaRadius - 1.5) {
      m.x = (m.x / dCenter) * (this.arenaRadius - 1.5);
      m.z = (m.z / dCenter) * (this.arenaRadius - 1.5);
    }
    this.resolvePropCollision(m, m.radius * 0.85);
    m.rig.root.position.set(m.x, getArenaGroundHeight(this.activeArenaId, m.x, m.z), m.z);
  }

  private updateHazardZones(dt: number, elapsed: number) {
    for (let i = this.hazardZones.length - 1; i >= 0; i--) {
      const hz = this.hazardZones[i];
      hz.life -= dt;
      const ratio = Math.max(0, hz.life / hz.maxLife);
      hz.mat.opacity = Math.min(0.42, ratio * 0.85) * (0.85 + Math.sin(elapsed * 8 + i) * 0.15);
      hz.ringMat.opacity = Math.min(0.75, ratio * 1.1);
      hz.ring.rotation.z = elapsed * (hz.kind === 'blizzard' || hz.kind === 'sandstorm' ? 2.4 : -1.5);

      if (Math.random() < 0.25) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * hz.radius * 0.88;
        const pCol =
          hz.kind === 'lava'
            ? 0xf97316
            : hz.kind === 'blizzard'
              ? 0xbae6fd
              : hz.kind === 'sandstorm'
                ? 0xf59e0b
                : 0x34d399;
        this.spawnParticles(
          hz.x + Math.cos(a) * r,
          getArenaGroundHeight(this.activeArenaId, hz.x, hz.z) + 0.2,
          hz.z + Math.sin(a) * r,
          pCol,
          1,
          -2.2,
          1.4,
        );
      }

      hz.tickAccum -= dt;
      if (hz.tickAccum <= 0) {
        hz.tickAccum = 0.42;
        const owner = this.hunters.find((h) => h.id === hz.ownerId) ?? null;
        if (owner) {
          this.applyRadialDamage(
            owner,
            hz.x,
            hz.z,
            hz.radius,
            hz.dps * 0.42,
            false,
            hz.kind === 'blizzard' || hz.kind === 'venom' || hz.kind === 'sandstorm' ? 1.5 : 0,
            hz.kind === 'lava' || hz.kind === 'sandstorm' ? 14 : 0,
            hz.kind === 'venom' ? 18 : 0,
          );
        }
      }

      if (hz.life <= 0) {
        this.scene.remove(hz.mesh, hz.ring);
        hz.mat.dispose();
        hz.ringMat.dispose();
        this.hazardZones.splice(i, 1);
      }
    }
  }

  private updateMinions(dt: number, elapsed: number) {
    for (let i = this.minions.length - 1; i >= 0; i--) {
      const min = this.minions[i];
      min.life -= dt;
      const groundY = getArenaGroundHeight(this.activeArenaId, min.x, min.z);
      const isSpider = min.kind === 'spider';
      const isScarab = min.kind === 'scarab';
      min.mesh.position.y =
        groundY + Math.sin(elapsed * (isSpider ? 14 : 8) + min.bobPhase) * (isSpider ? 0.06 : 0.16);

      // Articulated spider legs & fire/scarab wing animations
      if (min.limbs && min.limbs.length > 0) {
        if (isSpider) {
          for (let li = 0; li < min.limbs.length; li++) {
            const phase = elapsed * 18 + li * 1.4 + min.bobPhase;
            min.limbs[li].rotation.y = Math.sin(phase) * 0.42;
            min.limbs[li].rotation.z = Math.cos(phase) * 0.22;
          }
        } else {
          const flap = Math.sin(elapsed * 22 + min.bobPhase) * 0.55;
          if (min.limbs[0]) min.limbs[0].rotation.z = flap;
          if (min.limbs[1]) min.limbs[1].rotation.z = -flap;
        }
      }

      if (Math.random() < 0.35) {
        this.spawnParticles(
          min.x,
          groundY + 0.5,
          min.z,
          isSpider ? 0x10b981 : isScarab ? 0xf59e0b : 0xf97316,
          1,
          -1.5,
          1.2,
        );
      }

      const owner = this.hunters.find((h) => h.id === min.ownerId) ?? null;
      let tx = min.x;
      let tz = min.z;
      let bestDist = 20;
      let found = false;

      for (const m of this.monsters) {
        if (!m.alive) continue;
        const d = Math.hypot(m.x - min.x, m.z - min.z);
        if (d < bestDist) {
          bestDist = d;
          tx = m.x;
          tz = m.z;
          found = true;
        }
      }
      for (const other of this.hunters) {
        if (!other.alive || other.id === min.ownerId) continue;
        const d = Math.hypot(other.x - min.x, other.z - min.z);
        if (d < bestDist) {
          bestDist = d;
          tx = other.x;
          tz = other.z;
          found = true;
        }
      }

      let exploded = false;
      if (found) {
        if (bestDist <= 1.28) {
          exploded = true;
        } else {
          const a = Math.atan2(tx - min.x, tz - min.z);
          min.mesh.rotation.y = a;
          min.x += Math.sin(a) * min.speed * dt;
          min.z += Math.cos(a) * min.speed * dt;
          min.mesh.position.x = min.x;
          min.mesh.position.z = min.z;
        }
      } else if (owner && owner.alive) {
        const d = Math.hypot(owner.x - min.x, owner.z - min.z);
        if (d > 2.4) {
          const a = Math.atan2(owner.x - min.x, owner.z - min.z);
          min.mesh.rotation.y = a;
          min.x += Math.sin(a) * min.speed * 0.85 * dt;
          min.z += Math.cos(a) * min.speed * 0.85 * dt;
          min.mesh.position.x = min.x;
          min.mesh.position.z = min.z;
        } else {
          min.mesh.rotation.y = elapsed * 2.5 + min.bobPhase;
        }
      }

      if (exploded || min.life <= 0) {
        if (owner) {
          const fxCol = isSpider ? 0x10b981 : isScarab ? 0xf59e0b : 0xf97316;
          const sparkCol = isSpider ? 0x34d399 : isScarab ? 0x06b6d4 : 0xfbbf24;
          this.spawnShockRing(min.x, min.z, 3.5, fxCol);
          this.spawnParticles(min.x, groundY + 0.8, min.z, sparkCol, 15);
          this.triggerFlashLight(min.x, min.z, fxCol, 5.2);
          this.applyRadialDamage(
            owner,
            min.x,
            min.z,
            3.5,
            min.damage,
            true,
            isSpider || isScarab ? 1.5 : 0,
            isSpider ? 0 : 20,
            isSpider ? 24 : isScarab ? 14 : 0,
          );
          this.spawnHazardZone(
            owner.id,
            isSpider ? 'venom' : isScarab ? 'sandstorm' : 'lava',
            min.x,
            min.z,
            2.6,
            3.8,
            min.damage * 0.36,
          );
        }
        this.scene.remove(min.mesh);
        this.disposeObjectTree(min.mesh);
        this.minions.splice(i, 1);
      }
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      const owner = this.hunters.find((h) => h.id === p.ownerId) ?? null;

      if (p.boomerang) {
        p.mesh.rotation.z += dt * p.boomerang.spinSpeed;
        if (!p.boomerang.returning) {
          p.x += p.vx * dt;
          p.z += p.vz * dt;
          if (Math.hypot(p.x - p.boomerang.startX, p.z - p.boomerang.startZ) >= p.boomerang.maxDist) {
            p.boomerang.returning = true;
            p.hitIds.clear();
          }
        } else if (owner && owner.alive) {
          const dx = owner.x - p.x;
          const dz = owner.z - p.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 1.05) {
            p.life = 0;
          } else {
            const retSpd = 20.5;
            p.vx = (dx / dist) * retSpd;
            p.vz = (dz / dist) * retSpd;
            p.x += p.vx * dt;
            p.z += p.vz * dt;
          }
        } else {
          p.life = 0;
        }
      } else {
        p.x += p.vx * dt;
        p.z += p.vz * dt;
      }
      const projGroundY = getArenaGroundHeight(this.activeArenaId, p.x, p.z);
      p.mesh.position.set(p.x, projGroundY + p.y, p.z);

      p.trailAccum += dt;
      if (p.trailAccum >= 0.045) {
        p.trailAccum = 0;
        this.spawnParticles(p.x, projGroundY + p.y, p.z, p.trailColor, 1, 2, 0.4);
      }

      let expired = p.life <= 0 || Math.hypot(p.x, p.z) > this.arenaRadius + 2;

      if (!expired && !p.isEnemyBolt) {
        for (const m of this.monsters) {
          if (!m.alive || p.hitIds.has(m.id)) continue;
          if (Math.hypot(m.x - p.x, m.z - p.z) <= m.radius + p.radius) {
            p.hitIds.add(m.id);
            this.onProjectileImpact(p, owner, m.x, m.z, m, null);
            if (p.piercing) {
              continue;
            }
            if (p.ricochetsLeft > 0) {
              p.ricochetsLeft -= 1;
              this.redirectProjectile(p, m.id);
            } else {
              expired = true;
            }
            break;
          }
        }
      }

      if (!expired) {
        for (const h of this.hunters) {
          if (!h.alive || h.id === p.ownerId || p.hitIds.has(h.id)) continue;
          if (!p.isEnemyBolt && owner && h.team === owner.team) continue;
          if (Math.hypot(h.x - p.x, h.z - p.z) <= 0.78 + p.radius) {
            p.hitIds.add(h.id);
            if (p.isEnemyBolt) {
              this.damageHunter(h, p.damage, null, false);
              if (p.applySlow > 0) h.slowTimer = Math.max(h.slowTimer, p.applySlow);
              if (p.applyBurn > 0) {
                h.burnTimer = 2.2;
                h.burnDps = Math.max(h.burnDps, p.applyBurn);
              }
              if (p.applyPoison > 0) {
                h.poisonTimer = 2.4;
                h.poisonDps = Math.max(h.poisonDps, p.applyPoison);
              }
              this.spawnParticles(p.x, projGroundY + p.y, p.z, p.trailColor, 8);
              expired = true;
              break;
            }
            this.onProjectileImpact(p, owner, h.x, h.z, null, h);
            if (p.piercing) {
              continue;
            }
            if (p.ricochetsLeft > 0) {
              p.ricochetsLeft -= 1;
              this.redirectProjectile(p, h.id);
            } else {
              expired = true;
            }
            break;
          }
        }
      }

      // Check collision with Opposing MOBA Lane Minions
      if (!expired && !p.isEnemyBolt && owner) {
        for (const lm of this.laneMinions) {
          if (!lm.alive || lm.team === owner.team || p.hitIds.has(lm.id)) continue;
          if (Math.hypot(lm.x - p.x, lm.z - p.z) <= lm.radius + p.radius) {
            p.hitIds.add(lm.id);
            if (p.aoeRadius > 0) {
              this.spawnShockRing(lm.x, lm.z, p.aoeRadius, p.trailColor);
              this.applyRadialDamage(owner, lm.x, lm.z, p.aoeRadius, p.damage, p.isCrit, p.applySlow, p.applyBurn);
            } else {
              this.damageLaneMinion(lm, p.damage, owner, p.isCrit);
              this.spawnParticles(lm.x, projGroundY + 0.8, lm.z, p.trailColor, 6);
            }
            if (!p.piercing) {
              expired = true;
              break;
            }
          }
        }
      }

      // Check collision with Opposing MOBA Structures (Turrets, Inhibitors, Nexus) & Neutral Power Crystals
      if (!expired && !p.isEnemyBolt && owner) {
        for (const st of this.mobaStructures) {
          if (!st.alive || st.team === owner.team || p.hitIds.has(st.id)) continue;
          if (Math.hypot(st.x - p.x, st.z - p.z) <= st.radius + p.radius) {
            p.hitIds.add(st.id);
            if (p.aoeRadius > 0) {
              this.spawnShockRing(st.x, st.z, p.aoeRadius, p.trailColor);
              this.applyRadialDamage(owner, st.x, st.z, p.aoeRadius, p.damage, p.isCrit, p.applySlow, p.applyBurn);
            } else {
              this.damageMobaStructure(st, p.damage, owner, p.isCrit);
              this.spawnParticles(st.x, projGroundY + 1.3, st.z, p.trailColor, 7);
            }
            if (!p.piercing) {
              expired = true;
              break;
            }
          }
        }
      }

      if (!expired && !p.isEnemyBolt) {
        for (let ci = this.chests.length - 1; ci >= 0; ci--) {
          const c = this.chests[ci];
          if (Math.hypot(c.x - p.x, c.z - p.z) <= 0.85 + p.radius) {
            this.damageChest(ci, p.damage, owner);
            this.spawnParticles(p.x, projGroundY + 0.8, p.z, 0xfbbf24, 6);
            if (!p.piercing) {
              expired = true;
              break;
            }
          }
        }
      }

      if (!expired) {
        for (let pi = this.destructibles.length - 1; pi >= 0; pi--) {
          const prop = this.destructibles[pi];
          if (Math.hypot(prop.x - p.x, prop.z - p.z) <= prop.radius + p.radius) {
            if (p.aoeRadius > 0 && owner) {
              this.spawnShockRing(p.x, p.z, p.aoeRadius, p.trailColor);
              this.applyRadialDamage(owner, p.x, p.z, p.aoeRadius, p.damage, p.isCrit, p.applySlow, p.applyBurn);
            } else {
              this.damageDestructible(pi, p.damage, owner);
            }
            if (!p.piercing) {
              expired = true;
              break;
            }
          }
        }
      }

      if (expired) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateMeteors(dt: number) {
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const met = this.meteors[i];
      met.y -= met.vy * dt;
      met.mesh.position.y = met.y;
      met.mesh.rotation.x += dt * 7;
      met.mesh.rotation.z += dt * 5;
      if (Math.random() < 0.7) {
        this.spawnParticles(met.x, met.y, met.z, 0xf97316, 1, 0, 0.8);
      }

      if (met.y <= 0.4) {
        const owner = this.hunters.find((h) => h.id === met.ownerId) ?? null;
        this.spawnShockRing(met.x, met.z, met.radius, 0xf97316);
        this.spawnShockRing(met.x, met.z, met.radius * 0.55, 0xfef08a);
        this.spawnParticles(met.x, 0.6, met.z, 0xf97316, 18);
        this.triggerFlashLight(met.x, met.z, 0xf97316, 7.5);
        if (owner?.isPlayer) {
          soundSynth.playMeteor();
          this.cameraShake = Math.max(this.cameraShake, 0.34);
        }
        if (owner) {
          this.applyRadialDamage(owner, met.x, met.z, met.radius, met.damage, true, 0.6, 22);
          // Lyra & Drako meteors ignite Lingering Burning Lava Pools on impact!
          if (owner.heroId === 'lyra' || owner.heroId === 'drako') {
            this.spawnHazardZone(owner.id, 'lava', met.x, met.z, 2.75, 4.0, met.damage * 0.42);
          }
        }

        this.scene.remove(met.mesh, met.warningMesh);
        (met.mesh.material as THREE.Material).dispose();
        (met.warningMesh.material as THREE.Material).dispose();
        this.meteors.splice(i, 1);
      }
    }
  }

  private onProjectileImpact(
    p: ProjectileEntity,
    owner: HunterEntity | null,
    ix: number,
    iz: number,
    directMonster: MonsterEntity | null,
    directHunter: HunterEntity | null,
  ) {
    if (p.aoeRadius > 0 && owner) {
      this.spawnShockRing(ix, iz, p.aoeRadius, p.trailColor);
      this.spawnParticles(ix, 0.8, iz, p.trailColor, 12);
      this.triggerFlashLight(ix, iz, p.trailColor, 4.5);
      this.applyRadialDamage(owner, ix, iz, p.aoeRadius, p.damage, p.isCrit, p.applySlow, p.applyBurn);
    } else {
      if (directMonster) {
        this.damageMonster(directMonster, p.damage, owner, p.isCrit);
        if (p.applySlow > 0) directMonster.slowTimer = Math.max(directMonster.slowTimer, p.applySlow);
        if (p.applyPoison > 0) {
          directMonster.poisonTimer = 3.0;
          directMonster.poisonDps = Math.max(directMonster.poisonDps, p.applyPoison);
        }
      }
      if (directHunter) {
        this.damageHunter(directHunter, p.damage, owner, p.isCrit);
        if (p.applySlow > 0) directHunter.slowTimer = Math.max(directHunter.slowTimer, p.applySlow);
        if (p.applyPoison > 0) {
          directHunter.poisonTimer = 3.0;
          directHunter.poisonDps = Math.max(directHunter.poisonDps, p.applyPoison);
        }
      }
      this.spawnParticles(ix, 0.9, iz, p.isCrit ? 0xfbbf24 : p.trailColor, 6);
    }

    // Lyra Passive: Fireballs ignite Lingering Burning Lava Pools on impact!
    if (p.leaveLavaPool && owner) {
      this.spawnHazardZone(owner.id, 'lava', ix, iz, 2.35, 3.8, p.damage * 0.45);
    }

    // Sylva Passive: 3 Frost Lance stacks SOLID FREEZE monsters for 1.4s!
    if (p.applyFrostStack && directMonster && directMonster.alive) {
      directMonster.frostStacks += 1;
      if (directMonster.frostStacks >= 3) {
        directMonster.frostStacks = 0;
        directMonster.freezeTimer = Math.max(directMonster.freezeTimer, 1.4);
        this.spawnShockRing(directMonster.x, directMonster.z, 2.1, 0x67e8f9);
        this.spawnParticles(directMonster.x, 1.0, directMonster.z, 0xa5f3fc, 10);
        if (owner?.isPlayer) {
          this.addFloatingText(directMonster.x, 2.0, directMonster.z, 'ÎNGHEȚAT!', '#67e8f9', false);
        }
      }
    }

    // Nyx Passive: Every 3rd hit triggers Marcajul Umbrei (shadow crit burst + heal)!
    if (p.nyxMark && owner && owner.alive) {
      owner.nyxHitCounter += 1;
      if (owner.nyxHitCounter >= 3) {
        owner.nyxHitCounter = 0;
        const burstDmg = p.damage * 0.65;
        this.spawnShockRing(ix, iz, 2.2, 0xe879f9);
        this.spawnParticles(ix, 1.0, iz, 0xc084fc, 10);
        if (directMonster && directMonster.alive) {
          this.damageMonster(directMonster, burstDmg, owner, true);
        }
        if (directHunter && directHunter.alive) {
          this.damageHunter(directHunter, burstDmg, owner, true);
        }
        const healAmt = owner.maxHp * 0.07;
        owner.hp = Math.min(owner.maxHp, owner.hp + healAmt);
        if (owner.isPlayer) {
          this.addFloatingText(owner.x, 2.25, owner.z, `+${Math.round(healAmt)} UMBRĂ`, '#e879f9', false);
        }
      }
    }

    // 3D Chain Lightning arcs (Thorne & Zephyr)
    if (p.chainLeft > 0 && owner) {
      let chains = p.chainLeft;
      let prevX = ix;
      let prevZ = iz;
      for (const m of this.monsters) {
        if (chains <= 0) break;
        if (!m.alive || p.hitIds.has(m.id)) continue;
        if (Math.hypot(m.x - prevX, m.z - prevZ) < 7.5) {
          p.hitIds.add(m.id);
          this.spawnLightningBolt(prevX, 1.0, prevZ, m.x, 1.0, m.z, 0x38bdf8);
          this.damageMonster(m, p.damage * 0.72, owner, false);
          this.spawnParticles(m.x, 1.0, m.z, 0x38bdf8, 6);
          prevX = m.x;
          prevZ = m.z;
          chains--;
        }
      }
      for (const other of this.hunters) {
        if (chains <= 0) break;
        if (!other.alive || other.id === owner.id || p.hitIds.has(other.id)) continue;
        if (Math.hypot(other.x - prevX, other.z - prevZ) < 7.5) {
          p.hitIds.add(other.id);
          this.spawnLightningBolt(prevX, 1.0, prevZ, other.x, 1.0, other.z, 0x38bdf8);
          this.damageHunter(other, p.damage * 0.65, owner, false);
          this.spawnParticles(other.x, 1.0, other.z, 0x38bdf8, 6);
          prevX = other.x;
          prevZ = other.z;
          chains--;
        }
      }
    }
  }

  private redirectProjectile(p: ProjectileEntity, skipId: string) {
    let nx = 0;
    let nz = 0;
    let bestD = 9.5;
    let found = false;
    for (const m of this.monsters) {
      if (!m.alive || m.id === skipId || p.hitIds.has(m.id)) continue;
      const d = Math.hypot(m.x - p.x, m.z - p.z);
      if (d < bestD) {
        bestD = d;
        nx = m.x;
        nz = m.z;
        found = true;
      }
    }
    if (found) {
      const spd = Math.hypot(p.vx, p.vz);
      const a = Math.atan2(nx - p.x, nz - p.z);
      p.vx = Math.sin(a) * spd;
      p.vz = Math.cos(a) * spd;
      p.mesh.rotation.y = a;
      p.life = Math.max(p.life, 0.45);
    } else {
      p.life = 0;
    }
  }

  private damageMonster(
    m: MonsterEntity,
    amount: number,
    attacker: HunterEntity | null,
    isCrit: boolean,
    silent = false,
  ) {
    if (!m.alive) return;

    let finalDmg = amount;
    if (attacker && (attacker.perks['u_execute'] || 0) > 0 && m.hp < m.maxHp * 0.35) {
      finalDmg *= 1 + 0.45 * attacker.perks['u_execute'];
    }
    if (attacker && attacker.heroId === 'sylva' && (m.slowTimer > 0 || m.freezeTimer > 0)) {
      finalDmg *= 1.25;
    }
    if (attacker && (attacker.perks['sylva_shatter'] || 0) > 0 && (m.slowTimer > 0 || m.freezeTimer > 0)) {
      finalDmg *= 1 + 0.3 * attacker.perks['sylva_shatter'];
    }
    const isBossUnit = m.type === 'boss' || m.type.startsWith('miniboss_') || Boolean(m.isEclipseBoss);
    if (attacker?.isPlayer && isBossUnit && this.hasRelic('relic_cathedral_crown')) {
      finalDmg *= 1.32;
    }

    // Breakable Boss Phase Shield Absorption & Stance Break Detonation!
    if (m.phaseShieldHp > 0) {
      const shieldHit = finalDmg * (attacker?.isPlayer && this.hasRelic('relic_cathedral_crown') ? 1.2 : 1.0);
      m.phaseShieldHp -= shieldHit;
      if (m.phaseShieldHp <= 0) {
        m.phaseShieldHp = 0;
        if (m.rig.shieldDome) m.rig.shieldDome.visible = false;
        m.freezeTimer = Math.max(m.freezeTimer, 3.0);
        m.slowTimer = Math.max(m.slowTimer, 4.5);
        this.stanceBreaks += 1;
        this.cameraShake = Math.max(this.cameraShake, 0.45);
        this.spawnShockRing(m.x, m.z, 6.4, 0xfbbf24);
        this.spawnCritParticles(m.x, 2.0, m.z, 0xfbbf24);
        this.triggerFlashLight(m.x, m.z, 0xfbbf24, 7.0);
        soundSynth.playCritBurst();
        soundSynth.triggerHaptic('boss');
        this.combatCallout = 'SCUT DE FAZĂ SPART! STANCE BREAK 3s (+70 AUR)!';
        this.combatCalloutTimer = 2.8;
        if (attacker?.isPlayer) {
          this.matchGold += 70;
          attacker.goldCollected += 70;
          this.addCombatResonance(attacker, 30, 3);
        }
        this.addFloatingText(m.x, 3.4, m.z, 'SCUT SPART! STUN 3s', '#fbbf24', true);
      } else if (attacker?.isPlayer && !silent && this.settings.showDamageNumbers) {
        this.addFloatingText(m.x, 2.9, m.z, `SCUT -${Math.round(shieldHit)}`, '#fb7185', false);
      }
      return;
    }

    m.hp -= finalDmg;

    // Trigger Breakable Phase Shield at 66% & 33% HP on Cathedral Siege Bosses / Final Bosses / Eclipse Boss!
    const supportsPhaseShield =
      m.alive &&
      (this.activeMode === 'cathedral_siege' ? isBossUnit : m.type === 'boss' || Boolean(m.isEclipseBoss));
    if (supportsPhaseShield && m.hp > 0) {
      const hpRatio = m.hp / Math.max(1, m.maxHp);
      const nextThreshold = m.shieldPhaseTriggered === 0 ? 0.66 : m.shieldPhaseTriggered === 1 ? 0.33 : -1;
      if (nextThreshold > 0 && hpRatio <= nextThreshold) {
        m.shieldPhaseTriggered += 1;
        m.phaseShieldMaxHp = Math.round(m.maxHp * (m.type === 'boss' ? 0.24 : 0.2));
        m.phaseShieldHp = m.phaseShieldMaxHp;
        if (m.rig.shieldDome) m.rig.shieldDome.visible = true;
        this.spawnShockRing(m.x, m.z, 5.8, 0xf43f5e);
        soundSynth.playTelegraphWarn();
        this.activeEventBanner = 'SCUT DE FAZĂ ACTIVAT! SPARGE-L PENTRU STANCE BREAK!';
        this.activeEventBannerTimer = 3.2;
      }
    }

    if (attacker) {
      m.lastAttackerId = attacker.id;
      if (attacker.isPlayer && !silent) {
        const resBonus = this.hasRelic('relic_ether_clock') ? 1.2 : 1.0;
        this.addCombatResonance(attacker, (isCrit ? 4.2 : 2.6) * resBonus, 0);
      }
    }

    if (!silent) {
      m.flashTimer = 0.09;
      this.setFlash(m.rig.flashMeshes, true);
      if (isCrit) {
        const critY = m.type === 'boss' || m.type.startsWith('miniboss_') ? 2.1 : 1.15;
        this.spawnCritParticles(m.x, critY, m.z, 0xfbbf24);
        if (attacker?.isPlayer) {
          soundSynth.playCritBurst();
          soundSynth.triggerHaptic('crit');
        }
      }
      if (attacker?.isPlayer) {
        soundSynth.playHit(isCrit);
        if (this.settings.showDamageNumbers) {
          this.addFloatingText(
            m.x,
            m.type === 'boss' || m.type.startsWith('miniboss_') ? 3.1 : 1.5,
            m.z,
            isCrit ? `CRIT -${Math.round(finalDmg)}!` : `-${Math.round(finalDmg)}`,
            isCrit ? '#fbbf24' : '#f8fafc',
            isCrit,
          );
        }
        // Relic Alchemical Vial Corrosive Poison Proc
        if (this.hasRelic('relic_alch_vial')) {
          m.poisonTimer = Math.max(m.poisonTimer, 3.2);
          m.poisonDps = Math.max(m.poisonDps, 26);
        }
        // Power Stone Elemental Procs!
        if (this.playerGearBonuses.fireBurnPower > 0) {
          m.burnTimer = Math.max(m.burnTimer, 2.8);
          m.burnDps = Math.max(m.burnDps, Math.round(finalDmg * this.playerGearBonuses.fireBurnPower));
        }
        if (this.playerGearBonuses.poisonPower > 0) {
          m.poisonTimer = Math.max(m.poisonTimer, 3.2);
          m.poisonDps = Math.max(m.poisonDps, Math.round(finalDmg * this.playerGearBonuses.poisonPower));
        }
        if (
          this.playerGearBonuses.tentacleChance > 0 &&
          Math.random() < this.playerGearBonuses.tentacleChance
        ) {
          const bonusStrike = Math.round(finalDmg * 0.55);
          m.hp -= bonusStrike;
          this.spawnParticles(m.x, 1.0, m.z, 0xc084fc, 6, 3, 2.2);
          if (this.settings.showDamageNumbers) {
            this.addFloatingText(m.x + 0.5, 1.9, m.z, `TENTACUL -${bonusStrike}`, '#c084fc', false);
          }
        }
        if (
          this.playerGearBonuses.stormChainPower > 0 &&
          Math.random() < Math.min(0.85, this.playerGearBonuses.stormChainPower)
        ) {
          const arcTarget = this.monsters.find(
            (o) => o.alive && o.id !== m.id && Math.hypot(o.x - m.x, o.z - m.z) < 7.5,
          );
          if (arcTarget) {
            this.spawnLightningBolt(m.x, 1.1, m.z, arcTarget.x, 1.1, arcTarget.z, 0x38bdf8);
            arcTarget.hp -= Math.round(finalDmg * 0.65);
          }
        }
      }
      const hasRelicLifesteal = attacker?.isPlayer && this.hasRelic('relic_vamp_blade');
      const hasBloodMoonLifesteal = this.lunarPhase === 'blood_moon';
      if (
        attacker &&
        ((attacker.perks['u_lifesteal'] || 0) > 0 ||
          attacker.heroId === 'anubis' ||
          attacker.heroId === 'mordekai' ||
          hasRelicLifesteal ||
          hasBloodMoonLifesteal ||
          (attacker.isPlayer && this.playerGearBonuses.lifesteal > 0))
      ) {
        const pct =
          (attacker.perks['u_lifesteal'] || 0) * 0.1 +
          (attacker.heroId === 'anubis' ? 0.14 : 0) +
          (attacker.heroId === 'mordekai' ? 0.18 + (attacker.perks['mordekai_souls'] || 0) * 0.06 : 0) +
          (hasRelicLifesteal ? 0.12 : 0) +
          (hasBloodMoonLifesteal ? 0.15 : 0) +
          (attacker.isPlayer ? this.playerGearBonuses.lifesteal : 0);
        const heal = finalDmg * pct;
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
      }
    }

    if (m.hp <= 0) {
      m.alive = false;
      if (this.activeMode === 'rounds' || this.activeMode === 'dungeon' || this.activeMode === 'cathedral_siege') {
        this.roundEnemiesKilled += 1;
      }
      this.scene.remove(m.rig.root);
      this.disposeObjectTree(m.rig.root);
      const isMiniBoss = m.type.startsWith('miniboss_');
      const biomeAccent = getBiomeRoster(this.activeArenaId).palette.accent;
      const deathColor =
        m.type === 'boss' || isMiniBoss ? biomeAccent : 0x84cc16;
      this.spawnParticles(m.x, 0.9, m.z, deathColor, isMiniBoss || m.type === 'boss' ? 24 : 14);
      if (isMiniBoss || m.type === 'boss') {
        this.spawnShockRing(m.x, m.z, m.type === 'boss' ? 6.8 : 5.0, biomeAccent);
        this.spawnCritParticles(m.x, 1.8, m.z, biomeAccent);
        this.triggerFlashLight(m.x, m.z, biomeAccent, m.type === 'boss' ? 8.0 : 6.5);
      }

      const killer = attacker ?? this.hunters.find((h) => h.id === m.lastAttackerId) ?? null;

      // Furie de Vânător (u_berserk)
      if (killer && (killer.perks['u_berserk'] || 0) > 0) {
        killer.berserkBuffTimer = 3.5;
      }

      // Detonare Arcanică (u_corpse perk)
      if (killer && (killer.perks['u_corpse'] || 0) > 0) {
        const stacks = killer.perks['u_corpse'];
        const detDmg = this.getHunterBaseDamage(killer) * (0.95 + stacks * 0.35);
        this.spawnShockRing(m.x, m.z, 3.8, 0xe879f9);
        this.spawnParticles(m.x, 1.0, m.z, 0xe879f9, 12);
        this.triggerFlashLight(m.x, m.z, 0xe879f9, 5.0);
        this.applyRadialDamage(killer, m.x, m.z, 3.8, detDmg, false);
      }

      for (let i = 0; i < m.xpCount; i++) {
        this.spawnPickup(
          'xp',
          m.x + (Math.random() - 0.5) * 2.2,
          m.z + (Math.random() - 0.5) * 2.2,
          16,
        );
      }
      if (isMiniBoss || m.type === 'boss') {
        const goldCount = m.type === 'boss' ? 6 : 3;
        for (let g = 0; g < goldCount; g++) {
          this.spawnPickup('gold', m.x + (Math.random() - 0.5) * 2.2, m.z + (Math.random() - 0.5) * 2.2, 20);
        }
        this.spawnPickup('heal', m.x, m.z, 160);
      } else if (Math.random() < 0.6) {
        this.spawnPickup('gold', m.x + 0.3, m.z - 0.3, m.type === 'golem' || m.type === 'shadowknight' ? 14 : 6);
      }
      if (!isMiniBoss && m.type !== 'boss' && Math.random() < 0.25) {
        this.spawnPickup('heal', m.x - 0.3, m.z + 0.3, 75);
      }

      if (killer) {
        killer.score += m.scoreValue;
        // Award in-match gold for Gothic Relic Shop + Relic Blood Chalice sustain on kill!
        if (killer.isPlayer) {
          const shopGoldReward = m.isEclipseBoss
            ? 140
            : m.type === 'boss'
              ? 120
              : isMiniBoss
                ? 65
                : m.type === 'golem' || m.type === 'shadowknight'
                  ? 22
                  : 14;
          this.matchGold += shopGoldReward;
          if (this.hasRelic('relic_blood_chalice')) {
            killer.hp = Math.min(killer.maxHp, killer.hp + Math.round(killer.maxHp * 0.12));
            killer.ultCooldown = Math.max(0, killer.ultCooldown - 1.5);
          }
        }
        if (m.isEclipseBoss && killer.isPlayer) {
          this.eclipseBossesKilled += 1;
          killer.goldCollected += 120;
          this.stoneShardsEarned += 2;
          this.announcement = 'LORDUL LUNII SÂNGERII RĂPUS! (+140 AUR RELICVE · +2 CIURURI)';
          this.announcementTimer = 4.2;
        }
        // Vespera Passive: Every 3rd monster kill spawns an autonomous Spiderling!
        if (killer.heroId === 'vespera' && Math.random() < 0.34) {
          this.spawnSpiderMinion(killer, m.x, m.z, this.getHunterBaseDamage(killer) * 1.15);
        }
        if (isMiniBoss) {
          killer.miniBossesKilled += 1;
          if (killer.isPlayer) {
            this.bossesKilled += 1;
            this.stoneShardsEarned += 1;
            soundSynth.triggerHaptic('boss');
            this.cameraShake = Math.max(this.cameraShake, 0.38);
            if (!m.isEclipseBoss) {
              this.announcement = `MINI-BOSS RĂPUS! (${m.customDisplayName ?? this.getMonsterDisplayName(m.type)}) +65 AUR`;
              this.announcementTimer = 3.2;
            }
          }
        }
        if (m.type === 'boss' && this.activeMode !== 'royale') {
          killer.miniBossesKilled += 1;
          killer.goldCollected += 60;
          if (killer.isPlayer) {
            this.bossesKilled += 1;
            this.stoneShardsEarned += 3;
            this.cameraShake = Math.max(this.cameraShake, 0.55);
            soundSynth.playTerritoryCapture();
            soundSynth.triggerHaptic('boss');
            this.announcement = `BOSS-UL ARENEI RĂPUS! (${m.customDisplayName ?? this.getMonsterDisplayName(m.type)} +650 PTS · +3 CIURURI)`;
            this.announcementTimer = 4.2;
          }
        }
        if (killer.isPlayer) {
          soundSynth.playKill();
          soundSynth.triggerHaptic('kill');
          this.addFloatingText(
            m.x,
            isMiniBoss || m.type === 'boss' ? 2.8 : 2.0,
            m.z,
            m.type === 'boss'
              ? `BOSS +${m.scoreValue}!`
              : isMiniBoss
                ? `MINI-BOSS +${m.scoreValue}!`
                : `+${m.scoreValue} PTS`,
            isMiniBoss || m.type === 'boss' ? '#fbbf24' : '#4ade80',
            true,
          );
        }
      }

      if (m.type === 'boss' && this.activeMode === 'royale') {
        if (killer) killer.score += 650;
        const bossLabel = m.customDisplayName ?? this.getMonsterDisplayName('boss');
        this.finishMatch(
          killer?.isPlayer
            ? `Ai răpus Boss-ul Arenei: ${bossLabel}!`
            : `${killer?.name ?? 'Un rival'} a răpus Boss-ul!`,
        );
      }
    }
  }

  private damageHunter(
    victim: HunterEntity,
    amount: number,
    attacker: HunterEntity | null,
    isCrit: boolean,
    silent = false,
  ) {
    if (!victim.alive) return;
    // Intercept incoming hits during the Perfect Chrono-Parry window!
    if (!silent && victim.isPlayer && victim.parryWindowTimer > 0 && amount > 4) {
      this.executePerfectParry(victim);
      return;
    }
    if (victim.invulnTimer > 0 && !silent) return;
    if (attacker && attacker.team === victim.team) return;

    let finalDmg = amount;
    if (attacker && (attacker.perks['u_execute'] || 0) > 0 && victim.hp < victim.maxHp * 0.35) {
      finalDmg *= 1 + 0.45 * attacker.perks['u_execute'];
    }
    if (attacker && attacker.heroId === 'sylva' && victim.slowTimer > 0) {
      finalDmg *= 1.25;
    }
    if (attacker && (attacker.perks['sylva_shatter'] || 0) > 0 && victim.slowTimer > 0) {
      finalDmg *= 1 + 0.3 * attacker.perks['sylva_shatter'];
    }
    if (victim.heroId === 'bram') finalDmg *= 0.88;
    if (victim.heroId === 'valen') finalDmg *= 0.85;
    if (victim.heroId === 'ignis') finalDmg *= 0.84;
    if (victim.isPlayer && this.hasRelic('relic_obsidian_cloak')) finalDmg *= 0.86;
    if ((victim.perks['drako_scales'] || 0) > 0) {
      finalDmg *= Math.max(0.55, 1 - victim.perks['drako_scales'] * 0.15);
    }

    if (victim.shield > 0) {
      const absorbed = Math.min(victim.shield, finalDmg);
      victim.shield -= absorbed;
      finalDmg -= absorbed;
    }

    victim.hp -= finalDmg;

    if (!silent) {
      victim.flashTimer = 0.09;
      this.setFlash(victim.rig.flashMeshes, true);
      // Taking damage briefly breaks stealth bush invisibility
      if (victim.inStealthBush) {
        victim.stealthRevealTimer = 1.0;
        victim.inStealthBush = false;
        this.setStealthVisual(victim, false);
      }

      // Scut de Oglindă (u_thorns perk reflection — guarded against infinite recursion)
      if (!this.inThornsReflect && (victim.perks['u_thorns'] || 0) > 0 && amount > 10) {
        this.inThornsReflect = true;
        try {
          const reflectDmg = amount * 0.45 * victim.perks['u_thorns'];
          this.spawnShockRing(victim.x, victim.z, 3.4, 0xfbbf24);
          this.applyRadialDamage(victim, victim.x, victim.z, 3.4, reflectDmg, false);
        } finally {
          this.inThornsReflect = false;
        }
      }

      if (isCrit) {
        this.spawnCritParticles(victim.x, 1.35, victim.z, 0xfbbf24);
        if (attacker?.isPlayer) soundSynth.playCritBurst();
      }
      if (attacker?.isPlayer || victim.isPlayer) {
        soundSynth.playHit(isCrit);
        if (this.settings.showDamageNumbers) {
          this.addFloatingText(
            victim.x,
            2.1,
            victim.z,
            isCrit ? `CRIT -${Math.round(amount)}!` : `-${Math.round(amount)}`,
            victim.isPlayer ? '#fb7185' : isCrit ? '#fbbf24' : '#ffffff',
            isCrit,
          );
        }
        if (victim.isPlayer && amount > 35) {
          this.cameraShake = Math.max(this.cameraShake, 0.24);
        }
      }
      if (attacker && (attacker.perks['u_lifesteal'] || 0) > 0) {
        attacker.hp = Math.min(
          attacker.maxHp,
          attacker.hp + amount * 0.1 * attacker.perks['u_lifesteal'],
        );
      }
    }

    if (victim.hp <= 0) {
      victim.alive = false;
      victim.killStreak = 0;
      victim.inStealthBush = false;
      this.setStealthVisual(victim, false);
      victim.respawnTimer = 3.5;
      victim.rig.root.visible = false;
      this.spawnShockRing(victim.x, victim.z, 2.8, 0xf43f5e);
      this.spawnParticles(victim.x, 1.0, victim.z, 0xfbbf24, 18);

      for (let i = 0; i < 4; i++) {
        this.spawnPickup(
          'xp',
          victim.x + (Math.random() - 0.5) * 2.0,
          victim.z + (Math.random() - 0.5) * 2.0,
          24,
        );
      }
      this.spawnPickup('gold', victim.x, victim.z, 25);

      if (attacker && attacker.id !== victim.id) {
        attacker.kills += 1;
        attacker.killStreak += 1;
        const hadCrown = victim.rig.crownGroup.visible;
        const killPts = this.activeMode === 'bounty' && hadCrown ? 480 : 180;
        attacker.score += killPts;

        if ((attacker.perks['u_berserk'] || 0) > 0) {
          attacker.berserkBuffTimer = 3.5;
        }
        if ((attacker.perks['nyx_vamp'] || 0) > 0) {
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + attacker.maxHp * 0.25);
        }
        if ((attacker.perks['u_corpse'] || 0) > 0) {
          this.spawnShockRing(victim.x, victim.z, 4.4, 0xe879f9);
          this.applyRadialDamage(
            attacker,
            victim.x,
            victim.z,
            4.4,
            this.getHunterBaseDamage(attacker) * 1.4,
            true,
          );
        }

        if (attacker.isPlayer) {
          soundSynth.playKill();
          this.hitstopTimer = 0.055;
          this.cameraShake = Math.max(this.cameraShake, 0.34);
          this.addFloatingText(
            victim.x,
            2.45,
            victim.z,
            hadCrown ? `COROANĂ +${killPts}!` : `ELIMINARE +${killPts}!`,
            '#fbbf24',
            true,
          );
          if (hadCrown) {
            this.announcement = 'AI CAPTURAT RECOMPENSA COROANEI!';
            this.announcementTimer = 2.6;
          } else if (attacker.killStreak >= 2) {
            const streakLabel =
              attacker.killStreak === 2
                ? 'DUBLU! SERIE x2'
                : attacker.killStreak === 3
                  ? 'TRIPLU! SERIE x3'
                  : attacker.killStreak === 4
                    ? 'DOMINARE! SERIE x4'
                    : `DE NEOPRIT! SERIE x${attacker.killStreak}`;
            this.announcement = streakLabel;
            this.announcementTimer = 2.5;
          }
        }
      }
    }
  }

  private damageChest(index: number, amount: number, attacker: HunterEntity | null) {
    const c = this.chests[index];
    if (!c) return;
    const demoStacks = attacker ? attacker.perks['u_demolisher'] || 0 : 0;
    const finalDmg = demoStacks > 0 ? amount * (1 + demoStacks * 1.2) : amount;
    c.hp -= finalDmg;
    if (c.hp <= 0) {
      this.scene.remove(c.mesh);
      this.disposeObjectTree(c.mesh);
      this.chests.splice(index, 1);
      this.spawnParticles(c.x, 0.7, c.z, 0xfbbf24, 16);
      this.spawnShockRing(c.x, c.z, 2.5, 0xfbbf24);
      for (let i = 0; i < 4; i++) {
        this.spawnPickup(
          'xp',
          c.x + (Math.random() - 0.5) * 1.6,
          c.z + (Math.random() - 0.5) * 1.6,
          22,
        );
      }
      const desertGoldMult = this.activeArenaId === 'desert' ? 1.3 : 1.0;
      this.spawnPickup(
        'gold',
        c.x,
        c.z,
        Math.round((24 + demoStacks * 12) * desertGoldMult),
      );
      this.spawnPickup('heal', c.x + 0.4, c.z, 120);
      if (attacker) {
        attacker.score += 65;
        if (demoStacks > 0) {
          attacker.maxShield = Math.max(attacker.maxShield, 80 * demoStacks);
          attacker.shield = Math.min(attacker.maxShield, attacker.shield + 40 * demoStacks);
        }
        if (attacker.isPlayer) {
          this.chestsOpened += 1;
          this.stoneShardsEarned += 1;
          soundSynth.playChestOpen();
          soundSynth.triggerHaptic('chest');
          this.addFloatingText(c.x, 2.2, c.z, 'CUFĂR REGAL! +1 CIUR PIATRĂ', '#fde047', true);
        }
      }
    }
  }

  private updatePickups(dt: number, elapsed: number) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      p.mesh.rotation.y = elapsed * 2.6 + p.bobOffset;
      const py = getArenaGroundHeight(this.activeArenaId, p.x, p.z);
      p.mesh.position.y = py + 0.44 + Math.sin(elapsed * 4.2 + p.bobOffset) * 0.11;

      let collected = false;
      for (const h of this.hunters) {
        if (!h.alive) continue;
        const petGolemMag =
          h.isPlayer && this.activePet?.petId === 'pet_golem'
            ? 0.5 * getPetStatMultiplier(this.activePet.level).passiveMult
            : 0;
        const magnetR = 2.9 * (1 + (h.perks['u_magnet'] || 0) * 0.65 + petGolemMag);
        const d = Math.hypot(h.x - p.x, h.z - p.z);
        if (d < magnetR) {
          const pull = 13.5 * dt;
          const a = Math.atan2(h.x - p.x, h.z - p.z);
          p.x += Math.sin(a) * pull;
          p.z += Math.cos(a) * pull;
          p.mesh.position.x = p.x;
          p.mesh.position.z = p.z;
        }
        if (d < 1.05) {
          this.applyPickupToHunter(h, p);
          collected = true;
          break;
        }
      }

      if (collected || p.life <= 0) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.pickups.splice(i, 1);
      }

      // Pause remaining pickup processing if the player just entered a level-up perk draft
      if (this.phase !== 'playing') break;
    }
  }

  private grantXpToHunter(h: HunterEntity, amount: number) {
    if (amount <= 0) return;
    const cryptXpBonus = this.activeArenaId === 'crypt' ? 1.25 : 1.0;
    const xpMult = (1 + (h.perks['u_magnet'] || 0) * 0.15) * cryptXpBonus;
    h.xp += Math.round(amount * xpMult);
    if (h.xp >= h.xpToNext) {
      this.processHunterLevelUp(h);
    }
  }

  private processHunterLevelUp(h: HunterEntity) {
    if (h.isPlayer) {
      if (h.xp < h.xpToNext) return;
      h.xp -= h.xpToNext;
      h.level += 1;
      h.xpToNext = Math.round(h.xpToNext * 1.32 + 25);
      h.maxHp += 35;
      h.hp = Math.min(h.maxHp, h.hp + 60);

      soundSynth.playLevelUp();
      this.spawnShockRing(h.x, h.z, 4.0, 0xfbbf24);
      this.triggerFlashLight(h.x, h.z, 0xfbbf24, 6.0);
      this.addFloatingText(h.x, 2.6, h.z, `NIVEL ${h.level}!`, '#fbbf24', true);
      this.checkMiniBossSpawnForLevel(h.level);
      const options = this.rollPerkDraftOptions(h);
      if (options.length > 0) {
        this.phase = 'levelup';
        this.heldKeys.clear();
        this.callbacks.onLevelUpDraft(options);
      } else if (h.xp >= h.xpToNext) {
        // All perks maxed out — still process any remaining queued levels
        this.processHunterLevelUp(h);
      }
    } else {
      while (h.xp >= h.xpToNext) {
        h.xp -= h.xpToNext;
        h.level += 1;
        h.xpToNext = Math.round(h.xpToNext * 1.32 + 25);
        h.maxHp += 35;
        h.hp = Math.min(h.maxHp, h.hp + 60);
        const options = this.rollPerkDraftOptions(h);
        if (options.length > 0) {
          this.grantPerkToHunter(h, options[0].id);
        }
      }
    }
  }

  private applyPickupToHunter(h: HunterEntity, p: PickupEntity) {
    if (p.kind === 'xp') {
      const cryptXpBonus = this.activeArenaId === 'crypt' ? 1.25 : 1.0;
      const xpMult = (1 + (h.perks['u_magnet'] || 0) * 0.15) * cryptXpBonus;
      h.xp += Math.round(p.value * xpMult);
      h.score += 8;
      if (h.isPlayer) soundSynth.playGem();

      if (h.xp >= h.xpToNext) {
        this.processHunterLevelUp(h);
      }
    } else if (p.kind === 'gold') {
      h.goldCollected += p.value;
      h.score += 12;
      if (h.isPlayer) {
        soundSynth.playGem();
        this.addFloatingText(h.x, 1.9, h.z, `+${p.value} AUR`, '#fbbf24', false);
      }
    } else if (p.kind === 'heal') {
      h.hp = Math.min(h.maxHp, h.hp + p.value);
      if (h.isPlayer) {
        soundSynth.playHealTick();
        this.addFloatingText(h.x, 1.9, h.z, `+${p.value} HP`, '#4ade80', false);
      }
    }
  }

  private rollPerkDraftOptions(h: HunterEntity): PerkDefinition[] {
    const eligible = PERKS.filter((pk) => {
      if (pk.category === 'hero' && pk.heroId !== h.heroId) return false;
      const stacks = h.perks[pk.id] || 0;
      return stacks < pk.maxStacks;
    });

    const weighted = [...eligible].sort((a, b) => {
      const aw = a.category === 'hero' ? Math.random() * 0.72 : Math.random();
      const bw = b.category === 'hero' ? Math.random() * 0.72 : Math.random();
      return aw - bw;
    });

    return weighted.slice(0, 3);
  }

  private updateEffects(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy -= pt.gravity * dt;
      if (pt.spiralSpeed && pt.orbitAngle !== undefined && pt.orbitRadius !== undefined && pt.originX !== undefined && pt.originZ !== undefined) {
        pt.orbitAngle += pt.spiralSpeed * dt;
        pt.orbitRadius += dt * 1.15;
        pt.mesh.position.x = pt.originX + Math.cos(pt.orbitAngle) * pt.orbitRadius;
        pt.mesh.position.z = pt.originZ + Math.sin(pt.orbitAngle) * pt.orbitRadius;
        pt.mesh.position.y = Math.max(0.05, pt.mesh.position.y + pt.vy * dt);
      } else {
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y = Math.max(0.05, pt.mesh.position.y + pt.vy * dt);
        pt.mesh.position.z += pt.vz * dt;
      }
      if (pt.rotX) pt.mesh.rotation.x += pt.rotX * dt;
      if (pt.rotY) pt.mesh.rotation.y += pt.rotY * dt;
      if (pt.rotZ) pt.mesh.rotation.z += pt.rotZ * dt;
      const s = Math.max(0.01, (pt.life / pt.maxLife) * pt.scale);
      pt.mesh.scale.setScalar(s);
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const sr = this.shockRings[i];
      sr.life -= dt;
      const t = 1 - Math.max(0, sr.life / sr.maxLife);
      sr.mesh.scale.setScalar(0.3 + t * sr.maxScale);
      (sr.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
      if (sr.life <= 0) {
        this.scene.remove(sr.mesh);
        (sr.mesh.material as THREE.Material).dispose();
        this.shockRings.splice(i, 1);
      }
    }

    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      const lb = this.lightningBolts[i];
      lb.life -= dt;
      (lb.line.material as THREE.LineBasicMaterial).opacity = Math.max(0, lb.life / lb.maxLife);
      if (lb.life <= 0) {
        this.scene.remove(lb.line);
        lb.line.geometry.dispose();
        (lb.line.material as THREE.Material).dispose();
        this.lightningBolts.splice(i, 1);
      }
    }

    for (let i = this.frostSpikes.length - 1; i >= 0; i--) {
      const fs = this.frostSpikes[i];
      fs.life -= dt;
      const ratio = Math.max(0, fs.life / fs.maxLife);
      fs.group.scale.y = ratio > 0.7 ? (1 - ratio) / 0.3 : ratio / 0.7;
      if (fs.life <= 0) {
        this.scene.remove(fs.group);
        this.frostSpikes.splice(i, 1);
      }
    }

    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      const sa = this.slashArcs[i];
      sa.life -= dt;
      sa.mesh.rotation.z -= dt * sa.spinSpeed;
      (sa.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, sa.life / sa.maxLife);
      if (sa.life <= 0) {
        this.scene.remove(sa.mesh);
        (sa.mesh.material as THREE.Material).dispose();
        this.slashArcs.splice(i, 1);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += dt * 1.4;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private render2DOverlay() {
    const ctx = this.overlayCtx;
    const w = this.overlayCanvas.width;
    const h = this.overlayCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const player = this.hunters.find((hu) => hu.isPlayer && hu.alive) ?? null;

    // 1. Temporal Bullet-Time / Time Rift Vignette & Low-HP Danger Edge
    if (player) {
      if (this.timeDilationTimer > 0 || player.timeRiftTimer > 0) {
        const strength =
          this.timeDilationTimer > 0
            ? Math.min(0.42, (this.timeDilationTimer / 0.68) * 0.42)
            : 0.22;
        const grad = ctx.createRadialGradient(
          w * 0.5,
          h * 0.5,
          Math.min(w, h) * 0.34,
          w * 0.5,
          h * 0.5,
          Math.max(w, h) * 0.72,
        );
        grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        grad.addColorStop(
          1,
          this.timeDilationTimer > 0
            ? `rgba(56, 189, 248, ${strength.toFixed(3)})`
            : `rgba(14, 165, 233, ${strength.toFixed(3)})`,
        );
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      const hpRatio = player.hp / Math.max(1, player.maxHp);
      if (hpRatio < 0.28) {
        const dangerAlpha = ((0.28 - hpRatio) / 0.28) * 0.32;
        const lowGrad = ctx.createRadialGradient(
          w * 0.5,
          h * 0.5,
          Math.min(w, h) * 0.38,
          w * 0.5,
          h * 0.5,
          Math.max(w, h) * 0.72,
        );
        lowGrad.addColorStop(0, 'rgba(225, 29, 72, 0)');
        lowGrad.addColorStop(1, `rgba(225, 29, 72, ${dangerAlpha.toFixed(3)})`);
        ctx.fillStyle = lowGrad;
        ctx.fillRect(0, 0, w, h);
      }
    }

    // Draw Healing Zone Labels in world space
    for (const hz of this.healingZones) {
      _proj.set(hz.visual.x, 2.65, hz.visual.z).project(this.camera);
      if (_proj.z > 1) continue;
      const sx = ((_proj.x + 1) / 2) * w;
      const sy = (-(_proj.y - 1) / 2) * h;
      if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) continue;

      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      const label = hz.recharging
        ? `REÎNCĂRCARE ${Math.round(hz.charge * 100)}%`
        : `+HP RECOVERY (${Math.round(hz.charge * 100)}%)`;
      ctx.fillStyle = 'rgba(4, 10, 18, 0.78)';
      ctx.fillText(label, sx + 1, sy + 1);
      ctx.fillStyle = hz.recharging ? '#94a3b8' : '#34d399';
      ctx.fillText(label, sx, sy);
    }

    // Draw 3D Territorial Capture Zone Labels & Progress Bars
    for (const cz of this.captureZones) {
      _proj.set(cz.visual.x, 4.7, cz.visual.z).project(this.camera);
      if (_proj.z > 1) continue;
      const sx = ((_proj.x + 1) / 2) * w;
      const sy = (-(_proj.y - 1) / 2) * h;
      if (sx < -60 || sx > w + 60 || sy < -40 || sy > h + 40) continue;

      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      const statusText = cz.contested
        ? 'CONTESTAT!'
        : cz.owner === 'player'
          ? 'CONTROLAT (+12% DMG)'
          : cz.owner === 'rival'
            ? 'OCUPAT RIVAL'
            : `${Math.round(cz.progress * 100)}%`;
      const col = cz.contested
        ? '#f59e0b'
        : cz.owner === 'player'
          ? '#4ade80'
          : cz.owner === 'rival'
            ? '#fb7185'
            : '#cbd5e1';

      const line1 = cz.visual.name.toUpperCase();
      ctx.fillStyle = 'rgba(4, 10, 18, 0.82)';
      ctx.fillText(line1, sx + 1, sy - 9);
      ctx.fillStyle = col;
      ctx.fillText(line1, sx, sy - 10);

      ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = 'rgba(4, 10, 18, 0.82)';
      ctx.fillText(statusText, sx + 1, sy + 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(statusText, sx, sy + 1);

      const barW = 54;
      const barH = 4;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(sx - barW / 2 - 1, sy + 5, barW + 2, barH + 2);
      ctx.fillStyle = col;
      ctx.fillRect(sx - barW / 2, sy + 6, barW * cz.progress, barH);
    }

    // Draw MOBA Structures (Nexus Crystals, Inhibitors, Lane Turrets, Jungle Power Crystals)
    for (const st of this.mobaStructures) {
      if (!st.alive) continue;
      const stGroundY = getArenaGroundHeight(this.activeArenaId, st.x, st.z);
      const yOff =
        st.kind === 'nexus'
          ? 4.8
          : st.kind === 'turret'
            ? 5.15
            : st.kind === 'inhibitor'
              ? 3.4
              : 2.65;
      _proj.set(st.x, stGroundY + yOff, st.z).project(this.camera);
      if (_proj.z > 1) continue;
      const sx = ((_proj.x + 1) / 2) * w;
      const sy = (-(_proj.y - 1) / 2) * h;
      if (sx < -80 || sx > w + 80 || sy < -40 || sy > h + 40) continue;

      const isBlue = st.team === 'blue';
      const isRed = st.team === 'red';
      const barCol = isBlue ? '#38bdf8' : isRed ? '#ef4444' : '#22d3ee';
      const barW =
        st.kind === 'nexus'
          ? 102
          : st.kind === 'inhibitor'
            ? 76
            : st.kind === 'turret'
              ? 68
              : 54;
      const barH = st.kind === 'nexus' ? 8 : 6;

      ctx.font =
        st.kind === 'nexus'
          ? '800 11px "Plus Jakarta Sans", sans-serif'
          : '800 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      const nexusShielded =
        st.kind === 'nexus' &&
        this.mobaStructures.some((o) => o.alive && o.kind === 'inhibitor' && o.team === st.team);
      const label = nexusShielded ? `${st.label.toUpperCase()} [SCUT]` : st.label.toUpperCase();
      ctx.fillStyle = 'rgba(6, 10, 18, 0.85)';
      ctx.fillText(label, sx + 1, sy - 6);
      ctx.fillStyle = barCol;
      ctx.fillText(label, sx, sy - 7);

      ctx.fillStyle = 'rgba(12, 18, 32, 0.9)';
      ctx.fillRect(sx - barW / 2 - 1, sy - 1, barW + 2, barH + 2);
      ctx.fillStyle = barCol;
      ctx.fillRect(sx - barW / 2, sy, barW * Math.max(0, st.hp / Math.max(1, st.maxHp)), barH);
    }

    // Draw MOBA Lane Minions Compact HP Bars
    for (const lm of this.laneMinions) {
      if (!lm.alive) continue;
      const my = getArenaGroundHeight(this.activeArenaId, lm.x, lm.z);
      _proj.set(lm.x, my + (lm.kind === 'cannon' ? 2.0 : 1.55), lm.z).project(this.camera);
      if (_proj.z > 1) continue;
      const sx = ((_proj.x + 1) / 2) * w;
      const sy = (-(_proj.y - 1) / 2) * h;
      if (sx < -30 || sx > w + 30 || sy < -30 || sy > h + 30) continue;

      const barW = lm.kind === 'cannon' ? 40 : 28;
      const barH = lm.kind === 'cannon' ? 5 : 3.5;
      ctx.fillStyle = 'rgba(10, 15, 26, 0.84)';
      ctx.fillRect(sx - barW / 2 - 1, sy - 1, barW + 2, barH + 2);
      ctx.fillStyle = lm.team === 'blue' ? '#38bdf8' : '#ef4444';
      ctx.fillRect(sx - barW / 2, sy, barW * Math.max(0, lm.hp / Math.max(1, lm.maxHp)), barH);
    }

    // Check if an incoming threat can be Perfect-Parried right now (for diegetic cue)
    let parryCueActive = false;
    if (player && player.dashCooldown <= 0 && player.parryWindowTimer <= 0) {
      for (const p of this.projectiles) {
        if (p.ownerId === player.id) continue;
        const projOwner = this.hunters.find((hu) => hu.id === p.ownerId);
        if (projOwner && projOwner.team === player.team) continue;
        if (Math.hypot(p.x - player.x, p.z - player.z) <= 5.2) {
          parryCueActive = true;
          break;
        }
      }
      if (!parryCueActive) {
        for (const ms of this.mobaShots) {
          if (ms.team === player.team) continue;
          if (Math.hypot(ms.x - player.x, ms.z - player.z) <= 5.2) {
            parryCueActive = true;
            break;
          }
        }
      }
      if (!parryCueActive) {
        for (const tg of this.telegraphs) {
          if (tg.elapsed / Math.max(0.1, tg.duration) >= 0.42) {
            if (Math.hypot(tg.x - player.x, tg.z - player.z) <= tg.radius + 1.2) {
              parryCueActive = true;
              break;
            }
          }
        }
      }
    }

    // Draw Hunter Healthbars, Chrono-Resonance Micro-Bar & Parry Cue
    for (const hunter of this.hunters) {
      if (!hunter.alive) continue;
      const hy = getArenaGroundHeight(this.activeArenaId, hunter.x, hunter.z);
      _proj.set(hunter.x, hy + 2.45, hunter.z).project(this.camera);
      if (_proj.z > 1) continue;
      const sx = ((_proj.x + 1) / 2) * w;
      const sy = (-(_proj.y - 1) / 2) * h;

      const barW = hunter.isPlayer ? 72 : 58;
      const barH = 7;

      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10, 15, 25, 0.8)';
      ctx.fillText(`Lv.${hunter.level} ${hunter.name}`, sx + 1, sy - 9);
      ctx.fillStyle = hunter.isPlayer ? '#fbbf24' : hunter.team === 'blue' ? '#7dd3fc' : '#f1f5f9';
      ctx.fillText(`Lv.${hunter.level} ${hunter.name}`, sx, sy - 10);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(sx - barW / 2 - 1, sy - 4, barW + 2, barH + 2);

      const hpRatio = Math.max(0, Math.min(1, hunter.hp / hunter.maxHp));
      ctx.fillStyle = hunter.isPlayer ? '#22c55e' : hunter.team === 'blue' ? '#38bdf8' : '#ef4444';
      ctx.fillRect(sx - barW / 2, sy - 3, barW * hpRatio, barH);

      if (hunter.shield > 0 && hunter.maxShield > 0) {
        const shRatio = Math.min(1, hunter.shield / hunter.maxShield);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(sx - barW / 2, sy - 6.5, barW * shRatio, 2.5);
      }

      // Diegetic Player Chrono-Resonance Bar & Parry Cue
      if (hunter.isPlayer) {
        if (hunter.timeRiftTimer > 0 || hunter.resonance >= 20) {
          const rRatio =
            hunter.timeRiftTimer > 0
              ? Math.max(0, hunter.timeRiftTimer / Math.max(0.1, hunter.timeRiftMax))
              : Math.min(1, hunter.resonance / 100);
          ctx.fillStyle = 'rgba(8, 12, 22, 0.88)';
          ctx.fillRect(sx - barW / 2 - 1, sy + 5, barW + 2, 4);
          ctx.fillStyle =
            hunter.timeRiftTimer > 0
              ? '#38bdf8'
              : hunter.resonance >= 100
                ? '#fbbf24'
                : '#0ea5e9';
          ctx.fillRect(sx - barW / 2, sy + 6, barW * rRatio, 2);
        }

        if (parryCueActive) {
          ctx.font = '800 10px "Outfit", sans-serif';
          ctx.fillStyle = 'rgba(4, 10, 18, 0.9)';
          ctx.fillText('[SPACE] PARARE!', sx + 1, sy - 23);
          ctx.fillStyle = '#38bdf8';
          ctx.fillText('[SPACE] PARARE!', sx, sy - 24);
        } else if (hunter.resonance >= 100 && hunter.timeRiftTimer <= 0) {
          ctx.font = '800 10px "Outfit", sans-serif';
          ctx.fillStyle = 'rgba(4, 10, 18, 0.9)';
          ctx.fillText('[C] RUPTURĂ GATA', sx + 1, sy - 23);
          ctx.fillStyle = '#fbbf24';
          ctx.fillText('[C] RUPTURĂ GATA', sx, sy - 24);
        }
      }
    }

    // Monster & Mini-Boss Healthbars (+ Stance-Break Pips during active Time Rift)
    const riftThreshold = player?.heroId === 'mordekai' ? 3 : 4;
    for (const m of this.monsters) {
      if (!m.alive) continue;
      const isBoss = m.type === 'boss';
      const isMiniBoss = m.type.startsWith('miniboss_');
      if (!isBoss && !isMiniBoss && m.hp >= m.maxHp) continue;
      const my = getArenaGroundHeight(this.activeArenaId, m.x, m.z);
      _proj.set(m.x, my + (isBoss ? 3.9 : isMiniBoss ? 3.2 : 1.6), m.z).project(this.camera);
      if (_proj.z > 1) continue;
      const sx = ((_proj.x + 1) / 2) * w;
      const sy = (-(_proj.y - 1) / 2) * h;

      if (isMiniBoss) {
        ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(10, 14, 22, 0.85)';
        ctx.fillText(this.getMonsterDisplayName(m.type), sx + 1, sy - 6);
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(this.getMonsterDisplayName(m.type), sx, sy - 7);
      }

      const barW = isBoss ? 104 : isMiniBoss ? 82 : 42;
      const barH = isBoss ? 8 : isMiniBoss ? 7 : 5;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(sx - barW / 2 - 1, sy - 1, barW + 2, barH + 2);
      ctx.fillStyle = isBoss ? '#c084fc' : isMiniBoss ? '#f59e0b' : '#f97316';
      ctx.fillRect(sx - barW / 2, sy, barW * Math.max(0, m.hp / m.maxHp), barH);

      // Show Stance-Break Shatter progress pips on Bosses/Mini-Bosses during Time Rift
      if ((isBoss || isMiniBoss) && player && player.timeRiftTimer > 0) {
        const pipGap = 4;
        const pipW = (barW - pipGap * (riftThreshold - 1)) / riftThreshold;
        for (let pIdx = 0; pIdx < riftThreshold; pIdx++) {
          const px = sx - barW / 2 + pIdx * (pipW + pipGap);
          ctx.fillStyle = pIdx < player.riftHitAccum ? '#38bdf8' : 'rgba(15, 23, 42, 0.85)';
          ctx.fillRect(px, sy + barH + 3, pipW, 3);
        }
      }
    }

    // Off-Screen Edge Pointers for Active Bosses, Mini-Bosses & Enemy Nexus
    const pointerTargets: Array<{ x: number; z: number; color: string; label: string }> = [];
    for (const m of this.monsters) {
      if (!m.alive) continue;
      if (m.type === 'boss') {
        pointerTargets.push({ x: m.x, z: m.z, color: '#c084fc', label: 'BOSS' });
      } else if (m.type.startsWith('miniboss_')) {
        pointerTargets.push({ x: m.x, z: m.z, color: '#f59e0b', label: 'MINI-BOSS' });
      }
    }
    const enemyNexus = this.mobaStructures.find(
      (s) => s.alive && s.kind === 'nexus' && s.team === 'red',
    );
    if (enemyNexus) {
      pointerTargets.push({
        x: enemyNexus.x,
        z: enemyNexus.z,
        color: '#f43f5e',
        label: 'NEXUS',
      });
    }

    const marginX = 56;
    const marginY = 76;
    for (const pt of pointerTargets.slice(0, 3)) {
      _proj.set(pt.x, 1.8, pt.z).project(this.camera);
      let sx = ((_proj.x + 1) / 2) * w;
      let sy = (-(_proj.y - 1) / 2) * h;
      const behind = _proj.z > 1;
      if (!behind && sx > marginX && sx < w - marginX && sy > marginY && sy < h - marginY) {
        continue; // Already visible on screen
      }
      if (behind) {
        sx = w - sx;
        sy = h - sy;
      }
      const dx = sx - w * 0.5;
      const dy = sy - h * 0.5;
      const ang = Math.atan2(dy, dx);
      const scaleX = Math.abs(dx) > 1 ? (w * 0.5 - marginX) / Math.abs(dx) : 999;
      const scaleY = Math.abs(dy) > 1 ? (h * 0.5 - marginY) / Math.abs(dy) : 999;
      const s = Math.min(scaleX, scaleY);
      const px = w * 0.5 + dx * s;
      const py = h * 0.5 + dy * s;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-6, -6);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fillStyle = pt.color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(8, 12, 21, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      ctx.font = '800 9px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(8, 12, 21, 0.85)';
      ctx.fillText(pt.label, px + 1, py + 17);
      ctx.fillStyle = pt.color;
      ctx.fillText(pt.label, px, py + 16);
    }

    // Damaged Destructible Prop Healthbars
    for (const prop of this.destructibles) {
      if (prop.hp >= prop.maxHp) continue;
      _proj.set(prop.x, 1.9, prop.z).project(this.camera);
      if (_proj.z > 1) continue;
      const sx = ((_proj.x + 1) / 2) * w;
      const sy = (-(_proj.y - 1) / 2) * h;
      const barW = 36;
      const barH = 4;
      ctx.fillStyle = 'rgba(10, 15, 25, 0.8)';
      ctx.fillRect(sx - barW / 2 - 1, sy - 1, barW + 2, barH + 2);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(sx - barW / 2, sy, barW * Math.max(0, prop.hp / prop.maxHp), barH);
    }

    // Floating Damage / Heal / Level Text
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      _proj.set(ft.x, ft.y, ft.z).project(this.camera);
      if (_proj.z > 1) continue;
      const sx = ((_proj.x + 1) / 2) * w;
      const sy = (-(_proj.y - 1) / 2) * h;
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.globalAlpha = alpha;
      ctx.font = ft.big
        ? '800 15px "Outfit", sans-serif'
        : '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      ctx.fillText(ft.text, sx + 1, sy + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sx, sy);
      ctx.globalAlpha = 1;
    }
  }

  private finishMatch(reason: string) {
    if (this.phase === 'gameover') return;
    this.phase = 'gameover';
    this.heldKeys.clear();
    this.clearMouseMoveTarget();
    this.hitstopTimer = 0;
    this.rangeRingMesh.visible = false;
    this.targetLockMesh.visible = false;
    this.lockedTargetInfo = null;

    const sorted = this.getLeaderboard();
    const player = this.hunters.find((h) => h.isPlayer);
    if (!player) return;
    const placement = sorted.findIndex((e) => e.isPlayer) + 1 || 1;
    const modeDef = GAME_MODES.find((m) => m.id === this.activeMode) ?? GAME_MODES[0];

    const isWaveMode =
      this.activeMode === 'rounds' ||
      this.activeMode === 'dungeon' ||
      this.activeMode === 'cathedral_siege';
    const isHighTierWave =
      this.activeMode === 'dungeon' || this.activeMode === 'cathedral_siege';
    const victory =
      this.mobaVictoryOverride !== null
        ? this.mobaVictoryOverride
        : isWaveMode
          ? this.roundsCleared >= this.totalRounds
          : placement === 1;
    soundSynth.playVictory(victory);
    this.setMusicMode('menu');

    const petGolemGoldMult =
      this.activePet?.petId === 'pet_golem'
        ? 1 + 0.3 * getPetStatMultiplier(this.activePet.level).passiveMult
        : 1;
    const placeFactor = isWaveMode
      ? Math.max(0.25, (this.roundsCleared / this.totalRounds) * 1.15)
      : Math.max(0.25, 1.15 - (placement - 1) * 0.22);
    const goldEarned = Math.round(
      (Math.round(modeDef.goldRewardWin * placeFactor) +
        player.goldCollected +
        player.kills * 12 +
        player.miniBossesKilled * 35 +
        player.territoriesCaptured * 22 +
        this.perfectParries * 18 +
        this.stanceBreaks * 24 +
        this.roundsCleared * (isHighTierWave ? 70 : 45)) *
        petGolemGoldMult,
    );
    const gemsEarned = isWaveMode
      ? victory
        ? modeDef.gemRewardWin
        : Math.floor(this.roundsCleared * (isHighTierWave ? 3 : 2))
      : victory
        ? modeDef.gemRewardWin
        : placement <= 3
          ? 2
          : 0;
    const trophiesDelta = isWaveMode
      ? victory
        ? modeDef.trophyRewardWin
        : this.roundsCleared >= 2
          ? this.roundsCleared * (isHighTierWave ? 9 : 6)
          : -2
      : placement === 1
        ? modeDef.trophyRewardWin
        : placement === 2
          ? Math.round(modeDef.trophyRewardWin * 0.55)
          : placement === 3
            ? Math.round(modeDef.trophyRewardWin * 0.25)
            : -4;
    const placementXp = isWaveMode
      ? 40 + this.roundsCleared * (isHighTierWave ? 46 : 32)
      : placement === 1
        ? 110
        : placement === 2
          ? 75
          : placement === 3
            ? 50
            : 25;
    const baseXp = 55 + placementXp + player.level * 16;
    const combatXp =
      player.kills * 18 +
      this.perfectParries * 16 +
      this.stanceBreaks * 24 +
      Math.min(120, Math.floor(this.maxCombo * 2.5));
    const objectivesXp =
      player.miniBossesKilled * 48 +
      this.bossesKilled * 75 +
      this.eclipseBossesKilled * 55 +
      player.territoriesCaptured * 26 +
      this.mobaCrystalsDestroyed * 22 +
      player.propsDestroyed * 3;
    const accountXpEarned = baseXp + combatXp + objectivesXp;
    const totalStoneShards =
      this.stoneShardsEarned + (victory ? 2 : 0) + (isHighTierWave ? this.roundsCleared : 0);

    this.syncHudNow();
    this.callbacks.onMatchEnd({
      modeId: this.activeMode,
      arenaId: this.activeArenaId,
      heroId: player.heroId,
      placement,
      totalHunters: this.hunters.length,
      score: player.score,
      kills: player.kills,
      miniBossesKilled: player.miniBossesKilled,
      propsDestroyed: player.propsDestroyed,
      territoriesCaptured: player.territoriesCaptured,
      heroLevelReached: player.level,
      perfectParries: this.perfectParries,
      stanceBreaks: this.stanceBreaks,
      maxCombo: this.maxCombo,
      goldEarned,
      gemsEarned,
      trophiesDelta,
      accountXpEarned,
      xpBreakdown: {
        base: baseXp,
        combat: combatXp,
        objectives: objectivesXp,
        boosterBonus: 0,
        passBonus: 0,
      },
      victory,
      reason,
      roundsCleared: this.activeMode === 'rounds' ? this.roundsCleared : undefined,
      dungeonFloorCleared: this.activeMode === 'dungeon' ? this.roundsCleared : undefined,
      cathedralWavesCleared: this.activeMode === 'cathedral_siege' ? this.roundsCleared : undefined,
      eclipseBossesKilled: this.eclipseBossesKilled,
      chestsOpened: this.chestsOpened,
      bossesKilled: this.bossesKilled,
      stoneShardsEarned: totalStoneShards,
    });
  }

  private getLeaderboard(): LeaderboardEntry[] {
    const sorted = [...this.hunters].sort((a, b) => {
      if (this.activeMode === 'royale' && a.alive !== b.alive) {
        return a.alive ? -1 : 1;
      }
      return b.score - a.score;
    });

    return sorted.map((h, idx) => ({
      id: h.id,
      name: h.name,
      heroId: h.heroId,
      score: h.score,
      kills: h.kills,
      level: h.level,
      isPlayer: h.isPlayer,
      alive: h.alive,
      hasCrown: idx === 0 && h.score > 0,
      team: h.team,
    }));
  }

  private syncHudNow() {
    const player = this.hunters.find((h) => h.isPlayer);
    if (!player) return;

    const def = getHeroDef(player.heroId);
    const finalBoss = this.monsters.find((m) => m.type === 'boss' && m.alive);
    const activeMiniBoss = this.monsters.find((m) => m.type.startsWith('miniboss_') && m.alive);
    const featuredBoss = finalBoss ?? activeMiniBoss ?? null;

    let inHealingZone = false;
    let healingZoneCharge = 0;
    for (const hz of this.healingZones) {
      if (Math.hypot(player.x - hz.visual.x, player.z - hz.visual.z) <= hz.visual.radius) {
        inHealingZone = !hz.recharging;
        healingZoneCharge = hz.charge;
        break;
      }
    }

    let territoriesOwned = 0;
    let activeCaptureName: string | null = null;
    let activeCaptureProgress = 0;
    let activeCaptureOwner: 'neutral' | 'player' | 'rival' = 'neutral';
    let activeCaptureContested = false;
    for (const cz of this.captureZones) {
      if (cz.owner === 'player') territoriesOwned++;
      if (Math.hypot(player.x - cz.visual.x, player.z - cz.visual.z) <= cz.visual.radius) {
        activeCaptureName = cz.visual.name;
        activeCaptureProgress = cz.progress;
        activeCaptureOwner = cz.owner;
        activeCaptureContested = cz.contested;
      }
    }

    const rNorm = Math.max(1, this.arenaRadius);
    const radarBlips: RadarBlip[] = [];
    for (const hz of this.healingZones) {
      radarBlips.push({
        x: hz.visual.x / rNorm,
        z: hz.visual.z / rNorm,
        kind: hz.recharging ? 'heal_charging' : 'heal_ready',
      });
    }
    for (const cz of this.captureZones) {
      radarBlips.push({
        x: cz.visual.x / rNorm,
        z: cz.visual.z / rNorm,
        kind:
          cz.owner === 'player'
            ? 'capture_player'
            : cz.owner === 'rival'
              ? 'capture_rival'
              : 'capture_neutral',
      });
    }
    for (const st of this.mobaStructures) {
      if (!st.alive) continue;
      const kind: RadarBlip['kind'] =
        st.kind === 'nexus'
          ? st.team === 'blue'
            ? 'blue_nexus'
            : 'red_nexus'
          : st.kind === 'inhibitor'
            ? st.team === 'blue'
              ? 'blue_inhib'
              : 'red_inhib'
            : st.kind === 'turret'
              ? st.team === 'blue'
                ? 'blue_turret'
                : 'red_turret'
              : 'crystal';
      radarBlips.push({
        x: st.x / rNorm,
        z: st.z / rNorm,
        kind,
      });
    }
    for (const lm of this.laneMinions) {
      if (!lm.alive) continue;
      radarBlips.push({
        x: lm.x / rNorm,
        z: lm.z / rNorm,
        kind: lm.team === 'blue' ? 'blue_minion' : 'red_minion',
      });
    }
    for (const h of this.hunters) {
      if (!h.alive) continue;
      radarBlips.push({
        x: h.x / rNorm,
        z: h.z / rNorm,
        kind: h.isPlayer ? 'player' : h.team === 'blue' ? 'ally' : 'rival',
      });
    }
    for (const m of this.monsters) {
      if (!m.alive) continue;
      if (m.type === 'boss') {
        radarBlips.push({
          x: m.x / rNorm,
          z: m.z / rNorm,
          kind: 'boss',
        });
      } else if (m.type.startsWith('miniboss_')) {
        radarBlips.push({
          x: m.x / rNorm,
          z: m.z / rNorm,
          kind: 'miniboss',
        });
      }
    }
    for (const c of this.chests) {
      radarBlips.push({
        x: c.x / rNorm,
        z: c.z / rNorm,
        kind: 'chest',
      });
    }

    const blueNexus = this.mobaStructures.find((s) => s.id === 'blue_nexus');
    const redNexus = this.mobaStructures.find((s) => s.id === 'red_nexus');
    const blueNexusHpRatio = blueNexus && blueNexus.alive ? Math.max(0, blueNexus.hp / blueNexus.maxHp) : 0;
    const redNexusHpRatio = redNexus && redNexus.alive ? Math.max(0, redNexus.hp / redNexus.maxHp) : 0;
    const blueTurretsAlive = this.mobaStructures.filter((s) => s.alive && s.kind === 'turret' && s.team === 'blue').length;
    const redTurretsAlive = this.mobaStructures.filter((s) => s.alive && s.kind === 'turret' && s.team === 'red').length;
    const blueInhibsAlive = this.mobaStructures.filter((s) => s.alive && s.kind === 'inhibitor' && s.team === 'blue').length;
    const redInhibsAlive = this.mobaStructures.filter((s) => s.alive && s.kind === 'inhibitor' && s.team === 'red').length;
    let teamScoreBlue = 0;
    let teamScoreRed = 0;
    for (const h of this.hunters) {
      if (h.team === 'blue') teamScoreBlue += h.kills;
      else teamScoreRed += h.kills;
    }

    const speedBonus = (player.perks['u_speed'] || 0) * 0.45;
    const nyxBonus = player.heroId === 'nyx' ? 0.65 : 0;
    const dashMaxCd = Math.max(1.25, 3.0 - speedBonus - nyxBonus);
    const twinStacks = player.perks['u_twinnova'] || 0;
    const awakeCdMult = player.awakened ? 0.85 : 1.0;
    const skillMaxCd = def.skillCooldown * Math.pow(0.82, twinStacks) * awakeCdMult;
    const lyraMult =
      player.heroId === 'lyra' && player.perks['lyra_nova']
        ? Math.pow(0.75, player.perks['lyra_nova'])
        : 1;
    const ultMaxCd = def.ultimateCooldown * lyraMult * Math.pow(0.82, twinStacks) * awakeCdMult;

    const activePetDef = this.activePet ? getPetDef(this.activePet.petId) : null;
    const roundEnemiesLeft = Math.max(
      0,
      this.roundEnemiesToSpawn.length + this.monsters.filter((m) => m.alive).length,
    );

    this.callbacks.onHudUpdate({
      arenaId: this.activeArenaId,
      timeRemaining: this.matchTimeRemaining,
      hp: Math.max(0, Math.round(player.hp)),
      maxHp: player.maxHp,
      shield: Math.round(player.shield),
      xp: player.xp,
      xpToNext: player.xpToNext,
      level: player.level,
      score: player.score,
      kills: player.kills,
      killStreak: player.killStreak,
      miniBossesKilled: player.miniBossesKilled,
      propsDestroyed: player.propsDestroyed,
      goldEarned: player.goldCollected,
      dashCooldown: player.dashCooldown,
      dashMaxCooldown: dashMaxCd,
      skillCooldown: player.skillCooldown,
      skillMaxCooldown: skillMaxCd,
      ultCooldown: player.ultCooldown,
      ultMaxCooldown: ultMaxCd,
      activePerks: { ...player.perks },
      leaderboard: this.getLeaderboard(),
      stormRadius: this.stormRadius,
      bossHpRatio: featuredBoss ? Math.max(0, featuredBoss.hp / featuredBoss.maxHp) : null,
      bossName: featuredBoss ? featuredBoss.customDisplayName ?? this.getMonsterDisplayName(featuredBoss.type) : null,
      bossIsMini: Boolean(featuredBoss && featuredBoss.type.startsWith('miniboss_')),
      aliveHunters: this.hunters.filter((h) => h.alive).length,
      totalHunters: this.hunters.length,
      announcement: this.announcement,
      inHealingZone,
      healingZoneCharge,
      inStealthBush: player.inStealthBush,
      isFocusStance: player.isStandingStill,
      lockedTargetName: this.lockedTargetInfo?.name ?? null,
      lockedTargetHpRatio: this.lockedTargetInfo?.hpRatio ?? null,
      radarBlips,
      radarStormRatio: Math.min(1, this.stormRadius / rNorm),
      territoriesOwned,
      territoriesTotal: this.captureZones.length,
      territoriesCapturedCount: player.territoriesCaptured,
      activeCaptureName,
      activeCaptureProgress,
      activeCaptureOwner,
      activeCaptureContested,
      isRoundsMode:
        this.activeMode === 'rounds' ||
        this.activeMode === 'dungeon' ||
        this.activeMode === 'cathedral_siege',
      currentRound: this.currentRound,
      totalRounds: this.totalRounds,
      roundEnemiesLeft,
      roundEnemiesTotal: Math.max(1, this.roundEnemiesTotal),
      roundTitle: this.roundTitle,
      activePetName: activePetDef ? activePetDef.name : null,
      activePetLevel: this.activePet ? this.activePet.level : 0,
      activePetHex: activePetDef ? activePetDef.accentHex : null,
      activeEventBanner: this.activeEventBanner,
      dungeonFloor:
        this.activeMode === 'dungeon' || this.activeMode === 'cathedral_siege' ? this.currentRound : null,
      blueNexusHpRatio,
      redNexusHpRatio,
      blueTurretsAlive,
      redTurretsAlive,
      blueInhibsAlive,
      redInhibsAlive,
      crystalsDestroyed: this.mobaCrystalsDestroyed,
      minionsSlain: this.mobaMinionsSlain,
      teamScoreBlue,
      teamScoreRed,
      resonance: Math.round(player.resonance),
      resonanceTier:
        player.resonance >= 100 ? 3 : player.resonance >= 80 ? 2 : player.resonance >= 40 ? 1 : 0,
      comboCount: player.comboCount,
      comboTimerRatio: Math.max(0, Math.min(1, player.comboTimer / 4.2)),
      timeRiftActive: player.timeRiftTimer > 0,
      timeRiftRemaining: player.timeRiftTimer,
      timeRiftMax: player.timeRiftMax,
      perfectParries: this.perfectParries,
      stanceBreaks: this.stanceBreaks,
      combatCallout: this.combatCallout,
      matchGold: Math.round(this.matchGold),
      ownedRelicIds: [...this.ownedRelicIds],
      lunarPhase: this.lunarPhase,
      lunarTimeLeft: Math.max(0, Math.ceil(this.lunarPhaseTimer)),
      bossShieldRatio:
        featuredBoss && featuredBoss.phaseShieldHp > 0 && featuredBoss.phaseShieldMaxHp > 0
          ? Math.max(0, featuredBoss.phaseShieldHp / featuredBoss.phaseShieldMaxHp)
          : null,
      petSynergyBanner: this.petSynergyBanner,
      petEvolved: Boolean(this.activePet && this.activePet.level >= 10),
      isCathedralSiege: this.activeMode === 'cathedral_siege',
    });
  }

  private spawnTelegraph(
    x: number,
    z: number,
    radius: number,
    duration: number,
    kind: TelegraphZoneEntity['kind'],
    damage: number,
    ownerMonsterId?: string,
  ) {
    const mat = createTelegraphMaterial();
    const mesh = new THREE.Mesh(this.telegraphGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, getArenaGroundHeight(this.activeArenaId, x, z) + 0.06, z);
    mesh.scale.setScalar(radius);
    this.scene.add(mesh);
    this.telegraphs.push({
      mesh,
      mat,
      x,
      z,
      radius,
      elapsed: 0,
      duration,
      kind,
      damage,
      ownerMonsterId,
    });
  }

  private updateTelegraphs(dt: number) {
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.elapsed += dt;
      const progress = Math.min(1, tg.elapsed / Math.max(0.05, tg.duration));
      tg.mat.uniforms.uProgress.value = progress;

      if (tg.kind === 'monster' && tg.ownerMonsterId) {
        const owner = this.monsters.find((m) => m.id === tg.ownerMonsterId && m.alive);
        if (!owner) {
          this.scene.remove(tg.mesh);
          tg.mat.dispose();
          this.telegraphs.splice(i, 1);
          continue;
        }
        tg.mesh.position.set(owner.x, getArenaGroundHeight(this.activeArenaId, owner.x, owner.z) + 0.06, owner.z);
      }

      if (tg.elapsed >= tg.duration) {
        const gy = getArenaGroundHeight(this.activeArenaId, tg.x, tg.z);
        if (tg.kind === 'geyser') {
          this.spawnShockRing(tg.x, tg.z, tg.radius, 0xf97316);
          this.spawnShockRing(tg.x, tg.z, tg.radius * 0.55, 0xfef08a);
          this.spawnParticles(tg.x, gy + 0.6, tg.z, 0xf97316, 16, 11, 5.2);
          this.triggerFlashLight(tg.x, tg.z, 0xf97316, 6.2);
          for (const h of this.hunters) {
            if (!h.alive) continue;
            if (Math.hypot(h.x - tg.x, h.z - tg.z) <= tg.radius) {
              this.damageHunter(h, tg.damage, null, false);
              h.burnTimer = 2.2;
              h.burnDps = Math.max(h.burnDps, 12);
            }
          }
          for (const m of this.monsters) {
            if (!m.alive) continue;
            if (Math.hypot(m.x - tg.x, m.z - tg.z) <= tg.radius + m.radius * 0.5) {
              this.damageMonster(m, tg.damage * 1.7, null, false);
            }
          }
        } else if (tg.kind === 'spore') {
          this.spawnShockRing(tg.x, tg.z, tg.radius, 0x84cc16);
          this.spawnShockRing(tg.x, tg.z, tg.radius * 0.6, 0xc084fc);
          this.spawnParticles(tg.x, gy + 0.7, tg.z, 0xa3e635, 16, -2.5, 4.0);
          this.triggerFlashLight(tg.x, tg.z, 0x84cc16, 5.4);
          for (const h of this.hunters) {
            if (!h.alive) continue;
            if (Math.hypot(h.x - tg.x, h.z - tg.z) <= tg.radius) {
              this.damageHunter(h, tg.damage, null, false);
              h.poisonTimer = 3.0;
              h.poisonDps = Math.max(h.poisonDps, 14);
              h.slowTimer = Math.max(h.slowTimer, 1.2);
            }
          }
          for (const m of this.monsters) {
            if (!m.alive) continue;
            if (Math.hypot(m.x - tg.x, m.z - tg.z) <= tg.radius + m.radius * 0.5) {
              this.damageMonster(m, tg.damage * 1.8, null, false);
              m.poisonTimer = 3.0;
              m.poisonDps = Math.max(m.poisonDps, 18);
            }
          }
        } else if (
          tg.kind === 'frost' ||
          tg.kind === 'sand' ||
          tg.kind === 'lightning' ||
          tg.kind === 'curse' ||
          tg.kind === 'boss_slam'
        ) {
          const fxColor =
            tg.kind === 'frost'
              ? 0x38bdf8
              : tg.kind === 'sand'
                ? 0xf59e0b
                : tg.kind === 'lightning'
                  ? 0xfde047
                  : tg.kind === 'curse'
                    ? 0xc084fc
                    : 0xf43f5e;
          this.spawnShockRing(tg.x, tg.z, tg.radius, fxColor);
          this.spawnParticles(tg.x, gy + 0.85, tg.z, fxColor, 18, 6, 4.6);
          this.triggerFlashLight(tg.x, tg.z, fxColor, 6.4);
          if (tg.kind === 'lightning') {
            this.spawnLightningBolt(tg.x, gy + 12.0, tg.z, tg.x, gy + 0.3, tg.z, 0xfde047);
          }
          for (const h of this.hunters) {
            if (!h.alive) continue;
            if (Math.hypot(h.x - tg.x, h.z - tg.z) <= tg.radius) {
              this.damageHunter(h, tg.damage, null, tg.kind === 'boss_slam');
              if (h.isPlayer) soundSynth.triggerHaptic('heavy');
              if (tg.kind === 'frost') h.slowTimer = Math.max(h.slowTimer, 2.2);
              if (tg.kind === 'curse') {
                h.poisonTimer = 2.6;
                h.poisonDps = Math.max(h.poisonDps, 14);
              }
            }
          }
          if (tg.kind !== 'boss_slam') {
            for (const m of this.monsters) {
              if (!m.alive) continue;
              if (Math.hypot(m.x - tg.x, m.z - tg.z) <= tg.radius + m.radius * 0.5) {
                this.damageMonster(m, tg.damage * 1.4, null, false);
              }
            }
          }
        }
        this.scene.remove(tg.mesh);
        tg.mat.dispose();
        this.telegraphs.splice(i, 1);
      }
    }
  }

  /**
   * Bespoke Realistic Hero-Specific Idle Stance & Breathing Kinematics (all 16 heroes).
   * Used both on the 3D Hero Showcase pedestal and when standing still in matches.
   */
  private applyHeroIdlePose(
    rig: CharacterRig,
    heroId: HeroId,
    elapsed: number,
    dt: number,
    baseScale: number,
    controlArms: boolean,
  ) {
    const breath = Math.sin(elapsed * 2.4);
    const slowSway = Math.sin(elapsed * 1.15);
    rig.bodyGroup.scale.setScalar(baseScale);
    rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rig.bodyGroup.rotation.z, 0, 10, dt);

    let bodyY = breath * 0.035;
    let torsoX = breath * 0.03;
    let torsoY = slowSway * 0.06;
    let torsoZ = 0;
    let lLegX = 0;
    let rLegX = 0;
    let lShinX = 0.06;
    let rShinX = 0.06;
    let rArmX = -0.26 + breath * 0.06;
    let rArmZ = 0;
    let lArmX = 0.08 - breath * 0.05;
    let lArmZ = 0;
    let rForeX = -0.42 + breath * 0.07;
    let lForeX = -0.34 - breath * 0.05;
    let headX = Math.sin(elapsed * 1.9) * 0.04;
    let headY = Math.sin(elapsed * 0.95) * 0.12;
    let capeX = 0.2 + Math.sin(elapsed * 3.0) * 0.07;
    let wingFreq = 3.8;
    let wingAmp = 0.26;
    let wingBase = 0.28;

    switch (heroId) {
      case 'kael': // Sideways alert ranger bow-guard stance
        torsoY = -0.32 + slowSway * 0.06;
        torsoX = 0.06 + breath * 0.025;
        lLegX = -0.14;
        rLegX = 0.16;
        lShinX = 0.14;
        rShinX = 0.16;
        lArmX = -0.68 + breath * 0.05;
        lArmZ = 0.14;
        rArmX = -0.36;
        rForeX = -0.82 + breath * 0.06;
        headY = 0.28 + Math.sin(elapsed * 1.3) * 0.16;
        break;
      case 'bram': // Wide aggressive berserker readiness, heavy chest heave
        bodyY = Math.sin(elapsed * 2.1) * 0.045 - 0.04;
        torsoX = 0.14 + breath * 0.045;
        torsoY = 0.16 + slowSway * 0.08;
        lLegX = -0.1;
        rLegX = 0.14;
        lShinX = 0.18;
        rShinX = 0.18;
        rArmX = -0.38 + breath * 0.08;
        rArmZ = -0.18;
        lArmX = -0.22 - breath * 0.06;
        lArmZ = 0.16;
        rForeX = -0.52;
        break;
      case 'lyra': // Poised pyromancer with hovering spellbook
        bodyY = 0.03 + Math.sin(elapsed * 2.8) * 0.04;
        torsoX = -0.04 + breath * 0.025;
        rArmX = -0.58 + breath * 0.06;
        rArmZ = -0.12;
        lArmX = -0.74 + Math.sin(elapsed * 2.2) * 0.08;
        lArmZ = 0.16;
        lForeX = -0.58;
        break;
      case 'nyx': // Low crouched shinobi readiness, reverse-grip twin katanas
        bodyY = -0.13 + Math.sin(elapsed * 3.1) * 0.028;
        torsoX = 0.28 + breath * 0.03;
        torsoY = -0.22 + slowSway * 0.06;
        lLegX = -0.26;
        rLegX = 0.22;
        lShinX = 0.38;
        rShinX = 0.34;
        rArmX = 0.48 + breath * 0.06;
        rArmZ = -0.24;
        lArmX = -0.46;
        lArmZ = 0.22;
        rForeX = -0.72;
        lForeX = -0.84;
        headX = -0.18;
        headY = 0.2 + Math.sin(elapsed * 1.6) * 0.14;
        break;
      case 'thorne': // Grounded fortress stance, shield braced across chest
        bodyY = Math.sin(elapsed * 1.6) * 0.024;
        torsoX = 0.08;
        torsoY = 0.18;
        lArmX = -0.82 + breath * 0.03;
        lArmZ = 0.28;
        lForeX = -0.88;
        rArmX = -0.2 + breath * 0.04;
        rArmZ = -0.14;
        rForeX = -0.32;
        break;
      case 'sylva': // Serene regal glacial empress poise
        bodyY = 0.02 + Math.sin(elapsed * 2.1) * 0.032;
        torsoX = -0.05;
        torsoY = -0.14 + slowSway * 0.06;
        rArmX = -0.78 + breath * 0.05;
        rArmZ = -0.18;
        lArmX = -0.34 + Math.sin(elapsed * 1.7) * 0.08;
        lArmZ = 0.24;
        break;
      case 'drako': // Predatory dragon-knight posture, slow wing-breaths
        bodyY = -0.03 + Math.sin(elapsed * 2.0) * 0.036;
        torsoX = 0.14 + breath * 0.035;
        rArmX = -0.46 + breath * 0.06;
        rArmZ = -0.2;
        lArmX = -0.18;
        lArmZ = 0.18;
        wingFreq = 2.6;
        wingAmp = 0.24;
        wingBase = 0.34;
        break;
      case 'zephyr': // Imperious Zeus levitation on storm-cloud
        bodyY = 0.18 + Math.sin(elapsed * 2.7) * 0.085;
        torsoX = -0.06 + breath * 0.03;
        lLegX = 0.18;
        rLegX = -0.12;
        lShinX = 0.26;
        rShinX = 0.32;
        rArmX = -0.96 + breath * 0.07;
        rArmZ = -0.26;
        lArmX = -0.52 - breath * 0.06;
        lArmZ = 0.24;
        capeX = 0.32 + Math.sin(elapsed * 4.0) * 0.12;
        break;
      case 'vespera': // Eerie swaying spider-queen posture
        bodyY = 0.02 + Math.sin(elapsed * 2.3) * 0.035;
        torsoZ = Math.sin(elapsed * 1.6) * 0.07;
        torsoY = slowSway * 0.14;
        rArmX = -0.62 + Math.sin(elapsed * 2.4) * 0.09;
        lArmX = -0.52 - Math.sin(elapsed * 2.4) * 0.09;
        lForeX = -0.68;
        headX = 0.08 + Math.sin(elapsed * 1.9) * 0.06;
        wingFreq = 3.2;
        wingAmp = 0.18;
        wingBase = 0.22;
        break;
      case 'valen': // Noble upright paladin parade guard
        bodyY = breath * 0.025;
        torsoX = -0.02;
        torsoY = 0.1;
        lArmX = -0.72 + breath * 0.03;
        lArmZ = 0.22;
        lForeX = -0.78;
        rArmX = -0.44 + breath * 0.04;
        rArmZ = -0.12;
        rForeX = -0.48;
        break;
      case 'anubis': // Tall aristocratic Egyptian pharaoh stance
        bodyY = Math.sin(elapsed * 1.8) * 0.025;
        torsoX = -0.05;
        torsoY = -0.08 + slowSway * 0.04;
        headX = -0.08;
        rArmX = -0.82 + breath * 0.04;
        rArmZ = -0.14;
        lArmX = -0.52;
        lArmZ = 0.2;
        lForeX = -0.62;
        break;
      case 'kurogane': // Focused Iaido Samurai draw-stance (body angled, blade poised low-right)
        bodyY = -0.07 + Math.sin(elapsed * 2.2) * 0.022;
        torsoX = 0.12;
        torsoY = -0.42 + slowSway * 0.04;
        lLegX = -0.18;
        rLegX = 0.18;
        lShinX = 0.24;
        rShinX = 0.22;
        rArmX = -0.18 + breath * 0.03;
        rArmZ = 0.16;
        rForeX = -0.78;
        lArmX = -0.62 + breath * 0.04;
        lArmZ = 0.18;
        lForeX = -0.64;
        headY = 0.36 + Math.sin(elapsed * 1.1) * 0.08;
        capeX = 0.26 + Math.sin(elapsed * 3.4) * 0.1;
        break;
      case 'aurelia': // Majestic hovering 4-wing Seraphim Archangel levitation
        bodyY = 0.22 + Math.sin(elapsed * 2.5) * 0.09;
        torsoX = -0.05 + breath * 0.025;
        lLegX = 0.14;
        rLegX = 0.06;
        lShinX = 0.22;
        rShinX = 0.16;
        rArmX = -0.86 + breath * 0.05;
        rArmZ = -0.22;
        lArmX = -0.58 - breath * 0.04;
        lArmZ = 0.26;
        lForeX = -0.44;
        wingFreq = 2.8;
        wingAmp = 0.32;
        wingBase = 0.34;
        capeX = 0.3 + Math.sin(elapsed * 3.6) * 0.1;
        break;
      case 'mordekai': // Towering menacing Abyssal Reaper loom, scythe angled across front
        bodyY = -0.02 + Math.sin(elapsed * 1.7) * 0.03;
        torsoX = 0.14 + breath * 0.03;
        torsoY = 0.18 + slowSway * 0.06;
        rArmX = -0.68 + breath * 0.05;
        rArmZ = -0.18;
        rForeX = -0.56;
        lArmX = -0.84 + Math.sin(elapsed * 1.9) * 0.08;
        lArmZ = 0.18;
        lForeX = -0.42;
        headX = 0.06;
        wingFreq = 2.1;
        wingAmp = 0.16;
        wingBase = 0.24;
        break;
      case 'ignis': // Broad-shouldered Forge Titan artillery stance
        bodyY = Math.sin(elapsed * 1.8) * 0.03;
        torsoX = 0.08 + breath * 0.03;
        torsoY = -0.14;
        lLegX = -0.08;
        rLegX = 0.1;
        lShinX = 0.14;
        rShinX = 0.14;
        rArmX = -0.94 + Math.sin(elapsed * 3.6) * 0.04;
        rArmZ = -0.12;
        rForeX = -0.32;
        lArmX = -0.64;
        lArmZ = 0.28;
        lForeX = -0.72;
        break;
      case 'celestia': // Serene Zero-G figure-8 Astral Empress levitation
        bodyY = 0.24 + Math.sin(elapsed * 2.2) * 0.095;
        torsoX = -0.04 + Math.sin(elapsed * 1.8) * 0.04;
        torsoZ = Math.sin(elapsed * 1.2) * 0.055;
        lLegX = 0.22;
        rLegX = -0.08;
        lShinX = 0.34;
        rShinX = 0.2;
        rArmX = -0.72 + Math.sin(elapsed * 2.1) * 0.08;
        rArmZ = -0.28;
        lArmX = -0.78 - Math.sin(elapsed * 2.1) * 0.08;
        lArmZ = 0.32;
        lForeX = -0.34;
        wingFreq = 2.4;
        wingAmp = 0.22;
        wingBase = 0.24;
        capeX = 0.34 + Math.sin(elapsed * 3.2) * 0.12;
        break;
    }

    rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, bodyY, 10, dt);
    rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, lLegX, 10, dt);
    rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, rLegX, 10, dt);
    if (rig.leftShin) rig.leftShin.rotation.x = THREE.MathUtils.damp(rig.leftShin.rotation.x, lShinX, 10, dt);
    if (rig.rightShin) rig.rightShin.rotation.x = THREE.MathUtils.damp(rig.rightShin.rotation.x, rShinX, 10, dt);
    if (rig.torsoGroup) {
      rig.torsoGroup.rotation.x = THREE.MathUtils.damp(rig.torsoGroup.rotation.x, torsoX, 10, dt);
      rig.torsoGroup.rotation.y = THREE.MathUtils.damp(rig.torsoGroup.rotation.y, torsoY, 10, dt);
      rig.torsoGroup.rotation.z = THREE.MathUtils.damp(rig.torsoGroup.rotation.z, torsoZ, 10, dt);
    }
    if (rig.leftShoulder) rig.leftShoulder.rotation.z = 0.06 + breath * 0.035;
    if (rig.rightShoulder) rig.rightShoulder.rotation.z = -0.06 - breath * 0.035;
    if (rig.headGroup) {
      rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, headX, 10, dt);
      rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, headY, 10, dt);
    }
    if (rig.capeOrTrail) {
      rig.capeOrTrail.rotation.x = THREE.MathUtils.damp(rig.capeOrTrail.rotation.x, capeX, 9, dt);
    }
    if (rig.leftWing && rig.rightWing) {
      const flap = Math.sin(elapsed * wingFreq) * wingAmp;
      rig.leftWing.rotation.y = wingBase + flap;
      rig.rightWing.rotation.y = -wingBase - flap;
    }
    if (rig.tail) {
      rig.tail.rotation.y = Math.sin(elapsed * 2.5) * 0.25;
    }
    if (controlArms) {
      rig.bodyGroup.rotation.y = THREE.MathUtils.damp(rig.bodyGroup.rotation.y, 0, 12, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, rArmX, 10, dt);
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, rArmZ, 10, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, lArmX, 10, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, lArmZ, 10, dt);
      if (rig.rightForearm) rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, rForeX, 10, dt);
      if (rig.leftForearm) rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, lForeX, 10, dt);
    }
  }

  /**
   * Bespoke Realistic Hero-Specific Locomotion Gait Kinematics (all 16 heroes).
   * Differentiates shinobi sprint, ice-skating glide, heavy titan stomp, Iaido dash-stride,
   * angelic 4-wing flight, zero-G astral glide, reaper stalk, etc.
   */
  private applyHeroLocomotionPose(
    h: HunterEntity,
    speedMag: number,
    elapsed: number,
    dt: number,
    controlArms: boolean,
  ) {
    const rig = h.rig;
    const heroId = h.heroId;
    const isDash = h.dashTimer > 0;

    // 1. Floating / Flying Archetypes (Zephyr, Aurelia, Celestia)
    if (rig.isFloating) {
      const flyBob = heroId === 'aurelia' ? 0.3 + Math.sin(elapsed * 4.4) * 0.08 : heroId === 'celestia' ? 0.28 + Math.sin(elapsed * 3.0) * 0.07 : 0.18 + Math.sin(elapsed * 3.6) * 0.07;
      rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, flyBob, 10, dt);
      const leanX = isDash ? 0.42 : heroId === 'aurelia' ? 0.32 : heroId === 'zephyr' ? 0.24 : 0.18;
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, heroId === 'aurelia' ? 0.34 : 0.2, 8, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, heroId === 'celestia' ? -0.14 : 0.12, 8, dt);
      if (rig.leftShin) rig.leftShin.rotation.x = THREE.MathUtils.damp(rig.leftShin.rotation.x, 0.28, 8, dt);
      if (rig.rightShin) rig.rightShin.rotation.x = THREE.MathUtils.damp(rig.rightShin.rotation.x, 0.34, 8, dt);
      if (rig.torsoGroup) {
        rig.torsoGroup.rotation.x = THREE.MathUtils.damp(rig.torsoGroup.rotation.x, leanX, 9, dt);
        rig.torsoGroup.rotation.y = THREE.MathUtils.damp(rig.torsoGroup.rotation.y, 0, 9, dt);
        rig.torsoGroup.rotation.z = THREE.MathUtils.damp(
          rig.torsoGroup.rotation.z,
          Math.sin(elapsed * 2.4) * (heroId === 'celestia' ? 0.08 : 0.04),
          8,
          dt,
        );
      }
      if (rig.capeOrTrail) {
        rig.capeOrTrail.rotation.x = 0.62 + Math.sin(elapsed * 6.2) * 0.14;
      }
      if (rig.leftWing && rig.rightWing) {
        const wingFreq = heroId === 'aurelia' ? 7.4 : 4.2;
        const wingAmp = heroId === 'aurelia' ? 0.56 : 0.28;
        const flap = Math.sin(elapsed * wingFreq) * wingAmp;
        rig.leftWing.rotation.y = 0.36 + flap;
        rig.rightWing.rotation.y = -0.36 - flap;
      }
      if (rig.headGroup) {
        rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, -leanX * 0.45, 9, dt);
        rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, 0, 9, dt);
      }
      if (controlArms) {
        rig.bodyGroup.rotation.y = THREE.MathUtils.damp(rig.bodyGroup.rotation.y, 0, 12, dt);
        if (heroId === 'aurelia') {
          rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -1.18, 10, dt);
          rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, -0.18, 10, dt);
          rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0.35, 10, dt);
          rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0.28, 10, dt);
        } else if (heroId === 'celestia') {
          rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -0.52, 10, dt);
          rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, -0.44, 10, dt);
          rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -0.42, 10, dt);
          rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0.44, 10, dt);
        } else {
          rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -1.02, 10, dt);
          rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, -0.22, 10, dt);
          rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0.25, 10, dt);
          rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0.22, 10, dt);
        }
        if (rig.rightForearm) rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, -0.32, 10, dt);
        if (rig.leftForearm) rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, -0.35, 10, dt);
      }
      return;
    }

    // 2. Grounded Archetypes — Per-Hero Stride Frequency, Lean, Hip Bob, Lateral Sway & Weapon Carriage
    let cadence = 1.92;
    let legAmp = 0.72;
    let hipBob = 0.105;
    let baseYOffset = 0;
    let torsoLeanX = 0.16;
    let torsoTwistY = 0.18;
    let torsoBaseY = 0;
    let torsoBankZ = 0;
    let bodyRollZ = 0;

    switch (heroId) {
      case 'nyx': // Blistering low Naruto/shinobi forward sprint
        cadence = 2.38;
        legAmp = 0.86;
        hipBob = 0.08;
        baseYOffset = -0.14;
        torsoLeanX = 0.44;
        torsoTwistY = 0.12;
        break;
      case 'kurogane': // Low centered Ronin Iaido blade-trail dash-stride
        cadence = 2.18;
        legAmp = 0.82;
        hipBob = 0.085;
        baseYOffset = -0.09;
        torsoLeanX = 0.34;
        torsoBaseY = -0.24;
        torsoTwistY = 0.14;
        break;
      case 'sylva': // Smooth ice-skating lateral glide with minimal vertical bob
        cadence = 1.48;
        legAmp = 0.56;
        hipBob = 0.032;
        torsoLeanX = 0.14;
        torsoTwistY = 0.12;
        torsoBankZ = 0.13;
        break;
      case 'thorne': // Heavy armored hydraulic piston stomp
        cadence = 1.44;
        legAmp = 0.56;
        hipBob = 0.068;
        torsoLeanX = 0.2;
        torsoTwistY = 0.14;
        bodyRollZ = 0.055;
        break;
      case 'ignis': // Earth-shaking Forge Titan march carrying heavy Siege Cannon
        cadence = 1.38;
        legAmp = 0.58;
        hipBob = 0.072;
        torsoLeanX = 0.16;
        torsoBaseY = -0.1;
        torsoTwistY = 0.1;
        bodyRollZ = 0.065;
        break;
      case 'bram': // Heavy wide-stance berserker swagger
        cadence = 1.72;
        legAmp = 0.76;
        hipBob = 0.125;
        torsoLeanX = 0.24;
        torsoTwistY = 0.26;
        bodyRollZ = 0.05;
        break;
      case 'mordekai': // Ominous predatory Abyssal Reaper stalk
        cadence = 1.56;
        legAmp = 0.68;
        hipBob = 0.075;
        torsoLeanX = 0.24;
        torsoBaseY = 0.12;
        torsoTwistY = 0.16;
        break;
      case 'drako': // Predatory winged draconic lunge-stride
        cadence = 1.84;
        legAmp = 0.78;
        hipBob = 0.115;
        torsoLeanX = 0.28;
        torsoTwistY = 0.22;
        break;
      case 'kael': // Agile forward-leaning ranger lope
        cadence = 2.08;
        legAmp = 0.78;
        hipBob = 0.095;
        torsoLeanX = 0.2;
        torsoBaseY = -0.14;
        torsoTwistY = 0.16;
        break;
      case 'lyra': // Graceful poised mage stride
        cadence = 1.82;
        legAmp = 0.6;
        hipBob = 0.055;
        torsoLeanX = 0.1;
        torsoTwistY = 0.1;
        break;
      case 'vespera': // Sinister swaying arachnid stalk
        cadence = 1.76;
        legAmp = 0.62;
        hipBob = 0.05;
        torsoLeanX = 0.16;
        torsoTwistY = 0.22;
        torsoBankZ = 0.09;
        break;
      case 'valen': // Disciplined upright crusader march
        cadence = 1.66;
        legAmp = 0.66;
        hipBob = 0.082;
        torsoLeanX = 0.12;
        torsoTwistY = 0.12;
        break;
      case 'anubis': // Aristocratic long-stride pharaoh march
        cadence = 1.62;
        legAmp = 0.66;
        hipBob = 0.06;
        torsoLeanX = 0.06;
        torsoTwistY = 0.11;
        break;
    }

    h.walkPhase += dt * speedMag * cadence;
    const stride = Math.sin(h.walkPhase);
    const strideCos = Math.cos(h.walkPhase);

    rig.leftLeg.rotation.x = stride * legAmp;
    rig.rightLeg.rotation.x = -stride * legAmp;
    if (rig.leftShin) {
      rig.leftShin.rotation.x = Math.max(0.08, -stride * (legAmp * 1.28) + Math.max(0, strideCos) * 0.28);
    }
    if (rig.rightShin) {
      rig.rightShin.rotation.x = Math.max(0.08, stride * (legAmp * 1.28) + Math.max(0, -strideCos) * 0.28);
    }

    rig.bodyGroup.position.y = baseYOffset + Math.abs(stride) * hipBob;
    rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rig.bodyGroup.rotation.z, stride * bodyRollZ, 12, dt);

    if (rig.torsoGroup) {
      const dashBonus = isDash ? 0.16 : 0;
      rig.torsoGroup.rotation.x = THREE.MathUtils.damp(rig.torsoGroup.rotation.x, torsoLeanX + dashBonus, 10, dt);
      rig.torsoGroup.rotation.y = torsoBaseY - stride * torsoTwistY;
      rig.torsoGroup.rotation.z = THREE.MathUtils.damp(rig.torsoGroup.rotation.z, stride * torsoBankZ, 10, dt);
    }
    if (rig.leftShoulder) rig.leftShoulder.rotation.z = 0.08 + stride * 0.08;
    if (rig.rightShoulder) rig.rightShoulder.rotation.z = -0.08 + stride * 0.08;
    if (rig.capeOrTrail) {
      rig.capeOrTrail.rotation.x = (isDash ? 0.78 : 0.48) + Math.sin(h.walkPhase * 1.5) * 0.16;
    }
    if (rig.headGroup) {
      rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, -torsoLeanX * 0.35, 10, dt);
      rig.headGroup.rotation.y = -torsoBaseY * 0.65 + stride * 0.07;
    }
    if (rig.leftWing && rig.rightWing) {
      const flap = Math.sin(elapsed * (isDash ? 13 : 9.2)) * (isDash ? 0.6 : 0.44);
      rig.leftWing.rotation.y = 0.32 + flap;
      rig.rightWing.rotation.y = -0.32 - flap;
    }
    if (rig.tail) {
      rig.tail.rotation.y = Math.sin(h.walkPhase) * 0.38;
    }

    if (controlArms) {
      rig.bodyGroup.rotation.y = THREE.MathUtils.damp(rig.bodyGroup.rotation.y, 0, 14, dt);
      let rArmX = -0.24 - stride * 0.56;
      let rArmZ = 0;
      let lArmX = 0.08 + stride * 0.56;
      let lArmZ = 0;
      let rForeX = -0.62;
      let lForeX = -0.68;

      if (heroId === 'nyx') {
        // Iconic shinobi arms swept straight backward with dual katanas!
        rArmX = 0.96 + stride * 0.1;
        lArmX = 0.96 - stride * 0.1;
        rArmZ = -0.28;
        lArmZ = 0.28;
        rForeX = -0.18;
        lForeX = -0.18;
      } else if (heroId === 'kurogane') {
        // Ronin blade swept cleanly back along right flank, left wakizashi tucked forward
        rArmX = 0.68 + stride * 0.14;
        rArmZ = -0.22;
        rForeX = -0.28;
        lArmX = -0.52 + stride * 0.22;
        lArmZ = 0.2;
        lForeX = -0.78;
      } else if (heroId === 'thorne' || heroId === 'valen') {
        // Shield braced protectively forward-left while right weapon pumps
        lArmX = -0.86 + stride * 0.14;
        lArmZ = 0.28;
        lForeX = -0.88;
        rArmX = -0.28 - stride * 0.42;
        rArmZ = -0.12;
        rForeX = -0.46;
      } else if (heroId === 'ignis') {
        // Heavy Siege Cannon aimed steadily forward under right arm
        rArmX = -0.96 + stride * 0.1;
        rArmZ = -0.12;
        rForeX = -0.3;
        lArmX = -0.66 + stride * 0.22;
        lArmZ = 0.26;
        lForeX = -0.72;
      } else if (heroId === 'mordekai') {
        // Void Scythe dragged menacingly back-right, Soul Lantern lifted forward-left
        rArmX = 0.42 - stride * 0.22;
        rArmZ = -0.24;
        rForeX = -0.24;
        lArmX = -0.82 + stride * 0.18;
        lArmZ = 0.16;
        lForeX = -0.44;
      } else if (heroId === 'kael') {
        // Bow carried steady left-forward while right arm counter-pumps
        lArmX = -0.72 + stride * 0.18;
        lArmZ = 0.14;
        lForeX = -0.42;
        rArmX = 0.12 - stride * 0.62;
        rForeX = -0.72;
      } else if (heroId === 'sylva') {
        // Graceful skating balance arms with raised frost scepter
        rArmX = -0.68 - stride * 0.2;
        rArmZ = -0.26;
        lArmX = -0.22 + stride * 0.34;
        lArmZ = 0.36;
        rForeX = -0.32;
        lForeX = -0.28;
      }

      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, rArmX, 11, dt);
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, rArmZ, 12, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, lArmX, 11, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, lArmZ, 12, dt);
      if (rig.rightForearm) rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, rForeX, 11, dt);
      if (rig.leftForearm) rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, lForeX, 11, dt);
    }
  }

  private applyHeroAttackPose(
    rig: CharacterRig,
    heroId: HeroId,
    arc: number,
    attackCounter: number,
    baseScale: number,
  ) {
    rig.bodyGroup.rotation.y = 0;
    rig.rightArm.rotation.z = 0;
    rig.leftArm.rotation.z = 0;
    rig.bodyGroup.scale.setScalar(baseScale);

    switch (heroId) {
      case 'kael': {
        // Sideways Ranger bow draw: left arm extended, right elbow pulled back to cheek
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.y = -0.62 * arc;
          rig.torsoGroup.rotation.x = -0.08 * arc;
        }
        rig.leftArm.rotation.x = -1.42 * arc;
        if (rig.leftShoulder) rig.leftShoulder.rotation.z = 0.28 * arc;
        if (rig.leftForearm) rig.leftForearm.rotation.x = -0.14 * arc;
        rig.rightArm.rotation.x = -1.05 * arc;
        if (rig.rightShoulder) rig.rightShoulder.rotation.z = -0.58 * arc;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -1.48 * arc;
        rig.bodyGroup.scale.set(
          baseScale * (1 - 0.04 * arc),
          baseScale * (1 + 0.05 * arc),
          baseScale * (1 - 0.04 * arc),
        );
        break;
      }
      case 'bram': {
        // Wide heavy two-handed horizontal berserker cleave
        const swingDir = attackCounter % 2 === 0 ? 1 : -1;
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.y = swingDir * (-0.85 + 1.85 * arc);
          rig.torsoGroup.rotation.x = 0.26 * arc;
        }
        rig.rightArm.rotation.x = -1.72 * arc;
        rig.rightArm.rotation.z = -0.62 * arc * swingDir;
        rig.leftArm.rotation.x = -1.48 * arc;
        rig.leftArm.rotation.z = 0.45 * arc * swingDir;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -0.22 * arc;
        if (rig.leftForearm) rig.leftForearm.rotation.x = -0.35 * arc;
        rig.bodyGroup.scale.set(
          baseScale * (1 + 0.1 * arc),
          baseScale * (1 - 0.06 * arc),
          baseScale * (1 + 0.1 * arc),
        );
        break;
      }
      case 'lyra': {
        // Levitating twin-palm solar pyromancy cast
        rig.bodyGroup.position.y += 0.24 * arc;
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.x = -0.14 * arc;
          rig.torsoGroup.rotation.y = Math.sin(arc * Math.PI) * 0.18;
        }
        rig.rightArm.rotation.x = -1.55 * arc;
        rig.leftArm.rotation.x = -1.55 * arc;
        rig.rightArm.rotation.z = -0.34 * arc;
        rig.leftArm.rotation.z = 0.34 * arc;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -0.1 * arc;
        if (rig.leftForearm) rig.leftForearm.rotation.x = -0.1 * arc;
        break;
      }
      case 'nyx': {
        // Low crouched agile alternating twin-dagger cross-slash
        const alt = attackCounter % 2 === 0 ? 1 : -1;
        rig.bodyGroup.position.y -= 0.12 * arc;
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.x = 0.34 * arc;
          rig.torsoGroup.rotation.y = alt * 0.78 * arc;
        }
        rig.rightArm.rotation.x = alt > 0 ? -1.92 * arc : 0.45 * arc;
        rig.leftArm.rotation.x = alt < 0 ? -1.92 * arc : 0.45 * arc;
        rig.rightArm.rotation.z = alt > 0 ? 0.52 * arc : -0.28 * arc;
        rig.leftArm.rotation.z = alt < 0 ? -0.52 * arc : 0.28 * arc;
        if (rig.rightForearm) rig.rightForearm.rotation.x = alt > 0 ? -0.25 * arc : -0.95 * arc;
        if (rig.leftForearm) rig.leftForearm.rotation.x = alt < 0 ? -0.25 * arc : -0.95 * arc;
        break;
      }
      case 'thorne': {
        // Heavy left shield ram + right Tesla gauntlet smash
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.x = 0.28 * arc;
          rig.torsoGroup.rotation.y = 0.52 * arc;
        }
        rig.leftArm.rotation.x = -1.28 * arc;
        rig.leftArm.rotation.z = 0.26 * arc;
        if (rig.leftForearm) rig.leftForearm.rotation.x = -0.88 * arc;
        rig.rightArm.rotation.x = -2.02 * arc;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -0.22 * arc;
        rig.bodyGroup.scale.set(
          baseScale * (1 + 0.08 * arc),
          baseScale * (1 - 0.04 * arc),
          baseScale * (1 + 0.1 * arc),
        );
        break;
      }
      case 'sylva': {
        // Graceful high frost-staff twirl + sweeping left crystal hand
        rig.bodyGroup.position.y += 0.16 * arc;
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.y = -0.46 * arc;
          rig.torsoGroup.rotation.x = -0.08 * arc;
        }
        rig.rightArm.rotation.x = -1.86 * arc;
        rig.rightArm.rotation.z = -0.36 * arc;
        rig.leftArm.rotation.x = -1.16 * arc;
        rig.leftArm.rotation.z = 0.62 * arc;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -0.32 * arc;
        if (rig.leftForearm) rig.leftForearm.rotation.x = -0.18 * arc;
        break;
      }
      case 'drako': {
        // Draconic wing-flare leap + two-handed greatsword overhead slam
        rig.bodyGroup.position.y += 0.34 * arc;
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.x = 0.24 * arc;
          rig.torsoGroup.rotation.y = 0.34 * arc;
        }
        rig.rightArm.rotation.x = -2.26 * arc;
        rig.leftArm.rotation.x = -1.78 * arc;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -0.18 * arc;
        if (rig.leftForearm) rig.leftForearm.rotation.x = -0.28 * arc;
        if (rig.leftWing && rig.rightWing) {
          rig.leftWing.rotation.y = 1.05 * arc;
          rig.rightWing.rotation.y = -1.05 * arc;
        }
        if (rig.tail) rig.tail.rotation.y = 0.65 * arc;
        break;
      }
      case 'zephyr': {
        // Levitating sky-call arm raise + storm snap forward
        rig.bodyGroup.position.y += 0.28 * arc;
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.x = -0.18 * arc;
          rig.torsoGroup.rotation.y = -0.32 * arc;
        }
        rig.rightArm.rotation.x = -2.42 * arc;
        rig.rightArm.rotation.z = -0.32 * arc;
        rig.leftArm.rotation.x = -1.32 * arc;
        rig.leftArm.rotation.z = 0.44 * arc;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -0.15 * arc;
        if (rig.leftForearm) rig.leftForearm.rotation.x = -0.22 * arc;
        break;
      }
      case 'vespera': {
        // Undulating dual-hand necromantic venom hex wave
        rig.bodyGroup.position.y += 0.16 * arc;
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.y = Math.sin(arc * Math.PI) * 0.52;
          rig.torsoGroup.rotation.x = 0.12 * arc;
        }
        rig.rightArm.rotation.x = -1.46 * arc;
        rig.leftArm.rotation.x = -1.34 * arc;
        rig.rightArm.rotation.z = -0.52 * arc;
        rig.leftArm.rotation.z = 0.52 * arc;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -0.78 * arc;
        if (rig.leftForearm) rig.leftForearm.rotation.x = -0.78 * arc;
        break;
      }
      case 'valen': {
        // Two-handed righteous overhead paladin war-hammer slam
        rig.bodyGroup.position.y += 0.2 * arc;
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.x = 0.32 * arc;
          rig.torsoGroup.rotation.y = 0.14 * arc;
        }
        rig.rightArm.rotation.x = -2.32 * arc;
        rig.leftArm.rotation.x = -2.18 * arc;
        rig.rightArm.rotation.z = 0.28 * arc;
        rig.leftArm.rotation.z = -0.28 * arc;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -0.16 * arc;
        if (rig.leftForearm) rig.leftForearm.rotation.x = -0.16 * arc;
        rig.bodyGroup.scale.set(
          baseScale * (1 + 0.06 * arc),
          baseScale * (1 + 0.06 * arc),
          baseScale * (1 + 0.06 * arc),
        );
        break;
      }
      case 'kurogane': {
        // Lightning-fast Iaido Samurai cross-slash: alternating diagonal Odachi draw + wakizashi counter
        const dir = attackCounter % 2 === 0 ? 1 : -1;
        rig.bodyGroup.position.y -= 0.08 * arc;
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.x = 0.26 * arc;
          rig.torsoGroup.rotation.y = dir * (-0.9 + 2.05 * arc);
        }
        rig.rightArm.rotation.x = -1.78 * arc;
        rig.rightArm.rotation.z = -0.72 * arc * dir;
        rig.leftArm.rotation.x = -1.18 * arc;
        rig.leftArm.rotation.z = 0.45 * arc * dir;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -0.2 * arc;
        if (rig.leftForearm) rig.leftForearm.rotation.x = -0.45 * arc;
        break;
      }
      case 'aurelia': {
        // Hovering Seraphim golden halberd lance-thrust + dramatic 4-wing flare!
        rig.bodyGroup.position.y += 0.28 * arc;
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.x = 0.18 * arc;
          rig.torsoGroup.rotation.y = -0.44 * arc;
        }
        rig.rightArm.rotation.x = -1.85 * arc;
        rig.rightArm.rotation.z = -0.16 * arc;
        rig.leftArm.rotation.x = -1.12 * arc;
        rig.leftArm.rotation.z = 0.56 * arc;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -0.08 * arc;
        if (rig.leftWing && rig.rightWing) {
          rig.leftWing.rotation.y = 1.15 * arc;
          rig.rightWing.rotation.y = -1.15 * arc;
        }
        break;
      }
      case 'mordekai': {
        // Colossal 240-degree Crescent Void Scythe harvest sweep
        const dir = attackCounter % 2 === 0 ? 1 : -1;
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.x = 0.28 * arc;
          rig.torsoGroup.rotation.y = dir * (-1.05 + 2.25 * arc);
        }
        rig.rightArm.rotation.x = -1.68 * arc;
        rig.rightArm.rotation.z = -0.84 * arc * dir;
        rig.leftArm.rotation.x = -1.05 * arc;
        rig.leftArm.rotation.z = 0.32 * arc;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -0.22 * arc;
        break;
      }
      case 'ignis': {
        // Heavy Siege Cannon recoil kickback + forward obsidian shield brace
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.x = -0.22 * arc;
          rig.torsoGroup.rotation.y = -0.32 * arc;
        }
        rig.rightArm.rotation.x = -1.45 * arc;
        rig.rightArm.rotation.z = -0.14 * arc;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -0.68 * arc;
        rig.leftArm.rotation.x = -1.12 * arc;
        rig.leftArm.rotation.z = 0.34 * arc;
        rig.bodyGroup.scale.set(
          baseScale * (1 + 0.08 * arc),
          baseScale * (1 - 0.05 * arc),
          baseScale * (1 + 0.08 * arc),
        );
        break;
      }
      case 'celestia': {
        // Serene zero-G orbital scepter wave + sweeping star-prism flourish
        rig.bodyGroup.position.y += 0.22 * arc;
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.x = -0.1 * arc;
          rig.torsoGroup.rotation.y = Math.sin(arc * Math.PI) * 0.45;
        }
        rig.rightArm.rotation.x = -1.72 * arc;
        rig.rightArm.rotation.z = -0.46 * arc;
        rig.leftArm.rotation.x = -1.52 * arc;
        rig.leftArm.rotation.z = 0.56 * arc;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -0.16 * arc;
        if (rig.leftForearm) rig.leftForearm.rotation.x = -0.2 * arc;
        break;
      }
      case 'anubis': {
        // Regal upright pharaoh scepter thrust + desert hex sweep
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.x = -0.06 * arc;
          rig.torsoGroup.rotation.y = 0.46 * arc;
        }
        rig.rightArm.rotation.x = -1.68 * arc;
        if (rig.rightForearm) rig.rightForearm.rotation.x = -0.12 * arc;
        rig.leftArm.rotation.x = -1.24 * arc;
        rig.leftArm.rotation.z = 0.58 * arc;
        if (rig.leftForearm) rig.leftForearm.rotation.x = -0.26 * arc;
        break;
      }
    }
  }

  private applyHeroPowerPose(
    rig: CharacterRig,
    heroId: HeroId,
    kind: 'skill' | 'ultimate',
    norm: number,
    baseScale: number,
    elapsed: number,
  ) {
    const t = Math.min(1, Math.max(0, norm));
    const env = Math.sin(t * Math.PI);
    const isUlt = kind === 'ultimate';

    if (t >= 0.99) {
      rig.bodyGroup.rotation.y = 0;
      rig.rightArm.rotation.z = 0;
      rig.leftArm.rotation.z = 0;
      rig.bodyGroup.scale.setScalar(baseScale);
      return;
    }

    rig.bodyGroup.rotation.y = 0;
    rig.rightArm.rotation.z = 0;
    rig.leftArm.rotation.z = 0;
    rig.bodyGroup.scale.setScalar(baseScale * (1 + (isUlt ? 0.14 : 0.06) * env));

    switch (heroId) {
      case 'kael': {
        if (isUlt) {
          rig.bodyGroup.position.y += 0.55 * env;
          if (rig.torsoGroup) {
            rig.torsoGroup.rotation.x = -0.32 * env;
            rig.torsoGroup.rotation.y = -0.45 * env;
          }
          rig.leftArm.rotation.x = -2.65 * env;
          rig.rightArm.rotation.x = -2.25 * env;
          if (rig.rightForearm) rig.rightForearm.rotation.x = -1.1 * env;
        } else {
          rig.bodyGroup.position.y -= 0.14 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.y = -0.7 * env;
          rig.leftArm.rotation.x = -1.55 * env;
          rig.rightArm.rotation.x = -1.2 * env;
          rig.rightArm.rotation.z = -0.68 * env;
          if (rig.rightForearm) rig.rightForearm.rotation.x = -1.45 * env;
          if (rig.leftShin) rig.leftShin.rotation.x = 0.45 * env;
          if (rig.rightShin) rig.rightShin.rotation.x = 0.45 * env;
        }
        break;
      }
      case 'bram': {
        if (isUlt) {
          rig.bodyGroup.rotation.y = t * Math.PI * 6;
          rig.bodyGroup.position.y += 0.28 * env;
          rig.rightArm.rotation.x = -1.52 * env;
          rig.leftArm.rotation.x = -1.52 * env;
          rig.rightArm.rotation.z = -0.95 * env;
          rig.leftArm.rotation.z = 0.95 * env;
          rig.bodyGroup.scale.setScalar(baseScale * (1 + 0.2 * env));
        } else {
          rig.bodyGroup.position.y += 0.48 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = (-0.35 + 0.85 * t) * env;
          rig.rightArm.rotation.x = -2.55 * env;
          rig.leftArm.rotation.x = -2.45 * env;
          rig.rightArm.rotation.z = -0.35 * env;
          rig.leftArm.rotation.z = 0.35 * env;
        }
        break;
      }
      case 'lyra': {
        if (isUlt) {
          rig.bodyGroup.position.y += 0.88 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = -0.26 * env;
          rig.rightArm.rotation.x = -2.35 * env;
          rig.leftArm.rotation.x = -2.35 * env;
          rig.rightArm.rotation.z = -0.82 * env;
          rig.leftArm.rotation.z = 0.82 * env;
          if (rig.capeOrTrail) rig.capeOrTrail.rotation.x = 0.85 * env;
        } else {
          rig.bodyGroup.position.y += 0.34 * env;
          rig.bodyGroup.rotation.y = t * Math.PI * 2;
          rig.rightArm.rotation.x = -1.62 * env;
          rig.leftArm.rotation.x = -1.62 * env;
          rig.rightArm.rotation.z = -0.78 * env;
          rig.leftArm.rotation.z = 0.78 * env;
        }
        break;
      }
      case 'nyx': {
        if (isUlt) {
          rig.bodyGroup.rotation.y = t * Math.PI * 4;
          rig.bodyGroup.position.y += 0.22 * env;
          const flick = Math.sin(elapsed * 32);
          rig.rightArm.rotation.x = (-1.6 + flick * 0.55) * env;
          rig.leftArm.rotation.x = (-1.6 - flick * 0.55) * env;
          rig.rightArm.rotation.z = -0.72 * env;
          rig.leftArm.rotation.z = 0.72 * env;
        } else {
          rig.bodyGroup.position.y -= 0.18 * env;
          rig.bodyGroup.rotation.y = t * Math.PI * 2;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = 0.42 * env;
          rig.rightArm.rotation.x = -1.55 * env;
          rig.leftArm.rotation.x = -1.55 * env;
          rig.rightArm.rotation.z = -0.88 * env;
          rig.leftArm.rotation.z = 0.88 * env;
        }
        break;
      }
      case 'thorne': {
        if (isUlt) {
          const jitter = Math.sin(elapsed * 46) * 0.08 * env;
          rig.bodyGroup.position.y += 0.25 * env;
          if (rig.torsoGroup) {
            rig.torsoGroup.rotation.x = -0.22 * env;
            rig.torsoGroup.rotation.y = jitter;
          }
          rig.rightArm.rotation.x = -1.85 * env;
          rig.leftArm.rotation.x = -1.85 * env;
          rig.rightArm.rotation.z = -0.95 * env;
          rig.leftArm.rotation.z = 0.95 * env;
          rig.bodyGroup.scale.setScalar(baseScale * (1 + 0.22 * env));
        } else {
          const stomp = t < 0.5 ? t * 2 : (1 - t) * 2;
          rig.bodyGroup.position.y += 0.44 * stomp;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = (t > 0.48 ? 0.45 : -0.15) * env;
          rig.rightArm.rotation.x = (t > 0.48 ? -1.1 : -2.65) * env;
          rig.leftArm.rotation.x = (t > 0.48 ? -1.1 : -2.65) * env;
        }
        break;
      }
      case 'sylva': {
        if (isUlt) {
          rig.bodyGroup.position.y += 0.76 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = -0.18 * env;
          rig.rightArm.rotation.x = -2.25 * env;
          rig.leftArm.rotation.x = -2.25 * env;
          rig.rightArm.rotation.z = -0.9 * env;
          rig.leftArm.rotation.z = 0.9 * env;
        } else {
          rig.bodyGroup.rotation.y = t * Math.PI * 2;
          rig.bodyGroup.position.y += 0.26 * env;
          rig.rightArm.rotation.x = -2.45 * env;
          rig.leftArm.rotation.x = -1.35 * env;
          rig.leftArm.rotation.z = 0.85 * env;
        }
        break;
      }
      case 'drako': {
        if (isUlt) {
          rig.bodyGroup.position.y += 1.08 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = (-0.28 + 0.72 * t) * env;
          rig.rightArm.rotation.x = -2.65 * env;
          rig.leftArm.rotation.x = -2.25 * env;
          if (rig.leftWing && rig.rightWing) {
            const beat = Math.sin(elapsed * 22) * 0.75;
            rig.leftWing.rotation.y = 1.15 * env + beat;
            rig.rightWing.rotation.y = -1.15 * env - beat;
          }
          if (rig.tail) rig.tail.rotation.y = Math.sin(elapsed * 18) * 0.7;
        } else {
          rig.bodyGroup.position.y += 0.22 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = 0.36 * env;
          rig.rightArm.rotation.x = -1.1 * env;
          rig.leftArm.rotation.x = -1.1 * env;
          rig.rightArm.rotation.z = -0.78 * env;
          rig.leftArm.rotation.z = 0.78 * env;
          if (rig.leftWing && rig.rightWing) {
            rig.leftWing.rotation.y = 1.25 * env;
            rig.rightWing.rotation.y = -1.25 * env;
          }
        }
        break;
      }
      case 'zephyr': {
        if (isUlt) {
          rig.bodyGroup.position.y += 0.96 * env;
          if (rig.torsoGroup) {
            rig.torsoGroup.rotation.x = -0.25 * env;
            rig.torsoGroup.rotation.y = Math.sin(elapsed * 34) * 0.08 * env;
          }
          rig.rightArm.rotation.x = -2.85 * env;
          rig.leftArm.rotation.x = -2.55 * env;
          rig.rightArm.rotation.z = -0.55 * env;
          rig.leftArm.rotation.z = 0.55 * env;
        } else {
          rig.bodyGroup.rotation.y = t * Math.PI * 2;
          rig.bodyGroup.position.y += 0.36 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = 0.34 * env;
          rig.rightArm.rotation.x = -1.45 * env;
          rig.leftArm.rotation.x = -1.45 * env;
          rig.rightArm.rotation.z = -0.9 * env;
          rig.leftArm.rotation.z = 0.9 * env;
        }
        break;
      }
      case 'vespera': {
        if (isUlt) {
          const spread = Math.sin(t * Math.PI * 1.5);
          rig.bodyGroup.position.y += 0.64 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = -0.22 * env;
          rig.rightArm.rotation.x = -1.85 * env;
          rig.leftArm.rotation.x = -1.85 * env;
          rig.rightArm.rotation.z = (-0.95 * spread) * env;
          rig.leftArm.rotation.z = (0.95 * spread) * env;
        } else {
          rig.bodyGroup.position.y += 0.24 * env;
          const sway = Math.sin(t * Math.PI * 2);
          if (rig.torsoGroup) rig.torsoGroup.rotation.y = sway * 0.55;
          rig.rightArm.rotation.x = (-1.65 + sway * 0.45) * env;
          rig.leftArm.rotation.x = (-1.65 - sway * 0.45) * env;
          rig.rightArm.rotation.z = -0.55 * env;
          rig.leftArm.rotation.z = 0.55 * env;
        }
        break;
      }
      case 'valen': {
        if (isUlt) {
          rig.bodyGroup.position.y += 0.84 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = (-0.25 + 0.65 * t) * env;
          rig.rightArm.rotation.x = -2.72 * env;
          rig.leftArm.rotation.x = -2.72 * env;
          rig.rightArm.rotation.z = -0.45 * env;
          rig.leftArm.rotation.z = 0.45 * env;
          if (rig.leftWing && rig.rightWing) {
            rig.leftWing.rotation.y = 1.15 * env;
            rig.rightWing.rotation.y = -1.15 * env;
          }
        } else {
          rig.bodyGroup.position.y += 0.36 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = 0.38 * env;
          rig.rightArm.rotation.x = -2.35 * env;
          rig.leftArm.rotation.x = -2.25 * env;
          rig.rightArm.rotation.z = 0.3 * env;
          rig.leftArm.rotation.z = -0.3 * env;
        }
        break;
      }
      case 'kurogane': {
        if (isUlt) {
          // O Mie de Tăieturi: blistering crouched phantom cyclone slash-storm!
          rig.bodyGroup.rotation.y = t * Math.PI * 6;
          rig.bodyGroup.position.y += 0.16 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = 0.32 * env;
          rig.rightArm.rotation.x = -1.56 * env;
          rig.leftArm.rotation.x = -1.56 * env;
          rig.rightArm.rotation.z = -0.92 * env;
          rig.leftArm.rotation.z = 0.92 * env;
        } else {
          // Vârtej Sakura: low crouched Iaido draw-cut spin
          rig.bodyGroup.position.y -= 0.15 * env;
          rig.bodyGroup.rotation.y = t * Math.PI * 2;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = 0.38 * env;
          rig.rightArm.rotation.x = -1.65 * env;
          rig.rightArm.rotation.z = -0.82 * env;
          rig.leftArm.rotation.x = -1.12 * env;
        }
        break;
      }
      case 'aurelia': {
        if (isUlt) {
          // Judecata Arhanghelului: soaring celestial ascension with massive 4-wing beats
          rig.bodyGroup.position.y += 1.05 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = -0.24 * env;
          rig.rightArm.rotation.x = -2.75 * env;
          rig.leftArm.rotation.x = -2.45 * env;
          rig.rightArm.rotation.z = -0.62 * env;
          rig.leftArm.rotation.z = 0.62 * env;
          if (rig.leftWing && rig.rightWing) {
            const beat = Math.sin(elapsed * 18) * 0.65;
            rig.leftWing.rotation.y = 1.2 * env + beat;
            rig.rightWing.rotation.y = -1.2 * env - beat;
          }
        } else {
          // Binecuvântarea Serafimului: graceful radiant wing spread & staff lift
          rig.bodyGroup.position.y += 0.45 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = -0.14 * env;
          rig.rightArm.rotation.x = -2.25 * env;
          rig.leftArm.rotation.x = -1.85 * env;
          rig.rightArm.rotation.z = -0.75 * env;
          rig.leftArm.rotation.z = 0.75 * env;
          if (rig.leftWing && rig.rightWing) {
            rig.leftWing.rotation.y = 1.25 * env;
            rig.rightWing.rotation.y = -1.25 * env;
          }
        }
        break;
      }
      case 'mordekai': {
        if (isUlt) {
          // Recolta Sufletelor: dark levitation + sweeping 360° abyssal scythe harvest!
          rig.bodyGroup.position.y += 0.58 * env;
          rig.bodyGroup.rotation.y = t * Math.PI * 4;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = 0.2 * env;
          rig.rightArm.rotation.x = -1.62 * env;
          rig.rightArm.rotation.z = -0.95 * env;
          rig.leftArm.rotation.x = -2.1 * env;
          rig.leftArm.rotation.z = 0.68 * env;
        } else {
          // Falia Abisului: menacing forward scythe slam + lifted Soul Lantern
          rig.bodyGroup.position.y += 0.24 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = (-0.2 + 0.68 * t) * env;
          rig.rightArm.rotation.x = -2.42 * env;
          rig.leftArm.rotation.x = -2.15 * env;
          rig.leftArm.rotation.z = 0.55 * env;
        }
        break;
      }
      case 'ignis': {
        if (isUlt) {
          // Cataclismul Forjei: titanic furnace roar + cannon braced skyward + heavy vibration
          const shake = Math.sin(elapsed * 42) * 0.08 * env;
          rig.bodyGroup.position.y += 0.22 * env;
          if (rig.torsoGroup) {
            rig.torsoGroup.rotation.x = -0.28 * env;
            rig.torsoGroup.rotation.y = shake;
          }
          rig.rightArm.rotation.x = -2.65 * env;
          rig.leftArm.rotation.x = -1.92 * env;
          rig.rightArm.rotation.z = -0.52 * env;
          rig.leftArm.rotation.z = 0.72 * env;
          rig.bodyGroup.scale.setScalar(baseScale * (1 + 0.22 * env));
        } else {
          // Baraj de Magmă: heavy recoil cannon sweeping barrage
          if (rig.torsoGroup) {
            rig.torsoGroup.rotation.x = -0.16 * env;
            rig.torsoGroup.rotation.y = Math.sin(t * Math.PI * 2) * 0.58;
          }
          rig.rightArm.rotation.x = -1.56 * env;
          rig.leftArm.rotation.x = -1.18 * env;
          rig.leftArm.rotation.z = 0.36 * env;
        }
        break;
      }
      case 'celestia': {
        if (isUlt) {
          // Supernova Galactică: zero-G celestial ascension with outstretched cosmic arms
          rig.bodyGroup.position.y += 0.95 * env;
          rig.bodyGroup.rotation.y = t * Math.PI * 2;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = -0.22 * env;
          rig.rightArm.rotation.x = -2.35 * env;
          rig.leftArm.rotation.x = -2.35 * env;
          rig.rightArm.rotation.z = -0.95 * env;
          rig.leftArm.rotation.z = 0.95 * env;
        } else {
          // Distorsiune Stelară: graceful orbital scepter flourish
          rig.bodyGroup.position.y += 0.42 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.y = Math.sin(t * Math.PI * 2) * 0.65;
          rig.rightArm.rotation.x = -1.95 * env;
          rig.leftArm.rotation.x = -1.75 * env;
          rig.rightArm.rotation.z = -0.68 * env;
          rig.leftArm.rotation.z = 0.68 * env;
        }
        break;
      }
      case 'anubis': {
        if (isUlt) {
          const open = t < 0.4 ? -0.55 : 0.95;
          rig.bodyGroup.position.y += 0.78 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.x = -0.2 * env;
          rig.rightArm.rotation.x = -1.92 * env;
          rig.leftArm.rotation.x = -1.92 * env;
          rig.rightArm.rotation.z = -open * env;
          rig.leftArm.rotation.z = open * env;
        } else {
          rig.bodyGroup.position.y += 0.22 * env;
          if (rig.torsoGroup) rig.torsoGroup.rotation.y = Math.sin(t * Math.PI * 2) * 0.65;
          rig.rightArm.rotation.x = -1.95 * env;
          rig.leftArm.rotation.x = -1.45 * env;
          rig.leftArm.rotation.z = 0.78 * env;
        }
        break;
      }
    }
  }

  private triggerUniqueBiomeRandomEvent() {
    const biome = this.activeArenaId;
    const roll = Math.floor(Math.random() * 3);
    const aliveHunters = this.hunters.filter((h) => h.alive);
    const maxR = Math.max(8, Math.min(this.arenaRadius - 6, this.stormRadius - 4));
    const biomeRoster = getBiomeRoster(biome);

    const randPos = (minR = 3.5, capR = maxR) => {
      const a = Math.random() * Math.PI * 2;
      const r = minR + Math.random() * Math.max(1.5, capR - minR);
      return { x: Math.cos(a) * r, z: Math.sin(a) * r };
    };

    const spawnAmbushMinions = (count: number, ringColor: number) => {
      const pool = biomeRoster.regularPool;
      for (let i = 0; i < count; i++) {
        const pt = randPos(6, maxR);
        this.spawnMonster(pool[i % pool.length]);
        const added = this.monsters[this.monsters.length - 1];
        if (added) {
          added.x = pt.x;
          added.z = pt.z;
          const gy = getArenaGroundHeight(biome, pt.x, pt.z);
          added.rig.root.position.set(pt.x, gy, pt.z);
          this.spawnShockRing(pt.x, pt.z, 2.5, ringColor);
          this.spawnParticles(pt.x, gy + 0.9, pt.z, ringColor, 10, 4, 2.8);
        }
      }
    };

    switch (biome) {
      case 'sanctuary': {
        if (roll === 0) {
          this.activeEventBanner = 'BINECUVÂNTARE REGALĂ — VINDECARE ȘI SCUT ÎN ARENĂ!';
          this.activeEventBannerTimer = 3.4;
          for (const h of aliveHunters) {
            h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.28);
            h.shield = Math.min(h.maxShield, h.shield + Math.max(35, h.maxShield * 0.45));
            h.sanctuaryBuffTimer = Math.max(h.sanctuaryBuffTimer, 6.0);
            this.spawnShockRing(h.x, h.z, 3.6, 0x34d399);
            this.spawnParticles(h.x, getArenaGroundHeight(biome, h.x, h.z) + 1.1, h.z, 0xfef08a, 14, -2.2, 2.6);
          }
          for (let i = 0; i < 3; i++) {
            const pt = randPos(2.5, Math.min(10, maxR));
            this.spawnPickup('heal', pt.x, pt.z, 36);
          }
          this.triggerFlashLight(0, 0, 0x34d399, 5.5);
          soundSynth.playLevelUp();
        } else if (roll === 1) {
          this.activeEventBanner = 'PLOAIE DE COMORI REGALE — CUFĂR ȘI MONEDE!';
          this.activeEventBannerTimer = 3.4;
          this.spawnChest();
          for (let i = 0; i < 6; i++) {
            const pt = randPos(3, maxR);
            this.spawnPickup(i % 2 === 0 ? 'gold' : 'xp', pt.x, pt.z, i % 2 === 0 ? 18 : 28);
            this.spawnShockRing(pt.x, pt.z, 1.9, 0xfbbf24);
          }
          this.triggerFlashLight(0, 0, 0xfbbf24, 5.2);
          soundSynth.playLevelUp();
        } else {
          this.activeEventBanner = 'AMBUSCADĂ A STRĂJERILOR — MINIONI ELITĂ!';
          this.activeEventBannerTimer = 3.2;
          spawnAmbushMinions(3, 0x22c55e);
          soundSynth.playTelegraphWarn();
        }
        break;
      }
      case 'volcano': {
        if (roll === 0) {
          this.activeEventBanner = 'ERUPȚIE VULCANICĂ — PLOAIE DE METEORIȚI!';
          this.activeEventBannerTimer = 3.4;
          for (let i = 0; i < 4; i++) {
            const base = i < aliveHunters.length ? aliveHunters[i] : randPos(3, maxR);
            const tx = base.x + (Math.random() - 0.5) * 4.2;
            const tz = base.z + (Math.random() - 0.5) * 4.2;
            this.spawnTelegraph(tx, tz, 3.2, 1.45, 'geyser', 34);
          }
          this.triggerFlashLight(0, 0, 0xf97316, 6.2);
          soundSynth.playTelegraphWarn();
        } else if (roll === 1) {
          this.activeEventBanner = 'RÂU DE MAGMĂ — ZONE DE LAVĂ INCANDESCENTĂ!';
          this.activeEventBannerTimer = 3.4;
          for (let i = 0; i < 2; i++) {
            const pt = randPos(3.5, maxR * 0.8);
            this.spawnHazardZone('env_volcano', 'lava', pt.x, pt.z, 4.2, 7.5, 22);
            this.spawnShockRing(pt.x, pt.z, 4.6, 0xea580c);
            this.spawnParticles(pt.x, getArenaGroundHeight(biome, pt.x, pt.z) + 0.6, pt.z, 0xfbbf24, 16, 6, 4.2);
          }
          soundSynth.playTelegraphWarn();
        } else {
          this.activeEventBanner = 'FORJA DEMONILOR — FURIE DE FOC (+DAUNE)!';
          this.activeEventBannerTimer = 3.4;
          for (const h of aliveHunters) {
            h.berserkBuffTimer = Math.max(h.berserkBuffTimer, 6.5);
            this.spawnShockRing(h.x, h.z, 3.4, 0xef4444);
          }
          spawnAmbushMinions(2, 0xf97316);
          this.triggerFlashLight(0, 0, 0xef4444, 5.8);
          soundSynth.playLevelUp();
        }
        break;
      }
      case 'frost': {
        if (roll === 0) {
          this.activeEventBanner = 'VISCOL ARCTIC — FURTUNĂ DE GHEAȚĂ!';
          this.activeEventBannerTimer = 3.4;
          for (let i = 0; i < 2; i++) {
            const pt = randPos(3.5, maxR * 0.85);
            this.spawnHazardZone('env_frost', 'blizzard', pt.x, pt.z, 4.4, 7.2, 18);
          }
          for (let i = 0; i < 3; i++) {
            const pt = i === 0 && aliveHunters[0] ? aliveHunters[0] : randPos(3, maxR);
            this.spawnTelegraph(pt.x + (Math.random() - 0.5) * 3.5, pt.z + (Math.random() - 0.5) * 3.5, 3.0, 1.4, 'frost', 26);
          }
          this.triggerFlashLight(0, 0, 0x38bdf8, 5.8);
          soundSynth.playTelegraphWarn();
        } else if (roll === 1) {
          this.activeEventBanner = 'CRISTALE POLARE — CUFĂR ÎNGHEȚAT ȘI XP!';
          this.activeEventBannerTimer = 3.4;
          this.spawnChest();
          for (let i = 0; i < 5; i++) {
            const pt = randPos(3, maxR);
            this.spawnPickup('xp', pt.x, pt.z, 34);
            this.spawnShockRing(pt.x, pt.z, 2.2, 0x67e8f9);
          }
          soundSynth.playLevelUp();
        } else {
          this.activeEventBanner = 'HAITA GHEȚURILOR — ATAC DE MINIONI GLACIARI!';
          this.activeEventBannerTimer = 3.2;
          spawnAmbushMinions(3, 0x38bdf8);
          soundSynth.playTelegraphWarn();
        }
        break;
      }
      case 'desert': {
        if (roll === 0) {
          this.activeEventBanner = 'MIRAJUL FARAONULUI — PLOAIE DE AUR (+2X COMORI)!';
          this.activeEventBannerTimer = 3.5;
          this.spawnChest();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const r = 5.5 + (i % 2) * 4.0;
            const gx = Math.cos(a) * Math.min(r, maxR);
            const gz = Math.sin(a) * Math.min(r, maxR);
            this.spawnPickup('gold', gx, gz, 24);
            this.spawnParticles(gx, getArenaGroundHeight(biome, gx, gz) + 0.8, gz, 0xfde047, 6, -1.8, 2.0);
          }
          this.triggerFlashLight(0, 0, 0xfbbf24, 5.6);
          soundSynth.playLevelUp();
        } else if (roll === 1) {
          this.activeEventBanner = 'FURTUNĂ DE NISIP — VÂRTEJURI DEȘERTICE!';
          this.activeEventBannerTimer = 3.4;
          for (let i = 0; i < 2; i++) {
            const pt = randPos(4, maxR * 0.85);
            this.spawnHazardZone('env_desert', 'sandstorm', pt.x, pt.z, 4.5, 7.5, 19);
          }
          for (let i = 0; i < 3; i++) {
            const pt = randPos(3, maxR);
            this.spawnTelegraph(pt.x, pt.z, 3.1, 1.35, 'sand', 28);
          }
          soundSynth.playTelegraphWarn();
        } else {
          this.activeEventBanner = 'TREZIREA SCARABEILOR — ROIRE DIN DUNE!';
          this.activeEventBannerTimer = 3.2;
          spawnAmbushMinions(3, 0xf59e0b);
          soundSynth.playTelegraphWarn();
        }
        break;
      }
      case 'swamp': {
        if (roll === 0) {
          this.activeEventBanner = 'EXPLOZIE DE SPORI — NORI TOXICI!';
          this.activeEventBannerTimer = 3.4;
          for (let i = 0; i < 2; i++) {
            const pt = randPos(3.5, maxR * 0.85);
            this.spawnHazardZone('env_swamp', 'venom', pt.x, pt.z, 4.2, 7.5, 20);
          }
          for (let i = 0; i < 3; i++) {
            const pt = i === 0 && aliveHunters[0] ? aliveHunters[0] : randPos(3, maxR);
            this.spawnTelegraph(pt.x + (Math.random() - 0.5) * 4, pt.z + (Math.random() - 0.5) * 4, 3.1, 1.4, 'spore', 26);
          }
          this.triggerFlashLight(0, 0, 0x10b981, 5.2);
          soundSynth.playTelegraphWarn();
        } else if (roll === 1) {
          this.activeEventBanner = 'ELIXIRUL MLAȘTINII — SFERE DE REGENERARE!';
          this.activeEventBannerTimer = 3.4;
          for (let i = 0; i < 5; i++) {
            const pt = randPos(3, maxR);
            this.spawnPickup('heal', pt.x, pt.z, 42);
            this.spawnShockRing(pt.x, pt.z, 2.0, 0x34d399);
          }
          for (let i = 0; i < 3; i++) {
            const pt = randPos(3, maxR);
            this.spawnPickup('xp', pt.x, pt.z, 30);
          }
          soundSynth.playLevelUp();
        } else {
          this.activeEventBanner = 'INVAZIE VENINOASĂ — CREATURI ALE MLAȘTINII!';
          this.activeEventBannerTimer = 3.2;
          spawnAmbushMinions(3, 0x84cc16);
          soundSynth.playTelegraphWarn();
        }
        break;
      }
      case 'crypt': {
        if (roll === 0) {
          this.activeEventBanner = 'BLESTEMUL CRIPTEI — SIGILII NECROMANTICE!';
          this.activeEventBannerTimer = 3.4;
          for (let i = 0; i < 4; i++) {
            const base = i < aliveHunters.length ? aliveHunters[i] : randPos(3, maxR);
            const tx = base.x + (Math.random() - 0.5) * 4.5;
            const tz = base.z + (Math.random() - 0.5) * 4.5;
            this.spawnTelegraph(tx, tz, 3.1, 1.45, 'curse', 32);
            const gy = getArenaGroundHeight(biome, tx, tz);
            this.spawnLightningBolt(tx, gy + 11, tz, tx, gy + 0.2, tz, 0xc084fc);
          }
          this.triggerFlashLight(0, 0, 0xa855f7, 6.0);
          soundSynth.playTelegraphWarn();
        } else if (roll === 1) {
          this.activeEventBanner = 'LEGIUNEA UMBRITEI — ÎNVIERE DE SCHELEȚI!';
          this.activeEventBannerTimer = 3.2;
          spawnAmbushMinions(4, 0xa855f7);
          soundSynth.playTelegraphWarn();
        } else {
          this.activeEventBanner = 'RELICVĂ INTERZISĂ — CUFĂR ȘI XP ARCAN!';
          this.activeEventBannerTimer = 3.4;
          this.spawnChest();
          for (let i = 0; i < 6; i++) {
            const pt = randPos(3, maxR);
            this.spawnPickup('xp', pt.x, pt.z, 36);
            this.spawnShockRing(pt.x, pt.z, 2.0, 0xc084fc);
          }
          for (const h of aliveHunters) {
            h.phantomBuffTimer = Math.max(h.phantomBuffTimer, 5.5);
          }
          soundSynth.playLevelUp();
        }
        break;
      }
      case 'olympus': {
        if (roll === 0) {
          this.activeEventBanner = 'MÂNIA LUI ZEUS — FULGERE DIN CER!';
          this.activeEventBannerTimer = 3.4;
          for (let i = 0; i < 4; i++) {
            const base = i < aliveHunters.length ? aliveHunters[i] : randPos(3, maxR);
            const tx = base.x + (Math.random() - 0.5) * 4.0;
            const tz = base.z + (Math.random() - 0.5) * 4.0;
            this.spawnTelegraph(tx, tz, 3.2, 1.3, 'lightning', 36);
            const gy = getArenaGroundHeight(biome, tx, tz);
            this.spawnLightningBolt(tx, gy + 13, tz, tx, gy + 0.3, tz, 0xfef08a);
          }
          this.triggerFlashLight(0, 0, 0xfef08a, 7.0);
          soundSynth.playTelegraphWarn();
        } else if (roll === 1) {
          this.activeEventBanner = 'HARUL OLIMPULUI — SUPRAÎNCĂRCARE DIVINĂ!';
          this.activeEventBannerTimer = 3.5;
          for (const h of aliveHunters) {
            h.zeusOverchargeTimer = Math.max(h.zeusOverchargeTimer, 6.5);
            h.shield = Math.min(h.maxShield, h.shield + Math.max(40, h.maxShield * 0.5));
            const gy = getArenaGroundHeight(biome, h.x, h.z);
            this.spawnShockRing(h.x, h.z, 3.8, 0xfde047);
            this.spawnLightningBolt(h.x, gy + 10, h.z, h.x, gy + 1.2, h.z, 0x93c5fd);
          }
          this.triggerFlashLight(0, 0, 0xfde047, 6.2);
          soundSynth.playLevelUp();
        } else {
          this.activeEventBanner = 'PROBA ZEILOR — CUFĂR OLIMPIAN ȘI PAZNICI!';
          this.activeEventBannerTimer = 3.4;
          this.spawnChest();
          spawnAmbushMinions(2, 0xfde047);
          soundSynth.playLevelUp();
        }
        break;
      }
    }
  }

  private setStealthVisual(h: HunterEntity, stealthed: boolean) {
    for (const mesh of h.rig.flashMeshes) {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat) continue;
      if (mat.userData.origTransparent === undefined) {
        mat.userData.origTransparent = mat.transparent;
        mat.userData.origOpacity = mat.opacity;
      }
      mat.transparent = stealthed ? true : Boolean(mat.userData.origTransparent);
      mat.opacity = stealthed
        ? h.isPlayer
          ? 0.45
          : 0.16
        : (mat.userData.origOpacity as number);
      mat.needsUpdate = true;
    }
    h.rig.auraGroup.visible = !stealthed;
  }

  private describeTarget(target: {
    kind: 'hunter' | 'monster' | 'lane_minion' | 'structure' | 'chest' | 'prop';
    id?: string;
  }): { name: string; hpRatio: number } | null {
    if (target.kind === 'hunter' && target.id) {
      const rival = this.hunters.find((h) => h.id === target.id && h.alive);
      if (!rival) return null;
      return {
        name: `Campion ${rival.name} (Lv.${rival.level})`,
        hpRatio: Math.max(0, rival.hp / Math.max(1, rival.maxHp)),
      };
    }
    if (target.kind === 'lane_minion' && target.id) {
      const lm = this.laneMinions.find((m) => m.id === target.id && m.alive);
      if (!lm) return null;
      const label =
        lm.kind === 'cannon'
          ? 'Super Minion de Asediu'
          : lm.kind === 'caster'
            ? 'Minion Mag'
            : 'Minion Luptător';
      return {
        name: label,
        hpRatio: Math.max(0, lm.hp / Math.max(1, lm.maxHp)),
      };
    }
    if (target.kind === 'structure' && target.id) {
      const st = this.mobaStructures.find((s) => s.id === target.id && s.alive);
      if (!st) return null;
      return {
        name: st.label,
        hpRatio: Math.max(0, st.hp / Math.max(1, st.maxHp)),
      };
    }
    if (target.kind === 'monster' && target.id) {
      const mon = this.monsters.find((m) => m.id === target.id && m.alive);
      if (!mon) return null;
      return {
        name: this.getMonsterDisplayName(mon.type),
        hpRatio: Math.max(0, mon.hp / Math.max(1, mon.maxHp)),
      };
    }
    if (target.kind === 'chest') {
      return { name: 'Cufăr cu Comoară', hpRatio: 1 };
    }
    if (target.kind === 'prop' && target.id) {
      const prop = this.destructibles.find((p) => p.id === target.id);
      if (!prop) return null;
      const label =
        prop.kind === 'pillar'
          ? 'Pilon Antic'
          : prop.kind === 'rock'
            ? 'Stâncă'
            : 'Decor Arenă';
      return {
        name: label,
        hpRatio: Math.max(0, prop.hp / Math.max(1, prop.maxHp)),
      };
    }
    return null;
  }

  private resolveMonolithCollision(h: HunterEntity) {
    for (const m of this.monoliths) {
      const dx = h.x - m.position.x;
      const dz = h.z - m.position.z;
      const dist = Math.hypot(dx, dz);
      const minD = 1.68;
      if (dist < minD && dist > 0.001) {
        h.x = m.position.x + (dx / dist) * minD;
        h.z = m.position.z + (dz / dist) * minD;
      }
    }
  }

  private setFlash(meshes: THREE.Mesh[], on: boolean) {
    for (const m of meshes) {
      const mat = m.material as THREE.MeshStandardMaterial;
      if (!mat || !('emissive' in mat) || !mat.emissive) continue;
      if (on) {
        if (mat.userData.origEmissive === undefined) {
          mat.userData.origEmissive = mat.emissive.getHex();
          mat.userData.origIntensity = mat.emissiveIntensity;
        }
        mat.emissive.setHex(0xffffff);
        mat.emissiveIntensity = 0.85;
      } else if (mat.userData.origEmissive !== undefined) {
        mat.emissive.setHex(mat.userData.origEmissive);
        mat.emissiveIntensity = mat.userData.origIntensity;
      }
    }
  }

  private lerpAngle(a: number, b: number, t: number): number {
    const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }

  private disposeObjectTree(obj: THREE.Object3D) {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    obj.traverse((child) => {
      const renderable = child as THREE.Mesh | THREE.Line;
      if (renderable.geometry && !this.sharedGeosSet.has(renderable.geometry)) {
        geos.add(renderable.geometry);
      }
      if (renderable.material) {
        const list = Array.isArray(renderable.material)
          ? renderable.material
          : [renderable.material];
        for (const m of list) {
          if (!this.sharedMatsSet.has(m)) {
            mats.add(m);
          }
        }
      }
    });
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
  }

  private spawnMobaStructures() {
    for (const def of this.mobaLayout.structures) {
      const visual = buildMobaStructureModel(
        def.kind,
        def.team,
        this.activeArenaId,
        this.stoneSet,
        this.armorTex,
        this.shadowTex,
      );
      const gy = getArenaGroundHeight(this.activeArenaId, def.x, def.z);
      visual.root.position.set(def.x, gy, def.z);
      this.scene.add(visual.root);

      let beamLine: THREE.Line | null = null;
      let beamPosAttr: THREE.BufferAttribute | null = null;
      if (def.kind === 'turret') {
        const pts = new Float32Array(6);
        const geo = new THREE.BufferGeometry();
        beamPosAttr = new THREE.BufferAttribute(pts, 3);
        geo.setAttribute('position', beamPosAttr);
        const mat = new THREE.LineBasicMaterial({
          color: def.team === 'blue' ? 0x38bdf8 : 0xf43f5e,
          transparent: true,
          opacity: 0.85,
        });
        beamLine = new THREE.Line(geo, mat);
        beamLine.visible = false;
        this.scene.add(beamLine);
      }

      this.mobaStructures.push({
        id: def.id,
        kind: def.kind,
        team: def.team,
        lane: def.lane,
        label: def.label,
        x: def.x,
        z: def.z,
        radius: def.radius,
        hp: def.maxHp,
        maxHp: def.maxHp,
        alive: true,
        respawnTimer: 0,
        attackCooldown: 0.4,
        flashTimer: 0,
        visual,
        beamLine,
        beamPosAttr,
        lockedTargetId: null,
      });
    }
  }

  private spawnMobaMinionWave() {
    this.mobaWaveNumber += 1;
    const teams: MobaTeam[] = ['blue', 'red'];
    const lanes: MobaLane[] = ['top', 'mid', 'bot'];

    for (const team of teams) {
      const ownNexus = this.mobaStructures.find((s) => s.kind === 'nexus' && s.team === team);
      if (!ownNexus || !ownNexus.alive) continue;

      const aliveTeamMinions = this.laneMinions.filter((m) => m.alive && m.team === team).length;
      if (aliveTeamMinions >= 18) continue;

      const enemyInhibDown = !this.mobaStructures.some(
        (s) => s.alive && s.kind === 'inhibitor' && s.team !== 'neutral' && s.team !== team,
      );
      const base = team === 'blue' ? this.mobaLayout.blueBase : this.mobaLayout.redBase;

      for (const lane of lanes) {
        const kinds: LaneMinionKind[] = ['melee', 'caster'];
        if (enemyInhibDown || this.mobaWaveNumber % 2 === 0) {
          kinds.push('cannon');
        }
        const lanePts = team === 'blue' ? this.mobaLayout.lanes[lane] : [...this.mobaLayout.lanes[lane]].reverse();
        const firstWp = lanePts[1] ?? lanePts[0];
        const dirA = Math.atan2(firstWp.x - base.x, firstWp.z - base.z);

        for (let idx = 0; idx < kinds.length; idx++) {
          const kind = kinds[idx];
          const spread = (idx - (kinds.length - 1) / 2) * 1.35;
          const sx = base.x + Math.sin(dirA) * (3.1 + idx * 0.7) + Math.cos(dirA) * spread;
          const sz = base.z + Math.cos(dirA) * (3.1 + idx * 0.7) - Math.sin(dirA) * spread;
          const rig = buildLaneMinionModel(team, kind, this.armorTex, this.shadowTex);
          const gy = getArenaGroundHeight(this.activeArenaId, sx, sz);
          rig.root.position.set(sx, gy, sz);
          rig.root.rotation.y = dirA;
          this.scene.add(rig.root);

          const scaleWave = 1 + Math.min(1.4, this.mobaWaveNumber * 0.06);
          const isCannon = kind === 'cannon';
          const isCaster = kind === 'caster';
          const maxHp = Math.round((isCannon ? 340 : isCaster ? 125 : 185) * scaleWave);
          const damage = Math.round((isCannon ? 30 : isCaster ? 18 : 14) * scaleWave);

          this.laneMinions.push({
            id: `lm_${++this.mobaMinionIdSeq}`,
            team,
            lane,
            kind,
            rig,
            x: sx,
            z: sz,
            facing: dirA,
            radius: isCannon ? 0.85 : 0.56,
            hp: maxHp,
            maxHp,
            damage,
            speed: isCannon ? 3.5 : 4.2,
            attackRange: isCannon ? 5.6 : isCaster ? 5.2 : 1.75,
            attackCooldown: 0.4 + Math.random() * 0.3,
            walkPhase: Math.random() * Math.PI * 2,
            swingTimer: 0,
            flashTimer: 0,
            waypointIndex: 1,
            alive: true,
          });
        }
      }
    }
  }

  private updateMobaStructures(dt: number, elapsed: number) {
    for (const st of this.mobaStructures) {
      if (!st.alive) {
        if (st.beamLine) st.beamLine.visible = false;
        // Neutral Jungle Power Crystals respawn every 28s!
        if (st.kind === 'power_crystal') {
          st.respawnTimer -= dt;
          if (st.respawnTimer <= 0) {
            st.alive = true;
            st.hp = st.maxHp;
            st.visual.root.visible = true;
            this.spawnShockRing(st.x, st.z, 3.2, 0x22d3ee);
            this.spawnParticles(st.x, getArenaGroundHeight(this.activeArenaId, st.x, st.z) + 1.2, st.z, 0x22d3ee, 14);
          }
        }
        continue;
      }

      // Spin glowing crystal cores & orbiting gimbal rings
      const gy = getArenaGroundHeight(this.activeArenaId, st.x, st.z);
      st.visual.crystalCore.rotation.y = elapsed * (st.kind === 'nexus' ? 0.95 : 1.35);
      st.visual.crystalCore.position.y =
        st.visual.beamOriginY + Math.sin(elapsed * 2.6 + st.x) * 0.14;
      if (st.visual.orbitRing) {
        st.visual.orbitRing.rotation.z = elapsed * 1.2;
      }
      if (st.visual.secondaryRing) {
        st.visual.secondaryRing.rotation.x = -elapsed * 0.9;
        st.visual.secondaryRing.rotation.z = elapsed * 0.7;
      }

      if (st.flashTimer > 0) {
        st.flashTimer -= dt;
        if (st.flashTimer <= 0) this.setFlash(st.visual.flashMeshes, false);
      }

      // Authentic LoL Turret Targeting & Firing (Enemy Lane Minions first -> Enemy Champions!)
      if (st.kind === 'turret' && st.team !== 'neutral') {
        const range = 9.2;
        let targetKind: 'lane_minion' | 'hunter' | null = null;
        let targetId: string | null = null;
        let tx = 0;
        let tz = 0;
        let ty = 1.0;

        // Priority 1: Enemy Lane Minions inside turret range
        let bestDist = range;
        for (const lm of this.laneMinions) {
          if (!lm.alive || lm.team === st.team) continue;
          const d = Math.hypot(lm.x - st.x, lm.z - st.z);
          if (d < bestDist) {
            bestDist = d;
            targetKind = 'lane_minion';
            targetId = lm.id;
            tx = lm.x;
            tz = lm.z;
            ty = getArenaGroundHeight(this.activeArenaId, lm.x, lm.z) + 0.9;
          }
        }

        // Priority 2: Enemy Champions if no enemy minions are tanking turret
        if (!targetId) {
          bestDist = range;
          for (const h of this.hunters) {
            if (!h.alive || h.team === st.team) continue;
            const d = Math.hypot(h.x - st.x, h.z - st.z);
            if (d < bestDist) {
              bestDist = d;
              targetKind = 'hunter';
              targetId = h.id;
              tx = h.x;
              tz = h.z;
              ty = getArenaGroundHeight(this.activeArenaId, h.x, h.z) + 1.25;
            }
          }
        }

        if (targetId && targetKind) {
          st.lockedTargetId = targetId;
          if (st.beamLine && st.beamPosAttr) {
            st.beamPosAttr.setXYZ(0, st.x, gy + st.visual.beamOriginY, st.z);
            st.beamPosAttr.setXYZ(1, tx, ty, tz);
            st.beamPosAttr.needsUpdate = true;
            st.beamLine.visible = true;
          }
          st.attackCooldown -= dt;
          if (st.attackCooldown <= 0) {
            st.attackCooldown = 1.25;
            const shotColor = st.team === 'blue' ? 0x38bdf8 : 0xf43f5e;
            const dmg = targetKind === 'hunter' ? 74 : 52;
            this.spawnMobaShot(
              st.team,
              st.x,
              gy + st.visual.beamOriginY,
              st.z,
              targetKind,
              targetId,
              dmg,
              19.5,
              shotColor,
              0.28,
            );
            this.spawnParticles(st.x, gy + st.visual.beamOriginY, st.z, shotColor, 5, 0, 1.5);
          }
        } else {
          st.lockedTargetId = null;
          if (st.beamLine) st.beamLine.visible = false;
        }
      }
    }
  }

  private updateLaneMinions(dt: number, elapsed: number) {
    for (let i = this.laneMinions.length - 1; i >= 0; i--) {
      const m = this.laneMinions[i];
      if (!m.alive) {
        this.scene.remove(m.rig.root);
        this.disposeObjectTree(m.rig.root);
        this.laneMinions.splice(i, 1);
        continue;
      }

      if (m.flashTimer > 0) {
        m.flashTimer -= dt;
        if (m.flashTimer <= 0) this.setFlash(m.rig.flashMeshes, false);
      }
      if (m.attackCooldown > 0) m.attackCooldown -= dt;
      if (m.swingTimer > 0) m.swingTimer -= dt;

      // Acquire nearest opposing target within aggro radius (7.5m): Minions -> Structures -> Champions
      let targetKind: 'lane_minion' | 'structure' | 'hunter' | null = null;
      let targetId: string | null = null;
      let tx = 0;
      let tz = 0;
      let targetRadius = 0.6;
      let bestDist = 7.6;

      for (const other of this.laneMinions) {
        if (!other.alive || other.team === m.team) continue;
        const d = Math.hypot(other.x - m.x, other.z - m.z);
        if (d < bestDist) {
          bestDist = d;
          targetKind = 'lane_minion';
          targetId = other.id;
          tx = other.x;
          tz = other.z;
          targetRadius = other.radius;
        }
      }

      for (const st of this.mobaStructures) {
        if (!st.alive || st.team === 'neutral' || st.team === m.team) continue;
        const d = Math.hypot(st.x - m.x, st.z - m.z) - st.radius * 0.5;
        if (d < bestDist) {
          bestDist = d;
          targetKind = 'structure';
          targetId = st.id;
          tx = st.x;
          tz = st.z;
          targetRadius = st.radius;
        }
      }

      for (const h of this.hunters) {
        if (!h.alive || h.team === m.team || h.inStealthBush) continue;
        const d = Math.hypot(h.x - m.x, h.z - m.z);
        if (d < bestDist) {
          bestDist = d;
          targetKind = 'hunter';
          targetId = h.id;
          tx = h.x;
          tz = h.z;
          targetRadius = 0.75;
        }
      }

      let moving = false;
      if (targetKind && targetId) {
        const dist = Math.hypot(tx - m.x, tz - m.z);
        const angle = Math.atan2(tx - m.x, tz - m.z);
        m.facing = this.lerpAngle(m.facing, angle, Math.min(1, dt * 12));

        if (dist <= m.attackRange + targetRadius) {
          // Attack!
          if (m.attackCooldown <= 0) {
            m.attackCooldown = m.kind === 'cannon' ? 1.35 : m.kind === 'caster' ? 1.25 : 1.05;
            m.swingTimer = 0.25;
            const gy = getArenaGroundHeight(this.activeArenaId, m.x, m.z);
            if (m.kind === 'caster' || m.kind === 'cannon') {
              const col = m.team === 'blue' ? 0x60a5fa : 0xf87171;
              this.spawnMobaShot(
                m.team,
                m.x,
                gy + (m.kind === 'cannon' ? 0.95 : 1.05),
                m.z,
                targetKind,
                targetId,
                m.damage,
                14.5,
                col,
                m.kind === 'cannon' ? 0.2 : 0.13,
              );
            } else {
              // Direct melee strike
              if (targetKind === 'lane_minion') {
                const foe = this.laneMinions.find((o) => o.id === targetId && o.alive);
                if (foe) this.damageLaneMinion(foe, m.damage, null, false);
              } else if (targetKind === 'structure') {
                const st = this.mobaStructures.find((o) => o.id === targetId && o.alive);
                if (st) this.damageMobaStructure(st, m.damage, null, false);
              } else if (targetKind === 'hunter') {
                const h = this.hunters.find((o) => o.id === targetId && o.alive);
                if (h) this.damageHunter(h, m.damage, null, false);
              }
            }
          }
        } else {
          m.x += Math.sin(angle) * m.speed * dt;
          m.z += Math.cos(angle) * m.speed * dt;
          moving = true;
        }
      } else {
        // March along lane waypoints toward Enemy Nexus
        const rawPts = this.mobaLayout.lanes[m.lane];
        const pts = m.team === 'blue' ? rawPts : [...rawPts].reverse();
        const wpIdx = Math.min(pts.length - 1, m.waypointIndex);
        const wp = pts[wpIdx];
        const dWp = Math.hypot(wp.x - m.x, wp.z - m.z);
        if (dWp < 2.4 && m.waypointIndex < pts.length - 1) {
          m.waypointIndex += 1;
        }
        const angle = Math.atan2(wp.x - m.x, wp.z - m.z);
        m.facing = this.lerpAngle(m.facing, angle, Math.min(1, dt * 10));
        m.x += Math.sin(angle) * m.speed * dt;
        m.z += Math.cos(angle) * m.speed * dt;
        moving = true;
      }

      // Soft separation between nearby minions so waves form organic formations
      for (let j = i - 1; j >= 0; j--) {
        const o = this.laneMinions[j];
        if (!o.alive) continue;
        const dx = m.x - o.x;
        const dz = m.z - o.z;
        const dist = Math.hypot(dx, dz);
        const minD = m.radius + o.radius;
        if (dist < minD && dist > 0.001) {
          const push = (minD - dist) * 0.35;
          m.x += (dx / dist) * push;
          m.z += (dz / dist) * push;
        }
      }

      const gy = getArenaGroundHeight(this.activeArenaId, m.x, m.z);
      m.rig.root.position.set(m.x, gy, m.z);
      m.rig.root.rotation.y = m.facing;

      if (moving) {
        m.walkPhase += dt * m.speed * 2.4;
        const s = Math.sin(m.walkPhase);
        m.rig.leftLeg.rotation.x = s * 0.7;
        m.rig.rightLeg.rotation.x = -s * 0.7;
        m.rig.body.position.y = Math.abs(s) * 0.08;
      } else {
        m.rig.leftLeg.rotation.x = 0;
        m.rig.rightLeg.rotation.x = 0;
        m.rig.body.position.y = Math.sin(elapsed * 4 + i) * 0.03;
      }
      if (m.swingTimer > 0) {
        const p = Math.sin((m.swingTimer / 0.25) * Math.PI);
        m.rig.rightArm.rotation.x = -1.5 * p;
      } else {
        m.rig.rightArm.rotation.x = moving ? -Math.sin(m.walkPhase) * 0.45 : -0.15;
      }
    }
  }

  private spawnMobaShot(
    team: MobaTeam,
    x: number,
    y: number,
    z: number,
    targetKind: 'hunter' | 'lane_minion' | 'structure',
    targetId: string,
    damage: number,
    speed: number,
    color: number,
    radius: number,
  ) {
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const mesh = new THREE.Mesh(this.orbGeo, mat);
    mesh.scale.setScalar(radius * 3.8);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.mobaShots.push({
      mesh,
      team,
      x,
      y,
      z,
      targetKind,
      targetId,
      damage,
      speed,
      color,
      life: 2.2,
    });
  }

  private updateMobaShots(dt: number) {
    for (let i = this.mobaShots.length - 1; i >= 0; i--) {
      const s = this.mobaShots[i];
      s.life -= dt;
      let tx = s.x;
      let ty = s.y;
      let tz = s.z;
      let valid = false;

      if (s.targetKind === 'hunter') {
        const h = this.hunters.find((o) => o.id === s.targetId && o.alive);
        if (h) {
          tx = h.x;
          tz = h.z;
          ty = getArenaGroundHeight(this.activeArenaId, h.x, h.z) + 1.1;
          valid = true;
        }
      } else if (s.targetKind === 'lane_minion') {
        const lm = this.laneMinions.find((o) => o.id === s.targetId && o.alive);
        if (lm) {
          tx = lm.x;
          tz = lm.z;
          ty = getArenaGroundHeight(this.activeArenaId, lm.x, lm.z) + 0.85;
          valid = true;
        }
      } else if (s.targetKind === 'structure') {
        const st = this.mobaStructures.find((o) => o.id === s.targetId && o.alive);
        if (st) {
          tx = st.x;
          tz = st.z;
          ty = getArenaGroundHeight(this.activeArenaId, st.x, st.z) + 1.4;
          valid = true;
        }
      }

      if (!valid || s.life <= 0) {
        this.scene.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        this.mobaShots.splice(i, 1);
        continue;
      }

      const dx = tx - s.x;
      const dy = ty - s.y;
      const dz = tz - s.z;
      const dist = Math.hypot(dx, dy, dz);
      const step = s.speed * dt;
      if (dist <= step + 0.55) {
        if (s.targetKind === 'hunter') {
          const h = this.hunters.find((o) => o.id === s.targetId && o.alive);
          if (h) this.damageHunter(h, s.damage, null, false);
        } else if (s.targetKind === 'lane_minion') {
          const lm = this.laneMinions.find((o) => o.id === s.targetId && o.alive);
          if (lm) this.damageLaneMinion(lm, s.damage, null, false);
        } else if (s.targetKind === 'structure') {
          const st = this.mobaStructures.find((o) => o.id === s.targetId && o.alive);
          if (st) this.damageMobaStructure(st, s.damage, null, false);
        }
        this.spawnParticles(tx, ty, tz, s.color, 5, 0, 1.8);
        this.scene.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        this.mobaShots.splice(i, 1);
      } else {
        s.x += (dx / dist) * step;
        s.y += (dy / dist) * step;
        s.z += (dz / dist) * step;
        s.mesh.position.set(s.x, s.y, s.z);
      }
    }
  }

  private damageLaneMinion(
    min: LaneMinionEntity,
    amount: number,
    attacker: HunterEntity | null,
    isCrit: boolean,
  ) {
    if (!min.alive) return;
    min.hp -= amount;
    min.flashTimer = 0.08;
    this.setFlash(min.rig.flashMeshes, true);

    if (attacker?.isPlayer && this.settings.showDamageNumbers) {
      const my = getArenaGroundHeight(this.activeArenaId, min.x, min.z);
      this.addFloatingText(
        min.x,
        my + 1.8,
        min.z,
        isCrit ? `-${Math.round(amount)}!` : `-${Math.round(amount)}`,
        isCrit ? '#fbbf24' : '#e2e8f0',
        isCrit,
      );
    }

    if (min.hp <= 0) {
      min.alive = false;
      const my = getArenaGroundHeight(this.activeArenaId, min.x, min.z);
      const col = min.team === 'blue' ? 0x38bdf8 : 0xef4444;
      this.spawnParticles(min.x, my + 0.8, min.z, col, 10, 0, 2.2);
      if (attacker) {
        const isCannon = min.kind === 'cannon';
        const goldAmt = isCannon ? 26 : 12;
        const xpAmt = isCannon ? 28 : 14;
        const scoreAmt = isCannon ? 55 : 22;
        attacker.score += scoreAmt;
        attacker.goldCollected += goldAmt;
        this.grantXpToHunter(attacker, xpAmt);
        if (attacker.isPlayer) {
          this.mobaMinionsSlain += 1;
          this.matchGold += goldAmt;
          if (this.hasRelic('relic_blood_chalice')) {
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.round(attacker.maxHp * 0.04));
            attacker.ultCooldown = Math.max(0, attacker.ultCooldown - 0.5);
          }
          soundSynth.playHit(isCannon);
          this.addFloatingText(min.x, my + 2.1, min.z, `+${goldAmt}g`, '#fde047', isCannon);
        }
      }
    }
  }

  private damageMobaStructure(
    st: MobaStructureEntity,
    amount: number,
    attacker: HunterEntity | null,
    isCrit: boolean,
  ) {
    if (!st.alive) return;

    // Authentic LoL Inhibitor Shield: Nexus takes 60% reduced damage while its Inhibitor Crystal stands!
    let finalDmg = amount;
    if (st.kind === 'nexus') {
      const inhibAlive = this.mobaStructures.some(
        (o) => o.alive && o.kind === 'inhibitor' && o.team === st.team,
      );
      if (inhibAlive) {
        finalDmg *= 0.4;
      }
    }
    if (attacker && (attacker.perks['u_demolisher'] || 0) > 0) {
      finalDmg *= 1 + attacker.perks['u_demolisher'] * 0.45;
    }
    if (attacker?.isPlayer && this.hasRelic('relic_cathedral_crown')) {
      finalDmg *= 1.32;
    }

    st.hp -= finalDmg;
    st.flashTimer = 0.08;
    this.setFlash(st.visual.flashMeshes, true);

    if (attacker?.isPlayer) {
      soundSynth.playHit(isCrit);
      if (this.settings.showDamageNumbers) {
        const gy = getArenaGroundHeight(this.activeArenaId, st.x, st.z);
        this.addFloatingText(
          st.x,
          gy + st.visual.beamOriginY + 0.6,
          st.z,
          `-${Math.round(finalDmg)}`,
          isCrit ? '#fbbf24' : '#7dd3fc',
          isCrit,
        );
      }
    }

    if (st.hp <= 0) {
      st.alive = false;
      st.hp = 0;
      st.visual.root.visible = false;
      if (st.beamLine) st.beamLine.visible = false;

      const gy = getArenaGroundHeight(this.activeArenaId, st.x, st.z);
      const col = st.team === 'blue' ? 0x38bdf8 : st.team === 'red' ? 0xef4444 : 0x22d3ee;
      this.spawnShockRing(st.x, st.z, st.kind === 'nexus' ? 11.0 : 6.2, col);
      this.spawnParticles(st.x, gy + 1.6, st.z, col, st.kind === 'nexus' ? 36 : 22, 2, 5.2);
      this.triggerFlashLight(st.x, st.z, col, 7.5);
      this.cameraShake = Math.max(this.cameraShake, st.kind === 'nexus' ? 0.6 : 0.35);

      if (st.kind === 'power_crystal') {
        st.respawnTimer = 28;
        if (attacker) {
          attacker.score += 120;
          attacker.goldCollected += 45;
          attacker.crystalBuffTimer = 14;
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + attacker.maxHp * 0.22);
          this.grantXpToHunter(attacker, 55);
          if (attacker.isPlayer) {
            this.mobaCrystalsDestroyed += 1;
            this.matchGold += 55;
            soundSynth.playChestOpen();
            this.addFloatingText(st.x, gy + 2.6, st.z, 'CRISTAL +24% DMG & +55g!', '#22d3ee', true);
            this.announcement = 'CRISTAL DE PUTERE CAPTAT — +24% DAUNE (14s)!';
            this.announcementTimer = 3.0;
          }
        }
      } else if (st.kind === 'turret') {
        if (attacker) {
          attacker.score += 260;
          attacker.goldCollected += 80;
          this.grantXpToHunter(attacker, 75);
          if (attacker.isPlayer) {
            this.mobaCrystalsDestroyed += 1;
            this.matchGold += 90;
            soundSynth.playKill();
          }
        }
        this.announcement =
          st.team === 'red'
            ? `${st.label.toUpperCase()} DISTRUS! (+80 AUR)`
            : `${st.label.toUpperCase()} A CĂZUT!`;
        this.announcementTimer = 3.4;
      } else if (st.kind === 'inhibitor') {
        if (attacker) {
          attacker.score += 380;
          attacker.goldCollected += 110;
          this.grantXpToHunter(attacker, 100);
          if (attacker.isPlayer) {
            this.mobaCrystalsDestroyed += 1;
            soundSynth.playUltimate();
          }
        }
        this.announcement =
          st.team === 'red'
            ? 'INHIBITOR INAMIC DISTRUS — SUPER MINIONI ACTIVAȚI & SCUT NEXUS ANULAT!'
            : 'INHIBITORUL ALIAȚILOR A CĂZUT — APĂRAȚI NEXUS-UL!';
        this.announcementTimer = 4.2;
      } else if (st.kind === 'nexus') {
        if (attacker) {
          attacker.score += 1000;
          attacker.goldCollected += 250;
        }
        soundSynth.playUltimate();
        this.mobaVictoryOverride = st.team === 'red';
      }
    }
  }

  private resolveStructureCollision(h: HunterEntity) {
    for (const st of this.mobaStructures) {
      if (!st.alive) continue;
      const dx = h.x - st.x;
      const dz = h.z - st.z;
      const dist = Math.hypot(dx, dz);
      const minD = st.radius + 0.62;
      if (dist < minD && dist > 0.001) {
        h.x = st.x + (dx / dist) * minD;
        h.z = st.z + (dz / dist) * minD;
      }
    }
  }

  private clearMatchEntities() {
    for (const st of this.mobaStructures) {
      this.scene.remove(st.visual.root);
      this.disposeObjectTree(st.visual.root);
      if (st.beamLine) {
        this.scene.remove(st.beamLine);
        st.beamLine.geometry.dispose();
        (st.beamLine.material as THREE.Material).dispose();
      }
    }
    this.mobaStructures = [];

    for (const lm of this.laneMinions) {
      this.scene.remove(lm.rig.root);
      this.disposeObjectTree(lm.rig.root);
    }
    this.laneMinions = [];

    for (const ms of this.mobaShots) {
      this.scene.remove(ms.mesh);
      (ms.mesh.material as THREE.Material).dispose();
    }
    this.mobaShots = [];

    for (const h of this.hunters) {
      this.scene.remove(h.rig.root);
      this.disposeObjectTree(h.rig.root);
      const orbitGeos = new Set<THREE.BufferGeometry>();
      const orbitMats = new Set<THREE.Material>();
      for (const om of h.orbitMeshes) {
        this.scene.remove(om);
        orbitGeos.add(om.geometry);
        orbitMats.add(om.material as THREE.Material);
      }
      for (const g of orbitGeos) g.dispose();
      for (const m of orbitMats) m.dispose();
    }
    this.hunters = [];
    this.clearSpectralEchoes();
    this.clearShowcaseEchoes();

    if (this.activePet) {
      this.scene.remove(this.activePet.rig.root);
      this.disposeObjectTree(this.activePet.rig.root);
      this.activePet = null;
    }

    for (const m of this.monsters) {
      this.scene.remove(m.rig.root);
      this.disposeObjectTree(m.rig.root);
    }
    this.monsters = [];

    for (const c of this.chests) {
      this.scene.remove(c.mesh);
      this.disposeObjectTree(c.mesh);
    }
    this.chests = [];

    for (const prop of this.destructibles) {
      this.scene.remove(prop.visual.root);
      this.disposeObjectTree(prop.visual.root);
    }
    this.destructibles = [];

    for (const ch of this.debrisChunks) {
      this.scene.remove(ch.mesh);
      (ch.mesh.material as THREE.Material).dispose();
    }
    this.debrisChunks = [];

    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    this.projectiles = [];

    for (const met of this.meteors) {
      this.scene.remove(met.mesh, met.warningMesh);
      (met.mesh.material as THREE.Material).dispose();
      (met.warningMesh.material as THREE.Material).dispose();
    }
    this.meteors = [];

    for (const lb of this.lightningBolts) {
      this.scene.remove(lb.line);
      lb.line.geometry.dispose();
      (lb.line.material as THREE.Material).dispose();
    }
    this.lightningBolts = [];

    for (const fs of this.frostSpikes) this.scene.remove(fs.group);
    this.frostSpikes = [];

    for (const sa of this.slashArcs) {
      this.scene.remove(sa.mesh);
      (sa.mesh.material as THREE.Material).dispose();
    }
    this.slashArcs = [];

    for (const pk of this.pickups) {
      this.scene.remove(pk.mesh);
      (pk.mesh.material as THREE.Material).dispose();
    }
    this.pickups = [];

    for (const pt of this.particles) this.scene.remove(pt.mesh);
    this.particles = [];

    for (const sr of this.shockRings) {
      this.scene.remove(sr.mesh);
      (sr.mesh.material as THREE.Material).dispose();
    }
    this.shockRings = [];

    for (const tg of this.telegraphs) {
      this.scene.remove(tg.mesh);
      tg.mat.dispose();
    }
    this.telegraphs = [];

    for (const hz of this.hazardZones) {
      this.scene.remove(hz.mesh, hz.ring);
      hz.mat.dispose();
      hz.ringMat.dispose();
    }
    this.hazardZones = [];

    for (const min of this.minions) {
      this.scene.remove(min.mesh);
      this.disposeObjectTree(min.mesh);
    }
    this.minions = [];

    this.floatingTexts = [];
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);

    this.clearMatchEntities();
    if (this.showcaseRig) {
      this.scene.remove(this.showcaseRig.root);
      this.disposeObjectTree(this.showcaseRig.root);
      this.showcaseRig = null;
    }
    if (this.showcasePetRig) {
      this.scene.remove(this.showcasePetRig.root);
      this.disposeObjectTree(this.showcasePetRig.root);
      this.showcasePetRig = null;
    }

    if (this.envRoot) {
      this.scene.remove(this.envRoot);
      this.envRoot = null;
    }
    if (this.scene.environment) {
      this.scene.environment.dispose();
      this.scene.environment = null;
    }
    if (this.floorTextures) {
      this.floorTextures.map.dispose();
      this.floorTextures.normalMap.dispose();
      this.floorTextures.roughnessMap.dispose();
    }
    this.stoneSet.map.dispose();
    this.stoneSet.normalMap.dispose();
    this.stoneSet.roughnessMap.dispose();
    this.armorTex.armorMap.dispose();
    this.armorTex.normalMap.dispose();
    this.armorTex.roughnessMap.dispose();
    this.armorTex.fabricMap.dispose();
    this.armorTex.fabricNormalMap.dispose();
    this.armorTex.fabricRoughnessMap.dispose();
    this.armorTex.leatherMap.dispose();
    this.armorTex.leatherNormalMap.dispose();
    this.armorTex.skinMap.dispose();
    this.armorTex.skinNormalMap.dispose();
    this.armorTex.scaleMap.dispose();
    this.armorTex.scaleNormalMap.dispose();
    this.armorTex.scaleRoughnessMap.dispose();
    this.armorTex.furMap.dispose();
    this.armorTex.furNormalMap.dispose();
    this.armorTex.boneMap.dispose();
    this.armorTex.boneNormalMap.dispose();
    this.armorTex.crystalMap.dispose();
    this.armorTex.crystalNormalMap.dispose();
    this.armorTex.bossChitinMap.dispose();
    this.armorTex.bossChitinNormalMap.dispose();
    this.armorTex.lacquerPlateMap.dispose();
    this.armorTex.lacquerPlateNormalMap.dispose();
    this.armorTex.celestialMarbleMap.dispose();
    this.armorTex.celestialMarbleNormalMap.dispose();
    this.armorTex.abyssalRuneMap.dispose();
    this.armorTex.abyssalRuneNormalMap.dispose();
    this.armorTex.cosmicSilkMap.dispose();
    this.armorTex.cosmicSilkNormalMap.dispose();
    this.armorTex.woodPlankMap.dispose();
    this.armorTex.woodPlankNormalMap.dispose();
    this.armorTex.gothicDamaskMap.dispose();
    this.armorTex.gothicDamaskNormalMap.dispose();
    this.armorTex.gothicDamaskRoughnessMap.dispose();
    this.armorTex.painterlyLeatherMap.dispose();
    this.armorTex.painterlyLeatherNormalMap.dispose();
    this.armorTex.featherMap.dispose();
    this.armorTex.featherNormalMap.dispose();
    this.armorTex.featherRoughnessMap.dispose();
    this.armorTex.wingMembraneMap.dispose();
    this.armorTex.wingMembraneNormalMap.dispose();
    this.armorTex.barkMap.dispose();
    this.armorTex.barkNormalMap.dispose();
    this.armorTex.barkRoughnessMap.dispose();
    this.armorTex.monsterHideMap.dispose();
    this.armorTex.monsterHideNormalMap.dispose();
    this.armorTex.iceCrystalMap.dispose();
    this.armorTex.iceCrystalNormalMap.dispose();
    this.armorTex.iceCrystalRoughnessMap.dispose();
    this.particleSpriteTex.dispose();
    this.shadowTex.dispose();
    for (const d of this.envDisposables) d.dispose();
    for (const g of this.sharedGeos) g.dispose();
    for (const m of this.sharedMats) m.dispose();
    for (const pm of this.particleMats.values()) pm.dispose();
    this.particleMats.clear();

    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

function createContactShadowTextureMesh(tex: THREE.Texture, radius: number): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  return mesh;
}
