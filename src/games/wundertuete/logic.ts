/**
 * Wundertüte (DECISIONS.md, ersetzt SPEC 6.9): In jeder Tüte stecken 0 bis 500 Chips, und
 * niemand weiß, wie viele. Die Tüte wird laut versteigert, in Fünfzigerschritten. Nach jedem
 * Gebot läuft ein kurzer Countdown. Wer am meisten bietet, zahlt sein Gebot an die Bank und
 * bekommt den Inhalt. 3 Tüten pro Auftritt.
 *
 * Den Countdown misst die Oberfläche (bzw. in der Lobby der Host). Ist er abgelaufen, schickt sie
 * „weiter“: Zuschlag für das höchste Gebot.
 */
import { durchgangAus, serieVon } from '../../engine/minispiel';
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import type { Posten, PostenListe } from '../../engine/posten';
import { TIMER_MS } from '../../engine/timer';
import { WUNDERTUETE } from '../../engine/scoring';
import { type ChipAenderung, erfolg, fehler, type SpielerId } from '../../engine/typen';

export type Tuete = {
  /** Chips in der Tüte, 0 bis 500 in Fünfzigerschritten. Geheim bis zur Auflösung. */
  inhalt: number;
};

export type Gebot = { spieler: SpielerId; betrag: number };

export type WundertueteErgebnis = {
  /** Was drin war (öffentlich erst ab der Auflösung). */
  drin: number;
  /** Wer gekauft hat, null, wenn niemand geboten hat. */
  kaeufer: SpielerId | null;
  preis: number;
  chips: ChipAenderung;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
};

export type WundertueteZustand = {
  teilnehmer: SpielerId[];
  tueten: Tuete[];
  index: number;
  schritt: 'versteigerung' | 'aufloesung' | 'fertig';
  /** Alle Gebote auf die aktuelle Tüte, das letzte ist das höchste. */
  gebote: Gebot[];
  ergebnisse: WundertueteErgebnis[];
};

export type WundertueteAktion =
  /** Der Spieler bietet: 50 mehr als das bisher höchste Gebot. */
  | { typ: 'gebot'; spieler: SpielerId }
  /** Das letzte Gebot war vertippt (Ein Handy): zurücknehmen. */
  | { typ: 'rueckgaengig' };

/** Alle möglichen Inhalte: 0, 50, …, 500. */
export const INHALTE: readonly number[] = Array.from(
  { length: WUNDERTUETE.inhaltMax / WUNDERTUETE.inhaltSchritt + 1 },
  (_, i) => i * WUNDERTUETE.inhaltSchritt,
);

/**
 * Am einen Handy hält bei jeder Tüte ein anderer das Handy und tippt die laut gerufenen Gebote
 * ein, auch seine eigenen (Wahl des Nutzers 23.12.2026).
 */
export function handyHalter(z: WundertueteZustand): SpielerId | null {
  return z.teilnehmer.length > 0 ? (z.teilnehmer[z.index % z.teilnehmer.length] ?? null) : null;
}

export function hoechstesGebot(z: WundertueteZustand): Gebot | null {
  return z.gebote[z.gebote.length - 1] ?? null;
}

/** So viel kostet das nächste Gebot. */
export function naechstesGebot(z: WundertueteZustand): number {
  return (hoechstesGebot(z)?.betrag ?? 0) + WUNDERTUETE.gebotSchritt;
}

/** Warum dieser Spieler gerade nicht bieten kann; null, wenn er kann. */
export function gebotSperre(
  z: WundertueteZustand,
  spieler: SpielerId,
  chips: number,
): string | null {
  if (z.schritt !== 'versteigerung') return 'falscher-schritt';
  if (!z.teilnehmer.includes(spieler)) return 'nicht-dabei';
  if (hoechstesGebot(z)?.spieler === spieler) return 'schon-hoechstes';
  // Mehr als 500 kann nicht in der Tüte sein, darum endet das Bieten bei 500.
  if (naechstesGebot(z) > WUNDERTUETE.gebotMax) return 'hoechstgebot-erreicht';
  // Gebote sind auf den eigenen Chipstand begrenzt (SPEC 5).
  if (naechstesGebot(z) > chips) return 'zu-wenig-chips';
  return null;
}

/** Zuschlag: Der Käufer zahlt sein Gebot und bekommt den Inhalt (DECISIONS.md). */
function aufloesen(z: WundertueteZustand): Schrittergebnis<WundertueteZustand> {
  const tuete = z.tueten[z.index];
  if (!tuete) return { zustand: { ...z, schritt: 'fertig' } };
  const gebot = hoechstesGebot(z);
  const chips: ChipAenderung = gebot ? { [gebot.spieler]: tuete.inhalt - gebot.betrag } : {};
  const ergebnis: WundertueteErgebnis = {
    drin: tuete.inhalt,
    kaeufer: gebot?.spieler ?? null,
    preis: gebot?.betrag ?? 0,
    chips,
    posten: gebot
      ? {
          [gebot.spieler]: [
            { art: 'tuete', betrag: tuete.inhalt },
            { art: 'gebot', betrag: -gebot.betrag },
          ] satisfies Posten[],
        }
      : {},
  };
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnisse: [...z.ergebnisse, ergebnis] },
    chips,
  };
}

function naechsteTuete(z: WundertueteZustand): WundertueteZustand {
  const index = z.index + 1;
  const basis = { ...z, index, gebote: [] };
  return index >= z.tueten.length
    ? { ...basis, schritt: 'fertig' }
    : { ...basis, schritt: 'versteigerung' };
}

export const wundertuete: Minispiel<WundertueteZustand, WundertueteAktion> = {
  id: 'wundertuete',
  saeule: 'bluff',
  minSpieler: 3,
  langsam: false,
  amStueck: true,
  aktionsSperre: { typ: 'gebot', ms: WUNDERTUETE.gebotSperreMs },
  einstieg: false,
  geheimeSchluessel: ['tueten', 'inhalt'],

  posten(z) {
    if (z.schritt !== 'aufloesung') return null;
    return z.ergebnisse[z.ergebnisse.length - 1]?.posten ?? null;
  },

  inhaltsbedarf: () => 0,

  start(kontext, _inhalte, zufall) {
    return {
      teilnehmer: kontext.spieler.map((s) => s.id),
      tueten: Array.from({ length: WUNDERTUETE.tueten * serieVon(kontext) }, () => ({
        inhalt: zufall.waehle(INHALTE),
      })),
      index: 0,
      schritt: 'versteigerung',
      gebote: [],
      ergebnisse: [],
    };
  },

  schritt(z): Schritt {
    // Keine Eingabe pro Spieler; den Countdown misst die Oberfläche.
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext) {
    switch (aktion.typ) {
      case 'gebot': {
        const grund = gebotSperre(z, aktion.spieler, kontext.chips[aktion.spieler] ?? 0);
        if (grund) return fehler(grund);
        const gebot: Gebot = { spieler: aktion.spieler, betrag: naechstesGebot(z) };
        const neu = { ...z, gebote: [...z.gebote, gebot] };
        // Das Höchstgebot kann niemand überbieten: sofort Zuschlag, ohne „Zum Ersten …“
        // (Wunsch des Nutzers 22.12.2026).
        if (gebot.betrag >= WUNDERTUETE.gebotMax) return erfolg(aufloesen(neu));
        return erfolg({ zustand: neu });
      }
      case 'rueckgaengig': {
        if (z.schritt !== 'versteigerung') return fehler('falscher-schritt');
        if (z.gebote.length === 0) return fehler('kein-gebot');
        return erfolg({ zustand: { ...z, gebote: z.gebote.slice(0, -1) } });
      }
      case 'weiter': {
        // In der Versteigerung: Der Countdown ist abgelaufen, Zuschlag.
        if (z.schritt === 'versteigerung') return erfolg(aufloesen(z));
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({ zustand: naechsteTuete(z) });
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    // Seine Gebote fallen weg; es gilt wieder das höchste Gebot der anderen. Folgen danach zwei
    // Gebote desselben Spielers aufeinander, zählt nur das höhere.
    const uebrig = z.gebote.filter((g) => g.spieler !== spieler);
    const gebote = uebrig.filter((g, i) => uebrig[i + 1]?.spieler !== g.spieler);
    return { zustand: { ...z, teilnehmer, gebote } };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('tueten', z.index, z.tueten.length),

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const e of z.ergebnisse) {
      if (!e.kaeufer) continue;
      const bisher = werte[e.kaeufer]?.einsatzSumme ?? 0;
      werte[e.kaeufer] = { ...werte[e.kaeufer], einsatzSumme: bisher + e.preis };
    }
    return werte;
  },

  oeffentlich(z) {
    const letztes = z.ergebnisse[z.ergebnisse.length - 1];
    return {
      schritt: z.schritt,
      index: z.index,
      anzahl: z.tueten.length,
      offen: [],
      hoechstesGebot: hoechstesGebot(z),
      naechstesGebot: naechstesGebot(z),
      gebotszahl: z.gebote.length,
      ergebnis: z.schritt === 'aufloesung' && letztes ? letztes : undefined,
    };
  },

  // Niemand kennt den Inhalt, also gibt es nichts Privates (Wunsch des Nutzers).
  privat: () => ({}),

  /**
   * Lobby: Der Countdown läuft beim Host. 20 s bis zum ersten Gebot, nach jedem Gebot 6 s „Zum
   * Ersten, zum Zweiten, zum Dritten“ und 1,5 s „Verkauft!“; danach erteilt der Host von selbst den Zuschlag.
   */
  ablauf(z) {
    if (z.schritt !== 'versteigerung') return null;
    return {
      name: `tuete-${z.index}-${z.gebote.length}`,
      // Nach dem letzten „Zum Dritten“ steht noch kurz „Verkauft!“ da.
      timerMs: z.gebote.length > 0 ? TIMER_MS.zuschlag + TIMER_MS.verkauft : TIMER_MS.ersteGebot,
    };
  },

  /**
   * Lobby: Alle Handys zeigen dieselbe Versteigerung, jeder bietet mit dem eigenen Knopf. Was in
   * den Tüten ist, verlässt den Host nie; nach dem Zuschlag steht es im Ergebnis.
   */
  lokal(z) {
    return { ...z, tueten: z.tueten.map(() => ({ inhalt: 0 })) };
  },

  zufallsAktion(z, _kontext, zufall) {
    if (z.schritt !== 'versteigerung') return { typ: 'weiter' };
    const wurf = zufall.zahl();
    if (wurf < 0.25) return { typ: 'weiter' };
    if (wurf < 0.3) return { typ: 'rueckgaengig' };
    // Manchmal ungültig: wer schon vorn liegt oder zu wenig Chips hat, bietet trotzdem.
    return { typ: 'gebot', spieler: zufall.waehle(z.teilnehmer) };
  },
};
