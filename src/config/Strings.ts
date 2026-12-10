/**
 * Centralized player-facing UI & Canvas localization (Slovak only).
 * Every visible text label across DOM overlays, HUD, callouts, badges, and Shop
 * must come from this module—never hardcode display strings in entities or UI classes.
 */
export const CANVAS_FONT_FAMILY =
  "'Nunito', 'Segoe UI', system-ui, -apple-system, Roboto, sans-serif";

export const Strings = {
  meta: {
    pageTitle: 'Muconasal Run: Dovolenkový beh',
    canvasAriaLabel: 'Herné plátno Muconasal Run',
    muteAriaLabel: 'Prepnúť zvuk',
    pauseAriaLabel: 'Pozastaviť hru',
  },

  rotate: {
    title: 'Otoč telefón',
    body: 'Muconasal Run sa najlepšie hrá na šírku (16:9) pre lepší výhľad na cestu.',
  },

  menu: {
    badge: 'DOVOLENKOVÝ BEH',
    titleMain: 'MUCONASAL',
    titleAccent: 'RUN',
    tagline: 'Prebehni Krétu a Antalyu, vyhni sa peľu a vezmi so sebou Bennyho a Maxa.',
    bestLabel: 'REKORD',
    pointsLabel: 'BODY',
    selectMapCaption: 'VYBER MAPU / LEVEL',
    goalPrefix: (meters: number) => `Cieľ: ${meters} m`,
    lockedHint: 'Prejdi predošlý level',
    endlessTitle: '∞ Nekonečný režim',
    endlessSubtitle: 'Kréta → Antalya dokola',
    playBtn: 'HRAŤ',
    shopBtn: 'OBCHOD A PSÍKY',
    soundOnBtn: '🔊 ZVUK ZAP.',
    soundOffBtn: '🔇 ZVUK VYP.',
    controlsLine1:
      '<strong>Skok / Skrčenie:</strong> Ťukni a podrž vľavo / potiahni nadol (alebo Medzerník / ↓)',
    controlsLine2:
      '<strong>Strek / Potrasenie:</strong> Pravé tlačidlo (alebo E / Shift) • <strong>Kýchanie:</strong> VYDRŽ TO! (alebo F)',
    controlCards: {
      jumpTitle: 'SKOK',
      jumpDesc: 'Ľavá strana / Medzerník',
      duckTitle: 'SKRČENIE',
      duckDesc: 'Potiahni nadol / ↓',
      sprayTitle: 'STREK / POTRAS',
      sprayDesc: 'Tlačidlo vpravo / E',
      qteTitle: 'KÝCHANIE',
      qteDesc: '3× ťukni VYDRŽ TO! / F',
    },
  },

  pause: {
    title: 'Pauza',
    tagline: 'Nadýchni sa!',
    resumeBtn: 'POKRAČOVAŤ',
    menuBtn: 'HLAVNÉ MENU',
  },

  victory: {
    badge: 'MAPA PREJDENÁ!',
    titleCleared: (zoneName: string) => `${zoneName} – prejdené!`,
    subtitleUnlocked: 'Nová dovolenková mapa odomknutá!',
    subtitleClean: 'Čistý dych až do cieľa!',
    distanceLabel: 'VZDIALENOSŤ',
    clearBonusLabel: 'BONUS ZA CIEĽ',
    totalEarnedLabel: 'SPOLU ZÍSKANÉ',
    nextUnlockLabel: 'ĎALŠÍ CIEĽ',
    allCleared: 'Všetky mapy prejdené!',
    nextLevelBtn: (shortName: string) => `ĎALEJ: ${shortName.toUpperCase()}`,
    playEndlessBtn: 'HRAŤ NEKONEČNÝ',
    replayBtn: 'ZNOVA',
    shopBtn: 'OBCHOD A PSÍKY',
    menuBtn: 'MENU',
  },

  gameOver: {
    badge: 'DÝCHAŠ ÚSTAMI!',
    title: 'Došiel vzduch',
    subtitleNewBest: 'Nový osobný rekord!',
    subtitleDefault: 'Tvoj nos to nakoniec vzdal.',
    distanceLabel: 'VZDIALENOSŤ',
    mapLabel: 'MAPA',
    earnedLabel: 'ZÍSKANÉ',
    bestLabel: 'REKORD',
    endlessSuffix: (zoneName: string) => `${zoneName} (Nekonečný)`,
    retryBtn: 'BEŽAŤ ZNOVA',
    shopBtn: 'OBCHOD A PSÍKY',
    menuBtn: 'MENU',
  },

  shop: {
    title: 'Lekáreň, psíky a šatník',
    tagline: 'Adoptuj si Bennyho a Maxa ako imúnnych spoločníkov a vylepši svoju výbavu.',
    pointsLabel: 'BODY',
    dogsHeading: '🐾 Psíky (Imúnni spoločníci – bežia aj obaja naraz!)',
    vehiclesHeading: '🚗 Vozidlá (Psíky vykukujú z auta!)',
    npcsHeading: '🏎️ Špeciálni hostia na trati',
    upgradesHeading: 'Vylepšenia',
    skinsHeading: 'Outfity',
    tabs: {
      dogs: '🐾 Psíky',
      vehicles: '🚗 Vozidlá',
      npcs: '🏎️ Hostia',
      upgrades: '⚡ Výbava',
      skins: '👕 Outfity',
    },
    doneBtn: 'HOTOVO',
    dogActiveBtn: 'BEŽÍ S TEBOU ★ (ŤUKNI PRE ODDYCH)',
    dogBringBtn: 'VEZMI NA BEH',
    dogAdoptBtn: (cost: number) => `ADOPTOVAŤ • ${cost} b.`,
    vehicleEquippedBtn: 'NAŠTARTOVANÉ ★ (ŤUKNI PRE PEŠO)',
    vehicleEquipBtn: 'NASADNÚŤ',
    vehicleBuyBtn: (cost: number) => `KÚPIŤ • ${cost} b.`,
    npcActiveBtn: 'NA TRATI ★ (ŤUKNI PRE VYPNUTIE)',
    npcEnableBtn: 'ZAVOLAŤ NA TRAŤ',
    npcBuyBtn: (cost: number) => `ODOMKNÚŤ • ${cost} b.`,
    upgradeOwnedBtn: 'ODOMKNUTÉ ✓',
    upgradeBuyBtn: (cost: number) => `KÚPIŤ • ${cost} b.`,
    skinEquippedBtn: 'OBLEČENÉ ★',
    skinEquipBtn: 'OBLIECŤ',
    skinUnlockBtn: (cost: number) => `ODOMKNÚŤ • ${cost} b.`,
  },

  touch: {
    qteLabel: 'VYDRŽ TO!',
    sprayTitle: 'STREK',
    shakeTitle: 'POTRAS!',
    emptyTitle: 'PRÁZDNE',
    emptySub: 'NÁJDI SPREJ',
    comboTitle: '2× ŠPRINT!',
  },

  units: {
    meters: (m: number) => `${m} m`,
    pointsDelta: (pts: number) => `+${pts} b.`,
  },

  hud: {
    teaFrozen: (sec: number) => `☕ ČAJ MRAZÍ (${sec} s)`,
    congested: (pct: number) => `UPCHATÝ NOS! ${pct} %`,
    air: (pct: number) => `VZDUCH ${pct} %`,
    reboundDrain: (tol: string) => `SPÄTNÝ ÚBYTOK: ${tol}×`,
    smartSprayTip: 'CHYTRÝ STREK <35 % = BEZ TRESTU',
    bottleShake: 'POTRAS!',
    bottlePuffs: 'STREKY',
    goalProgress: (current: number, target: number) => `CIEĽ ${current} m / ${target} m`,
    buffTissues: (count: number) => `🧻 VRECKOVKY ×${count}`,
    buffDash: (sec: string) => `⚡ ŠPRINT ${sec} s`,
    buffMenthol: (sec: string) => `❄ MENTOL ${sec} s`,
    buffChill: (sec: string) => `🥶 CHLAD ${sec} s`,
    levelBanner: (num: number, name: string, target: number) =>
      `LEVEL ${num}: ${name} (${target} m)`,
    endlessBanner: (name: string) => `NEKONEČNÝ: ${name}`,
    enteringZoneBanner: (name: string) => `VSTUPUJEŠ DO: ${name}`,
  },

  callouts: {
    smartSpray: (airAdded: number) => `CHYTRÝ STREK! +${airAdded} %`,
    panicSpray: (tolAdded: string) => `PANICKÝ STREK! +${tolAdded}× ÚBYTOK`,
    normalSpray: (airAdded: number) => `PŠŠT! +${airAdded} %`,
    shakeProgress: (taps: number, required: number) => `POTRAS! ${taps}/${required}`,
    desperationSputter: (air: number) => `ZVYŠOK! +${air} % VZDUCHU`,
    boneDry: 'ÚPLNE PRÁZDNE! NÁJDI SPREJ',
    sneezeHeldIn: 'KÝCHNUTIE ZADRŽANÉ!',
    doubleNostrilDash: 'DVOJITÝ STREK – ŠPRINT!',
    pollenHit: '-25 % VZDUCHU! PEĽ!',
    mentholImmune: 'MENTOLOVÁ IMUNITA!',
    acChill: 'KLÍMA! -35 % RÝCHLOSŤ',
    tissueBlockedSneeze: 'VRECKOVKA ZACHRÁNILA!',
    sneezeFail: 'HAPČÍ!! OMRAČENÁ!',
    pharmacyClosedHit: 'ZATVORENÉ! -30 % VZDUCHU',
    sorryBabeQuote: '„Prepáč láska!“',
    hazardSmashed: 'ZNIČENÉ!',
    bottleRefill: (maxPuffs: number) => `DOPLNENÉ! ${maxPuffs} STREKOV`,
    muconasalPlus: 'MUCONASAL PLUS! RESET TOLERANCIE',
    hotTea: 'HORÚCI ČAJ! VZDUCH STOJÍ 10 s',
    tissuePack: (count: number) => `VRECKOVKY ×${count}`,
    salineSpray: 'SOĽNÝ ROZTOK... +3 % (PÍSK)',
    goldenTissue: (pts: number) => `+${pts} b.`,
    verstappenBoost: '"Simply lovely!" DRS +25 %',
  },

  entities: {
    boyfriendCatch: 'CHYŤ!',
    boyfriendSorry: 'Prepáč láska!',
    boyfriendPhone: '📱 ...',
    verstappenTag: 'MAX #1',
    verstappenCheer: 'Simply lovely!',
    acBadge: '❄ KLÍMA',
    pharmacyClosed: 'ZATVORENÉ',
    salineLabel: 'Soľ',
  },

  zones: {
    crete: {
      name: 'Kréta',
      shortName: '1. Kréta',
    },
    antalya: {
      name: 'Antalya',
      shortName: '2. Antalya',
    },
  },

  upgrades: {
    cargoPants: {
      name: 'Kapsáče',
      description: 'Unesieš až 2 fľaštičky nosového spreja (max. 12 strekov).',
    },
    doubleNostril: {
      name: 'Dvojitý strek',
      description: 'Dvojitým ťuknutím na Strek minieš 2 streky na 2 s neporaziteľný šprint.',
    },
    mentholNozzle: {
      name: 'Prémiová mentolová tryska',
      description: 'Znižuje nárast tolerancie pri panickom striekaní o 40 %.',
    },
  },

  dogs: {
    benny: {
      name: 'Benny',
      breed: 'Krémový labrador',
      description:
        'Verný krémový labrador s červenou známkou. Beží veselo vedľa teba – 100 % imúnny voči prekážkam!',
    },
    max: {
      name: 'Max',
      breed: 'Čiernobiely španiel',
      description:
        'Energický bodkovaný španiel s vejúcimi uškami. Vedie svorku – 100 % imúnny voči prekážkam!',
    },
  },

  skins: {
    default: {
      name: 'Pohodlná mikina',
      description: 'Obľúbená čierna oversize mikina a dlhé gaštanové vlny.',
    },
    tesco: {
      name: 'Tesco uniforma',
      description: 'Klasické modré Tesco polo s červeným lemom a menovkou rovno zo zmeny.',
    },
  },

  vehicles: {
    kiaSportage: {
      name: 'Zelená Kia Sportage',
      description: 'Štýlové lesno-zelené SUV. Ak máš Bennyho alebo Maxa, veselo vykukujú zo strechy a okna!',
    },
    formula1: {
      name: 'Formula 1 (Red Bull)',
      description: 'Tmavomodrý monopost so žltým nosom a Pirelli gumami. Psíky vykukujú priamo z kokpitu!',
    },
  },

  npcs: {
    verstappen: {
      name: 'Max Verstappen',
      description:
        'Majster sveta F1 sa objavuje na trati v kombinéze Red Bull a daruje ti DRS zrýchlenie +25 % vzduchu!',
    },
  },
} as const;
