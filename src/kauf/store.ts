import { hatVollversion, type Kauf, PRODUKT_VOLLVERSION } from '../entitlements';
import type { KaufDienst, KaufErgebnis } from './typen';

type Iap = typeof import('expo-iap');
type StoreKauf = { productId: string; purchaseState: string };

function alsKauf(k: StoreKauf): Kauf {
  return {
    produkt: k.productId,
    status:
      k.purchaseState === 'purchased'
        ? 'gekauft'
        : k.purchaseState === 'pending'
          ? 'ausstehend'
          : 'unbekannt',
  };
}

/**
 * Echter Kauf über App Store und Google Play (expo-iap). Das Paket wird erst hier geladen,
 * weil es in Expo Go fehlt und dort beim Import abstürzen würde.
 */
export function erstelleStoreDienst(): KaufDienst {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const iap = require('expo-iap') as Iap;
  // In der Testversion für Expo Go ist expo-iap ein leerer Ersatz (metro.config.js). Dann lieber
  // gleich scheitern: kaufDienst() nimmt dafür den Dienst ohne Store, dessen Kauf „fehler“ meldet.
  if (typeof iap.initConnection !== 'function') throw new Error('expo-iap fehlt in diesem Bündel.');
  let melde: (hat: boolean) => void = () => undefined;
  let verbindung: Promise<boolean> | null = null;
  let wartend: ((ergebnis: KaufErgebnis) => void) | null = null;

  function beende(ergebnis: KaufErgebnis) {
    wartend?.(ergebnis);
    wartend = null;
  }

  function verbinde(): Promise<boolean> {
    verbindung ??= iap.initConnection().then(
      () => true,
      () => {
        verbindung = null;
        return false;
      },
    );
    return verbindung;
  }

  /**
   * Google Play meldet einen Kauf nur einmal über den Listener. Brach die App davor oder beim
   * Abschließen ab (oder wurde eine Barzahlung erst später fertig), steht er beim nächsten Start
   * als „nicht bestätigt“ in der Liste. Unbestätigte Käufe erstattet Google nach drei Tagen
   * zurück, darum werden sie hier nachgeholt. Schlägt das fehl, kommt der nächste Start dran.
   */
  function holeAbschlussNach(kaeufe: Awaited<ReturnType<Iap['getAvailablePurchases']>>) {
    for (const kauf of kaeufe) {
      if (
        kauf.productId === PRODUKT_VOLLVERSION &&
        kauf.purchaseState === 'purchased' &&
        'isAcknowledgedAndroid' in kauf &&
        kauf.isAcknowledgedAndroid === false
      ) {
        void iap.finishTransaction({ purchase: kauf, isConsumable: false }).catch(() => undefined);
      }
    }
  }

  /** Fragt den Store nach allen Käufen. null, wenn er nicht antwortet. */
  async function besitzt(): Promise<boolean | null> {
    if (!(await verbinde())) return null;
    try {
      const kaeufe = await iap.getAvailablePurchases();
      holeAbschlussNach(kaeufe);
      return hatVollversion(kaeufe.map(alsKauf));
    } catch {
      return null;
    }
  }

  return {
    art: 'store',
    async start(onBesitz) {
      melde = onBesitz;
      iap.purchaseUpdatedListener((kauf) => {
        if (kauf.productId !== PRODUKT_VOLLVERSION) return;
        if (kauf.purchaseState !== 'purchased') {
          if (kauf.purchaseState === 'pending') beende('ausstehend');
          return;
        }
        // Erst freischalten, dann abschließen: Schlägt das Abschließen fehl, meldet der Store
        // den Kauf beim nächsten Start erneut, und er wird dann abgeschlossen.
        melde(true);
        beende('gekauft');
        void iap.finishTransaction({ purchase: kauf, isConsumable: false }).catch(() => undefined);
      });
      iap.purchaseErrorListener((fehler) => {
        beende(iap.isUserCancelledError(fehler) ? 'abgebrochen' : 'fehler');
      });
      const hat = await besitzt();
      // Ohne Antwort bleibt der gespeicherte Stand, damit ohne Netz nichts verloren geht.
      if (hat !== null) melde(hat);
    },
    async preis() {
      if (!(await verbinde())) return null;
      try {
        const produkte = await iap.fetchProducts({ skus: [PRODUKT_VOLLVERSION], type: 'in-app' });
        const p = (produkte ?? []).find((x) => x.id === PRODUKT_VOLLVERSION);
        return p?.displayPrice ?? null;
      } catch {
        return null;
      }
    },
    async kaufe() {
      if (!(await verbinde())) return 'fehler';
      beende('abgebrochen');
      const ergebnis = new Promise<KaufErgebnis>((fertig) => {
        wartend = fertig;
      });
      try {
        await iap.requestPurchase({
          request: {
            apple: { sku: PRODUKT_VOLLVERSION },
            google: { skus: [PRODUKT_VOLLVERSION] },
          },
          type: 'in-app',
        });
      } catch (fehler) {
        beende(iap.isUserCancelledError(fehler) ? 'abgebrochen' : 'fehler');
      }
      return ergebnis;
    },
    async wiederherstellen() {
      if (!(await verbinde())) return null;
      try {
        await iap.restorePurchases();
      } catch {
        // Weiter mit der Abfrage: Sie liefert auch ohne Abgleich die bekannten Käufe.
      }
      const hat = await besitzt();
      if (hat !== null) melde(hat);
      return hat;
    },
  };
}
