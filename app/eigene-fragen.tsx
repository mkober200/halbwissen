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
import { SYMBOL_GEWICHT, spielSymbol, symbol } from '@/ui/symbole';
import { Taste } from '@/ui/Taste';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  type Flaechenfarbe,
  goldFlaeche,
  kante,
  kraeftigerRand,
  radius,
  schriftfamilie,
  saeulenFlaeche,
  schriftgroesse,
  textAufFlaeche,
  textAufGold,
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
  const { farben, modus } = useTheme();
  const Papierkorb = symbol.papierkorb;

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

  const SAEULE: Record<EigenesSpiel, Flaechenfarbe> = {
    werVonUns: saeulenFlaeche.soziales,
    handAufsHerz: saeulenFlaeche.soziales,
    glaubstDuMir: saeulenFlaeche.bluff,
  };
  const farbe = SAEULE[spiel];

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
      <View
        style={[
          styles.kopf,
          {
            backgroundColor: saeulenFlaeche.soziales.basis,
            borderBottomColor: saeulenFlaeche.soziales.kante,
          },
        ]}
      >
        <Schrift art="ueberschrift" farbe={textAufFlaeche} mittig accessibilityRole="header">
          {t('eigeneFragen.kopfTitel')}
        </Schrift>
        <Schrift farbe={textAufFlaeche} mittig>
          {t('eigeneFragen.hinweis')}
        </Schrift>
        <View style={[styles.zaehler, { backgroundColor: goldFlaeche.basis }]}>
          <Schrift art="etikett" farbe={textAufGold} testID="eigene-fragen-anzahl">
            {t('eigeneFragen.anzahl', { count: liste.length })}
          </Schrift>
        </View>
      </View>

      <Schrift art="etikett" gedaempft accessibilityRole="header">
        {t('eigeneFragen.schritt1')}
      </Schrift>
      <View style={styles.spiele} accessibilityRole="radiogroup">
        {EIGENE_SPIELE.map((id) => {
          const Symbol = spielSymbol[id];
          const gewaehlt = id === spiel;
          const f = SAEULE[id];
          return (
            <Taste
              key={id}
              onPress={() => {
                setSpiel(id);
                setGespeichert(false);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: gewaehlt }}
              accessibilityLabel={t(`spiele.${id}.name`)}
              testID={`eigene-fragen-spiel-${id}`}
              style={[
                styles.spielKachel,
                gewaehlt
                  ? { backgroundColor: f.basis, borderColor: f.kante, borderBottomColor: f.kante }
                  : {
                      backgroundColor: farben.flaeche,
                      borderColor: farben.linien,
                      borderBottomColor: farben.linien,
                    },
              ]}
            >
              <Symbol
                size={28}
                color={gewaehlt ? textAufFlaeche : farben.text}
                weight={SYMBOL_GEWICHT}
              />
              <Schrift art="textFett" mittig farbe={gewaehlt ? textAufFlaeche : undefined}>
                {t(`spiele.${id}.name`)}
              </Schrift>
            </Taste>
          );
        })}
      </View>
      <Schrift art="klein" gedaempft>
        {t(`eigeneFragen.tipp_${spiel}`)}
      </Schrift>

      <Schrift art="etikett" gedaempft accessibilityRole="header">
        {t('eigeneFragen.schritt2')}
      </Schrift>
      <View style={styles.ideen}>
        {IDEEN[spiel].map((n) => {
          const anfang: string = t(
            `eigeneFragen.idee_${spiel}_${n}` as 'eigeneFragen.idee_werVonUns_1',
          );
          return (
            <Taste
              key={n}
              onPress={() => {
                setText(anfang);
                setGespeichert(false);
              }}
              accessibilityRole="button"
              accessibilityLabel={t('eigeneFragen.ideeBeschriftung', { text: anfang })}
              testID={`eigene-fragen-idee-${n}`}
              style={[styles.idee, { borderColor: farben.linien, backgroundColor: farben.flaeche }]}
            >
              <Schrift art="klein">{anfang}</Schrift>
            </Taste>
          );
        })}
      </View>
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

      <Schrift art="etikett" gedaempft accessibilityRole="header">
        {t('eigeneFragen.vorschau')}
      </Schrift>
      <Karte
        style={[styles.vorschau, { borderColor: kraeftigerRand[modus] }]}
        testID="eigene-fragen-vorschau"
      >
        <View style={[styles.schild, { backgroundColor: farbe.basis }]}>
          <Schrift art="etikett" farbe={textAufFlaeche}>
            {[t('eigeneFragen.etikett'), t(`spiele.${spiel}.name`), ab18 ? '18+' : null]
              .filter(Boolean)
              .join(' · ')}
          </Schrift>
        </View>
        <Schrift art="ueberschrift" gedaempft={text.trim() === ''}>
          {text.trim() === '' ? t(`eigeneFragen.beispiel_${spiel}`) : text}
        </Schrift>
        {spiel === 'glaubstDuMir' && wahr !== undefined ? (
          <Schrift art="textFett" farbe={wahr ? farben.richtig : farben.falsch}>
            {t(wahr ? 'eigeneFragen.antwortStimmt' : 'eigeneFragen.antwortUnsinn')}
          </Schrift>
        ) : null}
      </Karte>
      {gespeichert ? (
        <Schrift
          art="textFett"
          mittig
          accessibilityLiveRegion="polite"
          testID="eigene-fragen-gespeichert"
        >
          {t('eigeneFragen.gespeichert')}
        </Schrift>
      ) : null}
      {voll ? (
        <Schrift art="textFett">{t('eigeneFragen.voll', { max: EIGENE_HOECHSTENS })}</Schrift>
      ) : null}

      <Schrift art="ueberschrift" accessibilityRole="header">
        {t('eigeneFragen.liste')}
      </Schrift>
      {liste.length === 0 ? (
        <Schrift gedaempft>{t('eigeneFragen.leer')}</Schrift>
      ) : (
        EIGENE_SPIELE.map((id) => {
          const fragen = [...liste].reverse().filter((f) => f.spiel === id);
          if (fragen.length === 0) return null;
          const Symbol = spielSymbol[id];
          const f = SAEULE[id];
          return (
            <View key={id} style={styles.gruppe}>
              <View style={styles.gruppeKopf}>
                <View
                  style={[
                    styles.symbolFeld,
                    { backgroundColor: f.basis, borderBottomColor: f.kante },
                  ]}
                >
                  <Symbol size={20} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
                </View>
                <Schrift art="textFett" style={styles.flex}>
                  {t('eigeneFragen.gruppe', {
                    name: t(`spiele.${id}.name`),
                    anzahl: fragen.length,
                  })}
                </Schrift>
              </View>
              {fragen.map((frage) => (
                <Karte key={frage.nr} style={styles.eintrag} testID={`eigene-frage-${frage.nr}`}>
                  <View style={styles.eintragText}>
                    <Schrift>{frage.text}</Schrift>
                    {frage.wahr !== undefined || frage.ab18 ? (
                      <Schrift art="klein" gedaempft>
                        {[
                          frage.wahr === undefined
                            ? null
                            : t(
                                frage.wahr
                                  ? 'eigeneFragen.antwortStimmt'
                                  : 'eigeneFragen.antwortUnsinn',
                              ),
                          frage.ab18 ? '18+' : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </Schrift>
                    ) : null}
                  </View>
                  <Taste
                    onPress={() => void setzeEinstellung('eigeneFragen', entferne(liste, frage.nr))}
                    accessibilityRole="button"
                    accessibilityLabel={t('eigeneFragen.loeschenBeschriftung', {
                      text: frage.text,
                    })}
                    testID={`eigene-frage-loeschen-${frage.nr}`}
                    style={styles.loeschen}
                  >
                    <Papierkorb size={24} color={farben.textGedaempft} weight={SYMBOL_GEWICHT} />
                  </Taste>
                </Karte>
              ))}
            </View>
          );
        })
      )}
    </Bildschirm>
  );
}

/** Nummern der Satzanfänge je Spiel (Texte in /src/i18n). */
const IDEEN: Record<EigenesSpiel, readonly number[]> = {
  werVonUns: [1, 2, 3],
  handAufsHerz: [1, 2, 3],
  glaubstDuMir: [1, 2, 3],
};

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
  kopf: {
    borderRadius: radius.gross,
    borderBottomWidth: 6,
    padding: abstand.l,
    gap: abstand.s,
    alignItems: 'center',
  },
  zaehler: {
    borderRadius: radius.klein,
    paddingHorizontal: abstand.s,
    paddingVertical: abstand.xs,
  },
  spiele: { flexDirection: 'row', gap: abstand.s },
  spielKachel: {
    flex: 1,
    minHeight: 96,
    borderWidth: 2.5,
    borderBottomWidth: kante.kachel + 1,
    borderRadius: radius.kachel,
    padding: abstand.s,
    gap: abstand.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ideen: { gap: abstand.s },
  idee: {
    minHeight: TIPPFLAECHE_MIN,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: radius.karte,
    paddingHorizontal: abstand.m,
    justifyContent: 'center',
  },
  vorschau: { padding: abstand.m, gap: abstand.s, borderWidth: 2.5 },
  schild: {
    alignSelf: 'flex-start',
    borderRadius: radius.klein,
    paddingHorizontal: abstand.s,
    paddingVertical: abstand.xs,
  },
  gruppe: { gap: abstand.s },
  gruppeKopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  flex: { flex: 1 },
  symbolFeld: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eintrag: { padding: abstand.m, gap: abstand.s, flexDirection: 'row', alignItems: 'center' },
  eintragText: { flex: 1, gap: abstand.xs },
  loeschen: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
