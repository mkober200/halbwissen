/**
 * Erfundene Wahrheit (SPEC 6.8, umgebaut nach Wunsch des Nutzers, DECISIONS.md „Erfundene
 * Wahrheit: Fachbegriff, eine Erfindung, ein Köder“): Ein seltener, echter Begriff erscheint.
 * Reihum ist pro Begriff ein Spieler der Erfinder: Er sieht die wahre Bedeutung und erfindet
 * geheim eine falsche. Die anderen wählen geheim aus drei Bedeutungen: der wahren, der
 * Erfindung und einem Köder der App. Wahr gewählt: +100 für den Wähler. Erfindung gewählt: +50
 * für den Erfinder. Köder gewählt: niemand bekommt etwas.
 *
 * Lobby (DECISIONS.md „Erfundene Wahrheit in der Lobby“): Der Erfinder schreibt am eigenen Handy,
 * danach wählen alle anderen gleichzeitig. Welche Bedeutung wahr ist, bleibt bis zur Auflösung
 * beim Host.
 */
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { bisHier, ichZuerst, nurEigene, offeneSpieler } from '../../engine/minispiel';
import type { Posten } from '../../engine/posten';
import { ERFUNDENE_WAHRHEIT as EW } from '../../engine/scoring';
import { istRichtig, levenshtein, normalisiere, toleranz } from '../../content/antwort';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Begriff } from './inhalt';

export type Art = 'wahr' | 'erfunden' | 'koeder';
export type Option = { art: Art; text: string };

export type ErfundeneWahrheitZustand = {
  teilnehmer: SpielerId[];
  /** Geheim: alle Begriffe samt wahrer Bedeutung. */
  begriffe: Begriff[];
  /** Wer bei welchem Begriff erfindet (reihum, Start zufällig). */
  erfinder: SpielerId[];
  /** Geheim: Reihenfolge der drei Bedeutungen pro Begriff, beim Start gemischt. */
  mischungen: number[][];
  index: number;
  schritt: 'erfinden' | 'waehlen' | 'aufloesung' | 'fertig';
  /** Geheim bis zur Auflösung: welche Bedeutung welche ist. */
  optionen: Option[];
  /** Geheim bis zur Auflösung: wer was gewählt hat (Index in `optionen`, null = nichts). */
  wahlen: Record<SpielerId, number | null>;
  verlauf: ChipAenderung[];
  /** Für die Ehrungen: wahr gefunden und reingelegte Mitspieler, über alle Begriffe. */
  bilanz: Record<SpielerId, { richtigWissen: number; reingelegt: number }>;
};

export type ErfundeneWahrheitAktion =
  | { typ: 'erfinden'; spieler: SpielerId; text: string }
  | { typ: 'waehlen'; spieler: SpielerId; option: number };

/** Begriffe pro Auftritt. */
export function begriffeAnzahl(spielerzahl: number, modus: Modus): number {
  if (modus === 'lobby') return EW.begriffeLobby;
  return spielerzahl >= 6 ? EW.begriffeViele : EW.begriffe;
}

/** Füllwörter, die beim Vergleich mit der Wahrheit nicht zählen. */
const FUELLWOERTER = new Set(
  'eine einer einem einen eines der die das den dem des von vom mit fuer und oder auf aus bei '
    .concat('sich wird ist sind wie im in am an zu zum zur so dass als nach ueber unter etwas man')
    .split(' '),
);

/** Inhaltswörter eines Satzes (normalisiert, ohne Füllwörter). */
function inhaltswoerter(text: string): string[] {
  return normalisiere(text)
    .split(' ')
    .filter((w) => (w.length >= 3 || /^\d+$/.test(w)) && !FUELLWOERTER.has(w));
}

/**
 * Zu nah an der Wahrheit (SPEC 17.6, 6.8 Schritt 2)? Gleiche Regeln wie bei Antworten, dazu:
 * fast wörtlich abgeschrieben, oder die meisten Inhaltswörter der Wahrheit (mindestens 60 %,
 * kleine Abweichungen wie „liegende“/„liegenden“ zählen mit) stecken in der Erfindung.
 */
export function zuNah(text: string, begriff: Begriff): boolean {
  if (istRichtig(text, begriff.antwort, begriff.aliase)) return true;
  const n = normalisiere(text);
  const wahr = normalisiere(begriff.antwort);
  if (n.length >= 8 && (wahr.includes(n) || n.includes(wahr))) return true;
  const eigene = inhaltswoerter(text);
  return [begriff.antwort, ...begriff.aliase].some((form) => {
    const ziel = inhaltswoerter(form);
    if (ziel.length < 2) return false;
    const gleich = ziel.filter((w) =>
      eigene.some(
        (e) =>
          levenshtein(e, w, toleranz(Math.min(e.length, w.length))) <=
          toleranz(Math.min(e.length, w.length)),
      ),
    );
    return gleich.length / ziel.length >= 0.6;
  });
}

/** Die drei Bedeutungen in der gemischten Reihenfolge. Ohne Erfindung zwei Köder. */
export function baueOptionen(
  begriff: Begriff,
  erfindung: string | null,
  mischung: readonly number[],
): Option[] {
  const [k0, k1] = begriff.koeder;
  // Der Köder darf nicht dasselbe sagen wie die Erfindung.
  const koeder = erfindung !== null && k0 && istRichtig(erfindung, k0) ? k1 : k0;
  const drei: Option[] = [
    { art: 'wahr', text: begriff.antwort },
    erfindung !== null
      ? { art: 'erfunden', text: erfindung }
      : { art: 'koeder', text: koeder === k0 ? (k1 ?? '') : (k0 ?? '') },
    { art: 'koeder', text: koeder ?? '' },
  ];
  return mischung.map((i) => drei[i] as Option);
}

function aktuell(z: ErfundeneWahrheitZustand): Begriff | null {
  return z.begriffe[z.index] ?? null;
}

function erfinderVon(z: ErfundeneWahrheitZustand): SpielerId | null {
  return z.erfinder[z.index] ?? null;
}

/** Wer wählt: alle außer dem Erfinder. */
function waehler(z: ErfundeneWahrheitZustand): SpielerId[] {
  const e = erfinderVon(z);
  return z.teilnehmer.filter((id) => id !== e);
}

/** Chips für einen Begriff, gedeckelt auf `max` pro Auftritt. */
export function chipsFuer(z: ErfundeneWahrheitZustand): ChipAenderung {
  const roh: Record<SpielerId, number> = {};
  const erfinder = erfinderVon(z);
  for (const [id, wahl] of Object.entries(z.wahlen)) {
    if (wahl === null || !z.teilnehmer.includes(id)) continue;
    const art = z.optionen[wahl]?.art;
    if (art === 'wahr') roh[id] = (roh[id] ?? 0) + EW.wahr;
    if (art === 'erfunden' && erfinder && z.teilnehmer.includes(erfinder)) {
      roh[erfinder] = (roh[erfinder] ?? 0) + EW.reingelegt;
    }
  }
  const chips: Record<SpielerId, number> = {};
  for (const [id, wert] of Object.entries(roh)) {
    const bisher = z.verlauf.reduce((s, c) => s + (c[id] ?? 0), 0);
    const gedeckelt = Math.min(wert, Math.max(0, EW.max - bisher));
    if (gedeckelt > 0) chips[id] = gedeckelt;
  }
  return chips;
}

/**
 * Posten der Auflösung (DECISIONS.md „Info-Knopf: Chips nach Posten“), passend zu `chipsFuer`:
 * Wahrheit erkannt, Mitspieler auf die eigene Erfindung reingefallen, Abzug bis „höchstens 300“.
 * `z` ist der Zustand der Auflösung; `verlauf` enthält deren Chips schon als letzten Eintrag.
 */
export function postenFuer(z: ErfundeneWahrheitZustand): Record<SpielerId, Posten[]> {
  const posten: Record<SpielerId, Posten[]> = {};
  const erfinder = erfinderVon(z);
  let reingefallen = 0;
  for (const [id, wahl] of Object.entries(z.wahlen)) {
    if (wahl === null || !z.teilnehmer.includes(id)) continue;
    const art = z.optionen[wahl]?.art;
    if (art === 'wahr') posten[id] = [{ art: 'wahrErkannt', betrag: EW.wahr }];
    if (art === 'erfunden' && erfinder && z.teilnehmer.includes(erfinder)) reingefallen += 1;
  }
  if (erfinder && reingefallen > 0) {
    posten[erfinder] = [
      ...(posten[erfinder] ?? []),
      { art: 'reingefallen', betrag: reingefallen * EW.reingelegt, anzahl: reingefallen },
    ];
  }
  const vorher = z.verlauf.slice(0, -1);
  for (const [id, liste] of Object.entries(posten)) {
    const roh = liste.reduce((s, p) => s + p.betrag, 0);
    const bisher = vorher.reduce((s, c) => s + (c[id] ?? 0), 0);
    const gedeckelt = Math.min(roh, Math.max(0, EW.max - bisher));
    if (gedeckelt <= 0) delete posten[id];
    else if (gedeckelt < roh)
      liste.push({ art: 'hoechstens', betrag: gedeckelt - roh, anzahl: EW.max });
  }
  return posten;
}

function zumWaehlen(
  z: ErfundeneWahrheitZustand,
  erfindung: string | null,
): Schrittergebnis<ErfundeneWahrheitZustand> {
  const begriff = aktuell(z);
  const optionen = begriff
    ? baueOptionen(begriff, erfindung, z.mischungen[z.index] ?? [0, 1, 2])
    : [];
  return pruefeEnde({ ...z, schritt: 'waehlen', optionen, wahlen: {} });
}

function pruefeEnde(z: ErfundeneWahrheitZustand): Schrittergebnis<ErfundeneWahrheitZustand> {
  if (z.schritt !== 'waehlen' || offeneSpieler(waehler(z), z.wahlen).length > 0) {
    return { zustand: z };
  }
  const chips = chipsFuer(z);
  const bilanz = { ...z.bilanz };
  const zaehle = (id: SpielerId, feld: 'richtigWissen' | 'reingelegt') => {
    const alt = bilanz[id] ?? { richtigWissen: 0, reingelegt: 0 };
    bilanz[id] = { ...alt, [feld]: alt[feld] + 1 };
  };
  const erfinder = erfinderVon(z);
  for (const [id, wahl] of Object.entries(z.wahlen)) {
    const art = wahl === null ? null : z.optionen[wahl]?.art;
    if (art === 'wahr') zaehle(id, 'richtigWissen');
    if (art === 'erfunden' && erfinder) zaehle(erfinder, 'reingelegt');
  }
  return {
    zustand: { ...z, schritt: 'aufloesung', verlauf: [...z.verlauf, chips], bilanz },
    chips,
  };
}

/** Für alle sichtbar. Welche Bedeutung wahr ist und wer was gewählt hat, erst in der Auflösung. */
export function ansicht(z: ErfundeneWahrheitZustand) {
  const begriff = aktuell(z);
  const vorbei = z.schritt === 'aufloesung' || z.schritt === 'fertig';
  return {
    schritt: z.schritt,
    nummer: z.index + 1,
    anzahl: z.begriffe.length,
    begriff: begriff?.begriff ?? null,
    erfinderId: erfinderVon(z),
    // Wer noch etwas eingeben muss: erst der Erfinder, dann alle, die noch nicht gewählt haben.
    offen:
      z.schritt === 'erfinden'
        ? z.erfinder.slice(z.index, z.index + 1)
        : z.schritt === 'waehlen'
          ? offeneSpieler(waehler(z), z.wahlen)
          : [],
    // Beim Wählen nur die Texte, ohne Art.
    bedeutungen: z.schritt === 'waehlen' || vorbei ? z.optionen.map((o) => o.text) : [],
    gewaehlt: Object.keys(z.wahlen),
    aufgedeckt: vorbei
      ? {
          arten: z.optionen.map((o) => o.art),
          wer: z.optionen.map((_, i) =>
            Object.entries(z.wahlen)
              .filter(([, w]) => w === i)
              .map(([id]) => id),
          ),
          erklaerung: begriff?.erklaerung ?? null,
        }
      : null,
    verlauf: z.verlauf,
  };
}

export const erfundeneWahrheit: Minispiel<
  ErfundeneWahrheitZustand,
  ErfundeneWahrheitAktion,
  Begriff
> = {
  id: 'erfundeneWahrheit',
  saeule: 'bluff',
  minSpieler: 3,
  langsam: true,
  einstieg: false,
  geheimeSchluessel: ['begriffe', 'mischungen', 'optionen', 'wahlen'],

  posten(z) {
    return z.schritt === 'aufloesung' ? postenFuer(z) : null;
  },

  inhaltsbedarf: begriffeAnzahl,

  start(kontext, inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const start = zufall.ganz(Math.max(1, teilnehmer.length));
    const z: ErfundeneWahrheitZustand = {
      teilnehmer,
      begriffe: [...inhalte],
      erfinder: inhalte.map((_, i) => teilnehmer[(start + i) % teilnehmer.length] ?? ''),
      mischungen: inhalte.map(() => zufall.mischen([0, 1, 2])),
      index: 0,
      schritt: 'erfinden',
      optionen: [],
      wahlen: {},
      verlauf: [],
      bilanz: {},
    };
    return z.begriffe.length > 0 ? z : { ...z, schritt: 'fertig' };
  },

  schritt(z): Schritt {
    if (z.schritt === 'erfinden') {
      const e = erfinderVon(z);
      return {
        name: `erfinden-${z.index}`,
        offen: e ? [e] : [],
        geheim: true,
        timerMs: EW.erfindenMs,
      };
    }
    if (z.schritt === 'waehlen') {
      return {
        name: `waehlen-${z.index}`,
        offen: offeneSpieler(waehler(z), z.wahlen),
        geheim: true,
        timerMs: EW.waehlenMs,
      };
    }
    return { name: `${z.schritt}-${z.index}`, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'erfinden': {
        const begriff = aktuell(z);
        if (z.schritt !== 'erfinden' || !begriff) return fehler('falscher-schritt');
        if (aktion.spieler !== erfinderVon(z)) return fehler('nicht-offen');
        const text = aktion.text.trim().replace(/\s+/g, ' ').slice(0, EW.maxZeichen);
        if (normalisiere(text) === '') return fehler('leer');
        if (zuNah(text, begriff)) return fehler('zu-nah');
        return erfolg(zumWaehlen(z, text));
      }
      case 'waehlen': {
        if (z.schritt !== 'waehlen') return fehler('falscher-schritt');
        if (!offeneSpieler(waehler(z), z.wahlen).includes(aktion.spieler)) {
          return fehler('nicht-offen');
        }
        if (!Number.isInteger(aktion.option) || !z.optionen[aktion.option]) {
          return fehler('ungueltig');
        }
        return erfolg(
          pruefeEnde({ ...z, wahlen: { ...z.wahlen, [aktion.spieler]: aktion.option } }),
        );
      }
      case 'zeitAbgelaufen': {
        if (z.schritt === 'erfinden') {
          if (aktion.spieler !== erfinderVon(z)) return fehler('nicht-offen');
          return erfolg(zumWaehlen(z, null));
        }
        if (z.schritt !== 'waehlen') return fehler('falscher-schritt');
        if (!offeneSpieler(waehler(z), z.wahlen).includes(aktion.spieler)) {
          return fehler('nicht-offen');
        }
        return erfolg(pruefeEnde({ ...z, wahlen: { ...z.wahlen, [aktion.spieler]: null } }));
      }
      case 'weiter': {
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        if (z.index + 1 >= z.begriffe.length) {
          return erfolg({ zustand: { ...z, schritt: 'fertig' } });
        }
        return erfolg({
          zustand: { ...z, index: z.index + 1, schritt: 'erfinden', optionen: [], wahlen: {} },
        });
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const wahlen = { ...z.wahlen };
    delete wahlen[spieler];
    // Spätere Begriffe dieses Erfinders übernimmt der Nächste.
    const erfinder = z.erfinder.map((id, i) =>
      id === spieler && i > z.index ? (teilnehmer[i % Math.max(1, teilnehmer.length)] ?? id) : id,
    );
    const neu: ErfundeneWahrheitZustand = { ...z, teilnehmer, wahlen, erfinder };
    if (z.schritt === 'erfinden' && erfinderVon(z) === spieler) return zumWaehlen(neu, null);
    return pruefeEnde(neu);
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const [id, b] of Object.entries(z.bilanz)) werte[id] = { ...b };
    return werte;
  },

  oeffentlich: ansicht,

  privat(z, spieler) {
    const begriff = aktuell(z);
    // Nur der Erfinder kennt beim Erfinden die wahre Bedeutung.
    if (z.schritt === 'erfinden' && spieler === erfinderVon(z) && begriff) {
      return { wahreBedeutung: begriff.antwort };
    }
    if (z.schritt === 'waehlen' && spieler in z.wahlen) return { meineWahl: z.wahlen[spieler] };
    return {};
  },

  /** Lobby: Der Erfinder schreibt am eigenen Handy, danach wählen alle anderen gleichzeitig. */
  zug(z, spieler) {
    if (z.schritt === 'erfinden' && spieler === erfinderVon(z)) {
      return { name: `erfinden-${z.index}`, timerMs: EW.erfindenMs };
    }
    if (z.schritt === 'waehlen' && offeneSpieler(waehler(z), z.wahlen).includes(spieler)) {
      return { name: `waehlen-${z.index}`, timerMs: EW.waehlenMs };
    }
    return null;
  },

  /**
   * Lobby: Die wahre Bedeutung bekommt nur der Erfinder, und nur solange er schreibt. Beim Wählen
   * gehen die drei Texte ohne Herkunft raus (der Erfinder erkennt nur seinen eigenen wieder), von
   * den Wahlen bleibt die eigene. Erst die Auflösung bringt Herkunft, Wahlen und Erklärung.
   */
  lokal(z, spieler) {
    const vorbei = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    const erfinder = erfinderVon(z);
    const begriff = aktuell(z);
    const leer = (b: Begriff): Begriff => ({
      ...b,
      antwort: '',
      aliase: [],
      koeder: ['', ''],
      erklaerung: '',
    });
    const schreibt = z.schritt === 'erfinden' && spieler !== null && spieler === erfinder;
    const sichtbar = !begriff
      ? undefined
      : schreibt
        ? { ...leer(begriff), antwort: begriff.antwort, aliase: begriff.aliase }
        : vorbei
          ? { ...leer(begriff), erklaerung: begriff.erklaerung }
          : leer(begriff);
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      begriffe: bisHier(z.begriffe.map(leer), z.index, sichtbar),
      mischungen: z.mischungen.map(() => [0, 1, 2]),
      optionen: vorbei
        ? z.optionen
        : z.optionen.map((o) => ({
            text: o.text,
            art:
              o.art === 'erfunden' && spieler !== null && spieler === erfinder ? o.art : 'koeder',
          })),
      wahlen: vorbei ? z.wahlen : nurEigene(z.wahlen, spieler),
    };
  },

  zufallsAktion(z, _kontext, zufall) {
    if (z.schritt === 'erfinden') {
      const spieler = erfinderVon(z) ?? '';
      const wurf = zufall.zahl();
      if (wurf < 0.1) return { typ: 'zeitAbgelaufen', spieler };
      if (wurf < 0.2) return { typ: 'erfinden', spieler, text: aktuell(z)?.antwort ?? '' };
      return {
        typ: 'erfinden',
        spieler,
        text: `Eine erfundene Bedeutung Nummer ${zufall.ganz(1000)}`,
      };
    }
    if (z.schritt === 'waehlen') {
      const spieler = offeneSpieler(waehler(z), z.wahlen)[0] ?? '';
      if (zufall.zahl() < 0.1) return { typ: 'zeitAbgelaufen', spieler };
      return { typ: 'waehlen', spieler, option: zufall.ganz(3) };
    }
    return { typ: 'weiter' };
  },
};
