import i18n from '@/i18n';

import { render, screen } from '@testing-library/react-native';

import { KARTEN } from '../games/karten';
import { SpielkartenAnsicht } from './ui/SpielkartenAnsicht';
import {
  istStaffelSpiel,
  kartenChips,
  plaetzeText,
  STAFFEL_SIEGER,
  staffelSatz,
  type StaffelSpiel,
} from './staffelText';

const t = i18n.t.bind(i18n);
const SPIELE = Object.keys(STAFFEL_SIEGER) as StaffelSpiel[];

describe('Chips nach Platz als Text', () => {
  it('zählt die Plätze der Spielerzahl auf und fasst gleiche Beträge zusammen', () => {
    expect(plaetzeText(t, 150, 4)).toBe('1. +150, 2. +75');
    expect(plaetzeText(t, 150, 6)).toBe('1. +150, 2. +90, 3. +45');
    expect(plaetzeText(t, 150, 9)).toBe('1. +150, 2. +110, 3. +75, 4. und 5. je +30');
    expect(plaetzeText(t, 300, 3)).toBe('1. +300, 2. +150');
  });

  it('bildet den Satz genau mit Spielerzahl und allgemein ohne', () => {
    expect(staffelSatz(t, 100, 5)).toBe('Bei 5 Spielern: 1. +100, 2. +60, 3. +30.');
    expect(staffelSatz(t, 100)).toBe('Platz 1 +100, dahinter je nach Spielerzahl weitere Plätze.');
  });

  it.each(SPIELE)('%s: Die Spielkarte enthält den allgemeinen Satz, der ersetzt wird', (id) => {
    const allgemein = staffelSatz(t, STAFFEL_SIEGER[id]);
    expect(t(KARTEN[id].chips)).toContain(allgemein);
    const genau = kartenChips(t, id, 8);
    expect(genau).not.toContain('je nach Spielerzahl');
    expect(genau).toContain(staffelSatz(t, STAFFEL_SIEGER[id], 8));
    // Alles hinter dem Satz (Wetten usw.) bleibt Wort für Wort stehen.
    expect(genau.replace(staffelSatz(t, STAFFEL_SIEGER[id], 8), allgemein)).toBe(
      t(KARTEN[id].chips),
    );
    expect(kartenChips(t, id)).toBe(t(KARTEN[id].chips));
  });

  it('lässt Spiele ohne Chips nach Platz unverändert', () => {
    expect(istStaffelSpiel('schaetzWette')).toBe(false);
    expect(istStaffelSpiel('chipturm')).toBe(true);
    expect(kartenChips(t, 'schaetzWette', 8)).toBe(t(KARTEN.schaetzWette.chips));
    expect(kartenChips(t, 'finale', 5)).toBe(t(KARTEN.finale.chips));
  });

  it('Spielkarte in der Partie zeigt die Chips für die Spielerzahl', async () => {
    await render(<SpielkartenAnsicht id="innereUhr" onLos={() => undefined} spielerzahl={5} />);
    expect(screen.getByText(/Bei 5 Spielern: 1\. \+150, 2\. \+90, 3\. \+45\./)).toBeOnTheScreen();
    expect(screen.queryByText(/je nach Spielerzahl/)).toBeNull();
  });

  it('Spielkarte ohne Spielerzahl (Probierrunde) bleibt allgemein', async () => {
    await render(<SpielkartenAnsicht id="innereUhr" onLos={() => undefined} />);
    expect(screen.getByText(/Platz 1 \+150, dahinter je nach Spielerzahl/)).toBeOnTheScreen();
  });
});
