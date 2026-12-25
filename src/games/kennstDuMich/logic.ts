/**
 * Kennst du mich? (DECISIONS.md, ersetzt Wellenlänge): Eine Person steht im Mittelpunkt und
 * wählt geheim eine von zwei Antworten über sich, z. B. „Strand oder Berge?“. Alle anderen
 * tippen geheim, was sie gewählt hat, und setzen 0–300 Chips darauf: richtig doppelt, falsch
 * weg. Die Person im Mittelpunkt bekommt +50 für jeden, der richtig tippt, höchstens 300.
 * Jeder kommt einmal in den Mittelpunkt, am einen Handy höchstens 4 pro Auftritt (Lars 25.12.2026).
 */
import {
  bisHier,
  ichZuerst,
  type Minispiel,
  nurEigene,
  type Schritt,
  type Schrittergebnis,
  durchgangAus,
  serieVon,
} from '../../engine/minispiel';
import {
  BONUS,
  BONUS_PRO_AUFTRITT_MAX,
  KENNST_DU_MICH,
  pruefeEinsatz,
  WETT_MAX,
  werteWetten,
} from '../../engine/scoring';
import {
  fuegePostenZusammen,
  gedeckelterPosten,
  type PostenListe,
  wettPosten,
} from '../../engine/posten';
import { addiere, zufallsEinsatz } from '../../engine/siegerwette';
import { TIMER_MS } from '../../engine/timer';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Zufall } from '../../engine/zufall';
import type { EntwederOder } from './inhalt';

/** Ein Tipp auf die Antwort der Person im Mittelpunkt. null = keine Eingabe (SPEC 4.7). */
export type Tipp = { wahl: number; einsatz: number };

export type KennstDuMichErgebnis = {
  person: SpielerId;
  frage: EntwederOder;
  /** Was die Person gewählt hat: 0 oder 1. */
  wahl: number;
  tipps: Record<SpielerId, Tipp | null>;
  /** Wer richtig getippt hat. */
  erkannt: SpielerId[];
  chips: ChipAenderung;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
};

export type KennstDuMichZustand = {
  teilnehmer: SpielerId[];
  /** Je Person im Mittelpunkt eine Frage, in dieser Reihenfolge. */
  runden: { person: SpielerId; frage: EntwederOder }[];
  index: number;
  schritt: 'waehlen' | 'tippen' | 'aufloesung' | 'fertig';
  /** Geheim: die Antwort der Person im Mittelpunkt. */
  antwort: number | null;
  /** Geheim bis zur Auflösung. */
  tipps: Record<SpielerId, Tipp | null>;
  ergebnisse: KennstDuMichErgebnis[];
};

export type KennstDuMichAktion =
  /** Die Person im Mittelpunkt wählt ihre Antwort: 0 oder 1. */
  | { typ: 'antwort'; spieler: SpielerId; wahl: number }
  | { typ: 'tipp'; spieler: SpielerId; wahl: number; einsatz: number };

/**
 * Personen im Mittelpunkt pro Auftritt (Lars 25.12.2026, wie bei Erfundene Wahrheit): in der Lobby
 * jeder, am einen Handy höchstens 4.
 */
export function personenAnzahl(spielerzahl: number, modus: Modus): number {
  return modus === 'lobby' ? spielerzahl : Math.min(KENNST_DU_MICH.personenEinHandy, spielerzahl);
}

/**
 * Personen reihum aus einer gemischten Reihe: Block für Block die Nächsten, so kommt jeder einmal
 * dran, bevor jemand ein zweites Mal im Mittelpunkt steht. Nie zweimal direkt hintereinander.
 */
export function verteilePersonen(
  teilnehmer: readonly SpielerId[],
  anzahl: number,
  zufall: Zufall,
): SpielerId[] {
  const reihe = zufall.mischen([...teilnehmer]);
  return Array.from({ length: anzahl }, (_, i) => reihe[i % Math.max(1, reihe.length)] ?? '');
}

function runde(z: KennstDuMichZustand) {
  return z.runden[z.index];
}

function tippende(z: KennstDuMichZustand): SpielerId[] {
  const person = runde(z)?.person;
  return z.teilnehmer.filter((id) => id !== person);
}

function offen(z: KennstDuMichZustand): SpielerId[] {
  const r = runde(z);
  if (!r) return [];
  if (z.schritt === 'waehlen') return [r.person];
  if (z.schritt === 'tippen') return tippende(z).filter((id) => !(id in z.tipps));
  return [];
}

/** Ab der Runde `ab` die nächste, deren Person noch dabei ist. */
function naechste(z: KennstDuMichZustand, ab: number): KennstDuMichZustand {
  let index = ab;
  while (index < z.runden.length && !z.teilnehmer.includes(z.runden[index]!.person)) index += 1;
  const basis = { ...z, index, antwort: null, tipps: {} };
  return index >= z.runden.length
    ? { ...basis, schritt: 'fertig' }
    : { ...basis, schritt: 'waehlen' };
}

function aufloesen(z: KennstDuMichZustand): Schrittergebnis<KennstDuMichZustand> {
  const r = runde(z);
  if (!r || z.antwort === null) return { zustand: naechste(z, z.index + 1) };
  const erkannt: SpielerId[] = [];
  const eintraege = [];
  for (const [id, tipp] of Object.entries(z.tipps)) {
    if (!tipp) continue;
    const richtig = tipp.wahl === z.antwort;
    if (richtig) erkannt.push(id);
    eintraege.push({ spieler: id, einsatz: tipp.einsatz, richtig });
  }
  // Doppelt oder nichts (DECISIONS.md), dazu +50 für die Person im Mittelpunkt pro richtigem Tipp, höchstens 300.
  const personBonus =
    erkannt.length > 0
      ? {
          [r.person]: Math.min(BONUS_PRO_AUFTRITT_MAX, erkannt.length * BONUS.erkanntProTreffer),
        }
      : {};
  const chips = addiere(werteWetten(eintraege), personBonus);
  const ergebnis: KennstDuMichErgebnis = {
    person: r.person,
    frage: r.frage,
    wahl: z.antwort,
    tipps: z.tipps,
    erkannt,
    chips,
    posten: fuegePostenZusammen(
      wettPosten(eintraege),
      erkannt.length > 0
        ? {
            [r.person]: gedeckelterPosten(
              {
                art: 'erkannt',
                betrag: erkannt.length * BONUS.erkanntProTreffer,
                anzahl: erkannt.length,
              },
              BONUS_PRO_AUFTRITT_MAX,
            ),
          }
        : {},
    ),
  };
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnisse: [...z.ergebnisse, ergebnis] },
    chips,
  };
}

function nachTipp(z: KennstDuMichZustand): Schrittergebnis<KennstDuMichZustand> {
  return offen(z).length > 0 ? { zustand: z } : aufloesen(z);
}

const gueltigeWahl = (wahl: number) => wahl === 0 || wahl === 1;

export const kennstDuMich: Minispiel<KennstDuMichZustand, KennstDuMichAktion, EntwederOder> = {
  id: 'kennstDuMich',
  saeule: 'soziales',
  minSpieler: 3,
  langsam: false,
  amStueck: true,
  einstieg: false,
  wette: true,
  geheimeSchluessel: ['antwort', 'tipps'],

  posten(z) {
    if (z.schritt !== 'aufloesung') return null;
    return z.ergebnisse[z.ergebnisse.length - 1]?.posten ?? null;
  },

  inhaltsbedarf: personenAnzahl,

  start(kontext, inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const anzahl = personenAnzahl(teilnehmer.length, kontext.modus);
    const personen = verteilePersonen(
      teilnehmer,
      Math.min(anzahl * serieVon(kontext), inhalte.length),
      zufall,
    );
    const runden = personen.map((id, i) => ({ person: id, frage: inhalte[i] as EntwederOder }));
    return naechste(
      {
        teilnehmer,
        runden,
        index: 0,
        schritt: 'waehlen',
        antwort: null,
        tipps: {},
        ergebnisse: [],
      },
      0,
    );
  },

  schritt(z): Schritt {
    if (z.schritt === 'waehlen') {
      return { name: 'waehlen', offen: offen(z), geheim: true, timerMs: TIMER_MS.mittelpunkt };
    }
    if (z.schritt === 'tippen') {
      return { name: 'tippen', offen: offen(z), geheim: true, timerMs: TIMER_MS.wetten };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext) {
    switch (aktion.typ) {
      case 'antwort': {
        if (z.schritt !== 'waehlen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (!gueltigeWahl(aktion.wahl)) return fehler('wahl-ungueltig');
        return erfolg(nachTipp({ ...z, schritt: 'tippen', antwort: aktion.wahl }));
      }
      case 'tipp': {
        if (z.schritt !== 'tippen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (!gueltigeWahl(aktion.wahl)) return fehler('wahl-ungueltig');
        const grund = pruefeEinsatz(aktion.einsatz, kontext.chips[aktion.spieler] ?? 0);
        if (grund) return fehler(grund);
        const tipp: Tipp = { wahl: aktion.wahl, einsatz: aktion.einsatz };
        return erfolg(nachTipp({ ...z, tipps: { ...z.tipps, [aktion.spieler]: tipp } }));
      }
      case 'zeitAbgelaufen': {
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        // Ohne Antwort der Person im Mittelpunkt gibt es nichts zu tippen: die Runde fällt weg.
        if (z.schritt === 'waehlen') return erfolg({ zustand: naechste(z, z.index + 1) });
        return erfolg(nachTipp({ ...z, tipps: { ...z.tipps, [aktion.spieler]: null } }));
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
    const tipps = Object.fromEntries(Object.entries(z.tipps).filter(([id]) => id !== spieler));
    const neu: KennstDuMichZustand = { ...z, teilnehmer, tipps };
    if (z.schritt === 'waehlen' || z.schritt === 'tippen') {
      // Ohne die Person im Mittelpunkt fällt ihre Runde weg.
      if (runde(z)?.person === spieler) return { zustand: naechste(neu, z.index + 1) };
      if (z.schritt === 'tippen') return nachTipp(neu);
    }
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('durchgaenge', z.index, z.runden.length),

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    const plus = (id: SpielerId, schluessel: string, betrag: number) => {
      werte[id] = { ...werte[id], [schluessel]: (werte[id]?.[schluessel] ?? 0) + betrag };
    };
    for (const e of z.ergebnisse) {
      plus(e.person, 'erkannt', e.erkannt.length);
      for (const [id, tipp] of Object.entries(e.tipps)) {
        if (!tipp) continue;
        if (e.erkannt.includes(id)) plus(id, 'richtigerTipp', 1);
        plus(id, 'einsatzSumme', tipp.einsatz);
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
      person: r?.person ?? null,
      // Die Frage sehen alle; was die Person gewählt hat, bleibt bis zur Auflösung geheim.
      frage: r ? { id: r.frage.id, text: r.frage.frage, optionen: r.frage.optionen } : null,
      offen: offen(z),
      ergebnis:
        z.schritt === 'aufloesung' && letztes
          ? {
              gewaehlt: letztes.wahl,
              getippt: letztes.tipps,
              erkannt: letztes.erkannt,
              chips: letztes.chips,
            }
          : undefined,
    };
  },

  privat(z, spieler) {
    const r = runde(z);
    // Die Person im Mittelpunkt sieht ihre eigene Wahl, solange die anderen tippen.
    if (r && r.person === spieler && z.schritt === 'tippen') return { eigeneWahl: z.antwort };
    const tipp = z.tipps[spieler];
    return tipp ? { eigenerTipp: tipp } : {};
  },

  lokal(z, spieler) {
    const aufgeloest = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      // Spätere Personen und Fragen verlassen den Host nicht.
      runden: bisHier(z.runden, z.index),
      // Was die Person gewählt hat, weiß bis zur Auflösung nur sie selbst.
      antwort: aufgeloest || runde(z)?.person === spieler ? z.antwort : null,
      tipps: nurEigene(z.tipps, spieler),
    };
  },

  zufallsAktion(z, kontext, zufall) {
    const spieler = offen(z)[0];
    if (!spieler) return { typ: 'weiter' };
    if (zufall.zahl() < 0.06) return { typ: 'zeitAbgelaufen', spieler };
    // Manchmal ungültig: eine dritte Antwort.
    const wahl = zufall.zahl() < 0.03 ? 2 : zufall.ganz(2);
    if (z.schritt === 'waehlen') return { typ: 'antwort', spieler, wahl };
    const gewuenscht = zufallsEinsatz(() => zufall.zahl());
    // Manchmal ungültig: über dem Höchsteinsatz.
    const einsatz =
      zufall.zahl() < 0.03
        ? WETT_MAX + 10
        : gewuenscht <= (kontext.chips[spieler] ?? 0)
          ? gewuenscht
          : 0;
    return { typ: 'tipp', spieler, wahl, einsatz };
  },
};
