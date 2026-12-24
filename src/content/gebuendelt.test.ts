import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { neuePartie } from '../engine/partie';
import { Zufall } from '../engine/zufall';
import { GEBUENDELTE_DATEIEN, ladeGebuendeltePools } from './gebuendelt';
import { istRuhend } from './ruhend';
import { inhaltsQuelle } from './ziehen';

const INHALT = join(__dirname, '../../content');

function alleDateien(ordner: string): string[] {
  return readdirSync(ordner).flatMap((name) => {
    if (name === '_review' || name.startsWith('.')) return [];
    const pfad = join(ordner, name);
    if (statSync(pfad).isDirectory()) return alleDateien(pfad);
    return name.endsWith('.json') ? [relative(INHALT, pfad)] : [];
  });
}

describe('Gebündelte Inhalte (SPEC 17.8)', () => {
  it('enthält jede Inhaltsdatei unter /content', () => {
    expect(Object.keys(GEBUENDELTE_DATEIEN).sort()).toEqual(alleDateien(INHALT).sort());
  });

  it('lädt mindestens 50 gültige Einträge pro Spiel (SPEC 17.2, Entwicklung)', () => {
    const pools = ladeGebuendeltePools();
    for (const pool of Object.values(pools)) expect(pool.length).toBeGreaterThanOrEqual(50);
  });

  it('reicht für eine Partie mit echten Inhalten', () => {
    const quelle = inhaltsQuelle(ladeGebuendeltePools(), {}, { schwierigkeit: 2, ab18: false });
    const partie = neuePartie({
      modus: 'einHandy',
      laenge: 'lang',
      spieler: ['Ana', 'Ben', 'Cem'].map((name, i) => ({ id: `s${i}`, name, avatar: null })),
      seed: 1,
      inhalte: quelle,
    });
    expect(partie.ok).toBe(true);
    if (!partie.ok) return;
    // Ganz ehrlich braucht 4 Spieler. Lang hat 15 Runden, es gibt mehr Spiele: alle aus der
    // Liste, keines doppelt.
    const moeglich = [
      'buchstabensalat',
      'chipturm',
      'fachgebiet',
      'finale',
      'glaubstDuMir',
      'hoeherOderTiefer',
      'innereUhr',
      'kennstDuMich',
      'merkDirDas',
      'reaktion',
      'ruhigeHand',
      'schaetzWette',
      'topZehn',
      'knappDaneben',
      'exot',
      'erfundeneWahrheit',
      'einerMeinung',
      'fuenfHinweise',
      'ichTrauMirDasZu',
      'halbeHalbe',
      'derTopf',
      'umrisseFlaggen',
      'summen',
      'geraeuschemacher',
      'werVonUns',
      'wundertuete',
      'zeitstrahl',
    ];
    const plan = partie.wert.plan.map((p) => p.id);
    // Lang: 10 Runden mit Finale (Lars 22.12.2026).
    expect(plan).toHaveLength(10);
    expect(new Set(plan).size).toBe(10);
    expect(plan).toContain('finale');
    for (const id of plan) expect(moeglich).toContain(id);
    expect(partie.wert.stechenFragen).toHaveLength(3);
    // Keine Frage doppelt in der Partie, auch nicht im Stechen.
    const ids = [...partie.wert.plan.flatMap((p) => p.inhalte), ...partie.wert.stechenFragen].map(
      (e) => e.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('zeigt ohne 18+-Schalter keine Fragen für Erwachsene, mit Schalter zuerst die frechen', () => {
    const ohne = inhaltsQuelle(ladeGebuendeltePools(), {}, { schwierigkeit: 1, ab18: false });
    const gezogen = ohne('werVonUns', 100, new Set(), new Zufall(1)) as unknown as {
      altersstufe: string;
    }[];
    expect(gezogen.length).toBe(100);
    expect(gezogen.every((e) => e.altersstufe !== 'erwachsen')).toBe(true);
    const mit = inhaltsQuelle(ladeGebuendeltePools(), {}, { schwierigkeit: 1, ab18: true });
    const frech = mit('werVonUns', 20, new Set(), new Zufall(1)) as unknown as {
      altersstufe: string;
    }[];
    expect(frech.every((e) => e.altersstufe === 'erwachsen')).toBe(true);
  });

  it('zieht in jeder Stufe zuerst Fragen dieser Stufe', () => {
    for (const schwierigkeit of [1, 2, 3] as const) {
      const quelle = inhaltsQuelle(ladeGebuendeltePools(), {}, { schwierigkeit, ab18: false });
      for (const spiel of ['schaetzWette', 'fachgebiet', 'finale', 'zeitstrahl'] as const) {
        const gezogen = quelle(spiel, 20, new Set(), new Zufall(1)) as unknown as {
          schwierigkeit: number;
        }[];
        expect(gezogen.every((e) => e.schwierigkeit === schwierigkeit)).toBe(true);
      }
    }
  });
});

describe('Zusatzpakete (DECISIONS „Zusatzpakete der Vollversion“)', () => {
  const mitPaket = (pools: Record<string, readonly { tags: readonly string[] }[]>) =>
    Object.values(pools)
      .flat()
      .filter((e) => e.tags.some((t) => t.startsWith('paket:'))).length;

  it('lässt Paket-Einträge ohne Vollversion weg', () => {
    expect(mitPaket(ladeGebuendeltePools() as never)).toBe(0);
  });

  it('nimmt mit Vollversion alle Paket-Einträge auf, außer ruhenden', () => {
    const roh = Object.values(GEBUENDELTE_DATEIEN)
      .flat()
      .filter((e) => (e as { tags?: string[] }).tags?.some((t) => t.startsWith('paket:')))
      .filter((e) => !istRuhend(e as { tags?: string[] })).length;
    expect(mitPaket(ladeGebuendeltePools({ vollversion: true }) as never)).toBe(roh);
  });
});

describe('Ruhende Einträge (DECISIONS.md „Glaubst du mir?: immer ‚Es stimmt, dass …‘“)', () => {
  const alle = Object.values(GEBUENDELTE_DATEIEN).flat() as {
    id: string;
    spiel: string;
    tags: string[];
    dass?: string;
  }[];

  it('kommen nie in einen Pool, bleiben aber mit ihrer ID im Inhalt', () => {
    const ruhend = alle.filter((e) => istRuhend(e));
    expect(ruhend.length).toBeGreaterThan(100);
    const pools = ladeGebuendeltePools({ vollversion: true }) as unknown as Record<
      string,
      readonly { id: string }[]
    >;
    const imPool = new Set(
      Object.values(pools)
        .flat()
        .map((e) => e.id),
    );
    for (const e of ruhend) expect(imPool.has(e.id)).toBe(false);
  });

  it('Glaubst du mir?: keine gezogene Behauptung enthält selbst eine Verneinung', () => {
    // Ausnahmen: die Verneinung steht nur in einem Titel oder Zitat.
    const zitat = new Set([
      'wou-000392',
      'wou-915031',
      'wou-911044',
      'wou-919013',
      'wou-918043',
      'wou-918044',
    ]);
    const verneint = /\b(nicht|nichts|kein\w*|nie|niemals|niemand\w*|nirgends|nirgendwo|weder)\b/i;
    const pools = ladeGebuendeltePools({ vollversion: true }) as unknown as Record<
      string,
      readonly { id: string; dass: string }[]
    >;
    const treffer = pools.glaubstDuMir!.filter((e) => verneint.test(e.dass) && !zitat.has(e.id));
    expect(treffer.map((e) => e.id)).toEqual([]);
  });
});
