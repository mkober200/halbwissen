/**
 * Testversion für Expo Go (DECISIONS.md „Testversion für Expo Go ohne Store-Pakete“): Mit
 * EXPO_PUBLIC_EXPO_GO=1 fehlen AdMob und expo-iap im Manifest. Expo Go hat beide nicht, und
 * seit sie dazukamen (Testversion 7q) blieb Expo Go auf Android beim Laden stehen. Für echte
 * Builds (EAS Build, Stores) bleibt alles wie in app.json.
 */
const NUR_STORE = ['expo-iap', 'react-native-google-mobile-ads'];

module.exports = ({ config }) => {
  if (process.env.EXPO_PUBLIC_EXPO_GO !== '1') return config;
  return {
    ...config,
    plugins: (config.plugins ?? []).filter(
      (plugin) => !NUR_STORE.includes(Array.isArray(plugin) ? plugin[0] : plugin),
    ),
  };
};
