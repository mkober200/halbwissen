/**
 * Erzeugt die Inhalte für Umrisse & Flaggen (SPEC 6.7, 17.4): `npm run content:umrisse`.
 * - Länder-Umrisse aus Natural Earth 1:50 Mio. (gemeinfrei, über `world-atlas`),
 * - Bundesländer-Umrisse aus Natural Earth 1:10 Mio. (Auszug in `data/umrisse/bundeslaender.geojson`),
 * - Flaggen aus `flag-icons` (MIT), deutsche Namen aus `i18n-iso-countries` (MIT).
 * Jeder Umriss wird auf seine Mitte projiziert (flächentreu), in ein Feld von 100 × 100 gesetzt
 * und vereinfacht. Ferne Inseln und Außengebiete fallen weg, damit das Land erkennbar bleibt.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoDistance } from 'd3-geo';
import type { Feature, FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson';
import countries from 'i18n-iso-countries';
import de from 'i18n-iso-countries/langs/de.json';
import en from 'i18n-iso-countries/langs/en.json';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { RUHEND_TAG } from '../src/content/ruhend';

countries.registerLocale(de);
countries.registerLocale(en);

const WURZEL = join(__dirname, '..');
const ZIEL = join(WURZEL, 'content', 'umrisseFlaggen', 'paket-001.json');
const ERDRADIUS_KM = 6371;
/** Kleinere Länder sind als Umriss kaum zu erkennen (km²). */
const MIN_FLAECHE_KM2 = 20_000;
/** Flaggen mit sehr vielen Details (Wappen) blähen die App auf (Bytes). */
const FLAGGE_MAX_BYTES = 12_000;
/** Vereinfachung in Feld-Einheiten (Feld 100 × 100). */
const TOLERANZ = 0.35;

/** Kennt fast jeder. */
const LEICHT = new Set(
  'de fr it es gb us ru cn au br ca in jp mx eg gr at ch pl nl tr se no fi dk pt ie ar za jp kr'.split(
    ' ',
  ),
);
/** Kennen viele. */
const MITTEL = new Set(
  'cl is nz th vn id ph sa ir iq ua cz hu hr be bg ro cu ma ng ke et pe co ve gl mg lk il mn kz pk af by sk si rs bo ly dz tn kp np jm ec py uy cm gh sn ci cd ao mz tz zw na cy lu ee lv lt al mk ba me md ge am az sy jo lb ae qa kw om ye bd mm kh la my sg'.split(
    ' ',
  ),
);
/** Kürzere, gebräuchliche Namen statt der amtlichen Langform (die bleibt als Alias). */
const KURZNAME: Record<string, string> = {
  ru: 'Russland',
  sy: 'Syrien',
  tz: 'Tansania',
  cz: 'Tschechien',
  us: 'USA',
  gb: 'Großbritannien',
  cd: 'Demokratische Republik Kongo',
  cg: 'Republik Kongo',
  md: 'Moldau',
  bo: 'Bolivien',
  ve: 'Venezuela',
  ir: 'Iran',
  la: 'Laos',
};
/** Umstrittene Gebiete bleiben weg (keine Politik, SPEC 17.3). */
const OHNE = new Set(['aq', 'eh', 'ps', 'xk', 'tw']);
const LAENDER_LEICHT = new Set(['DE-BY', 'DE-NW', 'DE-BW', 'DE-NI', 'DE-SH', 'DE-MV', 'DE-BE']);

type Eintrag = {
  id: string;
  spiel: 'umrisseFlaggen';
  kategorie: 'Geografie';
  schwierigkeit: 1 | 2 | 3;
  altersstufe: 'familie' | 'standard';
  sprache: 'de';
  tags: string[];
  version: 1;
  motiv: 'land' | 'bundesland' | 'flagge';
  code: string;
  loesung: string;
  aliase: string[];
  /** Lobby: falsche Antworten zum Antippen, die naheliegendsten zuerst (SPEC 6.7, 17.4). */
  falsch: string[];
  pfad?: string;
  svg?: string;
  quelle: string;
};

/** So viele falsche Antworten stehen bei jedem Bild; das Spiel lost drei davon aus. */
const FALSCHE = 6;

/**
 * Flaggen, die sich ähnlich sehen: Sie stehen als falsche Antworten vorn (SPEC 6.7 „sehen
 * ähnlich aus“). Alle anderen falschen Antworten kommen aus der Nachbarschaft.
 */
const AEHNLICHE_FLAGGEN: string[][] = [
  ['nl', 'lu', 'ru', 'fr', 'py', 'hr'],
  ['ie', 'it', 'ci', 'in', 'ne'],
  ['id', 'mc', 'pl', 'sg', 'at'],
  ['ro', 'td', 'ad', 'md', 'be'],
  ['be', 'de'],
  ['au', 'nz', 'fj'],
  ['no', 'is', 'dk', 'se', 'fi'],
  ['co', 'ec', 've'],
  ['at', 'lv', 'pe', 'lb'],
  ['hu', 'bg', 'it', 'ir', 'tj'],
  ['ml', 'gn', 'sn', 'cm', 'gh', 'bf'],
  ['sk', 'si', 'ru', 'rs', 'cz'],
  ['ee', 'bw', 'sl'],
  ['us', 'lr', 'my', 'cl'],
  ['tr', 'tn', 'ma', 'vn', 'cn'],
  ['jp', 'bd', 'kr', 'la'],
  ['ar', 'uy', 'gr', 'il'],
  ['hn', 'ni', 'sv', 'gt'],
  ['ye', 'eg', 'sy', 'iq', 'sd'],
  ['jo', 'sd', 'ae', 'kw', 'ps'],
  ['lt', 'bo', 'et', 'mm'],
  ['th', 'cr', 'kp'],
  ['es', 'ad', 'mk'],
  ['ch', 'dk', 'ge', 'to'],
  ['ca', 'pe', 'lb'],
  ['br', 'pt', 'bo'],
  ['ng', 'sa', 'pk', 'dz'],
  ['ua', 'se', 'kz', 'pw'],
  ['ke', 'mw', 'ss', 'ly'],
  ['za', 'gy', 'tz', 'na'],
  ['cu', 'pr', 'cz', 'ph'],
  ['gb', 'au', 'nz', 'is'],
];

const flaecheKm2 = (f: Feature<Polygon | MultiPolygon> | Polygon) =>
  geoArea(f as never) * ERDRADIUS_KM ** 2;

/** Die Teilflächen eines Landes; ferne kleine Inseln und Außengebiete fallen weg. */
function kernflaechen(geo: Polygon | MultiPolygon): Polygon[] {
  const teile: Polygon[] =
    geo.type === 'Polygon'
      ? [geo]
      : geo.coordinates.map((c) => ({ type: 'Polygon', coordinates: c }) as Polygon);
  const groesste = teile.reduce((a, b) => (flaecheKm2(b) > flaecheKm2(a) ? b : a));
  const mitte = geoCentroid(groesste);
  const gross = flaecheKm2(groesste);
  return teile.filter((t) => {
    if (t === groesste) return true;
    const grad = (geoDistance(mitte, geoCentroid(t)) * 180) / Math.PI;
    const anteil = flaecheKm2(t) / gross;
    // Kleine Inseln nur, wenn sie nah sind (sonst wird das Land winzig, z. B. Portugal mit
    // den Azoren); große Teile bis 25° Abstand, sehr große immer.
    if (anteil > 0.5) return true;
    if (anteil > 0.02) return grad < 25;
    return anteil > 0.002 && grad < 8;
  });
}

/** Douglas-Peucker auf einem Ring in Feld-Koordinaten. */
function vereinfache(punkte: [number, number][], toleranz: number): [number, number][] {
  if (punkte.length < 4) return punkte;
  const abstand = (p: number[], a: number[], b: number[]) => {
    const dx = b[0]! - a[0]!;
    const dy = b[1]! - a[1]!;
    const laenge = Math.hypot(dx, dy);
    if (laenge === 0) return Math.hypot(p[0]! - a[0]!, p[1]! - a[1]!);
    return Math.abs(dy * p[0]! - dx * p[1]! + b[0]! * a[1]! - b[1]! * a[0]!) / laenge;
  };
  const behalten = new Array<boolean>(punkte.length).fill(false);
  behalten[0] = behalten[punkte.length - 1] = true;
  const stapel: [number, number][] = [[0, punkte.length - 1]];
  while (stapel.length > 0) {
    const [von, bis] = stapel.pop()!;
    let max = 0;
    let index = -1;
    for (let i = von + 1; i < bis; i += 1) {
      const d = abstand(punkte[i]!, punkte[von]!, punkte[bis]!);
      if (d > max) {
        max = d;
        index = i;
      }
    }
    if (max > toleranz && index > 0) {
      behalten[index] = true;
      stapel.push([von, index], [index, bis]);
    }
  }
  return punkte.filter((_, i) => behalten[i]);
}

const ringFlaeche = (r: [number, number][]) =>
  Math.abs(
    r.reduce(
      (s, p, i) => s + p[0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * p[1],
      0,
    ) / 2,
  );

/** SVG-Pfad im Feld 100 × 100, flächentreu auf die Mitte des Landes projiziert. */
function pfadVon(teile: Polygon[]): string {
  const multi: MultiPolygon = {
    type: 'MultiPolygon',
    coordinates: teile.map((t) => t.coordinates),
  };
  const [lon, lat] = geoCentroid(multi);
  const projektion = geoAzimuthalEqualArea()
    .rotate([-lon, -lat])
    .fitExtent(
      [
        [4, 4],
        [96, 96],
      ],
      multi,
    );
  const stuecke: string[] = [];
  for (const polygon of multi.coordinates) {
    for (const ring of polygon) {
      const punkte = ring.map((p: Position) => projektion(p as [number, number])!);
      const einfach = vereinfache(punkte, TOLERANZ);
      if (einfach.length < 4 || ringFlaeche(einfach) < 0.4) continue;
      stuecke.push(`M${einfach.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`);
    }
  }
  return stuecke.join('');
}

function namen(code: string): { loesung: string; aliase: string[] } | null {
  const amtlich = countries.getName(code, 'de');
  if (!amtlich || OHNE.has(code)) return null;
  const loesung = KURZNAME[code] ?? amtlich;
  const alle = [
    ...(countries.getName(code, 'de', { select: 'all' }) ?? []),
    ...(countries.getName(code, 'en', { select: 'all' }) ?? []),
  ];
  if (code === 'us') alle.unshift('Vereinigte Staaten', 'Amerika');
  if (code === 'gb') alle.unshift('England', 'Vereinigtes Königreich', 'UK');
  if (code === 'nl') alle.unshift('Holland');
  const aliase = [...new Set([amtlich, ...alle])]
    .filter((n) => n !== loesung && n.length <= 80)
    .slice(0, 12);
  return { loesung, aliase };
}

/** „ruhend“ = Bild nur für Kenner: bleibt im Paket, kommt aber nicht mehr dran (src/content/ruhend.ts). */
type Stufe = 1 | 2 | 3 | 'ruhend';
const basis = (st: Stufe) => {
  const schwierigkeit = st === 'ruhend' ? 3 : st;
  return {
    spiel: 'umrisseFlaggen' as const,
    kategorie: 'Geografie' as const,
    schwierigkeit,
    altersstufe: schwierigkeit <= 2 ? ('familie' as const) : ('standard' as const),
    sprache: 'de' as const,
    tags: st === 'ruhend' ? [RUHEND_TAG] : ([] as string[]),
    version: 1 as const,
  };
};
/**
 * Schwierigkeit je Motiv und Kürzel aus der Neueinstufung (DECISIONS „Schwierigkeit Leicht, Mittel,
 * Schwer“). Fehlt ein Bild dort, gilt die alte Einteilung nach LEICHT und MITTEL.
 */
const STUFEN = JSON.parse(
  readFileSync(join(WURZEL, 'data', 'umrisse', 'stufen.json'), 'utf8'),
) as Record<string, Stufe>;
const stufe = (motiv: Eintrag['motiv'], code: string, sonst: 1 | 2 | 3): Stufe =>
  STUFEN[`${motiv}:${code}`] ?? sonst;
const alteStufe = (code: string): 1 | 2 | 3 => (LEICHT.has(code) ? 1 : MITTEL.has(code) ? 2 : 3);

const eintraege: Omit<Eintrag, 'id'>[] = [];

// Länder-Umrisse
const welt = JSON.parse(
  readFileSync(join(WURZEL, 'node_modules', 'world-atlas', 'countries-50m.json'), 'utf8'),
) as Topology<{ countries: GeometryCollection }>;
const laender = feature(welt, welt.objects.countries) as FeatureCollection<Polygon | MultiPolygon>;
const mitUmriss = new Set<string>();
// Manche Kürzel haben mehrere Teile (z. B. Australien und kleine Außeninseln): der größte zählt.
const proCode = new Map<string, Polygon | MultiPolygon>();
for (const f of laender.features) {
  const code = countries.numericToAlpha2(String(f.id ?? ''))?.toLowerCase();
  if (!code || !f.geometry) continue;
  const bisher = proCode.get(code);
  if (!bisher || flaecheKm2(f.geometry as never) > flaecheKm2(bisher as never)) {
    proCode.set(code, f.geometry);
  }
}
for (const [code, geometrie] of [...proCode].sort(([a], [b]) => a.localeCompare(b))) {
  const n = namen(code);
  if (!n) continue;
  const teile = kernflaechen(geometrie);
  const flaeche = teile.reduce((s, t) => s + flaecheKm2(t), 0);
  if (flaeche < MIN_FLAECHE_KM2 && !LEICHT.has(code)) continue;
  mitUmriss.add(code);
  eintraege.push({
    ...basis(stufe('land', code, alteStufe(code))),
    motiv: 'land',
    code,
    ...n,
    falsch: [],
    pfad: pfadVon(teile),
    quelle: 'Natural Earth (gemeinfrei) über world-atlas',
  });
}

// Bundesländer
const bl = JSON.parse(
  readFileSync(join(WURZEL, 'data', 'umrisse', 'bundeslaender.geojson'), 'utf8'),
) as FeatureCollection<Polygon | MultiPolygon, { name: string; code: string }>;
for (const f of bl.features) {
  const voll = f.properties.name;
  const loesung = voll.replace('Freie Hansestadt ', '');
  const teile =
    f.geometry.type === 'Polygon'
      ? [f.geometry]
      : f.geometry.coordinates.map((c) => ({ type: 'Polygon', coordinates: c }) as Polygon);
  eintraege.push({
    ...basis(stufe('bundesland', f.properties.code, LAENDER_LEICHT.has(f.properties.code) ? 2 : 3)),
    motiv: 'bundesland',
    code: f.properties.code,
    loesung,
    aliase: voll !== loesung ? [voll] : [],
    falsch: [],
    pfad: pfadVon(teile),
    quelle: 'Natural Earth 1:10 Mio. (gemeinfrei)',
  });
}

// Flaggen: nur Länder mit deutschem Namen, ohne sehr detailreiche Wappen.
const flaggenOrdner = join(WURZEL, 'node_modules', 'flag-icons', 'flags', '4x3');
for (const code of Object.keys(countries.getAlpha2Codes())
  .map((c) => c.toLowerCase())
  .sort()) {
  const n = namen(code);
  if (!n) continue;
  let svg: string;
  try {
    svg = readFileSync(join(flaggenOrdner, `${code}.svg`), 'utf8');
  } catch {
    continue;
  }
  svg = svg
    .replace(/<\?xml[^>]*>/, '')
    .replace(/\s+/g, ' ')
    .replace(/> </g, '><')
    .trim();
  // Leichte Flaggen (Spanien, Mexiko) bleiben trotz Wappen drin.
  if (svg.length > FLAGGE_MAX_BYTES && !LEICHT.has(code)) continue;
  // Nur Flaggen von Ländern, die man kennen kann: mit Umriss oder als leichtes/mittleres Land.
  if (!mitUmriss.has(code) && !LEICHT.has(code) && !MITTEL.has(code)) continue;
  eintraege.push({
    ...basis(stufe('flagge', code, alteStufe(code))),
    motiv: 'flagge',
    code,
    ...n,
    falsch: [],
    svg,
    quelle: 'flag-icons (MIT)',
  });
}

// Falsche Antworten für die Lobby: bei Flaggen zuerst ähnliche, sonst die nächsten Nachbarn
// derselben Art (gemessen von Mittelpunkt zu Mittelpunkt). Bundesländer nur untereinander.
const mitte = new Map<string, [number, number]>();
for (const [code, geometrie] of proCode) {
  // Ohne weit entfernte Gebiete, sonst läge Frankreichs Mitte im Atlantik.
  const kern: MultiPolygon = {
    type: 'MultiPolygon',
    coordinates: kernflaechen(geometrie).map((p) => p.coordinates),
  };
  mitte.set(code, geoCentroid(kern));
}
for (const f of bl.features) mitte.set(f.properties.code, geoCentroid(f));
for (const e of eintraege) {
  const andere = eintraege.filter((x) => x.motiv === e.motiv && x.code !== e.code);
  const hier = mitte.get(e.code);
  const nah = [...andere].sort((a, b) => {
    const da = hier && mitte.has(a.code) ? geoDistance(hier, mitte.get(a.code)!) : 9;
    const db = hier && mitte.has(b.code) ? geoDistance(hier, mitte.get(b.code)!) : 9;
    return da - db || a.code.localeCompare(b.code);
  });
  const aehnlich =
    e.motiv === 'flagge'
      ? AEHNLICHE_FLAGGEN.filter((g) => g.includes(e.code))
          .flat()
          .flatMap((code) => andere.filter((x) => x.code === code))
      : [];
  e.falsch = [...new Set([...aehnlich.slice(0, 3), ...nah].map((x) => x.loesung))]
    .filter((name) => name !== e.loesung)
    .slice(0, FALSCHE);
}

const reihenfolge = { land: 0, bundesland: 1, flagge: 2 } as const;
eintraege.sort(
  (a, b) => reihenfolge[a.motiv] - reihenfolge[b.motiv] || a.code.localeCompare(b.code),
);
// IDs sind stabil (SPEC 17.10): Wer schon eine ID hat, behält sie; Neue bekommen die nächste
// freie Nummer. Weggefallene IDs werden nicht neu vergeben.
const alt = new Map<string, string>(
  existsSync(ZIEL)
    ? (JSON.parse(readFileSync(ZIEL, 'utf8')) as Eintrag[]).map((e) => [
        `${e.motiv}:${e.code}`,
        e.id,
      ])
    : [],
);
let naechste = Math.max(0, ...[...alt.values()].map((id) => Number(id.slice(3)))) + 1;
const mitId: Eintrag[] = eintraege.map((e) => ({
  id: alt.get(`${e.motiv}:${e.code}`) ?? `uf-${String(naechste++).padStart(6, '0')}`,
  ...e,
}));
writeFileSync(ZIEL, `${JSON.stringify(mitId, null, 2)}\n`);
const zaehle = (m: string) => mitId.filter((e) => e.motiv === m).length;
console.log(
  `Umrisse & Flaggen: ${zaehle('land')} Länder, ${zaehle('bundesland')} Bundesländer, ${zaehle('flagge')} Flaggen.`,
);
