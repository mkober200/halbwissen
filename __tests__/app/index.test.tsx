import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

import Startbildschirm from '../../app/index';

describe('Startbildschirm', () => {
  it('zeigt Name, Slogan und die vier Säulen als Karten', async () => {
    await render(<Startbildschirm />);

    expect(screen.getByText('HALBWISSEN')).toBeOnTheScreen();
    expect(
      screen.getByText('Das Partyspiel für alle, die von allem ein bisschen Ahnung haben.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('22 Minispiele in vier Säulen')).toBeOnTheScreen();
    expect(
      screen.getByLabelText('HALBWISSEN-Logo: Pokerchip, oben schwarz, unten rot'),
    ).toBeOnTheScreen();

    // Der Fächer teilt erst aus, wenn er seine Breite kennt.
    await fireEvent(screen.getByTestId('kartenfaecher'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 342, height: 200 } },
    });
    for (const name of ['Wissen', 'Bluff', 'Soziales', 'Skill']) {
      expect(screen.getByText(name)).toBeOnTheScreen();
      expect(screen.getByLabelText(`Säule ${name}`)).toBeOnTheScreen();
    }
  });

  it('lässt sich antippen, ohne zu stolpern (Chip-Wurf)', async () => {
    await render(<Startbildschirm />);
    await fireEvent.press(
      screen.getByLabelText('HALBWISSEN-Logo: Pokerchip, oben schwarz, unten rot'),
    );
    expect(screen.getByText('HALBWISSEN')).toBeOnTheScreen();
  });
});
