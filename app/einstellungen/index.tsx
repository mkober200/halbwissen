import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { BAUSTEINE_FREIGESCHALTET } from '@/bildschirme/bausteineFreigeschaltet';
import { ALTERSSTUFEN } from '@/content/schema';
import { setzeEinstellung, useEinstellung } from '@/einstellungen/store';
import { Auswahl } from '@/ui/Auswahl';
import { Avatar } from '@/ui/Avatar';
import { Bildschirm } from '@/ui/Bildschirm';
import { Dialog } from '@/ui/Dialog';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schalter } from '@/ui/Schalter';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, TIPPFLAECHE_MIN } from '@/ui/tokens';

/**
 * Einstellungen (SPEC 15.1). Nur Einstellungen, die schon wirken (DECISIONS.md):
 * Sound kommt mit den Tönen in Phase 7, Spiele und Fehler melden ebenfalls,
 * Datenschutz, Impressum und Lizenzen in Phase 10.
 */
type Altersstufe = (typeof ALTERSSTUFEN)[number];

export default function Einstellungen() {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const name = useEinstellung('name');
  const avatar = useEinstellung('avatar');
  const haptik = useEinstellung('haptik');
  const schriftgroesse = useEinstellung('schriftgroesse');
  const farbsehschwaeche = useEinstellung('farbsehschwaeche');
  const bewegung = useEinstellung('bewegung');
  const altersstufe = useEinstellung('altersstufe');
  const [altersDialog, setAltersDialog] = useState(false);
  const Weiter = symbol.weiter;

  const waehleAlter = (stufe: Altersstufe) => {
    // 18+ erst nach Bestätigung (SPEC 15.3).
    if (stufe === 'erwachsen') setAltersDialog(true);
    else void setzeEinstellung('altersstufe', stufe);
  };

  return (
    <Bildschirm titel={t('einstellungen.titel')} onZurueck={() => router.back()}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('einstellungen.profil')}: ${name || t('einstellungen.profilLeer')}`}
        onPress={() => router.push('/einstellungen/profil')}
        testID="einstellungen-profil"
      >
        <Karte style={styles.profil}>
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
      </Pressable>

      <Karte style={styles.gruppe}>
        <Schalter
          titel={t('einstellungen.haptik')}
          beschreibung={t('einstellungen.haptikBeschreibung')}
          wert={haptik}
          onAendern={(wert) => void setzeEinstellung('haptik', wert)}
          testID="einstellungen-haptik"
        />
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

      <Karte style={styles.gruppe}>
        <Schrift art="textFett">{t('einstellungen.altersstufe')}</Schrift>
        <Auswahl
          beschriftung={t('einstellungen.altersstufe')}
          optionen={ALTERSSTUFEN.map((stufe) => ({
            wert: stufe,
            titel: t(`einstellungen.alters.${stufe}`),
          }))}
          wert={altersstufe}
          onWahl={waehleAlter}
          testID="einstellungen-alter"
        />
        <Schrift art="klein" gedaempft>
          {t(`einstellungen.altersBeschreibung.${altersstufe}`)}
        </Schrift>
      </Karte>

      <View style={styles.links}>
        <Knopf
          art="text"
          titel={t('einstellungen.einfuehrung')}
          onPress={() => router.push('/einfuehrung')}
          testID="einstellungen-einfuehrung"
        />
        {BAUSTEINE_FREIGESCHALTET ? (
          <Knopf
            art="text"
            titel={t('einstellungen.bausteine')}
            onPress={() => router.push('/bausteine')}
            testID="einstellungen-bausteine"
          />
        ) : null}
      </View>

      <Schrift art="klein" gedaempft mittig>
        {t('einstellungen.version', { version: Constants.expoConfig?.version ?? '–' })}
      </Schrift>

      <Dialog
        sichtbar={altersDialog}
        titel={t('einstellungen.altersDialogTitel')}
        text={t('einstellungen.altersBeschreibung.erwachsen')}
        haupt={{
          titel: t('einstellungen.altersDialogBestaetigen'),
          onPress: () => {
            setAltersDialog(false);
            void setzeEinstellung('altersstufe', 'erwachsen');
          },
        }}
        zweit={{ titel: t('allgemein.abbrechen'), onPress: () => setAltersDialog(false) }}
        onSchliessen={() => setAltersDialog(false)}
        testID="alters-dialog"
      />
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
  links: { alignItems: 'flex-start', gap: abstand.s },
});
