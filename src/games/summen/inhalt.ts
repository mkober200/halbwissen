import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/**
 * Inhalt von Summen (SPEC 6.18): ein bekannter Song mit Titel und Interpret. Keine
 * Audiodateien, keine Liedtexte. `jahrzehnt` ist der Beginn des Jahrzehnts (1980 = 80er),
 * `bekanntheit` 1 = kennt fast jeder, 2 = kennen sehr viele. Weniger bekannte Songs (früher 3)
 * sind gestrichen (DECISIONS.md „Summen: bekannte Songs, neue Vorschläge, fast richtig“).
 */
export const summenEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('summen'),
  titel: z.string().min(1).max(60),
  interpret: z.string().min(1).max(60),
  jahrzehnt: z
    .number()
    .int()
    .min(1700)
    .max(2020)
    .refine((j) => j % 10 === 0, 'Jahrzehnt endet auf 0'),
  bekanntheit: z.union([z.literal(1), z.literal(2)]),
  quelle: z.string().min(1),
});

export type SummenEintrag = z.infer<typeof summenEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type Song = Pick<SummenEintrag, 'id' | 'titel' | 'interpret'>;
