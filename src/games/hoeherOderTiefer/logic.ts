/**
 * Höher oder tiefer (SPEC 6.3): Zwei Dinge derselben Datenreihe, wer falsch tippt, fliegt raus.
 *
 * Vor dem ersten Vergleich tippt jeder geheim, wer gewinnt, und setzt 0–300 Chips darauf
 * (Siegerwette; DECISIONS.md: „Bei Spielen, denen alle zuschauen, wetten alle vor dem ersten
 * Zug“).
 * - Ein Handy (DECISIONS.md „Höher oder tiefer: Serien nacheinander, immer schwerer“): Einer
 *   nach dem anderen spielt seine Serie, bis er falsch liegt oder SERIE_MAX Vergleiche geschafft
 *   hat. Die längste Serie +300, die zweitlängste +100 (nur bei einem einzigen Sieger). Hat
 *   niemand einen Vergleich geschafft, gewinnt keiner.
 * - Lobby: Alle beantworten denselben Vergleich gleichzeitig. Liegen alle Verbliebenen falsch,
 *   scheidet niemand aus. Höchstens 10 Vergleiche. Der Letzte im Spiel +300, wer als Letzter
 *   vor ihm ausgeschieden ist +100; bleiben mehrere übrig, bekommen alle +300.
 * In beiden Modi wird jeder Vergleich schwerer als der davor (siehe `haerte`).
 * Keine Antwort in der Zeit zählt als falsch (DECISIONS.md).
 */
import {
  ichZuerst,
  type Minispiel,
  nurEigene,
  type Schritt,
  type Schrittergebnis,
} from '../../engine/minispiel';
import {
  fuegePostenZusammen,
  type PostenListe,
  siegerwettenPosten,
  staffelPosten,
} from '../../engine/posten';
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
import { werteStaffel } from '../../engine/staffel';

export type Seite = 'a' | 'b';

/** Ein Handy: Höchstens so viele Vergleiche in einer Serie, dann ist der Nächste dran. */
export const SERIE_MAX = 8;
/** Höchstens so viele Vergleiche in der Lobby (SPEC 6.3). */
export const VERGLEICHE_LOBBY = 10;
/** Bezugsjahr für „Was ist älter?“, wie beim Erzeugen der Paare (DECISIONS.md). */
const BEZUGSJAHR = 2026;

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
  /** Ein Handy: längste Serie. Lobby: wer am Ende noch drin ist. */
  gewinner: SpielerId[];
  /** Ein Handy: zweitlängste Serie. Lobby: wer als Letzter vor dem Sieger ausgeschieden ist. */
  zweite: SpielerId[];
  wetten: Record<SpielerId, Siegerwette | null>;
  chips: ChipAenderung;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
};

export type HoeherOderTieferZustand = {
  modus: Modus;
  teilnehmer: SpielerId[];
  /** Noch nicht ausgeschieden, in Sitzreihenfolge. */
  drin: SpielerId[];
  /** Ab `index` noch unbenutzt; gezogen wird nach Härte, nicht der Reihe nach. */
  vergleiche: Vergleich[];
  /** Anzahl benutzter Vergleiche; der laufende steht bei `index - 1`. */
  index: number;
  schritt: 'wetten' | 'vergleich' | 'zug' | 'aufloesung' | 'fertig';
  /** Geheim bis zur Auflösung. null = keine Eingabe. */
  wetten: Record<SpielerId, Siegerwette | null>;
  /** Ein Handy: wer seine Serie noch spielt oder noch spielen wird; der Erste ist dran. */
  reihe: SpielerId[];
  /** Ein Handy: richtige Vergleiche in Folge pro Spieler. */
  serien: Record<SpielerId, number>;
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

/** So viele Vergleiche braucht ein Auftritt höchstens (Ein Handy: eine volle Serie pro Spieler). */
export function vergleichsbedarf(spielerzahl: number, modus: Modus): number {
  return modus === 'einHandy' ? spielerzahl * SERIE_MAX : VERGLEICHE_LOBBY;
}

/**
 * Wie schwer ein Vergleich ist, von 1 (leicht) bis 4 (sehr schwer): die Schwierigkeit des
 * Eintrags (1–3, hängt an der Bekanntheit der Dinge) plus 0 bis 1 dafür, wie nah die beiden Werte
 * beieinander liegen (Verhältnis 3 oder mehr: 0, Verhältnis 1,1: 1; die Paare liegen seit
 * DECISIONS „Höher oder tiefer: knappere Vergleiche“ höchstens Faktor 3 auseinander). Bei
 * Jahreszahlen zählt das Alter.
 */
export function haerte(v: Vergleich): number {
  const wert = (x: number) => Math.abs(v.einheit === 'Jahr' ? BEZUGSJAHR - x : x);
  const klein = Math.min(wert(v.a.wert), wert(v.b.wert));
  const gross = Math.max(wert(v.a.wert), wert(v.b.wert));
  const verhaeltnis = klein > 0 ? gross / klein : Infinity;
  const nah = 1 - Math.log(verhaeltnis / 1.1) / Math.log(3 / 1.1);
  return (v.schwierigkeit ?? 2) + Math.min(1, Math.max(0, nah));
}

/** Leicht, mittel oder schwer, für die Anzeige. */
export function stufe(v: Vergleich): 'leicht' | 'mittel' | 'schwer' {
  const h = haerte(v);
  return h < 2 ? 'leicht' : h < 3 ? 'mittel' : 'schwer';
}

/** Der laufende Vergleich (der zuletzt begonnene). */
export function aktuellerVergleich(z: HoeherOderTieferZustand): Vergleich | undefined {
  return z.vergleiche[z.index - 1];
}

/** Ein Handy: die laufende Serie des Spielers, der gerade dran ist. */
export function laufendeSerie(z: HoeherOderTieferZustand): number {
  const am = z.reihe[0];
  return am ? (z.serien[am] ?? 0) : 0;
}

/**
 * Ein Handy: wer nach dem gerade gezeigten Vergleich drankommt. null, wenn das Spiel danach
 * endet (alle haben gespielt oder die Vergleiche sind aus).
 */
export function naechsterAmZug(z: HoeherOderTieferZustand): SpielerId | null {
  if (z.modus !== 'einHandy' || z.index >= z.vergleiche.length) return null;
  return z.reihe[0] ?? null;
}

function offen(z: HoeherOderTieferZustand): SpielerId[] {
  if (z.schritt === 'wetten') return z.teilnehmer.filter((id) => !(id in z.wetten));
  if (z.schritt === 'vergleich') return z.fuer.filter((id) => !(id in z.antworten));
  return [];
}

/**
 * Zieht für Schritt `k` (ab 0) von `schritte` den passenden unbenutzten Vergleich und legt ihn
 * an die Stelle `index`: Schritt 0 bekommt den leichtesten, der letzte den schwersten, dazwischen
 * gleichmäßig verteilt über alle Vergleiche dieses Auftritts.
 */
function zieheVergleich(z: HoeherOderTieferZustand, k: number, schritte: number): Vergleich[] {
  const haerten = z.vergleiche.map(haerte);
  const min = Math.min(...haerten);
  const max = Math.max(...haerten);
  const ziel = min + (max - min) * Math.min(1, k / Math.max(1, schritte - 1));
  let beste = z.index;
  for (let i = z.index + 1; i < z.vergleiche.length; i += 1) {
    if (Math.abs((haerten[i] ?? 0) - ziel) < Math.abs((haerten[beste] ?? 0) - ziel)) beste = i;
  }
  const neu = [...z.vergleiche];
  [neu[z.index], neu[beste]] = [neu[beste] as Vergleich, neu[z.index] as Vergleich];
  return neu;
}

/** Beginnt den nächsten Vergleich oder beendet das Spiel. */
function naechsterVergleich(z: HoeherOderTieferZustand): Schrittergebnis<HoeherOderTieferZustand> {
  if (z.index >= z.vergleiche.length) return aufloesen(z);
  if (z.modus === 'lobby') {
    if (z.drin.length <= 1 || z.zuege.length >= VERGLEICHE_LOBBY) return aufloesen(z);
    return {
      zustand: {
        ...z,
        schritt: 'vergleich',
        vergleiche: zieheVergleich(z, z.zuege.length, VERGLEICHE_LOBBY),
        index: z.index + 1,
        fuer: [...z.drin],
        antworten: {},
      },
    };
  }
  // Ein Handy: Wer dran ist, spielt weiter, bis er raus ist oder die Serie voll hat.
  const am = z.reihe[0];
  if (!am) return aufloesen(z);
  return {
    zustand: {
      ...z,
      schritt: 'vergleich',
      vergleiche: zieheVergleich(z, z.serien[am] ?? 0, SERIE_MAX),
      index: z.index + 1,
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
  let { reihe, serien } = z;
  const am = z.fuer[0];
  if (z.modus === 'einHandy' && am) {
    const serie = (serien[am] ?? 0) + (raus.length === 0 ? 1 : 0);
    serien = { ...serien, [am]: serie };
    // Falsch oder volle Serie: Der Nächste ist dran.
    if (raus.length > 0 || serie >= SERIE_MAX) reihe = reihe.slice(1);
  }
  return {
    zustand: {
      ...z,
      schritt: 'zug',
      drin: z.drin.filter((id) => !raus.includes(id)),
      reihe,
      serien,
      zuege: [...z.zuege, zug],
      ausgeschieden: raus.length > 0 ? [...z.ausgeschieden, raus] : z.ausgeschieden,
    },
  };
}

function aufloesen(z: HoeherOderTieferZustand): Schrittergebnis<HoeherOderTieferZustand> {
  // Chips nach Platz, Gleichstand teilt (DECISIONS.md „Chips nach Platz: nach Spielerzahl“).
  // Ein Handy: Länge der Serie (ab 1). Lobby: wer länger drin war, liegt vorn.
  const rang: Record<SpielerId, number> = {};
  if (z.modus === 'einHandy') {
    for (const id of z.teilnehmer) if ((z.serien[id] ?? 0) > 0) rang[id] = z.serien[id]!;
  } else {
    z.ausgeschieden.forEach((gruppe, i) => gruppe.forEach((id) => (rang[id] = i)));
    for (const id of z.drin) rang[id] = z.ausgeschieden.length;
  }
  const staffel = werteStaffel(rang, {
    sieger: BONUS.hoeherTieferLetzter,
    kleinerBesser: false,
    spielerzahl: z.teilnehmer.length,
  });
  const { erste: gewinner, zweite, bonus } = staffel;
  const chips = addiere(bonus, werteSiegerwetten(z.wetten, gewinner));
  const posten = fuegePostenZusammen(
    staffelPosten(staffel),
    siegerwettenPosten(z.wetten, gewinner),
  );
  return {
    zustand: {
      ...z,
      schritt: 'aufloesung',
      reihe: [],
      fuer: [],
      antworten: {},
      ergebnis: { gewinner, zweite, wetten: z.wetten, chips, posten },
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
  // Man muss unter Zeitdruck eine Antwort treffen: Zeit halbieren ist erlaubt.
  zeitHalbieren: true,
  einstieg: true,
  // `vergleiche` und `wert` enthalten die Lösungen; aufgedeckt heißen die Werte `werte`.
  geheimeSchluessel: ['wetten', 'vergleiche', 'wert'],

  posten(z) {
    return z.schritt === 'aufloesung' ? (z.ergebnis?.posten ?? null) : null;
  },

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
      reihe: [...teilnehmer],
      serien: {},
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
      serien: ohne(z.serien),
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
      if (neu.modus === 'lobby' && neu.drin.length <= 1) return aufloesen(neu);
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
      serien: z.serien,
      amZug: z.modus === 'einHandy' ? (z.reihe[0] ?? null) : null,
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

  // Lobby: Bei jedem Vergleich läuft die Zeit neu, und „Zeit halbieren“ wirkt dort.
  zug(z, spieler) {
    if (!offen(z).includes(spieler)) return null;
    if (z.schritt === 'wetten') return { name: 'wetten', timerMs: TIMER_MS.wetten };
    return { name: `vergleich-${z.index}`, timerMs: TIMER_MS.jaNein, halbierbar: true };
  },

  lokal(z, spieler) {
    const aufgeloest = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    // Die Werte sind die Lösung: Sie bleiben beim Host, bis der Vergleich aufgelöst ist. Spätere
    // und nicht gespielte Vergleiche verlassen ihn gar nicht.
    const leer = (v: Vergleich): Vergleich => ({
      ...v,
      frage: '',
      a: { name: '', wert: 0 },
      b: { name: '', wert: 0 },
    });
    const ohneWerte = (v: Vergleich): Vergleich => ({
      ...v,
      a: { ...v.a, wert: 0 },
      b: { ...v.b, wert: 0 },
    });
    const jetzt = z.index - 1;
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      fuer: ichZuerst(z.fuer, spieler),
      vergleiche: z.vergleiche.map((v, i) =>
        i < jetzt || (i === jetzt && z.schritt !== 'vergleich')
          ? v
          : i === jetzt
            ? ohneWerte(v)
            : leer(v),
      ),
      wetten: aufgeloest ? z.wetten : nurEigene(z.wetten, spieler),
      antworten: nurEigene(z.antworten, spieler),
    };
  },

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
