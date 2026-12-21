/**
 * Exot (SPEC 6.5, DECISIONS.md „Exot: Ablauf und Sonderfälle“): Thema und Anfangsbuchstabe
 * erscheinen („Tier mit K“). Jeder schreibt geheim eine Antwort (20 s). Dann wird aufgedeckt:
 * Antworten aus der Liste zählen sofort, falscher Anfangsbuchstabe zählt nicht. Steht eine
 * Antwort nicht in der Liste, entscheidet die Runde („Zählt das?“, ohne Entscheidung zählt sie).
 * Gleiche Antworten werden zusammengefasst. Richtig und von niemand anderem genannt: +100.
 */
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { offeneSpieler } from '../../engine/minispiel';
import { EXOT } from '../../engine/scoring';
import { levenshtein, normalisiere, toleranz } from '../../content/antwort';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import { type Aufgabe, anfangsbuchstabe } from './inhalt';

/**
 * Eine zusammengefasste Antwort. `quelle`: aus der Liste, nicht in der Liste (die Runde
 * entscheidet) oder falscher Anfangsbuchstabe.
 */
export type Gruppe = {
  /** Was angezeigt wird: die Schreibweise der Liste oder die erste Eingabe. */
  anzeige: string;
  spieler: SpielerId[];
  quelle: 'liste' | 'neu' | 'buchstabe';
  /** null, solange die Runde noch nicht entschieden hat. */
  zaehlt: boolean | null;
};

export type ExotZustand = {
  teilnehmer: SpielerId[];
  /** Geheim: alle Aufgaben samt Antwortlisten. */
  aufgaben: Aufgabe[];
  index: number;
  schritt: 'schreiben' | 'pruefen' | 'aufdecken' | 'fertig';
  /** Geheim bis zum Aufdecken: Eingaben dieser Aufgabe (null = nichts geschrieben). */
  eingaben: Record<SpielerId, string | null>;
  gruppen: Gruppe[];
  /** Chips pro Aufgabe, für die Anzeige. */
  verlauf: ChipAenderung[];
};

export type ExotAktion =
  | { typ: 'schreiben'; spieler: SpielerId; text: string }
  /** „Zählt das?“ für die erste noch offene Antwort, die nicht in der Liste steht. */
  | { typ: 'urteil'; zaehlt: boolean };

/** Aufgaben pro Auftritt. */
export function aufgabenAnzahl(spielerzahl: number, modus: Modus): number {
  return modus === 'einHandy' && spielerzahl >= 6 ? EXOT.aufgabenViele : EXOT.aufgaben;
}

/** Normalisieren wie SPEC 17.6, dazu ein englisches „The“ am Anfang weglassen. */
function form(text: string): string {
  const n = normalisiere(text);
  return n.startsWith('the ') ? n.slice(4) : n;
}

/**
 * Welche Antwort der Liste ist gemeint? Erst genau (Antwort oder Alias), dann mit
 * Tippfehler-Toleranz die nächste. Null, wenn nichts passt.
 */
export function findeInListe(eingabe: string, aufgabe: Aufgabe): number | null {
  const getippt = form(eingabe);
  if (getippt === '') return null;
  const formen = aufgabe.antworten.map((a) => [a.antwort, ...a.aliase].map(form));
  const genau = formen.findIndex((f) => f.includes(getippt));
  if (genau >= 0) return genau;
  let bester: { index: number; abstand: number } | null = null;
  formen.forEach((liste, index) => {
    for (const ziel of liste) {
      const grenze = toleranz(ziel.length);
      const abstand = levenshtein(getippt, ziel, grenze);
      if (abstand <= grenze && (!bester || abstand < bester.abstand)) {
        bester = { index, abstand };
      }
    }
  });
  return (bester as { index: number } | null)?.index ?? null;
}

/** Beginnt die Eingabe mit dem Buchstaben der Aufgabe? */
export function passtBuchstabe(eingabe: string, buchstabe: string): boolean {
  return anfangsbuchstabe(form(eingabe)) === buchstabe;
}

/** Fasst die Eingaben zusammen (SPEC 6.5 Schritt 3–5). */
export function gruppiere(
  eingaben: Readonly<Record<SpielerId, string | null>>,
  reihenfolge: readonly SpielerId[],
  aufgabe: Aufgabe,
): Gruppe[] {
  const ausListe = new Map<number, Gruppe>();
  const neu: { form: string; gruppe: Gruppe }[] = [];
  const falsch: Gruppe[] = [];
  for (const id of reihenfolge) {
    const text = eingaben[id];
    if (text === null || text === undefined || form(text) === '') continue;
    const treffer = findeInListe(text, aufgabe);
    if (treffer !== null) {
      const vorhanden = ausListe.get(treffer);
      if (vorhanden) vorhanden.spieler.push(id);
      else {
        ausListe.set(treffer, {
          anzeige: aufgabe.antworten[treffer]?.antwort ?? text,
          spieler: [id],
          quelle: 'liste',
          zaehlt: true,
        });
      }
      continue;
    }
    if (!passtBuchstabe(text, aufgabe.buchstabe)) {
      falsch.push({ anzeige: text, spieler: [id], quelle: 'buchstabe', zaehlt: false });
      continue;
    }
    const f = form(text);
    const gleich = neu.find(
      (n) =>
        levenshtein(n.form, f, toleranz(Math.min(n.form.length, f.length))) <=
        toleranz(Math.min(n.form.length, f.length)),
    );
    if (gleich) gleich.gruppe.spieler.push(id);
    else
      neu.push({ form: f, gruppe: { anzeige: text, spieler: [id], quelle: 'neu', zaehlt: null } });
  }
  return [...ausListe.values(), ...neu.map((n) => n.gruppe), ...falsch];
}

/** Chips: richtig und nur von einem Spieler genannt (SPEC 6.5 Wertung). */
export function chipsFuer(gruppen: readonly Gruppe[]): ChipAenderung {
  const chips: Record<SpielerId, number> = {};
  for (const g of gruppen) {
    const [einziger] = g.spieler;
    if (g.zaehlt === true && g.spieler.length === 1 && einziger) chips[einziger] = EXOT.einzigartig;
  }
  return chips;
}

function aktuelle(z: ExotZustand): Aufgabe | null {
  return z.aufgaben[z.index] ?? null;
}

/** Erste Gruppe, über die die Runde noch entscheiden muss. */
function offenePruefung(z: ExotZustand): Gruppe | null {
  return z.gruppen.find((g) => g.zaehlt === null) ?? null;
}

/** Aufdecken oder erst prüfen; beim Aufdecken gibt es die Chips. */
function weiterNachEingabe(z: ExotZustand): Schrittergebnis<ExotZustand> {
  if (offenePruefung(z)) return { zustand: { ...z, schritt: 'pruefen' } };
  const chips = chipsFuer(z.gruppen);
  return {
    zustand: { ...z, schritt: 'aufdecken', verlauf: [...z.verlauf, chips] },
    chips,
  };
}

/** Alle haben geschrieben: zusammenfassen. */
function auswerten(z: ExotZustand): Schrittergebnis<ExotZustand> {
  const aufgabe = aktuelle(z);
  const gruppen = aufgabe ? gruppiere(z.eingaben, z.teilnehmer, aufgabe) : [];
  return weiterNachEingabe({ ...z, gruppen });
}

function entscheide(z: ExotZustand, zaehlt: boolean): Schrittergebnis<ExotZustand> {
  let erledigt = false;
  const gruppen = z.gruppen.map((g) => {
    if (erledigt || g.zaehlt !== null) return g;
    erledigt = true;
    return { ...g, zaehlt };
  });
  return weiterNachEingabe({ ...z, gruppen });
}

/** Für alle sichtbar. Die Antwortliste und fremde Eingaben bleiben bis zum Aufdecken geheim. */
export function ansicht(z: ExotZustand) {
  const aufgabe = aktuelle(z);
  const pruefung = z.schritt === 'pruefen' ? offenePruefung(z) : null;
  return {
    schritt: z.schritt,
    nummer: z.index + 1,
    anzahl: z.aufgaben.length,
    thema: aufgabe?.thema ?? null,
    buchstabe: aufgabe?.buchstabe ?? null,
    geschrieben: Object.keys(z.eingaben),
    // Erst nach dem Schreiben: die zusammengefassten Antworten.
    antwortGruppen: z.schritt === 'schreiben' ? [] : z.gruppen,
    pruefung,
    // In der Auflösung ein paar Beispiele, die niemand genannt hat.
    beispiele:
      z.schritt === 'aufdecken' && aufgabe
        ? aufgabe.antworten
            .map((a) => a.antwort)
            .filter((a) => !z.gruppen.some((g) => g.anzeige === a))
            .slice(-6)
        : [],
    verlauf: z.verlauf,
  };
}

function naechsteAufgabe(z: ExotZustand): ExotZustand {
  if (z.index + 1 >= z.aufgaben.length) return { ...z, schritt: 'fertig' };
  return { ...z, index: z.index + 1, schritt: 'schreiben', eingaben: {}, gruppen: [] };
}

export const exot: Minispiel<ExotZustand, ExotAktion, Aufgabe> = {
  id: 'exot',
  saeule: 'wissen',
  minSpieler: 3,
  langsam: true,
  einstieg: false,
  geheimeSchluessel: ['aufgaben', 'eingaben'],

  inhaltsbedarf: aufgabenAnzahl,

  start(kontext, inhalte) {
    const z: ExotZustand = {
      teilnehmer: kontext.spieler.map((s) => s.id),
      aufgaben: [...inhalte],
      index: 0,
      schritt: 'schreiben',
      eingaben: {},
      gruppen: [],
      verlauf: [],
    };
    return z.aufgaben.length > 0 ? z : { ...z, schritt: 'fertig' };
  },

  schritt(z): Schritt {
    if (z.schritt === 'schreiben') {
      return {
        name: `schreiben-${z.index}`,
        offen: offeneSpieler(z.teilnehmer, z.eingaben),
        geheim: true,
        timerMs: EXOT.schreibenMs,
      };
    }
    if (z.schritt === 'pruefen') {
      // Die ganze Runde entscheidet gemeinsam.
      const nr = z.gruppen.findIndex((g) => g.zaehlt === null);
      return {
        name: `pruefen-${z.index}-${nr}`,
        offen: [],
        geheim: false,
        timerMs: EXOT.pruefenMs,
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
        const text = aktion.text.trim().slice(0, 40);
        if (form(text) === '') return fehler('leer');
        const neu = { ...z, eingaben: { ...z.eingaben, [aktion.spieler]: text } };
        return erfolg(
          offeneSpieler(neu.teilnehmer, neu.eingaben).length === 0
            ? auswerten(neu)
            : { zustand: neu },
        );
      }
      case 'urteil':
        if (z.schritt !== 'pruefen') return fehler('falscher-schritt');
        return erfolg(entscheide(z, aktion.zaehlt));
      case 'zeitAbgelaufen': {
        // Prüfung ohne Entscheidung: zählt wie Gleichstand als richtig (SPEC 6.5 Schritt 4).
        if (z.schritt === 'pruefen') return erfolg(entscheide(z, true));
        if (z.schritt !== 'schreiben') return fehler('falscher-schritt');
        if (!z.teilnehmer.includes(aktion.spieler) || aktion.spieler in z.eingaben) {
          return fehler('nicht-offen');
        }
        const neu = { ...z, eingaben: { ...z.eingaben, [aktion.spieler]: null } };
        return erfolg(
          offeneSpieler(neu.teilnehmer, neu.eingaben).length === 0
            ? auswerten(neu)
            : { zustand: neu },
        );
      }
      case 'weiter':
        if (z.schritt !== 'aufdecken') return fehler('falscher-schritt');
        return erfolg({ zustand: naechsteAufgabe(z) });
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const eingaben = { ...z.eingaben };
    delete eingaben[spieler];
    const neu: ExotZustand = { ...z, teilnehmer, eingaben };
    if (z.schritt === 'schreiben') {
      return offeneSpieler(teilnehmer, eingaben).length === 0 ? auswerten(neu) : { zustand: neu };
    }
    if (z.schritt === 'pruefen') {
      // Seine Antworten fallen weg; Gruppen ohne Spieler verschwinden.
      const gruppen = z.gruppen
        .map((g) => ({ ...g, spieler: g.spieler.filter((id) => id !== spieler) }))
        .filter((g) => g.spieler.length > 0);
      return weiterNachEingabe({ ...neu, gruppen });
    }
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    // Einzigartige Treffer über alle Aufgaben.
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const chips of z.verlauf) {
      for (const id of Object.keys(chips)) {
        werte[id] = { richtigWissen: (werte[id]?.richtigWissen ?? 0) + 1 };
      }
    }
    return werte;
  },

  oeffentlich: ansicht,

  privat(z, spieler) {
    return z.schritt === 'schreiben' && spieler in z.eingaben ? { meine: z.eingaben[spieler] } : {};
  },

  zufallsAktion(z, _kontext, zufall) {
    if (z.schritt === 'pruefen') {
      return zufall.zahl() < 0.2
        ? { typ: 'zeitAbgelaufen', spieler: z.teilnehmer[0] ?? '' }
        : { typ: 'urteil', zaehlt: zufall.zahl() < 0.5 };
    }
    const offen = offeneSpieler(z.teilnehmer, z.eingaben);
    const spieler = offen[0];
    if (z.schritt !== 'schreiben' || !spieler) return { typ: 'weiter' };
    const aufgabe = aktuelle(z);
    const wurf = zufall.zahl();
    if (wurf < 0.1) return { typ: 'zeitAbgelaufen', spieler };
    if (!aufgabe || wurf < 0.2) return { typ: 'schreiben', spieler, text: 'Quatsch' };
    if (wurf < 0.3) return { typ: 'schreiben', spieler, text: `${aufgabe.buchstabe}uxtabel` };
    const ziel = aufgabe.antworten[zufall.ganz(Math.min(5, aufgabe.antworten.length))];
    return { typ: 'schreiben', spieler, text: ziel?.antwort ?? 'Quatsch' };
  },
};
