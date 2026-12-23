import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/**
 * Inhalt des Geräuschemachers (DECISIONS.md „Geräuschemacher: Ablauf und Sonderfälle“): ein
 * Geräusch, das der Geräuschemacher ohne Wörter nachmacht. Nur Dinge, die jeder schon gehört
 * hat; die Stufe sagt, wie leicht es sich nachmachen und erraten lässt (Leicht: Tiere und
 * bekannte Dinge, Mittel: Geräte, Fahrzeuge und Tätigkeiten, Schwer: ganze Orte und Lagen).
 */
export const geraeuschemacherEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('geraeuschemacher'),
  begriff: z.string().min(2).max(40),
});

export type GeraeuschemacherEintrag = z.infer<typeof geraeuschemacherEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type Begriff = Pick<GeraeuschemacherEintrag, 'id' | 'begriff'>;
