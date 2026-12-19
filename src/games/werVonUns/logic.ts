/**
 * Wer von uns …? (SPEC 6.11): geheim für jemanden stimmen und tippen, wer die meisten Stimmen
 * bekommt. Wer für wen gestimmt hat, wird nie angezeigt.
 */
import {
  groesste,
  type Minispiel,
  offeneSpieler,
  type Schritt,
  type Schrittergebnis,
} from '../../engine/minispiel';
import { BONUS } from '../../engine/scoring';
import { TIMER_MS } from '../../engine/timer';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { WerVonUnsFrage } from './inhalt';

export type Abgabe = { stimme: SpielerId; tipp: SpielerId };

export type WerVonUnsErgebnis = {
  frage: WerVonUnsFrage;
  /** Nur die Anzahl der Stimmen pro Person, nie wer für wen (SPEC 6.11). */
  stimmenProPerson: Record<SpielerId, number>;
  spitze: SpielerId[];
  richtigGetippt: SpielerId[];
  chips: ChipAenderung;
};

export type WerVonUnsZustand = {
  teilnehmer: SpielerId[];
  fragen: WerVonUnsFrage[];
  index: number;
  schritt: 'abstimmen' | 'aufloesung' | 'fertig';
  /** Geheim. null = keine Eingabe. */
  abgaben: Record<SpielerId, Abgabe | null>;
  ergebnisse: WerVonUnsErgebnis[];
};

export type WerVonUnsAktion = {
  typ: 'abgabe';
  spieler: SpielerId;
  stimme: SpielerId;
  tipp: SpielerId;
};

/** Fragen pro Auftritt: 3; im Ein-Handy-Modus 7–9 Spieler 2, ab 10 Spielern 1 (SPEC 3.5). */
export function fragenAnzahl(spielerzahl: number, modus: Modus): number {
  if (modus !== 'einHandy' || spielerzahl <= 6) return 3;
  return spielerzahl <= 9 ? 2 : 1;
}

function aufloesen(z: WerVonUnsZustand): Schrittergebnis<WerVonUnsZustand> {
  const frage = z.fragen[z.index];
  if (!frage) return { zustand: { ...z, schritt: 'fertig' } };
  const stimmenProPerson: Record<SpielerId, number> = {};
  for (const id of z.teilnehmer) stimmenProPerson[id] = 0;
  for (const abgabe of Object.values(z.abgaben)) {
    if (abgabe && abgabe.stimme in stimmenProPerson) {
      stimmenProPerson[abgabe.stimme] = (stimmenProPerson[abgabe.stimme] ?? 0) + 1;
    }
  }
  // Ohne eine einzige Stimme gibt es keine Spitze.
  const spitze = Object.values(stimmenProPerson).some((n) => n > 0)
    ? groesste(stimmenProPerson)
    : [];
  const richtigGetippt = z.teilnehmer.filter((id) => {
    const abgabe = z.abgaben[id];
    return abgabe ? spitze.includes(abgabe.tipp) : false;
  });
  const chips = Object.fromEntries(richtigGetippt.map((id) => [id, BONUS.richtigerTipp]));
  const ergebnis: WerVonUnsErgebnis = { frage, stimmenProPerson, spitze, richtigGetippt, chips };
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnisse: [...z.ergebnisse, ergebnis] },
    chips,
  };
}

function nachAbgabe(z: WerVonUnsZustand): Schrittergebnis<WerVonUnsZustand> {
  return offeneSpieler(z.teilnehmer, z.abgaben).length > 0 ? { zustand: z } : aufloesen(z);
}

export const werVonUns: Minispiel<WerVonUnsZustand, WerVonUnsAktion, WerVonUnsFrage> = {
  id: 'werVonUns',
  saeule: 'soziales',
  minSpieler: 3,
  langsam: true,
  einstieg: true,
  geheimeSchluessel: ['abgaben', 'stimme', 'tipp'],

  inhaltsbedarf: fragenAnzahl,

  start(kontext, inhalte) {
    const anzahl = Math.min(inhalte.length, fragenAnzahl(kontext.spieler.length, kontext.modus));
    return {
      teilnehmer: kontext.spieler.map((s) => s.id),
      fragen: inhalte.slice(0, anzahl),
      index: 0,
      schritt: anzahl > 0 ? 'abstimmen' : 'fertig',
      abgaben: {},
      ergebnisse: [],
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'abstimmen') {
      return {
        name: 'abstimmen',
        offen: offeneSpieler(z.teilnehmer, z.abgaben),
        geheim: true,
        timerMs: TIMER_MS.abstimmen,
      };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'abgabe': {
        if (z.schritt !== 'abstimmen') return fehler('falscher-schritt');
        if (!offeneSpieler(z.teilnehmer, z.abgaben).includes(aktion.spieler))
          return fehler('nicht-offen');
        // Für alle in der Runde, auch für sich selbst (SPEC 6.11).
        if (!z.teilnehmer.includes(aktion.stimme) || !z.teilnehmer.includes(aktion.tipp))
          return fehler('ziel-ungueltig');
        return erfolg(
          nachAbgabe({
            ...z,
            abgaben: {
              ...z.abgaben,
              [aktion.spieler]: { stimme: aktion.stimme, tipp: aktion.tipp },
            },
          }),
        );
      }
      case 'zeitAbgelaufen': {
        if (
          z.schritt !== 'abstimmen' ||
          !offeneSpieler(z.teilnehmer, z.abgaben).includes(aktion.spieler)
        )
          return fehler('nicht-offen');
        return erfolg(nachAbgabe({ ...z, abgaben: { ...z.abgaben, [aktion.spieler]: null } }));
      }
      case 'weiter': {
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        const naechste = z.index + 1;
        if (naechste >= z.fragen.length) return erfolg({ zustand: { ...z, schritt: 'fertig' } });
        return erfolg({ zustand: { ...z, index: naechste, schritt: 'abstimmen', abgaben: {} } });
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    // Stimmen für ihn und von ihm fallen weg.
    const abgaben = Object.fromEntries(
      Object.entries(z.abgaben)
        .filter(([id]) => id !== spieler)
        .map(([id, abgabe]) => [
          id,
          abgabe && (abgabe.stimme === spieler || abgabe.tipp === spieler) ? null : abgabe,
        ]),
    );
    const neu = { ...z, teilnehmer, abgaben };
    return z.schritt === 'abstimmen' ? nachAbgabe(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const ergebnis of z.ergebnisse) {
      for (const id of ergebnis.richtigGetippt) {
        werte[id] = { ...werte[id], richtigerTipp: (werte[id]?.richtigerTipp ?? 0) + 1 };
      }
    }
    return werte;
  },

  oeffentlich(z) {
    const frage = z.fragen[z.index];
    const letztes = z.ergebnisse[z.ergebnisse.length - 1];
    return {
      schritt: z.schritt,
      index: z.index,
      anzahl: z.fragen.length,
      frage: frage ? { id: frage.id, frage: frage.frage } : null,
      offen: werVonUns.schritt(z).offen,
      ergebnis:
        z.schritt === 'aufloesung' && letztes
          ? {
              stimmenProPerson: letztes.stimmenProPerson,
              spitze: letztes.spitze,
              richtigGetippt: letztes.richtigGetippt,
              chips: letztes.chips,
            }
          : undefined,
    };
  },

  privat(z, spieler) {
    return { eigeneAbgabe: z.abgaben[spieler] ?? null };
  },

  zufallsAktion(z, _kontext, zufall) {
    const spieler = werVonUns.schritt(z).offen[0];
    if (!spieler) return { typ: 'weiter' };
    if (zufall.zahl() < 0.08) return { typ: 'zeitAbgelaufen', spieler };
    const ziele = [...z.teilnehmer, ...(zufall.zahl() < 0.03 ? ['niemand'] : [])];
    return { typ: 'abgabe', spieler, stimme: zufall.waehle(ziele), tipp: zufall.waehle(ziele) };
  },
};
