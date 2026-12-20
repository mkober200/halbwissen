/* global jest */
require('react-native-reanimated').setUpTests();

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

// Klänge: In Tests wird nichts abgespielt, aber jeder Aufruf ist sichtbar.
jest.mock('expo-audio', () => {
  const player = { play: jest.fn(), seekTo: jest.fn(() => Promise.resolve()), remove: jest.fn() };
  return { createAudioPlayer: jest.fn(() => player), __player: player };
});
