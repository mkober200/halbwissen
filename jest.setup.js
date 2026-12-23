/* global jest */
require('react-native-reanimated').setUpTests();

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

// Klänge: In Tests wird nichts abgespielt, aber jeder Aufruf ist sichtbar.
jest.mock('expo-audio', () => {
  const player = {
    play: jest.fn(),
    pause: jest.fn(),
    seekTo: jest.fn(() => Promise.resolve()),
    remove: jest.fn(),
    loop: false,
    volume: 1,
  };
  return {
    createAudioPlayer: jest.fn(() => player),
    setAudioModeAsync: jest.fn(() => Promise.resolve()),
    __player: player,
  };
});

// Bewegungssensor: In Tests gibt es keinen, Ruhige Hand fällt auf den Finger zurück.
jest.mock('expo-sensors', () => ({
  Accelerometer: {
    isAvailableAsync: jest.fn(() => Promise.resolve(false)),
    setUpdateInterval: jest.fn(),
    addListener: jest.fn(() => ({ remove: jest.fn() })),
  },
}));

// Großer Bildschirm: In Tests dreht sich nichts, aber jeder Aufruf ist sichtbar.
jest.mock('expo-screen-orientation', () => ({
  OrientationLock: { LANDSCAPE: 'LANDSCAPE', PORTRAIT_UP: 'PORTRAIT_UP' },
  lockAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: jest.fn(() => Promise.resolve()),
  deactivateKeepAwake: jest.fn(() => Promise.resolve()),
}));

// Ergebnis-Bild zum Teilen: In Tests entsteht kein echtes Bild, jeder Aufruf ist sichtbar.
jest.mock('react-native-view-shot', () => ({
  captureRef: jest.fn(() => Promise.resolve('file:///tmp/ergebnis.png')),
}));
jest.mock('expo-sharing', () => ({
  shareAsync: jest.fn(() => Promise.resolve()),
  isAvailableAsync: jest.fn(() => Promise.resolve(true)),
}));

// Drehkreis-Pause vor längeren Rechnungen: in Tests sofort weiter (src/ui/zeichnen.ts).
jest.mock('./src/ui/zeichnen', () => ({
  gibZeitZumZeichnen: () => Promise.resolve(),
  WEITER_SPERRE_MS: 0,
  ERGEBNIS_ZEIGEN_MS: 0,
}));
