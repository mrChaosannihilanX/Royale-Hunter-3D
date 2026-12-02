import {
  ArrowRight,
  ArrowUpCircle,
  Check,
  Clock,
  Coins,
  Compass,
  Crown,
  Flame,
  Gem,
  Lock,
  Play,
  RotateCw,
  Shield,
  Skull,
  Sparkles,
  Star,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import {
  ARENAS,
  GAME_MODES,
  HEROES,
  PERKS,
  getAwakeningCost,
  getBiomeRoster,
  getHeroStatMultiplier,
  getUpgradeCostGold,
} from '../game/data';
import {
  localizeArena,
  localizeHeroTag,
  localizeMode,
  localizeRole,
  t,
} from '../game/i18n';
import type { ArenaId, AttackStyle, GameModeId, HeroId, SaveData } from '../game/types';

export type SelectionTab = 'heroes' | 'arenas';

const ATTACK_STYLE_LABELS_RO: Record<AttackStyle, string> = {
  bow: 'Arc Rapid la Distanță',
  axe: 'Secure Grea Melee',
  fireball: 'Sfere de Foc & Gheață',
  dagger: 'Pumnale de Umbră',
  shockorb: 'Sferă de Șoc & Scut',
  frostlance: 'Sulițe Criogenice',
  greatsword: 'Spadă Uriașă de Magmă',
  stormbolt: 'Fulger în Lanț',
  venomorb: 'Orbe Toxice de Venin',
  holyhammer: 'Ciocan Solar Sacru',
  sandcurse: 'Blestemul Faraonului',
  roninblade: 'Katana Odachi Iaido',
  solarbeam: 'Lance Solară Serafim',
  voidscythe: 'Secera Abisului',
  magmacannon: 'Tun de Magmă Artilerie',
  starcomet: 'Comete Astrale Cosmice',
};

const ATTACK_STYLE_LABELS_EN: Record<AttackStyle, string> = {
  bow: 'Rapid Longbow',
  axe: 'Heavy Cleaving Axe',
  fireball: 'Fire & Frost Orbs',
  dagger: 'Shadow Twin Daggers',
  shockorb: 'Shock Orb & Aegis',
  frostlance: 'Cryo Ice Lances',
  greatsword: 'Magma Greatsword',
  stormbolt: 'Chain Lightning',
  venomorb: 'Toxic Venom Orbs',
  holyhammer: 'Solar Warhammer',
  sandcurse: 'Pharaoh Sand Curse',
  roninblade: 'Odachi Iaido Katana',
  solarbeam: 'Seraph Solar Lance',
  voidscythe: 'Abyssal Void Scythe',
  magmacannon: 'Magma Siege Cannon',
  starcomet: 'Astral Star Comets',
};

type RoleFilter = 'all' | 'fighter' | 'assassin' | 'mage' | 'marksman' | 'tank';

const ROLE_FILTERS: { id: RoleFilter; labelRo: string; labelEn: string; match: (role: string) => boolean }[] = [
  { id: 'all', labelRo: 'Toți', labelEn: 'All', match: () => true },
  {
    id: 'fighter',
    labelRo: 'Luptători',
    labelEn: 'Fighters',
    match: (r) => /luptător|berserker|samurai|vanguard|cavaler|ronin/i.test(r),
  },
  {
    id: 'assassin',
    labelRo: 'Asasini',
    labelEn: 'Assassins',
    match: (r) => /asasin|secerător|alchimist/i.test(r),
  },
  {
    id: 'mage',
    labelRo: 'Magi',
    labelEn: 'Mages',
    match: (r) => /mag|faraon|cosmic|furtun|vrăjit|necromant|astronom/i.test(r),
  },
  {
    id: 'marksman',
    labelRo: 'Distanță',
    labelEn: 'Marksmen',
    match: (r) => /arcaș|vânător|artilerist/i.test(r),
  },
  {
    id: 'tank',
    labelRo: 'Tancuri & Suport',
    labelEn: 'Tanks & Support',
    match: (r) => /paladin|tanc|serafim|gardian/i.test(r),
  },
];

interface SelectionMenuModalProps {
  save: SaveData;
  activeTab: SelectionTab;
  inspectedHeroId: HeroId;
  onChangeTab: (tab: SelectionTab) => void;
  onClose: () => void;
  onStartMatch: () => void;
  onSelectHero: (heroId: HeroId) => void;
  onUnlockHero: (heroId: HeroId) => void;
  onUpgradeHero: (heroId: HeroId) => void;
  onAwakenHero: (heroId: HeroId) => void;
  onSelectArena: (arenaId: ArenaId) => void;
  onSelectMode: (modeId: GameModeId) => void;
  onPreviewPower: (heroId: HeroId, kind: 'skill' | 'ultimate') => void;
  onPreviewResonance: (heroId: HeroId) => void;
}

export function SelectionMenuModal({
  save,
  activeTab,
  inspectedHeroId,
  onChangeTab,
  onClose,
  onStartMatch,
  onSelectHero,
  onUnlockHero,
  onUpgradeHero,
  onAwakenHero,
  onSelectArena,
  onSelectMode,
  onPreviewPower,
  onPreviewResonance,
}: SelectionMenuModalProps) {
  const lang = save.settings.language;
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');

  const activeHero = HEROES.find((h) => h.id === inspectedHeroId) ?? HEROES[0];
  const prog = save.heroes[activeHero.id];
  const { hpMult, dmgMult } = getHeroStatMultiplier(prog.level);
  const awakeMult = prog.awakened ? 1.2 : 1.0;
  const upgradeCost = getUpgradeCostGold(prog.level);
  const awakeCost = getAwakeningCost();
  const uniquePerks = PERKS.filter((p) => p.heroId === activeHero.id);

  const isLevelGated = activeHero.unlockLevelReq > 0;
  const hpVal = Math.round(activeHero.baseHp * hpMult * awakeMult);
  const dmgVal = Math.round(activeHero.baseDamage * dmgMult * awakeMult);

  const filterDef = ROLE_FILTERS.find((f) => f.id === roleFilter) ?? ROLE_FILTERS[0];
  const filteredHeroes = HEROES.filter((h) => filterDef.match(h.role));

  const selectedArena = ARENAS.find((a) => a.id === save.selectedArenaId) ?? ARENAS[0];
  const selectedArenaLoc = localizeArena(
    lang,
    selectedArena.id,
    selectedArena.name,
    selectedArena.subtitle,
    selectedArena.biomeBonus,
  );
  const selectedMode = GAME_MODES.find((m) => m.id === save.selectedModeId) ?? GAME_MODES[0];
  const selectedModeLoc = localizeMode(
    lang,
    selectedMode.id,
    selectedMode.name,
    selectedMode.subtitle,
    selectedMode.description,
  );
  const selectedHeroDef = HEROES.find((h) => h.id === save.selectedHeroId) ?? HEROES[0];
  const attackLabels = lang === 'en' ? ATTACK_STYLE_LABELS_EN : ATTACK_STYLE_LABELS_RO;

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex items-stretch justify-between p-3 sm:p-5">
      {/* Left Open 3D Stage Hint (allows pointer drag on WebGL canvas behind!) */}
      <div className="hidden lg:flex flex-col justify-between items-start py-2 px-1">
        <div className="bg-[#080c15]/85 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-slate-300">
          <div className="font-display font-extrabold text-white flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-sm shrink-0"
              style={{
                backgroundColor:
                  activeTab === 'heroes' ? activeHero.accentHex : selectedArena.accentHex,
              }}
            />
            {activeTab === 'heroes' ? activeHero.name : selectedArenaLoc.name}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {activeTab === 'heroes'
              ? `${localizeHeroTag(lang, activeHero.id, activeHero.title)} · ${localizeRole(lang, activeHero.role)}`
              : `${selectedArena.sizeLabel} · ${selectedArenaLoc.subtitle}`}
          </div>
        </div>

        <div className="bg-[#080c15]/80 border border-white/10 rounded-xl px-3 py-1.5 text-[11px] text-slate-400 flex items-center gap-2">
          <RotateCw className="w-3.5 h-3.5 text-amber-400" />
          {lang === 'en'
            ? 'Drag on the hero to rotate 360°'
            : 'Trage cu mouse-ul pe erou pentru rotație 360°'}
        </div>
      </div>

      {/* Right Split Architectural Drawer */}
      <div className="pointer-events-auto w-full max-w-[740px] ml-auto h-full max-h-[calc(100vh-1.5rem)] sm:max-h-[calc(100vh-2.5rem)] bg-[#090d16]/96 border border-white/12 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top Segmented Navigation Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-1 bg-slate-950/90 border border-white/10 rounded-xl p-1">
            <button
              onClick={() => onChangeTab('heroes')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-display font-extrabold flex items-center gap-2 transition cursor-pointer whitespace-nowrap ${
                activeTab === 'heroes'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Shield className="w-4 h-4" />
              {t(lang, 'heroes')} ({HEROES.length})
            </button>
            <button
              onClick={() => onChangeTab('arenas')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-display font-extrabold flex items-center gap-2 transition cursor-pointer whitespace-nowrap ${
                activeTab === 'arenas'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Compass className="w-4 h-4" />
              {t(lang, 'arenasAndModes')} ({ARENAS.length})
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-3 text-xs sm:text-sm font-bold tabular-nums text-slate-200">
              <span className="flex items-center gap-1 text-yellow-300">
                <Coins className="w-3.5 h-3.5" />
                {save.gold}
              </span>
              <span className="flex items-center gap-1 text-cyan-300">
                <Gem className="w-3.5 h-3.5" />
                {save.gems}
              </span>
            </div>
            <button
              onClick={onClose}
              aria-label={t(lang, 'close')}
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-white cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="modal-scroll flex-1 overflow-y-auto px-4 sm:px-6 py-4 flex flex-col gap-4">
          {activeTab === 'heroes' ? (
            <>
              {/* Clean Role Filter Strip */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1 flex-wrap">
                  {ROLE_FILTERS.map((f) => {
                    const isActive = roleFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => setRoleFilter(f.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-slate-800 text-amber-300 border border-amber-400/50'
                            : 'text-slate-400 hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        {lang === 'en' ? f.labelEn : f.labelRo}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                  {t(lang, 'accountLevel')}{' '}
                  <span className="text-amber-300 font-bold">
                    {t(lang, 'levelShort')}
                    {save.accountLevel}
                  </span>
                </span>
              </div>

              {/* 16-Hero Roster Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {filteredHeroes.map((h) => {
                  const p = save.heroes[h.id];
                  const isInspected = inspectedHeroId === h.id;
                  const isEquipped = save.selectedHeroId === h.id;
                  const levelLocked = !p.unlocked && h.unlockLevelReq > 0;
                  return (
                    <button
                      key={h.id}
                      onClick={() => onSelectHero(h.id)}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between min-h-[62px] ${
                        isInspected
                          ? 'bg-amber-500/12 border-amber-400 text-white'
                          : isEquipped
                            ? 'bg-slate-900 border-sky-400/55 text-slate-100'
                            : 'bg-slate-900/75 border-white/8 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: h.accentHex }}
                        />
                        {!p.unlocked ? (
                          levelLocked ? (
                            <span className="text-[10px] font-extrabold text-amber-300 flex items-center gap-0.5 tabular-nums">
                              <Lock className="w-2.5 h-2.5" /> Lv.{h.unlockLevelReq}
                            </span>
                          ) : (
                            <Lock className="w-3 h-3 text-slate-500" />
                          )
                        ) : (
                          <span className="text-[10px] font-extrabold text-amber-400 tabular-nums flex items-center gap-1">
                            {p.awakened && <Crown className="w-2.5 h-2.5 text-yellow-300" />}
                            Lv.{p.level}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5">
                        <div className="font-display font-bold text-xs sm:text-sm leading-tight truncate">
                          {h.name}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {localizeRole(lang, h.role)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Hero Architectural Profile */}
              <div
                key={activeHero.id}
                className="animate-hero-enter bg-slate-900/80 border border-white/10 rounded-xl p-4 sm:p-5 flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{ backgroundColor: activeHero.accentHex }}
                      />
                      <h3 className="font-display font-black text-xl text-white">
                        {activeHero.name}
                      </h3>
                      <span className="text-xs font-semibold text-slate-400">
                        · {localizeHeroTag(lang, activeHero.id, activeHero.title)}
                      </span>
                      {isLevelGated && (
                        <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                          <Star className="w-3 h-3" /> {t(lang, 'levelShort')}
                          {activeHero.unlockLevelReq}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-400 mt-1">
                      {localizeRole(lang, activeHero.role)} ·{' '}
                      <span style={{ color: activeHero.accentHex }}>
                        {attackLabels[activeHero.attackStyle]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1.5 max-w-lg leading-relaxed">
                      {activeHero.description}
                    </p>
                  </div>

                  {prog.unlocked ? (
                    <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 tabular-nums whitespace-nowrap">
                      <Check className="w-4 h-4" />
                      {save.selectedHeroId === activeHero.id
                        ? t(lang, 'selected')
                        : t(lang, 'owned')}{' '}
                      · {t(lang, 'levelShort')}
                      {prog.level}/10
                    </div>
                  ) : isLevelGated ? (
                    <div className="text-right min-w-[165px]">
                      <div className="text-xs font-extrabold text-amber-300 flex items-center justify-end gap-1.5">
                        <Lock className="w-3.5 h-3.5" /> {t(lang, 'accountLevel')}{' '}
                        {activeHero.unlockLevelReq}
                      </div>
                      <div className="w-full h-1.5 bg-slate-950 rounded-sm overflow-hidden mt-1.5">
                        <div
                          className="h-full bg-amber-400"
                          style={{
                            width: `${Math.min(100, (save.accountLevel / activeHero.unlockLevelReq) * 100)}%`,
                          }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1 tabular-nums">
                        {t(lang, 'levelShort')}
                        {save.accountLevel} / {t(lang, 'levelShort')}
                        {activeHero.unlockLevelReq}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-end gap-1">
                      <button
                        onClick={() => onUnlockHero(activeHero.id)}
                        disabled={
                          save.gold < activeHero.unlockCostGold ||
                          save.trophies < activeHero.unlockTrophiesReq
                        }
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display font-extrabold text-xs flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap tabular-nums"
                      >
                        <Coins className="w-3.5 h-3.5" />
                        {t(lang, 'unlock')} · {activeHero.unlockCostGold} {t(lang, 'gold')}
                      </button>
                      {save.trophies < activeHero.unlockTrophiesReq && (
                        <span className="text-[11px] text-rose-400 flex items-center gap-1 font-semibold tabular-nums">
                          <Trophy className="w-3 h-3" />{' '}
                          {lang === 'en' ? 'Requires' : 'Necesită'} {activeHero.unlockTrophiesReq}{' '}
                          {t(lang, 'trophies')}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="bg-[#090d16] border border-white/8 rounded-lg p-2.5">
                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Shield className="w-3 h-3 text-emerald-400" />{' '}
                      {lang === 'en' ? 'Health' : 'Viață'}
                    </div>
                    <div className="font-display font-extrabold text-base text-white mt-0.5 tabular-nums">
                      {hpVal}
                    </div>
                    <div className="w-full h-1 bg-slate-800 rounded-sm overflow-hidden mt-1.5">
                      <div
                        className="h-full bg-emerald-400"
                        style={{ width: `${Math.min(100, (hpVal / 1200) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="bg-[#090d16] border border-white/8 rounded-lg p-2.5">
                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Swords className="w-3 h-3 text-rose-400" />{' '}
                      {lang === 'en' ? 'Attack' : 'Atac'}
                    </div>
                    <div className="font-display font-extrabold text-base text-white mt-0.5 tabular-nums">
                      {dmgVal}
                    </div>
                    <div className="w-full h-1 bg-slate-800 rounded-sm overflow-hidden mt-1.5">
                      <div
                        className="h-full bg-rose-400"
                        style={{ width: `${Math.min(100, (dmgVal / 140) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="bg-[#090d16] border border-white/8 rounded-lg p-2.5">
                    <div className="text-[11px] text-slate-400">
                      {lang === 'en' ? 'Range' : 'Rază'}
                    </div>
                    <div className="font-display font-extrabold text-base text-white mt-0.5 tabular-nums">
                      {activeHero.attackRange}m
                    </div>
                    <div className="w-full h-1 bg-slate-800 rounded-sm overflow-hidden mt-1.5">
                      <div
                        className="h-full bg-sky-400"
                        style={{ width: `${Math.min(100, (activeHero.attackRange / 12) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="bg-[#090d16] border border-white/8 rounded-lg p-2.5">
                    <div className="text-[11px] text-slate-400">
                      {lang === 'en' ? 'Speed' : 'Viteză'}
                    </div>
                    <div className="font-display font-extrabold text-base text-white mt-0.5 tabular-nums">
                      {activeHero.moveSpeed}
                    </div>
                    <div className="w-full h-1 bg-slate-800 rounded-sm overflow-hidden mt-1.5">
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${Math.min(100, (activeHero.moveSpeed / 10) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Upgrade & Lv.10 Awakening */}
                {prog.unlocked && (
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#090d16] border border-white/10 rounded-xl px-3.5 py-2.5">
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span>
                            {prog.level < 10
                              ? `${t(lang, 'upgrade')} ${t(lang, 'levelShort')}${prog.level} → ${t(lang, 'levelShort')}${prog.level + 1}`
                              : `${t(lang, 'maxLevel')} Lv.10`}
                          </span>
                          {prog.awakened && (
                            <span className="text-amber-300 flex items-center gap-0.5">
                              · <Crown className="w-3 h-3" /> {t(lang, 'awakenedBadge')}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {lang === 'en'
                            ? '+14% HP · +12% Attack · +45 Account XP'
                            : '+14% HP · +12% Atac · +45 XP Cont'}
                        </div>
                      </div>
                      {prog.level < 10 && (
                        <button
                          onClick={() => onUpgradeHero(activeHero.id)}
                          disabled={save.gold < upgradeCost}
                          className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display font-extrabold text-xs flex items-center gap-1.5 cursor-pointer transition tabular-nums whitespace-nowrap"
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5" />
                          {t(lang, 'upgrade')} · {upgradeCost} {t(lang, 'gold')}
                        </button>
                      )}
                    </div>

                    {prog.level >= 10 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#090d16] border border-amber-400/35 rounded-xl px-3.5 py-2.5">
                        <div>
                          <div className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                            <Crown className="w-3.5 h-3.5 text-amber-400" />
                            {prog.awakened
                              ? lang === 'en'
                                ? 'Awakening Active (3D Solar Halo)'
                                : 'Trezire Activă (Aureolă Solară 3D)'
                              : t(lang, 'awakenHero')}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {lang === 'en'
                              ? '+20% HP · +20% Attack · -15% Cooldown · +15% Crit'
                              : '+20% HP · +20% Atac · -15% Cooldown · +15% Crit'}
                          </div>
                        </div>
                        {prog.awakened ? (
                          <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> {t(lang, 'active')}
                          </span>
                        ) : (
                          <button
                            onClick={() => onAwakenHero(activeHero.id)}
                            disabled={save.gold < awakeCost.gold || save.gems < awakeCost.gems}
                            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display font-black text-xs flex items-center gap-1.5 cursor-pointer transition tabular-nums whitespace-nowrap"
                          >
                            <Crown className="w-3.5 h-3.5" />
                            {t(lang, 'awakenHero')} ({awakeCost.gold} {t(lang, 'gold')} ·{' '}
                            {awakeCost.gems} {t(lang, 'gems')})
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Passive + Chrono-Resonance Overdrive + 3D Skill/Ultimate Previews */}
                <div className="flex flex-col gap-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="bg-[#090d16] border border-white/10 rounded-xl p-3">
                      <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                        <span>
                          {lang === 'en' ? 'Passive' : 'Pasivă'} · {activeHero.passiveTitle}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {lang === 'en' ? 'Always active' : 'Activă mereu'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                        {activeHero.passiveDesc}
                      </p>
                    </div>

                    <div className="bg-[#090d16] border border-sky-400/35 rounded-xl p-3 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-center justify-between text-xs font-bold text-sky-300 gap-2">
                          <span className="flex items-center gap-1 truncate">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            [C] {activeHero.resonanceTitle}
                          </span>
                          <span className="text-[10px] text-amber-300 shrink-0">100%</span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                          {activeHero.resonanceDesc}
                        </p>
                      </div>
                      <button
                        onClick={() => onPreviewResonance(activeHero.id)}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-sky-500/18 hover:bg-sky-500/30 border border-sky-400/45 text-sky-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                        {t(lang, 'testResonance')} 3D
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="bg-[#090d16] border border-white/10 rounded-xl p-3 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-center justify-between text-xs font-bold text-violet-300 gap-2">
                          <span className="truncate">[R] {activeHero.skillName}</span>
                          <span className="text-slate-400 tabular-nums shrink-0">
                            {activeHero.skillCooldown}s
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                          {activeHero.skillDesc}
                        </p>
                      </div>
                      <button
                        onClick={() => onPreviewPower(activeHero.id, 'skill')}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-violet-500/18 hover:bg-violet-500/30 border border-violet-400/40 text-violet-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap"
                      >
                        <Flame className="w-3.5 h-3.5 text-violet-300" />
                        {t(lang, 'testSkill')} 3D
                      </button>
                    </div>

                    <div className="bg-[#090d16] border border-white/10 rounded-xl p-3 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-center justify-between text-xs font-bold text-amber-300 gap-2">
                          <span className="truncate">[E] {activeHero.ultimateName}</span>
                          <span className="text-slate-400 tabular-nums shrink-0">
                            {activeHero.ultimateCooldown}s
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                          {activeHero.ultimateDesc}
                        </p>
                      </div>
                      <button
                        onClick={() => onPreviewPower(activeHero.id, 'ultimate')}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-amber-500/18 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap"
                      >
                        <Zap className="w-3.5 h-3.5 text-amber-300" />
                        {t(lang, 'testUlt')} 3D
                      </button>
                    </div>
                  </div>

                  {/* Unique Hero Perks */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {uniquePerks.map((pk) => (
                      <div
                        key={pk.id}
                        className="bg-[#090d16] border border-white/8 rounded-lg p-2.5"
                      >
                        <div className="text-xs font-bold" style={{ color: pk.accentColor }}>
                          {pk.name}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {pk.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* ARENAS & MODES TAB */
            <div className="flex flex-col gap-5">
              {/* 7 Distinct 3D Arenas */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <div>
                    <h3 className="font-display font-extrabold text-base text-white">
                      {lang === 'en' ? 'Choose 3D Arena & Biome' : 'Alege Arena 3D & Biomul'}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {lang === 'en'
                        ? 'Each biome reshapes PBR terrain textures, MOBA lanes, lighting, and apex boss in real time.'
                        : 'Fiecare biom schimbă texturile PBR, culoarele MOBA, iluminarea și boss-ul unic în timp real.'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ARENAS.map((a) => {
                    const locA = localizeArena(lang, a.id, a.name, a.subtitle, a.biomeBonus);
                    const isSelected = a.id === save.selectedArenaId;
                    const roster = getBiomeRoster(a.id);
                    return (
                      <button
                        key={a.id}
                        onClick={() => onSelectArena(a.id)}
                        className={`text-left rounded-xl p-3.5 border transition cursor-pointer flex flex-col justify-between gap-2 ${
                          isSelected
                            ? 'bg-amber-500/10 border-amber-400 text-white'
                            : 'bg-slate-900/75 border-white/8 hover:border-white/25 text-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-3 rounded-sm shrink-0"
                              style={{ backgroundColor: a.accentHex }}
                            />
                            <span className="font-display font-extrabold text-sm truncate">
                              {locA.name}
                            </span>
                          </div>
                          {isSelected && (
                            <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1 shrink-0">
                              <Check className="w-3.5 h-3.5" /> {t(lang, 'active')}
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] text-slate-400 leading-snug">
                          {lang === 'en' ? locA.subtitle : a.description}
                        </p>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8 text-[10px] font-semibold">
                          <span style={{ color: a.accentHex }}>{locA.bonus}</span>
                          <span className="text-slate-400 truncate">
                            {a.sizeLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-[10px] text-purple-300 font-semibold">
                          <Skull className="w-3 h-3 shrink-0" />
                          <span className="truncate">Boss: {roster.enemyNames.boss}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Game Modes */}
              <div>
                <h3 className="font-display font-extrabold text-base text-white mb-2.5">
                  {t(lang, 'modeLabel')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {GAME_MODES.map((m) => {
                    const locM = localizeMode(lang, m.id, m.name, m.subtitle, m.description);
                    const isSelected = m.id === save.selectedModeId;
                    return (
                      <button
                        key={m.id}
                        onClick={() => onSelectMode(m.id)}
                        className={`text-left rounded-xl p-3 border transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                          isSelected
                            ? 'bg-amber-500/12 border-amber-400 text-white'
                            : 'bg-slate-900/75 border-white/8 hover:border-white/25 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-display font-extrabold text-xs sm:text-sm flex items-center gap-1.5 truncate">
                            <Swords className="w-3.5 h-3.5 shrink-0" style={{ color: m.accentHex }} />
                            {locM.name}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                        </div>
                        <div className="text-[11px] font-bold text-amber-300/90">
                          {locM.subtitle}
                        </div>
                        <p className="text-[10px] text-slate-400 leading-snug">{locM.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Clean Action Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-white/10 bg-[#070a12] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-300 flex items-center gap-2 flex-wrap">
            <span className="font-display font-bold text-white">{selectedHeroDef.name}</span>
            <span className="text-slate-600">·</span>
            <span style={{ color: selectedArena.accentHex }} className="font-bold">
              {selectedArenaLoc.name}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400">{selectedModeLoc.name}</span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={() => onChangeTab(activeTab === 'heroes' ? 'arenas' : 'heroes')}
              className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/12 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              {activeTab === 'heroes'
                ? lang === 'en'
                  ? 'Choose Arena'
                  : 'Alege Arena'
                : t(lang, 'selectHeroBtn')}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onStartMatch}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:translate-y-0.5 text-slate-950 font-display font-black text-xs sm:text-sm tracking-wide flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              {t(lang, 'playNow')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
