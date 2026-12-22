import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { TIMER_MS } from '@/engine/timer';
import {
  BandBlock,
  ChipDelta,
  ErgebnisKopf,
  Merkzettel,
  type RundenProps,
  Spannung,
  SpielerWahl,
  spielerMitId,
  WeiterKnopf,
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
}: {
  dauer: number;
  laeuft: boolean;
  vorGebot?: string;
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
  const stufe = vorGebot !== undefined ? 0 : ms < drittel ? 1 : ms < 2 * drittel ? 2 : 3;
  const text =
    vorGebot ??
    (stufe === 1
      ? t('wundertuete.zumErsten')
      : stufe === 2
        ? t('wundertuete.zumZweiten')
        : t('wundertuete.zumDritten'));
  // Auktionshammer bei „Zum Ersten“, „Zum Zweiten“ und „Zum Dritten“ (am kräftigsten), jeder
  // Schlag auch als kräftiger Stoß zu spüren (Wunsch des Nutzers 22.12.).
  const klang = useKlang();
  const haptik = useHaptik();
  useEffect(() => {
    if (!laeuft || stufe === 0) return;
    klang(`hammer${stufe as 1 | 2 | 3}`);
    haptik('schlag');
    // Nur beim Wechsel der Stufe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stufe]);
  return (
    <Schrift art="ueberschrift" accessibilityLiveRegion="polite" testID="wt-ansage">
      {text}
    </Schrift>
  );
}

/** Das Handy liegt in der Mitte: Wer laut bietet, wird angetippt. */
function Versteigerung({ zustand: z, spieler, pausiert, senden }: Props) {
  const { t } = useTranslation();
  // Lobby: Jeder bietet mit dem eigenen Knopf, der Countdown läuft beim Host (`ablauf`).
  const lobby = useLobbyZug();
  const gebot = hoechstesGebot(z);
  const naechstes = naechstesGebot(z);
  const dauer = gebot ? TIMER_MS.zuschlag : TIMER_MS.ersteGebot;
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  const gesperrt = new Set(
    teilnehmer.filter((s) => gebotSperre(z, s.id, s.chips) !== null).map((s) => s.id),
  );
  return (
    <View style={styles.block} testID="wt-versteigerung">
      {/* Gebot und Countdown groß auf der Farbfläche, wie beim Auktionator. */}
      <BandBlock>
        <View style={styles.zeile}>
          <View style={styles.flex}>
            <Schrift art="etikett">
              {t('wundertuete.versteigerung', { nummer: z.index + 1, anzahl: z.tueten.length })}
            </Schrift>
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
            onAbgelaufen={lobby ? undefined : () => senden({ typ: 'weiter' })}
            groesse={64}
            gefuellt
            testID="wt-countdown"
          />
        </View>
      </BandBlock>
      {lobby ? (
        <>
          <EigenesGebot zustand={z} spieler={spieler} ich={lobby.ich} senden={senden} />
          <Schrift art="klein" gedaempft>
            {t('wundertuete.lobbyAnleitung')}
          </Schrift>
        </>
      ) : (
        <>
          <Schrift art="klein" gedaempft>
            {t('wundertuete.anleitung')}
          </Schrift>
          <SpielerWahl
            spieler={teilnehmer}
            gewaehlt={gebot?.spieler ?? null}
            onWahl={(id) => senden({ typ: 'gebot', spieler: id })}
            beschriftung={
              naechstes > WUNDERTUETE.gebotMax
                ? t('wundertuete.maxErreicht')
                : t('wundertuete.werBietet', { betrag: formatiereZahl(naechstes) })
            }
            gesperrt={gesperrt}
            zusatz={(s) =>
              s.id === gebot?.spieler
                ? t('wundertuete.bietetGerade')
                : naechstes > WUNDERTUETE.gebotMax
                  ? t('wundertuete.maxErreicht')
                  : gesperrt.has(s.id)
                    ? t('wundertuete.zuWenig')
                    : t('wundertuete.chipsStand', { betrag: formatiereZahl(s.chips) })
            }
            raster
            testID="wt-bieter"
          />
          {gebot ? (
            <Knopf
              art="text"
              titel={t('wundertuete.rueckgaengig')}
              onPress={() => senden({ typ: 'rueckgaengig' })}
              testID="wt-rueckgaengig"
            />
          ) : null}
        </>
      )}
    </View>
  );
}

/** Lobby: der eigene Knopf zum Bieten. Zuschauer haben keinen. */
function EigenesGebot({
  zustand: z,
  spieler,
  ich,
  senden,
}: Pick<Props, 'zustand' | 'spieler' | 'senden'> & { ich: string | null }) {
  const { t } = useTranslation();
  const selbst = spieler.find((s) => s.id === ich);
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
          : t('wundertuete.lobbyBieten', { betrag });
  return (
    <Knopf
      titel={titel}
      onPress={() => senden({ typ: 'gebot', spieler: selbst.id })}
      deaktiviert={sperre !== null}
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
    <View style={styles.block} testID="aufloesung">
      <ErgebnisKopf
        symbol={spielSymbol.wundertuete}
        oben={t('wundertuete.tuete', { nummer: z.index + 1, anzahl: z.tueten.length })}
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
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
});
