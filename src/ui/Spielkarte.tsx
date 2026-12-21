import type { Icon } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { Saeule } from '../engine/saeulen';
import { Fortschritt } from './Banner';
import { Knopf } from './Knopf';
import { BandFuss } from './Kopfband';
import { SaeulenMuster } from './SaeulenMuster';
import { Schrift, SchriftFarbeProvider } from './Schrift';
import { SpielChip } from './SpielChip';
import { saeulenSymbol, SYMBOL_GEWICHT, symbol } from './symbole';
import { useTheme } from './theme';
import {
  abstand,
  akzentFlaeche,
  bewegung,
  type Flaechenfarbe,
  goldFlaeche,
  harteKante,
  kante,
  radius,
  saeulenFlaeche,
  schriftgroesse,
  textAufFlaeche,
  textAufGold,
} from './tokens';
import { useGetrennterName } from './trennung';
import { useFarbsehschwaeche } from './zugang';
import { useFenster } from './fenster';

/** Was neben dem Spielnamen von der Bildschirmbreite abgeht: Ränder, im Banner auch das Symbol. */
const NAME_RAND = 64;
const BANNER_RAND = 120;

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
  /** Eigene Beschriftung des Hauptknopfs, z. B. „Ich bin bereit“ in der Lobby. */
  losTitel?: string;
  /**
   * Lobby: Statt des Hauptknopfs steht hier, worauf dieses Handy wartet, z. B. „Warten auf Mia“
   * (DECISIONS.md „Lobby: Ich bin bereit vor jeder Runde“).
   */
  wartetText?: string;
  /** Unter dem Hauptknopf, z. B. „Trotzdem starten“ für den Host. */
  unterDemKnopf?: ReactNode;
  /** Zwischen Karte und „Los geht’s“, z. B. die Joker (SPEC 8). */
  vorDemKnopf?: ReactNode;
  /** Zwischen dem letzten Schritt und „So gibt’s Chips“, z. B. „Erklärung ansehen“. */
  vorDenChips?: ReactNode;
  /** Direkt unter dem Kopfband der Partie: Die Farbfläche setzt das Band fort. */
  anBand?: boolean;
  testID?: string;
};

/** Farbfläche eines Spiels: die Säule, im Finale Signalrot. */
function flaecheFuer(saeule: Saeule | undefined): Flaechenfarbe {
  return saeule ? saeulenFlaeche[saeule] : akzentFlaeche;
}

/**
 * Die Anleitung vor jeder Runde (SPEC 10.1, DECISIONS.md „Spielbildschirme im neuen Design“):
 * oben die Farbfläche der Säule mit Spiel-Symbol und Name, darunter das Prinzip groß, drei
 * nummerierte Schritte, „So gibt’s Chips“ in Chip-Gold und der Knopf „Los geht’s“ im Daumenbereich.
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
  losTitel,
  wartetText,
  vorDemKnopf,
  vorDenChips,
  unterDemKnopf,
  anBand = false,
  testID,
}: Props) {
  const { t } = useTranslation();
  const { modus } = useTheme();
  const muster = useFarbsehschwaeche();
  const Symbol = spielSymbol ?? (saeule ? saeulenSymbol[saeule] : symbol.krone);
  const flaeche = flaecheFuer(saeule);
  // Unter Max-Größe rückt alles enger zusammen, damit die Karte ohne Scrollen passt.
  const eng = useFenster().height < 900;
  const SaeulenSymbol = saeule ? saeulenSymbol[saeule] : null;
  const marke = eng ? MARKE_ENG : MARKE;
  // Ein langer Name wird mit Bindestrich getrennt, nie mitten im Wort umbrochen.
  const nameZeilen = useGetrennterName(name, eng ? 28 : schriftgroesse.titel, NAME_RAND);

  const kopf = (
    <View style={[styles.kopf, eng && styles.kopfEng]} accessible accessibilityRole="header">
      <View
        style={[
          styles.symbol,
          eng && styles.symbolEng,
          { backgroundColor: textAufFlaeche, borderColor: harteKante[modus] },
        ]}
      >
        <Symbol size={eng ? 30 : 40} color={flaeche.basis} weight={SYMBOL_GEWICHT} />
      </View>
      <Schrift art="titel" mittig farbe={textAufFlaeche} style={eng && styles.nameEng}>
        {nameZeilen}
      </Schrift>
      {spielSymbol && saeule && SaeulenSymbol ? (
        <View style={styles.saeule}>
          <SaeulenSymbol size={16} color={textAufFlaeche} weight="fill" />
          <Schrift art="etikett" farbe={textAufFlaeche}>
            {t('start.saeuleLabel', { name: t(`saeule.${saeule}`) })}
          </Schrift>
        </View>
      ) : null}
      {muster && saeule ? (
        <SaeulenMuster saeule={saeule} farbe={textAufFlaeche} hoehe={10} />
      ) : null}
    </View>
  );

  return (
    <View style={styles.ganz} testID={testID}>
      {anBand ? (
        <BandFuss farbe={flaeche} einzug={abstand.l}>
          {kopf}
        </BandFuss>
      ) : (
        <View style={[styles.frei, { backgroundColor: flaeche.basis, borderColor: flaeche.kante }]}>
          {kopf}
        </View>
      )}
      <ScrollView contentContainerStyle={[styles.blatt, eng && styles.blattEng]}>
        <Schrift art={eng ? 'ueberschrift' : 'prinzip'}>{prinzip}</Schrift>

        <View style={[styles.schritte, eng && styles.schritteEng]}>
          {schritte.map((schritt, i) => (
            <View key={i} style={styles.schritt}>
              <View
                style={[
                  styles.marke,
                  { width: marke, height: marke, borderRadius: marke / 2 },
                  { backgroundColor: flaeche.basis, borderColor: flaeche.kante },
                ]}
                accessible
                accessibilityLabel={t('spielkarte.schritt', { nummer: i + 1 })}
              >
                {illustrationen?.[i] ?? (
                  <Schrift art="knopf" farbe={textAufFlaeche}>
                    {i + 1}
                  </Schrift>
                )}
              </View>
              <Schrift style={styles.schrittText}>{schritt}</Schrift>
            </View>
          ))}
        </View>

        {vorDenChips}

        <SchriftFarbeProvider value={textAufGold}>
          <View
            style={[
              styles.chips,
              eng && styles.chipsEng,
              { backgroundColor: goldFlaeche.basis, borderColor: goldFlaeche.kante },
            ]}
          >
            <SpielChip groesse={eng ? 30 : 36} />
            <View style={styles.chipsText}>
              <Schrift art="etikett">{t('spielkarte.soGibtsChips')}</Schrift>
              <Schrift art="textFett">{chips}</Schrift>
            </View>
          </View>
        </SchriftFarbeProvider>
      </ScrollView>
      {vorDemKnopf}
      {wartetText !== undefined ? (
        <Knopf titel={wartetText} deaktiviert onPress={() => {}} testID="spielkarte-wartet" />
      ) : (
        <Knopf titel={losTitel ?? t('spielkarte.los')} onPress={onLos} testID="spielkarte-los" />
      )}
      {unterDemKnopf}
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
  const Symbol = spielSymbol ?? (saeule ? saeulenSymbol[saeule] : symbol.krone);
  const flaeche = flaecheFuer(saeule);
  const nameZeilen = useGetrennterName(name, schriftgroesse.titel, BANNER_RAND);

  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      testID={testID}
      style={[styles.banner, { backgroundColor: flaeche.basis, borderColor: flaeche.kante }]}
    >
      <SchriftFarbeProvider value={textAufFlaeche}>
        <View style={styles.bannerKopf}>
          <Symbol size={32} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
          <Schrift art="titel" style={styles.bannerName}>
            {nameZeilen}
          </Schrift>
        </View>
        <Schrift art="textFett">{prinzip}</Schrift>
        {angehalten ? null : (
          <Fortschritt
            dauerMs={bewegung.bannerBekannt}
            onFertig={onFertig}
            farbe={textAufFlaeche}
          />
        )}
      </SchriftFarbeProvider>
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
  /** Ohne Kopfband darüber (Bausteine, Einführung): die Farbfläche als eigene Karte. */
  frei: {
    borderRadius: radius.gross,
    borderBottomWidth: kante.knopf,
    paddingTop: abstand.m,
    paddingBottom: abstand.s,
  },
  kopf: {
    alignItems: 'center',
    gap: abstand.s,
    paddingBottom: abstand.xs,
  },
  kopfEng: { gap: abstand.xs },
  symbol: {
    width: 72,
    height: 72,
    borderRadius: 20,
    borderWidth: 2.5,
    borderBottomWidth: 2.5 + kante.kachel,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-4deg' }],
  },
  symbolEng: { width: 56, height: 56, borderRadius: 16 },
  nameEng: { fontSize: 28, lineHeight: 32 },
  saeule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.xs,
  },
  blatt: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: abstand.m,
    paddingVertical: abstand.xs,
  },
  blattEng: { gap: abstand.s + 2 },
  schritte: {
    gap: abstand.m,
  },
  schritteEng: {
    gap: abstand.s,
  },
  schritt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
  },
  marke: {
    borderBottomWidth: 3,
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
    padding: abstand.m,
    borderRadius: radius.kachel,
    borderBottomWidth: kante.kachel,
  },
  chipsEng: {
    padding: abstand.s + 2,
  },
  chipsText: {
    flex: 1,
  },
  banner: {
    borderRadius: radius.gross,
    borderBottomWidth: kante.knopf,
    padding: abstand.l,
    gap: abstand.m,
  },
  bannerKopf: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
  },
  bannerName: { flex: 1 },
});
