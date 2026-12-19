/**
 * Hand aufs Herz (DECISIONS.md, ersetzt SPEC 6.14): Jeder antwortet geheim Ja oder Nein und
 * schätzt, wie viele Ja gesagt haben. Genau richtig +150, um eins daneben +50. Auf demselben
 * Bildschirm setzt jeder 0–200 Chips darauf, wer am genauesten schätzt (Siegerwette).
 * Gezeigt wird nur die Anzahl der Ja-Stimmen, nie wer was geantwortet hat.
 */
import {
  kleinste,
  type Minispiel,
  offeneSpieler,
  type Schritt,
  type Schrittergebnis,
} from '../../engine/minispiel';
import { BONUS } from '../../engine/scoring';
import {
  addiere,
  KEINE_WETTE,
  normalisiere,
  pruefeSiegerwette,
  type Siegerwette,
  werteSiegerwetten,
  zufallsWette,
} from '../../engine/siegerwette';
import { TIMER_MS } from '../../engine/timer';
import { type ChipAenderung, erfolg, fehler, type SpielerId } from '../../engine/typen';
import { fragenAnzahl } from '../werVonUns/logic';
import type { HandAufsHerzFrage } from './inhalt';

export type Abgabe = { ja: boolean; schaetzung: number; wette: Siegerwette };

export type HandAufsHerzErgebnis = {
  frage: HandAufsHerzFrage;
  jaAnzahl: number;
  /** Wie viele überhaupt geantwortet haben. */
  antworten: number;
  schaetzungen: Record<SpielerId, number | null>;
  /** Wer am genauesten geschätzt hat. */
  beste: SpielerId[];
  einsaetze: Record<SpielerId, number>;
  chips: ChipAenderung;
};

export type HandAufsHerzZustand = {
  teilnehmer: SpielerId[];
  fragen: HandAufsHerzFrage[];
  index: number;
  schritt: 'antworten' | 'aufloesung' | 'fertig';
  /** Geheim. null = keine Eingabe. */
  abgaben: Record<SpielerId, Abgabe | null>;
  ergebnisse: HandAufsHerzErgebnis[];
};

export type HandAufsHerzAktion = {
  typ: 'abgabe';
  spieler: SpielerId;
  ja: boolean;
  /** Wie viele Ja, 0 bis Anzahl der Spieler. */
  schaetzung: number;
  wette: Siegerwette;
};

/** Chips für eine Schätzung (DECISIONS.md). */
export function schaetzChips(schaetzung: number, jaAnzahl: number): number {
  const abstand = Math.abs(schaetzung - jaAnzahl);
  if (abstand === 0) return BONUS.handAufsHerzGenau;
  return abstand === 1 ? BONUS.handAufsHerzUmEins : 0;
}

function aufloesen(z: HandAufsHerzZustand): Schrittergebnis<HandAufsHerzZustand> {
  const frage = z.fragen[z.index];
  if (!frage) return { zustand: { ...z, schritt: 'fertig' } };
  const abgaben = Object.entries(z.abgaben).filter((e): e is [SpielerId, Abgabe] => !!e[1]);
  const jaAnzahl = abgaben.filter(([, a]) => a.ja).length;
  const abstaende = Object.fromEntries(
    abgaben.map(([id, a]) => [id, Math.abs(a.schaetzung - jaAnzahl)]),
  );
  const beste = kleinste(abstaende);
  const bonus: Record<SpielerId, number> = {};
  for (const [id, a] of abgaben) {
    const betrag = schaetzChips(a.schaetzung, jaAnzahl);
    if (betrag > 0) bonus[id] = betrag;
  }
  const wetten = Object.fromEntries(abgaben.map(([id, a]) => [id, a.wette]));
  const chips = addiere(bonus, werteSiegerwetten(wetten, beste));
  const ergebnis: HandAufsHerzErgebnis = {
    frage,
    jaAnzahl,
    antworten: abgaben.length,
    schaetzungen: Object.fromEntries(
      Object.entries(z.abgaben).map(([id, a]) => [id, a ? a.schaetzung : null]),
    ),
    beste,
    einsaetze: Object.fromEntries(abgaben.map(([id, a]) => [id, a.wette.einsatz])),
    chips,
  };
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnisse: [...z.ergebnisse, ergebnis] },
    chips,
  };
}

function nachAbgabe(z: HandAufsHerzZustand): Schrittergebnis<HandAufsHerzZustand> {
  return offeneSpieler(z.teilnehmer, z.abgaben).length > 0 ? { zustand: z } : aufloesen(z);
}

export const handAufsHerz: Minispiel<HandAufsHerzZustand, HandAufsHerzAktion, HandAufsHerzFrage> = {
  id: 'handAufsHerz',
  saeule: 'soziales',
  minSpieler: 4,
  langsam: true,
  einstieg: false,
  geheimeSchluessel: ['abgaben', 'ja', 'wette'],

  // 3 Fragen, im Ein-Handy-Modus nach SPEC 3.5 weniger.
  inhaltsbedarf: fragenAnzahl,

  start(kontext, inhalte) {
    const anzahl = Math.min(inhalte.length, fragenAnzahl(kontext.spieler.length, kontext.modus));
    return {
      teilnehmer: kontext.spieler.map((s) => s.id),
      fragen: inhalte.slice(0, anzahl),
      index: 0,
      schritt: anzahl > 0 ? 'antworten' : 'fertig',
      abgaben: {},
      ergebnisse: [],
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'antworten') {
      return {
        name: 'antworten',
        offen: offeneSpieler(z.teilnehmer, z.abgaben),
        geheim: true,
        // Ein Bildschirm: Wette, Antwort und Schätzung (DECISIONS.md).
        timerMs: TIMER_MS.wetten,
      };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext) {
    switch (aktion.typ) {
      case 'abgabe': {
        if (z.schritt !== 'antworten') return fehler('falscher-schritt');
        if (!offeneSpieler(z.teilnehmer, z.abgaben).includes(aktion.spieler))
          return fehler('nicht-offen');
        if (
          !Number.isInteger(aktion.schaetzung) ||
          aktion.schaetzung < 0 ||
          aktion.schaetzung > z.teilnehmer.length
        )
          return fehler('schaetzung-ungueltig');
        const grund = pruefeSiegerwette(
          aktion.wette,
          z.teilnehmer,
          kontext.chips[aktion.spieler] ?? 0,
        );
        if (grund) return fehler(grund);
        const abgabe: Abgabe = {
          ja: aktion.ja,
          schaetzung: aktion.schaetzung,
          wette: normalisiere(aktion.wette),
        };
        return erfolg(nachAbgabe({ ...z, abgaben: { ...z.abgaben, [aktion.spieler]: abgabe } }));
      }
      case 'zeitAbgelaufen': {
        if (
          z.schritt !== 'antworten' ||
          !offeneSpieler(z.teilnehmer, z.abgaben).includes(aktion.spieler)
        )
          return fehler('nicht-offen');
        return erfolg(nachAbgabe({ ...z, abgaben: { ...z.abgaben, [aktion.spieler]: null } }));
      }
      case 'weiter': {
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        const naechste = z.index + 1;
        if (naechste >= z.fragen.length) return erfolg({ zustand: { ...z, schritt: 'fertig' } });
        return erfolg({
          zustand: { ...z, index: naechste, schritt: 'antworten', abgaben: {} },
        });
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    // Seine Antwort fällt weg; Wetten auf ihn verfallen ohne Verlust (wie bei Wer von uns …?).
    const abgaben = Object.fromEntries(
      Object.entries(z.abgaben)
        .filter(([id]) => id !== spieler)
        .map(([id, a]) => [id, a && a.wette.auf === spieler ? { ...a, wette: KEINE_WETTE } : a]),
    );
    const neu = { ...z, teilnehmer, abgaben };
    return z.schritt === 'antworten' ? nachAbgabe(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const e of z.ergebnisse) {
      for (const id of e.beste) {
        werte[id] = { ...werte[id], genauester: (werte[id]?.genauester ?? 0) + 1 };
      }
      for (const [id, einsatz] of Object.entries(e.einsaetze)) {
        werte[id] = { ...werte[id], einsatzSumme: (werte[id]?.einsatzSumme ?? 0) + einsatz };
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
      offen: handAufsHerz.schritt(z).offen,
      ergebnis:
        z.schritt === 'aufloesung' && letztes
          ? {
              jaAnzahl: letztes.jaAnzahl,
              antworten: letztes.antworten,
              schaetzungen: letztes.schaetzungen,
              beste: letztes.beste,
              chips: letztes.chips,
            }
          : undefined,
    };
  },

  privat(z, spieler) {
    return { eigeneAbgabe: z.abgaben[spieler] ?? null };
  },

  zufallsAktion(z, kontext, zufall) {
    const spieler = handAufsHerz.schritt(z).offen[0];
    if (!spieler) return { typ: 'weiter' };
    if (zufall.zahl() < 0.08) return { typ: 'zeitAbgelaufen', spieler };
    const wette = zufallsWette(z.teilnehmer, kontext.chips[spieler] ?? 0, () => zufall.zahl());
    // Manchmal ungültig: eine Schätzung über der Spielerzahl.
    const schaetzung =
      zufall.zahl() < 0.03 ? z.teilnehmer.length + 1 : zufall.ganz(z.teilnehmer.length + 1);
    return { typ: 'abgabe', spieler, ja: zufall.zahl() < 0.5, schaetzung, wette };
  },
};
