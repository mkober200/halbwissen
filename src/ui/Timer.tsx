import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { mitTempo } from '@/engine/timer';

import { Kreis } from './Formen';
import { kreisPfad } from './formPfade';

import { useKlang } from './klang';
import { Schrift } from './Schrift';
import { useTempo } from './tempo';
import { useTheme } from './theme';
import { zeigeZeitUm } from './ZeitUmEinblendung';
import { useHaptik } from './zugang';

type Props = {
  /** Gesamtdauer in ms. Für einen neuen Timer die Komponente mit neuem `key` rendern. */
  dauerMs: number;
  /**
   * Lobby: Die Zeit läuft schon (Endzeit mit der Uhr dieses Handys, oder der Rest in der Pause).
   * Der Timer beginnt dann mit dem, was noch übrig ist. Ohne Angabe: die ganze Dauer.
   */
  bis?: { endet: number | null; restMs: number };
  /** Ohne Vibration, z. B. die Uhr der anderen beim Warten: Man muss selbst nichts mehr tun. */
  leise?: boolean;
  /**
   * Bei 0 kommen Klang und Schriftzug „Zeit um!“. Nur, wo man damit etwas verpasst hat (keine
   * Eingabe rechtzeitig), nicht wo die Zeit einfach einen Abschnitt beendet und nicht, wo das
   * Spiel selbst „Zeit um“ mit der Lösung zeigt (DECISIONS.md „Zeit um nur, wenn man etwas verpasst“).
   */
  zeitUm?: boolean;
  /** false hält den Timer an (z. B. Pause, „?“-Knopf im Ein-Handy-Modus, SPEC 10.2). */
  laeuft: boolean;
  onAbgelaufen?: () => void;
  /** Durchmesser in pt. */
  groesse?: number;
  /** Mit eigener Fläche als Hintergrund, damit er auch auf einer Farbfläche gut lesbar ist. */
  gefuellt?: boolean;
  /**
   * Die Hausregel „Tempo“ ändert diese Zeit nicht: weil die Zeit Teil der Aufgabe ist, oder weil
   * sie in der Lobby schon beim Host eingerechnet wurde.
   */
  festeZeit?: boolean;
  testID?: string;
};

/** Ab hier warnt der Timer (SPEC 4.8: letzte 5 Sekunden): rot und jede Sekunde eine Vibration. */
export const WARNZEIT_MS = 5000;
const TAKT_MS = 100;
/**
 * Lobby: Weicht die Uhr des Handys um mehr als so viel von der Frist der Spielleitung ab, stellt
 * sie sich nach. Kleinere Unterschiede kommen nur vom Weg durchs Netz und bleiben, wie sie sind.
 */
export const NACHSTELLEN_AB_MS = 1000;
const STRICH = 8;
const RADIUS = 50 - STRICH / 2;
const RING = kreisPfad(50, 50, RADIUS);

const KEINE_HAPTIK = () => {};

// Der Ring ist ein Pfad, kein Kreis der Bibliothek (DECISIONS.md „Zeichnungen: Formen nur noch als
// Pfad“): Deren Kreis ließ die App auf Android abstürzen.
const AnimierterPfad = Animated.createAnimatedComponent(Path);

/**
 * Ring-Timer mit Restsekunden. Er rechnet gegen eine feste Endzeit, damit er auch bei
 * ruckelnder Darstellung nicht abdriftet. In den letzten 5 Sekunden wird er rot und das
 * Handy vibriert jede Sekunde einmal kurz (bei 5, 4, 3, 2 und 1), am Ende noch einmal
 * (SPEC 4.8, 16.5, DECISIONS.md „Timer: in den letzten 5 Sekunden vibriert es jede Sekunde“).
 * Dazu je Sekunde ein Holzklopfer, der steigt. Mit `zeitUm` kommt bei 0 der Klang „Zeit um“ und
 * der Schriftzug „Zeit um!“ (DECISIONS.md „Neue Klänge“ und „Zeit um nur, wenn man etwas
 * verpasst“); mit `leise` nicht.
 */
export function Timer({ dauerMs: grundMs, festeZeit = false, ...rest }: Props) {
  const tempo = useTempo();
  const dauerMs = festeZeit ? grundMs : mitTempo(grundMs, tempo);
  return <TimerRing {...rest} dauerMs={dauerMs} />;
}

function TimerRing({
  dauerMs,
  bis,
  leise = false,
  zeitUm = false,
  laeuft,
  onAbgelaufen,
  groesse = 96,
  gefuellt = false,
  testID,
}: Omit<Props, 'festeZeit'>) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const haptikAn = useHaptik();
  const haptik = leise ? KEINE_HAPTIK : haptikAn;
  const klangAn = useKlang();
  const klang = leise ? KEINE_HAPTIK : klangAn;
  const [anfang] = useState(() => restAus(bis, dauerMs));
  const [restMs, setRestMs] = useState(anfang);
  const rest = useRef(anfang);
  const fertig = useRef(false);
  /** Der neue Rest, wenn die Spielleitung die Frist neu gestellt hat; die Zahl stößt den Neustart an. */
  const nachgestellt = useRef<number | null>(null);
  const [nachgestelltNr, setNachgestellt] = useState(0);
  /** Die Sekunde, für die schon vibriert wurde: so kommt jede Sekunde genau eine Vibration. */
  const gewarnt = useRef<number | null>(null);
  const anteil = useSharedValue(dauerMs > 0 ? anfang / dauerMs : 0);
  const beiAblauf = useRef(onAbgelaufen);

  useEffect(() => {
    beiAblauf.current = onAbgelaufen;
  }, [onAbgelaufen]);

  // Lobby: Die Spielleitung kann dieselbe Frist neu stellen, etwa wenn ein anderes Handy die
  // Spielleitung übernimmt oder dieses Handy nach dem Neuladen erst einen alten Stand bekam.
  // Dann folgt die Uhr der neuen Zeit, statt mit der alten weiterzuzählen (Lobby-Test 25.12., A8).
  const fristEndet = bis ? bis.endet : undefined;
  const fristRest = bis ? bis.restMs : undefined;
  useEffect(() => {
    if (fristEndet === undefined || fristRest === undefined) return;
    const soll = restAus({ endet: fristEndet, restMs: fristRest }, dauerMs);
    if (Math.abs(soll - rest.current) <= NACHSTELLEN_AB_MS) return;
    nachgestellt.current = soll;
    setNachgestellt((n) => n + 1);
  }, [fristEndet, fristRest, dauerMs]);

  useEffect(() => {
    if (nachgestellt.current !== null) {
      rest.current = nachgestellt.current;
      nachgestellt.current = null;
      setRestMs(rest.current);
      // Gibt es wieder Zeit, läuft die Uhr noch einmal, auch wenn sie schon bei 0 stand.
      if (rest.current > 0) fertig.current = false;
      gewarnt.current = null;
      cancelAnimation(anteil);
      anteil.set(rest.current / dauerMs);
    }
    if (!laeuft || fertig.current) {
      cancelAnimation(anteil);
      anteil.set(rest.current / dauerMs);
      return;
    }
    const ende = Date.now() + rest.current;
    anteil.set(withTiming(0, { duration: rest.current, easing: Easing.linear }));

    const takt = setInterval(() => {
      const neu = Math.max(0, ende - Date.now());
      rest.current = neu;
      setRestMs(neu);
      const sekunde = Math.ceil(neu / 1000);
      if (neu > 0 && neu <= WARNZEIT_MS && gewarnt.current !== sekunde) {
        gewarnt.current = sekunde;
        haptik('takt');
        // Holzklopfer, jede Sekunde höher und lauter (Wunsch des Nutzers 22.12.).
        if (sekunde >= 1 && sekunde <= 5) klang(`countdown${sekunde as 1 | 2 | 3 | 4 | 5}`);
      }
      if (neu === 0) {
        fertig.current = true;
        clearInterval(takt);
        haptik('warnung');
        if (!leise && zeitUm) {
          // Zeit um: Klang und großer Schriftzug über dem Bildschirm (Wunsch des Nutzers 22.12.).
          klang('zeitUm');
          zeigeZeitUm();
        }
        beiAblauf.current?.();
      }
    }, TAKT_MS);

    return () => {
      clearInterval(takt);
      rest.current = Math.max(0, ende - Date.now());
    };
  }, [laeuft, dauerMs, anteil, haptik, klang, leise, zeitUm, nachgestelltNr]);

  const sekunden = Math.ceil(restMs / 1000);
  const warnung = restMs <= WARNZEIT_MS;
  const farbe = warnung ? farben.akzent : farben.text;
  const radius = RADIUS;
  const umfang = 2 * Math.PI * radius;

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: umfang * (1 - anteil.value),
  }));

  return (
    <View
      accessible
      accessibilityRole="timer"
      accessibilityLabel={t('timer.rest', { count: sekunden })}
      testID={testID}
      style={{ width: groesse, height: groesse }}
    >
      <Svg width={groesse} height={groesse} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Kreis
          cx={50}
          cy={50}
          r={radius}
          fill={gefuellt ? farben.flaeche : 'none'}
          stroke={farben.linien}
          strokeWidth={STRICH}
        />
        <AnimierterPfad
          d={RING}
          fill="none"
          stroke={farbe}
          strokeWidth={STRICH}
          strokeLinecap="round"
          strokeDasharray={`${umfang} ${umfang}`}
          animatedProps={ringProps}
          transform="rotate(-90 50 50)"
        />
      </Svg>
      <View style={styles.mitte}>
        <Schrift
          art="zahl"
          farbe={farbe}
          style={{ fontSize: groesse * 0.36, lineHeight: groesse * 0.42 }}
          allowFontScaling={false}
        >
          {sekunden}
        </Schrift>
      </View>
    </View>
  );
}

/** Was von der Zeit noch übrig ist: ohne Frist die ganze Dauer, sonst der Rest der Frist. */
function restAus(bis: Props['bis'], dauerMs: number): number {
  const start = !bis ? dauerMs : bis.endet !== null ? bis.endet - Date.now() : bis.restMs;
  return Math.max(0, Math.min(dauerMs, start));
}

const styles = StyleSheet.create({
  mitte: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
