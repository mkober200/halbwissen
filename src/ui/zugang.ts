import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';
import { Platform } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useEinstellung } from '../einstellungen/store';

/** Faktor für die Einstellung Schriftgröße „Groß“, zusätzlich zur Systemschriftgröße (DECISIONS.md). */
export const FAKTOR_SCHRIFT_GROSS = 1.25;

/** Bewegung reduzieren: folgt dem System, außer der Spieler hat es selbst eingestellt (SPEC 15.1). */
export function useBewegungReduziert(): boolean {
  const system = useReducedMotion();
  const einstellung = useEinstellung('bewegung');
  return einstellung === 'system' ? system : einstellung === 'reduziert';
}

/** 1 bei Schriftgröße „System“, sonst `FAKTOR_SCHRIFT_GROSS`. */
export function useSchriftFaktor(): number {
  return useEinstellung('schriftgroesse') === 'gross' ? FAKTOR_SCHRIFT_GROSS : 1;
}

/** Modus für Farbsehschwäche: zusätzliche Muster statt nur Farben (SPEC 15.1). */
export function useFarbsehschwaeche(): boolean {
  return useEinstellung('farbsehschwaeche');
}

/**
 * Kann das Gerät vibrieren? In der App immer (ohne Motor passiert einfach nichts). Im Browser
 * (Web-App) nur, wo es `navigator.vibrate` gibt: Android ja, iPhone nein.
 */
export const KANN_VIBRIEREN =
  Platform.OS !== 'web' ||
  typeof (globalThis as { navigator?: { vibrate?: unknown } }).navigator?.vibrate === 'function';

/**
 * `auswahl`: das feinste Ticken, z. B. bei jedem Schritt des Einsatz-Reglers. `takt`: deutlich
 * spürbar, für jede der letzten 5 Sekunden eines Timers. `schlag`: der kräftigste Stoß, z. B.
 * zu jedem Schlag des Auktionshammers.
 */
export type HaptikArt = 'tipp' | 'takt' | 'auswahl' | 'schlag' | 'erfolg' | 'fehler' | 'warnung';

/** Kurze Vibration (SPEC 16.5), nur wenn Haptik in den Einstellungen an ist. */
export function useHaptik(): (art: HaptikArt) => void {
  const an = useEinstellung('haptik');
  return useCallback(
    (art: HaptikArt) => {
      if (!an) return;
      const vibration =
        art === 'auswahl'
          ? Haptics.selectionAsync()
          : art === 'tipp'
            ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
            : art === 'takt'
              ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
              : art === 'schlag'
                ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)
                : Haptics.notificationAsync(
                    art === 'erfolg'
                      ? Haptics.NotificationFeedbackType.Success
                      : art === 'fehler'
                        ? Haptics.NotificationFeedbackType.Error
                        : Haptics.NotificationFeedbackType.Warning,
                  );
      // Ohne Vibrationsmotor (z. B. manche Tablets) passiert einfach nichts.
      vibration.catch(() => undefined);
    },
    [an],
  );
}
