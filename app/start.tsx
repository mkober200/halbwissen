import { Buehne } from '@/bildschirme/Buehne';
import { EinstellungenKnopf, StartLogo } from '@/bildschirme/StartKopf';
import { Bildschirm } from '@/ui/Bildschirm';

/**
 * Startbildschirm (SPEC 16.8): Logo links oben, Einstellungen als Zahnrad rechts oben,
 * darunter Slogan und Kartenfächer. „Spiel starten“ kommt in Phase 2 unten dazu,
 * „Spiele“ und „Gruppen“ in Phase 7.
 */
export default function Startbildschirm() {
  return (
    <Bildschirm
      mittig
      links={<StartLogo />}
      rechts={<EinstellungenKnopf />}
      testID="startbildschirm"
    >
      <Buehne art="fertig" />
    </Bildschirm>
  );
}
