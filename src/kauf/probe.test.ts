import { erstelleProbeDienst, PROBE_KAUF_MS } from './probe';

describe('Probe-Kauf in der Testversion', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('schaltet nach dem Kauf frei und lässt sich zurücknehmen', async () => {
    const dienst = erstelleProbeDienst('4,99 €');
    const meldungen: boolean[] = [];
    await dienst.start((hat) => meldungen.push(hat));
    expect(await dienst.preis()).toBe('4,99 €');
    expect(await dienst.wiederherstellen()).toBeNull();

    const kauf = dienst.kaufe();
    jest.advanceTimersByTime(PROBE_KAUF_MS);
    expect(await kauf).toBe('gekauft');
    expect(meldungen).toEqual([true]);
    expect(await dienst.wiederherstellen()).toBe(true);

    dienst.nimmZurueck();
    expect(meldungen).toEqual([true, false]);
  });
});
