import { useEffect, useRef } from 'react';
import { type GestureResponderEvent, Pressable, type PressableProps } from 'react-native';

import { useScrollt } from './Scrollflaeche';
import { istNachklang, merkeSofortTipp, SOFORT_DRUECKEN } from './webBeruehrung';

type Props = PressableProps & {
  /**
   * `false`: erst beim Loslassen auslösen wie eine gewöhnliche Tippfläche, z. B. in einer Leiste,
   * die man seitlich wischt.
   */
  sofort?: boolean;
  /**
   * Eine Auswahl (z. B. eine Antwort): erst beim Loslassen und nur, wenn der Finger auf der Fläche
   * geblieben ist. Für Rollen `radio`, `switch` und `checkbox` gilt das von selbst.
   */
  auswahl?: boolean;
};

/** So weit darf der Finger abrutschen, ohne dass der Tipp verfällt (rundum, in pt). */
const ABRUTSCHEN = { top: 48, left: 48, right: 48, bottom: 48 } as const;
/**
 * Bei einer Auswahl (Antwort, Spieler, Schalter) zählt nur ein echter Tipp: Wer mit dem Finger
 * darüber wischt oder ihn wegzieht, wählt nichts aus (DECISIONS.md „Auswahl nur mit echtem Tipp“).
 */
const ABRUTSCHEN_AUSWAHL = { top: 8, left: 8, right: 8, bottom: 8 } as const;
const AUSWAHL_ROLLEN: ReadonlySet<string> = new Set(['radio', 'switch', 'checkbox']);

/**
 * Tippfläche, die sofort reagiert (DECISIONS.md „Knöpfe reagieren sofort“): Sie löst schon beim
 * Berühren aus, nicht erst beim Loslassen. So zählt auch ein ganz leichter, kurzer Tipp, und
 * ein Finger, der beim Tippen etwas verrutscht, kostet den Tipp nicht mehr.
 *
 * Ausnahme: Lässt sich der Bildschirm gerade scrollen, löst sie wie gewohnt beim Loslassen aus,
 * sonst würde jedes Wischen über einen Knopf ihn drücken. Dafür darf der Finger dort weiter
 * abrutschen als üblich.
 *
 * Auswahlen (Rolle `radio`, `switch`, `checkbox`) lösen immer erst beim Loslassen aus, und nur,
 * wenn der Finger auf der Fläche geblieben ist. So wählt ein Wischen nichts versehentlich aus.
 *
 * Screenreader lösen ohne Berührung aus; das kommt weiter über `onPress` an.
 */
export function Taste({
  sofort = true,
  auswahl: auswahlGewollt,
  onPress,
  onPressIn,
  onPressOut,
  onLongPress,
  pressRetentionOffset,
  ...rest
}: Props) {
  const scrollt = useScrollt();
  // Dieser Fingerdruck hat schon beim Berühren ausgelöst: Das Loslassen zählt nicht noch einmal.
  const ausgeloest = useRef(false);
  const zeit = useRef<ReturnType<typeof setTimeout> | null>(null);
  const auswahl = auswahlGewollt ?? AUSWAHL_ROLLEN.has(rest.accessibilityRole ?? '');
  const direkt = sofort && !auswahl && !scrollt && onPress != null && onLongPress == null;

  useEffect(
    () => () => {
      if (zeit.current) clearTimeout(zeit.current);
    },
    [],
  );

  return (
    <Pressable
      {...rest}
      {...SOFORT_DRUECKEN}
      pressRetentionOffset={pressRetentionOffset ?? (auswahl ? ABRUTSCHEN_AUSWAHL : ABRUTSCHEN)}
      onLongPress={onLongPress}
      onPressIn={(e: GestureResponderEvent) => {
        onPressIn?.(e);
        if (!direkt) return;
        ausgeloest.current = true;
        merkeSofortTipp();
        onPress?.(e);
      }}
      onPress={(e: GestureResponderEvent) => {
        if (ausgeloest.current) {
          ausgeloest.current = false;
          return;
        }
        // Browser: das Loslassen eines Fingers, der woanders schon ausgelöst hat.
        if (istNachklang()) return;
        onPress?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        onPressOut?.(e);
        // Nach dem Loslassen ist der Fingerdruck vorbei, auch wenn er abgebrochen wurde. Einen
        // Moment später, weil das Loslassen (`onPress`) je nach Dauer vor oder nach `onPressOut` kommt.
        if (zeit.current) clearTimeout(zeit.current);
        zeit.current = setTimeout(() => {
          ausgeloest.current = false;
        }, 0);
      }}
    />
  );
}
