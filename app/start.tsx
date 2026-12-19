import { Buehne } from '@/bildschirme/Buehne';
import { EinstellungenKnopf } from '@/bildschirme/EinstellungenKnopf';
import { Bildschirm } from '@/ui/Bildschirm';

/**
 * Startbildschirm (SPEC 16.8). Sieht aus wie das Ende des Intros, Einstellungen oben rechts.
 * „Spiel starten“ kommt in Phase 2 unten dazu, „Spiele“ und „Gruppen“ in Phase 7.
 */
export default function Startbildschirm() {
  return (
    <Bildschirm mittig rechts={<EinstellungenKnopf />} testID="startbildschirm">
      <Buehne art="fertig" />
    </Bildschirm>
  );
}
