import { formatiereZahl } from '@/ui/zahlen';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { TIMER_MS } from '@/engine/timer';
import type { SpielerId } from '@/engine/typen';
import { ChipAnzeige } from '@/ui/ChipAnzeige';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';
import {
  ChipDelta,
  ErgebnisKopf,
  FrageKopf,
  Merkzettel,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  useSehrEng,
  WeiterKnopf,
  Zeilen,
  Block,
} from '@/partie/ui/gemeinsam';
import { AntwortOption } from '@/partie/ui/Rueckmeldung';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import {
  finale,
  type FinaleAktion,
  type FinaleZustand,
  schnellEinsatz,
  teilschritt,
} from '../logic';
import { EinsatzRegler } from '@/ui/EinsatzRegler';

type Props = RundenProps<FinaleZustand, FinaleAktion>;

const BUCHSTABEN = ['A', 'B', 'C', 'D'] as const;

/** Finale „Alles auf eine Karte“ (SPEC 7). */
export function FinaleRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const am = finale.schritt(z).offen[0];

  if (z.schritt === 'thema') {
    return (
      <Block testID="finale-thema">
        <ErgebnisKopf oben={t('finale.themaTitel')} wert={z.frage?.thema ?? ''} />
        <Merkzettel text={t('finale.themaText')} />
        <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
      </Block>
    );
  }

  if (z.schritt === 'eingabe' && am) {
    const teil = teilschritt(z, am);
    return (
      <Reihum
        key={`finale-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={teil === 'einsatz' ? TIMER_MS.finaleEinsatz : TIMER_MS.finaleAntwort}
        timerSchluessel={teil ?? undefined}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        {teil === 'einsatz' ? (
          <Einsatz key="einsatz" {...props} wer={am} />
        ) : (
          // Ob die Antwort stimmt, zeigt erst das Aufdecken: Das macht es spannender (Wunsch des
          // Nutzers 22.12.2026). Der Tipp gibt sofort ab.
          <Antwort
            key="antwort"
            {...props}
            wer={am}
            onTipp={(option) => senden({ typ: 'antwort', spieler: am, option })}
          />
        )}
      </Reihum>
    );
  }

  if (z.schritt === 'aufdecken') {
    return (
      <Spannung>
        <Aufdecken {...props} />
      </Spannung>
    );
  }
  return null;
}

function Einsatz({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const chips = spielerMitId(spieler, wer).chips;
  const [betrag, setBetrag] = useState(0);
  return (
    <Block>
      <FrageKopf unten={t('finale.themaTitel')} frage={z.frage?.thema ?? ''} />
      <Schrift>{t('finale.einsatzText', { betrag: formatiereZahl(chips) })}</Schrift>
      <View style={styles.betrag}>
        <ChipAnzeige betrag={betrag} groesse="gross" testID="einsatz-betrag" />
      </View>
      <EinsatzRegler wert={betrag} max={chips} onAendern={setBetrag} />
      <View style={styles.schnell}>
        {(['nichts', 'haelfte', 'alles'] as const).map((art) => (
          <Knopf
            key={art}
            art="zweit"
            kompakt
            titel={t(`finale.${art}`)}
            onPress={() => setBetrag(schnellEinsatz(art, chips))}
            style={styles.flex}
            testID={`einsatz-${art}`}
          />
        ))}
      </View>
      <Knopf
        titel={t('finale.setzen', { betrag: formatiereZahl(betrag) })}
        onPress={() => senden({ typ: 'einsatz', spieler: wer, betrag })}
        testID="einsatz-setzen"
      />
    </Block>
  );
}

function Antwort({
  zustand: z,
  pausiert,
  onTipp,
}: Props & { wer: SpielerId; onTipp: (option: number) => void }) {
  const { t } = useTranslation();
  const frage = z.frage;
  if (!frage) return null;
  return (
    <Block>
      <FrageKopf oben={frage.thema} frage={frage.frage} />
      {frage.optionen.map((option, i) => (
        <AntwortOption
          key={i}
          buchstabe={BUCHSTABEN[i] ?? ''}
          text={option}
          richtig={false}
          falsch={false}
          disabled={pausiert}
          onPress={() => onTipp(i)}
          testID={`option-${i}`}
        />
      ))}
      <Schrift art="klein" gedaempft>
        {t('finale.antwortHinweis')}
      </Schrift>
    </Block>
  );
}

/** Ab so vielen Spielern deckt die App die Einsätze von selbst auf (Lars 24.12.2026). */
export const FINALE_SELBST_AB = 7;
/** Abstand zwischen zwei Einsätzen beim Aufdecken von selbst. */
export const FINALE_AUFDECKEN_MS = 1_000;

/**
 * Einsätze nacheinander aufdecken, vom Letzten zum Ersten (SPEC 7 Schritt 4). Bis 6 Spieler per
 * Tipp, ab 7 von selbst etwa einer pro Sekunde (DECISIONS.md „Entscheidungen nach dem Lobby-Test“).
 */
function Aufdecken({ zustand: z, spieler, senden, pausiert }: Props) {
  const { t } = useTranslation();
  const [offen, setOffen] = useState(0);
  const vonSelbst = z.aufdeckung.length >= FINALE_SELBST_AB;
  useEffect(() => {
    if (!vonSelbst || pausiert || offen >= z.aufdeckung.length) return;
    const zeit = setTimeout(() => setOffen((n) => n + 1), FINALE_AUFDECKEN_MS);
    return () => clearTimeout(zeit);
  }, [vonSelbst, pausiert, offen, z.aufdeckung.length]);
  // Sehr knapp entfällt die Quelle, damit alle Einsätze auf den Bildschirm passen.
  const sehrEng = useSehrEng();
  const frage = z.frage;
  if (!frage) return null;
  const alle = offen >= z.aufdeckung.length;
  return (
    <Block testID="finale-aufdecken">
      <ErgebnisKopf
        frage={frage.frage}
        oben={t('finale.richtig')}
        wert={`${BUCHSTABEN[frage.richtig]}: ${frage.optionen[frage.richtig]}`}
        klein
      />
      <Merkzettel
        text={frage.erklaerung}
        klein={frage.quelle && !sehrEng ? t('partie.quelle', { quelle: frage.quelle }) : undefined}
      />
      <Zeilen>
        {z.aufdeckung.slice(0, offen).map((a) => {
          const s = spielerMitId(spieler, a.spieler);
          const gewaehlt =
            a.option === null
              ? t('partie.keineEingabe')
              : `${BUCHSTABEN[a.option]}: ${frage.optionen[a.option]}`;
          return (
            <SpielerZeile
              key={a.spieler}
              name={s.name}
              avatar={s.avatar}
              zusatz={
                a.option === null
                  ? a.einsatz > 0
                    ? t('finale.aufgedecktOhne', { betrag: formatiereZahl(a.einsatz) })
                    : t('finale.ohneEinsatzOhneAntwort')
                  : t('finale.aufgedeckt', { betrag: formatiereZahl(a.einsatz), antwort: gewaehlt })
              }
              hervorgehoben={a.richtig && a.einsatz > 0}
              hinten={<ChipDelta betrag={a.aenderung} spieler={a.spieler} />}
            />
          );
        })}
      </Zeilen>
      {alle ? (
        <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
      ) : vonSelbst ? null : (
        <Knopf
          titel={t('finale.naechster', {
            name: spielerMitId(spieler, z.aufdeckung[offen]?.spieler ?? '').name,
          })}
          onPress={() => setOffen((n) => n + 1)}
          testID="finale-naechster"
        />
      )}
    </Block>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  betrag: { alignItems: 'center' },
  schnell: { flexDirection: 'row', gap: abstand.s },
});
