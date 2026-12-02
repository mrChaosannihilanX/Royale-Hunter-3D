import {
  Clock,
  Coins,
  Crosshair,
  Crown,
  EyeOff,
  Flag,
  Flame,
  Gem,
  HeartPulse,
  Moon,
  Pause,
  PawPrint,
  Shield,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { GAME_MODES, MATCH_RELICS, PERKS, getArenaDef, getHeroDef } from '../game/data';
import { localizeArena, localizeLunarPhase, localizeMode, t } from '../game/i18n';
import type { GameModeId, HUDState, HeroId, LanguageCode } from '../game/types';

interface MatchHUDProps {
  hud: HUDState;
  modeId: GameModeId;
  heroId: HeroId;
  lang?: LanguageCode;
  muted: boolean;
  showRadar: boolean;
  relicShopOpen?: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenRelicShop: () => void;
  onDash: () => void;
  onSkill: () => void;
  onUltimate: () => void;
  onTimeRift: () => void;
  onJoystickMove: (nx: number, nz: number) => void;
}

export function MatchHUD({
  hud,
  modeId,
  heroId,
  lang = 'ro',
  muted,
  showRadar,
  relicShopOpen = false,
  onToggleMute,
  onPause,
  onOpenRelicShop,
  onDash,
  onSkill,
  onUltimate,
  onTimeRift,
  onJoystickMove,
}: MatchHUDProps) {
  const mode = GAME_MODES.find((m) => m.id === modeId) ?? GAME_MODES[0];
  const locMode = localizeMode(lang, mode.id, mode.name, mode.subtitle, mode.description);
  const hero = getHeroDef(heroId);
  const arena = getArenaDef(hud.arenaId);
  const locArena = localizeArena(lang, arena.id, arena.name, arena.subtitle, arena.biomeBonus);

  const canBuyAnyRelic =
    hud.ownedRelicIds.length < 6 &&
    MATCH_RELICS.some(
      (r) => !hud.ownedRelicIds.includes(r.id) && hud.matchGold >= r.cost,
    );

  const lunarLabel =
    hud.lunarPhase === 'blood_moon'
      ? `${localizeLunarPhase(lang, 'blood_moon')} · +20% DMG`
      : localizeLunarPhase(lang, hud.lunarPhase);

  const mins = Math.floor(hud.timeRemaining / 60);
  const secs = Math.floor(hud.timeRemaining % 60);
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));
  const resonancePct = Math.max(0, Math.min(100, hud.resonance));
  const riftPct =
    hud.timeRiftActive && hud.timeRiftMax > 0
      ? Math.max(0, Math.min(100, (hud.timeRiftRemaining / hud.timeRiftMax) * 100))
      : 0;
  const riftReady = !hud.timeRiftActive && hud.resonance >= 100;

  const resonanceLabel = hud.timeRiftActive
    ? `${lang === 'en' ? 'TIME RIFT' : 'RUPTURĂ DE TIMP'} · ${hud.timeRiftRemaining.toFixed(1)}s`
    : hud.resonanceTier === 3
      ? lang === 'en'
        ? 'CHRONO RIFT READY [C]'
        : 'RUPTURĂ PREGĂTITĂ [C]'
      : hud.resonanceTier === 2
        ? lang === 'en'
          ? 'OVERCHARGED +24%'
          : 'SUPRAÎNCĂRCAT +24%'
        : hud.resonanceTier === 1
          ? lang === 'en'
            ? 'FLOW +12%'
            : 'FLUX +12%'
          : lang === 'en'
            ? 'CHRONO RESONANCE'
            : 'REZONANȚĂ CRONO';

  const activePerkEntries = Object.entries(hud.activePerks).slice(0, 6);

  // Floating Virtual Joystick (bottom-left touch zone)
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);
  const [stickOrigin, setStickOrigin] = useState<{ x: number; y: number } | null>(null);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const draggingRef = useRef(false);

  const startStick = (clientX: number, clientY: number) => {
    const el = zoneRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ox = clientX - rect.left;
    const oy = clientY - rect.top;
    originRef.current = { x: ox, y: oy };
    setStickOrigin({ x: ox, y: oy });
    setKnobPos({ x: 0, y: 0 });
    draggingRef.current = true;
    onJoystickMove(0, 0);
  };

  const updateStick = (clientX: number, clientY: number) => {
    const el = zoneRef.current;
    const orig = originRef.current;
    if (!el || !orig) return;
    const rect = el.getBoundingClientRect();
    const maxR = 44;
    let dx = clientX - rect.left - orig.x;
    let dy = clientY - rect.top - orig.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobPos({ x: dx, y: dy });
    onJoystickMove(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    draggingRef.current = false;
    originRef.current = null;
    setStickOrigin(null);
    setKnobPos({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
      {/* TOP PERIMETER */}
      <div className="flex items-start justify-between gap-2.5">
        {/* Top-Left: Crisp Telemetry Bar + Lunar Cycle */}
        <div className="flex flex-col gap-1.5 items-start">
          <div className="bg-[#080c15]/92 border border-white/10 rounded-xl px-3 py-2 flex items-center gap-3 shadow-lg">
            <div>
              <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 whitespace-nowrap">
                <span className="hidden sm:inline">{locMode.name}</span>
                <span className="hidden sm:inline text-slate-600">·</span>
                <span style={{ color: arena.accentHex }}>{locArena.name}</span>
              </div>
              <div
                className={`font-display font-black text-lg sm:text-2xl tabular-nums leading-none mt-0.5 ${
                  hud.timeRemaining <= 15 ? 'text-rose-400' : 'text-white'
                }`}
              >
                {timeStr}
              </div>
            </div>

            <div className="h-7 w-px bg-white/10" />

            <div className="flex items-center gap-2.5 sm:gap-3.5 text-xs font-bold tabular-nums">
              <div className="flex flex-col">
                <span className="text-[9px] text-slate-400">{t(lang, 'score').toUpperCase()}</span>
                <span className="text-amber-400 text-xs sm:text-sm font-extrabold">{hud.score}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] text-slate-400">
                  {lang === 'en' ? 'KILLS' : 'ELIM.'}
                </span>
                <span className="text-rose-400 text-xs sm:text-sm font-extrabold flex items-center gap-1">
                  <Skull className="w-3 h-3" />
                  {hud.kills}
                  {hud.killStreak >= 2 && (
                    <span className="text-[10px] text-amber-300 font-black">x{hud.killStreak}</span>
                  )}
                </span>
              </div>
              <div className="hidden md:flex flex-col">
                <span className="text-[9px] text-slate-400">{t(lang, 'gold').toUpperCase()}</span>
                <span className="text-yellow-300 text-sm font-extrabold flex items-center gap-1">
                  <Coins className="w-3 h-3" />+{hud.goldEarned}
                </span>
              </div>
              <div
                className="flex flex-col"
                title={
                  lang === 'en'
                    ? 'Controlled territories (+12% Damage each)'
                    : 'Teritorii controlate (+12% Daune per teritoriu)'
                }
              >
                <span className="text-[9px] text-slate-400">
                  {lang === 'en' ? 'ZONES' : 'ZONE'}
                </span>
                <span className="text-emerald-400 text-xs sm:text-sm font-extrabold flex items-center gap-0.5">
                  <Flag className="w-3 h-3" />
                  {hud.territoriesOwned}/{hud.territoriesTotal}
                </span>
              </div>
            </div>
          </div>

          {/* Compact Lunar Cycle Status */}
          <div
            className={`bg-[#080c15]/90 border rounded-lg px-2.5 py-1 text-[10px] font-extrabold flex items-center gap-1.5 tabular-nums shadow-md whitespace-nowrap ${
              hud.lunarPhase === 'blood_moon'
                ? 'border-rose-500/75 text-rose-300'
                : hud.lunarPhase === 'full_moon'
                  ? 'border-sky-400/40 text-sky-200'
                  : 'border-white/10 text-slate-300'
            }`}
          >
            <Moon
              className={`w-3 h-3 shrink-0 ${
                hud.lunarPhase === 'blood_moon'
                  ? 'text-rose-400'
                  : hud.lunarPhase === 'full_moon'
                    ? 'text-sky-300'
                    : 'text-amber-300'
              }`}
            />
            <span>{lunarLabel}</span>
            <span className="text-slate-500">·</span>
            <span>{Math.ceil(hud.lunarTimeLeft)}s</span>
          </div>
        </div>

        {/* Top-Center: MOBA Nexus Bar, Rounds, Boss, Target Lock & Combat Callouts */}
        <div className="flex flex-col items-center gap-1.5 max-w-[380px] w-full mx-auto">
          {/* Compact MOBA Nexus & Turrets Strip */}
          <div className="w-full bg-[#080c15]/92 border border-white/10 rounded-xl px-3 py-1.5 shadow-lg">
            <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold tabular-nums">
              <div className="flex-1 flex flex-col gap-0.5">
                <div className="flex items-center justify-between text-sky-300">
                  <span className="flex items-center gap-1">
                    <Shield className="w-3 h-3 text-sky-400" />
                    {t(lang, 'hudBlueTeam')}
                  </span>
                  <span className="text-[9px] text-sky-200/85">
                    T:{hud.blueTurretsAlive} · {Math.round(hud.blueNexusHpRatio * 100)}%
                  </span>
                </div>
                <div className="w-full h-1 bg-slate-900 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-all duration-150"
                    style={{ width: `${Math.round(hud.blueNexusHpRatio * 100)}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col items-center px-2 border-x border-white/10 shrink-0">
                <div className="text-[11px] font-black leading-none flex items-center gap-1">
                  <span className="text-sky-400">{hud.teamScoreBlue}</span>
                  <span className="text-slate-600 text-[9px]">:</span>
                  <span className="text-rose-400">{hud.teamScoreRed}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[9px] text-slate-400 mt-0.5">
                  <span title={t(lang, 'hudMinions')}>CS {hud.minionsSlain}</span>
                  <span
                    className="text-cyan-300 flex items-center gap-0.5"
                    title={t(lang, 'hudCrystals')}
                  >
                    <Gem className="w-2.5 h-2.5" />
                    {hud.crystalsDestroyed}
                  </span>
                </div>
              </div>

              <div className="flex-1 flex flex-col gap-0.5">
                <div className="flex items-center justify-between text-rose-300">
                  <span className="text-[9px] text-rose-200/85">
                    {Math.round(hud.redNexusHpRatio * 100)}% · T:{hud.redTurretsAlive}
                  </span>
                  <span className="flex items-center gap-1">
                    {t(lang, 'hudRedTeam')}
                    <Shield className="w-3 h-3 text-rose-400" />
                  </span>
                </div>
                <div className="w-full h-1 bg-slate-900 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-rose-500 transition-all duration-150 ml-auto"
                    style={{ width: `${Math.round(hud.redNexusHpRatio * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {hud.isRoundsMode && (
            <div
              className={`w-full bg-[#080c15]/94 rounded-xl px-3 py-1.5 shadow-lg border ${
                hud.isCathedralSiege
                  ? 'border-rose-500/65'
                  : hud.dungeonFloor !== null
                    ? 'border-rose-400/50'
                    : 'border-cyan-400/45'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-extrabold mb-1 tabular-nums">
                <span
                  className={`flex items-center gap-1.5 ${
                    hud.isCathedralSiege || hud.dungeonFloor !== null
                      ? 'text-rose-300'
                      : 'text-cyan-300'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5" />
                  {hud.isCathedralSiege
                    ? `ASEDIUL CATEDRALEI · VAL ${hud.currentRound}/${hud.totalRounds}`
                    : hud.dungeonFloor !== null
                      ? `ETAJ ${hud.dungeonFloor}/${hud.totalRounds}`
                      : `RUNDA ${hud.currentRound}/${hud.totalRounds}`}
                  {hud.roundTitle && (
                    <span className="text-slate-300 font-semibold truncate max-w-[155px]">
                      · {hud.roundTitle}
                    </span>
                  )}
                </span>
                <span className="text-amber-300 shrink-0">
                  {hud.roundEnemiesLeft}/{hud.roundEnemiesTotal}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-900 rounded-sm overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    hud.isCathedralSiege || hud.dungeonFloor !== null ? 'bg-rose-500' : 'bg-cyan-400'
                  }`}
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(
                        100,
                        ((hud.roundEnemiesTotal - hud.roundEnemiesLeft) /
                          Math.max(1, hud.roundEnemiesTotal)) *
                          100,
                      ),
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.activeEventBanner && (
            <div className="bg-rose-950/95 border border-amber-400/60 text-amber-200 font-display font-extrabold text-[11px] tracking-wide px-3.5 py-1 rounded-lg shadow-lg text-center">
              {hud.activeEventBanner}
            </div>
          )}

          {hud.bossHpRatio !== null && hud.bossName && (
            <div
              className={`w-full bg-[#080c15]/92 rounded-xl px-3 py-1.5 shadow-lg border ${
                hud.bossShieldRatio !== null
                  ? 'border-cyan-400/75'
                  : hud.bossIsMini
                    ? 'border-amber-400/55'
                    : 'border-purple-400/55'
              }`}
            >
              <div
                className={`flex items-center justify-between text-[11px] font-extrabold mb-1 ${
                  hud.bossIsMini ? 'text-amber-300' : 'text-purple-300'
                }`}
              >
                <span className="truncate pr-2">
                  {hud.bossIsMini ? 'MINI-BOSS · ' : 'BOSS · '}
                  {hud.bossName}
                </span>
                <span className="tabular-nums shrink-0">{Math.round(hud.bossHpRatio * 100)}%</span>
              </div>
              <div className="w-full h-2 bg-slate-900 rounded-sm overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    hud.bossIsMini ? 'bg-amber-500' : 'bg-purple-500'
                  }`}
                  style={{ width: `${hud.bossHpRatio * 100}%` }}
                />
              </div>
              {hud.bossShieldRatio !== null && (
                <div className="mt-1.5">
                  <div className="flex items-center justify-between text-[9px] font-extrabold text-cyan-300 tabular-nums mb-0.5">
                    <span>SCUT DE FAZĂ · SPARGE PENTRU STANCE BREAK</span>
                    <span>{Math.round(hud.bossShieldRatio * 100)}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-900 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-cyan-400 transition-all duration-75"
                      style={{ width: `${Math.round(hud.bossShieldRatio * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {hud.lockedTargetName && hud.lockedTargetHpRatio !== null && (
            <div className="bg-[#080c15]/90 border border-rose-500/40 rounded-lg px-3 py-1 w-[210px] shadow-md">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-200 mb-0.5">
                <span className="flex items-center gap-1 truncate pr-2">
                  <Crosshair className="w-3 h-3 text-rose-400 shrink-0" />
                  <span className="truncate">{hud.lockedTargetName}</span>
                </span>
                <span className="text-rose-300 tabular-nums">
                  {Math.round(hud.lockedTargetHpRatio * 100)}%
                </span>
              </div>
              <div className="w-full h-1 bg-slate-900 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-all duration-75"
                  style={{ width: `${hud.lockedTargetHpRatio * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Hero + Pet Synergy Callout */}
          {hud.petSynergyBanner && (
            <div
              key={hud.petSynergyBanner}
              className="animate-callout-pop bg-[#080c15]/96 border border-amber-400/80 text-amber-200 font-display font-black text-xs tracking-wide px-4 py-1.5 rounded-xl shadow-xl flex items-center gap-2 text-center"
            >
              <PawPrint className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              {hud.petSynergyBanner}
            </div>
          )}

          {/* Kinetic Chrono-Combat Callout (Parry / Stance Break / Time Rift) */}
          {hud.combatCallout && !hud.petSynergyBanner && (
            <div
              key={hud.combatCallout}
              className="animate-callout-pop bg-[#080c15]/96 border border-sky-400/75 text-sky-200 font-display font-black text-xs sm:text-sm tracking-wider px-4 py-1.5 rounded-xl shadow-xl flex items-center gap-2 text-center"
            >
              <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              {hud.combatCallout}
            </div>
          )}

          {hud.announcement && !hud.combatCallout && !hud.petSynergyBanner && (
            <div className="bg-amber-500 text-slate-950 font-display font-black text-xs tracking-wide px-4 py-1 rounded-lg shadow-lg text-center">
              {hud.announcement}
            </div>
          )}
        </div>

        {/* Top-Right: Minimap + Compact Leaderboard + Utilities */}
        <div className="flex items-start gap-2">
          <div className="flex flex-col items-end gap-2">
            {!hud.isRoundsMode && (
              <div className="hidden sm:flex flex-col bg-[#080c15]/90 border border-white/10 rounded-xl px-3 py-2 min-w-[176px] shadow-lg">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center justify-between">
                  <span>
                    {lang === 'en' ? 'Standings' : 'Clasament'} ({hud.aliveHunters}/{hud.totalHunters})
                  </span>
                  <Crown className="w-3 h-3 text-amber-400" />
                </div>
                <div className="flex flex-col gap-0.5">
                  {hud.leaderboard.slice(0, 5).map((entry, idx) => (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between text-[11px] px-1.5 py-0.5 rounded tabular-nums ${
                        entry.isPlayer
                          ? 'bg-amber-500/18 text-amber-300 font-extrabold'
                          : entry.alive
                            ? 'text-slate-300 font-semibold'
                            : 'text-slate-500 line-through'
                      }`}
                    >
                      <span className="truncate max-w-[96px] flex items-center gap-1">
                        <span className="text-slate-500">{idx + 1}.</span>
                        {entry.hasCrown && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                        {entry.name}
                      </span>
                      <span>{entry.score}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3-Lane MOBA Minimap */}
            {showRadar && (
              <div className="flex flex-col items-center bg-[#080c15]/92 border border-white/10 rounded-xl p-1 sm:p-1.5 shadow-lg">
                <svg viewBox="-50 -50 100 100" className="w-[72px] h-[72px] sm:w-[100px] sm:h-[100px]">
                  <rect
                    x="-47"
                    y="-47"
                    width="94"
                    height="94"
                    rx="10"
                    fill="#0a1322"
                    stroke="#334155"
                    strokeWidth="1.5"
                  />
                  <line
                    x1="-38"
                    y1="-38"
                    x2="38"
                    y2="38"
                    stroke="#0c4a6e"
                    strokeWidth="6"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                  <line
                    x1="-38"
                    y1="-38"
                    x2="38"
                    y2="38"
                    stroke="#38bdf8"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    opacity="0.35"
                  />
                  <polyline
                    points="-26,26 -31,10 -31,-26 -10,-31 26,-26"
                    fill="none"
                    stroke="#475569"
                    strokeWidth="3.6"
                    strokeLinejoin="round"
                    opacity="0.75"
                  />
                  <polyline
                    points="-26,26 -10,31 26,31 31,10 26,-26"
                    fill="none"
                    stroke="#475569"
                    strokeWidth="3.6"
                    strokeLinejoin="round"
                    opacity="0.75"
                  />
                  <line
                    x1="-26"
                    y1="26"
                    x2="26"
                    y2="-26"
                    stroke="#64748b"
                    strokeWidth="3.8"
                    opacity="0.8"
                  />
                  <circle
                    cx="-25"
                    cy="25"
                    r="8.5"
                    fill="#0284c7"
                    fillOpacity="0.22"
                    stroke="#38bdf8"
                    strokeWidth="0.7"
                    strokeOpacity="0.55"
                  />
                  <circle
                    cx="25"
                    cy="-25"
                    r="8.5"
                    fill="#dc2626"
                    fillOpacity="0.22"
                    stroke="#ef4444"
                    strokeWidth="0.7"
                    strokeOpacity="0.55"
                  />

                  {hud.radarStormRatio < 0.99 && (
                    <circle
                      cx="0"
                      cy="0"
                      r={Math.max(4, hud.radarStormRatio * 46)}
                      fill="none"
                      stroke="#c084fc"
                      strokeWidth="1.5"
                      strokeDasharray="3 2"
                    />
                  )}

                  {hud.radarBlips.map((b, idx) => {
                    const bx = Math.max(-43, Math.min(43, b.x * 43));
                    const bz = Math.max(-43, Math.min(43, b.z * 43));

                    if (b.kind === 'blue_minion' || b.kind === 'red_minion') {
                      return (
                        <circle
                          key={`m-${idx}`}
                          cx={bx}
                          cy={bz}
                          r="1.35"
                          fill={b.kind === 'blue_minion' ? '#7dd3fc' : '#fca5a5'}
                          opacity="0.9"
                        />
                      );
                    }
                    if (b.kind === 'blue_nexus' || b.kind === 'red_nexus') {
                      const col = b.kind === 'blue_nexus' ? '#38bdf8' : '#ef4444';
                      return (
                        <polygon
                          key={`nx-${idx}`}
                          points={`${bx},${bz - 4.8} ${bx + 4.8},${bz} ${bx},${bz + 4.8} ${bx - 4.8},${bz}`}
                          fill={col}
                          stroke="#ffffff"
                          strokeWidth="1.0"
                        />
                      );
                    }
                    if (b.kind === 'blue_inhib' || b.kind === 'red_inhib') {
                      const col = b.kind === 'blue_inhib' ? '#0ea5e9' : '#f43f5e';
                      return (
                        <circle
                          key={`in-${idx}`}
                          cx={bx}
                          cy={bz}
                          r="2.9"
                          fill={col}
                          stroke="#f8fafc"
                          strokeWidth="0.75"
                        />
                      );
                    }
                    if (b.kind === 'blue_turret' || b.kind === 'red_turret') {
                      const col = b.kind === 'blue_turret' ? '#38bdf8' : '#ef4444';
                      return (
                        <rect
                          key={`tr-${idx}`}
                          x={bx - 2.3}
                          y={bz - 2.3}
                          width="4.6"
                          height="4.6"
                          rx="0.8"
                          fill={col}
                          stroke="#0f172a"
                          strokeWidth="0.8"
                        />
                      );
                    }
                    if (b.kind === 'crystal') {
                      return (
                        <polygon
                          key={`cr-${idx}`}
                          points={`${bx},${bz - 2.9} ${bx + 2.5},${bz} ${bx},${bz + 2.9} ${bx - 2.5},${bz}`}
                          fill="#22d3ee"
                          stroke="#cffafe"
                          strokeWidth="0.6"
                        />
                      );
                    }
                    if (b.kind === 'heal_ready' || b.kind === 'heal_charging') {
                      const col = b.kind === 'heal_ready' ? '#10b981' : '#64748b';
                      return (
                        <g key={`h-${idx}`} transform={`translate(${bx}, ${bz})`}>
                          <circle r="3.4" fill={col} fillOpacity="0.2" stroke={col} strokeWidth="0.8" />
                          <line x1="-1.8" y1="0" x2="1.8" y2="0" stroke={col} strokeWidth="1.2" />
                          <line x1="0" y1="-1.8" x2="0" y2="1.8" stroke={col} strokeWidth="1.2" />
                        </g>
                      );
                    }
                    if (
                      b.kind === 'capture_neutral' ||
                      b.kind === 'capture_player' ||
                      b.kind === 'capture_rival'
                    ) {
                      const col =
                        b.kind === 'capture_player'
                          ? '#22c55e'
                          : b.kind === 'capture_rival'
                            ? '#f43f5e'
                            : '#94a3b8';
                      return (
                        <rect
                          key={`c-${idx}`}
                          x={bx - 2.8}
                          y={bz - 2.8}
                          width="5.6"
                          height="5.6"
                          rx="1"
                          fill={col}
                          fillOpacity="0.25"
                          stroke={col}
                          strokeWidth="1.0"
                        />
                      );
                    }
                    if (b.kind === 'boss') {
                      return (
                        <polygon
                          key={`b-${idx}`}
                          points={`${bx},${bz - 4.6} ${bx + 4.6},${bz} ${bx},${bz + 4.6} ${bx - 4.6},${bz}`}
                          fill="#d946ef"
                          stroke="#fdf4ff"
                          strokeWidth="0.9"
                        />
                      );
                    }
                    if (b.kind === 'miniboss') {
                      return (
                        <polygon
                          key={`mb-${idx}`}
                          points={`${bx},${bz - 3.6} ${bx + 3.6},${bz} ${bx},${bz + 3.6} ${bx - 3.6},${bz}`}
                          fill="#f59e0b"
                          stroke="#fef3c7"
                          strokeWidth="0.8"
                        />
                      );
                    }
                    if (b.kind === 'chest') {
                      return (
                        <rect
                          key={`ch-${idx}`}
                          x={bx - 2.2}
                          y={bz - 2.2}
                          width="4.4"
                          height="4.4"
                          rx="0.8"
                          fill="#fde047"
                          stroke="#fef9c3"
                          strokeWidth="0.7"
                        />
                      );
                    }
                    if (b.kind === 'ally') {
                      return (
                        <circle
                          key={`a-${idx}`}
                          cx={bx}
                          cy={bz}
                          r="2.7"
                          fill="#38bdf8"
                          stroke="#e0f2fe"
                          strokeWidth="0.8"
                        />
                      );
                    }
                    if (b.kind === 'rival') {
                      return (
                        <circle
                          key={`r-${idx}`}
                          cx={bx}
                          cy={bz}
                          r="2.7"
                          fill="#f43f5e"
                          stroke="#ffe4e6"
                          strokeWidth="0.7"
                        />
                      );
                    }
                    return (
                      <circle
                        key={`p-${idx}`}
                        cx={bx}
                        cy={bz}
                        r="3.4"
                        fill="#fbbf24"
                        stroke="#ffffff"
                        strokeWidth="1.1"
                      />
                    );
                  })}
                </svg>
              </div>
            )}
          </div>

          <div className="pointer-events-auto flex flex-col gap-1.5">
            <button
              onClick={onPause}
              title="Pauză (Esc)"
              className="p-2 rounded-xl bg-[#080c15]/92 border border-white/10 hover:border-amber-400 text-slate-200 cursor-pointer transition"
            >
              <Pause className="w-4 h-4" />
            </button>
            <button
              onClick={onToggleMute}
              title={muted ? 'Sunet Pornit' : 'Sunet Oprit'}
              className="p-2 rounded-xl bg-[#080c15]/92 border border-white/10 hover:border-amber-400 text-slate-200 cursor-pointer transition"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM PERIMETER */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left: Touch Virtual Joystick */}
        <div
          ref={zoneRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            startStick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (draggingRef.current) updateStick(e.clientX, e.clientY);
          }}
          onPointerUp={resetStick}
          onPointerCancel={resetStick}
          className="pointer-events-auto w-28 h-28 sm:w-32 sm:h-32 relative flex items-center justify-center touch-none cursor-grab active:cursor-grabbing select-none shrink-0"
          title="Joystick Mobil (sau Mouse / WASD)"
        >
          <div
            className={`w-22 h-22 sm:w-24 sm:h-24 rounded-full border flex items-center justify-center transition-colors ${
              stickOrigin
                ? 'bg-[#080c15]/75 border-amber-400/75'
                : 'bg-[#080c15]/48 border-white/15'
            }`}
            style={
              stickOrigin
                ? {
                    position: 'absolute',
                    left: `${Math.max(44, Math.min(84, stickOrigin.x)) - 44}px`,
                    top: `${Math.max(44, Math.min(84, stickOrigin.y)) - 44}px`,
                  }
                : undefined
            }
          >
            <div
              className="w-9 h-9 rounded-full bg-amber-500/90 border-2 border-amber-200 shadow-md"
              style={{
                transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
              }}
            />
          </div>
        </div>

        {/* Bottom-Center: Status Strips + Chrono-Resonance Core + Hero Vitals */}
        <div className="flex-1 max-w-[440px] flex flex-col items-center gap-1.5">
          {/* Dynamic Context Strips (Capture / Heal / Stealth / Focus) */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {hud.activeCaptureName && (
              <div
                className={`bg-[#080c15]/94 border rounded-lg px-3 py-1 min-w-[210px] shadow-lg ${
                  hud.activeCaptureContested
                    ? 'border-amber-400/70'
                    : hud.activeCaptureOwner === 'player'
                      ? 'border-emerald-400/65'
                      : hud.activeCaptureOwner === 'rival'
                        ? 'border-rose-400/65'
                        : 'border-sky-400/60'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-extrabold mb-0.5 tabular-nums">
                  <span className="flex items-center gap-1 text-white truncate pr-2">
                    <Flag className="w-3 h-3 shrink-0 text-emerald-400" />
                    {hud.activeCaptureName}
                  </span>
                  <span className="text-slate-200">
                    {hud.activeCaptureContested
                      ? 'CONTESTAT'
                      : hud.activeCaptureOwner === 'player'
                        ? 'CONTROLAT (+12%)'
                        : `${Math.round(hud.activeCaptureProgress * 100)}%`}
                  </span>
                </div>
                <div className="w-full h-1 bg-slate-900 rounded-sm overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      hud.activeCaptureContested
                        ? 'bg-amber-400'
                        : hud.activeCaptureOwner === 'player'
                          ? 'bg-emerald-400'
                          : hud.activeCaptureOwner === 'rival'
                            ? 'bg-rose-500'
                            : 'bg-sky-400'
                    }`}
                    style={{ width: `${Math.round(hud.activeCaptureProgress * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {hud.inHealingZone && (
              <div className="bg-emerald-950/92 border border-emerald-400/55 text-emerald-300 px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold flex items-center gap-1.5 tabular-nums">
                <HeartPulse className="w-3 h-3 text-emerald-400" />
                +HP ({Math.round(hud.healingZoneCharge * 100)}%)
              </div>
            )}

            {hud.inStealthBush && (
              <div className="bg-teal-950/92 border border-teal-400/55 text-teal-200 px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold flex items-center gap-1.5">
                <EyeOff className="w-3 h-3 text-teal-300" />
                {t(lang, 'hudStealth')}
              </div>
            )}

            {!hud.inStealthBush && hud.isFocusStance && hud.lockedTargetName && (
              <div className="bg-[#080c15]/90 border border-amber-400/45 text-amber-200 px-2.5 py-0.5 rounded-lg text-[10px] font-bold flex items-center gap-1">
                <Crosshair className="w-3 h-3 text-amber-400" />
                {t(lang, 'hudFocus')}
              </div>
            )}
          </div>

          {activePerkEntries.length > 0 && (
            <div className="bg-[#080c15]/88 border border-white/8 rounded-lg px-2.5 py-0.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[10px] font-semibold text-slate-300">
              {activePerkEntries.map(([pkId, stack]) => {
                const pk = PERKS.find((p) => p.id === pkId);
                if (!pk) return null;
                return (
                  <span key={pkId} className="flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5" style={{ color: pk.accentColor }} />
                    {pk.name}
                    {stack > 1 && <span className="text-amber-400 font-bold">x{stack}</span>}
                  </span>
                );
              })}
            </div>
          )}

          {/* NEW: Chrono-Resonance & Combo Core Strip */}
          <div
            className={`w-full bg-[#080c15]/94 rounded-xl px-3 py-1.5 shadow-lg border transition-colors ${
              hud.timeRiftActive
                ? 'border-sky-400/80'
                : riftReady
                  ? 'border-amber-400/80'
                  : 'border-white/10'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold tabular-nums">
              <span
                className={`flex items-center gap-1.5 ${
                  hud.timeRiftActive
                    ? 'text-sky-300'
                    : riftReady
                      ? 'text-amber-300'
                      : hud.resonanceTier >= 2
                        ? 'text-amber-200'
                        : 'text-slate-300'
                }`}
              >
                <Clock className="w-3 h-3 shrink-0" />
                {resonanceLabel}
              </span>

              <div className="flex items-center gap-2.5">
                {hud.comboCount > 0 && (
                  <span className="text-amber-300 font-display font-black tracking-wide">
                    COMBO x{hud.comboCount}
                  </span>
                )}
                {hud.perfectParries > 0 && (
                  <span className="text-sky-300 hidden sm:inline">
                    Parări {hud.perfectParries}
                  </span>
                )}
                <span className="text-slate-300">
                  {hud.timeRiftActive
                    ? '2 Ecouri'
                    : `${Math.round(resonancePct)}%`}
                </span>
              </div>
            </div>

            {/* Resonance / Time Rift Progress Bar */}
            <div className="w-full h-1.5 bg-slate-900 rounded-sm overflow-hidden mt-1">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.timeRiftActive
                    ? 'bg-sky-400'
                    : riftReady
                      ? 'bg-amber-400'
                      : hud.resonanceTier >= 2
                        ? 'bg-amber-500'
                        : 'bg-sky-500/85'
                }`}
                style={{ width: `${hud.timeRiftActive ? riftPct : resonancePct}%` }}
              />
            </div>

            {/* Combo Decay Hairline (only visible while combo active) */}
            {hud.comboCount > 0 && (
              <div className="w-full h-0.5 bg-slate-900/90 rounded-sm overflow-hidden mt-1">
                <div
                  className="h-full bg-amber-300/85 transition-all duration-75"
                  style={{ width: `${Math.round(hud.comboTimerRatio * 100)}%` }}
                />
              </div>
            )}
          </div>

          {/* Hero Vitals Panel (HP / Shield / XP) */}
          <div
            className={`w-full bg-[#080c15]/94 rounded-xl px-3 py-2 shadow-xl border ${
              hud.inHealingZone ? 'border-emerald-400/75' : 'border-white/10'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-extrabold mb-1 tabular-nums">
              <span className="text-white flex items-center gap-1.5">
                <span className="text-amber-400 font-black">LV.{hud.level}</span>
                <span className="text-slate-600">·</span>
                <span>{hero.name}</span>
                {hud.activePetName && (
                  <span className="text-[10px] font-semibold text-slate-400 hidden sm:inline-flex items-center gap-1 ml-1">
                    <PawPrint
                      className="w-2.5 h-2.5"
                      style={{ color: hud.activePetHex ?? '#fbbf24' }}
                    />
                    {hud.activePetName}
                    {hud.petEvolved && (
                      <span className="text-amber-300 font-extrabold inline-flex items-center gap-0.5">
                        <Crown className="w-2.5 h-2.5 text-amber-400" /> Lv.10
                      </span>
                    )}
                  </span>
                )}
              </span>
              <span className="text-emerald-400">
                {hud.hp} / {hud.maxHp}
                {hud.shield > 0 && <span className="text-sky-400 ml-1">+{hud.shield}</span>}
              </span>
            </div>

            <div className="w-full h-2.5 bg-slate-900 rounded-sm overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-100"
                style={{ width: `${hpPct}%` }}
              />
            </div>

            <div className="w-full h-1 bg-slate-900 rounded-sm overflow-hidden mt-1">
              <div
                className="h-full bg-sky-400 transition-all duration-100"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Bottom-Right: In-Match Relic Shop Button + Ergonomic 4-Button Combat Cluster */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0 select-none">
          <button
            onClick={onOpenRelicShop}
            title={`${t(lang, 'relicShopTitle')} [B]`}
            className={`px-3 py-1.5 rounded-xl border text-[11px] font-display font-extrabold flex items-center gap-2 transition cursor-pointer tabular-nums whitespace-nowrap shadow-lg ${
              relicShopOpen
                ? 'bg-amber-500 text-slate-950 border-amber-200'
                : canBuyAnyRelic
                  ? 'bg-[#080c15]/95 border-amber-400/80 text-amber-200 hover:bg-amber-500/20'
                  : 'bg-[#080c15]/90 border-white/12 text-slate-200 hover:border-amber-400/50'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>{t(lang, 'hudRelics')}</span>
            <span className="opacity-70">{hud.ownedRelicIds.length}/6</span>
            <span
              className={`flex items-center gap-0.5 font-black ${
                relicShopOpen ? 'text-slate-950' : 'text-yellow-300'
              }`}
            >
              <Coins className="w-3 h-3" />
              {hud.matchGold}
            </span>
          </button>

          <div className="flex items-end gap-1.5 sm:gap-2">
          <button
            onClick={onDash}
            disabled={hud.dashCooldown > 0}
            title={t(lang, 'ctrlDashDesc')}
            className={`w-13 h-13 sm:w-15 sm:h-15 rounded-2xl border flex flex-col items-center justify-center gap-0.5 font-display font-extrabold text-xs transition cursor-pointer touch-manipulation ${
              hud.dashCooldown > 0
                ? 'bg-[#080c15]/90 border-white/10 text-slate-500'
                : 'bg-sky-600/90 hover:bg-sky-500 active:scale-95 border-sky-300/80 text-white shadow-lg'
            }`}
          >
            <Wind className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="text-[8px] sm:text-[9px] leading-none">
              {lang === 'en' ? 'PARRY' : 'PARARE'}
            </span>
            <span className="tabular-nums text-[9px] leading-none opacity-85">
              {hud.dashCooldown > 0 ? `${hud.dashCooldown.toFixed(1)}s` : 'SPACE'}
            </span>
          </button>

          <button
            onClick={onSkill}
            disabled={hud.skillCooldown > 0}
            title={`${hero.skillName} (${t(lang, 'ctrlSkillKey')})`}
            className={`w-14 h-14 sm:w-[68px] sm:h-[68px] px-1 rounded-2xl border flex flex-col items-center justify-center gap-0.5 font-display font-extrabold text-xs transition cursor-pointer touch-manipulation ${
              hud.skillCooldown > 0
                ? 'bg-[#080c15]/90 border-white/10 text-slate-500'
                : 'bg-violet-600/95 hover:bg-violet-500 active:scale-95 border-violet-300/80 text-white shadow-lg'
            }`}
          >
            <Flame className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span className="text-[8px] sm:text-[9px] leading-tight text-center truncate w-full">
              {hero.skillName}
            </span>
            <span className="tabular-nums text-[9px] sm:text-[10px] leading-none">
              {hud.skillCooldown > 0 ? `${hud.skillCooldown.toFixed(1)}s` : '[R]'}
            </span>
          </button>

          <button
            onClick={onUltimate}
            disabled={hud.ultCooldown > 0}
            title={`${hero.ultimateName} (${t(lang, 'ctrlUltKey')})`}
            className={`w-15 h-15 sm:w-[74px] sm:h-[74px] px-1 rounded-2xl border flex flex-col items-center justify-center gap-0.5 font-display font-black text-xs transition cursor-pointer touch-manipulation ${
              hud.ultCooldown > 0
                ? 'bg-[#080c15]/90 border-white/10 text-slate-500'
                : 'bg-amber-500 hover:bg-amber-400 active:scale-95 border-amber-200 text-slate-950 shadow-xl'
            }`}
          >
            <Zap className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span className="text-[8px] sm:text-[9px] leading-tight text-center truncate w-full">
              {hero.ultimateName}
            </span>
            <span className="tabular-nums text-[9px] sm:text-[10px] leading-none">
              {hud.ultCooldown > 0 ? `${hud.ultCooldown.toFixed(1)}s` : '[E]'}
            </span>
          </button>

          <button
            onClick={onTimeRift}
            disabled={!riftReady}
            title={`${hero.resonanceTitle} ([C] 100%)`}
            className={`w-16 h-16 sm:w-[78px] sm:h-[78px] px-1 rounded-2xl border flex flex-col items-center justify-center gap-0.5 font-display font-black text-xs transition cursor-pointer touch-manipulation ${
              hud.timeRiftActive
                ? 'bg-sky-500 border-sky-200 text-slate-950 shadow-xl'
                : riftReady
                  ? 'bg-cyan-400 hover:bg-cyan-300 active:scale-95 border-white text-slate-950 shadow-xl'
                  : 'bg-[#080c15]/90 border-white/10 text-slate-500'
            }`}
          >
            <Clock className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span className="text-[8px] sm:text-[9px] leading-tight text-center truncate w-full">
              {lang === 'en' ? 'RIFT' : 'RUPTURĂ'}
            </span>
            <span className="tabular-nums text-[9px] sm:text-[10px] leading-none">
              {hud.timeRiftActive
                ? `${hud.timeRiftRemaining.toFixed(1)}s`
                : riftReady
                  ? `[C] ${t(lang, 'hudReady')}`
                  : `${Math.round(resonancePct)}%`}
            </span>
          </button>
          </div>
        </div>
      </div>
    </div>
  );
}
