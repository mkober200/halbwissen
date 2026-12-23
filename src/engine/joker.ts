/**
 * Joker (SPEC 8, DECISIONS.md „Joker“): Jeder Spieler bekommt zu Beginn der Partie eine Karte und
 * kann sie einmal pro Partie im Joker-Fenster vor einer Runde einsetzen, nie vor dem Finale.
 * Reines TypeScript; die Partie (`partie.ts`) ruft diese Hilfen auf.
 */
import { type Posten, type PostenListe, postenSumme } from './posten';
import type { ChipAenderung, SpielerId } from './typen';
import { Zufall } from './zufall';

export const JOKER_TYPEN = ['zeitHalbieren', 'ergebnisKlauen', 'doppelterEinsatz', 'veto'] as const;
export type JokerTyp = (typeof JOKER_TYPEN)[number];

/** Joker, bei denen man einen Gegner wählt. */
export const JOKER_MIT_ZIEL: ReadonlySet<JokerTyp> = new Set(['zeitHalbieren', 'ergebnisKlauen']);

export type JokerKarte = { typ: JokerTyp; benutzt: boolean };

/** Ein eingesetzter Joker in der laufenden Runde. */
export type JokerEinsatz = {
  typ: JokerTyp;
  spieler: SpielerId;
  /** Gewählter Gegner bei „Zeit halbieren“ und „Ergebnis klauen“. */
  ziel?: SpielerId;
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
): Record<SpielerId, JokerTyp[]> {
  const zufall = new Zufall((seed ^ JOKER_SALZ) >>> 0);
  return Object.fromEntries(spieler.map((id) => [id, zufall.mischen(JOKER_TYPEN)]));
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
export function neueKarte(seed: number, id: SpielerId): JokerKarte {
  let h = seed ^ JOKER_SALZ;
  for (const zeichen of id) h = (Math.imul(h, 31) + zeichen.charCodeAt(0)) >>> 0;
  return { typ: new Zufall(h).waehle(JOKER_TYPEN), benutzt: false };
}

export function neuerJokerZustand(
  spieler: readonly SpielerId[],
  seed: number,
  an: boolean,
): JokerZustand {
  return {
    an,
    vorgestellt: !an,
    karten: {},
    haende: an ? teileHaendeAus(spieler, seed) : {},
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

/** Wessen Gewinne und Verluste in dieser Runde doppelt zählen. */
export function doppelterEinsatz(
  joker: Pick<JokerZustand, 'runde'> | undefined,
): ReadonlySet<SpielerId> {
  return new Set(
    (joker?.runde ?? []).filter((e) => e.typ === 'doppelterEinsatz').map((e) => e.spieler),
  );
}

/**
 * Ergebnis klauen (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“): Wer wessen
 * Ergebnis klaut, Dieb → Gegner. Der Dieb spielt die Runde nicht mit und schaut nur zu.
 */
export function klauPaare(
  joker: Pick<JokerZustand, 'runde'> | undefined,
): Record<SpielerId, SpielerId> {
  return Object.fromEntries(
    (joker?.runde ?? [])
      .filter((e) => e.typ === 'ergebnisKlauen' && e.ziel)
      .map((e) => [e.spieler, e.ziel!]),
  );
}

/** Wetten bleiben bei jedem selbst: Diese Posten zählen beim Ergebnis klauen nicht mit. */
const WETT_POSTEN: ReadonlySet<string> = new Set([
  'wetteGewonnen',
  'wetteVerloren',
  'wetteZurueck',
]);

/**
 * Die Spielchips eines Spielers in einem Schritt, ohne seine Wetten. Ohne passende Posten zählt
 * die ganze Änderung.
 */
export function spielChipsOhneWetten(roh: number, posten?: readonly Posten[] | null): number {
  if (!posten || posten.length === 0 || postenSumme(posten) !== roh) return roh;
  return posten.reduce((summe, p) => summe + (WETT_POSTEN.has(p.art) ? 0 : p.betrag), 0);
}

/**
 * Ergebnis klauen: Jeder Dieb bekommt in jedem Schritt genau die Spielchips seines Gegners dazu,
 * ohne dessen Wetten. Dem Gegner und allen anderen nimmt das nichts weg.
 */
export function mitGeklautemErgebnis(
  chips: ChipAenderung | undefined,
  paare: Readonly<Record<SpielerId, SpielerId>>,
  posten?: PostenListe | null,
): ChipAenderung | undefined {
  if (!chips || Object.keys(paare).length === 0) return chips;
  const neu: Record<SpielerId, number> = { ...chips };
  for (const [dieb, ziel] of Object.entries(paare)) {
    const roh = chips[ziel];
    if (!roh) continue;
    const beute = spielChipsOhneWetten(roh, posten?.[ziel]);
    if (beute !== 0) neu[dieb] = (neu[dieb] ?? 0) + beute;
  }
  return neu;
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
