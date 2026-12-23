/**
 * Emoji-Botschaft (DECISIONS.md „Emoji-Botschaft: Ablauf und Sonderfälle“), Ersatz fürs
 * Emoji-Rätsel: Bis zu 3 Botschafter pro Auftritt (Lobby 2). Jeder sieht geheim 2 Begriffe und
 * wählt einen (bis zu 3-mal „Neue Vorschläge“), legt dazu 1 bis 3 Emojis aus einer festen Auswahl
 * und zeigt sie. Die anderen rufen laut, der Botschafter schweigt und tippt an, wer zuerst richtig
 * geraten hat, oder „Keiner“. Erster richtiger Rater +100, Botschafter +100, wenn erraten.
 */
import {
  type Minispiel,
  nurEigene,
  type Schritt,
  type Schrittergebnis,
  durchgangAus,
  serieVon,
  spielerInBloecken,
} from '../../engine/minispiel';
import { buendele, type Posten, type PostenListe } from '../../engine/posten';
import { EMOJI_BOTSCHAFT } from '../../engine/scoring';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import { inAuswahl } from './auswahl';
import type { Begriff } from './inhalt';

/** Eine Botschaft. `rater` null = keiner hat sie erraten (oder es lag kein Emoji). */
export type Botschaft = {
  botschafter: SpielerId;
  begriff: Begriff;
  emojis: string[];
  rater: SpielerId | null;
};

export type EmojiBotschaftZustand = {
  teilnehmer: SpielerId[];
  /** Die Botschafter in ihrer Reihenfolge. */
  botschafter: SpielerId[];
  /** Welcher Botschafter gerade dran ist. */
  index: number;
  schritt: 'waehlen' | 'legen' | 'raten' | 'wer' | 'aufloesung' | 'fertig';
  /** Geheim: die Begriffe jedes Botschafters (erst 2 Vorschläge, dahinter je 2 für jedes „Neue“). */
  begriffe: Record<SpielerId, Begriff[]>;
  /** Wie oft der aktuelle Botschafter schon neue Vorschläge geholt hat. */
  neu: number;
  /** Geheim bis zur Auflösung: der gewählte Begriff des aktuellen Botschafters. */
  gewaehlt: Begriff | null;
  /** Die gezeigten Emojis des aktuellen Botschafters; ab dem Raten für alle sichtbar. */
  emojis: string[];
  botschaften: Botschaft[];
  ergebnis: { chips: ChipAenderung; posten?: PostenListe } | null;
  /** Geheim: IDs der Begriffe, die ein Botschafter wirklich als Vorschlag gesehen hat. */
  gezeigt: string[];
};

export type EmojiBotschaftAktion =
  | { typ: 'neueVorschlaege'; spieler: SpielerId }
  | { typ: 'waehle'; spieler: SpielerId; wahl: number }
  /** Der Botschafter zeigt 1 bis 3 Emojis aus der Auswahl (gleiche dürfen mehrfach vorkommen). */
  | { typ: 'zeigen'; spieler: SpielerId; emojis: string[] }
  /** Der Botschafter tippt an, wer zuerst richtig geraten hat (null = keiner). */
  | { typ: 'erraten'; spieler: SpielerId; rater: SpielerId | null };

/** Die Vorschläge, die der aktuelle Botschafter gerade sieht. */
export function vorschlaege(z: EmojiBotschaftZustand): Begriff[] {
  const wer = z.botschafter[z.index];
  if (!wer) return [];
  const start = z.neu * EMOJI_BOTSCHAFT.vorschlaege;
  // Kommt derselbe Spieler am Stück mehrmals dran, liegen seine Begriffe nach Durchgang getrennt.
  return (z.begriffe[schluessel(z, z.index)] ?? []).slice(
    start,
    start + EMOJI_BOTSCHAFT.vorschlaege,
  );
}

/** Schlüssel der Begriffe eines Durchgangs: der Spieler, ab dem zweiten Auftritt mit Nummer. */
function schluessel(z: Pick<EmojiBotschaftZustand, 'botschafter'>, index: number): SpielerId {
  const wer = z.botschafter[index]!;
  const vorher = z.botschafter.slice(0, index).filter((id) => id === wer).length;
  return vorher === 0 ? wer : `${wer}#${vorher}`;
}

/** Merkt die Vorschläge, die der aktuelle Botschafter gerade sieht, als gezeigt. */
function mitGezeigt(z: EmojiBotschaftZustand): EmojiBotschaftZustand {
  const neu = vorschlaege(z)
    .map((b) => b.id)
    .filter((id) => !z.gezeigt.includes(id));
  return neu.length > 0 ? { ...z, gezeigt: [...z.gezeigt, ...neu] } : z;
}

/** Gibt es noch neue Vorschläge für den aktuellen Botschafter? */
export function neueMoeglich(z: EmojiBotschaftZustand): boolean {
  if (!z.botschafter[z.index]) return false;
  return (
    z.neu < EMOJI_BOTSCHAFT.neueMax &&
    (z.begriffe[schluessel(z, z.index)]?.length ?? 0) > (z.neu + 1) * EMOJI_BOTSCHAFT.vorschlaege
  );
}

/** Ist das eine gültige Botschaft? 1 bis 3 Emojis, alle aus der Auswahl. */
export function gueltigeEmojis(emojis: readonly string[]): boolean {
  return (
    emojis.length >= 1 && emojis.length <= EMOJI_BOTSCHAFT.emojisMax && emojis.every(inAuswahl)
  );
}

function aufloesen(z: EmojiBotschaftZustand): Schrittergebnis<EmojiBotschaftZustand> {
  const chips: Record<SpielerId, number> = {};
  const einzeln: Record<SpielerId, Posten[]> = {};
  const plus = (id: SpielerId, betrag: number, art: 'treffer' | 'botschaftErraten') => {
    if (!z.teilnehmer.includes(id)) return;
    chips[id] = (chips[id] ?? 0) + betrag;
    einzeln[id] = [...(einzeln[id] ?? []), { art, betrag }];
  };
  for (const b of z.botschaften) {
    if (!b.rater) continue;
    plus(b.rater, EMOJI_BOTSCHAFT.rater, 'treffer');
    plus(b.botschafter, EMOJI_BOTSCHAFT.botschafter, 'botschaftErraten');
  }
  // Pro Spieler zusammengefasst: „2 Treffer +200“, „Deine Botschaft wurde erraten +100“.
  const posten = Object.fromEntries(
    Object.entries(einzeln).map(([id, liste]) => [
      id,
      buendele(liste).map(({ mal, ...p }) => ({ ...p, anzahl: mal ?? 1 })),
    ]),
  );
  return { zustand: { ...z, schritt: 'aufloesung', ergebnis: { chips, posten } }, chips };
}

/** Zum nächsten Botschafter, der noch mitspielt und Begriffe hat, oder zur Auflösung. */
function naechster(z: EmojiBotschaftZustand, ab: number): Schrittergebnis<EmojiBotschaftZustand> {
  let index = ab;
  while (
    index < z.botschafter.length &&
    (!z.teilnehmer.includes(z.botschafter[index]!) ||
      (z.begriffe[schluessel(z, index)]?.length ?? 0) === 0)
  ) {
    index += 1;
  }
  const neu: EmojiBotschaftZustand = { ...z, index, neu: 0, gewaehlt: null, emojis: [] };
  if (index >= z.botschafter.length) return aufloesen(neu);
  return { zustand: mitGezeigt({ ...neu, schritt: 'waehlen' }) };
}

function wahl(z: EmojiBotschaftZustand, nummer: number): Schrittergebnis<EmojiBotschaftZustand> {
  const begriff = vorschlaege(z)[nummer];
  if (!begriff) return naechster(z, z.index + 1);
  return { zustand: { ...z, gewaehlt: begriff, schritt: 'legen' } };
}

function abschliessen(
  z: EmojiBotschaftZustand,
  rater: SpielerId | null,
): Schrittergebnis<EmojiBotschaftZustand> {
  const botschaft: Botschaft = {
    botschafter: z.botschafter[z.index]!,
    begriff: z.gewaehlt!,
    emojis: z.emojis,
    rater,
  };
  return naechster({ ...z, botschaften: [...z.botschaften, botschaft] }, z.index + 1);
}

const amZug = (z: EmojiBotschaftZustand): SpielerId[] => {
  if (z.schritt === 'aufloesung' || z.schritt === 'fertig') return [];
  const wer = z.botschafter[z.index];
  return wer ? [wer] : [];
};

/** So viele Botschafter hat ein Auftritt: höchstens 3, in der Lobby höchstens 2. */
export function botschafterAnzahl(spielerzahl: number, modus: Modus): number {
  return Math.min(
    modus === 'lobby' ? EMOJI_BOTSCHAFT.botschafterLobby : EMOJI_BOTSCHAFT.botschafterMax,
    spielerzahl,
  );
}

/** Begriffe pro Botschafter: 2 Vorschläge und je 2 für jedes „Neue Vorschläge“. */
const PRO_BOTSCHAFTER = (1 + EMOJI_BOTSCHAFT.neueMax) * EMOJI_BOTSCHAFT.vorschlaege;

export const emojiBotschaft: Minispiel<EmojiBotschaftZustand, EmojiBotschaftAktion, Begriff> = {
  id: 'emojiBotschaft',
  saeule: 'skill',
  minSpieler: 3,
  // Joker „Ergebnis klauen“ wie bei Summen (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“).
  ergebnisKlauen: true,
  langsam: false,
  amStueck: true,
  einstieg: false,
  geheimeSchluessel: ['begriffe', 'gewaehlt', 'gezeigt'],

  gezeigt(z) {
    return z.gezeigt;
  },

  posten(z) {
    return z.schritt === 'aufloesung' ? (z.ergebnis?.posten ?? null) : null;
  },

  inhaltsbedarf(spielerzahl, modus) {
    return botschafterAnzahl(spielerzahl, modus) * PRO_BOTSCHAFTER;
  },

  start(kontext, inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const botschafter = spielerInBloecken(
      teilnehmer,
      botschafterAnzahl(teilnehmer.length, kontext.modus),
      serieVon(kontext),
      zufall,
    );
    const gemischt = zufall.mischen([...inhalte]);
    const begriffe: Record<SpielerId, Begriff[]> = {};
    // Reihum verteilen: Bei wenig Inhalt hat so jeder Botschafter wenigstens erste Vorschläge.
    botschafter.forEach((_, i) => {
      begriffe[schluessel({ botschafter }, i)] = gemischt
        .filter((__, j) => j % botschafter.length === i)
        .slice(0, PRO_BOTSCHAFTER);
    });
    const z: EmojiBotschaftZustand = {
      teilnehmer,
      botschafter,
      index: 0,
      schritt: 'waehlen',
      begriffe,
      neu: 0,
      gewaehlt: null,
      emojis: [],
      botschaften: [],
      ergebnis: null,
      gezeigt: [],
    };
    return naechster(z, 0).zustand;
  },

  schritt(z): Schritt {
    const offen = amZug(z);
    if (z.schritt === 'waehlen') {
      return {
        name: `waehlen-${z.index}`,
        offen,
        geheim: true,
        timerMs: EMOJI_BOTSCHAFT.waehlenMs,
      };
    }
    if (z.schritt === 'legen') {
      return { name: `legen-${z.index}`, offen, geheim: true, timerMs: EMOJI_BOTSCHAFT.legenMs };
    }
    if (z.schritt === 'raten') {
      return {
        name: `raten-${z.index}`,
        offen,
        geheim: false,
        timerMs: EMOJI_BOTSCHAFT.ratenMs,
        festeZeit: true,
      };
    }
    if (z.schritt === 'wer') {
      return { name: `wer-${z.index}`, offen, geheim: false, timerMs: EMOJI_BOTSCHAFT.werMs };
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
      case 'zeigen':
        if (z.schritt !== 'legen') return fehler('falscher-schritt');
        if (!amZug(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (!gueltigeEmojis(aktion.emojis)) return fehler('emojis-ungueltig');
        return erfolg({ zustand: { ...z, emojis: [...aktion.emojis], schritt: 'raten' } });
      case 'erraten':
        // Antippen geht schon während des Ratens, nicht erst nach Ablauf.
        if (z.schritt !== 'raten' && z.schritt !== 'wer') return fehler('falscher-schritt');
        if (!amZug(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (aktion.rater !== null) {
          if (aktion.rater === aktion.spieler) return fehler('botschafter-raet-nicht');
          if (!z.teilnehmer.includes(aktion.rater)) return fehler('unbekannter-spieler');
        }
        return erfolg(abschliessen(z, aktion.rater));
      case 'zeitAbgelaufen':
        if (!amZug(z).includes(aktion.spieler)) return fehler('nicht-offen');
        // Beim Wählen nimmt die App den ersten Vorschlag. Liegt beim Zeitende kein Emoji, gibt es
        // nichts zu raten (gelegte Emojis gibt die Oberfläche vorher selbst ab). Nach dem Raten
        // bleibt Zeit zum Antippen; ist die auch um, hat es keiner erraten.
        if (z.schritt === 'waehlen') return erfolg(wahl(z, 0));
        if (z.schritt === 'legen') return erfolg(abschliessen(z, null));
        if (z.schritt === 'raten') return erfolg({ zustand: { ...z, schritt: 'wer' } });
        return erfolg(abschliessen(z, null));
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
    // Ist der aktuelle Botschafter weg, kommt der nächste dran; spätere überspringt `naechster`.
    if (z.botschafter[z.index] === spieler) return naechster(neu, z.index + 1);
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('botschaften', z.index, z.botschafter.length),

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const b of z.botschaften) {
      if (!b.rater) continue;
      werte[b.rater] = { skillSiege: (werte[b.rater]?.skillSiege ?? 0) + 1 };
    }
    return werte;
  },

  oeffentlich(z) {
    const sichtbar = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    return {
      schritt: z.schritt,
      offen: amZug(z),
      botschafter: z.botschafter,
      index: z.index,
      // Die Emojis sieht jeder, sobald sie gezeigt sind; die Begriffe erst in der Auflösung.
      emojis: z.schritt === 'raten' || z.schritt === 'wer' ? z.emojis : [],
      botschaften: z.botschaften.map((b) => ({
        botschafter: b.botschafter,
        emojis: b.emojis,
        rater: b.rater,
      })),
      ergebnis: sichtbar ? { ...z.ergebnis, botschaften: z.botschaften } : undefined,
    };
  },

  privat(z, spieler) {
    if (z.botschafter[z.index] !== spieler) return {};
    return { vorschlaege: vorschlaege(z), neuMoeglich: neueMoeglich(z), gewaehlt: z.gewaehlt };
  },

  lokal(z, spieler) {
    // In der Auflösung steht, was gesucht war; die übrigen Vorschläge braucht niemand.
    if (z.schritt === 'aufloesung' || z.schritt === 'fertig') {
      return { ...z, begriffe: {}, gezeigt: [] };
    }
    // Die Vorschläge und den gewählten Begriff kennt nur der Botschafter. Was schon gesucht war,
    // steht erst in der Auflösung.
    const istBotschafter = spieler !== null && spieler === z.botschafter[z.index];
    const eigene: Record<SpielerId, Begriff[]> = {};
    if (istBotschafter) eigene[schluessel(z, z.index)] = z.begriffe[schluessel(z, z.index)] ?? [];
    return {
      ...z,
      begriffe: istBotschafter ? { ...nurEigene(z.begriffe, spieler), ...eigene } : {},
      gezeigt: [],
      gewaehlt: istBotschafter ? z.gewaehlt : null,
      botschaften: z.botschaften.map((b) => ({ ...b, begriff: { id: '', begriff: '' } })),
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
    if (z.schritt === 'legen') {
      const auswahl = ['🐶', '🏠', '❤️', '🍕', '🚀', '👍'];
      const anzahl = 1 + zufall.ganz(EMOJI_BOTSCHAFT.emojisMax);
      const emojis = Array.from({ length: anzahl }, () => auswahl[zufall.ganz(auswahl.length)]!);
      return { typ: 'zeigen', spieler, emojis };
    }
    const andere = z.teilnehmer.filter((id) => id !== spieler);
    if (zufall.zahl() < 0.3 || andere.length === 0) return { typ: 'erraten', spieler, rater: null };
    return { typ: 'erraten', spieler, rater: andere[zufall.ganz(andere.length)]! };
  },
};
