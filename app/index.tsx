import { router } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';

import { Buehne, INTRO_ZEIT } from '@/bildschirme/Buehne';
import { IntroVorschau, KopfKnoepfe, SpielStartenKnopf, StartLogo } from '@/bildschirme/StartKopf';
import { useEinstellung } from '@/einstellungen/store';
import { SAEULEN } from '@/engine/saeulen';
import { Bildschirm } from '@/ui/Bildschirm';
import { faecherDauer } from '@/ui/Kartenfaecher';
import { introZeit } from '@/ui/tokens';
import { useBewegungReduziert } from '@/ui/zugang';

/** Kurze Pause, in der der fertige Fächer stehen bleibt, bevor es weitergeht. */
const HALTEN = introZeit(450);
/** Mit „Bewegung reduzieren“ nur Überblendungen, insgesamt etwa 1,5 Sekunden. */
export const INTRO_DAUER_REDUZIERT = 1500;
/** Chip-Wurf und Karten, bis der Fächer steht. */
export const INTRO_DAUER =
  faecherDauer('austeilenUndAufdecken', INTRO_ZEIT.karten, SAEULEN.length) + HALTEN;
/** Danach wandert das Logo nach oben, bevor der Startbildschirm übernimmt. */
export const WECHSEL_DAUER = INTRO_ZEIT.wechsel;

/**
 * Intro bei jedem App-Start (DECISIONS.md): Chip-Wurf, Karten austeilen und umdrehen.
 * Beim ersten Start geht es danach in die Einführung. Sonst wandert das Logo nach oben in die
 * Kopfzeile, das Zahnrad blendet ein, und der Startbildschirm übernimmt.
 * Ein Tipp irgendwo überspringt das Intro.
 */
export default function Intro() {
  const { t } = useTranslation();
  const reduziert = useBewegungReduziert();
  const einfuehrungGesehen = useEinstellung('einfuehrungGesehen');
  const weiter = useRef(false);
  const wechsel = useSharedValue(0);

  const weitergehen = useCallback(() => {
    if (weiter.current) return;
    weiter.current = true;
    // replace: Die Zurück-Taste führt nicht ins Intro zurück, sondern schließt die App.
    router.replace(einfuehrungGesehen ? '/start' : '/einfuehrung');
  }, [einfuehrungGesehen]);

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

  // Beim ersten Start folgt die Einführung, dort ist das Logo wieder groß. Darum dann keine Kopfzeile.
  const mitKopf = einfuehrungGesehen && !reduziert;

  return (
    <Pressable
      style={styles.ganz}
      onPress={weitergehen}
      accessibilityRole="button"
      accessibilityLabel={t('intro.hinweis')}
      testID="intro"
    >
      <Bildschirm
        mittig
        links={mitKopf ? <StartLogo wechsel={wechsel} /> : undefined}
        rechts={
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
      >
        <Buehne art="intro" wechsel={wechsel} />
      </Bildschirm>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ganz: { flex: 1 },
});
