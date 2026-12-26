/**
 * Erfundene Wahrheit (SPEC 6.8, umgebaut nach Wunsch des Nutzers, DECISIONS.md „Erfundene
 * Wahrheit: jeder erfindet zu seinem Wort“): Jeder Schreiber bekommt ein eigenes seltenes, echtes
 * Wort, sieht dessen wahre Bedeutung und erfindet geheim eine falsche. Am einen Handy schreiben
 * höchstens 4 pro Auftritt (reihum), in der Lobby alle gleichzeitig. Danach geht man die Wörter
 * nacheinander durch: Alle außer dem Schreiber wählen geheim aus drei Bedeutungen, der wahren, der
 * Erfindung und einem Köder der App. Wahr gewählt: +50 für den Wähler. Erfindung gewählt: +50 für
 * den Schreiber. Köder gewählt: niemand bekommt etwas. Keine Obergrenze.
 *
 * Am Stück (mehrere Runden): Jeder Block hat eigene Schreiber, erst wenn alle einmal geschrieben
 * haben, ist jemand ein zweites Mal dran. Welche Bedeutung wahr ist, bleibt bis zur Auflösung beim
 * Host.
 */
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { durchgangAus, ichZuerst, nurEigene, offeneSpieler } from '../../engine/minispiel';
import type { Posten } from '../../engine/posten';
import { ERFUNDENE_WAHRHEIT as EW } from '../../engine/scoring';
import { istRichtig, levenshtein, normalisiere, toleranz } from '../../content/antwort';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Zufall } from '../../engine/zufall';
import type { Begriff } from './inhalt';

export type Art = 'wahr' | 'erfunden' | 'koeder';
export type Option = { art: Art; text: string };

export type ErfundeneWahrheitZustand = {
  teilnehmer: SpielerId[];
  /** Geheim: alle Wörter samt wahrer Bedeutung, eins pro Schreiber. */
  begriffe: Begriff[];
  /** Wer zu welchem Wort erfindet. */
  erfinder: SpielerId[];
  /** Wörter je Block: Erst schreiben alle Schreiber des Blocks, dann geht man ihre Wörter durch. */
  block: number;
  /** Geheim: Erfindung je Wort (Schlüssel = Index), null = nichts eingefallen. Fehlt = offen. */
  erfindungen: Record<string, string | null>;
  /** Geheim: Reihenfolge der drei Bedeutungen pro Wort, beim Start gemischt. */
  mischungen: number[][];
  /** Das Wort, das gerade durchgegangen wird; beim Schreiben der Anfang des Blocks. */
  index: number;
  schritt: 'erfinden' | 'waehlen' | 'aufloesung' | 'fertig';
  /** Geheim bis zur Auflösung: welche Bedeutung welche ist. */
  optionen: Option[];
  /** Geheim bis zur Auflösung: wer was gewählt hat (Index in `optionen`, null = nichts). */
  wahlen: Record<SpielerId, number | null>;
  verlauf: ChipAenderung[];
  /** Für die Ehrungen: wahr gefunden und reingelegte Mitspieler, über alle Wörter. */
  bilanz: Record<SpielerId, { richtigWissen: number; reingelegt: number }>;
};

export type ErfundeneWahrheitAktion =
  | { typ: 'erfinden'; spieler: SpielerId; text: string }
  | { typ: 'waehlen'; spieler: SpielerId; option: number };

/** Wörter (= Schreiber) pro Auftritt: am einen Handy höchstens 4, in der Lobby jeder. */
export function begriffeAnzahl(spielerzahl: number, modus: Modus): number {
  return modus === 'lobby' ? spielerzahl : Math.min(EW.schreiberEinHandy, spielerzahl);
}

/**
 * Bringt eine Erfindung in die Form der echten Bedeutungen und Köder (Lars 25.12.2026: „Grammatik-
 * Korrektur, wenn man schreibt“): Leerzeichen geordnet, kein Leerzeichen vor Satzzeichen, eins nach
 * dem Komma, großer Anfangsbuchstabe, kein Punkt und kein Ausrufezeichen am Ende, keine doppelten
 * Satzzeichen, keine durchgehende Großschrift (Lobby-Test 25.12., B17). So verrät
 * die Schreibweise nicht, welche Erklärung ein Mitspieler getippt hat. Rechtschreibung prüft die
 * Tastatur des Handys (Autokorrektur), die App schickt den Text an keinen Dienst.
 */
export function glaetteErfindung(roh: string): string {
  let text = roh
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,;:])(?=[^\s\d])/g, '$1 ')
    .replace(/([!?.,;:])\1+/g, '$1')
    .replace(/[.!]+$/, '')
    .trim();
  // Durchgehende Großschrift fällt neben den echten Erklärungen sofort auf: normal schreiben.
  // (Welche Wörter Hauptwörter sind, weiß die App nicht; das bleibt Sache der Tastatur.)
  const buchstaben = text.replace(/[^\p{L}]/gu, '');
  if (buchstaben.length >= 4 && buchstaben === buchstaben.toLocaleUpperCase('de-DE')) {
    text = text.toLocaleLowerCase('de-DE');
  }
  if (text.length > 0) text = text.charAt(0).toLocaleUpperCase('de-DE') + text.slice(1);
  return text;
}

/** Füllwörter, die beim Vergleich mit der Wahrheit nicht zählen. */
const FUELLWOERTER = new Set(
  'ein eine einer einem einen eines der die das den dem des von vom mit fuer und oder auf aus bei '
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

/** Die Indizes der Wörter im Block, zu dem `index` gehört. */
function blockIndizes(z: ErfundeneWahrheitZustand, index = z.index): number[] {
  const groesse = Math.max(1, z.block);
  const start = Math.floor(index / groesse) * groesse;
  const ende = Math.min(start + groesse, z.begriffe.length);
  return Array.from({ length: Math.max(0, ende - start) }, (_, i) => start + i);
}

/** Beim Schreiben: Wörter des Blocks, deren Schreiber noch dabei ist und noch nichts abgegeben hat. */
function offeneWoerter(z: ErfundeneWahrheitZustand): number[] {
  if (z.schritt !== 'erfinden') return [];
  return blockIndizes(z).filter(
    (j) => !(String(j) in z.erfindungen) && z.teilnehmer.includes(z.erfinder[j] ?? ''),
  );
}

/**
 * Beim Schreiben: wer noch schreiben muss, in der Reihenfolge der Teilnehmer (am eigenen Handy
 * steht so der Besitzer vorn).
 */
export function offeneSchreiber(z: ErfundeneWahrheitZustand): SpielerId[] {
  const offen = new Set(offeneWoerter(z).map((j) => z.erfinder[j] ?? ''));
  return z.teilnehmer.filter((id) => offen.has(id));
}

/** Das Wort dieses Spielers im laufenden Block (Index), oder null. */
export function wortVon(z: ErfundeneWahrheitZustand, spieler: SpielerId): number | null {
  return blockIndizes(z).find((j) => z.erfinder[j] === spieler) ?? null;
}

/** Wer wählt: alle außer dem Schreiber des Worts. */
function waehler(z: ErfundeneWahrheitZustand): SpielerId[] {
  const e = erfinderVon(z);
  return z.teilnehmer.filter((id) => id !== e);
}

/** Chips für ein Wort, ohne Obergrenze (DECISIONS.md „Keine versteckten Obergrenzen mehr“). */
export function chipsFuer(z: ErfundeneWahrheitZustand): ChipAenderung {
  const chips: Record<SpielerId, number> = {};
  for (const [id, liste] of Object.entries(postenFuer(z))) {
    const summe = liste.reduce((s, p) => s + p.betrag, 0);
    if (summe > 0) chips[id] = summe;
  }
  return chips;
}

/**
 * Posten der Auflösung (DECISIONS.md „Info-Knopf: Chips nach Posten“), passend zu `chipsFuer`:
 * Wahrheit erkannt und Mitspieler auf die eigene Erfindung reingefallen.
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
  return posten;
}

/** Zum Wählen beim Wort `z.index`: die drei Bedeutungen in der gemischten Reihenfolge. */
function zumWaehlen(z: ErfundeneWahrheitZustand): Schrittergebnis<ErfundeneWahrheitZustand> {
  const begriff = aktuell(z);
  const erfindung = z.erfindungen[String(z.index)] ?? null;
  const optionen = begriff
    ? baueOptionen(begriff, erfindung, z.mischungen[z.index] ?? [0, 1, 2])
    : [];
  return pruefeEnde({ ...z, schritt: 'waehlen', optionen, wahlen: {} });
}

/** Haben alle Schreiber des Blocks abgegeben, geht man die Wörter durch. */
function nachErfinden(z: ErfundeneWahrheitZustand): Schrittergebnis<ErfundeneWahrheitZustand> {
  if (z.schritt !== 'erfinden' || offeneWoerter(z).length > 0) return { zustand: z };
  return zumWaehlen(z);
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

/** Eine Erfindung (oder null) für das Wort dieses Spielers eintragen. */
function trageEin(
  z: ErfundeneWahrheitZustand,
  spieler: SpielerId,
  text: string | null,
): Schrittergebnis<ErfundeneWahrheitZustand> {
  const j = offeneWoerter(z).find((i) => z.erfinder[i] === spieler);
  if (j === undefined) return { zustand: z };
  return nachErfinden({ ...z, erfindungen: { ...z.erfindungen, [String(j)]: text } });
}

/**
 * Für alle sichtbar. Beim Schreiben nur, wer noch schreibt (die Wörter selbst sieht nur ihr
 * Schreiber). Welche Bedeutung wahr ist und wer was gewählt hat, erst in der Auflösung.
 */
export function ansicht(z: ErfundeneWahrheitZustand) {
  const begriff = aktuell(z);
  const vorbei = z.schritt === 'aufloesung' || z.schritt === 'fertig';
  const schreiben = z.schritt === 'erfinden';
  return {
    schritt: z.schritt,
    nummer: z.index + 1,
    anzahl: z.begriffe.length,
    begriff: schreiben ? null : (begriff?.begriff ?? null),
    erfinderId: schreiben ? null : erfinderVon(z),
    /** Beim Schreiben: alle Schreiber des Blocks. */
    schreiber: schreiben ? blockIndizes(z).map((j) => z.erfinder[j] ?? '') : [],
    // Wer noch etwas eingeben muss: erst die Schreiber, dann alle, die noch nicht gewählt haben.
    offen: schreiben
      ? offeneSchreiber(z)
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

/**
 * Schreiber reihum aus einer gemischten Reihe: Block für Block die Nächsten, so ist jeder einmal
 * dran, bevor jemand ein zweites Mal schreibt. In einem Block steht niemand doppelt.
 */
function verteileSchreiber(
  teilnehmer: readonly SpielerId[],
  anzahl: number,
  zufall: Zufall,
): SpielerId[] {
  const reihe = zufall.mischen([...teilnehmer]);
  return Array.from({ length: anzahl }, (_, i) => reihe[i % Math.max(1, reihe.length)] ?? '');
}

export const erfundeneWahrheit: Minispiel<
  ErfundeneWahrheitZustand,
  ErfundeneWahrheitAktion,
  Begriff
> = {
  id: 'erfundeneWahrheit',
  saeule: 'bluff',
  minSpieler: 3,
  // Joker „Ergebnis klauen“ (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“).
  langsam: true,
  amStueck: true,
  einstieg: false,
  geheimeSchluessel: ['begriffe', 'erfindungen', 'mischungen', 'optionen', 'wahlen'],

  posten(z) {
    return z.schritt === 'aufloesung' ? postenFuer(z) : null;
  },

  inhaltsbedarf: begriffeAnzahl,

  start(kontext, inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const block = Math.max(
      1,
      Math.min(begriffeAnzahl(teilnehmer.length, kontext.modus), teilnehmer.length),
    );
    const z: ErfundeneWahrheitZustand = {
      teilnehmer,
      begriffe: [...inhalte],
      erfinder: verteileSchreiber(teilnehmer, inhalte.length, zufall),
      block,
      erfindungen: {},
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
      return {
        name: `erfinden-${z.index}`,
        offen: offeneSchreiber(z),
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
        if (z.schritt !== 'erfinden') return fehler('falscher-schritt');
        const j = offeneWoerter(z).find((i) => z.erfinder[i] === aktion.spieler);
        const begriff = j === undefined ? undefined : z.begriffe[j];
        if (!begriff) return fehler('nicht-offen');
        const text = glaetteErfindung(aktion.text).slice(0, EW.maxZeichen);
        if (normalisiere(text) === '') return fehler('leer');
        if (zuNah(text, begriff)) return fehler('zu-nah');
        return erfolg(trageEin(z, aktion.spieler, text));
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
          if (!offeneSchreiber(z).includes(aktion.spieler)) return fehler('nicht-offen');
          return erfolg(trageEin(z, aktion.spieler, null));
        }
        if (z.schritt !== 'waehlen') return fehler('falscher-schritt');
        if (!offeneSpieler(waehler(z), z.wahlen).includes(aktion.spieler)) {
          return fehler('nicht-offen');
        }
        return erfolg(pruefeEnde({ ...z, wahlen: { ...z.wahlen, [aktion.spieler]: null } }));
      }
      case 'weiter': {
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        const index = z.index + 1;
        if (index >= z.begriffe.length) {
          return erfolg({ zustand: { ...z, schritt: 'fertig' } });
        }
        const weiter = { ...z, index, optionen: [], wahlen: {} };
        // Neuer Block: erst schreiben die nächsten Schreiber, sonst das nächste Wort des Blocks.
        if (index % Math.max(1, z.block) === 0) {
          return erfolg(nachErfinden({ ...weiter, schritt: 'erfinden' }));
        }
        return erfolg(zumWaehlen(weiter));
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const wahlen = { ...z.wahlen };
    delete wahlen[spieler];
    // Wörter dieses Schreibers in späteren Blöcken übernimmt, wer in dem Block noch nicht schreibt.
    const aktBlock = Math.floor(z.index / Math.max(1, z.block));
    const erfinder = [...z.erfinder];
    erfinder.forEach((id, i) => {
      if (id !== spieler || Math.floor(i / Math.max(1, z.block)) <= aktBlock) return;
      const imBlock = new Set(blockIndizes(z, i).map((j) => erfinder[j]));
      const frei = teilnehmer.find((t) => !imBlock.has(t));
      if (frei) erfinder[i] = frei;
    });
    const neu: ErfundeneWahrheitZustand = { ...z, teilnehmer, wahlen, erfinder };
    if (z.schritt === 'erfinden') return nachErfinden(neu);
    return pruefeEnde(neu);
  },

  fertig: (z) => z.schritt === 'fertig',
  // Beim Schreiben arbeiten alle an ihrem eigenen Wort (in der Lobby gleichzeitig): Da stimmt
  // „Begriff 1 von 3“ nicht (Lobby-Test 25.12., B6). Die Zeile oben bleibt dann leer, gezählt wird
  // weiter ab 1, damit Fortschritt und Blöcke am Stück stimmen.
  durchgang: (z) => {
    const d = durchgangAus('begriffe', z.index, z.begriffe.length);
    return d && z.schritt === 'erfinden' ? { ...d, still: true } : d;
  },

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const [id, b] of Object.entries(z.bilanz)) werte[id] = { ...b };
    return werte;
  },

  oeffentlich: ansicht,

  privat(z, spieler) {
    // Beim Schreiben kennt jeder Schreiber nur die wahre Bedeutung seines eigenen Worts.
    if (z.schritt === 'erfinden' && offeneSchreiber(z).includes(spieler)) {
      const j = wortVon(z, spieler);
      const begriff = j === null ? undefined : z.begriffe[j];
      if (begriff) return { begriff: begriff.begriff, wahreBedeutung: begriff.antwort };
    }
    if (z.schritt === 'waehlen' && spieler in z.wahlen) return { meineWahl: z.wahlen[spieler] };
    return {};
  },

  /** Lobby: Alle Schreiber schreiben gleichzeitig am eigenen Handy, danach wählen alle anderen. */
  zug(z, spieler) {
    if (z.schritt === 'erfinden' && offeneSchreiber(z).includes(spieler)) {
      return { name: `erfinden-${z.index}`, timerMs: EW.erfindenMs };
    }
    if (z.schritt === 'waehlen' && offeneSpieler(waehler(z), z.wahlen).includes(spieler)) {
      return { name: `waehlen-${z.index}`, timerMs: EW.waehlenMs };
    }
    return null;
  },

  /**
   * Lobby: Beim Schreiben bekommt jeder nur sein eigenes Wort, die wahre Bedeutung nur, solange er
   * schreibt. Beim Wählen gehen die drei Texte ohne Herkunft raus (der Schreiber erkennt nur seinen
   * eigenen wieder), von den Wahlen bleibt die eigene, von den Erfindungen die eigenen. Erst die
   * Auflösung bringt Herkunft, Wahlen und Erklärung. Wörter, die noch nicht dran sind, bleiben leer.
   */
  lokal(z, spieler) {
    const vorbei = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    const schreiben = z.schritt === 'erfinden';
    const erfinder = erfinderVon(z);
    const offen = schreiben ? offeneWoerter(z) : [];
    // Nur die bekannten Felder: Der Eintrag bringt auch die Quelle mit (z. B. „Duden „Bries““),
    // die verriete das Wort jedem, der den Datenverkehr mitliest (Vorschlag 40).
    const leer = (b: Begriff, mitName: boolean): Begriff => ({
      id: b.id,
      begriff: mitName ? b.begriff : '',
      antwort: '',
      aliase: [],
      koeder: ['', ''],
      erklaerung: '',
    });
    const begriffe = z.begriffe.map((b, j) => {
      const eigenes = spieler !== null && z.erfinder[j] === spieler;
      if (schreiben && eigenes && blockIndizes(z).includes(j)) {
        return offen.includes(j)
          ? { ...leer(b, true), antwort: b.antwort, aliase: b.aliase }
          : leer(b, true);
      }
      if (j < z.index) return leer(b, true);
      if (j === z.index && !schreiben) {
        return vorbei ? { ...leer(b, true), erklaerung: b.erklaerung } : leer(b, true);
      }
      return leer(b, false);
    });
    const erfindungen = Object.fromEntries(
      Object.entries(z.erfindungen).filter(
        ([j]) => spieler !== null && z.erfinder[Number(j)] === spieler,
      ),
    );
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      begriffe,
      erfindungen,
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
      const spieler = offeneSchreiber(z)[0] ?? '';
      const j = wortVon(z, spieler);
      const wurf = zufall.zahl();
      if (wurf < 0.1) return { typ: 'zeitAbgelaufen', spieler };
      if (wurf < 0.2) {
        return {
          typ: 'erfinden',
          spieler,
          text: (j === null ? undefined : z.begriffe[j]?.antwort) ?? '',
        };
      }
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
