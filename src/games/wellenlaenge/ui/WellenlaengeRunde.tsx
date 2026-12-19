import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';

import { WELLENLAENGE_STUFEN } from '@/engine/scoring';
import { TIMER_MS } from '@/engine/timer';
import {
  ChipDelta,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Avatar } from '@/ui/Avatar';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';
import { wellenlaenge, type WellenlaengeAktion, type WellenlaengeZustand } from '../logic';

type Props = RundenProps<WellenlaengeZustand, WellenlaengeAktion>;

const START_ZEIGER = 50;

/**
 * Wellenlänge (SPEC 6.12, DECISIONS.md): Der Hinweisgeber sieht geheim das Ziel, dann stellt
 * die Gruppe gemeinsam einen Zeiger ein. Läuft die Zeit ab, gilt der Zeiger, wie er steht.
 */
export function WellenlaengeRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const runde = z.runden[z.index];
  const am = wellenlaenge.schritt(z).offen[0];
  if (!runde) return null;
  const geber = spielerMitId(spieler, runde.hinweisgeber);
  const oben = t('wellenlaenge.skalaVon', { nummer: z.index + 1, anzahl: z.runden.length });

  if (z.schritt === 'hinweis' && am) {
    return (
      <Reihum
        key={`hinweis-${z.index}`}
        spieler={geber}
        geheim
        timerMs={null}
        pausiert={pausiert}
        onZeitAbgelaufen={() => undefined}
      >
        <View style={styles.block}>
          <Schrift art="etikett" gedaempft>
            {oben}
          </Schrift>
          <Skala links={runde.skala.pol_links} rechts={runde.skala.pol_rechts} ziel={runde.ziel} />
          <Schrift art="textFett">{t('wellenlaenge.nurDu')}</Schrift>
          <Schrift>{t('wellenlaenge.hinweisRegel')}</Schrift>
          <Knopf
            titel={t('wellenlaenge.verstanden')}
            onPress={() => senden({ typ: 'gesehen', spieler: am })}
            testID="ziel-gesehen"
          />
        </View>
      </Reihum>
    );
  }
  if (z.schritt === 'einstellen' && am) {
    return <Einstellen key={`einstellen-${z.index}`} {...props} wer={am} oben={oben} />;
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key={`aufloesung-${z.index}`}>
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Die Gruppe stellt gemeinsam den Zeiger ein (Ein Handy). */
function Einstellen({
  zustand: z,
  spieler,
  pausiert,
  senden,
  wer,
  oben,
}: Props & { wer: string; oben: string }) {
  const { t } = useTranslation();
  const [zeiger, setZeiger] = useState(START_ZEIGER);
  // Der Timer ruft zurück, wenn die Zeit abläuft: dann zählt der Stand von genau jetzt.
  const aktuell = useRef(zeiger);
  useEffect(() => {
    aktuell.current = zeiger;
  }, [zeiger]);
  const runde = z.runden[z.index];
  if (!runde) return null;
  const geber = spielerMitId(spieler, runde.hinweisgeber);
  const festlegen = (wert: number) => senden({ typ: 'zeiger', spieler: wer, wert });
  return (
    <View style={styles.block} testID="einstellen">
      <View style={styles.zeile}>
        <Avatar wahl={geber.avatar} groesse={40} />
        <Schrift art="textFett" style={styles.flex}>
          {t('wellenlaenge.gruppe', { name: geber.name })}
        </Schrift>
        <Timer
          dauerMs={TIMER_MS.zeiger}
          laeuft={!pausiert}
          // Läuft die Zeit ab, gilt der Zeiger, wie er gerade steht (DECISIONS.md).
          onAbgelaufen={() => festlegen(aktuell.current)}
          groesse={56}
          testID="zeiger-timer"
        />
      </View>
      <Schrift art="etikett" gedaempft>
        {oben}
      </Schrift>
      <Skala
        links={runde.skala.pol_links}
        rechts={runde.skala.pol_rechts}
        zeiger={zeiger}
        onZeiger={setZeiger}
      />
      <View style={styles.zeile}>
        <Knopf
          titel={t('wellenlaenge.links')}
          symbol={symbol.zurueck}
          art="zweit"
          beschriftung={t('wellenlaenge.weiterLinks')}
          onPress={() => setZeiger((w) => Math.max(0, w - 1))}
          style={styles.flex}
          testID="zeiger-links"
        />
        <Knopf
          titel={t('wellenlaenge.rechts')}
          symbol={symbol.weiter}
          art="zweit"
          beschriftung={t('wellenlaenge.weiterRechts')}
          onPress={() => setZeiger((w) => Math.min(100, w + 1))}
          style={styles.flex}
          testID="zeiger-rechts"
        />
      </View>
      <Knopf
        titel={t('wellenlaenge.festlegen')}
        onPress={() => festlegen(zeiger)}
        testID="zeiger-festlegen"
      />
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const ergebnis = z.ergebnisse[z.ergebnisse.length - 1];
  if (!ergebnis) return null;
  const werte = Object.values(ergebnis.zeiger);
  const zeiger = werte.find((w): w is number => w !== null && w !== undefined) ?? null;
  const abstandZiel = zeiger === null ? null : Math.abs(zeiger - ergebnis.ziel);
  const beteiligte = Object.keys(ergebnis.chips);
  return (
    <View style={styles.block} testID="aufloesung">
      <Skala
        links={ergebnis.skala.pol_links}
        rechts={ergebnis.skala.pol_rechts}
        ziel={ergebnis.ziel}
        zeiger={zeiger ?? undefined}
      />
      <Schrift art="titel" accessibilityRole="header">
        {abstandZiel === 0
          ? t('wellenlaenge.treffer')
          : abstandZiel === null
            ? t('partie.keineEingabe')
            : t('wellenlaenge.abstand', { abstand: abstandZiel })}
      </Schrift>
      {beteiligte.length === 0 ? <Schrift>{t('wellenlaenge.keineChips')}</Schrift> : null}
      {beteiligte.map((id) => {
        const s = spielerMitId(spieler, id);
        return (
          <SpielerZeile
            key={id}
            name={s.name}
            avatar={s.avatar}
            hinten={<ChipDelta betrag={ergebnis.chips[id] ?? 0} />}
            hervorgehoben={id === ergebnis.hinweisgeber}
          />
        );
      })}
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

type SkalaProps = {
  links: string;
  rechts: string;
  /** Zielbereich zeigen: nur für den Hinweisgeber und in der Auflösung. */
  ziel?: number;
  zeiger?: number;
  /** Ziehen am Balken stellt den Zeiger ein. */
  onZeiger?: (wert: number) => void;
};

/** Die Skala 0–100 mit Polen, optional Zielbereich und Zeiger. */
function Skala({ links, rechts, ziel, zeiger, onZeiger }: SkalaProps) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const [breite, setBreite] = useState(1);
  // Die Pole und Zonen lassen Berührungen durch, darum ist locationX der Abstand zum Balkenrand.
  const setze = (e: GestureResponderEvent) =>
    onZeiger?.(Math.max(0, Math.min(100, Math.round((e.nativeEvent.locationX / breite) * 100))));
  const bedienbar = onZeiger !== undefined && zeiger !== undefined;

  return (
    <View style={styles.skala}>
      <View
        onLayout={(e) => setBreite(Math.max(1, e.nativeEvent.layout.width))}
        style={[styles.spur, { borderColor: farben.text, backgroundColor: farben.flaeche }]}
        accessible={bedienbar}
        accessibilityRole={bedienbar ? 'adjustable' : undefined}
        accessibilityLabel={t('wellenlaenge.zeigerBeschriftung', { links, rechts })}
        accessibilityValue={zeiger !== undefined ? { min: 0, max: 100, now: zeiger } : undefined}
        accessibilityActions={
          bedienbar ? [{ name: 'increment' }, { name: 'decrement' }] : undefined
        }
        onAccessibilityAction={(e) => {
          if (zeiger === undefined) return;
          const schritt = e.nativeEvent.actionName === 'increment' ? 5 : -5;
          onZeiger?.(Math.max(0, Math.min(100, zeiger + schritt)));
        }}
        testID="skala"
        onStartShouldSetResponder={() => bedienbar}
        onMoveShouldSetResponder={() => bedienbar}
        onResponderGrant={setze}
        onResponderMove={setze}
      >
        {ziel !== undefined
          ? [...WELLENLAENGE_STUFEN].reverse().map((stufe, i) => (
              <View
                key={stufe.bis}
                pointerEvents="none"
                style={[
                  styles.zone,
                  {
                    left: `${Math.max(0, ziel - stufe.bis)}%`,
                    width: `${Math.min(100, ziel + stufe.bis) - Math.max(0, ziel - stufe.bis)}%`,
                    backgroundColor: farben.saeule.soziales,
                    opacity: [0.3, 0.55, 1][i],
                  },
                ]}
                testID={i === 2 ? 'ziel-zone' : undefined}
              />
            ))
          : null}
        {zeiger !== undefined ? (
          <View
            pointerEvents="none"
            style={[styles.zeiger, { left: `${zeiger}%`, backgroundColor: farben.text }]}
            testID="zeiger"
          />
        ) : null}
      </View>
      <View style={styles.pole}>
        <Schrift art="textFett" style={styles.flex}>
          {links}
        </Schrift>
        <Schrift art="textFett" style={[styles.flex, styles.rechts]}>
          {rechts}
        </Schrift>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  flex: { flex: 1 },
  skala: { gap: abstand.xs },
  spur: {
    height: TIPPFLAECHE_MIN + 16,
    borderWidth: 2,
    borderRadius: radius.klein,
    overflow: 'hidden',
  },
  zone: { position: 'absolute', top: 0, bottom: 0 },
  zeiger: { position: 'absolute', top: 0, bottom: 0, width: 6, marginLeft: -3 },
  pole: { flexDirection: 'row', gap: abstand.s },
  rechts: { textAlign: 'right' },
});
