import {
  AURAS,
  BRONZE_CHEST_COST_GOLD,
  DAILY_REWARDS,
  GEAR_SLOTS,
  HEROES,
  PETS,
  POWER_STONES,
  QUEST_DEFS,
  ROYAL_CHEST_COST_GEMS,
  ROYAL_PASS_COST_GEMS,
  ROYAL_PASS_TIERS,
  SHOP_BUNDLES,
  SKINS,
  STARTER_PERK_POOL_IDS,
  TROPHY_ROAD_MILESTONES,
  XP_BOOSTER_COST_GEMS,
  XP_BOOSTER_COST_GOLD,
  XP_BOOSTER_MATCHES,
  getAccountLevelUpReward,
  getAccountXpRequired,
  getAwakeningCost,
  getGearUpgradeCost,
  getHeroDef,
  getMaxStarterPerkSlots,
  getPetDef,
  getPetUpgradeCostGold,
  getQuestReward,
  getQuestTarget,
  getStarterPerkShopPrice,
  getStoneFuseCost,
  getUpgradeCostGold,
} from './data';
import type {
  ArenaId,
  CameraZoomPreset,
  ChestOpenResult,
  GameModeId,
  GameSettings,
  GearSlotId,
  GraphicsQuality,
  HeroId,
  LanguageCode,
  MatchResult,
  MysteryChestId,
  PetId,
  PowerStoneId,
  QuestId,
  SaveData,
} from './types';

const STORAGE_KEY = 'vanatoarea_regala_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  language: 'ro',
  graphicsQuality: 'high',
  sfxVolume: 80,
  musicVolume: 50,
  hapticsEnabled: true,
  cameraZoom: 'normal',
  screenShake: true,
  showDamageNumbers: true,
  showRadar: true,
  showRangeRing: true,
  royalPassActive: false,
  xpBoosterMatches: 0,
  dailyClaimDate: '',
  dailyStreak: 0,
  passClaimedMask: 0,
  chestPityCount: 0,
};

function createDefaultGear(): SaveData['gear'] {
  const gear = {} as SaveData['gear'];
  for (const g of GEAR_SLOTS) {
    gear[g.id] = {
      level: 1,
      socketedStoneId: g.id === 'weapon' ? 'stone_fire' : null,
    };
  }
  return gear;
}

function createDefaultStones(): SaveData['stones'] {
  const stones = {} as SaveData['stones'];
  for (const s of POWER_STONES) {
    stones[s.id] = {
      level: 1,
      shards: s.id === 'stone_fire' || s.id === 'stone_poison' ? 3 : 1,
    };
  }
  return stones;
}

function createDefaultQuests(): SaveData['quests'] {
  const quests = {} as SaveData['quests'];
  for (const q of QUEST_DEFS) {
    quests[q.id] = { progress: 0, tier: 1 };
  }
  return quests;
}

export function createDefaultSave(): SaveData {
  const heroes = {} as SaveData['heroes'];
  for (const h of HEROES) {
    const defaultSkin = SKINS.find((s) => s.heroId === h.id)!;
    const startsUnlocked = h.unlockCostGold === 0 && h.unlockLevelReq === 0;
    heroes[h.id] = {
      unlocked: startsUnlocked,
      level: 1,
      awakened: false,
      equippedSkinId: defaultSkin.id,
      equippedAuraId: 'aura_none',
      ownedSkinIds: [defaultSkin.id],
    };
  }
  const pets = {} as SaveData['pets'];
  for (const p of PETS) {
    pets[p.id] = {
      unlocked: p.costGold === 0 && p.costGems === 0,
      level: 1,
    };
  }
  return {
    gold: 260,
    gems: 18,
    trophies: 0,
    accountLevel: 1,
    accountXp: 0,
    matchesPlayed: 0,
    wins: 0,
    bestDungeonFloor: 0,
    selectedHeroId: 'kael',
    selectedModeId: 'hunt',
    selectedArenaId: 'sanctuary',
    selectedPetId: 'pet_dragon',
    ownedAuraIds: ['aura_none'],
    earnedStarterPerkIds: ['u_vitality', 'u_speed'],
    equippedStarterPerkIds: ['u_vitality'],
    claimedTrophyMilestones: [],
    muted: false,
    settings: { ...DEFAULT_SETTINGS },
    heroes,
    pets,
    gear: createDefaultGear(),
    stones: createDefaultStones(),
    quests: createDefaultQuests(),
  };
}

function syncLevelUnlocks(save: SaveData): { next: SaveData; newlyUnlocked: HeroId[] } {
  const newlyUnlocked: HeroId[] = [];
  const nextHeroes = { ...save.heroes };
  for (const h of HEROES) {
    if (h.unlockLevelReq > 0 && save.accountLevel >= h.unlockLevelReq && !nextHeroes[h.id].unlocked) {
      nextHeroes[h.id] = {
        ...nextHeroes[h.id],
        unlocked: true,
      };
      newlyUnlocked.push(h.id);
    }
  }
  if (newlyUnlocked.length === 0) return { next: save, newlyUnlocked };
  return { next: { ...save, heroes: nextHeroes }, newlyUnlocked };
}

function addAccountXp(
  save: SaveData,
  xpGain: number,
): {
  next: SaveData;
  leveledUp: boolean;
  newlyUnlocked: HeroId[];
  levelUpGoldBonus: number;
  levelUpGemsBonus: number;
} {
  let accountLevel = save.accountLevel;
  let accountXp = save.accountXp + Math.max(0, Math.round(xpGain));
  let leveledUp = false;
  let levelUpGoldBonus = 0;
  let levelUpGemsBonus = 0;

  while (accountLevel < 30 && accountXp >= getAccountXpRequired(accountLevel)) {
    accountXp -= getAccountXpRequired(accountLevel);
    accountLevel += 1;
    leveledUp = true;
    const bonus = getAccountLevelUpReward(accountLevel);
    levelUpGoldBonus += bonus.gold;
    levelUpGemsBonus += bonus.gems;
  }

  const stepped: SaveData = {
    ...save,
    gold: save.gold + levelUpGoldBonus,
    gems: save.gems + levelUpGemsBonus,
    accountLevel,
    accountXp,
  };
  const synced = syncLevelUnlocks(stepped);
  return {
    next: synced.next,
    leveledUp,
    newlyUnlocked: synced.newlyUnlocked,
    levelUpGoldBonus,
    levelUpGemsBonus,
  };
}

export function sanitizeSaveData(parsed: Partial<SaveData>): SaveData {
  const defaults = createDefaultSave();
  const validHeroIds = new Set(HEROES.map((h) => h.id));
  const validPetIds = new Set(PETS.map((p) => p.id));
  const validAuraIds = new Set(AURAS.map((a) => a.id));
  const validStoneIds = new Set<PowerStoneId>(POWER_STONES.map((s) => s.id));
  const validMilestoneIds = new Set(TROPHY_ROAD_MILESTONES.map((m) => m.id));
  const validModeIds = new Set<GameModeId>(['hunt', 'bounty', 'royale', 'rounds', 'dungeon', 'cathedral_siege']);
  const validArenaIds = new Set<ArenaId>([
    'sanctuary',
    'volcano',
    'frost',
    'desert',
    'swamp',
    'crypt',
    'olympus',
  ]);

  const safeNonNegInt = (val: unknown, fallback: number) => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
  };

  const merged: SaveData = {
    ...defaults,
    ...parsed,
    gold: safeNonNegInt(parsed.gold, defaults.gold),
    gems: safeNonNegInt(parsed.gems, defaults.gems),
    trophies: safeNonNegInt(parsed.trophies, defaults.trophies),
    matchesPlayed: safeNonNegInt(parsed.matchesPlayed, defaults.matchesPlayed),
    wins: safeNonNegInt(parsed.wins, defaults.wins),
    bestDungeonFloor: Math.min(5, safeNonNegInt(parsed.bestDungeonFloor, 0)),
    accountLevel: Math.max(1, Math.min(30, safeNonNegInt(parsed.accountLevel, 1))),
    accountXp: safeNonNegInt(parsed.accountXp, 0),
    selectedModeId: validModeIds.has(parsed.selectedModeId as GameModeId)
      ? (parsed.selectedModeId as GameModeId)
      : defaults.selectedModeId,
    selectedArenaId: validArenaIds.has(parsed.selectedArenaId as ArenaId)
      ? (parsed.selectedArenaId as ArenaId)
      : defaults.selectedArenaId,
    muted: Boolean(parsed.muted),
    settings: (() => {
      const s = parsed.settings ?? ({} as Partial<GameSettings>);
      const validQual = new Set<GraphicsQuality>(['low', 'medium', 'high', 'ultra']);
      const validZoom = new Set<CameraZoomPreset>(['close', 'normal', 'wide']);
      const validLang = new Set<LanguageCode>(['ro', 'en']);
      let sfxVol = Number(s.sfxVolume);
      if (Number.isFinite(sfxVol) && sfxVol > 0 && sfxVol <= 1) sfxVol = Math.round(sfxVol * 100);
      const musVol = Number(s.musicVolume);
      return {
        language: validLang.has(s.language as LanguageCode)
          ? (s.language as LanguageCode)
          : DEFAULT_SETTINGS.language,
        graphicsQuality: validQual.has(s.graphicsQuality as GraphicsQuality)
          ? (s.graphicsQuality as GraphicsQuality)
          : DEFAULT_SETTINGS.graphicsQuality,
        sfxVolume: Number.isFinite(sfxVol)
          ? Math.max(0, Math.min(100, Math.round(sfxVol)))
          : DEFAULT_SETTINGS.sfxVolume,
        musicVolume: Number.isFinite(musVol)
          ? Math.max(0, Math.min(100, Math.round(musVol)))
          : DEFAULT_SETTINGS.musicVolume,
        hapticsEnabled:
          s.hapticsEnabled !== undefined ? Boolean(s.hapticsEnabled) : DEFAULT_SETTINGS.hapticsEnabled,
        cameraZoom: validZoom.has(s.cameraZoom as CameraZoomPreset)
          ? (s.cameraZoom as CameraZoomPreset)
          : DEFAULT_SETTINGS.cameraZoom,
        screenShake: s.screenShake !== undefined ? Boolean(s.screenShake) : DEFAULT_SETTINGS.screenShake,
        showDamageNumbers:
          s.showDamageNumbers !== undefined ? Boolean(s.showDamageNumbers) : DEFAULT_SETTINGS.showDamageNumbers,
        showRadar: s.showRadar !== undefined ? Boolean(s.showRadar) : DEFAULT_SETTINGS.showRadar,
        showRangeRing: s.showRangeRing !== undefined ? Boolean(s.showRangeRing) : DEFAULT_SETTINGS.showRangeRing,
        royalPassActive: Boolean(s.royalPassActive),
        xpBoosterMatches: Math.min(99, safeNonNegInt(s.xpBoosterMatches, 0)),
        dailyClaimDate: typeof s.dailyClaimDate === 'string' ? s.dailyClaimDate.slice(0, 16) : '',
        dailyStreak: Math.min(7, safeNonNegInt(s.dailyStreak, 0)),
        passClaimedMask: safeNonNegInt(s.passClaimedMask, 0),
        chestPityCount: Math.min(5, safeNonNegInt(s.chestPityCount, 0)),
      };
    })(),
    heroes: { ...defaults.heroes },
    pets: { ...defaults.pets },
    gear: createDefaultGear(),
    stones: createDefaultStones(),
    quests: createDefaultQuests(),
    claimedTrophyMilestones: Array.isArray(parsed.claimedTrophyMilestones)
      ? Array.from(new Set(parsed.claimedTrophyMilestones.filter((id) => validMilestoneIds.has(id))))
      : [],
  };

  if (!Array.isArray(merged.ownedAuraIds)) {
    merged.ownedAuraIds = ['aura_none'];
  } else {
    merged.ownedAuraIds = Array.from(
      new Set(['aura_none', ...merged.ownedAuraIds.filter((id) => validAuraIds.has(id))]),
    );
  }

  for (const h of HEROES) {
    const savedHero = parsed.heroes?.[h.id];
    const heroSkins = SKINS.filter((s) => s.heroId === h.id);
    const validHeroSkinIds = new Set(heroSkins.map((s) => s.id));
    const defaultSkin = heroSkins[0];
    const defaultUnlocked =
      (h.unlockCostGold === 0 && h.unlockLevelReq === 0) ||
      (h.unlockLevelReq > 0 && merged.accountLevel >= h.unlockLevelReq);
    if (savedHero) {
      const ownedSkins = Array.isArray(savedHero.ownedSkinIds)
        ? Array.from(
            new Set([
              defaultSkin.id,
              ...savedHero.ownedSkinIds.filter((id) => validHeroSkinIds.has(id)),
            ]),
          )
        : [defaultSkin.id];
      const eqSkin = ownedSkins.includes(savedHero.equippedSkinId)
        ? savedHero.equippedSkinId
        : defaultSkin.id;
      const eqAura = merged.ownedAuraIds.includes(savedHero.equippedAuraId)
        ? savedHero.equippedAuraId
        : 'aura_none';
      const lv = Math.max(1, Math.min(10, safeNonNegInt(savedHero.level, 1)));
      merged.heroes[h.id] = {
        unlocked: Boolean(savedHero.unlocked || defaultUnlocked),
        level: lv,
        awakened: Boolean(savedHero.awakened && lv >= 10),
        equippedSkinId: eqSkin,
        equippedAuraId: eqAura,
        ownedSkinIds: ownedSkins,
      };
    } else {
      merged.heroes[h.id] = {
        unlocked: defaultUnlocked,
        level: 1,
        awakened: false,
        equippedSkinId: defaultSkin.id,
        equippedAuraId: 'aura_none',
        ownedSkinIds: [defaultSkin.id],
      };
    }
  }

  if (!Array.isArray(merged.earnedStarterPerkIds) || merged.earnedStarterPerkIds.length === 0) {
    merged.earnedStarterPerkIds = ['u_vitality', 'u_speed'];
  } else {
    merged.earnedStarterPerkIds = Array.from(
      new Set(merged.earnedStarterPerkIds.filter((id) => STARTER_PERK_POOL_IDS.includes(id))),
    );
    if (merged.earnedStarterPerkIds.length === 0) {
      merged.earnedStarterPerkIds = ['u_vitality', 'u_speed'];
    }
  }
  if (!Array.isArray(merged.equippedStarterPerkIds)) {
    merged.equippedStarterPerkIds = [merged.earnedStarterPerkIds[0]];
  } else {
    const maxSlots = getMaxStarterPerkSlots(merged.accountLevel);
    merged.equippedStarterPerkIds = Array.from(
      new Set(
        merged.equippedStarterPerkIds.filter((id) => merged.earnedStarterPerkIds.includes(id)),
      ),
    ).slice(0, maxSlots);
  }

  for (const p of PETS) {
    const savedPet = parsed.pets?.[p.id];
    const defaultUnlocked = p.costGold === 0 && p.costGems === 0;
    if (savedPet) {
      merged.pets[p.id] = {
        unlocked: Boolean(savedPet.unlocked || defaultUnlocked),
        level: Math.max(1, Math.min(10, safeNonNegInt(savedPet.level, 1))),
      };
    } else {
      merged.pets[p.id] = {
        unlocked: defaultUnlocked,
        level: 1,
      };
    }
  }

  for (const g of GEAR_SLOTS) {
    const savedSlot = parsed.gear?.[g.id];
    if (savedSlot) {
      const sock =
        savedSlot.socketedStoneId && validStoneIds.has(savedSlot.socketedStoneId)
          ? savedSlot.socketedStoneId
          : null;
      merged.gear[g.id] = {
        level: Math.max(1, Math.min(10, safeNonNegInt(savedSlot.level, 1))),
        socketedStoneId: sock,
      };
    }
  }

  for (const s of POWER_STONES) {
    const savedStone = parsed.stones?.[s.id];
    if (savedStone) {
      merged.stones[s.id] = {
        level: Math.max(1, Math.min(5, safeNonNegInt(savedStone.level, 1))),
        shards: safeNonNegInt(savedStone.shards, 0),
      };
    }
  }

  for (const q of QUEST_DEFS) {
    const savedQuest = parsed.quests?.[q.id];
    if (savedQuest) {
      merged.quests[q.id] = {
        progress: safeNonNegInt(savedQuest.progress, 0),
        tier: Math.max(1, Math.min(50, safeNonNegInt(savedQuest.tier, 1))),
      };
    }
  }

  if (parsed.selectedPetId === null || parsed.selectedPetId === ('' as unknown as PetId)) {
    merged.selectedPetId = null;
  } else if (
    parsed.selectedPetId &&
    validPetIds.has(parsed.selectedPetId as PetId) &&
    merged.pets[parsed.selectedPetId as PetId]?.unlocked
  ) {
    merged.selectedPetId = parsed.selectedPetId as PetId;
  } else {
    merged.selectedPetId = 'pet_dragon';
  }

  const synced = syncLevelUnlocks(merged).next;
  if (
    !validHeroIds.has(synced.selectedHeroId) ||
    !synced.heroes[synced.selectedHeroId]?.unlocked
  ) {
    synced.selectedHeroId = 'kael';
  }

  return synced;
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return sanitizeSaveData(parsed);
  } catch {
    return createDefaultSave();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota issues
  }
}

export function mergeCloudSave(local: SaveData, remotePartial: Partial<SaveData>): SaveData {
  const remote = sanitizeSaveData(remotePartial);
  // Take the higher progress between cloud and local so signing in never wipes progress
  const useRemotePrimary =
    remote.trophies > local.trophies ||
    remote.accountLevel > local.accountLevel ||
    remote.matchesPlayed > local.matchesPlayed;
  const primary = useRemotePrimary ? remote : local;
  const secondary = useRemotePrimary ? local : remote;

  const heroes = { ...primary.heroes };
  for (const h of HEROES) {
    const a = primary.heroes[h.id];
    const b = secondary.heroes[h.id];
    heroes[h.id] = {
      ...a,
      unlocked: a.unlocked || b.unlocked,
      level: Math.max(a.level, b.level),
      awakened: Boolean(a.awakened || b.awakened),
      ownedSkinIds: Array.from(new Set([...a.ownedSkinIds, ...b.ownedSkinIds])),
    };
  }

  const pets = { ...primary.pets };
  for (const p of PETS) {
    const a = primary.pets[p.id];
    const b = secondary.pets[p.id];
    pets[p.id] = {
      unlocked: a.unlocked || b.unlocked,
      level: Math.max(a.level, b.level),
    };
  }

  const gear = { ...primary.gear };
  for (const g of GEAR_SLOTS) {
    gear[g.id] = {
      level: Math.max(primary.gear[g.id].level, secondary.gear[g.id].level),
      socketedStoneId: primary.gear[g.id].socketedStoneId ?? secondary.gear[g.id].socketedStoneId,
    };
  }

  const stones = { ...primary.stones };
  for (const s of POWER_STONES) {
    stones[s.id] = {
      level: Math.max(primary.stones[s.id].level, secondary.stones[s.id].level),
      shards: Math.max(primary.stones[s.id].shards, secondary.stones[s.id].shards),
    };
  }

  const merged: SaveData = {
    ...primary,
    gold: Math.max(local.gold, remote.gold),
    gems: Math.max(local.gems, remote.gems),
    trophies: Math.max(local.trophies, remote.trophies),
    accountLevel: Math.max(local.accountLevel, remote.accountLevel),
    matchesPlayed: Math.max(local.matchesPlayed, remote.matchesPlayed),
    wins: Math.max(local.wins, remote.wins),
    bestDungeonFloor: Math.max(local.bestDungeonFloor, remote.bestDungeonFloor),
    ownedAuraIds: Array.from(new Set([...local.ownedAuraIds, ...remote.ownedAuraIds])),
    earnedStarterPerkIds: Array.from(
      new Set([...local.earnedStarterPerkIds, ...remote.earnedStarterPerkIds]),
    ),
    claimedTrophyMilestones: Array.from(
      new Set([...local.claimedTrophyMilestones, ...remote.claimedTrophyMilestones]),
    ),
    heroes,
    pets,
    gear,
    stones,
  };
  const synced = syncLevelUnlocks(merged).next;
  persistSaveData(synced);
  return synced;
}

export function unlockHero(save: SaveData, heroId: HeroId): SaveData | null {
  const heroDef = getHeroDef(heroId);
  const progress = save.heroes[heroId];
  if (progress.unlocked) return null;
  if (heroDef.unlockLevelReq > 0 && save.accountLevel < heroDef.unlockLevelReq) return null;
  if (save.gold < heroDef.unlockCostGold) return null;
  if (save.trophies < heroDef.unlockTrophiesReq) return null;

  const next: SaveData = {
    ...save,
    gold: save.gold - heroDef.unlockCostGold,
    selectedHeroId: heroId,
    heroes: {
      ...save.heroes,
      [heroId]: {
        ...progress,
        unlocked: true,
      },
    },
  };
  persistSaveData(next);
  return next;
}

export function upgradeHero(save: SaveData, heroId: HeroId): SaveData | null {
  const progress = save.heroes[heroId];
  if (!progress.unlocked || progress.level >= 10) return null;
  const cost = getUpgradeCostGold(progress.level);
  if (save.gold < cost) return null;

  const baseNext: SaveData = {
    ...save,
    gold: save.gold - cost,
    heroes: {
      ...save.heroes,
      [heroId]: {
        ...progress,
        level: progress.level + 1,
      },
    },
  };
  const { next } = addAccountXp(baseNext, 45);
  persistSaveData(next);
  return next;
}

export function awakenHero(save: SaveData, heroId: HeroId): SaveData | null {
  const progress = save.heroes[heroId];
  if (!progress.unlocked || progress.level < 10 || progress.awakened) return null;
  const cost = getAwakeningCost();
  if (save.gold < cost.gold || save.gems < cost.gems) return null;

  const baseNext: SaveData = {
    ...save,
    gold: save.gold - cost.gold,
    gems: save.gems - cost.gems,
    heroes: {
      ...save.heroes,
      [heroId]: {
        ...progress,
        awakened: true,
      },
    },
  };
  const { next } = addAccountXp(baseNext, 120);
  persistSaveData(next);
  return next;
}

export function upgradeGearSlot(save: SaveData, slotId: GearSlotId): SaveData | null {
  const slot = save.gear[slotId];
  if (!slot || slot.level >= 10) return null;
  const cost = getGearUpgradeCost(slot.level);
  if (save.gold < cost.gold || save.gems < cost.gems) return null;

  const baseNext: SaveData = {
    ...save,
    gold: save.gold - cost.gold,
    gems: save.gems - cost.gems,
    gear: {
      ...save.gear,
      [slotId]: {
        ...slot,
        level: slot.level + 1,
      },
    },
  };
  const { next } = addAccountXp(baseNext, 35);
  persistSaveData(next);
  return next;
}

export function socketStoneInGear(
  save: SaveData,
  slotId: GearSlotId,
  stoneId: PowerStoneId | null,
): SaveData {
  const slot = save.gear[slotId];
  if (!slot) return save;
  const next: SaveData = {
    ...save,
    gear: {
      ...save.gear,
      [slotId]: {
        ...slot,
        socketedStoneId: stoneId,
      },
    },
  };
  persistSaveData(next);
  return next;
}

export function upgradePowerStone(save: SaveData, stoneId: PowerStoneId): SaveData | null {
  const st = save.stones[stoneId];
  if (!st || st.level >= 5) return null;
  const cost = getStoneFuseCost(st.level);
  if (st.shards < cost.shards || save.gold < cost.gold) return null;

  const baseNext: SaveData = {
    ...save,
    gold: save.gold - cost.gold,
    stones: {
      ...save.stones,
      [stoneId]: {
        level: st.level + 1,
        shards: st.shards - cost.shards,
      },
    },
  };
  const { next } = addAccountXp(baseNext, 40);
  persistSaveData(next);
  return next;
}

export function claimQuestChest(save: SaveData, questId: QuestId): SaveData | null {
  const def = QUEST_DEFS.find((q) => q.id === questId);
  const cur = save.quests[questId];
  if (!def || !cur) return null;
  const target = getQuestTarget(def, cur.tier);
  if (cur.progress < target) return null;

  const reward = getQuestReward(def, cur.tier);
  // Distribute stone shards across 2 random stones
  const nextStones = { ...save.stones };
  const stoneKeys = POWER_STONES.map((s) => s.id);
  for (let i = 0; i < reward.shards; i++) {
    const pick = stoneKeys[(cur.tier + i) % stoneKeys.length];
    nextStones[pick] = {
      ...nextStones[pick],
      shards: nextStones[pick].shards + 1,
    };
  }

  const baseNext: SaveData = {
    ...save,
    gold: save.gold + reward.gold,
    gems: save.gems + reward.gems,
    stones: nextStones,
    quests: {
      ...save.quests,
      [questId]: {
        progress: Math.max(0, cur.progress - target),
        tier: cur.tier + 1,
      },
    },
  };
  const { next } = addAccountXp(baseNext, reward.xp);
  persistSaveData(next);
  return next;
}

export function claimTrophyMilestone(save: SaveData, milestoneId: string): SaveData | null {
  const m = TROPHY_ROAD_MILESTONES.find((t) => t.id === milestoneId);
  if (!m) return null;
  if (save.trophies < m.trophiesRequired) return null;
  if (save.claimedTrophyMilestones.includes(milestoneId)) return null;

  const nextStones = { ...save.stones };
  const stoneKeys = POWER_STONES.map((s) => s.id);
  for (let i = 0; i < m.rewardShards; i++) {
    const pick = stoneKeys[i % stoneKeys.length];
    nextStones[pick] = {
      ...nextStones[pick],
      shards: nextStones[pick].shards + 1,
    };
  }

  const nextHeroes = { ...save.heroes };
  if (m.rewardSkinId) {
    const skin = SKINS.find((s) => s.id === m.rewardSkinId);
    if (skin && nextHeroes[skin.heroId]) {
      const prev = nextHeroes[skin.heroId];
      const owned = prev.ownedSkinIds.includes(skin.id)
        ? prev.ownedSkinIds
        : [...prev.ownedSkinIds, skin.id];
      nextHeroes[skin.heroId] = {
        ...prev,
        ownedSkinIds: owned,
      };
    }
  }

  const baseNext: SaveData = {
    ...save,
    gold: save.gold + m.rewardGold,
    gems: save.gems + m.rewardGems,
    stones: nextStones,
    heroes: nextHeroes,
    claimedTrophyMilestones: [...save.claimedTrophyMilestones, milestoneId],
  };
  const { next } = addAccountXp(baseNext, 75);
  persistSaveData(next);
  return next;
}

export function toggleStarterPerk(save: SaveData, perkId: string): SaveData {
  if (!save.earnedStarterPerkIds.includes(perkId)) return save;
  const maxSlots = getMaxStarterPerkSlots(save.accountLevel);
  const exists = save.equippedStarterPerkIds.includes(perkId);
  let nextEquipped: string[];
  if (exists) {
    nextEquipped = save.equippedStarterPerkIds.filter((id) => id !== perkId);
  } else if (save.equippedStarterPerkIds.length < maxSlots) {
    nextEquipped = [...save.equippedStarterPerkIds, perkId];
  } else {
    nextEquipped = [...save.equippedStarterPerkIds.slice(1), perkId];
  }
  const next: SaveData = {
    ...save,
    equippedStarterPerkIds: nextEquipped,
  };
  persistSaveData(next);
  return next;
}

export function buyOrEquipStarterPerk(save: SaveData, perkId: string): SaveData | null {
  if (!STARTER_PERK_POOL_IDS.includes(perkId)) return null;
  if (save.earnedStarterPerkIds.includes(perkId)) {
    return toggleStarterPerk(save, perkId);
  }
  const price = getStarterPerkShopPrice(perkId);
  if (save.gold < price.gold || save.gems < price.gems) return null;

  const maxSlots = getMaxStarterPerkSlots(save.accountLevel);
  const nextEquipped =
    save.equippedStarterPerkIds.length < maxSlots
      ? [...save.equippedStarterPerkIds, perkId]
      : save.equippedStarterPerkIds;

  const next: SaveData = {
    ...save,
    gold: save.gold - price.gold,
    gems: save.gems - price.gems,
    earnedStarterPerkIds: [...save.earnedStarterPerkIds, perkId],
    equippedStarterPerkIds: nextEquipped,
  };
  persistSaveData(next);
  return next;
}

export function buyOrEquipSkin(save: SaveData, skinId: string): SaveData | null {
  const skin = SKINS.find((s) => s.id === skinId);
  if (!skin) return null;
  const heroProg = save.heroes[skin.heroId];
  if (!heroProg.unlocked) return null;

  if (heroProg.ownedSkinIds.includes(skinId)) {
    const next: SaveData = {
      ...save,
      heroes: {
        ...save.heroes,
        [skin.heroId]: {
          ...heroProg,
          equippedSkinId: skinId,
        },
      },
    };
    persistSaveData(next);
    return next;
  }

  if (skin.trophyExclusive) return null;
  if (save.gold < skin.costGold || save.gems < skin.costGems) return null;
  const next: SaveData = {
    ...save,
    gold: save.gold - skin.costGold,
    gems: save.gems - skin.costGems,
    heroes: {
      ...save.heroes,
      [skin.heroId]: {
        ...heroProg,
        ownedSkinIds: [...heroProg.ownedSkinIds, skinId],
        equippedSkinId: skinId,
      },
    },
  };
  persistSaveData(next);
  return next;
}

export function buyOrEquipAura(
  save: SaveData,
  heroId: HeroId,
  auraId: string,
): SaveData | null {
  const aura = AURAS.find((a) => a.id === auraId);
  if (!aura) return null;
  const heroProg = save.heroes[heroId];
  if (!heroProg.unlocked) return null;

  if (save.ownedAuraIds.includes(auraId)) {
    const next: SaveData = {
      ...save,
      heroes: {
        ...save.heroes,
        [heroId]: {
          ...heroProg,
          equippedAuraId: auraId,
        },
      },
    };
    persistSaveData(next);
    return next;
  }

  if (save.gold < aura.costGold || save.gems < aura.costGems) return null;
  const next: SaveData = {
    ...save,
    gold: save.gold - aura.costGold,
    gems: save.gems - aura.costGems,
    ownedAuraIds: [...save.ownedAuraIds, auraId],
    heroes: {
      ...save.heroes,
      [heroId]: {
        ...heroProg,
        equippedAuraId: auraId,
      },
    },
  };
  persistSaveData(next);
  return next;
}

export function applyMatchRewards(
  save: SaveData,
  result: MatchResult,
): { next: SaveData; enrichedResult: MatchResult } {
  let earnedStarterPerkId: string | null = null;
  let nextEarnedPerks = save.earnedStarterPerkIds;
  const qualifiesForPerkReward = result.placement <= 3 || result.miniBossesKilled > 0;
  if (qualifiesForPerkReward) {
    const lockedPool = STARTER_PERK_POOL_IDS.filter(
      (id) => !save.earnedStarterPerkIds.includes(id),
    );
    if (lockedPool.length > 0) {
      earnedStarterPerkId = lockedPool[0];
      nextEarnedPerks = [...save.earnedStarterPerkIds, earnedStarterPerkId];
    }
  }

  // Distribute earned Power Stone shards
  const shardsToAdd =
    (result.stoneShardsEarned ?? 0) +
    (result.dungeonFloorCleared ?? 0) +
    (result.chestsOpened ?? 0) +
    (result.victory ? 2 : 1);
  const nextStones = { ...save.stones };
  const stoneKeys = POWER_STONES.map((s) => s.id);
  for (let i = 0; i < shardsToAdd; i++) {
    const pick = stoneKeys[(save.matchesPlayed + i) % stoneKeys.length];
    nextStones[pick] = {
      ...nextStones[pick],
      shards: nextStones[pick].shards + 1,
    };
  }

  // Advance Daily/Recurring Quests
  const nextQuests: SaveData['quests'] = {
    q_kills: {
      ...save.quests.q_kills,
      progress: save.quests.q_kills.progress + result.kills,
    },
    q_territories: {
      ...save.quests.q_territories,
      progress: save.quests.q_territories.progress + result.territoriesCaptured,
    },
    q_bosses: {
      ...save.quests.q_bosses,
      progress:
        save.quests.q_bosses.progress + result.miniBossesKilled + (result.bossesKilled ?? 0),
    },
    q_dungeon: {
      ...save.quests.q_dungeon,
      progress: save.quests.q_dungeon.progress + (result.dungeonFloorCleared ?? 0),
    },
    q_matches: {
      ...save.quests.q_matches,
      progress: save.quests.q_matches.progress + 1,
    },
    q_siege: {
      ...(save.quests.q_siege ?? { progress: 0, tier: 1 }),
      progress: (save.quests.q_siege?.progress ?? 0) + (result.cathedralWavesCleared ?? 0),
    },
    q_eclipse: {
      ...(save.quests.q_eclipse ?? { progress: 0, tier: 1 }),
      progress: (save.quests.q_eclipse?.progress ?? 0) + (result.eclipseBossesKilled ?? 0),
    },
  };

  // Apply active Royal Pass (+35% XP, +25% Gold) & 2x XP Elixir Booster
  const hasBooster = (save.settings.xpBoosterMatches ?? 0) > 0;
  const hasRoyalPass = Boolean(save.settings.royalPassActive);
  const rawXp = Math.max(0, result.accountXpEarned);
  const boosterBonus = hasBooster ? rawXp : 0;
  const passBonus = hasRoyalPass ? Math.round(rawXp * 0.35) : 0;
  const finalAccountXp = rawXp + boosterBonus + passBonus;
  const passGoldBonus = hasRoyalPass ? Math.round(result.goldEarned * 0.25) : 0;
  const totalMatchGold = result.goldEarned + passGoldBonus;

  const baseNext: SaveData = {
    ...save,
    gold: Math.max(0, save.gold + totalMatchGold),
    gems: Math.max(0, save.gems + result.gemsEarned),
    trophies: Math.max(0, save.trophies + result.trophiesDelta),
    matchesPlayed: save.matchesPlayed + 1,
    wins: save.wins + (result.placement === 1 ? 1 : 0),
    bestDungeonFloor: Math.max(
      save.bestDungeonFloor,
      Math.min(5, Math.max(result.dungeonFloorCleared ?? 0, result.cathedralWavesCleared ?? 0)),
    ),
    earnedStarterPerkIds: nextEarnedPerks,
    stones: nextStones,
    quests: nextQuests,
    settings: {
      ...save.settings,
      xpBoosterMatches: hasBooster ? Math.max(0, save.settings.xpBoosterMatches - 1) : 0,
    },
  };

  const { next, leveledUp, newlyUnlocked, levelUpGoldBonus, levelUpGemsBonus } = addAccountXp(
    baseNext,
    finalAccountXp,
  );
  persistSaveData(next);

  const bd = result.xpBreakdown ?? {
    base: Math.round(rawXp * 0.5),
    combat: Math.round(rawXp * 0.3),
    objectives: rawXp - Math.round(rawXp * 0.5) - Math.round(rawXp * 0.3),
    boosterBonus: 0,
    passBonus: 0,
  };

  return {
    next,
    enrichedResult: {
      ...result,
      goldEarned: totalMatchGold,
      accountXpEarned: finalAccountXp,
      xpBreakdown: {
        ...bd,
        boosterBonus,
        passBonus,
      },
      passGoldBonus,
      levelUpGoldBonus,
      levelUpGemsBonus,
      stoneShardsEarned: shardsToAdd,
      earnedStarterPerkId,
      unlockedHeroIds: newlyUnlocked,
      newAccountLevel: next.accountLevel,
      leveledUpAccount: leveledUp,
    },
  };
}

export function setSelectedHero(save: SaveData, heroId: HeroId): SaveData {
  const next = { ...save, selectedHeroId: heroId };
  persistSaveData(next);
  return next;
}

export function setSelectedMode(save: SaveData, modeId: GameModeId): SaveData {
  const next = { ...save, selectedModeId: modeId };
  persistSaveData(next);
  return next;
}

export function setSelectedArena(save: SaveData, arenaId: ArenaId): SaveData {
  const next = { ...save, selectedArenaId: arenaId };
  persistSaveData(next);
  return next;
}

export function updateGameSettings(save: SaveData, partial: Partial<GameSettings>): SaveData {
  const next: SaveData = {
    ...save,
    settings: {
      ...save.settings,
      ...partial,
    },
  };
  persistSaveData(next);
  return next;
}

export function unlockPet(save: SaveData, petId: PetId): SaveData | null {
  const petDef = getPetDef(petId);
  const progress = save.pets[petId];
  if (!progress || progress.unlocked) return null;
  if (save.gold < petDef.costGold || save.gems < petDef.costGems) return null;

  const next: SaveData = {
    ...save,
    gold: save.gold - petDef.costGold,
    gems: save.gems - petDef.costGems,
    selectedPetId: petId,
    pets: {
      ...save.pets,
      [petId]: {
        ...progress,
        unlocked: true,
      },
    },
  };
  persistSaveData(next);
  return next;
}

export function upgradePet(save: SaveData, petId: PetId): SaveData | null {
  const progress = save.pets[petId];
  if (!progress || !progress.unlocked || progress.level >= 10) return null;
  const cost = getPetUpgradeCostGold(progress.level);
  if (save.gold < cost) return null;

  const baseNext: SaveData = {
    ...save,
    gold: save.gold - cost,
    pets: {
      ...save.pets,
      [petId]: {
        ...progress,
        level: progress.level + 1,
      },
    },
  };
  const { next } = addAccountXp(baseNext, 30);
  persistSaveData(next);
  return next;
}

export function setSelectedPet(save: SaveData, petId: PetId | null): SaveData {
  if (petId !== null && !save.pets[petId]?.unlocked) return save;
  const next: SaveData = { ...save, selectedPetId: petId };
  persistSaveData(next);
  return next;
}

export function resetSaveData(): SaveData {
  const fresh = createDefaultSave();
  persistSaveData(fresh);
  return fresh;
}

// ============================================================
// MONETIZATION, ROYAL PASS, DAILY CHEST & MYSTERY LOOT ACTIONS
// ============================================================

function getTodayIsoKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function distributeStoneShards(stones: SaveData['stones'], amount: number, seedOffset: number): SaveData['stones'] {
  if (amount <= 0) return stones;
  const next = { ...stones };
  const keys = POWER_STONES.map((s) => s.id);
  for (let i = 0; i < amount; i++) {
    const k = keys[(seedOffset + i) % keys.length];
    next[k] = { ...next[k], shards: next[k].shards + 1 };
  }
  return next;
}

export function canClaimDailyReward(save: SaveData): boolean {
  return save.settings.dailyClaimDate !== getTodayIsoKey();
}

export function claimDailyReward(save: SaveData): { next: SaveData; dayIndex: number } | null {
  const today = getTodayIsoKey();
  if (save.settings.dailyClaimDate === today) return null;
  const nextStreak = (save.settings.dailyStreak % DAILY_REWARDS.length) + 1;
  const reward = DAILY_REWARDS[nextStreak - 1] ?? DAILY_REWARDS[0];

  const baseNext: SaveData = {
    ...save,
    gold: save.gold + reward.gold,
    gems: save.gems + reward.gems,
    stones: distributeStoneShards(save.stones, reward.shards, save.matchesPlayed + nextStreak),
    settings: {
      ...save.settings,
      dailyClaimDate: today,
      dailyStreak: nextStreak,
      xpBoosterMatches: Math.min(
        99,
        (save.settings.xpBoosterMatches ?? 0) + (reward.boosterMatches ?? 0),
      ),
    },
  };
  const { next } = addAccountXp(baseNext, 45);
  persistSaveData(next);
  return { next, dayIndex: nextStreak };
}

export function activateRoyalPass(save: SaveData): SaveData | null {
  if (save.settings.royalPassActive) return null;
  if (save.gems < ROYAL_PASS_COST_GEMS) return null;
  const next: SaveData = {
    ...save,
    gems: save.gems - ROYAL_PASS_COST_GEMS,
    settings: {
      ...save.settings,
      royalPassActive: true,
      xpBoosterMatches: Math.min(99, (save.settings.xpBoosterMatches ?? 0) + 5),
    },
  };
  persistSaveData(next);
  return next;
}

export function buyXpBooster(save: SaveData, currency: 'gold' | 'gems'): SaveData | null {
  if (currency === 'gold') {
    if (save.gold < XP_BOOSTER_COST_GOLD) return null;
    const next: SaveData = {
      ...save,
      gold: save.gold - XP_BOOSTER_COST_GOLD,
      settings: {
        ...save.settings,
        xpBoosterMatches: Math.min(99, (save.settings.xpBoosterMatches ?? 0) + XP_BOOSTER_MATCHES),
      },
    };
    persistSaveData(next);
    return next;
  }
  if (save.gems < XP_BOOSTER_COST_GEMS) return null;
  const next: SaveData = {
    ...save,
    gems: save.gems - XP_BOOSTER_COST_GEMS,
    settings: {
      ...save.settings,
      xpBoosterMatches: Math.min(99, (save.settings.xpBoosterMatches ?? 0) + XP_BOOSTER_MATCHES),
    },
  };
  persistSaveData(next);
  return next;
}

export function buyShopBundle(save: SaveData, bundleId: string): SaveData | null {
  const bundle = SHOP_BUNDLES.find((b) => b.id === bundleId);
  if (!bundle) return null;
  if (bundle.costCurrency === 'gold' && save.gold < bundle.costAmount) return null;
  if (bundle.costCurrency === 'gems' && save.gems < bundle.costAmount) return null;

  const next: SaveData = {
    ...save,
    gold:
      save.gold -
      (bundle.costCurrency === 'gold' ? bundle.costAmount : 0) +
      bundle.rewardGold,
    gems:
      save.gems -
      (bundle.costCurrency === 'gems' ? bundle.costAmount : 0) +
      bundle.rewardGems,
    stones: distributeStoneShards(save.stones, bundle.rewardShards, save.matchesPlayed + bundle.rewardGold),
    settings: {
      ...save.settings,
      xpBoosterMatches: Math.min(
        99,
        (save.settings.xpBoosterMatches ?? 0) + bundle.rewardBoosterMatches,
      ),
    },
  };
  persistSaveData(next);
  return next;
}

export function isPassTierClaimed(
  save: SaveData,
  tier: number,
  track: 'free' | 'premium',
): boolean {
  const bit = track === 'free' ? tier - 1 : 12 + (tier - 1);
  return Boolean((save.settings.passClaimedMask ?? 0) & (1 << bit));
}

export function claimRoyalPassTier(
  save: SaveData,
  tier: number,
  track: 'free' | 'premium',
): SaveData | null {
  const def = ROYAL_PASS_TIERS.find((t) => t.tier === tier);
  if (!def) return null;
  if (save.accountLevel < def.requiredLevel) return null;
  if (track === 'premium' && !save.settings.royalPassActive) return null;
  if (isPassTierClaimed(save, tier, track)) return null;

  const bit = track === 'free' ? tier - 1 : 12 + (tier - 1);
  const nextMask = (save.settings.passClaimedMask ?? 0) | (1 << bit);
  const goldGain = track === 'free' ? def.freeGold : def.premiumGold;
  const gemsGain = track === 'free' ? def.freeGems : def.premiumGems;
  const shardsGain = track === 'free' ? def.freeShards : def.premiumShards;
  const boosterGain = track === 'premium' ? (def.premiumBoosterMatches ?? 0) : 0;

  const next: SaveData = {
    ...save,
    gold: save.gold + goldGain,
    gems: save.gems + gemsGain,
    stones: distributeStoneShards(save.stones, shardsGain, tier * 7),
    settings: {
      ...save.settings,
      passClaimedMask: nextMask,
      xpBoosterMatches: Math.min(99, (save.settings.xpBoosterMatches ?? 0) + boosterGain),
    },
  };
  persistSaveData(next);
  return next;
}

export function openMysteryChest(
  save: SaveData,
  chestId: MysteryChestId,
): { next: SaveData; result: ChestOpenResult } | null {
  const isRoyal = chestId === 'chest_royal';
  if (isRoyal && save.gems < ROYAL_CHEST_COST_GEMS) return null;
  if (!isRoyal && save.gold < BRONZE_CHEST_COST_GOLD) return null;

  const currentPity = save.settings.chestPityCount ?? 0;
  const roll = Math.random();
  const hitPity = isRoyal && currentPity >= 4;
  const cosmeticRoll = hitPity || (isRoyal ? roll < 0.34 : roll < 0.14);

  let goldGain = isRoyal ? 320 + Math.floor(Math.random() * 240) : 140 + Math.floor(Math.random() * 140);
  let gemsGain = isRoyal ? 6 + Math.floor(Math.random() * 10) : roll > 0.65 ? 4 : 2;
  let shardsGain = isRoyal ? 6 + Math.floor(Math.random() * 5) : 3 + Math.floor(Math.random() * 3);
  let boosterGain = isRoyal && roll > 0.58 ? 2 : !isRoyal && roll > 0.8 ? 1 : 0;

  let nextHeroes = save.heroes;
  let nextOwnedAuras = save.ownedAuraIds;
  let unlockedSkinName: string | undefined;
  let unlockedAuraName: string | undefined;
  let nextPity = isRoyal ? currentPity + 1 : currentPity;

  if (cosmeticRoll) {
    // Find unowned non-exclusive skins for unlocked heroes first, then any unowned aura
    const candidateSkins = SKINS.filter(
      (sk) =>
        !sk.trophyExclusive &&
        (sk.costGold > 0 || sk.costGems > 0) &&
        save.heroes[sk.heroId]?.unlocked &&
        !save.heroes[sk.heroId].ownedSkinIds.includes(sk.id),
    );
    const candidateAuras = AURAS.filter(
      (a) => a.id !== 'aura_none' && !save.ownedAuraIds.includes(a.id),
    );
    if (candidateSkins.length > 0 && (Math.random() < 0.65 || candidateAuras.length === 0)) {
      const pick = candidateSkins[Math.floor(Math.random() * candidateSkins.length)];
      const hp = save.heroes[pick.heroId];
      nextHeroes = {
        ...save.heroes,
        [pick.heroId]: {
          ...hp,
          ownedSkinIds: [...hp.ownedSkinIds, pick.id],
        },
      };
      unlockedSkinName = pick.name;
      nextPity = 0;
    } else if (candidateAuras.length > 0) {
      const pick = candidateAuras[Math.floor(Math.random() * candidateAuras.length)];
      nextOwnedAuras = [...save.ownedAuraIds, pick.id];
      unlockedAuraName = pick.name;
      nextPity = 0;
    } else {
      // Duplicate protection: generous Gold + Gems jackpot!
      goldGain += isRoyal ? 550 : 250;
      gemsGain += isRoyal ? 18 : 6;
      nextPity = 0;
    }
  }

  const baseNext: SaveData = {
    ...save,
    gold: save.gold - (isRoyal ? 0 : BRONZE_CHEST_COST_GOLD) + goldGain,
    gems: save.gems - (isRoyal ? ROYAL_CHEST_COST_GEMS : 0) + gemsGain,
    heroes: nextHeroes,
    ownedAuraIds: nextOwnedAuras,
    stones: distributeStoneShards(save.stones, shardsGain, save.matchesPlayed + goldGain),
    settings: {
      ...save.settings,
      chestPityCount: Math.min(5, nextPity),
      xpBoosterMatches: Math.min(99, (save.settings.xpBoosterMatches ?? 0) + boosterGain),
    },
  };
  const { next } = addAccountXp(baseNext, isRoyal ? 55 : 25);
  persistSaveData(next);

  return {
    next,
    result: {
      chestId,
      gold: goldGain,
      gems: gemsGain,
      shards: shardsGain,
      boosterMatches: boosterGain,
      unlockedSkinName,
      unlockedAuraName,
      wasPity: hitPity,
    },
  };
}


