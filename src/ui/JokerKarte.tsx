import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import type { JokerTyp } from '../engine/joker';
import { KARTEN_VERHAELTNIS } from './SaeulenKarte';
import { jokerSymbol, SYMBOL_GEWICHT } from './symbole';
import { useTheme } from './theme';
import { abstand, radius, schatten, schriftfamilie, schriftgroesse } from './tokens';

/**
 * Vorderseite einer Joker-Karte (SPEC 8), gestaltet wie die Säulenkarten: Papier, gedruckter
 * Rahmen in Signalrot, Symbol in der Ecke oben links und gedreht unten rechts wie bei echten
 * Spielkarten, in der Mitte groß das Symbol und der Name.
 */
export function JokerKarte({ typ, breite }: { typ: JokerTyp; breite: number }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const Symbol = jokerSymbol[typ];
  const farbe = farben.akzent;
  const eck = Math.round(breite * 0.15);
  const name = t(`joker.typ.${typ}.name`);

  return (
    <View
      accessible
      accessibilityLabel={name}
      testID={`joker-karte-${typ}`}
      style={[
        styles.karte,
        schatten.karte,
        {
          width: breite,
          height: breite * KARTEN_VERHAELTNIS,
          backgroundColor: farben.flaeche,
          borderColor: farben.linien,
        },
      ]}
    >
      <View style={[styles.rahmen, { borderColor: farbe }]} />
      <View style={styles.eckeOben}>
        <Symbol size={eck} color={farbe} weight={SYMBOL_GEWICHT} />
      </View>
      <View style={styles.eckeUnten}>
        <Symbol size={eck} color={farbe} weight={SYMBOL_GEWICHT} />
      </View>
      <View style={styles.mitte}>
        <Text style={[styles.etikett, { color: farben.text }]}>{t('joker.karte')}</Text>
        <Symbol size={Math.round(breite * 0.4)} color={farben.text} weight={SYMBOL_GEWICHT} />
        <Text
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={[styles.name, { color: farben.text, fontSize: nameGroesse(breite, name) }]}
        >
          {name}
        </Text>
      </View>
    </View>
  );
}

const RAHMEN_ABSTAND = 6;
const NAME_RAND = RAHMEN_ABSTAND + abstand.s;
/** Mittlere Zeichenbreite der Titelschrift, im Verhältnis zur Schriftgröße. */
const ZEICHEN_BREITE = 0.66;
/** Längstes Wort der kurzen Joker-Namen („Doppelter“). */
const NAME_ZEICHEN = 9;

/**
 * Schriftgröße des Namens: so, dass das längste Wort auch auf einer schmalen Karte in eine Zeile
 * passt und nie ein Buchstabe allein in die nächste rutscht. Mit `name` zählt sein längstes Wort
 * („Taschendieb“ hat 11 Buchstaben und brach bei 360 pt zu „Taschendie/b“ um, Lobby-Test 25.12.).
 */
export function nameGroesse(breite: number, name?: string): number {
  const laengstes = Math.max(NAME_ZEICHEN, ...(name ?? '').split(/\s+/).map((w) => w.length));
  return Math.min(
    schriftgroesse.minimum + 2,
    Math.floor((breite - 2 * NAME_RAND) / (laengstes * ZEICHEN_BREITE)),
  );
}

const styles = StyleSheet.create({
  karte: {
    borderWidth: 1,
    borderRadius: radius.karte - 4,
  },
  rahmen: {
    position: 'absolute',
    top: RAHMEN_ABSTAND,
    left: RAHMEN_ABSTAND,
    right: RAHMEN_ABSTAND,
    bottom: RAHMEN_ABSTAND,
    borderWidth: 2,
    borderRadius: radius.klein,
  },
  eckeOben: {
    position: 'absolute',
    top: RAHMEN_ABSTAND + abstand.xs,
    left: RAHMEN_ABSTAND + abstand.xs,
  },
  eckeUnten: {
    position: 'absolute',
    bottom: RAHMEN_ABSTAND + abstand.xs,
    right: RAHMEN_ABSTAND + abstand.xs,
    transform: [{ rotate: '180deg' }],
  },
  mitte: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.xs,
    paddingHorizontal: NAME_RAND,
  },
  etikett: {
    fontFamily: schriftfamilie.titel,
    fontSize: schriftgroesse.minimum,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  name: {
    fontFamily: schriftfamilie.titel,
    fontSize: schriftgroesse.minimum + 2,
    textAlign: 'center',
  },
});
