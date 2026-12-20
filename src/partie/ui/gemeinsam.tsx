/** Bausteine, die alle Runden der Partie nutzen. */
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { jokerTimer } from '@/engine/joker';
import type { BasisAktion } from '@/engine/minispiel';
import type { Spieler, SpielerId } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { useKlang } from '@/ui/klang';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, bewegung, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';
import { Weitergabe } from '@/ui/Weitergabe';
import { formatiereZahl } from '@/ui/zahlen';
import { useJokerWirkung } from './JokerKontext';

/** Kleine Handys (z. B. iPhone SE): dort rückt alles noch enger, damit nichts scrollt. */
export function useKurzerBildschirm(): boolean {
  return useWindowDimensions().height < 720;
}

/** Was jede Runden-Ansicht bekommt. */
export type RundenProps<Z, A> = {
  zustand: Z;
  spieler: readonly Spieler[];
  pausiert: boolean;
  senden: (aktion: A | BasisAktion) => void;
};

export function spielerMitId(spieler: readonly Spieler[], id: SpielerId): Spieler {
  return spieler.find((s) => s.id === id) ?? { id, name: '?', avatar: null, chips: 0 };
}

type ReihumProps = {
  spieler: Spieler;
  /** Geheim: erst der Weitergabe-Screen (SPEC 3.2), sonst sofort die Eingabe. */
  geheim: boolean;
  timerMs: number | null;
  /** Ändert sich der Schlüssel, startet der Timer neu (z. B. Einsatz, dann Antwort im Finale). */
  timerSchluessel?: string;
  pausiert: boolean;
  onZeitAbgelaufen: () => void;
  /**
   * Hier wirkt „Zeit halbieren“: nur bei Antworten unter Zeitdruck, nie beim Wetten oder Wählen
   * (DECISIONS.md „Zeit halbieren nur, wo man eine Antwort treffen muss“).
   */
  halbierbar?: boolean;
  children: ReactNode;
};

/**
 * Eine Eingabe reihum im Ein-Handy-Modus. Der Eingabe-Timer startet erst nach dem Aufdecken
 * (SPEC 3.2). Der Aufrufer setzt `key` pro Spieler und Schritt, damit alles neu beginnt.
 */
export function Reihum({
  spieler,
  geheim,
  timerMs,
  timerSchluessel,
  pausiert,
  onZeitAbgelaufen,
  halbierbar = false,
  children,
}: ReihumProps) {
  const { t } = useTranslation();
  const kurz = useKurzerBildschirm();
  const [aufgedeckt, setAufgedeckt] = useState(!geheim);
  // Joker „Zeit halbieren“: dieser Spieler hat in der Runde nur die halbe Zeit (SPEC 8).
  const { halbiert } = useJokerWirkung();
  const dauerMs = halbierbar ? jokerTimer(timerMs, spieler.id, halbiert) : timerMs;

  if (!aufgedeckt) {
    return (
      <Weitergabe
        name={spieler.name}
        avatar={spieler.avatar}
        onAufgedeckt={() => setAufgedeckt(true)}
        testID="weitergabe"
      />
    );
  }

  return (
    <View style={[styles.reihum, kurz && styles.reihumKurz]} testID={`eingabe-${spieler.id}`}>
      <View style={styles.dran}>
        <Avatar wahl={spieler.avatar} groesse={kurz ? 32 : 40} />
        <Schrift art="ueberschrift" style={styles.flex} numberOfLines={2}>
          {t('partie.istDran', { name: spieler.name })}
        </Schrift>
        {dauerMs !== null ? (
          <Timer
            key={timerSchluessel}
            dauerMs={dauerMs}
            laeuft={!pausiert}
            onAbgelaufen={onZeitAbgelaufen}
            groesse={kurz ? 48 : 56}
            testID="eingabe-timer"
          />
        ) : null}
      </View>
      {children}
    </View>
  );
}

/**
 * Kurze Spannungspause (SPEC 4.4: Trommelwirbel, 1–2 Sekunden). Mit `trommel` ist der
 * Trommelwirbel auch zu hören, z. B. vor dem Zwischenstand (DECISIONS.md).
 */
export function Spannung({
  children,
  trommel = false,
}: {
  children: ReactNode;
  trommel?: boolean;
}) {
  const { t } = useTranslation();
  const klang = useKlang();
  const [fertig, setFertig] = useState(false);
  useEffect(() => {
    if (trommel) klang('trommel');
    const zeit = setTimeout(() => setFertig(true), bewegung.spannungspause);
    return () => clearTimeout(zeit);
    // Nur einmal beim Erscheinen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (fertig) return <>{children}</>;
  return (
    <View style={styles.spannung} accessibilityLiveRegion="polite" testID="spannung">
      <Schrift art="titel" mittig>
        {t('partie.trommelwirbel')}
      </Schrift>
    </View>
  );
}

/** Überschrift über der Einsatz-Wahl mit dem eigenen Chipstand daneben. */
export function EinsatzKopf({ titel, chips }: { titel: string; chips: number }) {
  const { t } = useTranslation();
  return (
    <View style={styles.einsatzKopf}>
      <Schrift art="textFett" style={styles.flex}>
        {titel}
      </Schrift>
      <Schrift gedaempft testID="eigener-stand">
        {t('siegerwette.deinStand', { betrag: formatiereZahl(chips) })}
      </Schrift>
    </View>
  );
}

/**
 * Chip-Veränderung mit Vorzeichen, grün oder rot. Nie nur über die Farbe (SPEC 16.2).
 * Mit `spieler`: Hat er „Doppelter Einsatz“ gespielt, steht der doppelte Betrag da (SPEC 8).
 */
export function ChipDelta({
  betrag: roh,
  spieler,
  testID,
}: {
  betrag: number;
  spieler?: SpielerId;
  testID?: string;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const { doppelt } = useJokerWirkung();
  const verdoppelt = spieler !== undefined && doppelt.has(spieler) && roh !== 0;
  const betrag = verdoppelt ? roh * 2 : roh;
  if (betrag === 0) {
    return (
      <Schrift art="textFett" gedaempft testID={testID}>
        ±0
      </Schrift>
    );
  }
  const zahl = betrag > 0 ? `+${formatiereZahl(betrag)}` : formatiereZahl(betrag);
  const text = verdoppelt ? t('joker.doppelt', { betrag: zahl }) : zahl;
  return (
    <Schrift
      art="textFett"
      farbe={betrag > 0 ? farben.richtig : farben.falsch}
      accessibilityLabel={t('partie.deltaBeschriftung', { betrag: text })}
      testID={testID}
    >
      {text}
    </Schrift>
  );
}

/** Weiter-Knopf am Ende einer Anzeige. */
export function WeiterKnopf({ onPress, titel }: { onPress: () => void; titel?: string }) {
  const { t } = useTranslation();
  return (
    <View style={styles.weiter}>
      <Knopf titel={titel ?? t('partie.weiter')} onPress={onPress} testID="partie-weiter" />
    </View>
  );
}

/** Die Frage groß, mit kleiner Zeile darüber („Frage 1 von 2“). */
export function FrageKopf({
  oben,
  frage,
  unten,
  kompakt = false,
}: {
  oben?: string;
  frage: string;
  unten?: string;
  /** Kleinere Frage, damit darunter noch die Wette auf den Bildschirm passt. */
  kompakt?: boolean;
}) {
  // Auf kleinen Handys immer die kleinere Frage ohne Nebenzeilen, damit nichts scrollt.
  const kurz = useKurzerBildschirm();
  return (
    <View style={styles.frage}>
      {oben && !kurz ? (
        <Schrift art="etikett" gedaempft>
          {oben}
        </Schrift>
      ) : null}
      <Schrift art={kompakt || kurz ? 'ueberschrift' : 'prinzip'} accessibilityRole="header">
        {frage}
      </Schrift>
      {unten && !kurz ? <Schrift gedaempft>{unten}</Schrift> : null}
    </View>
  );
}

type WahlProps = {
  spieler: readonly Spieler[];
  gewaehlt: SpielerId | null;
  onWahl: (id: SpielerId) => void;
  beschriftung: string;
  /** Spieler, die man nicht wählen kann. */
  gesperrt?: ReadonlySet<SpielerId>;
  /** Text unter dem Namen, z. B. die Schätzung. */
  zusatz?: (s: Spieler) => string | undefined;
  /** So viele Zeilen darf der Text unter dem Namen haben (Standard 1). */
  zusatzZeilen?: number;
  /** Kacheln passen sich der Spielerzahl an (1, 2 oder 3 Spalten): passt auch mit 12 Spielern. */
  raster?: boolean;
  testID?: string;
};

/**
 * Wie viele Spalten die Spieler-Kacheln bekommen: wenige Spieler groß untereinander, viele
 * kleiner nebeneinander, damit nie gescrollt werden muss (DECISIONS.md).
 */
export function spaltenFuer(anzahl: number, kurz: boolean): 1 | 2 | 3 | 4 {
  if (anzahl <= 3) return 1;
  if (anzahl <= 8) return 2;
  if (anzahl <= 9 || !kurz) return 3;
  return 4;
}

const SPALTEN_BREITE = { 1: '100%', 2: '50%', 3: '33.333%', 4: '25%' } as const;
const SPALTEN_AVATAR = { 1: 40, 2: 32, 3: 28, 4: 22 } as const;

/** Einen Spieler wählen, als Kacheln mit Avatar (Abstimmen, Wetten). */
export function SpielerWahl({
  spieler,
  gewaehlt,
  onWahl,
  beschriftung,
  gesperrt,
  zusatz,
  zusatzZeilen = 1,
  raster = false,
  testID,
}: WahlProps) {
  const { farben } = useTheme();
  const kurz = useKurzerBildschirm();
  const spalten = raster ? spaltenFuer(spieler.length, kurz) : 1;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={beschriftung}
      style={raster ? styles.raster : styles.wahl}
      testID={testID}
    >
      {spieler.map((s) => {
        const aktiv = s.id === gewaehlt;
        const aus = gesperrt?.has(s.id) ?? false;
        const unter = zusatz?.(s);
        const kachel = (
          <Pressable
            key={s.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: aktiv, disabled: aus }}
            accessibilityLabel={unter ? `${s.name}, ${unter}` : s.name}
            disabled={aus}
            onPress={() => onWahl(s.id)}
            testID={testID ? `${testID}-${s.id}` : undefined}
            style={[
              styles.kachel,
              raster && spalten > 1 && styles.klein,
              spalten === 4 && styles.winzig,
              {
                borderColor: aktiv ? farben.text : farben.linien,
                backgroundColor: farben.flaeche,
              },
              aktiv && styles.kachelAktiv,
              aus && styles.aus,
            ]}
          >
            <Avatar wahl={s.avatar} groesse={SPALTEN_AVATAR[spalten]} />
            <View style={styles.flex}>
              <Schrift art="textFett" numberOfLines={1}>
                {s.name}
              </Schrift>
              {unter ? (
                <Schrift art="klein" gedaempft numberOfLines={zusatzZeilen}>
                  {unter}
                </Schrift>
              ) : null}
            </View>
          </Pressable>
        );
        // Im Raster steckt jede Kachel in einer Zelle mit fester Breite: So bleibt die
        // Spaltenzahl gleich, egal wie breit der Bildschirm ist.
        return raster ? (
          <View key={s.id} style={[styles.zelle, { width: SPALTEN_BREITE[spalten] }]}>
            {kachel}
          </View>
        ) : (
          kachel
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  reihum: { gap: abstand.m },
  reihumKurz: { gap: abstand.s },
  dran: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  einsatzKopf: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: abstand.s },
  flex: { flex: 1 },
  spannung: { flexGrow: 1, minHeight: 240, alignItems: 'center', justifyContent: 'center' },
  weiter: { marginTop: abstand.s },
  frage: { gap: abstand.s },
  wahl: { gap: abstand.s },
  kachel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    paddingHorizontal: abstand.m,
    borderWidth: 1,
    borderRadius: radius.klein,
  },
  kachelAktiv: { borderWidth: 3 },
  raster: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -abstand.xs },
  zelle: { padding: abstand.xs },
  klein: { minHeight: TIPPFLAECHE_MIN, gap: abstand.s, paddingHorizontal: abstand.s },
  winzig: { gap: abstand.xs, paddingHorizontal: abstand.xs },
  aus: { opacity: 0.4 },
});
