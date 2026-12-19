import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { SiegerwetteEingabe } from './SiegerwetteEingabe';

const SPIELER = ['Ana', 'Ben', 'Cem'].map((name, i) => ({
  id: `s${i}`,
  name,
  avatar: null,
  chips: 1000,
}));

describe('SiegerwetteEingabe', () => {
  it('zeigt beim Setzen den eigenen Chipstand', async () => {
    await render(
      <SiegerwetteEingabe
        spieler={SPIELER}
        chips={1250}
        frage="Wer gewinnt?"
        onAbgeben={jest.fn()}
      />,
    );
    expect(screen.getByTestId('eigener-stand')).toHaveTextContent('Du hast 1.250 Chips');
  });

  it('setzt nach dem Antippen eines Namens 50 Chips auf ihn', async () => {
    const onAbgeben = jest.fn();
    await render(
      <SiegerwetteEingabe
        spieler={SPIELER}
        chips={1000}
        frage="Wer gewinnt?"
        onAbgeben={onAbgeben}
      />,
    );
    await fireEvent.press(screen.getByTestId('wette-ziel-s1'));
    await fireEvent.press(screen.getByTestId('wette-abgeben'));
    expect(onAbgeben).toHaveBeenCalledWith({ auf: 's1', einsatz: 50 });
  });
});
