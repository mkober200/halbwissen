import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { type Siegerwette } from '@/engine/siegerwette';
import { GleichstandHinweis, wettText } from '@/partie/ui/Gleichstand';
import type { SpielerId } from '@/engine/typen';
import { Knopf } from '@/ui/Knopf';
import { useBandFarbe } from '@/ui/Kopfband';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand, harteKante, kraeftigerRand, textAufFlaeche } from '@/ui/tokens';
import { formatiereSekunden, formatiereZiel } from '@/ui/zahlen';
import {
  ChipDelta,
  ErgebnisKopf,
  FrageKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  useKurzerBildschirm,
  WeiterKnopf,
  Zeilen,
  Block,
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
        timerSchluessel={wetten ? 'wette' : 'start'}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        {wetten ? (
          <>
            <FrageKopf
              frage={t('innereUhr.zielKurz', { count: ziel, zahl: formatiereZiel(ziel) })}
            />
            {/* Siegerwette auf jeden, auch auf sich selbst (DECISIONS.md „Innere Uhr: Wette auf jeden“). */}
            <SiegerwetteEingabe
              spieler={z.teilnehmer.map((id) => spielerMitId(spieler, id))}
              chips={spielerMitId(spieler, am).chips}
              frage={t('innereUhr.wetteFrage')}
              knopf={(wette) =>
                wette.einsatz > 0 && wette.auf
                  ? t('innereUhr.setzenMit', {
                      betrag: wette.einsatz,
                      name: spielerMitId(spieler, wette.auf).name,
                    })
                  : t('siegerwette.ohne')
              }
              onAbgeben={(wette) => senden({ typ: 'wette', spieler: am, ...wette })}
            />
          </>
        ) : (
          <Messung
            ziel={ziel}
            wer={am}
            senden={senden}
            // Mit „Start“ verschwindet die Uhr (DECISIONS.md „Entscheidungen nach dem Lobby-Test“).
            onGestartet={() => senden({ typ: 'gestartet', spieler: am })}
          />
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
  const { farben, modus } = useTheme();
  const band = useBandFarbe();
  const kurz = useKurzerBildschirm();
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

  const laeuft = start !== null;
  const d = kurz ? 148 : 196;
  // Die Sekunden-Angabe: Zahl groß, Einheit klein darunter.
  const [zahl, ...einheit] = t('innereUhr.sekunden', {
    count: ziel,
    zahl: formatiereZiel(ziel),
  }).split(' ');
  return (
    <View style={[styles.messung, kurz && styles.messungKurz]}>
      <Schrift art={kurz ? 'ueberschrift' : 'prinzip'} mittig>
        {t('innereUhr.ziel')}
      </Schrift>
      {/* Eine Stoppuhr ohne Zeiger: Nach dem Start wird sie farbig, verrät aber nichts (SPEC 6.16). */}
      <View style={styles.uhr}>
        <View
          style={[
            styles.krone,
            { backgroundColor: kraeftigerRand[modus], borderColor: kraeftigerRand[modus] },
          ]}
        />
        <View
          style={[
            styles.blatt,
            {
              width: d,
              height: d + 6,
              borderRadius: d / 2 + 3,
              backgroundColor: laeuft ? band.basis : farben.flaeche,
              borderColor: laeuft ? harteKante[modus] : kraeftigerRand[modus],
            },
          ]}
        >
          {STRICHE.map((winkel) => (
            <View
              key={winkel}
              pointerEvents="none"
              style={[styles.strichRahmen, { transform: [{ rotate: `${winkel}deg` }] }]}
            >
              <View
                style={[
                  styles.strich,
                  winkel % 90 === 0 && styles.strichGross,
                  { backgroundColor: laeuft ? textAufFlaeche : farben.textGedaempft },
                ]}
              />
            </View>
          ))}
          {/* Die Zielzeit bleibt stehen, auch während die Uhr läuft (Vorschlag 21 des
            Prüfberichts): Wer sie vergisst, kann nachsehen. Die Uhr selbst verrät nichts. */}
          <View
            accessible
            accessibilityLabel={[zahl, ...einheit].join(' ')}
            style={styles.zielText}
            testID="zielzeit"
          >
            <Schrift art="logo" mittig farbe={laeuft ? textAufFlaeche : undefined}>
              {zahl}
            </Schrift>
            <Schrift
              art="textFett"
              mittig
              gedaempft={!laeuft}
              farbe={laeuft ? textAufFlaeche : undefined}
            >
              {einheit.join(' ')}
            </Schrift>
            {laeuft ? (
              <Schrift
                art="klein"
                mittig
                farbe={textAufFlaeche}
                accessibilityLiveRegion="polite"
                testID="uhr-laeuft"
              >
                {t('innereUhr.laeuft')}
              </Schrift>
            ) : null}
          </View>
        </View>
      </View>
      {laeuft ? (
        <Knopf titel={t('innereUhr.stopp')} onPress={stopp} testID="uhr-stopp" />
      ) : (
        <Knopf
          titel={t('innereUhr.start')}
          onPress={() => {
            setStart(performance.now());
            onGestartet?.();
          }}
          testID="uhr-start"
        />
      )}
    </View>
  );
}

/** Zwölf Striche auf dem Zifferblatt. */
const STRICHE = Array.from({ length: 12 }, (_, i) => i * 30);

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
    <Block testID="aufloesung">
      <ErgebnisKopf
        oben={t('innereUhr.zielWar')}
        wert={t('innereUhr.sekunden', {
          count: ergebnis.zielSekunden,
          zahl: formatiereZiel(ergebnis.zielSekunden),
        })}
      />
      <GleichstandHinweis vorn={ergebnis.gewinner} spieler={spieler} />
      <Zeilen>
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
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}

const styles = StyleSheet.create({
  messung: { gap: abstand.m, paddingVertical: abstand.s },
  messungKurz: { gap: abstand.s, paddingVertical: 0 },
  uhr: { alignItems: 'center' },
  krone: { width: 26, height: 12, borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  blatt: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderBottomWidth: 10,
  },
  strichRahmen: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  strich: { width: 3, height: 8, marginTop: 6, borderRadius: 2 },
  strichGross: { width: 4, height: 14 },
  zielText: { alignItems: 'center' },
});
