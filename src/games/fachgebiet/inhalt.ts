import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/** Eine Frage mit vier Antworten, genau eine ist richtig. */
const fachfrageSchema = z.object({
  frage: z.string().min(10),
  optionen: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1), z.string().min(1)]),
  richtig: z.number().int().min(0).max(3),
  /** „Gut zu wissen“: kurze Aufklärung zu dieser Frage, erscheint erst bei der Auflösung. */
  zusatz: z.string().min(1).max(140).optional(),
});

/**
 * Inhalt von Fachgebiet (DECISIONS.md): ein Thema mit genau 3 Fragen zu je 4 Antworten.
 * Das Thema sehen alle vor dem Setzen, die Fragen erst danach.
 */
export const fachgebietEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('fachgebiet'),
  thema: z.string().min(2),
  fragen: z.tuple([fachfrageSchema, fachfrageSchema, fachfrageSchema]),
  quelle: z.string().min(1),
});

export type FachgebietEintrag = z.infer<typeof fachgebietEintragSchema>;
export type Fachfrage = z.infer<typeof fachfrageSchema>;
export type FachgebietThema = Pick<FachgebietEintrag, 'id' | 'thema' | 'fragen'> &
  Partial<Pick<FachgebietEintrag, 'quelle'>>;
