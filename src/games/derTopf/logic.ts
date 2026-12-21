/**
 * Der Topf (DECISIONS.md „Der Topf: Ablauf und Sonderfälle“): Jeder zahlt geheim 0 bis 300 Chips
 * in einen gemeinsamen Topf. Der Topf wird verdoppelt und gleich an alle verteilt, auch an die,
 * die nichts gegeben haben; geht es nicht auf, wird jeder Anteil auf die nächste Zehnerzahl
 * aufgerundet. Nach jeder Runde sehen alle nur die Summe. Wer wie viel gegeben hat und die Chips
 * kommen erst nach der dritten Runde.
 */
import type { AktionsKontext, Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { ichZuerst } from '../../engine/minispiel';
import type { Posten } from '../../engine/posten';
import { DER_TOPF } from '../../engine/scoring';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';

export type TopfRunde = {
  /** Summe aller Einzahlungen. */
  summe: number;
  /** Summe × 2. */
  topf: number;
  /** Was jeder bekommt (aufgerundet). */
  anteil: number;
  /** Wer in dieser Runde mitgespielt hat. */
  spieler: SpielerId[];
};

export type DerTopfZustand = {
  modus: Modus;
  teilnehmer: SpielerId[];
  runde: number;
  schritt: 'einzahlen' | 'topf' | 'aufloesung' | 'fertig';
  /** Pro Runde, wer wie viel gegeben hat. Geheim bis zur Auflösung. */
  einzahlungen: Record<SpielerId, number>[];
  /** Ergebnis jeder abgeschlossenen Runde, für alle sichtbar. */
  runden: TopfRunde[];
  /** Chips der Auflösung (erst nach der letzten Runde). */
  chips: ChipAenderung;
};

export type DerTopfAktion = { typ: 'einzahlen'; spieler: SpielerId; betrag: number };

/** Anteil pro Kopf: Topf × 2 geteilt durch alle, auf die nächste Zehnerzahl aufgerundet. */
export function anteil(summe: number, anzahl: number): number {
  if (anzahl <= 0 || summe <= 0) return 0;
  const roh = (summe * DER_TOPF.faktor) / anzahl;
  return Math.ceil(roh / DER_TOPF.aufrunden) * DER_TOPF.aufrunden;
}

/** Was ein Spieler bisher bekommen minus gegeben hat (abgeschlossene Runden). */
export function bisher(z: DerTopfZustand, id: SpielerId): number {
  return z.runden.reduce(
    (s, r, i) => s + (r.spieler.includes(id) ? r.anteil - (z.einzahlungen[i]?.[id] ?? 0) : 0),
    0,
  );
}

/** Höchstens so viel darf er jetzt geben: 300, aber nicht mehr, als er gerade hätte. */
export function hoechstens(z: DerTopfZustand, id: SpielerId, chips: number): number {
  const verfuegbar = chips + bisher(z, id);
  const gerundet = Math.floor(Math.max(0, verfuegbar) / DER_TOPF.schritt) * DER_TOPF.schritt;
  return Math.min(DER_TOPF.max, gerundet);
}

function aktuell(z: DerTopfZustand): Record<SpielerId, number> {
  return z.einzahlungen[z.runde] ?? {};
}

function offene(z: DerTopfZustand): SpielerId[] {
  const gegeben = aktuell(z);
  return z.teilnehmer.filter((id) => !(id in gegeben));
}

function mitEinzahlung(z: DerTopfZustand, id: SpielerId, betrag: number): DerTopfZustand {
  const einzahlungen = [...z.einzahlungen];
  einzahlungen[z.runde] = { ...aktuell(z), [id]: betrag };
  return { ...z, einzahlungen };
}

/** Alle haben gegeben: Summe zeigen, Topf verdoppeln, gleich verteilen. */
function rundeZu(z: DerTopfZustand): DerTopfZustand {
  const gegeben = aktuell(z);
  const spieler = z.teilnehmer.filter((id) => id in gegeben);
  const summe = spieler.reduce((s, id) => s + (gegeben[id] ?? 0), 0);
  const runde: TopfRunde = {
    summe,
    topf: summe * DER_TOPF.faktor,
    anteil: anteil(summe, spieler.length),
    spieler,
  };
  return { ...z, schritt: 'topf', runden: [...z.runden, runde] };
}

function weiterNachEinzahlung(neu: DerTopfZustand): Schrittergebnis<DerTopfZustand> {
  return { zustand: offene(neu).length === 0 ? rundeZu(neu) : neu };
}

/** Nach der letzten Runde: Chips für alle auf einmal. */
function aufloesen(z: DerTopfZustand): Schrittergebnis<DerTopfZustand> {
  const chips: Record<SpielerId, number> = {};
  for (const id of z.teilnehmer) {
    const wert = bisher(z, id);
    if (wert !== 0) chips[id] = wert;
  }
  return { zustand: { ...z, schritt: 'aufloesung', chips }, chips };
}

/** Für alle sichtbar: Runden-Summen; wer wie viel gab, erst in der Auflösung. */
export function ansicht(z: DerTopfZustand) {
  const aufgeloest = z.schritt === 'aufloesung' || z.schritt === 'fertig';
  return {
    schritt: z.schritt,
    runde: z.runde + 1,
    anzahl: DER_TOPF.runden,
    /** Wer noch einzahlen muss (Lobby: alle anderen warten). */
    offen: derTopf.schritt(z).offen,
    gegeben: Object.keys(aktuell(z)),
    runden: z.runden,
    beitraege: aufgeloest ? z.einzahlungen : ([] as Record<SpielerId, number>[]),
    chips: z.chips,
  };
}

export const derTopf: Minispiel<DerTopfZustand, DerTopfAktion> = {
  id: 'derTopf',
  saeule: 'soziales',
  minSpieler: 3,
  langsam: true,
  einstieg: false,
  geheimeSchluessel: ['einzahlungen'],

  inhaltsbedarf: () => 0,

  start(kontext) {
    return {
      modus: kontext.modus,
      teilnehmer: kontext.spieler.map((s) => s.id),
      runde: 0,
      schritt: 'einzahlen',
      einzahlungen: [{}],
      runden: [],
      chips: {},
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'einzahlen') {
      const offen = offene(z);
      return {
        name:
          z.modus === 'lobby' ? `einzahlen-${z.runde}` : `einzahlen-${z.runde}-${offen[0] ?? ''}`,
        // Am einen Handy verdeckt reihum, in der Lobby alle gleichzeitig.
        offen: z.modus === 'lobby' ? offen : offen.slice(0, 1),
        geheim: true,
        timerMs: DER_TOPF.einzahlenMs,
      };
    }
    return { name: `${z.schritt}-${z.runde}`, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext: AktionsKontext) {
    switch (aktion.typ) {
      case 'einzahlen': {
        if (z.schritt !== 'einzahlen') return fehler('falscher-schritt');
        if (!derTopf.schritt(z).offen.includes(aktion.spieler)) return fehler('nicht-offen');
        const b = aktion.betrag;
        if (!Number.isInteger(b) || b < 0 || b > DER_TOPF.max || b % DER_TOPF.schritt) {
          return fehler('betrag-ungueltig');
        }
        if (b > hoechstens(z, aktion.spieler, kontext.chips[aktion.spieler] ?? 0)) {
          return fehler('zu-wenig-chips');
        }
        return erfolg(weiterNachEinzahlung(mitEinzahlung(z, aktion.spieler, b)));
      }
      case 'zeitAbgelaufen': {
        // Wer die Zeit verstreichen lässt, gibt nichts (jeder für sich).
        if (z.schritt !== 'einzahlen') return fehler('falscher-schritt');
        if (!derTopf.schritt(z).offen.includes(aktion.spieler)) return fehler('nicht-offen');
        return erfolg(weiterNachEinzahlung(mitEinzahlung(z, aktion.spieler, 0)));
      }
      case 'weiter':
        if (z.schritt === 'topf') {
          if (z.runde + 1 < DER_TOPF.runden) {
            return erfolg({
              zustand: {
                ...z,
                runde: z.runde + 1,
                schritt: 'einzahlen',
                einzahlungen: [...z.einzahlungen, {}],
              },
            });
          }
          return erfolg(aufloesen(z));
        }
        if (z.schritt === 'aufloesung') return erfolg({ zustand: { ...z, schritt: 'fertig' } });
        return fehler('falscher-schritt');
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const einzahlungen = [...z.einzahlungen];
    if (z.schritt === 'einzahlen') {
      const jetzt = { ...aktuell(z) };
      delete jetzt[spieler];
      einzahlungen[z.runde] = jetzt;
    }
    const neu: DerTopfZustand = { ...z, teilnehmer, einzahlungen };
    if (z.schritt === 'einzahlen' && teilnehmer.length > 0 && offene(neu).length === 0) {
      return { zustand: rundeZu(neu) };
    }
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik: () => ({}),

  posten(z) {
    if (z.schritt !== 'aufloesung') return null;
    const liste: Record<SpielerId, Posten[]> = {};
    for (const id of z.teilnehmer) {
      const gegeben = z.runden.reduce(
        (s, r, i) => s + (r.spieler.includes(id) ? (z.einzahlungen[i]?.[id] ?? 0) : 0),
        0,
      );
      const bekommen = z.runden.reduce((s, r) => s + (r.spieler.includes(id) ? r.anteil : 0), 0);
      const posten: Posten[] = [];
      if (bekommen > 0) posten.push({ art: 'anteil', betrag: bekommen });
      if (gegeben > 0) posten.push({ art: 'eingezahlt', betrag: -gegeben });
      if (posten.length > 0) liste[id] = posten;
    }
    return liste;
  },

  oeffentlich: ansicht,

  privat(z, spieler) {
    const gegeben = aktuell(z);
    return z.schritt === 'einzahlen' && spieler in gegeben ? { meinBeitrag: gegeben[spieler] } : {};
  },

  /** Lobby: Fremde Einzahlungen bleiben bis zur Auflösung beim Host. */
  lokal(z, spieler) {
    const aufgeloest = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    return {
      ...z,
      teilnehmer: spieler ? ichZuerst(z.teilnehmer, spieler) : z.teilnehmer,
      einzahlungen: aufgeloest
        ? z.einzahlungen
        : z.einzahlungen.map((runde) =>
            Object.fromEntries(
              Object.entries(runde).map(([id, b]) => [id, id === spieler ? b : 0]),
            ),
          ),
    };
  },

  zufallsAktion(z, kontext, zufall) {
    if (z.schritt === 'einzahlen') {
      const id = derTopf.schritt(z).offen[0] ?? '';
      const wurf = zufall.zahl();
      if (wurf < 0.1) return { typ: 'zeitAbgelaufen', spieler: id };
      // Manchmal ungültig: nicht in Zehnerschritten.
      if (wurf < 0.15) return { typ: 'einzahlen', spieler: id, betrag: 15 };
      const max = hoechstens(z, id, kontext.chips[id] ?? 0);
      const betrag = zufall.ganz(max / DER_TOPF.schritt + 1) * DER_TOPF.schritt;
      return { typ: 'einzahlen', spieler: id, betrag };
    }
    return { typ: 'weiter' };
  },
};
