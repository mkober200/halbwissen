import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/** Inhalt von Wer von uns …? (SPEC 6.11): frage, altersstufe. Strikte Regeln in SPEC 17.3. */
export const werVonUnsEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('werVonUns'),
  frage: z.string().min(10),
});

export type WerVonUnsEintrag = z.infer<typeof werVonUnsEintragSchema>;
/** Tags nur, damit pikante Fragen markiert werden können (DECISIONS.md). */
export type WerVonUnsFrage = Pick<WerVonUnsEintrag, 'id' | 'frage'> &
  Partial<Pick<WerVonUnsEintrag, 'tags'>>;
