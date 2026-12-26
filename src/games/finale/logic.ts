/**
 * Finale „Alles auf eine Karte“ (SPEC 7, DECISIONS.md „Finale: Einsatz, Schwierigkeit, drei
 * Fragen“): Jeder setzt geheim beliebig viele Chips und wählt Leicht, Mittel oder Schwer. Dann
 * beantwortet er drei Fragen seiner Stufe, jeder eigene. Jede richtige Antwort bringt einen festen
 * Anteil des Einsatzes dazu, jede falsche kostet genauso viel (`FINALE` in scoring.ts). Mehr als
 * den Einsatz verliert niemand. Im Ein-Handy-Modus ist einer nach dem anderen dran, in der Lobby
 * alle gleichzeitig. Ob eine Antwort stimmt, zeigt erst das Aufdecken.
 */
import {
  type AktionsKontext,
  type Rundenlogik,
  type Schritt,
  type Schrittergebnis,
} from '../../engine/minispiel';
import { FINALE } from '../../engine/scoring';
import { TIMER_MS } from '../../engine/timer';
import { type ChipAenderung, erfolg, fehler, type SpielerId } from '../../engine/typen';
import type { FinaleFrage } from './inhalt';

export type FinaleStufe = 1 | 2 | 3;
export const FINALE_STUFEN: readonly FinaleStufe[] = [1, 2, 3];

/** Eine Frage im Plan, mit der Stufe, für die sie gezogen wurde. */
export type FinaleInhalt = FinaleFrage & { finaleStufe?: FinaleStufe; schwierigkeit?: number };

export type Aufdeckung = {
  spieler: SpielerId;
  einsatz: number;
  stufe: FinaleStufe;
  /** Wie viele der drei Fragen richtig waren. */
  richtig: number;
  aenderung: number;
};

/** Eine beantwortete Frage, für die eigene Lösung nach dem Aufdecken. */
export type FinaleLoesung = {
  frage: string;
  thema: string;
  optionen: readonly string[];
  richtig: number;
  erklaerung: string;
  quelle?: string;
  /** Gewählte Antwort (0–3) oder null ohne Antwort. */
  gewaehlt: number | null;
};

export type FinaleZustand = {
  teilnehmer: SpielerId[];
  /** Fragen je Stufe, geheim. Wer wählt, bekommt die nächsten drei seiner Stufe. */
  fragen: Record<FinaleStufe, FinaleFrage[]>;
  vergeben: Record<FinaleStufe, number>;
  schritt: 'eingabe' | 'aufdecken' | 'fertig';
  /** Geheim bis zum Aufdecken. */
  einsaetze: Record<SpielerId, number>;
  stufen: Record<SpielerId, FinaleStufe>;
  zugeteilt: Record<SpielerId, FinaleFrage[]>;
  /** Geheim bis zum Aufdecken. null = keine Antwort. */
  antworten: Record<SpielerId, (number | null)[]>;
  /**
   * In zufälliger Reihenfolge, beim Start einmal gemischt, damit sie in der Lobby auf allen Handys
   * gleich ist (Lars 25.12.2026, ersetzt „vom Letzten zum Ersten“, SPEC 7).
   */
  aufdeckung: Aufdeckung[];
  /** Beim Start gemischt: in dieser Reihenfolge wird aufgedeckt. Fehlt bei alten Ständen. */
  reihenfolge?: SpielerId[];
  /** So viele Ergebnisse sind schon aufgedeckt, für alle gleich (Lobby: vom Host geführt). */
  aufgedeckt?: number;
};

export type FinaleAktion =
  | { typ: 'einsatz'; spieler: SpielerId; betrag: number; stufe: FinaleStufe }
  | { typ: 'antwort'; spieler: SpielerId; option: number }
  /**
   * Das nächste Ergebnis aufdecken. `bis` ist die Zahl der danach offenen Ergebnisse: Tippen zwei
   * Handys gleichzeitig, zählt es nur einmal.
   */
  | { typ: 'aufdecken'; bis: number };

/** Was ein Spieler im Schritt „eingabe“ gerade tun muss. */
export function teilschritt(z: FinaleZustand, spieler: SpielerId): 'einsatz' | 'antwort' | null {
  if (z.schritt !== 'eingabe' || !z.teilnehmer.includes(spieler)) return null;
  if (!(spieler in z.einsaetze)) return 'einsatz';
  if ((z.antworten[spieler]?.length ?? 0) < FINALE.fragen) return 'antwort';
  return null;
}

/** Die wievielte Frage (0–2) der Spieler gerade beantwortet. */
export function frageNummer(z: FinaleZustand, spieler: SpielerId): number {
  return z.antworten[spieler]?.length ?? 0;
}

/** Hilfen für die Knöpfe „Nichts“, „Hälfte“, „Alles“ (SPEC 7). */
export function schnellEinsatz(art: 'nichts' | 'haelfte' | 'alles', chips: number): number {
  if (art === 'nichts') return 0;
  return art === 'alles' ? chips : Math.floor(chips / 2);
}

/** Was eine Frage bei diesem Einsatz und dieser Stufe bringt oder kostet, auf 5 abgerundet. */
export function betragProFrage(einsatz: number, stufe: FinaleStufe): number {
  const roh = (einsatz * FINALE.prozent[stufe]) / 100;
  return Math.floor(roh / FINALE.abrunden) * FINALE.abrunden;
}

/** Gewinn oder Verlust nach allen Antworten. Verlust höchstens der Einsatz. */
export function finaleAenderung(einsatz: number, stufe: FinaleStufe, richtig: number): number {
  const falsch = FINALE.fragen - richtig;
  return Math.max(-einsatz, betragProFrage(einsatz, stufe) * (richtig - falsch));
}

function offene(z: FinaleZustand): SpielerId[] {
  return z.teilnehmer.filter((id) => teilschritt(z, id) !== null);
}

function anzahlRichtig(z: FinaleZustand, id: SpielerId): number {
  const fragen = z.zugeteilt[id] ?? [];
  return (z.antworten[id] ?? []).filter((a, i) => a !== null && a === fragen[i]?.richtig).length;
}

function aufdecken(z: FinaleZustand, kontext: AktionsKontext): Schrittergebnis<FinaleZustand> {
  const chips: Record<SpielerId, number> = {};
  // In der beim Start gemischten Reihenfolge (Lars 25.12.2026). Alte Stände ohne Reihenfolge:
  // wie früher vom Letzten zum Ersten.
  const reihenfolge = z.reihenfolge
    ? z.reihenfolge.filter((id) => z.teilnehmer.includes(id))
    : [...z.teilnehmer].sort((a, b) => (kontext.chips[a] ?? 0) - (kontext.chips[b] ?? 0));
  const aufdeckung = reihenfolge.map((id): Aufdeckung => {
    // Ohne Antwort zählt eine Frage wie falsch, sonst könnte man den Einsatz durch Abwarten
    // retten (DECISIONS.md „Finale: keine Antwort zählt wie falsch“).
    const einsatz = z.einsaetze[id] ?? 0;
    const stufe = z.stufen[id] ?? FINALE.stufeOhneWahl;
    const richtig = anzahlRichtig(z, id);
    const aenderung = finaleAenderung(einsatz, stufe, richtig);
    if (aenderung !== 0) chips[id] = aenderung;
    return { spieler: id, einsatz, stufe, richtig, aenderung };
  });
  return {
    zustand: { ...z, schritt: 'aufdecken', aufdeckung, aufgedeckt: 0 },
    chips: chips as ChipAenderung,
  };
}

function nachEingabe(z: FinaleZustand, kontext: AktionsKontext): Schrittergebnis<FinaleZustand> {
  return offene(z).length > 0 ? { zustand: z } : aufdecken(z, kontext);
}

/** Teilt die nächsten drei Fragen der Stufe zu. Ist die Stufe aufgebraucht, beginnt sie von vorn. */
function zuteilen(
  z: FinaleZustand,
  stufe: FinaleStufe,
): { fragen: FinaleFrage[]; vergeben: number } {
  const pool =
    z.fragen[stufe].length > 0 ? z.fragen[stufe] : FINALE_STUFEN.map((s) => z.fragen[s]).flat();
  const start = z.vergeben[stufe];
  const fragen =
    pool.length === 0
      ? []
      : Array.from(
          { length: FINALE.fragen },
          (_, i) => pool[(start + i) % pool.length] as FinaleFrage,
        );
  return { fragen, vergeben: start + FINALE.fragen };
}

function waehle(
  z: FinaleZustand,
  spieler: SpielerId,
  betrag: number,
  stufe: FinaleStufe,
): FinaleZustand {
  const { fragen, vergeben } = zuteilen(z, stufe);
  return {
    ...z,
    einsaetze: { ...z.einsaetze, [spieler]: betrag },
    stufen: { ...z.stufen, [spieler]: stufe },
    zugeteilt: { ...z.zugeteilt, [spieler]: fragen },
    antworten: { ...z.antworten, [spieler]: [] },
    vergeben: { ...z.vergeben, [stufe]: vergeben },
  };
}

/** Geht ein Spieler beim Aufdecken, zählt sein Ergebnis nicht mehr mit, wenn es schon offen war. */
function geltendAufgedeckt(z: FinaleZustand, spieler: SpielerId): number {
  const bisher = z.aufgedeckt ?? 0;
  const stelle = z.aufdeckung.findIndex((a) => a.spieler === spieler);
  return stelle >= 0 && stelle < bisher ? bisher - 1 : bisher;
}

function antworte(z: FinaleZustand, spieler: SpielerId, option: number | null): FinaleZustand {
  return {
    ...z,
    antworten: { ...z.antworten, [spieler]: [...(z.antworten[spieler] ?? []), option] },
  };
}

function ansicht(z: FinaleZustand) {
  return {
    schritt: z.schritt,
    teilnehmer: z.teilnehmer,
    offen: z.schritt === 'eingabe' ? offene(z) : [],
    /** Wer schon Einsatz und Stufe gewählt hat und gerade antwortet (für die Wartetexte). */
    antwortend: z.schritt === 'eingabe' ? offene(z).filter((id) => id in z.einsaetze) : [],
    aufdeckung: z.aufdeckung,
    aufgedeckt: z.aufgedeckt ?? 0,
  };
}

/** Nur für diesen Spieler: seine Stufe, die aktuelle Frage und nach dem Aufdecken seine Lösungen. */
function eigeneAnsicht(z: FinaleZustand, spieler: SpielerId) {
  const teil = teilschritt(z, spieler);
  const nummer = frageNummer(z, spieler);
  const aktuell = teil === 'antwort' ? z.zugeteilt[spieler]?.[nummer] : undefined;
  const loesungen: FinaleLoesung[] =
    z.schritt === 'aufdecken' || z.schritt === 'fertig'
      ? (z.zugeteilt[spieler] ?? []).map((f, i) => ({
          frage: f.frage,
          thema: f.thema,
          optionen: f.optionen,
          richtig: f.richtig,
          erklaerung: f.erklaerung,
          ...(f.quelle ? { quelle: f.quelle } : {}),
          gewaehlt: z.antworten[spieler]?.[i] ?? null,
        }))
      : [];
  return {
    teilschritt: teil,
    eigenerEinsatz: z.einsaetze[spieler] ?? null,
    eigeneStufe: z.stufen[spieler] ?? null,
    nummer,
    frage: aktuell
      ? { thema: aktuell.thema, frage: aktuell.frage, optionen: aktuell.optionen }
      : null,
    loesungen,
  };
}

export type FinaleAnsicht = ReturnType<typeof ansicht>;
export type FinaleEigenes = ReturnType<typeof eigeneAnsicht>;

/** Die Fragen aus dem Plan nach Stufen. Ohne Angabe zählt die Schwierigkeit des Eintrags. */
function nachStufen(inhalte: readonly FinaleInhalt[]): Record<FinaleStufe, FinaleFrage[]> {
  const fragen: Record<FinaleStufe, FinaleFrage[]> = { 1: [], 2: [], 3: [] };
  for (const e of inhalte) {
    const roh = e.finaleStufe ?? e.schwierigkeit ?? 2;
    const stufe: FinaleStufe = roh === 1 || roh === 3 ? roh : 2;
    const { finaleStufe: _stufe, ...frage } = e;
    fragen[stufe].push(frage);
  }
  return fragen;
}

export const finale: Rundenlogik<FinaleZustand, FinaleAktion, FinaleInhalt> = {
  geheimeSchluessel: ['einsaetze', 'antworten', 'stufen', 'zugeteilt', 'fragen'],

  // Ein Posten pro Spieler: der Einsatz, gewonnen oder verloren.
  posten(z) {
    if (z.schritt !== 'aufdecken') return null;
    return Object.fromEntries(
      z.aufdeckung
        .filter((a) => a.aenderung !== 0)
        .map((a) => [a.spieler, [{ art: 'finale', betrag: a.aenderung }]]),
    );
  },

  start(kontext, inhalte, zufall) {
    const fragen = nachStufen(inhalte);
    const leer = FINALE_STUFEN.every((s) => fragen[s].length === 0);
    const teilnehmer = kontext.spieler.map((s) => s.id);
    return {
      teilnehmer,
      reihenfolge: zufall.mischen(teilnehmer),
      aufgedeckt: 0,
      fragen,
      vergeben: { 1: 0, 2: 0, 3: 0 },
      schritt: leer ? 'fertig' : 'eingabe',
      einsaetze: {},
      stufen: {},
      zugeteilt: {},
      antworten: {},
      aufdeckung: [],
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'eingabe') {
      return { name: 'eingabe', offen: offene(z), geheim: true, timerMs: TIMER_MS.finaleEinsatz };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext) {
    switch (aktion.typ) {
      case 'einsatz': {
        if (teilschritt(z, aktion.spieler) !== 'einsatz') return fehler('nicht-offen');
        const chips = kontext.chips[aktion.spieler] ?? 0;
        if (!Number.isInteger(aktion.betrag) || aktion.betrag < 0 || aktion.betrag > chips)
          return fehler('einsatz-ungueltig');
        if (!FINALE_STUFEN.includes(aktion.stufe)) return fehler('stufe-ungueltig');
        return erfolg({ zustand: waehle(z, aktion.spieler, aktion.betrag, aktion.stufe) });
      }
      case 'antwort': {
        if (teilschritt(z, aktion.spieler) !== 'antwort') return fehler('nicht-offen');
        if (!Number.isInteger(aktion.option) || aktion.option < 0 || aktion.option > 3)
          return fehler('antwort-ungueltig');
        return erfolg(nachEingabe(antworte(z, aktion.spieler, aktion.option), kontext));
      }
      case 'zeitAbgelaufen': {
        const teil = teilschritt(z, aktion.spieler);
        // Ohne Wahl gilt Einsatz 0 mit Mittel; die Fragen kommen trotzdem (SPEC 4.7).
        if (teil === 'einsatz')
          return erfolg({ zustand: waehle(z, aktion.spieler, 0, FINALE.stufeOhneWahl) });
        if (teil === 'antwort')
          return erfolg(nachEingabe(antworte(z, aktion.spieler, null), kontext));
        return fehler('nicht-offen');
      }
      case 'aufdecken': {
        if (z.schritt !== 'aufdecken') return fehler('falscher-schritt');
        const bisher = z.aufgedeckt ?? 0;
        if (aktion.bis !== bisher + 1 || aktion.bis > z.aufdeckung.length)
          return fehler('schon-aufgedeckt');
        return erfolg({ zustand: { ...z, aufgedeckt: aktion.bis } });
      }
      case 'weiter': {
        if (z.schritt === 'aufdecken') return erfolg({ zustand: { ...z, schritt: 'fertig' } });
        return fehler('falscher-schritt');
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler, kontext) {
    const ohne = <T>(werte: Record<SpielerId, T>) =>
      Object.fromEntries(Object.entries(werte).filter(([id]) => id !== spieler));
    const neu: FinaleZustand = {
      ...z,
      teilnehmer: z.teilnehmer.filter((id) => id !== spieler),
      einsaetze: ohne(z.einsaetze),
      stufen: ohne(z.stufen),
      zugeteilt: ohne(z.zugeteilt),
      antworten: ohne(z.antworten),
      aufdeckung: z.aufdeckung.filter((a) => a.spieler !== spieler),
      ...(z.reihenfolge ? { reihenfolge: z.reihenfolge.filter((id) => id !== spieler) } : {}),
      ...(z.schritt === 'aufdecken' ? { aufgedeckt: geltendAufgedeckt(z, spieler) } : {}),
    };
    return z.schritt === 'eingabe' ? nachEingabe(neu, kontext) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  // Als gesehen gelten nur die Fragen, die jemand bekommen hat (SPEC 17.7).
  gezeigt: (z) => [...new Set(Object.values(z.zugeteilt).flatMap((f) => f.map((e) => e.id)))],

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const a of z.aufdeckung) werte[a.spieler] = { einsatzSumme: a.einsatz };
    return werte;
  },

  oeffentlich: ansicht,
  privat: eigeneAnsicht,

  zug(z, spieler) {
    const teil = teilschritt(z, spieler);
    if (!teil) return null;
    // Jede Frage hat ihren eigenen Zug, damit die Uhr für jede neu läuft.
    return teil === 'einsatz'
      ? { name: 'einsatz', timerMs: TIMER_MS.finaleEinsatz }
      : { name: `frage-${frageNummer(z, spieler)}`, timerMs: TIMER_MS.finaleAntwort };
  },

  zufallsAktion(z, kontext, zufall) {
    const spieler = finale.schritt(z).offen[0];
    if (
      z.schritt === 'aufdecken' &&
      (z.aufgedeckt ?? 0) < z.aufdeckung.length &&
      zufall.zahl() < 0.7
    )
      return { typ: 'aufdecken', bis: (z.aufgedeckt ?? 0) + 1 };
    if (!spieler) return { typ: 'weiter' };
    if (zufall.zahl() < 0.05) return { typ: 'zeitAbgelaufen', spieler };
    if (teilschritt(z, spieler) === 'einsatz') {
      const chips = kontext.chips[spieler] ?? 0;
      const art = zufall.waehle(['nichts', 'haelfte', 'alles', 'frei'] as const);
      const betrag = art === 'frei' ? zufall.ganz(chips + 2) : schnellEinsatz(art, chips);
      return { typ: 'einsatz', spieler, betrag, stufe: zufall.waehle(FINALE_STUFEN) };
    }
    return { typ: 'antwort', spieler, option: zufall.ganz(4) };
  },
};
