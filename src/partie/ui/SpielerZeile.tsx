import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Avatar as AvatarTyp } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';

type Props = {
  name: string;
  avatar: AvatarTyp;
  /** Kleiner Text unter dem Namen. */
  zusatz?: string;
  /** Links vor dem Avatar, z. B. der Platz. */
  vorne?: ReactNode;
  /** Rechts, z. B. Chips oder ein Knopf. */
  hinten?: ReactNode;
  hervorgehoben?: boolean;
  testID?: string;
};

/** Eine Zeile mit Avatar und Name, für Spielerlisten und Ranglisten. */
export function SpielerZeile({
  name,
  avatar,
  zusatz,
  vorne,
  hinten,
  hervorgehoben,
  testID,
}: Props) {
  const { farben } = useTheme();
  return (
    <View
      testID={testID}
      style={[
        styles.zeile,
        {
          backgroundColor: farben.flaeche,
          borderColor: hervorgehoben ? farben.chips : farben.linien,
        },
        hervorgehoben && styles.hervorgehoben,
      ]}
    >
      {vorne}
      <Avatar wahl={avatar} groesse={40} />
      <View style={styles.name}>
        <Schrift art="textFett" numberOfLines={1}>
          {name}
        </Schrift>
        {zusatz ? (
          <Schrift art="klein" gedaempft numberOfLines={2}>
            {zusatz}
          </Schrift>
        ) : null}
      </View>
      {hinten}
    </View>
  );
}

const styles = StyleSheet.create({
  zeile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
    borderWidth: 1,
    borderRadius: radius.klein,
  },
  hervorgehoben: { borderWidth: 2 },
  name: { flex: 1 },
});
