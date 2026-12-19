import type { z } from 'zod';

import { basisEintragSchema } from './schema';

/** Eine gelesene Inhaltsdatei unter /content/<spiel>/*.json. */
export type Inhaltsdatei = {
  /** Pfad relativ zu /content, nur für Meldungen. */
  pfad: string;
  /** Name des Ordners = ID des Minispiels. */
  spiel: string;
  /** Geparstes JSON. */
  daten: unknown;
};

export type Pruefergebnis = {
  anzahlProSpiel: Record<string, number>;
  fehler: string[];
};

/**
 * Prüft Inhaltsdateien (SPEC 17.8, 17.9): Jede Datei ist ein JSON-Array von Einträgen,
 * jeder Eintrag erfüllt das Basis-Schema und ggf. das Schema seines Minispiels,
 * `spiel` passt zum Ordner, und jede ID kommt nur einmal vor.
 */
export function pruefeInhalte(
  dateien: readonly Inhaltsdatei[],
  spielSchemas: Readonly<Record<string, z.ZodType>> = {},
): Pruefergebnis {
  const anzahlProSpiel: Record<string, number> = {};
  const fehler: string[] = [];
  const gesehen = new Map<string, string>();

  for (const datei of dateien) {
    if (!Array.isArray(datei.daten)) {
      fehler.push(`${datei.pfad}: Die Datei muss ein JSON-Array von Einträgen sein.`);
      continue;
    }

    datei.daten.forEach((eintrag: unknown, index) => {
      const ort = `${datei.pfad}[${index}]`;
      const basis = basisEintragSchema.safeParse(eintrag);
      if (!basis.success) {
        for (const problem of basis.error.issues) {
          fehler.push(`${ort} ${problem.path.join('.') || '(Eintrag)'}: ${problem.message}`);
        }
        return;
      }

      const { id, spiel } = basis.data;
      if (spiel !== datei.spiel) {
        fehler.push(`${ort} spiel: „${spiel}“ passt nicht zum Ordner „${datei.spiel}“.`);
      }

      const spielSchema = spielSchemas[spiel];
      if (spielSchema) {
        const ergebnis = spielSchema.safeParse(eintrag);
        if (!ergebnis.success) {
          for (const problem of ergebnis.error.issues) {
            fehler.push(`${ort} ${problem.path.join('.') || '(Eintrag)'}: ${problem.message}`);
          }
        }
      }

      const frueher = gesehen.get(id);
      if (frueher) {
        fehler.push(`${ort} id: „${id}“ gibt es schon in ${frueher}.`);
      } else {
        gesehen.set(id, ort);
      }

      anzahlProSpiel[spiel] = (anzahlProSpiel[spiel] ?? 0) + 1;
    });
  }

  return { anzahlProSpiel, fehler };
}
