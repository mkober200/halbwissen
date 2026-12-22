import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ZUSATZPAKETE } from '@/entitlements';
import { kaufDienst, nimmProbeKaufZurueck, type KaufErgebnis, useVollversion } from '@/kauf';
import { Bildschirm } from '@/ui/Bildschirm';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';

/** „Nach Mitternacht“ gibt es nur mit 18+, darum steht es am Ende der Liste. */
const PAKETE_SICHTBAR = [...ZUSATZPAKETE].sort(
  (a, b) => Number(a === 'mitternacht') - Number(b === 'mitternacht'),
);

type Meldung =
  Exclude<KaufErgebnis, 'gekauft' | 'abgebrochen'> | 'wiederhergestellt' | 'nichtsGefunden';

/**
 * Vollversion kaufen (DECISIONS.md „Werbung und Vollversion zum Start“): ein einmaliger Kauf,
 * der die Werbung nach der Partie wegnimmt und die Zusatzpakete freischaltet
 * (DECISIONS.md „Zusatzpakete der Vollversion“). Alle Spiele sind auch ohne Kauf dabei. Chips kann
 * man nie kaufen.
 */
export default function Vollversion() {
  const { t } = useTranslation();
  const vollversion = useVollversion();
  const [preis, setPreis] = useState<string | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [meldung, setMeldung] = useState<Meldung | null>(null);
  const probe = kaufDienst().art === 'probe';

  useEffect(() => {
    let aktiv = true;
    void kaufDienst()
      .preis()
      .then((p) => {
        if (aktiv) setPreis(p);
      });
    return () => {
      aktiv = false;
    };
  }, []);

  const kaufen = async () => {
    setLaeuft(true);
    setMeldung(null);
    const ergebnis = await kaufDienst().kaufe();
    setLaeuft(false);
    if (ergebnis === 'fehler' || ergebnis === 'ausstehend') setMeldung(ergebnis);
  };

  const wiederherstellen = async () => {
    setLaeuft(true);
    setMeldung(null);
    const hat = await kaufDienst().wiederherstellen();
    setLaeuft(false);
    setMeldung(hat === null ? 'fehler' : hat ? 'wiederhergestellt' : 'nichtsGefunden');
  };

  return (
    <Bildschirm
      titel={t('vollversion.titel')}
      onZurueck={() => router.back()}
      mittig
      testID="vollversion"
      unten={
        vollversion ? null : (
          <Knopf
            titel={
              laeuft
                ? t('vollversion.laedt')
                : preis
                  ? t('vollversion.kaufen', { preis })
                  : t('vollversion.kaufenOhnePreis')
            }
            deaktiviert={laeuft}
            onPress={() => void kaufen()}
            testID="vollversion-kaufen"
          />
        )
      }
    >
      <Karte style={styles.karte}>
        <Schrift art="titel" mittig accessibilityRole="header">
          {vollversion ? t('vollversion.gekauft') : t('vollversion.ueberschrift')}
        </Schrift>
        <View style={styles.liste}>
          <Schrift>{t('vollversion.vorteilWerbung')}</Schrift>
          <Schrift>{t('vollversion.vorteilPakete', { anzahl: ZUSATZPAKETE.length })}</Schrift>
          <Schrift>{t('vollversion.vorteilEigene')}</Schrift>
          <Schrift>{t('vollversion.vorteilEinmal')}</Schrift>
          <Schrift gedaempft>{t('vollversion.vorteilSpiele')}</Schrift>
        </View>
        <View style={styles.liste} testID="vollversion-pakete">
          <Schrift art="etikett" accessibilityRole="header">
            {t('vollversion.paketeTitel')}
          </Schrift>
          <Schrift art="klein">
            {PAKETE_SICHTBAR.map((paket) => t(`vollversion.pakete.${paket}`)).join(' · ')}
          </Schrift>
        </View>
      </Karte>

      {meldung ? (
        <Schrift mittig accessibilityLiveRegion="polite" testID="vollversion-meldung">
          {t(`vollversion.${meldung}`)}
        </Schrift>
      ) : null}

      {probe ? (
        <Schrift art="klein" gedaempft mittig>
          {t('vollversion.probeHinweis')}
        </Schrift>
      ) : null}

      <Knopf
        art="text"
        titel={t('vollversion.wiederherstellen')}
        deaktiviert={laeuft}
        onPress={() => void wiederherstellen()}
        testID="vollversion-wiederherstellen"
      />
      {probe && vollversion && nimmProbeKaufZurueck ? (
        <Knopf
          art="text"
          titel={t('vollversion.probeZuruecknehmen')}
          onPress={nimmProbeKaufZurueck}
          testID="vollversion-probe-zurueck"
        />
      ) : null}
    </Bildschirm>
  );
}

const styles = StyleSheet.create({
  karte: { padding: abstand.l, gap: abstand.m },
  liste: { gap: abstand.s },
});
