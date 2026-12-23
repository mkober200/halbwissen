/**
 * Posten einer Auflösung (DECISIONS.md „Info-Knopf: Chips nach Posten“): woraus sich die Chips
 * eines Spielers in einer Auflösung zusammensetzen, zum Beispiel „Platz 1 +150“ und „Wette auf
 * Mia verloren −160“. Die Summe der Posten ist genau die Chip-Änderung, die das Spiel meldet
 * (Prüfung in Tests und Simulation). Texte stehen nicht hier, sondern in `partie.posten.<art>`.
 */
import type { WettEintrag } from './scoring';
import { einsatzZurueck, type Siegerwette } from './siegerwette';
import type { Staffelwertung } from './staffel';
import type { ChipAenderung, SpielerId } from './typen';

export type PostenArt =
  /** Platz in einem Skill-Spiel oder beste Antwort (Staffel); `anzahl` = Platz. */
  | 'platz'
  /** Wette auf `ziel` (oder ohne Ziel, z. B. „Glaub ich nicht“) gewonnen: +Einsatz. */
  | 'wetteGewonnen'
  /** Wette verloren: −Einsatz. */
  | 'wetteVerloren'
  /** Gleichstand an der Spitze: Einsatz zurück, ±0. */
  | 'wetteZurueck'
  /** Wer von uns …?: richtig getippt, wer die meisten Stimmen bekommt. */
  | 'richtigerTipp'
  /** Ganz ehrlich: Anzahl genau getroffen. */
  | 'genau'
  /** Ganz ehrlich: um eins daneben. */
  | 'umEins'
  /** Glaubst du mir?: `anzahl` Spieler reingelegt. */
  | 'reingelegt'
  /** Kennst du mich?: `anzahl` Spieler haben richtig getippt. */
  | 'erkannt'
  /** Fachgebiet: `anzahl` richtige Antworten. */
  | 'richtigeAntworten'
  /** Wundertüte: Inhalt der gekauften Tüte. */
  | 'tuete'
  /** Wundertüte: das eigene Gebot. */
  | 'gebot'
  /** Reaktion: Duell gewonnen. */
  | 'duell'
  /** Emoji-Rätsel, Umrisse & Flaggen, Summen: `anzahl` Treffer. */
  | 'treffer'
  /** Umrisse & Flaggen in der Lobby: Tempobonus für eine schnelle richtige Antwort. */
  | 'tempo'
  /** Summen: `anzahl` Mitspieler haben den eigenen Song erkannt. */
  | 'erraten'
  /** Emoji-Botschaft: `anzahl` eigene Botschaften wurden erraten. */
  | 'botschaftErraten'
  /** Top-10-Liste: `anzahl` gefundene Antworten. */
  | 'gefunden'
  /** Exot: Antwort, die sonst niemand hatte. */
  | 'einzigartig'
  /** Exot: richtige Antwort, die auch andere hatten. */
  | 'richtigDoppelt'
  /** Erfundene Wahrheit: den echten Begriff erkannt. */
  | 'wahrErkannt'
  /** Erfundene Wahrheit: `anzahl` Spieler sind auf die eigene Erfindung reingefallen. */
  | 'reingefallen'
  /** Einer Meinung: `anzahl` andere hatten dieselbe Antwort. */
  | 'gleicheAntwort'
  /** Abzug, weil ein Spiel höchstens so viele Chips pro Auftritt bringt; `anzahl` = Höchstwert. */
  | 'hoechstens'
  /** Fünf Hinweise: richtig nach Hinweis `anzahl`. */
  | 'nachHinweis'
  /** Fünf Hinweise: falsch geraten. */
  | 'falschGeraten'
  /** Ich trau mir das zu: Gebot von `anzahl` Antworten geschafft. */
  | 'gebotGeschafft'
  /** Ich trau mir das zu: Gebot von `anzahl` Antworten verfehlt. */
  | 'gebotVerfehlt'
  /** Halbe-halbe: Alle in der Gruppe haben geteilt. */
  | 'geteilt'
  /** Halbe-halbe: als Einziger genommen, den ganzen Topf bekommen. */
  | 'genommen'
  /** Der Topf: Anteil aus allen Runden zusammen. */
  | 'anteil'
  /** Der Topf: selbst eingezahlt, alle Runden zusammen. */
  | 'eingezahlt'
  /** Finale: freier Einsatz gewonnen oder verloren (`betrag` positiv oder negativ). */
  | 'finale';

export type Posten = {
  art: PostenArt;
  betrag: number;
  /** Wette: auf wen gesetzt wurde. */
  ziel?: SpielerId;
  /** Platz, Anzahl Treffer oder Höchstwert, je nach `art`. */
  anzahl?: number;
  /** So oft kam dieser Posten vor (z. B. zweimal Platz 1 in zwei Rätseln), Betrag zusammen. */
  mal?: number;
};

/** Posten pro Spieler. Wer fehlt, hat keine Posten. */
export type PostenListe = Readonly<Record<SpielerId, readonly Posten[]>>;

/** Summe einiger Posten. */
export function postenSumme(posten: readonly Posten[] | undefined): number {
  return (posten ?? []).reduce((summe, p) => summe + p.betrag, 0);
}

/** Mehrere Postenlisten zu einer: pro Spieler in der Reihenfolge der Listen. */
export function fuegePostenZusammen(
  ...listen: readonly (PostenListe | undefined)[]
): Record<SpielerId, Posten[]> {
  const ergebnis: Record<SpielerId, Posten[]> = {};
  for (const liste of listen) {
    if (!liste) continue;
    for (const [id, posten] of Object.entries(liste)) {
      if (posten.length === 0) continue;
      ergebnis[id] = [...(ergebnis[id] ?? []), ...posten];
    }
  }
  return ergebnis;
}

/**
 * Gleiche Posten zusammenfassen (gleiche Art, Anzahl und Ziel): Beträge addiert, `mal` zählt mit.
 * Für Übersichten über mehrere Durchgänge, z. B. alle Rätsel eines Auftritts.
 */
export function buendele(posten: readonly Posten[]): Posten[] {
  const ergebnis: Posten[] = [];
  for (const p of posten) {
    const gleich = ergebnis.find(
      (e) => e.art === p.art && e.anzahl === p.anzahl && e.ziel === p.ziel,
    );
    if (gleich) {
      gleich.betrag += p.betrag;
      gleich.mal = (gleich.mal ?? 1) + (p.mal ?? 1);
    } else {
      ergebnis.push({ ...p });
    }
  }
  return ergebnis;
}

/** Alle Postenlisten mehrerer Durchgänge, pro Spieler gebündelt (siehe `buendele`). */
export function buendeleListen(
  listen: readonly (PostenListe | undefined)[],
): Record<SpielerId, Posten[]> {
  const alle = fuegePostenZusammen(...listen);
  return Object.fromEntries(Object.entries(alle).map(([id, posten]) => [id, buendele(posten)]));
}

/** Ein Posten pro Spieler mit Betrag ungleich 0, z. B. aus einem Bonus-Record. */
export function bonusPosten(
  bonus: ChipAenderung,
  art: PostenArt,
  anzahl?: (id: SpielerId) => number | undefined,
): Record<SpielerId, Posten[]> {
  const ergebnis: Record<SpielerId, Posten[]> = {};
  for (const [id, betrag] of Object.entries(bonus)) {
    if (!betrag) continue;
    const n = anzahl?.(id);
    ergebnis[id] = [n === undefined ? { art, betrag } : { art, betrag, anzahl: n }];
  }
  return ergebnis;
}

/** Plätze einer Staffelwertung: wer Chips bekommt, bekommt den Posten „Platz N“. */
export function staffelPosten(staffel: Staffelwertung): Record<SpielerId, Posten[]> {
  return bonusPosten(staffel.bonus, 'platz', (id) => staffel.platz[id]);
}

/** Die Posten zu `werteSiegerwetten`: gewonnen, verloren oder bei Gleichstand zurück. */
export function siegerwettenPosten(
  wetten: Readonly<Record<SpielerId, Siegerwette | null | undefined>>,
  vorn: readonly SpielerId[],
  geklaut?: Readonly<Record<SpielerId, SpielerId>>,
): Record<SpielerId, Posten[]> {
  const ergebnis: Record<SpielerId, Posten[]> = {};
  for (const [id, wette] of Object.entries(wetten)) {
    if (!wette || wette.einsatz <= 0 || wette.auf === null) continue;
    const ziel = wette.auf;
    if (einsatzZurueck(wette, vorn, geklaut)) {
      ergebnis[id] = [{ art: 'wetteZurueck', betrag: 0, ziel }];
    } else if (vorn.includes(ziel)) {
      ergebnis[id] = [{ art: 'wetteGewonnen', betrag: wette.einsatz, ziel }];
    } else {
      ergebnis[id] = [{ art: 'wetteVerloren', betrag: -wette.einsatz, ziel }];
    }
  }
  return ergebnis;
}

/** Die Posten zu `werteWetten` (Wetten ohne Spieler als Ziel, z. B. „Glaub ich“). */
export function wettPosten(
  eintraege: readonly (WettEintrag & { ziel?: SpielerId })[],
): Record<SpielerId, Posten[]> {
  const ergebnis: Record<SpielerId, Posten[]> = {};
  for (const e of eintraege) {
    if (e.einsatz <= 0) continue;
    const posten: Posten = e.richtig
      ? { art: 'wetteGewonnen', betrag: e.einsatz }
      : { art: 'wetteVerloren', betrag: -e.einsatz };
    if (e.ziel !== undefined) posten.ziel = e.ziel;
    ergebnis[e.spieler] = [...(ergebnis[e.spieler] ?? []), posten];
  }
  return ergebnis;
}

/**
 * Ein Bonus, der pro Auftritt gedeckelt ist: Posten mit dem vollen Betrag und, falls nötig,
 * ein Abzug „höchstens N“, damit die Summe stimmt.
 */
export function gedeckelterPosten(posten: Posten, hoechstens: number): Posten[] {
  if (posten.betrag <= hoechstens) return [posten];
  return [posten, { art: 'hoechstens', betrag: hoechstens - posten.betrag, anzahl: hoechstens }];
}

/**
 * Stimmen Posten und Chip-Änderung überein? Für Tests und die Simulation. Gibt den ersten
 * Spieler zurück, bei dem die Summe nicht passt, sonst null.
 */
export function postenAbweichung(
  chips: ChipAenderung | undefined,
  posten: PostenListe | null | undefined,
): SpielerId | null {
  const ids = new Set([...Object.keys(chips ?? {}), ...Object.keys(posten ?? {})]);
  for (const id of ids) {
    if ((chips?.[id] ?? 0) !== postenSumme(posten?.[id])) return id;
  }
  return null;
}
