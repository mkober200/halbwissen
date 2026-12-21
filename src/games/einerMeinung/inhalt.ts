import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/**
 * Inhalt von Einer Meinung (SPEC 6.13): eine offene Frage, auf die viele Leute dasselbe
 * antworten („Was kauft man nachts an der Tanke?“). `synonyme` sind Listen gleichbedeutender
 * Antworten (SPEC: „synonym_hinweise“); stehen zwei Eingaben in derselben Liste, legt die App
 * sie selbst zusammen.
 */
export const einerMeinungEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('einerMeinung'),
  frage: z.string().min(10).max(110),
  synonyme: z.array(z.array(z.string().min(1).max(30)).min(2).max(10)).max(12),
});

export type EinerMeinungEintrag = z.infer<typeof einerMeinungEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type Frage = Pick<EinerMeinungEintrag, 'id' | 'frage' | 'synonyme'>;
