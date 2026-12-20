/**
 * Paare für „Höher oder tiefer“ aus den Datenreihen unter /data/hoeherOderTiefer (SPEC 17.4).
 * Reines TypeScript ohne Dateizugriff, damit es testbar ist; das Skript
 * `scripts/hoeher-oder-tiefer.ts` liest und schreibt die Dateien.
 *
 * - Zwei Werte eines Paars unterscheiden sich um mindestens 10 % (SPEC 6.3). Bei Jahreszahlen
 *   („Was ist älter?“) zählt das Alter ab dem Bezugsjahr, sonst wären 10 % von 1900 schon 190
 *   Jahre (DECISIONS.md).
 * - Die Schwierigkeit kommt aus dem Verhältnis der Werte und der Bekanntheit der beiden Dinge.
 * - Bestehende Paare behalten ihre ID; neue IDs schließen an.
 */
import type { HoeherOderTieferEintrag } from '../games/hoeherOderTiefer/inhalt';
import type { KATEGORIEN } from './schema';

export type Reihe = {
  reihe: string;
  kuerzel: string;
  frage: string;
  richtung: 'hoeher' | 'tiefer';
  vergleich: 'wert' | 'alter';
  kategorie: (typeof KATEGORIEN)[number];
};

export type Datenwert = {
  id: string;
  name: string;
  wert: number;
  einheit: string;
  quelle: string;
  stand: number;
  bekanntheit: 1 | 2 | 3;
};

/** Mindestverhältnis zwischen den beiden Werten (SPEC 6.3: mindestens 10 % Unterschied). */
export const MIN_VERHAELTNIS = 1.1;
/** Jahr, ab dem bei Jahreszahlen das Alter gerechnet wird. */
export const BEZUGSJAHR = 2026;
/** So oft kommt ein Datenwert höchstens in Paaren vor, damit sich nichts wiederholt. */
export const PAARE_PRO_WERT = 5;
/** So viele Paare pro Datenwert und Reihe werden angestrebt. */
export const PAARE_ZIEL_PRO_WERT = 2;

/** Liest eine CSV-Zeile mit Feldern in doppelten Anführungszeichen. */
export function csvZeile(zeile: string): string[] {
  const felder: string[] = [];
  let feld = '';
  let inAnfuehrung = false;
  for (let i = 0; i < zeile.length; i += 1) {
    const c = zeile[i] as string;
    if (inAnfuehrung) {
      if (c === '"' && zeile[i + 1] === '"') {
        feld += '"';
        i += 1;
      } else if (c === '"') inAnfuehrung = false;
      else feld += c;
    } else if (c === '"') inAnfuehrung = true;
    else if (c === ',') {
      felder.push(feld);
      feld = '';
    } else feld += c;
  }
  felder.push(feld);
  return felder;
}

/** Liest eine Datenreihe (Kopf: id,name,wert,einheit,quelle,stand,bekanntheit). */
export function leseCsv(text: string, datei: string): Datenwert[] {
  const zeilen = text.split(/\r?\n/).filter((z) => z.trim() !== '');
  const kopf = (zeilen.shift() ?? '').trim();
  if (kopf !== 'id,name,wert,einheit,quelle,stand,bekanntheit')
    throw new Error(`${datei}: unerwarteter Kopf „${kopf}“`);
  return zeilen.map((zeile, i) => {
    const f = csvZeile(zeile);
    const [id, name, wert, einheit, quelle, stand, bekanntheit] = f;
    const zahl = Number(wert);
    const bek = Number(bekanntheit);
    if (
      f.length !== 7 ||
      !/^\d{3}$/.test(id ?? '') ||
      !name ||
      !Number.isFinite(zahl) ||
      !einheit ||
      !quelle ||
      !/^\d{4}$/.test(stand ?? '') ||
      ![1, 2, 3].includes(bek)
    )
      throw new Error(`${datei}, Zeile ${i + 2}: ungültig`);
    return {
      id: id as string,
      name: name.trim(),
      wert: zahl,
      einheit: einheit.trim(),
      quelle: quelle.trim(),
      stand: Number(stand),
      bekanntheit: bek as 1 | 2 | 3,
    };
  });
}

/** Der Wert, der verglichen wird: bei Jahreszahlen das Alter. */
export function vergleichswert(
  reihe: Pick<Reihe, 'vergleich'>,
  w: Pick<Datenwert, 'wert'>,
): number {
  return reihe.vergleich === 'alter' ? BEZUGSJAHR - w.wert : w.wert;
}

/** Verhältnis größer zu kleiner; Infinity, wenn ein Wert 0 oder kleiner ist. */
export function verhaeltnis(a: number, b: number): number {
  const klein = Math.min(a, b);
  const gross = Math.max(a, b);
  return klein <= 0 ? Infinity : gross / klein;
}

/** Schwierigkeit 1–3: großer Unterschied leicht, knapper schwer; unbekannte Dinge schwerer. */
export function schwierigkeit(verh: number, bekanntheit: number): 1 | 2 | 3 {
  const nachVerhaeltnis = verh >= 3 ? 1 : verh >= 1.6 ? 2 : 3;
  return Math.max(nachVerhaeltnis, bekanntheit) as 1 | 2 | 3;
}

/** Familie: nur Dinge, die fast jeder kennt, und kein ganz knapper Unterschied. */
export function altersstufe(verh: number, bekanntheit: number): 'familie' | 'standard' {
  return bekanntheit === 1 && verh >= 1.6 ? 'familie' : 'standard';
}

/** Kleiner, deterministischer Zufall aus einem Text (für feste Ergebnisse beim Neuerzeugen). */
function zufallAus(text: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  let s = h >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paarSchluessel(reihe: Reihe, a: Datenwert, b: Datenwert): string {
  const [x, y] = [a.id, b.id].sort();
  return `${reihe.kuerzel}-${x}/${reihe.kuerzel}-${y}`;
}

/** Ein Eintrag aus zwei Datenwerten. Die Seite (a/b) ist fest per Zufall aus dem Schlüssel. */
export function eintragAus(
  reihe: Reihe,
  x: Datenwert,
  y: Datenwert,
  id: string,
  version: number,
): HoeherOderTieferEintrag {
  const paar = paarSchluessel(reihe, x, y);
  const [a, b] = zufallAus(paar)() < 0.5 ? [x, y] : [y, x];
  const verh = verhaeltnis(vergleichswert(reihe, a), vergleichswert(reihe, b));
  const bek = Math.max(a.bekanntheit, b.bekanntheit);
  const quellen = [...new Set([a.quelle, b.quelle])];
  return {
    id,
    spiel: 'hoeherOderTiefer',
    kategorie: reihe.kategorie,
    schwierigkeit: schwierigkeit(verh, bek),
    altersstufe: altersstufe(verh, bek),
    sprache: 'de',
    tags: [],
    reihe: reihe.reihe,
    paar,
    frage: reihe.frage,
    richtung: reihe.richtung,
    einheit: a.einheit,
    a: { name: a.name, wert: a.wert },
    b: { name: b.name, wert: b.wert },
    quelle: quellen.join('; '),
    stand: Math.max(a.stand, b.stand),
    version,
  };
}

/** Alle möglichen Paare einer Reihe mit genug Unterschied. */
export function moeglichePaare(
  reihe: Reihe,
  werte: readonly Datenwert[],
): [Datenwert, Datenwert][] {
  const paare: [Datenwert, Datenwert][] = [];
  for (let i = 0; i < werte.length; i += 1) {
    for (let j = i + 1; j < werte.length; j += 1) {
      const a = werte[i] as Datenwert;
      const b = werte[j] as Datenwert;
      const va = vergleichswert(reihe, a);
      const vb = vergleichswert(reihe, b);
      if (va <= 0 || vb <= 0) continue;
      if (verhaeltnis(va, vb) >= MIN_VERHAELTNIS) paare.push([a, b]);
    }
  }
  return paare;
}

/** Nur die Felder, die sich bei einer Änderung der Daten ändern können. */
function inhaltlich(e: HoeherOderTieferEintrag): string {
  const { id: _id, version: _version, ...rest } = e;
  // Schlüssel sortiert, damit die Reihenfolge in der Datei keine Rolle spielt.
  return JSON.stringify(rest, (_k, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v,
  );
}

/**
 * Erzeugt alle Einträge. Bestehende Paare bleiben mit ID (bei geänderten Daten Version + 1),
 * Paare mit verschwundenen Werten oder zu wenig Unterschied fallen weg. Neue Paare kommen dazu,
 * bis jeder Wert im Schnitt in `PAARE_ZIEL_PRO_WERT` Paaren steckt, abwechselnd aus leichten,
 * mittleren und schweren.
 */
export function erzeugePaare(
  reihen: readonly { reihe: Reihe; werte: readonly Datenwert[] }[],
  bestehend: readonly HoeherOderTieferEintrag[],
  kuerzel = 'hot',
): HoeherOderTieferEintrag[] {
  const altNachPaar = new Map(bestehend.map((e) => [e.paar, e]));
  let naechste = Math.max(0, ...bestehend.map((e) => Number(e.id.split('-')[1] ?? 0))) + 1;
  const neueId = () => `${kuerzel}-${String(naechste++).padStart(6, '0')}`;
  const ergebnis: HoeherOderTieferEintrag[] = [];

  for (const { reihe, werte } of reihen) {
    const zufall = zufallAus(reihe.reihe);
    const kandidaten = moeglichePaare(reihe, werte);
    const nutzung = new Map<string, number>();
    const zaehle = (a: Datenwert, b: Datenwert) => {
      nutzung.set(a.id, (nutzung.get(a.id) ?? 0) + 1);
      nutzung.set(b.id, (nutzung.get(b.id) ?? 0) + 1);
    };
    const gewaehlt = new Set<string>();

    // 1. Bestehende Paare behalten, wenn es sie noch gibt.
    for (const [a, b] of kandidaten) {
      const schluessel = paarSchluessel(reihe, a, b);
      const alt = altNachPaar.get(schluessel);
      if (!alt) continue;
      const neu = eintragAus(reihe, a, b, alt.id, alt.version);
      ergebnis.push(
        inhaltlich(neu) === inhaltlich(alt) ? alt : { ...neu, version: alt.version + 1 },
      );
      gewaehlt.add(schluessel);
      zaehle(a, b);
    }

    // 2. Neue Paare: gemischt, nach Schwierigkeit abwechselnd, jeder Wert nicht zu oft.
    const ziel = werte.length * PAARE_ZIEL_PRO_WERT;
    const eimer: [Datenwert, Datenwert][][] = [[], [], []];
    for (const paar of kandidaten) {
      const [a, b] = paar;
      if (gewaehlt.has(paarSchluessel(reihe, a, b))) continue;
      const verh = verhaeltnis(vergleichswert(reihe, a), vergleichswert(reihe, b));
      eimer[schwierigkeit(verh, Math.max(a.bekanntheit, b.bekanntheit)) - 1]?.push(paar);
    }
    for (const e of eimer) {
      for (let i = e.length - 1; i > 0; i -= 1) {
        const j = Math.floor(zufall() * (i + 1));
        [e[i], e[j]] = [e[j] as [Datenwert, Datenwert], e[i] as [Datenwert, Datenwert]];
      }
    }
    let stufe = 0;
    let leer = 0;
    while (gewaehlt.size < ziel && leer < 3) {
      const e = eimer[stufe % 3] as [Datenwert, Datenwert][];
      stufe += 1;
      const index = e.findIndex(
        ([a, b]) =>
          (nutzung.get(a.id) ?? 0) < PAARE_PRO_WERT && (nutzung.get(b.id) ?? 0) < PAARE_PRO_WERT,
      );
      if (index < 0) {
        leer += 1;
        continue;
      }
      leer = 0;
      const [[a, b]] = e.splice(index, 1) as [[Datenwert, Datenwert]];
      gewaehlt.add(paarSchluessel(reihe, a, b));
      zaehle(a, b);
      ergebnis.push(eintragAus(reihe, a, b, neueId(), 1));
    }
  }
  return ergebnis.sort((x, y) => (x.id < y.id ? -1 : 1));
}
