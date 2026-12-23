import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { setzeEinstellung, useEinstellung } from '@/einstellungen/store';
import { stoppeAlleKlaenge } from '@/ui/klang';
import { Schalter } from '@/ui/Schalter';

/** „Klänge“ schalten: Beim Ausschalten verstummt auch, was gerade noch klingt (Musik bleibt). */
export function setzeKlaenge(an: boolean): void {
  if (!an) stoppeAlleKlaenge();
  void setzeEinstellung('sound', an);
}

/**
 * Musik und Klänge getrennt an- und ausschalten, auch mitten in der Partie: im Fenster hinter dem
 * Noten-Knopf (Wunsch des Nutzers 23.12.). Gilt nur für dieses Handy.
 */
export function TonSchalter() {
  const { t } = useTranslation();
  const sound = useEinstellung('sound');
  const musik = useEinstellung('musik');
  return (
    <View testID="ton-schalter">
      <Schalter
        titel={t('einstellungen.musik')}
        beschreibung={t('partie.ton.musik')}
        wert={musik}
        onAendern={(wert) => void setzeEinstellung('musik', wert)}
        testID="ton-musik"
      />
      <Schalter
        titel={t('einstellungen.sound')}
        beschreibung={t('partie.ton.klaenge')}
        wert={sound}
        onAendern={setzeKlaenge}
        testID="ton-klaenge"
      />
    </View>
  );
}
