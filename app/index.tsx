import { router } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Buehne, INTRO_ZEIT } from '@/bildschirme/Buehne';
import { StartKnoepfe } from '@/bildschirme/StartKnoepfe';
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
export const INTRO_DAUER =
  faecherDauer('austeilenUndAufdecken', INTRO_ZEIT.karten, SAEULEN.length) + HALTEN;

/**
 * Intro bei jedem App-Start (DECISIONS.md): Chip-Wurf, Karten austeilen und umdrehen.
 * Danach geht es beim ersten Start in die Einführung, sonst zum Startbildschirm.
 * Ein Tipp irgendwo überspringt es.
 */
export default function Intro() {
  const { t } = useTranslation();
  const reduziert = useBewegungReduziert();
  const einfuehrungGesehen = useEinstellung('einfuehrungGesehen');
  const weiter = useRef(false);

  const weitergehen = useCallback(() => {
    if (weiter.current) return;
    weiter.current = true;
    // replace: Die Zurück-Taste führt nicht ins Intro zurück, sondern schließt die App.
    router.replace(einfuehrungGesehen ? '/start' : '/einfuehrung');
  }, [einfuehrungGesehen]);

  useEffect(() => {
    const dauer = reduziert ? INTRO_DAUER_REDUZIERT : INTRO_DAUER;
    const zeit = setTimeout(weitergehen, dauer);
    return () => clearTimeout(zeit);
  }, [reduziert, weitergehen]);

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
        unten={
          // Unsichtbarer Platzhalter in der Höhe der Start-Knöpfe, damit nichts springt.
          // Der Knopf erscheint erst auf dem Startbildschirm.
          <View
            style={styles.unsichtbar}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <StartKnoepfe />
          </View>
        }
      >
        <Buehne art="intro" />
      </Bildschirm>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ganz: { flex: 1 },
  unsichtbar: { opacity: 0 },
});
