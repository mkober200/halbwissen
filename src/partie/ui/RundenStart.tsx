import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { PartieAktion, PartieZustand } from '@/engine/partie';
import { MINISPIELE } from '@/games';
import { KARTEN, prinzipText } from '@/games/karten';
import { rundeBekannt, usePartieStore } from '@/partie/store';
import { Knopf } from '@/ui/Knopf';
import { SpielBanner } from '@/ui/Spielkarte';
import { spielSymbol } from '@/ui/symbole';
import { abstand } from '@/ui/tokens';

import { Auslosung } from './Auslosung';
import { JokerLeiste } from './Joker';
import { SpielkartenAnsicht } from './SpielkartenAnsicht';

/**
 * Anfang einer Runde (SPEC 10.2): Neues Spiel zeigt die volle Spielkarte, bekanntes Spiel nur
 * das 4-Sekunden-Banner, danach startet die Runde von selbst. Tippt jemand im Banner auf
 * „Joker einsetzen“, hält der Balken an, und die Runde startet mit „Los geht’s“.
 * Vorher läuft die Auslosung als Walze (außer vor dem Finale). Pro Runde und Spiel neu
 * einhängen (key), damit „bekannt“ für die ganze Runde gleich bleibt und nach einem Veto das
 * neue Spiel wieder ausgelost wird.
 */
export function RundenStart({
  zustand: z,
  senden,
  onGelost,
}: {
  zustand: PartieZustand;
  senden: (aktion: PartieAktion) => void;
  /** Die Walze steht: Ab jetzt darf der Rahmen die Farbe der Säule zeigen. */
  onGelost?: () => void;
}) {
  const { t, i18n } = useTranslation();
  // Einmal beim Zeigen festlegen: Das Zählen beim Start darf das Bild nicht mehr ändern.
  const [bekannt] = useState(() => rundeBekannt(z));
  const [angehalten, setAngehalten] = useState(false);
  const plan = z.plan[z.rundeIndex];
  const [gelost, setGelost] = useState(plan?.id === 'finale');
  if (!plan) return null;
  if (!gelost && plan.id !== 'finale') {
    return (
      <Auslosung
        ziel={plan.id}
        runde={z.rundeIndex}
        onFertig={() => {
          setGelost(true);
          onGelost?.();
        }}
      />
    );
  }
  const losGehts = () => senden({ typ: 'losGehts' });
  const leiste = <JokerLeiste zustand={z} senden={senden} onOeffnen={() => setAngehalten(true)} />;

  if (!bekannt) {
    return (
      <SpielkartenAnsicht
        id={plan.id}
        onLos={losGehts}
        vorDemKnopf={leiste}
        spielerzahl={z.spieler.length}
      />
    );
  }

  const k = KARTEN[plan.id];
  return (
    <View style={styles.banner} testID={`spielbanner-${plan.id}`}>
      <View style={styles.mitte}>
        <SpielBanner
          saeule={plan.id === 'finale' ? undefined : MINISPIELE[plan.id].saeule}
          spielSymbol={spielSymbol[plan.id]}
          name={t(k.name)}
          prinzip={prinzipText(t, (s) => i18n.exists(s), plan.id, false)}
          angehalten={angehalten || z.pausiert}
          onFertig={() => {
            // Während der Pause (z. B. „?“ offen) startet nichts von selbst.
            if (usePartieStore.getState().zustand?.pausiert) setAngehalten(true);
            else losGehts();
          }}
        />
      </View>
      {leiste}
      {angehalten || z.pausiert ? (
        <Knopf titel={t('spielkarte.los')} onPress={losGehts} testID="banner-los" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flex: 1, gap: abstand.m },
  mitte: { flex: 1, justifyContent: 'center' },
});
