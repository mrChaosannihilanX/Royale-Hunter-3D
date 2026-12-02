import {
  ArrowUpCircle,
  Check,
  Coins,
  Crown,
  Gem,
  Lock,
  PawPrint,
  RotateCw,
  Sparkles,
  Swords,
  Timer,
  X,
  Zap,
} from 'lucide-react';
import {
  PETS,
  getPetDef,
  getPetStatMultiplier,
  getPetUpgradeCostGold,
} from '../game/data';
import { localizePet, t } from '../game/i18n';
import type { PetId, SaveData } from '../game/types';

interface PetsModalProps {
  save: SaveData;
  inspectedPetId: PetId;
  onClose: () => void;
  onInspectPet: (petId: PetId) => void;
  onEquipPet: (petId: PetId | null) => void;
  onUnlockPet: (petId: PetId) => void;
  onUpgradePet: (petId: PetId) => void;
  onPreviewPetPower: (petId: PetId) => void;
}

export function PetsModal({
  save,
  inspectedPetId,
  onClose,
  onInspectPet,
  onEquipPet,
  onUnlockPet,
  onUpgradePet,
  onPreviewPetPower,
}: PetsModalProps) {
  const lang = save.settings.language;
  const pet = getPetDef(inspectedPetId);
  const locPet = localizePet(lang, pet.id, pet);
  const prog = save.pets[inspectedPetId] ?? { unlocked: false, level: 1 };
  const isEquipped = save.selectedPetId === inspectedPetId;
  const mult = getPetStatMultiplier(prog.level);
  const scaledPower = Math.round(pet.baseDamage * mult.powerMult);
  const nextMult = getPetStatMultiplier(Math.min(10, prog.level + 1));
  const nextPower = Math.round(pet.baseDamage * nextMult.powerMult);
  const upgradeCost = getPetUpgradeCostGold(prog.level);
  const canAffordUnlock = save.gold >= pet.costGold && save.gems >= pet.costGems;
  const canAffordUpgrade = prog.level < 10 && save.gold >= upgradeCost;

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex items-stretch justify-between p-3 sm:p-5">
      {/* Left Open 3D Stage Hint (allows 360° drag rotation behind drawer) */}
      <div className="hidden lg:flex flex-col justify-end items-start py-2 px-1">
        <div className="bg-[#080c15]/82 border border-white/10 rounded-xl px-3 py-1.5 text-[11px] text-slate-400 flex items-center gap-2">
          <RotateCw className="w-3.5 h-3.5 text-amber-400" />
          {lang === 'en'
            ? 'Drag on the 3D stage to inspect 360°'
            : 'Trage cu mouse-ul pe scenă pentru rotație 360°'}
        </div>
      </div>

      {/* Right Split Architectural Drawer */}
      <div className="pointer-events-auto modal-scroll w-full max-w-[660px] ml-auto h-full max-h-[calc(100vh-1.5rem)] sm:max-h-[calc(100vh-2.5rem)] overflow-y-auto bg-[#080c15]/96 border border-white/12 rounded-2xl p-4 sm:p-6 shadow-2xl flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5 gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <PawPrint className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-display font-black text-lg sm:text-xl text-white leading-tight">
                {t(lang, 'petsTitle')}
              </h2>
              <p className="text-xs text-slate-400">{t(lang, 'petsSubtitle')}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
              <span className="flex items-center gap-1 text-yellow-300">
                <Coins className="w-3.5 h-3.5" /> {save.gold}
              </span>
              <span className="flex items-center gap-1 text-cyan-300">
                <Gem className="w-3.5 h-3.5" /> {save.gems}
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

        {/* 6-Pet Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {PETS.map((p) => {
            const lp = localizePet(lang, p.id, p);
            const pr = save.pets[p.id] ?? { unlocked: false, level: 1 };
            const selected = p.id === inspectedPetId;
            const equipped = save.selectedPetId === p.id;
            return (
              <button
                key={p.id}
                onClick={() => onInspectPet(p.id)}
                className={`text-left p-3 rounded-xl border transition cursor-pointer flex flex-col gap-1.5 ${
                  selected
                    ? 'bg-amber-500/12 border-amber-400 text-white'
                    : equipped
                      ? 'bg-slate-900 border-emerald-400/50 text-slate-100'
                      : 'bg-slate-900/75 border-white/8 hover:border-white/25 text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: p.primaryHex }}
                  />
                  {pr.unlocked ? (
                    <span className="text-[10px] font-extrabold text-amber-400 tabular-nums flex items-center gap-1">
                      {pr.level >= 10 && <Crown className="w-2.5 h-2.5 text-yellow-300" />}
                      {t(lang, 'levelShort')}
                      {pr.level}
                    </span>
                  ) : (
                    <Lock className="w-3 h-3 text-slate-500" />
                  )}
                </div>

                <div className="font-display font-extrabold text-sm text-white leading-tight truncate">
                  {lp.name}
                </div>
                <div className="text-[10px] font-semibold text-slate-400 truncate">{lp.role}</div>

                <div className="mt-0.5 flex items-center justify-between text-[10px] font-bold">
                  {equipped ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <Check className="w-3 h-3" /> {t(lang, 'active')}
                    </span>
                  ) : pr.unlocked ? (
                    <span className="text-slate-400">{t(lang, 'owned')}</span>
                  ) : (
                    <span className="text-yellow-300 tabular-nums">
                      {p.costGold} {t(lang, 'gold')}
                      {p.costGems > 0 ? ` · ${p.costGems} ${t(lang, 'gems')}` : ''}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Pet Detail Card */}
        <div
          key={pet.id}
          className="animate-hero-enter bg-slate-900/80 border border-white/10 rounded-xl p-4 sm:p-5 flex flex-col gap-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{ backgroundColor: pet.primaryHex }}
                />
                <h3 className="font-display font-black text-xl text-white">{locPet.name}</h3>
                <span className="text-xs font-bold" style={{ color: pet.accentHex }}>
                  · {locPet.role}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{locPet.powerDesc}</p>
            </div>
            {prog.unlocked && (
              <div className="text-right shrink-0">
                <div className="text-[10px] font-bold text-slate-400">
                  {lang === 'en' ? 'Level' : 'Nivel'}
                </div>
                <div className="font-display font-black text-2xl text-amber-400 tabular-nums leading-none">
                  {t(lang, 'levelShort')}
                  {prog.level}
                </div>
              </div>
            )}
          </div>

          {/* Active Power & Passive Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="bg-[#080c15] border border-white/8 rounded-xl p-3 flex flex-col justify-between gap-2.5">
              <div>
                <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                  <Swords className="w-3.5 h-3.5" />
                  {locPet.powerName}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs font-bold tabular-nums">
                  <span className="text-slate-300">
                    {lang === 'en' ? 'Power:' : 'Efect:'}{' '}
                    <span className="text-white">{scaledPower}</span>
                    {prog.unlocked && prog.level < 10 && (
                      <span className="text-emerald-400 ml-1">→ {nextPower}</span>
                    )}
                  </span>
                  <span className="text-slate-400 flex items-center gap-1">
                    <Timer className="w-3 h-3 text-sky-400" /> {pet.cooldownSec.toFixed(1)}s
                  </span>
                </div>
              </div>
              <button
                onClick={() => onPreviewPetPower(pet.id)}
                className="w-full py-2 px-3 rounded-lg bg-amber-500/18 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5 text-amber-300" />
                {t(lang, 'testPower')} 3D
              </button>
            </div>

            <div className="bg-[#080c15] border border-white/8 rounded-xl p-3 flex flex-col justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  {lang === 'en' ? 'Companion Passive' : 'Pasivă de Companion'}
                </div>
                <div className="mt-1.5 text-xs font-semibold text-slate-100 leading-snug">
                  {locPet.passiveBonusText}
                </div>
              </div>
              <div className="text-[10px] text-slate-400 border-t border-white/8 pt-1.5">
                {lang === 'en'
                  ? 'Each upgrade increases active power & passive bonus up to Lv.10.'
                  : 'Fiecare upgrade crește puterea activă și bonusul pasiv până la Lv.10.'}
              </div>
            </div>
          </div>

          {/* Hero + Pet Synergy & Lv.10 Visual Evolution */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="bg-[#080c15] border border-amber-400/25 rounded-xl p-3">
              <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 shrink-0" />
                {t(lang, 'petSynergy')} [E] · {pet.synergyName}
              </div>
              <p className="mt-1 text-[11px] text-slate-300 leading-snug">{pet.synergyDesc}</p>
            </div>

            <div
              className={`bg-[#080c15] border rounded-xl p-3 ${
                prog.unlocked && prog.level >= 10
                  ? 'border-yellow-400/55'
                  : 'border-white/8'
              }`}
            >
              <div className="text-[11px] font-bold text-yellow-300 flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 shrink-0" />
                  {lang === 'en' ? 'Lv.10 Visual Evolution' : 'Evoluție Vizuală Lv.10'}
                </span>
                <span className="text-[10px] tabular-nums text-slate-400">
                  {prog.unlocked && prog.level >= 10
                    ? t(lang, 'petEvolvedBadge')
                    : `${t(lang, 'levelShort')}${prog.level}/10`}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-300 leading-snug">
                {prog.unlocked && prog.level >= 10
                  ? lang === 'en'
                    ? 'Ancient Gold Gothic Crown, orbital 3D Runic Halo, and +16% scale active in battle.'
                    : 'Coroană Gotică de Aur Antic, Halo Runic 3D orbital și scară +16% active pe arenă.'
                  : lang === 'en'
                    ? 'At Level 10 this companion gains a 3D Gothic Crown, rotating Runic Halo, and golden aura.'
                    : 'La Nivel 10 companionul primește Coroană Gotică 3D, Halo Runic rotativ și aureolă aurie.'}
              </p>
            </div>
          </div>

          {/* Action Bar: Unlock / Equip / Upgrade */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {!prog.unlocked ? (
              <button
                onClick={() => onUnlockPet(pet.id)}
                disabled={!canAffordUnlock}
                className={`flex-1 py-2.5 px-4 rounded-xl font-display font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap tabular-nums ${
                  canAffordUnlock
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-500 border border-white/8 cursor-not-allowed'
                }`}
              >
                <Lock className="w-4 h-4" />
                {t(lang, 'unlock')} · {pet.costGold} {t(lang, 'gold')}
                {pet.costGems > 0 ? ` + ${pet.costGems} ${t(lang, 'gems')}` : ''}
              </button>
            ) : (
              <>
                <button
                  onClick={() => onEquipPet(isEquipped ? null : pet.id)}
                  className={`flex-1 py-2.5 px-4 rounded-xl font-display font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer border whitespace-nowrap ${
                    isEquipped
                      ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-400/50'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300'
                  }`}
                >
                  {isEquipped ? (
                    <>
                      <Check className="w-4 h-4" /> {t(lang, 'equipped')} ({t(lang, 'unequip')})
                    </>
                  ) : (
                    <>
                      <PawPrint className="w-4 h-4" /> {t(lang, 'equip')}
                    </>
                  )}
                </button>

                {prog.level < 10 ? (
                  <button
                    onClick={() => onUpgradePet(pet.id)}
                    disabled={!canAffordUpgrade}
                    className={`flex-1 py-2.5 px-4 rounded-xl font-display font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer border whitespace-nowrap tabular-nums ${
                      canAffordUpgrade
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-300'
                        : 'bg-slate-800 text-slate-500 border-white/8 cursor-not-allowed'
                    }`}
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    {t(lang, 'upgrade')} {t(lang, 'levelShort')}
                    {prog.level + 1} · {upgradeCost} {t(lang, 'gold')}
                  </button>
                ) : (
                  <div className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500/12 border border-amber-400/40 text-amber-300 font-display font-extrabold text-sm text-center whitespace-nowrap">
                    {t(lang, 'maxLevel')} (Lv.10)
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
