import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/**
 * Inhalt des Finales (SPEC 7): thema, frage, optionen[4], richtig, erklaerung, quelle.
 * Schwierigkeit 1 bis 3 wie überall (DECISIONS „Schwierigkeit Leicht, Mittel, Schwer“).
 */
export const finaleEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('finale'),
  thema: z.string().min(2),
  frage: z.string().min(10),
  optionen: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1), z.string().min(1)]),
  richtig: z.number().int().min(0).max(3),
  erklaerung: z.string().min(10),
  quelle: z.string().min(1),
});

export type FinaleEintrag = z.infer<typeof finaleEintragSchema>;
export type FinaleFrage = Pick<
  FinaleEintrag,
  'id' | 'thema' | 'frage' | 'optionen' | 'richtig' | 'erklaerung'
> &
  Partial<Pick<FinaleEintrag, 'quelle'>>;
