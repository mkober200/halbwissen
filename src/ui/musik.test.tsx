import { renderHook } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';

import { MUSIK_LAUTSTAERKE, setzeMusikStumm, useHintergrundmusik } from './musik';

const audio = jest.requireMock('expo-audio') as {
  createAudioPlayer: jest.Mock;
  setAudioModeAsync: jest.Mock;
  __player: { play: jest.Mock; pause: jest.Mock; loop: boolean; volume: number };
};

function setzeMusik(musik: boolean) {
  useEinstellungsStore.setState({ werte: { ...STANDARD_EINSTELLUNGEN, musik }, geladen: true });
}

describe('Hintergrundmusik', () => {
  beforeEach(() => jest.clearAllMocks());

  it('spielt leise in Schleife, solange die Partie läuft und Musik an ist', async () => {
    setzeMusik(true);
    const { unmount } = await renderHook(() => useHintergrundmusik(true));
    expect(audio.__player.play).toHaveBeenCalledTimes(1);
    expect(audio.__player.loop).toBe(true);
    expect(audio.__player.volume).toBe(MUSIK_LAUTSTAERKE);
    await unmount();
    expect(audio.__player.pause).toHaveBeenCalled();
  });

  it('bleibt still, wenn Musik aus ist', async () => {
    setzeMusik(false);
    await renderHook(() => useHintergrundmusik(true));
    expect(audio.__player.play).not.toHaveBeenCalled();
  });

  it('bleibt still ohne laufende Partie', async () => {
    setzeMusik(true);
    await renderHook(() => useHintergrundmusik(false));
    expect(audio.__player.play).not.toHaveBeenCalled();
  });

  it('schweigt während eines Erklärvideos und läuft danach weiter', async () => {
    setzeMusik(true);
    const { unmount } = await renderHook(() => useHintergrundmusik(true));
    jest.clearAllMocks();
    setzeMusikStumm(true);
    expect(audio.__player.pause).toHaveBeenCalledTimes(1);
    setzeMusikStumm(false);
    expect(audio.__player.play).toHaveBeenCalledTimes(1);
    await unmount();
    jest.clearAllMocks();
    // Ohne laufende Partie startet das Ende eines Videos keine Musik.
    setzeMusikStumm(true);
    setzeMusikStumm(false);
    expect(audio.__player.play).not.toHaveBeenCalled();
  });
});
