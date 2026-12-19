import { Buehne } from '@/bildschirme/Buehne';
import { EinstellungenKnopf, SpielStartenKnopf, StartLogo } from '@/bildschirme/StartKopf';
import { Bildschirm } from '@/ui/Bildschirm';

/**
 * Startbildschirm (SPEC 16.8): Logo links oben, Einstellungen als Zahnrad rechts oben,
 * darunter Slogan, Kartenfächer und „Spiel starten“. „Spiele“ und „Gruppen“ kommen in Phase 7.
 */
export default function Startbildschirm() {
  return (
    <Bildschirm
      mittig
      links={<StartLogo />}
      rechts={<EinstellungenKnopf />}
      testID="startbildschirm"
    >
      <Buehne art="fertig" unten={<SpielStartenKnopf />} />
    </Bildschirm>
  );
}
