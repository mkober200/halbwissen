import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';

import { jokerTimer } from '@/engine/joker';
import { CHIPTURM } from '@/engine/scoring';
import { TIMER_MS } from '@/engine/timer';
import type { SpielerId } from '@/engine/typen';
import { useJokerWirkung } from '@/partie/ui/JokerKontext';
import {
  ChipDelta,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Avatar } from '@/ui/Avatar';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, radius } from '@/ui/tokens';
import { chipturm, type ChipturmAktion, type ChipturmZustand, type Turm } from '../logic';

type Props = RundenProps<ChipturmZustand, ChipturmAktion>;

/** Höhe eines Chips im Bild, in pt. */
const CHIP_HOEHE = 16;
/** So viele Chips sind vom Turm zu sehen; darunter rutscht er aus dem Bild. */
const SICHTBAR = 22;
/** Geschwindigkeit in Einheiten pro Sekunde: am Anfang ruhig, mit jedem Chip schneller. */
function tempo(hoehe: number): number {
  return Math.min(90 + hoehe * 8, 260);
}

/**
 * Chipturm (DECISIONS.md): Erst wettet jeder geheim, wer am höchsten baut. Dann baut reihum
 * jeder 20 Sekunden lang, offen, alle schauen zu.
 */
export function ChipturmRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = chipturm.schritt(z);
  const am = schritt.offen[0];

  if (z.schritt === 'wetten' && am) {
    return (
      <Reihum
        key={`ct-wette-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Wetten {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'bauen' && am) return <Zug key={`ct-zug-${am}`} {...props} wer={am} />;
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="ct-aufloesung">
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

function Wetten({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  const nameVon = (id: SpielerId | null) => (id ? spielerMitId(spieler, id).name : '');
  return (
    <SiegerwetteEingabe
      spieler={teilnehmer}
      chips={spielerMitId(spieler, wer).chips}
      frage={t('chipturm.wetteFrage')}
      knopf={(wette) =>
        wette.einsatz > 0 && wette.auf
          ? t('chipturm.setzenMit', { betrag: wette.einsatz, name: nameVon(wette.auf) })
          : t('chipturm.setzenOhne')
      }
      onAbgeben={(wette) => senden({ typ: 'wette', spieler: wer, ...wette })}
    />
  );
}

/** Der Turm des letzten Spielers, der schon fertig ist, für die Ansage vor dem nächsten Zug. */
function letzterFertiger(z: ChipturmZustand): SpielerId | null {
  const fertige = z.teilnehmer.filter((id) => z.tuerme[id]?.fertig);
  return fertige[fertige.length - 1] ?? null;
}

/** Ein Zug: erst das Handy weitergeben und starten, dann 20 s bauen. */
function Zug(props: Props & { wer: SpielerId }) {
  const { zustand: z, spieler, pausiert, senden, wer } = props;
  const { t } = useTranslation();
  const { halbiert } = useJokerWirkung();
  const [gestartet, setGestartet] = useState(false);
  const s = spielerMitId(spieler, wer);
  const turm = z.tuerme[wer];
  if (!turm) return null;

  if (!gestartet) {
    const vorher = letzterFertiger(z);
    return (
      <View style={styles.block} testID="ct-bereit">
        {vorher ? (
          <Schrift gedaempft>
            {t('chipturm.vorher', {
              name: spielerMitId(spieler, vorher).name,
              hoehe: t('chipturm.hoehe', { count: z.tuerme[vorher]?.hoehe ?? 0 }),
            })}
          </Schrift>
        ) : null}
        <View style={styles.dran}>
          <Avatar wahl={s.avatar} groesse={56} />
          <Schrift art="titel" style={styles.flex}>
            {t('chipturm.bereit', { name: s.name })}
          </Schrift>
        </View>
        <Schrift>{t('chipturm.bereitText')}</Schrift>
        <Knopf
          titel={t('chipturm.los', { name: s.name })}
          onPress={() => setGestartet(true)}
          testID="ct-start"
        />
      </View>
    );
  }

  const dauer = jokerTimer(TIMER_MS.chipturm, wer, halbiert) ?? TIMER_MS.chipturm;
  return (
    <View style={styles.block} testID={`ct-zug-${wer}`}>
      <View style={styles.dran}>
        <Avatar wahl={s.avatar} groesse={40} />
        <View style={styles.flex}>
          <Schrift art="ueberschrift" numberOfLines={1}>
            {s.name}
          </Schrift>
          <Schrift art="textFett" testID="ct-hoehe" accessibilityLiveRegion="polite">
            {t('chipturm.hoehe', { count: turm.hoehe })}
          </Schrift>
        </View>
        <Timer
          dauerMs={dauer}
          laeuft={!pausiert}
          onAbgelaufen={() => senden({ typ: 'fertig', spieler: wer })}
          groesse={56}
          testID="ct-timer"
        />
      </View>
      <Spielfeld
        turm={turm}
        laeuft={!pausiert}
        onFallen={(versatz) => senden({ typ: 'chip', spieler: wer, versatz })}
      />
    </View>
  );
}

/**
 * Das Spielfeld: Der Chip gleitet oben hin und her, ein Tipp irgendwo lässt ihn fallen. Die
 * Engine bekommt nur den Abstand zur Mitte des Turms.
 */
function Spielfeld({
  turm,
  laeuft,
  onFallen,
}: {
  turm: Turm;
  laeuft: boolean;
  onFallen: (versatz: number) => void;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const [breitePt, setBreitePt] = useState(0);
  // Position der Chip-Mitte in Einheiten; Richtung +1 oder −1.
  const [x, setX] = useState(-CHIPTURM.feldBreite / 2);
  const lage = useRef({ x: -CHIPTURM.feldBreite / 2, richtung: 1 });

  useEffect(() => {
    if (!laeuft) return;
    let rahmen = 0;
    let zuletzt: number | null = null;
    const schritt = (jetzt: number) => {
      const dt = zuletzt === null ? 0 : (jetzt - zuletzt) / 1000;
      zuletzt = jetzt;
      const rand = CHIPTURM.feldBreite / 2;
      let neu = lage.current.x + lage.current.richtung * tempo(turm.hoehe) * dt;
      if (neu > rand) {
        neu = 2 * rand - neu;
        lage.current.richtung = -1;
      } else if (neu < -rand) {
        neu = -2 * rand - neu;
        lage.current.richtung = 1;
      }
      lage.current.x = neu;
      setX(neu);
      rahmen = requestAnimationFrame(schritt);
    };
    rahmen = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(rahmen);
  }, [laeuft, turm.hoehe]);

  const masstab = breitePt / CHIPTURM.feldBreite;
  const inPt = (einheiten: number) => einheiten * masstab;
  const mitteZuLinks = (mitte: number, breite: number) =>
    inPt(mitte + CHIPTURM.feldBreite / 2 - breite / 2);
  const feldHoehe = (SICHTBAR + 3) * CHIP_HOEHE;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('chipturm.feld')}
      accessibilityHint={t('chipturm.tippen')}
      disabled={!laeuft}
      onPress={() => {
        onFallen(Math.round((lage.current.x - turm.mitte) * 10) / 10);
        // Der nächste Chip kommt wieder vom Rand.
        lage.current = { x: -CHIPTURM.feldBreite / 2, richtung: 1 };
        setX(lage.current.x);
      }}
      onLayout={(e: LayoutChangeEvent) => setBreitePt(e.nativeEvent.layout.width)}
      style={[
        styles.feld,
        { height: feldHoehe, backgroundColor: farben.flaeche, borderColor: farben.linien },
      ]}
      testID="ct-feld"
    >
      {breitePt > 0 ? (
        <>
          {/* Der gleitende Chip, so breit wie der oberste Chip des Turms. */}
          <View
            style={[
              styles.chip,
              {
                top: CHIP_HOEHE,
                left: mitteZuLinks(x, turm.breite),
                width: inPt(turm.breite),
                backgroundColor: farben.akzent,
                borderColor: farben.text,
              },
            ]}
          />
          {/* Die obersten Chips des Turms; ältere rutschen unten aus dem Bild. */}
          {turm.stapel.slice(-SICHTBAR).map((lage, i, sichtbare) => (
            <View
              key={turm.stapel.length - sichtbare.length + i}
              style={[
                styles.chip,
                {
                  bottom: i * CHIP_HOEHE,
                  left: mitteZuLinks(lage.mitte, lage.breite),
                  width: inPt(lage.breite),
                  backgroundColor:
                    (turm.stapel.length - sichtbare.length + i) % 2 === 0
                      ? farben.chips
                      : farben.akzent,
                  borderColor: farben.text,
                },
              ]}
            />
          ))}
          {turm.hoehe === 0 ? (
            <View
              style={[
                styles.boden,
                {
                  left: mitteZuLinks(0, CHIPTURM.startBreite),
                  width: inPt(CHIPTURM.startBreite),
                  backgroundColor: farben.linien,
                },
              ]}
            />
          ) : null}
        </>
      ) : null}
    </Pressable>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const e = z.ergebnis;
  if (!e) return null;
  const reihenfolge = [...z.teilnehmer].sort((a, b) => (e.hoehen[b] ?? 0) - (e.hoehen[a] ?? 0));
  const namen = e.erste.map((id) => spielerMitId(spieler, id).name).join(', ');
  return (
    <View style={styles.block} testID="aufloesung">
      <Schrift art="ueberschrift" accessibilityRole="header">
        {e.erste.length === 0 ? t('chipturm.niemand') : `${t('chipturm.hoechster')}: ${namen}`}
      </Schrift>
      {reihenfolge.map((id) => {
        const s = spielerMitId(spieler, id);
        const wette = e.wetten[id];
        const teile = [t('chipturm.hoehe', { count: e.hoehen[id] ?? 0 })];
        if (e.zweite.includes(id)) teile.push(t('chipturm.zweiter'));
        if (wette && wette.auf && wette.einsatz > 0) {
          teile.push(
            t('chipturm.gesetztAuf', {
              betrag: wette.einsatz,
              name: spielerMitId(spieler, wette.auf).name,
            }),
          );
        }
        return (
          <SpielerZeile
            key={id}
            name={s.name}
            avatar={s.avatar}
            zusatz={teile.join(' · ')}
            hinten={<ChipDelta betrag={e.chips[id] ?? 0} spieler={id} />}
            hervorgehoben={e.erste.includes(id)}
          />
        );
      })}
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  dran: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
  feld: { borderWidth: 1, borderRadius: radius.klein, overflow: 'hidden' },
  chip: { position: 'absolute', height: CHIP_HOEHE - 2, borderWidth: 1.5, borderRadius: 6 },
  boden: { position: 'absolute', bottom: 0, height: 4, borderRadius: 2 },
});
