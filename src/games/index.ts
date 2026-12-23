/** Alle gebauten Minispiele. Kommen mit jeder Phase dazu (SPEC 20). */
import type { BasisAktion, Minispiel } from '../engine/minispiel';
import type { SpielId } from '../engine/typen';
import { buchstabensalat } from './buchstabensalat/logic';
import { chipturm } from './chipturm/logic';
import { fachgebiet } from './fachgebiet/logic';
import { glaubstDuMir } from './glaubstDuMir/logic';
import { handAufsHerz } from './handAufsHerz/logic';
import { hoeherOderTiefer } from './hoeherOderTiefer/logic';
import { innereUhr } from './innereUhr/logic';
import { kennstDuMich } from './kennstDuMich/logic';
import { merkDirDas } from './merkDirDas/logic';
import { reaktion } from './reaktion/logic';
import { schaetzWette } from './schaetzWette/logic';
import { werVonUns } from './werVonUns/logic';
import { wundertuete } from './wundertuete/logic';
import { ruhigeHand } from './ruhigeHand/logic';
import { topZehn } from './topZehn/logic';
import { knappDaneben } from './knappDaneben/logic';
import { exot } from './exot/logic';
import { einerMeinung } from './einerMeinung/logic';
import { erfundeneWahrheit } from './erfundeneWahrheit/logic';
import { fuenfHinweise } from './fuenfHinweise/logic';
import { ichTrauMirDasZu } from './ichTrauMirDasZu/logic';
import { halbeHalbe } from './halbeHalbe/logic';
import { derTopf } from './derTopf/logic';
import { umrisseFlaggen } from './umrisseFlaggen/logic';
import { summen } from './summen/logic';
import { geraeuschemacher } from './geraeuschemacher/logic';
import { zeitstrahl } from './zeitstrahl/logic';

/** Minispiel ohne festgelegte Typen, für die Engine, die alle gleich behandelt. */
export type BeliebigesMinispiel = Minispiel<any, { typ: string } | BasisAktion, any>;

export const MINISPIELE: Readonly<Record<SpielId, BeliebigesMinispiel>> = {
  schaetzWette,
  werVonUns,
  innereUhr,
  glaubstDuMir,
  handAufsHerz,
  fachgebiet,
  kennstDuMich,
  hoeherOderTiefer,
  wundertuete,
  chipturm,
  reaktion,
  merkDirDas,
  buchstabensalat,
  ruhigeHand,
  zeitstrahl,
  summen,
  umrisseFlaggen,
  topZehn,
  knappDaneben,
  exot,
  erfundeneWahrheit,
  einerMeinung,
  fuenfHinweise,
  ichTrauMirDasZu,
  halbeHalbe,
  derTopf,
  geraeuschemacher,
};

export const SPIEL_IDS = Object.keys(MINISPIELE) as SpielId[];
