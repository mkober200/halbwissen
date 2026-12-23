import { useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { DER_TOPF } from '@/engine/scoring';
import type { SpielerId } from '@/engine/typen';
import {
  BandBlock,
  ChipDelta,
  ErgebnisKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
  Zeilen,
  Block,
} from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { WettEinsatz } from '@/partie/ui/WettEinsatz';
import { useBandFarbe } from '@/ui/Kopfband';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { SpielChip } from '@/ui/SpielChip';
import { useTheme } from '@/ui/theme';
import { abstand, radius } from '@/ui/tokens';
import { formatiereZahl } from '@/ui/zahlen';
import { ansicht, bisher, derTopf, type DerTopfAktion, type DerTopfZustand } from '../logic';

type Props = RundenProps<DerTopfZustand, DerTopfAktion>;

/**
 * Der Topf (DECISIONS.md „Der Topf: Ablauf und Sonderfälle“): verdeckt einzahlen, nach jeder
 * Runde nur die Summe, am Ende wer wie viel gab und die Chips.
 */
export function DerTopfRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const lobby = useLobbyZug();
  const schritt = derTopf.schritt(z);
  if (z.schritt === 'einzahlen') {
    if (lobby) {
      const ich = lobby.ich;
      // Wie in den anderen Spielen „Du bist dran“ mit der Uhr des Hosts (Lobby-Test 23.12.:
      // vorher lief die Zeit ab, ohne dass eine Uhr zu sehen war).
      return ich && schritt.offen.includes(ich) ? (
        <Reihum
          key={schritt.name}
          spieler={spielerMitId(spieler, ich)}
          geheim
          timerMs={schritt.timerMs}
          pausiert={pausiert}
          onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: ich })}
        >
          <Einzahlen {...props} wer={ich} />
        </Reihum>
      ) : (
        <Warten {...props} />
      );
    }
    const am = schritt.offen[0];
    if (!am) return null;
    return (
      <Reihum
        key={schritt.name}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Einzahlen {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'topf') return <Topf key={schritt.name} {...props} />;
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key={schritt.name}>
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

function Einzahlen(props: Props & { wer: SpielerId }) {
  const { zustand: z, spieler, pausiert, senden, wer } = props;
  const { t } = useTranslation();
  const offen = ansicht(z);
  // Chips gibt es erst am Ende; was man bisher bekommen und gegeben hat, zählt schon mit.
  const chips = Math.max(0, spielerMitId(spieler, wer).chips + bisher(z, wer));
  const [betrag, setBetrag] = useState<number>(
    Math.min(DER_TOPF.vorwahl, Math.floor(chips / DER_TOPF.schritt) * DER_TOPF.schritt),
  );
  return (
    <Block eng>
      <Schrift art="etikett" gedaempft>
        {rundenText(t, offen)}
      </Schrift>
      <Schrift art="ueberschrift">{t('derTopf.wieViel')}</Schrift>
      <Schrift art="klein" gedaempft>
        {t('derTopf.regel')}
      </Schrift>
      <WettEinsatz
        titel={t('derTopf.einzahlen')}
        chips={chips}
        wert={betrag}
        onAendern={setBetrag}
        testID="topf-einsatz"
      />
      <Knopf
        titel={
          betrag > 0 ? t('derTopf.geben', { betrag: formatiereZahl(betrag) }) : t('derTopf.nichts')
        }
        deaktiviert={pausiert}
        onPress={() => senden({ typ: 'einzahlen', spieler: wer, betrag })}
        testID="topf-geben"
      />
    </Block>
  );
}

/** „Runde 1 von 3“, bei nur einer Runde (seit 21.12.) schlicht „Eine Runde“. */
export function rundenText(t: TFunction, a: { runde: number; anzahl: number }): string {
  return a.anzahl > 1
    ? t('derTopf.oben', { nummer: a.runde, anzahl: a.anzahl })
    : t('derTopf.eineRunde');
}

/** Lobby: Wer schon gegeben hat, wartet auf die anderen. */
function Warten({ zustand: z }: Props) {
  const { t } = useTranslation();
  const offen = ansicht(z);
  return (
    <Block eng>
      <BandBlock>
        <Schrift art="etikett">{rundenText(t, offen)}</Schrift>
        <Schrift art="ueberschrift">{t('derTopf.warten')}</Schrift>
      </BandBlock>
      <Schrift art="klein" gedaempft mittig>
        {t('derTopf.regel')}
      </Schrift>
    </Block>
  );
}

/** Eine Zeile der Topf-Rechnung. */
function Posten({
  text,
  betrag,
  hervor = false,
}: {
  text: string;
  betrag: number;
  hervor?: boolean;
}) {
  const { farben } = useTheme();
  const band = useBandFarbe();
  return (
    <View
      style={[
        styles.posten,
        { borderColor: hervor ? band.basis : farben.linien, backgroundColor: farben.flaeche },
        hervor && styles.postenHervor,
      ]}
    >
      <Schrift art={hervor ? 'textFett' : 'text'} style={styles.flex}>
        {text}
      </Schrift>
      <SpielChip groesse={22} />
      <Schrift art="ueberschrift">{formatiereZahl(betrag)}</Schrift>
    </View>
  );
}

/** Nach jeder Runde: nur die Summe, verdoppelt, Anteil pro Kopf. */
function Topf({ zustand: z, senden }: Props) {
  const { t } = useTranslation();
  const offen = ansicht(z);
  const r = offen.runden[offen.runden.length - 1];
  if (!r) return null;
  return (
    <Block eng testID="topf-runde">
      <ErgebnisKopf
        oben={rundenText(t, offen)}
        wert={t('derTopf.jederBekommt', { betrag: formatiereZahl(r.anteil) })}
        klein
        testID="topf-summe"
      />
      <View style={styles.rechnung}>
        <Posten text={t('derTopf.eingezahlt')} betrag={r.summe} />
        <Posten text={t('derTopf.verdoppelt')} betrag={r.topf} />
        <Posten text={t('derTopf.jeder', { anzahl: r.spieler.length })} betrag={r.anteil} hervor />
      </View>
      <Schrift art="klein" gedaempft mittig>
        {t(offen.runde < offen.anzahl ? 'derTopf.reden' : 'derTopf.gleichAufloesung')}
      </Schrift>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}

/** Am Ende: wer in jeder Runde wie viel gab, und die Chips. */
function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const offen = ansicht(z);
  const gesamt = (id: SpielerId) =>
    offen.runden.reduce(
      (s, r, i) => s + (r.spieler.includes(id) ? (offen.beitraege[i]?.[id] ?? 0) : 0),
      0,
    );
  const reihe = [...z.teilnehmer].sort((a, b) => gesamt(b) - gesamt(a));
  const summe = offen.runden.reduce((s, r) => s + r.summe, 0);
  return (
    <Block eng testID="aufloesung">
      <ErgebnisKopf
        oben={t('derTopf.zusammen')}
        wert={t('derTopf.imTopf', { betrag: formatiereZahl(summe) })}
        klein
        testID="topf-ergebnis"
      />
      <Zeilen>
        {reihe.map((id) => {
          const p = spielerMitId(spieler, id);
          const beitraege = offen.runden.map((r, i) =>
            r.spieler.includes(id) ? formatiereZahl(offen.beitraege[i]?.[id] ?? 0) : '–',
          );
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={t('derTopf.zeile', { betraege: beitraege.join(' · ') })}
              hinten={<ChipDelta betrag={offen.chips[id] ?? 0} spieler={id} />}
              hervorgehoben={(offen.chips[id] ?? 0) > 0}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  rechnung: { gap: abstand.xs },
  posten: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.xs,
    borderWidth: 2,
    borderRadius: radius.kachel - 4,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
  },
  postenHervor: { borderWidth: 3 },
});
