import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/**
 * Inhalt von „Kennst du mich?“ (DECISIONS.md): eine Entweder-oder-Frage über einen selbst mit
 * genau zwei Antworten. Keine Fakten, darum ohne Quelle.
 */
export const kennstDuMichEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('kennstDuMich'),
  frage: z.string().min(5),
  optionen: z.tuple([z.string().min(1), z.string().min(1)]),
});

export type KennstDuMichEintrag = z.infer<typeof kennstDuMichEintragSchema>;
export type EntwederOder = Pick<KennstDuMichEintrag, 'id' | 'frage' | 'optionen'>;
