import { Star } from 'lucide-react';
import { useEffect } from 'react';
import { t } from '../game/i18n';
import type { LanguageCode, PerkDefinition } from '../game/types';

interface PerkDraftModalProps {
  lang?: LanguageCode;
  level: number;
  options: PerkDefinition[];
  activePerks: Record<string, number>;
  onPick: (perkId: string) => void;
}

export function PerkDraftModal({
  lang = 'ro',
  level,
  options,
  activePerks,
  onPick,
}: PerkDraftModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === '1' && options[0]) onPick(options[0].id);
      if (e.key === '2' && options[1]) onPick(options[1].id);
      if (e.key === '3' && options[2]) onPick(options[2].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [options, onPick]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/76">
      <div className="animate-hero-enter w-full max-w-[800px] bg-[#080c15]/96 border border-white/12 rounded-2xl p-5 sm:p-7 shadow-2xl flex flex-col items-center gap-5">
        <div className="text-center">
          <div className="text-xs font-bold text-amber-300 tabular-nums">
            {lang === 'en'
              ? `Level ${level} Reached · Press 1, 2, or 3`
              : `Nivel ${level} Atins · Alege rapid cu tastele 1, 2 sau 3`}
          </div>
          <h2 className="font-display font-black text-2xl sm:text-3xl text-white mt-1">
            {t(lang, 'levelUpTitle')}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">{t(lang, 'levelUpSubtitle')}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 w-full">
          {options.map((perk, idx) => {
            const currentStack = activePerks[perk.id] || 0;
            const isHeroUnique = perk.category === 'hero';
            return (
              <button
                key={perk.id}
                onClick={() => onPick(perk.id)}
                className={`group text-left rounded-xl p-4 border transition flex flex-col justify-between gap-3 cursor-pointer hover:-translate-y-0.5 ${
                  isHeroUnique
                    ? 'bg-slate-900/95 border-amber-400/55 hover:border-amber-300'
                    : 'bg-slate-900/80 border-white/10 hover:border-sky-400/70'
                }`}
              >
                <div>
                  <div
                    className="w-full h-0.5 rounded-full mb-3"
                    style={{ backgroundColor: perk.accentColor }}
                  />
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span style={{ color: perk.accentColor }}>
                      {isHeroUnique ? t(lang, 'heroSpecific') : t(lang, 'universal')}
                    </span>
                    <span className="text-slate-400 group-hover:text-amber-300 tabular-nums">
                      [{idx + 1}]
                    </span>
                  </div>

                  <h3 className="font-display font-extrabold text-lg text-white leading-tight mt-1.5">
                    {perk.name}
                  </h3>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    {perk.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-white/8 text-[11px] font-bold text-slate-400 tabular-nums">
                  <span className="flex items-center gap-1">
                    <Star className="w-3 h-3 text-amber-400" />
                    {t(lang, 'levelShort')}
                    {currentStack + 1} / {perk.maxStacks}
                  </span>
                  <span className="text-amber-400 group-hover:translate-x-0.5 transition-transform">
                    {t(lang, 'pickPower')} →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
