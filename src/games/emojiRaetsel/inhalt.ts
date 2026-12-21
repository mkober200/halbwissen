import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/** Was gesucht ist (SPEC 6.17). Heißt nicht `kategorie`, weil das Feld schon belegt ist. */
export const RAETSEL_ARTEN = [
  'film',
  'serie',
  'sprichwort',
  'ort',
  'beruf',
  'lied',
  'maerchen',
] as const;

/** Eine Folge aus Emojis, ohne Buchstaben und Ziffern. */
const NUR_EMOJIS =
  /^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|\p{Emoji_Modifier}|\u200d|\ufe0f)+$/u;

/**
 * Inhalt des Emoji-Rätsels (SPEC 6.17): 2 bis 6 Emojis, die Lösung und weitere richtige
 * Schreibweisen. Die Emojis zeigt die App als Twemoji-Bilder (SPEC 17.5).
 */
export const emojiRaetselEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('emojiRaetsel'),
  emojis: z
    .string()
    .min(2)
    .max(60)
    .refine((s) => NUR_EMOJIS.test(s) && !/[0-9#*]/.test(s), 'Nur Emojis'),
  loesung: z.string().min(2).max(60),
  aliase: z.array(z.string().min(2).max(60)).max(8),
  art: z.enum(RAETSEL_ARTEN),
  quelle: z.string().min(1).optional(),
});

export type EmojiRaetselEintrag = z.infer<typeof emojiRaetselEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type EmojiRaetsel = Pick<EmojiRaetselEintrag, 'id' | 'emojis' | 'loesung' | 'art'> & {
  /** Weitere richtige Antworten; in der Lobby gelten sie beim Eintippen. */
  aliase?: readonly string[];
};
