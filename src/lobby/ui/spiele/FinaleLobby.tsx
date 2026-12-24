import { formatiereZahl } from '@/ui/zahlen';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import {
  type FinaleAktion,
  type FinaleAnsicht,
  type FinaleEigenes,
  type FinaleZustand,
  schnellEinsatz,
} from '@/games/finale/logic';
import { FinaleRunde } from '@/games/finale/ui/FinaleRunde';
import { MitPosten } from '@/partie/ui/PostenKontext';
import { FrageKopf, spielerMitId, WeiterKnopf, Block } from '@/partie/ui/gemeinsam';
import { AntwortOption } from '@/partie/ui/Rueckmeldung';
import { ChipAnzeige } from '@/ui/ChipAnzeige';
import { EinsatzRegler } from '@/ui/EinsatzRegler';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';

import { type LobbySpielProps, MeinZug, Warten } from '../zug';

type Props = LobbySpielProps<FinaleAnsicht, FinaleEigenes, FinaleAktion>;

const BUCHSTABEN = ['A', 'B', 'C', 'D'] as const;

/**
 * Finale auf dem eigenen Handy (SPEC 7): Jeder setzt geheim und sieht die Frage erst, wenn sein
 * Einsatz steht. Ob die eigene Antwort stimmt, zeigt erst das gemeinsame Aufdecken: Sonst
 * könnte man es den anderen am Tisch verraten.
 */
export function FinaleLobby({ ansicht, eigenes, ich, spieler, pausiert, frist, senden }: Props) {
  const { t } = useTranslation();
  const selbst = spielerMitId(spieler, ich);

  if (ansicht.schritt === 'thema') {
    return (
      <Block testID="finale-thema">
        <Schrift art="etikett" gedaempft>
          {t('finale.themaTitel')}
        </Schrift>
        <Schrift art="logo">{ansicht.thema}</Schrift>
        <Schrift>{t('finale.themaTextLobby')}</Schrift>
        <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
      </Block>
    );
  }

  if (ansicht.schritt === 'aufdecken' && ansicht.frage) {
    const zustand: FinaleZustand = {
      teilnehmer: ansicht.teilnehmer,
      frage: ansicht.frage,
      schritt: 'aufdecken',
      einsaetze: {},
      antworten: {},
      aufdeckung: ansicht.aufdeckung,
    };
    return (
      <MitPosten spiel="finale" zustand={zustand} spieler={spieler}>
        <FinaleRunde zustand={zustand} spieler={spieler} pausiert={pausiert} senden={senden} />
      </MitPosten>
    );
  }

  if (ansicht.schritt !== 'eingabe') return null;
  const thema = (
    <>
      <Schrift art="etikett" gedaempft>
        {t('finale.themaTitel')}
      </Schrift>
      <Schrift art="titel">{ansicht.thema}</Schrift>
    </>
  );

  if (eigenes?.teilschritt === 'einsatz') {
    return (
      <MeinZug key="einsatz" spieler={selbst} frist={frist}>
        {thema}
        <Einsatz
          chips={selbst.chips}
          onSetzen={(betrag) => senden({ typ: 'einsatz', spieler: ich, betrag })}
        />
      </MeinZug>
    );
  }
  if (eigenes?.teilschritt === 'antwort' && eigenes.frage) {
    const frage = eigenes.frage;
    return (
      <MeinZug key="antwort" spieler={selbst} frist={frist}>
        <FrageKopf oben={ansicht.thema ?? undefined} frage={frage.frage} />
        {frage.optionen.map((option, i) => (
          <AntwortOption
            key={i}
            buchstabe={BUCHSTABEN[i] ?? ''}
            text={option}
            richtig={false}
            falsch={false}
            disabled={pausiert}
            onPress={() => senden({ typ: 'antwort', spieler: ich, option: i })}
            testID={`option-${i}`}
          />
        ))}
        <Schrift art="klein" gedaempft>
          {t('lobby.finaleHinweis')}
        </Schrift>
      </MeinZug>
    );
  }

  const einsatz = eigenes?.eigenerEinsatz;
  return (
    <Warten
      abgegeben={
        !eigenes
          ? undefined
          : typeof einsatz === 'number'
            ? t('finale.deinEinsatz', { betrag: formatiereZahl(einsatz) })
            : null
      }
      offen={ansicht.offen}
      spieler={spieler}
      taetigkeit="entscheidet"
    >
      {thema}
    </Warten>
  );
}

/** Der Einsatz: Regler und die Knöpfe „Nichts“, „Hälfte“, „Alles“ (SPEC 7). */
function Einsatz({ chips, onSetzen }: { chips: number; onSetzen: (betrag: number) => void }) {
  const { t } = useTranslation();
  const [betrag, setBetrag] = useState(0);
  return (
    <Block>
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
        onPress={() => onSetzen(betrag)}
        testID="einsatz-setzen"
      />
    </Block>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  betrag: { alignItems: 'center' },
  schnell: { flexDirection: 'row', gap: abstand.s },
});
