import {
  Check,
  Coins,
  Crown,
  Flame,
  Gem,
  Gift,
  Lock,
  Package,
  Palette,
  RotateCw,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import {
  AURAS,
  BRONZE_CHEST_COST_GOLD,
  DAILY_REWARDS,
  HEROES,
  PERKS,
  ROYAL_CHEST_COST_GEMS,
  ROYAL_PASS_COST_GEMS,
  SHOP_BUNDLES,
  SKINS,
  STARTER_PERK_POOL_IDS,
  XP_BOOSTER_COST_GEMS,
  XP_BOOSTER_COST_GOLD,
  getMaxStarterPerkSlots,
  getStarterPerkShopPrice,
} from '../game/data';
import { localizeRarity, t } from '../game/i18n';
import { canClaimDailyReward } from '../game/storage';
import type { ChestOpenResult, HeroId, MysteryChestId, SaveData } from '../game/types';

interface ShopModalProps {
  save: SaveData;
  inspectedHeroId: HeroId;
  onClose: () => void;
  onSelectHero: (heroId: HeroId) => void;
  onBuyOrEquipSkin: (skinId: string) => void;
  onBuyOrEquipAura: (heroId: HeroId, auraId: string) => void;
  onBuyOrEquipStarterPerk: (perkId: string) => void;
  onClaimDaily: () => void;
  onActivateRoyalPass: () => void;
  onBuyXpBooster: (currency: 'gold' | 'gems') => void;
  onBuyBundle: (bundleId: string) => void;
  onOpenMysteryChest: (chestId: MysteryChestId) => ChestOpenResult | null;
  onPreviewLook: (heroId: HeroId, skinId: string, auraId: string) => void;
}

export function ShopModal({
  save,
  inspectedHeroId,
  onClose,
  onSelectHero,
  onBuyOrEquipSkin,
  onBuyOrEquipAura,
  onBuyOrEquipStarterPerk,
  onClaimDaily,
  onActivateRoyalPass,
  onBuyXpBooster,
  onBuyBundle,
  onOpenMysteryChest,
  onPreviewLook,
}: ShopModalProps) {
  const [tab, setTab] = useState<'vault' | 'skins' | 'auras' | 'perks'>('vault');
  const [lastLoot, setLastLoot] = useState<ChestOpenResult | null>(null);
  const lang = save.settings.language;

  const activeHero = HEROES.find((h) => h.id === inspectedHeroId) ?? HEROES[0];
  const heroProg = save.heroes[activeHero.id];
  const heroSkins = SKINS.filter((s) => s.heroId === activeHero.id);
  const maxStarterSlots = getMaxStarterPerkSlots(save.accountLevel);
  const starterPerks = STARTER_PERK_POOL_IDS.map((id) =>
    PERKS.find((p) => p.id === id),
  ).filter((p): p is NonNullable<typeof p> => Boolean(p));

  const dailyReady = canClaimDailyReward(save);
  const currentDayNum = (save.settings.dailyStreak % DAILY_REWARDS.length) + 1;
  const nextDailyReward = DAILY_REWARDS[currentDayNum - 1] ?? DAILY_REWARDS[0];

  const handleOpenChest = (id: MysteryChestId) => {
    const res = onOpenMysteryChest(id);
    if (res) setLastLoot(res);
  };

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex items-stretch justify-between p-3 sm:p-5">
      {/* Left Open 3D Stage Hint */}
      <div className="hidden lg:flex flex-col justify-end items-start py-2 px-1">
        <div className="bg-[#080c15]/82 border border-white/10 rounded-xl px-3 py-1.5 text-[11px] text-slate-400 flex items-center gap-2">
          <RotateCw className="w-3.5 h-3.5 text-amber-400" />
          {lang === 'en'
            ? 'Drag on hero for 360° preview while trying skins & auras'
            : 'Trage pe erou pentru rotație 360° în timp ce probezi skin-uri'}
        </div>
      </div>

      {/* Right Split Architectural Drawer */}
      <div className="pointer-events-auto modal-scroll w-full max-w-[680px] ml-auto h-full max-h-[calc(100vh-1.5rem)] sm:max-h-[calc(100vh-2.5rem)] overflow-y-auto bg-[#080c15]/96 border border-white/12 rounded-2xl p-4 sm:p-6 shadow-2xl flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5 gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0">
              {tab === 'vault' ? (
                <Gift className="w-5 h-5 text-amber-400" />
              ) : (
                <Palette className="w-5 h-5 text-sky-400" />
              )}
            </div>
            <div>
              <h2 className="font-display font-black text-lg sm:text-xl text-white leading-tight">
                {t(lang, 'shopTitle')}
              </h2>
              <p className="text-xs text-slate-400">{t(lang, 'shopSubtitle')}</p>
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

        {/* 4 Segmented Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 bg-slate-950/90 border border-white/10 rounded-xl p-1">
          <button
            onClick={() => setTab('vault')}
            className={`py-2 px-2 rounded-lg text-xs font-display font-extrabold cursor-pointer transition whitespace-nowrap relative ${
              tab === 'vault'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {t(lang, 'tabVault')}
            {dailyReady && tab !== 'vault' && (
              <span className="ml-1 text-amber-400">•</span>
            )}
          </button>
          <button
            onClick={() => setTab('skins')}
            className={`py-2 px-2 rounded-lg text-xs font-display font-extrabold cursor-pointer transition whitespace-nowrap ${
              tab === 'skins'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {t(lang, 'tabSkins')}
          </button>
          <button
            onClick={() => setTab('auras')}
            className={`py-2 px-2 rounded-lg text-xs font-display font-extrabold cursor-pointer transition whitespace-nowrap ${
              tab === 'auras'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {t(lang, 'tabAuras')}
          </button>
          <button
            onClick={() => setTab('perks')}
            className={`py-2 px-2 rounded-lg text-xs font-display font-extrabold cursor-pointer transition whitespace-nowrap ${
              tab === 'perks'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {t(lang, 'tabPerks')}
          </button>
        </div>

        {/* TAB 0: VAULT, DAILY CHEST, ROYAL PASS, XP BOOSTER, MYSTERY CHESTS & BUNDLES */}
        {tab === 'vault' && (
          <div className="flex flex-col gap-4">
            {/* Daily Free Streak Chest */}
            <div
              className={`rounded-xl border p-4 flex flex-col gap-3 ${
                dailyReady
                  ? 'bg-amber-500/12 border-amber-400/70'
                  : 'bg-slate-900/80 border-white/10'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-display font-black text-sm text-white flex items-center gap-2">
                    <Gift className="w-4 h-4 text-amber-400" />
                    {t(lang, 'dailyChestTitle')}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                    {t(lang, 'dailyStreakLabel')}: {save.settings.dailyStreak}/7 ·{' '}
                    {dailyReady
                      ? `+${nextDailyReward.gold} ${t(lang, 'gold')} · +${nextDailyReward.gems} ${t(lang, 'gems')} · +${nextDailyReward.shards} ${t(lang, 'shards')}`
                      : t(lang, 'dailyChestClaimed')}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!dailyReady}
                  onClick={onClaimDaily}
                  className={`px-4 py-2 rounded-xl font-display font-black text-xs cursor-pointer transition whitespace-nowrap ${
                    dailyReady
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {dailyReady ? `${t(lang, 'claim')} (${t(lang, 'free')})` : t(lang, 'claimed')}
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {DAILY_REWARDS.map((d) => {
                  const done = save.settings.dailyStreak >= d.day;
                  const isToday = dailyReady && currentDayNum === d.day;
                  return (
                    <div
                      key={d.day}
                      className={`rounded-lg border p-1.5 text-center text-[10px] tabular-nums ${
                        isToday
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-extrabold'
                          : done
                            ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 font-bold'
                            : 'bg-slate-950/80 border-white/8 text-slate-400'
                      }`}
                    >
                      <div>D{d.day}</div>
                      <div className="text-[9px] text-cyan-300">+{d.gems}💎</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Royal Pass & 2x XP Booster Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Royal Pass */}
              <div className="rounded-xl border border-amber-400/45 bg-gradient-to-br from-amber-950/35 to-slate-900/90 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-black text-sm text-amber-300 flex items-center gap-1.5">
                      <Crown className="w-4 h-4" />
                      {t(lang, 'royalPassTitle')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1.5 leading-snug">
                    {t(lang, 'royalPassDesc')}
                  </p>
                </div>
                {save.settings.royalPassActive ? (
                  <div className="py-2 rounded-lg bg-emerald-950/70 border border-emerald-500/45 text-emerald-300 text-xs font-extrabold flex items-center justify-center gap-1.5">
                    <Check className="w-4 h-4" /> {t(lang, 'royalPassActiveBadge')}
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={save.gems < ROYAL_PASS_COST_GEMS}
                    onClick={onActivateRoyalPass}
                    className={`w-full py-2.5 rounded-xl font-display font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${
                      save.gems >= ROYAL_PASS_COST_GEMS
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Crown className="w-3.5 h-3.5" />
                    {t(lang, 'activateRoyalPass')} ·{' '}
                    <span className="flex items-center gap-0.5 tabular-nums">
                      <Gem className="w-3.5 h-3.5" /> {ROYAL_PASS_COST_GEMS}
                    </span>
                  </button>
                )}
              </div>

              {/* 2x XP Elixir Booster */}
              <div className="rounded-xl border border-violet-400/35 bg-slate-900/85 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="font-display font-black text-sm text-violet-300 flex items-center gap-1.5">
                    <Flame className="w-4 h-4" />
                    {t(lang, 'xpBoosterTitle')}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5 leading-snug">
                    {t(lang, 'xpBoosterDesc')}
                  </p>
                  {save.settings.xpBoosterMatches > 0 && (
                    <div className="text-[11px] font-extrabold text-emerald-300 mt-1.5 tabular-nums">
                      {t(lang, 'xpBoosterActive')}: {save.settings.xpBoosterMatches}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={save.gold < XP_BOOSTER_COST_GOLD}
                    onClick={() => onBuyXpBooster('gold')}
                    className={`py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer transition tabular-nums ${
                      save.gold >= XP_BOOSTER_COST_GOLD
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5" /> {XP_BOOSTER_COST_GOLD}
                  </button>
                  <button
                    type="button"
                    disabled={save.gems < XP_BOOSTER_COST_GEMS}
                    onClick={() => onBuyXpBooster('gems')}
                    className={`py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer transition tabular-nums ${
                      save.gems >= XP_BOOSTER_COST_GEMS
                        ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Gem className="w-3.5 h-3.5" /> {XP_BOOSTER_COST_GEMS}
                  </button>
                </div>
              </div>
            </div>

            {/* Mystery Chests + Loot Banner */}
            <div className="flex flex-col gap-2.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-400 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Package className="w-4 h-4" /> {t(lang, 'mysteryChestsTitle')}
                </span>
                <span className="text-[11px] text-slate-400 normal-case font-semibold tabular-nums">
                  {t(lang, 'pityCounter')}: {save.settings.chestPityCount}/5
                </span>
              </div>

              {lastLoot && (
                <div className="rounded-xl border border-emerald-400/55 bg-emerald-950/45 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-3 font-extrabold tabular-nums">
                    <span className="text-yellow-300">+{lastLoot.gold} {t(lang, 'gold')}</span>
                    <span className="text-cyan-300">+{lastLoot.gems} {t(lang, 'gems')}</span>
                    <span className="text-purple-300">+{lastLoot.shards} {t(lang, 'shards')}</span>
                    {lastLoot.boosterMatches > 0 && (
                      <span className="text-violet-300">+{lastLoot.boosterMatches}x 2X XP</span>
                    )}
                    {lastLoot.unlockedSkinName && (
                      <span className="text-amber-300">
                        ★ Skin: {lastLoot.unlockedSkinName}
                      </span>
                    )}
                    {lastLoot.unlockedAuraName && (
                      <span className="text-sky-300">
                        ★ Aura: {lastLoot.unlockedAuraName}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setLastLoot(null)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Bronze Hunter Chest */}
                <div className="rounded-xl border border-white/10 bg-slate-900/80 p-3.5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="font-display font-bold text-sm text-amber-200">
                      {t(lang, 'bronzeChest')}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                      {t(lang, 'bronzeChestDesc')}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={save.gold < BRONZE_CHEST_COST_GOLD}
                    onClick={() => handleOpenChest('chest_bronze')}
                    className={`w-full py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition tabular-nums ${
                      save.gold >= BRONZE_CHEST_COST_GOLD
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {t(lang, 'openChest')} · <Coins className="w-3.5 h-3.5" /> {BRONZE_CHEST_COST_GOLD}
                  </button>
                </div>

                {/* Royal Eclipse Chest */}
                <div className="rounded-xl border border-cyan-400/35 bg-gradient-to-br from-slate-900 to-cyan-950/35 p-3.5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="font-display font-bold text-sm text-cyan-200">
                      {t(lang, 'royalChest')}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                      {t(lang, 'royalChestDesc')}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={save.gems < ROYAL_CHEST_COST_GEMS}
                    onClick={() => handleOpenChest('chest_royal')}
                    className={`w-full py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition tabular-nums ${
                      save.gems >= ROYAL_CHEST_COST_GEMS
                        ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {t(lang, 'openChest')} · <Gem className="w-3.5 h-3.5" /> {ROYAL_CHEST_COST_GEMS}
                  </button>
                </div>
              </div>
            </div>

            {/* Treasury & Alchemy Bundles */}
            <div className="flex flex-col gap-2.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-sky-400">
                {t(lang, 'treasuryPacksTitle')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SHOP_BUNDLES.map((b) => {
                  const canAfford =
                    b.costCurrency === 'gold'
                      ? save.gold >= b.costAmount
                      : save.gems >= b.costAmount;
                  return (
                    <div
                      key={b.id}
                      className="rounded-xl border border-white/10 bg-slate-900/80 p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-sm text-white">
                            {lang === 'en' ? b.nameEn : b.nameRo}
                          </span>
                          <span
                            className="text-[10px] font-extrabold uppercase"
                            style={{ color: b.accentHex }}
                          >
                            {lang === 'en' ? b.tagEn : b.tagRo}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                          {lang === 'en' ? b.descEn : b.descRo}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyBundle(b.id)}
                        className={`w-full py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition tabular-nums ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {b.costCurrency === 'gold' ? (
                          <Coins className="w-3.5 h-3.5" />
                        ) : (
                          <Gem className="w-3.5 h-3.5" />
                        )}
                        {b.costAmount}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Hero Switcher Grid (Skins & Auras) */}
        {(tab === 'skins' || tab === 'auras') && (
          <>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
              {HEROES.map((h) => {
                const p = save.heroes[h.id];
                const active = h.id === activeHero.id;
                return (
                  <button
                    key={h.id}
                    onClick={() => onSelectHero(h.id)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                      active
                        ? 'bg-amber-500/14 border-amber-400 text-white'
                        : 'bg-slate-900/75 border-white/8 text-slate-400 hover:text-white hover:border-white/25'
                    }`}
                  >
                    {!p.unlocked && <Lock className="w-3 h-3 shrink-0" />}
                    <span className="truncate">{h.name}</span>
                  </button>
                );
              })}
            </div>

            {!heroProg.unlocked && (
              <div className="bg-amber-500/10 border border-amber-400/30 text-amber-200 text-xs font-semibold rounded-xl p-3">
                {activeHero.unlockLevelReq > 0
                  ? lang === 'en'
                    ? `${activeHero.name} unlocks automatically at Account Lv.${activeHero.unlockLevelReq} (current Lv.${save.accountLevel}). You can preview skins live.`
                    : `${activeHero.name} se deblochează automat la Nivel Cont Lv.${activeHero.unlockLevelReq} (ești la Lv.${save.accountLevel}). Poți proba skin-urile 3D chiar acum.`
                  : lang === 'en'
                    ? 'This hero is locked. Unlock them in the Heroes menu to equip skins.'
                    : 'Acest erou este blocat. Deblochează-l din meniul „Eroi” pentru a-i echipa skin-uri.'}
              </div>
            )}
          </>
        )}

        {/* Skins Grid */}
        {tab === 'skins' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {heroSkins.map((skin) => {
              const owned = heroProg.ownedSkinIds.includes(skin.id);
              const equipped = heroProg.equippedSkinId === skin.id;
              const canAfford = save.gold >= skin.costGold && save.gems >= skin.costGems;

              return (
                <div
                  key={skin.id}
                  onMouseEnter={() =>
                    onPreviewLook(activeHero.id, skin.id, heroProg.equippedAuraId)
                  }
                  onMouseLeave={() =>
                    onPreviewLook(
                      activeHero.id,
                      heroProg.equippedSkinId,
                      heroProg.equippedAuraId,
                    )
                  }
                  className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition ${
                    equipped
                      ? 'bg-amber-500/10 border-amber-400'
                      : 'bg-slate-900/75 border-white/8 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl border border-white/15 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${skin.swatchHex} 55%, ${skin.accentHex} 55%)`,
                        }}
                      />
                      <div>
                        <div className="font-display font-bold text-sm text-white">
                          {skin.name}
                        </div>
                        <div className="text-[11px] font-semibold text-amber-400">
                          {localizeRarity(lang, skin.rarity)}
                        </div>
                      </div>
                    </div>
                    {equipped && (
                      <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1 shrink-0">
                        <Check className="w-3.5 h-3.5" /> {t(lang, 'equipped')}
                      </span>
                    )}
                  </div>

                  {!equipped && (
                    <button
                      onClick={() => onBuyOrEquipSkin(skin.id)}
                      disabled={
                        !heroProg.unlocked ||
                        (!owned && (skin.trophyExclusive || !canAfford))
                      }
                      className={`w-full py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                        owned
                          ? 'bg-slate-800 hover:bg-slate-700 text-white border border-white/10'
                          : skin.trophyExclusive
                            ? 'bg-slate-900/90 text-amber-300/80 border border-amber-400/25 cursor-not-allowed'
                            : canAfford && heroProg.unlocked
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {owned ? (
                        t(lang, 'equip')
                      ) : skin.trophyExclusive ? (
                        <>
                          <Trophy className="w-3.5 h-3.5 text-amber-400" />
                          {lang === 'en' ? 'Exclusive · Trophy Road' : 'Exclusiv · Drumul Trofeelor'}
                        </>
                      ) : (
                        <>
                          {t(lang, 'buyRelic')} ·{' '}
                          {skin.costGold > 0 && (
                            <span className="flex items-center gap-1 tabular-nums">
                              <Coins className="w-3.5 h-3.5" /> {skin.costGold}
                            </span>
                          )}
                          {skin.costGems > 0 && (
                            <span className="flex items-center gap-1 tabular-nums">
                              <Gem className="w-3.5 h-3.5" /> {skin.costGems}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Auras Grid */}
        {tab === 'auras' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {AURAS.map((aura) => {
              const owned = save.ownedAuraIds.includes(aura.id);
              const equipped = heroProg.equippedAuraId === aura.id;
              const canAfford = save.gold >= aura.costGold && save.gems >= aura.costGems;

              return (
                <div
                  key={aura.id}
                  onMouseEnter={() =>
                    onPreviewLook(activeHero.id, heroProg.equippedSkinId, aura.id)
                  }
                  onMouseLeave={() =>
                    onPreviewLook(
                      activeHero.id,
                      heroProg.equippedSkinId,
                      heroProg.equippedAuraId,
                    )
                  }
                  className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition ${
                    equipped
                      ? 'bg-amber-500/10 border-amber-400'
                      : 'bg-slate-900/75 border-white/8 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl border border-white/15 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${aura.colorHex}22` }}
                      >
                        <Sparkles className="w-5 h-5" style={{ color: aura.colorHex }} />
                      </div>
                      <div>
                        <div className="font-display font-bold text-sm text-white">
                          {aura.name}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {aura.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  {equipped ? (
                    <div className="text-center py-1.5 text-xs font-bold text-emerald-400 flex items-center justify-center gap-1">
                      <Check className="w-3.5 h-3.5" /> {t(lang, 'equipped')} · {activeHero.name}
                    </div>
                  ) : (
                    <button
                      onClick={() => onBuyOrEquipAura(activeHero.id, aura.id)}
                      disabled={!heroProg.unlocked || (!owned && !canAfford)}
                      className={`w-full py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                        owned
                          ? 'bg-slate-800 hover:bg-slate-700 text-white border border-white/10'
                          : canAfford && heroProg.unlocked
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {owned ? (
                        t(lang, 'equip')
                      ) : (
                        <>
                          {t(lang, 'buyRelic')} ·{' '}
                          {aura.costGold > 0 && (
                            <span className="flex items-center gap-1 tabular-nums">
                              <Coins className="w-3.5 h-3.5" /> {aura.costGold}
                            </span>
                          )}
                          {aura.costGems > 0 && (
                            <span className="flex items-center gap-1 tabular-nums">
                              <Gem className="w-3.5 h-3.5" /> {aura.costGems}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Starter Perks Shop Grid */}
        {tab === 'perks' && (
          <div className="flex flex-col gap-3">
            <div className="bg-emerald-500/10 border border-emerald-400/25 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-emerald-200 font-semibold">
                {t(lang, 'starterPerksSubtitle')}
              </span>
              <span className="font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                {t(lang, 'slotsUsed')}: {save.equippedStarterPerkIds.length} / {maxStarterSlots}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {starterPerks.map((pk) => {
                const owned = save.earnedStarterPerkIds.includes(pk.id);
                const equipped = save.equippedStarterPerkIds.includes(pk.id);
                const price = getStarterPerkShopPrice(pk.id);
                const canAfford = save.gold >= price.gold && save.gems >= price.gems;

                return (
                  <div
                    key={pk.id}
                    className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 ${
                      equipped
                        ? 'bg-emerald-500/10 border-emerald-400/60'
                        : 'bg-slate-900/75 border-white/8'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <div
                          className="w-9 h-9 rounded-xl border border-white/12 flex items-center justify-center shrink-0 mt-0.5"
                          style={{ backgroundColor: `${pk.accentColor}22` }}
                        >
                          <Zap className="w-4 h-4" style={{ color: pk.accentColor }} />
                        </div>
                        <div>
                          <div className="font-display font-bold text-sm text-white leading-tight">
                            {pk.name}
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                            {pk.description}
                          </p>
                        </div>
                      </div>
                      {equipped && (
                        <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-0.5 shrink-0">
                          <Check className="w-3.5 h-3.5" /> {t(lang, 'active')}
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => onBuyOrEquipStarterPerk(pk.id)}
                      disabled={!owned && !canAfford}
                      className={`w-full py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                        equipped
                          ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-400/45'
                          : owned
                            ? 'bg-slate-800 hover:bg-slate-700 text-white border border-white/10'
                            : canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {equipped ? (
                        t(lang, 'unequip')
                      ) : owned ? (
                        t(lang, 'equip')
                      ) : (
                        <>
                          {t(lang, 'buyRelic')} ·{' '}
                          {price.gold > 0 && (
                            <span className="flex items-center gap-1 tabular-nums">
                              <Coins className="w-3.5 h-3.5" /> {price.gold}
                            </span>
                          )}
                          {price.gems > 0 && (
                            <span className="flex items-center gap-1 tabular-nums">
                              <Gem className="w-3.5 h-3.5" /> {price.gems}
                            </span>
                          )}
                        </>
                      )}
                    </button>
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
