import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useEinstellung } from '@/einstellungen/store';
import { erstelleLobby, useLobbyStore } from '@/lobby/store';
import { NameFeld } from '@/lobby/ui/Eingaben';
import { lobbyFehler, useLobbyProfil } from '@/lobby/ui/gemeinsam';
import { Avatar } from '@/ui/Avatar';
import { Banner } from '@/ui/Banner';
import { Bildschirm } from '@/ui/Bildschirm';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { abstand } from '@/ui/tokens';

/**
 * Lobby erstellen (SPEC 3.3, 4.1): Name prüfen, dann entsteht der Raum und dieses Handy ist
 * Host. Länge und Altersstufe stellt der Host im Warteraum ein, während die anderen beitreten.
 */
export default function LobbyErstellen() {
  const { t } = useTranslation();
  const { name, setName, avatar, merke } = useLobbyProfil();
  const probe = useLobbyStore((s) => s.probe);
  const stufe = useEinstellung('altersstufe');
  const [laeuft, setLaeuft] = useState(false);
  const [grund, setGrund] = useState<string | null>(null);
  const leer = name.trim() === '';

  const erstellen = async () => {
    setLaeuft(true);
    setGrund(null);
    merke();
    const ergebnis = await erstelleLobby(
      { name: name.trim(), avatar },
      // 18+ ist nie vorgewählt: Das bestätigt die Runde jedes Mal neu (SPEC 15.3).
      { laenge: 'normal', altersstufe: stufe === 'erwachsen' ? 'standard' : stufe },
    );
    setLaeuft(false);
    if (ergebnis.ok) router.replace('/lobby/raum');
    else setGrund(ergebnis.grund);
  };

  return (
    <Bildschirm
      titel={t('modus.lobbyErstellen')}
      onZurueck={() => router.back()}
      testID="lobby-erstellen"
      unten={
        <View style={styles.unten}>
          {grund ? (
            <Schrift mittig testID="lobby-fehler">
              {lobbyFehler(t, grund)}
            </Schrift>
          ) : null}
          <Knopf
            titel={t('lobby.raumErstellen')}
            symbol={symbol.geraete}
            deaktiviert={leer || laeuft}
            onPress={() => void erstellen()}
            testID="lobby-raum-erstellen"
          />
        </View>
      }
    >
      {probe ? (
        <Banner art="info" titel={t('lobby.probeTitel')} text={t('lobby.probeText')} />
      ) : null}
      <View style={styles.profil}>
        <Avatar wahl={avatar} groesse={96} />
        <Schrift gedaempft mittig>
          {t('lobby.deinName')}
        </Schrift>
      </View>
      <NameFeld wert={name} onAendern={setName} />
      <Schrift gedaempft>{t('lobby.erstellenText')}</Schrift>
    </Bildschirm>
  );
}

const styles = StyleSheet.create({
  unten: { gap: abstand.s },
  profil: { alignItems: 'center', gap: abstand.s },
});
