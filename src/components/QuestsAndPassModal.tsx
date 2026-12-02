import {
  Check,
  Coins,
  Crown,
  Gem,
  Gift,
  Lock,
  Sparkles,
  Star,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  QUEST_DEFS,
  ROYAL_PASS_COST_GEMS,
  ROYAL_PASS_TIERS,
  SKINS,
  TROPHY_ROAD_MILESTONES,
  getAccountRankTier,
  getAccountXpRequired,
  getHeroDef,
  getQuestReward,
  getQuestTarget,
} from '../game/data';
import { localizeQuest, t } from '../game/i18n';
import { isPassTierClaimed } from '../game/storage';
import type { QuestId, SaveData } from '../game/types';

interface QuestsAndPassModalProps {
  save: SaveData;
  onClaimQuest: (questId: QuestId) => void;
  onClaimTrophyMilestone: (milestoneId: string) => void;
  onClaimPassTier: (tier: number, track: 'free' | 'premium') => void;
  onActivateRoyalPass: () => void;
  onClose: () => void;
}

export function QuestsAndPassModal({
  save,
  onClaimQuest,
  onClaimTrophyMilestone,
  onClaimPassTier,
  onActivateRoyalPass,
  onClose,
}: QuestsAndPassModalProps) {
  const [tab, setTab] = useState<'quests' | 'royalPass' | 'trophyRoad'>('quests');
  const lang = save.settings.language;

  const claimableQuests = QUEST_DEFS.filter((q) => {
    const p = save.quests[q.id];
    return p && p.progress >= getQuestTarget(q, p.tier);
  }).length;

  const claimablePass = ROYAL_PASS_TIERS.reduce((acc, tier) => {
    if (save.accountLevel < tier.requiredLevel) return acc;
    let c = acc;
    if (!isPassTierClaimed(save, tier.tier, 'free')) c++;
    if (save.settings.royalPassActive && !isPassTierClaimed(save, tier.tier, 'premium')) c++;
    return c;
  }, 0);

  const claimableMilestones = TROPHY_ROAD_MILESTONES.filter(
    (m) =>
      save.trophies >= m.trophiesRequired &&
      !save.claimedTrophyMilestones.includes(m.id),
  ).length;

  const xpNeeded = getAccountXpRequired(save.accountLevel);
  const xpPct = Math.min(100, Math.round((save.accountXp / Math.max(1, xpNeeded)) * 100));
  const rankTier = getAccountRankTier(save.accountLevel);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-slate-950/82 overflow-y-auto">
      <div className="modal-scroll w-full max-w-[780px] max-h-[92vh] overflow-y-auto bg-[#090d16] border border-amber-400/35 rounded-2xl p-4 sm:p-6 shadow-2xl flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div>
            <h2 className="font-display font-black text-xl sm:text-2xl text-white flex items-center gap-2">
              <Gift className="w-5 h-5 text-amber-400" />
              {t(lang, 'questsTitle')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{t(lang, 'questsSubtitle')}</p>
          </div>
          <button
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Account Level & Prestige Rank Strip */}
        <div className="bg-slate-900/90 border border-white/10 rounded-xl p-3.5 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-extrabold">
              <span
                className="px-2 py-0.5 rounded-md border text-[11px] tabular-nums"
                style={{
                  borderColor: `${rankTier.accentHex}70`,
                  color: rankTier.accentHex,
                  backgroundColor: `${rankTier.accentHex}18`,
                }}
              >
                {t(lang, 'levelShort')} {save.accountLevel} / 30
              </span>
              <span className="text-white font-display">
                {lang === 'en' ? rankTier.nameEn : rankTier.nameRo}
              </span>
            </div>
            <span className="text-slate-400 font-bold tabular-nums">
              {save.accountLevel >= 30
                ? t(lang, 'maxLevel')
                : `${save.accountXp} / ${xpNeeded} XP`}
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-950 rounded-md overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-300"
              style={{ width: `${save.accountLevel >= 30 ? 100 : xpPct}%` }}
            />
          </div>
        </div>

        {/* 3-Tab Switcher */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setTab('quests')}
            className={`py-2.5 px-2.5 rounded-xl border font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap ${
              tab === 'quests'
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
            }`}
          >
            <Target className="w-4 h-4 shrink-0" />
            {t(lang, 'tabQuests')} {claimableQuests > 0 ? `(${claimableQuests})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('royalPass')}
            className={`py-2.5 px-2.5 rounded-xl border font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap ${
              tab === 'royalPass'
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
            }`}
          >
            <Crown className="w-4 h-4 shrink-0" />
            {t(lang, 'tabRoyalPass')} {claimablePass > 0 ? `(${claimablePass})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('trophyRoad')}
            className={`py-2.5 px-2.5 rounded-xl border font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap ${
              tab === 'trophyRoad'
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0" />
            {t(lang, 'tabTrophyRoad')} {claimableMilestones > 0 ? `(${claimableMilestones})` : ''}
          </button>
        </div>

        {/* Tab 1: Quests */}
        {tab === 'quests' && (
          <div className="flex flex-col gap-2.5">
            {QUEST_DEFS.map((q) => {
              const prog = save.quests[q.id] ?? { progress: 0, tier: 1 };
              const target = getQuestTarget(q, prog.tier);
              const reward = getQuestReward(q, prog.tier);
              const pct = Math.min(100, Math.round((prog.progress / Math.max(1, target)) * 100));
              const ready = prog.progress >= target;
              const loc = localizeQuest(lang, q.id, q.title, q.description);

              return (
                <div
                  key={q.id}
                  className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    ready
                      ? 'bg-amber-500/12 border-amber-400/75'
                      : 'bg-slate-900/85 border-slate-800'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: q.accentHex }}
                      />
                      <span className="font-display font-extrabold text-sm text-white">
                        {loc.title}
                      </span>
                      <span className="text-[11px] font-bold text-amber-300 tabular-nums">
                        · {t(lang, 'levelShort')} {prog.tier}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{loc.desc}</p>

                    <div className="mt-2 flex items-center gap-2.5">
                      <div className="flex-1 h-2 bg-slate-950 rounded-sm overflow-hidden border border-slate-800">
                        <div
                          className="h-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: ready ? '#fbbf24' : q.accentHex,
                          }}
                        />
                      </div>
                      <span className="text-xs font-extrabold text-slate-200 tabular-nums shrink-0">
                        {Math.min(prog.progress, target)} / {target}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] font-bold tabular-nums">
                      <span className="text-yellow-300 flex items-center gap-1">
                        <Coins className="w-3 h-3" /> +{reward.gold} {t(lang, 'gold')}
                      </span>
                      <span className="text-cyan-300 flex items-center gap-1">
                        <Gem className="w-3 h-3" /> +{reward.gems} 💎
                      </span>
                      <span className="text-emerald-300 flex items-center gap-1">
                        <Star className="w-3 h-3" /> +{reward.xp} XP
                      </span>
                      <span className="text-purple-300 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> +{reward.shards} {t(lang, 'shards')}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onClaimQuest(q.id)}
                    className={`px-4 py-2.5 rounded-xl font-display font-black text-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition ${
                      ready
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Gift className="w-4 h-4" />
                    {ready ? t(lang, 'claim') : t(lang, 'inProgress')}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 2: 12-Tier Royal Pass Track */}
        {tab === 'royalPass' && (
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-amber-400/45 bg-gradient-to-r from-amber-950/35 to-slate-900/90 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-display font-black text-sm text-amber-300 flex items-center gap-1.5">
                  <Crown className="w-4 h-4" /> {t(lang, 'royalPassTitle')}
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">{t(lang, 'royalPassDesc')}</p>
              </div>
              {save.settings.royalPassActive ? (
                <span className="px-3 py-1.5 rounded-lg bg-emerald-950/75 border border-emerald-500/45 text-emerald-300 text-xs font-extrabold flex items-center gap-1.5">
                  <Check className="w-4 h-4" /> {t(lang, 'royalPassActiveBadge')}
                </span>
              ) : (
                <button
                  type="button"
                  disabled={save.gems < ROYAL_PASS_COST_GEMS}
                  onClick={onActivateRoyalPass}
                  className={`px-4 py-2 rounded-xl font-display font-black text-xs flex items-center gap-1.5 cursor-pointer transition tabular-nums ${
                    save.gems >= ROYAL_PASS_COST_GEMS
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" /> {t(lang, 'activateRoyalPass')} ·{' '}
                  <Gem className="w-3.5 h-3.5" /> {ROYAL_PASS_COST_GEMS}
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2">
              {ROYAL_PASS_TIERS.map((tier) => {
                const reached = save.accountLevel >= tier.requiredLevel;
                const freeClaimed = isPassTierClaimed(save, tier.tier, 'free');
                const premClaimed = isPassTierClaimed(save, tier.tier, 'premium');
                const canClaimFree = reached && !freeClaimed;
                const canClaimPrem = reached && save.settings.royalPassActive && !premClaimed;

                return (
                  <div
                    key={tier.tier}
                    className={`rounded-xl border p-3 grid grid-cols-1 sm:grid-cols-[88px_1fr_1fr] gap-2.5 items-center ${
                      reached
                        ? 'bg-slate-900/90 border-amber-400/35'
                        : 'bg-slate-950/70 border-slate-800/90 opacity-85'
                    }`}
                  >
                    <div className="flex sm:flex-col items-center sm:items-start justify-between gap-1">
                      <span className="font-display font-black text-xs text-white">
                        Tier {tier.tier}
                      </span>
                      <span
                        className={`text-[11px] font-bold tabular-nums ${
                          reached ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        {t(lang, 'levelShort')} {tier.requiredLevel}
                      </span>
                    </div>

                    {/* Free Track Cell */}
                    <div className="rounded-lg border border-white/8 bg-slate-950/75 p-2.5 flex items-center justify-between gap-2">
                      <div className="text-[11px] font-bold tabular-nums">
                        <div className="text-[10px] uppercase text-slate-400">
                          {t(lang, 'freeTrack')}
                        </div>
                        <div className="text-yellow-300 mt-0.5">
                          +{tier.freeGold} {t(lang, 'gold')} · +{tier.freeGems}💎 · +{tier.freeShards}✨
                        </div>
                      </div>
                      {freeClaimed ? (
                        <span className="text-emerald-400 text-[11px] font-extrabold flex items-center gap-0.5 shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canClaimFree}
                          onClick={() => onClaimPassTier(tier.tier, 'free')}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold shrink-0 cursor-pointer ${
                            canClaimFree
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {canClaimFree ? t(lang, 'claim') : <Lock className="w-3 h-3" />}
                        </button>
                      )}
                    </div>

                    {/* Royal Premium Track Cell */}
                    <div className="rounded-lg border border-amber-400/25 bg-amber-950/20 p-2.5 flex items-center justify-between gap-2">
                      <div className="text-[11px] font-bold tabular-nums">
                        <div className="text-[10px] uppercase text-amber-400 flex items-center gap-1">
                          <Crown className="w-3 h-3" /> {t(lang, 'premiumTrack')}
                        </div>
                        <div className="text-amber-200 mt-0.5">
                          +{tier.premiumGold} {t(lang, 'gold')} · +{tier.premiumGems}💎 · +{tier.premiumShards}✨
                          {tier.premiumBoosterMatches ? ` · ${tier.premiumBoosterMatches}x 2XP` : ''}
                        </div>
                      </div>
                      {premClaimed ? (
                        <span className="text-emerald-400 text-[11px] font-extrabold flex items-center gap-0.5 shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canClaimPrem}
                          onClick={() => onClaimPassTier(tier.tier, 'premium')}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold shrink-0 cursor-pointer ${
                            canClaimPrem
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {canClaimPrem ? t(lang, 'claim') : <Lock className="w-3 h-3" />}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: Trophy Road */}
        {tab === 'trophyRoad' && (
          <div className="flex flex-col gap-3">
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-amber-300 tabular-nums">
                <Trophy className="w-5 h-5 text-amber-400" />
                {t(lang, 'trophies')}: {save.trophies}
              </div>
              <span className="text-xs text-slate-400 tabular-nums">
                {save.claimedTrophyMilestones.length} / {TROPHY_ROAD_MILESTONES.length} {t(lang, 'claimed')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TROPHY_ROAD_MILESTONES.map((m) => {
                const claimed = save.claimedTrophyMilestones.includes(m.id);
                const unlocked = save.trophies >= m.trophiesRequired;
                const canClaim = unlocked && !claimed;
                const rewardSkin = m.rewardSkinId
                  ? SKINS.find((s) => s.id === m.rewardSkinId) ?? null
                  : null;
                const rewardHero = rewardSkin ? getHeroDef(rewardSkin.heroId) : null;

                return (
                  <div
                    key={m.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                      canClaim
                        ? 'bg-amber-500/14 border-amber-400'
                        : claimed
                          ? 'bg-slate-900/50 border-emerald-500/35'
                          : 'bg-slate-900/85 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-display font-extrabold text-sm"
                          style={{ color: m.accentHex }}
                        >
                          {m.title}
                        </span>
                        <span className="text-xs font-black text-amber-300 flex items-center gap-1 tabular-nums">
                          <Trophy className="w-3.5 h-3.5" /> {m.trophiesRequired}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] font-bold tabular-nums">
                        <span className="text-yellow-300 flex items-center gap-1">
                          <Coins className="w-3 h-3" /> +{m.rewardGold} {t(lang, 'gold')}
                        </span>
                        <span className="text-cyan-300 flex items-center gap-1">
                          <Gem className="w-3 h-3" /> +{m.rewardGems} 💎
                        </span>
                        <span className="text-purple-300 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> +{m.rewardShards} {t(lang, 'shards')}
                        </span>
                      </div>

                      {rewardSkin && rewardHero && (
                        <div className="mt-2 pt-2 border-t border-white/8 flex items-center gap-2 text-[11px] font-bold">
                          <span
                            className="w-3 h-3 rounded-sm shrink-0 border border-white/25"
                            style={{
                              background: `linear-gradient(135deg, ${rewardSkin.swatchHex} 50%, ${rewardSkin.accentHex} 50%)`,
                            }}
                          />
                          <span className="text-amber-200 truncate">
                            {lang === 'en' ? 'Exclusive Gothic Skin' : 'Skin Gotic Exclusiv'}:{' '}
                            {rewardSkin.name} ({rewardHero.name})
                          </span>
                        </div>
                      )}
                    </div>

                    {claimed ? (
                      <div className="py-2 rounded-lg bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" /> {t(lang, 'claimed')}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canClaim}
                        onClick={() => onClaimTrophyMilestone(m.id)}
                        className={`w-full py-2 rounded-lg font-display font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${
                          canClaim
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Gift className="w-4 h-4" />
                        {canClaim
                          ? t(lang, 'claim')
                          : `${Math.max(0, m.trophiesRequired - save.trophies)} ${t(lang, 'trophies')}`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
