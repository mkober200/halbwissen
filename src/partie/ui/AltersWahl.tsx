import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ALTERSSTUFEN } from '@/content/schema';
import type { Altersstufe } from '@/content/ziehen';
import { Dialog } from '@/ui/Dialog';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  gewaehltFlaeche,
  kante,
  radius,
  textAufFlaeche,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { Taste } from '@/ui/Taste';

type Props = { wert: Altersstufe; onWahl: (stufe: Altersstufe) => void };

/**
 * Altersstufe beim Start der Partie (DECISIONS.md): drei Knöpfe, jeder sagt, was ihn ausmacht.
 * 18+ erst nach Bestätigung „Alle hier sind mindestens 18“ (SPEC 15.3).
 */
export function AltersWahl({ wert, onWahl }: Props) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const [dialog, setDialog] = useState(false);
  const Haken = symbol.haken;

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('alter.titel')}
      style={styles.gruppe}
      testID="alters-wahl"
    >
      {ALTERSSTUFEN.map((stufe) => {
        const gewaehlt = stufe === wert;
        return (
          <Taste
            key={stufe}
            accessibilityRole="radio"
            accessibilityState={{ checked: gewaehlt }}
            accessibilityLabel={`${t(`alter.${stufe}.titel`)}. ${t(`alter.${stufe}.text`)}`}
            onPress={() => (stufe === 'erwachsen' && !gewaehlt ? setDialog(true) : onWahl(stufe))}
            testID={`alter-${stufe}`}
            style={({ pressed }) => [
              styles.knopf,
              gewaehlt
                ? { borderColor: farben.akzent, backgroundColor: gewaehltFlaeche[modus] }
                : { borderColor: farben.linien, backgroundColor: farben.flaeche },
              pressed && styles.gedrueckt,
            ]}
          >
            <Schrift art="textFett">{t(`alter.${stufe}.titel`)}</Schrift>
            <Schrift art="klein" gedaempft={!gewaehlt}>
              {t(`alter.${stufe}.text`)}
            </Schrift>
            {gewaehlt ? (
              <View style={[styles.haken, { backgroundColor: farben.akzent }]}>
                <Haken size={12} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
              </View>
            ) : null}
          </Taste>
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
  gruppe: { gap: abstand.s },
  knopf: {
    minHeight: TIPPFLAECHE_MIN,
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.xs,
    borderWidth: 2,
    borderBottomWidth: 2 + kante.kachel,
    borderRadius: radius.kachel - 4,
  },
  haken: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gedrueckt: { opacity: 0.7 },
});
