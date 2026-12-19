import '@/i18n';

import { render, screen } from '@testing-library/react-native';

import Startbildschirm from '../../app/index';

describe('Startbildschirm', () => {
  it('zeigt Name, Slogan und die vier Säulen', async () => {
    await render(<Startbildschirm />);

    expect(screen.getByText('HALBWISSEN')).toBeOnTheScreen();
    expect(
      screen.getByText('Das Partyspiel für alle, die von allem ein bisschen Ahnung haben.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('22 Minispiele in vier Säulen')).toBeOnTheScreen();
    for (const name of ['Wissen', 'Bluff', 'Soziales', 'Skill']) {
      expect(screen.getByText(name)).toBeOnTheScreen();
    }
  });
});
