import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/** Inhalt von Ganz ehrlich (DECISIONS.md, ersetzt SPEC 6.14): Ja/Nein-Fragen mit Altersstufe. */
export const handAufsHerzEintragSchema = basisEintragSchema.extend({
  spiel: z.literal('handAufsHerz'),
  frage: z.string().min(10),
});

export type HandAufsHerzEintrag = z.infer<typeof handAufsHerzEintragSchema>;
/** Tags nur, damit pikante Fragen markiert werden können (DECISIONS.md). */
export type HandAufsHerzFrage = Pick<HandAufsHerzEintrag, 'id' | 'frage'> &
  Partial<Pick<HandAufsHerzEintrag, 'tags'>>;
