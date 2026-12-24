/**
 * Zweite Zeile im Kopfschild: der laufende Durchgang des Spiels, z. B. „Frage 2 von 3“
 * (DECISIONS.md „Durchgänge im Spiel“). So sieht man auf jedem Bildschirm eines Spiels, wie weit
 * es ist, nicht nur die Runde der Partie.
 */
import { useTranslation } from 'react-i18next';

import type { Durchgang } from '@/engine/minispiel';
import { Schrift } from '@/ui/Schrift';
import { textAufFlaeche } from '@/ui/tokens';

export function DurchgangZeile({
  durchgang,
  verkleinern = 1,
}: {
  durchgang: Durchgang | null;
  /** Lobby: kleiner, wenn das Schild neben Chips und Knöpfen wenig Platz hat. */
  verkleinern?: number;
}) {
  const { t } = useTranslation();
  if (!durchgang) return null;
  return (
    // Passt die Zeile nicht ins Schild, wird sie etwas kleiner statt abgeschnitten („Durchgang …“,
    // Rückmeldung des Nutzers 22.12.2026).
    <Schrift
      art="klein"
      farbe={textAufFlaeche}
      numberOfLines={1}
      verkleinern={verkleinern}
      adjustsFontSizeToFit
      minimumFontScale={0.7}
      testID="partie-durchgang"
    >
      {t(`partie.durchgang.${durchgang.art}`, {
        nummer: durchgang.nummer,
        anzahl: durchgang.anzahl,
      })}
    </Schrift>
  );
}
