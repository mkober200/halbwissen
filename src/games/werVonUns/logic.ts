/**
 * Wer von uns …? (SPEC 6.11, geändert in DECISIONS.md): Jeder tippt geheim einen Namen an.
 * Das ist seine Stimme und zugleich sein Tipp, dass diese Person die meisten Stimmen bekommt;
 * darauf setzt er 0–300 Chips (Siegerwette). Wer für wen gestimmt hat, wird nie angezeigt.
 */
import {
  groesste,
  type Minispiel,
  offeneSpieler,
  type Schritt,
  type Schrittergebnis,
  durchgangAus,
  serieVon,
} from '../../engine/minispiel';
import {
  bonusPosten,
  fuegePostenZusammen,
  type PostenListe,
  siegerwettenPosten,
} from '../../engine/posten';
import { BONUS } from '../../engine/scoring';
import {
  addiere,
  pruefeSiegerwette,
  istGleichstand,
  werteSiegerwetten,
  zufallsWette,
} from '../../engine/siegerwette';
import { TIMER_MS } from '../../engine/timer';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { WerVonUnsFrage } from './inhalt';

/** Die Stimme ist zugleich der Tipp; der Einsatz gilt ihm. */
export type Abgabe = { stimme: SpielerId; einsatz: number };

export type WerVonUnsErgebnis = {
  frage: WerVonUnsFrage;
  /** Nur die Anzahl der Stimmen pro Person, nie wer für wen (SPEC 6.11). */
  stimmenProPerson: Record<SpielerId, number>;
  spitze: SpielerId[];
  richtigGetippt: SpielerId[];
  /** Einsätze auf die Tipps, für die Awards (Zocker des Abends). */
  einsaetze: Record<SpielerId, number>;
  chips: ChipAenderung;
  /** Wer keine Stimme abgegeben hat (fehlt in Ständen von vor dem 23.12.2026). */
  ohneStimme?: SpielerId[];
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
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
  /** Stimme und Tipp in einem. */
  stimme: SpielerId;
  /** 0, 50, 100, 150 oder 200 Chips darauf, dass diese Person vorn liegt. */
  einsatz: number;
};

/** Fragen pro Auftritt: 3; im Ein-Handy-Modus 5–8 Spieler 2, ab 9 Spielern 1 (DECISIONS.md „Ein Handy: kürzere Spiele“). */
export function fragenAnzahl(spielerzahl: number, modus: Modus): number {
  // Lobby: immer 2 Fragen (DECISIONS.md „Lobby: kürzere Spiele“).
  if (modus === 'lobby') return 2;
  if (spielerzahl <= 4) return 3;
  return spielerzahl <= 8 ? 2 : 1;
}

/**
 * Haben alle in der Runde gleich viele Stimmen (mindestens eine)? Dann bekommt jeder seinen Einsatz
 * zurück, niemand bekommt einen Bonus (DECISIONS.md „Wer von uns …?: alle gleich viele Stimmen“).
 * Das folgt schon aus dem Gleichstand an der Spitze, weil jede Stimme auf einen der Gleichen geht;
 * die Auflösung sagt es aber eigens.
 */
export function alleGleichViele(stimmenProPerson: Readonly<Record<SpielerId, number>>): boolean {
  const werte = Object.values(stimmenProPerson);
  return werte.length > 1 && (werte[0] ?? 0) > 0 && werte.every((n) => n === werte[0]);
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
  // Gleichstand an der Spitze: niemand hat richtig getippt, kein Bonus; Einsätze auf die Gleichen
  // gehen zurück (DECISIONS.md „Gleichstand an der Spitze: kein Sieger“).
  const richtigGetippt = istGleichstand(spitze)
    ? []
    : z.teilnehmer.filter((id) => {
        const abgabe = z.abgaben[id];
        return abgabe ? spitze.includes(abgabe.stimme) : false;
      });
  const bonus = Object.fromEntries(richtigGetippt.map((id) => [id, BONUS.richtigerTipp]));
  const wetten = Object.fromEntries(
    Object.entries(z.abgaben).map(([id, a]) => [
      id,
      a ? { auf: a.stimme, einsatz: a.einsatz } : null,
    ]),
  );
  const chips = addiere(bonus, werteSiegerwetten(wetten, spitze));
  const einsaetze = Object.fromEntries(
    Object.entries(z.abgaben).map(([id, a]) => [id, a?.einsatz ?? 0]),
  );
  // Wer für wen gestimmt hat, bleibt geheim: Die Wett-Posten nennen kein Ziel.
  const wettPostenOhneZiel = Object.fromEntries(
    Object.entries(siegerwettenPosten(wetten, spitze)).map(([id, posten]) => [
      id,
      posten.map(({ ziel: _ziel, ...rest }) => rest),
    ]),
  );
  const ergebnis: WerVonUnsErgebnis = {
    frage,
    stimmenProPerson,
    spitze,
    richtigGetippt,
    einsaetze,
    chips,
    ohneStimme: z.teilnehmer.filter((id) => !z.abgaben[id]),
    posten: fuegePostenZusammen(bonusPosten(bonus, 'richtigerTipp'), wettPostenOhneZiel),
  };
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnisse: [...z.ergebnisse, ergebnis] },
    chips,
  };
}

function nachAbgabe(z: WerVonUnsZustand): Schrittergebnis<WerVonUnsZustand> {
  return offeneSpieler(z.teilnehmer, z.abgaben).length > 0 ? { zustand: z } : aufloesen(z);
}

/** Für alle sichtbar. Wer für wen gestimmt hat, steht nie darin (SPEC 6.11). */
function ansicht(z: WerVonUnsZustand) {
  const frage = z.fragen[z.index];
  const letztes = z.ergebnisse[z.ergebnisse.length - 1];
  return {
    schritt: z.schritt,
    index: z.index,
    anzahl: z.fragen.length,
    teilnehmer: z.teilnehmer,
    frage: frage ? { id: frage.id, frage: frage.frage, tags: frage.tags } : null,
    offen: z.schritt === 'abstimmen' ? offeneSpieler(z.teilnehmer, z.abgaben) : [],
    ergebnis:
      z.schritt === 'aufloesung' && letztes
        ? {
            stimmenProPerson: letztes.stimmenProPerson,
            spitze: letztes.spitze,
            richtigGetippt: letztes.richtigGetippt,
            // Die Einsätze stehen in der Auflösung neben den Chips; die Stimmen nie.
            gesetzt: letztes.einsaetze,
            chips: letztes.chips,
            ...(letztes.ohneStimme?.length ? { ohneStimme: letztes.ohneStimme } : {}),
            ...(letztes.posten ? { posten: letztes.posten } : {}),
          }
        : undefined,
  };
}

function eigeneAnsicht(z: WerVonUnsZustand, spieler: SpielerId) {
  return { eigeneAbgabe: z.abgaben[spieler] ?? null };
}

export type WerVonUnsAnsicht = ReturnType<typeof ansicht>;
export type WerVonUnsEigenes = ReturnType<typeof eigeneAnsicht>;

export const werVonUns: Minispiel<WerVonUnsZustand, WerVonUnsAktion, WerVonUnsFrage> = {
  id: 'werVonUns',
  saeule: 'soziales',
  // Mit 3 Spielern gibt es kaum Mehrheiten (DECISIONS.md „Mindestzahl an Spielern pro Spiel“).
  minSpieler: 4,
  langsam: true,
  amStueck: true,
  einstieg: true,
  wette: true,
  geheimeSchluessel: ['abgaben', 'stimme'],

  posten(z) {
    if (z.schritt !== 'aufloesung') return null;
    return z.ergebnisse[z.ergebnisse.length - 1]?.posten ?? null;
  },

  inhaltsbedarf: fragenAnzahl,

  start(kontext, inhalte) {
    const anzahl = Math.min(
      inhalte.length,
      fragenAnzahl(kontext.spieler.length, kontext.modus) * serieVon(kontext),
    );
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
        // Ein Bildschirm: Name antippen und Einsatz wählen (DECISIONS.md).
        timerMs: TIMER_MS.wetten,
      };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext) {
    switch (aktion.typ) {
      case 'abgabe': {
        if (z.schritt !== 'abstimmen') return fehler('falscher-schritt');
        if (!offeneSpieler(z.teilnehmer, z.abgaben).includes(aktion.spieler))
          return fehler('nicht-offen');
        // Für alle in der Runde, auch für sich selbst (SPEC 6.11).
        if (!z.teilnehmer.includes(aktion.stimme)) return fehler('ziel-ungueltig');
        const grund = pruefeSiegerwette(
          { auf: aktion.stimme, einsatz: aktion.einsatz },
          z.teilnehmer,
          kontext.chips[aktion.spieler] ?? 0,
        );
        if (grund) return fehler(grund);
        return erfolg(
          nachAbgabe({
            ...z,
            abgaben: {
              ...z.abgaben,
              [aktion.spieler]: { stimme: aktion.stimme, einsatz: aktion.einsatz },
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
        .map(([id, abgabe]) => [id, abgabe && abgabe.stimme === spieler ? null : abgabe]),
    );
    const neu = { ...z, teilnehmer, abgaben };
    return z.schritt === 'abstimmen' ? nachAbgabe(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('fragen', z.index, z.fragen.length),

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const ergebnis of z.ergebnisse) {
      for (const id of ergebnis.richtigGetippt) {
        werte[id] = { ...werte[id], richtigerTipp: (werte[id]?.richtigerTipp ?? 0) + 1 };
      }
      for (const [id, einsatz] of Object.entries(ergebnis.einsaetze)) {
        werte[id] = { ...werte[id], einsatzSumme: (werte[id]?.einsatzSumme ?? 0) + einsatz };
      }
    }
    return werte;
  },

  oeffentlich: ansicht,
  privat: eigeneAnsicht,

  zufallsAktion(z, kontext, zufall) {
    const spieler = werVonUns.schritt(z).offen[0];
    if (!spieler) return { typ: 'weiter' };
    if (zufall.zahl() < 0.08) return { typ: 'zeitAbgelaufen', spieler };
    const ziele = [...z.teilnehmer, ...(zufall.zahl() < 0.03 ? ['niemand'] : [])];
    const { einsatz } = zufallsWette(z.teilnehmer, kontext.chips[spieler] ?? 0, () =>
      zufall.zahl(),
    );
    return { typ: 'abgabe', spieler, stimme: zufall.waehle(ziele), einsatz };
  },
};
