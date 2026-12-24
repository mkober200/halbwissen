import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { StyleProp, ViewStyle } from 'react-native';

import { Knopf, type KnopfArt } from '../ui/Knopf';
import { symbol } from '../ui/symbole';
import { ErklaerVideo } from './ErklaerVideo';
import { erklaervideo } from './videos';

/**
 * Knopf „Erklärung ansehen“ (DECISIONS.md „Erklärvideos zu den Spielen“): öffnet das
 * Erklärvideo eines Spiels. Ohne Video für dieses Spiel zeigt er nichts.
 */
export function ErklaerKnopf({
  id,
  titel,
  name,
  art = 'text',
  style,
  onFuerAlle,
}: {
  id: string;
  /** Beschriftung; ohne Angabe „Erklärung ansehen“. */
  titel?: string;
  /** Spielname, steht oben im Abspieler. */
  name: string;
  art?: KnopfArt;
  style?: StyleProp<ViewStyle>;
  /**
   * Lobby, Spielleitung: Der Knopf startet das Video auf allen Handys statt nur hier
   * (DECISIONS.md „Erklärvideo vor dem Spiel“). Aufgehen tut es dann bei allen gleich.
   */
  onFuerAlle?: () => void;
}) {
  const { t } = useTranslation();
  const [offen, setOffen] = useState(false);
  const video = erklaervideo(id);
  if (!video) return null;
  return (
    <>
      <Knopf
        titel={titel ?? (onFuerAlle ? t('erklaerung.fuerAlle') : t('erklaerung.ansehen'))}
        beschriftung={
          onFuerAlle
            ? t('erklaerung.fuerAlleBeschriftung', { name })
            : t('erklaerung.ansehenFuer', { name })
        }
        art={art}
        symbol={symbol.spielen}
        kompakt
        onPress={() => (onFuerAlle ? onFuerAlle() : setOffen(true))}
        style={style}
        testID={onFuerAlle ? `erklaerung-alle-${id}` : `erklaerung-${id}`}
      />
      <ErklaerVideo
        video={video}
        titel={name}
        sichtbar={offen}
        onSchliessen={() => setOffen(false)}
      />
    </>
  );
}
