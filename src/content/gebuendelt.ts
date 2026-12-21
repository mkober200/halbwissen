/**
 * In die App gebündelte Startinhalte (SPEC 17.8): Der Ein-Handy-Modus funktioniert damit
 * ab dem ersten Start offline. Jede neue Datei unter /content muss hier eingetragen werden;
 * ein Test prüft das.
 */
import fachgebiet001 from '../../content/fachgebiet/paket-001.json';
import fachgebiet002 from '../../content/fachgebiet/paket-002.json';
import finale001 from '../../content/finale/paket-001.json';
import finale002 from '../../content/finale/paket-002.json';
import glaubstDuMir001 from '../../content/glaubstDuMir/paket-001.json';
import glaubstDuMir002 from '../../content/glaubstDuMir/paket-002.json';
import handAufsHerz001 from '../../content/handAufsHerz/paket-001.json';
import handAufsHerz002 from '../../content/handAufsHerz/paket-002.json';
import handAufsHerz003 from '../../content/handAufsHerz/paket-003.json';
import hoeherOderTiefer001 from '../../content/hoeherOderTiefer/paket-001.json';
import kennstDuMich001 from '../../content/kennstDuMich/paket-001.json';
import kennstDuMich002 from '../../content/kennstDuMich/paket-002.json';
import schaetzWette001 from '../../content/schaetzWette/paket-001.json';
import schaetzWette002 from '../../content/schaetzWette/paket-002.json';
import werVonUns001 from '../../content/werVonUns/paket-001.json';
import werVonUns002 from '../../content/werVonUns/paket-002.json';
import werVonUns003 from '../../content/werVonUns/paket-003.json';
import zeitstrahl001 from '../../content/zeitstrahl/paket-001.json';
import zeitstrahl002 from '../../content/zeitstrahl/paket-002.json';
import summen001 from '../../content/summen/paket-001.json';
import summen002 from '../../content/summen/paket-002.json';
import emojiRaetsel001 from '../../content/emojiRaetsel/paket-001.json';
import topZehn001 from '../../content/topZehn/paket-001.json';
import exot001 from '../../content/exot/paket-001.json';
import exot002 from '../../content/exot/paket-002.json';
import einerMeinung001 from '../../content/einerMeinung/paket-001.json';
import einerMeinung002 from '../../content/einerMeinung/paket-002.json';
import fuenfHinweise001 from '../../content/fuenfHinweise/paket-001.json';
import fuenfHinweise002 from '../../content/fuenfHinweise/paket-002.json';
import ichTrauMirDasZu001 from '../../content/ichTrauMirDasZu/paket-001.json';
import ichTrauMirDasZu002 from '../../content/ichTrauMirDasZu/paket-002.json';
import erfundeneWahrheit001 from '../../content/erfundeneWahrheit/paket-001.json';
import umrisseFlaggen001 from '../../content/umrisseFlaggen/paket-001.json';
import { type InhaltsSpiel, SPIEL_SCHEMAS } from './registry';
import type { Pools } from './ziehen';

/** Pfad relativ zu /content → Inhalt. */
export const GEBUENDELTE_DATEIEN: Readonly<Record<string, unknown>> = {
  'fachgebiet/paket-001.json': fachgebiet001,
  'fachgebiet/paket-002.json': fachgebiet002,
  'finale/paket-001.json': finale001,
  'finale/paket-002.json': finale002,
  'glaubstDuMir/paket-001.json': glaubstDuMir001,
  'glaubstDuMir/paket-002.json': glaubstDuMir002,
  'handAufsHerz/paket-001.json': handAufsHerz001,
  'handAufsHerz/paket-002.json': handAufsHerz002,
  'handAufsHerz/paket-003.json': handAufsHerz003,
  'hoeherOderTiefer/paket-001.json': hoeherOderTiefer001,
  'kennstDuMich/paket-001.json': kennstDuMich001,
  'kennstDuMich/paket-002.json': kennstDuMich002,
  'schaetzWette/paket-001.json': schaetzWette001,
  'schaetzWette/paket-002.json': schaetzWette002,
  'werVonUns/paket-001.json': werVonUns001,
  'werVonUns/paket-002.json': werVonUns002,
  'werVonUns/paket-003.json': werVonUns003,
  'zeitstrahl/paket-001.json': zeitstrahl001,
  'zeitstrahl/paket-002.json': zeitstrahl002,
  'summen/paket-001.json': summen001,
  'summen/paket-002.json': summen002,
  'emojiRaetsel/paket-001.json': emojiRaetsel001,
  'umrisseFlaggen/paket-001.json': umrisseFlaggen001,
  'topZehn/paket-001.json': topZehn001,
  'exot/paket-001.json': exot001,
  'exot/paket-002.json': exot002,
  'erfundeneWahrheit/paket-001.json': erfundeneWahrheit001,
  'einerMeinung/paket-001.json': einerMeinung001,
  'einerMeinung/paket-002.json': einerMeinung002,
  'fuenfHinweise/paket-001.json': fuenfHinweise001,
  'fuenfHinweise/paket-002.json': fuenfHinweise002,
  'ichTrauMirDasZu/paket-001.json': ichTrauMirDasZu001,
  'ichTrauMirDasZu/paket-002.json': ichTrauMirDasZu002,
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
