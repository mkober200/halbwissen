/** Bausteine, die alle Runden der Partie nutzen. */
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import type { BasisAktion } from '@/engine/minispiel';
import type { Spieler, SpielerId } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, bewegung, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';
import { Weitergabe } from '@/ui/Weitergabe';
import { formatiereZahl } from '@/ui/zahlen';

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
  children,
}: ReihumProps) {
  const { t } = useTranslation();
  const [aufgedeckt, setAufgedeckt] = useState(!geheim);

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
    <View style={styles.reihum} testID={`eingabe-${spieler.id}`}>
      <View style={styles.dran}>
        <Avatar wahl={spieler.avatar} groesse={48} />
        <Schrift art="ueberschrift" style={styles.flex} numberOfLines={2}>
          {t('partie.istDran', { name: spieler.name })}
        </Schrift>
        {timerMs !== null ? (
          <Timer
            key={timerSchluessel}
            dauerMs={timerMs}
            laeuft={!pausiert}
            onAbgelaufen={onZeitAbgelaufen}
            groesse={64}
            testID="eingabe-timer"
          />
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** Kurze Spannungspause vor jeder Auflösung (SPEC 4.4: Trommelwirbel, 1–2 Sekunden). */
export function Spannung({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [fertig, setFertig] = useState(false);
  useEffect(() => {
    const zeit = setTimeout(() => setFertig(true), bewegung.spannungspause);
    return () => clearTimeout(zeit);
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

/** Chip-Veränderung mit Vorzeichen, grün oder rot. Nie nur über die Farbe (SPEC 16.2). */
export function ChipDelta({ betrag, testID }: { betrag: number; testID?: string }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  if (betrag === 0) {
    return (
      <Schrift art="textFett" gedaempft testID={testID}>
        ±0
      </Schrift>
    );
  }
  const text = betrag > 0 ? `+${formatiereZahl(betrag)}` : formatiereZahl(betrag);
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
}: {
  oben?: string;
  frage: string;
  unten?: string;
}) {
  return (
    <View style={styles.frage}>
      {oben ? (
        <Schrift art="etikett" gedaempft>
          {oben}
        </Schrift>
      ) : null}
      <Schrift art="prinzip" accessibilityRole="header">
        {frage}
      </Schrift>
      {unten ? <Schrift gedaempft>{unten}</Schrift> : null}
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
  testID?: string;
};

/** Einen Spieler wählen, als große Kacheln mit Avatar (Abstimmen, Wetten). */
export function SpielerWahl({
  spieler,
  gewaehlt,
  onWahl,
  beschriftung,
  gesperrt,
  zusatz,
  testID,
}: WahlProps) {
  const { farben } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={beschriftung}
      style={styles.wahl}
      testID={testID}
    >
      {spieler.map((s) => {
        const aktiv = s.id === gewaehlt;
        const aus = gesperrt?.has(s.id) ?? false;
        const unter = zusatz?.(s);
        return (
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
              {
                borderColor: aktiv ? farben.text : farben.linien,
                backgroundColor: farben.flaeche,
              },
              aktiv && styles.kachelAktiv,
              aus && styles.aus,
            ]}
          >
            <Avatar wahl={s.avatar} groesse={40} />
            <View style={styles.flex}>
              <Schrift art="textFett" numberOfLines={1}>
                {s.name}
              </Schrift>
              {unter ? (
                <Schrift art="klein" gedaempft numberOfLines={1}>
                  {unter}
                </Schrift>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  reihum: { gap: abstand.l },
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
  aus: { opacity: 0.4 },
});
