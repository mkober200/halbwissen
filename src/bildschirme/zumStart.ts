import { router } from 'expo-router';

/**
 * Geht zum Startbildschirm, ohne dass „Zurück“ wieder hierher führt.
 * Liegt der Startbildschirm schon im Stapel (Einführung aus den Einstellungen), wird zu ihm
 * zurückgesprungen, sonst ersetzt er den aktuellen Bildschirm.
 */
export function zumStart(): void {
  if (router.canDismiss()) router.dismissTo('/start');
  else router.replace('/start');
}
