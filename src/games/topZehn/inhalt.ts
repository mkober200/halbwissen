import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/** Ein Platz der Liste: Rang 1 bis 10, die Antwort und weitere erlaubte Schreibweisen. */
export const platzSchema = z.object({
  rang: z.number().int().min(1).max(10),
  antwort: z.string().min(1).max(40),
  aliase: z.array(z.string().min(1).max(40)).max(8),
});

/**
 * Inhalt der Top-10-Liste (SPEC 6.4): eine Rangliste mit genau 10 Plätzen. `titel` sagt, wonach
 * sortiert ist („Die 10 größten Städte Deutschlands nach Einwohnern“), `stand` ist das Jahr der
 * Daten (Pflicht, weil sich Ranglisten ändern).
 */
export const topZehnEintragSchema = basisEintragSchema
  .extend({
    spiel: z.literal('topZehn'),
    titel: z.string().min(10).max(90),
    stand: z.number().int().min(1900).max(2026),
    eintraege: z.array(platzSchema).length(10),
    quelle: z.string().min(1),
  })
  .refine(
    (e) => e.eintraege.every((p, i) => p.rang === i + 1),
    'Plätze 1 bis 10 in der richtigen Reihenfolge',
  );

export type TopZehnEintrag = z.infer<typeof topZehnEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type Liste = Pick<TopZehnEintrag, 'id' | 'titel' | 'stand' | 'eintraege'>;
