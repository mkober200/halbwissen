import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, TextInput, type TextInputProps } from 'react-native';

import {
  holeKontaktBaum,
  KONTAKT_ADRESSE_MAX,
  KONTAKT_TEXT_MAX,
  type KontaktGrund,
  sendeKontakt,
} from '@/kontakt/kontakt';
import { Bildschirm } from '@/ui/Bildschirm';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  kante,
  kraeftigerRand,
  radius,
  schriftfamilie,
  schriftgroesse,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { useSchriftFaktor } from '@/ui/zugang';

type Stand = 'eingabe' | 'sendet' | 'gesendet';

/**
 * Kontaktformular (DECISIONS.md „Kontaktformular in der App“): der zweite schnelle Kontaktweg
 * des Impressums neben der E-Mail. Die Nachricht landet in Firebase und ist nur in der
 * Firebase-Konsole lesbar.
 */
export default function Kontakt() {
  const { t } = useTranslation('recht');
  const [text, setzeText] = useState('');
  const [adresse, setzeAdresse] = useState('');
  const [stand, setzeStand] = useState<Stand>('eingabe');
  const [grund, setzeGrund] = useState<KontaktGrund | null>(null);
  const verfuegbar = holeKontaktBaum() !== null;

  const senden = async () => {
    setzeStand('sendet');
    setzeGrund(null);
    const app = `${Platform.OS} ${Constants.expoConfig?.version ?? '?'}`;
    const ergebnis = await sendeKontakt(holeKontaktBaum(), text, adresse, app);
    if (ergebnis.ok) {
      setzeStand('gesendet');
    } else {
      setzeGrund(ergebnis.grund as KontaktGrund);
      setzeStand('eingabe');
    }
  };

  if (stand === 'gesendet') {
    return (
      <Bildschirm
        titel={t('kontakt.titel')}
        onZurueck={() => router.back()}
        testID="recht-kontakt"
        unten={
          <Knopf
            titel={t('kontakt.fertig')}
            onPress={() => router.back()}
            testID="kontakt-fertig"
          />
        }
      >
        <Karte style={styles.karte}>
          <Schrift art="textFett" accessibilityRole="header">
            {t('kontakt.gesendetTitel')}
          </Schrift>
          <Schrift art="text">
            {adresse.trim() ? t('kontakt.gesendetMitAntwort') : t('kontakt.gesendetOhneAntwort')}
          </Schrift>
        </Karte>
      </Bildschirm>
    );
  }

  return (
    <Bildschirm
      titel={t('kontakt.titel')}
      onZurueck={() => router.back()}
      testID="recht-kontakt"
      unten={
        verfuegbar ? (
          <Knopf
            titel={stand === 'sendet' ? t('kontakt.sendet') : t('kontakt.senden')}
            deaktiviert={stand === 'sendet' || text.trim() === ''}
            onPress={() => void senden()}
            testID="kontakt-senden"
          />
        ) : null
      }
    >
      <Karte style={styles.karte}>
        <Schrift art="text">
          {verfuegbar ? t('kontakt.einleitung') : t('kontakt.nichtVerfuegbar')}
        </Schrift>
      </Karte>
      {verfuegbar ? (
        <>
          <Feld
            beschriftung={t('kontakt.nachricht')}
            value={text}
            onChangeText={setzeText}
            maxLength={KONTAKT_TEXT_MAX}
            multiline
            hoch
            testID="kontakt-text"
          />
          <Schrift art="klein" gedaempft>
            {t('kontakt.zeichen', { anzahl: text.length, max: KONTAKT_TEXT_MAX })}
          </Schrift>
          <Feld
            beschriftung={t('kontakt.antwortAn')}
            value={adresse}
            onChangeText={setzeAdresse}
            maxLength={KONTAKT_ADRESSE_MAX}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            testID="kontakt-adresse"
          />
          {grund ? (
            <Schrift art="textFett" accessibilityLiveRegion="polite" testID="kontakt-fehler">
              {t(`kontakt.fehler.${grund}`)}
            </Schrift>
          ) : null}
          <Schrift art="klein" gedaempft>
            {t('kontakt.datenschutz')}
          </Schrift>
        </>
      ) : null}
    </Bildschirm>
  );
}

function Feld({
  beschriftung,
  hoch,
  ...rest
}: TextInputProps & { beschriftung: string; hoch?: boolean }) {
  const { farben, modus } = useTheme();
  const faktor = useSchriftFaktor();
  return (
    <>
      <Schrift art="textFett">{beschriftung}</Schrift>
      <TextInput
        {...rest}
        accessibilityLabel={beschriftung}
        placeholderTextColor={farben.textGedaempft}
        textAlignVertical={hoch ? 'top' : 'center'}
        style={[
          styles.feld,
          hoch && styles.hoch,
          {
            borderColor: kraeftigerRand[modus],
            backgroundColor: farben.flaeche,
            color: farben.text,
            fontSize: schriftgroesse.text * faktor,
          },
        ]}
      />
    </>
  );
}

const styles = StyleSheet.create({
  karte: { padding: abstand.m, gap: abstand.s },
  feld: {
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    borderWidth: 2.5,
    borderBottomWidth: kante.kachel + 1,
    borderRadius: radius.karte,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
    fontFamily: schriftfamilie.text,
  },
  hoch: { minHeight: 160 },
});
