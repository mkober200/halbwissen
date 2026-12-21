/**
 * Halbe-halbe (DECISIONS.md „Halbe-halbe: Ablauf und Sonderfälle“): Die App teilt alle in Paare,
 * bei ungerader Zahl gibt es genau eine Dreiergruppe. Jede Gruppe hat einen Topf (60 pro Kopf:
 * Paar 120, Dreiergruppe 180). Alle verhandeln 45 Sekunden gleichzeitig laut, dann fordert jeder
 * geheim. Passt alles in den Topf, bekommt jeder, was er gefordert hat; sonst die ganze Gruppe
 * nichts. Zwei Runden mit neuen Gruppen.
 */
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { ichZuerst, nurEigene } from '../../engine/minispiel';
import type { Posten } from '../../engine/posten';
import { HALBE_HALBE } from '../../engine/scoring';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Zufall } from '../../engine/zufall';

export type HalbeHalbeZustand = {
  modus: Modus;
  teilnehmer: SpielerId[];
  /** Gruppen pro Runde, beim Start ausgelost. */
  gruppen: SpielerId[][][];
  runde: number;
  schritt: 'verhandeln' | 'fordern' | 'aufloesung' | 'fertig';
  /** Geheim bis zur Auflösung. */
  forderungen: Record<SpielerId, number>;
  /** Bonus bisher (gedeckelt pro Auftritt). */
  bonus: Record<SpielerId, number>;
  verlauf: ChipAenderung[];
};

export type HalbeHalbeAktion =
  /** Fertig verhandelt, bevor die Zeit um ist. */
  { typ: 'verhandelt' } | { typ: 'fordern'; spieler: SpielerId; betrag: number };

/** Topf einer Gruppe: 60 pro Kopf. */
export function topf(gruppe: readonly SpielerId[]): number {
  return gruppe.length * HALBE_HALBE.proKopf;
}

/** Paare, bei ungerader Zahl eine Dreiergruppe am Ende. */
export function bildeGruppen(ids: readonly SpielerId[]): SpielerId[][] {
  const gruppen: SpielerId[][] = [];
  for (let i = 0; i + 1 < ids.length; i += 2) gruppen.push([ids[i]!, ids[i + 1]!]);
  if (ids.length % 2 === 1 && gruppen.length > 0)
    gruppen[gruppen.length - 1]!.push(ids[ids.length - 1]!);
  return gruppen;
}

function paare(gruppen: readonly SpielerId[][]): Set<string> {
  const ergebnis = new Set<string>();
  for (const g of gruppen) {
    for (const x of g) for (const y of g) if (x < y) ergebnis.add(`${x}|${y}`);
  }
  return ergebnis;
}

/** Gruppen für alle Runden; spätere Runden möglichst mit neuen Partnern. */
export function loseGruppen(
  ids: readonly SpielerId[],
  runden: number,
  zufall: Zufall,
): SpielerId[][][] {
  const ergebnis: SpielerId[][][] = [];
  const gehabt = new Set<string>();
  for (let r = 0; r < runden; r += 1) {
    let beste: SpielerId[][] = bildeGruppen(zufall.mischen(ids));
    let wiederholt = Infinity;
    for (let versuch = 0; versuch < 40 && wiederholt > 0; versuch += 1) {
      const kandidat = versuch === 0 ? beste : bildeGruppen(zufall.mischen(ids));
      const n = [...paare(kandidat)].filter((p) => gehabt.has(p)).length;
      if (n < wiederholt) {
        wiederholt = n;
        beste = kandidat;
      }
    }
    for (const p of paare(beste)) gehabt.add(p);
    ergebnis.push(beste);
  }
  return ergebnis;
}

/** Chips einer Gruppe: jeder seine Forderung, wenn alles in den Topf passt, sonst nichts. */
export function werteGruppe(
  gruppe: readonly SpielerId[],
  forderungen: Readonly<Record<SpielerId, number>>,
): { passt: boolean; summe: number; chips: Record<SpielerId, number> } {
  const summe = gruppe.reduce((s, id) => s + (forderungen[id] ?? 0), 0);
  const passt = summe <= topf(gruppe);
  const chips: Record<SpielerId, number> = {};
  for (const id of gruppe) chips[id] = passt ? (forderungen[id] ?? 0) : 0;
  return { passt, summe, chips };
}

function aktuelle(z: HalbeHalbeZustand): SpielerId[][] {
  return (z.gruppen[z.runde] ?? [])
    .map((g) => g.filter((id) => z.teilnehmer.includes(id)))
    .filter((g) => g.length > 0);
}

/** Reihenfolge beim Fordern: Gruppe für Gruppe. */
function reihenfolge(z: HalbeHalbeZustand): SpielerId[] {
  return aktuelle(z).flat();
}

function offene(z: HalbeHalbeZustand): SpielerId[] {
  return reihenfolge(z).filter((id) => !(id in z.forderungen));
}

function aufloesen(z: HalbeHalbeZustand): Schrittergebnis<HalbeHalbeZustand> {
  const chips: Record<SpielerId, number> = {};
  const bonus = { ...z.bonus };
  for (const g of aktuelle(z)) {
    for (const [id, roh] of Object.entries(werteGruppe(g, z.forderungen).chips)) {
      const wert = Math.max(0, Math.min(roh, HALBE_HALBE.maxProAuftritt - (bonus[id] ?? 0)));
      bonus[id] = (bonus[id] ?? 0) + wert;
      if (wert > 0) chips[id] = wert;
    }
  }
  return {
    zustand: { ...z, schritt: 'aufloesung', bonus, verlauf: [...z.verlauf, chips] },
    chips,
  };
}

/** Für alle sichtbar: Gruppen und Töpfe, wer gefordert hat; Beträge erst in der Auflösung. */
export function ansicht(z: HalbeHalbeZustand) {
  const aufgeloest = z.schritt === 'aufloesung';
  return {
    schritt: z.schritt,
    runde: z.runde + 1,
    anzahl: z.gruppen.length,
    gruppen: aktuelle(z).map((g) => ({
      spieler: g,
      topf: topf(g),
      ...(aufgeloest ? werteGruppe(g, z.forderungen) : {}),
    })),
    /** Wer noch fordern muss (Lobby: alle anderen warten). */
    offen: halbeHalbe.schritt(z).offen,
    gefordert: Object.keys(z.forderungen),
    betraege: aufgeloest ? z.forderungen : ({} as Record<SpielerId, number>),
    verlauf: z.verlauf,
  };
}

export const halbeHalbe: Minispiel<HalbeHalbeZustand, HalbeHalbeAktion> = {
  id: 'halbeHalbe',
  saeule: 'bluff',
  minSpieler: 3,
  langsam: true,
  einstieg: false,
  geheimeSchluessel: ['forderungen'],

  inhaltsbedarf: () => 0,

  start(kontext, _inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    return {
      modus: kontext.modus,
      teilnehmer,
      gruppen: loseGruppen(teilnehmer, HALBE_HALBE.runden, zufall),
      runde: 0,
      schritt: 'verhandeln',
      forderungen: {},
      bonus: {},
      verlauf: [],
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'verhandeln') {
      return {
        name: `verhandeln-${z.runde}`,
        offen: [],
        geheim: false,
        timerMs: HALBE_HALBE.verhandelnMs,
      };
    }
    if (z.schritt === 'fordern') {
      const offen = offene(z);
      return {
        name: z.modus === 'lobby' ? `fordern-${z.runde}` : `fordern-${z.runde}-${offen[0] ?? ''}`,
        // Am einen Handy verdeckt reihum, in der Lobby alle gleichzeitig.
        offen: z.modus === 'lobby' ? offen : offen.slice(0, 1),
        geheim: true,
        timerMs: HALBE_HALBE.fordernMs,
      };
    }
    return { name: `${z.schritt}-${z.runde}`, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'verhandelt':
        if (z.schritt !== 'verhandeln') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'fordern' } });
      case 'fordern': {
        if (z.schritt !== 'fordern') return fehler('falscher-schritt');
        if (!halbeHalbe.schritt(z).offen.includes(aktion.spieler)) return fehler('nicht-offen');
        const gruppe = aktuelle(z).find((g) => g.includes(aktion.spieler));
        const b = aktion.betrag;
        if (
          !gruppe ||
          !Number.isInteger(b) ||
          b < 0 ||
          b > topf(gruppe) ||
          b % HALBE_HALBE.schritt
        ) {
          return fehler('betrag-ungueltig');
        }
        const neu = { ...z, forderungen: { ...z.forderungen, [aktion.spieler]: b } };
        return erfolg(offene(neu).length === 0 ? aufloesen(neu) : { zustand: neu });
      }
      case 'zeitAbgelaufen': {
        if (z.schritt === 'verhandeln') {
          // Lobby: Die Zeit läuft nur beim Host ab (`ablauf`), er schickt dann „weiter“.
          return z.modus === 'lobby'
            ? fehler('falscher-schritt')
            : erfolg({ zustand: { ...z, schritt: 'fordern' } });
        }
        if (z.schritt !== 'fordern') return fehler('falscher-schritt');
        // Wer nicht fordert, fordert nichts (jeder für sich).
        if (!halbeHalbe.schritt(z).offen.includes(aktion.spieler)) return fehler('nicht-offen');
        const neu = { ...z, forderungen: { ...z.forderungen, [aktion.spieler]: 0 } };
        return erfolg(offene(neu).length === 0 ? aufloesen(neu) : { zustand: neu });
      }
      case 'weiter':
        // Lobby: Die Verhandlungszeit des Hosts ist um (`ablauf`).
        if (z.schritt === 'verhandeln' && z.modus === 'lobby') {
          return erfolg({ zustand: { ...z, schritt: 'fordern' } });
        }
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({
          zustand:
            z.runde + 1 < z.gruppen.length
              ? { ...z, runde: z.runde + 1, schritt: 'verhandeln', forderungen: {} }
              : { ...z, schritt: 'fertig' },
        });
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const forderungen = { ...z.forderungen };
    delete forderungen[spieler];
    const neu: HalbeHalbeZustand = { ...z, teilnehmer, forderungen };
    if (z.schritt === 'fordern' && offene(neu).length === 0) return aufloesen(neu);
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik: () => ({}),

  posten(z) {
    if (z.schritt !== 'aufloesung') return null;
    const chips = z.verlauf[z.verlauf.length - 1] ?? {};
    const liste: Record<SpielerId, Posten[]> = {};
    for (const [id, wert] of Object.entries(chips)) {
      const roh = z.forderungen[id] ?? 0;
      liste[id] =
        wert < roh
          ? [
              { art: 'forderung', betrag: roh },
              { art: 'hoechstens', betrag: wert - roh, anzahl: HALBE_HALBE.maxProAuftritt },
            ]
          : [{ art: 'forderung', betrag: wert }];
    }
    return liste;
  },

  ablauf(z) {
    if (z.modus !== 'lobby' || z.schritt !== 'verhandeln') return null;
    return { name: `verhandeln-${z.runde}`, timerMs: HALBE_HALBE.verhandelnMs };
  },

  oeffentlich: ansicht,

  privat(z, spieler) {
    return spieler in z.forderungen && z.schritt === 'fordern'
      ? { meineForderung: z.forderungen[spieler] }
      : {};
  },

  /** Lobby: Fremde Forderungen bleiben bis zur Auflösung beim Host. */
  lokal(z, spieler) {
    const aufgeloest = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    // Die eigene Gruppe zuerst, man selbst vorn: Wer zuerst offen ist, ist am Handy „dran“.
    const gruppen = spieler
      ? z.gruppen.map((runde) => {
          const eigene = runde.find((g) => g.includes(spieler));
          if (!eigene) return runde;
          return [ichZuerst(eigene, spieler), ...runde.filter((g) => g !== eigene)];
        })
      : z.gruppen;
    return {
      ...z,
      teilnehmer: spieler ? ichZuerst(z.teilnehmer, spieler) : z.teilnehmer,
      gruppen,
      forderungen: aufgeloest
        ? z.forderungen
        : {
            ...Object.fromEntries(Object.keys(z.forderungen).map((id) => [id, 0])),
            ...(spieler ? nurEigene(z.forderungen, spieler) : {}),
          },
    };
  },

  zufallsAktion(z, _kontext, zufall) {
    const wurf = zufall.zahl();
    if (z.schritt === 'verhandeln') {
      if (wurf < 0.5) return { typ: 'verhandelt' };
      return z.modus === 'lobby' ? { typ: 'weiter' } : { typ: 'zeitAbgelaufen', spieler: '' };
    }
    if (z.schritt === 'fordern') {
      const id = halbeHalbe.schritt(z).offen[0] ?? '';
      if (wurf < 0.1) return { typ: 'zeitAbgelaufen', spieler: id };
      const gruppe = aktuelle(z).find((g) => g.includes(id)) ?? [id, id];
      const stufen = topf(gruppe) / HALBE_HALBE.schritt;
      // Manchmal ungültig: nicht in Zehnerschritten.
      const betrag = wurf < 0.15 ? 15 : zufall.ganz(stufen + 1) * HALBE_HALBE.schritt;
      return { typ: 'fordern', spieler: id, betrag };
    }
    return { typ: 'weiter' };
  },
};
