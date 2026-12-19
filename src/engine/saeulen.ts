/** Die vier Säulen der Minispiele (SPEC 2, 6). */
export const SAEULEN = ['wissen', 'bluff', 'soziales', 'skill'] as const;

export type Saeule = (typeof SAEULEN)[number];
