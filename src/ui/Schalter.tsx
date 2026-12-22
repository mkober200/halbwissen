import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Schrift } from './Schrift';
import { symbol } from './symbole';
import { useTheme } from './theme';
import { abstand, bewegung, kraeftigerRand, TIPPFLAECHE_MIN } from './tokens';
import { useBewegungReduziert } from './zugang';
import { Taste } from './Taste';

type Props = {
  titel: string;
  beschreibung?: string;
  wert: boolean;
  onAendern: (wert: boolean) => void;
  testID?: string;
};

const SPUR_BREITE = 58;
const SPUR_HOEHE = 34;
const KNAUF = 24;
const RAND = 2.5;
/** Der Schalter ist nur 34 pt hoch: So groß ist die Fläche, die einen Tipp annimmt (mind. 48 pt). */
const TREFFER_RAND = { top: 10, bottom: 10, left: 12, right: 12 } as const;
/** So weit wandert der Knauf von „aus“ nach „an“. */
const WEG = SPUR_BREITE - KNAUF - 2 * RAND - 2 * 2.5;

/**
 * Zeile mit An/Aus-Schalter. Nur der Schalter selbst ist antippbar, nicht die Zeile. Der Schalter ist selbst gezeichnet,
 * damit er auf iOS und Android gleich aussieht und zum Tintenrand der Knöpfe passt: an = rot mit
 * Haken im Knauf, aus = blass. An und Aus erkennt man an der Stellung, nicht nur an der Farbe.
 */
export function Schalter({ titel, beschreibung, wert, onAendern, testID }: Props) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const reduziert = useBewegungReduziert();
  const stellung = useSharedValue(wert ? 1 : 0);
  const Haken = symbol.haken;

  useEffect(() => {
    const ziel = wert ? 1 : 0;
    stellung.set(reduziert ? ziel : withTiming(ziel, { duration: bewegung.kurz }));
  }, [wert, reduziert, stellung]);

  const knauf = useAnimatedStyle(() => ({ transform: [{ translateX: stellung.value * WEG }] }));

  return (
    <View style={styles.zeile} testID={testID ? `${testID}-zeile` : undefined}>
      <View style={styles.texte}>
        <Schrift art="textFett">{titel}</Schrift>
        {beschreibung ? (
          <Schrift art="klein" gedaempft>
            {beschreibung}
          </Schrift>
        ) : null}
      </View>
      {/* Der Zustand steht auch als Wort daneben, damit niemand rätseln muss (Wunsch des Nutzers). */}
      <Schrift
        art="klein"
        gedaempft={!wert}
        style={styles.zustand}
        testID={testID ? `${testID}-zustand` : undefined}
      >
        {wert ? t('allgemein.an') : t('allgemein.aus')}
      </Schrift>
      {/* Nur der Schalter selbst schaltet, nicht die ganze Zeile (DECISIONS.md „Auswahl nur mit echtem Tipp“). */}
      <Taste
        accessibilityRole="switch"
        accessibilityState={{ checked: wert }}
        accessibilityLabel={titel}
        accessibilityHint={beschreibung}
        onPress={() => onAendern(!wert)}
        hitSlop={TREFFER_RAND}
        testID={testID}
        style={[
          styles.spur,
          {
            backgroundColor: wert ? farben.akzent : farben.linien,
            borderColor: kraeftigerRand[modus],
          },
        ]}
      >
        <Animated.View
          style={[
            styles.knauf,
            { backgroundColor: farben.flaeche, borderColor: kraeftigerRand[modus] },
            knauf,
          ]}
        >
          {/* Fett, weil der normale Strich in 12 pt zu dünn wäre. */}
          {wert ? <Haken size={12} color={farben.akzent} weight="bold" /> : null}
        </Animated.View>
      </Taste>
    </View>
  );
}

const styles = StyleSheet.create({
  zeile: {
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    paddingVertical: abstand.s,
  },
  texte: {
    flex: 1,
    gap: 2,
  },
  zustand: {
    minWidth: 28,
    textAlign: 'right',
  },
  spur: {
    width: SPUR_BREITE,
    height: SPUR_HOEHE,
    borderRadius: SPUR_HOEHE / 2,
    borderWidth: RAND,
    padding: 2.5,
    justifyContent: 'center',
  },
  knauf: {
    width: KNAUF,
    height: KNAUF,
    borderRadius: KNAUF / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
