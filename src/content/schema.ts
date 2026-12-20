import { z } from 'zod';

/** Inhaltskategorien (SPEC 17.10). */
export const KATEGORIEN = [
  'Geografie',
  'Geschichte',
  'Natur & Tiere',
  'Wissenschaft & Technik',
  'Sport',
  'Film & Fernsehen',
  'Musik',
  'Essen & Trinken',
  'Sprache & Wörter',
  'Alltag & Deutschland',
  'Kunst & Kultur',
  'Kurioses',
  'Liebe & Flirt',
] as const;

/** Altersstufen (SPEC 15.3). */
export const ALTERSSTUFEN = ['familie', 'standard', 'erwachsen'] as const;

/** Stabile ID: Kürzel des Minispiels, Bindestrich, 6 Ziffern, z. B. „sw-000123“ (SPEC 17.10). */
export const ID_MUSTER = /^[a-z]{2,4}-\d{6}$/;

/** Basisfelder jedes Inhaltseintrags (SPEC 17.10). Spielspezifische Felder ergänzen die Minispiele. */
export const basisEintragSchema = z.object({
  id: z.string().regex(ID_MUSTER, 'ID muss die Form „kürzel-000123“ haben'),
  spiel: z.string().min(1),
  kategorie: z.enum(KATEGORIEN),
  schwierigkeit: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  altersstufe: z.enum(ALTERSSTUFEN),
  sprache: z.literal('de'),
  tags: z.array(z.string().min(1)),
  quelle: z.string().min(1).optional(),
  stand: z.number().int().min(1000).max(9999).optional(),
  version: z.number().int().min(1),
});

export type BasisEintrag = z.infer<typeof basisEintragSchema>;
