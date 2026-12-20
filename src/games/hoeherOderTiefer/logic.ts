/**
 * Höher oder tiefer (SPEC 6.3): Zwei Dinge derselben Datenreihe, wer falsch tippt, fliegt raus.
 * Der Letzte im Spiel +300, wer als Letzter vor ihm ausgeschieden ist +100. Bleiben am Ende
 * mehrere übrig, bekommen alle +300 und es gibt keinen Zweiten.
 *
 * Vor dem ersten Vergleich tippt jeder geheim, wer übrig bleibt, und setzt 0–300 Chips darauf
 * (Siegerwette; DECISIONS.md: „Bei Spielen, denen alle zuschauen, wetten alle vor dem ersten
 * Zug“).
 * - Ein Handy: Reihum bekommt jeder einen eigenen Vergleich, offen. Höchstens 3 Durchgänge.
 * - Lobby: Alle beantworten denselben Vergleich gleichzeitig. Liegen alle Verbliebenen falsch,
 *   scheidet niemand aus. Höchstens 10 Vergleiche.
 * Keine Antwort in der Zeit zählt als falsch (DECISIONS.md).
 */
import { type Minispiel, type Schritt, type Schrittergebnis } from '../../engine/minispiel';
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
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import { richtigeSeite, type Vergleich } from './inhalt';

export type Seite = 'a' | 'b';

/** Höchstens so viele Durchgänge durch alle Spieler im Ein-Handy-Modus (SPEC 6.3). */
export const DURCHGAENGE_MAX = 3;
/** Höchstens so viele Vergleiche in der Lobby (SPEC 6.3). */
export const VERGLEICHE_LOBBY = 10;

/** Ein beantworteter Vergleich. */
export type Zug = {
  vergleich: Vergleich;
  /** Wer diesen Vergleich beantworten musste. */
  fuer: SpielerId[];
  /** Gewählte Seite; null = keine Antwort in der Zeit. */
  antworten: Record<SpielerId, Seite | null>;
  loesung: Seite;
  /** Wer dadurch ausgeschieden ist. */
  raus: SpielerId[];
};

export type HoeherOderTieferErgebnis = {
  /** Wer am Ende noch drin ist. */
  gewinner: SpielerId[];
  /** Wer als Letzter vor dem einzigen Gewinner ausgeschieden ist. */
  zweite: SpielerId[];
  wetten: Record<SpielerId, Siegerwette | null>;
  chips: ChipAenderung;
};

export type HoeherOderTieferZustand = {
  modus: Modus;
  teilnehmer: SpielerId[];
  /** Noch im Spiel, in Sitzreihenfolge. */
  drin: SpielerId[];
  vergleiche: Vergleich[];
  /** Nächster unbenutzter Vergleich. */
  index: number;
  schritt: 'wetten' | 'vergleich' | 'zug' | 'aufloesung' | 'fertig';
  /** Geheim bis zur Auflösung. null = keine Eingabe. */
  wetten: Record<SpielerId, Siegerwette | null>;
  /** Ein Handy: aktueller Durchgang, ab 0. */
  durchgang: number;
  /** Ein Handy: wer in diesem Durchgang noch dran kommt, der Erste ist gerade dran. */
  reihe: SpielerId[];
  /** Der laufende Vergleich: wer antworten muss und was schon gewählt ist. */
  fuer: SpielerId[];
  antworten: Record<SpielerId, Seite | null>;
  zuege: Zug[];
  /** Ausgeschiedene, in der Reihenfolge des Ausscheidens (Gruppen je Vergleich). */
  ausgeschieden: SpielerId[][];
  ergebnis: HoeherOderTieferErgebnis | null;
};

export type HoeherOderTieferAktion =
  | { typ: 'wette'; spieler: SpielerId; auf: SpielerId | null; einsatz: number }
  | { typ: 'antwort'; spieler: SpielerId; seite: Seite };

/** So viele Vergleiche braucht ein Auftritt höchstens (Ein Handy: 3 pro Spieler). */
export function vergleichsbedarf(spielerzahl: number, modus: Modus): number {
  return modus === 'einHandy' ? spielerzahl * DURCHGAENGE_MAX : VERGLEICHE_LOBBY;
}

/** Der laufende Vergleich (der zuletzt begonnene). */
export function aktuellerVergleich(z: HoeherOderTieferZustand): Vergleich | undefined {
  return z.vergleiche[z.index - 1];
}

/**
 * Ein Handy: wer nach dem gerade gezeigten Vergleich drankommt. null, wenn das Spiel danach
 * endet (nur noch einer drin, Durchgänge oder Vergleiche aufgebraucht).
 */
export function naechsterAmZug(z: HoeherOderTieferZustand): SpielerId | null {
  if (z.modus !== 'einHandy' || z.drin.length <= 1 || z.index >= z.vergleiche.length) return null;
  const reihe = z.reihe.filter((id) => z.drin.includes(id));
  if (reihe.length > 0) return reihe[0] ?? null;
  return z.durchgang + 1 >= DURCHGAENGE_MAX ? null : (z.drin[0] ?? null);
}

function offen(z: HoeherOderTieferZustand): SpielerId[] {
  if (z.schritt === 'wetten') return z.teilnehmer.filter((id) => !(id in z.wetten));
  if (z.schritt === 'vergleich') return z.fuer.filter((id) => !(id in z.antworten));
  return [];
}

/** Beginnt den nächsten Vergleich oder beendet das Spiel. */
function naechsterVergleich(z: HoeherOderTieferZustand): Schrittergebnis<HoeherOderTieferZustand> {
  if (z.drin.length <= 1 || z.index >= z.vergleiche.length) return aufloesen(z);
  if (z.modus === 'lobby') {
    if (z.zuege.length >= VERGLEICHE_LOBBY) return aufloesen(z);
    return {
      zustand: { ...z, schritt: 'vergleich', index: z.index + 1, fuer: [...z.drin], antworten: {} },
    };
  }
  // Ein Handy: der Nächste im Durchgang, der noch drin ist.
  let reihe = z.reihe.filter((id) => z.drin.includes(id));
  let durchgang = z.durchgang;
  if (reihe.length === 0) {
    durchgang += 1;
    reihe = [...z.drin];
  }
  if (durchgang >= DURCHGAENGE_MAX) return aufloesen({ ...z, durchgang, reihe: [] });
  const am = reihe[0] as SpielerId;
  return {
    zustand: {
      ...z,
      schritt: 'vergleich',
      index: z.index + 1,
      durchgang,
      reihe,
      fuer: [am],
      antworten: {},
    },
  };
}

/** Alle haben geantwortet: wer falsch lag, ist raus. */
function zugAuswerten(z: HoeherOderTieferZustand): Schrittergebnis<HoeherOderTieferZustand> {
  const vergleich = aktuellerVergleich(z);
  if (!vergleich) return aufloesen(z);
  const loesung = richtigeSeite(vergleich);
  const falsch = z.fuer.filter((id) => z.antworten[id] !== loesung);
  // Lobby: Liegen alle Verbliebenen gleichzeitig falsch, scheidet niemand aus (SPEC 6.3).
  const alleFalsch = z.modus === 'lobby' && falsch.length === z.drin.length;
  const raus = alleFalsch ? [] : falsch;
  const zug: Zug = { vergleich, fuer: z.fuer, antworten: z.antworten, loesung, raus };
  return {
    zustand: {
      ...z,
      schritt: 'zug',
      drin: z.drin.filter((id) => !raus.includes(id)),
      // Ein Handy: Wer dran war, ist für diesen Durchgang fertig.
      reihe: z.modus === 'einHandy' ? z.reihe.slice(1) : z.reihe,
      zuege: [...z.zuege, zug],
      ausgeschieden: raus.length > 0 ? [...z.ausgeschieden, raus] : z.ausgeschieden,
    },
  };
}

function aufloesen(z: HoeherOderTieferZustand): Schrittergebnis<HoeherOderTieferZustand> {
  const gewinner = [...z.drin];
  const zweite =
    gewinner.length === 1 ? [...(z.ausgeschieden[z.ausgeschieden.length - 1] ?? [])] : [];
  const bonus: Record<SpielerId, number> = {};
  for (const id of gewinner) bonus[id] = BONUS.hoeherTieferLetzter;
  for (const id of zweite) bonus[id] = BONUS.hoeherTieferZweiter;
  const chips = addiere(bonus, werteSiegerwetten(z.wetten, gewinner));
  return {
    zustand: {
      ...z,
      schritt: 'aufloesung',
      fuer: [],
      antworten: {},
      ergebnis: { gewinner, zweite, wetten: z.wetten, chips },
    },
    chips,
  };
}

function nachEingabe(z: HoeherOderTieferZustand): Schrittergebnis<HoeherOderTieferZustand> {
  if (offen(z).length > 0) return { zustand: z };
  return z.schritt === 'wetten' ? naechsterVergleich(z) : zugAuswerten(z);
}

export const hoeherOderTiefer: Minispiel<
  HoeherOderTieferZustand,
  HoeherOderTieferAktion,
  Vergleich
> = {
  id: 'hoeherOderTiefer',
  saeule: 'wissen',
  minSpieler: 3,
  langsam: false,
  einstieg: true,
  // `vergleiche` und `wert` enthalten die Lösungen; aufgedeckt heißen die Werte `werte`.
  geheimeSchluessel: ['wetten', 'vergleiche', 'wert'],

  inhaltsbedarf: vergleichsbedarf,

  start(kontext, inhalte) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    return {
      modus: kontext.modus,
      teilnehmer,
      drin: [...teilnehmer],
      vergleiche: [...inhalte],
      index: 0,
      schritt: inhalte.length > 0 ? 'wetten' : 'fertig',
      wetten: {},
      durchgang: 0,
      reihe: [...teilnehmer],
      fuer: [],
      antworten: {},
      zuege: [],
      ausgeschieden: [],
      ergebnis: null,
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'wetten') {
      return { name: 'wetten', offen: offen(z), geheim: true, timerMs: TIMER_MS.wetten };
    }
    if (z.schritt === 'vergleich') {
      return { name: 'vergleich', offen: offen(z), geheim: false, timerMs: TIMER_MS.jaNein };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext) {
    switch (aktion.typ) {
      case 'wette': {
        if (z.schritt !== 'wetten') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        const wette = { auf: aktion.auf, einsatz: aktion.einsatz };
        const grund = pruefeSiegerwette(wette, z.teilnehmer, kontext.chips[aktion.spieler] ?? 0);
        if (grund) return fehler(grund);
        return erfolg(
          nachEingabe({ ...z, wetten: { ...z.wetten, [aktion.spieler]: normalisiere(wette) } }),
        );
      }
      case 'antwort': {
        if (z.schritt !== 'vergleich') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (aktion.seite !== 'a' && aktion.seite !== 'b') return fehler('seite-ungueltig');
        return erfolg(
          nachEingabe({ ...z, antworten: { ...z.antworten, [aktion.spieler]: aktion.seite } }),
        );
      }
      case 'zeitAbgelaufen': {
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        // Beim Wetten: keine Wette. Beim Vergleich: keine Antwort, zählt als falsch.
        if (z.schritt === 'wetten') {
          return erfolg(nachEingabe({ ...z, wetten: { ...z.wetten, [aktion.spieler]: null } }));
        }
        return erfolg(nachEingabe({ ...z, antworten: { ...z.antworten, [aktion.spieler]: null } }));
      }
      case 'weiter': {
        if (z.schritt === 'zug') return erfolg(naechsterVergleich(z));
        if (z.schritt === 'aufloesung') return erfolg({ zustand: { ...z, schritt: 'fertig' } });
        return fehler('falscher-schritt');
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const ohne = <T>(eingaben: Record<SpielerId, T>) =>
      Object.fromEntries(Object.entries(eingaben).filter(([id]) => id !== spieler));
    const neu: HoeherOderTieferZustand = {
      ...z,
      teilnehmer: z.teilnehmer.filter((id) => id !== spieler),
      drin: z.drin.filter((id) => id !== spieler),
      reihe: z.reihe.filter((id) => id !== spieler),
      fuer: z.fuer.filter((id) => id !== spieler),
      antworten: ohne(z.antworten),
      // Wetten auf ihn verfallen ohne Verlust (wie bei Wer von uns …?).
      wetten: Object.fromEntries(
        Object.entries(ohne(z.wetten)).map(([id, w]) => [
          id,
          w && w.auf === spieler ? KEINE_WETTE : w,
        ]),
      ),
      ausgeschieden: z.ausgeschieden
        .map((gruppe) => gruppe.filter((id) => id !== spieler))
        .filter((gruppe) => gruppe.length > 0),
    };
    if (z.schritt === 'wetten') return nachEingabe(neu);
    if (z.schritt === 'vergleich') {
      // War er allein dran (Ein Handy), fällt sein Vergleich weg.
      if (neu.fuer.length === 0) return naechsterVergleich(neu);
      if (neu.drin.length <= 1) return aufloesen(neu);
      return nachEingabe(neu);
    }
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const zug of z.zuege) {
      for (const id of zug.fuer) {
        if (zug.antworten[id] === zug.loesung) {
          werte[id] = { ...werte[id], treffer: (werte[id]?.treffer ?? 0) + 1 };
        }
      }
    }
    const e = z.ergebnis;
    if (e) {
      for (const id of e.gewinner) werte[id] = { ...werte[id], bester: 1 };
      for (const [id, wette] of Object.entries(e.wetten)) {
        if (wette) werte[id] = { ...werte[id], einsatzSumme: wette.einsatz };
      }
    }
    return werte;
  },

  oeffentlich(z) {
    const v = aktuellerVergleich(z);
    const letzter = z.zuege[z.zuege.length - 1];
    const e = z.ergebnis;
    return {
      schritt: z.schritt,
      drin: z.drin,
      offen: offen(z),
      durchgang: z.durchgang,
      // Während des Vergleichs nur Frage und Namen, die Werte erst danach.
      vergleich:
        z.schritt === 'vergleich' && v
          ? { frage: v.frage, einheit: v.einheit, namen: [v.a.name, v.b.name] }
          : undefined,
      zug:
        z.schritt === 'zug' && letzter
          ? {
              frage: letzter.vergleich.frage,
              namen: [letzter.vergleich.a.name, letzter.vergleich.b.name],
              werte: [letzter.vergleich.a.wert, letzter.vergleich.b.wert],
              einheit: letzter.vergleich.einheit,
              loesung: letzter.loesung,
              antworten: letzter.antworten,
              raus: letzter.raus,
            }
          : undefined,
      ergebnis:
        z.schritt === 'aufloesung' && e
          ? { gewinner: e.gewinner, zweite: e.zweite, gesetzt: e.wetten, chips: e.chips }
          : undefined,
    };
  },

  privat: (z, spieler) => ({ eigeneWette: z.wetten[spieler] ?? null }),

  zufallsAktion(z, kontext, zufall) {
    const spieler = offen(z)[0];
    if (!spieler) return { typ: 'weiter' };
    if (zufall.zahl() < 0.05) return { typ: 'zeitAbgelaufen', spieler };
    if (z.schritt === 'wetten') {
      const wette = zufallsWette(z.teilnehmer, kontext.chips[spieler] ?? 0, () => zufall.zahl());
      return { typ: 'wette', spieler, ...wette };
    }
    // Meist richtig, damit es auch längere Runden gibt.
    const v = aktuellerVergleich(z);
    const richtig = v ? richtigeSeite(v) : 'a';
    const seite = zufall.zahl() < 0.75 ? richtig : richtig === 'a' ? 'b' : 'a';
    return { typ: 'antwort', spieler, seite };
  },
};
