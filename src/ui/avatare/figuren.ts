/**
 * Die 12 Avatar-Figuren „Die Stammtisch-Bande“ (DECISIONS.md, ersetzt SPEC 16.4).
 * Reines TypeScript: Jede Figur liefert SVG-Markup im Koordinatensystem des Avatars
 * (Kreis um 100/112 mit r = 86, Köpfe dürfen oben aus dem Kreis ragen).
 * Eigene Entwürfe: Tinten-Umriss, flache Farben mit einer Schattenseite, keine Verläufe.
 */
import { markenChip } from '../tokens';

export const FIGUR_IDS = [
  'waschbaer',
  'krokodil',
  'krake',
  'monster',
  'faultier',
  'pinguin',
  'fuchs',
  'eule',
  'hase',
  'baer',
  'alien',
  'huhn',
] as const;
export type FigurId = (typeof FIGUR_IDS)[number];

const T = markenChip.schwarz;
const W = markenChip.weiss;
/** Einheitliche Umrissstärke aller Figuren. */
export const UMRISS = 5;

// Feste Figurfarben. Sie gehören zur Figur, nicht zur Oberfläche, und gelten in beiden Modi.
const F = {
  rot: '#E5533C',
  rotSchatten: '#C2402C',
  gold: '#E3B23C',
  goldSchatten: '#C9962A',
  papierSchatten: '#E3DCCD',
  rosa: '#F5A9C6',
  wange: '#F28FA6',
  nase: '#2A2B31',
  mund: '#2B2A30',
} as const;

const kreis = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0 Z`;

type FlaechenOptionen = { dx?: number; dy?: number; umriss?: number };

/** Zeichenhilfe mit eindeutigen IDs für Ausschnitte (mehrere Avatare auf einem Bildschirm). */
class Zeichner {
  private zaehler = 0;
  constructor(private readonly praefix: string) {}

  id(): string {
    this.zaehler += 1;
    return `${this.praefix}${this.zaehler}`;
  }

  /** Fläche mit Schattenseite unten rechts und Tinten-Umriss. */
  flaeche(d: string, basis: string, schatten: string | null, o: FlaechenOptionen = {}): string {
    const dx = o.dx ?? -9;
    const dy = o.dy ?? -7;
    const umriss = o.umriss ?? UMRISS;
    let svg: string;
    if (schatten) {
      const id = this.id();
      svg =
        `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${schatten}"/>` +
        `<g clip-path="url(#${id})"><path d="${d}" fill="${basis}" transform="translate(${dx} ${dy})"/></g>`;
    } else {
      svg = `<path d="${d}" fill="${basis}"/>`;
    }
    return umriss > 0 ? svg + this.strich(d, umriss) : svg;
  }

  strich(d: string, breite = UMRISS, farbe: string = T): string {
    return `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${breite}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  glanz(x: number, y: number, r = 3): string {
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${W}"/>`;
  }

  auge(x: number, y: number, r: number, px = 0, py = 0): string {
    return (
      this.flaeche(kreis(x, y, r), W, null, { umriss: 4 }) +
      `<circle cx="${x + px}" cy="${y + py}" r="${r * 0.52}" fill="${T}"/>` +
      this.glanz(x + px + r * 0.18, y + py - r * 0.2, r * 0.16)
    );
  }

  /** Oberlid, das den oberen Teil des Auges abdeckt (müde oder schlau). */
  lid(x: number, y: number, r: number, farbe: string, tiefe: number, neigung = 0): string {
    const id = this.id();
    const links = y + r * tiefe - neigung;
    const rechts = y + r * tiefe + neigung;
    return (
      `<clipPath id="${id}"><path d="${kreis(x, y, r)}"/></clipPath><g clip-path="url(#${id})">` +
      `<path d="M${x - r - 2} ${y - r - 4} H${x + r + 2} V${rechts} L${x - r - 2} ${links} Z" fill="${farbe}"/></g>` +
      this.strich(`M${x - r} ${links} L${x + r} ${rechts}`, 4)
    );
  }

  /** Dicker Arm oder Tentakel: Tintenrand und farbige Füllung. */
  arm(d: string, farbe: string): string {
    return this.strich(d, 16) + this.strich(d, 8, farbe);
  }
}

const karte = (x: number, y: number) =>
  `M${x} ${y} h30 a4 4 0 0 1 4 4 v42 a4 4 0 0 1 -4 4 h-30 a4 4 0 0 1 -4 -4 v-42 a4 4 0 0 1 4 -4 Z`;

const FIGUREN: Record<FigurId, (z: Zeichner) => string> = {
  waschbaer: (z) => {
    const fell = '#8B8F9C';
    const fellSchatten = '#6E7280';
    const maske = '#3A3C45';
    return (
      z.flaeche('M28 220 Q30 152 100 148 Q170 152 172 220 Z', fell, fellSchatten) +
      z.flaeche('M76 151 L100 190 L124 151 Q100 160 76 151 Z', W, F.papierSchatten) +
      z.flaeche(kreis(50, 52, 19), fell, fellSchatten) +
      `<path d="${kreis(52, 54, 9)}" fill="${maske}"/>` +
      z.flaeche(kreis(150, 52, 19), fell, fellSchatten) +
      `<path d="${kreis(148, 54, 9)}" fill="${maske}"/>` +
      z.flaeche(
        'M38 104 Q34 58 100 52 Q166 58 162 104 Q160 146 100 152 Q40 146 38 104 Z',
        '#A3A7B3',
        '#868A97',
      ) +
      `<path d="M42 96 Q66 74 100 92 Q134 74 158 96 Q154 120 130 118 Q112 116 100 106 Q88 116 70 118 Q46 120 42 96 Z" fill="${maske}"/>` +
      z.flaeche(
        'M64 122 Q100 102 136 122 Q136 148 100 152 Q64 148 64 122 Z',
        '#EDE9F2',
        '#D6D1DE',
        {
          umriss: 0,
        },
      ) +
      z.auge(73, 99, 13, 4, 2) +
      z.lid(73, 99, 13, maske, -0.1, -2) +
      z.auge(127, 99, 13, 4, 2) +
      z.lid(127, 99, 13, maske, -0.35, 2) +
      z.flaeche(ellipse(100, 124, 10, 7), F.nase, null, { umriss: 0 }) +
      z.glanz(96, 121, 2.5) +
      z.strich('M86 139 Q100 144 116 134') +
      // Pokerschirm
      z.flaeche('M44 74 Q100 40 156 74 L154 84 Q100 54 46 84 Z', '#2F9E5B', '#237A45') +
      z.flaeche('M30 86 Q100 52 170 86 Q164 102 100 92 Q36 102 30 86 Z', '#6FCF97', '#4FB57B')
    );
  },

  krokodil: (z) => {
    const gruen = '#5DAE4F';
    const gruenSchatten = '#468F3B';
    const zaehne = [52, 66, 80, 94, 108, 122, 136, 150]
      .map((x) => {
        const y = 118 + 16 * Math.sin((Math.PI * (x - 40)) / 120);
        return `<path d="M${x - 5} ${y + 1} L${x} ${y + 10} L${x + 5} ${y + 1} Z" fill="${W}" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`;
      })
      .join('');
    return (
      z.flaeche('M26 220 Q30 156 100 152 Q170 156 174 220 Z', gruen, gruenSchatten) +
      z.flaeche('M74 160 Q100 172 126 160 L124 220 L76 220 Z', '#CBE59A', '#B3D37E') +
      z.strich('M58 158 Q100 196 142 158', 4, F.goldSchatten) +
      z.flaeche(kreis(100, 188, 13), F.gold, F.goldSchatten, { dx: -5, dy: -4, umriss: 4 }) +
      `<path d="${kreis(100, 188, 6)}" fill="none" stroke="#FFF3C9" stroke-width="2.5" stroke-dasharray="3 3"/>` +
      z.flaeche(kreis(66, 66, 24), gruen, gruenSchatten) +
      z.flaeche(kreis(134, 66, 24), gruen, gruenSchatten) +
      z.flaeche(
        'M26 116 Q24 74 100 70 Q176 74 174 116 Q172 154 100 156 Q28 154 26 116 Z',
        '#6CBF5D',
        '#529F45',
      ) +
      z.auge(66, 62, 14, -4, 2) +
      z.lid(66, 62, 14, gruen, -0.2) +
      z.auge(134, 62, 14, -4, 2) +
      z.lid(134, 62, 14, gruen, -0.2) +
      `<path d="${ellipse(86, 98, 4, 3)}" fill="${T}"/><path d="${ellipse(114, 98, 4, 3)}" fill="${T}"/>` +
      z.flaeche('M40 118 Q100 160 160 118 Q100 136 40 118 Z', F.mund, null, { umriss: 4 }) +
      zaehne +
      `<circle cx="50" cy="104" r="3" fill="${gruenSchatten}"/><circle cx="148" cy="104" r="3" fill="${gruenSchatten}"/><circle cx="56" cy="94" r="2.5" fill="${gruenSchatten}"/>`
    );
  },

  krake: (z) => {
    const rosa = '#E86FA0';
    return (
      z.arm('M48 168 Q32 196 18 196', rosa) +
      z.arm('M74 178 Q70 206 54 214', rosa) +
      z.arm('M126 178 Q130 206 146 214', rosa) +
      z.flaeche(
        'M40 128 Q30 40 100 34 Q170 40 160 128 Q160 176 100 180 Q40 176 40 128 Z',
        rosa,
        '#C9548A',
      ) +
      `<circle cx="70" cy="56" r="7" fill="${F.rosa}"/><circle cx="128" cy="50" r="9" fill="${F.rosa}"/><circle cx="142" cy="72" r="5" fill="${F.rosa}"/>` +
      z.auge(76, 104, 17, 3, 1) +
      z.strich('M112 104 Q126 92 142 104') +
      z.strich('M140 98 L148 92', 3.5) +
      z.strich('M76 80 Q84 76 92 80', 4) +
      z.strich('M112 84 Q124 76 136 82', 4) +
      z.flaeche('M86 134 Q100 146 114 134 Z', F.mund, null, { umriss: 4 }) +
      z.flaeche('M94 138 Q98 152 106 148 Q110 142 108 139 Z', '#F2667A', null, { umriss: 3.5 }) +
      // Spielkarten
      `<g transform="rotate(-14 150 150)">` +
      z.flaeche(karte(132, 126), W, F.papierSchatten, { umriss: 4, dx: -4, dy: -3 }) +
      `</g><g transform="rotate(4 156 150)">` +
      z.flaeche(karte(140, 124), W, F.papierSchatten, { umriss: 4, dx: -4, dy: -3 }) +
      `<path d="M155 140 l7 9 l-7 9 l-7 -9 Z" fill="${F.rot}"/></g>` +
      z.arm('M124 160 Q140 170 150 160', rosa)
    );
  },

  monster: (z) => {
    const tuerkis = '#3FC7B6';
    const tuerkisSchatten = '#2EA595';
    const biss = z.id();
    const einlagen = [0, 60, 120, 180, 240, 300]
      .map(
        (w) =>
          `<rect x="142" y="143" width="8" height="10" rx="2" fill="${W}" transform="rotate(${w} 146 168)"/>`,
      )
      .join('');
    return (
      z.flaeche(
        'M30 220 L32 170 Q30 140 52 132 L148 132 Q170 140 168 170 L170 220 Z',
        '#33B5A5',
        '#26978A',
      ) +
      z.flaeche('M54 46 Q46 22 30 20 Q44 32 42 56 Z', '#F2E3B3', '#D9C68E', { umriss: 4 }) +
      z.flaeche('M146 46 Q154 22 170 20 Q156 32 158 56 Z', '#F2E3B3', '#D9C68E', { umriss: 4 }) +
      z.flaeche(
        'M34 100 L28 88 L38 84 L32 70 L44 68 L42 54 L56 56 L60 42 L72 48 L80 36 L90 46 L100 34 L110 46 L120 36 L128 48 L140 42 L144 56 L158 54 L156 68 L168 70 L162 84 L172 88 L166 100 Q170 150 100 156 Q30 150 34 100 Z',
        tuerkis,
        tuerkisSchatten,
      ) +
      z.auge(76, 92, 22, 6, 6) +
      z.auge(132, 86, 12, -2, 6) +
      z.strich('M54 64 L92 72') +
      z.strich('M120 70 L144 64') +
      z.flaeche('M64 118 Q100 150 140 116 Q100 128 64 118 Z', F.mund, null, { umriss: 4 }) +
      `<path d="M84 124 L90 134 L96 125 Z" fill="${W}" stroke="${T}" stroke-width="2"/>` +
      // angebissener Chip
      `<mask id="${biss}"><rect x="0" y="0" width="200" height="220" fill="#FFFFFF"/><circle cx="168" cy="150" r="9" fill="#000000"/><circle cx="172" cy="166" r="8" fill="#000000"/></mask>` +
      `<g mask="url(#${biss})">` +
      z.flaeche(kreis(146, 168, 26), F.rot, F.rotSchatten, { dx: -5, dy: -4 }) +
      einlagen +
      `<path d="${kreis(146, 168, 15)}" fill="none" stroke="${W}" stroke-width="2.5" stroke-dasharray="4 4"/></g>` +
      z.flaeche(
        'M110 176 Q112 160 126 160 Q132 168 126 182 Q116 188 110 176 Z',
        tuerkis,
        tuerkisSchatten,
        { umriss: 4 },
      )
    );
  },

  faultier: (z) => {
    const augenfleck = '#5A4332';
    return (
      z.flaeche('M30 220 Q32 156 100 152 Q168 156 170 220 Z', '#A37E58', '#86653F') +
      z.flaeche(
        'M38 104 Q36 56 100 52 Q164 56 162 104 Q160 150 100 154 Q40 150 38 104 Z',
        '#B48D66',
        '#96724D',
      ) +
      z.flaeche(
        'M52 104 Q50 74 82 78 Q100 82 118 78 Q150 74 148 104 Q148 140 100 146 Q52 140 52 104 Z',
        '#EBD9BE',
        '#D6BF9C',
        { umriss: 0 },
      ) +
      `<path d="M54 92 Q70 82 88 96 Q84 116 66 116 Q52 110 54 92 Z" fill="${augenfleck}"/>` +
      `<path d="M146 92 Q130 82 112 96 Q116 116 134 116 Q148 110 146 92 Z" fill="${augenfleck}"/>` +
      z.strich('M62 102 Q70 110 80 102', 4, W) +
      z.strich('M120 102 Q130 110 138 102', 4, W) +
      z.flaeche(ellipse(100, 118, 9, 6), '#3B2A1E', null, { umriss: 0 }) +
      z.glanz(96, 116, 2.2) +
      z.strich('M84 132 Q100 144 116 132') +
      `<circle cx="66" cy="128" r="6" fill="${F.wange}"/><circle cx="134" cy="128" r="6" fill="${F.wange}"/>` +
      // Schlafmütze
      z.flaeche(
        'M44 74 Q60 20 120 22 Q168 26 182 62 Q176 74 166 70 Q154 48 130 50 Q156 66 156 78 Q100 58 44 74 Z',
        '#2E6BD9',
        '#2357B5',
      ) +
      z.strich('M70 44 Q100 34 128 40', 6, W) +
      z.strich('M58 60 Q96 48 140 58', 6, W) +
      z.flaeche('M38 80 Q100 56 162 80 L160 92 Q100 70 40 92 Z', W, F.papierSchatten, {
        umriss: 4,
      }) +
      z.flaeche(kreis(178, 70, 11), W, F.papierSchatten, { umriss: 4, dx: -4, dy: -3 })
    );
  },

  pinguin: (z) =>
    z.flaeche('M26 220 Q28 150 100 146 Q172 150 174 220 Z', '#2A2930', T) +
    z.flaeche('M78 148 L100 220 L122 148 Q100 156 78 148 Z', W, F.papierSchatten) +
    z.flaeche('M100 160 L80 150 L80 172 Z', F.rot, F.rotSchatten, { umriss: 4 }) +
    z.flaeche('M100 160 L120 150 L120 172 Z', F.rot, F.rotSchatten, { umriss: 4 }) +
    z.flaeche(kreis(100, 161, 5), F.rot, null, { umriss: 3.5 }) +
    z.flaeche(
      'M36 100 Q34 46 100 42 Q166 46 164 100 Q162 148 100 152 Q38 148 36 100 Z',
      '#34333B',
      '#26252B',
    ) +
    z.flaeche(
      'M58 92 Q60 66 82 68 Q96 70 100 82 Q104 70 118 68 Q140 66 142 92 Q144 134 100 144 Q56 134 58 92 Z',
      W,
      '#E8E2D6',
      { umriss: 0 },
    ) +
    z.auge(80, 92, 12, 2, 1) +
    z.auge(120, 92, 12, 2, 1) +
    `<path d="${kreis(120, 92, 17)}" fill="none" stroke="${F.gold}" stroke-width="4"/>` +
    z.strich('M136 98 Q146 118 140 140', 2.5, F.gold) +
    z.strich('M66 70 Q78 64 90 70') +
    z.strich('M108 64 Q122 54 134 62') +
    z.flaeche('M86 108 Q100 102 114 108 Q108 124 100 126 Q92 124 86 108 Z', '#F39A3C', '#D97E22', {
      umriss: 4,
      dx: -4,
      dy: -3,
    }) +
    z.strich('M88 112 Q100 116 112 112', 3),

  fuchs: (z) => {
    const orangeSchatten = '#D06E26';
    const lila = '#7B4CC7';
    const lilaSchatten = '#5F379F';
    return (
      z.flaeche('M28 220 Q30 154 100 150 Q170 154 172 220 Z', '#E8742E', '#C85E1F') +
      z.flaeche('M80 152 L100 186 L120 152 Q100 160 80 152 Z', W, F.papierSchatten) +
      z.flaeche('M34 92 L44 40 L76 70 Z', '#E8742E', '#C85E1F') +
      z.flaeche('M166 92 L156 40 L124 70 Z', '#E8742E', '#C85E1F') +
      `<path d="M44 80 L48 54 L66 72 Z" fill="#5A2E14"/><path d="M156 80 L152 54 L134 72 Z" fill="#5A2E14"/>` +
      z.flaeche(
        'M30 100 Q34 64 100 60 Q166 64 170 100 Q168 134 100 154 Q32 134 30 100 Z',
        '#F08A3C',
        orangeSchatten,
      ) +
      z.flaeche(
        'M42 112 Q70 104 100 124 Q130 104 158 112 Q148 140 100 154 Q52 140 42 112 Z',
        W,
        '#E8E2D6',
        { umriss: 0 },
      ) +
      z.auge(72, 98, 12, 3, 1) +
      z.lid(72, 98, 12, orangeSchatten, -0.15, 2) +
      z.auge(128, 98, 12, 3, 1) +
      z.lid(128, 98, 12, orangeSchatten, -0.15, -2) +
      z.flaeche(ellipse(100, 124, 9, 6), F.nase, null, { umriss: 0 }) +
      z.glanz(96, 121, 2.2) +
      z.strich('M88 136 Q96 142 104 136 Q110 142 116 134', 4) +
      // Zauberhut, schräg
      `<g transform="rotate(-12 100 60)">` +
      z.flaeche('M62 62 L84 6 Q92 -6 104 4 L130 62 Z', lila, lilaSchatten) +
      z.flaeche('M48 66 Q100 50 150 66 Q148 78 100 72 Q52 78 48 66 Z', lila, lilaSchatten, {
        umriss: 4,
      }) +
      z.flaeche('M70 54 Q100 46 124 54 L122 62 Q100 56 72 62 Z', F.gold, null, { umriss: 3 }) +
      `<path d="M96 26 l3 7 l7 1 l-5 5 l1 7 l-6 -3 l-6 3 l1 -7 l-5 -5 l7 -1 Z" fill="${F.gold}"/></g>`
    );
  },

  eule: (z) => {
    const federn = [60, 84, 108, 132]
      .map(
        (x, i) =>
          `<path d="M${x} ${168 + (i % 2) * 6} q12 10 24 0" fill="none" stroke="#6E4C30" stroke-width="4" stroke-linecap="round"/>`,
      )
      .join('');
    return (
      z.flaeche('M28 220 Q30 152 100 148 Q170 152 172 220 Z', '#8A6240', '#6E4C30') +
      federn +
      z.flaeche('M42 56 L36 26 L66 44 Z', '#9A7049', '#7E5A38') +
      z.flaeche('M158 56 L164 26 L134 44 Z', '#9A7049', '#7E5A38') +
      z.flaeche(
        'M30 100 Q28 44 100 40 Q172 44 170 100 Q168 150 100 154 Q32 150 30 100 Z',
        '#A47A51',
        '#87613D',
      ) +
      z.flaeche(
        'M46 98 Q48 66 74 66 Q96 68 100 84 Q104 68 126 66 Q152 66 154 98 Q152 134 100 140 Q48 134 46 98 Z',
        '#EBD9BE',
        '#D6BF9C',
        { umriss: 0 },
      ) +
      z.auge(72, 94, 19, 0, 3) +
      z.auge(128, 94, 19, 0, 3) +
      `<path d="${kreis(72, 94, 24)}" fill="none" stroke="${T}" stroke-width="5"/>` +
      `<path d="${kreis(128, 94, 24)}" fill="none" stroke="${T}" stroke-width="5"/>` +
      z.strich('M96 92 Q100 86 104 92') +
      z.strich('M52 64 Q70 54 90 64') +
      z.strich('M110 64 Q130 54 148 64') +
      z.flaeche('M90 116 L110 116 L100 134 Z', '#F2A13C', '#D9852A', { umriss: 4, dx: -4, dy: -3 })
    );
  },

  hase: (z) => {
    const fell = '#F2EEF5';
    const fellSchatten = '#D6D0DC';
    return (
      z.flaeche('M28 220 Q30 156 100 152 Q170 156 172 220 Z', '#E6E1EA', '#C8C1CF') +
      z.flaeche('M64 70 Q46 20 58 -6 Q76 -4 82 30 Q86 52 84 70 Z', fell, fellSchatten) +
      `<path d="M66 60 Q56 26 62 6 Q72 10 74 34 Q76 50 76 62 Z" fill="${F.rosa}"/>` +
      `<g transform="rotate(28 130 60)">` +
      z.flaeche('M116 70 Q110 22 126 0 Q144 6 142 40 Q140 58 136 70 Z', fell, fellSchatten) +
      `</g>` +
      z.flaeche(
        'M36 108 Q34 62 100 58 Q166 62 164 108 Q162 150 100 154 Q38 150 36 108 Z',
        fell,
        fellSchatten,
      ) +
      z.auge(74, 100, 14, 2, 2) +
      z.auge(126, 100, 14, 2, 2) +
      `<circle cx="58" cy="124" r="8" fill="${F.rosa}"/><circle cx="142" cy="124" r="8" fill="${F.rosa}"/>` +
      `<path d="M92 118 Q100 112 108 118 Q100 128 92 118 Z" fill="#E0607E" stroke="${T}" stroke-width="3"/>` +
      z.strich('M100 124 L100 132 M88 134 Q94 140 100 132 Q106 140 112 134', 4) +
      z.flaeche('M94 136 h12 v10 h-12 Z', W, null, { umriss: 3 }) +
      // Würfel
      `<g transform="rotate(-12 138 172)">` +
      z.flaeche(
        'M120 154 h36 a6 6 0 0 1 6 6 v36 a6 6 0 0 1 -6 6 h-36 a6 6 0 0 1 -6 -6 v-36 a6 6 0 0 1 6 -6 Z',
        W,
        F.papierSchatten,
        { umriss: 4, dx: -5, dy: -4 },
      ) +
      `<circle cx="127" cy="166" r="4.5" fill="${T}"/><circle cx="138" cy="178" r="4.5" fill="${T}"/><circle cx="149" cy="190" r="4.5" fill="${T}"/></g>` +
      z.flaeche(
        'M106 192 Q104 174 120 172 Q126 182 122 196 Q112 202 106 192 Z',
        fell,
        fellSchatten,
        {
          umriss: 4,
        },
      )
    );
  },

  baer: (z) => {
    const fell = '#8F5E3B';
    const fellSchatten = '#74482A';
    const kopfSchatten = '#80522F';
    const muschel = (x: number) =>
      `M${x} 84 h18 a6 6 0 0 1 6 6 v24 a6 6 0 0 1 -6 6 h-18 a6 6 0 0 1 -6 -6 v-24 a6 6 0 0 1 6 -6 Z`;
    return (
      z.flaeche('M28 220 Q30 152 100 148 Q170 152 172 220 Z', F.rot, F.rotSchatten) +
      z.strich('M100 152 L100 220', 4) +
      `<circle cx="100" cy="176" r="3.5" fill="${T}"/><circle cx="100" cy="198" r="3.5" fill="${T}"/>` +
      z.flaeche(kreis(50, 54, 20), fell, fellSchatten) +
      `<path d="${kreis(52, 56, 10)}" fill="#C99A72"/>` +
      z.flaeche(kreis(150, 54, 20), fell, fellSchatten) +
      `<path d="${kreis(148, 56, 10)}" fill="#C99A72"/>` +
      z.flaeche(
        'M36 104 Q34 58 100 54 Q166 58 164 104 Q162 150 100 154 Q38 150 36 104 Z',
        '#9C6942',
        kopfSchatten,
      ) +
      z.flaeche(ellipse(100, 124, 30, 22), '#D9AE85', '#C2946A', { umriss: 0 }) +
      z.auge(74, 96, 11, 0, 2) +
      z.auge(126, 96, 11, 0, 2) +
      z.lid(74, 96, 11, kopfSchatten, 0.05) +
      z.lid(126, 96, 11, kopfSchatten, 0.05) +
      z.flaeche(ellipse(100, 114, 11, 8), F.nase, null, { umriss: 0 }) +
      z.glanz(96, 111, 2.5) +
      z.flaeche('M86 130 Q100 146 114 130 Z', F.mund, null, { umriss: 4 }) +
      // Kopfhörer
      z.strich('M34 92 Q34 28 100 26 Q166 28 166 92', 12) +
      z.strich('M34 92 Q34 28 100 26 Q166 28 166 92', 5, '#4A4950') +
      z.flaeche(muschel(22), F.gold, F.goldSchatten, { umriss: 4, dx: -4, dy: -3 }) +
      z.flaeche(muschel(160), F.gold, F.goldSchatten, { umriss: 4, dx: -4, dy: -3 })
    );
  },

  alien: (z) => {
    const gruen = '#9EDB5E';
    const gruenSchatten = '#80BE45';
    return (
      z.flaeche('M30 220 Q32 156 100 152 Q168 156 170 220 Z', '#8FD14F', '#72B33A') +
      z.strich('M76 40 Q66 14 54 10') +
      z.flaeche(kreis(52, 10, 8), F.gold, null, { umriss: 4 }) +
      z.strich('M124 40 Q134 14 146 10') +
      z.flaeche(kreis(148, 10, 8), F.gold, null, { umriss: 4 }) +
      z.flaeche(
        'M28 92 Q30 36 100 34 Q170 36 172 92 Q172 132 130 150 Q100 162 70 150 Q28 132 28 92 Z',
        gruen,
        gruenSchatten,
      ) +
      z.flaeche(ellipse(100, 92, 40, 30), W, null, { umriss: 4 }) +
      `<circle cx="104" cy="96" r="18" fill="#7B4CC7"/><circle cx="104" cy="96" r="9" fill="${T}"/>` +
      z.glanz(110, 88, 4) +
      z.strich('M66 58 Q100 46 134 58') +
      z.strich('M84 136 Q100 128 116 136') +
      // Sanduhr
      `<g transform="rotate(10 152 178)">` +
      z.flaeche('M136 150 h32 v6 h-32 Z M136 200 h32 v6 h-32 Z', '#8A6240', null, { umriss: 4 }) +
      z.flaeche(
        'M140 156 h24 Q164 172 152 178 Q164 184 164 200 h-24 Q140 184 152 178 Q140 172 140 156 Z',
        '#DDF2FA',
        null,
        { umriss: 4 },
      ) +
      `<path d="M146 192 Q152 184 158 192 L160 198 h-16 Z" fill="${F.gold}"/>` +
      `<path d="M146 162 h12 Q156 170 152 172 Q148 170 146 162 Z" fill="${F.gold}"/></g>` +
      z.flaeche(
        'M124 190 Q122 172 138 170 Q144 180 140 194 Q130 200 124 190 Z',
        gruen,
        gruenSchatten,
        {
          umriss: 4,
        },
      )
    );
  },

  huhn: (z) => {
    const blaetter = [0, 90, 180, 270]
      .map(
        (w) =>
          `<g transform="rotate(${w})">` +
          z.flaeche(
            'M0 0 Q-14 -6 -10 -16 Q-4 -22 0 -12 Q4 -22 10 -16 Q14 -6 0 0 Z',
            '#2F9E5B',
            '#237A45',
            { umriss: 3, dx: -2, dy: -2 },
          ) +
          `</g>`,
      )
      .join('');
    return (
      z.flaeche('M28 220 Q30 154 100 150 Q170 154 172 220 Z', W, F.papierSchatten) +
      z.flaeche(
        'M80 44 Q78 18 94 18 Q98 4 112 10 Q126 6 126 22 Q140 26 132 44 Z',
        F.rot,
        F.rotSchatten,
      ) +
      z.flaeche(
        'M38 108 Q34 44 100 40 Q166 44 162 108 Q160 152 100 156 Q40 152 38 108 Z',
        W,
        '#E8E2D6',
      ) +
      z.auge(72, 92, 12, -3, 1) +
      z.auge(128, 92, 12, -3, 1) +
      z.strich('M58 72 L86 80') +
      z.strich('M142 72 L114 80') +
      z.flaeche('M84 106 L116 106 L100 128 Z', '#F2A13C', '#D9852A', {
        umriss: 4,
        dx: -4,
        dy: -3,
      }) +
      z.strich('M86 108 L114 108', 3) +
      z.flaeche('M94 128 Q90 146 100 150 Q110 146 106 128 Z', F.rot, F.rotSchatten, {
        umriss: 4,
        dx: -3,
        dy: -2,
      }) +
      // Glücksklee
      `<g transform="translate(150 158) rotate(18)">` +
      z.strich('M0 10 Q4 30 -2 44', 4, '#237A45') +
      blaetter +
      `</g>`
    );
  },
};

/** Ausschnitt des Avatars: quadratisch, damit Ohren und Hüte oben Platz haben. */
export const AVATAR_ANSICHT = '-15 -14 230 230';
const KREIS = { cx: 100, cy: 112, r: 86 } as const;
/** Oberhalb der Kreismitte darf die Figur aus dem Kreis ragen, darunter nicht. */
const FIGUR_AUSSCHNITT =
  `M${KREIS.cx - KREIS.r} -14 H${KREIS.cx + KREIS.r} V${KREIS.cy} ` +
  `A${KREIS.r} ${KREIS.r} 0 0 1 ${KREIS.cx - KREIS.r} ${KREIS.cy} Z`;

/** Noch kein Avatar gewählt: schlichte Silhouette. */
function silhouette(farbe: string): string {
  return (
    `<path d="M28 220 Q30 156 100 152 Q170 156 172 220 Z" fill="${farbe}"/>` +
    `<circle cx="100" cy="98" r="40" fill="${farbe}"/>`
  );
}

/**
 * Das vollständige SVG eines Avatars. `praefix` macht die IDs der Ausschnitte eindeutig,
 * damit sich mehrere Avatare auf einem Bildschirm nicht stören.
 */
export function avatarSvg(
  figur: FigurId | null,
  hintergrund: string,
  praefix: string,
  silhouettenFarbe: string = T,
): string {
  const z = new Zeichner(praefix);
  const ausschnitt = z.id();
  const inhalt = figur ? FIGUREN[figur](z) : silhouette(silhouettenFarbe);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${AVATAR_ANSICHT}">` +
    `<defs><clipPath id="${ausschnitt}"><path d="${FIGUR_AUSSCHNITT}"/></clipPath></defs>` +
    `<circle cx="${KREIS.cx}" cy="${KREIS.cy}" r="${KREIS.r}" fill="${hintergrund}"/>` +
    `<g clip-path="url(#${ausschnitt})">${inhalt}</g></svg>`
  );
}
