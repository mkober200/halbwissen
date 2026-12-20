import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/** Eine Seite eines Vergleichs: Anzeigename und Wert aus der Datenreihe. */
const seiteSchema = z.object({
  name: z.string().min(1),
  wert: z.number().finite(),
});

/**
 * Inhalt von „Höher oder tiefer“ (SPEC 6.3, 17.4): ein Vergleich aus einer Datenreihe unter
 * /data/hoeherOderTiefer. Erzeugt mit `npm run content:hoeher-oder-tiefer`, nie von Hand.
 * `richtung` sagt, ob der größere (`hoeher`) oder der kleinere Wert (`tiefer`, z. B. „Was ist
 * älter?“ bei Jahreszahlen) richtig ist.
 */
export const hoeherOderTieferEintragSchema = basisEintragSchema
  .extend({
    spiel: z.literal('hoeherOderTiefer'),
    reihe: z.string().min(1),
    /** Die beiden Datenwerte, z. B. „le-001/le-014“. Hält die ID stabil, wenn neu erzeugt wird. */
    paar: z.string().regex(/^[a-z]{2}-\d{3}\/[a-z]{2}-\d{3}$/),
    frage: z.string().min(5),
    richtung: z.enum(['hoeher', 'tiefer']),
    einheit: z.string().min(1),
    a: seiteSchema,
    b: seiteSchema,
    quelle: z.string().min(1),
  })
  .refine((e) => e.a.wert !== e.b.wert, { message: 'Beide Werte sind gleich.' })
  .refine((e) => e.a.name !== e.b.name, { message: 'Beide Namen sind gleich.' });

export type HoeherOderTieferEintrag = z.infer<typeof hoeherOderTieferEintragSchema>;
export type Vergleich = Pick<
  HoeherOderTieferEintrag,
  'id' | 'frage' | 'richtung' | 'einheit' | 'a' | 'b'
> &
  Partial<Pick<HoeherOderTieferEintrag, 'quelle' | 'stand' | 'schwierigkeit'>>;

/** Welche Seite richtig ist. */
export function richtigeSeite(v: Pick<Vergleich, 'a' | 'b' | 'richtung'>): 'a' | 'b' {
  const aGroesser = v.a.wert > v.b.wert;
  return aGroesser === (v.richtung === 'hoeher') ? 'a' : 'b';
}
