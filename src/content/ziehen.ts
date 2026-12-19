/**
 * Inhalte ziehen ohne Wiederholung (SPEC 17.7): zuerst Ungesehenes, gemischt nach Kategorie
 * und Schwierigkeit. Erst wenn ein Pool leer ist, kommt zurück, was am längsten her ist.
 * Nur Einträge der eingestellten Altersstufe und darunter (SPEC 15.3). Einträge genau dieser
 * Stufe kommen zuerst, damit sich jede Stufe nach ihr anfühlt (DECISIONS.md).
 */
import type { InhaltsQuelle } from '../engine/partie';
import type { Zufall } from '../engine/zufall';
import { ALTERSSTUFEN, type BasisEintrag } from './schema';
import type { InhaltsSpiel } from './registry';

export type Altersstufe = (typeof ALTERSSTUFEN)[number];

/** Eintrags-ID → Zeitpunkt, zu dem er zuletzt angezeigt wurde. */
export type Gesehen = Readonly<Record<string, number>>;

export type Poolauswahl = {
  anzahl: number;
  ausgeschlossen: ReadonlySet<string>;
  gesehen: Gesehen;
  altersstufe: Altersstufe;
  zufall: Zufall;
};

type Ziehbar = Pick<BasisEintrag, 'id' | 'kategorie' | 'schwierigkeit' | 'altersstufe'>;

export function erlaubtFuer(stufe: Altersstufe, eintrag: Ziehbar): boolean {
  return ALTERSSTUFEN.indexOf(eintrag.altersstufe) <= ALTERSSTUFEN.indexOf(stufe);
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

export function ziehe<T extends Ziehbar>(pool: readonly T[], a: Poolauswahl): T[] {
  const erlaubt = pool.filter((e) => erlaubtFuer(a.altersstufe, e) && !a.ausgeschlossen.has(e.id));
  const ungesehen = a.zufall.mischen(erlaubt.filter((e) => a.gesehen[e.id] === undefined));
  const eigeneStufe = ungesehen.filter((e) => e.altersstufe === a.altersstufe);
  const auswahl = abwechslungsreich(eigeneStufe, a.anzahl);
  if (auswahl.length < a.anzahl) {
    const darunter = ungesehen.filter((e) => e.altersstufe !== a.altersstufe);
    auswahl.push(...abwechslungsreich(darunter, a.anzahl - auswahl.length));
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

/** Spiele ohne eigenen Pool ziehen aus dem eines anderen (DECISIONS.md). */
const GETEILTE_POOLS: Readonly<Record<string, InhaltsSpiel>> = {
  stechen: 'schaetzWette',
  glaubstDuMir: 'wahrOderUnsinn',
};

/**
 * Die Inhaltsquelle für eine Partie. Das Stechen zieht aus Schätz & Wette, „Glaubst du mir?“
 * aus Wahr oder Unsinn. Was eine Partie schon benutzt, ist ausgeschlossen.
 */
export function inhaltsQuelle(
  pools: Pools,
  gesehen: Gesehen,
  altersstufe: Altersstufe,
): InhaltsQuelle {
  return (wofuer, anzahl, ausgeschlossen, zufall) => {
    const spiel = GETEILTE_POOLS[wofuer] ?? wofuer;
    const pool = (pools as Partial<Record<string, readonly Ziehbar[]>>)[spiel] ?? [];
    return ziehe(pool, { anzahl, ausgeschlossen, gesehen, altersstufe, zufall });
  };
}
