import { Check, Coins, ShoppingBag, Sparkles, X } from 'lucide-react';
import { MATCH_RELICS, getMatchRelicDef } from '../game/data';
import { localizeRelic, t } from '../game/i18n';
import type { LanguageCode, MatchRelicId } from '../game/types';

interface RelicShopModalProps {
  lang?: LanguageCode;
  matchGold: number;
  ownedRelicIds: MatchRelicId[];
  onBuyRelic: (relicId: MatchRelicId) => void;
  onClose: () => void;
}

export function RelicShopModal({
  lang = 'ro',
  matchGold,
  ownedRelicIds,
  onBuyRelic,
  onClose,
}: RelicShopModalProps) {
  const isFull = ownedRelicIds.length >= 6;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-slate-950/60"
      onClick={onClose}
    >
      <div
        className="animate-hero-enter modal-scroll w-full max-w-[740px] max-h-[86vh] overflow-y-auto bg-[#080c15]/96 border border-amber-400/35 rounded-2xl p-4 sm:p-5 shadow-2xl flex flex-col gap-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5 text-amber-400" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-black text-lg sm:text-xl text-white leading-tight truncate">
                {t(lang, 'relicShopTitle')}
              </h2>
              <p className="text-[11px] text-slate-400">
                {t(lang, 'relicShopSubtitle')} · [B]
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-slate-900 border border-amber-400/35 rounded-xl px-3 py-1.5 flex items-center gap-1.5 text-sm font-black text-yellow-300 tabular-nums">
              <Coins className="w-4 h-4 text-amber-400" />
              {matchGold}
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

        {/* 6 Equipped Relic Slots Bar */}
        <div className="bg-slate-900/80 border border-white/8 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {t(lang, 'slotsUsed')}{' '}
              <span className="text-amber-300 tabular-nums">{ownedRelicIds.length}/6</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {Array.from({ length: 6 }).map((_, idx) => {
              const relicId = ownedRelicIds[idx];
              const def = relicId ? getMatchRelicDef(relicId) : null;
              const loc = def
                ? localizeRelic(lang, def.id, def.name, def.slotTag, def.summary)
                : null;
              return (
                <div
                  key={idx}
                  title={loc ? `${loc.name} — ${loc.summary}` : t(lang, 'emptySocket')}
                  className={`h-7 px-2 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 transition ${
                    def
                      ? 'bg-[#080c15] border-white/15 text-slate-100'
                      : 'bg-slate-950/70 border-white/6 text-slate-600'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-sm shrink-0"
                    style={{ backgroundColor: def ? def.accentHex : '#334155' }}
                  />
                  <span className="max-w-[78px] truncate">
                    {loc ? loc.name.split(' ')[0] : `Slot ${idx + 1}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 8 Gothic Relics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {MATCH_RELICS.map((relic) => {
            const loc = localizeRelic(lang, relic.id, relic.name, relic.slotTag, relic.summary);
            const owned = ownedRelicIds.includes(relic.id);
            const canBuy = !owned && !isFull && matchGold >= relic.cost;

            return (
              <div
                key={relic.id}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition ${
                  owned
                    ? 'bg-emerald-500/10 border-emerald-400/50'
                    : canBuy
                      ? 'bg-slate-900/90 border-amber-400/40 hover:border-amber-400'
                      : 'bg-slate-900/65 border-white/8'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: relic.accentHex }}
                      />
                      <span className="font-display font-extrabold text-sm text-white truncate">
                        {loc.name}
                      </span>
                    </div>
                    <div
                      className="text-[10px] font-bold uppercase tracking-wider mt-0.5"
                      style={{ color: relic.accentHex }}
                    >
                      {loc.slotTag}
                    </div>
                  </div>

                  <div className="text-xs font-black tabular-nums flex items-center gap-1 shrink-0 text-yellow-300">
                    <Coins className="w-3.5 h-3.5 text-amber-400" />
                    {relic.cost}
                  </div>
                </div>

                <p className="text-[11px] text-slate-300 leading-snug">{loc.summary}</p>

                {owned ? (
                  <div className="w-full py-1.5 rounded-lg bg-emerald-950/75 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold flex items-center justify-center gap-1.5">
                    <Check className="w-3.5 h-3.5" /> {t(lang, 'equipped')}
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => onBuyRelic(relic.id)}
                    className={`w-full py-1.5 rounded-lg font-display font-black text-xs flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap tabular-nums ${
                      canBuy
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isFull
                      ? lang === 'en'
                        ? 'Inventory Full (6/6)'
                        : 'Inventar Plin (6/6)'
                      : matchGold < relic.cost
                        ? lang === 'en'
                          ? `Need ${relic.cost - matchGold} Gold`
                          : `Lipsesc ${relic.cost - matchGold} Aur`
                        : `${t(lang, 'buyRelic')} · ${relic.cost} ${t(lang, 'gold')}`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
