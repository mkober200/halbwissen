/**
 * Insider-Paket (DECISIONS.md „Insider-Paket: eigene Fragen der Runde“): Die Gruppe schreibt
 * eigene Fragen für Wer von uns …?, Ganz ehrlich und eigene Behauptungen für Glaubst du mir?.
 * Sie liegen nur auf diesem Handy, gehören zur Vollversion und kommen in der Partie vor den
 * fertigen Fragen dran.
 */
import { z } from 'zod';

import type { Pools } from './ziehen';

/** Spiele, für die man eigene Fragen schreiben kann. */
export const EIGENE_SPIELE = ['werVonUns', 'handAufsHerz', 'glaubstDuMir'] as const;
export type EigenesSpiel = (typeof EIGENE_SPIELE)[number];

/** Mindestlänge wie bei den fertigen Fragen (Schemas der Spiele). */
export const EIGENE_TEXT_MIN = 10;
export const EIGENE_TEXT_MAX = 140;
/** Mehr braucht keine Runde; schützt den Speicher. */
export const EIGENE_HOECHSTENS = 300;

/** Kürzel der Einträge: „eig-000001“. Passt zum ID-Muster der Inhalte. */
const ID_PRAEFIX = 'eig-';

const eigeneFrageSchema = z.object({
  /** Fortlaufende Nummer, bleibt beim Löschen anderer Fragen gleich (für „schon gespielt“). */
  nr: z.number().int().min(1).max(999999),
  spiel: z.enum(EIGENE_SPIELE),
  text: z.string().trim().min(EIGENE_TEXT_MIN).max(EIGENE_TEXT_MAX),
  /** Nur bei Glaubst du mir?: stimmt die Behauptung? */
  wahr: z.boolean().optional(),
  /** Nur mit dem 18+-Schalter. */
  ab18: z.boolean(),
});

export type EigeneFrage = z.infer<typeof eigeneFrageSchema>;

/** Liest gespeicherte Fragen; kaputte Einträge fallen einzeln weg. */
export const eigeneFragenSchema = z
  .array(z.unknown())
  .transform((roh) =>
    roh.flatMap((eintrag) => {
      const ergebnis = eigeneFrageSchema.safeParse(eintrag);
      return ergebnis.success ? [ergebnis.data] : [];
    }),
  )
  .catch([]);

export function eigeneId(nr: number): string {
  return `${ID_PRAEFIX}${String(nr).padStart(6, '0')}`;
}

export function istEigen(id: string): boolean {
  return id.startsWith(ID_PRAEFIX);
}

/** Bereinigt den Text: Leerzeichen am Rand weg, mehrere Leerzeichen zu einem. */
export function bereinigeText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export type NeueFrage = Pick<EigeneFrage, 'spiel' | 'text' | 'ab18'> & { wahr?: boolean };

/** Ist die Eingabe gültig? Glaubst du mir? braucht „stimmt“ oder „Unsinn“. */
export function istGueltig(neu: NeueFrage): boolean {
  const laenge = bereinigeText(neu.text).length;
  if (laenge < EIGENE_TEXT_MIN || laenge > EIGENE_TEXT_MAX) return false;
  return neu.spiel !== 'glaubstDuMir' || neu.wahr !== undefined;
}

/** Hängt eine neue Frage an. Ungültiges oder mehr als erlaubt ändert nichts. */
export function fuegeHinzu(liste: readonly EigeneFrage[], neu: NeueFrage): EigeneFrage[] {
  if (!istGueltig(neu) || liste.length >= EIGENE_HOECHSTENS) return [...liste];
  const nr = liste.reduce((hoechste, f) => Math.max(hoechste, f.nr), 0) + 1;
  const frage: EigeneFrage = {
    nr,
    spiel: neu.spiel,
    text: bereinigeText(neu.text),
    ab18: neu.ab18,
    ...(neu.spiel === 'glaubstDuMir' ? { wahr: neu.wahr } : {}),
  };
  return [...liste, frage];
}

export function entferne(liste: readonly EigeneFrage[], nr: number): EigeneFrage[] {
  return liste.filter((f) => f.nr !== nr);
}

/** Texte, die bei eigenen Behauptungen in der Auflösung stehen (aus /src/i18n). */
export type EigeneTexte = { erklaerung: string; quelle: string };

/** Die eigenen Fragen als Inhaltseinträge, wie sie die Spiele aus den Pools ziehen. */
export function alsEintraege(liste: readonly EigeneFrage[], texte: EigeneTexte) {
  return liste.map((f) => {
    const basis = {
      id: eigeneId(f.nr),
      spiel: f.spiel,
      kategorie: 'Kurioses' as const,
      schwierigkeit: 2 as const,
      altersstufe: f.ab18 ? ('erwachsen' as const) : ('standard' as const),
      sprache: 'de' as const,
      tags: ['paket:insider'],
      version: 1,
    };
    return f.spiel === 'glaubstDuMir'
      ? {
          ...basis,
          behauptung: f.text,
          wahr: f.wahr ?? true,
          erklaerung: texte.erklaerung,
          quelle: texte.quelle,
        }
      : { ...basis, frage: f.text };
  });
}

/** Mischt die eigenen Fragen in die Pools ihrer Spiele. */
export function mitEigenen(pools: Pools, liste: readonly EigeneFrage[], texte: EigeneTexte): Pools {
  if (liste.length === 0) return pools;
  const eintraege = alsEintraege(liste, texte);
  const neu: Record<string, readonly unknown[]> = { ...pools };
  for (const spiel of EIGENE_SPIELE) {
    const eigene = eintraege.filter((e) => e.spiel === spiel);
    if (eigene.length > 0) neu[spiel] = [...(pools[spiel] ?? []), ...eigene];
  }
  return neu as unknown as Pools;
}
