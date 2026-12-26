/**
 * Joker (SPEC 8, DECISIONS.md „Joker“): Jeder Spieler bekommt zu Beginn der Partie eine Karte und
 * kann sie einmal pro Partie im Joker-Fenster vor einer Runde einsetzen, nie vor dem Finale.
 * Reines TypeScript; die Partie (`partie.ts`) ruft diese Hilfen auf.
 */
import { type Posten, type PostenListe, postenSumme } from './posten';
import { TASCHENDIEB } from './scoring';
import { ab5 } from './staffel';
import type { ChipAenderung, SpielerId } from './typen';
import { Zufall } from './zufall';

export const JOKER_TYPEN = ['zeitHalbieren', 'taschendieb', 'doppelterEinsatz', 'veto'] as const;
export type JokerTyp = (typeof JOKER_TYPEN)[number];

/** Joker, bei denen man einen Gegner wählt. */
export const JOKER_MIT_ZIEL: ReadonlySet<JokerTyp> = new Set(['zeitHalbieren', 'taschendieb']);

export type JokerKarte = { typ: JokerTyp; benutzt: boolean };

/** Ein eingesetzter Joker in der laufenden Runde. */
export type JokerEinsatz = {
  typ: JokerTyp;
  spieler: SpielerId;
  /** Gewählter Gegner bei „Zeit halbieren“ und „Taschendieb“. */
  ziel?: SpielerId;
  /** Taschendieb: so viele Chips hat der Dieb am Ende der Runde bekommen. */
  beute?: number;
  /**
   * Taschendieb: Am Ende der Runde war der Dieb oder sein Ziel nicht mehr im Spiel (ausgesetzt
   * oder entfernt). Dann gibt es keine Beute, und der Zwischenstand sagt, warum (Lobby-Test
   * 26.12., B22).
   */
  ausgefallen?: 'dieb' | 'ziel';
  /** Bei „Veto“: welches Spiel ersetzt wurde und durch welches. */
  vorher?: string;
  nachher?: string;
};

export type JokerZustand = {
  /** Hausregel „Joker an/aus“ (SPEC 8, 15.2). */
  an: boolean;
  /** Die kurze Erklärung zu Beginn der Partie wurde gezeigt (DECISIONS.md). */
  vorgestellt: boolean;
  karten: Record<SpielerId, JokerKarte>;
  /** Die vier verdeckten Karten pro Spieler, aus denen er seinen Joker zieht. */
  haende: Record<SpielerId, JokerTyp[]>;
  /** Eingesetzt für die anstehende bzw. laufende Runde. */
  runde: JokerEinsatz[];
};

/** Mit dem Seed der Partie, aber eigenem Zufall: die übrige Partie bleibt unverändert. */
const JOKER_SALZ = 0x4a4f4b;

/**
 * Jeder Spieler bekommt die vier Joker verdeckt und gemischt vorgelegt und tippt eine Karte an
 * (DECISIONS.md „Joker ziehen“). Die Reihenfolge hängt nur am Seed der Partie.
 */
export function teileHaendeAus(
  spieler: readonly SpielerId[],
  seed: number,
  erlaubt: readonly JokerTyp[] = JOKER_TYPEN,
): Record<SpielerId, JokerTyp[]> {
  const zufall = new Zufall((seed ^ JOKER_SALZ) >>> 0);
  // Nur Joker, die in mindestens einem geplanten Spiel gehen (Vorschlag 3 des Prüfberichts).
  // Sind es weniger als vier, liegen manche doppelt in der Hand; es bleiben vier Karten.
  const typen = erlaubt.length > 0 ? erlaubt : JOKER_TYPEN;
  return Object.fromEntries(
    spieler.map((id) => {
      const hand = zufall.mischen(typen);
      while (hand.length < JOKER_TYPEN.length) hand.push(zufall.waehle(typen));
      return [id, hand];
    }),
  );
}

/** Für Tests und „Los geht’s“ ohne Ziehen: die erste verdeckte Karte. */
export function ziehe(joker: JokerZustand, spieler: SpielerId, index: number): JokerZustand {
  const hand = joker.haende[spieler];
  const typ = hand?.[index];
  if (!typ || joker.karten[spieler]) return joker;
  return { ...joker, karten: { ...joker.karten, [spieler]: { typ, benutzt: false } } };
}

/** Wer noch keinen Joker gezogen hat, in der Reihenfolge der Spieler. */
export function nochZiehen(joker: JokerZustand, spieler: readonly SpielerId[]): SpielerId[] {
  if (!joker.an) return [];
  return spieler.filter((id) => joker.haende[id] && !joker.karten[id]);
}

/** Ein Spieler, der während der Partie dazukommt, zieht eine zufällige Karte. */
export function neueKarte(
  seed: number,
  id: SpielerId,
  erlaubt: readonly JokerTyp[] = JOKER_TYPEN,
): JokerKarte {
  let h = seed ^ JOKER_SALZ;
  for (const zeichen of id) h = (Math.imul(h, 31) + zeichen.charCodeAt(0)) >>> 0;
  return {
    typ: new Zufall(h).waehle(erlaubt.length > 0 ? erlaubt : JOKER_TYPEN),
    benutzt: false,
  };
}

export function neuerJokerZustand(
  spieler: readonly SpielerId[],
  seed: number,
  an: boolean,
  erlaubt: readonly JokerTyp[] = JOKER_TYPEN,
): JokerZustand {
  return {
    an,
    vorgestellt: !an,
    karten: {},
    haende: an ? teileHaendeAus(spieler, seed, erlaubt) : {},
    runde: [],
  };
}

/** Wer in dieser Runde nur die halbe Zeit hat. */
export function halbierteZeit(
  joker: Pick<JokerZustand, 'runde'> | undefined,
): ReadonlySet<SpielerId> {
  return new Set(
    (joker?.runde ?? []).filter((e) => e.typ === 'zeitHalbieren' && e.ziel).map((e) => e.ziel!),
  );
}

/**
 * Wer wessen Zeit halbiert hat: Ziel → wer den Joker eingesetzt hat. Für den Hinweis an den
 * Getroffenen (DECISIONS.md „Entscheidungen nach dem Lobby-Test“).
 */
export function zeitHalbiertVon(
  joker: Pick<JokerZustand, 'runde'> | undefined,
): ReadonlyMap<SpielerId, SpielerId> {
  return new Map(
    (joker?.runde ?? [])
      .filter((e) => e.typ === 'zeitHalbieren' && e.ziel)
      .map((e) => [e.ziel!, e.spieler] as const),
  );
}

/** Wessen Gewinne und Verluste in dieser Runde doppelt zählen. */
export function doppelterEinsatz(
  joker: Pick<JokerZustand, 'runde'> | undefined,
): ReadonlySet<SpielerId> {
  return new Set(
    (joker?.runde ?? []).filter((e) => e.typ === 'doppelterEinsatz').map((e) => e.spieler),
  );
}

/**
 * Taschendieb (DECISIONS.md „Joker: Taschendieb statt Ergebnis klauen“): Wer wen bestiehlt,
 * Dieb → Ziel. Alle spielen ganz normal mit.
 */
export function diebPaare(
  joker: Pick<JokerZustand, 'runde'> | undefined,
): Record<SpielerId, SpielerId> {
  return Object.fromEntries(
    (joker?.runde ?? [])
      .filter((e) => e.typ === 'taschendieb' && e.ziel)
      .map((e) => [e.spieler, e.ziel!]),
  );
}

/**
 * Taschendieb am Ende einer Runde: Gewinnt das Ziel Chips (alles zusammen, auch Wetten und
 * „Doppelter Einsatz“), nimmt ihm der Dieb die Hälfte weg, höchstens 300. Mehrere Diebe beim selben
 * Ziel teilen sich diese Hälfte, ein Rest bleibt beim Ziel. Hat das Ziel nichts gewonnen oder
 * verloren, passiert nichts. Was ein Dieb selbst erbeutet, wird ihm nicht weiter gestohlen.
 *
 * `gewinn`: was jeder in der Runde gewonnen hat. Ergebnis: die Chip-Änderung und die Beute je Dieb.
 */
export function taschendiebBeute(
  gewinn: Readonly<Record<SpielerId, number>>,
  paare: Readonly<Record<SpielerId, SpielerId>>,
): { chips: Record<SpielerId, number>; beute: Record<SpielerId, number> } {
  const chips: Record<SpielerId, number> = {};
  const beute: Record<SpielerId, number> = {};
  const diebeNach = new Map<SpielerId, SpielerId[]>();
  for (const [dieb, ziel] of Object.entries(paare)) {
    beute[dieb] = 0;
    diebeNach.set(ziel, [...(diebeNach.get(ziel) ?? []), dieb]);
  }
  for (const [ziel, diebe] of diebeNach) {
    const plus = gewinn[ziel] ?? 0;
    if (plus <= 0) continue;
    // Immer auf 5 abgerundet (DECISIONS.md „Chips: Gleichstand teilt die belegten Plätze, immer
    // auf 5 abrunden“).
    const gesamt = Math.min(ab5(plus * TASCHENDIEB.anteil), TASCHENDIEB.hoechstens);
    const jeder = ab5(gesamt / diebe.length);
    if (jeder <= 0) continue;
    chips[ziel] = (chips[ziel] ?? 0) - jeder * diebe.length;
    for (const dieb of diebe) {
      chips[dieb] = (chips[dieb] ?? 0) + jeder;
      beute[dieb] = jeder;
    }
  }
  return { chips, beute };
}

/** Ein Diebstahl der Runde, wie ihn der Zwischenstand zeigt. */
export type Diebstahl = { dieb: SpielerId; ziel: SpielerId; beute: number };

/** Die Diebstähle der Runde in der Reihenfolge, in der die Joker eingesetzt wurden. */
export function diebstaehle(runde: readonly JokerEinsatz[]): Diebstahl[] {
  return runde
    .filter((e) => e.typ === 'taschendieb' && e.ziel !== undefined)
    .map((e) => ({ dieb: e.spieler, ziel: e.ziel!, beute: e.beute ?? 0 }));
}

/**
 * Die Diebstähle, die der Zwischenstand als Szene zeigt: nur unter Spielern, die noch mitspielen.
 * Der Host der Lobby wartet so lange, bevor der Zwischenstand weitergeht.
 */
export function diebeImZwischenstand(z: {
  spieler: readonly { id: SpielerId }[];
  joker: { runde: readonly JokerEinsatz[] };
}): Diebstahl[] {
  const anwesend = new Set(z.spieler.map((s) => s.id));
  return diebstaehle(z.joker.runde).filter((d) => anwesend.has(d.dieb) && anwesend.has(d.ziel));
}

/**
 * Chipstände für die Taschendieb-Szene im Zwischenstand: `chips` sind die Stände nach allen
 * Diebstählen. Jeder Diebstahl hat zwei Schritte: Erst verliert das Ziel die Beute, dann bekommt
 * der Dieb sie. Mit `schritte` erledigten Schritten wird der Rest zurückgerechnet; 0 zeigt die
 * Stände direkt nach dem Spiel.
 */
export function chipsWaehrendDiebstahl(
  chips: Readonly<Record<SpielerId, number>>,
  liste: readonly Diebstahl[],
  schritte: number,
): Record<SpielerId, number> {
  const ergebnis = { ...chips };
  liste.forEach((d, i) => {
    if (schritte < 2 * i + 1 && d.ziel in ergebnis)
      ergebnis[d.ziel] = (ergebnis[d.ziel] ?? 0) + d.beute;
    if (schritte < 2 * i + 2 && d.dieb in ergebnis)
      ergebnis[d.dieb] = (ergebnis[d.dieb] ?? 0) - d.beute;
  });
  return ergebnis;
}

/** Timer eines Spielers mit „Zeit halbieren“: halbe Zeit, auf ganze Sekunden aufgerundet. */
export function jokerTimer(
  timerMs: number | null,
  spieler: SpielerId,
  halbiert: ReadonlySet<SpielerId>,
): number | null {
  if (timerMs === null || !halbiert.has(spieler)) return timerMs;
  return Math.ceil(timerMs / 2 / 1000) * 1000;
}

/**
 * Doppelter Einsatz (DECISIONS.md „Doppelter Einsatz: Gewinn doppelt, Verlust einfach“ und
 * „Doppelter Einsatz: jeder Gewinn doppelt“): So viel kommt für einen Spieler zu seiner
 * Chip-Änderung `roh` dazu. Jeder Posten mit Plus zählt doppelt, jeder mit Minus einfach. Ein
 * Abzug „höchstens“ verringert den Gewinn. Beispiel: beste Schätzung +150 und Wette verloren −100
 * ergibt +300 − 100 = +200, also 150 dazu. Ohne passende Posten zählt die Summe, wenn sie im Plus
 * ist.
 */
export function jokerZusatz(roh: number, posten?: readonly Posten[] | null): number {
  if (!posten || posten.length === 0 || postenSumme(posten) !== roh) return Math.max(0, roh);
  const gewinn = posten.reduce(
    (summe, p) => summe + (p.betrag > 0 || p.art === 'hoechstens' ? p.betrag : 0),
    0,
  );
  return Math.max(0, gewinn);
}

/**
 * Wendet „Doppelter Einsatz“ auf die Chip-Änderung eines Schritts an (siehe `jokerZusatz`).
 * `posten`: die Posten der Auflösung, die dieser Schritt zeigt.
 */
export function verdopple(
  chips: ChipAenderung | undefined,
  doppelt: ReadonlySet<SpielerId>,
  posten?: PostenListe | null,
): ChipAenderung | undefined {
  if (!chips || doppelt.size === 0) return chips;
  return Object.fromEntries(
    Object.entries(chips).map(([id, delta]) => [
      id,
      doppelt.has(id) ? delta + jokerZusatz(delta, posten?.[id]) : delta,
    ]),
  );
}

/**
 * Antwort klauen: Nach der Eingabephase ersetzt die Eingabe des Gegners die eigene. Hat der
 * Gegner nichts eingegeben oder ist er nicht mehr dabei, bleibt die eigene (DECISIONS.md).
 * Es zählen immer die ursprünglichen Eingaben, auch wenn zwei sich gegenseitig beklauen.
 */
export function mitGeklautem<T>(
  eingaben: Readonly<Record<SpielerId, T>>,
  klauen: Readonly<Record<SpielerId, SpielerId>> | undefined,
  hatEingabe: (wert: T | undefined) => boolean,
): Record<SpielerId, T> {
  const ergebnis: Record<SpielerId, T> = { ...eingaben };
  for (const [dieb, opfer] of Object.entries(klauen ?? {})) {
    if (!(dieb in eingaben)) continue;
    const geklaut = eingaben[opfer];
    if (hatEingabe(geklaut)) ergebnis[dieb] = geklaut as T;
  }
  return ergebnis;
}
