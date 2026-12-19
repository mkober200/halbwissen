/** Liest alle Inhaltsdateien unter /content (ohne /content/_review). Für die Inhalts-Skripte. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import type { Inhaltsdatei } from '../src/content/validate';

export const INHALT = join(__dirname, '..', 'content');

function sammleJsonDateien(ordner: string): string[] {
  return readdirSync(ordner).flatMap((name) => {
    if (name === '_review' || name.startsWith('.')) return [];
    const pfad = join(ordner, name);
    if (statSync(pfad).isDirectory()) return sammleJsonDateien(pfad);
    return name.endsWith('.json') ? [pfad] : [];
  });
}

export function leseInhaltsdateien(): { dateien: Inhaltsdatei[]; lesefehler: string[] } {
  const lesefehler: string[] = [];
  const dateien: Inhaltsdatei[] = [];
  for (const pfad of sammleJsonDateien(INHALT).sort()) {
    const relativ = relative(INHALT, pfad);
    const spiel = relativ.split(sep)[0] ?? '';
    if (!relativ.includes(sep)) {
      lesefehler.push(`${relativ}: Inhaltsdateien gehören in einen Ordner pro Minispiel.`);
      continue;
    }
    try {
      dateien.push({ pfad: relativ, spiel, daten: JSON.parse(readFileSync(pfad, 'utf8')) });
    } catch (fehler) {
      lesefehler.push(`${relativ}: kein gültiges JSON (${(fehler as Error).message})`);
    }
  }
  return { dateien, lesefehler };
}
