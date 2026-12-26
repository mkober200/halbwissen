/**
 * Exot (SPEC 6.5, DECISIONS.md „Exot: Ablauf und Sonderfälle“): Thema und Anfangsbuchstabe
 * erscheinen („Tier mit K“). Jeder schreibt geheim eine Antwort (20 s). Dann wird aufgedeckt:
 * Antworten aus der Liste zählen sofort, falscher Anfangsbuchstabe zählt nicht. Steht eine
 * Antwort nicht in der Liste, entscheidet die Runde („Zählt das?“, ohne Entscheidung zählt sie nicht).
 * Gleiche Antworten werden zusammengefasst. Richtig und von niemand anderem genannt: +100.
 *
 * Lobby (DECISIONS.md „Exot in der Lobby“): Alle schreiben gleichzeitig am eigenen Handy. Bei
 * „Zählt das?“ stimmen die anderen ab (Mehrheit, Gleichstand zählt, ohne Stimme nicht, wer sie geschrieben hat,
 * stimmt nicht mit). Die Antwortlisten bleiben beim Host.
 */
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { bisHier, durchgangAus, ichZuerst, nurEigene, offeneSpieler } from '../../engine/minispiel';
import type { Posten } from '../../engine/posten';
import { EXOT } from '../../engine/scoring';
import {
  autoGrenze,
  gleicherAnfang,
  levenshtein,
  normalisiere,
  toleranz,
} from '../../content/antwort';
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
  modus: Modus;
  teilnehmer: SpielerId[];
  /** Geheim: alle Aufgaben samt Antwortlisten. */
  aufgaben: Aufgabe[];
  index: number;
  schritt: 'schreiben' | 'pruefen' | 'aufdecken' | 'fertig';
  /** Geheim bis zum Aufdecken: Eingaben dieser Aufgabe (null = nichts geschrieben). */
  eingaben: Record<SpielerId, string | null>;
  gruppen: Gruppe[];
  /**
   * Lobby, „Zählt das?“: Stimmen zur Antwort, über die gerade entschieden wird (null = Zeit
   * abgelaufen, enthält sich). Geheim, bis alle abgestimmt haben.
   */
  stimmen: Record<SpielerId, boolean | null>;
  /** Chips pro Aufgabe, für die Anzeige. */
  verlauf: ChipAenderung[];
};

export type ExotAktion =
  | { typ: 'schreiben'; spieler: SpielerId; text: string }
  /** „Zählt das?“ für die erste noch offene Antwort, die nicht in der Liste steht. */
  | { typ: 'urteil'; zaehlt: boolean }
  /** Lobby: die eigene Stimme bei „Zählt das?“. */
  | { typ: 'stimme'; spieler: SpielerId; zaehlt: boolean };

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
  // Tippfehler und ein Buchstabe mehr korrigiert die App selbst; liegen zwei Antworten gleich
  // nah, zählt keine (dann entscheidet die Runde wie bei neuen Antworten).
  let bester: { index: number; abstand: number } | null = null;
  let gleichauf = false;
  formen.forEach((liste, index) => {
    for (const ziel of liste) {
      // Mit anderem Anfangsbuchstaben wird nichts verbessert: „Zugspitze“ wurde sonst bei
      // „Berg mit A“ zu „Alpspitze“ (Meldung des Nutzers 23.12.2026).
      if (!gleicherAnfang(getippt, ziel)) continue;
      const grenze = autoGrenze(getippt, ziel);
      const abstand = levenshtein(getippt, ziel, grenze);
      if (abstand > grenze) continue;
      if (!bester || abstand < bester.abstand) {
        bester = { index, abstand };
        gleichauf = false;
      } else if (abstand === bester.abstand && index !== bester.index) {
        gleichauf = true;
      }
    }
  });
  if (gleichauf) return null;
  return (bester as { index: number } | null)?.index ?? null;
}

/**
 * Beginnt die Eingabe mit dem Buchstaben der Aufgabe? Der Artikel am Anfang zählt dabei nicht
 * („Der Hund“ passt nicht zu „Tier mit D“). Ausnahme `mitArtikel`: Stehen in der Liste selbst
 * Antworten, die nur samt Artikel passen („Film mit D“: „Der Pate“), gilt das auch für neue
 * Antworten („Der Medicus“); dann stimmt die Runde wie bei jeder neuen Antwort ab.
 */
export function passtBuchstabe(eingabe: string, buchstabe: string, mitArtikel = false): boolean {
  if (anfangsbuchstabe(form(eingabe)) === buchstabe) return true;
  return mitArtikel && anfangsbuchstabe(eingabe) === buchstabe;
}

/** Hat die Liste Antworten, die nur mit ihrem Artikel zum Buchstaben passen („Der Pate“ bei D)? */
export function artikelZaehlt(aufgabe: Aufgabe): boolean {
  return aufgabe.antworten.some((a) => anfangsbuchstabe(form(a.antwort)) !== aufgabe.buchstabe);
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
  const mitArtikel = artikelZaehlt(aufgabe);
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
    if (!passtBuchstabe(text, aufgabe.buchstabe, mitArtikel)) {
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

/**
 * Chips pro Antwort bei so vielen Aufgaben: Bei nur 2 Aufgaben zählt jede anderthalbfach
 * (DECISIONS.md „Chip-Balance: gute Runde etwa 150“).
 */
export function exotWerte(aufgaben: number): { einzigartig: number; doppelt: number } {
  return aufgaben <= EXOT.aufgabenViele
    ? { einzigartig: EXOT.einzigartigBeiZwei, doppelt: EXOT.doppeltBeiZwei }
    : { einzigartig: EXOT.einzigartig, doppelt: EXOT.doppelt };
}

/** Ob ein Betrag einer Aufgabe für eine einzigartige Antwort steht (sonst: richtig, aber doppelt). */
export function istEinzigartig(betrag: number): boolean {
  return betrag >= EXOT.einzigartig;
}

/**
 * Chips: richtig und nur von einem Spieler genannt +70, richtig, aber auch von anderen genannt
 * +20 (bei 2 Aufgaben +100 / +30).
 */
export function chipsFuer(
  gruppen: readonly Gruppe[],
  aufgaben: number = EXOT.aufgaben,
): ChipAenderung {
  const werte = exotWerte(aufgaben);
  const chips: Record<SpielerId, number> = {};
  for (const g of gruppen) {
    if (g.zaehlt !== true) continue;
    const betrag = g.spieler.length === 1 ? werte.einzigartig : werte.doppelt;
    for (const id of g.spieler) chips[id] = betrag;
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

/** Lobby, „Zählt das?“: Wer noch abstimmen muss (alle außer denen, die es geschrieben haben). */
function stimmtNoch(z: ExotZustand): SpielerId[] {
  const p = z.modus === 'lobby' && z.schritt === 'pruefen' ? offenePruefung(z) : null;
  if (!p) return [];
  return z.teilnehmer.filter((id) => !p.spieler.includes(id) && !(id in z.stimmen));
}

/** Aufdecken oder erst prüfen; beim Aufdecken gibt es die Chips. */
function weiterNachEingabe(roh: ExotZustand): Schrittergebnis<ExotZustand> {
  let z: ExotZustand = { ...roh, stimmen: {} };
  while (offenePruefung(z)) {
    z = { ...z, schritt: 'pruefen' };
    // Lobby: Kann niemand abstimmen (alle haben dasselbe geschrieben), zählt die Antwort.
    if (z.modus !== 'lobby' || stimmtNoch(z).length > 0) return { zustand: z };
    z = { ...z, gruppen: mitUrteil(z.gruppen, true) };
  }
  const chips = chipsFuer(z.gruppen, z.aufgaben.length);
  return {
    zustand: { ...z, schritt: 'aufdecken', verlauf: [...z.verlauf, chips] },
    chips,
  };
}

/** Die erste noch offene Antwort bekommt ihr Urteil. */
function mitUrteil(gruppen: readonly Gruppe[], zaehlt: boolean): Gruppe[] {
  let erledigt = false;
  return gruppen.map((g) => {
    if (erledigt || g.zaehlt !== null) return g;
    erledigt = true;
    return { ...g, zaehlt };
  });
}

/** Alle haben geschrieben: zusammenfassen. */
function auswerten(z: ExotZustand): Schrittergebnis<ExotZustand> {
  const aufgabe = aktuelle(z);
  const gruppen = aufgabe ? gruppiere(z.eingaben, z.teilnehmer, aufgabe) : [];
  return weiterNachEingabe({ ...z, gruppen });
}

function entscheide(z: ExotZustand, zaehlt: boolean): Schrittergebnis<ExotZustand> {
  return weiterNachEingabe({ ...z, gruppen: mitUrteil(z.gruppen, zaehlt) });
}

/** Lobby: Haben alle abgestimmt, entscheidet die Mehrheit; Gleichstand zählt als richtig, keine Stimme nicht. */
function nachStimme(z: ExotZustand): Schrittergebnis<ExotZustand> {
  if (stimmtNoch(z).length > 0) return { zustand: z };
  const stimmen = Object.values(z.stimmen);
  const ja = stimmen.filter((s) => s === true).length;
  const nein = stimmen.filter((s) => s === false).length;
  // Hat niemand abgestimmt (alle haben sich enthalten), zählt sie nicht (Lars 24.12.2026).
  return entscheide(z, ja + nein > 0 && ja >= nein);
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
    // Wer gerade etwas eingeben muss: beim Schreiben alle, die noch nicht fertig sind, in der
    // Lobby bei „Zählt das?“ alle, die noch abstimmen.
    offen: z.schritt === 'schreiben' ? offeneSpieler(z.teilnehmer, z.eingaben) : stimmtNoch(z),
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
  return { ...z, index: z.index + 1, schritt: 'schreiben', eingaben: {}, gruppen: [], stimmen: {} };
}

export const exot: Minispiel<ExotZustand, ExotAktion, Aufgabe> = {
  id: 'exot',
  saeule: 'wissen',
  // Zu dritt wenig Sinn (DECISIONS.md „Exot und Einer Meinung erst ab 4 Spielern“).
  minSpieler: 4,
  // Joker „Ergebnis klauen“ (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“).
  langsam: true,
  amStueck: true,
  einstieg: false,
  geheimeSchluessel: ['aufgaben', 'eingaben', 'stimmen'],

  // Posten: „Antwort, die sonst niemand hatte“ oder „Richtig, aber nicht allein“.
  posten(z) {
    if (z.schritt !== 'aufdecken') return null;
    // Am Betrag erkennbar (einzigartig 70/100, doppelt 20/30); in der Lobby fehlen die Aufgaben.
    const chips = z.verlauf[z.verlauf.length - 1] ?? {};
    const ergebnis: Record<SpielerId, Posten[]> = {};
    for (const [id, betrag] of Object.entries(chips)) {
      if (!betrag) continue;
      ergebnis[id] = [{ art: istEinzigartig(betrag) ? 'einzigartig' : 'richtigDoppelt', betrag }];
    }
    return ergebnis;
  },

  inhaltsbedarf: aufgabenAnzahl,

  start(kontext, inhalte) {
    const z: ExotZustand = {
      modus: kontext.modus,
      teilnehmer: kontext.spieler.map((s) => s.id),
      aufgaben: [...inhalte],
      index: 0,
      schritt: 'schreiben',
      eingaben: {},
      gruppen: [],
      stimmen: {},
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
      // Am einen Handy entscheidet die ganze Runde gemeinsam, in der Lobby stimmt jeder ab.
      const nr = z.gruppen.findIndex((g) => g.zaehlt === null);
      return {
        name: `pruefen-${z.index}-${nr}`,
        offen: stimmtNoch(z),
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
        // In der Lobby entscheidet die Abstimmung, nicht ein einzelnes Handy.
        if (z.schritt !== 'pruefen' || z.modus === 'lobby') return fehler('falscher-schritt');
        return erfolg(entscheide(z, aktion.zaehlt));
      case 'stimme':
        if (z.modus !== 'lobby' || z.schritt !== 'pruefen') return fehler('falscher-schritt');
        if (!stimmtNoch(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (typeof aktion.zaehlt !== 'boolean') return fehler('stimme-ungueltig');
        return erfolg(
          nachStimme({ ...z, stimmen: { ...z.stimmen, [aktion.spieler]: aktion.zaehlt } }),
        );
      case 'zeitAbgelaufen': {
        if (z.modus === 'lobby' && z.schritt === 'pruefen') {
          // Wer nicht rechtzeitig abstimmt, enthält sich.
          if (!stimmtNoch(z).includes(aktion.spieler)) return fehler('nicht-offen');
          return erfolg(nachStimme({ ...z, stimmen: { ...z.stimmen, [aktion.spieler]: null } }));
        }
        // Prüfung ohne Entscheidung zählt nicht (Lars 24.12.2026, DECISIONS „Entscheidungen nach
        // dem Lobby-Test“; vorher wie Gleichstand als richtig).
        if (z.schritt === 'pruefen') return erfolg(entscheide(z, false));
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
    const stimmen = { ...z.stimmen };
    delete stimmen[spieler];
    const neu: ExotZustand = { ...z, teilnehmer, eingaben, stimmen };
    if (z.schritt === 'schreiben') {
      return offeneSpieler(teilnehmer, eingaben).length === 0 ? auswerten(neu) : { zustand: neu };
    }
    if (z.schritt === 'pruefen') {
      // Seine Antworten fallen weg; Gruppen ohne Spieler verschwinden.
      const vorher = offenePruefung(z);
      const gruppen = z.gruppen
        .map((g) => ({ ...g, spieler: g.spieler.filter((id) => id !== spieler) }))
        .filter((g) => g.spieler.length > 0);
      const mit: ExotZustand = { ...neu, gruppen };
      const jetzt = offenePruefung(mit);
      // Lobby: Geht es weiter um dieselbe Antwort, bleiben die Stimmen der anderen stehen.
      if (z.modus === 'lobby' && vorher && jetzt && jetzt.anzeige === vorher.anzeige) {
        return nachStimme(mit);
      }
      return weiterNachEingabe(mit);
    }
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('aufgaben', z.index, z.aufgaben.length),

  statistik(z) {
    // Einzigartige Treffer über alle Aufgaben (doppelte zählen nicht für „Lexikon“).
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const chips of z.verlauf) {
      for (const [id, betrag] of Object.entries(chips)) {
        if (!istEinzigartig(betrag)) continue;
        werte[id] = { richtigWissen: (werte[id]?.richtigWissen ?? 0) + 1 };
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
      return { name: `schreiben-${z.index}`, timerMs: EXOT.schreibenMs };
    }
    if (stimmtNoch(z).includes(spieler)) {
      const nr = z.gruppen.findIndex((g) => g.zaehlt === null);
      return { name: `pruefen-${z.index}-${nr}`, timerMs: EXOT.pruefenMs };
    }
    return null;
  },

  /**
   * Lobby: Die Antwortlisten bleiben beim Host. Die Handys bekommen Thema und Buchstabe, die
   * eigene Eingabe und die eigene Stimme; beim Aufdecken dazu die Beispiele, die niemand hatte.
   */
  lokal(z, spieler) {
    const aufgabe = aktuelle(z);
    const beispiele = ansicht(z).beispiele.map((antwort) => ({ antwort, aliase: [] }));
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      aufgaben: bisHier(
        z.aufgaben.map((a) => ({ ...a, antworten: [] })),
        z.index,
        aufgabe ? { ...aufgabe, antworten: beispiele } : undefined,
      ),
      eingaben: nurEigene(z.eingaben, spieler),
      stimmen: nurEigene(z.stimmen, spieler),
    };
  },

  zufallsAktion(z, _kontext, zufall) {
    if (z.modus === 'lobby' && z.schritt === 'pruefen') {
      const spieler = stimmtNoch(z)[0];
      if (!spieler) return { typ: 'weiter' };
      return zufall.zahl() < 0.2
        ? { typ: 'zeitAbgelaufen', spieler }
        : { typ: 'stimme', spieler, zaehlt: zufall.zahl() < 0.5 };
    }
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
    if (aufgabe.antworten.length === 0) {
      // Probe-Lobby: Das Handy kennt die Liste nicht und rät etwas mit dem Buchstaben.
      const ende = ['ella', 'olino', 'ander', 'imbo'][zufall.ganz(4)] ?? 'ella';
      return { typ: 'schreiben', spieler, text: `${aufgabe.buchstabe}${ende}` };
    }
    const ziel = aufgabe.antworten[zufall.ganz(Math.min(5, aufgabe.antworten.length))];
    return { typ: 'schreiben', spieler, text: ziel?.antwort ?? 'Quatsch' };
  },
};
