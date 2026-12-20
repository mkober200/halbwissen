import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/**
 * Inhalt von Zeitstrahl (SPEC 6.2): ein Ereignis mit Jahr. `ereignis` ist kurz und ohne
 * Jahreszahl, damit es auf eine Karte passt. Jahre vor Christus sind negativ (−44 = 44 v. Chr.).
 */
export const zeitstrahlEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('zeitstrahl'),
  ereignis: z
    .string()
    .min(8)
    .max(90)
    .refine((text) => !/\b\d{3,4}\b/.test(text), 'Keine Jahreszahl im Ereignis'),
  jahr: z.number().int().min(-3000).max(2026),
  zusatz: z.string().min(1).max(140).optional(),
  quelle: z.string().min(1),
});

export type ZeitstrahlEintrag = z.infer<typeof zeitstrahlEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type Ereignis = Pick<ZeitstrahlEintrag, 'id' | 'ereignis' | 'jahr'> &
  Partial<Pick<ZeitstrahlEintrag, 'zusatz'>>;
