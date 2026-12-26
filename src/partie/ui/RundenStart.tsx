import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import {
  chaosDerRunde,
  type PartieAktion,
  type PartieZustand,
  spielerzahlZumStart,
} from '@/engine/partie';
import { MINISPIELE } from '@/games';
import { KARTEN, prinzipText } from '@/games/karten';
import { ErklaerVideo } from '@/erklaerung/ErklaerVideo';
import { erklaervideo } from '@/erklaerung/videos';
import { rundeBekannt, rundeMitNeuling, usePartieStore } from '@/partie/store';
import { Knopf } from '@/ui/Knopf';
import { SpielBanner } from '@/ui/Spielkarte';
import { spielSymbol } from '@/ui/symbole';
import { abstand, bewegung } from '@/ui/tokens';

import { Auslosung } from './Auslosung';
import { ChaosAnkuendigung, ChaosHinweis } from './ChaosRunde';
import { JokerLeiste, jokerKnopfDa } from './Joker';
import { SpielkartenAnsicht } from './SpielkartenAnsicht';
import { VetoAnsage, vetoDieserRunde } from './VetoAnsage';
import { VideoOderAnleitung } from './VideoOderAnleitung';

/**
 * Anfang einer Runde (SPEC 10.2): Neues Spiel zeigt die volle Spielkarte (davor wählt ihr „Video
 * ansehen“ oder „Anleitung lesen“, DECISIONS.md „Vor dem Spiel: Video oder Anleitung“), bekanntes Spiel nur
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
  const [neuling] = useState(() => rundeMitNeuling(z));
  // Vor der vollen Spielkarte wählt ihr gemeinsam: Video oder Anleitung (DECISIONS.md „Vor dem
  // Spiel: Video oder Anleitung“). Nichts startet von selbst. Das Video endet auf der Spielkarte.
  const [wahl, setWahl] = useState<'offen' | 'video' | 'karte'>(() =>
    !rundeBekannt(z) && erklaervideo(z.plan[z.rundeIndex]?.id ?? '') ? 'offen' : 'karte',
  );
  const [angehalten, setAngehalten] = useState(false);
  const plan = z.plan[z.rundeIndex];
  const [gelost, setGelost] = useState(plan?.id === 'finale');
  // Nach einem Veto erst die Ansage, dann die Walze mit dem neuen Spiel (DECISIONS.md „Veto mit
  // Ansage und neuer Walze“).
  const veto = vetoDieserRunde(z);
  const [vetoGezeigt, setVetoGezeigt] = useState(!veto);
  // Chaos-Runde (DECISIONS.md „Chaos-Runde“): nach der Walze die Ankündigung, danach immer die
  // ganze Spielkarte mit der Regel. Nach einem Veto nur dann noch einmal, wenn die Regel zum neuen
  // Spiel nicht passte und neu gelost wurde (DECISIONS.md „Chaos-Ansage nach einem Veto“).
  const chaos = chaosDerRunde(z);
  const [chaosGezeigt, setChaosGezeigt] = useState(
    () => z.joker.runde.length > 0 && !(veto && chaos?.neuFuer === plan?.id),
  );
  if (!plan) return null;
  if (!gelost && plan.id !== 'finale') {
    if (veto && !vetoGezeigt) {
      const wer = z.spieler.find((s) => s.id === veto.spieler)?.name ?? '';
      return <VetoAnsage name={wer} onFertig={() => setVetoGezeigt(true)} />;
    }
    return (
      <Auslosung
        ziel={plan.id}
        runde={z.rundeIndex}
        aus={z.waehlbar}
        onFertig={() => {
          setGelost(true);
          onGelost?.();
        }}
      />
    );
  }
  if (chaos && !chaosGezeigt) {
    return <ChaosAnkuendigung regel={chaos.regel} onWeiter={() => setChaosGezeigt(true)} />;
  }
  const losGehts = () => senden({ typ: 'losGehts' });
  const jokerTeil = (teil: 'ansagen' | 'knopf') => (
    <JokerLeiste zustand={z} senden={senden} onOeffnen={() => setAngehalten(true)} teil={teil} />
  );
  const joker = jokerTeil('ansagen');
  const leiste = chaos ? (
    <>
      <ChaosHinweis regel={chaos.regel} />
      {joker}
    </>
  ) : (
    joker
  );

  if (!bekannt || chaos) {
    if (wahl === 'offen') {
      return (
        <VideoOderAnleitung
          id={plan.id}
          onVideo={() => setWahl('video')}
          onAnleitung={() => setWahl('karte')}
          onDirekt={losGehts}
          unten={jokerKnopfDa(z) ? jokerTeil('knopf') : null}
        />
      );
    }
    const video = wahl === 'video' ? erklaervideo(plan.id) : null;
    return (
      <>
        <SpielkartenAnsicht
          id={plan.id}
          onLos={losGehts}
          vorDemKnopf={leiste}
          knopfNebenLos={jokerKnopfDa(z) ? jokerTeil('knopf') : null}
          spielerzahl={spielerzahlZumStart(z)}
        />
        {video ? (
          <ErklaerVideo
            video={video}
            titel={t(KARTEN[plan.id].name)}
            sichtbar
            onSchliessen={() => setWahl('karte')}
            vonVorn
            schliesstAmEnde
          />
        ) : null}
      </>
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
          dauerMs={neuling ? bewegung.bannerNeuling : bewegung.bannerBekannt}
          onFertig={() => {
            // Während der Pause (z. B. „?“ offen) startet nichts von selbst.
            if (usePartieStore.getState().zustand?.pausiert) setAngehalten(true);
            else losGehts();
          }}
        />
      </View>
      {leiste}
      {jokerTeil('knopf')}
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
