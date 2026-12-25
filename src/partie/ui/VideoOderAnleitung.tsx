import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { RundenId } from '@/engine/partie';
import { MINISPIELE } from '@/games';
import { KARTEN, prinzipText } from '@/games/karten';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { SpielBanner } from '@/ui/Spielkarte';
import { spielSymbol, symbol } from '@/ui/symbole';
import { abstand } from '@/ui/tokens';

/**
 * Vor einem Spiel mit voller Spielkarte (DECISIONS.md „Vor dem Spiel: Video oder Anleitung“):
 * zwei große Knöpfe „Video ansehen“ und „Anleitung lesen“. Am einen Handy wählen alle gemeinsam,
 * in der Lobby jeder für sich. Beides führt danach zur Spielkarte. Darunter „Direkt zum Spiel“
 * für alle, die das Spiel schon kennen (Lars 25.12.2026, DECISIONS.md „Rückmeldungen vom
 * 25.12.: Direkt zum Spiel …“): Am einen Handy startet die Runde, in der Lobby ist man bereit.
 */
export function VideoOderAnleitung({
  id,
  lobby = false,
  onVideo,
  onAnleitung,
  onDirekt,
  unten,
}: {
  id: RundenId;
  lobby?: boolean;
  onVideo: () => void;
  onAnleitung: () => void;
  /** Ohne Video und Spielkarte los. */
  onDirekt: () => void;
  /** Lobby: z. B. wer schon bereit ist, damit man sieht, dass die anderen warten. */
  unten?: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const k = KARTEN[id];
  return (
    <View style={styles.ganz} testID="video-oder-anleitung">
      <View style={styles.mitte}>
        <SpielBanner
          saeule={id === 'finale' ? undefined : MINISPIELE[id].saeule}
          spielSymbol={spielSymbol[id]}
          name={t(k.name)}
          prinzip={prinzipText(t, (s) => i18n.exists(s), id, lobby)}
          angehalten
          onFertig={() => {}}
          testID={`video-oder-anleitung-${id}`}
        />
      </View>
      <Schrift art="textFett" mittig>
        {t(lobby ? 'vorDemSpiel.frageDu' : 'vorDemSpiel.frageIhr')}
      </Schrift>
      <Knopf
        titel={t('vorDemSpiel.video')}
        symbol={symbol.spielen}
        onPress={onVideo}
        testID="wahl-video"
      />
      <Knopf
        art="zweit"
        titel={t('vorDemSpiel.anleitung')}
        symbol={symbol.anleitung}
        onPress={onAnleitung}
        testID="wahl-anleitung"
      />
      <Knopf
        art="text"
        titel={t('vorDemSpiel.direkt')}
        symbol={symbol.weiter}
        onPress={onDirekt}
        testID="wahl-direkt"
      />
      {unten}
    </View>
  );
}

const styles = StyleSheet.create({
  ganz: { flex: 1, gap: abstand.m },
  mitte: { flex: 1, justifyContent: 'center' },
});
