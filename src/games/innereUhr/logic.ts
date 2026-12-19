/**
 * Innere Uhr (SPEC 6.16): nach der Zielzeit stoppen, ohne Uhr. Die Zeit misst die Oberfläche
 * und gibt nur die fertige Dauer an die Engine (DECISIONS.md), so bleibt die Engine
 * deterministisch.
 */
import {
  kleinste,
  type Minispiel,
  offeneSpieler,
  type Schritt,
  type Schrittergebnis,
} from '../../engine/minispiel';
import { BONUS } from '../../engine/scoring';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';

/** Mögliche Zielzeiten in Sekunden (SPEC 6.16). */
export const ZIELZEITEN = [7, 10, 12, 15] as const;

/** Längste Messung, die zählt. Länger gilt als keine Eingabe. */
export const MESSUNG_MAX_MS = 60_000;

export type DurchgangErgebnis = {
  zielSekunden: number;
  /** Abweichung in Millisekunden, null = keine Eingabe. */
  abweichungen: Record<SpielerId, number | null>;
  gewinner: SpielerId[];
  chips: ChipAenderung;
};

export type InnereUhrZustand = {
  teilnehmer: SpielerId[];
  zielzeiten: number[];
  index: number;
  schritt: 'messen' | 'aufloesung' | 'fertig';
  /** Gemessene Dauer in ms; null = keine Eingabe. */
  messungen: Record<SpielerId, number | null>;
  ergebnisse: DurchgangErgebnis[];
};

export type InnereUhrAktion = { typ: 'messung'; spieler: SpielerId; dauerMs: number };

/** 2 Durchgänge; im Ein-Handy-Modus ab 9 Spielern 1 (SPEC 6.16). */
export function durchgaenge(spielerzahl: number, modus: Modus): number {
  return modus === 'einHandy' && spielerzahl >= 9 ? 1 : 2;
}

function aufloesen(z: InnereUhrZustand): Schrittergebnis<InnereUhrZustand> {
  const ziel = z.zielzeiten[z.index] ?? 10;
  const abweichungen: Record<SpielerId, number | null> = {};
  const gueltig: Record<SpielerId, number> = {};
  for (const id of z.teilnehmer) {
    const dauer = z.messungen[id];
    if (dauer === undefined || dauer === null) {
      abweichungen[id] = null;
    } else {
      abweichungen[id] = Math.abs(dauer - ziel * 1000);
      gueltig[id] = abweichungen[id];
    }
  }
  const gewinner = kleinste(gueltig);
  const chips = Object.fromEntries(gewinner.map((id) => [id, BONUS.innereUhrBester]));
  return {
    zustand: {
      ...z,
      schritt: 'aufloesung',
      ergebnisse: [...z.ergebnisse, { zielSekunden: ziel, abweichungen, gewinner, chips }],
    },
    chips,
  };
}

function nachMessung(z: InnereUhrZustand): Schrittergebnis<InnereUhrZustand> {
  return offeneSpieler(z.teilnehmer, z.messungen).length > 0 ? { zustand: z } : aufloesen(z);
}

export const innereUhr: Minispiel<InnereUhrZustand, InnereUhrAktion> = {
  id: 'innereUhr',
  saeule: 'skill',
  minSpieler: 3,
  langsam: false,
  einstieg: true,
  geheimeSchluessel: [],

  inhaltsbedarf: () => 0,

  start(kontext, _inhalte, zufall) {
    const anzahl = durchgaenge(kontext.spieler.length, kontext.modus);
    return {
      teilnehmer: kontext.spieler.map((s) => s.id),
      zielzeiten: Array.from({ length: anzahl }, () => zufall.waehle(ZIELZEITEN)),
      index: 0,
      schritt: 'messen',
      messungen: {},
      ergebnisse: [],
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'messen') {
      // Nicht geheim, aber jeder misst allein (Ein Handy: reihum).
      return {
        name: 'messen',
        offen: offeneSpieler(z.teilnehmer, z.messungen),
        geheim: false,
        timerMs: null,
      };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'messung': {
        if (z.schritt !== 'messen') return fehler('falscher-schritt');
        if (!offeneSpieler(z.teilnehmer, z.messungen).includes(aktion.spieler))
          return fehler('nicht-offen');
        if (!Number.isFinite(aktion.dauerMs) || aktion.dauerMs < 0)
          return fehler('dauer-ungueltig');
        const dauer = aktion.dauerMs > MESSUNG_MAX_MS ? null : Math.round(aktion.dauerMs);
        return erfolg(
          nachMessung({ ...z, messungen: { ...z.messungen, [aktion.spieler]: dauer } }),
        );
      }
      case 'zeitAbgelaufen': {
        if (
          z.schritt !== 'messen' ||
          !offeneSpieler(z.teilnehmer, z.messungen).includes(aktion.spieler)
        )
          return fehler('nicht-offen');
        return erfolg(nachMessung({ ...z, messungen: { ...z.messungen, [aktion.spieler]: null } }));
      }
      case 'weiter': {
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        const naechste = z.index + 1;
        if (naechste >= z.zielzeiten.length)
          return erfolg({ zustand: { ...z, schritt: 'fertig' } });
        return erfolg({ zustand: { ...z, index: naechste, schritt: 'messen', messungen: {} } });
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const neu = {
      ...z,
      teilnehmer: z.teilnehmer.filter((id) => id !== spieler),
      messungen: Object.fromEntries(Object.entries(z.messungen).filter(([id]) => id !== spieler)),
    };
    return z.schritt === 'messen' ? nachMessung(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const ergebnis of z.ergebnisse) {
      for (const id of ergebnis.gewinner) {
        werte[id] = { ...werte[id], skillSiege: (werte[id]?.skillSiege ?? 0) + 1 };
      }
    }
    return werte;
  },

  oeffentlich(z) {
    return {
      schritt: z.schritt,
      index: z.index,
      anzahl: z.zielzeiten.length,
      zielSekunden: z.zielzeiten[z.index] ?? null,
      offen: innereUhr.schritt(z).offen,
      ergebnis: z.schritt === 'aufloesung' ? z.ergebnisse[z.ergebnisse.length - 1] : undefined,
    };
  },

  privat: () => ({}),

  zufallsAktion(z, _kontext, zufall) {
    const spieler = innereUhr.schritt(z).offen[0];
    if (!spieler) return { typ: 'weiter' };
    if (zufall.zahl() < 0.05) return { typ: 'zeitAbgelaufen', spieler };
    const ziel = (z.zielzeiten[z.index] ?? 10) * 1000;
    return { typ: 'messung', spieler, dauerMs: ziel * (0.6 + zufall.zahl() * 0.8) };
  },
};
