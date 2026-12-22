import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { RechtsSeite } from '@/recht/RechtsSeite';
import { Knopf } from '@/ui/Knopf';

/** Impressum mit dem Kontaktformular als zweitem schnellen Kontaktweg (§ 5 DDG). */
export default function Seite() {
  const { t } = useTranslation('recht');
  return (
    <RechtsSeite
      text="impressum"
      unten={
        <Knopf
          art="zweit"
          titel={t('menue.nachrichtSchreiben')}
          onPress={() => router.push('/recht/kontakt')}
          testID="impressum-kontakt"
        />
      }
    />
  );
}
