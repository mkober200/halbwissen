/**
 * In die App gebündelte Startinhalte (SPEC 17.8): Der Ein-Handy-Modus funktioniert damit
 * ab dem ersten Start offline. Jede neue Datei unter /content muss hier eingetragen werden;
 * ein Test prüft das.
 */
import finale001 from '../../content/finale/paket-001.json';
import handAufsHerz001 from '../../content/handAufsHerz/paket-001.json';
import schaetzWette001 from '../../content/schaetzWette/paket-001.json';
import wahrOderUnsinn001 from '../../content/wahrOderUnsinn/paket-001.json';
import wellenlaenge001 from '../../content/wellenlaenge/paket-001.json';
import werVonUns001 from '../../content/werVonUns/paket-001.json';
import { type InhaltsSpiel, SPIEL_SCHEMAS } from './registry';
import type { Pools } from './ziehen';

/** Pfad relativ zu /content → Inhalt. */
export const GEBUENDELTE_DATEIEN: Readonly<Record<string, unknown>> = {
  'finale/paket-001.json': finale001,
  'handAufsHerz/paket-001.json': handAufsHerz001,
  'schaetzWette/paket-001.json': schaetzWette001,
  'wahrOderUnsinn/paket-001.json': wahrOderUnsinn001,
  'wellenlaenge/paket-001.json': wellenlaenge001,
  'werVonUns/paket-001.json': werVonUns001,
};

/**
 * Liest alle gebündelten Dateien und behält nur gültige Einträge. Ungültige fallen hier
 * still heraus; `npm run content:validate` meldet sie schon vor dem Bauen.
 */
export function ladeGebuendeltePools(): Pools {
  const pools = Object.fromEntries(
    Object.keys(SPIEL_SCHEMAS).map((spiel) => [spiel, [] as unknown[]]),
  ) as Record<InhaltsSpiel, unknown[]>;
  for (const [pfad, daten] of Object.entries(GEBUENDELTE_DATEIEN)) {
    const spiel = pfad.split('/')[0] as InhaltsSpiel;
    const schema = SPIEL_SCHEMAS[spiel];
    if (!schema || !Array.isArray(daten)) continue;
    for (const eintrag of daten) {
      const ergebnis = schema.safeParse(eintrag);
      if (ergebnis.success) pools[spiel].push(ergebnis.data);
    }
  }
  return pools as unknown as Pools;
}
