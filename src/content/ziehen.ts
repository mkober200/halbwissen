/**
 * Inhalte ziehen ohne Wiederholung (SPEC 17.7): zuerst Ungesehenes, gemischt nach Kategorie
 * und Schwierigkeit. Erst wenn ein Pool leer ist, kommt zurück, was am längsten her ist.
 *
 * Schwierigkeit und 18+-Schalter (SPEC 15.3, DECISIONS.md „Schwierigkeit: Spielstart,
 * 18+-Schalter und Skill-Spiele“): In Spielen mit Stufen kommt zuerst die gewählte Stufe, dann
 * Mittel, dann der Rest. Einträge der Altersstufe „erwachsen“ kommen nur mit 18+-Schalter; bei
 * Wer von uns …? und Ganz ehrlich kommen sie dann zuerst, damit sich 18+ danach anfühlt.
 * Noch davor kommen die eigenen Fragen der Runde (DECISIONS.md „Insider-Paket: eigene Fragen
 * der Runde“).
 */
import type { InhaltsQuelle } from '../engine/partie';
import type { Schwierigkeit } from '../engine/minispiel';
import type { Zufall } from '../engine/zufall';
import { istEigen } from './eigene';
import type { BasisEintrag } from './schema';
import type { InhaltsSpiel } from './registry';

/** Was beim Spielstart gewählt wird: Schwierigkeit und 18+-Schalter. */
export type Spielstufe = { schwierigkeit: Schwierigkeit; ab18: boolean };

/** Eintrags-ID → Zeitpunkt, zu dem er zuletzt angezeigt wurde. */
export type Gesehen = Readonly<Record<string, number>>;

export type Poolauswahl = {
  anzahl: number;
  ausgeschlossen: ReadonlySet<string>;
  gesehen: Gesehen;
  stufe: Spielstufe;
  /** Spiel mit Stufen (Wissensspiele): gewählte Stufe zuerst, dann Mittel. */
  mitStufen?: boolean;
  /** Mit 18+-Schalter kommen „erwachsen“-Einträge zuerst (Wer von uns …?, Ganz ehrlich). */
  frechZuerst?: boolean;
  zufall: Zufall;
};

type Ziehbar = Pick<BasisEintrag, 'id' | 'kategorie' | 'schwierigkeit' | 'altersstufe'>;

/** Einträge der Altersstufe „erwachsen“ gibt es nur mit 18+-Schalter. */
export function erlaubtFuer(stufe: Spielstufe, eintrag: Ziehbar): boolean {
  return stufe.ab18 || eintrag.altersstufe !== 'erwachsen';
}

/** Wählt aus gemischten Kandidaten so, dass Kategorien und Schwierigkeiten abwechseln. */
function abwechslungsreich<T extends Ziehbar>(kandidaten: T[], anzahl: number): T[] {
  const rest = [...kandidaten];
  const auswahl: T[] = [];
  const kategorien = new Map<string, number>();
  const stufen = new Map<number, number>();
  while (auswahl.length < anzahl && rest.length > 0) {
    let besterIndex = 0;
    let besteWertung = Infinity;
    rest.forEach((e, i) => {
      const wertung = 2 * (kategorien.get(e.kategorie) ?? 0) + (stufen.get(e.schwierigkeit) ?? 0);
      if (wertung < besteWertung) {
        besteWertung = wertung;
        besterIndex = i;
      }
    });
    const [gewaehlt] = rest.splice(besterIndex, 1) as [T];
    auswahl.push(gewaehlt);
    kategorien.set(gewaehlt.kategorie, (kategorien.get(gewaehlt.kategorie) ?? 0) + 1);
    stufen.set(gewaehlt.schwierigkeit, (stufen.get(gewaehlt.schwierigkeit) ?? 0) + 1);
  }
  return auswahl;
}

/** Rang beim Ziehen, kleiner kommt zuerst. */
function rang(e: Ziehbar, a: Poolauswahl): number {
  const stufenRang = !a.mitStufen
    ? 0
    : e.schwierigkeit === a.stufe.schwierigkeit
      ? 0
      : e.schwierigkeit === 2
        ? 1
        : 2;
  const frech = a.frechZuerst && a.stufe.ab18 && e.altersstufe !== 'erwachsen' ? 1 : 0;
  // Eigene Fragen der Runde (Insider-Paket) kommen vor allen fertigen dran.
  const fertig = istEigen(e.id) ? 0 : 1;
  return fertig * 10 + stufenRang * 2 + frech;
}

export function ziehe<T extends Ziehbar>(pool: readonly T[], a: Poolauswahl): T[] {
  const erlaubt = pool.filter((e) => erlaubtFuer(a.stufe, e) && !a.ausgeschlossen.has(e.id));
  const ungesehen = a.zufall.mischen(erlaubt.filter((e) => a.gesehen[e.id] === undefined));
  const auswahl: T[] = [];
  const raenge = [...new Set(ungesehen.map((e) => rang(e, a)))].sort((x, y) => x - y);
  for (const r of raenge) {
    if (auswahl.length >= a.anzahl) break;
    const gruppe = ungesehen.filter((e) => rang(e, a) === r);
    auswahl.push(...abwechslungsreich(gruppe, a.anzahl - auswahl.length));
  }
  if (auswahl.length < a.anzahl) {
    const amLaengstenHer = erlaubt
      .filter((e) => a.gesehen[e.id] !== undefined)
      .sort(
        (x, y) =>
          (a.gesehen[x.id] as number) - (a.gesehen[y.id] as number) || (x.id < y.id ? -1 : 1),
      );
    auswahl.push(...amLaengstenHer.slice(0, a.anzahl - auswahl.length));
  }
  return auswahl;
}

export type Pools = { readonly [S in InhaltsSpiel]: readonly Ziehbar[] };

/** Spiele, deren Einträge keine Wissens-Schwierigkeit haben (Fragen über die Runde). */
const OHNE_STUFEN: ReadonlySet<string> = new Set([
  'werVonUns',
  'handAufsHerz',
  'kennstDuMich',
  'einerMeinung',
]);

/** Spiele, bei denen der 18+-Schalter frechere Fragen bringt. */
const FRECHE_SPIELE: ReadonlySet<string> = new Set(['werVonUns', 'handAufsHerz']);

/** Spiele ohne eigenen Pool ziehen aus dem eines anderen (DECISIONS.md). */
const GETEILTE_POOLS: Readonly<Record<string, InhaltsSpiel>> = {
  stechen: 'schaetzWette',
};

/**
 * Die Inhaltsquelle für eine Partie. Das Stechen zieht aus Schätz & Wette. Was eine Partie
 * schon benutzt, ist ausgeschlossen.
 */
export function inhaltsQuelle(pools: Pools, gesehen: Gesehen, stufe: Spielstufe): InhaltsQuelle {
  return (wofuer, anzahl, ausgeschlossen, zufall, nurStufe) => {
    const spiel = GETEILTE_POOLS[wofuer] ?? wofuer;
    const alle = (pools as Partial<Record<string, readonly Ziehbar[]>>)[spiel] ?? [];
    // Finale: nur diese Stufe. Ist sie aufgebraucht, kommen ihre ältesten Fragen wieder, nie
    // eine andere Stufe (DECISIONS.md „Finale: Einsatz, Schwierigkeit, drei Fragen“).
    const pool = nurStufe === undefined ? alle : alle.filter((e) => e.schwierigkeit === nurStufe);
    return ziehe(pool, {
      anzahl,
      ausgeschlossen,
      gesehen,
      stufe,
      mitStufen: !OHNE_STUFEN.has(spiel),
      frechZuerst: FRECHE_SPIELE.has(spiel),
      zufall,
    });
  };
}
