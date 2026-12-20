import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { type Siegerwette } from '@/engine/siegerwette';
import { GleichstandHinweis, wettText } from '@/partie/ui/Gleichstand';
import type { SpielerId } from '@/engine/typen';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';
import { formatiereSekunden, formatiereZiel } from '@/ui/zahlen';
import {
  ChipDelta,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import {
  innereUhr,
  type InnereUhrAktion,
  type InnereUhrZustand,
  MESSUNG_MAX_MS,
  wettetGerade,
} from '../logic';

type Props = RundenProps<InnereUhrZustand, InnereUhrAktion>;

/** Innere Uhr (SPEC 6.16): reihum geheim erst die Wette, dann Start und Stopp ohne Zeit. */
export function InnereUhrRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const am = innereUhr.schritt(z).offen[0];
  const ziel = z.zielzeiten[z.index] ?? 10;

  if (z.schritt === 'messen' && am) {
    const schritt = innereUhr.schritt(z);
    const wetten = wettetGerade(z, am);
    return (
      // Ein geheimer Zug: erst wetten, dann messen, ohne erneute Weitergabe.
      <Reihum
        key={`messen-${z.index}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        timerSchluessel={wetten ? 'wette' : 'messen'}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Schrift art="etikett" gedaempft>
          {t('innereUhr.durchgang', { nummer: z.index + 1, anzahl: z.zielzeiten.length })}
        </Schrift>
        {wetten ? (
          <>
            <Schrift art="ueberschrift">
              {t('innereUhr.zielKurz', { count: ziel, zahl: formatiereZiel(ziel) })}
            </Schrift>
            {/* Nur auf sich selbst (DECISIONS.md): kein Name zu wählen, nur der Einsatz. */}
            <SiegerwetteEingabe
              spieler={[spielerMitId(spieler, am)]}
              chips={spielerMitId(spieler, am).chips}
              frage={t('innereUhr.wetteFrage')}
              einsatzFrage={t('innereUhr.wetteFrage')}
              nurEinsatz
              vorgewaehlt={am}
              knopf={(wette) =>
                wette.einsatz > 0
                  ? t('innereUhr.aufMich', { betrag: wette.einsatz })
                  : t('siegerwette.ohne')
              }
              onAbgeben={(wette) => senden({ typ: 'wette', spieler: am, ...wette })}
            />
          </>
        ) : (
          <Messung ziel={ziel} wer={am} senden={senden} />
        )}
      </Reihum>
    );
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key={`aufloesung-${z.index}`}>
        <Ergebnis {...props} />
      </Spannung>
    );
  }
  return null;
}

/**
 * Die Zeit misst die Oberfläche mit performance.now() und gibt nur die Dauer an die Engine
 * (DECISIONS.md). Während der Messung steht nur „Läuft …“ da (SPEC 6.16). Auch die
 * Probierrunde der Einführung nutzt diese Messung.
 */
export function Messung({
  ziel,
  wer,
  senden,
  onGestartet,
}: {
  ziel: number;
  wer: SpielerId;
  senden: Props['senden'];
  /** Meldet den Start, z. B. damit die Probierrunde ihren Timer ausblendet. */
  onGestartet?: () => void;
}) {
  const { t } = useTranslation();
  const [start, setStart] = useState<number | null>(null);
  const gesendet = useRef(false);

  const stopp = () => {
    if (start === null || gesendet.current) return;
    gesendet.current = true;
    senden({ typ: 'messung', spieler: wer, dauerMs: performance.now() - start });
  };

  // Wer nie stoppt, hat nach 60 Sekunden keine Eingabe (SPEC 4.7).
  useEffect(() => {
    if (start === null) return;
    const zeit = setTimeout(() => {
      if (gesendet.current) return;
      gesendet.current = true;
      senden({ typ: 'zeitAbgelaufen', spieler: wer });
    }, MESSUNG_MAX_MS);
    return () => clearTimeout(zeit);
  }, [start, wer, senden]);

  return (
    <View style={styles.messung}>
      <Schrift art="prinzip" mittig>
        {t('innereUhr.ziel')}
      </Schrift>
      <Schrift art="logo" mittig testID="zielzeit">
        {t('innereUhr.sekunden', { count: ziel, zahl: formatiereZiel(ziel) })}
      </Schrift>
      {start === null ? (
        <Knopf
          titel={t('innereUhr.start')}
          onPress={() => {
            setStart(performance.now());
            onGestartet?.();
          }}
          testID="uhr-start"
        />
      ) : (
        <>
          <Schrift art="titel" mittig accessibilityLiveRegion="polite" testID="uhr-laeuft">
            {t('innereUhr.laeuft')}
          </Schrift>
          <Knopf titel={t('innereUhr.stopp')} onPress={stopp} testID="uhr-stopp" />
        </>
      )}
    </View>
  );
}

function Ergebnis({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const ergebnis = z.ergebnisse[z.ergebnisse.length - 1];
  if (!ergebnis) return null;
  const reihenfolge = Object.entries(ergebnis.abweichungen).sort(
    (a, b) => (a[1] ?? Infinity) - (b[1] ?? Infinity),
  );
  const gewinner = new Set(ergebnis.gewinner);
  const zuWette = (wette: Siegerwette | null | undefined) => {
    const text = wettText(t, spieler, wette, ergebnis.gewinner);
    return text ? [text] : [];
  };
  return (
    <View style={styles.block} testID="aufloesung">
      <Schrift art="ueberschrift">
        {t('innereUhr.ergebnisTitel', {
          count: ergebnis.zielSekunden,
          zahl: formatiereZiel(ergebnis.zielSekunden),
        })}
      </Schrift>
      <GleichstandHinweis vorn={ergebnis.gewinner} spieler={spieler} />
      {reihenfolge.map(([id, abweichung]) => {
        const s = spielerMitId(spieler, id);
        return (
          <SpielerZeile
            key={id}
            name={s.name}
            avatar={s.avatar}
            hervorgehoben={gewinner.has(id)}
            zusatz={[
              abweichung === null
                ? t('partie.keineEingabe')
                : t('innereUhr.daneben', { sekunden: formatiereSekunden(abweichung) }),
              ...zuWette(ergebnis.wetten[id]),
            ].join(' · ')}
            hinten={<ChipDelta betrag={ergebnis.chips[id] ?? 0} spieler={id} />}
          />
        );
      })}
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  messung: { gap: abstand.l, paddingVertical: abstand.l },
});
