/** Welches Schema für welches Minispiel gilt (SPEC 17.8). Neue Minispiele tragen sich hier ein. */
import type { z } from 'zod';

import { fachgebietEintragSchema } from '../games/fachgebiet/inhalt';
import { finaleEintragSchema } from '../games/finale/inhalt';
import { behauptungEintragSchema } from '../games/glaubstDuMir/inhalt';
import { handAufsHerzEintragSchema } from '../games/handAufsHerz/inhalt';
import { hoeherOderTieferEintragSchema } from '../games/hoeherOderTiefer/inhalt';
import { kennstDuMichEintragSchema } from '../games/kennstDuMich/inhalt';
import { schaetzEintragSchema } from '../games/schaetzWette/inhalt';
import { werVonUnsEintragSchema } from '../games/werVonUns/inhalt';
import { exotEintragSchema } from '../games/exot/inhalt';
import { einerMeinungEintragSchema } from '../games/einerMeinung/inhalt';
import { fuenfHinweiseEintragSchema } from '../games/fuenfHinweise/inhalt';
import { ichTrauMirDasZuEintragSchema } from '../games/ichTrauMirDasZu/inhalt';
import { erfundeneWahrheitEintragSchema } from '../games/erfundeneWahrheit/inhalt';
import { topZehnEintragSchema } from '../games/topZehn/inhalt';
import { knappDanebenEintragSchema } from '../games/knappDaneben/inhalt';
import { umrisseFlaggenEintragSchema } from '../games/umrisseFlaggen/inhalt';
import { summenEintragSchema } from '../games/summen/inhalt';
import { zeitstrahlEintragSchema } from '../games/zeitstrahl/inhalt';
import { geraeuschemacherEintragSchema } from '../games/geraeuschemacher/inhalt';

export const SPIEL_SCHEMAS = {
  schaetzWette: schaetzEintragSchema,
  werVonUns: werVonUnsEintragSchema,
  glaubstDuMir: behauptungEintragSchema,
  handAufsHerz: handAufsHerzEintragSchema,
  fachgebiet: fachgebietEintragSchema,
  kennstDuMich: kennstDuMichEintragSchema,
  hoeherOderTiefer: hoeherOderTieferEintragSchema,
  finale: finaleEintragSchema,
  zeitstrahl: zeitstrahlEintragSchema,
  summen: summenEintragSchema,
  umrisseFlaggen: umrisseFlaggenEintragSchema,
  topZehn: topZehnEintragSchema,
  knappDaneben: knappDanebenEintragSchema,
  exot: exotEintragSchema,
  erfundeneWahrheit: erfundeneWahrheitEintragSchema,
  einerMeinung: einerMeinungEintragSchema,
  fuenfHinweise: fuenfHinweiseEintragSchema,
  ichTrauMirDasZu: ichTrauMirDasZuEintragSchema,
  geraeuschemacher: geraeuschemacherEintragSchema,
} as const satisfies Record<string, z.ZodType>;

export type InhaltsSpiel = keyof typeof SPIEL_SCHEMAS;
