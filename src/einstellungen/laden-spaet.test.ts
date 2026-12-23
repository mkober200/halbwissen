import { STANDARD_EINSTELLUNGEN } from './schema';
import { setzeEinstellung, useEinstellungsStore } from './store';

// Die Datenbank antwortet erst nach der Frist (kalter Start auf Android).
type Zeile = { schluessel: string; wert: string };
const mockZeilen = new Map<string, string>();
let mockFertig: (db: unknown) => void = () => undefined;
const mockDb = {
  getAllAsync: () =>
    Promise.resolve([...mockZeilen].map(([schluessel, wert]): Zeile => ({ schluessel, wert }))),
  runAsync: (_sql: string, schluessel: string, wert: string) => {
    mockZeilen.set(schluessel, wert);
    return Promise.resolve();
  },
  withTransactionAsync: (aufgabe: () => Promise<void>) => aufgabe(),
};
jest.mock('../speicher/datenbank', () => ({
  datenbank: () =>
    new Promise((fertig) => {
      mockFertig = fertig;
    }),
}));

// eslint-disable-next-line import/first
import { DATENBANK_HOECHSTENS_MS, ladeGespeicherteEinstellungen } from './laden';

it('übernimmt Name und Einführung, wenn die Datenbank erst nach der Frist antwortet', async () => {
  jest.useFakeTimers();
  const warnung = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  mockZeilen.set('name', JSON.stringify('Mia'));
  mockZeilen.set('einfuehrungGesehen', 'true');
  mockZeilen.set('sound', 'false');
  useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN, geladen: false });

  const laden = ladeGespeicherteEinstellungen();
  await jest.advanceTimersByTimeAsync(DATENBANK_HOECHSTENS_MS);
  await laden;
  expect(useEinstellungsStore.getState().werte.einfuehrungGesehen).toBe(false);

  // Zwischendurch geändert: hat Vorrang und wird nachgespeichert.
  await setzeEinstellung('sound', true);

  mockFertig(mockDb);
  await jest.advanceTimersByTimeAsync(0);
  const werte = useEinstellungsStore.getState().werte;
  expect(werte.name).toBe('Mia');
  expect(werte.einfuehrungGesehen).toBe(true);
  expect(werte.sound).toBe(true);
  expect(mockZeilen.get('sound')).toBe('true');

  // Danach wird wieder in die Datenbank gespeichert.
  await setzeEinstellung('musik', false);
  expect(mockZeilen.get('musik')).toBe('false');
  warnung.mockRestore();
  jest.useRealTimers();
});
