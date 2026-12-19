/**
 * npm run content:validate
 * Prüft alle Inhaltsdateien unter /content gegen die Schemas (SPEC 17.8, 17.9).
 * Der Ordner /content/_review (unsichere Einträge für den Nutzer) wird übersprungen.
 */
import { SPIEL_SCHEMAS } from '../src/content/registry';
import { pruefeInhalte } from '../src/content/validate';
import { leseInhaltsdateien } from './inhaltsdateien';

const { dateien, lesefehler } = leseInhaltsdateien();
const unbekannt = [...new Set(dateien.map((d) => d.spiel))]
  .filter((spiel) => !(spiel in SPIEL_SCHEMAS))
  .map((spiel) => `${spiel}: Für diesen Ordner gibt es kein Schema in src/content/registry.ts.`);

const { anzahlProSpiel, fehler } = pruefeInhalte(dateien, SPIEL_SCHEMAS);
const alleFehler = [...lesefehler, ...unbekannt, ...fehler];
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
