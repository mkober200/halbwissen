import { type ComponentRef, type Ref, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { Award } from '@/engine/awards';
import type { Spieler } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { CHIP_FARBEN, ChipSeite } from '@/ui/ChipSeite';
import { HalbChip } from '@/ui/HalbChip';
import { Schrift } from '@/ui/Schrift';
import { SpielChip } from '@/ui/SpielChip';
import { AWARD_SYMBOL, SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, radius } from '@/ui/tokens';
import { formatiereZahl } from '@/ui/zahlen';

export type BildPlatz = { spieler: Spieler; platz: number };

/** Höhe der Chipstapel im Bild; kleiner als im Podium, damit alles auf ein Bild passt. */
const STAPEL: Record<1 | 2 | 3, number> = { 1: 108, 2: 80, 3: 60 };
const SCHEIBE = 10;
/** Ab so vielen weiteren Plätzen stehen sie in zwei Spalten. */
const ZWEI_SPALTEN_AB = 4;

/** Datum für die Kopfzeile, z. B. „23. Dezember 2026“. */
export function bildDatum(datum: Date): string {
  return datum.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * Ergebnis-Bild zum Teilen (DECISIONS.md „Ergebnis-Bild zum Teilen“): Podium mit Chips, die
 * übrigen Plätze und die Ehrungen des Abends auf einer Fläche, ohne Animation, damit es sich
 * als Bild aufnehmen lässt. Die Fläche hat keine runden Ecken, sonst wären die Ecken im Bild
 * durchsichtig.
 */
export type BildRef = ComponentRef<typeof View>;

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
  const { farben } = useTheme();
  const podium = plaetze.slice(0, 3);
  const rest = plaetze.slice(3);
  const sieger = plaetze[0]?.spieler;
  const zweiSpalten = rest.length >= ZWEI_SPALTEN_AB;
  // Sichtbare Reihenfolge wie im Podium: 2 – 1 – 3.
  const spalten = [1, 0, 2].filter((i) => i < podium.length);

  return (
    <View
      ref={ref}
      collapsable={false}
      style={[styles.bild, { backgroundColor: farben.hintergrund }]}
      testID="ergebnis-bild"
    >
      <View style={styles.kopf}>
        <HalbChip groesse={44} />
        <View style={styles.flex}>
          <Schrift art="titel" style={styles.marke}>
            HALBWISSEN
          </Schrift>
          <Schrift art="klein" gedaempft>
            {t('ergebnisBild.datum', { datum: bildDatum(datum) })}
          </Schrift>
        </View>
      </View>

      <View style={[styles.tisch, { backgroundColor: farben.flaeche, borderColor: farben.linien }]}>
        <View style={styles.reihe}>
          {spalten.map((i) => {
            const eintrag = podium[i];
            return eintrag ? <Saeule key={eintrag.spieler.id} eintrag={eintrag} /> : null;
          })}
        </View>
      </View>

      {sieger ? (
        <Schrift art="ueberschrift" mittig testID="ergebnis-sieger">
          {t('partie.gewinnt', { name: sieger.name })}
        </Schrift>
      ) : null}

      {rest.length > 0 ? (
        <View style={[styles.rest, zweiSpalten && styles.restZwei]}>
          {rest.map((p) => (
            <View
              key={p.spieler.id}
              style={[styles.restZeile, zweiSpalten && styles.restZeileZwei]}
              testID={`ergebnis-rang-${p.spieler.id}`}
            >
              <Schrift art="textFett" gedaempft style={styles.platz}>
                {p.platz}.
              </Schrift>
              <Schrift art="text" numberOfLines={1} style={styles.flex}>
                {p.spieler.name}
              </Schrift>
              <SpielChip groesse={16} />
              <Schrift art="textFett">{formatiereZahl(p.spieler.chips)}</Schrift>
            </View>
          ))}
        </View>
      ) : null}

      {awards.length > 0 ? (
        <View style={styles.ehrungen}>
          <Schrift art="etikett" gedaempft mittig>
            {t('ehrungen.titel')}
          </Schrift>
          {awards.map((a) => {
            const s = spieler.find((x) => x.id === a.spieler);
            const Symbol = AWARD_SYMBOL[a.typ];
            return (
              <View
                key={a.typ}
                style={[
                  styles.ehrung,
                  { backgroundColor: farben.flaeche, borderColor: farben.linien },
                ]}
                testID={`ergebnis-ehrung-${a.typ}`}
              >
                <Symbol size={22} weight={SYMBOL_GEWICHT} color={farben.akzent} />
                <Schrift art="textFett" numberOfLines={1} style={styles.flex}>
                  {t(`ehrungen.${a.typ}.name`)}
                </Schrift>
                <Avatar wahl={s?.avatar ?? null} groesse={26} />
                <Schrift art="text" numberOfLines={1} style={styles.ehrungName}>
                  {s?.name ?? '?'}
                </Schrift>
              </View>
            );
          })}
        </View>
      ) : null}

      <Schrift art="klein" gedaempft mittig>
        {t('ergebnisBild.fuss')}
      </Schrift>
    </View>
  );
}

/** Eine Säule des Podiums: Krone (nur Platz 1), Figur, Name, Chipstapel mit Schild. */
function Saeule({ eintrag }: { eintrag: BildPlatz }) {
  const { farben } = useTheme();
  const [breite, setBreite] = useState(0);
  const { spieler, platz } = eintrag;
  const hoehe = STAPEL[Math.min(Math.max(platz, 1), 3) as 1 | 2 | 3];
  const anzahl = Math.floor(hoehe / SCHEIBE);
  const Krone = symbol.krone;
  return (
    <View style={styles.spalte} testID={`ergebnis-podium-${spieler.id}`}>
      {platz === 1 ? (
        <Krone size={24} color={farben.chips} weight={SYMBOL_GEWICHT} />
      ) : (
        <View style={styles.kronenPlatz} />
      )}
      <Avatar wahl={spieler.avatar} groesse={platz === 1 ? 56 : 46} />
      <Schrift art="textFett" numberOfLines={1} mittig style={styles.saeulenName}>
        {spieler.name}
      </Schrift>
      <View style={[styles.schild, { backgroundColor: farben.flaeche, borderColor: farben.text }]}>
        <Schrift art="ueberschrift" mittig>
          {platz}
        </Schrift>
        <View style={styles.chips}>
          <SpielChip groesse={16} />
          <Schrift art="textFett">{formatiereZahl(spieler.chips)}</Schrift>
        </View>
      </View>
      <View style={[styles.stapel, { height: hoehe }]}>
        <View
          style={styles.scheiben}
          onLayout={(e) => setBreite(e.nativeEvent.layout.width)}
          accessible={false}
        >
          {Array.from({ length: anzahl }, (_, i) => (
            <View key={i} style={styles.scheibe}>
              <ChipSeite
                breite={breite}
                hoehe={SCHEIBE}
                farbe={CHIP_FARBEN[i % CHIP_FARBEN.length]!}
                versatz={i}
              />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bild: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    padding: abstand.m,
    gap: abstand.m,
  },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  marke: { fontSize: 26, lineHeight: 30 },
  flex: { flex: 1 },
  tisch: {
    borderWidth: 1,
    borderRadius: radius.karte,
    paddingHorizontal: abstand.s,
    paddingTop: abstand.s,
    overflow: 'hidden',
  },
  reihe: { flexDirection: 'row', alignItems: 'flex-end', gap: abstand.s },
  spalte: { flex: 1, alignItems: 'center', gap: abstand.xs },
  kronenPlatz: { height: 24 },
  saeulenName: { alignSelf: 'stretch' },
  stapel: { alignSelf: 'stretch', justifyContent: 'flex-start' },
  scheiben: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'column-reverse',
  },
  scheibe: { height: SCHEIBE },
  schild: {
    alignSelf: 'stretch',
    marginHorizontal: abstand.xs,
    alignItems: 'center',
    paddingVertical: 2,
    borderWidth: 2,
    borderRadius: radius.klein,
  },
  chips: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rest: { gap: 2 },
  restZwei: { flexDirection: 'row', flexWrap: 'wrap', columnGap: abstand.m },
  restZeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.xs },
  restZeileZwei: { width: '47%' },
  platz: { minWidth: 26 },
  ehrungen: { gap: abstand.xs },
  ehrung: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    paddingVertical: 6,
    paddingHorizontal: abstand.s,
    borderWidth: 1,
    borderRadius: radius.klein,
  },
  ehrungName: { maxWidth: '38%' },
});
