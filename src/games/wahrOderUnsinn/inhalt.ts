import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/**
 * Inhalt von Wahr oder Unsinn (SPEC 6.6): behauptung, wahr, erklaerung, quelle.
 * „Glaubst du mir?“ zieht aus demselben Pool (DECISIONS.md).
 */
export const behauptungEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('wahrOderUnsinn'),
  behauptung: z.string().min(10),
  wahr: z.boolean(),
  erklaerung: z.string().min(10),
  quelle: z.string().min(1),
});

export type BehauptungEintrag = z.infer<typeof behauptungEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type Behauptung = Pick<BehauptungEintrag, 'id' | 'behauptung' | 'wahr' | 'erklaerung'> &
  Partial<Pick<BehauptungEintrag, 'quelle' | 'stand'>>;
