/**
 * Knapp daneben (DECISIONS.md „Knapp daneben: Ablauf und Sonderfälle“): 13 Kacheln zu einer
 * Rangliste, 10 davon sind Platz 1 bis 10 (Treffer), 3 sind Platz 11 bis 13 (Nieten). Reihum
 * tippt, wer dran ist, eine Kachel an oder steigt aus. Ein Treffer kommt in den eigenen Beutel,
 * der Spieler stellt sich hinten an. Eine Niete leert den Beutel, der Spieler ist raus. Wer
 * aussteigt (oder die Zeit verstreichen lässt), behält seinen Beutel. Ende, wenn niemand mehr
 * drin ist oder alle 10 Treffer gefunden sind; wer dann noch drin ist, behält seinen Beutel.
 *
 * Chips: Der n-te gefundene Treffer der Runde bringt `KNAPP_DANEBEN.grund + n ×
 * KNAPP_DANEBEN.plusProTreffer` (25, 30, … 70): Je weniger Kacheln übrig sind, desto größer ist
 * das Risiko, desto mehr bringt ein Treffer.
 *
 * Lobby: Wer dran ist, tippt auf dem eigenen Handy, alle sehen die Kacheln live. Welche Kachel
 * eine Niete ist, verlässt den Host erst, wenn sie aufgedeckt ist.
 */
import {
  ichZuerst,
  type Minispiel,
  type Schritt,
  type Schrittergebnis,
} from '../../engine/minispiel';
import type { PostenListe } from '../../engine/posten';
import { KNAPP_DANEBEN } from '../../engine/scoring';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import { type KdListe, TREFFER } from './inhalt';

/** Was ein Zug ergeben hat. `zeit` zählt wie Aussteigen. */
export type KdAusgang = 'treffer' | 'niete' | 'aussteigen' | 'zeit';

export type KdZug = {
  spieler: SpielerId;
  ausgang: KdAusgang;
  /** Angetippte Kachel (Index in `kacheln`); null beim Aussteigen. */
  kachel: number | null;
  /** Treffer: was er in den Beutel bringt; Niete: was verloren ist; Aussteigen: was bleibt. */
  betrag: number;
};

export type KdStatus = 'drin' | 'ausgestiegen' | 'niete';

export type KnappDanebenZustand = {
  teilnehmer: SpielerId[];
  modus: Modus;
  /** Geheim: die ganze Liste. */
  liste: KdListe | null;
  /** Für alle sichtbar: die Texte der 13 Kacheln in gemischter Reihenfolge. */
  kacheln: string[];
  /** Geheim bis zum Aufdecken: Platz (1–13) jeder Kachel. */
  raenge: number[];
  /** Aufgedeckte Kacheln: Index → wer sie angetippt hat. */
  aufgedeckt: Record<number, SpielerId>;
  /** Wer noch drin ist, in Zugreihenfolge; dran ist der Erste. */
  reihe: SpielerId[];
  beutel: Record<SpielerId, number>;
  status: Record<SpielerId, KdStatus>;
  zuege: KdZug[];
  schritt: 'tippen' | 'aufloesung' | 'fertig';
  ergebnis: { chips: ChipAenderung; posten?: PostenListe } | null;
};

export type KnappDanebenAktion =
  { typ: 'tippen'; spieler: SpielerId; kachel: number } | { typ: 'aussteigen'; spieler: SpielerId };

/** Chips für den n-ten gefundenen Treffer der Runde (n ab 1). */
export function wertDesTreffers(n: number): number {
  return KNAPP_DANEBEN.grund + n * KNAPP_DANEBEN.plusProTreffer;
}

/** Wie viele Treffer schon aufgedeckt sind. */
export function gefundeneTreffer(z: KnappDanebenZustand): number {
  return Object.keys(z.aufgedeckt).filter((k) => (z.raenge[Number(k)] ?? 99) <= TREFFER).length;
}

/** Was der nächste Treffer bringt (für die Anzeige). */
export function naechsterWert(z: KnappDanebenZustand): number {
  return wertDesTreffers(gefundeneTreffer(z) + 1);
}

function aufloesen(z: KnappDanebenZustand): Schrittergebnis<KnappDanebenZustand> {
  const chips: Record<SpielerId, number> = {};
  const posten: Record<SpielerId, PostenListe[string]> = {};
  for (const id of z.teilnehmer) {
    // Wer bis zum Ende drin ist oder ausgestiegen ist, behält den Beutel; eine Niete leert ihn.
    const betrag = z.status[id] === 'niete' ? 0 : (z.beutel[id] ?? 0);
    if (betrag <= 0) continue;
    chips[id] = betrag;
    const anzahl = z.zuege.filter((zug) => zug.spieler === id && zug.ausgang === 'treffer').length;
    posten[id] = [{ art: 'treffer', betrag, anzahl }];
  }
  return {
    zustand: { ...z, reihe: [], schritt: 'aufloesung', ergebnis: { chips, posten } },
    chips,
  };
}

/** Nach einem Zug: Treffer stellt sich hinten an, sonst raus; Ende prüfen. */
function nachZug(
  z: KnappDanebenZustand,
  zug: KdZug,
  aenderung: Partial<KnappDanebenZustand> = {},
): Schrittergebnis<KnappDanebenZustand> {
  const [dran, ...rest] = z.reihe;
  const reihe = zug.ausgang === 'treffer' && dran ? [...rest, dran] : rest;
  const neu: KnappDanebenZustand = { ...z, ...aenderung, reihe, zuege: [...z.zuege, zug] };
  return reihe.length === 0 || gefundeneTreffer(neu) >= TREFFER ? aufloesen(neu) : { zustand: neu };
}

function aussteigen(
  z: KnappDanebenZustand,
  spieler: SpielerId,
  ausgang: 'aussteigen' | 'zeit',
): Schrittergebnis<KnappDanebenZustand> {
  return nachZug(
    z,
    { spieler, ausgang, kachel: null, betrag: z.beutel[spieler] ?? 0 },
    { status: { ...z.status, [spieler]: 'ausgestiegen' } },
  );
}

/** Für alle sichtbar: Kacheln mit allem, was schon aufgedeckt ist, Beutel, Reihe. */
export function ansicht(z: KnappDanebenZustand) {
  const vorbei = z.schritt === 'aufloesung' || z.schritt === 'fertig';
  return {
    schritt: z.schritt,
    titel: z.liste?.titel ?? null,
    kacheln: z.kacheln.map((text, i) => {
      const offen = vorbei || i in z.aufgedeckt;
      const rang = offen ? (z.raenge[i] ?? null) : null;
      return {
        text,
        rang,
        art: rang === null ? null : rang <= TREFFER ? ('treffer' as const) : ('niete' as const),
        von: z.aufgedeckt[i] ?? null,
      };
    }),
    reihe: z.reihe,
    offen: z.schritt === 'tippen' ? z.reihe.slice(0, 1) : [],
    beutel: z.beutel,
    status: z.status,
    naechsterWert: naechsterWert(z),
    gefunden: gefundeneTreffer(z),
    zuege: z.zuege,
    ergebnis: z.ergebnis,
  };
}

export const knappDaneben: Minispiel<KnappDanebenZustand, KnappDanebenAktion, KdListe> = {
  id: 'knappDaneben',
  saeule: 'wissen',
  minSpieler: 3,
  langsam: false,
  einstieg: false,
  geheimeSchluessel: ['liste', 'raenge'],

  posten(z) {
    return z.schritt === 'aufloesung' ? (z.ergebnis?.posten ?? null) : null;
  },

  inhaltsbedarf: () => 1,

  start(kontext, inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const liste = inhalte[0] ?? null;
    const gemischt = zufall.mischen(liste?.eintraege ?? []);
    const z: KnappDanebenZustand = {
      teilnehmer,
      modus: kontext.modus,
      liste,
      kacheln: gemischt.map((p) => p.antwort),
      raenge: gemischt.map((p) => p.rang),
      aufgedeckt: {},
      reihe: [...teilnehmer],
      beutel: Object.fromEntries(teilnehmer.map((id) => [id, 0])),
      status: Object.fromEntries(teilnehmer.map((id) => [id, 'drin' as const])),
      zuege: [],
      schritt: 'tippen',
      ergebnis: null,
    };
    return liste ? z : aufloesen(z).zustand;
  },

  schritt(z): Schritt {
    if (z.schritt === 'tippen') {
      const dran = z.reihe[0];
      return {
        name: `tippen-${z.zuege.length}`,
        offen: dran ? [dran] : [],
        geheim: false,
        timerMs: KNAPP_DANEBEN.zugMs,
      };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'tippen': {
        if (z.schritt !== 'tippen') return fehler('falscher-schritt');
        if (z.reihe[0] !== aktion.spieler) return fehler('nicht-offen');
        const k = aktion.kachel;
        if (!Number.isInteger(k) || k < 0 || k >= z.kacheln.length) {
          return fehler('kachel-ungueltig');
        }
        if (k in z.aufgedeckt) return fehler('schon-aufgedeckt');
        const rang = z.raenge[k] ?? 99;
        const aufgedeckt = { ...z.aufgedeckt, [k]: aktion.spieler };
        if (rang <= TREFFER) {
          const betrag = naechsterWert(z);
          return erfolg(
            nachZug(
              z,
              { spieler: aktion.spieler, ausgang: 'treffer', kachel: k, betrag },
              {
                aufgedeckt,
                beutel: { ...z.beutel, [aktion.spieler]: (z.beutel[aktion.spieler] ?? 0) + betrag },
              },
            ),
          );
        }
        return erfolg(
          nachZug(
            z,
            {
              spieler: aktion.spieler,
              ausgang: 'niete',
              kachel: k,
              betrag: z.beutel[aktion.spieler] ?? 0,
            },
            { aufgedeckt, status: { ...z.status, [aktion.spieler]: 'niete' } },
          ),
        );
      }
      case 'aussteigen':
        if (z.schritt !== 'tippen') return fehler('falscher-schritt');
        if (z.reihe[0] !== aktion.spieler) return fehler('nicht-offen');
        return erfolg(aussteigen(z, aktion.spieler, 'aussteigen'));
      case 'zeitAbgelaufen':
        // Keine Entscheidung: zählt wie Aussteigen, der Beutel bleibt (DECISIONS.md).
        if (z.schritt !== 'tippen' || z.reihe[0] !== aktion.spieler) return fehler('nicht-offen');
        return erfolg(aussteigen(z, aktion.spieler, 'zeit'));
      case 'weiter':
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'fertig' } });
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const neu: KnappDanebenZustand = {
      ...z,
      teilnehmer: z.teilnehmer.filter((id) => id !== spieler),
      reihe: z.reihe.filter((id) => id !== spieler),
    };
    return neu.schritt === 'tippen' && neu.reihe.length === 0 ? aufloesen(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const zug of z.zuege) {
      if (zug.ausgang !== 'treffer') continue;
      werte[zug.spieler] = { richtigWissen: (werte[zug.spieler]?.richtigWissen ?? 0) + 1 };
    }
    return werte;
  },

  oeffentlich: ansicht,

  privat: () => ({}),

  zug(z, spieler) {
    if (z.schritt === 'tippen' && z.reihe[0] === spieler) {
      return { name: `tippen-${z.zuege.length}`, timerMs: KNAPP_DANEBEN.zugMs };
    }
    return null;
  },

  /** Lobby: Plätze nur der aufgedeckten Kacheln, alle erst mit der Auflösung. */
  lokal(z, spieler) {
    const vorbei = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      liste: z.liste && {
        ...z.liste,
        eintraege: vorbei ? z.liste.eintraege : [],
      },
      raenge: z.raenge.map((rang, i) => (vorbei || i in z.aufgedeckt ? rang : 0)),
    };
  },

  zufallsAktion(z, _kontext, zufall) {
    const spieler = z.reihe[0];
    if (z.schritt !== 'tippen' || !spieler) return { typ: 'weiter' };
    const wurf = zufall.zahl();
    if (wurf < 0.05) return { typ: 'zeitAbgelaufen', spieler };
    if (wurf < 0.2 && (z.beutel[spieler] ?? 0) > 0) return { typ: 'aussteigen', spieler };
    const frei = z.kacheln.map((_, i) => i).filter((i) => !(i in z.aufgedeckt));
    if (frei.length === 0) return { typ: 'aussteigen', spieler };
    return { typ: 'tippen', spieler, kachel: frei[zufall.ganz(frei.length)] ?? 0 };
  },
};
