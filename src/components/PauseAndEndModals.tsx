import {
  Clock,
  Coins,
  Crown,
  Flag,
  Gem,
  Home,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Skull,
  Sparkles,
  Star,
  Swords,
  Trophy,
} from 'lucide-react';
import { PERKS, getArenaDef, getHeroDef } from '../game/data';
import { localizeArena, localizeRole, t } from '../game/i18n';
import type { LanguageCode, MatchResult } from '../game/types';

interface PauseModalProps {
  lang?: LanguageCode;
  onResume: () => void;
  onOpenOptions: () => void;
  onQuit: () => void;
}

export function PauseModal({ lang = 'ro', onResume, onOpenOptions, onQuit }: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/78">
      <div className="animate-hero-enter w-full max-w-[390px] bg-[#080c15]/96 border border-white/12 rounded-2xl p-6 shadow-2xl flex flex-col items-center gap-4 text-center">
        <div>
          <h2 className="font-display font-black text-2xl text-white">
            {t(lang, 'pausedTitle')}
          </h2>
          <p className="text-xs text-slate-400 mt-1">{t(lang, 'pausedSub')}</p>
        </div>

        {/* Clean Controls Reference */}
        <div className="w-full bg-slate-900/75 border border-white/8 rounded-xl px-3.5 py-2.5 text-[11px] text-slate-300 grid grid-cols-2 gap-y-1.5 gap-x-3 text-left">
          <div>
            <span className="text-amber-300 font-bold">{t(lang, 'ctrlMoveKey')}</span>
          </div>
          <div>
            <span className="text-sky-300 font-bold">{t(lang, 'ctrlDashKey')}</span> · Dash
          </div>
          <div>
            <span className="text-violet-300 font-bold">R</span> ·{' '}
            {lang === 'en' ? 'Tactical Skill' : 'Putere Tactică'}
          </div>
          <div>
            <span className="text-amber-300 font-bold">E</span> ·{' '}
            {lang === 'en' ? 'Ultimate' : 'Supremă'}
          </div>
          <div className="col-span-2 pt-1 border-t border-white/8 text-slate-400 flex flex-col gap-1">
            <div>
              <span className="text-cyan-300 font-bold">C / Q</span> ·{' '}
              {lang === 'en' ? 'Chrono-Rift (100% Resonance)' : 'Ruptură de Timp (100% Rezonanță)'}
            </div>
            <div>
              <span className="text-amber-300 font-bold">B</span> ·{' '}
              {lang === 'en' ? 'Gothic Relic Armory (live in match)' : 'Magazin Relicve Gotice (live în meci)'}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 w-full mt-1">
          <button
            onClick={onResume}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-black text-sm flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <Play className="w-4 h-4 fill-slate-950" /> {t(lang, 'resume')}
          </button>
          <button
            onClick={onOpenOptions}
            className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-100 font-display font-bold text-sm flex items-center justify-center gap-2 border border-white/10 cursor-pointer transition"
          >
            <Settings className="w-4 h-4 text-amber-400" /> {t(lang, 'optionsTitle')}
          </button>
          <button
            onClick={onQuit}
            className="w-full py-3 rounded-xl bg-slate-900/70 hover:bg-slate-800 text-slate-300 font-display font-bold text-sm flex items-center justify-center gap-2 border border-white/8 cursor-pointer transition"
          >
            <Home className="w-4 h-4" /> {t(lang, 'quitToLobby')}
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  lang?: LanguageCode;
  result: MatchResult;
  onPlayAgain: () => void;
  onReturnTitle: () => void;
}

export function GameOverModal({
  lang = 'ro',
  result,
  onPlayAgain,
  onReturnTitle,
}: GameOverModalProps) {
  const hero = getHeroDef(result.heroId);
  const arena = getArenaDef(result.arenaId);
  const locArena = localizeArena(lang, arena.id, arena.name, arena.subtitle, arena.biomeBonus);
  const earnedPerk = result.earnedStarterPerkId
    ? PERKS.find((p) => p.id === result.earnedStarterPerkId)
    : null;
  const unlockedHeroes = (result.unlockedHeroIds ?? []).map((id) => getHeroDef(id));

  const parries = result.perfectParries ?? 0;
  const breaks = result.stanceBreaks ?? 0;
  const maxCombo = result.maxCombo ?? 0;
  const xpBd = result.xpBreakdown;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/82 overflow-y-auto">
      <div className="animate-hero-enter w-full max-w-[540px] max-h-[94vh] overflow-y-auto bg-[#080c15]/96 border border-white/12 rounded-2xl p-5 sm:p-6 shadow-2xl flex flex-col items-center gap-4 text-center">
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center border shrink-0 ${
            result.victory
              ? 'bg-amber-500/15 border-amber-400/60 text-amber-400'
              : 'bg-slate-900 border-white/12 text-slate-300'
          }`}
        >
          <Crown className="w-8 h-8" />
        </div>

        <div>
          <div className="text-xs font-bold text-slate-400 flex flex-wrap items-center justify-center gap-1.5">
            {result.modeId === 'cathedral_siege' ? (
              <span className="text-rose-300">
                {lang === 'en' ? 'Cathedral Siege' : 'Asediul Catedralei'} ·{' '}
                {result.cathedralWavesCleared ?? result.roundsCleared ?? 0}/5
              </span>
            ) : result.modeId === 'dungeon' ? (
              <span className="text-amber-300">
                {lang === 'en' ? 'Dungeon' : 'Temniță'} · {result.dungeonFloorCleared ?? 0}/5
              </span>
            ) : result.modeId === 'rounds' ? (
              <span className="text-amber-300">
                {lang === 'en' ? 'Rounds' : 'Runde'} · {result.roundsCleared ?? 0}/5
              </span>
            ) : (
              <span className="text-amber-300">
                {t(lang, 'place')} #{result.placement} / {result.totalHunters}
              </span>
            )}
            <span className="text-slate-600">·</span>
            <span style={{ color: arena.accentHex }} className="font-bold">
              {locArena.name}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-white font-bold">{hero.name}</span>
          </div>
          <h2 className="font-display font-black text-3xl text-white mt-1">
            {result.victory ? t(lang, 'victory') : t(lang, 'matchEnded')}
          </h2>
          <p className="text-xs text-slate-400 mt-1">{result.reason}</p>
        </div>

        {/* Core Stats Summary */}
        <div className="grid grid-cols-3 gap-2.5 w-full bg-slate-900/80 border border-white/8 rounded-xl p-3.5 text-xs tabular-nums">
          <div>
            <div className="text-slate-400">{t(lang, 'score')}</div>
            <div className="font-display font-black text-xl text-amber-400 mt-0.5">
              {result.score}
            </div>
          </div>
          <div>
            <div className="text-slate-400 flex items-center justify-center gap-1">
              <Skull className="w-3.5 h-3.5 text-rose-400" /> {t(lang, 'kills')}
            </div>
            <div className="font-display font-black text-xl text-white mt-0.5">
              {result.kills}
            </div>
          </div>
          <div>
            <div className="text-slate-400">{lang === 'en' ? 'Arena Lv' : 'Nivel Arenă'}</div>
            <div className="font-display font-black text-xl text-sky-400 mt-0.5">
              {t(lang, 'levelShort')} {result.heroLevelReached}
            </div>
          </div>
        </div>

        {/* Chrono-Combat Mastery Row */}
        <div className="grid grid-cols-3 gap-2 w-full text-xs tabular-nums">
          <div className="bg-slate-900/60 border border-white/8 rounded-xl py-2 px-2.5">
            <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
              <Shield className="w-3 h-3 text-sky-400" /> {t(lang, 'parries')}
            </div>
            <div className="font-display font-extrabold text-base text-sky-300 mt-0.5">
              {parries}
            </div>
          </div>
          <div className="bg-slate-900/60 border border-white/8 rounded-xl py-2 px-2.5">
            <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
              <Clock className="w-3 h-3 text-cyan-400" /> {t(lang, 'stanceBreaks')}
            </div>
            <div className="font-display font-extrabold text-base text-cyan-300 mt-0.5">
              {breaks}
            </div>
          </div>
          <div className="bg-slate-900/60 border border-white/8 rounded-xl py-2 px-2.5">
            <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
              <Swords className="w-3 h-3 text-amber-400" /> Combo Max
            </div>
            <div className="font-display font-extrabold text-base text-amber-300 mt-0.5">
              x{maxCombo}
            </div>
          </div>
        </div>

        {(result.miniBossesKilled > 0 ||
          (result.eclipseBossesKilled ?? 0) > 0 ||
          result.territoriesCaptured > 0) && (
          <div className="text-[11px] font-medium text-slate-400 tabular-nums flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
            <span>
              {t(lang, 'bosses')}: <span className="text-amber-300 font-bold">{result.miniBossesKilled}</span>
            </span>
            {(result.eclipseBossesKilled ?? 0) > 0 && (
              <>
                <span className="text-slate-600">·</span>
                <span>
                  {t(lang, 'hudBloodMoon')}:{' '}
                  <span className="text-rose-300 font-bold">{result.eclipseBossesKilled}</span>
                </span>
              </>
            )}
            <span className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1">
              <Flag className="w-3 h-3 text-emerald-400" />
              {result.territoriesCaptured}
            </span>
          </div>
        )}

        {/* Rewards & Detailed XP Breakdown */}
        <div className="w-full bg-slate-900/75 border border-white/10 rounded-xl p-3.5 flex flex-col gap-2.5">
          <div className="text-[11px] font-bold text-slate-400">{t(lang, 'rewardsEarned')}</div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm font-extrabold tabular-nums">
            <span className="flex items-center gap-1.5 text-yellow-300">
              <Coins className="w-4 h-4" /> +{result.goldEarned} {t(lang, 'gold')}
            </span>
            {result.gemsEarned > 0 && (
              <span className="flex items-center gap-1.5 text-cyan-300">
                <Gem className="w-4 h-4" /> +{result.gemsEarned} {t(lang, 'gems')}
              </span>
            )}
            <span
              className={`flex items-center gap-1.5 ${
                result.trophiesDelta >= 0 ? 'text-amber-400' : 'text-rose-400'
              }`}
            >
              <Trophy className="w-4 h-4" />{' '}
              {result.trophiesDelta >= 0 ? `+${result.trophiesDelta}` : result.trophiesDelta}
            </span>
            <span className="flex items-center gap-1.5 text-emerald-400">
              <Star className="w-4 h-4" /> +{result.accountXpEarned} XP
            </span>
            {(result.stoneShardsEarned ?? 0) > 0 && (
              <span className="flex items-center gap-1.5 text-purple-300">
                <Sparkles className="w-4 h-4" /> +{result.stoneShardsEarned} {t(lang, 'shards')}
              </span>
            )}
          </div>

          {/* Transparent XP Breakdown */}
          {xpBd && (
            <div className="pt-2 border-t border-white/8 text-[11px] text-slate-300 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 tabular-nums">
              <span>
                {t(lang, 'baseXp')}: <b className="text-white">+{xpBd.base}</b>
              </span>
              <span>
                {t(lang, 'combatXp')}: <b className="text-sky-300">+{xpBd.combat}</b>
              </span>
              <span>
                {t(lang, 'objectiveXp')}: <b className="text-amber-300">+{xpBd.objectives}</b>
              </span>
              {xpBd.boosterBonus > 0 && (
                <span className="text-violet-300 font-bold">
                  {t(lang, 'boosterXp')}: +{xpBd.boosterBonus}
                </span>
              )}
              {xpBd.passBonus > 0 && (
                <span className="text-amber-300 font-bold">
                  {t(lang, 'royalPassBonus')}: +{xpBd.passBonus}
                </span>
              )}
            </div>
          )}

          {result.leveledUpAccount && result.newAccountLevel && (
            <div className="text-xs font-extrabold text-amber-300 pt-2 border-t border-white/8 tabular-nums">
              {t(lang, 'accountLevel')} → {t(lang, 'levelShort')} {result.newAccountLevel}
              {(result.levelUpGoldBonus ?? 0) > 0 && (
                <span className="text-emerald-300 ml-2">
                  (+{result.levelUpGoldBonus} {t(lang, 'gold')} · +{result.levelUpGemsBonus ?? 0} 💎)
                </span>
              )}
            </div>
          )}
        </div>

        {/* Newly Unlocked Hero */}
        {unlockedHeroes.length > 0 && (
          <div className="w-full bg-amber-500/10 border border-amber-400/45 rounded-xl p-3 text-left flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/18 flex items-center justify-center shrink-0">
              <Star className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-amber-300">
                {t(lang, 'newHeroUnlocked')}
              </div>
              <div className="font-display font-extrabold text-sm text-white">
                {unlockedHeroes.map((h) => `${h.name} (${localizeRole(lang, h.role)})`).join(', ')}
              </div>
            </div>
          </div>
        )}

        {/* Newly Earned Starter Perk */}
        {earnedPerk && (
          <div className="w-full bg-emerald-500/10 border border-emerald-400/40 rounded-xl p-3 text-left flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/18 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" style={{ color: earnedPerk.accentColor }} />
            </div>
            <div>
              <div className="text-[11px] font-bold text-emerald-300">
                {t(lang, 'starterPerkEarned')}
              </div>
              <div className="font-display font-extrabold text-sm text-white">
                {earnedPerk.name}
              </div>
              <div className="text-[11px] text-slate-300 leading-snug">
                {earnedPerk.description}
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-2 gap-3 w-full mt-1">
          <button
            onClick={onReturnTitle}
            className="py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-white font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <Home className="w-4 h-4" /> {t(lang, 'backToLobby')}
          </button>
          <button
            onClick={onPlayAgain}
            className="py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-black text-sm flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <RotateCcw className="w-4 h-4" /> {t(lang, 'playAgain')}
          </button>
        </div>
      </div>
    </div>
  );
}
