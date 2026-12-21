/**
 * Einer Meinung (SPEC 6.13, DECISIONS.md „Einer Meinung: Ablauf und Sonderfälle“): Eine Frage
 * erscheinen, jeder schreibt geheim eine kurze Antwort (20 s). Die App fasst gleiche Antworten
 * zusammen (SPEC 17.6 und die Synonym-Listen der Frage). Danach legt die Runde 15 s lang Karten
 * zusammen, die dasselbe meinen: erst eine Karte antippen, dann die, zu der sie gehört. In der
 * Auflösung bekommt jeder +30 pro anderem Spieler in seiner Gruppe, höchstens 300 pro Auftritt.
 *
 * Lobby: Alle schreiben gleichzeitig; das Zusammenlegen macht der Host.
 */
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { bisHier, ichZuerst, nurEigene, offeneSpieler } from '../../engine/minispiel';
import type { Posten } from '../../engine/posten';
import { EINER_MEINUNG } from '../../engine/scoring';
import { levenshtein, normalisiere, toleranz } from '../../content/antwort';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Frage } from './inhalt';

/** Eine Karte: gleiche Antworten, mit allen, die sie geschrieben haben. */
export type Gruppe = {
  /** Was angezeigt wird: die häufigste Schreibweise. */
  anzeige: string;
  spieler: SpielerId[];
  /** Alle Schreibweisen in der Gruppe (für die Anzeige „auch: …“). */
  texte: string[];
};

export type EinerMeinungZustand = {
  modus: Modus;
  teilnehmer: SpielerId[];
  fragen: Frage[];
  index: number;
  schritt: 'schreiben' | 'zusammenlegen' | 'aufloesung' | 'fertig';
  /** Geheim bis alle geschrieben haben (null = nichts geschrieben). */
  eingaben: Record<SpielerId, string | null>;
  /** Aktuelle Karten (beim Zusammenlegen veränderbar). */
  gruppen: Gruppe[];
  /** Was die App selbst zusammengefasst hat, für „Zurücksetzen“. */
  automatisch: Gruppe[];
  /** Chips pro Frage, für die Anzeige. */
  verlauf: ChipAenderung[];
  /** Bonus bisher in diesem Auftritt (für die Obergrenze). */
  bilanz: Record<SpielerId, number>;
};

export type EinerMeinungAktion =
  | { typ: 'schreiben'; spieler: SpielerId; text: string }
  /** Karte `von` auf Karte `nach` legen („Das ist dasselbe“). */
  | { typ: 'zusammenlegen'; von: number; nach: number }
  | { typ: 'zuruecksetzen' }
  /** Zusammenlegen beenden, auflösen. */
  | { typ: 'festlegen' };

/** Fragen pro Auftritt. */
export function fragenAnzahl(spielerzahl: number, modus: Modus): number {
  return modus === 'einHandy' && spielerzahl >= 6
    ? EINER_MEINUNG.fragenViele
    : EINER_MEINUNG.fragen;
}

/** Normalisieren wie SPEC 17.6. */
function form(text: string): string {
  return normalisiere(text);
}

/** Gleich nach SPEC 17.6: gleiche Form oder Tippfehler im Rahmen der Toleranz. */
function aehnlich(a: string, b: string): boolean {
  if (a === b) return true;
  const grenze = toleranz(Math.min(a.length, b.length));
  return grenze > 0 && levenshtein(a, b, grenze) <= grenze;
}

/** In welcher Synonym-Liste steht diese Antwort? -1, wenn in keiner. */
function synonymListe(text: string, frage: Frage): number {
  const f = form(text);
  return frage.synonyme.findIndex((liste) => liste.some((s) => aehnlich(f, form(s))));
}

/** Sind zwei Eingaben dieselbe Antwort? */
export function gleicheAntwort(a: string, b: string, frage: Frage): boolean {
  if (aehnlich(form(a), form(b))) return true;
  const la = synonymListe(a, frage);
  return la >= 0 && la === synonymListe(b, frage);
}

/** Häufigste Schreibweise; bei Gleichstand die zuerst geschriebene. */
function anzeigeVon(texte: readonly string[]): string {
  let beste = texte[0] ?? '';
  let anzahl = 0;
  for (const t of texte) {
    const n = texte.filter((x) => form(x) === form(t)).length;
    if (n > anzahl) {
      beste = t;
      anzahl = n;
    }
  }
  return beste;
}

/** Fasst die Eingaben zusammen (SPEC 6.13 Schritt 2), in der Reihenfolge der Teilnehmer. */
export function gruppiere(
  eingaben: Readonly<Record<SpielerId, string | null>>,
  teilnehmer: readonly SpielerId[],
  frage: Frage,
): Gruppe[] {
  const liste = teilnehmer.flatMap((id) => {
    const text = eingaben[id];
    return text ? [{ id, text }] : [];
  });
  // Zusammenhängende Gruppen: wer einem Mitglied gleicht, gehört dazu.
  const gruppeVon = liste.map((_, i) => i);
  const wurzel = (i: number): number => (gruppeVon[i] === i ? i : wurzel(gruppeVon[i]!));
  liste.forEach((a, i) => {
    for (let j = 0; j < i; j++) {
      if (gleicheAntwort(a.text, liste[j]!.text, frage)) gruppeVon[wurzel(i)] = wurzel(j);
    }
  });
  const nachWurzel = new Map<number, { spieler: SpielerId[]; texte: string[] }>();
  liste.forEach((e, i) => {
    const w = wurzel(i);
    const g = nachWurzel.get(w) ?? { spieler: [], texte: [] };
    g.spieler.push(e.id);
    g.texte.push(e.text);
    nachWurzel.set(w, g);
  });
  return [...nachWurzel.values()].map((g) => ({ ...g, anzeige: anzeigeVon(g.texte) }));
}

/** Chips: +30 pro anderem Spieler in derselben Gruppe, gedeckelt auf 300 pro Auftritt. */
export function chipsFuer(
  gruppen: readonly Gruppe[],
  bilanz: Readonly<Record<SpielerId, number>> = {},
): ChipAenderung {
  const chips: Record<SpielerId, number> = {};
  for (const g of gruppen) {
    const roh = EINER_MEINUNG.proGleichem * (g.spieler.length - 1);
    if (roh <= 0) continue;
    for (const id of g.spieler) {
      const wert = Math.min(roh, Math.max(0, EINER_MEINUNG.max - (bilanz[id] ?? 0)));
      if (wert > 0) chips[id] = wert;
    }
  }
  return chips;
}

/**
 * Posten der Auflösung (DECISIONS.md „Info-Knopf: Chips nach Posten“): „+30 für jeden mit
 * derselben Antwort“ und, wo der Deckel greift, der Abzug bis „höchstens 150“.
 */
export function postenFuer(
  gruppen: readonly Gruppe[],
  bilanzVorher: Readonly<Record<SpielerId, number>> = {},
): Record<SpielerId, Posten[]> {
  const posten: Record<SpielerId, Posten[]> = {};
  for (const g of gruppen) {
    const andere = g.spieler.length - 1;
    const roh = EINER_MEINUNG.proGleichem * andere;
    if (roh <= 0) continue;
    for (const id of g.spieler) {
      const wert = Math.min(roh, Math.max(0, EINER_MEINUNG.max - (bilanzVorher[id] ?? 0)));
      posten[id] = [{ art: 'gleicheAntwort', betrag: roh, anzahl: andere }];
      if (wert < roh) {
        posten[id].push({ art: 'hoechstens', betrag: wert - roh, anzahl: EINER_MEINUNG.max });
      }
    }
  }
  return posten;
}

function aktuelle(z: EinerMeinungZustand): Frage | null {
  return z.fragen[z.index] ?? null;
}

function aufloesen(z: EinerMeinungZustand): Schrittergebnis<EinerMeinungZustand> {
  const chips = chipsFuer(z.gruppen, z.bilanz);
  const bilanz = { ...z.bilanz };
  for (const [id, wert] of Object.entries(chips)) bilanz[id] = (bilanz[id] ?? 0) + wert;
  // Größte Gruppe zuerst (SPEC 6.13 Schritt 4).
  const gruppen = [...z.gruppen].sort((a, b) => b.spieler.length - a.spieler.length);
  return {
    zustand: { ...z, gruppen, schritt: 'aufloesung', verlauf: [...z.verlauf, chips], bilanz },
    chips,
  };
}

/** Alle haben geschrieben: zusammenfassen; gibt es nichts zusammenzulegen, gleich auflösen. */
function auswerten(z: EinerMeinungZustand): Schrittergebnis<EinerMeinungZustand> {
  const frage = aktuelle(z);
  const gruppen = frage ? gruppiere(z.eingaben, z.teilnehmer, frage) : [];
  const neu: EinerMeinungZustand = { ...z, gruppen, automatisch: gruppen };
  return gruppen.length >= 2 ? { zustand: { ...neu, schritt: 'zusammenlegen' } } : aufloesen(neu);
}

function nachEingabe(z: EinerMeinungZustand): Schrittergebnis<EinerMeinungZustand> {
  return offeneSpieler(z.teilnehmer, z.eingaben).length === 0 ? auswerten(z) : { zustand: z };
}

/** Legt Karte `von` auf Karte `nach`; die Anzeige bleibt die der Zielkarte. */
export function legeZusammen(gruppen: readonly Gruppe[], von: number, nach: number): Gruppe[] {
  const a = gruppen[von];
  const b = gruppen[nach];
  if (!a || !b || von === nach) return [...gruppen];
  const ziel: Gruppe = {
    anzeige: b.anzeige,
    spieler: [...b.spieler, ...a.spieler],
    texte: [...b.texte, ...a.texte],
  };
  return gruppen.flatMap((g, i) => (i === von ? [] : i === nach ? [ziel] : [g]));
}

/** Für alle sichtbar. Fremde Eingaben bleiben bis nach dem Schreiben geheim. */
export function ansicht(z: EinerMeinungZustand) {
  const frage = aktuelle(z);
  return {
    schritt: z.schritt,
    nummer: z.index + 1,
    anzahl: z.fragen.length,
    frage: frage?.frage ?? null,
    geschrieben: Object.keys(z.eingaben),
    offen: z.schritt === 'schreiben' ? offeneSpieler(z.teilnehmer, z.eingaben) : [],
    karten: z.schritt === 'schreiben' ? [] : z.gruppen,
    // Wer nichts geschrieben hat (für die Auflösung).
    ohneAntwort:
      z.schritt === 'aufloesung' ? z.teilnehmer.filter((id) => z.eingaben[id] == null) : [],
    veraendert: z.gruppen.length !== z.automatisch.length,
    verlauf: z.verlauf,
  };
}

function naechsteFrage(z: EinerMeinungZustand): EinerMeinungZustand {
  if (z.index + 1 >= z.fragen.length) return { ...z, schritt: 'fertig' };
  return {
    ...z,
    index: z.index + 1,
    schritt: 'schreiben',
    eingaben: {},
    gruppen: [],
    automatisch: [],
  };
}

export const einerMeinung: Minispiel<EinerMeinungZustand, EinerMeinungAktion, Frage> = {
  id: 'einerMeinung',
  saeule: 'soziales',
  // Zu dritt wenig Sinn (DECISIONS.md „Exot und Einer Meinung erst ab 4 Spielern“).
  minSpieler: 4,
  langsam: true,
  einstieg: false,
  geheimeSchluessel: ['eingaben'],

  posten(z) {
    if (z.schritt !== 'aufloesung') return null;
    // Stand vor dieser Frage: die Bilanz ohne die Chips, die diese Auflösung gebracht hat.
    const letzte = z.verlauf[z.verlauf.length - 1] ?? {};
    const vorher = Object.fromEntries(
      Object.entries(z.bilanz).map(([id, wert]) => [id, wert - (letzte[id] ?? 0)]),
    );
    const posten = postenFuer(z.gruppen, vorher);
    // Wer wegen des Deckels nichts mehr bekam, hat auch keine Posten.
    return Object.fromEntries(Object.entries(posten).filter(([id]) => (letzte[id] ?? 0) > 0));
  },

  inhaltsbedarf: fragenAnzahl,

  start(kontext, inhalte) {
    const z: EinerMeinungZustand = {
      modus: kontext.modus,
      teilnehmer: kontext.spieler.map((s) => s.id),
      fragen: [...inhalte],
      index: 0,
      schritt: 'schreiben',
      eingaben: {},
      gruppen: [],
      automatisch: [],
      verlauf: [],
      bilanz: {},
    };
    return z.fragen.length > 0 ? z : { ...z, schritt: 'fertig' };
  },

  schritt(z): Schritt {
    if (z.schritt === 'schreiben') {
      return {
        name: `schreiben-${z.index}`,
        offen: offeneSpieler(z.teilnehmer, z.eingaben),
        geheim: true,
        timerMs: EINER_MEINUNG.schreibenMs,
      };
    }
    if (z.schritt === 'zusammenlegen') {
      return {
        name: `zusammenlegen-${z.index}`,
        offen: [],
        geheim: false,
        timerMs: EINER_MEINUNG.zusammenlegenMs,
      };
    }
    return { name: `${z.schritt}-${z.index}`, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'schreiben': {
        if (z.schritt !== 'schreiben') return fehler('falscher-schritt');
        if (!z.teilnehmer.includes(aktion.spieler) || aktion.spieler in z.eingaben) {
          return fehler('nicht-offen');
        }
        const text = aktion.text.trim().slice(0, EINER_MEINUNG.maxZeichen);
        if (form(text) === '') return fehler('leer');
        return erfolg(nachEingabe({ ...z, eingaben: { ...z.eingaben, [aktion.spieler]: text } }));
      }
      case 'zusammenlegen': {
        if (z.schritt !== 'zusammenlegen') return fehler('falscher-schritt');
        const { von, nach } = aktion;
        if (von === nach || !z.gruppen[von] || !z.gruppen[nach]) return fehler('karte-ungueltig');
        const gruppen = legeZusammen(z.gruppen, von, nach);
        const neu = { ...z, gruppen };
        // Ist nur noch eine Karte übrig, gibt es nichts mehr zusammenzulegen.
        return erfolg(gruppen.length < 2 ? aufloesen(neu) : { zustand: neu });
      }
      case 'zuruecksetzen':
        if (z.schritt !== 'zusammenlegen') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, gruppen: z.automatisch } });
      case 'festlegen':
        if (z.schritt !== 'zusammenlegen') return fehler('falscher-schritt');
        return erfolg(aufloesen(z));
      case 'zeitAbgelaufen': {
        if (z.schritt === 'zusammenlegen') {
          // Lobby: Diese Zeit läuft nur beim Host ab (`ablauf`), er schickt dann „weiter“. Sonst
          // könnte jedes Handy das Zusammenlegen vorzeitig beenden.
          return z.modus === 'lobby' ? fehler('falscher-schritt') : erfolg(aufloesen(z));
        }
        if (z.schritt !== 'schreiben') return fehler('falscher-schritt');
        if (!z.teilnehmer.includes(aktion.spieler) || aktion.spieler in z.eingaben) {
          return fehler('nicht-offen');
        }
        return erfolg(nachEingabe({ ...z, eingaben: { ...z.eingaben, [aktion.spieler]: null } }));
      }
      case 'weiter':
        // Lobby: Der Countdown des Hosts beim Zusammenlegen ist um (`ablauf`).
        if (z.schritt === 'zusammenlegen' && z.modus === 'lobby') return erfolg(aufloesen(z));
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({ zustand: naechsteFrage(z) });
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const eingaben = { ...z.eingaben };
    delete eingaben[spieler];
    const ohne = (gruppen: readonly Gruppe[]) =>
      gruppen
        .map((g) => {
          const behalten = g.spieler.map((id, i) => ({ id, text: g.texte[i] ?? '' }));
          const rest = behalten.filter((e) => e.id !== spieler);
          return { ...g, spieler: rest.map((e) => e.id), texte: rest.map((e) => e.text) };
        })
        .filter((g) => g.spieler.length > 0);
    const neu: EinerMeinungZustand = {
      ...z,
      teilnehmer,
      eingaben,
      gruppen: ohne(z.gruppen),
      automatisch: ohne(z.automatisch),
    };
    if (z.schritt === 'schreiben') return nachEingabe(neu);
    if (z.schritt === 'zusammenlegen' && neu.gruppen.length < 2) return aufloesen(neu);
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    // Wie viele Mitspieler insgesamt dasselbe geschrieben haben (SPEC 12: Gedankenleser).
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const chips of z.verlauf) {
      for (const [id, wert] of Object.entries(chips)) {
        werte[id] = {
          gleicheMeinung:
            (werte[id]?.gleicheMeinung ?? 0) + Math.round(wert / EINER_MEINUNG.proGleichem),
        };
      }
    }
    return werte;
  },

  oeffentlich: ansicht,

  privat(z, spieler) {
    return z.schritt === 'schreiben' && spieler in z.eingaben ? { meine: z.eingaben[spieler] } : {};
  },

  zug(z, spieler) {
    if (z.schritt === 'schreiben' && z.teilnehmer.includes(spieler) && !(spieler in z.eingaben)) {
      return { name: `schreiben-${z.index}`, timerMs: EINER_MEINUNG.schreibenMs };
    }
    return null;
  },

  /**
   * Lobby: Das Zusammenlegen dauert für alle gleich lang. Die Zeit läuft beim Host ab, danach
   * wird von selbst aufgelöst (DECISIONS.md „Einer Meinung in der Lobby“).
   */
  ablauf(z) {
    if (z.modus !== 'lobby' || z.schritt !== 'zusammenlegen') return null;
    return { name: `zusammenlegen-${z.index}`, timerMs: EINER_MEINUNG.zusammenlegenMs };
  },

  /** Lobby: Fremde Eingaben bleiben beim Host, bis alle geschrieben haben. */
  lokal(z, spieler) {
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      fragen: bisHier(z.fragen, z.index),
      eingaben: z.schritt === 'schreiben' ? nurEigene(z.eingaben, spieler) : z.eingaben,
    };
  },

  zufallsAktion(z, _kontext, zufall) {
    if (z.schritt === 'zusammenlegen') {
      if (zufall.zahl() < 0.4 && z.gruppen.length >= 2) {
        const von = zufall.ganz(z.gruppen.length);
        const nach = (von + 1 + zufall.ganz(z.gruppen.length - 1)) % z.gruppen.length;
        return { typ: 'zusammenlegen', von, nach };
      }
      if (zufall.zahl() < 0.1) return { typ: 'zuruecksetzen' };
      if (zufall.zahl() >= 0.2) return { typ: 'festlegen' };
      // Zeit um: In der Lobby meldet das der Host mit „weiter“.
      return z.modus === 'lobby'
        ? { typ: 'weiter' }
        : { typ: 'zeitAbgelaufen', spieler: z.teilnehmer[0] ?? '' };
    }
    const spieler = offeneSpieler(z.teilnehmer, z.eingaben)[0];
    if (z.schritt !== 'schreiben' || !spieler) return { typ: 'weiter' };
    const frage = aktuelle(z);
    const wurf = zufall.zahl();
    if (wurf < 0.1) return { typ: 'zeitAbgelaufen', spieler };
    const liste = frage?.synonyme[zufall.ganz(Math.min(3, frage.synonyme.length || 1))];
    const text = liste?.[zufall.ganz(liste.length)] ?? 'Quatsch';
    return { typ: 'schreiben', spieler, text: wurf < 0.25 ? `${text}x` : text };
  },
};
