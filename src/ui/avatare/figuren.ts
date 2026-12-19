/**
 * Die 24 Avatar-Figuren (SPEC 16.4) als reine Daten: flach, Tinte und Papier auf der
 * Avatar-Farbe, einheitliche Linienstärke. Koordinaten 0–100, der Hintergrundkreis hat r = 50.
 * Gezeichnet wird in der Reihenfolge der Formen.
 */

/** Welche Farbe eine Fläche oder Linie bekommt. „farbe“ ist die gewählte Avatar-Farbe. */
export type Farbrolle = 'tinte' | 'papier' | 'farbe' | 'keine';

type Gemeinsam = {
  fuellung: Farbrolle;
  /** Umriss in Tinte (Standardstärke) oder eigene Farbe/Stärke. */
  strich?: Farbrolle;
  strichstaerke?: number;
  drehung?: { winkel: number; x: number; y: number };
};

export type Form =
  | (Gemeinsam & { form: 'kreis'; cx: number; cy: number; r: number })
  | (Gemeinsam & { form: 'ellipse'; cx: number; cy: number; rx: number; ry: number })
  | (Gemeinsam & { form: 'rechteck'; x: number; y: number; b: number; h: number; rx?: number })
  | (Gemeinsam & { form: 'pfad'; d: string });

export const FIGUR_IDS = [
  'kurzhaar',
  'locken',
  'dutt',
  'brille',
  'bart',
  'muetze',
  'kappe',
  'krone',
  'pirat',
  'koch',
  'zylinder',
  'kopfhoerer',
  'katze',
  'hund',
  'baer',
  'fuchs',
  'hase',
  'eule',
  'frosch',
  'pinguin',
  'maus',
  'panda',
  'roboter',
  'monster',
] as const;
export type FigurId = (typeof FIGUR_IDS)[number];

export type Figur = { id: FigurId; formen: readonly Form[] };

/** Einheitliche Linienstärke aller Figuren. */
export const LINIE = 3.5;

// Bausteine, die mehrere Figuren teilen
const SCHULTERN: Form = {
  form: 'pfad',
  d: 'M14 100 C16 80 30 72 50 72 C70 72 84 80 86 100 Z',
  fuellung: 'tinte',
};
const KOPF: Form = { form: 'kreis', cx: 50, cy: 47, r: 22, fuellung: 'papier', strich: 'tinte' };
const AUGEN: Form[] = [
  { form: 'kreis', cx: 42, cy: 48, r: 2.8, fuellung: 'tinte' },
  { form: 'kreis', cx: 58, cy: 48, r: 2.8, fuellung: 'tinte' },
];
const LAECHELN: Form = {
  form: 'pfad',
  d: 'M43 56 Q50 62 57 56',
  fuellung: 'keine',
  strich: 'tinte',
};
const KURZHAAR: Form = {
  form: 'pfad',
  d: 'M27.5 46 C26 30 37 22.5 51 23 C64 23.5 74 31 72.5 46 C67 38 60 35 50 35 C41 35 33 39 27.5 46 Z',
  fuellung: 'tinte',
};
const MENSCH = [SCHULTERN, KOPF];
const GESICHT = [...AUGEN, LAECHELN];

/** Tierkopf, etwas größer und ohne Schultern. */
const TIERKOPF: Form = {
  form: 'kreis',
  cx: 50,
  cy: 54,
  r: 25,
  fuellung: 'papier',
  strich: 'tinte',
};
const TIERAUGEN: Form[] = [
  { form: 'kreis', cx: 41, cy: 51, r: 2.8, fuellung: 'tinte' },
  { form: 'kreis', cx: 59, cy: 51, r: 2.8, fuellung: 'tinte' },
];
const SCHNURRHAARE: Form = {
  form: 'pfad',
  d: 'M24 58 L38 59 M25 65 L38 62 M76 58 L62 59 M75 65 L62 62',
  fuellung: 'keine',
  strich: 'tinte',
  strichstaerke: 2.5,
};

export const FIGUREN: readonly Figur[] = [
  { id: 'kurzhaar', formen: [...MENSCH, KURZHAAR, ...GESICHT] },
  {
    id: 'locken',
    formen: [
      ...MENSCH,
      { form: 'kreis', cx: 31, cy: 39, r: 8, fuellung: 'tinte' },
      { form: 'kreis', cx: 38, cy: 29, r: 9, fuellung: 'tinte' },
      { form: 'kreis', cx: 50, cy: 25, r: 9.5, fuellung: 'tinte' },
      { form: 'kreis', cx: 62, cy: 29, r: 9, fuellung: 'tinte' },
      { form: 'kreis', cx: 69, cy: 39, r: 8, fuellung: 'tinte' },
      ...GESICHT,
    ],
  },
  {
    id: 'dutt',
    formen: [
      SCHULTERN,
      { form: 'kreis', cx: 50, cy: 20, r: 9, fuellung: 'tinte' },
      KOPF,
      {
        form: 'pfad',
        d: 'M27.5 46 C26 31 37 24 50 24 C63 24 74 31 72.5 46 C68 37 60 33 50 33 C40 33 32 37 27.5 46 Z',
        fuellung: 'tinte',
      },
      ...GESICHT,
    ],
  },
  {
    id: 'brille',
    formen: [
      ...MENSCH,
      KURZHAAR,
      { form: 'kreis', cx: 41.5, cy: 48, r: 6.5, fuellung: 'papier', strich: 'tinte' },
      { form: 'kreis', cx: 58.5, cy: 48, r: 6.5, fuellung: 'papier', strich: 'tinte' },
      { form: 'pfad', d: 'M48 47.5 L52 47.5', fuellung: 'keine', strich: 'tinte' },
      { form: 'kreis', cx: 41.5, cy: 48, r: 2.2, fuellung: 'tinte' },
      { form: 'kreis', cx: 58.5, cy: 48, r: 2.2, fuellung: 'tinte' },
      { form: 'pfad', d: 'M44 58 Q50 62 56 58', fuellung: 'keine', strich: 'tinte' },
    ],
  },
  {
    id: 'bart',
    formen: [
      ...MENSCH,
      ...AUGEN,
      {
        form: 'pfad',
        d: 'M28.5 50 C29 64 38 70.5 50 70.5 C62 70.5 71 64 71.5 50 C66 56 60 57.5 50 57.5 C40 57.5 34 56 28.5 50 Z',
        fuellung: 'tinte',
      },
      {
        form: 'pfad',
        d: 'M44 62 Q50 65.5 56 62',
        fuellung: 'keine',
        strich: 'papier',
        strichstaerke: 3,
      },
    ],
  },
  {
    id: 'muetze',
    formen: [
      ...MENSCH,
      {
        form: 'pfad',
        d: 'M27 43 C27 26 38 18 50 18 C62 18 73 26 73 43 Z',
        fuellung: 'tinte',
      },
      {
        form: 'rechteck',
        x: 25.5,
        y: 36.5,
        b: 49,
        h: 9,
        rx: 4.5,
        fuellung: 'papier',
        strich: 'tinte',
      },
      { form: 'kreis', cx: 50, cy: 15, r: 6, fuellung: 'papier', strich: 'tinte' },
      ...GESICHT,
    ],
  },
  {
    id: 'kappe',
    formen: [
      ...MENSCH,
      {
        form: 'pfad',
        d: 'M28.5 42 C28.5 27 39 21 50.5 21 C62 21 71.5 28 71.5 42 Z',
        fuellung: 'tinte',
      },
      { form: 'pfad', d: 'M48 38.5 L83 38.5 Q87 43 82 44.5 L48 44.5 Z', fuellung: 'tinte' },
      ...GESICHT,
    ],
  },
  {
    id: 'krone',
    formen: [
      ...MENSCH,
      {
        form: 'pfad',
        d: 'M31 36 L31 16 L40.5 25 L50 12 L59.5 25 L69 16 L69 36 Z',
        fuellung: 'papier',
        strich: 'tinte',
      },
      {
        form: 'kreis',
        cx: 50,
        cy: 29,
        r: 2.8,
        fuellung: 'farbe',
        strich: 'tinte',
        strichstaerke: 2,
      },
      ...GESICHT,
    ],
  },
  {
    id: 'pirat',
    formen: [
      ...MENSCH,
      {
        form: 'pfad',
        d: 'M27.5 41 C27.5 27 38 20.5 50 20.5 C62 20.5 72.5 27 72.5 41 Z',
        fuellung: 'tinte',
      },
      { form: 'pfad', d: 'M70 35 L85 28 L83 41 Z', fuellung: 'tinte' },
      { form: 'pfad', d: 'M28 41 L72 51', fuellung: 'keine', strich: 'tinte', strichstaerke: 2.5 },
      { form: 'kreis', cx: 42, cy: 48, r: 2.8, fuellung: 'tinte' },
      { form: 'kreis', cx: 58.5, cy: 48.5, r: 5.5, fuellung: 'tinte' },
      LAECHELN,
    ],
  },
  {
    id: 'koch',
    formen: [
      ...MENSCH,
      { form: 'kreis', cx: 37, cy: 18, r: 10, fuellung: 'papier', strich: 'tinte' },
      { form: 'kreis', cx: 63, cy: 18, r: 10, fuellung: 'papier', strich: 'tinte' },
      { form: 'kreis', cx: 50, cy: 13, r: 11, fuellung: 'papier', strich: 'tinte' },
      {
        form: 'rechteck',
        x: 33,
        y: 19,
        b: 34,
        h: 13,
        rx: 2,
        fuellung: 'papier',
        strich: 'tinte',
      },
      ...GESICHT,
    ],
  },
  {
    id: 'zylinder',
    formen: [
      ...MENSCH,
      { form: 'rechteck', x: 35, y: 4, b: 30, h: 28, rx: 2, fuellung: 'tinte' },
      { form: 'rechteck', x: 35, y: 22, b: 30, h: 5, fuellung: 'farbe' },
      { form: 'rechteck', x: 25, y: 29, b: 50, h: 6, rx: 3, fuellung: 'tinte' },
      ...GESICHT,
    ],
  },
  {
    id: 'kopfhoerer',
    formen: [
      ...MENSCH,
      KURZHAAR,
      {
        form: 'pfad',
        d: 'M25.5 47 C25.5 17 74.5 17 74.5 47',
        fuellung: 'keine',
        strich: 'tinte',
        strichstaerke: 5,
      },
      { form: 'rechteck', x: 20, y: 40, b: 10, h: 17, rx: 4.5, fuellung: 'tinte' },
      { form: 'rechteck', x: 70, y: 40, b: 10, h: 17, rx: 4.5, fuellung: 'tinte' },
      ...GESICHT,
    ],
  },
  {
    id: 'katze',
    formen: [
      { form: 'pfad', d: 'M28 44 L30 17 L48 33 Z', fuellung: 'papier', strich: 'tinte' },
      { form: 'pfad', d: 'M72 44 L70 17 L52 33 Z', fuellung: 'papier', strich: 'tinte' },
      { form: 'pfad', d: 'M33 33 L34 24 L40 30 Z M67 33 L66 24 L60 30 Z', fuellung: 'tinte' },
      TIERKOPF,
      ...TIERAUGEN,
      { form: 'pfad', d: 'M46.5 57 L53.5 57 L50 61 Z', fuellung: 'tinte' },
      {
        form: 'pfad',
        d: 'M50 61 Q47 65.5 43 63.5 M50 61 Q53 65.5 57 63.5',
        fuellung: 'keine',
        strich: 'tinte',
        strichstaerke: 2.5,
      },
      SCHNURRHAARE,
    ],
  },
  {
    id: 'hund',
    formen: [
      TIERKOPF,
      {
        form: 'pfad',
        d: 'M31 32 C19 34 17 57 23 66 C30 69 35 53 35 39 Z',
        fuellung: 'tinte',
      },
      {
        form: 'pfad',
        d: 'M69 32 C81 34 83 57 77 66 C70 69 65 53 65 39 Z',
        fuellung: 'tinte',
      },
      ...TIERAUGEN,
      { form: 'ellipse', cx: 50, cy: 63, rx: 10, ry: 8, fuellung: 'papier', strich: 'tinte' },
      { form: 'ellipse', cx: 50, cy: 59.5, rx: 4.5, ry: 3.2, fuellung: 'tinte' },
      {
        form: 'pfad',
        d: 'M50 62.5 L50 67',
        fuellung: 'keine',
        strich: 'tinte',
        strichstaerke: 2.5,
      },
    ],
  },
  {
    id: 'baer',
    formen: [
      { form: 'kreis', cx: 30, cy: 33, r: 9, fuellung: 'papier', strich: 'tinte' },
      { form: 'kreis', cx: 70, cy: 33, r: 9, fuellung: 'papier', strich: 'tinte' },
      { form: 'kreis', cx: 30, cy: 33, r: 4, fuellung: 'tinte' },
      { form: 'kreis', cx: 70, cy: 33, r: 4, fuellung: 'tinte' },
      TIERKOPF,
      ...TIERAUGEN,
      { form: 'ellipse', cx: 50, cy: 63, rx: 11, ry: 8.5, fuellung: 'papier', strich: 'tinte' },
      { form: 'ellipse', cx: 50, cy: 60, rx: 5, ry: 3.5, fuellung: 'tinte' },
      {
        form: 'pfad',
        d: 'M50 63.5 L50 66 M45.5 66.5 Q50 70 54.5 66.5',
        fuellung: 'keine',
        strich: 'tinte',
        strichstaerke: 2.5,
      },
    ],
  },
  {
    id: 'fuchs',
    formen: [
      { form: 'pfad', d: 'M27 42 L29 13 L47 30 Z', fuellung: 'tinte' },
      { form: 'pfad', d: 'M73 42 L71 13 L53 30 Z', fuellung: 'tinte' },
      {
        form: 'pfad',
        d: 'M25 40 C25 31 36 27 50 27 C64 27 75 31 75 40 C75 52 62 66 50 76 C38 66 25 52 25 40 Z',
        fuellung: 'papier',
        strich: 'tinte',
      },
      { form: 'kreis', cx: 40, cy: 45, r: 2.8, fuellung: 'tinte' },
      { form: 'kreis', cx: 60, cy: 45, r: 2.8, fuellung: 'tinte' },
      {
        form: 'pfad',
        d: 'M25.5 41 C33 47 41 54 50 54 C59 54 67 47 74.5 41',
        fuellung: 'keine',
        strich: 'tinte',
        strichstaerke: 2.5,
      },
      { form: 'kreis', cx: 50, cy: 70, r: 3.5, fuellung: 'tinte' },
    ],
  },
  {
    id: 'hase',
    formen: [
      { form: 'ellipse', cx: 40, cy: 22, rx: 7, ry: 18, fuellung: 'papier', strich: 'tinte' },
      { form: 'ellipse', cx: 60, cy: 22, rx: 7, ry: 18, fuellung: 'papier', strich: 'tinte' },
      { form: 'ellipse', cx: 40, cy: 23, rx: 2.8, ry: 11, fuellung: 'tinte' },
      { form: 'ellipse', cx: 60, cy: 23, rx: 2.8, ry: 11, fuellung: 'tinte' },
      { ...TIERKOPF, cy: 58, r: 23 },
      { form: 'kreis', cx: 42, cy: 55, r: 2.8, fuellung: 'tinte' },
      { form: 'kreis', cx: 58, cy: 55, r: 2.8, fuellung: 'tinte' },
      { form: 'ellipse', cx: 50, cy: 62, rx: 3.5, ry: 2.6, fuellung: 'tinte' },
      {
        form: 'rechteck',
        x: 46.5,
        y: 65,
        b: 7,
        h: 7,
        rx: 1,
        fuellung: 'papier',
        strich: 'tinte',
        strichstaerke: 2.5,
      },
    ],
  },
  {
    id: 'eule',
    formen: [
      {
        form: 'pfad',
        d: 'M27 27 L36 36 C42 33 58 33 64 36 L73 27 L73 62 C73 76 62 84 50 84 C38 84 27 76 27 62 Z',
        fuellung: 'papier',
        strich: 'tinte',
      },
      { form: 'kreis', cx: 40, cy: 50, r: 9, fuellung: 'papier', strich: 'tinte' },
      { form: 'kreis', cx: 60, cy: 50, r: 9, fuellung: 'papier', strich: 'tinte' },
      { form: 'kreis', cx: 40, cy: 50, r: 3.8, fuellung: 'tinte' },
      { form: 'kreis', cx: 60, cy: 50, r: 3.8, fuellung: 'tinte' },
      { form: 'pfad', d: 'M46.5 59 L53.5 59 L50 66 Z', fuellung: 'tinte' },
      {
        form: 'pfad',
        d: 'M42 72 L45 75 L48 72 M52 72 L55 75 L58 72',
        fuellung: 'keine',
        strich: 'tinte',
        strichstaerke: 2.5,
      },
    ],
  },
  {
    id: 'frosch',
    formen: [
      { form: 'ellipse', cx: 50, cy: 60, rx: 29, ry: 21, fuellung: 'papier', strich: 'tinte' },
      { form: 'kreis', cx: 35, cy: 40, r: 10, fuellung: 'papier', strich: 'tinte' },
      { form: 'kreis', cx: 65, cy: 40, r: 10, fuellung: 'papier', strich: 'tinte' },
      { form: 'kreis', cx: 35, cy: 40, r: 4, fuellung: 'tinte' },
      { form: 'kreis', cx: 65, cy: 40, r: 4, fuellung: 'tinte' },
      { form: 'pfad', d: 'M33 63 Q50 75 67 63', fuellung: 'keine', strich: 'tinte' },
      { form: 'kreis', cx: 45, cy: 55, r: 1.6, fuellung: 'tinte' },
      { form: 'kreis', cx: 55, cy: 55, r: 1.6, fuellung: 'tinte' },
    ],
  },
  {
    id: 'pinguin',
    formen: [
      { ...SCHULTERN, d: 'M17 100 C17 78 31 66 50 66 C69 66 83 78 83 100 Z' },
      { form: 'ellipse', cx: 50, cy: 94, rx: 17, ry: 20, fuellung: 'papier' },
      { form: 'kreis', cx: 50, cy: 42, r: 23, fuellung: 'tinte' },
      {
        form: 'pfad',
        d: 'M50 38 C46 30 34 32 34 44 C34 55 42 61 50 61 C58 61 66 55 66 44 C66 32 54 30 50 38 Z',
        fuellung: 'papier',
      },
      { form: 'kreis', cx: 43.5, cy: 44, r: 2.8, fuellung: 'tinte' },
      { form: 'kreis', cx: 56.5, cy: 44, r: 2.8, fuellung: 'tinte' },
      { form: 'pfad', d: 'M44.5 50 L55.5 50 L50 57.5 Z', fuellung: 'farbe', strich: 'tinte' },
    ],
  },
  {
    id: 'maus',
    formen: [
      { form: 'kreis', cx: 28, cy: 33, r: 13, fuellung: 'papier', strich: 'tinte' },
      { form: 'kreis', cx: 72, cy: 33, r: 13, fuellung: 'papier', strich: 'tinte' },
      { form: 'kreis', cx: 28, cy: 33, r: 6.5, fuellung: 'tinte' },
      { form: 'kreis', cx: 72, cy: 33, r: 6.5, fuellung: 'tinte' },
      { ...TIERKOPF, cy: 57, r: 22 },
      { form: 'kreis', cx: 42, cy: 54, r: 2.8, fuellung: 'tinte' },
      { form: 'kreis', cx: 58, cy: 54, r: 2.8, fuellung: 'tinte' },
      { form: 'kreis', cx: 50, cy: 62, r: 3.2, fuellung: 'tinte' },
      { ...SCHNURRHAARE, d: 'M26 61 L40 62 M27 68 L40 65 M74 61 L60 62 M73 68 L60 65' },
    ],
  },
  {
    id: 'panda',
    formen: [
      { form: 'kreis', cx: 30, cy: 32, r: 9, fuellung: 'tinte' },
      { form: 'kreis', cx: 70, cy: 32, r: 9, fuellung: 'tinte' },
      TIERKOPF,
      {
        form: 'ellipse',
        cx: 40,
        cy: 52,
        rx: 6,
        ry: 8.5,
        fuellung: 'tinte',
        drehung: { winkel: 30, x: 40, y: 52 },
      },
      {
        form: 'ellipse',
        cx: 60,
        cy: 52,
        rx: 6,
        ry: 8.5,
        fuellung: 'tinte',
        drehung: { winkel: -30, x: 60, y: 52 },
      },
      { form: 'kreis', cx: 41, cy: 51, r: 2.2, fuellung: 'papier' },
      { form: 'kreis', cx: 59, cy: 51, r: 2.2, fuellung: 'papier' },
      { form: 'ellipse', cx: 50, cy: 62, rx: 4, ry: 2.8, fuellung: 'tinte' },
      {
        form: 'pfad',
        d: 'M45.5 67 Q50 70.5 54.5 67',
        fuellung: 'keine',
        strich: 'tinte',
        strichstaerke: 2.5,
      },
    ],
  },
  {
    id: 'roboter',
    formen: [
      { form: 'pfad', d: 'M50 15 L50 26', fuellung: 'keine', strich: 'tinte' },
      { form: 'kreis', cx: 50, cy: 13, r: 4.5, fuellung: 'farbe', strich: 'tinte' },
      { form: 'rechteck', x: 20, y: 40, b: 8, h: 14, rx: 2, fuellung: 'tinte' },
      { form: 'rechteck', x: 72, y: 40, b: 8, h: 14, rx: 2, fuellung: 'tinte' },
      {
        form: 'rechteck',
        x: 27,
        y: 26,
        b: 46,
        h: 42,
        rx: 9,
        fuellung: 'papier',
        strich: 'tinte',
      },
      { form: 'rechteck', x: 35, y: 39, b: 10, h: 10, rx: 2.5, fuellung: 'tinte' },
      { form: 'rechteck', x: 55, y: 39, b: 10, h: 10, rx: 2.5, fuellung: 'tinte' },
      {
        form: 'rechteck',
        x: 37,
        y: 55,
        b: 26,
        h: 6,
        rx: 2,
        fuellung: 'papier',
        strich: 'tinte',
        strichstaerke: 2.5,
      },
      {
        form: 'pfad',
        d: 'M43.5 55 L43.5 61 M50 55 L50 61 M56.5 55 L56.5 61',
        fuellung: 'keine',
        strich: 'tinte',
        strichstaerke: 2,
      },
    ],
  },
  {
    id: 'monster',
    formen: [
      { form: 'pfad', d: 'M33 36 L27 15 L44 28 Z', fuellung: 'tinte' },
      { form: 'pfad', d: 'M67 36 L73 15 L56 28 Z', fuellung: 'tinte' },
      {
        form: 'pfad',
        d: 'M25 76 C21 48 30 26 50 26 C70 26 79 48 75 76 Q69 71 63 76 Q56.5 71 50 76 Q43.5 71 37 76 Q31 71 25 76 Z',
        fuellung: 'papier',
        strich: 'tinte',
      },
      { form: 'kreis', cx: 50, cy: 46, r: 10.5, fuellung: 'papier', strich: 'tinte' },
      { form: 'kreis', cx: 50, cy: 47, r: 4.5, fuellung: 'tinte' },
      {
        form: 'pfad',
        d: 'M38 61 Q50 69 62 61 Z',
        fuellung: 'tinte',
        strich: 'tinte',
        strichstaerke: 2.5,
      },
      {
        form: 'pfad',
        d: 'M44 62.5 L46 66 L48 63.5 Z M52 63.5 L54 66 L56 62.5 Z',
        fuellung: 'papier',
      },
    ],
  },
];
