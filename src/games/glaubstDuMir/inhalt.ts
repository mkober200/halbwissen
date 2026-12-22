import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/**
 * Behauptungen für „Glaubst du mir?“ (Aufbau wie SPEC 6.6): behauptung, wahr, erklaerung, quelle.
 */
export const behauptungEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('glaubstDuMir'),
  behauptung: z.string().min(10),
  /** Dieselbe Behauptung als Nebensatz für „Es stimmt, dass …“ (ohne „dass“ und ohne Punkt). */
  dass: z.string().min(5),
  wahr: z.boolean(),
  erklaerung: z.string().min(10),
  quelle: z.string().min(1),
});

export type BehauptungEintrag = z.infer<typeof behauptungEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type Behauptung = Pick<BehauptungEintrag, 'id' | 'behauptung' | 'wahr' | 'erklaerung'> &
  Partial<Pick<BehauptungEintrag, 'quelle' | 'stand' | 'dass'>>;
