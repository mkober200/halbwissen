import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ProfilEditor, zufallsAvatar } from '@/bildschirme/ProfilEditor';
import type { AvatarWahl } from '@/einstellungen/schema';
import { fuegeHinzu, nameVergeben, useSpielerAuswahl } from '@/partie/auswahl';
import { neueMitspielerId } from '@/partie/mitspieler';
import { sende, usePartieStore } from '@/partie/store';
import { Bildschirm } from '@/ui/Bildschirm';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';

/**
 * Neuen Spieler mit Name und Avatar anlegen (SPEC 3.2). Mit `?ziel=partie` steigt er in die
 * laufende Partie ein, zur nächsten Runde (SPEC 4.6).
 */
export default function NeuerSpieler() {
  const { t } = useTranslation();
  const { ziel } = useLocalSearchParams<{ ziel?: string }>();
  const inPartie = ziel === 'partie';
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<AvatarWahl>(zufallsAvatar);
  const auswahl = useSpielerAuswahl((z) => z.spieler);
  const partie = usePartieStore((z) => z.zustand);
  const vergeben = inPartie && partie ? [...partie.spieler, ...partie.wartend] : auswahl;
  const doppelt = nameVergeben(name, vergeben);
  const leer = name.trim() === '';

  const hinzufuegen = () => {
    const spieler = { id: neueMitspielerId(Date.now(), Math.random()), name: name.trim(), avatar };
    if (inPartie) sende({ typ: 'spielerHinzufuegen', spieler });
    else fuegeHinzu(spieler);
    router.back();
  };

  return (
    <Bildschirm
      titel={t(inPartie ? 'partie.hinzufuegenTitel' : 'einHandy.neuerSpieler')}
      onZurueck={() => router.back()}
      testID="neuer-spieler"
      unten={
        <>
          {doppelt ? (
            <Schrift gedaempft mittig>
              {t('einHandy.nameVergeben')}
            </Schrift>
          ) : null}
          <Knopf
            titel={t('einHandy.hinzufuegen')}
            deaktiviert={leer || doppelt}
            onPress={hinzufuegen}
            testID="neuer-spieler-hinzufuegen"
          />
        </>
      }
    >
      {inPartie ? <Schrift gedaempft>{t('partie.hinzufuegenHinweis')}</Schrift> : null}
      <ProfilEditor entwurf={{ name, avatar }} setName={setName} setAvatar={setAvatar} />
    </Bildschirm>
  );
}
