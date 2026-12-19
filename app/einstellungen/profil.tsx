import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ProfilEditor, speichereProfil, useProfilEntwurf } from '@/bildschirme/ProfilEditor';
import { Bildschirm } from '@/ui/Bildschirm';
import { Knopf } from '@/ui/Knopf';

/** Name und Avatar ändern (SPEC 15.1). */
export default function Profil() {
  const { t } = useTranslation();
  const profil = useProfilEntwurf();

  return (
    <Bildschirm
      titel={t('profil.titel')}
      onZurueck={() => router.back()}
      unten={
        <Knopf
          titel={t('profil.speichern')}
          deaktiviert={profil.entwurf.name.trim() === ''}
          onPress={() => {
            void speichereProfil(profil.entwurf).then(() => router.back());
          }}
          testID="profil-speichern"
        />
      }
    >
      <ProfilEditor {...profil} />
    </Bildschirm>
  );
}
