import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/** Anzahl der Treffer (Platz 1 bis 10) und der Nieten (Platz 11 bis 13) pro Liste. */
export const TREFFER = 10;
export const NIETEN = 3;

/** Ein Platz der Liste: Rang 1 bis 13 und der Text auf der Kachel. */
export const kachelPlatzSchema = z.object({
  rang: z
    .number()
    .int()
    .min(1)
    .max(TREFFER + NIETEN),
  /** Kurz, weil er auf einer Kachel steht. */
  antwort: z.string().min(1).max(24),
});

/**
 * Inhalt von „Knapp daneben“ (DECISIONS.md „Knapp daneben: Ablauf und Sonderfälle“): eine
 * Rangliste mit 13 Plätzen. Platz 1 bis 10 sind Treffer, Platz 11 bis 13 die Nieten (knapp
 * daneben). `titel` nennt die 10, wonach sortiert ist und, wo sich etwas ändert, den Stand.
 * Eigene Listen, keine aus der Top-10-Liste, damit dort nichts verraten wird.
 */
export const knappDanebenEintragSchema = basisEintragSchema
  .extend({
    spiel: z.literal('knappDaneben'),
    titel: z.string().min(10).max(90),
    stand: z.number().int().min(1900).max(2026),
    eintraege: z.array(kachelPlatzSchema).length(TREFFER + NIETEN),
    quelle: z.string().min(1),
  })
  .refine(
    (e) => e.eintraege.every((p, i) => p.rang === i + 1),
    'Plätze 1 bis 13 in der richtigen Reihenfolge',
  )
  .refine(
    (e) =>
      new Set(e.eintraege.map((p) => p.antwort.trim().toLowerCase())).size === e.eintraege.length,
    'Jede Kachel nur einmal',
  );

export type KnappDanebenEintrag = z.infer<typeof knappDanebenEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type KdListe = Pick<KnappDanebenEintrag, 'id' | 'titel' | 'stand' | 'eintraege'>;
