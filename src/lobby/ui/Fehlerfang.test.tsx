import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Fehlerfang } from './Fehlerfang';

let kaputt = true;
function Anzeige() {
  if (kaputt) throw new Error('Testfehler');
  return <Text testID="heil">heil</Text>;
}

describe('Fehlerfang im Raum', () => {
  it('zeigt statt eines leeren Bildschirms die Meldung und baut auf Wunsch neu auf', async () => {
    const stumm = jest.spyOn(console, 'error').mockImplementation(() => {});
    await render(
      <Fehlerfang>
        <Anzeige />
      </Fehlerfang>,
    );
    expect(screen.getByTestId('lobby-fehler')).toBeOnTheScreen();
    expect(screen.getByText('Testfehler')).toBeOnTheScreen();
    kaputt = false;
    await fireEvent.press(screen.getByTestId('lobby-fehler-neu'));
    expect(screen.getByTestId('heil')).toBeOnTheScreen();
    stumm.mockRestore();
  });
});
