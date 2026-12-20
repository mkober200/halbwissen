/**
 * Zeichnet die Spielerfigur aus dem Baukasten als SVG (DECISIONS.md „Menschliche Figuren zum
 * Selbstbauen“). Reines TypeScript. Eigener Stil: Tinten-Umriss, flache Farben mit einer
 * Schattenseite, keine Verläufe. Koordinaten 0–200, Kreis um (100, 112) mit r = 90.
 */
import type { AvatarWahl, Stimmung } from '../../engine/avatar';
import { markenChip } from '../tokens';

const T = markenChip.schwarz;
const W = markenChip.weiss;
/** Einheitliche Umrissstärke. */
export const UMRISS = 6;

type Paar = readonly [basis: string, schatten: string];

/** Feste Farben der Figur. Sie gehören zur Figur und gelten in beiden Modi. */
export const HAUT: readonly Paar[] = [
  ['#FFE1C6', '#F2C4A0'],
  ['#F7CDA4', '#E3AE80'],
  ['#E5AE7C', '#CB9160'],
  ['#C98A58', '#AC6F40'],
  ['#9C6441', '#7F4D2E'],
  ['#6E452B', '#56331E'],
];
export const HAAR: readonly Paar[] = [
  ['#2F2D36', '#1B1A1F'],
  ['#5E3D26', '#452B19'],
  ['#96622F', '#774A1F'],
  ['#EFCB62', '#D3A93C'],
  ['#DD6A2E', '#B94F1C'],
  ['#C2BFC9', '#A19DAA'],
  ['#EE74A8', '#CC548A'],
  ['#4F86E8', '#3366C4'],
];
export const AUGENFARBE: readonly string[] = ['#7A4B26', '#3F7FD9', '#3E9B62', '#7D8796'];
export const OBERTEILFARBE: readonly Paar[] = [
  ['#E5533C', '#B93A26'],
  ['#2E6BD9', '#1F4FA8'],
  ['#1D9A6C', '#12704D'],
  ['#7B4CC7', '#5A3499'],
  ['#E3B23C', '#B98A1E'],
  ['#E0607E', '#B8405E'],
  ['#34323C', '#1B1A1F'],
  ['#FFFDF8', '#DDD6C8'],
];

/** Abgerundetes Rechteck bis Ellipse: c = 0,5523 ergibt eine Ellipse, mehr wird eckiger. */
const rund = (cx: number, cy: number, rx: number, ry: number, c = 0.74) =>
  `M${cx - rx} ${cy}C${cx - rx} ${cy - ry * c} ${cx - rx * c} ${cy - ry} ${cx} ${cy - ry}` +
  `C${cx + rx * c} ${cy - ry} ${cx + rx} ${cy - ry * c} ${cx + rx} ${cy}` +
  `C${cx + rx} ${cy + ry * c} ${cx + rx * c} ${cy + ry} ${cx} ${cy + ry}` +
  `C${cx - rx * c} ${cy + ry} ${cx - rx} ${cy + ry * c} ${cx - rx} ${cy}Z`;
const ellipse = (cx: number, cy: number, rx: number, ry: number) => rund(cx, cy, rx, ry, 0.5523);

type FlaechenOptionen = { umriss?: number; dx?: number; dy?: number };

/** Zeichenhilfe mit eindeutigen IDs für Ausschnitte (mehrere Avatare auf einem Bildschirm). */
class Zeichner {
  private zaehler = 0;
  constructor(private readonly praefix: string) {}

  id(): string {
    this.zaehler += 1;
    return `${this.praefix}${this.zaehler}`;
  }

  strich(d: string, breite = UMRISS, farbe: string = T): string {
    return `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${breite}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  fuellung(d: string, farbe: string): string {
    return `<path d="${d}" fill="${farbe}"/>`;
  }

  /** Fläche mit Schattenseite unten rechts und Tinten-Umriss. */
  flaeche(d: string, basis: string, schatten: string | null, o: FlaechenOptionen = {}): string {
    const umriss = o.umriss ?? UMRISS;
    let svg: string;
    if (schatten) {
      const id = this.id();
      svg =
        `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${schatten}"/>` +
        `<g clip-path="url(#${id})"><path d="${d}" fill="${basis}" transform="translate(${o.dx ?? -7} ${o.dy ?? -6})"/></g>`;
    } else {
      svg = this.fuellung(d, basis);
    }
    return umriss > 0 ? svg + this.strich(d, umriss) : svg;
  }

  /** Mehrere Kreise als eine Wolke: Umriss nur außen (Locken). */
  wolke(kreise: readonly (readonly [number, number, number])[], [basis, schatten]: Paar): string {
    return (
      kreise.map(([x, y, r]) => this.strich(ellipse(x, y, r, r), 12)).join('') +
      kreise.map(([x, y, r]) => this.fuellung(ellipse(x, y, r, r), schatten)).join('') +
      kreise.map(([x, y, r]) => this.fuellung(ellipse(x - 3, y - 3, r - 2, r - 2), basis)).join('')
    );
  }
}

const KOPF = rund(100, 94, 56, 58, 0.72);
const KAPPE = 'M43 98Q34 28 100 28Q166 28 157 98Q150 70 128 64Q100 58 72 64Q50 70 43 98Z';
const SCHEITEL = 'M43 100Q32 26 104 26Q168 28 157 100Q154 78 140 62Q100 92 56 66Q46 80 43 100Z';
const MITTE = 'M43 100Q34 28 100 28Q166 28 157 100Q150 62 100 46Q50 62 43 100Z';

type Frisur = { hinten?: string; vorn?: string; glanz?: boolean };

/** Die 12 Frisuren in der Reihenfolge des Baukastens. */
const FRISUREN: readonly ((z: Zeichner, haar: Paar) => Frisur)[] = [
  // 0 kurz
  (z, [c, s]) => ({ vorn: z.flaeche(KAPPE, c, s), glanz: true }),
  // 1 Seitenscheitel
  (z, [c, s]) => ({ vorn: z.flaeche(SCHEITEL, c, s), glanz: true }),
  // 2 Igel
  (z, [c, s]) => ({
    vorn: z.flaeche(
      'M43 98L38 62L56 68L56 36L76 52L86 20L102 46L122 20L128 52L148 36L146 68L162 62L157 98Q150 74 100 68Q50 74 43 98Z',
      c,
      s,
    ),
  }),
  // 3 Locken
  (z, haar) => ({
    vorn: z.wolke(
      [
        [50, 72, 17],
        [62, 48, 19],
        [86, 34, 20],
        [114, 34, 20],
        [138, 48, 19],
        [150, 72, 17],
        [100, 50, 22],
      ],
      haar,
    ),
    glanz: true,
  }),
  // 4 Afro
  (z, haar) => ({
    hinten: z.wolke(
      [
        [100, 62, 62],
        [46, 92, 26],
        [154, 92, 26],
      ],
      haar,
    ),
    vorn:
      z.flaeche('M50 80Q100 36 150 80Q100 60 50 80Z', haar[0], haar[1], { umriss: 0 }) +
      z.strich('M50 80Q100 60 150 80', 5),
    glanz: true,
  }),
  // 5 lang
  (z, [c, s]) => ({
    hinten: z.flaeche(
      'M38 96Q30 22 100 22Q170 22 162 96L170 176Q150 188 130 178L130 100L70 100L70 178Q50 188 30 176Z',
      c,
      s,
    ),
    vorn: z.flaeche(MITTE, c, s),
    glanz: true,
  }),
  // 6 Bob
  (z, [c, s]) => ({
    hinten: z.flaeche(
      'M36 100Q28 22 100 22Q172 22 164 100L166 138Q150 150 136 140L136 100L64 100L64 140Q50 150 34 138Z',
      c,
      s,
    ),
    vorn: z.flaeche('M44 98Q36 28 100 28Q164 28 156 98L156 78Q100 62 44 78Z', c, s),
    glanz: true,
  }),
  // 7 Dutt
  (z, [c, s]) => ({
    hinten: z.flaeche(ellipse(100, 22, 20, 19), c, s),
    vorn: z.flaeche('M43 96Q36 32 100 32Q164 32 157 96Q146 60 100 56Q54 60 43 96Z', c, s),
    glanz: true,
  }),
  // 8 Pferdeschwanz
  (z, [c, s]) => ({
    hinten: z.flaeche('M146 46Q194 44 188 112Q184 146 166 156Q172 116 152 84Z', c, s),
    vorn:
      z.flaeche(SCHEITEL, c, s) + z.flaeche(ellipse(152, 54, 6, 7), '#E5533C', null, { umriss: 4 }),
    glanz: true,
  }),
  // 9 Zöpfe
  (z, [c, s]) => ({
    hinten:
      z.flaeche(rund(28, 122, 15, 28, 0.6), c, s) + z.flaeche(rund(172, 122, 15, 28, 0.6), c, s),
    vorn:
      z.flaeche(MITTE, c, s) +
      z.flaeche(ellipse(38, 96, 6, 6), '#E3B23C', null, { umriss: 4 }) +
      z.flaeche(ellipse(162, 96, 6, 6), '#E3B23C', null, { umriss: 4 }),
    glanz: true,
  }),
  // 10 Glatze
  () => ({
    vorn: `<path d="M66 60Q72 44 90 40" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".45"/>`,
  }),
  // 11 Tolle
  (z, [c, s]) => ({
    vorn: z.flaeche(
      'M43 98Q36 40 70 30Q70 10 104 14Q150 16 150 46Q162 60 157 98Q150 72 128 66Q110 74 72 64Q50 70 43 98Z',
      c,
      s,
    ),
    glanz: true,
  }),
];

/** Bärte: 0 keiner, 1 Schnurrbart, 2 Kinnbart, 3 Vollbart (liegt unter dem Mund). */
const BAERTE: readonly ((z: Zeichner, haar: Paar) => string)[] = [
  () => '',
  (z, [c, s]) =>
    z.flaeche('M100 118Q88 112 78 122Q90 130 100 124Q110 130 122 122Q112 112 100 118Z', c, s, {
      umriss: 4,
      dx: -2,
      dy: -2,
    }),
  (z, [c, s]) =>
    z.flaeche('M82 138Q100 132 118 138Q116 156 100 156Q84 156 82 138Z', c, s, { umriss: 4.5 }),
  (z, [c, s]) =>
    z.flaeche(
      'M46 104Q52 124 70 118Q100 108 130 118Q148 124 154 104Q158 152 100 156Q42 152 46 104Z',
      c,
      s,
    ),
];
const VOLLBART = 3;

const GRAU: Paar = [W, '#DDD6C8'];

/** Extras: 0 nichts, 1 Brille, 2 Sonnenbrille, 3 Kappe, 4 Mütze, 5 Kopfhörer, 6 Ohrringe, 7 Krone. */
const EXTRAS: readonly ((z: Zeichner, oberteil: Paar) => string)[] = [
  () => '',
  (z) =>
    z.strich(ellipse(75, 98, 17, 17), 5) +
    z.strich(ellipse(125, 98, 17, 17), 5) +
    z.strich('M92 96Q100 91 108 96M58 96L46 92M142 96L154 92', 5),
  (z) =>
    z.flaeche('M54 88H96V102Q94 114 76 114Q56 114 54 100Z', '#2F2D36', null, { umriss: 5 }) +
    z.flaeche('M104 88H146V100Q144 114 124 114Q106 114 104 102Z', '#2F2D36', null, { umriss: 5 }) +
    z.strich('M96 92H104M54 90L44 88M146 90L156 88', 5) +
    `<path d="M62 94L72 94M112 94L122 94" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/>`,
  (z, [c, s]) =>
    z.flaeche('M42 74Q40 24 100 24Q160 24 158 74Q100 58 42 74Z', c, s) +
    z.flaeche('M40 72Q100 54 160 72Q186 76 190 88Q130 70 60 82Q44 84 40 72Z', s, null),
  (z, [c, s]) =>
    z.flaeche(ellipse(100, 16, 12, 12), GRAU[0], GRAU[1], { umriss: 5, dx: -3, dy: -3 }) +
    z.flaeche('M42 78Q38 22 100 22Q162 22 158 78Z', c, s) +
    z.flaeche(
      'M38 62H162Q168 62 168 70V80Q168 88 162 88H38Q32 88 32 80V70Q32 62 38 62Z',
      GRAU[0],
      GRAU[1],
      { dx: 0, dy: -5 },
    ),
  (z) =>
    z.strich('M40 96Q36 22 100 22Q164 22 160 96', 12) +
    z.strich('M40 96Q36 22 100 22Q164 22 160 96', 5, '#8B8794') +
    z.flaeche(rund(38, 102, 13, 20), '#E5533C', '#B93A26', { dx: -3, dy: -3 }) +
    z.flaeche(rund(162, 102, 13, 20), '#E5533C', '#B93A26', { dx: -3, dy: -3 }),
  (z) =>
    z.flaeche(ellipse(40, 118, 5.5, 5.5), '#E3B23C', null, { umriss: 4 }) +
    z.flaeche(ellipse(160, 118, 5.5, 5.5), '#E3B23C', null, { umriss: 4 }),
  (z) =>
    z.flaeche('M62 44L56 6L80 24L100 0L120 24L144 6L138 44Z', '#E3B23C', '#B98A1E') +
    `<circle cx="100" cy="30" r="5" fill="#E5533C"/>`,
];
/** Kappe und Mütze verdecken das Haar oben. */
const HUETE = new Set([3, 4]);

const SCHULTERN = 'M30 214Q32 160 100 158Q168 160 170 214Z';

/** Oberteile: 0 T-Shirt, 1 Kapuzenpulli, 2 Hemd, 3 Ringelshirt. */
const OBERTEILE: readonly ((z: Zeichner, farbe: Paar) => string)[] = [
  (z, [c, s]) => z.flaeche(SCHULTERN, c, s),
  (z, [c, s]) =>
    z.flaeche(SCHULTERN, c, s) +
    z.flaeche('M66 162Q100 150 134 162Q128 188 100 190Q72 188 66 162Z', s, null, { umriss: 5 }) +
    z.strich('M88 188V206M112 188V206', 4, W),
  (z, [c, s]) =>
    z.flaeche(SCHULTERN, c, s) +
    z.flaeche('M76 160L100 186L84 196L68 168Z', GRAU[0], GRAU[1], { umriss: 5, dx: -2, dy: -2 }) +
    z.flaeche('M124 160L100 186L116 196L132 168Z', GRAU[0], GRAU[1], { umriss: 5, dx: -2, dy: -2 }),
  (z, [c]) => {
    const id = z.id();
    return (
      `<clipPath id="${id}"><path d="${SCHULTERN}"/></clipPath><path d="${SCHULTERN}" fill="${W}"/>` +
      `<g clip-path="url(#${id})"><path d="M20 176H180M20 196H180" stroke="${c}" stroke-width="10"/></g>` +
      z.strich(SCHULTERN)
    );
  },
];

type AugenOptionen = { rx: number; ry: number; iris: string };

function auge(
  z: Zeichner,
  x: number,
  y: number,
  stimmung: Stimmung,
  seite: 1 | -1,
  o: AugenOptionen,
) {
  const { rx, ry } = o;
  // Gewonnen: lachende, geschlossene Augen.
  if (stimmung === 'froh')
    return z.strich(`M${x - 11} ${y + 4}Q${x} ${y - 14} ${x + 11} ${y + 4}`, 6);
  let px = 0;
  let py = 1.5;
  let braue = '';
  if (stimmung === 'traurig') {
    py = 4;
    braue = z.strich(`M${x - seite * 12} ${y - ry - 13}L${x + seite * 12} ${y - ry - 6}`, 5);
  }
  if (stimmung === 'dran') {
    // Überlegt: Blick nach oben, eine Braue hochgezogen.
    px = 3.5;
    py = -3.5;
    if (seite > 0)
      braue = z.strich(`M${x - 12} ${y - ry - 9}Q${x} ${y - ry - 16} ${x + 12} ${y - ry - 9}`, 5);
  }
  return (
    z.flaeche(ellipse(x, y, rx, ry), W, null, { umriss: 4.5 }) +
    z.fuellung(ellipse(x + px, y + py, rx * 0.7, ry * 0.72), T) +
    z.fuellung(ellipse(x + px, y + py, rx * 0.56, ry * 0.58), o.iris) +
    z.fuellung(ellipse(x + px, y + py + 0.5, rx * 0.3, ry * 0.32), T) +
    `<circle cx="${x + px + 3.2}" cy="${y + py - 4}" r="3.2" fill="${W}"/>` +
    `<circle cx="${x + px - 3}" cy="${y + py + 3.5}" r="1.5" fill="${W}"/>` +
    braue
  );
}

function mund(z: Zeichner, stimmung: Stimmung, y: number): string {
  const x = 100;
  if (stimmung === 'froh') {
    return (
      z.flaeche(
        `M${x - 13} ${y - 4}Q${x} ${y - 1} ${x + 13} ${y - 4}Q${x + 11} ${y + 14} ${x} ${y + 14}Q${x - 11} ${y + 14} ${x - 13} ${y - 4}Z`,
        '#3A1F2B',
        null,
        { umriss: 4.5 },
      ) + z.fuellung(ellipse(x, y + 9.5, 6, 3.6), '#F0708A')
    );
  }
  if (stimmung === 'traurig')
    return z.strich(`M${x - 9} ${y + 6}Q${x} ${y - 3} ${x + 9} ${y + 6}`, 5);
  if (stimmung === 'dran')
    return z.strich(`M${x - 7} ${y + 2}Q${x + 2} ${y + 7} ${x + 10} ${y - 1}`, 5);
  return z.strich(`M${x - 10} ${y - 1}Q${x} ${y + 9} ${x + 10} ${y - 1}`, 5);
}

const SOMMERSPROSSEN = [
  [58, 110],
  [64, 114],
  [68, 108],
  [132, 108],
  [136, 114],
  [142, 110],
] as const;

function figur(z: Zeichner, k: AvatarWahl, stimmung: Stimmung): string {
  const [h, hs] = HAUT[k.haut] ?? HAUT[0];
  const haar = HAAR[k.haarfarbe] ?? HAAR[0];
  const oberteil = OBERTEILFARBE[k.oberteilFarbe] ?? OBERTEILFARBE[0];
  const frisur = (FRISUREN[k.frisur] ?? FRISUREN[0])(z, haar);
  const hut = HUETE.has(k.extra);
  const gross = k.augen === 1;
  const augen: AugenOptionen = {
    rx: gross ? 14 : 11.5,
    ry: gross ? 16 : 13.5,
    iris: AUGENFARBE[k.augenfarbe] ?? AUGENFARBE[0],
  };
  const ruhig = stimmung === 'normal' || stimmung === 'froh';
  const brauen = ruhig ? z.strich('M64 76Q75 70 86 75M114 75Q125 70 136 76', 5, haar[1]) : '';
  const wimpern =
    k.augen === 2 && stimmung !== 'froh'
      ? z.strich('M64 88L57 82M68 84L63 77M136 88L143 82M132 84L137 77', 4)
      : '';
  const vollbart = k.bart === VOLLBART;
  const glanz =
    frisur.glanz && !hut
      ? `<path d="M60 58Q72 40 96 36" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".3"/>`
      : '';

  return (
    (frisur.hinten ?? '') +
    (OBERTEILE[k.oberteil] ?? OBERTEILE[0])(z, oberteil) +
    z.flaeche('M84 140H116V164Q100 176 84 164Z', h, hs, { umriss: 5, dx: 0, dy: -8 }) +
    z.flaeche(ellipse(44, 102, 11, 12), h, hs, { dx: -3, dy: -3 }) +
    z.flaeche(ellipse(156, 102, 11, 12), h, hs, { dx: -3, dy: -3 }) +
    z.flaeche(KOPF, h, hs) +
    `<circle cx="60" cy="118" r="7.5" fill="#F0708A" opacity=".38"/><circle cx="140" cy="118" r="7.5" fill="#F0708A" opacity=".38"/>` +
    (vollbart ? BAERTE[VOLLBART](z, haar) : '') +
    auge(z, 75, 98, stimmung, -1, augen) +
    auge(z, 125, 98, stimmung, 1, augen) +
    wimpern +
    brauen +
    z.strich('M97 112Q100 117 104 113', 4, hs) +
    mund(z, stimmung, k.bart === 1 ? 132 : 128) +
    (vollbart ? '' : (BAERTE[k.bart] ?? BAERTE[0])(z, haar)) +
    (hut ? '' : (frisur.vorn ?? '')) +
    glanz +
    (k.sommersprossen
      ? SOMMERSPROSSEN.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${hs}"/>`).join(
          '',
        )
      : '') +
    (EXTRAS[k.extra] ?? EXTRAS[0])(z, oberteil)
  );
}

/** Ausschnitt des Avatars: Haare, Hüte und Kronen dürfen oben aus dem Kreis ragen. */
export const AVATAR_ANSICHT = '-10 -14 220 224';
const KREIS = { cx: 100, cy: 112, r: 90 } as const;
/** Oberhalb der Kreismitte darf die Figur aus dem Kreis ragen, darunter nicht. */
const FIGUR_AUSSCHNITT = `M-10 -30H210V${KREIS.cy}H${KREIS.cx + KREIS.r}A${KREIS.r} ${KREIS.r} 0 0 1 ${KREIS.cx - KREIS.r} ${KREIS.cy}H-10Z`;

/** Noch kein Avatar gewählt: schlichte Silhouette. */
function silhouette(farbe: string): string {
  return `<path d="${SCHULTERN}" fill="${farbe}"/><circle cx="100" cy="98" r="42" fill="${farbe}"/>`;
}

export type AvatarSvgOptionen = {
  stimmung?: Stimmung;
  /** Farbe des Rings um den Kreis. Ohne Angabe Tinte. */
  ring?: string;
  /** Farbe der Silhouette, wenn noch keine Figur gewählt ist. */
  silhouette?: string;
};

/**
 * Das vollständige SVG eines Avatars: farbiger Kreis mit Ring, davor die Figur. `praefix` macht
 * die IDs der Ausschnitte eindeutig, damit sich mehrere Avatare auf einem Bildschirm nicht stören.
 * `hintergrund` null zeichnet nur die Figur (z. B. als Vorschau eines Teils im Baukasten).
 */
export function avatarSvg(
  wahl: AvatarWahl | null,
  hintergrund: string | null,
  praefix: string,
  o: AvatarSvgOptionen = {},
): string {
  const z = new Zeichner(praefix);
  const ausschnitt = z.id();
  const ring = o.ring ?? T;
  const inhalt = wahl ? figur(z, wahl, o.stimmung ?? 'normal') : silhouette(o.silhouette ?? T);
  const kreis = hintergrund
    ? `<circle cx="${KREIS.cx}" cy="${KREIS.cy}" r="${KREIS.r}" fill="${hintergrund}" stroke="${ring}" stroke-width="${UMRISS}"/>`
    : '';
  // Unten liegt der Ring über der Figur, damit die Schultern sauber im Kreis enden.
  const ringUnten = hintergrund
    ? `<path d="M${KREIS.cx - KREIS.r} ${KREIS.cy}A${KREIS.r} ${KREIS.r} 0 0 0 ${KREIS.cx + KREIS.r} ${KREIS.cy}" fill="none" stroke="${ring}" stroke-width="${UMRISS}"/>`
    : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${AVATAR_ANSICHT}">` +
    `<defs><clipPath id="${ausschnitt}"><path d="${FIGUR_AUSSCHNITT}"/></clipPath></defs>` +
    `${kreis}<g clip-path="url(#${ausschnitt})">${inhalt}</g>${ringUnten}</svg>`
  );
}
