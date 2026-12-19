/** Welches Schema für welches Minispiel gilt (SPEC 17.8). Neue Minispiele tragen sich hier ein. */
import type { z } from 'zod';

import { finaleEintragSchema } from '../games/finale/inhalt';
import { handAufsHerzEintragSchema } from '../games/handAufsHerz/inhalt';
import { schaetzEintragSchema } from '../games/schaetzWette/inhalt';
import { behauptungEintragSchema } from '../games/wahrOderUnsinn/inhalt';
import { skalaEintragSchema } from '../games/wellenlaenge/inhalt';
import { werVonUnsEintragSchema } from '../games/werVonUns/inhalt';

export const SPIEL_SCHEMAS = {
  schaetzWette: schaetzEintragSchema,
  werVonUns: werVonUnsEintragSchema,
  wahrOderUnsinn: behauptungEintragSchema,
  handAufsHerz: handAufsHerzEintragSchema,
  wellenlaenge: skalaEintragSchema,
  finale: finaleEintragSchema,
} as const satisfies Record<string, z.ZodType>;

export type InhaltsSpiel = keyof typeof SPIEL_SCHEMAS;
