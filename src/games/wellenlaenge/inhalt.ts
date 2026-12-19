import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/** Inhalt von Wellenlänge (SPEC 6.12): pol_links, pol_rechts. Das Ziel kommt vom Zufall. */
export const skalaEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('wellenlaenge'),
  pol_links: z.string().min(2),
  pol_rechts: z.string().min(2),
});

export type SkalaEintrag = z.infer<typeof skalaEintragSchema>;
export type Skala = Pick<SkalaEintrag, 'id' | 'pol_links' | 'pol_rechts'>;
