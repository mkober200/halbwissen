/**
 * Abspieler für ein Erklärvideo (DECISIONS.md „Erklärvideos zu den Spielen“): Bilder aus den
 * echten Spielbildschirmen, dazu Elas Stimme. Kein echtes Video, damit die App klein bleibt: Die
 * Bilder wechseln passend zur Stimme. Ohne Untertitel (Wunsch des Nutzers 23.12.: zu viel zum
 * Lesen); der gesprochene Satz steht nur für Bildschirmleser am Bild.
 */
import { type AudioPlayer, createAudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Image, Modal, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { bereiteAudioVor } from '../ui/klang';
import { Knopf } from '../ui/Knopf';
import { setzeMusikStumm } from '../ui/musik';
import { Schrift } from '../ui/Schrift';
import { symbol } from '../ui/symbole';
import { useTheme } from '../ui/theme';
import { abstand, harteKante, radius } from '../ui/tokens';
import { useBewegungReduziert } from '../ui/zugang';
import { szeneZu } from './skript';
import type { Erklaervideo } from './videos';

/** Seitenverhältnis der Bildschirmfotos (390 × 844 pt). */
const BILD_VERHAELTNIS = 390 / 844;
const TAKT_MS = 150;
/** So lange warten die Bilder höchstens darauf, dass der Ton geladen ist. */
export const TON_WARTEN_MS = 2_000;
/** Läuft der geladene Ton nicht an, wird er in diesem Abstand neu gestartet, höchstens so oft. */
export const TON_NEU_MS = 1_000;
export const TON_NEU_VERSUCHE = 3;

/**
 * Vor dem Spiel: So lange bleibt das letzte Bild nach dem Ende stehen, dann schließt sich das
 * Video von selbst und die Spielkarte kommt (DECISIONS.md „Vor dem Spiel: Video oder Anleitung“).
 */
export const AM_ENDE_ZU_MS = 2_000;

type Zustand = 'laeuft' | 'pause' | 'fertig';

/**
 * Wo jedes Video zuletzt stand (Sekunden, je Tondatei), solange die App läuft. Schließt man ein
 * Video mittendrin und öffnet es wieder, steht es an derselben Stelle auf „Weiter“ (Wunsch des
 * Nutzers 23.12.). Wer es bis zum Ende gesehen hat, beginnt wieder von vorn.
 */
const letzteStelle = new Map<number, number>();

type Props = {
  video: Erklaervideo;
  titel: string;
  sichtbar: boolean;
  onSchliessen: () => void;
  /**
   * Immer von vorn und ohne sich die Stelle zu merken: wenn das Video von selbst vor dem Spiel
   * startet oder die Spielleitung es für alle startet (DECISIONS.md „Erklärvideo vor dem Spiel“).
   */
  vonVorn?: boolean;
  /**
   * Lobby: Der Ton kommt nur vom Handy der Spielleitung; hier läuft das Video stumm, und ein Knopf
   * schaltet den Ton bei Bedarf ein. Die Bilder laufen trotzdem im Takt der Stimme.
   */
  tonAus?: boolean;
  /**
   * Vor dem Spiel: Ist das Video zu Ende, schließt es sich nach kurzer Zeit von selbst. Sonst
   * warteten in der Lobby alle auf jemanden, der nur noch das letzte Bild vor sich hat
   * (Lobby-Test 25.12., A5). Wer in der Zeit „Noch einmal ansehen“ tippt, schaut weiter.
   */
  schliesstAmEnde?: boolean;
};

export function ErklaerVideo({ sichtbar, ...rest }: Props) {
  return (
    <Modal
      visible={sichtbar}
      animationType="slide"
      onRequestClose={rest.onSchliessen}
      statusBarTranslucent
      presentationStyle="fullScreen"
    >
      {sichtbar ? <Abspieler {...rest} /> : null}
    </Modal>
  );
}

function Abspieler({
  video,
  titel,
  onSchliessen,
  vonVorn = false,
  tonAus = false,
  schliesstAmEnde = false,
}: Omit<Props, 'sichtbar'>) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const rand = useSafeAreaInsets();
  const reduziert = useBewegungReduziert();
  const spieler = useRef<AudioPlayer | null>(null);
  const [start] = useState(() => (vonVorn ? 0 : (letzteStelle.get(video.ton) ?? 0)));
  const [stumm, setStumm] = useState(tonAus);
  const [zeit, setZeit] = useState(start);
  const [zustand, setZustand] = useState<Zustand>(start > 0 ? 'pause' : 'laeuft');
  const zeitRef = useRef(start);
  const geoeffnet = useRef(0);
  const neuVersuche = useRef(0);
  const zustandRef = useRef(zustand);
  useEffect(() => {
    zustandRef.current = zustand;
  }, [zustand]);

  // Ton anlegen und sofort spielen; beim Schließen anhalten und freigeben.
  useEffect(() => {
    bereiteAudioVor();
    setzeMusikStumm(true);
    let p: AudioPlayer | null = null;
    try {
      // Den Ton-Kanal festhalten, solange das Video offen ist: Sonst schaltet expo-audio ihn auf dem
      // iPhone 0,1 s nach dem Anhalten der Musik ab, wenn der Videoton dann noch lädt, und das Video
      // läuft stumm weiter (DECISIONS.md „Erklärvideo: Ton auf dem iPhone festhalten“).
      p = createAudioPlayer(video.ton, { keepAudioSessionActive: true });
      if (tonAus) p.muted = true;
      if (start > 0) void Promise.resolve(p.seekTo(start)).catch(() => undefined);
      else p.play();
    } catch {
      // Ohne Ton laufen die Bilder trotzdem (Takt unten zählt dann selbst weiter).
    }
    spieler.current = p;
    geoeffnet.current = Date.now();
    neuVersuche.current = 0;
    return () => {
      if (zustandRef.current === 'fertig') letzteStelle.delete(video.ton);
      else if (!vonVorn) letzteStelle.set(video.ton, zeitRef.current);
      try {
        p?.pause();
        p?.remove();
      } catch {
        // egal
      }
      spieler.current = null;
      setzeMusikStumm(false);
    };
    // Nur beim Öffnen; `start` ändert sich danach nicht mehr.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video.ton]);

  const dauer = video.dauer;

  const schliessen = useRef(onSchliessen);
  useEffect(() => {
    schliessen.current = onSchliessen;
  }, [onSchliessen]);
  useEffect(() => {
    if (!schliesstAmEnde || zustand !== 'fertig') return;
    const id = setTimeout(() => schliessen.current(), AM_ENDE_ZU_MS);
    return () => clearTimeout(id);
  }, [schliesstAmEnde, zustand]);

  // Takt: Zeit vom Spieler lesen. Ohne Spieler (Test, kein Ton) läuft eine eigene Uhr.
  useEffect(() => {
    if (zustand !== 'laeuft') return;
    const id = setInterval(() => {
      const p = spieler.current;
      const vomSpieler = p && typeof p.currentTime === 'number' && p.currentTime > 0;
      if (p && !vomSpieler) {
        const seit = Date.now() - geoeffnet.current;
        // Der Ton lädt noch: Die Bilder warten kurz auf ihn, statt stumm vorzulaufen.
        if (p.isLoaded === false && zeitRef.current < 0.05 && seit < TON_WARTEN_MS) return;
        // Geladen, aber er läuft nicht an: noch ein paar Mal starten.
        const faellig = TON_NEU_MS * (neuVersuche.current + 1);
        if (p.isLoaded === true && p.playing === false && seit >= faellig) {
          if (neuVersuche.current < TON_NEU_VERSUCHE) {
            neuVersuche.current += 1;
            try {
              p.play();
            } catch {
              // Ton darf nie hängen bleiben.
            }
          }
        }
      }
      const jetzt = vomSpieler ? p.currentTime : zeitRef.current + TAKT_MS / 1000;
      const ende = p && p.duration > 0 ? Math.min(p.duration, dauer) : dauer;
      // Am Ende bleibt der Spieler stehen: dann ist das Video vorbei, auch wenn die Zeit knapp
      // unter der erwarteten Länge liegt. Steht er mittendrin (Anruf, App im Hintergrund), ist
      // das eine Pause: Balken und Bild bleiben, wo der Ton steht.
      const steht = vomSpieler && p.playing === false && jetzt > 1;
      if (steht && jetzt < ende - 1) {
        zeitRef.current = jetzt;
        setZeit(jetzt);
        setZustand('pause');
        return;
      }
      if (jetzt >= ende - 0.05 || steht) {
        zeitRef.current = dauer;
        setZeit(dauer);
        setZustand('fertig');
        return;
      }
      zeitRef.current = jetzt;
      setZeit(jetzt);
    }, TAKT_MS);
    return () => clearInterval(id);
  }, [zustand, dauer]);

  // Verlässt man die App, hält das Video an der Stelle an und läuft erst mit „Weiter“ weiter
  // (Wunsch des Nutzers 23.12.: vorher stand der Balken danach am Ende).
  useEffect(() => {
    const abo = AppState.addEventListener('change', (stand) => {
      if (stand === 'active') return;
      const p = spieler.current;
      try {
        p?.pause();
      } catch {
        // Ton darf nie hängen bleiben.
      }
      if (p && typeof p.currentTime === 'number' && p.currentTime > 0) {
        zeitRef.current = p.currentTime;
        setZeit(p.currentTime);
      }
      setZustand((z) => (z === 'laeuft' ? 'pause' : z));
    });
    return () => abo?.remove();
  }, []);

  const tonUmschalten = useCallback(() => {
    const p = spieler.current;
    try {
      if (p) p.muted = !stumm;
    } catch {
      // Ton darf nie hängen bleiben.
    }
    setStumm(!stumm);
  }, [stumm]);

  const umschalten = useCallback(() => {
    const p = spieler.current;
    try {
      if (zustand === 'laeuft') {
        p?.pause();
        setZustand('pause');
      } else if (zustand === 'pause') {
        p?.play();
        setZustand('laeuft');
      } else {
        // Nochmal: erst zurückspulen, dann weiterzählen, sonst meldet der Spieler noch das Ende.
        zeitRef.current = 0;
        setZeit(0);
        void Promise.resolve(p?.seekTo(0))
          .catch(() => undefined)
          .then(() => {
            p?.play();
            setZustand('laeuft');
          });
      }
    } catch {
      // Ton darf nie hängen bleiben.
    }
  }, [zustand]);

  const index = szeneZu(
    video.szenen.map((s) => s.ab),
    zeit,
  );
  const szene = video.szenen[index]!;
  const anteil = Math.min(1, zeit / dauer);

  const knopf =
    zustand === 'laeuft'
      ? { titel: t('erklaerung.pause'), symbol: symbol.pause }
      : zustand === 'pause'
        ? { titel: t('erklaerung.weiter'), symbol: symbol.spielen }
        : { titel: t('erklaerung.nochmal'), symbol: symbol.revanche };

  return (
    <View
      style={[
        styles.ganz,
        {
          backgroundColor: farben.hintergrund,
          paddingTop: rand.top + abstand.s,
          paddingBottom: rand.bottom + abstand.m,
        },
      ]}
      testID="erklaervideo"
    >
      <View style={styles.kopf}>
        <View style={styles.kopfText} accessible accessibilityRole="header">
          <Schrift art="etikett" gedaempft>
            {t('erklaerung.etikett')}
          </Schrift>
          <Schrift art="ueberschrift">{titel}</Schrift>
        </View>
        {tonAus ? (
          <Knopf
            titel={stumm ? t('erklaerung.tonAn') : t('erklaerung.tonAus')}
            art="zweit"
            kompakt
            onPress={tonUmschalten}
            testID="erklaervideo-ton"
          />
        ) : null}
        <Knopf
          titel={t('erklaerung.schliessen')}
          art="zweit"
          kompakt
          symbol={symbol.schliessen}
          onPress={onSchliessen}
          testID="erklaervideo-schliessen"
        />
      </View>

      <View style={styles.buehne}>
        <Animated.View
          key={index}
          entering={reduziert ? undefined : FadeIn.duration(350)}
          exiting={reduziert ? undefined : FadeOut.duration(200)}
          style={[styles.rahmen, { borderColor: harteKante[modus] }]}
        >
          <Image
            source={szene.bild}
            style={styles.bild}
            resizeMode="contain"
            accessible
            accessibilityLabel={szene.text}
            accessibilityIgnoresInvertColors
            testID={`erklaervideo-bild-${index}`}
          />
        </Animated.View>
      </View>

      <View
        style={[styles.leiste, { backgroundColor: farben.linien }]}
        accessibilityRole="progressbar"
        testID="erklaervideo-balken"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(anteil * 100) }}
      >
        <View
          style={[styles.fuellung, { width: `${anteil * 100}%`, backgroundColor: farben.akzent }]}
        />
      </View>

      <Knopf
        titel={knopf.titel}
        symbol={knopf.symbol}
        art={zustand === 'fertig' ? 'zweit' : 'haupt'}
        onPress={umschalten}
        testID="erklaervideo-knopf"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  ganz: { flex: 1, paddingHorizontal: abstand.l, gap: abstand.m },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  kopfText: { flex: 1 },
  buehne: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  rahmen: {
    height: '100%',
    maxWidth: '100%',
    aspectRatio: BILD_VERHAELTNIS,
    borderWidth: 3,
    borderRadius: radius.gross,
    overflow: 'hidden',
  },
  bild: { width: '100%', height: '100%' },
  leiste: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fuellung: { height: '100%' },
});
