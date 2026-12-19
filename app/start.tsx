import { Buehne } from '@/bildschirme/Buehne';
import { StartKnoepfe } from '@/bildschirme/StartKnoepfe';
import { Bildschirm } from '@/ui/Bildschirm';

/** Startbildschirm (SPEC 16.8). Sieht aus wie das Ende des Intros. */
export default function Startbildschirm() {
  return (
    <Bildschirm mittig unten={<StartKnoepfe />} testID="startbildschirm">
      <Buehne art="fertig" />
    </Bildschirm>
  );
}
