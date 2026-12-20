import { Buehne } from '@/bildschirme/Buehne';
import { FortsetzenFrage } from '@/bildschirme/FortsetzenFrage';
import { KopfKnoepfe, SpielStartenKnopf, StartLogo } from '@/bildschirme/StartKopf';
import { Bildschirm } from '@/ui/Bildschirm';

/**
 * Startbildschirm (SPEC 16.8): Logo links oben, Anleitung und Einstellungen rechts oben,
 * Slogan und Kartenfächer in der Mitte, „Spiel starten“ unten in Daumennähe.
 * „Spiele“ und „Gruppen“ kommen in Phase 7. Steht noch eine Partie aus, fragt er „Partie fortsetzen?“.
 */
export default function Startbildschirm() {
  return (
    <Bildschirm
      mittig
      links={<StartLogo />}
      rechts={<KopfKnoepfe />}
      unten={<SpielStartenKnopf />}
      testID="startbildschirm"
    >
      <Buehne art="fertig" />
      <FortsetzenFrage />
    </Bildschirm>
  );
}
