import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Cloud,
  Coins,
  Compass,
  Crown,
  Gem,
  Gift,
  Hammer,
  Palette,
  PawPrint,
  Play,
  RotateCw,
  Settings,
  Shield,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  GAME_MODES,
  QUEST_DEFS,
  ROYAL_PASS_TIERS,
  TROPHY_ROAD_MILESTONES,
  getAccountRankTier,
  getAccountXpRequired,
  getArenaDef,
  getHeroDef,
  getMaxStarterPerkSlots,
  getPetDef,
  getQuestTarget,
} from '../game/data';
import {
  localizeArena,
  localizeMode,
  localizePet,
  localizeRole,
  t,
} from '../game/i18n';
import { canClaimDailyReward, isPassTierClaimed } from '../game/storage';
import type { SaveData } from '../game/types';

interface TitleOverlayProps {
  save: SaveData;
  cloudUserName: string | null;
  onStartMatch: () => void;
  onOpenHeroSelection: () => void;
  onOpenArenaSelection: () => void;
  onOpenPets: () => void;
  onOpenGear: () => void;
  onOpenQuests: () => void;
  onOpenCloud: () => void;
  onOpenShop: () => void;
  onOpenStarterPerks: () => void;
  onOpenOptions: () => void;
  onToggleMute: () => void;
}

export function TitleOverlay({
  save,
  cloudUserName,
  onStartMatch,
  onOpenHeroSelection,
  onOpenArenaSelection,
  onOpenPets,
  onOpenGear,
  onOpenQuests,
  onOpenCloud,
  onOpenShop,
  onOpenStarterPerks,
  onOpenOptions,
  onToggleMute,
}: TitleOverlayProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const lang = save.settings.language;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const hero = getHeroDef(save.selectedHeroId);
  const heroProg = save.heroes[save.selectedHeroId];
  const activePet = save.selectedPetId ? getPetDef(save.selectedPetId) : null;
  const activePetProg = save.selectedPetId ? save.pets[save.selectedPetId] : null;
  const locPet = activePet ? localizePet(lang, activePet.id, activePet) : null;
  const mode = GAME_MODES.find((m) => m.id === save.selectedModeId) ?? GAME_MODES[0];
  const locMode = localizeMode(lang, mode.id, mode.name, mode.subtitle, mode.description);
  const arena = getArenaDef(save.selectedArenaId);
  const locArena = localizeArena(lang, arena.id, arena.name, arena.subtitle, arena.biomeBonus);

  const reqXp = getAccountXpRequired(save.accountLevel);
  const xpRatio = Math.min(100, Math.round((save.accountXp / Math.max(1, reqXp)) * 100));
  const maxSlots = getMaxStarterPerkSlots(save.accountLevel);
  const rankTier = getAccountRankTier(save.accountLevel);
  const dailyAvailable = canClaimDailyReward(save);
  const boosterLeft = save.settings.xpBoosterMatches ?? 0;

  const passClaimable = ROYAL_PASS_TIERS.reduce((acc, tier) => {
    if (save.accountLevel < tier.requiredLevel) return acc;
    let count = acc;
    if (!isPassTierClaimed(save, tier.tier, 'free')) count += 1;
    if (save.settings.royalPassActive && !isPassTierClaimed(save, tier.tier, 'premium')) count += 1;
    return count;
  }, 0);

  const claimableCount =
    QUEST_DEFS.filter((q) => {
      const p = save.quests[q.id];
      return p && p.progress >= getQuestTarget(q, p.tier);
    }).length +
    TROPHY_ROAD_MILESTONES.filter(
      (m) =>
        save.trophies >= m.trophiesRequired &&
        !save.claimedTrophyMilestones.includes(m.id),
    ).length +
    passClaimable;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* CLEAN 3-ZONE TOP BAR (Unobstructed 3D Center Stage) */}
      <header className="pointer-events-auto w-full max-w-[1320px] mx-auto bg-[#080c15]/92 border border-white/10 rounded-2xl px-3.5 sm:px-5 py-2.5 shadow-2xl flex items-center justify-between gap-3">
        {/* Left: Crisp Wordmark, Account Level & Prestige Rank */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
            <Crown className="w-4 h-4 text-amber-400" />
          </div>
          <div className="leading-tight">
            <div className="font-display font-black text-sm sm:text-base tracking-wide text-white whitespace-nowrap flex items-center gap-2">
              {lang === 'en' ? (
                <>
                  CROWN <span className="text-amber-400">HUNT 3D</span>
                </>
              ) : (
                <>
                  VÂNĂTOAREA <span className="text-amber-400">REGALĂ 3D</span>
                </>
              )}
              {save.settings.royalPassActive && (
                <span className="text-[10px] font-black text-amber-300 tracking-wider hidden sm:inline">
                  · PASS
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[10px] text-slate-400 tabular-nums mt-0.5">
              <span className="font-bold" style={{ color: rankTier.accentHex }}>
                {t(lang, 'levelShort')}
                {save.accountLevel} {lang === 'en' ? rankTier.nameEn : rankTier.nameRo}
              </span>
              <div className="w-16 h-1 bg-slate-800 rounded-sm overflow-hidden">
                <div className="h-full bg-amber-400" style={{ width: `${xpRatio}%` }} />
              </div>
              <span className="hidden sm:inline">
                {save.accountXp}/{reqXp} XP
              </span>
              {boosterLeft > 0 && (
                <span className="hidden md:inline-flex items-center gap-0.5 text-sky-300 font-extrabold">
                  <Zap className="w-3 h-3" /> 2x ({boosterLeft})
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Clean Single-Line Navigation Links */}
        <nav
          aria-label={lang === 'en' ? 'Main menu' : 'Meniu principal'}
          className="hidden lg:flex items-center gap-1 text-xs font-bold text-slate-300"
        >
          <button
            onClick={onOpenPets}
            className="px-3 py-1.5 rounded-lg hover:bg-white/6 hover:text-white flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <PawPrint className="w-3.5 h-3.5 text-amber-400" />
            {t(lang, 'pets')}
          </button>
          <button
            onClick={onOpenGear}
            className="px-3 py-1.5 rounded-lg hover:bg-white/6 hover:text-white flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <Hammer className="w-3.5 h-3.5 text-rose-400" />
            {t(lang, 'gear')}
          </button>
          <button
            onClick={onOpenStarterPerks}
            className="px-3 py-1.5 rounded-lg hover:bg-white/6 hover:text-white flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            {lang === 'en' ? 'Loadout' : 'Loadout'} ({save.equippedStarterPerkIds.length}/{maxSlots})
          </button>
          <button
            onClick={onOpenQuests}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              claimableCount > 0
                ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                : 'hover:bg-white/6 hover:text-white'
            }`}
          >
            <Gift className="w-3.5 h-3.5 text-amber-400" />
            {t(lang, 'questsAndPass')}
            {claimableCount > 0 ? ` (${claimableCount})` : ''}
          </button>
          <button
            onClick={onOpenShop}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              dailyAvailable
                ? 'bg-sky-500/18 text-sky-200 hover:bg-sky-500/28'
                : 'hover:bg-white/6 hover:text-white'
            }`}
          >
            <Palette className="w-3.5 h-3.5 text-sky-400" />
            {t(lang, 'shop')}
            {dailyAvailable && (
              <span className="text-[10px] font-black text-amber-300">
                · {t(lang, 'free')}
              </span>
            )}
          </button>
          <button
            onClick={onOpenCloud}
            className="px-3 py-1.5 rounded-lg hover:bg-white/6 hover:text-white flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-3.5 h-3.5 text-sky-300" />
            Top 50
          </button>
        </nav>

        {/* Right: Currencies & Compact Utilities */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3.5 text-xs sm:text-sm font-bold tabular-nums pr-1">
            <span className="flex items-center gap-1 text-amber-400" title={t(lang, 'trophies')}>
              <Trophy className="w-3.5 h-3.5" />
              {save.trophies}
            </span>
            <span className="flex items-center gap-1 text-yellow-300" title={t(lang, 'gold')}>
              <Coins className="w-3.5 h-3.5" />
              {save.gold}
            </span>
            <span className="flex items-center gap-1 text-cyan-300" title={t(lang, 'gems')}>
              <Gem className="w-3.5 h-3.5" />
              {save.gems}
            </span>
          </div>

          <div className="h-5 w-px bg-white/10 hidden sm:block" />

          <div className="flex items-center gap-1">
            <button
              onClick={onOpenCloud}
              aria-label={t(lang, 'cloudTitle')}
              title={
                cloudUserName
                  ? `Cloud: ${cloudUserName}`
                  : lang === 'en'
                    ? 'Connect Cloud'
                    : 'Conectare Cloud'
              }
              className={`p-2 rounded-xl border transition cursor-pointer ${
                cloudUserName
                  ? 'bg-sky-500/15 border-sky-400/45 text-sky-300 hover:bg-sky-500/25'
                  : 'bg-slate-900/90 border-white/10 text-slate-300 hover:text-white hover:border-white/25'
              }`}
            >
              <Cloud className="w-4 h-4" />
            </button>

            <button
              onClick={onOpenOptions}
              aria-label={t(lang, 'optionsTitle')}
              title={t(lang, 'optionsTitle')}
              className="p-2 rounded-xl bg-slate-900/90 border border-white/10 hover:border-white/25 text-slate-300 hover:text-white transition cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              onClick={onToggleMute}
              aria-label={save.muted ? t(lang, 'soundOn') : t(lang, 'soundOff')}
              className="p-2 rounded-xl bg-slate-900/90 border border-white/10 hover:border-white/25 text-slate-300 hover:text-white transition cursor-pointer"
            >
              {save.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* CENTER: 100% UNOBSTRUCTED 3D HERO, PET & ARENA STAGE */}

      {/* BOTTOM COMMAND DOCK */}
      <div className="pointer-events-auto w-full max-w-[1040px] mx-auto flex flex-col items-center gap-2">
        {/* Quiet 360° Rotate Hint & Chrono-Combat Tip + Collapse Toggle */}
        <div className="w-full flex items-center justify-between px-1">
          <span className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-slate-300/85 bg-[#080c15]/75 border border-white/8 rounded-lg px-2.5 py-1">
            <RotateCw className="w-3 h-3 text-amber-400" />
            {lang === 'en' ? 'Drag to orbit 360°' : 'Trage pentru a roti 360°'}
            <span className="text-slate-600 mx-1">·</span>
            <Clock className="w-3 h-3 text-sky-400" />
            {lang === 'en'
              ? 'Time-Parry [Space] & Chrono-Rift [C]'
              : 'Parare Perfectă [Space] & Ruptură [C]'}
          </span>

          <button
            onClick={() => setDockCollapsed((v) => !v)}
            className="ml-auto px-3 py-1 rounded-lg bg-[#080c15]/88 border border-white/10 text-[11px] font-bold text-slate-300 hover:text-amber-300 flex items-center gap-1 cursor-pointer transition"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />{' '}
                {lang === 'en' ? 'Show Bar' : 'Afișează Bara'}
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />{' '}
                {lang === 'en' ? 'Hide' : 'Ascunde'}
              </>
            )}
          </button>
        </div>

        {!dockCollapsed && (
          <div className="w-full bg-[#080c15]/94 border border-white/12 rounded-2xl p-2.5 sm:p-3 shadow-2xl flex flex-col gap-2.5">
            {/* Main 3-Part Command Strip: Active Hero | Active Arena & Mode | Primary Play CTA */}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-2.5 items-stretch">
              {/* Separate Menu Trigger 1: Active Hero */}
              <button
                onClick={onOpenHeroSelection}
                className="group text-left bg-slate-900/85 hover:bg-slate-900 border border-white/10 hover:border-amber-400/55 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 transition cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Shield className="w-3 h-3 text-amber-400" />
                    {lang === 'en' ? 'Active Hero' : 'Erou Activ'}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: hero.accentHex }}
                    />
                    <span className="font-display font-extrabold text-sm sm:text-base text-white truncate">
                      {hero.name}
                    </span>
                    <span className="text-xs font-bold text-amber-400 tabular-nums shrink-0">
                      {t(lang, 'levelShort')}
                      {heroProg.level}
                    </span>
                    {heroProg.awakened && (
                      <Crown className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">
                    {localizeRole(lang, hero.role)}
                    {locPet && activePetProg
                      ? ` · ${lang === 'en' ? 'Pet' : 'Pet'}: ${locPet.name} ${t(lang, 'levelShort')}${activePetProg.level}`
                      : ` · [C] ${hero.resonanceTitle}`}
                  </div>
                </div>
                <span className="text-xs font-bold text-amber-300 flex items-center gap-0.5 shrink-0 group-hover:translate-x-0.5 transition-transform">
                  {t(lang, 'heroes')}
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>

              {/* Separate Menu Trigger 2: Active Arena & Mode */}
              <button
                onClick={onOpenArenaSelection}
                className="group text-left bg-slate-900/85 hover:bg-slate-900 border border-white/10 hover:border-sky-400/55 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 transition cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Compass className="w-3 h-3" style={{ color: arena.accentHex }} />
                    {t(lang, 'arenasAndModes')}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: arena.accentHex }}
                    />
                    <span className="font-display font-extrabold text-sm sm:text-base text-white truncate">
                      {locArena.name}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">
                    <span className="text-slate-200 font-semibold">{locMode.name}</span> ·{' '}
                    <span style={{ color: arena.accentHex }}>{locArena.bonus}</span>
                  </div>
                </div>
                <span className="text-xs font-bold text-sky-300 flex items-center gap-0.5 shrink-0 group-hover:translate-x-0.5 transition-transform">
                  {t(lang, 'arenas')}
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>

              {/* Primary Play CTA */}
              <button
                onClick={onStartMatch}
                className="px-7 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:translate-y-0.5 text-slate-950 font-display font-black text-base sm:text-lg tracking-wide flex items-center justify-center gap-2.5 shadow-lg shadow-amber-500/20 transition cursor-pointer whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-slate-950" />
                {t(lang, 'playNow')}
              </button>
            </div>

            {/* Mobile / Tablet Quick Hub Strip (shown below lg where top nav links collapse) */}
            <div className="flex lg:hidden items-center justify-between gap-1.5 pt-2 border-t border-white/8 overflow-x-auto">
              <button
                onClick={onOpenPets}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 text-[11px] font-bold text-slate-200 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PawPrint className="w-3.5 h-3.5 text-amber-400" /> {t(lang, 'pets')}
              </button>
              <button
                onClick={onOpenGear}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 text-[11px] font-bold text-slate-200 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Hammer className="w-3.5 h-3.5 text-rose-400" /> {t(lang, 'gear')}
              </button>
              <button
                onClick={onOpenStarterPerks}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 text-[11px] font-bold text-slate-200 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" /> Loadout
              </button>
              <button
                onClick={onOpenQuests}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  claimableCount > 0
                    ? 'bg-amber-500 text-slate-950 font-black'
                    : 'bg-slate-900/90 text-slate-200'
                }`}
              >
                <Gift className="w-3.5 h-3.5" /> {t(lang, 'questsAndPass')}
                {claimableCount > 0 ? ` (${claimableCount})` : ''}
              </button>
              <button
                onClick={onOpenShop}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  dailyAvailable
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                    : 'bg-slate-900/90 text-slate-200'
                }`}
              >
                <Palette className="w-3.5 h-3.5 text-sky-400" /> {t(lang, 'shop')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
