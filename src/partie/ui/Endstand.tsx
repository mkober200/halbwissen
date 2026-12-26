import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { vergebeAwards } from '@/engine/awards';
import type { PartieZustand } from '@/engine/partie';
import { stoppeKlang } from '@/ui/klang';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { abstand } from '@/ui/tokens';
import { Ehrungen } from './Ehrungen';
import { ErgebnisTeilen } from './ErgebnisTeilen';
import { spielerMitId } from './gemeinsam';
import { Podium, PODIUM_ABLAUF } from './Podium';
import { Rangliste } from './Rangliste';

/** Unter dem Podium stehen Platz 4 und 5 als kleine Karten, der Rest per Knopf (DECISIONS.md). */
const UNTER_DEM_PODIUM = 2;

/**
 * Endstand (SPEC 4.5) mit Siegerehrung (DECISIONS.md): Podium mit Platz 3, 2 und 1, dann der
 * Sieger groß, darunter die übrigen Plätze und die Ehrungen des Abends. „Revanche“ und „Zum
 * Start“ sind immer da.
 */
export function Endstand({
  zustand: z,
  onRevanche,
  revancheLaedt = false,
  revancheGesperrt,
  onZumStart,
  gross = false,
}: {
  zustand: PartieZustand;
  /** Auf dem großen Bildschirm: Ehrungen eng, damit alle zu sehen sind. */
  gross?: boolean;
  /** Ohne Angabe gibt es den Knopf nicht: In der Lobby startet nur der Host die Revanche. */
  onRevanche?: () => void;
  /** Die Revanche wird gerade zusammengestellt: Drehkreis auf dem Knopf. */
  revancheLaedt?: boolean;
  /**
   * Lobby: Die Revanche geht gerade nicht (zu wenige Spieler im Raum). Der Knopf ist gesperrt und
   * dieser Satz steht darunter (Lobby-Test 25.12., A11: Der Knopf tat nichts und sagte nichts).
   */
  revancheGesperrt?: string;
  onZumStart: () => void;
}) {
  const { t } = useTranslation();
  const [stufe, setStufe] = useState(0);
  const [alle, setAlle] = useState(false);
  const awards = useMemo(
    () => vergebeAwards(z.statistik, z.endstand ?? []),
    [z.statistik, z.endstand],
  );
  const meldeStufe = useCallback((neu: number) => setStufe(neu), []);

  const plaetze = [...(z.endstand ?? [])]
    .sort((a, b) => a.platz - b.platz)
    .map((p) => ({ spieler: spielerMitId(z.spieler, p.spieler), platz: p.platz }));
  // Platz 1 gibt es genau einmal; ab Platz 2 teilen sich gleich viele Chips den Platz
  // (DECISIONS.md „Gleich viele Chips, gleicher Platz in der Siegerehrung“).
  const sieger = plaetze[0]?.spieler;
  const podium = plaetze.slice(0, 3);
  const rest = plaetze.slice(3);
  const gezeigt = alle ? rest : rest.slice(0, UNTER_DEM_PODIUM);
  // Erst wenn der Turm von Platz 1 steht, wird der Sieger genannt.
  const fertig = stufe >= PODIUM_ABLAUF.length;

  return (
    <View style={styles.block} testID="endstand">
      <Podium eintraege={podium} onStufe={meldeStufe} />
      {fertig ? (
        <Schrift art="titel" mittig accessibilityRole="header" testID="sieger">
          {t('partie.gewinnt', { name: sieger?.name ?? '' })}
        </Schrift>
      ) : null}
      {/* Gleich viele Chips an der Spitze: dazuschreiben, warum er gewinnt (Lars 24.12.2026). */}
      {fertig && z.siegGrund ? (
        <Schrift art="klein" gedaempft mittig testID="sieg-grund">
          {t(`partie.siegGrund.${z.siegGrund}`, { name: sieger?.name ?? '' })}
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
      {/* Die Rollen erscheinen gleich mit dem Podium, darunter (DECISIONS.md „Rollen mit dem Podium, etwa fünf“). */}
      {fertig ? <Ehrungen awards={awards} spieler={z.spieler} eng={gross} /> : null}
      {/* Das Ergebnis als Bild, z. B. für die WhatsApp-Gruppe (DECISIONS.md „Ergebnis-Bild zum Teilen“). */}
      {fertig ? <ErgebnisTeilen plaetze={plaetze} awards={awards} spieler={z.spieler} /> : null}
      {/* Nach dem Podium stehen Revanche und Zum Start nebeneinander. */}
      <View style={fertig ? styles.zeile : styles.knoepfe}>
        {/* In der Lobby startet nur der Host die Revanche. */}
        {onRevanche ? (
          <Knopf
            art={fertig ? 'zweit' : undefined}
            titel={t('partie.revanche')}
            symbol={symbol.revanche}
            onPress={() => {
              stoppeKlang('fanfare');
              onRevanche();
            }}
            laedt={revancheLaedt}
            deaktiviert={revancheGesperrt !== undefined}
            kompakt={fertig}
            style={fertig ? styles.flex : undefined}
            testID="revanche"
          />
        ) : null}
        <Knopf
          art="zweit"
          titel={t('partie.zumStart')}
          symbol={symbol.zumStart}
          onPress={() => {
            // Die Fanfare hört sofort auf, auch vor einer Werbung (Wunsch des Nutzers 23.12.).
            stoppeKlang('fanfare');
            onZumStart();
          }}
          kompakt={fertig}
          style={fertig ? styles.flex : undefined}
          testID="zum-start"
        />
      </View>
      {onRevanche && revancheGesperrt ? (
        <Schrift art="klein" gedaempft mittig testID="revanche-gesperrt">
          {revancheGesperrt}
        </Schrift>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  knoepfe: { gap: abstand.s, marginTop: abstand.s },
  zeile: { flexDirection: 'row', gap: abstand.s, marginTop: abstand.s },
  flex: { flex: 1 },
});
