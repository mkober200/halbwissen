/**
 * Scrollbarer Inhalt, der sich sperren lässt (Wunsch des Nutzers: Regler sofort ziehen können).
 * Auf dem iPhone schnappt sich der ScrollView sonst jede Fingerbewegung, und ein Regler oder ein
 * Spielfeld reagiert erst, wenn man den Finger kurz stillhält. Deshalb:
 * - Passt der Inhalt auf den Bildschirm, scrollt (und federt) gar nichts.
 * - Ein Regler oder Spielfeld sperrt das Scrollen, solange der Finger darauf liegt (`useScrollSperre`).
 * - Nichts bleibt verschoben stehen (DECISIONS.md „Nichts bleibt oben abgeschnitten“): Die Tastatur
 *   schiebt den Inhalt zum Eingabefeld. Geht sie zu oder kommt der nächste Bildschirm, springt die
 *   Fläche zurück nach oben. Sonst wäre der Inhalt oben abgeschnitten und ließe sich nicht
 *   zurückschieben, weil eine Fläche, deren Inhalt passt, nicht scrollt.
 */
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Keyboard,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { scrolleNachOben } from './scrollen';

type Sperre = (gesperrt: boolean) => void;

const SperrKontext = createContext<Sperre>(() => undefined);

/** Sperrt das Scrollen der umgebenden Fläche, solange `true` gemeldet ist. */
export function useScrollSperre(): Sperre {
  return useContext(SperrKontext);
}

/** Ob die umgebende Fläche gerade scrollen kann. Außerhalb einer Scrollfläche: nein. */
const ScrolltKontext = createContext(false);
/** Für eigene Scroll-Bereiche: meldet den Tippflächen darin, dass hier gescrollt werden kann. */
export const ScrolltProvider = ScrolltKontext.Provider;
/** `true`, wenn der Inhalt höher ist als der Bildschirm: Dann lösen Tasten erst beim Loslassen aus. */
export function useScrollt(): boolean {
  return useContext(ScrolltKontext);
}

export type PlatzMelder = (inhalt: number, platz: number) => void;
const PlatzKontext = createContext<PlatzMelder | null>(null);
/**
 * Erfährt, wie hoch der Inhalt ist und wie viel Platz er hat. Der große Bildschirm verkleinert
 * damit seine Bühne, bis alles passt: Dort kann niemand scrollen (DECISIONS.md „Großer
 * Bildschirm: Stufe 1“). Auf dem Handy setzt die Partie den Bildschirm damit knapper
 * (`useEinpassen`).
 */
export const PlatzMelderProvider = PlatzKontext.Provider;
/** Der Melder der Umgebung, falls es einen gibt (großer Bildschirm). */
export function usePlatzMelder(): PlatzMelder | null {
  return useContext(PlatzKontext);
}

export function Scrollflaeche({
  children,
  contentContainerStyle,
  schluessel,
}: {
  children: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Kennung des gezeigten Bildschirms: Ändert sie sich, beginnt die Fläche wieder ganz oben. */
  schluessel?: string;
}) {
  const flaeche = useRef<ScrollViewInstance>(null);
  const tastaturOffen = useRef(false);
  const nachOben = useCallback(() => scrolleNachOben(flaeche.current), []);
  const [gesperrt, setGesperrt] = useState(false);
  const [hoehe, setHoehe] = useState(0);
  const [inhalt, setInhalt] = useState(0);
  const sperre = useCallback<Sperre>((g) => setGesperrt(g), []);
  const wert = useMemo(() => sperre, [sperre]);
  // Ein Punkt Spielraum, damit Rundungen nicht schon Scrollen erlauben.
  const zuGross = hoehe > 0 && inhalt > hoehe + 1;

  // Tastatur zu: Passt der Inhalt, darf nichts verschoben bleiben.
  useEffect(() => {
    const zu = () => {
      tastaturOffen.current = false;
      if (!zuGross) nachOben();
    };
    const abos = [
      Keyboard.addListener('keyboardDidShow', () => {
        tastaturOffen.current = true;
        // Unter dem Eingabefeld stehen die Knöpfe (z. B. „Raten“, „Doch nicht“, „Passen“): ganz
        // nach unten, damit sie über der Tastatur zu sehen sind (Android-Test 23.12.).
        setTimeout(() => flaeche.current?.scrollToEnd({ animated: true }), 50);
      }),
      Keyboard.addListener('keyboardDidHide', zu),
    ];
    // Auf dem iPhone schon, wenn sie zu fahren beginnt, damit nichts nachruckt.
    if (Platform.OS === 'ios') abos.push(Keyboard.addListener('keyboardWillHide', zu));
    return () => abos.forEach((abo) => abo.remove());
  }, [nachOben, zuGross]);

  // Der Inhalt passt (wieder) auf den Bildschirm: zurück nach oben. Solange die Tastatur offen
  // ist, nicht, sonst verschwände das Eingabefeld hinter ihr.
  // Im Browser nicht: Dort schwankt die Messung beim Wischen, und die Fläche sprang mitten im
  // Scrollen nach oben (das Wischen ging „ins Leere“).
  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (!zuGross && !tastaturOffen.current) nachOben();
  }, [zuGross, hoehe, inhalt, nachOben]);

  const meldePlatz = useContext(PlatzKontext);
  useEffect(() => {
    if (meldePlatz && hoehe > 0 && inhalt > 0) meldePlatz(inhalt, hoehe);
  }, [meldePlatz, inhalt, hoehe]);

  // Ein neuer Bildschirm beginnt immer oben, auch wenn der vorige nach unten gescrollt war.
  useEffect(() => {
    nachOben();
  }, [schluessel, nachOben]);

  return (
    <SperrKontext.Provider value={wert}>
      <ScrollView
        ref={flaeche}
        testID="scrollflaeche"
        contentContainerStyle={contentContainerStyle}
        scrollEventThrottle={32}
        onScroll={(e) => {
          // Verschoben, obwohl alles passt und keine Tastatur offen ist: zurück. Nicht im
          // Browser (siehe oben); dort kann eine Fläche, deren Inhalt passt, nicht verrutschen.
          if (Platform.OS === 'web') return;
          if (!zuGross && !tastaturOffen.current && e.nativeEvent.contentOffset.y > 0.5) nachOben();
        }}
        keyboardShouldPersistTaps="handled"
        // Im Browser scrollt eine Fläche, deren Inhalt passt, ohnehin nicht. Dort nicht auf die
        // Messung warten: Bis sie da war, blieb eine neu geöffnete Seite sonst kurz starr.
        scrollEnabled={(zuGross || Platform.OS === 'web') && !gesperrt}
        onLayout={(e) => setHoehe(e.nativeEvent.layout.height)}
        onContentSizeChange={(_, h) => setInhalt(h)}
      >
        <ScrolltKontext.Provider value={zuGross}>{children}</ScrolltKontext.Provider>
      </ScrollView>
    </SperrKontext.Provider>
  );
}
