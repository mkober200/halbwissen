import { STANDARD_EINSTELLUNGEN } from './schema';
import { useEinstellungsStore } from './store';

// Die Datenbank antwortet nie (so hing der Start auf Android in Expo Go hinter dem Splash).
jest.mock('../speicher/datenbank', () => ({
  datenbank: () => new Promise(() => undefined),
}));

// eslint-disable-next-line import/first
import { DATENBANK_HOECHSTENS_MS, ladeGespeicherteEinstellungen } from './laden';

describe('Einstellungen beim Start laden', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN, geladen: false });
  });
  afterEach(() => jest.useRealTimers());

  it('wartet nicht endlos auf die Datenbank, sondern startet mit Standardwerten', async () => {
    const warnung = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const laden = ladeGespeicherteEinstellungen();
    await jest.advanceTimersByTimeAsync(DATENBANK_HOECHSTENS_MS - 1);
    expect(useEinstellungsStore.getState().geladen).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    await laden;
    expect(useEinstellungsStore.getState()).toMatchObject({
      geladen: true,
      werte: STANDARD_EINSTELLUNGEN,
    });
    expect(warnung).toHaveBeenCalled();
    warnung.mockRestore();
  });
});
