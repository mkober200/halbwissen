/**
 * Gleichstand an der Spitze (DECISIONS.md „Gleichstand an der Spitze: kein Sieger“): Hinweis in
 * der Auflösung und Text zur eigenen Wette („Gleichstand, Einsatz zurück“).
 */
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import { einsatzZurueck, istGleichstand, type Siegerwette } from '@/engine/siegerwette';
import type { Spieler, SpielerId } from '@/engine/typen';
import { Schrift } from '@/ui/Schrift';

import { spielerMitId } from './gemeinsam';

type Geklaut = Readonly<Record<SpielerId, SpielerId>> | undefined;

/**
 * Zeigt bei Gleichstand an der Spitze, dass sich die Gleichen die Chips ihrer Plätze teilen
 * (DECISIONS „Chips nach Platz“). `ohneBonus` für Spiele ohne Rangfolge (Wer von uns …?): dort
 * gibt es bei Gleichstand keinen Bonus. Ohne Gleichstand nichts.
 */
export function GleichstandHinweis({
  vorn,
  spieler,
  geklaut,
  ohneBonus = false,
}: {
  vorn: readonly SpielerId[];
  spieler: readonly Spieler[];
  geklaut?: Geklaut;
  ohneBonus?: boolean;
}) {
  const { t } = useTranslation();
  if (!istGleichstand(vorn, geklaut)) return null;
  const namen = vorn.map((id) => spielerMitId(spieler, id).name).join(', ');
  return (
    <Schrift art="textFett" testID="gleichstand">
      {ohneBonus ? t('gleichstand.hinweis', { namen }) : t('gleichstand.geteilt', { namen })}
    </Schrift>
  );
}

/** Text zur Wette in der Auflösung, oder null ohne Wette. */
export function wettText(
  t: TFunction,
  spieler: readonly Spieler[],
  wette: Siegerwette | null | undefined,
  vorn: readonly SpielerId[],
  geklaut?: Geklaut,
): string | null {
  if (!wette || wette.einsatz <= 0 || !wette.auf) return null;
  const werte = { betrag: wette.einsatz, name: spielerMitId(spieler, wette.auf).name };
  return einsatzZurueck(wette, vorn, geklaut)
    ? t('gleichstand.zurueck', werte)
    : t('siegerwette.hatGesetzt', werte);
}
