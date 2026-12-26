import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/**
 * Inhalt von Fünf Hinweise (DECISIONS.md „Fünf Hinweise: Ablauf und Sonderfälle“): eine
 * Lösung (Person, Ort oder Ding) und genau 5 Hinweise vom schweren zum leichten. Kein Hinweis
 * nennt die Lösung selbst. `aliase` sind andere richtige Schreibweisen.
 */
export const fuenfHinweiseEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('fuenfHinweise'),
  art: z.enum(['person', 'ort', 'tier', 'ding']),
  loesung: z.string().min(2).max(40),
  aliase: z.array(z.string().min(2).max(40)).max(6),
  hinweise: z.array(z.string().min(10).max(120)).length(5),
  quelle: z.string().min(1),
  /** „Gut zu wissen“: kurze Aufklärung, erscheint erst bei der Auflösung. */
  zusatz: z.string().min(1).max(140).optional(),
});

export type FuenfHinweiseEintrag = z.infer<typeof fuenfHinweiseEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type Raetsel = Pick<FuenfHinweiseEintrag, 'id' | 'art' | 'loesung' | 'aliase' | 'hinweise'> &
  Partial<Pick<FuenfHinweiseEintrag, 'zusatz'>>;
