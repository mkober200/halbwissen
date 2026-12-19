/**
 * npm run sim [anzahl]
 * Bot-Simulation (SPEC 20, Phase 2): spielt viele zufällige Partien mit 3–12 Bots.
 * Endet mit Exit-Code 1 bei einem Hänger oder einer verletzten Regel.
 */
import { simuliere } from '../src/engine/simulation';

const anzahl = Number(process.argv[2] ?? 1000);
const start = Date.now();
const ergebnis = simuliere(anzahl);
const dauer = ((Date.now() - start) / 1000).toFixed(1);

console.log(`Partien: ${ergebnis.partien} (${dauer} s)`);
console.log(`Schritte: ${ergebnis.schritte}, davon abgelehnte Eingaben: ${ergebnis.abgelehnt}`);
console.log(`Partien mit Stechen: ${ergebnis.stechen}`);

if (ergebnis.fehler.length > 0) {
  console.error(`\n${ergebnis.fehler.length} Fehler:`);
  for (const f of ergebnis.fehler.slice(0, 50)) console.error(`  ${f}`);
  process.exit(1);
}
console.log('Alle Partien ohne Fehler beendet.');
