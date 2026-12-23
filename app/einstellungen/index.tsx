import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';

import { BAUSTEINE_FREIGESCHALTET } from '@/bildschirme/bausteineFreigeschaltet';
import { setzeEinstellung, useEinstellung } from '@/einstellungen/store';
import { useVollversion } from '@/kauf';
import { Auswahl } from '@/ui/Auswahl';
import { Avatar } from '@/ui/Avatar';
import { Bildschirm } from '@/ui/Bildschirm';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schalter } from '@/ui/Schalter';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, kraeftigerRand, TIPPFLAECHE_MIN } from '@/ui/tokens';
import { KANN_VIBRIEREN } from '@/ui/zugang';
import { Taste } from '@/ui/Taste';
import { werbeDienst } from '@/werbung';
import { setzeKlaenge } from '@/partie/ui/TonSchalter';

/**
 * Einstellungen (SPEC 15.1). Nur Einstellungen, die schon wirken (DECISIONS.md):
 * Spiele und Fehler melden kommen in Phase 7. Datenschutz, Impressum, Nutzungsbedingungen und
 * Lizenzen stehen unter „Rechtliches“ (Texte in `src/i18n/recht.de.json`). Schwierigkeit und 18+ wählt
 * man beim Start der Partie (DECISIONS.md).
 */
export default function Einstellungen() {
  const { t } = useTranslation();
  const { t: tRecht } = useTranslation('recht');
  const { farben, modus } = useTheme();
  const name = useEinstellung('name');
  const avatar = useEinstellung('avatar');
  const haptik = useEinstellung('haptik');
  const sound = useEinstellung('sound');
  const musik = useEinstellung('musik');
  const schriftgroesse = useEinstellung('schriftgroesse');
  const farbsehschwaeche = useEinstellung('farbsehschwaeche');
  const bewegung = useEinstellung('bewegung');
  const vollversion = useVollversion();
  const eigeneFragen = useEinstellung('eigeneFragen');
  // Die Einwilligung zur Werbung lässt sich jederzeit ändern, solange Werbung kommt (DSGVO Art. 7).
  const werbeAuswahl = !vollversion && werbeDienst().art === 'admob';
  const Weiter = symbol.weiter;

  return (
    <Bildschirm titel={t('einstellungen.titel')} onZurueck={() => router.back()}>
      <Taste
        accessibilityRole="button"
        accessibilityLabel={`${t('einstellungen.profil')}: ${name || t('einstellungen.profilLeer')}`}
        onPress={() => router.push('/einstellungen/profil')}
        testID="einstellungen-profil"
      >
        <Karte style={[styles.profil, { borderColor: kraeftigerRand[modus] }]}>
          <Avatar wahl={avatar} groesse={64} />
          <View style={styles.profilText}>
            <Schrift art="ueberschrift" numberOfLines={1}>
              {name || t('einstellungen.profilLeer')}
            </Schrift>
            <Schrift art="klein" gedaempft>
              {t('einstellungen.profil')}
            </Schrift>
          </View>
          <Weiter size={24} color={farben.text} weight={SYMBOL_GEWICHT} />
        </Karte>
      </Taste>

      <Knopf
        art="zweit"
        titel={vollversion ? t('vollversion.gekauftKurz') : t('vollversion.titel')}
        onPress={() => router.push('/vollversion')}
        testID="einstellungen-vollversion"
      />
      <Knopf
        art="zweit"
        titel={
          eigeneFragen.length > 0
            ? t('eigeneFragen.knopfAnzahl', { anzahl: eigeneFragen.length })
            : t('eigeneFragen.knopf')
        }
        onPress={() => router.push('/eigene-fragen')}
        testID="einstellungen-eigene-fragen"
      />

      <Karte style={styles.gruppe}>
        <Schalter
          titel={t('einstellungen.sound')}
          beschreibung={t(
            Platform.OS === 'web'
              ? 'einstellungen.soundBeschreibungWeb'
              : 'einstellungen.soundBeschreibung',
          )}
          wert={sound}
          onAendern={setzeKlaenge}
          testID="einstellungen-sound"
        />
        <Schalter
          titel={t('einstellungen.musik')}
          beschreibung={t('einstellungen.musikBeschreibung')}
          wert={musik}
          onAendern={(wert) => void setzeEinstellung('musik', wert)}
          testID="einstellungen-musik"
        />
        {/* Web-App auf dem iPhone: Safari kann nicht vibrieren, also kein Schalter dafür. */}
        {KANN_VIBRIEREN ? (
          <Schalter
            titel={t('einstellungen.haptik')}
            beschreibung={t('einstellungen.haptikBeschreibung')}
            wert={haptik}
            onAendern={(wert) => void setzeEinstellung('haptik', wert)}
            testID="einstellungen-haptik"
          />
        ) : null}
        <Schalter
          titel={t('einstellungen.farbsehschwaeche')}
          beschreibung={t('einstellungen.farbsehschwaecheBeschreibung')}
          wert={farbsehschwaeche}
          onAendern={(wert) => void setzeEinstellung('farbsehschwaeche', wert)}
          testID="einstellungen-farbsehschwaeche"
        />
      </Karte>

      <Karte style={styles.gruppe}>
        <Schrift art="textFett">{t('einstellungen.schriftgroesse')}</Schrift>
        <Auswahl
          beschriftung={t('einstellungen.schriftgroesse')}
          optionen={[
            { wert: 'system', titel: t('einstellungen.schriftSystem') },
            { wert: 'gross', titel: t('einstellungen.schriftGross') },
          ]}
          wert={schriftgroesse}
          onWahl={(wert) => void setzeEinstellung('schriftgroesse', wert)}
          testID="einstellungen-schrift"
        />
        <Schrift art="textFett">{t('einstellungen.bewegung')}</Schrift>
        <Auswahl
          beschriftung={t('einstellungen.bewegung')}
          optionen={[
            { wert: 'system', titel: t('einstellungen.bewegungSystem') },
            { wert: 'reduziert', titel: t('einstellungen.bewegungAn') },
            { wert: 'normal', titel: t('einstellungen.bewegungAus') },
          ]}
          wert={bewegung}
          onWahl={(wert) => void setzeEinstellung('bewegung', wert)}
          testID="einstellungen-bewegung"
        />
      </Karte>

      <View style={styles.links}>
        <Knopf
          art="zweit"
          titel={t('einstellungen.einfuehrung')}
          onPress={() => router.push('/einfuehrung')}
          testID="einstellungen-einfuehrung"
        />
        {BAUSTEINE_FREIGESCHALTET ? (
          <Knopf
            art="zweit"
            titel={t('einstellungen.bausteine')}
            onPress={() => router.push('/bausteine')}
            testID="einstellungen-bausteine"
          />
        ) : null}
      </View>

      <View style={styles.links}>
        <Schrift art="textFett" accessibilityRole="header">
          {tRecht('menue.titel')}
        </Schrift>
        {(['datenschutz', 'impressum', 'kontakt', 'nutzungsbedingungen', 'lizenzen'] as const).map(
          (seite) => (
            <Knopf
              key={seite}
              art="zweit"
              titel={tRecht(`menue.${seite}`)}
              onPress={() => router.push(`/recht/${seite}`)}
              testID={`einstellungen-${seite}`}
            />
          ),
        )}
        {werbeAuswahl ? (
          <Knopf
            art="zweit"
            titel={t('werbung.datenschutz')}
            onPress={() => void werbeDienst().zeigeDatenschutzAuswahl()}
            testID="einstellungen-werbung-datenschutz"
          />
        ) : null}
      </View>

      <Schrift art="klein" gedaempft mittig>
        {t('einstellungen.version', { version: Constants.expoConfig?.version ?? '–' })}
      </Schrift>
    </Bildschirm>
  );
}

const styles = StyleSheet.create({
  profil: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    padding: abstand.m,
    minHeight: TIPPFLAECHE_MIN,
  },
  profilText: { flex: 1, gap: 2 },
  gruppe: { padding: abstand.m, gap: abstand.m },
  links: { gap: abstand.s },
});
