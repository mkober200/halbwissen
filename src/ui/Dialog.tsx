import { Modal, StyleSheet, View } from 'react-native';

import { Karte } from './Karte';
import { Knopf } from './Knopf';
import { Schrift } from './Schrift';
import { abstand } from './tokens';

type Aktion = { titel: string; onPress: () => void };

type Props = {
  sichtbar: boolean;
  titel: string;
  text?: string;
  /** Die eine Hauptaktion. */
  haupt: Aktion;
  /** Optional: Abbrechen oder Alternative. */
  zweit?: Aktion;
  /** Zurück-Taste unter Android oder Tippen neben den Dialog. */
  onSchliessen: () => void;
  testID?: string;
};

/**
 * Rückfrage mit Titel, kurzem Text und höchstens zwei Knöpfen.
 * Der Hintergrund wird nur abgedunkelt, nicht unscharf (kein Glas-Effekt, SPEC 16.1).
 */
export function Dialog({ sichtbar, titel, text, haupt, zweit, onSchliessen, testID }: Props) {
  return (
    <Modal
      transparent
      visible={sichtbar}
      animationType="fade"
      onRequestClose={onSchliessen}
      statusBarTranslucent
    >
      <View style={styles.abdunkeln} testID={testID}>
        <Karte style={styles.karte}>
          <View accessible accessibilityRole="header">
            <Schrift art="ueberschrift">{titel}</Schrift>
          </View>
          {text ? <Schrift>{text}</Schrift> : null}
          <View style={styles.knoepfe}>
            <Knopf titel={haupt.titel} onPress={haupt.onPress} />
            {zweit ? <Knopf titel={zweit.titel} onPress={zweit.onPress} art="zweit" /> : null}
          </View>
        </Karte>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  abdunkeln: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: abstand.l,
    backgroundColor: 'rgba(20, 19, 24, 0.6)',
  },
  karte: {
    alignSelf: 'stretch',
    maxWidth: 440,
    width: '100%',
    marginHorizontal: 'auto',
    gap: abstand.m,
    padding: abstand.l,
  },
  knoepfe: {
    gap: abstand.s,
    marginTop: abstand.s,
  },
});
