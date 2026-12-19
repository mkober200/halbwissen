import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { SICHERHEIT_MAX, SICHERHEIT_VORWAHL, SICHERHEIT_WERT } from '@/engine/scoring';
import { TIMER_MS } from '@/engine/timer';
import type { SpielerId } from '@/engine/typen';
import {
  ChipDelta,
  FrageKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Auswahl } from '@/ui/Auswahl';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand } from '@/ui/tokens';
import { wahrOderUnsinn, type WahrOderUnsinnAktion, type WahrOderUnsinnZustand } from '../logic';

type Props = RundenProps<WahrOderUnsinnZustand, WahrOderUnsinnAktion>;

const SICHERHEITEN = Array.from({ length: SICHERHEIT_MAX + 1 }, (_, i) => String(i));

/**
 * Wahr oder Unsinn (SPEC 6.6, DECISIONS.md): Jeder beantwortet seine Behauptung offen auf
 * einem Bildschirm, Urteil und Sicherheit zusammen. Danach kurz die Auflösung.
 */
export function WahrOderUnsinnRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const am = wahrOderUnsinn.schritt(z).offen[0];
  const aufgabe = z.aufgaben[z.index];
  if (!aufgabe) return null;

  if (z.schritt === 'antworten' && am) {
    return (
      <Reihum
        key={`antworten-${z.index}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim={false}
        timerMs={TIMER_MS.behauptung}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Urteil {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key={`aufloesung-${z.index}`}>
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

function Urteil({ zustand: z, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const [urteil, setUrteil] = useState<'wahr' | 'unsinn' | null>(null);
  const [sicherheit, setSicherheit] = useState(SICHERHEIT_VORWAHL);
  const aufgabe = z.aufgaben[z.index];
  if (!aufgabe) return null;
  const titelUrteil = urteil === 'wahr' ? t('wahrOderUnsinn.wahr') : t('wahrOderUnsinn.unsinn');

  return (
    <View style={styles.block}>
      <FrageKopf
        oben={t('wahrOderUnsinn.behauptungVon', {
          nummer: z.index + 1,
          anzahl: z.aufgaben.length,
        })}
        frage={aufgabe.behauptung.behauptung}
      />
      <Auswahl<string>
        beschriftung={t('wahrOderUnsinn.urteilFrage')}
        wert={urteil ?? ''}
        onWahl={(wert) => setUrteil(wert === 'wahr' ? 'wahr' : 'unsinn')}
        optionen={[
          { wert: 'wahr', titel: t('wahrOderUnsinn.wahr') },
          { wert: 'unsinn', titel: t('wahrOderUnsinn.unsinn') },
        ]}
        testID="urteil"
      />
      <Schrift art="textFett">{t('wahrOderUnsinn.sicherheit')}</Schrift>
      <Auswahl<string>
        beschriftung={t('wahrOderUnsinn.sicherheit')}
        kompakt
        wert={String(sicherheit)}
        onWahl={(wert) => setSicherheit(Number(wert))}
        optionen={SICHERHEITEN.map((s) => ({ wert: s, titel: s }))}
        testID="sicherheit"
      />
      <Schrift art="klein" gedaempft>
        {sicherheit === 0
          ? t('wahrOderUnsinn.sicherheitNull')
          : t('wahrOderUnsinn.sicherheitRegel', { betrag: sicherheit * SICHERHEIT_WERT })}
      </Schrift>
      {urteil === null ? (
        <Schrift art="klein" gedaempft>
          {t('wahrOderUnsinn.erstUrteil')}
        </Schrift>
      ) : null}
      <Knopf
        titel={
          urteil === null
            ? t('partie.fertig')
            : t('wahrOderUnsinn.festlegen', { urteil: titelUrteil, sicherheit })
        }
        deaktiviert={urteil === null}
        onPress={() => {
          if (urteil) senden({ typ: 'urteil', spieler: wer, wahr: urteil === 'wahr', sicherheit });
        }}
        testID="urteil-abgeben"
      />
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const ergebnis = z.ergebnisse[z.ergebnisse.length - 1];
  if (!ergebnis) return null;
  const { behauptung } = ergebnis;
  return (
    <View style={styles.block} testID="aufloesung">
      <Schrift
        art="titel"
        farbe={behauptung.wahr ? farben.richtig : farben.falsch}
        accessibilityRole="header"
      >
        {behauptung.wahr
          ? t('wahrOderUnsinn.aufloesungWahr')
          : t('wahrOderUnsinn.aufloesungUnsinn')}
      </Schrift>
      <Schrift art="ueberschrift">{behauptung.behauptung}</Schrift>
      <Schrift>{behauptung.erklaerung}</Schrift>
      {behauptung.quelle ? (
        <Schrift art="klein" gedaempft>
          {t('partie.quelle', { quelle: behauptung.quelle })}
        </Schrift>
      ) : null}
      {Object.entries(ergebnis.urteile).map(([id, urteil]) => {
        const s = spielerMitId(spieler, id);
        const zusatz = urteil
          ? t('wahrOderUnsinn.urteilBeschriftung', {
              urteil: urteil.wahr ? t('wahrOderUnsinn.wahr') : t('wahrOderUnsinn.unsinn'),
              sicherheit: urteil.sicherheit,
            })
          : t('partie.keineEingabe');
        return (
          <SpielerZeile
            key={id}
            name={s.name}
            avatar={s.avatar}
            zusatz={zusatz}
            hinten={<ChipDelta betrag={ergebnis.chips[id] ?? 0} />}
          />
        );
      })}
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
});
