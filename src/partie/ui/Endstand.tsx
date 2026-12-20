import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { vergebeAwards } from '@/engine/awards';
import type { PartieZustand } from '@/engine/partie';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { abstand } from '@/ui/tokens';
import { Ehrungen } from './Ehrungen';
import { spielerMitId } from './gemeinsam';
import { Podium, PODIUM_ABLAUF } from './Podium';
import { Rangliste } from './Rangliste';

/** Unter dem Podium stehen Platz 4 und 5 als kleine Karten, der Rest per Knopf (DECISIONS.md). */
const UNTER_DEM_PODIUM = 2;

/**
 * Endstand (SPEC 4.5) mit Siegerehrung (DECISIONS.md): Podium mit Platz 3, 2 und 1, dann der
 * Sieger groß, darunter die übrigen Plätze. „Revanche“ und „Zum Start“ sind immer da.
 */
export function Endstand({
  zustand: z,
  onRevanche,
  onZumStart,
}: {
  zustand: PartieZustand;
  /** Ohne Angabe gibt es den Knopf nicht: In der Lobby startet nur der Host die Revanche. */
  onRevanche?: () => void;
  onZumStart: () => void;
}) {
  const { t } = useTranslation();
  const [stufe, setStufe] = useState(0);
  const [alle, setAlle] = useState(false);
  const [ehrungen, setEhrungen] = useState(false);
  const awards = useMemo(
    () => vergebeAwards(z.statistik, z.endstand ?? []),
    [z.statistik, z.endstand],
  );
  const meldeStufe = useCallback((neu: number) => setStufe(neu), []);

  const plaetze = [...(z.endstand ?? [])]
    .sort((a, b) => a.platz - b.platz)
    .map((p) => ({ spieler: spielerMitId(z.spieler, p.spieler), platz: p.platz }));
  // Jeder Platz ist genau einmal vergeben (DECISIONS.md „Keine geteilten Plätze“).
  const sieger = plaetze[0]?.spieler;
  const podium = plaetze.slice(0, 3);
  const rest = plaetze.slice(3);
  const gezeigt = alle ? rest : rest.slice(0, UNTER_DEM_PODIUM);
  // Erst wenn der Turm von Platz 1 steht, wird der Sieger genannt.
  const fertig = stufe >= PODIUM_ABLAUF.length;

  return (
    <View style={styles.block} testID="endstand">
      {/* Ehrungen nach dem Podium (DECISIONS.md); das Podium bleibt dabei stehen, ohne neu zu laufen. */}
      {ehrungen ? (
        <>
          <Ehrungen awards={awards} spieler={z.spieler} />
          <Knopf
            art="text"
            titel={t('ehrungen.zurueck')}
            onPress={() => setEhrungen(false)}
            testID="ehrungen-zurueck"
          />
        </>
      ) : null}
      <View style={[styles.block, ehrungen && styles.versteckt]}>
        <Podium eintraege={podium} onStufe={meldeStufe} />
        {fertig ? (
          <Schrift art="titel" mittig accessibilityRole="header" testID="sieger">
            {t('partie.gewinnt', { name: sieger?.name ?? '' })}
          </Schrift>
        ) : null}
        {fertig && gezeigt.length > 0 ? <Rangliste eintraege={gezeigt} /> : null}
        {fertig && rest.length > UNTER_DEM_PODIUM ? (
          <Knopf
            art="text"
            titel={alle ? t('podium.weniger') : t('podium.ganzeRangliste')}
            onPress={() => setAlle(!alle)}
            testID="ganze-rangliste"
          />
        ) : null}
      </View>
      <View style={styles.knoepfe}>
        {fertig && !ehrungen ? (
          <Knopf
            titel={t('ehrungen.knopf')}
            symbol={symbol.ehrungen}
            onPress={() => setEhrungen(true)}
            testID="ehrungen-ansehen"
          />
        ) : null}
        {/* Nach dem Podium stehen Revanche und Zum Start nebeneinander, damit nichts scrollt. */}
        <View style={fertig && !ehrungen ? styles.zeile : styles.knoepfe}>
          {/* In der Lobby startet nur der Host die Revanche. */}
          {onRevanche ? (
            <Knopf
              art={fertig && !ehrungen ? 'zweit' : undefined}
              titel={t('partie.revanche')}
              symbol={symbol.revanche}
              onPress={onRevanche}
              kompakt={fertig && !ehrungen}
              style={fertig && !ehrungen ? styles.flex : undefined}
              testID="revanche"
            />
          ) : null}
          <Knopf
            art="zweit"
            titel={t('partie.zumStart')}
            symbol={symbol.zumStart}
            onPress={onZumStart}
            kompakt={fertig && !ehrungen}
            style={fertig && !ehrungen ? styles.flex : undefined}
            testID="zum-start"
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  knoepfe: { gap: abstand.s, marginTop: abstand.s },
  zeile: { flexDirection: 'row', gap: abstand.s },
  flex: { flex: 1 },
  versteckt: { display: 'none' },
});
