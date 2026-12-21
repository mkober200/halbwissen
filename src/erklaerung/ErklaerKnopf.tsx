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
}: {
  id: string;
  /** Beschriftung; ohne Angabe „Erklärung ansehen“. */
  titel?: string;
  /** Spielname, steht oben im Abspieler. */
  name: string;
  art?: KnopfArt;
  style?: StyleProp<ViewStyle>;
}) {
  const { t } = useTranslation();
  const [offen, setOffen] = useState(false);
  const video = erklaervideo(id);
  if (!video) return null;
  return (
    <>
      <Knopf
        titel={titel ?? t('erklaerung.ansehen')}
        beschriftung={t('erklaerung.ansehenFuer', { name })}
        art={art}
        symbol={symbol.spielen}
        kompakt
        onPress={() => setOffen(true)}
        style={style}
        testID={`erklaerung-${id}`}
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
