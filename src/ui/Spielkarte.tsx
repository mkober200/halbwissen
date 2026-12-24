import type { Icon } from 'phosphor-react-native';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { ScrollView, type ScrollViewInstance, StyleSheet, View } from 'react-native';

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
import { useFarbsehschwaeche, useSchriftFaktor } from './zugang';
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
  /** Zwischen Karte und „Los geht’s“, z. B. die Joker-Ansagen (SPEC 8). */
  vorDemKnopf?: ReactNode;
  /**
   * Ein Knopf direkt über „Los geht’s“ (z. B. „Joker einsetzen“). Auf der knappsten Stufe steht er
   * daneben; dann nur er, alles andere bleibt in `vorDemKnopf` darüber, sonst bliebe für
   * „Los geht’s“ kein Platz.
   */
  knopfNebenLos?: ReactNode;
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
  knopfNebenLos,
  vorDenChips,
  unterDemKnopf,
  anBand = false,
  testID,
}: Props) {
  const { t } = useTranslation();
  const { modus } = useTheme();
  const muster = useFarbsehschwaeche();
  const faktor = useSchriftFaktor();
  const Symbol = spielSymbol ?? (saeule ? saeulenSymbol[saeule] : symbol.krone);
  const flaeche = flaecheFuer(saeule);
  // Unter Max-Größe rückt alles enger zusammen, damit die Karte ohne Scrollen passt. Passt sie
  // trotzdem nicht (langer Text, Joker und Bereit-Zeile darunter, große Systemschrift), wird sie
  // Stufe um Stufe knapper, bis „So gibt’s Chips“ ganz zu sehen ist
  // (DECISIONS.md „Spielkarte passt auf einen Bildschirm“).
  const fenster = useFenster();
  const stufe = useKnappheit(
    fenster.height < 900 ? 1 : 0,
    `${Math.round(fenster.width)}x${Math.round(fenster.height)}`,
  );
  // Erst zeigen, wenn die Stufe feststeht, dann kurz einblenden.
  const sichtbar = useSharedValue(0);
  useEffect(() => {
    if (stufe.bereit) sichtbar.value = withTiming(1, { duration: bewegung.kurz });
  }, [stufe.bereit, sichtbar]);
  const einblenden = useAnimatedStyle(() => ({ opacity: sichtbar.value }));
  const eng = stufe.wert >= 1;
  // Symbol neben statt über dem Namen: spart die meiste Höhe, ohne dass Text kleiner wird.
  const reihe = stufe.wert >= 2;
  const knapp = stufe.wert >= 3;
  // Letzte Stufe, v. a. kleine iPhones in der Lobby: auch der Chips-Satz in Mindestgröße.
  const winzig = stufe.wert >= 4;
  // Allerletzte Stufe (kleines iPhone mit Joker-Knopf): Joker und „Los geht’s“ nebeneinander.
  const nebeneinander = stufe.wert >= 5;
  // Passt es selbst so nicht (sehr kleines iPhone in der Lobby), bleibt nur Scrollen: Die
  // Scrollleiste blinkt kurz auf, damit man sieht, dass unten noch etwas kommt.
  const blatt = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    if (stufe.ueberlauf) blatt.current?.flashScrollIndicators();
  }, [stufe.ueberlauf]);
  const SaeulenSymbol = saeule ? saeulenSymbol[saeule] : null;
  const marke = knapp ? MARKE_KNAPP : eng ? MARKE_ENG : MARKE;
  const nameGroesse = knapp ? NAME_KNAPP : eng ? 28 : schriftgroesse.titel;
  // Ein langer Name wird mit Bindestrich getrennt, nie mitten im Wort umbrochen.
  const nameZeilen = useGetrennterName(name, nameGroesse, reihe ? BANNER_RAND : NAME_RAND);

  // Nur wenn daneben wirklich ein Knopf steht, teilen sich beide die Zeile. Dann rückt die
  // Beschriftung näher an den Rand, damit „Ich bin bereit“ auch auf 320 pt in eine Zeile passt.
  const mitNeben = knopfNebenLos !== undefined && knopfNebenLos !== null && knopfNebenLos !== false;
  const geteilt = nebeneinander && mitNeben;
  const losKnopf =
    wartetText !== undefined ? (
      <Knopf
        titel={wartetText}
        deaktiviert
        onPress={() => {}}
        kompakt={geteilt}
        testID="spielkarte-wartet"
      />
    ) : (
      <Knopf
        titel={losTitel ?? t('spielkarte.los')}
        onPress={onLos}
        kompakt={geteilt}
        testID="spielkarte-los"
      />
    );

  const kopf = (
    <View
      style={[styles.kopf, eng && styles.kopfEng, reihe && styles.kopfReihe]}
      accessible
      accessibilityRole="header"
    >
      <View
        style={[
          styles.symbol,
          eng && styles.symbolEng,
          reihe && styles.symbolReihe,
          { backgroundColor: textAufFlaeche, borderColor: harteKante[modus] },
        ]}
      >
        <Symbol size={reihe ? 24 : eng ? 30 : 40} color={flaeche.basis} weight={SYMBOL_GEWICHT} />
      </View>
      <View style={[styles.kopfText, eng && styles.kopfEng, reihe && styles.kopfTextReihe]}>
        <Schrift
          art="titel"
          mittig={!reihe}
          farbe={textAufFlaeche}
          style={knapp ? styles.nameKnapp : eng && styles.nameEng}
        >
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
    </View>
  );

  return (
    <Animated.View style={[styles.ganz, knapp && styles.ganzKnapp, einblenden]} testID={testID}>
      {anBand ? (
        <BandFuss farbe={flaeche} einzug={abstand.l}>
          {kopf}
        </BandFuss>
      ) : (
        <View style={[styles.frei, { backgroundColor: flaeche.basis, borderColor: flaeche.kante }]}>
          {kopf}
        </View>
      )}
      <ScrollView
        ref={blatt}
        persistentScrollbar={stufe.ueberlauf}
        contentContainerStyle={[
          styles.blatt,
          eng && styles.blattEng,
          knapp && styles.blattKnapp,
          winzig && styles.blattWinzig,
        ]}
        onLayout={(e) => stufe.messeFenster(e.nativeEvent.layout.height)}
        onContentSizeChange={(_, hoehe) => stufe.messeInhalt(hoehe)}
        testID="spielkarte-blatt"
      >
        <Schrift
          art={eng ? 'ueberschrift' : 'prinzip'}
          style={knapp && { fontSize: 19 * faktor, lineHeight: Math.round(23 * faktor) }}
        >
          {prinzip}
        </Schrift>

        <View style={[styles.schritte, eng && styles.schritteEng, winzig && styles.schritteWinzig]}>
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
                  <Schrift art={knapp ? 'textFett' : 'knopf'} farbe={textAufFlaeche}>
                    {i + 1}
                  </Schrift>
                )}
              </View>
              <Schrift art={knapp ? 'klein' : 'text'} style={styles.schrittText}>
                {schritt}
              </Schrift>
            </View>
          ))}
        </View>

        {vorDenChips}

        <SchriftFarbeProvider value={textAufGold}>
          <View
            style={[
              styles.chips,
              eng && styles.chipsEng,
              knapp && styles.chipsKnapp,
              { backgroundColor: goldFlaeche.basis, borderColor: goldFlaeche.kante },
            ]}
          >
            <SpielChip groesse={knapp ? 26 : eng ? 30 : 36} />
            <View style={styles.chipsText}>
              <Schrift art="etikett">{t('spielkarte.soGibtsChips')}</Schrift>
              <Schrift
                art="textFett"
                style={
                  winzig && {
                    fontSize: schriftgroesse.minimum * faktor,
                    lineHeight: Math.round(schriftgroesse.minimum * faktor * 1.3),
                  }
                }
              >
                {chips}
              </Schrift>
            </View>
          </View>
        </SchriftFarbeProvider>
      </ScrollView>
      <KarteKnapp.Provider value={winzig}>{vorDemKnopf}</KarteKnapp.Provider>
      {geteilt ? (
        <NebenDemLos.Provider value>
          <View style={styles.knopfReihe}>
            <View style={styles.nebenLinks}>{knopfNebenLos}</View>
            <View style={[styles.flex, styles.losBreite]}>{losKnopf}</View>
          </View>
        </NebenDemLos.Provider>
      ) : (
        <>
          {knopfNebenLos}
          {losKnopf}
        </>
      )}
      {unterDemKnopf}
    </Animated.View>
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
  /** Länger für Neulinge (DECISIONS.md „Banner: länger für Neulinge“). */
  dauerMs?: number;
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
  dauerMs = bewegung.bannerBekannt,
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
          <Fortschritt dauerMs={dauerMs} onFertig={onFertig} farbe={textAufFlaeche} />
        )}
      </SchriftFarbeProvider>
    </View>
  );
}

const MARKE = 44;
const MARKE_ENG = 36;
const MARKE_KNAPP = 30;
const NAME_KNAPP = 24;
/**
 * Knappste Stufe: kleiner geht es nicht, ohne unter die Mindestschrift zu fallen. Auf ihr stehen
 * die Knöpfe unter der Karte (Joker) neben „Los geht’s“ statt darüber.
 */
const STUFE_MAX = 5;

const NebenDemLos = createContext(false);

const KarteKnapp = createContext(false);

/**
 * `true` über „Los geht’s“, wenn die Spielkarte schon die kleine Schrift braucht (Stufe 4 und 5):
 * Dann setzen sich die Joker-Ansagen flacher, damit Regeln und Chips mehr Platz behalten.
 */
export function useKarteKnapp(): boolean {
  return useContext(KarteKnapp);
}

/**
 * `true`, wenn ein Knopf unter der Spielkarte neben „Los geht’s“ steht (knappste Stufe): Dann nur
 * so breit wie nötig setzen.
 */
export function useNebenDemLos(): boolean {
  return useContext(NebenDemLos);
}

/**
 * So lange müssen beide Höhen ruhig sein, bevor gerechnet wird. Nach jeder Stufe melden sich
 * Fenster und Inhalt einzeln und mit Verzögerung neu; wer sofort rechnet, vergleicht die neue
 * Fensterhöhe mit dem alten, längeren Inhalt und springt eine Stufe zu weit.
 */
export const KNAPPHEIT_PAUSE_MS = 120;

/** Spätestens dann ist die Spielkarte zu sehen, auch wenn noch gemessen wird. */
export const KNAPPHEIT_SPAETESTENS_MS = 900;

/**
 * Wie knapp die Spielkarte gesetzt wird: 0 normal, 1 eng, 2 Symbol neben dem Namen, 3 dazu
 * kleinere Schrift, 4 auch der Chips-Satz klein, 5 Joker-Knopf neben „Los geht’s“. Ragt der Inhalt über den sichtbaren Bereich
 * hinaus, geht es eine Stufe weiter, nie zurück (sonst springt die Karte hin und her). Jede Stufe
 * wird erst gemessen, bevor die nächste kommt, damit die Karte nur so weit schrumpft wie nötig.
 * Erst die knappste Stufe darf noch scrollen.
 */
export function useKnappheit(start: number, groesse = '') {
  const [wert, setWert] = useState(Math.min(start, STUFE_MAX));
  const [ueberlauf, setUeberlauf] = useState(false);
  // Andere Fenstergröße (Browserfenster verkleinert und wieder vergrößert, Handy gedreht): von
  // vorn messen, sonst bliebe die Karte in der knappen Fassung, obwohl wieder Platz ist.
  const [fuer, setFuer] = useState(groesse);
  if (fuer !== groesse) {
    setFuer(groesse);
    setWert(Math.min(start, STUFE_MAX));
    setUeberlauf(false);
  }
  // Die passende Stufe steht fest: Erst dann wird die Karte gezeigt, damit man das Schrumpfen
  // nicht sieht (Lars 23.12.2026: „die nächste Seite springt etwas, bis es passt“).
  const [bereit, setBereit] = useState(false);
  const stand = useRef(wert);
  useEffect(() => {
    stand.current = wert;
  }, [wert]);
  const fenster = useRef(0);
  const inhalt = useRef(0);
  const wartet = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pruefe = useCallback(() => {
    wartet.current = null;
    if (fenster.current <= 0 || inhalt.current <= 0) return;
    const zuLang = inhalt.current > fenster.current + 1;
    setWert((w) => (zuLang ? Math.min(w + 1, STUFE_MAX) : w));
    setUeberlauf(zuLang);
    if (!zuLang || stand.current >= STUFE_MAX) setBereit(true);
  }, []);
  // Sicherheitsnetz: Meldet sich keine Höhe (z. B. in Tests), steht die Karte trotzdem da.
  useEffect(() => {
    const notfall = setTimeout(() => setBereit(true), KNAPPHEIT_SPAETESTENS_MS);
    return () => clearTimeout(notfall);
  }, []);
  const plane = useCallback(() => {
    if (wartet.current) clearTimeout(wartet.current);
    wartet.current = setTimeout(pruefe, KNAPPHEIT_PAUSE_MS);
  }, [pruefe]);
  // Nach jeder neuen Stufe noch einmal prüfen, auch wenn sich keine Höhe mehr meldet (z. B. weil
  // die knappere Fassung gleich hoch ist).
  useEffect(() => {
    plane();
    return () => {
      if (wartet.current) clearTimeout(wartet.current);
    };
  }, [plane, wert]);
  const messeFenster = useCallback(
    (hoehe: number) => {
      fenster.current = hoehe;
      plane();
    },
    [plane],
  );
  const messeInhalt = useCallback(
    (hoehe: number) => {
      inhalt.current = hoehe;
      plane();
    },
    [plane],
  );
  return { wert, ueberlauf: ueberlauf && wert === STUFE_MAX, bereit, messeFenster, messeInhalt };
}

const styles = StyleSheet.create({
  knopfReihe: { flexDirection: 'row', alignItems: 'flex-end', gap: abstand.s },
  nebenLinks: { flexShrink: 1, maxWidth: '50%' },
  /** „Los geht’s“ behält immer mindestens die halbe Breite. */
  losBreite: { minWidth: '50%' },
  flex: { flex: 1 },
  ganz: {
    flex: 1,
    gap: abstand.m,
  },
  ganzKnapp: { gap: abstand.s },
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
  kopfReihe: { flexDirection: 'row', justifyContent: 'center', gap: abstand.m },
  kopfText: { alignItems: 'center', gap: abstand.s },
  kopfTextReihe: { alignItems: 'flex-start', gap: 0, flexShrink: 1 },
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
  symbolReihe: { width: 46, height: 46, borderRadius: 13 },
  nameEng: { fontSize: 28, lineHeight: 32 },
  nameKnapp: { fontSize: NAME_KNAPP, lineHeight: 28 },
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
  blattKnapp: { gap: abstand.s, paddingVertical: 0 },
  blattWinzig: { gap: abstand.xs },
  schritte: {
    gap: abstand.m,
  },
  schritteEng: {
    gap: abstand.s,
  },
  schritteWinzig: { gap: abstand.xs },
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
  chipsKnapp: {
    paddingVertical: abstand.s,
    gap: abstand.s,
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
