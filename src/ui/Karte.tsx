import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from './theme';
import { abstand, kante, radius } from './tokens';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Eine Fläche wie eine echte Karte: Papier, klarer Rand, dickere Unterkante (DECISIONS.md „Neues Design“). */
export function Karte({ children, style, testID }: Props) {
  const { farben } = useTheme();
  return (
    <View
      testID={testID}
      style={[styles.karte, { backgroundColor: farben.flaeche, borderColor: farben.linien }, style]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  karte: {
    borderWidth: 2,
    borderBottomWidth: kante.kachel,
    borderRadius: radius.kachel,
    padding: abstand.m,
  },
});
