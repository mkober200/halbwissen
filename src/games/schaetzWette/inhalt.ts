import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/** Inhalt von Schätz & Wette (SPEC 6.1): frage, antwort (Zahl), einheit, zusatzfakt?, quelle, stand?. */
export const schaetzEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('schaetzWette'),
  frage: z.string().min(10),
  // Mindestens zweistellig, damit man schätzen muss (DECISIONS.md).
  antwort: z.number().min(10),
  // Keine Jahreszahlen: Ein Jahr kann man wissen statt schätzen (DECISIONS.md).
  einheit: z
    .string()
    .min(1)
    .refine(
      (einheit) => !/^jahr(eszahl)?$/i.test(einheit.trim()),
      'Keine Jahreszahlen als Antwort',
    ),
  zusatzfakt: z.string().min(1).optional(),
  quelle: z.string().min(1),
});

export type SchaetzEintrag = z.infer<typeof schaetzEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type SchaetzFrage = Pick<SchaetzEintrag, 'id' | 'frage' | 'antwort' | 'einheit'> &
  Partial<Pick<SchaetzEintrag, 'zusatzfakt' | 'quelle' | 'stand'>>;
