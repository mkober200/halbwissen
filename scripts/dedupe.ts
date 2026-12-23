/**
 * npm run content:dedupe [-- --entfernen]
 * Findet zu ähnliche Einträge im selben Minispiel (SPEC 17.9 Schritt 3).
 * Ohne Option: nur melden, Exit-Code 1 bei Dubletten.
 * Mit --entfernen: den jeweils späteren Eintrag aus seiner Datei löschen.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { findeDubletten, type Vergleichbar } from '../src/content/dubletten';
import { INHALT, leseInhaltsdateien } from './inhaltsdateien';

type Roh = {
  id?: unknown;
  spiel?: unknown;
  frage?: unknown;
  thema?: unknown;
  behauptung?: unknown;
  ereignis?: unknown;
  titel?: unknown;
  loesung?: unknown;
  begriff?: unknown;
  fragen?: unknown;
  eintraege?: unknown;
};

/** Der Text, den die Spieler sehen. */
function textVon(eintrag: Roh): string {
  // Fachgebiet: das Thema und die Texte seiner Fragen.
  const fragen = Array.isArray(eintrag.fragen)
    ? eintrag.fragen.map((f: { frage?: unknown }) => f?.frage)
    : [];
  // Knapp daneben: Viele Titel folgen demselben Muster („Die ersten 10 Studioalben von …“); erst
  // die Kacheln zeigen, ob es wirklich dieselbe Liste ist.
  const kacheln =
    eintrag.spiel === 'knappDaneben' && Array.isArray(eintrag.eintraege)
      ? eintrag.eintraege.map((p: { antwort?: unknown }) => p?.antwort)
      : [];
  return [
    eintrag.thema,
    eintrag.frage,
    eintrag.behauptung,
    eintrag.ereignis,
    eintrag.titel,
    eintrag.loesung,
    // Erfundene Wahrheit: der gezeigte Begriff.
    eintrag.begriff,
    ...fragen,
    ...kacheln,
  ]
    .filter((t) => typeof t === 'string')
    .join(' ');
}

const entfernen = process.argv.includes('--entfernen');
const { dateien } = leseInhaltsdateien();
// Höher oder tiefer erzeugt seine Paare per Skript; dort gibt es keine Dubletten, weil jedes
// Paar (`paar`) nur einmal vorkommt (Test in hoeherOderTieferPaare.test.ts). Alle Paare einer
// Reihe haben dieselbe Frage und wären hier sonst „ähnlich“.
// Umrisse & Flaggen wird ebenfalls aus Geodaten erzeugt (scripts/umrisse.ts): Umriss und Flagge
// desselben Landes haben absichtlich dieselbe Lösung.
// Exot: dasselbe Thema kommt mit mehreren Buchstaben vor („Tier mit K“, „Tier mit S“); dass jede
// Kombination nur einmal da ist, prüft src/games/exot/inhalt.test.ts.
const SELBST_ERZEUGT = ['hoeherOderTiefer', 'umrisseFlaggen', 'exot'];
const eintraege: Vergleichbar[] = dateien.flatMap((datei) =>
  Array.isArray(datei.daten) && !SELBST_ERZEUGT.includes(String(datei.spiel))
    ? (datei.daten as Roh[]).map((e) => ({
        id: String(e.id),
        spiel: String(e.spiel),
        text: textVon(e),
      }))
    : [],
);

const dubletten = findeDubletten(eintraege);
for (const d of dubletten) {
  console.log(`  ${d.erster} ≈ ${d.zweiter} (${Math.round(d.aehnlichkeit * 100)} %)`);
}

if (dubletten.length === 0) {
  console.log(`Dubletten geprüft: ${eintraege.length} Einträge, keine Dubletten.`);
} else if (entfernen) {
  const weg = new Set(dubletten.map((d) => d.zweiter));
  for (const datei of dateien) {
    if (!Array.isArray(datei.daten)) continue;
    const rest = (datei.daten as Roh[]).filter((e) => !weg.has(String(e.id)));
    if (rest.length !== datei.daten.length) {
      writeFileSync(join(INHALT, datei.pfad), `${JSON.stringify(rest, null, 2)}\n`);
    }
  }
  console.log(`${weg.size} Einträge entfernt.`);
} else {
  console.error(
    `\n${dubletten.length} Dubletten. Mit „npm run content:dedupe -- --entfernen“ löschen.`,
  );
  process.exit(1);
}
