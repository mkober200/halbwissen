/**
 * npm run content:hoeher-oder-tiefer
 * Erzeugt die Vergleiche für „Höher oder tiefer“ aus /data/hoeherOderTiefer (SPEC 17.4) und
 * schreibt sie nach content/hoeherOderTiefer/paket-001.json. Bestehende IDs bleiben erhalten.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { erzeugePaare, leseCsv, type Reihe } from '../src/content/hoeherOderTieferPaare';
import type { HoeherOderTieferEintrag } from '../src/games/hoeherOderTiefer/inhalt';

const DATEN = join(__dirname, '..', 'data', 'hoeherOderTiefer');
const ZIEL = join(__dirname, '..', 'content', 'hoeherOderTiefer', 'paket-001.json');

const reihen = JSON.parse(readFileSync(join(DATEN, 'reihen.json'), 'utf8')) as Reihe[];
const daten = reihen.map((reihe) => {
  const datei = `${reihe.reihe}.csv`;
  return { reihe, werte: leseCsv(readFileSync(join(DATEN, datei), 'utf8'), datei) };
});
const bestehend = existsSync(ZIEL)
  ? (JSON.parse(readFileSync(ZIEL, 'utf8')) as HoeherOderTieferEintrag[])
  : [];
const eintraege = erzeugePaare(daten, bestehend);
writeFileSync(ZIEL, `${JSON.stringify(eintraege, null, 2)}\n`);

const zaehle = (f: (e: HoeherOderTieferEintrag) => string) =>
  Object.entries(
    eintraege.reduce<Record<string, number>>((m, e) => ({ ...m, [f(e)]: (m[f(e)] ?? 0) + 1 }), {}),
  )
    .map(([k, v]) => `${k} ${v}`)
    .join(', ');
console.log(`Vergleiche: ${eintraege.length} (vorher ${bestehend.length})`);
console.log(`  Altersstufe: ${zaehle((e) => e.altersstufe)}`);
console.log(`  Schwierigkeit: ${zaehle((e) => String(e.schwierigkeit))}`);
console.log(`  Reihen: ${zaehle((e) => e.reihe)}`);
