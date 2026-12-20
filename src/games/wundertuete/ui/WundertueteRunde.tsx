import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { TIMER_MS } from '@/engine/timer';
import type { SpielerId } from '@/engine/typen';
import {
  ChipDelta,
  FrageKopf,
  Reihum,
  type RundenProps,
  Spannung,
  SpielerWahl,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, spielSymbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand } from '@/ui/tokens';
import { formatiereZahl } from '@/ui/zahlen';
import {
  gebotSperre,
  hoechstesGebot,
  naechstesGebot,
  wundertuete,
  type WundertueteAktion,
  type WundertueteZustand,
} from '../logic';

type Props = RundenProps<WundertueteZustand, WundertueteAktion>;

/**
 * Wundertüte (DECISIONS.md): Reihum schaut jeder geheim auf seinen Hinweis. Dann liegt das
 * Handy in der Mitte, alle bieten laut, und wer bietet, wird angetippt. Nach jedem Gebot läuft
 * „Zum Ersten, zum Zweiten, zum Dritten“.
 */
export function WundertueteRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const am = wundertuete.schritt(z).offen[0];

  if (z.schritt === 'hinweis' && am) {
    return (
      <Reihum
        key={`wt-hinweis-${z.index}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={TIMER_MS.hinweis}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Hinweis {...props} wer={am} />
      </Reihum>
    );
  }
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

/** Nur ansehen: Die Wissenden sehen den Inhalt, alle anderen „Kein Hinweis“. */
function Hinweis({ zustand: z, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const tuete = z.tueten[z.index];
  if (!tuete) return null;
  const weiss = tuete.wissende.includes(wer);
  const Symbol = spielSymbol.wundertuete;
  return (
    <View style={styles.block}>
      <Schrift art="etikett" gedaempft>
        {t('wundertuete.tuete', { nummer: z.index + 1, anzahl: z.tueten.length })}
      </Schrift>
      <View style={styles.mitte}>
        <Symbol size={56} color={farben.text} weight={SYMBOL_GEWICHT} />
        <Schrift art="titel" mittig testID="wt-hinweis">
          {weiss
            ? t('wundertuete.drinSind', { betrag: formatiereZahl(tuete.inhalt) })
            : t('wundertuete.keinHinweis')}
        </Schrift>
        <Schrift mittig gedaempft>
          {weiss ? t('wundertuete.wissendText') : t('wundertuete.keinHinweisText')}
        </Schrift>
      </View>
      <Knopf
        titel={t('wundertuete.gesehen')}
        onPress={() => senden({ typ: 'angesehen', spieler: wer })}
        testID="wt-gesehen"
      />
    </View>
  );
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
  const text =
    vorGebot ??
    (ms < drittel
      ? t('wundertuete.zumErsten')
      : ms < 2 * drittel
        ? t('wundertuete.zumZweiten')
        : t('wundertuete.zumDritten'));
  return (
    <Schrift art="ueberschrift" accessibilityLiveRegion="polite" testID="wt-ansage">
      {text}
    </Schrift>
  );
}

/** Das Handy liegt in der Mitte: Wer laut bietet, wird angetippt. */
function Versteigerung({ zustand: z, spieler, pausiert, senden }: Props) {
  const { t } = useTranslation();
  const gebot = hoechstesGebot(z);
  const naechstes = naechstesGebot(z);
  const dauer = gebot ? TIMER_MS.zuschlag : TIMER_MS.ersteGebot;
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  const gesperrt = new Set(
    teilnehmer.filter((s) => gebotSperre(z, s.id, s.chips) !== null).map((s) => s.id),
  );
  return (
    <View style={styles.block} testID="wt-versteigerung">
      <FrageKopf
        oben={t('wundertuete.versteigerung', { nummer: z.index + 1, anzahl: z.tueten.length })}
        frage={t('wundertuete.anleitung')}
        kompakt
      />
      <View style={styles.zeile}>
        <View style={styles.flex}>
          <Schrift art="titel" testID="wt-hoechstgebot">
            {gebot
              ? t('wundertuete.hoechstgebot', { betrag: formatiereZahl(gebot.betrag) })
              : t('wundertuete.keinGebot')}
          </Schrift>
          {gebot ? (
            <Schrift gedaempft>
              {t('wundertuete.von', { name: spielerMitId(spieler, gebot.spieler).name })}
            </Schrift>
          ) : null}
          <Ansage
            key={z.gebote.length}
            dauer={dauer}
            laeuft={!pausiert}
            vorGebot={
              gebot ? undefined : t('wundertuete.werBietet', { betrag: formatiereZahl(naechstes) })
            }
          />
        </View>
        <Timer
          key={z.gebote.length}
          dauerMs={dauer}
          laeuft={!pausiert}
          onAbgelaufen={() => senden({ typ: 'weiter' })}
          groesse={64}
          testID="wt-countdown"
        />
      </View>
      <SpielerWahl
        spieler={teilnehmer}
        gewaehlt={gebot?.spieler ?? null}
        onWahl={(id) => senden({ typ: 'gebot', spieler: id })}
        beschriftung={t('wundertuete.werBietet', { betrag: formatiereZahl(naechstes) })}
        gesperrt={gesperrt}
        zusatz={(s) =>
          s.id === gebot?.spieler
            ? t('wundertuete.bietetGerade')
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
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const e = z.ergebnisse[z.ergebnisse.length - 1];
  if (!e) return null;
  const letzte = z.index + 1 >= z.tueten.length;
  const kaeufer = e.kaeufer ? spielerMitId(spieler, e.kaeufer) : null;
  // Wer gekauft hat, steht nur einmal da, auch wenn er Bescheid wusste.
  const andereKenner = e.kenner.filter((id) => id !== e.kaeufer);
  const kaeuferWusste = e.kaeufer !== null && e.kenner.includes(e.kaeufer);
  return (
    <View style={styles.block} testID="aufloesung">
      <Schrift art="etikett" gedaempft>
        {t('wundertuete.tuete', { nummer: z.index + 1, anzahl: z.tueten.length })}
      </Schrift>
      <Schrift art="titel" accessibilityRole="header">
        {t('wundertuete.warenDrin', { betrag: formatiereZahl(e.drin) })}
      </Schrift>
      {kaeufer ? (
        <>
          <SpielerZeile
            name={kaeufer.name}
            avatar={kaeufer.avatar}
            zusatz={
              t('wundertuete.gekauft', { name: kaeufer.name, preis: formatiereZahl(e.preis) }) +
              (kaeuferWusste ? ` ${t('wundertuete.kaeuferWusste')}` : '')
            }
            hinten={<ChipDelta betrag={e.chips[kaeufer.id] ?? 0} spieler={kaeufer.id} />}
            hervorgehoben
          />
          {e.preis > e.drin ? <Schrift>{t('wundertuete.zuTeuer')}</Schrift> : null}
        </>
      ) : (
        <Schrift>{t('wundertuete.keinerGeboten')}</Schrift>
      )}
      {andereKenner.length > 0 ? (
        <Schrift art="textFett">
          {kaeuferWusste ? t('wundertuete.auchGewusst') : t('wundertuete.gewusst')}
        </Schrift>
      ) : null}
      {andereKenner.map((id) => {
        const s = spielerMitId(spieler, id);
        return (
          <SpielerZeile
            key={id}
            name={s.name}
            avatar={s.avatar}
            zusatz={t('wundertuete.wusste')}
            hinten={<ChipDelta betrag={e.chips[id] ?? 0} spieler={id} />}
          />
        );
      })}
      <WeiterKnopf
        titel={letzte ? undefined : t('wundertuete.naechsteTuete')}
        onPress={() => senden({ typ: 'weiter' })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  mitte: { alignItems: 'center', gap: abstand.m, paddingVertical: abstand.l },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
});
