import { PRODUKT_VOLLVERSION } from '../entitlements';

type Listener = (x: unknown) => void;
const mockIap = {
  kaufListener: null as Listener | null,
  fehlerListener: null as Listener | null,
  initConnection: jest.fn(() => Promise.resolve(true)),
  getAvailablePurchases: jest.fn(() => Promise.resolve([] as unknown[])),
  fetchProducts: jest.fn(() =>
    Promise.resolve([{ id: PRODUKT_VOLLVERSION, displayPrice: '4,99 €' }]),
  ),
  requestPurchase: jest.fn(() => Promise.resolve(null)),
  finishTransaction: jest.fn(() => Promise.resolve()),
  restorePurchases: jest.fn(() => Promise.resolve()),
  isUserCancelledError: (f: unknown) => (f as { code?: string }).code === 'user-cancelled',
  purchaseUpdatedListener: (l: Listener) => {
    mockIap.kaufListener = l;
    return { remove: jest.fn() };
  },
  purchaseErrorListener: (l: Listener) => {
    mockIap.fehlerListener = l;
    return { remove: jest.fn() };
  },
};
jest.mock('expo-iap', () => mockIap);

// Nach dem Mock laden, damit der Dienst den Mock bekommt.
// eslint-disable-next-line import/first
import { erstelleStoreDienst } from './store';

const gekauft = { productId: PRODUKT_VOLLVERSION, purchaseState: 'purchased' };

beforeEach(() => {
  jest.clearAllMocks();
  mockIap.getAvailablePurchases.mockResolvedValue([]);
  mockIap.initConnection.mockResolvedValue(true);
});

describe('Kauf über den Store (DECISIONS „Werbung und Vollversion zum Start“)', () => {
  it('meldet beim Start, ob die Vollversion schon gekauft ist', async () => {
    mockIap.getAvailablePurchases.mockResolvedValue([gekauft]);
    const meldungen: boolean[] = [];
    await erstelleStoreDienst().start((hat) => meldungen.push(hat));
    expect(meldungen).toEqual([true]);
  });

  it('nimmt die Vollversion weg, wenn der Store keinen Kauf mehr kennt (Erstattung)', async () => {
    const meldungen: boolean[] = [];
    await erstelleStoreDienst().start((hat) => meldungen.push(hat));
    expect(meldungen).toEqual([false]);
  });

  it('behält den gespeicherten Stand, wenn der Store nicht antwortet', async () => {
    mockIap.initConnection.mockRejectedValue(new Error('offline'));
    const meldungen: boolean[] = [];
    await erstelleStoreDienst().start((hat) => meldungen.push(hat));
    expect(meldungen).toEqual([]);
  });

  it('schaltet nach einem Kauf frei und schließt ihn ab', async () => {
    const meldungen: boolean[] = [];
    const dienst = erstelleStoreDienst();
    await dienst.start((hat) => meldungen.push(hat));
    expect(await dienst.preis()).toBe('4,99 €');
    const kauf = dienst.kaufe();
    await Promise.resolve();
    await Promise.resolve();
    mockIap.kaufListener?.(gekauft);
    expect(await kauf).toBe('gekauft');
    expect(meldungen).toEqual([false, true]);
    expect(mockIap.finishTransaction).toHaveBeenCalledWith({
      purchase: gekauft,
      isConsumable: false,
    });
  });

  it('schaltet einen ausstehenden Kauf noch nicht frei', async () => {
    const meldungen: boolean[] = [];
    const dienst = erstelleStoreDienst();
    await dienst.start((hat) => meldungen.push(hat));
    const kauf = dienst.kaufe();
    await Promise.resolve();
    await Promise.resolve();
    mockIap.kaufListener?.({ productId: PRODUKT_VOLLVERSION, purchaseState: 'pending' });
    expect(await kauf).toBe('ausstehend');
    expect(meldungen).toEqual([false]);
    expect(mockIap.finishTransaction).not.toHaveBeenCalled();
  });

  it('unterscheidet Abbrechen und Fehler', async () => {
    const dienst = erstelleStoreDienst();
    await dienst.start(() => undefined);
    let kauf = dienst.kaufe();
    await Promise.resolve();
    await Promise.resolve();
    mockIap.fehlerListener?.({ code: 'user-cancelled' });
    expect(await kauf).toBe('abgebrochen');
    kauf = dienst.kaufe();
    await Promise.resolve();
    await Promise.resolve();
    mockIap.fehlerListener?.({ code: 'network-error' });
    expect(await kauf).toBe('fehler');
  });

  it('holt beim Start den Abschluss eines unbestätigten Android-Kaufs nach', async () => {
    const unbestaetigt = { ...gekauft, isAcknowledgedAndroid: false, purchaseToken: 't1' };
    mockIap.getAvailablePurchases.mockResolvedValue([unbestaetigt]);
    const meldungen: boolean[] = [];
    await erstelleStoreDienst().start((hat) => meldungen.push(hat));
    expect(meldungen).toEqual([true]);
    expect(mockIap.finishTransaction).toHaveBeenCalledWith({
      purchase: unbestaetigt,
      isConsumable: false,
    });
  });

  it('schließt bestätigte, ausstehende und fremde Käufe beim Start nicht erneut ab', async () => {
    mockIap.getAvailablePurchases.mockResolvedValue([
      { ...gekauft, isAcknowledgedAndroid: true },
      { ...gekauft, purchaseState: 'pending', isAcknowledgedAndroid: false },
      { productId: 'anderes', purchaseState: 'purchased', isAcknowledgedAndroid: false },
      gekauft,
    ]);
    await erstelleStoreDienst().start(() => undefined);
    expect(mockIap.finishTransaction).not.toHaveBeenCalled();
  });

  it('schaltet frei, auch wenn das Nachholen scheitert (nächster Start versucht es erneut)', async () => {
    mockIap.getAvailablePurchases.mockResolvedValue([{ ...gekauft, isAcknowledgedAndroid: false }]);
    mockIap.finishTransaction.mockRejectedValueOnce(new Error('offline'));
    const meldungen: boolean[] = [];
    await erstelleStoreDienst().start((hat) => meldungen.push(hat));
    await Promise.resolve();
    expect(meldungen).toEqual([true]);
  });

  it('stellt Käufe wieder her', async () => {
    const meldungen: boolean[] = [];
    const dienst = erstelleStoreDienst();
    await dienst.start((hat) => meldungen.push(hat));
    mockIap.getAvailablePurchases.mockResolvedValue([gekauft]);
    expect(await dienst.wiederherstellen()).toBe(true);
    expect(mockIap.restorePurchases).toHaveBeenCalled();
    expect(meldungen).toEqual([false, true]);
  });
});
