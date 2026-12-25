import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { TIMER_MS } from '@/engine/timer';
import {
  BandBlock,
  Bereit,
  ChipDelta,
  ErgebnisKopf,
  Merkzettel,
  type RundenProps,
  Spannung,
  SpielerWahl,
  spielerMitId,
  WeiterKnopf,
  Block,
} from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { useHaptik } from '@/ui/zugang';
import { useKlang } from '@/ui/klang';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { spielSymbol } from '@/ui/symbole';
import { Timer } from '@/ui/Timer';
import { abstand } from '@/ui/tokens';
import { WUNDERTUETE } from '@/engine/scoring';
import { formatiereZahl } from '@/ui/zahlen';
import {
  gebotSperre,
  handyHalter,
  hoechstesGebot,
  naechstesGebot,
  type WundertueteAktion,
  type WundertueteZustand,
} from '../logic';

type Props = RundenProps<WundertueteZustand, WundertueteAktion>;

/**
 * Wundertüte (DECISIONS.md): Niemand weiß, was in der Tüte ist. Das Handy liegt in der Mitte,
 * alle bieten laut, und wer bietet, wird angetippt. Nach jedem Gebot läuft „Zum Ersten, zum
 * Zweiten, zum Dritten“.
 */
export function WundertueteRunde(props: Props) {
  const { zustand: z } = props;
  if (z.schritt === 'versteigerung') return <Versteigerung {...props} key={`wt-${z.index}`} />;
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key={`wt-aufloesung-${z.index}`}>
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/**
 * „Wer bietet 50?“ bzw. nach einem Gebot „Zum Ersten … Zum Zweiten … Zum Dritten …“, im Takt des
 * Countdowns. Der Aufrufer setzt `key` pro Gebot, damit die Ansage von vorn beginnt.
 */
function Ansage({
  dauer,
  laeuft,
  vorGebot,
  onVerkauft,
}: {
  dauer: number;
  laeuft: boolean;
  vorGebot?: string;
  /** Nach „Zum Dritten“: „Verkauft!“ steht da, mit noch einem Hammerschlag. */
  onVerkauft?: () => void;
}) {
  const { t } = useTranslation();
  const [ms, setMs] = useState(0);
  const bisher = useRef(0);
  useEffect(() => {
    if (!laeuft) return;
    const start = Date.now() - bisher.current;
    const takt = setInterval(() => {
      bisher.current = Date.now() - start;
      setMs(bisher.current);
    }, 200);
    return () => clearInterval(takt);
  }, [laeuft]);
  const drittel = dauer / 3;
  const stufe =
    vorGebot !== undefined ? 0 : ms < drittel ? 1 : ms < 2 * drittel ? 2 : ms < dauer ? 3 : 4;
  const text =
    vorGebot ??
    (stufe === 1
      ? t('wundertuete.zumErsten')
      : stufe === 2
        ? t('wundertuete.zumZweiten')
        : stufe === 3
          ? t('wundertuete.zumDritten')
          : t('wundertuete.verkauft'));
  // Auktionshammer bei „Zum Ersten“, „Zum Zweiten“, „Zum Dritten“ und „Verkauft!“ (die letzten
  // beiden am kräftigsten), jeder Schlag auch als kräftiger Stoß zu spüren (Wunsch des Nutzers).
  const klang = useKlang();
  const haptik = useHaptik();
  useEffect(() => {
    if (!laeuft || stufe === 0) return;
    klang(`hammer${Math.min(stufe, 3) as 1 | 2 | 3}`);
    haptik('schlag');
    if (stufe === 4) onVerkauft?.();
    // Nur beim Wechsel der Stufe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stufe]);
  return (
    <Schrift art="ueberschrift" accessibilityLiveRegion="polite" testID="wt-ansage">
      {text}
    </Schrift>
  );
}

/**
 * Nach jedem neuen Gebot ist Bieten kurz gesperrt (DECISIONS.md „Wundertüte: kurze Sperre nach
 * jedem Gebot“). In der Lobby entscheidet der Host; der Knopf zeigt die Pause nur an.
 */
export function useGebotSperre(gebotszahl: number): boolean {
  const [gesperrt, setGesperrt] = useState(false);
  const vorher = useRef(gebotszahl);
  useEffect(() => {
    const neu = gebotszahl > vorher.current;
    vorher.current = gebotszahl;
    if (!neu) return;
    setGesperrt(true);
    const zeit = setTimeout(() => setGesperrt(false), WUNDERTUETE.gebotSperreMs);
    return () => clearTimeout(zeit);
  }, [gebotszahl]);
  return gesperrt;
}

/** Das Handy liegt in der Mitte: Wer laut bietet, wird angetippt. */
function Versteigerung({ zustand: z, spieler, pausiert, senden }: Props) {
  const { t } = useTranslation();
  // Lobby: Jeder bietet mit dem eigenen Knopf, der Countdown läuft beim Host (`ablauf`).
  const lobby = useLobbyZug();
  const gebot = hoechstesGebot(z);
  const naechstes = naechstesGebot(z);
  const dauer = gebot
    ? TIMER_MS.zuschlag
    : lobby
      ? TIMER_MS.ersteGebot
      : TIMER_MS.ersteGebotEinHandy;
  // Am einen Handy: Erst bekommt der Halter dieser Tüte das Handy, dann läuft die Zeit.
  const halterId = handyHalter(z);
  const halter = halterId ? spielerMitId(spieler, halterId) : null;
  const [bereit, setBereit] = useState(lobby !== null || z.gebote.length > 0);
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  // Nach „Zum Dritten“ steht „Verkauft!“ da; dann bietet niemand mehr (Zahl der Gebote dabei).
  const [verkauftBei, setVerkauftBei] = useState<number | null>(null);
  const verkauft = verkauftBei === z.gebote.length;
  const pausiertRef = useRef(pausiert);
  pausiertRef.current = pausiert;
  const sendenRef = useRef(senden);
  sendenRef.current = senden;
  useEffect(() => {
    if (!verkauft || lobby) return;
    // Am einen Handy geht es nach „Verkauft!“ von selbst weiter; in der Lobby macht das der Host.
    const zeit = setTimeout(function weiter() {
      if (pausiertRef.current) {
        setTimeout(weiter, 300);
        return;
      }
      sendenRef.current({ typ: 'weiter' });
    }, TIMER_MS.verkauft);
    return () => clearTimeout(zeit);
  }, [verkauft, lobby]);
  const kurzGesperrt = useGebotSperre(z.gebote.length);
  const gesperrt = new Set(
    teilnehmer
      .filter((s) => verkauft || kurzGesperrt || gebotSperre(z, s.id, s.chips) !== null)
      .map((s) => s.id),
  );
  if (!bereit && halter) {
    return (
      <Bereit
        spieler={halter}
        titel={t('wundertuete.bereit', { name: halter.name })}
        oben={t('wundertuete.tueteVon', { nummer: z.index + 1, anzahl: z.tueten.length })}
        text={t('wundertuete.bereitText', { name: halter.name })}
        knopf={t('wundertuete.los')}
        onLos={() => setBereit(true)}
        deaktiviert={pausiert}
        testID="wt-bereit"
        knopfTestID="wt-los"
      />
    );
  }
  return (
    <Block testID="wt-versteigerung">
      {/* Gebot und Countdown groß auf der Farbfläche, wie beim Auktionator. */}
      <BandBlock>
        <View style={styles.zeile}>
          <View style={styles.flex}>
            <Schrift art="etikett">{t('wundertuete.versteigerung')}</Schrift>
            <Schrift art="titel" testID="wt-hoechstgebot">
              {gebot
                ? t('wundertuete.hoechstgebot', { betrag: formatiereZahl(gebot.betrag) })
                : t('wundertuete.keinGebot')}
            </Schrift>
            {gebot ? (
              <Schrift>
                {t('wundertuete.von', { name: spielerMitId(spieler, gebot.spieler).name })}
              </Schrift>
            ) : null}
            <Ansage
              key={z.gebote.length}
              dauer={dauer}
              laeuft={!pausiert}
              onVerkauft={() => setVerkauftBei(z.gebote.length)}
              vorGebot={
                gebot
                  ? undefined
                  : t('wundertuete.werBietet', { betrag: formatiereZahl(naechstes) })
              }
            />
          </View>
          <Timer
            key={z.gebote.length}
            dauerMs={dauer}
            laeuft={!pausiert}
            onAbgelaufen={
              // Mit Gebot geht es erst nach „Verkauft!“ weiter (siehe oben).
              lobby || gebot ? undefined : () => senden({ typ: 'weiter' })
            }
            groesse={64}
            gefuellt
            testID="wt-countdown"
          />
        </View>
      </BandBlock>
      {lobby ? (
        <>
          <EigenesGebot
            zustand={z}
            spieler={spieler}
            ich={lobby.ich}
            senden={senden}
            verkauft={verkauft}
          />
          <Schrift art="klein" gedaempft>
            {t('wundertuete.lobbyAnleitung')}
          </Schrift>
        </>
      ) : (
        <>
          <Schrift art="klein" gedaempft>
            {t('wundertuete.anleitung', { name: halter?.name ?? '' })}
          </Schrift>
          <SpielerWahl
            spieler={teilnehmer}
            gewaehlt={gebot?.spieler ?? null}
            onWahl={(id) => senden({ typ: 'gebot', spieler: id })}
            beschriftung={
              naechstes > WUNDERTUETE.gebotMax
                ? t('wundertuete.maxErreicht')
                : kurzGesperrt
                  ? t('wundertuete.kurzWarten')
                  : t('wundertuete.werBietet', { betrag: formatiereZahl(naechstes) })
            }
            gesperrt={gesperrt}
            zusatz={(s) =>
              s.id === gebot?.spieler
                ? t('wundertuete.bietetGerade')
                : naechstes > WUNDERTUETE.gebotMax
                  ? t('wundertuete.maxErreicht')
                  : // Nach „Verkauft!“ und in der kurzen Sperre sind alle gesperrt, aber nicht
                    // wegen zu weniger Chips (10b).
                    !verkauft && !kurzGesperrt && gesperrt.has(s.id)
                    ? t('wundertuete.zuWenig')
                    : t('wundertuete.chipsStand', { betrag: formatiereZahl(s.chips) })
            }
            raster
            testID="wt-bieter"
          />
          {gebot && !verkauft ? (
            <Knopf
              art="text"
              titel={t('wundertuete.rueckgaengig')}
              onPress={() => senden({ typ: 'rueckgaengig' })}
              testID="wt-rueckgaengig"
            />
          ) : null}
        </>
      )}
    </Block>
  );
}

/** Lobby: der eigene Knopf zum Bieten. Zuschauer haben keinen. */
function EigenesGebot({
  zustand: z,
  spieler,
  ich,
  senden,
  verkauft,
}: Pick<Props, 'zustand' | 'spieler' | 'senden'> & { ich: string | null; verkauft: boolean }) {
  const { t } = useTranslation();
  const selbst = spieler.find((s) => s.id === ich);
  const kurzGesperrt = useGebotSperre(z.gebote.length);
  if (!selbst || !z.teilnehmer.includes(selbst.id)) return null;
  const sperre = gebotSperre(z, selbst.id, selbst.chips);
  const betrag = formatiereZahl(naechstesGebot(z));
  const titel =
    sperre === 'schon-hoechstes'
      ? t('wundertuete.lobbyVorn')
      : sperre === 'hoechstgebot-erreicht'
        ? t('wundertuete.maxErreicht')
        : sperre === 'zu-wenig-chips'
          ? t('wundertuete.lobbyZuWenig', { betrag })
          : kurzGesperrt
            ? t('wundertuete.kurzWarten')
            : t('wundertuete.lobbyBieten', { betrag });
  return (
    <Knopf
      titel={titel}
      onPress={() => senden({ typ: 'gebot', spieler: selbst.id })}
      deaktiviert={verkauft || sperre !== null || kurzGesperrt}
      testID="wt-bieten"
    />
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const e = z.ergebnisse[z.ergebnisse.length - 1];
  if (!e) return null;
  const letzte = z.index + 1 >= z.tueten.length;
  const kaeufer = e.kaeufer ? spielerMitId(spieler, e.kaeufer) : null;
  return (
    <Block testID="aufloesung">
      <ErgebnisKopf
        symbol={spielSymbol.wundertuete}
        wert={t('wundertuete.warenDrin', { betrag: formatiereZahl(e.drin) })}
        klein
      />
      {kaeufer ? (
        <SpielerZeile
          name={kaeufer.name}
          avatar={kaeufer.avatar}
          zusatz={t('wundertuete.gekauft', { name: kaeufer.name, preis: formatiereZahl(e.preis) })}
          hinten={<ChipDelta betrag={e.chips[kaeufer.id] ?? 0} spieler={kaeufer.id} />}
          hervorgehoben
        />
      ) : (
        <Merkzettel text={t('wundertuete.keinerGeboten')} />
      )}
      <WeiterKnopf
        titel={letzte ? undefined : t('wundertuete.naechsteTuete')}
        onPress={() => senden({ typ: 'weiter' })}
      />
    </Block>
  );
}

const styles = StyleSheet.create({
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
});
