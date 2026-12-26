/**
 * Glaubst du mir? (DECISIONS.md, ersetzt SPEC 6.10): Der Sprecher sieht geheim, ob eine
 * Behauptung stimmt, und liest sie immer als „Es stimmt, dass …“ vor (Lars 24.12.2026, DECISIONS.md
 * „Glaubst du mir?: immer ‚Es stimmt, dass …‘“). Ist sie Unsinn, lügt er also. Alle anderen
 * wetten „Glaub ich“ oder „Glaub ich nicht“ mit 0–300 Chips. Richtige Wetten zahlen doppelt,
 * falsche kosten den Einsatz. Der Sprecher bekommt +100 pro reingelegtem Spieler, höchstens 500.
 * Jeder ist einmal Sprecher, am einen Handy höchstens 4 pro Auftritt (Lars 25.12.2026). Wahre und falsche Behauptungen kommen gleich oft (`waehleBehauptungen`).
 */
import {
  bisHier,
  ichZuerst,
  type Minispiel,
  nurEigene,
  type Schritt,
  type Schrittergebnis,
  durchgangAus,
  serieVon,
} from '../../engine/minispiel';
import {
  BONUS,
  GLAUBST_DU_MIR_MAX,
  pruefeEinsatz,
  WETT_MAX,
  werteWetten,
} from '../../engine/scoring';
import {
  fuegePostenZusammen,
  gedeckelterPosten,
  type PostenListe,
  wettPosten,
} from '../../engine/posten';
import { addiere, zufallsEinsatz } from '../../engine/siegerwette';
import { TIMER_MS } from '../../engine/timer';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Zufall } from '../../engine/zufall';
import type { Behauptung } from './inhalt';

/** Eine Wette auf den Sprecher. null = keine Eingabe (SPEC 4.7). */
export type Glaube = { glaube: boolean; einsatz: number };

export type GlaubstDuMirErgebnis = {
  sprecher: SpielerId;
  behauptung: Behauptung;
  /**
   * Was der Sprecher gesagt hat: true = „Stimmt“. null = er hat nichts gewählt, der Durchgang fällt
   * weg (DECISIONS.md „Entscheidungen nach dem Lobby-Test“).
   */
  aussage: boolean | null;
  wetten: Record<SpielerId, Glaube | null>;
  /** Wer falsch lag und dem Sprecher +50 bringt. */
  reingelegt: SpielerId[];
  chips: ChipAenderung;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
};

export type GlaubstDuMirZustand = {
  teilnehmer: SpielerId[];
  /** Je Sprecher eine Behauptung, in dieser Reihenfolge. */
  runden: { sprecher: SpielerId; behauptung: Behauptung }[];
  index: number;
  schritt: 'sprechen' | 'wetten' | 'aufloesung' | 'fertig';
  /** Was der Sprecher sagt, sobald er sich entschieden hat. */
  aussage: boolean | null;
  wetten: Record<SpielerId, Glaube | null>;
  ergebnisse: GlaubstDuMirErgebnis[];
};

export type GlaubstDuMirAktion =
  /**
   * Der Sprecher hat seinen Satz vorgelesen. Er sagt immer „Es stimmt, dass …“, darum ist nur
   * `stimmt: true` erlaubt (ältere Stände kannten auch „Es stimmt nicht“).
   */
  | { typ: 'aussage'; spieler: SpielerId; stimmt: boolean }
  | { typ: 'wette'; spieler: SpielerId; glaube: boolean; einsatz: number };

/** Lobby: So viel Zeit hat der Sprecher zusätzlich, um seinen Satz vorzulesen. */
export const VORLESEN_MS = 20_000;

/**
 * Am einen Handy höchstens so viele Sprecher pro Auftritt; in der Lobby ist jeder einmal Sprecher
 * (Lars 25.12.2026, wie bei Erfundene Wahrheit; vorher 3 und in der Lobby 2).
 */
export const SPRECHER_EIN_HANDY = 4;
/**
 * Je Sprecher werden so viele Behauptungen gezogen, damit sich eine wahre oder eine falsche
 * finden lässt (bei „Schwer“ sind etwa drei von vier wahr). Gespielt wird je Sprecher nur eine;
 * nur sie gilt als gesehen (`gezeigt`).
 */
export const KANDIDATEN_JE_SPRECHER = 4;

/**
 * Wählt je Sprecher eine Behauptung: Per Münzwurf soll sie wahr oder falsch sein, damit beides
 * gleich oft vorkommt, egal wie der Vorrat gemischt ist. Seit der Sprecher immer „Es stimmt“
 * sagt, hinge sonst jede Wette am Anteil wahrer Behauptungen. Gibt es keine passende, kommt die
 * nächste. Die Reihenfolge der Kandidaten bleibt, so kommen eigene Fragen zuerst dran.
 */
export function waehleBehauptungen(
  kandidaten: readonly Behauptung[],
  anzahl: number,
  zufall: Zufall,
): Behauptung[] {
  const rest = [...kandidaten];
  const auswahl: Behauptung[] = [];
  while (auswahl.length < anzahl && rest.length > 0) {
    const wahr = zufall.zahl() < 0.5;
    const i = Math.max(
      0,
      rest.findIndex((b) => b.wahr === wahr),
    );
    auswahl.push(...rest.splice(i, 1));
  }
  return auswahl;
}

/** So viele Sprecher hat ein Auftritt: in der Lobby jeder, am einen Handy höchstens 4. */
export const sprecherAnzahl = (spielerzahl: number, modus: Modus): number =>
  modus === 'lobby' ? spielerzahl : Math.min(SPRECHER_EIN_HANDY, spielerzahl);

/**
 * Sprecher reihum aus einer gemischten Reihe: So ist jeder einmal dran, bevor jemand ein zweites
 * Mal spricht (auch am Stück über mehrere Runden). Nie zweimal direkt hintereinander.
 */
function verteileSprecher(
  teilnehmer: readonly SpielerId[],
  anzahl: number,
  zufall: Zufall,
): SpielerId[] {
  const reihe = zufall.mischen([...teilnehmer]);
  return Array.from({ length: anzahl }, (_, i) => reihe[i % Math.max(1, reihe.length)] ?? '');
}

function runde(z: GlaubstDuMirZustand) {
  return z.runden[z.index];
}

function wettende(z: GlaubstDuMirZustand): SpielerId[] {
  const sprecher = runde(z)?.sprecher;
  return z.teilnehmer.filter((id) => id !== sprecher);
}

function offen(z: GlaubstDuMirZustand): SpielerId[] {
  const r = runde(z);
  if (!r) return [];
  if (z.schritt === 'sprechen') return [r.sprecher];
  if (z.schritt === 'wetten') return wettende(z).filter((id) => !(id in z.wetten));
  return [];
}

/** Ab der Runde `ab` die nächste, deren Sprecher noch dabei ist. */
function naechste(z: GlaubstDuMirZustand, ab: number): GlaubstDuMirZustand {
  let index = ab;
  while (index < z.runden.length && !z.teilnehmer.includes(z.runden[index]!.sprecher)) index += 1;
  const basis = { ...z, index, aussage: null, wetten: {} };
  return index >= z.runden.length
    ? { ...basis, schritt: 'fertig' }
    : { ...basis, schritt: 'sprechen' };
}

function aufloesen(z: GlaubstDuMirZustand): Schrittergebnis<GlaubstDuMirZustand> {
  const r = runde(z);
  if (!r || z.aussage === null) return { zustand: naechste(z, z.index + 1) };
  // Wer dem Sprecher glaubt, liegt richtig, wenn er die Wahrheit gesagt hat.
  const ehrlich = z.aussage === r.behauptung.wahr;
  const reingelegt: SpielerId[] = [];
  const eintraege = [];
  for (const [id, wette] of Object.entries(z.wetten)) {
    if (!wette) continue;
    const richtig = wette.glaube === ehrlich;
    if (!richtig) reingelegt.push(id);
    eintraege.push({ spieler: id, einsatz: wette.einsatz, richtig });
  }
  // Doppelt oder nichts (DECISIONS.md), dazu +100 für den Sprecher pro reingelegtem Spieler, höchstens 500.
  const sprecherBonus =
    reingelegt.length > 0
      ? {
          [r.sprecher]: Math.min(
            GLAUBST_DU_MIR_MAX,
            reingelegt.length * BONUS.sprecherProReingelegtem,
          ),
        }
      : {};
  const chips = addiere(werteWetten(eintraege), sprecherBonus);
  const ergebnis: GlaubstDuMirErgebnis = {
    sprecher: r.sprecher,
    behauptung: r.behauptung,
    aussage: z.aussage,
    wetten: z.wetten,
    reingelegt,
    chips,
    posten: fuegePostenZusammen(
      wettPosten(eintraege),
      reingelegt.length > 0
        ? {
            [r.sprecher]: gedeckelterPosten(
              {
                art: 'reingelegt',
                betrag: reingelegt.length * BONUS.sprecherProReingelegtem,
                anzahl: reingelegt.length,
              },
              GLAUBST_DU_MIR_MAX,
            ),
          }
        : {},
    ),
  };
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnisse: [...z.ergebnisse, ergebnis] },
    chips,
  };
}

/** Der Sprecher hat nichts gewählt: „Ben hat nichts gesagt“, ohne Wetten und ohne Chips. */
function stumm(z: GlaubstDuMirZustand): Schrittergebnis<GlaubstDuMirZustand> {
  const r = runde(z);
  if (!r) return { zustand: naechste(z, z.index + 1) };
  const ergebnis: GlaubstDuMirErgebnis = {
    sprecher: r.sprecher,
    behauptung: r.behauptung,
    aussage: null,
    wetten: {},
    reingelegt: [],
    chips: {},
    posten: {},
  };
  return {
    zustand: {
      ...z,
      schritt: 'aufloesung',
      aussage: null,
      wetten: {},
      ergebnisse: [...z.ergebnisse, ergebnis],
    },
  };
}

function nachWette(z: GlaubstDuMirZustand): Schrittergebnis<GlaubstDuMirZustand> {
  return offen(z).length > 0 ? { zustand: z } : aufloesen(z);
}

export const glaubstDuMir: Minispiel<GlaubstDuMirZustand, GlaubstDuMirAktion, Behauptung> = {
  id: 'glaubstDuMir',
  saeule: 'bluff',
  minSpieler: 3,
  langsam: false,
  amStueck: true,
  einstieg: false,
  wette: true,
  geheimeSchluessel: ['runden', 'wahr', 'erklaerung'],

  posten(z) {
    if (z.schritt !== 'aufloesung') return null;
    return z.ergebnisse[z.ergebnisse.length - 1]?.posten ?? null;
  },

  inhaltsbedarf: (spielerzahl, modus) =>
    sprecherAnzahl(spielerzahl, modus) * KANDIDATEN_JE_SPRECHER,

  gezeigt: (z) => z.runden.map((r) => r.behauptung.id),

  start(kontext, inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const sprecher = verteileSprecher(
      teilnehmer,
      sprecherAnzahl(teilnehmer.length, kontext.modus) * serieVon(kontext),
      zufall,
    );
    const behauptungen = waehleBehauptungen(inhalte, sprecher.length, zufall);
    const runden = sprecher
      .slice(0, behauptungen.length)
      .map((id, i) => ({ sprecher: id, behauptung: behauptungen[i]! }));
    return naechste(
      {
        teilnehmer,
        runden,
        index: 0,
        schritt: 'sprechen',
        aussage: null,
        wetten: {},
        ergebnisse: [],
      },
      0,
    );
  },

  schritt(z): Schritt {
    if (z.schritt === 'sprechen') {
      return { name: 'sprechen', offen: offen(z), geheim: true, timerMs: TIMER_MS.sprecher };
    }
    if (z.schritt === 'wetten') {
      // Im Ein-Handy-Modus zeigen alle zuerst gleichzeitig den Daumen, dann tippt jeder offen.
      return { name: 'wetten', offen: offen(z), geheim: false, timerMs: TIMER_MS.wetten };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext) {
    switch (aktion.typ) {
      case 'aussage': {
        if (z.schritt !== 'sprechen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (aktion.stimmt !== true) return fehler('nur-es-stimmt');
        return erfolg({ zustand: { ...z, schritt: 'wetten', aussage: true } });
      }
      case 'wette': {
        if (z.schritt !== 'wetten') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        const grund = pruefeEinsatz(aktion.einsatz, kontext.chips[aktion.spieler] ?? 0);
        if (grund) return fehler(grund);
        const wette: Glaube = { glaube: aktion.glaube, einsatz: aktion.einsatz };
        return erfolg(nachWette({ ...z, wetten: { ...z.wetten, [aktion.spieler]: wette } }));
      }
      case 'zeitAbgelaufen': {
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        // Ohne Entscheidung fällt der Durchgang weg: Niemand hat schon gesetzt, der Sprecher bekommt
        // nichts (Lars 24.12.2026, DECISIONS.md „Entscheidungen nach dem Lobby-Test“).
        if (z.schritt === 'sprechen') return erfolg(stumm(z));
        return erfolg(nachWette({ ...z, wetten: { ...z.wetten, [aktion.spieler]: null } }));
      }
      case 'weiter': {
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({ zustand: naechste(z, z.index + 1) });
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const wetten = Object.fromEntries(Object.entries(z.wetten).filter(([id]) => id !== spieler));
    const neu: GlaubstDuMirZustand = { ...z, teilnehmer, wetten };
    if (z.schritt === 'sprechen' || z.schritt === 'wetten') {
      // Ohne Sprecher fällt seine Runde weg.
      if (runde(z)?.sprecher === spieler) return { zustand: naechste(neu, z.index + 1) };
      if (z.schritt === 'wetten') return nachWette(neu);
    }
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('sprecher', z.index, z.runden.length),

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    const plus = (id: SpielerId, schluessel: string, betrag: number) => {
      werte[id] = { ...werte[id], [schluessel]: (werte[id]?.[schluessel] ?? 0) + betrag };
    };
    for (const e of z.ergebnisse) {
      plus(e.sprecher, 'reingelegt', e.reingelegt.length);
      for (const [id, wette] of Object.entries(e.wetten)) {
        if (!wette) continue;
        if (!e.reingelegt.includes(id)) plus(id, 'richtigerTipp', 1);
        plus(id, 'einsatzSumme', wette.einsatz);
      }
    }
    return werte;
  },

  oeffentlich(z) {
    const r = runde(z);
    const letztes = z.ergebnisse[z.ergebnisse.length - 1];
    return {
      schritt: z.schritt,
      index: z.index,
      anzahl: z.runden.length,
      sprecher: r?.sprecher ?? null,
      // Die Behauptung liest der Sprecher laut vor; ob sie stimmt, bleibt geheim.
      behauptung: r ? { id: r.behauptung.id, text: r.behauptung.behauptung } : null,
      // Was er gesagt hat, haben alle gehört.
      gesagt: z.schritt === 'wetten' || z.schritt === 'aufloesung' ? z.aussage : null,
      offen: offen(z),
      ergebnis:
        z.schritt === 'aufloesung' && letztes
          ? {
              stimmt: letztes.behauptung.wahr,
              begruendung: letztes.behauptung.erklaerung,
              reingelegt: letztes.reingelegt,
              chips: letztes.chips,
            }
          : undefined,
    };
  },

  privat(z, spieler) {
    const r = runde(z);
    // Nur der Sprecher sieht die Lösung, solange er dran ist.
    if (r && r.sprecher === spieler && z.schritt === 'sprechen') {
      return { loesung: r.behauptung.wahr, begruendung: r.behauptung.erklaerung };
    }
    return {};
  },

  // Lobby: Der Sprecher liest auf seinem Handy vor, dafür bekommt er mehr Zeit. Kommt bis dahin
  // nichts, fällt der Durchgang wie im Ein-Handy-Modus weg.
  zug(z, spieler) {
    if (!offen(z).includes(spieler)) return null;
    if (z.schritt === 'sprechen') {
      return { name: `sprechen-${z.index}`, timerMs: TIMER_MS.sprecher + VORLESEN_MS };
    }
    return { name: `wetten-${z.index}`, timerMs: TIMER_MS.wetten };
  },

  lokal(z, spieler) {
    const aktuell = runde(z);
    const aufgeloest = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    // Ob die Behauptung stimmt, weiß bis zur Auflösung nur der Sprecher.
    const verdeckt = (b: Behauptung): Behauptung => ({ ...b, wahr: false, erklaerung: '' });
    const sichtbar =
      aktuell && (aufgeloest || (z.schritt === 'sprechen' && aktuell.sprecher === spieler))
        ? aktuell
        : aktuell && { ...aktuell, behauptung: verdeckt(aktuell.behauptung) };
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      // Spätere Sprecher und Behauptungen verlassen den Host nicht.
      runden: bisHier(z.runden, z.index, sichtbar),
      // Die Wetten der anderen stehen erst in der Auflösung (dort im Ergebnis).
      wetten: nurEigene(z.wetten, spieler),
    };
  },

  zufallsAktion(z, kontext, zufall) {
    const spieler = offen(z)[0];
    if (!spieler) return { typ: 'weiter' };
    if (zufall.zahl() < 0.06) return { typ: 'zeitAbgelaufen', spieler };
    if (z.schritt === 'sprechen') {
      // Manchmal ungültig: „Es stimmt nicht“ gibt es nicht mehr.
      return { typ: 'aussage', spieler, stimmt: zufall.zahl() >= 0.03 };
    }
    const gewuenscht = zufallsEinsatz(() => zufall.zahl());
    // Manchmal ungültig: über dem Höchsteinsatz.
    const einsatz =
      zufall.zahl() < 0.03
        ? WETT_MAX + 10
        : gewuenscht <= (kontext.chips[spieler] ?? 0)
          ? gewuenscht
          : 0;
    return { typ: 'wette', spieler, glaube: zufall.zahl() < 0.5, einsatz };
  },
};
