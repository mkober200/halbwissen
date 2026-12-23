/**
 * Knapp daneben (DECISIONS.md „Knapp daneben: Ablauf und Sonderfälle“): 13 Kacheln zu einer
 * Rangliste, 10 davon sind Platz 1 bis 10 (Treffer), 3 sind Platz 11 bis 13 (Nieten). Reihum
 * tippt, wer dran ist, eine Kachel an oder steigt aus. Ein Treffer kommt in den eigenen Beutel,
 * der Spieler stellt sich hinten an. Eine Niete leert den Beutel, der Spieler ist raus. Wer
 * aussteigt (oder die Zeit verstreichen lässt), behält seinen Beutel. Ende, wenn niemand mehr
 * drin ist, alle 10 Treffer gefunden oder alle 3 Nieten aufgedeckt sind; wer dann noch drin ist,
 * behält seinen Beutel.
 *
 * Chips: Der n-te gefundene Treffer einer Liste bringt `KNAPP_DANEBEN.grund + n ×
 * KNAPP_DANEBEN.plusProTreffer` (25, 30, … 70): Je weniger Kacheln übrig sind, desto größer ist
 * das Risiko, desto mehr bringt ein Treffer. Wer an seiner Liste am meisten behält, bekommt
 * `KNAPP_DANEBEN.besterBonus` dazu (Gleiche teilen).
 *
 * Ab `KNAPP_DANEBEN.zweiListenAb` Spielern gibt es zwei Tische mit je eigener Liste (Spieler
 * abwechselnd verteilt), die abwechselnd dran sind; sonst kämen hinten in der Reihe manche gar
 * nicht zum Zug (DECISIONS.md „Knapp daneben: zwei Listen ab 7 Spielern“).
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
import { fuegePostenZusammen, type PostenListe, staffelPosten } from '../../engine/posten';
import { KNAPP_DANEBEN } from '../../engine/scoring';
import { werteStaffel } from '../../engine/staffel';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import { type KdListe, NIETEN, TREFFER } from './inhalt';

/** Was ein Zug ergeben hat. `zeit` zählt wie Aussteigen. */
export type KdAusgang = 'treffer' | 'niete' | 'aussteigen' | 'zeit';

export type KdZug = {
  spieler: SpielerId;
  /** An welchem Tisch (Index in `tische`). */
  tisch: number;
  ausgang: KdAusgang;
  /** Angetippte Kachel (Index in den `kacheln` des Tisches); null beim Aussteigen. */
  kachel: number | null;
  /** Treffer: was er in den Beutel bringt; Niete: was verloren ist; Aussteigen: was bleibt. */
  betrag: number;
};

export type KdStatus = 'drin' | 'ausgestiegen' | 'niete';

/** Ein Tisch: eine Liste und die Spieler, die an ihr spielen. */
export type KdTisch = {
  /** Geheim: die ganze Liste. */
  liste: KdListe | null;
  /** Für alle sichtbar: die Texte der 13 Kacheln in gemischter Reihenfolge. */
  kacheln: string[];
  /** Geheim bis zum Aufdecken: Platz (1–13) jeder Kachel. */
  raenge: number[];
  /** Aufgedeckte Kacheln: Index → wer sie angetippt hat. */
  aufgedeckt: Record<number, SpielerId>;
  /** Wer an diesem Tisch spielt (fest). */
  spieler: SpielerId[];
  /** Wer noch drin ist, in Zugreihenfolge; dran ist der Erste. */
  reihe: SpielerId[];
};

export type KnappDanebenZustand = {
  teilnehmer: SpielerId[];
  modus: Modus;
  tische: KdTisch[];
  /** Der Tisch, an dem gerade jemand dran ist. */
  tisch: number;
  beutel: Record<SpielerId, number>;
  status: Record<SpielerId, KdStatus>;
  zuege: KdZug[];
  schritt: 'tippen' | 'aufloesung' | 'fertig';
  ergebnis: { chips: ChipAenderung; posten?: PostenListe } | null;
};

export type KnappDanebenAktion =
  { typ: 'tippen'; spieler: SpielerId; kachel: number } | { typ: 'aussteigen'; spieler: SpielerId };

/** Chips für den n-ten gefundenen Treffer einer Liste (n ab 1). */
export function wertDesTreffers(n: number): number {
  return KNAPP_DANEBEN.grund + n * KNAPP_DANEBEN.plusProTreffer;
}

/** Wie viele Treffer an einem Tisch schon aufgedeckt sind. */
export function gefundeneTreffer(t: KdTisch): number {
  return Object.keys(t.aufgedeckt).filter((k) => (t.raenge[Number(k)] ?? 99) <= TREFFER).length;
}

/** Was der nächste Treffer an einem Tisch bringt (für die Anzeige). */
export function naechsterWert(t: KdTisch): number {
  return wertDesTreffers(gefundeneTreffer(t) + 1);
}

/** Wie viele Nieten an einem Tisch schon aufgedeckt sind. */
function gefundeneNieten(t: KdTisch): number {
  return Object.keys(t.aufgedeckt).length - gefundeneTreffer(t);
}

/**
 * Ein Tisch spielt noch, solange jemand drin ist, nicht alle Treffer gefunden und nicht alle drei
 * Nieten aufgedeckt sind (dann wäre der Rest risikolos; Lars' Wunsch).
 */
function laeuft(t: KdTisch): boolean {
  return t.reihe.length > 0 && gefundeneTreffer(t) < TREFFER && gefundeneNieten(t) < NIETEN;
}

/** Wer gerade dran ist (der Erste in der Reihe des aktuellen Tisches). */
export function dranIst(z: KnappDanebenZustand): SpielerId | undefined {
  return z.schritt === 'tippen' ? z.tische[z.tisch]?.reihe[0] : undefined;
}

/** Wie viele Tische (Listen) es bei dieser Spielerzahl gibt. */
export function tischAnzahl(spielerzahl: number): number {
  return spielerzahl >= KNAPP_DANEBEN.zweiListenAb ? 2 : 1;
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
  // +100 für den, der an seinem Tisch am meisten behält; Gleiche teilen.
  const gesamt: Record<SpielerId, number> = { ...chips };
  const boni: PostenListe[] = [];
  for (const tisch of z.tische) {
    const amTisch: Record<SpielerId, number> = {};
    for (const id of tisch.spieler) if (chips[id] !== undefined) amTisch[id] = chips[id]!;
    const bester = werteStaffel(amTisch, {
      sieger: KNAPP_DANEBEN.besterBonus,
      kleinerBesser: false,
    });
    for (const [id, b] of Object.entries(bester.bonus)) gesamt[id] = (gesamt[id] ?? 0) + b;
    boni.push(staffelPosten(bester));
  }
  return {
    zustand: {
      ...z,
      tische: z.tische.map((t) => ({ ...t, reihe: [] })),
      schritt: 'aufloesung',
      ergebnis: { chips: gesamt, posten: fuegePostenZusammen(posten, ...boni) },
    },
    chips: gesamt,
  };
}

/** Der nächste Tisch nach `ab`, der noch spielt (`ab` selbst nur, wenn sonst keiner mehr spielt). */
function naechsterTisch(tische: KdTisch[], ab: number): number | null {
  for (let schritt = 1; schritt <= tische.length; schritt += 1) {
    const i = (ab + schritt) % tische.length;
    if (laeuft(tische[i]!)) return i;
  }
  return null;
}

/** Nach einem Zug: Treffer stellt sich hinten an, sonst raus; nächster Tisch; Ende prüfen. */
function nachZug(
  z: KnappDanebenZustand,
  zug: Omit<KdZug, 'tisch'>,
  tischAenderung: Partial<KdTisch>,
  aenderung: Partial<KnappDanebenZustand> = {},
): Schrittergebnis<KnappDanebenZustand> {
  const alt = z.tische[z.tisch]!;
  const [dran, ...rest] = alt.reihe;
  const reihe = zug.ausgang === 'treffer' && dran ? [...rest, dran] : rest;
  const tische = z.tische.map((t, i) => (i === z.tisch ? { ...t, ...tischAenderung, reihe } : t));
  const weiter = naechsterTisch(tische, z.tisch);
  const neu: KnappDanebenZustand = {
    ...z,
    ...aenderung,
    tische,
    tisch: weiter ?? z.tisch,
    zuege: [...z.zuege, { ...zug, tisch: z.tisch }],
  };
  return weiter === null ? aufloesen(neu) : { zustand: neu };
}

function aussteigen(
  z: KnappDanebenZustand,
  spieler: SpielerId,
  ausgang: 'aussteigen' | 'zeit',
): Schrittergebnis<KnappDanebenZustand> {
  return nachZug(
    z,
    { spieler, ausgang, kachel: null, betrag: z.beutel[spieler] ?? 0 },
    {},
    { status: { ...z.status, [spieler]: 'ausgestiegen' } },
  );
}

/**
 * Für alle sichtbar: der Tisch, an dem gerade jemand dran ist (in der Auflösung der Tisch des
 * letzten Zugs) mit allem, was dort schon aufgedeckt ist, dazu Beutel, Status und Züge.
 */
export function ansicht(z: KnappDanebenZustand, tischIndex?: number) {
  const vorbei = z.schritt === 'aufloesung' || z.schritt === 'fertig';
  const letzter = z.zuege[z.zuege.length - 1];
  const nr = tischIndex ?? (vorbei ? (letzter?.tisch ?? 0) : z.tisch);
  const t = z.tische[nr];
  const aufgedeckt = t?.aufgedeckt ?? {};
  return {
    schritt: z.schritt,
    titel: t?.liste?.titel ?? null,
    /** Index des gezeigten Tisches und wie viele es gibt (1 oder 2). */
    tisch: nr,
    tischAnzahl: z.tische.length,
    kacheln: (t?.kacheln ?? []).map((text, i) => {
      const offen = vorbei || i in aufgedeckt;
      const rang = offen ? (t?.raenge[i] ?? null) : null;
      return {
        text,
        rang,
        art: rang === null ? null : rang <= TREFFER ? ('treffer' as const) : ('niete' as const),
        von: aufgedeckt[i] ?? null,
      };
    }),
    reihe: t?.reihe ?? [],
    offen: z.schritt === 'tippen' ? (t?.reihe ?? []).slice(0, 1) : [],
    beutel: z.beutel,
    status: z.status,
    naechsterWert: t ? naechsterWert(t) : wertDesTreffers(1),
    /** Gefundene Treffer an allen Tischen zusammen und wie viele es höchstens gibt. */
    gefunden: z.tische.reduce((summe, tisch) => summe + gefundeneTreffer(tisch), 0),
    moeglich: z.tische.length * TREFFER,
    /** Der letzte Zug an diesem Tisch (bei zwei Tischen nicht unbedingt der letzte insgesamt). */
    letzterZug: [...z.zuege].reverse().find((zug) => zug.tisch === nr),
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

  inhaltsbedarf: (spielerzahl) => tischAnzahl(spielerzahl),

  start(kontext, inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const anzahl = tischAnzahl(teilnehmer.length);
    const tische: KdTisch[] = Array.from({ length: anzahl }, (_, nr) => {
      const liste = inhalte[nr] ?? null;
      const gemischt = zufall.mischen(liste?.eintraege ?? []);
      // Abwechselnd verteilt: 1., 3., 5. … an Tisch 1, 2., 4., 6. … an Tisch 2.
      const spieler = teilnehmer.filter((_, i) => i % anzahl === nr);
      return {
        liste,
        kacheln: gemischt.map((p) => p.antwort),
        raenge: gemischt.map((p) => p.rang),
        aufgedeckt: {},
        spieler,
        reihe: liste ? [...spieler] : [],
      };
    });
    const z: KnappDanebenZustand = {
      teilnehmer,
      modus: kontext.modus,
      tische,
      tisch: 0,
      beutel: Object.fromEntries(teilnehmer.map((id) => [id, 0])),
      status: Object.fromEntries(teilnehmer.map((id) => [id, 'drin' as const])),
      zuege: [],
      schritt: 'tippen',
      ergebnis: null,
    };
    const erster = tische[0] && laeuft(tische[0]) ? 0 : naechsterTisch(tische, 0);
    return erster === null ? aufloesen(z).zustand : { ...z, tisch: erster };
  },

  schritt(z): Schritt {
    if (z.schritt === 'tippen') {
      const dran = dranIst(z);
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
        if (dranIst(z) !== aktion.spieler) return fehler('nicht-offen');
        const t = z.tische[z.tisch]!;
        const k = aktion.kachel;
        if (!Number.isInteger(k) || k < 0 || k >= t.kacheln.length) {
          return fehler('kachel-ungueltig');
        }
        if (k in t.aufgedeckt) return fehler('schon-aufgedeckt');
        const rang = t.raenge[k] ?? 99;
        const aufgedeckt = { ...t.aufgedeckt, [k]: aktion.spieler };
        if (rang <= TREFFER) {
          const betrag = naechsterWert(t);
          return erfolg(
            nachZug(
              z,
              { spieler: aktion.spieler, ausgang: 'treffer', kachel: k, betrag },
              { aufgedeckt },
              {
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
            { aufgedeckt },
            { status: { ...z.status, [aktion.spieler]: 'niete' } },
          ),
        );
      }
      case 'aussteigen':
        if (z.schritt !== 'tippen') return fehler('falscher-schritt');
        if (dranIst(z) !== aktion.spieler) return fehler('nicht-offen');
        return erfolg(aussteigen(z, aktion.spieler, 'aussteigen'));
      case 'zeitAbgelaufen':
        // Keine Entscheidung: zählt wie Aussteigen, der Beutel bleibt (DECISIONS.md).
        if (z.schritt !== 'tippen' || dranIst(z) !== aktion.spieler) return fehler('nicht-offen');
        return erfolg(aussteigen(z, aktion.spieler, 'zeit'));
      case 'weiter':
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'fertig' } });
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const tische = z.tische.map((t) => ({
      ...t,
      spieler: t.spieler.filter((id) => id !== spieler),
      reihe: t.reihe.filter((id) => id !== spieler),
    }));
    const neu: KnappDanebenZustand = {
      ...z,
      teilnehmer: z.teilnehmer.filter((id) => id !== spieler),
      tische,
    };
    if (neu.schritt !== 'tippen' || laeuft(tische[z.tisch]!)) return { zustand: neu };
    const weiter = naechsterTisch(tische, z.tisch);
    return weiter === null ? aufloesen(neu) : { zustand: { ...neu, tisch: weiter } };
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

  oeffentlich: (z) => ansicht(z),

  privat: () => ({}),

  zug(z, spieler) {
    if (dranIst(z) === spieler) {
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
      tische: z.tische.map((t) => ({
        ...t,
        liste: t.liste && { ...t.liste, eintraege: vorbei ? t.liste.eintraege : [] },
        raenge: t.raenge.map((rang, i) => (vorbei || i in t.aufgedeckt ? rang : 0)),
      })),
    };
  },

  zufallsAktion(z, _kontext, zufall) {
    const spieler = dranIst(z);
    if (!spieler) return { typ: 'weiter' };
    const t = z.tische[z.tisch]!;
    const wurf = zufall.zahl();
    if (wurf < 0.05) return { typ: 'zeitAbgelaufen', spieler };
    if (wurf < 0.2 && (z.beutel[spieler] ?? 0) > 0) return { typ: 'aussteigen', spieler };
    const frei = t.kacheln.map((_, i) => i).filter((i) => !(i in t.aufgedeckt));
    if (frei.length === 0) return { typ: 'aussteigen', spieler };
    return { typ: 'tippen', spieler, kachel: frei[zufall.ganz(frei.length)] ?? 0 };
  },
};
