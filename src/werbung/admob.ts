import Constants from 'expo-constants';
import { Platform } from 'react-native';

import type { WerbeDienst } from './typen';

type Ads = typeof import('react-native-google-mobile-ads');
type Vollbild = ReturnType<Ads['InterstitialAd']['createForAdRequest']>;

/** Längstens so lange wartet die App auf das Schließen der Werbung (Notbremse). */
const HOECHSTENS_MS = 120_000;

/**
 * Werbung über Google AdMob. Das Paket wird erst hier geladen, weil es in Expo Go fehlt.
 * Einwilligung über Googles eigenes Fenster (UMP), wie es Google in der EU verlangt. Auf dem
 * iPhone nur Werbung ohne Profil, damit die App nicht nach „Tracking erlauben?“ fragt.
 */
export function erstelleAdmobWerbung(): WerbeDienst {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ads = require('react-native-google-mobile-ads') as Ads;
  const extra = Constants.expoConfig?.extra as
    { werbung?: { iosEinheit?: string | null; androidEinheit?: string | null } } | undefined;
  const eigene =
    Platform.OS === 'ios' ? extra?.werbung?.iosEinheit : extra?.werbung?.androidEinheit;
  // Solange es keine eigene Werbeeinheit gibt, zeigt Google seine Test-Werbung.
  const einheit = eigene || ads.TestIds.INTERSTITIAL;
  let darf = false;
  let werbung: Vollbild | null = null;
  let geladen = false;

  function lade() {
    if (!darf) return;
    geladen = false;
    const neu = ads.InterstitialAd.createForAdRequest(einheit, {
      requestNonPersonalizedAdsOnly: Platform.OS === 'ios',
    });
    neu.addAdEventListener(ads.AdEventType.LOADED, () => {
      geladen = true;
    });
    werbung = neu;
    neu.load();
  }

  async function pruefeEinwilligung() {
    const info = await ads.AdsConsent.getConsentInfo();
    darf = info.canRequestAds;
  }

  return {
    art: 'admob',
    async start() {
      try {
        await ads.AdsConsent.gatherConsent();
      } catch {
        // Ohne Antwort von Google gilt die zuletzt gespeicherte Einwilligung.
      }
      await pruefeEinwilligung().catch(() => undefined);
      if (!darf) return;
      await ads.default().setRequestConfiguration({
        maxAdContentRating: ads.MaxAdContentRating.T,
        tagForChildDirectedTreatment: false,
        tagForUnderAgeOfConsent: false,
      });
      await ads.default().initialize();
      lade();
    },
    zeige() {
      const jetzt = werbung;
      if (!jetzt || !geladen) {
        lade();
        return Promise.resolve(false);
      }
      return new Promise<boolean>((fertig) => {
        const aus: (() => void)[] = [];
        let gezeigt = false;
        const ende = () => {
          aus.forEach((f) => f());
          clearTimeout(notbremse);
          lade();
          fertig(gezeigt);
        };
        const notbremse = setTimeout(ende, HOECHSTENS_MS);
        aus.push(
          jetzt.addAdEventListener(ads.AdEventType.OPENED, () => {
            gezeigt = true;
          }),
        );
        aus.push(jetzt.addAdEventListener(ads.AdEventType.CLOSED, ende));
        aus.push(jetzt.addAdEventListener(ads.AdEventType.ERROR, ende));
        jetzt.show().catch(ende);
      });
    },
    async zeigeDatenschutzAuswahl() {
      try {
        await ads.AdsConsent.showPrivacyOptionsForm();
      } catch {
        // Fenster ließ sich nicht öffnen (z. B. ohne Netz); der alte Stand bleibt.
      }
      await pruefeEinwilligung().catch(() => undefined);
      if (darf && !werbung) lade();
    },
  };
}
