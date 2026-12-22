import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { Spielstufe } from '@/content/ziehen';
import type { Schwierigkeit } from '@/engine/minispiel';
import { Dialog } from '@/ui/Dialog';
import { Schalter } from '@/ui/Schalter';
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

type Props = { wert: Spielstufe; onWahl: (stufe: Spielstufe) => void };

/** Text-Schlüssel der Schwierigkeiten unter `alter.*`. */
export const STUFEN_NAMEN = { 1: 'leicht', 2: 'mittel', 3: 'schwer' } as const satisfies Record<
  Schwierigkeit,
  string
>;

const STUFEN = ([1, 2, 3] as const).map((wert) => ({ wert, schluessel: STUFEN_NAMEN[wert] }));

/**
 * Schwierigkeit beim Start der Partie (DECISIONS.md „Schwierigkeit: Spielstart, 18+-Schalter und
 * Skill-Spiele“): drei Knöpfe Leicht, Mittel, Schwer, jeder mit einem kurzen Satz, darunter der
 * 18+-Schalter. 18+ geht nur nach Bestätigung „Alle hier sind mindestens 18“ (SPEC 15.3).
 */
export function StufenWahl({ wert, onWahl }: Props) {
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
      {STUFEN.map(({ wert: stufe, schluessel }) => {
        const gewaehlt = stufe === wert.schwierigkeit;
        return (
          <Taste
            key={stufe}
            accessibilityRole="radio"
            accessibilityState={{ checked: gewaehlt }}
            accessibilityLabel={`${t(`alter.${schluessel}.titel`)}. ${t(`alter.${schluessel}.text`)}`}
            onPress={() => onWahl({ ...wert, schwierigkeit: stufe })}
            testID={`alter-${schluessel}`}
            style={({ pressed }) => [
              styles.knopf,
              gewaehlt
                ? { borderColor: farben.akzent, backgroundColor: gewaehltFlaeche[modus] }
                : { borderColor: farben.linien, backgroundColor: farben.flaeche },
              pressed && styles.gedrueckt,
            ]}
          >
            <Schrift art="textFett">{t(`alter.${schluessel}.titel`)}</Schrift>
            <Schrift art="klein" gedaempft={!gewaehlt}>
              {t(`alter.${schluessel}.text`)}
            </Schrift>
            {gewaehlt ? (
              <View style={[styles.haken, { backgroundColor: farben.akzent }]}>
                <Haken size={12} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
              </View>
            ) : null}
          </Taste>
        );
      })}
      <Schalter
        titel={t('alter.ab18.titel')}
        beschreibung={t('alter.ab18.text')}
        wert={wert.ab18}
        onAendern={(an) => (an ? setDialog(true) : onWahl({ ...wert, ab18: false }))}
        testID="alter-ab18"
      />
      <Dialog
        sichtbar={dialog}
        titel={t('alter.dialogTitel')}
        text={t('alter.dialogText')}
        haupt={{
          titel: t('alter.dialogBestaetigen'),
          onPress: () => {
            setDialog(false);
            onWahl({ ...wert, ab18: true });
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
