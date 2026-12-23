import { kaufeMitFrist, stelleWiederHerMitFrist } from './sicher';
import type { KaufDienst } from './typen';

function dienst(teil: Partial<KaufDienst>): KaufDienst {
  return {
    art: 'store',
    start: () => Promise.resolve(),
    preis: () => Promise.resolve(null),
    kaufe: () => Promise.resolve('gekauft'),
    wiederherstellen: () => Promise.resolve(true),
    ...teil,
  };
}

describe('Kauf endet immer (Bildschirm bleibt nie auf „Einen Moment …“)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('gibt das Ergebnis des Stores weiter', async () => {
    await expect(kaufeMitFrist(dienst({}))).resolves.toBe('gekauft');
    await expect(stelleWiederHerMitFrist(dienst({}))).resolves.toBe(true);
  });

  it('macht aus einem abgestürzten Kauf einen Fehler', async () => {
    const kaputt = dienst({
      kaufe: () => Promise.reject(new TypeError('initConnection is not a function')),
      wiederherstellen: () => Promise.reject(new Error('weg')),
    });
    await expect(kaufeMitFrist(kaputt)).resolves.toBe('fehler');
    await expect(stelleWiederHerMitFrist(kaputt)).resolves.toBeNull();
  });

  it('macht aus einem sofort werfenden Kauf einen Fehler', async () => {
    const kaputt = dienst({
      kaufe: () => {
        throw new Error('sofort');
      },
    });
    await expect(kaufeMitFrist(kaputt)).resolves.toBe('fehler');
  });

  it('meldet nach der Frist einen Fehler, wenn der Store nie antwortet', async () => {
    const stumm = dienst({
      kaufe: () => new Promise(() => undefined),
      wiederherstellen: () => new Promise(() => undefined),
    });
    const kauf = kaufeMitFrist(stumm, 1000);
    const wieder = stelleWiederHerMitFrist(stumm, 1000);
    jest.advanceTimersByTime(1000);
    await expect(kauf).resolves.toBe('fehler');
    await expect(wieder).resolves.toBeNull();
  });
});
