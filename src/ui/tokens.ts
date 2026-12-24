/**
 * Design-Tokens (SPEC 16). Reines TypeScript ohne React-Native-Imports,
 * damit auch Node-Skripte (z. B. die Kontrast-Prüfung) sie lesen können.
 */
import type { Saeule } from '../engine/saeulen';

export type Modus = 'hell' | 'dunkel';

export type Farben = {
  hintergrund: string;
  flaeche: string;
  text: string;
  textGedaempft: string;
  linien: string;
  akzent: string;
  chips: string;
  richtig: string;
  falsch: string;
  saeule: Record<Saeule, string>;
};

/** SPEC 16.2. „dunkel“ ist das Schema „Abend“. */
export const farben: Record<Modus, Farben> = {
  hell: {
    hintergrund: '#F5F0E6',
    flaeche: '#FFFDF8',
    text: '#1B1A1F',
    textGedaempft: '#6B6670',
    linien: '#E3DCCD',
    akzent: '#E5533C',
    chips: '#E3B23C',
    richtig: '#2F9E5B',
    falsch: '#D64545',
    saeule: {
      wissen: '#2E6BD9',
      bluff: '#7B4CC7',
      soziales: '#E0607E',
      skill: '#1D9A6C',
    },
  },
  dunkel: {
    hintergrund: '#141318',
    flaeche: '#1F1D24',
    text: '#F5F0E6',
    textGedaempft: '#A39FAA',
    linien: '#2E2B34',
    akzent: '#E5533C',
    chips: '#E3B23C',
    richtig: '#3DB36C',
    falsch: '#E06060',
    saeule: {
      wissen: '#4A82E6',
      bluff: '#9268D6',
      soziales: '#E8798F',
      skill: '#2DB383',
    },
  },
};

/** Schrift auf dem Haupt-Knopf (Signalrot). In beiden Modi gleich. */
export const textAufAkzent = farben.hell.flaeche;

/** Eine kräftige Farbfläche mit ihrer dunkleren Unterkante (DECISIONS.md „Neues Design“). */
export type Flaechenfarbe = { basis: string; kante: string };

/**
 * Farbflächen der Säulen: Kopfband im Spiel, Säulenkarten, Schrittnummern. In beiden Modi gleich,
 * weiße Schrift erfüllt darauf WCAG AA (4,5 : 1). Soziales und Skill sind dafür etwas dunkler
 * als die Säulenfarbe aus SPEC 16.2, die weiter für Symbole und Rahmen gilt.
 */
export const saeulenFlaeche: Record<Saeule, Flaechenfarbe> = {
  wissen: { basis: '#2E6BD9', kante: '#1F4FA8' },
  bluff: { basis: '#7B4CC7', kante: '#5A3499' },
  soziales: { basis: '#C43E60', kante: '#9A2C49' },
  skill: { basis: '#147F58', kante: '#0D5C3F' },
};
/** Signalrot als Fläche: Startbildschirm, Finale, Haupt-Knopf. Schrift darauf nur groß (3 : 1). */
export const akzentFlaeche: Flaechenfarbe = { basis: farben.hell.akzent, kante: '#B93A26' };
/** Dunkle Fläche ohne Säule: Zwischenstand, Stechen, Endstand, Auslosung. */
export const neutralFlaeche: Flaechenfarbe = { basis: '#2B2831', kante: '#1B1A1F' };
/** Chip-Gold als Fläche: Sieger-Zeile, „So gibt’s Chips“. Schrift darauf ist Tinte. */
export const goldFlaeche: Flaechenfarbe = { basis: farben.hell.chips, kante: '#B98A1E' };
/** Schrift und Symbole auf Farbflächen. */
export const textAufFlaeche = farben.hell.flaeche;
/** Tinte auf Chip-Gold, in beiden Modi. */
export const textAufGold = farben.hell.text;

/** Pillen für gewonnene und verlorene Chips: weiße Schrift erfüllt darauf WCAG AA, in beiden Modi. */
export const plusFlaeche = '#1B8046';
export const minusFlaeche = '#C63838';

/** Harte Schattenkante unter Karten und Kacheln und der Ring um Avatare. */
export const harteKante: Record<Modus, string> = { hell: '#1B1A1F', dunkel: '#0A090C' };
/** Kräftiger Rand um wichtige Flächen (Fragekarte, Zweit-Knopf). */
export const kraeftigerRand: Record<Modus, string> = { hell: '#1B1A1F', dunkel: '#757080' };
/** Getönte Fläche einer gewählten Kachel. */
export const gewaehltFlaeche: Record<Modus, string> = { hell: '#FDE6E0', dunkel: '#3A1F1B' };

/**
 * Farben des Logo-Chips: rot-schwarz auf Wunsch des Nutzers (DECISIONS.md).
 * Sie stammen aus der Palette in 16.2 und sind in beiden Modi gleich.
 * Chip-Beträge im Spiel bleiben Chip-Gold (`farben.*.chips`).
 */
export const markenChip = {
  rot: farben.hell.akzent,
  schwarz: farben.hell.text,
  weiss: farben.hell.flaeche,
} as const;

/**
 * Spieltisch des Chipturms: grüner Filz mit Holzrand, in beiden Modi gleich
 * (DECISIONS.md „Chipturm sieht aus wie ein Spieltisch“). Schrift darauf ist hell.
 */
export const spieltisch = {
  filz: '#1E5A44',
  linie: '#2C6E55',
  holz: '#A06A3E',
  schrift: '#FFFDF8',
} as const;

/** Abstände im 4/8-Raster (SPEC 16.6). */
export const abstand = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
  xxl: 48,
} as const;

/** Eckenradien. Karten sehen aus wie echte Spielkarten (SPEC 16.1). */
export const radius = {
  klein: 8,
  karte: 16,
  /** Kacheln und Zeilen im neuen Design. */
  kachel: 18,
  /** Haupt-Knopf und große Karten. */
  gross: 22,
} as const;

/** Höhe der Unterkante, die Flächen „drückbar“ wirken lässt. */
export const kante = { knopf: 6, kachel: 4 } as const;

/** Leichter Kartenschatten (SPEC 16.1). Im dunklen Schema trägt die Linie die Kante. */
export const schatten = {
  karte: {
    shadowColor: '#1B1A1F',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
} as const;

/** Mindestgröße jeder Tippfläche in pt (SPEC 16.6). */
export const TIPPFLAECHE_MIN = 48;

/**
 * Schriftfamilien (SPEC 16.3). Die Namen sind die Schlüssel, unter denen
 * app/_layout.tsx die Schriften mit useFonts lädt.
 */
export const schriftfamilie = {
  titelExtra: 'BricolageGrotesque_800ExtraBold',
  titel: 'BricolageGrotesque_700Bold',
  text: 'AtkinsonHyperlegible_400Regular',
  textFett: 'AtkinsonHyperlegible_700Bold',
} as const;

/** Schriftgrößen in pt. Fließtext mind. 17, nie unter 15, Prinzip-Satz 24–28 (SPEC 16.3). */
export const schriftgroesse = {
  minimum: 15,
  text: 17,
  ueberschrift: 22,
  prinzip: 26,
  titel: 34,
  logo: 44,
  /** Knopfbeschriftung: groß und fett genug, um als „großer Text“ nach WCAG zu gelten. */
  knopf: 20,
  /** Große Zahlen, z. B. in der Zahleneingabe und im Timer. */
  zahl: 40,
} as const;

/** Zeilenhöhe als Faktor der Schriftgröße. */
export const zeilenhoehe = {
  titel: 1.1,
  text: 1.4,
} as const;

/**
 * Gleich breite Ziffern für Chips, Timer und Ergebnisse (SPEC 16.3).
 * Beide Schriften enthalten das OpenType-Feature „tnum“, ihre Standardziffern sind aber proportional.
 */
export const ziffernTabellarisch = { fontVariant: ['tabular-nums'] } as const;

/** Animationsdauern in ms (SPEC 16.5). */
export const bewegung = {
  kurz: 150,
  normal: 200,
  lang: 250,
  /** „Und …“ vor jeder Auflösung (DECISIONS.md „Kürzere Spannungspause vor der Auflösung“). */
  spannungspause: 800,
  /** Spannungspause mit hörbarem Trommelwirbel vor dem Zwischenstand (Länge von trommel.wav bis zum Schlussschlag). */
  trommelwirbel: 2000,
  /** Abstand zwischen zwei ausgeteilten Karten. */
  austeilen: 120,
  /** So lange hält man auf dem Weitergabe-Screen gedrückt, bis aufgedeckt wird. */
  aufdeckenHalten: 600,
  /** Banner für bekannte Spiele (SPEC 10.2). */
  bannerBekannt: 4000,
  /** Banner, solange jemand das Spiel erst zwei- oder dreimal gespielt hat (Lars 24.12.2026). */
  bannerNeuling: 7000,
} as const;

/**
 * Das Intro läuft auf Wunsch des Nutzers etwa 30 % langsamer als die übrigen Animationen
 * (DECISIONS.md). Alle Zeiten des Intros werden mit diesem Faktor gestreckt.
 */
export const INTRO_TEMPO = 1.3;

/** Streckt eine Dauer in ms auf das Tempo des Intros. */
export function introZeit(ms: number): number {
  return Math.round(ms * INTRO_TEMPO);
}

/** Dieselbe Feder, nur langsamer: Die Schwingdauer wächst mit 1/√Steifigkeit. */
export function introFeder<F extends { stiffness: number }>(f: F): F {
  return { ...f, stiffness: f.stiffness / (INTRO_TEMPO * INTRO_TEMPO) };
}

/** Leichter Federeffekt für Chips (SPEC 16.5). */
export const feder = {
  damping: 14,
  stiffness: 180,
  mass: 1,
} as const;

/** Sanftere Feder für Karten: kaum Überschwingen. */
export const federSanft = {
  damping: 22,
  stiffness: 170,
  mass: 1,
} as const;
