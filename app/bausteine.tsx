import { Redirect, router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BAUSTEINE_FREIGESCHALTET } from '@/bildschirme/bausteineFreigeschaltet';
import { VORLAGEN } from '@/engine/avatar';
import { Avatar } from '@/ui/Avatar';
import { Banner } from '@/ui/Banner';
import { Bildschirm } from '@/ui/Bildschirm';
import { ChipAnzeige } from '@/ui/ChipAnzeige';
import { Dialog } from '@/ui/Dialog';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { SpielBanner, Spielkarte } from '@/ui/Spielkarte';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand } from '@/ui/tokens';
import { Weitergabe } from '@/ui/Weitergabe';
import { Zahleneingabe } from '@/ui/Zahleneingabe';

/** Nur in Testversionen: alle Bausteine zum Ausprobieren (DECISIONS.md). */
export default function Bausteine() {
  if (!BAUSTEINE_FREIGESCHALTET) return <Redirect href="/start" />;
  return <BausteineInhalt />;
}

function Abschnitt({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <Karte style={styles.abschnitt}>
      <Schrift art="ueberschrift" accessibilityRole="header">
        {titel}
      </Schrift>
      {children}
    </Karte>
  );
}

function Vollbild({ sichtbar, children }: { sichtbar: boolean; children: ReactNode }) {
  const { farben } = useTheme();
  return (
    <Modal visible={sichtbar} animationType="slide" onRequestClose={() => undefined}>
      <SafeAreaView style={[styles.vollbild, { backgroundColor: farben.hintergrund }]}>
        {children}
      </SafeAreaView>
    </Modal>
  );
}

function BausteineInhalt() {
  const { t } = useTranslation();
  const [chips, setChips] = useState(1000);
  const [timerNr, setTimerNr] = useState(0);
  const [timerLaeuft, setTimerLaeuft] = useState(true);
  const [timerAus, setTimerAus] = useState(false);
  const [zahl, setZahl] = useState('');
  const [spielkarte, setSpielkarte] = useState(false);
  const [bannerNr, setBannerNr] = useState(0);
  const [weitergabe, setWeitergabe] = useState<'aus' | 'halten' | 'offen'>('aus');
  const [dialog, setDialog] = useState(false);
  const leer = () => undefined;

  return (
    <Bildschirm titel={t('bausteine.titel')} onZurueck={() => router.back()}>
      <Abschnitt titel={t('bausteine.knoepfe')}>
        <Knopf titel={t('bausteine.hauptKnopf')} onPress={leer} />
        <Knopf art="zweit" titel={t('bausteine.zweitKnopf')} onPress={leer} />
        <Knopf art="text" titel={t('bausteine.textKnopf')} onPress={leer} />
      </Abschnitt>

      <Abschnitt titel={t('bausteine.chips')}>
        <ChipAnzeige betrag={chips} groesse="gross" />
        <View style={styles.reihe}>
          <Knopf
            art="zweit"
            titel={t('bausteine.chipsPlus')}
            onPress={() => setChips((c) => c + 150)}
          />
          <Knopf
            art="zweit"
            titel={t('bausteine.chipsMinus')}
            onPress={() => setChips((c) => Math.max(0, c - 200))}
          />
        </View>
      </Abschnitt>

      <Abschnitt titel={t('bausteine.timer')}>
        <View style={styles.mitte}>
          <Timer
            key={timerNr}
            dauerMs={12000}
            laeuft={timerLaeuft}
            onAbgelaufen={() => setTimerAus(true)}
          />
          {timerAus ? <Schrift>{t('bausteine.timerAbgelaufen')}</Schrift> : null}
        </View>
        <View style={styles.reihe}>
          <Knopf
            art="zweit"
            titel={t('bausteine.timerNeu')}
            onPress={() => {
              setTimerNr((n) => n + 1);
              setTimerLaeuft(true);
              setTimerAus(false);
            }}
          />
          <Knopf
            art="zweit"
            titel={timerLaeuft ? t('bausteine.timerPause') : t('bausteine.timerWeiter')}
            onPress={() => setTimerLaeuft((l) => !l)}
          />
        </View>
      </Abschnitt>

      <Abschnitt titel={t('bausteine.zahleneingabe')}>
        <Zahleneingabe wert={zahl} onAendern={setZahl} einheit={t('bausteine.einheit')} />
      </Abschnitt>

      <Abschnitt titel={t('bausteine.avatare')}>
        <View style={styles.avatare}>
          {VORLAGEN.map((vorlage, i) => (
            <Avatar key={i} wahl={{ ...vorlage, farbe: i % 6 }} groesse={64} />
          ))}
        </View>
      </Abschnitt>

      <Abschnitt titel={t('bausteine.spielkarte')}>
        <Knopf
          art="zweit"
          titel={t('bausteine.spielkarteZeigen')}
          onPress={() => setSpielkarte(true)}
        />
        <Schrift art="textFett">{t('bausteine.spielBanner')}</Schrift>
        <SpielBanner
          key={bannerNr}
          saeule="skill"
          name={t('spiele.innereUhr.name')}
          prinzip={t('spiele.innereUhr.prinzip')}
          onFertig={() => setTimeout(() => setBannerNr((n) => n + 1), 1500)}
        />
      </Abschnitt>

      <Abschnitt titel={t('bausteine.weitergabe')}>
        <Knopf
          art="zweit"
          titel={t('bausteine.weitergabeZeigen')}
          onPress={() => setWeitergabe('halten')}
        />
      </Abschnitt>

      <Abschnitt titel={t('bausteine.banner')}>
        <Banner art="info" text={t('bausteine.bannerInfo')} />
        <Banner art="erfolg" text={t('bausteine.bannerErfolg')} />
        <Banner art="fehler" text={t('bausteine.bannerFehler')} />
      </Abschnitt>

      <Abschnitt titel={t('bausteine.dialog')}>
        <Knopf art="zweit" titel={t('bausteine.dialogZeigen')} onPress={() => setDialog(true)} />
      </Abschnitt>

      <Dialog
        sichtbar={dialog}
        titel={t('bausteine.dialogTitel')}
        text={t('bausteine.dialogText')}
        haupt={{ titel: t('bausteine.dialogJa'), onPress: () => setDialog(false) }}
        zweit={{ titel: t('bausteine.dialogNein'), onPress: () => setDialog(false) }}
        onSchliessen={() => setDialog(false)}
      />

      <Vollbild sichtbar={spielkarte}>
        <Spielkarte
          saeule="skill"
          name={t('spiele.innereUhr.name')}
          prinzip={t('spiele.innereUhr.prinzip')}
          schritte={[
            t('spiele.innereUhr.schritt1'),
            t('spiele.innereUhr.schritt2'),
            t('spiele.innereUhr.schritt3'),
          ]}
          chips={t('spiele.innereUhr.chips')}
          onLos={() => setSpielkarte(false)}
        />
      </Vollbild>

      <Vollbild sichtbar={weitergabe !== 'aus'}>
        {weitergabe === 'halten' ? (
          <Weitergabe
            name={t('bausteine.beispielName')}
            avatar={{ ...VORLAGEN[7]!, farbe: 2 }}
            onAufgedeckt={() => setWeitergabe('offen')}
          />
        ) : (
          <View style={styles.aufgedeckt}>
            <Schrift art="prinzip" mittig>
              {t('bausteine.aufgedeckt')}
            </Schrift>
            <Knopf titel={t('allgemein.zurueck')} onPress={() => setWeitergabe('aus')} />
          </View>
        )}
      </Vollbild>
    </Bildschirm>
  );
}

const styles = StyleSheet.create({
  abschnitt: { padding: abstand.m, gap: abstand.m },
  reihe: { flexDirection: 'row', flexWrap: 'wrap', gap: abstand.s },
  mitte: { alignItems: 'center', gap: abstand.s },
  avatare: { flexDirection: 'row', flexWrap: 'wrap', gap: abstand.s },
  vollbild: { flex: 1 },
  aufgedeckt: { flex: 1, justifyContent: 'center', padding: abstand.l, gap: abstand.l },
});
