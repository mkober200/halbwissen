import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import de from '../i18n/de.json';
import { KARTEN } from './karten';

const SPEC = readFileSync(join(__dirname, '../../docs/SPEC.md'), 'utf8');
const DECISIONS = readFileSync(join(__dirname, '../../docs/DECISIONS.md'), 'utf8');

/**
 * Liest eine Spielkarte: aus DECISIONS.md, wenn sie dort geändert wurde („Spielkarte „Name“:“,
 * der letzte Eintrag gilt), sonst aus dem Abschnitt der SPEC.
 */
function karteAusSpec(ueberschrift: string, name: string) {
  const marke = `Spielkarte „${name}“:`;
  const geaendert = DECISIONS.lastIndexOf(marke);
  let abschnitt: string;
  if (geaendert >= 0) {
    const zeilen = DECISIONS.slice(geaendert + marke.length)
      .split('\n')
      .slice(1);
    const ende = zeilen.findIndex((z) => !/^\s{4,}- /.test(z));
    abschnitt = zeilen
      .slice(0, ende < 0 ? undefined : ende)
      .map((z) => z.trim())
      .join('\n');
  } else {
    const start = SPEC.indexOf(ueberschrift);
    expect(start).toBeGreaterThanOrEqual(0);
    abschnitt = SPEC.slice(start, SPEC.indexOf('\n---', start));
  }
  const zeile = (prefix: string) =>
    abschnitt
      .split('\n')
      .find((z) => z.startsWith(`- ${prefix}`))
      ?.slice(`- ${prefix}`.length)
      .trim();
  const schritte = zeile('1. ') ? `1. ${zeile('1. ')}` : '';
  return {
    prinzip: zeile('Prinzip: '),
    schritte: schritte.split(/ ?\d\. /).filter(Boolean),
    chips: zeile('Chips: '),
  };
}

const ABSCHNITTE = {
  schaetzWette: '### 6.1 Schätz & Wette',
  werVonUns: '### 6.11 Wer von uns …?',
  innereUhr: '### 6.16 Innere Uhr',
  glaubstDuMir: '',
  handAufsHerz: '',
  fachgebiet: '',
  kennstDuMich: '',
  hoeherOderTiefer: '### 6.3 Höher oder tiefer',
  wundertuete: '',
  chipturm: '',
  reaktion: '',
  merkDirDas: '### 6.21 Merk dir das',
  buchstabensalat: '### 6.22 Buchstabensalat',
  ruhigeHand: '',
  zeitstrahl: '### 6.2 Zeitstrahl',
  summen: '### 6.18 Summen',
  umrisseFlaggen: '### 6.7 Umrisse & Flaggen',
  topZehn: '### 6.4 Top-10-Liste',
  knappDaneben: '',
  exot: '### 6.5 Exot',
  erfundeneWahrheit: '### 6.8 Erfundene Wahrheit',
  einerMeinung: '### 6.13 Einer Meinung',
  fuenfHinweise: '',
  ichTrauMirDasZu: '',
  halbeHalbe: '',
  derTopf: '',
  geraeuschemacher: '',
  finale: '## 7. Finale: Alles auf eine Karte',
} as const;

describe('Spielkarten-Texte (SPEC 10.1: exakt wie in Abschnitt 6 und 7 oder DECISIONS.md)', () => {
  it.each(Object.entries(ABSCHNITTE))('%s', (id, ueberschrift) => {
    const texte = de.spiele[id as keyof typeof ABSCHNITTE];
    const spec = karteAusSpec(ueberschrift, texte.name);
    expect(texte.prinzip).toBe(spec.prinzip);
    expect([texte.schritt1, texte.schritt2, texte.schritt3]).toEqual(spec.schritte);
    expect(texte.chips).toBe(spec.chips);
    expect(KARTEN[id as keyof typeof KARTEN].name).toBe(`spiele.${id}.name`);
  });
});
