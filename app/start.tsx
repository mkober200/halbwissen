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
