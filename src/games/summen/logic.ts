/**
 * Summen (SPEC 6.18, DECISIONS.md „Summen: Ablauf und Sonderfälle“): Bis zu 3 Summer pro
 * Auftritt. Jeder sieht geheim 2 Songs, wählt einen (oder einmal „Neue Vorschläge“), summt
 * ihn 20 Sekunden ohne Worte, und die anderen rufen. Der Summer tippt an, wer zuerst richtig
 * geraten hat, oder „Keiner“. Erster richtiger Rater +100, Summer +100, wenn erraten.
 */
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { SUMMEN } from '../../engine/scoring';
import { type ChipAenderung, erfolg, fehler, type SpielerId } from '../../engine/typen';
import type { Song } from './inhalt';

/** Ein Auftritt eines Summers. `rater` null = keiner hat es erraten. */
export type SummAuftritt = { summer: SpielerId; song: Song; rater: SpielerId | null };

export type SummenZustand = {
  teilnehmer: SpielerId[];
  /** Die Summer in ihrer Reihenfolge. */
  summer: SpielerId[];
  /** Welcher Summer gerade dran ist. */
  index: number;
  schritt: 'waehlen' | 'summen' | 'wer' | 'aufloesung' | 'fertig';
  /** Geheim: die Songs jedes Summers (erst 2 Vorschläge, dahinter 2 neue). */
  songs: Record<SpielerId, Song[]>;
  /** Hat der aktuelle Summer schon neue Vorschläge geholt? */
  neu: boolean;
  /** Geheim bis zur Auflösung: der gewählte Song des aktuellen Summers. */
  gewaehlt: Song | null;
  auftritte: SummAuftritt[];
  ergebnis: { chips: ChipAenderung } | null;
};

export type SummenAktion =
  | { typ: 'neueVorschlaege'; spieler: SpielerId }
  | { typ: 'waehle'; spieler: SpielerId; wahl: number }
  /** Der Summer tippt an, wer zuerst richtig geraten hat (null = keiner). */
  | { typ: 'erraten'; spieler: SpielerId; rater: SpielerId | null };

/** Die Vorschläge, die der aktuelle Summer gerade sieht. */
export function vorschlaege(z: SummenZustand): Song[] {
  const summer = z.summer[z.index];
  if (!summer) return [];
  const start = z.neu ? SUMMEN.vorschlaege : 0;
  return (z.songs[summer] ?? []).slice(start, start + SUMMEN.vorschlaege);
}

/** Gibt es noch neue Vorschläge für den aktuellen Summer? */
export function neueMoeglich(z: SummenZustand): boolean {
  const summer = z.summer[z.index];
  return !z.neu && !!summer && (z.songs[summer]?.length ?? 0) > SUMMEN.vorschlaege;
}

function aufloesen(z: SummenZustand): Schrittergebnis<SummenZustand> {
  const chips: Record<SpielerId, number> = {};
  const plus = (id: SpielerId, betrag: number) => {
    if (z.teilnehmer.includes(id)) chips[id] = (chips[id] ?? 0) + betrag;
  };
  for (const a of z.auftritte) {
    if (!a.rater) continue;
    plus(a.rater, SUMMEN.rater);
    plus(a.summer, SUMMEN.summer);
  }
  return { zustand: { ...z, schritt: 'aufloesung', ergebnis: { chips } }, chips };
}

/** Zum nächsten Summer, der noch mitspielt, oder zur Auflösung. */
function naechster(z: SummenZustand, ab: number): Schrittergebnis<SummenZustand> {
  let index = ab;
  while (index < z.summer.length && !z.teilnehmer.includes(z.summer[index]!)) index += 1;
  const neu: SummenZustand = { ...z, index, neu: false, gewaehlt: null };
  if (index >= z.summer.length) return aufloesen(neu);
  return { zustand: { ...neu, schritt: 'waehlen' } };
}

function wahl(z: SummenZustand, nummer: number): Schrittergebnis<SummenZustand> {
  const song = vorschlaege(z)[nummer];
  if (!song) return naechster(z, z.index + 1);
  return { zustand: { ...z, gewaehlt: song, schritt: 'summen' } };
}

function erraten(z: SummenZustand, rater: SpielerId | null): Schrittergebnis<SummenZustand> {
  const summer = z.summer[z.index]!;
  const auftritt: SummAuftritt = { summer, song: z.gewaehlt!, rater };
  return naechster({ ...z, auftritte: [...z.auftritte, auftritt] }, z.index + 1);
}

const amZug = (z: SummenZustand): SpielerId[] => {
  if (z.schritt !== 'waehlen' && z.schritt !== 'summen' && z.schritt !== 'wer') return [];
  const summer = z.summer[z.index];
  return summer ? [summer] : [];
};

export const summen: Minispiel<SummenZustand, SummenAktion, Song> = {
  id: 'summen',
  saeule: 'skill',
  minSpieler: 3,
  langsam: false,
  einstieg: false,
  geheimeSchluessel: ['songs', 'gewaehlt'],

  inhaltsbedarf(spielerzahl) {
    return Math.min(SUMMEN.summerMax, spielerzahl) * 2 * SUMMEN.vorschlaege;
  },

  start(kontext, inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const summer = zufall.mischen([...teilnehmer]).slice(0, SUMMEN.summerMax);
    const gemischt = zufall.mischen([...inhalte]);
    const proSummer = 2 * SUMMEN.vorschlaege;
    const songs: Record<SpielerId, Song[]> = {};
    summer.forEach((id, i) => {
      songs[id] = gemischt.slice(i * proSummer, (i + 1) * proSummer);
    });
    // Ohne genug Songs summt nur, wer mindestens einen Vorschlag hat.
    const mitSong = summer.filter((id) => (songs[id]?.length ?? 0) > 0);
    const z: SummenZustand = {
      teilnehmer,
      summer: mitSong,
      index: 0,
      schritt: 'waehlen',
      songs,
      neu: false,
      gewaehlt: null,
      auftritte: [],
      ergebnis: null,
    };
    return mitSong.length > 0 ? z : aufloesen(z).zustand;
  },

  schritt(z): Schritt {
    const offen = amZug(z);
    if (z.schritt === 'waehlen') {
      return { name: `waehlen-${z.index}`, offen, geheim: true, timerMs: SUMMEN.waehlenMs };
    }
    if (z.schritt === 'summen') {
      return { name: `summen-${z.index}`, offen, geheim: false, timerMs: SUMMEN.summenMs };
    }
    if (z.schritt === 'wer') {
      return { name: `wer-${z.index}`, offen, geheim: false, timerMs: SUMMEN.werMs };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'neueVorschlaege':
        if (z.schritt !== 'waehlen') return fehler('falscher-schritt');
        if (!amZug(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (!neueMoeglich(z)) return fehler('keine-neuen');
        return erfolg({ zustand: { ...z, neu: true } });
      case 'waehle':
        if (z.schritt !== 'waehlen') return fehler('falscher-schritt');
        if (!amZug(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (!vorschlaege(z)[aktion.wahl]) return fehler('wahl-ungueltig');
        return erfolg(wahl(z, aktion.wahl));
      case 'erraten': {
        // Erraten geht schon während des Summens, nicht erst nach Ablauf.
        if (z.schritt !== 'summen' && z.schritt !== 'wer') return fehler('falscher-schritt');
        if (!amZug(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (aktion.rater !== null) {
          if (aktion.rater === aktion.spieler) return fehler('summer-raet-nicht');
          if (!z.teilnehmer.includes(aktion.rater)) return fehler('unbekannter-spieler');
        }
        return erfolg(erraten(z, aktion.rater));
      }
      case 'zeitAbgelaufen':
        if (!amZug(z).includes(aktion.spieler)) return fehler('nicht-offen');
        // Beim Wählen nimmt die App den ersten Vorschlag, nach dem Summen bleibt Zeit zum
        // Antippen; ist die auch um, hat es keiner erraten.
        if (z.schritt === 'waehlen') return erfolg(wahl(z, 0));
        if (z.schritt === 'summen') return erfolg({ zustand: { ...z, schritt: 'wer' } });
        return erfolg(erraten(z, null));
      case 'weiter':
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'fertig' } });
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const neu = { ...z, teilnehmer };
    if (z.schritt === 'aufloesung' || z.schritt === 'fertig') return { zustand: neu };
    // Ist der aktuelle Summer weg, kommt der nächste dran; spätere Summer überspringt
    // `naechster` von selbst.
    if (z.summer[z.index] === spieler) return naechster(neu, z.index + 1);
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const a of z.auftritte) {
      if (!a.rater) continue;
      werte[a.rater] = { skillSiege: (werte[a.rater]?.skillSiege ?? 0) + 1 };
    }
    return werte;
  },

  oeffentlich(z) {
    const sichtbar = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    return {
      schritt: z.schritt,
      offen: amZug(z),
      summer: z.summer,
      index: z.index,
      // Die Songs erst in der Auflösung, damit niemand mitliest.
      auftritte: z.auftritte.map((a) => ({ summer: a.summer, rater: a.rater })),
      ergebnis: sichtbar ? { ...z.ergebnis, auftritte: z.auftritte } : undefined,
    };
  },

  privat(z, spieler) {
    if (z.summer[z.index] !== spieler) return {};
    return { vorschlaege: vorschlaege(z), neuMoeglich: neueMoeglich(z), gewaehlt: z.gewaehlt };
  },

  zufallsAktion(z, _kontext, zufall) {
    const spieler = amZug(z)[0];
    if (!spieler) return { typ: 'weiter' };
    if (zufall.zahl() < 0.05) return { typ: 'zeitAbgelaufen', spieler };
    if (z.schritt === 'waehlen') {
      if (neueMoeglich(z) && zufall.zahl() < 0.2) return { typ: 'neueVorschlaege', spieler };
      return { typ: 'waehle', spieler, wahl: zufall.ganz(vorschlaege(z).length) };
    }
    const andere = z.teilnehmer.filter((id) => id !== spieler);
    if (zufall.zahl() < 0.3 || andere.length === 0) return { typ: 'erraten', spieler, rater: null };
    return { typ: 'erraten', spieler, rater: andere[zufall.ganz(andere.length)]! };
  },
};
