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

/**
 * Doppeltes Auslösen verhindern: Eine Taste löst schon beim Aufsetzen des Fingers aus. Im Browser
 * kommt beim Loslassen noch ein „click“, und zwar bei dem Element, das dann unter dem Finger
 * liegt. Steht dort schon der Knopf des nächsten Schritts (Einführung: „Weiter“), würde er gleich
 * mit gedrückt. Darum gilt: Hat dieser Fingerdruck schon ausgelöst, zählt sein „click“ nirgends.
 * Mit dem nächsten Aufsetzen (oder nach einer Sekunde) ist das vorbei.
 */
let verbrauchtBis = 0;
let abgehoert = false;

function hoereAufNeueFinger(): void {
  if (abgehoert || !WEB || typeof document === 'undefined') return;
  abgehoert = true;
  const neu = () => {
    verbrauchtBis = 0;
  };
  // Nicht „mousedown“: Das iPhone schickt nach dem Loslassen ein nachgemachtes mousedown, kurz
  // vor dem „click“. Das hätte die Sperre zu früh aufgehoben (Innere Uhr stoppte sofort).
  document.addEventListener('touchstart', neu, { capture: true, passive: true });
  document.addEventListener(
    'pointerdown',
    (e: PointerEvent) => {
      if (e.pointerType === 'mouse') neu();
    },
    { capture: true, passive: true },
  );
}

/** Meldet: Dieser Fingerdruck hat schon beim Aufsetzen ausgelöst. */
export function merkeSofortTipp(): void {
  if (!WEB) return;
  hoereAufNeueFinger();
  verbrauchtBis = Date.now() + 1000;
}

/** `true`, wenn ein „click“ nur das Loslassen eines schon ausgelösten Fingerdrucks ist. */
export function istNachklang(): boolean {
  return WEB && Date.now() < verbrauchtBis;
}
