/**
 * Merk dir das (SPEC 6.21, DECISIONS.md „Merk dir das: Ablauf und Sonderfälle“): 12 Symbole
 * 8 Sekunden ansehen, dann ändert sich das Bild. Variante „Neu“: Ein Symbol wurde ausgetauscht,
 * tipp auf das neue. Variante „Fehlt“: 11 Symbole, wähle aus 4, welches fehlt. Ein falscher Tipp
 * scheidet aus. Der Schnellste mit richtiger Lösung bekommt +100.
 *
 * Ein Handy: reihum, jeder hat einen eigenen Durchgang gleicher Schwierigkeit (gleiche Variante,
 * eigene Symbole). Lobby: 3 Durchgänge, alle gleichzeitig mit denselben Symbolen. Die Zeit misst
 * die Oberfläche ab dem Moment, in dem sich das Bild ändert (SPEC 18.7).
 */
import symbolDaten from '../../../data/merkDirDas/symbole.json';
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { MERK_DIR_DAS } from '../../engine/scoring';
import { type ChipAenderung, erfolg, fehler, type SpielerId } from '../../engine/typen';
import type { Zufall } from '../../engine/zufall';

export type MerkSymbol = { id: string; symbol: string; name: string };

/** Das Symbol-Set aus /data (SPEC 17.4). */
export const SYMBOLE: readonly MerkSymbol[] = symbolDaten;

export type Variante = 'neu' | 'fehlt';

export type Aufgabe = {
  variante: Variante;
  /** Die 12 Symbole zum Merken (IDs), im Raster 4 × 3. */
  vorher: string[];
  /** Das geänderte Bild: 12 (neu) bzw. 11 (fehlt) Symbole, neu gemischt. */
  nachher: string[];
  /** Nur bei „fehlt“: 4 Möglichkeiten, eine davon fehlt wirklich. */
  optionen: string[];
  /** Das neue bzw. das fehlende Symbol. Geheim, bis der Durchgang vorbei ist. */
  loesung: string;
};

export type Antwort = { wahl: string; zeitMs: number; richtig: boolean } | null;

export type MerkDurchgang = {
  /** Aufgabe pro Spieler (Ein Handy: verschiedene, Lobby: dieselbe). */
  aufgaben: Record<SpielerId, Aufgabe>;
  antworten: Record<SpielerId, Antwort>;
  /** Steht fest, wenn alle geantwortet haben. */
  sieger: SpielerId[] | null;
};

export type MerkDirDasZustand = {
  teilnehmer: SpielerId[];
  durchgaenge: MerkDurchgang[];
  aktuell: number;
  schritt: 'spielen' | 'aufloesung' | 'fertig';
  chips: ChipAenderung | null;
};

export type MerkDirDasAktion = {
  typ: 'antwort';
  spieler: SpielerId;
  /** ID des angetippten Symbols. */
  wahl: string;
  /** Zeit in ms seit das Bild sich geändert hat. */
  zeitMs: number;
};

/** Eine Aufgabe aus dem Symbol-Set ziehen. */
export function neueAufgabe(variante: Variante, zufall: Zufall): Aufgabe {
  const n = MERK_DIR_DAS.symbole;
  const gezogen = zufall.mischen(SYMBOLE.map((s) => s.id)).slice(0, n + 1);
  const vorher = gezogen.slice(0, n);
  const weg = vorher[zufall.ganz(n)]!;
  const bleiben = vorher.filter((id) => id !== weg);
  if (variante === 'neu') {
    const neu = gezogen[n]!;
    return {
      variante,
      vorher,
      nachher: zufall.mischen([...bleiben, neu]),
      optionen: [],
      loesung: neu,
    };
  }
  const ablenkung = zufall.mischen(bleiben).slice(0, MERK_DIR_DAS.optionen - 1);
  return {
    variante,
    vorher,
    nachher: zufall.mischen(bleiben),
    optionen: zufall.mischen([weg, ...ablenkung]),
    loesung: weg,
  };
}

/** Was man in dieser Aufgabe antippen kann. */
export function waehlbar(aufgabe: Aufgabe): string[] {
  return aufgabe.variante === 'neu' ? aufgabe.nachher : aufgabe.optionen;
}

/** Der Schnellste mit richtiger Lösung; bei gleicher Zeit gibt es keinen Sieger (DECISIONS.md). */
export function schnellste(antworten: Readonly<Record<SpielerId, Antwort>>): SpielerId[] {
  const richtige = Object.entries(antworten).filter(([, a]) => a?.richtig);
  if (richtige.length === 0) return [];
  const min = Math.min(...richtige.map(([, a]) => a!.zeitMs));
  const beste = richtige.filter(([, a]) => a!.zeitMs === min).map(([id]) => id);
  return beste.length === 1 ? beste : [];
}

function durchgangVon(z: MerkDirDasZustand): MerkDurchgang | undefined {
  return z.durchgaenge[z.aktuell];
}

function offen(z: MerkDirDasZustand): SpielerId[] {
  const d = durchgangVon(z);
  if (z.schritt !== 'spielen' || !d) return [];
  return z.teilnehmer.filter((id) => id in d.aufgaben && !(id in d.antworten));
}

/** Alle Durchgänge sind gespielt: Bonus für den Schnellsten jedes Durchgangs. */
function aufloesen(z: MerkDirDasZustand): Schrittergebnis<MerkDirDasZustand> {
  const chips: Record<SpielerId, number> = {};
  for (const d of z.durchgaenge) {
    for (const id of d.sieger ?? []) chips[id] = (chips[id] ?? 0) + MERK_DIR_DAS.schnellsterBonus;
  }
  return { zustand: { ...z, schritt: 'aufloesung', chips }, chips };
}

/** Haben alle geantwortet: Durchgang werten, dann der nächste oder die Auflösung. */
function weiter(z: MerkDirDasZustand): Schrittergebnis<MerkDirDasZustand> {
  const d = durchgangVon(z);
  if (z.schritt !== 'spielen' || !d || offen(z).length > 0) return { zustand: z };
  const fertig = { ...d, sieger: schnellste(d.antworten) };
  const neu = { ...z, durchgaenge: z.durchgaenge.map((x, i) => (i === z.aktuell ? fertig : x)) };
  if (z.aktuell + 1 < z.durchgaenge.length) return { zustand: { ...neu, aktuell: z.aktuell + 1 } };
  return aufloesen(neu);
}

function mitAntwort(z: MerkDirDasZustand, spieler: SpielerId, antwort: Antwort) {
  const d = durchgangVon(z)!;
  const neu = { ...d, antworten: { ...d.antworten, [spieler]: antwort } };
  return weiter({ ...z, durchgaenge: z.durchgaenge.map((x, i) => (i === z.aktuell ? neu : x)) });
}

export const merkDirDas: Minispiel<MerkDirDasZustand, MerkDirDasAktion> = {
  id: 'merkDirDas',
  saeule: 'skill',
  minSpieler: 3,
  langsam: false,
  einstieg: false,
  geheimeSchluessel: ['loesung'],

  inhaltsbedarf: () => 0,

  start(kontext, _inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    // Alle bekommen dieselbe Variante, damit die Durchgänge gleich schwer sind.
    const variante: Variante = zufall.zahl() < 0.5 ? 'neu' : 'fehlt';
    let durchgaenge: MerkDurchgang[];
    if (kontext.modus === 'einHandy') {
      const aufgaben = Object.fromEntries(
        teilnehmer.map((id) => [id, neueAufgabe(variante, zufall)]),
      );
      durchgaenge = [{ aufgaben, antworten: {}, sieger: null }];
    } else {
      durchgaenge = Array.from({ length: MERK_DIR_DAS.lobbyDurchgaenge }, () => {
        const aufgabe = neueAufgabe(zufall.zahl() < 0.5 ? 'neu' : 'fehlt', zufall);
        return {
          aufgaben: Object.fromEntries(teilnehmer.map((id) => [id, aufgabe])),
          antworten: {},
          sieger: null,
        };
      });
    }
    return { teilnehmer, durchgaenge, aktuell: 0, schritt: 'spielen', chips: null };
  },

  schritt(z): Schritt {
    // Ansehen (8 s) und Antworten (15 s) steuert die Oberfläche, sie meldet „zeitAbgelaufen“.
    if (z.schritt === 'spielen')
      return { name: 'spielen', offen: offen(z), geheim: false, timerMs: null };
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'antwort': {
        if (z.schritt !== 'spielen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        const aufgabe = durchgangVon(z)!.aufgaben[aktion.spieler]!;
        if (!waehlbar(aufgabe).includes(aktion.wahl)) return fehler('wahl-ungueltig');
        if (!Number.isFinite(aktion.zeitMs) || aktion.zeitMs < 0) return fehler('zeit-ungueltig');
        const antwort = {
          wahl: aktion.wahl,
          zeitMs: Math.round(aktion.zeitMs),
          richtig: aktion.wahl === aufgabe.loesung,
        };
        return erfolg(mitAntwort(z, aktion.spieler, antwort));
      }
      case 'zeitAbgelaufen': {
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        return erfolg(mitAntwort(z, aktion.spieler, null));
      }
      case 'weiter': {
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'fertig' } });
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const ohne = <T>(r: Record<SpielerId, T>) =>
      Object.fromEntries(Object.entries(r).filter(([id]) => id !== spieler));
    const durchgaenge = z.durchgaenge.map((d, i) =>
      // Gewertete Durchgänge bleiben, wie sie sind.
      i < z.aktuell || z.schritt !== 'spielen'
        ? d
        : { ...d, aufgaben: ohne(d.aufgaben), antworten: ohne(d.antworten) },
    );
    const neu = { ...z, teilnehmer: z.teilnehmer.filter((id) => id !== spieler), durchgaenge };
    return z.schritt === 'spielen' ? weiter(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    if (z.schritt === 'spielen') return werte;
    for (const d of z.durchgaenge) {
      for (const id of d.sieger ?? []) werte[id] = { skillSiege: (werte[id]?.skillSiege ?? 0) + 1 };
    }
    return werte;
  },

  oeffentlich(z) {
    return {
      schritt: z.schritt,
      aktuell: z.aktuell,
      offen: offen(z),
      durchgaenge: z.durchgaenge.map((d) => {
        const gewertet = d.sieger !== null;
        return {
          // Die Lösung erst, wenn der Durchgang gewertet ist.
          aufgaben: Object.fromEntries(
            Object.entries(d.aufgaben).map(([id, a]) => [
              id,
              {
                variante: a.variante,
                vorher: a.vorher,
                nachher: a.nachher,
                optionen: a.optionen,
                richtig: gewertet ? a.loesung : undefined,
              },
            ]),
          ),
          antworten: gewertet ? d.antworten : Object.keys(d.antworten),
          sieger: d.sieger,
        };
      }),
      chips: z.chips ?? undefined,
    };
  },

  privat: () => ({}),

  zufallsAktion(z, _kontext, zufall) {
    const spieler = offen(z)[0];
    if (!spieler) return { typ: 'weiter' };
    if (zufall.zahl() < 0.05) return { typ: 'zeitAbgelaufen', spieler };
    const aufgabe = durchgangVon(z)!.aufgaben[spieler]!;
    const r = zufall.zahl();
    const wahl =
      r < 0.6 ? aufgabe.loesung : r < 0.98 ? zufall.waehle(waehlbar(aufgabe)) : 'gibt-es-nicht';
    return { typ: 'antwort', spieler, wahl, zeitMs: Math.round(500 + zufall.zahl() * 9000) };
  },
};
