/**
 * Umrisse & Flaggen (SPEC 6.7, 3.4, DECISIONS.md „Umrisse & Flaggen: Ablauf und Sonderfälle“):
 * 8 Bilder im Ruf-Modus, die Schwierigkeit steigt. Das Handy liegt in der Mitte und zeigt einen
 * Länder- oder Bundesland-Umriss oder eine Flagge. Wer es weiß, ruft. Dann „Auflösen“, die
 * Lösung erscheint, und man tippt an, wer zuerst richtig gerufen hat. Erster Treffer +75.
 */
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { UMRISSE_FLAGGEN } from '../../engine/scoring';
import { erfolg, fehler, type SpielerId } from '../../engine/typen';
import type { Bild } from './inhalt';

export type UmrisseFlaggenZustand = {
  teilnehmer: SpielerId[];
  /** Die Bilder des Auftritts; die Lösung ist geheim, bis aufgedeckt ist. */
  bilder: Bild[];
  index: number;
  schritt: 'raten' | 'wer' | 'aufloesung' | 'fertig';
  /** Wer pro Bild zuerst richtig gerufen hat (null = keiner). */
  treffer: (SpielerId | null)[];
  ergebnis: { chips: Record<SpielerId, number> } | null;
};

export type UmrisseFlaggenAktion =
  { typ: 'aufdecken' } | { typ: 'treffer'; rater: SpielerId | null };

function aufloesen(z: UmrisseFlaggenZustand): Schrittergebnis<UmrisseFlaggenZustand> {
  const chips: Record<SpielerId, number> = {};
  for (const id of z.treffer) {
    if (id && z.teilnehmer.includes(id)) chips[id] = (chips[id] ?? 0) + UMRISSE_FLAGGEN.treffer;
  }
  return { zustand: { ...z, schritt: 'aufloesung', ergebnis: { chips } }, chips };
}

function treffer(z: UmrisseFlaggenZustand, rater: SpielerId | null) {
  const neu: UmrisseFlaggenZustand = { ...z, treffer: [...z.treffer, rater] };
  if (neu.index + 1 >= neu.bilder.length) return aufloesen(neu);
  return { zustand: { ...neu, index: neu.index + 1, schritt: 'raten' as const } };
}

/** Das aktuelle Bild. */
export const aktuellesBild = (z: UmrisseFlaggenZustand): Bild | undefined => z.bilder[z.index];

export const umrisseFlaggen: Minispiel<UmrisseFlaggenZustand, UmrisseFlaggenAktion, Bild> = {
  id: 'umrisseFlaggen',
  saeule: 'wissen',
  minSpieler: 3,
  langsam: false,
  einstieg: false,
  geheimeSchluessel: ['bilder'],

  inhaltsbedarf() {
    return UMRISSE_FLAGGEN.bilder;
  },

  start(kontext, inhalte, zufall) {
    const z: UmrisseFlaggenZustand = {
      teilnehmer: kontext.spieler.map((s) => s.id),
      // Leicht zuerst, dann schwerer (SPEC 6.7); gleich schwere in zufälliger Reihenfolge.
      bilder: zufall
        .mischen([...inhalte])
        .slice(0, UMRISSE_FLAGGEN.bilder)
        .sort((a, b) => a.schwierigkeit - b.schwierigkeit),
      index: 0,
      schritt: 'raten',
      treffer: [],
      ergebnis: null,
    };
    return z.bilder.length > 0 ? z : aufloesen(z).zustand;
  },

  schritt(z): Schritt {
    // Ruf-Modus: Alle spielen zugleich, niemand muss einzeln etwas eingeben.
    if (z.schritt === 'raten') {
      return {
        name: `raten-${z.index}`,
        offen: [],
        geheim: false,
        timerMs: UMRISSE_FLAGGEN.ratenMs,
      };
    }
    if (z.schritt === 'wer') {
      return { name: `wer-${z.index}`, offen: [], geheim: false, timerMs: UMRISSE_FLAGGEN.werMs };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'aufdecken':
        if (z.schritt !== 'raten') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'wer' } });
      case 'treffer':
        if (z.schritt !== 'wer') return fehler('falscher-schritt');
        if (aktion.rater !== null && !z.teilnehmer.includes(aktion.rater)) {
          return fehler('unbekannter-spieler');
        }
        return erfolg(treffer(z, aktion.rater));
      case 'zeitAbgelaufen':
        // Die Zeit gilt für alle: Raten vorbei = aufdecken, Antippen vorbei = keiner.
        if (z.schritt === 'raten') return erfolg({ zustand: { ...z, schritt: 'wer' } });
        if (z.schritt === 'wer') return erfolg(treffer(z, null));
        return fehler('falscher-schritt');
      case 'weiter':
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'fertig' } });
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    return {
      zustand: {
        ...z,
        teilnehmer: z.teilnehmer.filter((id) => id !== spieler),
        treffer: z.treffer.map((id) => (id === spieler ? null : id)),
      },
    };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const id of z.treffer) {
      if (id) werte[id] = { richtigWissen: (werte[id]?.richtigWissen ?? 0) + 1 };
    }
    return werte;
  },

  oeffentlich(z) {
    const r = aktuellesBild(z);
    const offen = z.schritt !== 'raten';
    return {
      schritt: z.schritt,
      index: z.index,
      anzahl: z.bilder.length,
      // Die Lösung erst nach dem Aufdecken.
      aktuell: r
        ? { motiv: r.motiv, pfad: r.pfad, svg: r.svg, loesung: offen ? r.loesung : null }
        : null,
      treffer: z.treffer,
      ergebnis:
        z.schritt === 'aufloesung' || z.schritt === 'fertig'
          ? { ...z.ergebnis, alle: z.bilder }
          : undefined,
    };
  },

  privat: () => ({}),

  zufallsAktion(z, _kontext, zufall) {
    if (z.schritt === 'raten') {
      return zufall.zahl() < 0.1
        ? { typ: 'zeitAbgelaufen', spieler: z.teilnehmer[0] ?? '' }
        : { typ: 'aufdecken' };
    }
    if (z.schritt === 'wer') {
      if (zufall.zahl() < 0.3 || z.teilnehmer.length === 0) return { typ: 'treffer', rater: null };
      return { typ: 'treffer', rater: z.teilnehmer[zufall.ganz(z.teilnehmer.length)]! };
    }
    return { typ: 'weiter' };
  },
};
