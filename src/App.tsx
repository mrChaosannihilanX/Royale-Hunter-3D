import type { User } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CloudLeaderboardModal } from './components/CloudLeaderboardModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GearModal } from './components/GearModal';
import { MatchHUD } from './components/MatchHUD';
import { OptionsModal } from './components/OptionsModal';
import { GameOverModal, PauseModal } from './components/PauseAndEndModals';
import { PerkDraftModal } from './components/PerkDraftModal';
import { PetsModal } from './components/PetsModal';
import { QuestsAndPassModal } from './components/QuestsAndPassModal';
import { RelicShopModal } from './components/RelicShopModal';
import { SelectionMenuModal, type SelectionTab } from './components/SelectionMenuModal';
import { ShopModal } from './components/ShopModal';
import { StarterPerksModal } from './components/StarterPerksModal';
import { TitleOverlay } from './components/TitleOverlay';
import { soundSynth } from './game/audio';
import { CrownHuntEngine } from './game/engine';
import {
  loadCloudSave,
  signInWithGoogle,
  signOutGoogle,
  subscribeAuth,
  subscribeGlobalLeaderboard,
  syncCloudProgress,
} from './game/firebase';
import {
  activateRoyalPass,
  applyMatchRewards,
  awakenHero,
  buyOrEquipAura,
  buyOrEquipSkin,
  buyOrEquipStarterPerk,
  buyShopBundle,
  buyXpBooster,
  claimDailyReward,
  claimQuestChest,
  claimRoyalPassTier,
  claimTrophyMilestone,
  loadSaveData,
  mergeCloudSave,
  openMysteryChest,
  persistSaveData,
  resetSaveData,
  setSelectedArena,
  setSelectedHero,
  setSelectedMode,
  setSelectedPet,
  socketStoneInGear,
  toggleStarterPerk,
  unlockHero,
  unlockPet,
  updateGameSettings,
  upgradeGearSlot,
  upgradeHero,
  upgradePet,
  upgradePowerStone,
} from './game/storage';
import type {
  ArenaId,
  ChestOpenResult,
  GameModeId,
  GameSettings,
  GearSlotId,
  GlobalLeaderboardEntry,
  HUDState,
  HeroId,
  MatchResult,
  MysteryChestId,
  PerkDefinition,
  PetId,
  PowerStoneId,
  QuestId,
  SaveData,
  ScreenPhase,
} from './game/types';

function CrownHuntApp() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CrownHuntEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => {
    const loaded = loadSaveData();
    soundSynth.setMuted(loaded.muted);
    soundSynth.setVolume(loaded.settings.sfxVolume);
    soundSynth.setMusicVolume(loaded.settings.musicVolume);
    soundSynth.setHapticsEnabled(loaded.settings.hapticsEnabled);
    return loaded;
  });
  const [phase, setPhase] = useState<ScreenPhase>('title');
  const [activeSubModal, setActiveSubModal] = useState<
    'none' | 'selection' | 'pets' | 'gear' | 'quests' | 'cloud' | 'shop' | 'starterPerks' | 'options'
  >('none');
  const [selectionTab, setSelectionTab] = useState<SelectionTab>('heroes');
  const [pauseOptionsOpen, setPauseOptionsOpen] = useState(false);
  const [relicShopOpen, setRelicShopOpen] = useState(false);
  const [inspectedHeroId, setInspectedHeroId] = useState<HeroId>(save.selectedHeroId);
  const [inspectedPetId, setInspectedPetId] = useState<PetId>(
    save.selectedPetId ?? 'pet_dragon',
  );
  const [hud, setHud] = useState<HUDState | null>(null);
  const [perkOptions, setPerkOptions] = useState<PerkDefinition[]>([]);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);

  // Firebase Auth, Cloud Sync & Global Leaderboard state
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [leaderboard, setLeaderboard] = useState<GlobalLeaderboardEntry[]>([]);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);

  const saveRef = useRef(save);
  saveRef.current = save;

  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const cloudUserRef = useRef<User | null>(null);
  cloudUserRef.current = cloudUser;

  const pushToCloud = useCallback(async (targetUser: User | null, nextSave: SaveData) => {
    if (!targetUser) return;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      await syncCloudProgress(targetUser, nextSave);
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('error');
      setSyncError(
        err instanceof Error ? err.message : 'Eroare la sincronizarea cu Firebase Cloud.',
      );
    }
  }, []);

  // Subscribe to Firebase Auth
  useEffect(() => {
    const unsubAuth = subscribeAuth((user) => {
      setCloudUser(user);
      if (user) {
        setSyncStatus('syncing');
        setSyncError(null);
        loadCloudSave(user.uid)
          .then((remote) => {
            if (remote) {
              const merged = mergeCloudSave(saveRef.current, remote);
              persistSaveData(merged);
              setSave(merged);
              engineRef.current?.updateShowcaseHero(merged);
              return syncCloudProgress(user, merged);
            }
            return syncCloudProgress(user, saveRef.current);
          })
          .then(() => setSyncStatus('synced'))
          .catch((err) => {
            setSyncStatus('error');
            setSyncError(
              err instanceof Error ? err.message : 'Nu s-a putut sincroniza profilul Cloud.',
            );
          });
      } else {
        setSyncStatus('idle');
        setLeaderboard([]);
      }
    });

    return () => {
      unsubAuth();
    };
  }, []);

  // Only attach Global Leaderboard listener when authenticated (satisfies firestore.rules isSignedIn())
  useEffect(() => {
    if (!cloudUser) {
      setLeaderboard([]);
      return;
    }
    const unsubLb = subscribeGlobalLeaderboard(
      (entries) => setLeaderboard(entries),
      (err) => {
        setSyncError(
          err instanceof Error ? err.message : 'Nu s-a putut încărca clasamentul global.',
        );
      },
    );
    return () => {
      unsubLb();
    };
  }, [cloudUser]);

  // Mount Three.js 3D Engine
  useEffect(() => {
    const mount = mountRef.current;
    const overlay = overlayCanvasRef.current;
    if (!mount || !overlay) return;

    const engine = new CrownHuntEngine(mount, overlay, saveRef.current, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onLevelUpDraft: (options) => {
        setRelicShopOpen(false);
        setPerkOptions(options);
        setPhase('levelup');
      },
      onMatchEnd: (result) => {
        setRelicShopOpen(false);
        const { next, enrichedResult } = applyMatchRewards(saveRef.current, result);
        setSave(next);
        setMatchResult(enrichedResult);
        setPhase('gameover');
        void pushToCloud(cloudUserRef.current, next);
      },
      onPauseRequest: () => {
        setRelicShopOpen(false);
        setPhase((cur) => {
          if (cur === 'playing') {
            engine.setPhase('paused');
            return 'paused';
          }
          if (cur === 'paused') {
            engine.setPhase('playing');
            return 'playing';
          }
          return cur;
        });
      },
      onRelicShopToggle: () => {
        if (phaseRef.current === 'playing') {
          setRelicShopOpen((prev) => !prev);
        }
      },
    });

    engineRef.current = engine;
    soundSynth.setMusicMode('menu');
    return () => {
      soundSynth.setMusicMode('silent');
      engine.dispose();
      engineRef.current = null;
    };
  }, [pushToCloud]);

  const startMatch = useCallback(() => {
    const currentSave = saveRef.current;
    soundSynth.playClick();
    setActiveSubModal('none');
    setRelicShopOpen(false);
    setMatchResult(null);
    setPhase('playing');
    engineRef.current?.startMatch(
      currentSave,
      currentSave.selectedModeId,
      currentSave.selectedArenaId,
    );
  }, []);

  const handleCloseSubModal = useCallback(() => {
    soundSynth.playClick();
    setActiveSubModal('none');
    setInspectedHeroId(saveRef.current.selectedHeroId);
    setInspectedPetId(saveRef.current.selectedPetId ?? 'pet_dragon');
    engineRef.current?.setShowcaseFocus('lobby');
    engineRef.current?.updateShowcaseHero(saveRef.current);
  }, []);

  // Keep 3D showcase pedestal camera framed cleanly for lobby vs split selection menu
  useEffect(() => {
    if (phase !== 'title') return;
    const isSplitDrawer =
      activeSubModal === 'selection' || activeSubModal === 'pets' || activeSubModal === 'shop';
    engineRef.current?.setShowcaseFocus(isSplitDrawer ? 'selection' : 'lobby');
  }, [phase, activeSubModal]);

  // Enter / Space on Title screen starts match (unless modal open or a UI control is focused)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current === 'title' && activeSubModal !== 'none') {
        if (e.key === 'Escape') {
          e.preventDefault();
          handleCloseSubModal();
        }
      } else if (phaseRef.current === 'title' && activeSubModal === 'none') {
        if (e.key === 'Enter' || e.code === 'Space') {
          const target = e.target as HTMLElement | null;
          if (
            target &&
            (target.tagName === 'BUTTON' ||
              target.tagName === 'INPUT' ||
              target.tagName === 'A' ||
              target.tagName === 'SELECT')
          ) {
            return;
          }
          e.preventDefault();
          startMatch();
        }
      } else if (phaseRef.current === 'paused' && e.key === 'Escape') {
        e.preventDefault();
        if (pauseOptionsOpen) {
          setPauseOptionsOpen(false);
        } else {
          engineRef.current?.setPhase('playing');
          setPhase('playing');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSubModal, pauseOptionsOpen, startMatch, handleCloseSubModal]);

  const handleSelectMode = (modeId: GameModeId) => {
    soundSynth.playClick();
    setSave((prev) => setSelectedMode(prev, modeId));
  };

  const handleSelectArena = (arenaId: ArenaId) => {
    soundSynth.playClick();
    setSave((prev) => setSelectedArena(prev, arenaId));
    engineRef.current?.setArena(arenaId);
  };

  const handleSelectHero = (heroId: HeroId) => {
    soundSynth.playClick();
    setInspectedHeroId(heroId);
    const curSave = saveRef.current;
    const prog = curSave.heroes[heroId];
    engineRef.current?.previewShowcaseHero(
      heroId,
      prog.equippedSkinId,
      prog.equippedAuraId,
      Boolean(prog.awakened),
    );

    if (prog.unlocked) {
      setSave((prev) => setSelectedHero(prev, heroId));
    }
  };

  const handleUnlockHero = (heroId: HeroId) => {
    setSave((prev) => {
      const next = unlockHero(prev, heroId);
      if (!next) return prev;
      soundSynth.playLevelUp();
      setInspectedHeroId(heroId);
      engineRef.current?.updateShowcaseHero(next);
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleUpgradeHero = (heroId: HeroId) => {
    setSave((prev) => {
      const next = upgradeHero(prev, heroId);
      if (!next) return prev;
      soundSynth.playLevelUp();
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleAwakenHero = (heroId: HeroId) => {
    setSave((prev) => {
      const next = awakenHero(prev, heroId);
      if (!next) return prev;
      soundSynth.playUltimate();
      soundSynth.triggerHaptic('boss');
      const p = next.heroes[heroId];
      engineRef.current?.previewShowcaseHero(
        heroId,
        p.equippedSkinId,
        p.equippedAuraId,
        Boolean(p.awakened),
      );
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleUpgradeGear = (slotId: GearSlotId) => {
    setSave((prev) => {
      const next = upgradeGearSlot(prev, slotId);
      if (!next) return prev;
      soundSynth.playLevelUp();
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleSocketStone = (slotId: GearSlotId, stoneId: PowerStoneId | null) => {
    setSave((prev) => {
      const next = socketStoneInGear(prev, slotId, stoneId);
      soundSynth.playClick();
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleUpgradeStone = (stoneId: PowerStoneId) => {
    setSave((prev) => {
      const next = upgradePowerStone(prev, stoneId);
      if (!next) return prev;
      soundSynth.playLevelUp();
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleClaimQuest = (questId: QuestId) => {
    setSave((prev) => {
      const next = claimQuestChest(prev, questId);
      if (!next) return prev;
      soundSynth.playChestOpen();
      soundSynth.triggerHaptic('chest');
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleClaimTrophyMilestone = (milestoneId: string) => {
    setSave((prev) => {
      const next = claimTrophyMilestone(prev, milestoneId);
      if (!next) return prev;
      soundSynth.playChestOpen();
      soundSynth.triggerHaptic('chest');
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleClaimDaily = () => {
    setSave((prev) => {
      const res = claimDailyReward(prev);
      if (!res) return prev;
      soundSynth.playChestOpen();
      soundSynth.triggerHaptic('chest');
      void pushToCloud(cloudUserRef.current, res.next);
      return res.next;
    });
  };

  const handleActivateRoyalPass = () => {
    setSave((prev) => {
      const next = activateRoyalPass(prev);
      if (!next) return prev;
      soundSynth.playUltimate();
      soundSynth.triggerHaptic('boss');
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleBuyXpBooster = (currency: 'gold' | 'gems') => {
    setSave((prev) => {
      const next = buyXpBooster(prev, currency);
      if (!next) return prev;
      soundSynth.playLevelUp();
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleBuyBundle = (bundleId: string) => {
    setSave((prev) => {
      const next = buyShopBundle(prev, bundleId);
      if (!next) return prev;
      soundSynth.playChestOpen();
      soundSynth.triggerHaptic('chest');
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleOpenMysteryChest = (chestId: MysteryChestId): ChestOpenResult | null => {
    const outcome = openMysteryChest(saveRef.current, chestId);
    if (!outcome) return null;
    soundSynth.playChestOpen();
    soundSynth.triggerHaptic('chest');
    setSave(outcome.next);
    void pushToCloud(cloudUserRef.current, outcome.next);
    return outcome.result;
  };

  const handleClaimPassTier = (tier: number, track: 'free' | 'premium') => {
    setSave((prev) => {
      const next = claimRoyalPassTier(prev, tier, track);
      if (!next) return prev;
      soundSynth.playChestOpen();
      soundSynth.triggerHaptic('chest');
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleSignInGoogle = async () => {
    soundSynth.playClick();
    setSyncError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setSyncError(
        err instanceof Error
          ? err.message
          : 'Autentificarea Google a fost anulată sau blocată de browser.',
      );
    }
  };

  const handleSignOutGoogle = async () => {
    soundSynth.playClick();
    await signOutGoogle();
    setCloudUser(null);
    setSyncStatus('idle');
  };

  const handleBuyOrEquipSkin = (skinId: string) => {
    setSave((prev) => {
      const next = buyOrEquipSkin(prev, skinId);
      if (!next) return prev;
      soundSynth.playClick();
      const p = next.heroes[inspectedHeroId];
      engineRef.current?.previewShowcaseHero(
        inspectedHeroId,
        p.equippedSkinId,
        p.equippedAuraId,
        Boolean(p.awakened),
      );
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleBuyOrEquipAura = (heroId: HeroId, auraId: string) => {
    setSave((prev) => {
      const next = buyOrEquipAura(prev, heroId, auraId);
      if (!next) return prev;
      soundSynth.playClick();
      const p = next.heroes[heroId];
      engineRef.current?.previewShowcaseHero(
        heroId,
        p.equippedSkinId,
        p.equippedAuraId,
        Boolean(p.awakened),
      );
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleBuyOrEquipStarterPerk = (perkId: string) => {
    setSave((prev) => {
      const next = buyOrEquipStarterPerk(prev, perkId);
      if (!next) return prev;
      soundSynth.playClick();
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleToggleStarterPerk = (perkId: string) => {
    soundSynth.playClick();
    setSave((prev) => toggleStarterPerk(prev, perkId));
  };

  const handleInspectPet = (petId: PetId) => {
    soundSynth.playClick();
    setInspectedPetId(petId);
    const lv = saveRef.current.pets[petId]?.level ?? 1;
    engineRef.current?.previewShowcasePet(petId, lv);
  };

  const handleEquipPet = (petId: PetId | null) => {
    soundSynth.playClick();
    setSave((prev) => {
      const next = setSelectedPet(prev, petId);
      const lv = next.selectedPetId ? next.pets[next.selectedPetId]?.level ?? 1 : 1;
      engineRef.current?.previewShowcasePet(next.selectedPetId, lv);
      return next;
    });
  };

  const handleUnlockPet = (petId: PetId) => {
    setSave((prev) => {
      const next = unlockPet(prev, petId);
      if (!next) return prev;
      soundSynth.playLevelUp();
      setInspectedPetId(petId);
      engineRef.current?.previewShowcasePet(petId, next.pets[petId]?.level ?? 1);
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleUpgradePet = (petId: PetId) => {
    setSave((prev) => {
      const next = upgradePet(prev, petId);
      if (!next) return prev;
      soundSynth.playLevelUp();
      engineRef.current?.previewShowcasePet(petId, next.pets[petId]?.level ?? 1);
      void pushToCloud(cloudUserRef.current, next);
      return next;
    });
  };

  const handleToggleMute = () => {
    setSave((prev) => {
      const nextMuted = !prev.muted;
      soundSynth.setMuted(nextMuted);
      const next = { ...prev, muted: nextMuted };
      persistSaveData(next);
      return next;
    });
  };

  const handleUpdateSettings = (partial: Partial<GameSettings>) => {
    setSave((prev) => {
      const next = updateGameSettings(prev, partial);
      soundSynth.setVolume(next.settings.sfxVolume);
      soundSynth.setMusicVolume(next.settings.musicVolume);
      soundSynth.setHapticsEnabled(next.settings.hapticsEnabled);
      engineRef.current?.applySettings(next.settings);
      return next;
    });
  };

  const handleResetProgress = () => {
    soundSynth.playClick();
    const fresh = resetSaveData();
    soundSynth.setMuted(fresh.muted);
    soundSynth.setVolume(fresh.settings.sfxVolume);
    soundSynth.setMusicVolume(fresh.settings.musicVolume);
    soundSynth.setHapticsEnabled(fresh.settings.hapticsEnabled);
    setSave(fresh);
    setInspectedHeroId(fresh.selectedHeroId);
    setInspectedPetId(fresh.selectedPetId ?? 'pet_dragon');
    engineRef.current?.applySettings(fresh.settings);
    engineRef.current?.setArena(fresh.selectedArenaId);
    engineRef.current?.updateShowcaseHero(fresh);
    setActiveSubModal('none');
  };

  const handlePickPerk = (perkId: string) => {
    setPhase('playing');
    engineRef.current?.applyPlayerPerk(perkId);
  };

  const handleReturnToTitle = () => {
    soundSynth.playClick();
    setPauseOptionsOpen(false);
    setRelicShopOpen(false);
    setMatchResult(null);
    setPhase('title');
    engineRef.current?.setPhase('title');
    engineRef.current?.updateShowcaseHero(saveRef.current);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#090d16]">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Synchronized 2D HUD Overlay Canvas (Healthbars, Floating Damage) */}
      <canvas
        ref={overlayCanvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Title Screen & Hub */}
      {phase === 'title' &&
        activeSubModal !== 'selection' &&
        activeSubModal !== 'pets' &&
        activeSubModal !== 'shop' && (
        <TitleOverlay
          save={save}
          cloudUserName={cloudUser ? cloudUser.displayName || 'Conectat' : null}
          onStartMatch={startMatch}
          onOpenHeroSelection={() => {
            soundSynth.playClick();
            setInspectedHeroId(save.selectedHeroId);
            setSelectionTab('heroes');
            setActiveSubModal('selection');
          }}
          onOpenArenaSelection={() => {
            soundSynth.playClick();
            setSelectionTab('arenas');
            setActiveSubModal('selection');
          }}
          onOpenPets={() => {
            soundSynth.playClick();
            const petToShow = save.selectedPetId ?? 'pet_dragon';
            setInspectedPetId(petToShow);
            const lv = save.pets[petToShow]?.level ?? 1;
            engineRef.current?.previewShowcasePet(petToShow, lv);
            setActiveSubModal('pets');
          }}
          onOpenGear={() => {
            soundSynth.playClick();
            setActiveSubModal('gear');
          }}
          onOpenQuests={() => {
            soundSynth.playClick();
            setActiveSubModal('quests');
          }}
          onOpenCloud={() => {
            soundSynth.playClick();
            setActiveSubModal('cloud');
          }}
          onOpenShop={() => {
            soundSynth.playClick();
            setInspectedHeroId(save.selectedHeroId);
            setActiveSubModal('shop');
          }}
          onOpenStarterPerks={() => {
            soundSynth.playClick();
            setActiveSubModal('starterPerks');
          }}
          onOpenOptions={() => {
            soundSynth.playClick();
            setActiveSubModal('options');
          }}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Gear & Power Stones Modal */}
      {phase === 'title' && activeSubModal === 'gear' && (
        <GearModal
          save={save}
          onUpgradeGear={handleUpgradeGear}
          onSocketStone={handleSocketStone}
          onUpgradeStone={handleUpgradeStone}
          onClose={handleCloseSubModal}
        />
      )}

      {/* Quests, Chests, Royal Pass & Trophy Road Modal */}
      {phase === 'title' && activeSubModal === 'quests' && (
        <QuestsAndPassModal
          save={save}
          onClaimQuest={handleClaimQuest}
          onClaimTrophyMilestone={handleClaimTrophyMilestone}
          onClaimPassTier={handleClaimPassTier}
          onActivateRoyalPass={handleActivateRoyalPass}
          onClose={handleCloseSubModal}
        />
      )}

      {/* Firebase Cloud Save & Global Leaderboard Modal */}
      {phase === 'title' && activeSubModal === 'cloud' && (
        <CloudLeaderboardModal
          user={cloudUser}
          save={save}
          leaderboard={leaderboard}
          syncStatus={syncStatus}
          syncError={syncError}
          onSignIn={() => void handleSignInGoogle()}
          onSignOut={() => void handleSignOutGoogle()}
          onManualSync={() => void pushToCloud(cloudUser, save)}
          onClose={handleCloseSubModal}
        />
      )}

      {/* Starter Perks Loadout Modal */}
      {phase === 'title' && activeSubModal === 'starterPerks' && (
        <StarterPerksModal
          save={save}
          onClose={handleCloseSubModal}
          onToggleStarterPerk={handleToggleStarterPerk}
        />
      )}

      {/* Options & Settings Modal (Title Screen) */}
      {phase === 'title' && activeSubModal === 'options' && (
        <OptionsModal
          settings={save.settings}
          muted={save.muted}
          inMatch={false}
          onUpdateSettings={handleUpdateSettings}
          onToggleMute={handleToggleMute}
          onResetProgress={handleResetProgress}
          onClose={handleCloseSubModal}
        />
      )}

      {/* Dedicated Separate Selection Menu (Heroes + Arenas & Modes) */}
      {phase === 'title' && activeSubModal === 'selection' && (
        <SelectionMenuModal
          save={save}
          activeTab={selectionTab}
          inspectedHeroId={inspectedHeroId}
          onChangeTab={(tab) => {
            soundSynth.playClick();
            setSelectionTab(tab);
          }}
          onClose={handleCloseSubModal}
          onStartMatch={startMatch}
          onSelectHero={handleSelectHero}
          onUnlockHero={handleUnlockHero}
          onUpgradeHero={handleUpgradeHero}
          onAwakenHero={handleAwakenHero}
          onSelectArena={handleSelectArena}
          onSelectMode={handleSelectMode}
          onPreviewPower={(hId, kind) =>
            engineRef.current?.previewHeroPower(hId, kind)
          }
          onPreviewResonance={(hId) =>
            engineRef.current?.previewHeroResonance(hId)
          }
        />
      )}

      {/* 3D Companion Pets Modal */}
      {phase === 'title' && activeSubModal === 'pets' && (
        <PetsModal
          save={save}
          inspectedPetId={inspectedPetId}
          onClose={handleCloseSubModal}
          onInspectPet={handleInspectPet}
          onEquipPet={handleEquipPet}
          onUnlockPet={handleUnlockPet}
          onUpgradePet={handleUpgradePet}
          onPreviewPetPower={(pId) => engineRef.current?.previewPetPower(pId)}
        />
      )}

      {/* Visual Customization, Chests, Royal Pass & Perks Shop Modal */}
      {phase === 'title' && activeSubModal === 'shop' && (
        <ShopModal
          save={save}
          inspectedHeroId={inspectedHeroId}
          onClose={handleCloseSubModal}
          onSelectHero={handleSelectHero}
          onBuyOrEquipSkin={handleBuyOrEquipSkin}
          onBuyOrEquipAura={handleBuyOrEquipAura}
          onBuyOrEquipStarterPerk={handleBuyOrEquipStarterPerk}
          onClaimDaily={handleClaimDaily}
          onActivateRoyalPass={handleActivateRoyalPass}
          onBuyXpBooster={handleBuyXpBooster}
          onBuyBundle={handleBuyBundle}
          onOpenMysteryChest={handleOpenMysteryChest}
          onPreviewLook={(hId, sId, aId) =>
            engineRef.current?.previewShowcaseHero(hId, sId, aId)
          }
        />
      )}

      {/* Active Match HUD */}
      {(phase === 'playing' || phase === 'paused' || phase === 'levelup') && hud && (
        <MatchHUD
          hud={hud}
          modeId={save.selectedModeId}
          heroId={save.selectedHeroId}
          lang={save.settings.language}
          muted={save.muted}
          showRadar={save.settings.showRadar}
          relicShopOpen={relicShopOpen}
          onToggleMute={handleToggleMute}
          onPause={() => {
            setRelicShopOpen(false);
            setPauseOptionsOpen(false);
            engineRef.current?.setPhase('paused');
            setPhase('paused');
          }}
          onOpenRelicShop={() => {
            if (phase === 'playing') {
              soundSynth.playClick();
              setRelicShopOpen((prev) => !prev);
            }
          }}
          onDash={() => engineRef.current?.triggerDash()}
          onSkill={() => engineRef.current?.triggerSkill()}
          onUltimate={() => engineRef.current?.triggerUltimate()}
          onTimeRift={() => engineRef.current?.triggerTimeRift()}
          onJoystickMove={(nx, nz) => engineRef.current?.setVirtualJoystick(nx, nz)}
        />
      )}

      {/* In-Match Gothic Relic Shop Modal ([B] or HUD Button) */}
      {phase === 'playing' && relicShopOpen && hud && (
        <RelicShopModal
          lang={save.settings.language}
          matchGold={hud.matchGold}
          ownedRelicIds={hud.ownedRelicIds}
          onBuyRelic={(relicId) => {
            engineRef.current?.buyMatchRelic(relicId);
          }}
          onClose={() => setRelicShopOpen(false)}
        />
      )}

      {/* In-Match Level-Up Perk Draft */}
      {phase === 'levelup' && hud && (
        <PerkDraftModal
          lang={save.settings.language}
          level={hud.level}
          options={perkOptions}
          activePerks={hud.activePerks}
          onPick={handlePickPerk}
        />
      )}

      {/* Pause Modal */}
      {phase === 'paused' && !pauseOptionsOpen && (
        <PauseModal
          lang={save.settings.language}
          onResume={() => {
            engineRef.current?.setPhase('playing');
            setPhase('playing');
          }}
          onOpenOptions={() => {
            soundSynth.playClick();
            setPauseOptionsOpen(true);
          }}
          onQuit={handleReturnToTitle}
        />
      )}

      {/* Options Modal during Pause */}
      {phase === 'paused' && pauseOptionsOpen && (
        <OptionsModal
          settings={save.settings}
          muted={save.muted}
          inMatch={true}
          onUpdateSettings={handleUpdateSettings}
          onToggleMute={handleToggleMute}
          onClose={() => {
            soundSynth.playClick();
            setPauseOptionsOpen(false);
          }}
        />
      )}

      {/* Match Results / Victory Modal */}
      {phase === 'gameover' && matchResult && (
        <GameOverModal
          lang={save.settings.language}
          result={matchResult}
          onPlayAgain={startMatch}
          onReturnTitle={handleReturnToTitle}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CrownHuntApp />
    </ErrorBoundary>
  );
}
