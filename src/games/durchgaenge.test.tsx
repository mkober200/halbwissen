import '@/i18n';

import { render, screen } from '@testing-library/react-native';

import { SpielkartenAnsicht } from '@/partie/ui/SpielkartenAnsicht';

import { durchgaengeFuer } from './durchgaenge';

describe('Durchgänge auf der Spielkarte (DECISIONS.md „Zweite Testrunde“)', () => {
  it('nennt die Zahl passend zu Spielerzahl und Modus', () => {
    expect(durchgaengeFuer('werVonUns', 4, 'einHandy')).toEqual({ art: 'fragen', anzahl: 3 });
    expect(durchgaengeFuer('werVonUns', 6, 'einHandy')).toEqual({ art: 'fragen', anzahl: 2 });
    expect(durchgaengeFuer('werVonUns', 10, 'einHandy')).toEqual({ art: 'fragen', anzahl: 1 });
    expect(durchgaengeFuer('werVonUns', 4, 'lobby')).toEqual({ art: 'fragen', anzahl: 2 });
    expect(durchgaengeFuer('glaubstDuMir', 4, 'einHandy')).toEqual({ art: 'sprecher', anzahl: 3 });
    expect(durchgaengeFuer('wundertuete', 4, 'einHandy')).toEqual({ art: 'tueten', anzahl: 3 });
  });

  it('sagt nichts, wo die Karte die Zahl schon nennt oder es nur einen Durchgang gibt', () => {
    for (const id of [
      'schaetzWette',
      'emojiRaetsel',
      'halbeHalbe',
      'chipturm',
      'finale',
    ] as const) {
      expect(durchgaengeFuer(id, 4, 'einHandy')).toBeNull();
    }
  });

  it('steht in der Partie vorn im ersten Schritt, außerhalb (ohne Spielerzahl) nicht', async () => {
    const { rerender } = await render(
      <SpielkartenAnsicht id="werVonUns" onLos={() => {}} spielerzahl={4} />,
    );
    expect(screen.getByText('3 Fragen. Frage lesen.')).toBeOnTheScreen();
    await rerender(<SpielkartenAnsicht id="werVonUns" onLos={() => {}} spielerzahl={10} />);
    expect(screen.getByText('1 Frage. Frage lesen.')).toBeOnTheScreen();
    await rerender(<SpielkartenAnsicht id="werVonUns" onLos={() => {}} />);
    expect(screen.getByText('Frage lesen.')).toBeOnTheScreen();
    await rerender(<SpielkartenAnsicht id="exot" onLos={() => {}} spielerzahl={4} lobby />);
    expect(screen.getByText(/^\d Aufgaben\. Thema und Anfangsbuchstabe/)).toBeOnTheScreen();
  });
});
