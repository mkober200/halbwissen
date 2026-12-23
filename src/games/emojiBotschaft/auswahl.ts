import daten from '../../../data/emojiBotschaft/auswahl.json';

/** Die Gruppen der Auswahl; die Namen stehen unter `emojiBotschaft.gruppe.<id>`. */
export type GruppeId = 'menschen' | 'natur' | 'essen' | 'dinge' | 'orte' | 'zeichen';

export type Gruppe = { id: GruppeId; emojis: readonly string[] };

/** Die Emojis, aus denen der Botschafter wählt: 6 Gruppen mit je 24. */
export const GRUPPEN: readonly Gruppe[] = daten.gruppen as Gruppe[];

const ALLE = new Set(GRUPPEN.flatMap((g) => g.emojis));

/** Gehört das Emoji zur Auswahl? Nur solche darf eine Botschaft enthalten. */
export const inAuswahl = (emoji: string): boolean => ALLE.has(emoji);
