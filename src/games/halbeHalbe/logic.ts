/**
 * Halbe-halbe (DECISIONS.md „Halbe-halbe: Teilen oder Nehmen“): Die App teilt alle in Paare,
 * bei ungerader Zahl gibt es genau eine Dreiergruppe. Jede Gruppe hat einen Topf (100 pro Kopf).
 * Alle verhandeln 45 Sekunden gleichzeitig laut, dann wählt jeder verdeckt „Teilen“ oder
 * „Nehmen“. Alle teilen: jeder 100. Genau einer nimmt: er bekommt den ganzen Topf. Nehmen
 * mehrere: keiner etwas. Drei Runden mit neuen Gruppen.
 */
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { durchgangAus, ichZuerst, nurEigene } from '../../engine/minispiel';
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
  schritt: 'verhandeln' | 'waehlen' | 'aufloesung' | 'fertig';
  /** Geheim bis zur Auflösung. */
  wahlen: Record<SpielerId, Wahl>;
  verlauf: ChipAenderung[];
};

export type Wahl = 'teilen' | 'nehmen';

export type HalbeHalbeAktion =
  /** Fertig verhandelt, bevor die Zeit um ist. */
  { typ: 'verhandelt' } | { typ: 'waehlen'; spieler: SpielerId; wahl: Wahl };

/** Ausgang einer Gruppe. */
export type Ausgang = 'geteilt' | 'genommen' | 'leer';

/** Topf einer Gruppe: 100 pro Kopf. */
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

/**
 * Chips einer Gruppe: Teilen alle, bekommt jeder seinen Anteil (100). Nimmt genau einer, bekommt
 * er den ganzen Topf, die anderen nichts. Nehmen mehrere, bekommt keiner etwas.
 */
export function werteGruppe(
  gruppe: readonly SpielerId[],
  wahlen: Readonly<Record<SpielerId, Wahl>>,
): { ausgang: Ausgang; nehmer: SpielerId[]; chips: Record<SpielerId, number> } {
  const nehmer = gruppe.filter((id) => wahlen[id] === 'nehmen');
  const ausgang: Ausgang =
    nehmer.length === 0 ? 'geteilt' : nehmer.length === 1 ? 'genommen' : 'leer';
  const chips: Record<SpielerId, number> = {};
  for (const id of gruppe) {
    chips[id] =
      ausgang === 'geteilt'
        ? HALBE_HALBE.proKopf
        : ausgang === 'genommen' && id === nehmer[0]
          ? topf(gruppe)
          : 0;
  }
  return { ausgang, nehmer, chips };
}

function aktuelle(z: HalbeHalbeZustand): SpielerId[][] {
  return (z.gruppen[z.runde] ?? [])
    .map((g) => g.filter((id) => z.teilnehmer.includes(id)))
    .filter((g) => g.length > 0);
}

/** Reihenfolge beim Wählen: Gruppe für Gruppe. */
function reihenfolge(z: HalbeHalbeZustand): SpielerId[] {
  return aktuelle(z).flat();
}

function offene(z: HalbeHalbeZustand): SpielerId[] {
  return reihenfolge(z).filter((id) => !(id in z.wahlen));
}

function aufloesen(z: HalbeHalbeZustand): Schrittergebnis<HalbeHalbeZustand> {
  const chips: Record<SpielerId, number> = {};
  for (const g of aktuelle(z)) {
    for (const [id, wert] of Object.entries(werteGruppe(g, z.wahlen).chips)) {
      if (wert > 0) chips[id] = wert;
    }
  }
  return {
    zustand: { ...z, schritt: 'aufloesung', verlauf: [...z.verlauf, chips] },
    chips,
  };
}

/** Für alle sichtbar: Gruppen und Töpfe, wer gewählt hat; die Karten erst in der Auflösung. */
export function ansicht(z: HalbeHalbeZustand) {
  const aufgeloest = z.schritt === 'aufloesung';
  return {
    schritt: z.schritt,
    runde: z.runde + 1,
    anzahl: z.gruppen.length,
    gruppen: aktuelle(z).map((g) => ({
      spieler: g,
      topf: topf(g),
      ...(aufgeloest ? werteGruppe(g, z.wahlen) : {}),
    })),
    /** Wer noch wählen muss (Lobby: alle anderen warten). */
    offen: halbeHalbe.schritt(z).offen,
    gewaehlt: Object.keys(z.wahlen),
    /** Aufgedeckte Karten, erst in der Auflösung. */
    karten: aufgeloest ? z.wahlen : ({} as Record<SpielerId, Wahl>),
    verlauf: z.verlauf,
  };
}

export const halbeHalbe: Minispiel<HalbeHalbeZustand, HalbeHalbeAktion> = {
  id: 'halbeHalbe',
  saeule: 'bluff',
  minSpieler: 3,
  langsam: true,
  einstieg: false,
  geheimeSchluessel: ['wahlen'],

  inhaltsbedarf: () => 0,

  start(kontext, _inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    return {
      modus: kontext.modus,
      teilnehmer,
      gruppen: loseGruppen(teilnehmer, HALBE_HALBE.runden, zufall),
      runde: 0,
      schritt: 'verhandeln',
      wahlen: {},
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
    if (z.schritt === 'waehlen') {
      const offen = offene(z);
      return {
        name: z.modus === 'lobby' ? `waehlen-${z.runde}` : `waehlen-${z.runde}-${offen[0] ?? ''}`,
        // Am einen Handy verdeckt reihum, in der Lobby alle gleichzeitig.
        offen: z.modus === 'lobby' ? offen : offen.slice(0, 1),
        geheim: true,
        timerMs: HALBE_HALBE.waehlenMs,
      };
    }
    return { name: `${z.schritt}-${z.runde}`, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'verhandelt':
        if (z.schritt !== 'verhandeln') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'waehlen' } });
      case 'waehlen': {
        if (z.schritt !== 'waehlen') return fehler('falscher-schritt');
        if (!halbeHalbe.schritt(z).offen.includes(aktion.spieler)) return fehler('nicht-offen');
        if (aktion.wahl !== 'teilen' && aktion.wahl !== 'nehmen') return fehler('wahl-ungueltig');
        const neu = { ...z, wahlen: { ...z.wahlen, [aktion.spieler]: aktion.wahl } };
        return erfolg(offene(neu).length === 0 ? aufloesen(neu) : { zustand: neu });
      }
      case 'zeitAbgelaufen': {
        if (z.schritt === 'verhandeln') {
          // Lobby: Die Zeit läuft nur beim Host ab (`ablauf`), er schickt dann „weiter“.
          return z.modus === 'lobby'
            ? fehler('falscher-schritt')
            : erfolg({ zustand: { ...z, schritt: 'waehlen' } });
        }
        if (z.schritt !== 'waehlen') return fehler('falscher-schritt');
        // Wer nicht wählt, teilt (jeder nur für sich).
        if (!halbeHalbe.schritt(z).offen.includes(aktion.spieler)) return fehler('nicht-offen');
        const neu = { ...z, wahlen: { ...z.wahlen, [aktion.spieler]: 'teilen' as const } };
        return erfolg(offene(neu).length === 0 ? aufloesen(neu) : { zustand: neu });
      }
      case 'weiter':
        // Lobby: Die Verhandlungszeit des Hosts ist um (`ablauf`).
        if (z.schritt === 'verhandeln' && z.modus === 'lobby') {
          return erfolg({ zustand: { ...z, schritt: 'waehlen' } });
        }
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({
          zustand:
            z.runde + 1 < z.gruppen.length
              ? { ...z, runde: z.runde + 1, schritt: 'verhandeln', wahlen: {} }
              : { ...z, schritt: 'fertig' },
        });
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const wahlen = { ...z.wahlen };
    delete wahlen[spieler];
    const neu: HalbeHalbeZustand = { ...z, teilnehmer, wahlen };
    if (z.schritt === 'waehlen' && offene(neu).length === 0) return aufloesen(neu);
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('durchgaenge', z.runde, z.gruppen.length),

  statistik: () => ({}),

  posten(z) {
    if (z.schritt !== 'aufloesung') return null;
    const liste: Record<SpielerId, Posten[]> = {};
    for (const g of aktuelle(z)) {
      const { ausgang, chips } = werteGruppe(g, z.wahlen);
      for (const id of g) {
        const betrag = chips[id] ?? 0;
        if (betrag > 0)
          liste[id] = [{ art: ausgang === 'geteilt' ? 'geteilt' : 'genommen', betrag }];
      }
    }
    return liste;
  },

  ablauf(z) {
    if (z.modus !== 'lobby' || z.schritt !== 'verhandeln') return null;
    return { name: `verhandeln-${z.runde}`, timerMs: HALBE_HALBE.verhandelnMs };
  },

  oeffentlich: ansicht,

  privat(z, spieler) {
    return spieler in z.wahlen && z.schritt === 'waehlen' ? { meineWahl: z.wahlen[spieler] } : {};
  },

  /** Lobby: Fremde Karten bleiben bis zur Auflösung beim Host. */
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
      // Wer schon gewählt hat, steht als „teilen“ da, damit niemand fremde Karten sieht.
      wahlen: aufgeloest
        ? z.wahlen
        : {
            ...Object.fromEntries(Object.keys(z.wahlen).map((id) => [id, 'teilen' as Wahl])),
            ...(spieler ? nurEigene(z.wahlen, spieler) : {}),
          },
    };
  },

  zufallsAktion(z, _kontext, zufall) {
    const wurf = zufall.zahl();
    if (z.schritt === 'verhandeln') {
      if (wurf < 0.5) return { typ: 'verhandelt' };
      return z.modus === 'lobby' ? { typ: 'weiter' } : { typ: 'zeitAbgelaufen', spieler: '' };
    }
    if (z.schritt === 'waehlen') {
      const id = halbeHalbe.schritt(z).offen[0] ?? '';
      if (wurf < 0.1) return { typ: 'zeitAbgelaufen', spieler: id };
      return { typ: 'waehlen', spieler: id, wahl: zufall.zahl() < 0.5 ? 'teilen' : 'nehmen' };
    }
    return { typ: 'weiter' };
  },
};
