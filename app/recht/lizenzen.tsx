import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import software from '@/recht/softwareLizenzen.json';
import { Bildschirm } from '@/ui/Bildschirm';
import { Karte } from '@/ui/Karte';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';

type Eintrag = { was: string; wer: string; lizenz: string };

/**
 * Lizenzen (SPEC 15.1, 17.5): Werke anderer mit Urheber und Lizenz, dann alle Open-Source-Pakete
 * (erzeugt von `npm run recht:lizenzen`) und die Lizenztexte. Vollständig in der App, damit die
 * Namensnennung auch ohne Internet erfüllt ist.
 */
export default function Lizenzen() {
  const { t } = useTranslation('recht');
  const eintraege = t('lizenzen.eintraege', { returnObjects: true }) as unknown as Eintrag[];

  return (
    <Bildschirm titel={t('lizenzen.titel')} onZurueck={() => router.back()} testID="recht-lizenzen">
      <Karte style={styles.karte}>
        <Schrift art="text">{t('lizenzen.einleitung')}</Schrift>
        <Schrift art="text">{t('lizenzen.eigenes')}</Schrift>
      </Karte>
      {eintraege.map((e) => (
        <Karte key={e.was} style={styles.karte}>
          <Schrift art="textFett">{e.was}</Schrift>
          <Schrift art="text" selectable>
            {e.wer}
          </Schrift>
          <Schrift art="klein" gedaempft selectable>
            {e.lizenz}
          </Schrift>
        </Karte>
      ))}
      <Karte style={styles.karte}>
        <Schrift art="textFett" accessibilityRole="header">
          {t('lizenzen.softwareTitel')}
        </Schrift>
        <Schrift art="text">{t('lizenzen.softwareText')}</Schrift>
        {software.pakete.map((p) => (
          <Schrift key={`${p.name}@${p.version}`} art="klein" selectable>
            {`${p.name} ${p.version} · ${p.lizenz}${p.urheber ? ` · ${p.urheber}` : ''}`}
          </Schrift>
        ))}
      </Karte>
      <Karte style={styles.karte}>
        <Schrift art="textFett" accessibilityRole="header">
          {t('lizenzen.lizenztexteTitel')}
        </Schrift>
        {Object.entries(software.lizenztexte).map(([lizenz, text]) => (
          <Schrift key={lizenz} art="klein" selectable>
            {`${lizenz}\n\n${text}`}
          </Schrift>
        ))}
        {software.hinweise.map((h) => (
          <Schrift key={h.paket} art="klein" selectable>
            {`NOTICE (${h.paket})\n\n${h.text}`}
          </Schrift>
        ))}
      </Karte>
    </Bildschirm>
  );
}

const styles = StyleSheet.create({
  karte: { padding: abstand.m, gap: abstand.s },
});
