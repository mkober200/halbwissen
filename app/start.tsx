import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { Buehne } from '@/bildschirme/Buehne';
import { FortsetzenFrage } from '@/bildschirme/FortsetzenFrage';
import { KopfKnoepfe, SpielStartenKnopf } from '@/bildschirme/StartKopf';

/**
 * Startbildschirm (DECISIONS.md „Startbildschirm und Intro im neuen Design“): rote Farbfläche mit
 * Schriftzug, Slogan und Logo-Chip, rechts oben Hell/Dunkel, Anleitung und Einstellungen, darunter
 * der Kartenfächer, „Spiel starten“ unten in Daumennähe.
 * „Spiele“ und „Gruppen“ kommen in Phase 7. Steht noch eine Partie aus, fragt er „Partie fortsetzen?“.
 */
export default function Startbildschirm() {
  // Nach einem Neustart mitten in einer Lobby: gleich zurück in den Raum, ohne Klicks (Lars
  // 24.12.2026, DECISIONS.md „Funde aus dem Nachtest von 10a“). Zurück führt hierher.
  const { zurueck } = useLocalSearchParams<{ zurueck?: string }>();
  useEffect(() => {
    if (!zurueck) return;
    router.setParams({ zurueck: undefined });
    router.push({ pathname: '/lobby/beitreten', params: { code: zurueck, sofort: '1' } });
  }, [zurueck]);
  return (
    <Buehne
      art="fertig"
      kopf={<KopfKnoepfe />}
      unten={<SpielStartenKnopf />}
      testID="startbildschirm"
    >
      <FortsetzenFrage />
    </Buehne>
  );
}
