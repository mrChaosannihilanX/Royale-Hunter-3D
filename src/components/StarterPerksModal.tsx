import { Check, Lock, Sparkles, Trophy, X } from 'lucide-react';
import {
  PERKS,
  STARTER_PERK_POOL_IDS,
  getMaxStarterPerkSlots,
} from '../game/data';
import { t } from '../game/i18n';
import type { SaveData } from '../game/types';

interface StarterPerksModalProps {
  save: SaveData;
  onClose: () => void;
  onToggleStarterPerk: (perkId: string) => void;
}

export function StarterPerksModal({
  save,
  onClose,
  onToggleStarterPerk,
}: StarterPerksModalProps) {
  const lang = save.settings.language;
  const maxSlots = getMaxStarterPerkSlots(save.accountLevel);
  const starterPool = STARTER_PERK_POOL_IDS.map((id) => PERKS.find((p) => p.id === id)).filter(
    (p): p is NonNullable<typeof p> => Boolean(p),
  );
  const earnedPerks = starterPool.filter((p) => save.earnedStarterPerkIds.includes(p.id));
  const lockedPerks = starterPool.filter((p) => !save.earnedStarterPerkIds.includes(p.id));

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-end p-4 sm:p-6 bg-slate-950/60">
      <div className="w-full max-w-[620px] max-h-[92vh] overflow-y-auto bg-[#090d16] border border-slate-700/80 rounded-2xl p-5 sm:p-6 shadow-2xl flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-3.5 gap-3">
          <div>
            <h2 className="font-display font-black text-2xl text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              {t(lang, 'starterPerksTitle')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
              {t(lang, 'starterPerksSubtitle')}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="p-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Loadout Slots */}
        <div className="bg-slate-900/90 border border-amber-400/25 rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold uppercase tracking-wider text-amber-300">
              {t(lang, 'slotsUsed')} ({save.equippedStarterPerkIds.length}/{maxSlots})
            </span>
            <span className="text-slate-400 tabular-nums">
              {maxSlots < 3
                ? lang === 'en'
                  ? 'Slot 3 unlocks at Account Lv. 6'
                  : 'Slot 3 se deblochează la Nivel Cont 6'
                : lang === 'en'
                  ? 'All 3 slots unlocked'
                  : 'Toate cele 3 sloturi deblocate'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {Array.from({ length: 3 }).map((_, idx) => {
              const isSlotLocked = idx >= maxSlots;
              const perkId = save.equippedStarterPerkIds[idx];
              const perk = perkId ? PERKS.find((p) => p.id === perkId) : null;

              if (isSlotLocked) {
                return (
                  <div
                    key={`slot-${idx}`}
                    className="rounded-xl border border-dashed border-slate-700 bg-slate-950/70 p-3 flex flex-col items-center justify-center text-center gap-1 min-h-[74px]"
                  >
                    <Lock className="w-4 h-4 text-slate-500" />
                    <span className="text-[11px] font-bold text-slate-500">
                      {t(lang, 'accountLevel')} 6
                    </span>
                  </div>
                );
              }

              if (!perk) {
                return (
                  <div
                    key={`slot-${idx}`}
                    className="rounded-xl border border-dashed border-slate-600/80 bg-[#090d16] p-3 flex flex-col items-center justify-center text-center min-h-[74px]"
                  >
                    <span className="text-xs font-bold text-slate-400">
                      {lang === 'en' ? `Empty Slot #${idx + 1}` : `Slot Liber #${idx + 1}`}
                    </span>
                    <span className="text-[10px] text-slate-500 mt-0.5">
                      {lang === 'en' ? 'Select below' : 'Selectează mai jos'}
                    </span>
                  </div>
                );
              }

              return (
                <button
                  key={`slot-${idx}`}
                  onClick={() => onToggleStarterPerk(perk.id)}
                  title={lang === 'en' ? 'Click to unequip' : 'Click pentru a dezechipa'}
                  className="rounded-xl border border-amber-400/60 bg-amber-500/10 hover:bg-amber-500/15 p-3 text-left transition cursor-pointer flex flex-col justify-between min-h-[74px]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="font-display font-bold text-xs truncate"
                      style={{ color: perk.accentColor }}
                    >
                      {perk.name}
                    </span>
                    <X className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </div>
                  <p className="text-[10px] text-slate-300 line-clamp-2 mt-1 leading-snug">
                    {perk.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Earned Perks */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold uppercase tracking-wider text-emerald-400">
              {t(lang, 'owned')} ({earnedPerks.length}/{starterPool.length})
            </span>
            <span className="text-slate-400">
              {lang === 'en' ? 'Click to equip / unequip' : 'Click pentru a echipa / scoate'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {earnedPerks.map((pk) => {
              const equipped = save.equippedStarterPerkIds.includes(pk.id);
              const full = save.equippedStarterPerkIds.length >= maxSlots && !equipped;
              return (
                <button
                  key={pk.id}
                  onClick={() => onToggleStarterPerk(pk.id)}
                  className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                    equipped
                      ? 'bg-emerald-950/40 border-emerald-400/70'
                      : full
                        ? 'bg-slate-900/80 border-slate-800 hover:border-amber-400/50'
                        : 'bg-slate-900/90 border-slate-700/70 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-display font-bold text-sm"
                      style={{ color: pk.accentColor }}
                    >
                      {pk.name}
                    </span>
                    {equipped && (
                      <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1 shrink-0">
                        <Check className="w-3.5 h-3.5" /> {t(lang, 'active')}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">{pk.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Locked Perks (Earned via Top 3 or Mini-Boss Kills) */}
        {lockedPerks.length > 0 && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                {lang === 'en' ? 'Earnable in Arena' : 'De Câștigat în Arenă'} ({lockedPerks.length})
              </span>
              <span className="text-[11px] text-slate-400">
                {lang === 'en' ? 'Top 3 finish or Mini-Boss slain' : 'Top 3 sau Mini-Boss răpus'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {lockedPerks.map((pk) => (
                <div
                  key={pk.id}
                  className="p-3 rounded-xl border border-slate-800 bg-slate-950/75 opacity-75 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-xs text-slate-300">
                      {pk.name}
                    </span>
                    <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">{pk.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
