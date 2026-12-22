import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View } from 'react-native';

import {
  EIGENE_HOECHSTENS,
  EIGENE_SPIELE,
  EIGENE_TEXT_MAX,
  type EigenesSpiel,
  entferne,
  fuegeHinzu,
  istGueltig,
} from '@/content/eigene';
import { setzeEinstellung, useEinstellung } from '@/einstellungen/store';
import { useVollversion } from '@/kauf';
import { Auswahl } from '@/ui/Auswahl';
import { Bildschirm } from '@/ui/Bildschirm';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schalter } from '@/ui/Schalter';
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

/**
 * Insider-Paket (DECISIONS.md „Insider-Paket: eigene Fragen der Runde“): Die Runde schreibt
 * eigene Fragen für Wer von uns …?, Ganz ehrlich und Glaubst du mir?. Gehört zur Vollversion,
 * bleibt nur auf diesem Handy.
 */
export default function EigeneFragen() {
  const { t } = useTranslation();
  const vollversion = useVollversion();
  const liste = useEinstellung('eigeneFragen');
  const [spiel, setSpiel] = useState<EigenesSpiel>('werVonUns');
  const [text, setText] = useState('');
  const [wahr, setWahr] = useState<boolean | undefined>(undefined);
  const [ab18, setAb18] = useState(false);
  const [gespeichert, setGespeichert] = useState(false);
  const voll = liste.length >= EIGENE_HOECHSTENS;
  const neu = { spiel, text, ab18, ...(wahr === undefined ? {} : { wahr }) };
  const gueltig = istGueltig(neu) && !voll;

  const speichern = () => {
    void setzeEinstellung('eigeneFragen', fuegeHinzu(liste, neu));
    setText('');
    setWahr(undefined);
    setGespeichert(true);
  };

  if (!vollversion) {
    return (
      <Bildschirm
        titel={t('eigeneFragen.titel')}
        onZurueck={() => router.back()}
        mittig
        testID="eigene-fragen"
        unten={
          <Knopf
            titel={t('eigeneFragen.zurVollversion')}
            onPress={() => router.replace('/vollversion')}
            testID="eigene-fragen-vollversion"
          />
        }
      >
        <Karte style={styles.karte}>
          <Schrift art="textFett">{t('eigeneFragen.nurVollversion')}</Schrift>
          <Schrift>{t('eigeneFragen.hinweis')}</Schrift>
        </Karte>
      </Bildschirm>
    );
  }

  return (
    <Bildschirm
      titel={t('eigeneFragen.titel')}
      onZurueck={() => router.back()}
      testID="eigene-fragen"
      unten={
        <Knopf
          titel={t('eigeneFragen.hinzufuegen')}
          deaktiviert={!gueltig}
          onPress={speichern}
          testID="eigene-fragen-speichern"
        />
      }
    >
      <Schrift gedaempft>{t('eigeneFragen.hinweis')}</Schrift>

      <Karte style={styles.karte}>
        <Schrift art="textFett">{t('eigeneFragen.spiel')}</Schrift>
        <Auswahl<EigenesSpiel>
          beschriftung={t('eigeneFragen.spiel')}
          optionen={EIGENE_SPIELE.map((id) => ({ wert: id, titel: t(`spiele.${id}.name`) }))}
          wert={spiel}
          onWahl={(wert) => {
            setSpiel(wert);
            setGespeichert(false);
          }}
          testID="eigene-fragen-spiel"
        />
        <Schrift art="klein" gedaempft>
          {t(`eigeneFragen.tipp_${spiel}`)}
        </Schrift>
        <Feld
          beschriftung={t(
            spiel === 'glaubstDuMir' ? 'eigeneFragen.textBehauptung' : 'eigeneFragen.text',
          )}
          value={text}
          onChangeText={(wert) => {
            setText(wert);
            setGespeichert(false);
          }}
          placeholder={t(`eigeneFragen.beispiel_${spiel}`)}
          maxLength={EIGENE_TEXT_MAX}
          testID="eigene-fragen-text"
        />
        <Schrift art="klein" gedaempft>
          {t('eigeneFragen.zeichen', { anzahl: text.length, max: EIGENE_TEXT_MAX })}
        </Schrift>
        {spiel === 'glaubstDuMir' ? (
          <>
            <Schrift art="textFett">{t('eigeneFragen.stimmt')}</Schrift>
            <Auswahl<'' | 'ja' | 'nein'>
              beschriftung={t('eigeneFragen.stimmt')}
              optionen={[
                { wert: 'ja', titel: t('eigeneFragen.ja') },
                { wert: 'nein', titel: t('eigeneFragen.nein') },
              ]}
              wert={wahr === undefined ? '' : wahr ? 'ja' : 'nein'}
              onWahl={(wert) => setWahr(wert === 'ja')}
              testID="eigene-fragen-wahr"
            />
          </>
        ) : null}
        <Schalter
          titel={t('eigeneFragen.ab18')}
          beschreibung={t('eigeneFragen.ab18Beschreibung')}
          wert={ab18}
          onAendern={setAb18}
          testID="eigene-fragen-ab18"
        />
        {gespeichert ? (
          <Schrift accessibilityLiveRegion="polite" testID="eigene-fragen-gespeichert">
            {t('eigeneFragen.gespeichert')}
          </Schrift>
        ) : null}
        {voll ? (
          <Schrift art="textFett">{t('eigeneFragen.voll', { max: EIGENE_HOECHSTENS })}</Schrift>
        ) : null}
      </Karte>

      <Schrift art="etikett" accessibilityRole="header">
        {t('eigeneFragen.liste')}
      </Schrift>
      {liste.length === 0 ? (
        <Schrift gedaempft>{t('eigeneFragen.leer')}</Schrift>
      ) : (
        [...liste].reverse().map((frage) => (
          <Karte key={frage.nr} style={styles.eintrag} testID={`eigene-frage-${frage.nr}`}>
            <View style={styles.eintragText}>
              <Schrift art="klein" gedaempft>
                {[
                  t(`spiele.${frage.spiel}.name`),
                  frage.wahr === undefined
                    ? null
                    : t(frage.wahr ? 'eigeneFragen.antwortStimmt' : 'eigeneFragen.antwortUnsinn'),
                  frage.ab18 ? '18+' : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Schrift>
              <Schrift>{frage.text}</Schrift>
            </View>
            <Knopf
              art="text"
              titel={t('eigeneFragen.loeschen')}
              beschriftung={t('eigeneFragen.loeschenBeschriftung', { text: frage.text })}
              onPress={() => void setzeEinstellung('eigeneFragen', entferne(liste, frage.nr))}
              testID={`eigene-frage-loeschen-${frage.nr}`}
            />
          </Karte>
        ))
      )}
    </Bildschirm>
  );
}

function Feld({
  beschriftung,
  ...rest
}: React.ComponentProps<typeof TextInput> & { beschriftung: string }) {
  const { farben, modus } = useTheme();
  const faktor = useSchriftFaktor();
  return (
    <>
      <Schrift art="textFett">{beschriftung}</Schrift>
      <TextInput
        {...rest}
        multiline
        accessibilityLabel={beschriftung}
        placeholderTextColor={farben.textGedaempft}
        textAlignVertical="top"
        style={[
          styles.feld,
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
  eintrag: { padding: abstand.m, gap: abstand.s },
  eintragText: { gap: abstand.xs },
  feld: {
    minHeight: TIPPFLAECHE_MIN * 2,
    borderWidth: 2.5,
    borderBottomWidth: kante.kachel + 1,
    borderRadius: radius.karte,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
    fontFamily: schriftfamilie.text,
  },
});
