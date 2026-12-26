import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutRectangle, StyleSheet, View } from 'react-native';

import { chipsWaehrendDiebstahl, diebeImZwischenstand } from '@/engine/joker';
import { type PartieZustand, veraenderung } from '@/engine/partie';
import type { SpielerId } from '@/engine/typen';
import { RETTUNGSRING } from '@/engine/scoring';
import { ZWISCHENSTAND_MS } from '@/engine/timer';
import { useKlang } from '@/ui/klang';
import { useBewegungReduziert } from '@/ui/zugang';
import { Fortschritt } from '@/ui/Banner';
import { Schrift } from '@/ui/Schrift';
import { useBandFarbe } from '@/ui/Kopfband';
import { abstand } from '@/ui/tokens';
import { BandBlock, Block, WeiterKnopf } from './gemeinsam';
import { ChaosWirkung } from './ChaosRunde';
import { jokerAnsage } from './Joker';
import { PostenKontext } from './PostenKontext';
import { plaetzeNachChips, Rangliste } from './Rangliste';
import { TaschendiebSzene } from './Taschendieb';

/**
 * Zwischenstand (SPEC 4.4): Rangliste mit Veränderung seit der letzten Runde. Geht nach
 * 5 Sekunden von selbst weiter, jeder kann früher weitertippen. In der Pause bleibt er stehen.
 */
export function Zwischenstand({
  zustand: z,
  onWeiter,
  ich,
  dauerMs = ZWISCHENSTAND_MS,
}: {
  zustand: PartieZustand;
  onWeiter: () => void;
  /** So lange steht der Zwischenstand; in der Lobby länger (`ZWISCHENSTAND_LOBBY_MS`). */
  dauerMs?: number;
  /** Lobby: der eigene Spieler; der Klang richtet sich nach den eigenen Chips. */
  ich?: SpielerId;
}) {
  const { t } = useTranslation();
  const band = useBandFarbe();
  const klang = useKlang();
  // Taschendieb (DECISIONS.md „Taschendieb: Szene im Zwischenstand“): Erst stehen die Chips aus dem
  // Spiel da, dann holt sich jeder Dieb seine Beute. Mit „Bewegung reduzieren“ gleich das Ende.
  const reduziert = useBewegungReduziert();
  const diebe = diebeImZwischenstand(z);
  const alleSchritte = diebe.length * 2;
  const [schritte, setSchritte] = useState(reduziert ? alleSchritte : 0);
  // Die Szene endet erst, wenn auch die letzte Figur verschwunden ist.
  const [szeneVorbei, setSzeneVorbei] = useState(reduziert || alleSchritte === 0);
  const szeneLaeuft = !szeneVorbei;
  const [lagen, setLagen] = useState<Record<SpielerId, LayoutRectangle>>({});
  const [breite, setBreite] = useState(0);
  const endChips = Object.fromEntries(z.spieler.map((s) => [s.id, s.chips]));
  const zeigeChips = (n: number) => chipsWaehrendDiebstahl(endChips, diebe, n);
  const jetzt = zeigeChips(schritte);
  const spieler = z.spieler.map((s) => ({ ...s, chips: jetzt[s.id] ?? s.chips }));
  const endDelta = veraenderung(z);
  const delta = Object.fromEntries(
    z.spieler.map((s) => [s.id, (endDelta[s.id] ?? 0) - (s.chips - (jetzt[s.id] ?? s.chips))]),
  );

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
  // Ein Diebstahl steht erst als Satz da, wenn die Figur mit der Beute zurück ist.
  const fertigeDiebe = new Set(diebe.slice(0, Math.floor(schritte / 2)).map((d) => d.dieb));
  const aufgedeckt = z.joker.runde.filter(
    (e) =>
      e.ziel !== undefined &&
      (e.typ !== 'taschendieb' ||
        !diebe.some((d) => d.dieb === e.spieler) ||
        fertigeDiebe.has(e.spieler)),
  );
  // Wer vorn liegt, steht in Chip-Gold (wie die Siegerzeile), damit der Stand nicht grau wirkt.
  // Während der Szene bleibt die Reihenfolge wie direkt nach dem Spiel, damit niemand springt.
  // Auch Plätze und Gold bleiben bis zum Ende der Szene, dann ordnet sich die Liste neu.
  const ordnung = plaetzeNachChips(
    szeneLaeuft
      ? z.spieler.map((s) => ({ ...s, chips: zeigeChips(0)[s.id] ?? s.chips }))
      : z.spieler,
  );
  const plaetze = ordnung.map((p) => ({
    spieler: spieler.find((s) => s.id === p.spieler.id)!,
    platz: p.platz,
  }));
  // Liegen alle gleichauf, ist niemand vorn: dann bleibt alles hell.
  const vorn = plaetze.filter((p) => p.platz === 1);
  const fuehrende = new Set(vorn.length < plaetze.length ? vorn.map((p) => p.spieler.id) : []);
  const finaleNaechstes = z.plan[z.rundeIndex + 1]?.id === 'finale';

  // Die Uhr läuft erst, wenn alle Diebe zurück sind.
  useEffect(() => {
    if (z.pausiert || szeneLaeuft) return;
    const zeit = setTimeout(onWeiter, dauerMs);
    return () => clearTimeout(zeit);
  }, [z.pausiert, szeneLaeuft, onWeiter, dauerMs]);

  return (
    // Im Zwischenstand steht kein „!“ neben den Chips. Läuft das Spiel danach weiter (Zwischenstand
    // mitten im Spiel), gilt die Runde hier noch: Ohne diese Zeile stünde in der ersten Runde unter
    // der Rangliste der Satz „Tippe auf das „!“ …“, obwohl es keines gibt (Prüfung 25.12.2026).
    <PostenKontext.Provider value={null}>
      <Block testID="zwischenstand">
        <BandBlock>
          <Schrift art="titel" mittig accessibilityRole="header">
            {t('partie.zwischenstand')}
          </Schrift>
        </BandBlock>
        <View testID="zwischenstand-liste" onLayout={(e) => setBreite(e.nativeEvent.layout.width)}>
          <Rangliste
            hervorheben={fuehrende}
            onZeileLayout={
              diebe.length > 0
                ? (id, lage) =>
                    setLagen((alt) =>
                      alt[id]?.y === lage.y && alt[id]?.height === lage.height
                        ? alt
                        : { ...alt, [id]: lage },
                    )
                : undefined
            }
            eintraege={plaetze.map(({ spieler, platz }) => ({
              spieler,
              platz,
              delta: delta[spieler.id],
              zusatz: ring.has(spieler.id)
                ? t('partie.rettungsring', { betrag: RETTUNGSRING })
                : undefined,
            }))}
          />
          {szeneLaeuft && !reduziert ? (
            <TaschendiebSzene
              liste={diebe}
              spieler={z.spieler}
              lagen={lagen}
              breite={breite}
              onSchritt={(n) => setSchritte((alt) => Math.max(alt, n))}
              onFertig={() => {
                setSchritte(alleSchritte);
                setSzeneVorbei(true);
              }}
            />
          ) : null}
        </View>
        {/* Chaos-Runde: was die Sonderregel jedem gebracht hat (DECISIONS.md „Chaos-Runde“). */}
        <ChaosWirkung zustand={z} />
        {aufgedeckt.length > 0 ? (
          <View style={styles.joker} testID="joker-aufgedeckt">
            <Schrift art="textFett">{t('joker.aufgedeckt')}</Schrift>
            {aufgedeckt.map((e, i) => (
              <Schrift key={i}>{jokerAnsage(t, z, e)}</Schrift>
            ))}
          </View>
        ) : null}
        {!z.pausiert && !szeneLaeuft ? (
          <Fortschritt key={z.rundeIndex} dauerMs={dauerMs} farbe={band.basis} />
        ) : null}
        <WeiterKnopf
          sofort
          titel={finaleNaechstes ? t('partie.zumFinale') : t('partie.weiter')}
          // Ein Tipp während der Szene springt zur Aufdeckung, statt sie zu überspringen: Sonst
          // sähe niemand, wer wen bestohlen hat (Durchspieltest 10b). Erst der nächste geht weiter.
          onPress={
            szeneLaeuft
              ? () => {
                  setSchritte(alleSchritte);
                  setSzeneVorbei(true);
                }
              : onWeiter
          }
        />
      </Block>
    </PostenKontext.Provider>
  );
}

const styles = StyleSheet.create({ joker: { gap: abstand.xs } });
