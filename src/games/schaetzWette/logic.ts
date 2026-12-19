/**
 * Schätz & Wette (SPEC 6.1): Zahl geheim schätzen, Schätzungen auf dem Zahlenstrahl sehen,
 * Chips auf die Schätzung setzen, die am nächsten dran ist.
 */
import {
  type AktionsKontext,
  kleinste,
  type Minispiel,
  offeneSpieler,
  type Schritt,
  type Schrittergebnis,
} from '../../engine/minispiel';
import { BONUS, WETT_STUFEN, wettErgebnis } from '../../engine/scoring';
import { TIMER_MS } from '../../engine/timer';
import {
  type ChipAenderung,
  type Ergebnis,
  erfolg,
  fehler,
  type Modus,
  type SpielerId,
} from '../../engine/typen';
import type { Zufall } from '../../engine/zufall';
import type { SchaetzFrage } from './inhalt';

export type Wette = { auf: SpielerId | null; einsatz: number };

export type FragenErgebnis = {
  frage: SchaetzFrage;
  schaetzungen: Record<SpielerId, number | null>;
  wetten: Record<SpielerId, Wette | null>;
  /** Besitzer der besten Schätzung(en). */
  gewinner: SpielerId[];
  chips: ChipAenderung;
};

export type SchaetzWetteZustand = {
  teilnehmer: SpielerId[];
  fragen: SchaetzFrage[];
  index: number;
  schritt: 'schaetzen' | 'wetten' | 'aufloesung' | 'fertig';
  /** null = keine Eingabe (SPEC 4.7). */
  schaetzungen: Record<SpielerId, number | null>;
  wetten: Record<SpielerId, Wette | null>;
  ergebnisse: FragenErgebnis[];
};

export type SchaetzWetteAktion =
  | { typ: 'schaetzung'; spieler: SpielerId; wert: number }
  | { typ: 'wette'; spieler: SpielerId; auf: SpielerId | null; einsatz: number };

/** Fragen pro Auftritt: 2, im Ein-Handy-Modus ab 10 Spielern 1 (SPEC 3.5). */
export function fragenAnzahl(spielerzahl: number, modus: Modus): number {
  return modus === 'einHandy' && spielerzahl >= 10 ? 1 : 2;
}

/** Größte erlaubte Schätzung: schützt vor Überläufen in der Anzeige. */
export const SCHAETZUNG_MAX = 999_999_999_999;

function hatSchaetzung(z: SchaetzWetteZustand, id: SpielerId): boolean {
  const wert = z.schaetzungen[id];
  return wert !== undefined && wert !== null;
}

/** Nach allen Schätzungen: Wetten nur, wenn es überhaupt eine Schätzung gibt. */
function nachSchaetzen(z: SchaetzWetteZustand): Schrittergebnis<SchaetzWetteZustand> {
  if (offeneSpieler(z.teilnehmer, z.schaetzungen).length > 0) return { zustand: z };
  const irgendeine = z.teilnehmer.some((id) => hatSchaetzung(z, id));
  if (irgendeine) return { zustand: { ...z, schritt: 'wetten' } };
  return aufloesen({ ...z, wetten: Object.fromEntries(z.teilnehmer.map((id) => [id, null])) });
}

function nachWetten(z: SchaetzWetteZustand): Schrittergebnis<SchaetzWetteZustand> {
  if (offeneSpieler(z.teilnehmer, z.wetten).length > 0) return { zustand: z };
  return aufloesen(z);
}

/** Wertung (SPEC 6.1): geringste Abweichung +100, Wetten auf eine Gewinner-Schätzung zahlen doppelt. */
function aufloesen(z: SchaetzWetteZustand): Schrittergebnis<SchaetzWetteZustand> {
  const frage = z.fragen[z.index];
  if (!frage) return { zustand: { ...z, schritt: 'fertig' } };
  const abweichungen: Record<SpielerId, number> = {};
  for (const id of z.teilnehmer) {
    const wert = z.schaetzungen[id];
    if (wert !== undefined && wert !== null) abweichungen[id] = Math.abs(wert - frage.antwort);
  }
  const gewinner = kleinste(abweichungen);
  const chips: Record<SpielerId, number> = {};
  for (const id of gewinner) chips[id] = (chips[id] ?? 0) + BONUS.besteSchaetzung;
  for (const id of z.teilnehmer) {
    const wette = z.wetten[id];
    if (!wette || wette.einsatz === 0 || wette.auf === null) continue;
    chips[id] = (chips[id] ?? 0) + wettErgebnis(wette.einsatz, gewinner.includes(wette.auf));
  }
  const ergebnis: FragenErgebnis = {
    frage,
    schaetzungen: z.schaetzungen,
    wetten: z.wetten,
    gewinner,
    chips,
  };
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnisse: [...z.ergebnisse, ergebnis] },
    chips,
  };
}

function pruefeWette(
  z: SchaetzWetteZustand,
  spieler: SpielerId,
  auf: SpielerId | null,
  einsatz: number,
  kontext: AktionsKontext,
): string | null {
  if (!(WETT_STUFEN as readonly number[]).includes(einsatz)) return 'einsatz-ungueltig';
  if (einsatz > (kontext.chips[spieler] ?? 0)) return 'zu-wenig-chips';
  if (einsatz > 0 && (auf === null || !hatSchaetzung(z, auf))) return 'ziel-ungueltig';
  return null;
}

/** Ergebnis einer Frage für alle; die Schätzungen sind jetzt aufgedeckt. */
function oeffentlichesErgebnis(z: SchaetzWetteZustand) {
  const letztes = z.ergebnisse[z.ergebnisse.length - 1];
  if (!letztes) return undefined;
  const { schaetzungen, frage, ...rest } = letztes;
  return { ...rest, frage, aufgedeckt: schaetzungen };
}

export const schaetzWette: Minispiel<SchaetzWetteZustand, SchaetzWetteAktion, SchaetzFrage> = {
  id: 'schaetzWette',
  saeule: 'wissen',
  minSpieler: 3,
  langsam: true,
  einstieg: true,
  geheimeSchluessel: ['schaetzungen'],

  inhaltsbedarf: fragenAnzahl,

  start(kontext, inhalte) {
    const anzahl = Math.min(inhalte.length, fragenAnzahl(kontext.spieler.length, kontext.modus));
    return {
      teilnehmer: kontext.spieler.map((s) => s.id),
      fragen: inhalte.slice(0, anzahl),
      index: 0,
      schritt: anzahl > 0 ? 'schaetzen' : 'fertig',
      schaetzungen: {},
      wetten: {},
      ergebnisse: [],
    };
  },

  schritt(z): Schritt {
    switch (z.schritt) {
      case 'schaetzen':
        return {
          name: 'schaetzen',
          offen: offeneSpieler(z.teilnehmer, z.schaetzungen),
          geheim: true,
          timerMs: TIMER_MS.zahlEingeben,
        };
      case 'wetten':
        // Im Ein-Handy-Modus reihum offen (SPEC 6.1).
        return {
          name: 'wetten',
          offen: offeneSpieler(z.teilnehmer, z.wetten),
          geheim: false,
          timerMs: TIMER_MS.wetten,
        };
      default:
        return { name: z.schritt, offen: [], geheim: false, timerMs: null };
    }
  },

  reduce(z, aktion, kontext): Ergebnis<Schrittergebnis<SchaetzWetteZustand>> {
    switch (aktion.typ) {
      case 'schaetzung': {
        if (z.schritt !== 'schaetzen') return fehler('falscher-schritt');
        if (!offeneSpieler(z.teilnehmer, z.schaetzungen).includes(aktion.spieler))
          return fehler('nicht-offen');
        if (!Number.isInteger(aktion.wert) || aktion.wert < 0 || aktion.wert > SCHAETZUNG_MAX)
          return fehler('zahl-ungueltig');
        return erfolg(
          nachSchaetzen({
            ...z,
            schaetzungen: { ...z.schaetzungen, [aktion.spieler]: aktion.wert },
          }),
        );
      }
      case 'wette': {
        if (z.schritt !== 'wetten') return fehler('falscher-schritt');
        if (!offeneSpieler(z.teilnehmer, z.wetten).includes(aktion.spieler))
          return fehler('nicht-offen');
        const grund = pruefeWette(z, aktion.spieler, aktion.auf, aktion.einsatz, kontext);
        if (grund) return fehler(grund);
        const wette: Wette = {
          auf: aktion.einsatz > 0 ? aktion.auf : null,
          einsatz: aktion.einsatz,
        };
        return erfolg(nachWetten({ ...z, wetten: { ...z.wetten, [aktion.spieler]: wette } }));
      }
      case 'zeitAbgelaufen': {
        if (z.schritt === 'schaetzen' && !(aktion.spieler in z.schaetzungen)) {
          if (!z.teilnehmer.includes(aktion.spieler)) return fehler('nicht-offen');
          return erfolg(
            nachSchaetzen({ ...z, schaetzungen: { ...z.schaetzungen, [aktion.spieler]: null } }),
          );
        }
        if (z.schritt === 'wetten' && !(aktion.spieler in z.wetten)) {
          if (!z.teilnehmer.includes(aktion.spieler)) return fehler('nicht-offen');
          return erfolg(nachWetten({ ...z, wetten: { ...z.wetten, [aktion.spieler]: null } }));
        }
        return fehler('nicht-offen');
      }
      case 'weiter': {
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        const naechste = z.index + 1;
        if (naechste >= z.fragen.length) return erfolg({ zustand: { ...z, schritt: 'fertig' } });
        return erfolg({
          zustand: { ...z, index: naechste, schritt: 'schaetzen', schaetzungen: {}, wetten: {} },
        });
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const ohne = <T>(eingaben: Record<SpielerId, T>) =>
      Object.fromEntries(Object.entries(eingaben).filter(([id]) => id !== spieler));
    // Wetten auf seine Schätzung bleiben gültig, seine Schätzung zählt weiter.
    const neu: SchaetzWetteZustand = {
      ...z,
      teilnehmer,
      wetten: ohne(z.wetten),
    };
    if (z.schritt === 'schaetzen') {
      return nachSchaetzen({ ...neu, schaetzungen: ohne(z.schaetzungen) });
    }
    if (z.schritt === 'wetten') return nachWetten(neu);
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const ergebnis of z.ergebnisse) {
      for (const id of ergebnis.gewinner) {
        werte[id] = { ...werte[id], richtigWissen: (werte[id]?.richtigWissen ?? 0) + 1 };
      }
      for (const [id, wette] of Object.entries(ergebnis.wetten)) {
        if (!wette) continue;
        werte[id] = { ...werte[id], einsatzSumme: (werte[id]?.einsatzSumme ?? 0) + wette.einsatz };
      }
    }
    return werte;
  },

  oeffentlich(z) {
    const frage = z.fragen[z.index];
    const basis = {
      schritt: z.schritt,
      index: z.index,
      anzahl: z.fragen.length,
      frage: frage ? { id: frage.id, frage: frage.frage, einheit: frage.einheit } : null,
      offen: schaetzWette.schritt(z).offen,
    };
    // Schätzungen sind erst ab dem Wetten öffentlich (SPEC 6.1 Schritt 2).
    if (z.schritt === 'schaetzen') return basis;
    return {
      ...basis,
      sichtbareSchaetzungen: z.schaetzungen,
      wetten: z.wetten,
      ergebnis: z.schritt === 'aufloesung' ? oeffentlichesErgebnis(z) : undefined,
    };
  },

  privat(z, spieler) {
    return { eigeneSchaetzung: z.schaetzungen[spieler] ?? null };
  },

  zufallsAktion(z, kontext, zufall: Zufall) {
    const schritt = schaetzWette.schritt(z);
    const spieler = schritt.offen[0];
    if (!spieler) return { typ: 'weiter' };
    const wurf = zufall.zahl();
    if (wurf < 0.08) return { typ: 'zeitAbgelaufen', spieler };
    if (z.schritt === 'schaetzen') {
      const antwort = z.fragen[z.index]?.antwort ?? 100;
      // Manchmal ungültig, um die Prüfung zu testen.
      const wert = wurf < 0.12 ? -5 : Math.round(antwort * (0.3 + zufall.zahl() * 1.4));
      return { typ: 'schaetzung', spieler, wert };
    }
    const ziele = z.teilnehmer.filter((id) => hatSchaetzung(z, id));
    const einsatz = zufall.waehle(WETT_STUFEN);
    return {
      typ: 'wette',
      spieler,
      auf: ziele.length > 0 ? zufall.waehle(ziele) : null,
      einsatz: Math.min(einsatz, kontext.chips[spieler] ?? 0) === einsatz ? einsatz : 0,
    };
  },
};
