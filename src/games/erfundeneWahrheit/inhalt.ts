import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/**
 * Inhalt von Erfundene Wahrheit (SPEC 6.8, umgebaut nach DECISIONS.md „Erfundene Wahrheit:
 * Fachbegriff, eine Erfindung, ein Köder“): ein echter, seltener Begriff, seine wahre Bedeutung
 * in einem kurzen Satz, zwei falsche Bedeutungen als Köder und eine Erklärung für die Auflösung.
 * `aliase` sind andere Formulierungen der wahren Bedeutung; sie dienen der Prüfung „zu nah an
 * der Wahrheit“.
 */
export const erfundeneWahrheitEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('erfundeneWahrheit'),
  begriff: z.string().min(3).max(40),
  antwort: z.string().min(8).max(90),
  aliase: z.array(z.string().min(3).max(90)).max(4),
  koeder: z.array(z.string().min(8).max(90)).length(2),
  erklaerung: z.string().min(20).max(220),
  quelle: z.string().min(1),
});

export type ErfundeneWahrheitEintrag = z.infer<typeof erfundeneWahrheitEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type Begriff = Pick<
  ErfundeneWahrheitEintrag,
  'id' | 'begriff' | 'antwort' | 'aliase' | 'koeder' | 'erklaerung'
>;
