/**
 * Umrisse & Flaggen (SPEC 6.7, 3.4, DECISIONS.md „Umrisse & Flaggen: Ablauf und Sonderfälle“ und
 * „Umrisse & Flaggen in der Lobby“).
 *
 * Ein Handy: 8 Bilder im Ruf-Modus, die Schwierigkeit steigt. Das Handy liegt in der Mitte und
 * zeigt einen Länder- oder Bundesland-Umriss oder eine Flagge. Wer es weiß, ruft. Dann
 * „Auflösen“, die Lösung erscheint, und man tippt an, wer zuerst richtig gerufen hat. Erster
 * Treffer +75.
 *
 * Lobby: 6 Bilder. Alle sehen zugleich das Bild und vier Antworten und haben 10 Sekunden. Jeder
 * tippt einmal. Richtig +20, dazu bis +20 für Tempo. Danach sehen alle die Lösung.
 *
 * In beiden Modi bekommt am Ende der Beste noch +50 (DECISIONS.md „Umrisse & Flaggen: +50 für den
 * Besten“).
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
  bonusPosten,
  buendeleListen,
  fuegePostenZusammen,
  staffelPosten,
  type Posten,
  type PostenListe,
} from '../../engine/posten';
import { werteStaffel } from '../../engine/staffel';
import { UMRISSE_FLAGGEN, umrisseLobbyChips } from '../../engine/scoring';
import { erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Bild } from './inhalt';

/** Lobby: der eine Tipp eines Spielers. `option` null = Zeit um. */
export type Tipp = { option: number | null; zeitMs: number };

/** Lobby: wie ein Bild ausging. */
export type BildRunde = {
  /** Wer was getippt hat (im laufenden Bild heißt das `tipps` und ist geheim). */
  getippt: Record<SpielerId, Tipp>;
  /** Welche der Antworten richtig war. */
  richtig: number;
  chips: Record<SpielerId, number>;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
};

export type UmrisseFlaggenZustand = {
  teilnehmer: SpielerId[];
  modus: Modus;
  /** Die Bilder des Auftritts; die Lösung ist geheim, bis aufgedeckt ist. */
  bilder: Bild[];
  /** Lobby: die Antworten zum Antippen pro Bild, eine davon ist die Lösung. */
  optionen: string[][];
  index: number;
  /** „wer“ und „aufloesung“ gibt es nur auf einem Handy, „loesung“ nur in der Lobby. */
  schritt: 'raten' | 'wer' | 'loesung' | 'aufloesung' | 'fertig';
  /** Wer pro Bild zuerst richtig war (null = keiner). */
  treffer: (SpielerId | null)[];
  /** Lobby, laufendes Bild: die Tipps. Geheim bis zur Lösung. */
  tipps: Record<SpielerId, Tipp>;
  /** Lobby: die abgeschlossenen Bilder. */
  runden: BildRunde[];
  ergebnis: { chips: Record<SpielerId, number>; posten?: PostenListe } | null;
};

export type UmrisseFlaggenAktion =
  | { typ: 'aufdecken' }
  | { typ: 'treffer'; rater: SpielerId | null }
  /** Lobby: die angetippte Antwort und die Zeit, seit das Bild auf dem Handy erschien. */
  | { typ: 'antwort'; spieler: SpielerId; option: number; zeitMs: number };

function aufloesen(z: UmrisseFlaggenZustand): Schrittergebnis<UmrisseFlaggenZustand> {
  const chips: Record<SpielerId, number> = {};
  for (const id of z.treffer) {
    if (id && z.teilnehmer.includes(id)) chips[id] = (chips[id] ?? 0) + UMRISSE_FLAGGEN.treffer;
  }
  const bester = besterBonus(chips);
  const posten = fuegePostenZusammen(
    bonusPosten(chips, 'treffer', (id) => z.treffer.filter((t) => t === id).length),
    staffelPosten(bester),
  );
  const gesamt = { ...chips };
  for (const [id, b] of Object.entries(bester.bonus)) gesamt[id] = (gesamt[id] ?? 0) + b;
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnis: { chips: gesamt, posten } },
    chips: gesamt,
  };
}

/**
 * +50 für den Besten des Auftritts (am einen Handy nach Treffern, in der Lobby nach Chips). Gleich
 * gute teilen, wer nichts hat, bekommt nichts.
 */
function besterBonus(werte: Record<SpielerId, number>) {
  const mitWert = Object.fromEntries(Object.entries(werte).filter(([, w]) => w > 0));
  return werteStaffel(mitWert, { sieger: UMRISSE_FLAGGEN.besterBonus, kleinerBesser: false });
}

function treffer(z: UmrisseFlaggenZustand, rater: SpielerId | null) {
  const neu: UmrisseFlaggenZustand = { ...z, treffer: [...z.treffer, rater] };
  if (neu.index + 1 >= neu.bilder.length) return aufloesen(neu);
  return { zustand: { ...neu, index: neu.index + 1, schritt: 'raten' as const } };
}

/** Das aktuelle Bild. */
export const aktuellesBild = (z: UmrisseFlaggenZustand): Bild | undefined => z.bilder[z.index];

/** Lobby: Wer beim laufenden Bild noch nicht getippt hat. */
function offen(z: UmrisseFlaggenZustand): SpielerId[] {
  if (z.modus !== 'lobby' || z.schritt !== 'raten') return [];
  return z.teilnehmer.filter((id) => !(id in z.tipps));
}

/** Lobby: Alle haben getippt. Chips für die Richtigen, dann die Lösung für alle. */
function loesen(z: UmrisseFlaggenZustand): Schrittergebnis<UmrisseFlaggenZustand> {
  const bild = aktuellesBild(z);
  const richtig = (z.optionen[z.index] ?? []).indexOf(bild?.loesung ?? '');
  const tipps = Object.fromEntries(
    z.teilnehmer.map((id) => [id, z.tipps[id] ?? { option: null, zeitMs: 0 }]),
  );
  const chips: Record<SpielerId, number> = {};
  const posten: Record<SpielerId, Posten[]> = {};
  let schnellster: SpielerId | null = null;
  for (const id of z.teilnehmer) {
    const tipp = tipps[id]!;
    if (tipp.option !== richtig) continue;
    chips[id] = umrisseLobbyChips(tipp.zeitMs);
    const tempo = chips[id] - UMRISSE_FLAGGEN.lobbyRichtig;
    posten[id] = [
      { art: 'treffer', betrag: UMRISSE_FLAGGEN.lobbyRichtig, anzahl: 1 },
      ...(tempo > 0 ? [{ art: 'tempo', betrag: tempo } satisfies Posten] : []),
    ];
    if (schnellster === null || tipp.zeitMs < tipps[schnellster]!.zeitMs) schnellster = id;
  }
  // Nach dem letzten Bild: +50 für den mit den meisten Chips aus allen Bildern.
  if (z.index + 1 >= z.bilder.length) {
    // Nur wer noch mitspielt: Ist der Beste gegangen, bekommt der Beste der Übrigen den Bonus.
    const bisher = Object.fromEntries(
      Object.entries(summe([...z.runden, { getippt: tipps, richtig, chips }])).filter(([id]) =>
        z.teilnehmer.includes(id),
      ),
    );
    const bester = besterBonus(bisher);
    for (const [id, b] of Object.entries(bester.bonus)) {
      chips[id] = (chips[id] ?? 0) + b;
      posten[id] = [...(posten[id] ?? []), ...staffelPosten(bester)[id]!];
    }
  }
  return {
    zustand: {
      ...z,
      schritt: 'loesung',
      runden: [...z.runden, { getippt: tipps, richtig, chips, posten }],
      treffer: [...z.treffer, schnellster],
    },
    chips,
  };
}

function pruefe(z: UmrisseFlaggenZustand): Schrittergebnis<UmrisseFlaggenZustand> {
  return offen(z).length === 0 ? loesen(z) : { zustand: z };
}

/** Lobby: Summe der Chips aus allen Bildern. */
function summe(runden: readonly BildRunde[]): Record<SpielerId, number> {
  const chips: Record<SpielerId, number> = {};
  for (const r of runden) {
    for (const [id, betrag] of Object.entries(r.chips)) chips[id] = (chips[id] ?? 0) + betrag;
  }
  return chips;
}

/** Übersicht: „1 Treffer“ dreimal wird zu „3 Treffer“. */
function alleTreffer(liste: Record<SpielerId, Posten[]>): Record<SpielerId, Posten[]> {
  return Object.fromEntries(
    Object.entries(liste).map(([id, posten]) => [
      id,
      // Ohne `mal`: In der Lobby darf kein Feld undefined sein (Firebase lehnt das ab).
      posten.map(({ mal, ...p }) =>
        p.art === 'treffer' ? { ...p, anzahl: mal ?? 1 } : mal ? { ...p, mal } : p,
      ),
    ]),
  );
}

/** Ein Bild ohne Lösung, für die Handys in der Lobby. */
const ohneLoesung = (b: Bild): Bild => ({ ...b, loesung: '', falsch: [] });

/**
 * Ein Bild ohne Umriss und Flagge (`pfad`, `svg`): Andere Bilder als das laufende braucht kein
 * Handy zu zeichnen. Sonst wächst der Stand der Lobby mit jedem Bild um bis zu 40 KB und
 * übersteigt bei einem Spiel am Stück die Grenze der Datenbank (400 KB).
 */
const ohneZeichnung = ({ pfad: _pfad, svg: _svg, ...rest }: Bild): Bild => rest;

/**
 * Nur die Felder, die ein Handy zum Zeigen braucht. Der Eintrag bringt mehr mit (Kürzel wie
 * „DE-SN“, andere Schreibweisen der Lösung, Quelle); das verriete die Lösung jedem, der den
 * Datenverkehr mitliest (DECISIONS „Vorschläge aus dem Prüfbericht“, 40).
 */
const nurNoetiges = (b: Bild): Bild => ({
  id: b.id,
  motiv: b.motiv,
  loesung: b.loesung,
  schwierigkeit: b.schwierigkeit,
  ...(b.pfad === undefined ? {} : { pfad: b.pfad }),
  ...(b.svg === undefined ? {} : { svg: b.svg }),
  ...(b.falsch === undefined ? {} : { falsch: b.falsch }),
});

/**
 * Am einen Handy kommen nur Flaggen: Umrisse ohne Antworten zum Antippen waren zu schwer (Wunsch
 * des Nutzers 23.12.2026). In der Lobby bleiben Umrisse dabei, dort gibt es Antworten zur Wahl.
 */
export function nurFlaggen<T>(pool: readonly T[]): T[] {
  return pool.filter((e) => (e as { motiv?: string }).motiv === 'flagge');
}

export const umrisseFlaggen: Minispiel<UmrisseFlaggenZustand, UmrisseFlaggenAktion, Bild> = {
  id: 'umrisseFlaggen',
  saeule: 'wissen',
  minSpieler: 3,
  // Joker „Ergebnis klauen“ (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“).
  langsam: false,
  amStueck: true,
  einstieg: false,
  geheimeSchluessel: ['bilder', 'tipps'],

  posten(z) {
    if (z.schritt === 'loesung') return z.runden[z.runden.length - 1]?.posten ?? null;
    if (z.schritt === 'aufloesung' || z.schritt === 'fertig') return z.ergebnis?.posten ?? null;
    return null;
  },

  inhaltsbedarf(_spielerzahl, modus) {
    return modus === 'lobby' ? UMRISSE_FLAGGEN.lobbyBilder : UMRISSE_FLAGGEN.bilder;
  },

  start(kontext, inhalte, zufall) {
    const lobby = kontext.modus === 'lobby';
    // Leicht zuerst, dann schwerer (SPEC 6.7); gleich schwere in zufälliger Reihenfolge.
    const bilder = zufall
      .mischen([...inhalte])
      .slice(0, (lobby ? UMRISSE_FLAGGEN.lobbyBilder : UMRISSE_FLAGGEN.bilder) * serieVon(kontext))
      .sort((a, b) => a.schwierigkeit - b.schwierigkeit);
    const z: UmrisseFlaggenZustand = {
      teilnehmer: kontext.spieler.map((s) => s.id),
      modus: kontext.modus,
      bilder,
      // Lobby: die Lösung und drei der falschen Antworten, gemischt.
      optionen: lobby
        ? bilder.map((b) =>
            zufall.mischen([
              b.loesung,
              ...zufall
                .mischen((b.falsch ?? []).filter((name) => name !== b.loesung))
                .slice(0, UMRISSE_FLAGGEN.lobbyOptionen - 1),
            ]),
          )
        : [],
      index: 0,
      schritt: 'raten',
      treffer: [],
      tipps: {},
      runden: [],
      ergebnis: null,
    };
    if (z.bilder.length > 0) return z;
    return lobby ? { ...z, schritt: 'fertig' } : aufloesen(z).zustand;
  },

  schritt(z): Schritt {
    if (z.modus === 'lobby') {
      // Jeder tippt für sich; die Zeit läuft für jeden einzeln beim Host ab.
      if (z.schritt === 'raten') {
        return {
          name: `raten-${z.index}`,
          offen: offen(z),
          geheim: true,
          timerMs: UMRISSE_FLAGGEN.lobbyMs,
        };
      }
      return { name: `${z.schritt}-${z.index}`, offen: [], geheim: false, timerMs: null };
    }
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
    const lobby = z.modus === 'lobby';
    switch (aktion.typ) {
      case 'aufdecken':
        if (lobby || z.schritt !== 'raten') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'wer' } });
      case 'treffer':
        if (lobby || z.schritt !== 'wer') return fehler('falscher-schritt');
        if (aktion.rater !== null && !z.teilnehmer.includes(aktion.rater)) {
          return fehler('unbekannter-spieler');
        }
        return erfolg(treffer(z, aktion.rater));
      case 'antwort': {
        if (!lobby || z.schritt !== 'raten') return fehler('falscher-schritt');
        // Jeder tippt einmal (SPEC 6.7).
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        const anzahl = z.optionen[z.index]?.length ?? 0;
        if (!Number.isInteger(aktion.option) || aktion.option < 0 || aktion.option >= anzahl) {
          return fehler('option-ungueltig');
        }
        if (!Number.isFinite(aktion.zeitMs) || aktion.zeitMs < 0) return fehler('zeit-ungueltig');
        const zeitMs = Math.min(Math.round(aktion.zeitMs), UMRISSE_FLAGGEN.lobbyMs);
        const tipp: Tipp = { option: aktion.option, zeitMs };
        return erfolg(pruefe({ ...z, tipps: { ...z.tipps, [aktion.spieler]: tipp } }));
      }
      case 'zeitAbgelaufen':
        if (lobby) {
          if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
          const tipp: Tipp = { option: null, zeitMs: UMRISSE_FLAGGEN.lobbyMs };
          return erfolg(pruefe({ ...z, tipps: { ...z.tipps, [aktion.spieler]: tipp } }));
        }
        // Die Zeit gilt für alle: Raten vorbei = aufdecken, Antippen vorbei = keiner.
        if (z.schritt === 'raten') return erfolg({ zustand: { ...z, schritt: 'wer' } });
        if (z.schritt === 'wer') return erfolg(treffer(z, null));
        return fehler('falscher-schritt');
      case 'weiter':
        if (z.schritt === 'loesung') {
          // Lobby: nächstes Bild, oder Ende. Die Chips sind nach jedem Bild schon gebucht.
          if (z.index + 1 < z.bilder.length) {
            return erfolg({ zustand: { ...z, index: z.index + 1, schritt: 'raten', tipps: {} } });
          }
          // Alles ist schon gebucht, auch die +50 für den Besten mit dem letzten Bild.
          return erfolg({
            zustand: {
              ...z,
              schritt: 'fertig',
              ergebnis: {
                chips: summe(z.runden),
                posten: alleTreffer(buendeleListen(z.runden.map((r) => r.posten))),
              },
            },
          });
        }
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'fertig' } });
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const neu: UmrisseFlaggenZustand = {
      ...z,
      teilnehmer: z.teilnehmer.filter((id) => id !== spieler),
      treffer: z.treffer.map((id) => (id === spieler ? null : id)),
      tipps: Object.fromEntries(Object.entries(z.tipps).filter(([id]) => id !== spieler)),
    };
    // Lobby: Hat nur noch er gefehlt, ist das Bild damit vorbei.
    return neu.modus === 'lobby' && neu.schritt === 'raten' ? pruefe(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('bilder', z.index, z.bilder.length),

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    const zaehle = (id: SpielerId) => {
      werte[id] = { richtigWissen: (werte[id]?.richtigWissen ?? 0) + 1 };
    };
    if (z.modus === 'lobby') {
      // Lobby: jede richtige Antwort zählt, nicht nur die schnellste.
      // Nach den Tipps, nicht nach den Chips: Die +50 für den Besten ist keine richtige Antwort.
      for (const r of z.runden) {
        for (const [id, tipp] of Object.entries(r.getippt)) {
          if (tipp.option !== null && tipp.option === r.richtig) zaehle(id);
        }
      }
      return werte;
    }
    for (const id of z.treffer) if (id) zaehle(id);
    return werte;
  },

  oeffentlich(z) {
    const r = aktuellesBild(z);
    const aufgedeckt = z.schritt !== 'raten';
    return {
      schritt: z.schritt,
      index: z.index,
      anzahl: z.bilder.length,
      offen: offen(z),
      // Die Lösung erst nach dem Aufdecken.
      aktuell: r
        ? {
            motiv: r.motiv,
            pfad: r.pfad,
            svg: r.svg,
            optionen: z.optionen[z.index] ?? [],
            loesung: aufgedeckt ? r.loesung : null,
          }
        : null,
      treffer: z.treffer,
      // Lobby: wer was getippt hat, erst mit der Lösung des Bildes.
      runden: z.runden,
      ergebnis:
        z.schritt === 'aufloesung' || z.schritt === 'fertig'
          ? { ...z.ergebnis, alle: z.bilder.map(ohneZeichnung) }
          : undefined,
    };
  },

  privat: () => ({}),

  zug(z, spieler) {
    if (!offen(z).includes(spieler)) return null;
    return { name: `raten-${z.index}`, timerMs: UMRISSE_FLAGGEN.lobbyMs, festeZeit: true };
  },

  /** Lobby: Die Lösung steht kurz, dann geht es beim Host von selbst weiter. */
  ablauf(z) {
    if (z.modus !== 'lobby' || z.schritt !== 'loesung') return null;
    return { name: `loesung-${z.index}`, timerMs: UMRISSE_FLAGGEN.lobbyLoesungMs };
  },

  /**
   * Lobby: Welche Antwort stimmt, bleibt beim Host, bis das Bild vorbei ist. Von den anderen
   * sieht man bis dahin nicht, was sie getippt haben. Spätere Bilder verlassen den Host nicht.
   */
  lokal(z, spieler) {
    const geloest = z.schritt !== 'raten';
    const aktuell = aktuellesBild(z);
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      bilder: bisHier(
        z.bilder,
        z.index,
        aktuell && !geloest ? ohneLoesung(aktuell) : undefined,
      ).map((b, i) =>
        nurNoetiges(
          i === z.index
            ? { ...b, falsch: [] }
            : ohneZeichnung({ ...(i > z.index ? ohneLoesung(b) : b), falsch: [] }),
        ),
      ),
      optionen: z.optionen.map((o, i) => (i <= z.index ? o : [])),
      tipps: geloest ? z.tipps : nurEigene(z.tipps, spieler),
    };
  },

  zufallsAktion(z, _kontext, zufall) {
    if (z.modus === 'lobby') {
      const spieler = offen(z)[0];
      if (z.schritt !== 'raten' || !spieler) return { typ: 'weiter' };
      const anzahl = z.optionen[z.index]?.length ?? 0;
      if (anzahl === 0 || zufall.zahl() < 0.15) return { typ: 'zeitAbgelaufen', spieler };
      return {
        typ: 'antwort',
        spieler,
        option: zufall.ganz(anzahl),
        zeitMs: Math.round(500 + zufall.zahl() * 9_000),
      };
    }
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
