const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

/**
 * Testversion für Expo Go (DECISIONS.md „Testversion für Expo Go ohne Store-Pakete“): Mit
 * EXPO_PUBLIC_EXPO_GO=1 kommen AdMob und expo-iap gar nicht erst ins Bündel. Dort laufen ohnehin
 * Probe-Werbung und Probe-Kauf (src/kauf/index.ts, NUR_PROBE).
 */
const NUR_STORE = ['expo-iap', 'react-native-google-mobile-ads'];
const LEER = path.join(__dirname, 'src/kauf/leer-fuer-expo-go.js');

if (process.env.EXPO_PUBLIC_EXPO_GO === '1') {
  const weiter = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (kontext, modul, plattform) => {
    if (NUR_STORE.includes(modul)) return { type: 'sourceFile', filePath: LEER };
    return (weiter ?? kontext.resolveRequest)(kontext, modul, plattform);
  };
}

module.exports = config;
