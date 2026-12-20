import '@/i18n';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';

import { EinsatzRegler } from './EinsatzRegler';

const audio = jest.requireMock('expo-audio') as { __player: { play: jest.Mock } };

describe('Einsatz-Regler: Klicken und Ticken', () => {
  beforeEach(() => jest.clearAllMocks());

  async function zeige(einstellungen: Partial<typeof STANDARD_EINSTELLUNGEN>) {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, ...einstellungen },
      geladen: true,
    });
    const aendern = jest.fn();
    await render(<EinsatzRegler wert={50} max={300} schritt={10} onAendern={aendern} />);
    return aendern;
  }

  it('klickt und tickt bei jedem neuen Wert', async () => {
    const haptik = jest.spyOn(Haptics, 'selectionAsync').mockResolvedValue();
    const aendern = await zeige({ sound: true, haptik: true });
    await fireEvent(screen.getByTestId('einsatz-regler'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(aendern).toHaveBeenCalledWith(60);
    expect(audio.__player.play).toHaveBeenCalledTimes(1);
    expect(haptik).toHaveBeenCalledTimes(1);
  });

  it('bleibt still und ruhig, wenn Sound und Haptik aus sind', async () => {
    const haptik = jest.spyOn(Haptics, 'selectionAsync').mockResolvedValue();
    await zeige({ sound: false, haptik: false });
    await fireEvent(screen.getByTestId('einsatz-regler'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(audio.__player.play).not.toHaveBeenCalled();
    expect(haptik).not.toHaveBeenCalled();
  });
});
