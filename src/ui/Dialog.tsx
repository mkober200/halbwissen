import { Modal, StyleSheet, View } from 'react-native';

import { Karte } from './Karte';
import { Knopf } from './Knopf';
import { Schrift } from './Schrift';
import { useTheme } from './theme';
import { abstand, kante, kraeftigerRand, radius } from './tokens';

type Aktion = {
  titel: string;
  onPress: () => void;
  /** Dreht sich, solange es lädt (z. B. „Fortsetzen“, bis die Partie da ist). */
  laedt?: boolean;
};

type InhaltProps = {
  titel: string;
  text?: string;
  /** Die eine Hauptaktion. */
  haupt: Aktion;
  /** Optional: Abbrechen oder Alternative. */
  zweit?: Aktion;
  testID?: string;
};

type Props = InhaltProps & {
  sichtbar: boolean;
  /** Zurück-Taste unter Android oder Tippen neben den Dialog. */
  onSchliessen: () => void;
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
      <View style={styles.abdunkeln}>
        <DialogKarte titel={titel} text={text} haupt={haupt} zweit={zweit} testID={testID} />
      </View>
    </Modal>
  );
}

/**
 * Nur die Karte des Dialogs, ohne eigenes Fenster. Für Rückfragen in einem Fenster, das schon
 * offen ist: Zwei Fenster, die gleichzeitig zugehen, lassen unter iOS ein unsichtbares Fenster
 * zurück, das alle Tipps schluckt.
 */
export function DialogKarte({ titel, text, haupt, zweit, testID }: InhaltProps) {
  const { modus } = useTheme();
  return (
    <Karte style={[styles.karte, { borderColor: kraeftigerRand[modus] }]} testID={testID}>
      <View accessible accessibilityRole="header">
        <Schrift art="ueberschrift">{titel}</Schrift>
      </View>
      {text ? <Schrift>{text}</Schrift> : null}
      <View style={styles.knoepfe}>
        <Knopf
          titel={haupt.titel}
          onPress={haupt.onPress}
          laedt={haupt.laedt}
          testID={testID ? `${testID}-ja` : undefined}
        />
        {zweit && !haupt.laedt ? (
          <Knopf titel={zweit.titel} onPress={zweit.onPress} art="zweit" />
        ) : null}
      </View>
    </Karte>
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
    borderWidth: 2.5,
    borderBottomWidth: kante.knopf,
    borderRadius: radius.gross,
  },
  knoepfe: {
    gap: abstand.s,
    marginTop: abstand.s,
  },
});
