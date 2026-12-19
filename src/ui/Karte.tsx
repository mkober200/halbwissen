import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from './theme';
import { abstand, radius, schatten } from './tokens';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Eine Fläche wie eine echte Karte: Papier, feiner Rand, leichter Schatten (SPEC 16.1). */
export function Karte({ children, style, testID }: Props) {
  const { farben } = useTheme();
  return (
    <View
      testID={testID}
      style={[
        styles.karte,
        schatten.karte,
        { backgroundColor: farben.flaeche, borderColor: farben.linien },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  karte: {
    borderWidth: 1,
    borderRadius: radius.karte,
    padding: abstand.m,
  },
});
