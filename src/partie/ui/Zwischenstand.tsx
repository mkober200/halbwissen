import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { type PartieZustand, veraenderung } from '@/engine/partie';
import type { SpielerId } from '@/engine/typen';
import { RETTUNGSRING } from '@/engine/scoring';
import { ZWISCHENSTAND_MS } from '@/engine/timer';
import { useKlang } from '@/ui/klang';
import { Fortschritt } from '@/ui/Banner';
import { Schrift } from '@/ui/Schrift';
import { useBandFarbe } from '@/ui/Kopfband';
import { abstand } from '@/ui/tokens';
import { BandBlock, Block, WeiterKnopf } from './gemeinsam';
import { jokerAnsage } from './Joker';
import { plaetzeNachChips, Rangliste } from './Rangliste';

/**
 * Zwischenstand (SPEC 4.4): Rangliste mit Veränderung seit der letzten Runde. Geht nach
 * 5 Sekunden von selbst weiter, jeder kann früher weitertippen. In der Pause bleibt er stehen.
 */
export function Zwischenstand({
  zustand: z,
  onWeiter,
  ich,
}: {
  zustand: PartieZustand;
  onWeiter: () => void;
  /** Lobby: der eigene Spieler; der Klang richtet sich nach den eigenen Chips. */
  ich?: SpielerId;
}) {
  const { t } = useTranslation();
  const band = useBandFarbe();
  const delta = veraenderung(z);
  const klang = useKlang();

  // Chips-Klang beim Erscheinen: am einen Handy prasseln Chips, sobald jemand gewonnen hat,
  // sonst rutschen sie weg, wenn jemand verloren hat. In der Lobby zählen die eigenen Chips.
  useEffect(() => {
    const werte = ich !== undefined ? [delta[ich] ?? 0] : Object.values(delta);
    if (werte.some((d) => d > 0)) klang('chipsPlus');
    else if (werte.some((d) => d < 0)) klang('chipsMinus');
    // Nur einmal beim Erscheinen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const ring = new Set(z.rettungsring);
  // Joker, die vor der Runde verdeckt waren, werden jetzt aufgedeckt (DECISIONS.md).
  const aufgedeckt = z.joker.runde.filter((e) => e.ziel !== undefined);
  // Wer vorn liegt, steht in Chip-Gold (wie die Siegerzeile), damit der Stand nicht grau wirkt.
  const plaetze = plaetzeNachChips(z.spieler);
  // Liegen alle gleichauf, ist niemand vorn: dann bleibt alles hell.
  const vorn = plaetze.filter((p) => p.platz === 1);
  const fuehrende = new Set(vorn.length < plaetze.length ? vorn.map((p) => p.spieler.id) : []);
  const finaleNaechstes = z.plan[z.rundeIndex + 1]?.id === 'finale';

  useEffect(() => {
    if (z.pausiert) return;
    const zeit = setTimeout(onWeiter, ZWISCHENSTAND_MS);
    return () => clearTimeout(zeit);
  }, [z.pausiert, onWeiter]);

  return (
    <Block testID="zwischenstand">
      <BandBlock>
        <Schrift art="titel" mittig accessibilityRole="header">
          {t('partie.zwischenstand')}
        </Schrift>
      </BandBlock>
      <Rangliste
        hervorheben={fuehrende}
        eintraege={plaetze.map(({ spieler, platz }) => ({
          spieler,
          platz,
          delta: delta[spieler.id],
          zusatz: ring.has(spieler.id)
            ? t('partie.rettungsring', { betrag: RETTUNGSRING })
            : undefined,
        }))}
      />
      {aufgedeckt.length > 0 ? (
        <View style={styles.joker} testID="joker-aufgedeckt">
          <Schrift art="textFett">{t('joker.aufgedeckt')}</Schrift>
          {aufgedeckt.map((e, i) => (
            <Schrift key={i}>{jokerAnsage(t, z, e)}</Schrift>
          ))}
        </View>
      ) : null}
      {!z.pausiert ? (
        <Fortschritt key={z.rundeIndex} dauerMs={ZWISCHENSTAND_MS} farbe={band.basis} />
      ) : null}
      <WeiterKnopf
        titel={finaleNaechstes ? t('partie.zumFinale') : t('partie.weiter')}
        onPress={onWeiter}
      />
    </Block>
  );
}

const styles = StyleSheet.create({ joker: { gap: abstand.xs } });
