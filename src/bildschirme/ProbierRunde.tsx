import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { BONUS, STARTCHIPS } from '@/engine/scoring';
import { TIMER_MS } from '@/engine/timer';
import { zieheZielzeit } from '@/games/innereUhr/logic';
import { Messung } from '@/games/innereUhr/ui/InnereUhrRunde';
import { ErgebnisKopf } from '@/partie/ui/gemeinsam';
import { SpielkartenAnsicht } from '@/partie/ui/SpielkartenAnsicht';
import { ChipAnzeige } from '@/ui/ChipAnzeige';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { Timer } from '@/ui/Timer';
import { abstand } from '@/ui/tokens';
import { formatiereSekunden, formatiereZiel } from '@/ui/zahlen';

type Stand =
  | { art: 'karte' }
  | { art: 'messen'; ziel: number; versuch: number; gestartet: boolean }
  | { art: 'ergebnis'; ziel: number; versuch: number; abweichungMs: number | null };

function neuesZiel(): number {
  return zieheZielzeit(Math.random);
}

/**
 * Probierrunde der Einführung (SPEC 11 Schritt 3): eine Runde Innere Uhr allein, mit echter
 * Spielkarte, Timer und Chips-Anzeige, ohne Wertung gegen andere. Die Chips bleiben bei 1.000.
 */
export function ProbierRunde({ onFertig }: { onFertig: () => void }) {
  const { t } = useTranslation();
  const [stand, setStand] = useState<Stand>({ art: 'karte' });
  const [timerHoehe, setTimerHoehe] = useState(0);

  if (stand.art === 'karte') {
    return (
      <View style={styles.karte} testID="probe-karte">
        <SpielkartenAnsicht
          id="innereUhr"
          onLos={() => setStand({ art: 'messen', ziel: neuesZiel(), versuch: 0, gestartet: false })}
        />
      </View>
    );
  }

  const kopf = (
    <View style={styles.kopf}>
      <Schrift art="etikett" gedaempft>
        {t('einfuehrung.probe.deineChips')}
      </Schrift>
      <ChipAnzeige betrag={STARTCHIPS} testID="probe-chips" />
    </View>
  );

  if (stand.art === 'messen') {
    const { ziel, versuch } = stand;
    const ergebnis = (abweichungMs: number | null) =>
      setStand({ art: 'ergebnis', ziel, versuch, abweichungMs });
    return (
      <View style={styles.block} testID="probe-messen">
        {kopf}
        {/* Der Timer läuft nur bis „Start“, danach verschwindet jede Uhr (SPEC 6.16). Sein Platz
            bleibt frei, sonst springen Uhr und Knopf beim Start nach oben (Wunsch des Nutzers). */}
        {stand.gestartet ? (
          <View style={{ height: timerHoehe }} />
        ) : (
          <View style={styles.timer} onLayout={(e) => setTimerHoehe(e.nativeEvent.layout.height)}>
            <Timer
              key={versuch}
              dauerMs={TIMER_MS.wetten}
              laeuft
              groesse={72}
              onAbgelaufen={() => ergebnis(null)}
              testID="probe-timer"
            />
          </View>
        )}
        <Messung
          key={versuch}
          ziel={ziel}
          wer="probe"
          onGestartet={() => setStand({ ...stand, gestartet: true })}
          senden={(aktion) => {
            if (aktion.typ === 'messung') ergebnis(Math.abs(aktion.dauerMs - ziel * 1000));
            else ergebnis(null);
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.ergebnis} testID="probe-ergebnis">
      <ErgebnisKopf
        klein
        oben={t('innereUhr.ergebnisTitel', {
          count: stand.ziel,
          zahl: formatiereZiel(stand.ziel),
        })}
        wert={
          stand.abweichungMs === null
            ? t('einfuehrung.probe.keineEingabe')
            : t('einfuehrung.probe.ergebnis', {
                sekunden: formatiereSekunden(stand.abweichungMs),
              })
        }
        testID="probe-abweichung"
      />
      {kopf}
      <Schrift mittig>
        {t('einfuehrung.probe.erklaerung', { bonus: BONUS.innereUhrBester })}
      </Schrift>
      <Schrift art="klein" gedaempft mittig testID="probe-info">
        {t('einfuehrung.probe.info')}
      </Schrift>
      <View style={styles.knoepfe}>
        <Knopf titel={t('einfuehrung.weiter')} onPress={onFertig} testID="probe-weiter" />
        <Knopf
          titel={t('einfuehrung.probe.nochmal')}
          art="zweit"
          onPress={() =>
            setStand({
              art: 'messen',
              ziel: neuesZiel(),
              versuch: stand.versuch + 1,
              gestartet: false,
            })
          }
          testID="probe-nochmal"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Oben ohne Abstand: Die Spielkarte und die Auflösung setzen das Kopfband fort.
  karte: { flex: 1, paddingHorizontal: abstand.l, paddingBottom: abstand.l },
  block: { flex: 1, gap: abstand.l, padding: abstand.l, justifyContent: 'center' },
  ergebnis: { flex: 1, gap: abstand.l, paddingHorizontal: abstand.m, paddingBottom: abstand.l },
  kopf: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timer: { alignItems: 'center' },
  knoepfe: { gap: abstand.s },
});
