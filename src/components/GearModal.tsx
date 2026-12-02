import {
  ArrowUpCircle,
  Check,
  Coins,
  Flame,
  Gem,
  Shield,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import {
  GEAR_SLOTS,
  POWER_STONES,
  computeGearAndStoneBonuses,
  getGearUpgradeCost,
  getStoneFuseCost,
} from '../game/data';
import { localizeGear, localizeStone, t } from '../game/i18n';
import type { GearSlotId, PowerStoneId, SaveData } from '../game/types';

interface GearModalProps {
  save: SaveData;
  onUpgradeGear: (slotId: GearSlotId) => void;
  onSocketStone: (slotId: GearSlotId, stoneId: PowerStoneId | null) => void;
  onUpgradeStone: (stoneId: PowerStoneId) => void;
  onClose: () => void;
}

export function GearModal({
  save,
  onUpgradeGear,
  onSocketStone,
  onUpgradeStone,
  onClose,
}: GearModalProps) {
  const lang = save.settings.language;
  const [selectedSlot, setSelectedSlot] = useState<GearSlotId>('weapon');
  const bonuses = computeGearAndStoneBonuses(save);

  const activeSlotDef = GEAR_SLOTS.find((g) => g.id === selectedSlot) ?? GEAR_SLOTS[0];
  const activeSlotLoc = localizeGear(
    lang,
    activeSlotDef.id,
    activeSlotDef.name,
    activeSlotDef.subtitle,
    activeSlotDef.statLabel,
  );
  const activeSlotProg = save.gear[selectedSlot];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-slate-950/82 overflow-y-auto">
      <div className="modal-scroll w-full max-w-[820px] max-h-[92vh] overflow-y-auto bg-[#090d16] border border-amber-400/35 rounded-2xl p-4 sm:p-6 shadow-2xl flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div>
            <h2 className="font-display font-black text-xl sm:text-2xl text-white flex items-center gap-2">
              <Swords className="w-5 h-5 text-amber-400" />
              {t(lang, 'gearTitle')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{t(lang, 'gearSubtitle')}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-yellow-300 tabular-nums bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-700">
              <Coins className="w-3.5 h-3.5" /> {save.gold}
            </span>
            <span className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-cyan-300 tabular-nums bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-700">
              <Gem className="w-3.5 h-3.5" /> {save.gems}
            </span>
            <button
              onClick={onClose}
              aria-label={t(lang, 'close')}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Live Combat Bonus Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-900/90 border border-slate-800 rounded-xl p-3 text-xs tabular-nums">
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
              <Shield className="w-3 h-3 text-emerald-400" />{' '}
              {lang === 'en' ? 'Health Bonus' : 'Bonus Viață'}
            </div>
            <div className="font-display font-extrabold text-emerald-300 text-base">
              +{bonuses.flatHp} HP
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
              <Swords className="w-3 h-3 text-rose-400" />{' '}
              {lang === 'en' ? 'Damage Multiplier' : 'Multiplicator Atac'}
            </div>
            <div className="font-display font-extrabold text-rose-300 text-base">
              +{Math.round((bonuses.dmgMult - 1) * 100)}% DMG
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-400" />{' '}
              {lang === 'en' ? 'Crit Rate & DMG' : 'Șansă & Crit DMG'}
            </div>
            <div className="font-display font-extrabold text-amber-300 text-base">
              +{Math.round(bonuses.critChance * 100)}% · +{Math.round(bonuses.critDmgBonus * 100)}%
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
              <Flame className="w-3 h-3 text-orange-400" />{' '}
              {lang === 'en' ? 'Lifesteal / Element' : 'Lifesteal / Element'}
            </div>
            <div className="font-display font-extrabold text-sky-300 text-base">
              +{Math.round(bonuses.lifesteal * 100)}% Vamp
            </div>
          </div>
        </div>

        {/* 4 Gear Slots Grid */}
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
            {lang === 'en'
              ? '1. Select & Forge Equipment Slot'
              : '1. Selectează & Upgradează Piesa de Echipament'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {GEAR_SLOTS.map((slot) => {
              const locSlot = localizeGear(lang, slot.id, slot.name, slot.subtitle, slot.statLabel);
              const prog = save.gear[slot.id];
              const cost = getGearUpgradeCost(prog.level);
              const isSelected = selectedSlot === slot.id;
              const socketedDef = prog.socketedStoneId
                ? POWER_STONES.find((s) => s.id === prog.socketedStoneId)
                : null;
              const socketedLoc = socketedDef
                ? localizeStone(
                    lang,
                    socketedDef.id,
                    socketedDef.name,
                    socketedDef.element,
                    socketedDef.description,
                  )
                : null;
              const canUpgrade =
                prog.level < 10 && save.gold >= cost.gold && save.gems >= cost.gems;

              return (
                <div
                  key={slot.id}
                  onClick={() => setSelectedSlot(slot.id)}
                  className={`rounded-xl border p-3.5 transition cursor-pointer flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-amber-500/12 border-amber-400'
                      : 'bg-slate-900/85 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: slot.accentHex }}
                        />
                        <span className="font-display font-extrabold text-sm text-white">
                          {locSlot.name}
                        </span>
                        <span className="text-xs font-black text-amber-400 tabular-nums">
                          {t(lang, 'levelShort')}
                          {prog.level}/10
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{locSlot.subtitle}</p>
                      <div className="text-[11px] font-bold text-slate-200 mt-1">
                        {locSlot.stat}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        {t(lang, 'socketed')}
                      </div>
                      {socketedDef && socketedLoc ? (
                        <div
                          className="text-xs font-extrabold mt-0.5"
                          style={{ color: socketedDef.accentHex }}
                        >
                          {socketedLoc.name} {t(lang, 'levelShort')}
                          {save.stones[socketedDef.id].level}
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500 mt-0.5">{t(lang, 'emptySocket')}</div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                    {prog.socketedStoneId ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSocketStone(slot.id, null);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-300 cursor-pointer"
                      >
                        {lang === 'en' ? 'Remove Stone' : 'Scoate Piatra'}
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-500">
                        {lang === 'en'
                          ? 'Click a stone below to socket'
                          : 'Click pe o piatră mai jos pt. montare'}
                      </span>
                    )}

                    {prog.level < 10 ? (
                      <button
                        type="button"
                        disabled={!canUpgrade}
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpgradeGear(slot.id);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display font-extrabold text-xs flex items-center gap-1.5 cursor-pointer tabular-nums"
                      >
                        <ArrowUpCircle className="w-3.5 h-3.5" />
                        {cost.gold} {t(lang, 'gold')}
                        {cost.gems > 0 ? ` · ${cost.gems} ${t(lang, 'gems')}` : ''}
                      </button>
                    ) : (
                      <span className="text-xs font-black text-amber-400">MAX Lv.10</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 6 Elemental Power Stones Grid */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              {lang === 'en' ? (
                <>
                  2. Power Stones (Socket in{' '}
                  <span style={{ color: activeSlotDef.accentHex }}>{activeSlotLoc.name}</span> or
                  Fuse)
                </>
              ) : (
                <>
                  2. Pietre de Putere (Montează în{' '}
                  <span style={{ color: activeSlotDef.accentHex }}>{activeSlotLoc.name}</span> sau
                  Fuzionează)
                </>
              )}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {POWER_STONES.map((stone) => {
              const locStone = localizeStone(
                lang,
                stone.id,
                stone.name,
                stone.element,
                stone.description,
              );
              const stProg = save.stones[stone.id];
              const fuseCost = getStoneFuseCost(stProg.level);
              const isSocketedHere = activeSlotProg.socketedStoneId === stone.id;
              const socketedInOther = GEAR_SLOTS.find(
                (g) => g.id !== selectedSlot && save.gear[g.id].socketedStoneId === stone.id,
              );
              const otherLoc = socketedInOther
                ? localizeGear(
                    lang,
                    socketedInOther.id,
                    socketedInOther.name,
                    socketedInOther.subtitle,
                    socketedInOther.statLabel,
                  )
                : null;
              const canFuse =
                stProg.level < 5 &&
                stProg.shards >= fuseCost.shards &&
                save.gold >= fuseCost.gold;

              return (
                <div
                  key={stone.id}
                  className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${
                    isSocketedHere
                      ? 'bg-slate-900 border-amber-400/75'
                      : 'bg-slate-900/75 border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="font-display font-extrabold text-sm"
                        style={{ color: stone.accentHex }}
                      >
                        {locStone.name}
                      </span>
                      <span className="text-xs font-black text-white tabular-nums">
                        {t(lang, 'levelShort')}
                        {stProg.level}/5
                      </span>
                    </div>
                    <div className="text-[10px] font-bold text-slate-400 mt-0.5">
                      {lang === 'en' ? 'Element' : 'Element'}: {locStone.element} ·{' '}
                      {t(lang, 'shards')}:{' '}
                      <span className="text-amber-300 tabular-nums">{stProg.shards}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1.5 leading-snug">
                      {locStone.desc}
                    </p>
                    <div
                      className="text-[11px] font-bold mt-1"
                      style={{ color: stone.accentHex }}
                    >
                      {stone.effectPerLevel}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() =>
                        onSocketStone(selectedSlot, isSocketedHere ? null : stone.id)
                      }
                      className={`w-full py-2 px-2.5 rounded-lg text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        isSocketedHere
                          ? 'bg-emerald-600/30 border border-emerald-400/60 text-emerald-200'
                          : 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white'
                      }`}
                    >
                      {isSocketedHere ? (
                        <>
                          <Check className="w-3.5 h-3.5" />{' '}
                          {lang === 'en'
                            ? `Socketed in ${activeSlotLoc.name}`
                            : `Montată în ${activeSlotLoc.name}`}
                        </>
                      ) : otherLoc ? (
                        lang === 'en'
                          ? `Move from ${otherLoc.name}`
                          : `Mută din ${otherLoc.name}`
                      ) : lang === 'en' ? (
                        `Socket in ${activeSlotLoc.name}`
                      ) : (
                        `Montează în ${activeSlotLoc.name}`
                      )}
                    </button>

                    {stProg.level < 5 ? (
                      <button
                        type="button"
                        disabled={!canFuse}
                        onClick={() => onUpgradeStone(stone.id)}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display font-extrabold text-[11px] flex items-center justify-center gap-1 cursor-pointer tabular-nums"
                      >
                        <ArrowUpCircle className="w-3.5 h-3.5" />
                        {lang === 'en' ? 'Fuse' : 'Fuziune'} {t(lang, 'levelShort')}
                        {stProg.level + 1} ({stProg.shards}/{fuseCost.shards} {t(lang, 'shards')} ·{' '}
                        {fuseCost.gold} {t(lang, 'gold')})
                      </button>
                    ) : (
                      <div className="text-center text-[11px] font-black text-amber-400 py-1">
                        {t(lang, 'maxLevel').toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
