export type HeroId =
  | 'kael'
  | 'bram'
  | 'lyra'
  | 'nyx'
  | 'thorne'
  | 'sylva'
  | 'drako'
  | 'zephyr'
  | 'vespera'
  | 'valen'
  | 'anubis'
  | 'kurogane'
  | 'aurelia'
  | 'mordekai'
  | 'ignis'
  | 'celestia';

export type GameModeId = 'hunt' | 'bounty' | 'royale' | 'rounds' | 'dungeon' | 'cathedral_siege';

export type LunarPhase = 'dusk' | 'full_moon' | 'blood_moon';

export type MatchRelicId =
  | 'relic_vamp_blade'
  | 'relic_ether_clock'
  | 'relic_obsidian_cloak'
  | 'relic_hunter_scope'
  | 'relic_moon_boots'
  | 'relic_alch_vial'
  | 'relic_blood_chalice'
  | 'relic_cathedral_crown';

export interface MatchRelicDefinition {
  id: MatchRelicId;
  name: string;
  slotTag: string;
  cost: number;
  summary: string;
  accentHex: string;
}

export interface TrophyDivision {
  name: string;
  minTrophies: number;
  nextTrophies: number | null;
  accentHex: string;
}

export type PetId =
  | 'pet_dragon'
  | 'pet_wolf'
  | 'pet_wisp'
  | 'pet_owl'
  | 'pet_golem'
  | 'pet_falcon';

export interface PetDefinition {
  id: PetId;
  name: string;
  role: string;
  powerName: string;
  powerDesc: string;
  passiveBonusText: string;
  synergyName: string;
  synergyDesc: string;
  costGold: number;
  costGems: number;
  primaryHex: string;
  accentHex: string;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  baseDamage: number;
  cooldownSec: number;
}

export interface PetProgress {
  unlocked: boolean;
  level: number; // 1..10
}

export type ArenaId =
  | 'sanctuary'
  | 'volcano'
  | 'frost'
  | 'desert'
  | 'swamp'
  | 'crypt'
  | 'olympus';

export type LanguageCode = 'ro' | 'en';
export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
export type CameraZoomPreset = 'close' | 'normal' | 'wide';

export interface GameSettings {
  language: LanguageCode;
  graphicsQuality: GraphicsQuality;
  sfxVolume: number; // 0..100
  musicVolume: number; // 0..100
  hapticsEnabled: boolean;
  cameraZoom: CameraZoomPreset;
  screenShake: boolean;
  showDamageNumbers: boolean;
  showRadar: boolean;
  showRangeRing: boolean;
  /** Cloud-synced Fair-Play Economy & Royal Pass state (keeps settings map <= 16 keys, within Firestore <= 20 limit) */
  royalPassActive: boolean;
  xpBoosterMatches: number;
  dailyClaimDate: string;
  dailyStreak: number;
  passClaimedMask: number;
  chestPityCount: number;
}

export interface AccountRankTier {
  minLevel: number;
  nameRo: string;
  nameEn: string;
  accentHex: string;
}

export interface RoyalPassTierDef {
  tier: number;
  requiredLevel: number;
  freeGold: number;
  freeGems: number;
  freeShards: number;
  premiumGold: number;
  premiumGems: number;
  premiumShards: number;
  premiumBoosterMatches?: number;
}

export interface DailyRewardDef {
  day: number;
  gold: number;
  gems: number;
  shards: number;
  boosterMatches?: number;
}

export interface ShopBundleDef {
  id: string;
  nameRo: string;
  nameEn: string;
  descRo: string;
  descEn: string;
  costCurrency: 'gold' | 'gems';
  costAmount: number;
  rewardGold: number;
  rewardGems: number;
  rewardShards: number;
  rewardBoosterMatches: number;
  accentHex: string;
  tagRo: string;
  tagEn: string;
}

export type MysteryChestId = 'chest_bronze' | 'chest_royal';

export interface ChestOpenResult {
  chestId: MysteryChestId;
  gold: number;
  gems: number;
  shards: number;
  boosterMatches: number;
  unlockedSkinName?: string;
  unlockedAuraName?: string;
  wasPity: boolean;
}

export type MonsterArchetype =
  | 'goblin'
  | 'wolf'
  | 'skeleton'
  | 'golem'
  | 'wyvern'
  | 'shadowknight'
  | 'miniboss_ogre'
  | 'miniboss_lich'
  | 'miniboss_titan'
  | 'boss';

export interface BiomeRosterDef {
  arenaId: ArenaId;
  biomeLabel: string;
  palette: {
    primary: number;
    secondary: number;
    accent: number;
    metal: number;
    emissive: number;
  };
  territoryNames: [string, string, string];
  enemyNames: Record<MonsterArchetype, string>;
  regularPool: MonsterArchetype[];
  bossSubtitle: string;
}

export interface ArenaDefinition {
  id: ArenaId;
  name: string;
  subtitle: string;
  description: string;
  biomeBonus: string;
  arenaRadius: number;
  sizeLabel: string;
  terrainProfile: string;
  elevationHeight: number;
  accentHex: string;
  fogHex: number;
  skyTopHex: number;
  skyMidHex: number;
  skyHorizonHex: number;
  keyLightHex: number;
  keyLightIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  rimLightHex: number;
  rimLightIntensity: number;
  ringHex: number;
  runeHex: number;
  flameHex: number;
  flameEmissiveHex: number;
  moteColors: [number, number, number];
}

export type AttackStyle =
  | 'bow'
  | 'axe'
  | 'fireball'
  | 'dagger'
  | 'shockorb'
  | 'frostlance'
  | 'greatsword'
  | 'stormbolt'
  | 'venomorb'
  | 'holyhammer'
  | 'sandcurse'
  | 'roninblade'
  | 'solarbeam'
  | 'voidscythe'
  | 'magmacannon'
  | 'starcomet';

export type ScreenPhase = 'title' | 'playing' | 'paused' | 'levelup' | 'gameover';

export interface HeroSkin {
  id: string;
  heroId: HeroId;
  name: string;
  rarity: 'Comun' | 'Rar' | 'Epic' | 'Legendar';
  costGold: number;
  costGems: number;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  emissiveColor: number;
  metalColor: number;
  swatchHex: string;
  accentHex: string;
  trophyExclusive?: boolean;
}

export interface AuraEffect {
  id: string;
  name: string;
  description: string;
  costGold: number;
  costGems: number;
  color: number;
  colorHex: string;
}

export interface PerkDefinition {
  id: string;
  name: string;
  description: string;
  category: 'universal' | 'hero';
  heroId?: HeroId;
  maxStacks: number;
  accentColor: string;
  iconKey:
    | 'bolt'
    | 'sword'
    | 'shield'
    | 'flame'
    | 'arrows'
    | 'skull'
    | 'heart'
    | 'wind'
    | 'magnet'
    | 'orbit'
    | 'ricochet'
    | 'crown';
}

export interface HeroDefinition {
  id: HeroId;
  name: string;
  title: string;
  role: string;
  description: string;
  attackStyle: AttackStyle;
  unlockCostGold: number;
  unlockTrophiesReq: number;
  /** If > 0, hero is strictly unlocked by reaching this Account Level (no gold cost) */
  unlockLevelReq: number;
  baseHp: number;
  baseDamage: number;
  attackSpeed: number; // attacks per second
  attackRange: number; // world units
  moveSpeed: number;
  skillName: string;
  skillDesc: string;
  skillCooldown: number;
  ultimateName: string;
  ultimateDesc: string;
  ultimateCooldown: number;
  passiveTitle: string;
  passiveDesc: string;
  resonanceTitle: string;
  resonanceDesc: string;
  accentHex: string;
  uniquePerkIds: string[];
}

export interface GameModeDefinition {
  id: GameModeId;
  name: string;
  subtitle: string;
  description: string;
  durationSeconds: number;
  trophyRewardWin: number;
  goldRewardWin: number;
  gemRewardWin: number;
  accentHex: string;
}

export type GearSlotId = 'weapon' | 'armor' | 'ring' | 'amulet';

export type PowerStoneId =
  | 'stone_fire'
  | 'stone_poison'
  | 'stone_vamp'
  | 'stone_tentacle'
  | 'stone_storm'
  | 'stone_crit';

export interface GearDefinition {
  id: GearSlotId;
  name: string;
  subtitle: string;
  accentHex: string;
  statLabel: string;
}

export interface PowerStoneDefinition {
  id: PowerStoneId;
  name: string;
  element: string;
  description: string;
  accentHex: string;
  effectPerLevel: string;
}

export interface GearSlotProgress {
  level: number; // 1..10
  socketedStoneId: PowerStoneId | null;
}

export interface PowerStoneProgress {
  level: number; // 1..5
  shards: number;
}

export type QuestId =
  | 'q_kills'
  | 'q_territories'
  | 'q_bosses'
  | 'q_dungeon'
  | 'q_matches'
  | 'q_siege'
  | 'q_eclipse';

export interface QuestDefinition {
  id: QuestId;
  title: string;
  description: string;
  baseTarget: number;
  stepPerTier: number;
  accentHex: string;
}

export interface QuestProgress {
  progress: number;
  tier: number; // 1..N
}

export interface TrophyMilestoneDefinition {
  id: string;
  trophiesRequired: number;
  title: string;
  rewardGold: number;
  rewardGems: number;
  rewardShards: number;
  rewardSkinId?: string;
  accentHex: string;
}

export interface GlobalLeaderboardEntry {
  uid: string;
  displayName: string;
  trophies: number;
  accountLevel: number;
  wins: number;
  bestDungeonFloor: number;
  favoriteHeroId: HeroId;
  awakenedCount: number;
}

export interface HeroProgress {
  unlocked: boolean;
  level: number; // 1 to 10 permanent upgrade level
  awakened?: boolean; // Lv.10 Awakening evolution
  equippedSkinId: string;
  equippedAuraId: string;
  ownedSkinIds: string[];
}

export interface SaveData {
  gold: number;
  gems: number;
  trophies: number;
  accountLevel: number;
  accountXp: number;
  matchesPlayed: number;
  wins: number;
  bestDungeonFloor: number;
  selectedHeroId: HeroId;
  selectedModeId: GameModeId;
  selectedArenaId: ArenaId;
  selectedPetId: PetId | null;
  ownedAuraIds: string[];
  /** Universal perks earned from match victories/mini-bosses that can be equipped before entering arena */
  earnedStarterPerkIds: string[];
  equippedStarterPerkIds: string[];
  claimedTrophyMilestones: string[];
  muted: boolean;
  settings: GameSettings;
  heroes: Record<HeroId, HeroProgress>;
  pets: Record<PetId, PetProgress>;
  gear: Record<GearSlotId, GearSlotProgress>;
  stones: Record<PowerStoneId, PowerStoneProgress>;
  quests: Record<QuestId, QuestProgress>;
}

export type MobaTeam = 'blue' | 'red';
export type MobaLane = 'top' | 'mid' | 'bot';
export type MobaStructureKind = 'turret' | 'inhibitor' | 'nexus' | 'power_crystal';
export type LaneMinionKind = 'melee' | 'caster' | 'cannon';

export interface LeaderboardEntry {
  id: string;
  name: string;
  heroId: HeroId;
  score: number;
  kills: number;
  level: number;
  isPlayer: boolean;
  alive: boolean;
  hasCrown: boolean;
  team?: MobaTeam;
}

export interface RadarBlip {
  x: number; // normalized -1..1
  z: number; // normalized -1..1
  kind:
    | 'player'
    | 'ally'
    | 'rival'
    | 'boss'
    | 'miniboss'
    | 'chest'
    | 'heal_ready'
    | 'heal_charging'
    | 'capture_neutral'
    | 'capture_player'
    | 'capture_rival'
    | 'blue_nexus'
    | 'red_nexus'
    | 'blue_turret'
    | 'red_turret'
    | 'blue_inhib'
    | 'red_inhib'
    | 'blue_minion'
    | 'red_minion'
    | 'crystal';
}

export interface HUDState {
  timeRemaining: number;
  arenaId: ArenaId;
  hp: number;
  maxHp: number;
  shield: number;
  xp: number;
  xpToNext: number;
  level: number;
  score: number;
  kills: number;
  killStreak: number;
  miniBossesKilled: number;
  propsDestroyed: number;
  goldEarned: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  skillCooldown: number;
  skillMaxCooldown: number;
  ultCooldown: number;
  ultMaxCooldown: number;
  activePerks: Record<string, number>;
  leaderboard: LeaderboardEntry[];
  stormRadius: number;
  bossHpRatio: number | null;
  bossName: string | null;
  bossIsMini: boolean;
  aliveHunters: number;
  totalHunters: number;
  announcement: string | null;
  inHealingZone: boolean;
  healingZoneCharge: number; // 0..1
  inStealthBush: boolean;
  isFocusStance: boolean;
  lockedTargetName: string | null;
  lockedTargetHpRatio: number | null;
  radarBlips: RadarBlip[];
  radarStormRatio: number;
  territoriesOwned: number;
  territoriesTotal: number;
  territoriesCapturedCount: number;
  activeCaptureName: string | null;
  activeCaptureProgress: number; // 0..1
  activeCaptureOwner: 'neutral' | 'player' | 'rival';
  activeCaptureContested: boolean;
  /** Hunt Royale multi-round progression */
  isRoundsMode: boolean;
  currentRound: number;
  totalRounds: number;
  roundEnemiesLeft: number;
  roundEnemiesTotal: number;
  roundTitle: string | null;
  /** Active Pet Companion status */
  activePetName: string | null;
  activePetLevel: number;
  activePetHex: string | null;
  /** Dynamic arena event & dungeon floor indicator */
  activeEventBanner: string | null;
  dungeonFloor: number | null;
  /** League of Legends MOBA Arena Structures & Lane Metrics */
  blueNexusHpRatio: number;
  redNexusHpRatio: number;
  blueTurretsAlive: number;
  redTurretsAlive: number;
  blueInhibsAlive: number;
  redInhibsAlive: number;
  crystalsDestroyed: number;
  minionsSlain: number;
  teamScoreBlue: number;
  teamScoreRed: number;
  /** Unprecedented Chrono-Resonance, Perfect Time-Parry & Spectral Echo Combat System */
  resonance: number; // 0..100
  resonanceTier: 0 | 1 | 2 | 3;
  comboCount: number;
  comboTimerRatio: number; // 0..1
  timeRiftActive: boolean;
  timeRiftRemaining: number;
  timeRiftMax: number;
  perfectParries: number;
  stanceBreaks: number;
  combatCallout: string | null;
  /** In-Match Gothic Relic Shop */
  matchGold: number;
  ownedRelicIds: MatchRelicId[];
  /** Lunar Cycle (Amurg -> Lună Plină -> Lună Sângerie) */
  lunarPhase: LunarPhase;
  lunarTimeLeft: number;
  /** Breakable Boss Shield ratio (0..1) when active */
  bossShieldRatio: number | null;
  /** Hero + Pet Ultimate Synergy callout & Lv.10 evolution badge */
  petSynergyBanner: string | null;
  petEvolved: boolean;
  /** Cathedral Siege mode indicator */
  isCathedralSiege: boolean;
}

export interface MatchResult {
  modeId: GameModeId;
  arenaId: ArenaId;
  heroId: HeroId;
  placement: number;
  totalHunters: number;
  score: number;
  kills: number;
  miniBossesKilled: number;
  bossesKilled?: number;
  eclipseBossesKilled?: number;
  cathedralWavesCleared?: number;
  chestsOpened?: number;
  propsDestroyed: number;
  territoriesCaptured: number;
  heroLevelReached: number;
  roundsCleared?: number;
  dungeonFloorCleared?: number;
  perfectParries?: number;
  stanceBreaks?: number;
  maxCombo?: number;
  goldEarned: number;
  gemsEarned: number;
  stoneShardsEarned?: number;
  trophiesDelta: number;
  accountXpEarned: number;
  victory: boolean;
  reason: string;
  /** Filled by storage when rewards are applied */
  earnedStarterPerkId?: string | null;
  unlockedHeroIds?: HeroId[];
  newAccountLevel?: number;
  leveledUpAccount?: boolean;
  xpBreakdown?: {
    base: number;
    combat: number;
    objectives: number;
    boosterBonus: number;
    passBonus: number;
  };
  levelUpGoldBonus?: number;
  levelUpGemsBonus?: number;
  passGoldBonus?: number;
}
