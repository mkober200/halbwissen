/**
 * Wahr oder Unsinn (SPEC 6.6): Behauptung lesen, „Wahr“ oder „Unsinn“ tippen und 0 bis 3
 * Sicherheits-Chips setzen. Richtig: + Sicherheit × 50, falsch: − Sicherheit × 50.
 *
 * Ein Handy: Die Behauptungen werden reihum verteilt, jeder beantwortet seine eigenen offen,
 * 2 pro Spieler, ab 7 Spielern 1. Lobby: 8 Behauptungen, alle antworten gleichzeitig.
 * Nach jeder Behauptung kommt eine kurze Auflösung mit Erklärung.
 */
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { SICHERHEIT_MAX, SICHERHEIT_WERT } from '../../engine/scoring';
import { TIMER_MS } from '../../engine/timer';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Behauptung } from './inhalt';

/** Eine Behauptung und wer sie beantwortet. */
export type Aufgabe = { behauptung: Behauptung; spieler: SpielerId[] };

/** Das Urteil eines Spielers. null = keine Eingabe (SPEC 4.7). */
export type Urteil = { wahr: boolean; sicherheit: number };

export type WahrOderUnsinnErgebnis = {
  behauptung: Behauptung;
  urteile: Record<SpielerId, Urteil | null>;
  chips: ChipAenderung;
};

export type WahrOderUnsinnZustand = {
  teilnehmer: SpielerId[];
  aufgaben: Aufgabe[];
  index: number;
  schritt: 'antworten' | 'aufloesung' | 'fertig';
  urteile: Record<SpielerId, Urteil | null>;
  ergebnisse: WahrOderUnsinnErgebnis[];
};

export type WahrOderUnsinnAktion = {
  typ: 'urteil';
  spieler: SpielerId;
  wahr: boolean;
  /** 0 bis 3 Sicherheits-Chips. */
  sicherheit: number;
};

/** Behauptungen in der Lobby (SPEC 6.6). */
export const LOBBY_BEHAUPTUNGEN = 8;

/** Behauptungen pro Spieler im Ein-Handy-Modus: 2, ab 7 Spielern 1 (SPEC 6.6). */
export function proSpieler(spielerzahl: number): number {
  return spielerzahl >= 7 ? 1 : 2;
}

export function behauptungenAnzahl(spielerzahl: number, modus: Modus): number {
  return modus === 'lobby' ? LOBBY_BEHAUPTUNGEN : spielerzahl * proSpieler(spielerzahl);
}

/** Chips für ein Urteil (SPEC 6.6). Ohne Eingabe: 0. */
export function urteilChips(urteil: Urteil | null, richtig: boolean): number {
  if (!urteil || urteil.sicherheit === 0) return 0;
  const betrag = urteil.sicherheit * SICHERHEIT_WERT;
  return urteil.wahr === richtig ? betrag : -betrag;
}

function aktuelle(z: WahrOderUnsinnZustand): Aufgabe | undefined {
  return z.aufgaben[z.index];
}

function offen(z: WahrOderUnsinnZustand): SpielerId[] {
  if (z.schritt !== 'antworten') return [];
  return (aktuelle(z)?.spieler ?? []).filter((id) => !(id in z.urteile));
}

function aufloesen(z: WahrOderUnsinnZustand): Schrittergebnis<WahrOderUnsinnZustand> {
  const aufgabe = aktuelle(z);
  if (!aufgabe) return { zustand: { ...z, schritt: 'fertig' } };
  const chips: Record<SpielerId, number> = {};
  for (const id of aufgabe.spieler) {
    const betrag = urteilChips(z.urteile[id] ?? null, aufgabe.behauptung.wahr);
    if (betrag !== 0) chips[id] = betrag;
  }
  const ergebnis: WahrOderUnsinnErgebnis = {
    behauptung: aufgabe.behauptung,
    urteile: z.urteile,
    chips,
  };
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnisse: [...z.ergebnisse, ergebnis] },
    chips,
  };
}

function nachUrteil(z: WahrOderUnsinnZustand): Schrittergebnis<WahrOderUnsinnZustand> {
  return offen(z).length > 0 ? { zustand: z } : aufloesen(z);
}

/** Zur nächsten Aufgabe, die noch jemand beantworten kann. */
function naechste(z: WahrOderUnsinnZustand, ab: number): WahrOderUnsinnZustand {
  let index = ab;
  while (index < z.aufgaben.length && (z.aufgaben[index]?.spieler.length ?? 0) === 0) index += 1;
  if (index >= z.aufgaben.length) return { ...z, index, schritt: 'fertig', urteile: {} };
  return { ...z, index, schritt: 'antworten', urteile: {} };
}

export const wahrOderUnsinn: Minispiel<WahrOderUnsinnZustand, WahrOderUnsinnAktion, Behauptung> = {
  id: 'wahrOderUnsinn',
  saeule: 'wissen',
  minSpieler: 3,
  langsam: false,
  einstieg: true,
  // „wahr“ und „erklaerung“ stehen öffentlich erst in der Auflösung, dort unter anderem Namen.
  geheimeSchluessel: ['aufgaben', 'wahr', 'erklaerung'],

  inhaltsbedarf: behauptungenAnzahl,

  start(kontext, inhalte) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const anzahl = Math.min(inhalte.length, behauptungenAnzahl(teilnehmer.length, kontext.modus));
    // Ein Handy: reihum verteilt (Ana, Ben, Cem, Ana, …). Lobby: alle beantworten jede.
    const aufgaben: Aufgabe[] = inhalte.slice(0, anzahl).map((behauptung, i) => ({
      behauptung,
      spieler:
        kontext.modus === 'lobby'
          ? [...teilnehmer]
          : [teilnehmer[i % teilnehmer.length] as SpielerId],
    }));
    return naechste(
      { teilnehmer, aufgaben, index: 0, schritt: 'antworten', urteile: {}, ergebnisse: [] },
      0,
    );
  },

  schritt(z): Schritt {
    if (z.schritt === 'antworten') {
      return { name: 'antworten', offen: offen(z), geheim: false, timerMs: TIMER_MS.behauptung };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'urteil': {
        if (z.schritt !== 'antworten') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (
          !Number.isInteger(aktion.sicherheit) ||
          aktion.sicherheit < 0 ||
          aktion.sicherheit > SICHERHEIT_MAX
        )
          return fehler('sicherheit-ungueltig');
        const urteil: Urteil = { wahr: aktion.wahr, sicherheit: aktion.sicherheit };
        return erfolg(nachUrteil({ ...z, urteile: { ...z.urteile, [aktion.spieler]: urteil } }));
      }
      case 'zeitAbgelaufen': {
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        return erfolg(nachUrteil({ ...z, urteile: { ...z.urteile, [aktion.spieler]: null } }));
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
    // Seine noch offenen Behauptungen fallen weg; die laufende Auflösung bleibt stehen.
    const aufgaben = z.aufgaben.map((a, i) =>
      i < z.index || (i === z.index && z.schritt !== 'antworten')
        ? a
        : { ...a, spieler: a.spieler.filter((id) => id !== spieler) },
    );
    const urteile = Object.fromEntries(Object.entries(z.urteile).filter(([id]) => id !== spieler));
    const neu: WahrOderUnsinnZustand = { ...z, teilnehmer, aufgaben, urteile };
    if (z.schritt !== 'antworten') return { zustand: neu };
    if ((aufgaben[z.index]?.spieler.length ?? 0) === 0) return { zustand: naechste(neu, z.index) };
    return nachUrteil(neu);
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const ergebnis of z.ergebnisse) {
      for (const [id, urteil] of Object.entries(ergebnis.urteile)) {
        if (!urteil) continue;
        const richtig = urteil.wahr === ergebnis.behauptung.wahr ? 1 : 0;
        werte[id] = {
          ...werte[id],
          richtig: (werte[id]?.richtig ?? 0) + richtig,
          einsatzSumme: (werte[id]?.einsatzSumme ?? 0) + urteil.sicherheit * SICHERHEIT_WERT,
        };
      }
    }
    return werte;
  },

  oeffentlich(z) {
    const aufgabe = aktuelle(z);
    const letztes = z.ergebnisse[z.ergebnisse.length - 1];
    return {
      schritt: z.schritt,
      index: z.index,
      anzahl: z.aufgaben.length,
      behauptung: aufgabe
        ? { id: aufgabe.behauptung.id, text: aufgabe.behauptung.behauptung }
        : null,
      dran: aufgabe?.spieler ?? [],
      offen: offen(z),
      ergebnis:
        z.schritt === 'aufloesung' && letztes
          ? {
              stimmt: letztes.behauptung.wahr,
              begruendung: letztes.behauptung.erklaerung,
              quelle: letztes.behauptung.quelle ?? null,
              urteile: Object.fromEntries(
                Object.entries(letztes.urteile).map(([id, u]) => [
                  id,
                  u
                    ? { sagt: u.wahr ? 'wahr-getippt' : 'unsinn-getippt', sicherheit: u.sicherheit }
                    : null,
                ]),
              ),
              chips: letztes.chips,
            }
          : undefined,
    };
  },

  privat() {
    return {};
  },

  zufallsAktion(z, _kontext, zufall) {
    const spieler = offen(z)[0];
    if (!spieler) return { typ: 'weiter' };
    if (zufall.zahl() < 0.08) return { typ: 'zeitAbgelaufen', spieler };
    // Manchmal ungültig: Sicherheit 4.
    const sicherheit = zufall.zahl() < 0.03 ? 4 : zufall.ganz(SICHERHEIT_MAX + 1);
    return { typ: 'urteil', spieler, wahr: zufall.zahl() < 0.5, sicherheit };
  },
};
