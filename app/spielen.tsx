import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ModusKarte } from '@/bildschirme/ModusKarte';
import { useLobbyStore } from '@/lobby/store';
import { Bildschirm } from '@/ui/Bildschirm';
import { symbol } from '@/ui/symbole';
import { abstand } from '@/ui/tokens';

/**
 * Modus wählen (SPEC 4.1, 16.8): Ein Handy, Lobby erstellen oder Lobby beitreten.
 * Die Lobby lässt sich antippen, sobald ein Dienst dahintersteht; sonst trägt sie das Schild
 * „Bald“ (DECISIONS.md).
 */
export default function Spielen() {
  const { t } = useTranslation();
  const lobby = useLobbyStore((s) => s.verfuegbar);
  return (
    <Bildschirm titel={t('modus.titel')} onZurueck={() => router.back()} testID="modus">
      <View style={styles.liste}>
        <ModusKarte
          titel={t('modus.einHandy')}
          text={t('modus.einHandyText')}
          symbol={symbol.handy}
          onPress={() => router.push('/ein-handy')}
          testID="modus-ein-handy"
        />
        <ModusKarte
          titel={t('modus.lobbyErstellen')}
          text={t('modus.lobbyErstellenText')}
          symbol={symbol.geraete}
          onPress={lobby ? () => router.push('/lobby/erstellen') : undefined}
          testID="modus-lobby-erstellen"
        />
        <ModusKarte
          titel={t('modus.lobbyBeitreten')}
          text={t('modus.lobbyBeitretenText')}
          symbol={symbol.qrCode}
          onPress={lobby ? () => router.push('/lobby/beitreten') : undefined}
          testID="modus-lobby-beitreten"
        />
      </View>
    </Bildschirm>
  );
}

const styles = StyleSheet.create({
  liste: { gap: abstand.m },
});
