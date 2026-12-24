import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';

import { Buehne, INTRO_ZEIT } from '@/bildschirme/Buehne';
import { IntroVorschau, KopfKnoepfe, SpielStartenKnopf } from '@/bildschirme/StartKopf';
import { useEinstellung, useEinstellungsStore } from '@/einstellungen/store';
import { direktZurueck, useLobbyStore } from '@/lobby/store';
import { SAEULEN } from '@/engine/saeulen';
import { faecherDauer } from '@/ui/Kartenfaecher';
import { introZeit } from '@/ui/tokens';
import { useBewegungReduziert } from '@/ui/zugang';

/** So lange wartet das Intro höchstens noch auf die gespeicherten Einstellungen. */
const EINSTELLUNGEN_WARTEN_MS = 8_000;
/** Kurze Pause, in der der fertige Fächer stehen bleibt, bevor es weitergeht. */
const HALTEN = introZeit(450);
/** Mit „Bewegung reduzieren“ nur Überblendungen, insgesamt etwa 1,5 Sekunden. */
export const INTRO_DAUER_REDUZIERT = 1500;
/** Chip-Wurf und Karten, bis der Fächer steht. */
export const INTRO_DAUER =
  faecherDauer('austeilenUndAufdecken', INTRO_ZEIT.karten, SAEULEN.length) + HALTEN;
/** Danach blenden Kopf-Knöpfe und „Spiel starten“ ein, bevor der Startbildschirm übernimmt. */
export const WECHSEL_DAUER = INTRO_ZEIT.wechsel;

/**
 * Intro bei jedem App-Start (DECISIONS.md): Chip-Wurf auf der roten Fläche, Karten austeilen und
 * umdrehen. Beim ersten Start geht es danach in die Einführung. Sonst blenden die Knöpfe oben und
 * „Spiel starten“ ein, und der Startbildschirm übernimmt, ohne dass sich etwas verschiebt.
 * Ein Tipp irgendwo überspringt das Intro.
 */
export default function Intro() {
  const { t } = useTranslation();
  const reduziert = useBewegungReduziert();
  const einfuehrungGesehen = useEinstellung('einfuehrungGesehen');
  const geladen = useEinstellungsStore((z) => z.geladen);
  const letzterRaum = useEinstellung('letzterRaum');
  const letzterRaumZeit = useEinstellung('letzterRaumZeit');
  const lobbyDa = useLobbyStore((s) => s.verfuegbar);
  const weiter = useRef(false);
  const wechsel = useSharedValue(0);
  const [moechteWeiter, setMoechteWeiter] = useState(false);
  const [wartenVorbei, setWartenVorbei] = useState(false);
  // Nach einem Neustart mitten in einer Lobby geht es ohne Intro zurück in den Raum, aber nur bis
  // 30 Minuten danach (`direktZurueck`).
  const [startZeit] = useState(() => Date.now());
  const zurueckInRaum =
    geladen &&
    einfuehrungGesehen &&
    lobbyDa &&
    direktZurueck({ letzterRaum, letzterRaumZeit }, startZeit);

  const weitergehen = useCallback(() => setMoechteWeiter(true), []);

  // Erst weiter, wenn die gespeicherten Einstellungen da sind: Sonst hielte die App ein langsam
  // geladenes Handy für neu und zeigte die Einführung noch einmal (Nachtest 10a).
  useEffect(() => {
    if (geladen) return;
    const zeit = setTimeout(() => setWartenVorbei(true), EINSTELLUNGEN_WARTEN_MS);
    return () => clearTimeout(zeit);
  }, [geladen]);

  useEffect(() => {
    if (weiter.current || !(moechteWeiter || zurueckInRaum) || !(geladen || wartenVorbei)) return;
    weiter.current = true;
    // replace: Die Zurück-Taste führt nicht ins Intro zurück, sondern schließt die App.
    if (!einfuehrungGesehen) router.replace('/einfuehrung');
    else if (zurueckInRaum)
      router.replace({ pathname: '/start', params: { zurueck: letzterRaum } });
    else router.replace('/start');
  }, [moechteWeiter, zurueckInRaum, geladen, wartenVorbei, einfuehrungGesehen, letzterRaum]);

  useEffect(() => {
    if (reduziert) {
      const zeit = setTimeout(weitergehen, INTRO_DAUER_REDUZIERT);
      return () => clearTimeout(zeit);
    }
    if (!einfuehrungGesehen) {
      const zeit = setTimeout(weitergehen, INTRO_DAUER);
      return () => clearTimeout(zeit);
    }
    const start = setTimeout(() => {
      wechsel.set(withTiming(1, { duration: WECHSEL_DAUER, easing: Easing.inOut(Easing.cubic) }));
    }, INTRO_DAUER);
    const ende = setTimeout(weitergehen, INTRO_DAUER + WECHSEL_DAUER);
    return () => {
      clearTimeout(start);
      clearTimeout(ende);
    };
  }, [reduziert, einfuehrungGesehen, weitergehen, wechsel]);

  // Beim ersten Start folgt die Einführung. Darum dann keine Knöpfe.
  const mitKopf = einfuehrungGesehen && !reduziert;

  return (
    <Pressable
      style={styles.ganz}
      onPress={weitergehen}
      accessibilityRole="button"
      accessibilityLabel={t('intro.hinweis')}
      testID="intro"
    >
      <Buehne
        art="intro"
        kopf={
          mitKopf ? (
            <IntroVorschau wechsel={wechsel}>
              <KopfKnoepfe />
            </IntroVorschau>
          ) : undefined
        }
        unten={
          mitKopf ? (
            <IntroVorschau wechsel={wechsel}>
              <SpielStartenKnopf />
            </IntroVorschau>
          ) : undefined
        }
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ganz: { flex: 1 },
});
