import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';
import software from '@/recht/softwareLizenzen.json';

import Einstellungen from '../../app/einstellungen';
import Datenschutz from '../../app/recht/datenschutz';
import Impressum from '../../app/recht/impressum';
import Lizenzen from '../../app/recht/lizenzen';
import Nutzungsbedingungen from '../../app/recht/nutzungsbedingungen';
import paket from '../../package.json';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));
const mockRouter = (jest.requireMock('expo-router') as { router: Record<string, jest.Mock> })
  .router;

beforeEach(() => {
  jest.clearAllMocks();
  useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN, geladen: true });
});

describe('Rechtliches', () => {
  it('erreicht Datenschutz, Impressum, Nutzungsbedingungen und Lizenzen aus den Einstellungen', async () => {
    await render(<Einstellungen />);
    for (const seite of ['datenschutz', 'impressum', 'nutzungsbedingungen', 'lizenzen']) {
      await fireEvent.press(screen.getByTestId(`einstellungen-${seite}`));
      expect(mockRouter.push).toHaveBeenLastCalledWith(`/recht/${seite}`);
    }
  });

  it('zeigt die Texte ohne Internet aus der App', async () => {
    await render(<Datenschutz />);
    expect(screen.getByText('Lobby: Spielen mit mehreren Handys')).toBeTruthy();
    await render(<Impressum />);
    expect(screen.getByText(/§ 5 Digitale-Dienste-Gesetz/)).toBeTruthy();
    await render(<Nutzungsbedingungen />);
    expect(screen.getByText('Chips haben keinen Geldwert')).toBeTruthy();
  });

  it('nennt Twemoji (CC BY 4.0) und die Schriften im Lizenz-Bildschirm', async () => {
    await render(<Lizenzen />);
    expect(screen.getByText(/Twemoji/)).toBeTruthy();
    expect(screen.getByText('Schrift Bricolage Grotesque')).toBeTruthy();
    expect(screen.getByText(/^OFL-1.1/)).toBeTruthy();
  });

  it('führt jede Laufzeit-Abhängigkeit in der Lizenzliste (sonst npm run recht:lizenzen)', () => {
    const namen = new Set(software.pakete.map((p) => p.name));
    expect(Object.keys(paket.dependencies).filter((n) => !namen.has(n))).toEqual([]);
  });
});
