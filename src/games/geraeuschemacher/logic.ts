/**
 * Geräuschemacher (DECISIONS.md „Geräuschemacher: Ablauf und Sonderfälle“), Ersatz für die
 * Emoji-Botschaft: Bis zu 3 Geräuschemacher pro Auftritt (Lobby 2). Jeder sieht geheim 2
 * Geräusche und wählt eines (bis zu 3-mal „Neue Vorschläge“), dann macht er es 30 Sekunden lang
 * nach, ohne Wörter. Die anderen rufen laut, er tippt an, wer zuerst richtig geraten hat, oder
 * „Keiner“. Erster richtiger Rater +100, Geräuschemacher +100, wenn erraten.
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
import { GERAEUSCHEMACHER } from '../../engine/scoring';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Begriff } from './inhalt';

/** Ein Auftritt. `rater` null = keiner hat das Geräusch erraten. */
export type GeraeuschAuftritt = {
  macher: SpielerId;
  begriff: Begriff;
  rater: SpielerId | null;
};

export type GeraeuschemacherZustand = {
  teilnehmer: SpielerId[];
  /** Die Geräuschemacher in ihrer Reihenfolge. */
  macher: SpielerId[];
  /** Welcher Geräuschemacher gerade dran ist. */
  index: number;
  schritt: 'waehlen' | 'raten' | 'wer' | 'aufloesung' | 'fertig';
  /** Geheim: die Geräusche jedes Geräuschemachers (erst 2 Vorschläge, dahinter je 2 für jedes „Neue“). */
  begriffe: Record<SpielerId, Begriff[]>;
  /** Wie oft der aktuelle Geräuschemacher schon neue Vorschläge geholt hat. */
  neu: number;
  /** Geheim bis zur Auflösung: das gewählte Geräusch des aktuellen Geräuschemachers. */
  gewaehlt: Begriff | null;
  auftritte: GeraeuschAuftritt[];
  ergebnis: { chips: ChipAenderung; posten?: PostenListe } | null;
  /** Geheim: IDs der Geräusche, die ein Geräuschemacher wirklich als Vorschlag gesehen hat. */
  gezeigt: string[];
};

export type GeraeuschemacherAktion =
  | { typ: 'neueVorschlaege'; spieler: SpielerId }
  | { typ: 'waehle'; spieler: SpielerId; wahl: number }
  /** Der Geräuschemacher tippt an, wer zuerst richtig geraten hat (null = keiner). */
  | { typ: 'erraten'; spieler: SpielerId; rater: SpielerId | null };

/** Die Vorschläge, die der aktuelle Geräuschemacher gerade sieht. */
export function vorschlaege(z: GeraeuschemacherZustand): Begriff[] {
  const wer = z.macher[z.index];
  if (!wer) return [];
  const start = z.neu * GERAEUSCHEMACHER.vorschlaege;
  // Kommt derselbe Spieler am Stück mehrmals dran, liegen seine Geräusche nach Durchgang getrennt.
  return (z.begriffe[schluessel(z, z.index)] ?? []).slice(
    start,
    start + GERAEUSCHEMACHER.vorschlaege,
  );
}

/** Schlüssel der Geräusche eines Durchgangs: der Spieler, ab dem zweiten Auftritt mit Nummer. */
function schluessel(z: Pick<GeraeuschemacherZustand, 'macher'>, index: number): SpielerId {
  const wer = z.macher[index]!;
  const vorher = z.macher.slice(0, index).filter((id) => id === wer).length;
  return vorher === 0 ? wer : `${wer}#${vorher}`;
}

/** Merkt die Vorschläge, die der aktuelle Geräuschemacher gerade sieht, als gezeigt. */
function mitGezeigt(z: GeraeuschemacherZustand): GeraeuschemacherZustand {
  const neu = vorschlaege(z)
    .map((b) => b.id)
    .filter((id) => !z.gezeigt.includes(id));
  return neu.length > 0 ? { ...z, gezeigt: [...z.gezeigt, ...neu] } : z;
}

/** Gibt es noch neue Vorschläge für den aktuellen Geräuschemacher? */
export function neueMoeglich(z: GeraeuschemacherZustand): boolean {
  if (!z.macher[z.index]) return false;
  return (
    z.neu < GERAEUSCHEMACHER.neueMax &&
    (z.begriffe[schluessel(z, z.index)]?.length ?? 0) > (z.neu + 1) * GERAEUSCHEMACHER.vorschlaege
  );
}

function aufloesen(z: GeraeuschemacherZustand): Schrittergebnis<GeraeuschemacherZustand> {
  const chips: Record<SpielerId, number> = {};
  const einzeln: Record<SpielerId, Posten[]> = {};
  const plus = (id: SpielerId, betrag: number, art: 'treffer' | 'geraeuschErraten') => {
    if (!z.teilnehmer.includes(id)) return;
    chips[id] = (chips[id] ?? 0) + betrag;
    einzeln[id] = [...(einzeln[id] ?? []), { art, betrag }];
  };
  for (const a of z.auftritte) {
    if (!a.rater) continue;
    plus(a.rater, GERAEUSCHEMACHER.rater, 'treffer');
    plus(a.macher, GERAEUSCHEMACHER.macher, 'geraeuschErraten');
  }
  // Pro Spieler zusammengefasst: „2 Treffer +200“, „Dein Geräusch wurde erraten +100“.
  const posten = Object.fromEntries(
    Object.entries(einzeln).map(([id, liste]) => [
      id,
      buendele(liste).map(({ mal, ...p }) => ({ ...p, anzahl: mal ?? 1 })),
    ]),
  );
  return { zustand: { ...z, schritt: 'aufloesung', ergebnis: { chips, posten } }, chips };
}

/** Zum nächsten Geräuschemacher, der noch mitspielt und Geräusche hat, oder zur Auflösung. */
function naechster(
  z: GeraeuschemacherZustand,
  ab: number,
): Schrittergebnis<GeraeuschemacherZustand> {
  let index = ab;
  while (
    index < z.macher.length &&
    (!z.teilnehmer.includes(z.macher[index]!) ||
      (z.begriffe[schluessel(z, index)]?.length ?? 0) === 0)
  ) {
    index += 1;
  }
  const neu: GeraeuschemacherZustand = { ...z, index, neu: 0, gewaehlt: null };
  if (index >= z.macher.length) return aufloesen(neu);
  return { zustand: mitGezeigt({ ...neu, schritt: 'waehlen' }) };
}

function wahl(
  z: GeraeuschemacherZustand,
  nummer: number,
): Schrittergebnis<GeraeuschemacherZustand> {
  const begriff = vorschlaege(z)[nummer];
  if (!begriff) return naechster(z, z.index + 1);
  return { zustand: { ...z, gewaehlt: begriff, schritt: 'raten' } };
}

function abschliessen(
  z: GeraeuschemacherZustand,
  rater: SpielerId | null,
): Schrittergebnis<GeraeuschemacherZustand> {
  const auftritt: GeraeuschAuftritt = { macher: z.macher[z.index]!, begriff: z.gewaehlt!, rater };
  return naechster({ ...z, auftritte: [...z.auftritte, auftritt] }, z.index + 1);
}

const amZug = (z: GeraeuschemacherZustand): SpielerId[] => {
  if (z.schritt === 'aufloesung' || z.schritt === 'fertig') return [];
  const wer = z.macher[z.index];
  return wer ? [wer] : [];
};

/** So viele Geräuschemacher hat ein Auftritt: höchstens 3, in der Lobby höchstens 2. */
export function macherAnzahl(spielerzahl: number, modus: Modus): number {
  return Math.min(
    modus === 'lobby' ? GERAEUSCHEMACHER.macherLobby : GERAEUSCHEMACHER.macherMax,
    spielerzahl,
  );
}

/** Geräusche pro Geräuschemacher: 2 Vorschläge und je 2 für jedes „Neue Vorschläge“. */
const PRO_MACHER = (1 + GERAEUSCHEMACHER.neueMax) * GERAEUSCHEMACHER.vorschlaege;

export const geraeuschemacher: Minispiel<GeraeuschemacherZustand, GeraeuschemacherAktion, Begriff> =
  {
    id: 'geraeuschemacher',
    saeule: 'skill',
    minSpieler: 3,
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
      return macherAnzahl(spielerzahl, modus) * PRO_MACHER;
    },

    start(kontext, inhalte, zufall) {
      const teilnehmer = kontext.spieler.map((s) => s.id);
      const macher = spielerInBloecken(
        teilnehmer,
        macherAnzahl(teilnehmer.length, kontext.modus),
        serieVon(kontext),
        zufall,
      );
      const gemischt = zufall.mischen([...inhalte]);
      const begriffe: Record<SpielerId, Begriff[]> = {};
      // Reihum verteilen: Bei wenig Inhalt hat so jeder Geräuschemacher wenigstens erste Vorschläge.
      macher.forEach((_, i) => {
        begriffe[schluessel({ macher }, i)] = gemischt
          .filter((__, j) => j % macher.length === i)
          .slice(0, PRO_MACHER);
      });
      const z: GeraeuschemacherZustand = {
        teilnehmer,
        macher,
        index: 0,
        schritt: 'waehlen',
        begriffe,
        neu: 0,
        gewaehlt: null,
        auftritte: [],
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
          timerMs: GERAEUSCHEMACHER.waehlenMs,
        };
      }
      if (z.schritt === 'raten') {
        return {
          name: `raten-${z.index}`,
          offen,
          geheim: false,
          timerMs: GERAEUSCHEMACHER.ratenMs,
          festeZeit: true,
        };
      }
      if (z.schritt === 'wer') {
        return { name: `wer-${z.index}`, offen, geheim: false, timerMs: GERAEUSCHEMACHER.werMs };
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
        case 'erraten':
          // Antippen geht schon während des Ratens, nicht erst nach Ablauf.
          if (z.schritt !== 'raten' && z.schritt !== 'wer') return fehler('falscher-schritt');
          if (!amZug(z).includes(aktion.spieler)) return fehler('nicht-offen');
          if (aktion.rater !== null) {
            if (aktion.rater === aktion.spieler) return fehler('macher-raet-nicht');
            if (!z.teilnehmer.includes(aktion.rater)) return fehler('unbekannter-spieler');
          }
          return erfolg(abschliessen(z, aktion.rater));
        case 'zeitAbgelaufen':
          if (!amZug(z).includes(aktion.spieler)) return fehler('nicht-offen');
          // Beim Wählen nimmt die App den ersten Vorschlag. Nach dem Raten bleibt Zeit zum
          // Antippen; ist die auch um, hat es keiner erraten.
          if (z.schritt === 'waehlen') return erfolg(wahl(z, 0));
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
      // Ist der aktuelle Geräuschemacher weg, kommt der nächste dran; spätere überspringt `naechster`.
      if (z.macher[z.index] === spieler) return naechster(neu, z.index + 1);
      return { zustand: neu };
    },

    fertig: (z) => z.schritt === 'fertig',
    durchgang: (z) => durchgangAus('geraeusche', z.index, z.macher.length),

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
        macher: z.macher,
        index: z.index,
        // Die Geräusche selbst stehen erst in der Auflösung.
        auftritte: z.auftritte.map((a) => ({ macher: a.macher, rater: a.rater })),
        ergebnis: sichtbar ? { ...z.ergebnis, auftritte: z.auftritte } : undefined,
      };
    },

    privat(z, spieler) {
      if (z.macher[z.index] !== spieler) return {};
      return { vorschlaege: vorschlaege(z), neuMoeglich: neueMoeglich(z), gewaehlt: z.gewaehlt };
    },

    lokal(z, spieler) {
      // In der Auflösung steht, was gesucht war; die übrigen Vorschläge braucht niemand.
      if (z.schritt === 'aufloesung' || z.schritt === 'fertig') {
        return { ...z, begriffe: {}, gezeigt: [] };
      }
      // Die Vorschläge und das gewählte Geräusch kennt nur der Geräuschemacher. Was schon gesucht
      // war, steht erst in der Auflösung.
      const istMacher = spieler !== null && spieler === z.macher[z.index];
      const eigene: Record<SpielerId, Begriff[]> = {};
      if (istMacher) eigene[schluessel(z, z.index)] = z.begriffe[schluessel(z, z.index)] ?? [];
      return {
        ...z,
        begriffe: istMacher ? { ...nurEigene(z.begriffe, spieler), ...eigene } : {},
        gezeigt: [],
        gewaehlt: istMacher ? z.gewaehlt : null,
        auftritte: z.auftritte.map((a) => ({ ...a, begriff: { id: '', begriff: '' } })),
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
      if (zufall.zahl() < 0.3 || andere.length === 0)
        return { typ: 'erraten', spieler, rater: null };
      return { typ: 'erraten', spieler, rater: andere[zufall.ganz(andere.length)]! };
    },
  };
