/**
 * Prüft alle Farbpaare, die die App wirklich benutzt, gegen WCAG AA (SPEC 16.2, 18.10).
 * Endet mit Exit-Code 1, wenn ein Paar zu wenig Kontrast hat.
 *
 * Nicht geprüft, weil rein schmückend (die Information steckt im Text daneben oder im
 * Tinten-Umriss): Chip-Gold im Spielchip, Hintergrundfarben der Avatare, Linien, deaktivierte
 * Knöpfe (WCAG nimmt sie aus).
 */
import { kontrast, MINDEST_KONTRAST } from '../src/ui/kontrast';
import {
  akzentFlaeche,
  farben,
  gewaehltFlaeche,
  goldFlaeche,
  kraeftigerRand,
  minusFlaeche,
  plusFlaeche,
  markenChip,
  type Modus,
  neutralFlaeche,
  saeulenFlaeche,
  spieltisch,
  textAufAkzent,
  textAufFlaeche,
  textAufGold,
} from '../src/ui/tokens';

type Art = keyof typeof MINDEST_KONTRAST;
type Paar = { name: string; vorne: string; hinten: string; art: Art };

function paare(modus: Modus): Paar[] {
  const f = farben[modus];
  const liste: Paar[] = [];
  for (const [flaecheName, hinten] of [
    ['Hintergrund', f.hintergrund],
    ['Fläche', f.flaeche],
  ] as const) {
    liste.push(
      { name: `Text auf ${flaecheName}`, vorne: f.text, hinten, art: 'text' },
      { name: `Gedämpfter Text auf ${flaecheName}`, vorne: f.textGedaempft, hinten, art: 'text' },
      { name: `Haupt-Knopf auf ${flaecheName}`, vorne: f.akzent, hinten, art: 'grafik' },
      { name: `Symbol „Richtig“ auf ${flaecheName}`, vorne: f.richtig, hinten, art: 'grafik' },
      { name: `Symbol „Falsch“ auf ${flaecheName}`, vorne: f.falsch, hinten, art: 'grafik' },
    );
    for (const [saeule, farbe] of Object.entries(f.saeule)) {
      liste.push({
        name: `Säule ${saeule} (Symbol, Rahmen) auf ${flaecheName}`,
        vorne: farbe,
        hinten,
        art: 'grafik',
      });
    }
  }
  liste.push(
    // Beschriftung des Haupt-Knopfs: Bricolage Bold 20 pt, zählt als großer Text.
    {
      name: 'Knopf-Beschriftung auf Signalrot',
      vorne: textAufAkzent,
      hinten: f.akzent,
      art: 'grosserText',
    },
    // Logo-Chip: Schriftzug HALBWISSEN in ExtraBold.
    {
      name: 'Logo-Schriftzug auf Chip-Rot',
      vorne: markenChip.weiss,
      hinten: markenChip.rot,
      art: 'grosserText',
    },
    // Chipturm: Schrift und Chips auf dem Filz, der Holzrand auf dem Hintergrund.
    {
      name: 'Schrift auf Spieltisch-Filz',
      vorne: spieltisch.schrift,
      hinten: spieltisch.filz,
      art: 'text',
    },
    {
      name: 'Chip-Einlagen auf Filz',
      vorne: markenChip.weiss,
      hinten: spieltisch.filz,
      art: 'grafik',
    },
    {
      name: 'Holzrand auf Hintergrund',
      vorne: spieltisch.holz,
      hinten: f.hintergrund,
      art: 'grafik',
    },
    {
      name: 'Logo-Schriftzug auf Chip-Schwarz',
      vorne: markenChip.weiss,
      hinten: markenChip.schwarz,
      art: 'text',
    },
  );
  // Neues Design: weiße Schrift auf den Farbflächen (Kopfband) und auf ihren dunkleren Pillen.
  for (const [saeule, flaeche] of Object.entries(saeulenFlaeche)) {
    liste.push(
      {
        name: `Schrift auf Farbfläche ${saeule}`,
        vorne: textAufFlaeche,
        hinten: flaeche.basis,
        art: 'text',
      },
      {
        name: `Schrift auf Pille ${saeule}`,
        vorne: textAufFlaeche,
        hinten: flaeche.kante,
        art: 'text',
      },
    );
  }
  liste.push(
    // Auf Signalrot steht nur große, fette Schrift (Schriftzug, Überschriften).
    {
      name: 'Große Schrift auf Farbfläche Signalrot',
      vorne: textAufFlaeche,
      hinten: akzentFlaeche.basis,
      art: 'grosserText',
    },
    {
      name: 'Schrift auf Pille Signalrot',
      vorne: textAufFlaeche,
      hinten: akzentFlaeche.kante,
      art: 'text',
    },
    {
      name: 'Schrift auf dunkler Farbfläche',
      vorne: textAufFlaeche,
      hinten: neutralFlaeche.basis,
      art: 'text',
    },
    {
      name: 'Schrift auf dunkler Pille',
      vorne: textAufFlaeche,
      hinten: neutralFlaeche.kante,
      art: 'text',
    },
    { name: 'Tinte auf Chip-Gold', vorne: textAufGold, hinten: goldFlaeche.basis, art: 'text' },
    { name: 'Schrift auf Gewinn-Pille', vorne: textAufFlaeche, hinten: plusFlaeche, art: 'text' },
    { name: 'Schrift auf Verlust-Pille', vorne: textAufFlaeche, hinten: minusFlaeche, art: 'text' },
    { name: 'Rand richtige Antwort', vorne: plusFlaeche, hinten: f.flaeche, art: 'grafik' },
    { name: 'Rand falsche Antwort', vorne: minusFlaeche, hinten: f.flaeche, art: 'grafik' },
    {
      name: 'Text auf gewählter Kachel',
      vorne: f.text,
      hinten: gewaehltFlaeche[modus],
      art: 'text',
    },
    {
      name: 'Rand der gewählten Kachel',
      vorne: f.akzent,
      hinten: gewaehltFlaeche[modus],
      art: 'grafik',
    },
    {
      name: 'Kräftiger Rand auf Fläche',
      vorne: kraeftigerRand[modus],
      hinten: f.flaeche,
      art: 'grafik',
    },
    {
      name: 'Kräftiger Rand auf Hintergrund',
      vorne: kraeftigerRand[modus],
      hinten: f.hintergrund,
      art: 'grafik',
    },
  );
  return liste;
}

let fehler = 0;
for (const modus of ['hell', 'dunkel'] as const) {
  console.log(`\n${modus === 'hell' ? 'Hell' : 'Dunkel („Abend“)'}`);
  for (const { name, vorne, hinten, art } of paare(modus)) {
    const wert = kontrast(vorne, hinten);
    const mindest = MINDEST_KONTRAST[art];
    const ok = wert >= mindest;
    if (!ok) fehler += 1;
    console.log(
      `  ${ok ? 'ok    ' : 'FEHLER'} ${wert.toFixed(2).padStart(5)} : 1 (mind. ${mindest})  ${name}  ${vorne} auf ${hinten}`,
    );
  }
}

if (fehler > 0) {
  console.error(`\n${fehler} Farbpaar(e) unter WCAG AA.`);
  process.exit(1);
}
console.log('\nAlle Farbpaare erfüllen WCAG AA.');
