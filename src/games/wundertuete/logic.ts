/**
 * Wundertüte (DECISIONS.md, ersetzt SPEC 6.9): In jeder Tüte stecken 0 bis 500 Chips. Zwei
 * zufällige Spieler sehen geheim den Inhalt, alle anderen „Kein Hinweis“. Dann wird die Tüte
 * laut versteigert, in Fünfzigerschritten. Nach jedem Gebot läuft ein kurzer Countdown. Wer am
 * meisten bietet, zahlt sein Gebot an die Bank und bekommt den Inhalt. Zahlt er mehr, als drin
 * ist, bekommen die anderen Wissenden je +100. 3 Tüten pro Auftritt.
 *
 * Den Countdown misst die Oberfläche (bzw. in der Lobby der Host). Ist er abgelaufen, schickt sie
 * „weiter“: Zuschlag für das höchste Gebot.
 */
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { BONUS, WUNDERTUETE } from '../../engine/scoring';
import { addiere } from '../../engine/siegerwette';
import { TIMER_MS } from '../../engine/timer';
import { type ChipAenderung, erfolg, fehler, type SpielerId } from '../../engine/typen';
import type { Zufall } from '../../engine/zufall';

export type Tuete = {
  /** Chips in der Tüte, 0 bis 500 in Fünfzigerschritten. Geheim bis zur Auflösung. */
  inhalt: number;
  /** Die zwei Spieler, die den Inhalt sehen. Geheim. */
  wissende: SpielerId[];
};

export type Gebot = { spieler: SpielerId; betrag: number };

export type WundertueteErgebnis = {
  /** Was drin war (öffentlich erst ab der Auflösung). */
  drin: number;
  kenner: SpielerId[];
  /** Wer gekauft hat, null, wenn niemand geboten hat. */
  kaeufer: SpielerId | null;
  preis: number;
  /** Die anderen Wissenden, die +100 bekommen, weil der Käufer zu viel gezahlt hat. */
  belohnt: SpielerId[];
  chips: ChipAenderung;
};

export type WundertueteZustand = {
  teilnehmer: SpielerId[];
  tueten: Tuete[];
  index: number;
  schritt: 'hinweis' | 'versteigerung' | 'aufloesung' | 'fertig';
  /** Wer seinen Hinweis für die aktuelle Tüte schon angesehen hat. */
  angesehen: SpielerId[];
  /** Alle Gebote auf die aktuelle Tüte, das letzte ist das höchste. */
  gebote: Gebot[];
  ergebnisse: WundertueteErgebnis[];
};

export type WundertueteAktion =
  /** Hinweis gesehen, weiter zum Nächsten. */
  | { typ: 'angesehen'; spieler: SpielerId }
  /** Der Spieler bietet: 50 mehr als das bisher höchste Gebot. */
  | { typ: 'gebot'; spieler: SpielerId }
  /** Das letzte Gebot war vertippt (Ein Handy): zurücknehmen. */
  | { typ: 'rueckgaengig' };

/** Alle möglichen Inhalte: 0, 50, …, 500. */
export const INHALTE: readonly number[] = Array.from(
  { length: WUNDERTUETE.inhaltMax / WUNDERTUETE.inhaltSchritt + 1 },
  (_, i) => i * WUNDERTUETE.inhaltSchritt,
);

export function aktuelleTuete(z: WundertueteZustand): Tuete | undefined {
  return z.tueten[z.index];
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
  // Gebote sind auf den eigenen Chipstand begrenzt (SPEC 5).
  if (naechstesGebot(z) > chips) return 'zu-wenig-chips';
  return null;
}

function offen(z: WundertueteZustand): SpielerId[] {
  if (z.schritt !== 'hinweis') return [];
  return z.teilnehmer.filter((id) => !z.angesehen.includes(id));
}

function neueTueten(teilnehmer: readonly SpielerId[], zufall: Zufall): Tuete[] {
  return Array.from({ length: WUNDERTUETE.tueten }, () => ({
    inhalt: zufall.waehle(INHALTE),
    wissende: zufall.mischen(teilnehmer).slice(0, WUNDERTUETE.wissende),
  }));
}

function nachHinweis(z: WundertueteZustand): WundertueteZustand {
  return offen(z).length > 0 ? z : { ...z, schritt: 'versteigerung' };
}

/** Zuschlag: Der Käufer zahlt sein Gebot und bekommt den Inhalt (DECISIONS.md). */
function aufloesen(z: WundertueteZustand): Schrittergebnis<WundertueteZustand> {
  const tuete = aktuelleTuete(z);
  if (!tuete) return { zustand: { ...z, schritt: 'fertig' } };
  const gebot = hoechstesGebot(z);
  const kenner = tuete.wissende.filter((id) => z.teilnehmer.includes(id));
  let chips: ChipAenderung = {};
  let belohnt: SpielerId[] = [];
  if (gebot) {
    chips = { [gebot.spieler]: tuete.inhalt - gebot.betrag };
    // Zu viel gezahlt: Die anderen Wissenden bekommen je +100. Der Käufer selbst nicht, sonst
    // könnte ein Wissender billig eine fast leere Tüte kaufen und dabei gewinnen.
    if (gebot.betrag > tuete.inhalt) {
      belohnt = kenner.filter((id) => id !== gebot.spieler);
      chips = addiere(
        chips,
        Object.fromEntries(belohnt.map((id) => [id, BONUS.wundertueteWissender])),
      );
    }
  }
  const ergebnis: WundertueteErgebnis = {
    drin: tuete.inhalt,
    kenner,
    kaeufer: gebot?.spieler ?? null,
    preis: gebot?.betrag ?? 0,
    belohnt,
    chips,
  };
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnisse: [...z.ergebnisse, ergebnis] },
    chips,
  };
}

function naechsteTuete(z: WundertueteZustand): WundertueteZustand {
  const index = z.index + 1;
  const basis = { ...z, index, angesehen: [], gebote: [] };
  return index >= z.tueten.length
    ? { ...basis, schritt: 'fertig' }
    : { ...basis, schritt: 'hinweis' };
}

export const wundertuete: Minispiel<WundertueteZustand, WundertueteAktion> = {
  id: 'wundertuete',
  saeule: 'bluff',
  minSpieler: 3,
  langsam: false,
  einstieg: false,
  zeitHalbieren: false,
  geheimeSchluessel: ['tueten', 'inhalt', 'wissende'],

  inhaltsbedarf: () => 0,

  start(kontext, _inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    return {
      teilnehmer,
      tueten: neueTueten(teilnehmer, zufall),
      index: 0,
      schritt: 'hinweis',
      angesehen: [],
      gebote: [],
      ergebnisse: [],
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'hinweis') {
      return { name: 'hinweis', offen: offen(z), geheim: true, timerMs: TIMER_MS.hinweis };
    }
    // Die Versteigerung hat keine Eingabe pro Spieler; den Countdown misst die Oberfläche.
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext) {
    switch (aktion.typ) {
      case 'angesehen':
      case 'zeitAbgelaufen': {
        // Läuft die Zeit beim Ansehen ab, geht es einfach weiter.
        if (z.schritt !== 'hinweis') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        return erfolg({
          zustand: nachHinweis({ ...z, angesehen: [...z.angesehen, aktion.spieler] }),
        });
      }
      case 'gebot': {
        const grund = gebotSperre(z, aktion.spieler, kontext.chips[aktion.spieler] ?? 0);
        if (grund) return fehler(grund);
        const gebot: Gebot = { spieler: aktion.spieler, betrag: naechstesGebot(z) };
        return erfolg({ zustand: { ...z, gebote: [...z.gebote, gebot] } });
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
    const angesehen = z.angesehen.filter((id) => id !== spieler);
    // Seine Gebote fallen weg; es gilt wieder das höchste Gebot der anderen. Folgen danach zwei
    // Gebote desselben Spielers aufeinander, zählt nur das höhere.
    const uebrig = z.gebote.filter((g) => g.spieler !== spieler);
    const gebote = uebrig.filter((g, i) => uebrig[i + 1]?.spieler !== g.spieler);
    const neu: WundertueteZustand = { ...z, teilnehmer, angesehen, gebote };
    if (z.schritt === 'hinweis') return { zustand: nachHinweis(neu) };
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    const plus = (id: SpielerId, schluessel: string, betrag: number) => {
      werte[id] = { ...werte[id], [schluessel]: (werte[id]?.[schluessel] ?? 0) + betrag };
    };
    for (const e of z.ergebnisse) {
      // Wer als Wissender jemanden zu viel zahlen ließ, hat geblufft (Award „Lügenbaron“).
      for (const id of e.belohnt) plus(id, 'reingelegt', 1);
      if (e.kaeufer) plus(e.kaeufer, 'einsatzSumme', e.preis);
    }
    return werte;
  },

  oeffentlich(z) {
    const gebot = hoechstesGebot(z);
    const letztes = z.ergebnisse[z.ergebnisse.length - 1];
    return {
      schritt: z.schritt,
      index: z.index,
      anzahl: z.tueten.length,
      offen: offen(z),
      hoechstesGebot: gebot,
      naechstesGebot: naechstesGebot(z),
      gebotszahl: z.gebote.length,
      ergebnis:
        z.schritt === 'aufloesung' && letztes
          ? {
              drin: letztes.drin,
              kenner: letztes.kenner,
              kaeufer: letztes.kaeufer,
              preis: letztes.preis,
              belohnt: letztes.belohnt,
              chips: letztes.chips,
            }
          : undefined,
    };
  },

  privat(z, spieler) {
    const tuete = aktuelleTuete(z);
    if (!tuete || (z.schritt !== 'hinweis' && z.schritt !== 'versteigerung')) return {};
    // Nur die Wissenden sehen den Inhalt, alle anderen „Kein Hinweis“.
    return { hinweis: tuete.wissende.includes(spieler) ? tuete.inhalt : null };
  },

  zufallsAktion(z, kontext, zufall) {
    if (z.schritt === 'hinweis') {
      const spieler = offen(z)[0];
      if (!spieler) return { typ: 'weiter' };
      return zufall.zahl() < 0.1
        ? { typ: 'zeitAbgelaufen', spieler }
        : { typ: 'angesehen', spieler };
    }
    if (z.schritt === 'versteigerung') {
      const wurf = zufall.zahl();
      if (wurf < 0.25) return { typ: 'weiter' };
      if (wurf < 0.3) return { typ: 'rueckgaengig' };
      // Manchmal ungültig: wer schon vorn liegt oder zu wenig Chips hat, bietet trotzdem.
      return { typ: 'gebot', spieler: zufall.waehle(z.teilnehmer) };
    }
    void kontext;
    return { typ: 'weiter' };
  },
};
