import type { Icon } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { Saeule } from '../engine/saeulen';
import { Fortschritt } from './Banner';
import { Knopf } from './Knopf';
import { SaeulenMuster } from './SaeulenMuster';
import { Schrift } from './Schrift';
import { SpielChip } from './SpielChip';
import { saeulenSymbol, SYMBOL_GEWICHT, symbol } from './symbole';
import { useTheme } from './theme';
import { abstand, bewegung, radius, schatten } from './tokens';
import { useFarbsehschwaeche } from './zugang';

export type SpielkartenText = {
  name: string;
  prinzip: string;
  schritte: readonly [string, string, string];
  chips: string;
};

type Props = SpielkartenText & {
  /** Ohne Säule (Finale): Signalrot und Krone. */
  saeule?: Saeule;
  /** Eigenes Symbol des Spiels, z. B. eine Stoppuhr; ohne Angabe das Säulen-Symbol. */
  spielSymbol?: Icon;
  /** Kleine Illustration oder Animation je Schritt (SPEC 10.1). Ohne Angabe: Schrittnummer. */
  illustrationen?: readonly [ReactNode, ReactNode, ReactNode];
  onLos: () => void;
  /** Zwischen Karte und „Los geht’s“, z. B. die Joker (SPEC 8). */
  vorDemKnopf?: ReactNode;
  testID?: string;
};

/**
 * Die Anleitung vor jeder Runde (SPEC 10.1): Name mit Säulen-Symbol, Prinzip groß,
 * drei Schritte, „So gibt’s Chips“ und der Knopf „Los geht’s“ unten im Daumenbereich.
 */
export function Spielkarte({
  saeule,
  spielSymbol,
  name,
  prinzip,
  schritte,
  chips,
  illustrationen,
  onLos,
  vorDemKnopf,
  testID,
}: Props) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const muster = useFarbsehschwaeche();
  const Symbol = spielSymbol ?? (saeule ? saeulenSymbol[saeule] : symbol.krone);
  const farbe = saeule ? farben.saeule[saeule] : farben.akzent;
  // Unter Max-Größe rückt alles enger zusammen, damit die Karte ohne Scrollen passt.
  const eng = useWindowDimensions().height < 900;

  return (
    <View style={styles.ganz} testID={testID}>
      <ScrollView contentContainerStyle={styles.blatt}>
        <View
          style={[
            styles.karte,
            schatten.karte,
            { backgroundColor: farben.flaeche, borderColor: farben.linien },
          ]}
        >
          <View style={[styles.rahmen, eng && styles.eng, { borderColor: farbe }]}>
            <View style={styles.kopf} accessible accessibilityRole="header">
              <Symbol size={eng ? 28 : 36} color={farbe} weight={SYMBOL_GEWICHT} />
              <Schrift art={eng ? 'ueberschrift' : 'titel'} style={styles.name}>
                {name}
              </Schrift>
            </View>
            {spielSymbol && saeule ? <SaeulenZeile saeule={saeule} /> : null}
            {muster && saeule ? <SaeulenMuster saeule={saeule} farbe={farbe} hoehe={10} /> : null}

            <Schrift art={eng ? 'ueberschrift' : 'prinzip'}>{prinzip}</Schrift>

            <View style={[styles.schritte, eng && styles.schritteEng]}>
              {schritte.map((schritt, i) => (
                <View key={i} style={styles.schritt}>
                  <View
                    style={[styles.marke, eng && styles.markeEng, { borderColor: farbe }]}
                    accessible
                    accessibilityLabel={t('spielkarte.schritt', { nummer: i + 1 })}
                  >
                    {illustrationen?.[i] ?? <Schrift art="knopf">{i + 1}</Schrift>}
                  </View>
                  <Schrift style={styles.schrittText}>{schritt}</Schrift>
                </View>
              ))}
            </View>

            <View style={[styles.chips, eng && styles.chipsEng, { borderTopColor: farben.linien }]}>
              <SpielChip groesse={eng ? 28 : 32} />
              <View style={styles.chipsText}>
                <Schrift art="etikett" gedaempft>
                  {t('spielkarte.soGibtsChips')}
                </Schrift>
                <Schrift art="textFett">{chips}</Schrift>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
      {vorDemKnopf}
      <Knopf titel={t('spielkarte.los')} onPress={onLos} testID="spielkarte-los" />
    </View>
  );
}

/** Kleine Zeile mit Säulen-Symbol und Säulenname, wenn oben das Spiel-Symbol steht (SPEC 16.2). */
function SaeulenZeile({ saeule }: { saeule: Saeule }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const SaeulenSymbol = saeulenSymbol[saeule];
  return (
    <View style={styles.saeule}>
      <SaeulenSymbol size={18} color={farben.saeule[saeule]} weight={SYMBOL_GEWICHT} />
      <Schrift art="etikett" gedaempft>
        {t('start.saeuleLabel', { name: t(`saeule.${saeule}`) })}
      </Schrift>
    </View>
  );
}

type BannerProps = {
  /** Ohne Säule (Finale) in der Akzentfarbe mit Krone, wie auf der Spielkarte. */
  saeule?: Saeule;
  spielSymbol?: Icon;
  name: string;
  prinzip: string;
  onFertig: () => void;
  /** Angehalten: kein Balken, die Runde startet nicht von selbst. */
  angehalten?: boolean;
  testID?: string;
};

/**
 * Bekanntes Spiel (SPEC 10.2): nur Name und Prinzip, 4 Sekunden mit Fortschrittsbalken,
 * danach startet die Runde von selbst.
 */
export function SpielBanner({
  saeule,
  spielSymbol,
  name,
  prinzip,
  onFertig,
  angehalten = false,
  testID,
}: BannerProps) {
  const { farben } = useTheme();
  const Symbol = spielSymbol ?? (saeule ? saeulenSymbol[saeule] : symbol.krone);
  const farbe = saeule ? farben.saeule[saeule] : farben.akzent;

  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      testID={testID}
      style={[
        styles.banner,
        schatten.karte,
        { backgroundColor: farben.flaeche, borderColor: farben.linien, borderLeftColor: farbe },
      ]}
    >
      <View style={styles.kopf}>
        <Symbol size={28} color={farbe} weight={SYMBOL_GEWICHT} />
        <Schrift art="ueberschrift" style={styles.name}>
          {name}
        </Schrift>
      </View>
      <Schrift>{prinzip}</Schrift>
      {angehalten ? null : (
        <Fortschritt dauerMs={bewegung.bannerBekannt} onFertig={onFertig} farbe={farbe} />
      )}
    </View>
  );
}

const MARKE = 44;
const MARKE_ENG = 36;

const styles = StyleSheet.create({
  ganz: {
    flex: 1,
    gap: abstand.m,
  },
  blatt: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: abstand.s,
  },
  karte: {
    borderWidth: 1,
    borderRadius: radius.karte,
    padding: abstand.s,
  },
  rahmen: {
    borderWidth: 2.5,
    borderRadius: radius.karte - 6,
    padding: abstand.m,
    gap: abstand.m,
  },
  eng: {
    padding: abstand.s,
    gap: abstand.s,
  },
  schritteEng: {
    gap: abstand.xs,
  },
  markeEng: {
    width: MARKE_ENG,
    height: MARKE_ENG,
    borderRadius: MARKE_ENG / 2,
  },
  chipsEng: {
    paddingTop: abstand.s,
  },
  kopf: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
  },
  name: {
    flex: 1,
  },
  saeule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.xs,
    marginTop: -abstand.s,
  },
  schritte: {
    gap: abstand.m,
  },
  schritt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
  },
  marke: {
    width: MARKE,
    height: MARKE,
    borderRadius: MARKE / 2,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  schrittText: {
    flex: 1,
  },
  chips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    borderTopWidth: 1,
    paddingTop: abstand.m,
  },
  chipsText: {
    flex: 1,
  },
  banner: {
    borderWidth: 1,
    borderLeftWidth: 6,
    borderRadius: radius.klein,
    padding: abstand.m,
    gap: abstand.s,
  },
});
