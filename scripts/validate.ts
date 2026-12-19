/**
 * npm run content:validate
 * Prüft alle Inhaltsdateien unter /content gegen die Schemas (SPEC 17.8, 17.9).
 * Der Ordner /content/_review (unsichere Einträge für den Nutzer) wird übersprungen.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import { pruefeInhalte, type Inhaltsdatei } from '../src/content/validate';

const INHALT = join(__dirname, '..', 'content');

function sammleJsonDateien(ordner: string): string[] {
  return readdirSync(ordner).flatMap((name) => {
    if (name === '_review' || name.startsWith('.')) return [];
    const pfad = join(ordner, name);
    if (statSync(pfad).isDirectory()) return sammleJsonDateien(pfad);
    return name.endsWith('.json') ? [pfad] : [];
  });
}

const lesefehler: string[] = [];
const dateien: Inhaltsdatei[] = [];

for (const pfad of sammleJsonDateien(INHALT)) {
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

const { anzahlProSpiel, fehler } = pruefeInhalte(dateien);
const alleFehler = [...lesefehler, ...fehler];
const gesamt = Object.values(anzahlProSpiel).reduce((summe, anzahl) => summe + anzahl, 0);

for (const [spiel, anzahl] of Object.entries(anzahlProSpiel).sort()) {
  console.log(`  ${spiel}: ${anzahl}`);
}

if (alleFehler.length > 0) {
  console.error(`\n${alleFehler.length} Fehler in den Inhalten:`);
  for (const meldung of alleFehler) console.error(`  ${meldung}`);
  process.exit(1);
}

console.log(`Inhalte geprüft: ${gesamt} Einträge in ${dateien.length} Dateien, alles gültig.`);
