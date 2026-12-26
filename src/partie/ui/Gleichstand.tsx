/**
 * Gleichstand an der Spitze (DECISIONS.md „Gleichstand an der Spitze: kein Sieger“): Hinweis in
 * der Auflösung und Text zur eigenen Wette („Gleichstand, Einsatz zurück“).
 */
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { einsatzZurueck, istGleichstand, type Siegerwette } from '@/engine/siegerwette';
import type { Spieler, SpielerId } from '@/engine/typen';
import { ENGE_MAX, useEnge } from '@/ui/enge';
import { Schrift } from '@/ui/Schrift';
import { schriftfamilie } from '@/ui/tokens';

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
  ohneNamen = false,
}: {
  vorn: readonly SpielerId[];
  spieler: readonly Spieler[];
  geklaut?: Geklaut;
  ohneBonus?: boolean;
  /**
   * Die Namen stehen schon in der Überschrift darüber: Der Hinweis nennt sie nicht noch einmal
   * (DECISIONS.md „Kleinstes Android-Handy: Knöpfe ganz im Bild“).
   */
  ohneNamen?: boolean;
}) {
  const { t } = useTranslation();
  // Passt der Bildschirm nicht, steht der Hinweis in einem kurzen Satz da.
  const enge = useEnge();
  if (!istGleichstand(vorn, geklaut)) return null;
  const namen = vorn.map((id) => spielerMitId(spieler, id).name).join(', ');
  const text = ohneBonus
    ? t(enge >= 1 ? 'gleichstand.hinweisKurz' : 'gleichstand.hinweis', { namen })
    : ohneNamen
      ? t('gleichstand.geteiltOhneNamen')
      : t(enge >= 1 ? 'gleichstand.geteiltKurz' : 'gleichstand.geteilt', { namen });
  return (
    <Schrift art={enge >= ENGE_MAX ? 'klein' : 'textFett'} style={styles.fett} testID="gleichstand">
      {text}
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

const styles = StyleSheet.create({ fett: { fontFamily: schriftfamilie.textFett } });
