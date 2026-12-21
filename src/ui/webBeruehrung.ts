/**
 * Berührung im Browser (Web-App, DECISIONS.md „Web-App für Handys ohne App Store“).
 *
 * - react-native-web meldet einen Fingerdruck (`onPressIn`) erst 50 ms nach dem Aufsetzen. Bei
 *   Innere Uhr, Reaktion und allen Knöpfen soll es sofort sein wie in der App: `delayPressIn` 0.
 * - Auf Flächen, auf denen man zieht (Einsatz-Regler, Ruhige Hand), würde der Browser sonst
 *   selbst wischen oder zoomen wollen und den Finger nach kurzer Zeit „stehlen“; dann hakt der
 *   Regler. `touchAction: 'none'` überlässt alle Bewegungen dem Spiel.
 */
import { Platform, type ViewStyle } from 'react-native';

const WEB = Platform.OS === 'web';

/**
 * An jede Pressable anhängen (`{...SOFORT_DRUECKEN}`). `delayPressIn` kennt nur
 * react-native-web, nicht die Typen von React Native; in der App bleibt alles beim Alten.
 */
export const SOFORT_DRUECKEN: object = WEB ? { delayPressIn: 0 } : {};

/** Stil für Flächen, auf denen gezogen wird; in der App wirkungslos. */
export const NUR_DAS_SPIEL_ZIEHT: ViewStyle | null = WEB
  ? ({ touchAction: 'none' } as unknown as ViewStyle)
  : null;
