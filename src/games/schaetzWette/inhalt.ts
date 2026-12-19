import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/** Inhalt von Schätz & Wette (SPEC 6.1): frage, antwort (Zahl), einheit, zusatzfakt?, quelle, stand?. */
export const schaetzEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('schaetzWette'),
  frage: z.string().min(10),
  antwort: z.number().nonnegative(),
  einheit: z.string().min(1),
  zusatzfakt: z.string().min(1).optional(),
  quelle: z.string().min(1),
});

export type SchaetzEintrag = z.infer<typeof schaetzEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type SchaetzFrage = Pick<SchaetzEintrag, 'id' | 'frage' | 'antwort' | 'einheit'> &
  Partial<Pick<SchaetzEintrag, 'zusatzfakt' | 'quelle' | 'stand'>>;
