import { z } from 'zod';

import { basisEintragSchema } from '../../content/schema';

/** Eine gültige Antwort und weitere erlaubte Schreibweisen (Mehrzahl, andere Namen). */
export const exotAntwortSchema = z.object({
  antwort: z.string().min(2).max(40),
  aliase: z.array(z.string().min(2).max(40)).max(6),
});

/** Erster Buchstabe für den Vergleich mit dem Anfangsbuchstaben: Ä zählt als A, Š als S usw. */
export function anfangsbuchstabe(text: string): string {
  return text.trim().normalize('NFD').charAt(0).toLocaleUpperCase('de');
}

/** Beginnt eines der Wörter mit dem Buchstaben? („Johann Sebastian Bach“ passt zu B.) */
export function hatWortMit(text: string, buchstabe: string): boolean {
  return text
    .split(/[\s\-/]+/)
    .filter(Boolean)
    .some((wort) => anfangsbuchstabe(wort) === buchstabe);
}

/**
 * Inhalt von Exot (SPEC 6.5, 17.4): eine Aufgabe aus Thema und Anfangsbuchstabe („Tier mit K“)
 * mit mindestens 15 gültigen Antworten. `thema` steht so auf dem Bildschirm („Tier“, „Stadt in
 * Deutschland“), `kategorie` ist die allgemeine Inhaltskategorie für die Abwechslung.
 */
export const exotEintragSchema = basisEintragSchema
  .extend({
    spiel: z.literal('exot'),
    thema: z.string().min(3).max(40),
    buchstabe: z.string().regex(/^[A-Z]$/, 'Ein Großbuchstabe A bis Z'),
    antworten: z.array(exotAntwortSchema).min(15).max(80),
  })
  .refine(
    (e) => e.antworten.every((a) => anfangsbuchstabe(a.antwort) === e.buchstabe),
    'Jede Antwort beginnt mit dem Buchstaben der Aufgabe',
  )
  .refine(
    (e) => e.antworten.every((a) => a.aliase.every((alias) => hatWortMit(alias, e.buchstabe))),
    'Jeder Alias enthält ein Wort mit dem Buchstaben der Aufgabe (sonst kann er nie zählen)',
  );

export type ExotEintrag = z.infer<typeof exotEintragSchema>;

/** Was die Spiellogik von einem Eintrag braucht. */
export type Aufgabe = Pick<ExotEintrag, 'id' | 'thema' | 'buchstabe' | 'antworten'>;
