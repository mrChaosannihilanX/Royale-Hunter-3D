import type {
  ArenaId,
  GameModeId,
  GearSlotId,
  HeroId,
  LanguageCode,
  LunarPhase,
  MatchRelicId,
  PetId,
  PowerStoneId,
  QuestId,
} from './types';

export type UIKey =
  | 'gameTitle'
  | 'playNow'
  | 'heroesAndArenas'
  | 'heroes'
  | 'arenas'
  | 'arenasAndModes'
  | 'pets'
  | 'gear'
  | 'questsAndPass'
  | 'shop'
  | 'cloud'
  | 'starterPerks'
  | 'options'
  | 'connected'
  | 'accountLevel'
  | 'levelShort'
  | 'wins'
  | 'matches'
  | 'trophies'
  | 'gold'
  | 'gems'
  | 'shards'
  | 'close'
  | 'saveAndClose'
  | 'cancel'
  | 'confirm'
  | 'equipped'
  | 'equip'
  | 'unequip'
  | 'unlock'
  | 'upgrade'
  | 'maxLevel'
  | 'locked'
  | 'owned'
  | 'free'
  | 'active'
  | 'claim'
  | 'claimed'
  | 'inProgress'
  | 'select'
  | 'selected'
  | 'play'
  | 'resume'
  | 'pause'
  | 'pausedTitle'
  | 'pausedSub'
  | 'quitToLobby'
  | 'playAgain'
  | 'backToLobby'
  | 'victory'
  | 'matchEnded'
  | 'defeat'
  | 'place'
  | 'kills'
  | 'score'
  | 'bosses'
  | 'parries'
  | 'stanceBreaks'
  | 'rewardsEarned'
  | 'xpBreakdown'
  | 'baseXp'
  | 'combatXp'
  | 'objectiveXp'
  | 'boosterXp'
  | 'royalPassBonus'
  | 'levelUpBonus'
  | 'newHeroUnlocked'
  | 'starterPerkEarned'
  | 'optionsTitle'
  | 'optionsSubtitle'
  | 'languageSection'
  | 'languageHint'
  | 'graphicsSection'
  | 'audioSection'
  | 'cameraSection'
  | 'controlsSection'
  | 'soundOn'
  | 'soundOff'
  | 'sfxVolume'
  | 'musicVolume'
  | 'hapticsLabel'
  | 'hapticsHint'
  | 'screenShakeLabel'
  | 'screenShakeHint'
  | 'damageNumbersLabel'
  | 'damageNumbersHint'
  | 'cameraZoomLabel'
  | 'cameraZoomHint'
  | 'radarLabel'
  | 'radarHint'
  | 'rangeRingLabel'
  | 'rangeRingHint'
  | 'resetSettings'
  | 'deleteProgress'
  | 'confirmDelete'
  | 'qualityLow'
  | 'qualityLowDesc'
  | 'qualityMed'
  | 'qualityMedDesc'
  | 'qualityHigh'
  | 'qualityHighDesc'
  | 'qualityUltra'
  | 'qualityUltraDesc'
  | 'zoomClose'
  | 'zoomNormal'
  | 'zoomWide'
  | 'ctrlMoveKey'
  | 'ctrlMoveDesc'
  | 'ctrlDashKey'
  | 'ctrlDashDesc'
  | 'ctrlSkillKey'
  | 'ctrlSkillDesc'
  | 'ctrlUltKey'
  | 'ctrlUltDesc'
  | 'ctrlFocusKey'
  | 'ctrlFocusDesc'
  | 'ctrlPauseKey'
  | 'ctrlPauseDesc'
  | 'shopTitle'
  | 'shopSubtitle'
  | 'tabVault'
  | 'tabSkins'
  | 'tabAuras'
  | 'tabPerks'
  | 'dailyChestTitle'
  | 'dailyChestClaimed'
  | 'dailyStreakLabel'
  | 'mysteryChestsTitle'
  | 'bronzeChest'
  | 'bronzeChestDesc'
  | 'royalChest'
  | 'royalChestDesc'
  | 'openChest'
  | 'pityCounter'
  | 'royalPassTitle'
  | 'royalPassDesc'
  | 'royalPassActiveBadge'
  | 'activateRoyalPass'
  | 'xpBoosterTitle'
  | 'xpBoosterDesc'
  | 'xpBoosterActive'
  | 'treasuryPacksTitle'
  | 'tabQuests'
  | 'tabRoyalPass'
  | 'tabTrophyRoad'
  | 'freeTrack'
  | 'premiumTrack'
  | 'requiresRoyalPass'
  | 'questsTitle'
  | 'questsSubtitle'
  | 'relicShopTitle'
  | 'relicShopSubtitle'
  | 'matchGold'
  | 'buyRelic'
  | 'levelUpTitle'
  | 'levelUpSubtitle'
  | 'pickPower'
  | 'heroSpecific'
  | 'universal'
  | 'petsTitle'
  | 'petsSubtitle'
  | 'noPet'
  | 'petSynergy'
  | 'petEvolvedBadge'
  | 'testPower'
  | 'gearTitle'
  | 'gearSubtitle'
  | 'forgeTab'
  | 'stonesTab'
  | 'socketed'
  | 'emptySocket'
  | 'cloudTitle'
  | 'cloudSubtitle'
  | 'signInGoogle'
  | 'signOut'
  | 'syncNow'
  | 'globalLeaderboard'
  | 'noLeaderboardData'
  | 'starterPerksTitle'
  | 'starterPerksSubtitle'
  | 'slotsUsed'
  | 'hudRelics'
  | 'hudRift'
  | 'hudReady'
  | 'hudFocus'
  | 'hudStealth'
  | 'hudHealing'
  | 'hudBlueTeam'
  | 'hudRedTeam'
  | 'hudTurrets'
  | 'hudCrystals'
  | 'hudMinions'
  | 'hudDusk'
  | 'hudFullMoon'
  | 'hudBloodMoon'
  | 'awakenHero'
  | 'awakenedBadge'
  | 'testSkill'
  | 'testUlt'
  | 'testResonance'
  | 'selectHeroBtn'
  | 'startBattleBtn'
  | 'divisionLabel'
  | 'modeLabel'
  | 'arenaLabel';

const DICT: Record<LanguageCode, Record<UIKey, string>> = {
  ro: {
    gameTitle: 'Vânătoarea Regală 3D',
    playNow: 'INTRĂ ÎN ARENĂ',
    heroesAndArenas: 'Eroi & Arene',
    heroes: 'Eroi',
    arenas: 'Arene',
    arenasAndModes: 'Arene & Moduri',
    pets: 'Companioni',
    gear: 'Fierărie',
    questsAndPass: 'Misiuni & Pass',
    shop: 'Magazin',
    cloud: 'Cloud & Top',
    starterPerks: 'Puteri Start',
    options: 'Opțiuni',
    connected: 'Conectat',
    accountLevel: 'Nivel Cont',
    levelShort: 'Nv.',
    wins: 'Victorii',
    matches: 'Meciuri',
    trophies: 'Trofee',
    gold: 'Aur',
    gems: 'Geme',
    shards: 'Fragmente',
    close: 'Închide',
    saveAndClose: 'Salvează și Închide',
    cancel: 'Anulează',
    confirm: 'Confirmă',
    equipped: 'Echipat',
    equip: 'Echipează',
    unequip: 'Dezechipează',
    unlock: 'Deblochează',
    upgrade: 'Îmbunătățește',
    maxLevel: 'Nivel Maxim',
    locked: 'Blocat',
    owned: 'Deținut',
    free: 'Gratuit',
    active: 'Activ',
    claim: 'Revendică',
    claimed: 'Revendicat',
    inProgress: 'În progres',
    select: 'Selectează',
    selected: 'Selectat',
    play: 'Joacă',
    resume: 'Continuă Lupta',
    pause: 'Pauză',
    pausedTitle: 'Meci în Pauză',
    pausedSub: 'Arena te așteaptă. Ajustează setările sau revino în luptă.',
    quitToLobby: 'Înapoi la Lobby',
    playAgain: 'Joacă Din Nou',
    backToLobby: 'Înapoi în Lobby',
    victory: 'VICTORIE REGALĂ!',
    matchEnded: 'MECI ÎNCHEIAT',
    defeat: 'ÎNFRÂNGERE',
    place: 'Locul',
    kills: 'Eliminări',
    score: 'Scor',
    bosses: 'Boși',
    parries: 'Parări',
    stanceBreaks: 'Ruperi Gardă',
    rewardsEarned: 'Recompense Câștigate',
    xpBreakdown: 'Detaliere XP Cont',
    baseXp: 'XP Bază Meci',
    combatXp: 'Măiestrie Luptă',
    objectiveXp: 'Obiective & Boși',
    boosterXp: 'Bonus Booster 2x',
    royalPassBonus: 'Bonus Permis Regal (+35%)',
    levelUpBonus: 'Bonus Nivel Nou Cont',
    newHeroUnlocked: 'Erou Nou Deblocat!',
    starterPerkEarned: 'Putere de Start Câștigată!',
    optionsTitle: 'Opțiuni & Setări',
    optionsSubtitle: 'Toate modificările se aplică imediat în motorul 3D.',
    languageSection: 'Limbă / Language',
    languageHint: 'Schimbă instantaneu limba întregii interfețe între Română și Engleză.',
    graphicsSection: 'Grafică 3D & Efecte Vizuale',
    audioSection: 'Audio, Muzică Dinamică & Haptics',
    cameraSection: 'Cameră & Interfață Luptă',
    controlsSection: 'Controale PC & Mobil',
    soundOn: 'Sunet Pornit',
    soundOff: 'Sunet Oprit',
    sfxVolume: 'Volum SFX',
    musicVolume: 'Muzică Dinamică',
    hapticsLabel: 'Vibrații Haptice (Telefon & Tabletă)',
    hapticsHint: 'Puls tactil la lovituri critice, Dash, Supremă, Cufere și Boși',
    screenShakeLabel: 'Cutremur Cameră la Impact',
    screenShakeHint: 'Vibrație la lovituri critice și abilități supreme',
    damageNumbersLabel: 'Numere de Daune 3D',
    damageNumbersHint: 'Afișează valorile CRIT și daunele deasupra țintelor',
    cameraZoomLabel: 'Distanță Cameră Arenă',
    cameraZoomHint: 'Alege câmpul vizual în timpul meciului 3D',
    radarLabel: 'Afișare Radar Arenă',
    radarHint: 'Mini-harta cu Zone HP, Teritorii, Rivali și Boși',
    rangeRingLabel: 'Cerc Rază Atac',
    rangeRingHint: 'Inelul tactic de auto-atac din jurul eroului',
    resetSettings: 'Resetează Setările',
    deleteProgress: 'Șterge Progresul Salvat',
    confirmDelete: 'Confirmă Ștergerea',
    qualityLow: 'Scăzut',
    qualityLowDesc: 'FPS maxim, fără umbre',
    qualityMed: 'Mediu',
    qualityMedDesc: 'Echilibrat, iluminare PBR',
    qualityHigh: 'Înalt',
    qualityHighDesc: 'Umbre HD + texturi AAA',
    qualityUltra: 'Ultra',
    qualityUltraDesc: '3D AAA maxim, detalii complete',
    zoomClose: 'Aproape',
    zoomNormal: 'Normal',
    zoomWide: 'Larg',
    ctrlMoveKey: 'Click / WASD',
    ctrlMoveDesc: 'Deplasare liberă sau spre cursor',
    ctrlDashKey: 'Space',
    ctrlDashDesc: 'Dash tactic & Parare Temporală',
    ctrlSkillKey: 'R / Click Mijloc',
    ctrlSkillDesc: 'Putere tactică a eroului',
    ctrlUltKey: 'E / Click Dreapta',
    ctrlUltDesc: 'Abilitate Supremă 3D',
    ctrlFocusKey: 'Q / Stai pe loc',
    ctrlFocusDesc: 'Ruptură Temporală / Atac Focalizat',
    ctrlPauseKey: 'B / Esc',
    ctrlPauseDesc: 'Relicve în meci / Pauză',
    shopTitle: 'Trezorerie & Magazin',
    shopSubtitle: 'Cufere, Permis Regal, Boostere XP, Skinuri și Aure 3D.',
    tabVault: 'Cufere & Oferte',
    tabSkins: 'Skinuri',
    tabAuras: 'Aure 3D',
    tabPerks: 'Puteri Start',
    dailyChestTitle: 'Cufăr Zilnic Gratuit',
    dailyChestClaimed: 'Revendicat azi — revino mâine!',
    dailyStreakLabel: 'Serie zilnică',
    mysteryChestsTitle: 'Cufere Mistice (Loot Garantat)',
    bronzeChest: 'Cufărul Vânătorului',
    bronzeChestDesc: 'Aur, Fragmente de Piatră + șansă de Booster XP sau Skin Rar.',
    royalChest: 'Cufărul Eclipsă Regală',
    royalChestDesc: 'Fragmente masive, Aur, șansă mare de Skin/Aură (garantat la 5 deschideri!).',
    openChest: 'Deschide Cufăr',
    pityCounter: 'Garantat Cosmetic',
    royalPassTitle: 'Permis Regal — Sezonul Eclipsă',
    royalPassDesc: '+35% XP Cont, +25% Aur din meciuri și deblochează toate cele 12 trepte Premium.',
    royalPassActiveBadge: 'PERMIS REGAL ACTIV',
    activateRoyalPass: 'Activează Permis Regal',
    xpBoosterTitle: 'Elixir XP 2x (5 Meciuri)',
    xpBoosterDesc: 'Dublează XP-ul câștigat la finalul următoarelor 5 meciuri.',
    xpBoosterActive: 'Meciuri 2x XP active',
    treasuryPacksTitle: 'Pachete Trezorerie & Alchimie',
    tabQuests: 'Misiuni & Cufere',
    tabRoyalPass: 'Permis Regal',
    tabTrophyRoad: 'Drumul Trofeelor',
    freeTrack: 'Traseu Gratuit',
    premiumTrack: 'Traseu Regal',
    requiresRoyalPass: 'Necesită Permis Regal',
    questsTitle: 'Progresie, Misiuni & Permis',
    questsSubtitle: 'Avansează nivelul contului, completează misiuni și urcă în divizii.',
    relicShopTitle: 'Atelierul de Relicve Gotice',
    relicShopSubtitle: 'Cheltuiește Aurul din meci pentru bonusuri tactice instantanee.',
    matchGold: 'Aur Meci',
    buyRelic: 'Cumpără',
    levelUpTitle: 'NIVEL NOU ÎN ARENĂ!',
    levelUpSubtitle: 'Alege o putere pentru a-ți amplifica eroul în această luptă.',
    pickPower: 'Alege Puterea',
    heroSpecific: 'Specific Erou',
    universal: 'Universal',
    petsTitle: 'Companioni AAA 3D',
    petsSubtitle: 'Animale de luptă cu texturi realiste, puteri active și evoluție la Nv. 10.',
    noPet: 'Fără Companion',
    petSynergy: 'Sinergie Supremă',
    petEvolvedBadge: 'EVOLUAT NV. 10',
    testPower: 'Testează Puterea',
    gearTitle: 'Fierăria Regală & Pietre',
    gearSubtitle: 'Forjează armamentul și încastrează Pietre Elementale de Putere.',
    forgeTab: 'Echipament',
    stonesTab: 'Pietre Putere',
    socketed: 'Încastrată',
    emptySocket: 'Slot Liber',
    cloudTitle: 'Salvare Cloud & Clasament Global',
    cloudSubtitle: 'Sincronizează progresul cu Google și concurează în topul mondial.',
    signInGoogle: 'Conectare cu Google',
    signOut: 'Deconectare',
    syncNow: 'Sincronizează Acum',
    globalLeaderboard: 'Clasament Global Vânători',
    noLeaderboardData: 'Conectează-te pentru a vedea clasamentul global live.',
    starterPerksTitle: 'Puteri de Start Echipate',
    starterPerksSubtitle: 'Activează până la 3 puteri bonus încă din secunda 1 a meciului.',
    slotsUsed: 'Sloturi active',
    hudRelics: 'Relicve [B]',
    hudRift: 'Ruptură [Q]',
    hudReady: 'GATA',
    hudFocus: 'FOCALIZAT +20%',
    hudStealth: 'CAMUFLAT',
    hudHealing: 'VINDECARE',
    hudBlueTeam: 'ORDINE',
    hudRedTeam: 'HAOS',
    hudTurrets: 'Turnuri',
    hudCrystals: 'Cristale',
    hudMinions: 'Minioni',
    hudDusk: 'AMURG',
    hudFullMoon: 'LUNĂ PLINĂ',
    hudBloodMoon: 'LUNĂ SÂNGERIE',
    awakenHero: 'Trezește Eroul (Awaken)',
    awakenedBadge: 'TREZIT',
    testSkill: 'Testează Puterea',
    testUlt: 'Testează Suprema',
    testResonance: 'Rezonanță',
    selectHeroBtn: 'Selectează Eroul',
    startBattleBtn: 'PORNEȘTE LUPTA',
    divisionLabel: 'Divizie',
    modeLabel: 'Mod de Joc',
    arenaLabel: 'Arenă & Biom',
  },
  en: {
    gameTitle: 'Crown Hunt 3D',
    playNow: 'ENTER ARENA',
    heroesAndArenas: 'Heroes & Arenas',
    heroes: 'Heroes',
    arenas: 'Arenas',
    arenasAndModes: 'Arenas & Modes',
    pets: 'Companions',
    gear: 'Forge',
    questsAndPass: 'Quests & Pass',
    shop: 'Shop',
    cloud: 'Cloud & Top',
    starterPerks: 'Starter Perks',
    options: 'Options',
    connected: 'Connected',
    accountLevel: 'Account Level',
    levelShort: 'Lv.',
    wins: 'Wins',
    matches: 'Matches',
    trophies: 'Trophies',
    gold: 'Gold',
    gems: 'Gems',
    shards: 'Shards',
    close: 'Close',
    saveAndClose: 'Save & Close',
    cancel: 'Cancel',
    confirm: 'Confirm',
    equipped: 'Equipped',
    equip: 'Equip',
    unequip: 'Unequip',
    unlock: 'Unlock',
    upgrade: 'Upgrade',
    maxLevel: 'Max Level',
    locked: 'Locked',
    owned: 'Owned',
    free: 'Free',
    active: 'Active',
    claim: 'Claim',
    claimed: 'Claimed',
    inProgress: 'In Progress',
    select: 'Select',
    selected: 'Selected',
    play: 'Play',
    resume: 'Resume Battle',
    pause: 'Pause',
    pausedTitle: 'Match Paused',
    pausedSub: 'The arena awaits. Adjust your settings or jump back into combat.',
    quitToLobby: 'Back to Lobby',
    playAgain: 'Play Again',
    backToLobby: 'Return to Lobby',
    victory: 'ROYAL VICTORY!',
    matchEnded: 'MATCH COMPLETE',
    defeat: 'DEFEAT',
    place: 'Rank',
    kills: 'Eliminations',
    score: 'Score',
    bosses: 'Bosses',
    parries: 'Parries',
    stanceBreaks: 'Stance Breaks',
    rewardsEarned: 'Rewards Earned',
    xpBreakdown: 'Account XP Breakdown',
    baseXp: 'Base Match XP',
    combatXp: 'Combat Mastery',
    objectiveXp: 'Objectives & Bosses',
    boosterXp: '2x Booster Bonus',
    royalPassBonus: 'Royal Pass Bonus (+35%)',
    levelUpBonus: 'Account Level-Up Bonus',
    newHeroUnlocked: 'New Hero Unlocked!',
    starterPerkEarned: 'Starter Perk Earned!',
    optionsTitle: 'Options & Settings',
    optionsSubtitle: 'All changes apply immediately in the 3D engine.',
    languageSection: 'Language / Limbă',
    languageHint: 'Instantly switch the entire interface between Romanian and English.',
    graphicsSection: '3D Graphics & Visual Effects',
    audioSection: 'Audio, Dynamic Music & Haptics',
    cameraSection: 'Camera & Combat HUD',
    controlsSection: 'PC & Mobile Controls',
    soundOn: 'Sound On',
    soundOff: 'Sound Muted',
    sfxVolume: 'SFX Volume',
    musicVolume: 'Dynamic Music',
    hapticsLabel: 'Haptic Vibration (Phone & Tablet)',
    hapticsHint: 'Tactile feedback on critical hits, Dash, Ultimate, Chests, and Bosses',
    screenShakeLabel: 'Impact Camera Shake',
    screenShakeHint: 'Subtle tremor on critical strikes and ultimate abilities',
    damageNumbersLabel: '3D Damage Numbers',
    damageNumbersHint: 'Display floating CRIT values and damage above targets',
    cameraZoomLabel: 'Arena Camera Distance',
    cameraZoomHint: 'Choose your tactical field of view during 3D matches',
    radarLabel: 'Arena Minimap Radar',
    radarHint: 'Live minimap with Healing Zones, Territories, Rivals, and Bosses',
    rangeRingLabel: 'Attack Range Ring',
    rangeRingHint: 'Tactical auto-attack range circle around your hero',
    resetSettings: 'Reset Defaults',
    deleteProgress: 'Erase Saved Progress',
    confirmDelete: 'Confirm Erase',
    qualityLow: 'Low',
    qualityLowDesc: 'Max FPS, no shadows',
    qualityMed: 'Medium',
    qualityMedDesc: 'Balanced PBR lighting',
    qualityHigh: 'High',
    qualityHighDesc: 'HD shadows + AAA textures',
    qualityUltra: 'Ultra',
    qualityUltraDesc: 'Maximum 3D AAA fidelity',
    zoomClose: 'Close',
    zoomNormal: 'Normal',
    zoomWide: 'Wide',
    ctrlMoveKey: 'Click / WASD',
    ctrlMoveDesc: 'Move freely or toward cursor',
    ctrlDashKey: 'Space',
    ctrlDashDesc: 'Tactical Dash & Time-Parry',
    ctrlSkillKey: 'R / Middle Click',
    ctrlSkillDesc: 'Hero Tactical Skill',
    ctrlUltKey: 'E / Right Click',
    ctrlUltDesc: '3D Ultimate Ability',
    ctrlFocusKey: 'Q / Stand Still',
    ctrlFocusDesc: 'Chrono-Rift / Focus Stance',
    ctrlPauseKey: 'B / Esc',
    ctrlPauseDesc: 'In-Match Relics / Pause',
    shopTitle: 'Treasury & Shop',
    shopSubtitle: 'Chests, Royal Pass, XP Boosters, Skins, and 3D Auras.',
    tabVault: 'Chests & Vault',
    tabSkins: 'Skins',
    tabAuras: '3D Auras',
    tabPerks: 'Starter Perks',
    dailyChestTitle: 'Daily Free Chest',
    dailyChestClaimed: 'Claimed today — come back tomorrow!',
    dailyStreakLabel: 'Daily streak',
    mysteryChestsTitle: 'Mystery Chests (Guaranteed Loot)',
    bronzeChest: 'Hunter Vault Chest',
    bronzeChestDesc: 'Gold, Power Stone Shards + chance for XP Booster or Rare Skin.',
    royalChest: 'Royal Eclipse Chest',
    royalChestDesc: 'Massive Shards, Gold, high Skin/Aura drop rate (guaranteed every 5 opens!).',
    openChest: 'Open Chest',
    pityCounter: 'Guaranteed Cosmetic',
    royalPassTitle: 'Royal Pass — Eclipse Season',
    royalPassDesc: '+35% Account XP, +25% Match Gold, and unlocks all 12 Premium Pass tiers.',
    royalPassActiveBadge: 'ROYAL PASS ACTIVE',
    activateRoyalPass: 'Activate Royal Pass',
    xpBoosterTitle: '2x XP Elixir (5 Matches)',
    xpBoosterDesc: 'Doubles Account XP earned at the end of your next 5 matches.',
    xpBoosterActive: 'Active 2x XP matches',
    treasuryPacksTitle: 'Treasury & Alchemy Bundles',
    tabQuests: 'Quests & Chests',
    tabRoyalPass: 'Royal Pass',
    tabTrophyRoad: 'Trophy Road',
    freeTrack: 'Free Track',
    premiumTrack: 'Royal Track',
    requiresRoyalPass: 'Requires Royal Pass',
    questsTitle: 'Progression, Quests & Pass',
    questsSubtitle: 'Level up your account, complete quests, and climb trophy divisions.',
    relicShopTitle: 'Gothic Relic Armory',
    relicShopSubtitle: 'Spend in-match Gold on immediate combat artifacts.',
    matchGold: 'Match Gold',
    buyRelic: 'Buy',
    levelUpTitle: 'ARENA LEVEL UP!',
    levelUpSubtitle: 'Choose a power to empower your hero for this battle.',
    pickPower: 'Choose Power',
    heroSpecific: 'Hero Signature',
    universal: 'Universal',
    petsTitle: 'AAA 3D Companions',
    petsSubtitle: 'Photorealistic battle companions with active skills & Lv. 10 evolution.',
    noPet: 'No Companion',
    petSynergy: 'Ultimate Synergy',
    petEvolvedBadge: 'EVOLVED LV. 10',
    testPower: 'Test Power',
    gearTitle: 'Royal Forge & Power Stones',
    gearSubtitle: 'Forge permanent gear and socket Elemental Power Stones.',
    forgeTab: 'Equipment',
    stonesTab: 'Power Stones',
    socketed: 'Socketed',
    emptySocket: 'Empty Socket',
    cloudTitle: 'Cloud Save & Global Leaderboard',
    cloudSubtitle: 'Sync your progress with Google and compete worldwide.',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign Out',
    syncNow: 'Sync Now',
    globalLeaderboard: 'Global Hunter Leaderboard',
    noLeaderboardData: 'Sign in to view the live global leaderboard.',
    starterPerksTitle: 'Equipped Starter Perks',
    starterPerksSubtitle: 'Bring up to 3 bonus powers right from second 1 of the match.',
    slotsUsed: 'Active slots',
    hudRelics: 'Relics [B]',
    hudRift: 'Rift [Q]',
    hudReady: 'READY',
    hudFocus: 'FOCUSED +20%',
    hudStealth: 'STEALTHED',
    hudHealing: 'HEALING',
    hudBlueTeam: 'ORDER',
    hudRedTeam: 'CHAOS',
    hudTurrets: 'Turrets',
    hudCrystals: 'Crystals',
    hudMinions: 'Minions',
    hudDusk: 'DUSK',
    hudFullMoon: 'FULL MOON',
    hudBloodMoon: 'BLOOD MOON',
    awakenHero: 'Awaken Hero',
    awakenedBadge: 'AWAKENED',
    testSkill: 'Test Skill',
    testUlt: 'Test Ultimate',
    testResonance: 'Resonance',
    selectHeroBtn: 'Select Hero',
    startBattleBtn: 'START BATTLE',
    divisionLabel: 'Division',
    modeLabel: 'Game Mode',
    arenaLabel: 'Arena & Biome',
  },
};

export function t(lang: LanguageCode | undefined, key: UIKey): string {
  const code: LanguageCode = lang === 'en' ? 'en' : 'ro';
  return DICT[code][key] ?? DICT.ro[key];
}

const MODE_EN: Record<GameModeId, { name: string; subtitle: string; desc: string }> = {
  hunt: {
    name: 'Classic Hunt',
    subtitle: '3-Lane MOBA · Bosses & Nexus',
    desc: 'Push lanes with minions, shatter Power Crystals, slay the Biome Boss, and destroy the enemy Nexus.',
  },
  bounty: {
    name: 'Crown Bounty',
    subtitle: 'High-Stakes Hunter Clash',
    desc: 'Eliminate rival hunters and minibosses to claim the Golden Crown and multiply your score.',
  },
  royale: {
    name: 'Storm Royale',
    subtitle: 'Shrinking Arena Survival',
    desc: 'Outlast rival hunters inside the closing tempest while contesting loot chests and territories.',
  },
  rounds: {
    name: 'Hunt Royale Rounds',
    subtitle: '5 Escalating Combat Waves',
    desc: 'Survive 5 intense combat rounds culminating in an Apex Biome Boss showdown.',
  },
  dungeon: {
    name: 'Abyssal Dungeon',
    subtitle: '5-Floor Boss Escalation',
    desc: 'Descend 5 lethal dungeon floors filled with armored elites, chests, and high-tier stone shards.',
  },
  cathedral_siege: {
    name: 'Cathedral Siege',
    subtitle: 'Gothic Boss Rush & Blood Moon',
    desc: 'Face consecutive Gothic Eclipse Bosses under the Blood Moon for massive Gems and Shard rewards.',
  },
};

const ARENA_EN: Record<ArenaId, { name: string; subtitle: string; bonus: string }> = {
  sanctuary: {
    name: 'Emerald Sanctuary',
    subtitle: 'Ancient Forest & Ruined Pillars',
    bonus: '+12% HP Regeneration & Lush Cover',
  },
  volcano: {
    name: 'Obsidian Caldera',
    subtitle: 'Molten Basalt & Forge Rivers',
    bonus: '+10% Critical Damage & Lava Hazards',
  },
  frost: {
    name: 'Glacier Citadel',
    subtitle: 'Frozen Ice Plates & Aurora',
    bonus: '+10% Cooldown Reduction & Frost Runes',
  },
  desert: {
    name: 'Sunstone Dunes',
    subtitle: 'Golden Obelisks & Sandstone',
    bonus: '+10% Move Speed & Solar Mirages',
  },
  swamp: {
    name: 'Venom Mire',
    subtitle: 'Toxic Bog & Ancient Cypress',
    bonus: '+12% Lifesteal & Mire Ambush Zones',
  },
  crypt: {
    name: 'Crimson Catacombs',
    subtitle: 'Gothic Cathedral & Torchlight',
    bonus: '+15% Resonance Charge & Blood Moon',
  },
  olympus: {
    name: 'Celestial Olympus',
    subtitle: 'Gilded Marble & Sky Columns',
    bonus: '+12% Max Shield & Astral Radiance',
  },
};

const PET_EN: Record<PetId, { name: string; role: string; power: string; desc: string; passive: string }> = {
  pet_dragon: {
    name: 'Ember Drake',
    role: 'Pyro Striker',
    power: 'Molten Breath',
    desc: 'Breathes scorching dragonfire that burns nearby enemies.',
    passive: '+10% Attack Damage & Burn',
  },
  pet_wolf: {
    name: 'Dire Frostwolf',
    role: 'Pack Hunter',
    power: 'Rending Pounce',
    desc: 'Lunges at priority targets with frost-etched fangs.',
    passive: '+8% Move Speed & Crit Chance',
  },
  pet_wisp: {
    name: 'Astral Wisp',
    role: 'Arcane Support',
    power: 'Aegis Pulse',
    desc: 'Restores hero vitality and weaves a protective crystal barrier.',
    passive: '+12% Max HP & Periodic Heal',
  },
  pet_owl: {
    name: 'Nocturne Owl',
    role: 'Tactical Scout',
    power: 'Moonlight Screech',
    desc: 'Unleashes an arcane wave that slows and marks enemies.',
    passive: '+10% Attack Range & Cooldown Haste',
  },
  pet_golem: {
    name: 'Runic Golem',
    role: 'Bastion Guard',
    power: 'Seismic Slam',
    desc: 'Crushes the ground with gilded basalt fists to stun foes.',
    passive: '+16% Armor & Damage Reduction',
  },
  pet_falcon: {
    name: 'Storm Falcon',
    role: 'Aerial Assassin',
    power: 'Tempest Dive',
    desc: 'Dives at blinding speed to strike low-HP targets with lightning.',
    passive: '+12% Attack Speed & Execution',
  },
};

const GEAR_EN: Record<GearSlotId, { name: string; subtitle: string; stat: string }> = {
  weapon: { name: 'Royal Weapon', subtitle: 'Forged Damascus & Silver', stat: 'Base Damage' },
  armor: { name: 'Vanguard Cuirass', subtitle: 'Hardened Plate & Leather', stat: 'Max Health' },
  ring: { name: 'Signet Ring', subtitle: 'Runic Gold Band', stat: 'Attack Speed & Crit' },
  amulet: { name: 'Eclipse Amulet', subtitle: 'Astral Talisman', stat: 'Cooldown & Shield' },
};

const STONE_EN: Record<PowerStoneId, { name: string; element: string; desc: string }> = {
  stone_fire: { name: 'Ruby of Embers', element: 'Fire', desc: 'Attacks ignite foes for searing burn damage over time.' },
  stone_poison: { name: 'Venom Emerald', element: 'Poison', desc: 'Inflicts corrosive toxin that weakens enemy armor.' },
  stone_vamp: { name: 'Blood Garnet', element: 'Vampirism', desc: 'Drains health from every hit to sustain you in combat.' },
  stone_tentacle: { name: 'Abyssal Onyx', element: 'Void', desc: 'Chance to summon dark tendrils that snare and strike foes.' },
  stone_storm: { name: 'Tempest Sapphire', element: 'Lightning', desc: 'Chains crackling lightning bolts to nearby enemies.' },
  stone_crit: { name: 'Solar Topaz', element: 'Precision', desc: 'Greatly boosts critical strike chance and multiplier.' },
};

const QUEST_EN: Record<QuestId, { title: string; desc: string }> = {
  q_kills: { title: 'Relentless Hunter', desc: 'Eliminate monsters, minions, or rival hunters in any arena.' },
  q_territories: { title: 'Realm Conqueror', desc: 'Capture tactical territories and shrines across arenas.' },
  q_bosses: { title: 'Titan Slayer', desc: 'Defeat Minibosses and Apex Biome Bosses.' },
  q_dungeon: { title: 'Abyss Delver', desc: 'Clear Dungeon Floors or Royale Rounds.' },
  q_matches: { title: 'Arena Veteran', desc: 'Complete matches in any 3D mode.' },
  q_siege: { title: 'Cathedral Defender', desc: 'Clear Cathedral Siege waves against Eclipse Bosses.' },
  q_eclipse: { title: 'Blood Moon Bane', desc: 'Slay Bosses empowered during the Blood Moon.' },
};

const RELIC_EN: Record<MatchRelicId, { name: string; slotTag: string; summary: string }> = {
  relic_vamp_blade: { name: 'Crimson Fang', slotTag: 'Offense', summary: '+18% Damage & +10% Lifesteal' },
  relic_ether_clock: { name: 'Chrono Astrolabe', slotTag: 'Haste', summary: '-20% Skill Cooldowns & +25% Resonance' },
  relic_obsidian_cloak: { name: 'Obsidian Mantle', slotTag: 'Defense', summary: '+260 Max HP & +16% Damage Reduction' },
  relic_hunter_scope: { name: 'Silver Lens', slotTag: 'Precision', summary: '+20% Crit Chance & +15% Attack Range' },
  relic_moon_boots: { name: 'Lunar Greaves', slotTag: 'Mobility', summary: '+16% Move Speed & Faster Dash' },
  relic_alch_vial: { name: 'Alchemist Flask', slotTag: 'Sustain', summary: 'Continuous HP Regen & +30% Healing Zones' },
  relic_blood_chalice: { name: 'Blood Chalice', slotTag: 'Burst', summary: '+24% Ultimate Power & Shield on Kill' },
  relic_cathedral_crown: { name: 'Cathedral Crown', slotTag: 'Mythic', summary: '+22% All Damage, +220 HP & Aura Pulse' },
};

const HERO_ROLE_EN: Record<string, string> = {
  'Arcaș Vânător': 'Hunter Marksman',
  'Războinic Berserker': 'Berserker Warrior',
  'Magă Piromantă': 'Pyromancer Mage',
  'Asasină Umbră': 'Shadow Assassin',
  'Gardian Tempest': 'Tempest Guardian',
  'Vrăjitoare Glacială': 'Frost Sorceress',
  'Cavaler Dragon': 'Dragon Knight',
  'Furtună Sălbatică': 'Storm Striker',
  'Alchimistă Venin': 'Venom Alchemist',
  'Paladin Solar': 'Solar Paladin',
  'Necromant Nisip': 'Dune Necromancer',
  'Ronin Fulgere': 'Thunder Ronin',
  'Serafim Solar': 'Solar Seraphim',
  'Secerător Abis': 'Abyss Reaper',
  'Artilerist Magmă': 'Magma Cannoneer',
  'Astronomă Cosmică': 'Cosmic Stargazer',
};

const DIVISION_EN: Record<string, string> = {
  'Ucenic al Nopții': 'Night Apprentice',
  'Vânător de Umbre': 'Shadow Hunter',
  'Inchizitor Regal': 'Royal Inquisitor',
  'Lord al Catedralei': 'Cathedral Lord',
  'Suveran al Eclipsei': 'Eclipse Sovereign',
};

export function localizeMode(lang: LanguageCode | undefined, id: GameModeId, fallbackName: string, fallbackSub: string, fallbackDesc: string) {
  if (lang !== 'en') return { name: fallbackName, subtitle: fallbackSub, desc: fallbackDesc };
  return MODE_EN[id] ?? { name: fallbackName, subtitle: fallbackSub, desc: fallbackDesc };
}

export function localizeArena(lang: LanguageCode | undefined, id: ArenaId, fallbackName: string, fallbackSub: string, fallbackBonus: string) {
  if (lang !== 'en') return { name: fallbackName, subtitle: fallbackSub, bonus: fallbackBonus };
  return ARENA_EN[id] ?? { name: fallbackName, subtitle: fallbackSub, bonus: fallbackBonus };
}

export function localizePet(
  lang: LanguageCode | undefined,
  id: PetId,
  fallback: { name: string; role: string; powerName: string; powerDesc: string; passiveBonusText: string },
) {
  if (lang !== 'en') return fallback;
  const en = PET_EN[id];
  if (!en) return fallback;
  return {
    name: en.name,
    role: en.role,
    powerName: en.power,
    powerDesc: en.desc,
    passiveBonusText: en.passive,
  };
}

export function localizeGear(lang: LanguageCode | undefined, id: GearSlotId, fallbackName: string, fallbackSub: string, fallbackStat: string) {
  if (lang !== 'en') return { name: fallbackName, subtitle: fallbackSub, stat: fallbackStat };
  return GEAR_EN[id] ?? { name: fallbackName, subtitle: fallbackSub, stat: fallbackStat };
}

export function localizeStone(lang: LanguageCode | undefined, id: PowerStoneId, fallbackName: string, fallbackEl: string, fallbackDesc: string) {
  if (lang !== 'en') return { name: fallbackName, element: fallbackEl, desc: fallbackDesc };
  return STONE_EN[id] ?? { name: fallbackName, element: fallbackEl, desc: fallbackDesc };
}

export function localizeQuest(lang: LanguageCode | undefined, id: QuestId, fallbackTitle: string, fallbackDesc: string) {
  if (lang !== 'en') return { title: fallbackTitle, desc: fallbackDesc };
  return QUEST_EN[id] ?? { title: fallbackTitle, desc: fallbackDesc };
}

export function localizeRelic(lang: LanguageCode | undefined, id: MatchRelicId, fallbackName: string, fallbackTag: string, fallbackSum: string) {
  if (lang !== 'en') return { name: fallbackName, slotTag: fallbackTag, summary: fallbackSum };
  return RELIC_EN[id] ?? { name: fallbackName, slotTag: fallbackTag, summary: fallbackSum };
}

export function localizeRole(lang: LanguageCode | undefined, roleRo: string): string {
  if (lang !== 'en') return roleRo;
  return HERO_ROLE_EN[roleRo] ?? roleRo;
}

export function localizeDivision(lang: LanguageCode | undefined, divRo: string): string {
  if (lang !== 'en') return divRo;
  return DIVISION_EN[divRo] ?? divRo;
}

export function localizeLunarPhase(lang: LanguageCode | undefined, phase: LunarPhase): string {
  if (phase === 'dusk') return t(lang, 'hudDusk');
  if (phase === 'full_moon') return t(lang, 'hudFullMoon');
  return t(lang, 'hudBloodMoon');
}

export function localizeRarity(lang: LanguageCode | undefined, rarity: string): string {
  if (lang !== 'en') return rarity;
  if (rarity === 'Comun') return 'Common';
  if (rarity === 'Rar') return 'Rare';
  if (rarity === 'Epic') return 'Epic';
  if (rarity === 'Legendar') return 'Legendary';
  return rarity;
}

export function localizeHeroTag(lang: LanguageCode | undefined, heroId: HeroId, titleRo: string): string {
  if (lang !== 'en') return titleRo;
  const map: Partial<Record<HeroId, string>> = {
    kael: 'Twilight Marksman',
    bram: 'Ironfang Berserker',
    lyra: 'Cinder Enchantress',
    nyx: 'Nightveil Assassin',
    thorne: 'Stormwarden',
    sylva: 'Winter Sovereign',
    drako: 'Ashen Dragonlord',
    zephyr: 'Gale Duelist',
    vespera: 'Venom Countess',
    valen: 'Dawnbreaker Paladin',
    anubis: 'Sands Arbiter',
    kurogane: 'Thunder Ronin',
    aurelia: 'Gilded Seraph',
    mordekai: 'Eclipse Harvester',
    ignis: 'Forge Bombardier',
    celestia: 'Astral Oracle',
  };
  return map[heroId] ?? titleRo;
}
