/**
 * Scrollbarer Inhalt, der sich sperren lässt (Wunsch des Nutzers: Regler sofort ziehen können).
 * Auf dem iPhone schnappt sich der ScrollView sonst jede Fingerbewegung, und ein Regler oder ein
 * Spielfeld reagiert erst, wenn man den Finger kurz stillhält. Deshalb:
 * - Passt der Inhalt auf den Bildschirm, scrollt (und federt) gar nichts.
 * - Ein Regler oder Spielfeld sperrt das Scrollen, solange der Finger darauf liegt (`useScrollSperre`).
 */
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { ScrollView, type StyleProp, type ViewStyle } from 'react-native';

type Sperre = (gesperrt: boolean) => void;

const SperrKontext = createContext<Sperre>(() => undefined);

/** Sperrt das Scrollen der umgebenden Fläche, solange `true` gemeldet ist. */
export function useScrollSperre(): Sperre {
  return useContext(SperrKontext);
}

export function Scrollflaeche({
  children,
  contentContainerStyle,
}: {
  children: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
}) {
  const [gesperrt, setGesperrt] = useState(false);
  const [hoehe, setHoehe] = useState(0);
  const [inhalt, setInhalt] = useState(0);
  const sperre = useCallback<Sperre>((g) => setGesperrt(g), []);
  const wert = useMemo(() => sperre, [sperre]);
  // Ein Punkt Spielraum, damit Rundungen nicht schon Scrollen erlauben.
  const zuGross = hoehe > 0 && inhalt > hoehe + 1;
  return (
    <SperrKontext.Provider value={wert}>
      <ScrollView
        contentContainerStyle={contentContainerStyle}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={zuGross && !gesperrt}
        onLayout={(e) => setHoehe(e.nativeEvent.layout.height)}
        onContentSizeChange={(_, h) => setInhalt(h)}
      >
        {children}
      </ScrollView>
    </SperrKontext.Provider>
  );
}
