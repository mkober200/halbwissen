import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/** Was das Bild zeigt (SPEC 6.7). Inseln fehlen, weil es keine passenden freien Daten gibt. */
export const MOTIVE = ['land', 'bundesland', 'flagge'] as const;

/**
 * Inhalt von Umrisse & Flaggen (SPEC 6.7, 17.4), erzeugt mit `npm run content:umrisse`:
 * Umrisse als SVG-Pfad in einem Feld von 100 × 100 (`pfad`), Flaggen als ganzes SVG (`svg`).
 */
export const umrisseFlaggenEintragSchema = basisEintragSchema
  .extend({
    spiel: z.literal('umrisseFlaggen'),
    motiv: z.enum(MOTIVE),
    /** ISO-3166-Kürzel, z. B. „de“ oder „DE-BY“. */
    code: z.string().min(2).max(6),
    loesung: z.string().min(2).max(60),
    aliase: z.array(z.string().min(2).max(80)).max(12),
    /** Lobby: falsche Antworten zum Antippen, die naheliegendsten zuerst (SPEC 6.7). */
    falsch: z.array(z.string().min(2).max(60)).min(3).max(8),
    pfad: z.string().min(10).optional(),
    svg: z.string().startsWith('<svg').optional(),
    quelle: z.string().min(1),
  })
  .refine((e) => (e.motiv === 'flagge' ? !!e.svg && !e.pfad : !!e.pfad && !e.svg), {
    message: 'Flaggen brauchen `svg`, Umrisse `pfad`',
  });

export type UmrisseFlaggenEintrag = z.infer<typeof umrisseFlaggenEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type Bild = Pick<UmrisseFlaggenEintrag, 'id' | 'motiv' | 'loesung' | 'schwierigkeit'> &
  Partial<Pick<UmrisseFlaggenEintrag, 'pfad' | 'svg' | 'falsch'>>;
