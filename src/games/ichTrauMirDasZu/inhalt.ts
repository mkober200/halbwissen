import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';
import { normalisiere } from '../../content/antwort';

/** Eine gültige Antwort und weitere erlaubte Schreibweisen (wie bei Exot). */
export const ichTrauAntwortSchema = z.object({
  antwort: z.string().min(2).max(40),
  aliase: z.array(z.string().min(2).max(40)).max(6),
});

/**
 * Inhalt von Ich trau mir das zu (DECISIONS.md „Ich trau mir das zu: Ablauf und Sonderfälle“):
 * ein Thema mit vielen möglichen Antworten („Automarken“, „Länder in Europa“) und die Liste
 * aller Antworten, gegen die die App prüft. Mindestens 25 Antworten, damit auch hohe Gebote
 * nicht an der Liste scheitern.
 */
export const ichTrauMirDasZuEintragSchema = basisEintragSchema
  .extend({
    spiel: z.literal('ichTrauMirDasZu'),
    thema: z.string().min(3).max(50),
    antworten: z.array(ichTrauAntwortSchema).min(25).max(250),
    quelle: z.string().min(1),
  })
  .refine((e) => {
    const alle = e.antworten.flatMap((a) => [a.antwort, ...a.aliase]).map(normalisiere);
    return new Set(alle).size === alle.length;
  }, 'Keine Antwort und kein Alias doppelt');

export type IchTrauMirDasZuEintrag = z.infer<typeof ichTrauMirDasZuEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type Thema = Pick<IchTrauMirDasZuEintrag, 'id' | 'thema' | 'antworten'>;
