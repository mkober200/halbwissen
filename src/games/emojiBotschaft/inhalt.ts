import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/**
 * Inhalt der Emoji-Botschaft (DECISIONS.md „Emoji-Botschaft: Ablauf und Sonderfälle“): ein
 * Begriff, den der Botschafter mit höchstens 3 Emojis beschreibt. Nur Wörter, die jeder kennt;
 * die Stufe sagt, wie leicht er sich mit Emojis zeigen lässt (Leicht: Dinge und Tiere, Mittel:
 * zusammengesetzte Dinge und Tätigkeiten, Schwer: Gefühle, Redewendungen und Abstraktes).
 */
export const emojiBotschaftEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('emojiBotschaft'),
  begriff: z.string().min(2).max(40),
});

export type EmojiBotschaftEintrag = z.infer<typeof emojiBotschaftEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type Begriff = Pick<EmojiBotschaftEintrag, 'id' | 'begriff'>;
