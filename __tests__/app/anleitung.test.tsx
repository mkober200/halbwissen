import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

import Anleitung from '../../app/anleitung';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

describe('Anleitung', () => {
  it('erklärt Prinzip, Säulen, Ablauf, Chips, Joker, Finale und Siegerehrung', async () => {
    await render(<Anleitung />);
    for (const titel of [
      'Worum geht es?',
      '27 Minispiele in vier Säulen',
      'So spielt ihr',
      'Ablauf einer Partie',
      'Chips und Einsätze',
      'Chips nach Platz',
      'Joker',
      'Finale: Alles auf eine Karte',
      'Sieg und Siegerehrung',
    ]) {
      expect(screen.getByRole('header', { name: titel })).toBeOnTheScreen();
    }
    expect(screen.getByText('Bluff · 4 Spiele')).toBeOnTheScreen();
    expect(screen.queryByText(/anleitung\./)).toBeNull();
  });

  it('zeigt die Chips nach Platz passend zur gewählten Spielerzahl', async () => {
    await render(<Anleitung />);
    // Vorgewählt: 5 bis 7 Spieler, drei Plätze bekommen Chips.
    expect(screen.getByTestId('anleitung-plaetze-150')).toHaveTextContent(
      /Innere Uhr, Chipturm, Ruhige Hand.*1\. \+150, 2\. \+90, 3\. \+45$/,
    );
    expect(screen.getByTestId('anleitung-plaetze-300')).toHaveTextContent(
      /Höher oder tiefer, Zeitstrahl.*1\. \+300, 2\. \+180, 3\. \+90$/,
    );
    await fireEvent.press(screen.getByLabelText('3–4'));
    // Merk dir das und Buchstabensalat haben seit „Chip-Balance“ denselben Siegerbonus wie Innere Uhr.
    expect(screen.queryByTestId('anleitung-plaetze-100')).toBeNull();
    expect(screen.getByTestId('anleitung-plaetze-150')).toHaveTextContent(
      /Was fehlt\?, Buchstabensalat.*1\. \+150, 2\. \+75$/,
    );
    await fireEvent.press(screen.getByLabelText('8–12'));
    expect(screen.getByTestId('anleitung-plaetze-150')).toHaveTextContent(
      /1\. \+150, 2\. \+110, 3\. \+75, 4\. und 5\. je \+30$/,
    );
  });
});
