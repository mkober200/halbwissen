import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Knopf } from '@/ui/Knopf';
import { symbol } from '@/ui/symbole';

/**
 * Knöpfe des Startbildschirms. In Phase 1 nur „Einstellungen“ (DECISIONS.md: nur fertige Knöpfe).
 * „Spiel starten“ kommt in Phase 2, „Spiele“ und „Gruppen“ in Phase 7.
 */
export function StartKnoepfe() {
  const { t } = useTranslation();
  return (
    <Knopf
      art="zweit"
      titel={t('start.einstellungen')}
      symbol={symbol.einstellungen}
      onPress={() => router.push('/einstellungen')}
      testID="start-einstellungen"
    />
  );
}
