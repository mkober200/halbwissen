import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ALTERSSTUFEN } from '@/content/schema';
import type { Altersstufe } from '@/content/ziehen';
import { Dialog } from '@/ui/Dialog';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';

type Props = { wert: Altersstufe; onWahl: (stufe: Altersstufe) => void };

/**
 * Altersstufe beim Start der Partie (DECISIONS.md): drei Knöpfe, jeder sagt, was ihn ausmacht.
 * 18+ erst nach Bestätigung „Alle hier sind mindestens 18“ (SPEC 15.3).
 */
export function AltersWahl({ wert, onWahl }: Props) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const [dialog, setDialog] = useState(false);

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('alter.titel')}
      style={styles.gruppe}
      testID="alters-wahl"
    >
      {ALTERSSTUFEN.map((stufe) => {
        const gewaehlt = stufe === wert;
        const schrift = gewaehlt ? farben.hintergrund : farben.text;
        return (
          <Pressable
            key={stufe}
            accessibilityRole="radio"
            accessibilityState={{ checked: gewaehlt }}
            accessibilityLabel={`${t(`alter.${stufe}.titel`)}. ${t(`alter.${stufe}.text`)}`}
            onPress={() => (stufe === 'erwachsen' && !gewaehlt ? setDialog(true) : onWahl(stufe))}
            testID={`alter-${stufe}`}
            style={({ pressed }) => [
              styles.knopf,
              {
                borderColor: farben.text,
                backgroundColor: gewaehlt ? farben.text : farben.flaeche,
              },
              pressed && styles.gedrueckt,
            ]}
          >
            <Schrift art="textFett" farbe={schrift}>
              {t(`alter.${stufe}.titel`)}
            </Schrift>
            <Schrift art="klein" farbe={schrift}>
              {t(`alter.${stufe}.text`)}
            </Schrift>
          </Pressable>
        );
      })}
      <Dialog
        sichtbar={dialog}
        titel={t('alter.dialogTitel')}
        text={t('alter.dialogText')}
        haupt={{
          titel: t('alter.dialogBestaetigen'),
          onPress: () => {
            setDialog(false);
            onWahl('erwachsen');
          },
        }}
        zweit={{ titel: t('allgemein.abbrechen'), onPress: () => setDialog(false) }}
        onSchliessen={() => setDialog(false)}
        testID="alters-dialog"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  gruppe: { gap: abstand.xs },
  knopf: {
    minHeight: TIPPFLAECHE_MIN,
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.xs,
    borderWidth: 2,
    borderRadius: radius.klein + 2,
  },
  gedrueckt: { opacity: 0.7 },
});
