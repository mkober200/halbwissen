// Testversion für Expo Go: metro.config.js ersetzt expo-iap durch ein leeres Modul.
jest.mock('expo-iap', () => ({}));

// eslint-disable-next-line import/first
import { erstelleStoreDienst } from './store';

it('scheitert sofort, wenn expo-iap im Bündel fehlt (statt später beim Kauf zu hängen)', () => {
  expect(() => erstelleStoreDienst()).toThrow('expo-iap fehlt');
});
