import '@/i18n';

import { render, screen } from '@testing-library/react-native';

import Anleitung from '../../app/anleitung';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

describe('Anleitung', () => {
  it('erklärt Prinzip, Säulen, Ablauf, Chips, Joker, Finale und Siegerehrung', async () => {
    await render(<Anleitung />);
    for (const titel of [
      "Worum geht's?",
      '22 Minispiele in vier Säulen',
      'So spielt ihr',
      'Ablauf einer Partie',
      'Chips und Einsätze',
      'Joker',
      'Finale: Alles auf eine Karte',
      'Sieg und Siegerehrung',
    ]) {
      expect(screen.getByRole('header', { name: titel })).toBeOnTheScreen();
    }
    expect(screen.getByText('Bluff · 3 Spiele')).toBeOnTheScreen();
    expect(screen.queryByText(/anleitung\./)).toBeNull();
  });
});
