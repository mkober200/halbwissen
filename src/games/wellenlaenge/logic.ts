/**
 * Wellenlänge (SPEC 6.12): Ein Hinweisgeber sieht geheim ein Ziel auf einer Skala (5–95 von
 * 0–100) und sagt laut genau einen Begriff. Die anderen stellen den Zeiger ein. Je näher am
 * Ziel, desto mehr Chips, für Rater und Hinweisgeber. 3 Skalen, der Hinweisgeber wechselt.
 *
 * Ein Handy: Die Gruppe einigt sich auf einen gemeinsamen Zeiger, alle Rater bekommen dieselben
 * Punkte. Lobby: Jeder Rater stellt seinen eigenen Zeiger ein. Keine Siegerwette (DECISIONS.md).
 */
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import {
  WELLENLAENGE_STUFEN,
  WELLENLAENGE_ZIEL_MAX,
  WELLENLAENGE_ZIEL_MIN,
} from '../../engine/scoring';
import { TIMER_MS } from '../../engine/timer';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Skala } from './inhalt';

export type WellenRunde = { hinweisgeber: SpielerId; skala: Skala; ziel: number };

export type WellenErgebnis = {
  hinweisgeber: SpielerId;
  skala: Skala;
  ziel: number;
  zeiger: Record<SpielerId, number | null>;
  /** Punkte pro Rater; der Hinweisgeber bekommt den Durchschnitt. */
  chips: ChipAenderung;
};

export type WellenlaengeZustand = {
  modus: Modus;
  teilnehmer: SpielerId[];
  runden: WellenRunde[];
  index: number;
  schritt: 'hinweis' | 'einstellen' | 'aufloesung' | 'fertig';
  zeiger: Record<SpielerId, number | null>;
  ergebnisse: WellenErgebnis[];
};

export type WellenlaengeAktion =
  /** Der Hinweisgeber hat das Ziel gesehen. */
  | { typ: 'gesehen'; spieler: SpielerId }
  /** Zeiger 0–100. Im Ein-Handy-Modus gilt er für die ganze Gruppe. */
  | { typ: 'zeiger'; spieler: SpielerId; wert: number };

export const SKALEN_PRO_AUFTRITT = 3;

/** Chips für einen Zeiger (SPEC 6.12). Ohne Zeiger: 0. */
export function zeigerChips(zeiger: number | null, ziel: number): number {
  if (zeiger === null) return 0;
  const abstand = Math.abs(zeiger - ziel);
  return WELLENLAENGE_STUFEN.find((s) => abstand <= s.bis)?.chips ?? 0;
}

/** Der Hinweisgeber bekommt den Durchschnitt der Rater-Punkte, auf 10 gerundet (SPEC 6.12). */
export function hinweisChips(raterChips: readonly number[]): number {
  if (raterChips.length === 0) return 0;
  const schnitt = raterChips.reduce((a, b) => a + b, 0) / raterChips.length;
  return Math.round(schnitt / 10) * 10;
}

function runde(z: WellenlaengeZustand): WellenRunde | undefined {
  return z.runden[z.index];
}

function rater(z: WellenlaengeZustand): SpielerId[] {
  const geber = runde(z)?.hinweisgeber;
  return z.teilnehmer.filter((id) => id !== geber);
}

function offen(z: WellenlaengeZustand): SpielerId[] {
  const r = runde(z);
  if (!r) return [];
  if (z.schritt === 'hinweis') return [r.hinweisgeber];
  if (z.schritt !== 'einstellen') return [];
  return rater(z).filter((id) => !(id in z.zeiger));
}

function naechste(z: WellenlaengeZustand, ab: number): WellenlaengeZustand {
  let index = ab;
  while (index < z.runden.length && !z.teilnehmer.includes(z.runden[index]!.hinweisgeber))
    index += 1;
  const basis = { ...z, index, zeiger: {} };
  return index >= z.runden.length
    ? { ...basis, schritt: 'fertig' }
    : { ...basis, schritt: 'hinweis' };
}

function aufloesen(z: WellenlaengeZustand): Schrittergebnis<WellenlaengeZustand> {
  const r = runde(z);
  if (!r) return { zustand: { ...z, schritt: 'fertig' } };
  const chips: Record<SpielerId, number> = {};
  const punkte = rater(z).map((id) => {
    const betrag = zeigerChips(z.zeiger[id] ?? null, r.ziel);
    if (betrag > 0) chips[id] = betrag;
    return betrag;
  });
  const geber = hinweisChips(punkte);
  if (geber > 0) chips[r.hinweisgeber] = geber;
  const ergebnis: WellenErgebnis = {
    hinweisgeber: r.hinweisgeber,
    skala: r.skala,
    ziel: r.ziel,
    zeiger: z.zeiger,
    chips,
  };
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnisse: [...z.ergebnisse, ergebnis] },
    chips,
  };
}

/** Speichert einen Zeiger: im Ein-Handy-Modus für alle Rater zugleich. */
function setzeZeiger(
  z: WellenlaengeZustand,
  spieler: SpielerId,
  wert: number | null,
): Schrittergebnis<WellenlaengeZustand> {
  const zeiger =
    z.modus === 'einHandy'
      ? Object.fromEntries(rater(z).map((id) => [id, wert]))
      : { ...z.zeiger, [spieler]: wert };
  const neu = { ...z, zeiger };
  return offen(neu).length > 0 ? { zustand: neu } : aufloesen(neu);
}

export const wellenlaenge: Minispiel<WellenlaengeZustand, WellenlaengeAktion, Skala> = {
  id: 'wellenlaenge',
  saeule: 'soziales',
  minSpieler: 3,
  langsam: false,
  einstieg: false,
  geheimeSchluessel: ['runden', 'ziel'],

  inhaltsbedarf: () => SKALEN_PRO_AUFTRITT,

  start(kontext, inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const reihenfolge = zufall.mischen(teilnehmer);
    const runden = inhalte.slice(0, SKALEN_PRO_AUFTRITT).map((skala, i) => ({
      hinweisgeber: reihenfolge[i % reihenfolge.length] as SpielerId,
      skala,
      ziel: WELLENLAENGE_ZIEL_MIN + zufall.ganz(WELLENLAENGE_ZIEL_MAX - WELLENLAENGE_ZIEL_MIN + 1),
    }));
    return naechste(
      {
        modus: kontext.modus,
        teilnehmer,
        runden,
        index: 0,
        schritt: 'hinweis',
        zeiger: {},
        ergebnisse: [],
      },
      0,
    );
  },

  schritt(z): Schritt {
    if (z.schritt === 'hinweis')
      return { name: 'hinweis', offen: offen(z), geheim: true, timerMs: null };
    if (z.schritt === 'einstellen') {
      return {
        name: 'einstellen',
        offen: offen(z),
        geheim: false,
        timerMs: TIMER_MS.zeiger,
      };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'gesehen': {
        if (z.schritt !== 'hinweis') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        return erfolg({ zustand: { ...z, schritt: 'einstellen' } });
      }
      case 'zeiger': {
        if (z.schritt !== 'einstellen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (!Number.isFinite(aktion.wert) || aktion.wert < 0 || aktion.wert > 100)
          return fehler('zeiger-ungueltig');
        return erfolg(setzeZeiger(z, aktion.spieler, Math.round(aktion.wert)));
      }
      case 'zeitAbgelaufen': {
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        // Das Ziel ansehen hat keinen Timer; kommt trotzdem eine, geht es einfach weiter.
        if (z.schritt === 'hinweis') return erfolg({ zustand: { ...z, schritt: 'einstellen' } });
        return erfolg(setzeZeiger(z, aktion.spieler, null));
      }
      case 'weiter': {
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({ zustand: naechste(z, z.index + 1) });
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const zeiger = Object.fromEntries(Object.entries(z.zeiger).filter(([id]) => id !== spieler));
    const neu: WellenlaengeZustand = { ...z, teilnehmer, zeiger };
    if (z.schritt !== 'hinweis' && z.schritt !== 'einstellen') return { zustand: neu };
    if (runde(z)?.hinweisgeber === spieler) return { zustand: naechste(neu, z.index + 1) };
    if (z.schritt === 'einstellen' && offen(neu).length === 0) return aufloesen(neu);
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const e of z.ergebnisse) {
      for (const [id, betrag] of Object.entries(e.chips)) {
        werte[id] = { ...werte[id], wellenChips: (werte[id]?.wellenChips ?? 0) + betrag };
      }
    }
    return werte;
  },

  oeffentlich(z) {
    const r = runde(z);
    const letztes = z.ergebnisse[z.ergebnisse.length - 1];
    return {
      schritt: z.schritt,
      index: z.index,
      anzahl: z.runden.length,
      hinweisgeber: r?.hinweisgeber ?? null,
      skala: r ? { links: r.skala.pol_links, rechts: r.skala.pol_rechts } : null,
      offen: offen(z),
      ergebnis:
        z.schritt === 'aufloesung' && letztes
          ? { zielwert: letztes.ziel, zeiger: letztes.zeiger, chips: letztes.chips }
          : undefined,
    };
  },

  privat(z, spieler) {
    const r = runde(z);
    return r && r.hinweisgeber === spieler && z.schritt === 'hinweis' ? { zielwert: r.ziel } : {};
  },

  zufallsAktion(z, _kontext, zufall) {
    const spieler = offen(z)[0];
    if (!spieler) return { typ: 'weiter' };
    if (z.schritt === 'hinweis') return { typ: 'gesehen', spieler };
    if (zufall.zahl() < 0.06) return { typ: 'zeitAbgelaufen', spieler };
    // Manchmal ungültig: über 100.
    const wert = zufall.zahl() < 0.03 ? 140 : zufall.ganz(101);
    return { typ: 'zeiger', spieler, wert };
  },
};
