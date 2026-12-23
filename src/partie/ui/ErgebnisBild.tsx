import { type ComponentRef, type Ref, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { Award } from '@/engine/awards';
import type { Spieler } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { CHIP_FARBEN, ChipSeite } from '@/ui/ChipSeite';
import { HalbChip } from '@/ui/HalbChip';
import { Schrift, SchriftFarbeProvider } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { abstand, goldFlaeche, spieltisch } from '@/ui/tokens';
import { formatiereZahl } from '@/ui/zahlen';
import { EhrungsKarte, kartenNeigung } from './EhrungsKarte';

export type BildPlatz = { spieler: Spieler; platz: number };
export type BildRef = ComponentRef<typeof View>;

/** Höhe einer Chip-Scheibe in den Türmen. */
const SCHEIBE = 10;
/** So hoch wird der Turm mit den meisten Chips (in zwei Reihen niedriger). */
const TURM_MAX = 150;
const TURM_MAX_ZWEI_REIHEN = 80;
/** Ab so vielen Spielern stehen die Türme in zwei Reihen, damit Namen und Chips lesbar bleiben. */
const ZWEI_REIHEN_AB = 8;
/** Breite der Türme: der Sieger etwas breiter, bei vielen Spielern schmaler. */
const TURM_BREITE = 30;
const SIEGER_BREITE = 38;
/** Innenbreite des Filzes, bis sie gemessen ist (Bild 360 pt breit). */
const TISCH_BREITE = 312;
/** Breite einer Ehrungs-Karte, schmaler wenn das Bild schmaler ist. */
const KARTE_BREITE = 60;
const TURM_ABSTAND = 6;

/** Datum für die Kopfzeile, z. B. „23. Dezember 2026“. */
export function bildDatum(datum: Date): string {
  return datum.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * Wie viele Chip-Scheiben ein Turm hat: so hoch wie die Chips im Verhältnis zum Sieger, aber
 * mindestens eine Scheibe, damit niemand ohne Turm dasteht.
 */
export function turmScheiben(chips: number, meiste: number, hoechstens = TURM_MAX): number {
  if (meiste <= 0) return 1;
  return Math.max(1, Math.round((Math.max(chips, 0) / meiste) * (hoechstens / SCHEIBE)));
}

/** Teilt die Plätze in Reihen: bis 7 Spieler eine, sonst zwei (vorn die Besseren). */
export function turmReihen<T>(plaetze: readonly T[]): T[][] {
  if (plaetze.length < ZWEI_REIHEN_AB) return [[...plaetze]];
  const haelfte = Math.ceil(plaetze.length / 2);
  return [plaetze.slice(0, haelfte), plaetze.slice(haelfte)];
}

/**
 * Ergebnis-Bild zum Teilen als Spieltisch (DECISIONS.md „Ergebnis-Bild als Spieltisch, Ehrungen
 * als Spielkarten“): grüner Filz mit Holzrand, jeder Spieler hat einen Chipturm so hoch wie
 * seine Chips, die Ehrungen liegen als Spielkarten-Fächer darunter. Ohne Animation, damit es
 * sich als Bild aufnehmen lässt. Sieht in hell und dunkel gleich aus. Die äußere Fläche ist
 * eckig, sonst wären die Ecken im Bild durchsichtig.
 */
export function ErgebnisBild({
  plaetze,
  awards,
  spieler,
  datum,
  ref,
}: {
  plaetze: readonly BildPlatz[];
  awards: readonly Award[];
  spieler: readonly Spieler[];
  datum: Date;
  ref?: Ref<BildRef>;
}) {
  const { t } = useTranslation();
  // Auf schmalen Handys ist das Bild schmaler als 360 pt; Türme und Karten richten sich danach.
  const [tisch, setTisch] = useState(TISCH_BREITE);
  const sieger = plaetze[0]?.spieler;
  const meiste = Math.max(0, ...plaetze.map((p) => p.spieler.chips));
  const reihen = turmReihen(plaetze);
  const zweiReihen = reihen.length > 1;
  const hoechstens = zweiReihen ? TURM_MAX_ZWEI_REIHEN : TURM_MAX;
  const anzahl = Math.max(reihen[0]?.length ?? 1, 1);
  // Bei vielen Spielern werden die Türme schmaler, damit alle nebeneinander passen.
  const platzJeTurm = (tisch - TURM_ABSTAND * (anzahl - 1)) / anzahl;
  const breite = Math.min(TURM_BREITE, Math.floor(platzJeTurm));
  const Krone = symbol.krone;

  return (
    <View ref={ref} collapsable={false} style={styles.bild} testID="ergebnis-bild">
      <View style={styles.filz}>
        <View
          style={styles.messlatte}
          onLayout={(e) => setTisch(e.nativeEvent.layout.width)}
          accessible={false}
        />
        <SchriftFarbeProvider value={spieltisch.schrift}>
          <View style={styles.kopf}>
            <HalbChip groesse={40} />
            <View style={styles.flex}>
              <Schrift art="titel" style={styles.marke}>
                HALBWISSEN
              </Schrift>
              <Schrift art="klein">{t('ergebnisBild.datum', { datum: bildDatum(datum) })}</Schrift>
            </View>
          </View>
          {sieger ? (
            <Schrift art="titel" mittig style={styles.sieger} testID="ergebnis-sieger">
              {t('partie.gewinnt', { name: sieger.name })}
            </Schrift>
          ) : null}
          {reihen.map((reihe, r) => (
            <View key={r} style={styles.tuerme}>
              {reihe.map((p) => {
                const erster = p.platz === 1;
                const letzter = p.platz === plaetze[plaetze.length - 1]?.platz && p.platz > 1;
                const turmBreite = erster ? Math.min(SIEGER_BREITE, breite + 8) : breite;
                return (
                  <View
                    key={p.spieler.id}
                    style={[styles.turm, { width: Math.max(turmBreite, platzJeTurm) }]}
                    testID={`ergebnis-rang-${p.spieler.id}`}
                  >
                    {erster ? (
                      <Krone size={22} color={goldFlaeche.basis} weight={SYMBOL_GEWICHT} />
                    ) : null}
                    <Avatar
                      wahl={p.spieler.avatar}
                      groesse={erster ? (zweiReihen ? 34 : 40) : zweiReihen ? 26 : 30}
                      stimmung={erster ? 'froh' : letzter ? 'traurig' : 'normal'}
                    />
                    <Schrift art="textFett" numberOfLines={1} style={styles.chips}>
                      {formatiereZahl(p.spieler.chips)}
                    </Schrift>
                    <Stapel
                      scheiben={turmScheiben(p.spieler.chips, meiste, hoechstens)}
                      breite={turmBreite}
                    />
                    <Schrift art="klein" numberOfLines={1} style={styles.name}>
                      {p.spieler.name}
                    </Schrift>
                  </View>
                );
              })}
            </View>
          ))}
        </SchriftFarbeProvider>
        {awards.length > 0 ? (
          <View style={styles.karten}>
            {awards.map((a, i) => (
              <EhrungsKarte
                key={a.typ}
                award={a}
                spieler={spieler.find((s) => s.id === a.spieler)}
                klein
                style={{
                  width: Math.min(
                    KARTE_BREITE,
                    Math.floor((tisch - abstand.xs * (awards.length - 1)) / awards.length),
                  ),
                  transform: [{ rotate: `${kartenNeigung(i, awards.length, 5)}deg` }],
                }}
                testID={`ergebnis-ehrung-${a.typ}`}
              />
            ))}
          </View>
        ) : null}
        <Schrift art="klein" mittig farbe={spieltisch.schrift} style={styles.fuss}>
          {t('ergebnisBild.fuss')}
        </Schrift>
      </View>
    </View>
  );
}

/** Ein Chipturm von der Seite, unten beginnend, rot, schwarz und gold im Wechsel. */
function Stapel({ scheiben, breite }: { scheiben: number; breite: number }) {
  const [gemessen, setGemessen] = useState(breite);
  return (
    <View
      style={[styles.stapel, { width: breite }]}
      onLayout={(e) => setGemessen(e.nativeEvent.layout.width)}
      accessible={false}
    >
      {Array.from({ length: scheiben }, (_, i) => (
        <View key={i} style={styles.scheibe}>
          <ChipSeite
            breite={gemessen}
            hoehe={SCHEIBE}
            farbe={CHIP_FARBEN[i % CHIP_FARBEN.length]!}
            versatz={i}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bild: {
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
    backgroundColor: spieltisch.holz,
    padding: 10,
  },
  filz: {
    backgroundColor: spieltisch.filz,
    borderRadius: 18,
    padding: 14,
    gap: abstand.xs,
  },
  messlatte: { alignSelf: 'stretch', height: 0 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  marke: { fontSize: 26, lineHeight: 30 },
  sieger: { fontSize: 30, lineHeight: 36, marginTop: abstand.s },
  tuerme: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: TURM_ABSTAND,
    marginTop: abstand.s,
    paddingBottom: abstand.xs,
    borderBottomWidth: 2,
    borderBottomColor: spieltisch.linie,
  },
  turm: { alignItems: 'center', gap: 2 },
  chips: { fontSize: 11, lineHeight: 14 },
  name: { fontSize: 11, lineHeight: 14 },
  stapel: { flexDirection: 'column-reverse' },
  scheibe: { height: SCHEIBE },
  karten: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: abstand.xs,
    marginVertical: abstand.m,
  },
  fuss: { opacity: 0.85 },
});
