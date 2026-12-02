import type { User } from 'firebase/auth';
import {
  Cloud,
  CloudOff,
  Crown,
  LogIn,
  LogOut,
  RefreshCw,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { getHeroDef, getTrophyDivision } from '../game/data';
import { localizeDivision, t } from '../game/i18n';
import type { GlobalLeaderboardEntry, SaveData } from '../game/types';

interface CloudLeaderboardModalProps {
  user: User | null;
  save: SaveData;
  leaderboard: GlobalLeaderboardEntry[];
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  syncError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onManualSync: () => void;
  onClose: () => void;
}

export function CloudLeaderboardModal({
  user,
  save,
  leaderboard,
  syncStatus,
  syncError,
  onSignIn,
  onSignOut,
  onManualSync,
  onClose,
}: CloudLeaderboardModalProps) {
  const lang = save.settings.language;
  const awakenedCount = Object.values(save.heroes).filter((h) => h.awakened).length;
  const playerDivision = getTrophyDivision(save.trophies);
  const divSpan =
    playerDivision.nextTrophies !== null
      ? Math.max(1, playerDivision.nextTrophies - playerDivision.minTrophies)
      : 1;
  const divPct =
    playerDivision.nextTrophies !== null
      ? Math.min(100, Math.max(0, ((save.trophies - playerDivision.minTrophies) / divSpan) * 100))
      : 100;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-slate-950/82 overflow-y-auto">
      <div className="modal-scroll w-full max-w-[760px] max-h-[92vh] overflow-y-auto bg-[#090d16] border border-amber-400/35 rounded-2xl p-4 sm:p-6 shadow-2xl flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div>
            <h2 className="font-display font-black text-xl sm:text-2xl text-white flex items-center gap-2">
              <Cloud className="w-5 h-5 text-sky-400" />
              {t(lang, 'cloudTitle')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{t(lang, 'cloudSubtitle')}</p>
          </div>
          <button
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cloud Auth & Sync Card */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {user ? (
            <>
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-sky-500/20 border border-sky-400/50 flex items-center justify-center text-sky-300 font-display font-black text-lg shrink-0">
                  {(user.displayName ?? 'V').slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="font-display font-extrabold text-sm text-white truncate">
                    {user.displayName || (lang === 'en' ? 'Royal Hunter' : 'Vânător Regal')}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    Cloud · {t(lang, 'levelShort')}
                    {save.accountLevel} · {save.trophies} {t(lang, 'trophies')} ·{' '}
                    {lang === 'en' ? 'Dungeon' : 'Temniță'} {save.bestDungeonFloor}/5 ·{' '}
                    {awakenedCount} {lang === 'en' ? 'Awakened' : 'Treziri'}
                  </div>
                  {syncStatus === 'synced' && (
                    <div className="text-[11px] font-bold text-emerald-400 mt-0.5">
                      {lang === 'en'
                        ? 'Progress synced to Firebase Cloud'
                        : 'Progres sincronizat în Firebase Cloud'}
                    </div>
                  )}
                  {syncStatus === 'syncing' && (
                    <div className="text-[11px] font-bold text-sky-300 mt-0.5">
                      {lang === 'en' ? 'Syncing data...' : 'Se sincronizează datele...'}
                    </div>
                  )}
                  {syncError && (
                    <div className="text-[11px] font-bold text-rose-400 mt-0.5">{syncError}</div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onManualSync}
                  disabled={syncStatus === 'syncing'}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 text-white font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer transition"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                  />
                  {t(lang, 'syncNow')}
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition"
                >
                  <LogOut className="w-3.5 h-3.5" /> {t(lang, 'signOut')}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 shrink-0">
                  <CloudOff className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display font-extrabold text-sm text-white">
                    {lang === 'en' ? 'Playing Offline (Local Save)' : 'Joci în Modul Local (Offline)'}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {lang === 'en'
                      ? 'Connect Google to auto-sync across devices and join the live Global Top 50.'
                      : 'Conectează contul Google pentru salvare automată pe PC + Telefon și scor live în Clasament.'}
                  </div>
                  {syncError && (
                    <div className="text-[11px] font-bold text-rose-400 mt-1">{syncError}</div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onSignIn}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-black text-xs flex items-center justify-center gap-2 cursor-pointer transition shrink-0"
              >
                <LogIn className="w-4 h-4" />
                {t(lang, 'signInGoogle')}
              </button>
            </>
          )}
        </div>

        {/* Player Gothic Trophy Division Card */}
        <div className="bg-slate-900/85 border border-white/10 rounded-xl px-4 py-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: playerDivision.accentHex }}
              />
              <span className="text-slate-400 font-semibold">{t(lang, 'divisionLabel')}:</span>
              <span
                className="font-display font-black text-sm"
                style={{ color: playerDivision.accentHex }}
              >
                {localizeDivision(lang, playerDivision.name)}
              </span>
            </div>
            <span className="text-amber-300 font-extrabold tabular-nums flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5" />
              {save.trophies}
              {playerDivision.nextTrophies !== null
                ? ` / ${playerDivision.nextTrophies}`
                : lang === 'en'
                  ? ' · Apex'
                  : ' · Suprem'}
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-950 rounded-sm overflow-hidden">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${divPct}%`,
                backgroundColor: playerDivision.accentHex,
              }}
            />
          </div>
        </div>

        {/* Global Top 50 Leaderboard */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="text-xs font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Crown className="w-4 h-4" /> {t(lang, 'globalLeaderboard')} (Top 50)
            </div>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {leaderboard.length} {lang === 'en' ? 'registered hunters' : 'vânători înregistrați'}
            </span>
          </div>

          {!user ? (
            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-300">
              {t(lang, 'noLeaderboardData')}
            </div>
          ) : leaderboard.length === 0 ? (
            <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
              {lang === 'en'
                ? 'Leaderboard loading or you are the first champion! Press Sync Now to appear at #1.'
                : 'Clasamentul se încarcă sau ești primul campion înregistrat! Apasă „Sincronizează” pentru a apărea pe Locul #1.'}
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {leaderboard.map((entry, idx) => {
                const hero = getHeroDef(entry.favoriteHeroId);
                const entryDiv = getTrophyDivision(entry.trophies);
                const isMe = user?.uid === entry.uid;
                const rank = idx + 1;
                return (
                  <div
                    key={entry.uid}
                    className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs tabular-nums ${
                      isMe
                        ? 'bg-amber-500/14 border-amber-400/75'
                        : 'bg-slate-900/80 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 text-center font-display font-black text-sm shrink-0 ${
                          rank === 1
                            ? 'text-amber-300'
                            : rank === 2
                              ? 'text-slate-200'
                              : rank === 3
                                ? 'text-orange-400'
                                : 'text-slate-500'
                        }`}
                      >
                        #{rank}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display font-extrabold text-white truncate flex items-center gap-1.5">
                          <span>{entry.displayName}</span>
                          {isMe && (
                            <span className="text-[10px] font-black text-amber-300">
                              {lang === 'en' ? '(YOU)' : '(TU)'}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-2 flex-wrap">
                          <span style={{ color: entryDiv.accentHex }} className="font-bold">
                            {localizeDivision(lang, entryDiv.name)}
                          </span>
                          <span>·</span>
                          <span>
                            {t(lang, 'levelShort')}
                            {entry.accountLevel}
                          </span>
                          <span>·</span>
                          <span style={{ color: hero.accentHex }}>{hero.name}</span>
                          <span>·</span>
                          <span className="flex items-center gap-0.5 text-slate-300">
                            <Swords className="w-2.5 h-2.5" />{' '}
                            {lang === 'en' ? 'Dungeon' : 'Temniță'} {entry.bestDungeonFloor}/5
                          </span>
                          {entry.awakenedCount > 0 && (
                            <>
                              <span>·</span>
                              <span className="text-amber-300 flex items-center gap-0.5">
                                <Sparkles className="w-2.5 h-2.5" /> {entry.awakenedCount}{' '}
                                {lang === 'en' ? 'Awakened' : 'Treziri'}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-display font-black text-sm text-amber-400 flex items-center justify-end gap-1">
                        <Trophy className="w-3.5 h-3.5" /> {entry.trophies}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {entry.wins} {t(lang, 'wins')}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
