/**
 * Finale „Alles auf eine Karte“ (SPEC 7): Thema sehen, geheim beliebig viele Chips setzen,
 * eine Frage mit 4 Antworten beantworten. Richtig: + Einsatz, falsch: − Einsatz.
 * Im Ein-Handy-Modus gibt jeder reihum erst seinen Einsatz und dann seine Antwort ab.
 */
import {
  type AktionsKontext,
  offeneSpieler,
  type Rundenlogik,
  type Schritt,
  type Schrittergebnis,
} from '../../engine/minispiel';
import { TIMER_MS } from '../../engine/timer';
import { type ChipAenderung, erfolg, fehler, type SpielerId } from '../../engine/typen';
import type { FinaleFrage } from './inhalt';

export type Aufdeckung = {
  spieler: SpielerId;
  einsatz: number;
  /** Gewählte Antwort (0–3) oder null ohne Antwort. */
  option: number | null;
  richtig: boolean;
  aenderung: number;
};

export type FinaleZustand = {
  teilnehmer: SpielerId[];
  frage: FinaleFrage | null;
  schritt: 'thema' | 'eingabe' | 'aufdecken' | 'fertig';
  /** Geheim bis zum Aufdecken. */
  einsaetze: Record<SpielerId, number>;
  /** Geheim bis zum Aufdecken. null = keine Antwort. */
  antworten: Record<SpielerId, number | null>;
  /** Vom Letzten zum Ersten der Rangliste (SPEC 7). */
  aufdeckung: Aufdeckung[];
};

export type FinaleAktion =
  | { typ: 'einsatz'; spieler: SpielerId; betrag: number }
  | { typ: 'antwort'; spieler: SpielerId; option: number };

/** Was ein Spieler im Schritt „eingabe“ gerade tun muss. */
export function teilschritt(z: FinaleZustand, spieler: SpielerId): 'einsatz' | 'antwort' | null {
  if (z.schritt !== 'eingabe' || !z.teilnehmer.includes(spieler)) return null;
  if (!(spieler in z.einsaetze)) return 'einsatz';
  if (!(spieler in z.antworten)) return 'antwort';
  return null;
}

/** Hilfen für die Knöpfe „Nichts“, „Hälfte“, „Alles“ (SPEC 7). */
export function schnellEinsatz(art: 'nichts' | 'haelfte' | 'alles', chips: number): number {
  if (art === 'nichts') return 0;
  return art === 'alles' ? chips : Math.floor(chips / 2);
}

function aufdecken(z: FinaleZustand, kontext: AktionsKontext): Schrittergebnis<FinaleZustand> {
  const frage = z.frage;
  const chips: Record<SpielerId, number> = {};
  // Vom Letzten zum Ersten: aufsteigend nach Chipstand vor dem Aufdecken.
  const reihenfolge = [...z.teilnehmer].sort(
    (a, b) => (kontext.chips[a] ?? 0) - (kontext.chips[b] ?? 0),
  );
  const aufdeckung = reihenfolge.map((id): Aufdeckung => {
    const option = z.antworten[id] ?? null;
    // Ohne Antwort ist der Einsatz weg wie bei einer falschen Antwort, sonst könnte man ihn durch
    // Abwarten retten (DECISIONS.md „Finale: keine Antwort zählt wie falsch“).
    const einsatz = z.einsaetze[id] ?? 0;
    const richtig = frage !== null && option === frage.richtig;
    const aenderung = einsatz === 0 ? 0 : richtig ? einsatz : -einsatz;
    if (aenderung !== 0) chips[id] = aenderung;
    return { spieler: id, einsatz, option, richtig, aenderung };
  });
  return { zustand: { ...z, schritt: 'aufdecken', aufdeckung }, chips: chips as ChipAenderung };
}

function nachEingabe(z: FinaleZustand, kontext: AktionsKontext): Schrittergebnis<FinaleZustand> {
  return offeneSpieler(z.teilnehmer, z.antworten).length > 0
    ? { zustand: z }
    : aufdecken(z, kontext);
}

function ansicht(z: FinaleZustand) {
  return {
    schritt: z.schritt,
    thema: z.frage?.thema ?? null,
    teilnehmer: z.teilnehmer,
    offen: z.schritt === 'eingabe' ? offeneSpieler(z.teilnehmer, z.antworten) : [],
    // Frage und Antworten sind erst beim Aufdecken für alle sichtbar.
    frage: z.schritt === 'aufdecken' || z.schritt === 'fertig' ? z.frage : null,
    aufdeckung: z.aufdeckung,
  };
}

/** Nur für diesen Spieler: Die Frage sieht er erst, wenn sein Einsatz steht (SPEC 7). */
function eigeneAnsicht(z: FinaleZustand, spieler: SpielerId) {
  const teil = teilschritt(z, spieler);
  return {
    teilschritt: teil,
    eigenerEinsatz: z.einsaetze[spieler] ?? null,
    frage:
      teil === 'antwort' && z.frage ? { frage: z.frage.frage, optionen: z.frage.optionen } : null,
  };
}

export type FinaleAnsicht = ReturnType<typeof ansicht>;
export type FinaleEigenes = ReturnType<typeof eigeneAnsicht>;

export const finale: Rundenlogik<FinaleZustand, FinaleAktion, FinaleFrage> = {
  geheimeSchluessel: ['einsaetze', 'antworten'],

  // Ein Posten pro Spieler: der freie Einsatz, gewonnen oder verloren.
  posten(z) {
    if (z.schritt !== 'aufdecken') return null;
    return Object.fromEntries(
      z.aufdeckung
        .filter((a) => a.aenderung !== 0)
        .map((a) => [a.spieler, [{ art: 'finale', betrag: a.aenderung }]]),
    );
  },

  start(kontext, inhalte) {
    const frage = inhalte[0] ?? null;
    return {
      teilnehmer: kontext.spieler.map((s) => s.id),
      frage,
      schritt: frage ? 'thema' : 'fertig',
      einsaetze: {},
      antworten: {},
      aufdeckung: [],
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'eingabe') {
      return {
        name: 'eingabe',
        offen: offeneSpieler(z.teilnehmer, z.antworten),
        geheim: true,
        timerMs: TIMER_MS.finaleEinsatz,
      };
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
        return erfolg({
          zustand: { ...z, einsaetze: { ...z.einsaetze, [aktion.spieler]: aktion.betrag } },
        });
      }
      case 'antwort': {
        if (teilschritt(z, aktion.spieler) !== 'antwort') return fehler('nicht-offen');
        if (!Number.isInteger(aktion.option) || aktion.option < 0 || aktion.option > 3)
          return fehler('antwort-ungueltig');
        return erfolg(
          nachEingabe(
            { ...z, antworten: { ...z.antworten, [aktion.spieler]: aktion.option } },
            kontext,
          ),
        );
      }
      case 'zeitAbgelaufen': {
        const teil = teilschritt(z, aktion.spieler);
        // Ohne Einsatz gilt 0; die Frage kommt trotzdem (SPEC 4.7).
        if (teil === 'einsatz')
          return erfolg({ zustand: { ...z, einsaetze: { ...z.einsaetze, [aktion.spieler]: 0 } } });
        if (teil === 'antwort')
          return erfolg(
            nachEingabe({ ...z, antworten: { ...z.antworten, [aktion.spieler]: null } }, kontext),
          );
        return fehler('nicht-offen');
      }
      case 'weiter': {
        if (z.schritt === 'thema') return erfolg({ zustand: { ...z, schritt: 'eingabe' } });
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
      antworten: ohne(z.antworten),
      aufdeckung: z.aufdeckung.filter((a) => a.spieler !== spieler),
    };
    return z.schritt === 'eingabe' ? nachEingabe(neu, kontext) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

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
    return {
      name: teil,
      timerMs: teil === 'einsatz' ? TIMER_MS.finaleEinsatz : TIMER_MS.finaleAntwort,
    };
  },

  zufallsAktion(z, kontext, zufall) {
    const spieler = finale.schritt(z).offen[0];
    if (!spieler) return { typ: 'weiter' };
    if (zufall.zahl() < 0.05) return { typ: 'zeitAbgelaufen', spieler };
    if (teilschritt(z, spieler) === 'einsatz') {
      const chips = kontext.chips[spieler] ?? 0;
      const art = zufall.waehle(['nichts', 'haelfte', 'alles', 'frei'] as const);
      const betrag = art === 'frei' ? zufall.ganz(chips + 2) : schnellEinsatz(art, chips);
      return { typ: 'einsatz', spieler, betrag };
    }
    return { typ: 'antwort', spieler, option: zufall.ganz(4) };
  },
};
