/**
 * Ein Bildschirm mit festem Knopf unten, der nicht im Einpass-Rahmen der Partie liegt, z. B.
 * „Eure Joker“ vor der ersten Runde (DECISIONS.md „Hauptknopf immer erreichbar“). Passt der
 * Inhalt nicht, wird er Stufe um Stufe knapper gesetzt (`useEinpassen`, wie die Spielbildschirme).
 * Reicht selbst die knappste Stufe nicht, etwa bei großer Schrift, scrollt nur der Inhalt; der
 * Knopf bleibt unten stehen und ist immer zu erreichen.
 */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useEinpassen } from './einpassen';
import { EngeProvider } from './enge';
import { PlatzMelderProvider, Scrollflaeche } from './Scrollflaeche';
import { abstand } from './tokens';

export function EinpassSeite({
  schluessel,
  oben,
  children,
  unten,
  testID,
}: {
  /**
   * Steht fest über dem Inhalt, z. B. die Überschrift im Farbband: Sie ragt in den Bogen und würde
   * in der Scrollfläche oben abgeschnitten.
   */
  oben?: ReactNode;
  /** Kennung des Bildschirms: Für sie wird die Stufe gemerkt. */
  schluessel: string;
  children: ReactNode;
  /** Steht fest unter dem Inhalt: der Hauptknopf und was dazugehört. */
  unten: ReactNode;
  testID?: string;
}) {
  const einpassen = useEinpassen(`seite|${schluessel}`, `seite|${schluessel}`, true);
  return (
    <View style={styles.ganz} testID={testID}>
      {oben ? <EngeProvider value={einpassen.enge}>{oben}</EngeProvider> : null}
      <PlatzMelderProvider value={einpassen.meldePlatz}>
        <Scrollflaeche schluessel={schluessel} contentContainerStyle={styles.inhalt}>
          <EngeProvider value={einpassen.enge}>{children}</EngeProvider>
        </Scrollflaeche>
      </PlatzMelderProvider>
      <EngeProvider value={einpassen.enge}>
        <View style={styles.unten} testID={testID ? `${testID}-unten` : undefined}>
          {unten}
        </View>
      </EngeProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  ganz: { flex: 1, gap: abstand.s },
  // Der Inhalt füllt die Fläche, damit „oben ausrichten, Knopf unten“ wie vorher aussieht.
  inhalt: { flexGrow: 1 },
  unten: { gap: abstand.s, paddingTop: abstand.xs },
});
