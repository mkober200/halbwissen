/**
 * Summen (SPEC 6.18, DECISIONS.md „Summen: Ablauf und Sonderfälle“): Bis zu 3 Summer pro
 * Auftritt. Jeder sieht geheim 2 bekannte Songs, wählt einen (oder bis zu 5-mal „Neue
 * Vorschläge“), summt ihn 20 Sekunden ohne Worte, und die anderen rufen. Der Summer tippt an,
 * wer zuerst richtig geraten hat, oder „Keiner“. Erster richtiger Rater +100, Summer +100, wenn
 * erraten; nur fast richtig (DECISIONS.md „Summen: bekannte Songs, neue Vorschläge, fast
 * richtig“) bringt beiden die Hälfte.
 */
import {
  type Minispiel,
  nurEigene,
  type Schritt,
  type Schrittergebnis,
  durchgangAus,
} from '../../engine/minispiel';
import { buendele, type Posten, type PostenListe } from '../../engine/posten';
import { SUMMEN } from '../../engine/scoring';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Song } from './inhalt';

/**
 * Ein Auftritt eines Summers. `rater` null = keiner hat es erraten. `halb`: der Titel war nur
 * fast richtig (z. B. „Break Free“ statt „I Want to Break Free“), dann gibt es halbe Chips.
 */
export type SummAuftritt = {
  summer: SpielerId;
  song: Song;
  rater: SpielerId | null;
  halb?: boolean;
};

export type SummenZustand = {
  teilnehmer: SpielerId[];
  /** Die Summer in ihrer Reihenfolge. */
  summer: SpielerId[];
  /** Welcher Summer gerade dran ist. */
  index: number;
  schritt: 'waehlen' | 'summen' | 'wer' | 'aufloesung' | 'fertig';
  /** Geheim: die Songs jedes Summers (erst 2 Vorschläge, dahinter je 2 für jedes „Neue“). */
  songs: Record<SpielerId, Song[]>;
  /** Wie oft der aktuelle Summer schon neue Vorschläge geholt hat (höchstens `SUMMEN.neueMax`). */
  neu: number;
  /** Geheim bis zur Auflösung: der gewählte Song des aktuellen Summers. */
  gewaehlt: Song | null;
  auftritte: SummAuftritt[];
  ergebnis: { chips: ChipAenderung; posten?: PostenListe } | null;
  /**
   * Geheim: IDs der Songs, die ein Summer wirklich als Vorschlag gesehen hat. Nur sie gelten als
   * gespielt (DECISIONS.md „Summen: nur gezeigte Songs gelten als gespielt“). Fehlt in alten Ständen.
   */
  gezeigt?: string[];
};

export type SummenAktion =
  | { typ: 'neueVorschlaege'; spieler: SpielerId }
  | { typ: 'waehle'; spieler: SpielerId; wahl: number }
  /** Der Summer tippt an, wer zuerst richtig geraten hat (null = keiner), `halb` = fast richtig. */
  | { typ: 'erraten'; spieler: SpielerId; rater: SpielerId | null; halb?: boolean };

/** Die Vorschläge, die der aktuelle Summer gerade sieht. */
export function vorschlaege(z: SummenZustand): Song[] {
  const summer = z.summer[z.index];
  if (!summer) return [];
  const start = z.neu * SUMMEN.vorschlaege;
  return (z.songs[summer] ?? []).slice(start, start + SUMMEN.vorschlaege);
}

/** Merkt die Vorschläge, die der aktuelle Summer gerade sieht, als gezeigt. */
function mitGezeigt(z: SummenZustand): SummenZustand {
  const bisher = z.gezeigt ?? [];
  const neu = vorschlaege(z)
    .map((s) => s.id)
    .filter((id) => !bisher.includes(id));
  return neu.length > 0 ? { ...z, gezeigt: [...bisher, ...neu] } : z;
}

/** Gibt es noch neue Vorschläge für den aktuellen Summer? */
export function neueMoeglich(z: SummenZustand): boolean {
  const summer = z.summer[z.index];
  return (
    z.neu < SUMMEN.neueMax &&
    !!summer &&
    (z.songs[summer]?.length ?? 0) > (z.neu + 1) * SUMMEN.vorschlaege
  );
}

function aufloesen(z: SummenZustand): Schrittergebnis<SummenZustand> {
  const chips: Record<SpielerId, number> = {};
  const einzeln: Record<SpielerId, Posten[]> = {};
  const plus = (id: SpielerId, betrag: number, art: 'treffer' | 'erraten') => {
    if (!z.teilnehmer.includes(id)) return;
    chips[id] = (chips[id] ?? 0) + betrag;
    einzeln[id] = [...(einzeln[id] ?? []), { art, betrag }];
  };
  for (const a of z.auftritte) {
    if (!a.rater) continue;
    const anteil = a.halb ? 0.5 : 1;
    plus(a.rater, Math.round(SUMMEN.rater * anteil), 'treffer');
    plus(a.summer, Math.round(SUMMEN.summer * anteil), 'erraten');
  }
  // Pro Spieler zusammengefasst: „2 Songs erraten +100“, „1-mal wurde dein Song erkannt +50“.
  const posten = Object.fromEntries(
    Object.entries(einzeln).map(([id, liste]) => [
      id,
      buendele(liste).map(({ mal, ...p }) => ({ ...p, anzahl: mal ?? 1 })),
    ]),
  );
  return { zustand: { ...z, schritt: 'aufloesung', ergebnis: { chips, posten } }, chips };
}

/** Zum nächsten Summer, der noch mitspielt, oder zur Auflösung. */
function naechster(z: SummenZustand, ab: number): Schrittergebnis<SummenZustand> {
  let index = ab;
  while (index < z.summer.length && !z.teilnehmer.includes(z.summer[index]!)) index += 1;
  const neu: SummenZustand = { ...z, index, neu: 0, gewaehlt: null };
  if (index >= z.summer.length) return aufloesen(neu);
  return { zustand: mitGezeigt({ ...neu, schritt: 'waehlen' }) };
}

function wahl(z: SummenZustand, nummer: number): Schrittergebnis<SummenZustand> {
  const song = vorschlaege(z)[nummer];
  if (!song) return naechster(z, z.index + 1);
  return { zustand: { ...z, gewaehlt: song, schritt: 'summen' } };
}

function erraten(
  z: SummenZustand,
  rater: SpielerId | null,
  halb = false,
): Schrittergebnis<SummenZustand> {
  const summer = z.summer[z.index]!;
  const auftritt: SummAuftritt = {
    summer,
    song: z.gewaehlt!,
    rater,
    ...(rater && halb ? { halb: true } : {}),
  };
  return naechster({ ...z, auftritte: [...z.auftritte, auftritt] }, z.index + 1);
}

const amZug = (z: SummenZustand): SpielerId[] => {
  if (z.schritt !== 'waehlen' && z.schritt !== 'summen' && z.schritt !== 'wer') return [];
  const summer = z.summer[z.index];
  return summer ? [summer] : [];
};

/** So viele Summer hat ein Auftritt: höchstens 3, in der Lobby höchstens 2. */
/**
 * Wie viele summen: etwa die Hälfte der Spieler, am einen Handy mindestens 3, in der Lobby
 * mindestens 2, höchstens 5 (DECISIONS.md „Summen: mehr Summer bei mehr Spielern“).
 */
export function summerAnzahl(spielerzahl: number, modus: Modus): number {
  const mindestens = modus === 'lobby' ? SUMMEN.summerMinLobby : SUMMEN.summerMin;
  const haelfte = Math.ceil(spielerzahl / 2);
  return Math.min(spielerzahl, SUMMEN.summerMax, Math.max(mindestens, haelfte));
}

export const summen: Minispiel<SummenZustand, SummenAktion, Song> = {
  id: 'summen',
  saeule: 'skill',
  minSpieler: 3,
  // Joker „Ergebnis klauen“ (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“).
  langsam: false,
  einstieg: false,
  geheimeSchluessel: ['songs', 'gewaehlt', 'gezeigt'],

  gezeigt(z) {
    return z.gezeigt ?? [];
  },

  posten(z) {
    return z.schritt === 'aufloesung' ? (z.ergebnis?.posten ?? null) : null;
  },

  inhaltsbedarf(spielerzahl, modus) {
    return summerAnzahl(spielerzahl, modus) * (1 + SUMMEN.neueMax) * SUMMEN.vorschlaege;
  },

  start(kontext, inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const summer = zufall
      .mischen([...teilnehmer])
      .slice(0, summerAnzahl(teilnehmer.length, kontext.modus));
    const gemischt = zufall.mischen([...inhalte]);
    const proSummer = (1 + SUMMEN.neueMax) * SUMMEN.vorschlaege;
    const songs: Record<SpielerId, Song[]> = {};
    // Reihum verteilen: Bei wenig Inhalt hat so jeder Summer wenigstens erste Vorschläge.
    summer.forEach((id, i) => {
      songs[id] = gemischt.filter((_, j) => j % summer.length === i).slice(0, proSummer);
    });
    // Ohne genug Songs summt nur, wer mindestens einen Vorschlag hat.
    const mitSong = summer.filter((id) => (songs[id]?.length ?? 0) > 0);
    const z: SummenZustand = {
      teilnehmer,
      summer: mitSong,
      index: 0,
      schritt: 'waehlen',
      songs,
      neu: 0,
      gewaehlt: null,
      auftritte: [],
      ergebnis: null,
      gezeigt: [],
    };
    return mitSong.length > 0 ? mitGezeigt(z) : aufloesen(z).zustand;
  },

  schritt(z): Schritt {
    const offen = amZug(z);
    if (z.schritt === 'waehlen') {
      return { name: `waehlen-${z.index}`, offen, geheim: true, timerMs: SUMMEN.waehlenMs };
    }
    if (z.schritt === 'summen') {
      return {
        name: `summen-${z.index}`,
        offen,
        geheim: false,
        timerMs: SUMMEN.summenMs,
        festeZeit: true,
      };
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
        return erfolg({ zustand: mitGezeigt({ ...z, neu: z.neu + 1 }) });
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
        return erfolg(erraten(z, aktion.rater, aktion.halb === true));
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
  durchgang: (z) => durchgangAus('summer', z.index, z.summer.length),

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

  lokal(z, spieler) {
    // In der Auflösung steht, was gesummt wurde; die übrigen Vorschläge braucht niemand.
    if (z.schritt === 'aufloesung' || z.schritt === 'fertig') {
      return { ...z, songs: {}, gezeigt: [] };
    }
    // Die Vorschläge und den gewählten Song kennt nur der Summer. Was schon gesummt wurde, steht
    // erst in der Auflösung.
    const summer = z.summer[z.index];
    const istSummer = spieler !== null && spieler === summer;
    return {
      ...z,
      songs: istSummer ? nurEigene(z.songs, spieler) : {},
      gezeigt: [],
      gewaehlt: istSummer ? z.gewaehlt : null,
      auftritte: z.auftritte.map((a) => ({ ...a, song: { id: '', titel: '', interpret: '' } })),
    };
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
    const rater = andere[zufall.ganz(andere.length)]!;
    return { typ: 'erraten', spieler, rater, ...(zufall.zahl() < 0.2 ? { halb: true } : {}) };
  },
};
