import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { setzeEinstellung, useEinstellung } from '@/einstellungen/store';
import { SAEULEN } from '@/engine/saeulen';
import { type Startchips, SPIELER_MIN, STARTCHIPS_WAHL } from '@/engine/scoring';
import { TEMPI, type TempoName } from '@/engine/timer';
import type { SpielId } from '@/engine/typen';
import { MINISPIELE, SPIEL_IDS } from '@/games';
import { LOBBY_SPIELE } from '@/lobby/spiele';
import { aktiveSpiele, schalteSpiel, schalteSpiele } from '@/partie/hausregeln';
import { Auswahl } from '@/ui/Auswahl';
import { Bildschirm } from '@/ui/Bildschirm';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schalter } from '@/ui/Schalter';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, saeulenSymbol } from '@/ui/symbole';
import { abstand, saeulenFlaeche, textAufFlaeche } from '@/ui/tokens';

/**
 * Hausregeln (SPEC 15.2, DECISIONS.md „Hausregeln: Joker an/aus und Spiele abwählen“): Joker an
 * oder aus und einzelne Minispiele abwählen, nach Säulen sortiert. Gilt für alle nächsten
 * Partien auf diesem Handy (Ein Handy und als Host einer Lobby). Mindestens ein Spiel bleibt an.
 */
export default function Hausregeln() {
  const { t } = useTranslation();
  const { lobby } = useLocalSearchParams<{ lobby?: string }>();
  const alle: readonly SpielId[] = lobby ? LOBBY_SPIELE : SPIEL_IDS;
  const joker = useEinstellung('joker');
  const abgewaehlt = useEinstellung('abgewaehlteSpiele');
  const wortfilter = useEinstellung('wortfilter');
  const tempo = useEinstellung('tempo');
  const startchips = useEinstellung('startchips');
  const [letztesSpiel, setLetztesSpiel] = useState(false);
  const aktiv = aktiveSpiele(alle, abgewaehlt);

  const speichere = (neu: string[] | null) => {
    setLetztesSpiel(neu === null);
    if (neu) void setzeEinstellung('abgewaehlteSpiele', neu);
  };

  return (
    <Bildschirm
      titel={t('hausregeln.titel')}
      onZurueck={() => router.back()}
      testID="hausregeln"
      unten={
        <Knopf
          titel={t('hausregeln.fertig')}
          onPress={() => router.back()}
          testID="hausregeln-fertig"
        />
      }
    >
      <Schrift gedaempft>{t('hausregeln.hinweis')}</Schrift>

      <Karte style={styles.gruppe}>
        <Schalter
          titel={t('hausregeln.joker')}
          beschreibung={t('hausregeln.jokerBeschreibung')}
          wert={joker}
          onAendern={(wert) => void setzeEinstellung('joker', wert)}
          testID="hausregeln-joker"
        />
        <Schalter
          titel={t('hausregeln.wortfilter')}
          beschreibung={t('hausregeln.wortfilterBeschreibung')}
          wert={wortfilter}
          onAendern={(wert) => void setzeEinstellung('wortfilter', wert)}
          testID="hausregeln-wortfilter"
        />
      </Karte>

      <Karte style={styles.gruppe}>
        <Schrift art="textFett">{t('hausregeln.tempo')}</Schrift>
        <Auswahl<TempoName>
          beschriftung={t('hausregeln.tempo')}
          wert={tempo}
          onWahl={(wert) => void setzeEinstellung('tempo', wert)}
          optionen={TEMPO_NAMEN.map((name) => ({
            wert: name,
            titel: t(`hausregeln.tempoStufe.${name}`),
            zusatz: t('hausregeln.faktor', { faktor: formatiereFaktor(TEMPI[name]) }),
          }))}
          testID="hausregeln-tempo"
        />
        <Schrift art="klein" gedaempft>
          {t('hausregeln.tempoBeschreibung')}
        </Schrift>
        <Schrift art="textFett">{t('hausregeln.startchips')}</Schrift>
        <Auswahl<string>
          beschriftung={t('hausregeln.startchips')}
          wert={String(startchips)}
          onWahl={(wert) => void setzeEinstellung('startchips', Number(wert) as Startchips)}
          optionen={STARTCHIPS_WAHL.map((chips) => ({
            wert: String(chips),
            titel: chips.toLocaleString('de-DE'),
          }))}
          testID="hausregeln-startchips"
        />
      </Karte>

      <View style={styles.kopfzeile}>
        <Schrift art="ueberschrift" accessibilityRole="header" style={styles.flex}>
          {t('hausregeln.spiele', { anzahl: aktiv.length, von: alle.length })}
        </Schrift>
      </View>
      {letztesSpiel ? (
        <Schrift art="textFett" testID="hausregeln-letztes">
          {t('hausregeln.letztesSpiel')}
        </Schrift>
      ) : null}

      {SAEULEN.map((saeule) => {
        const ids = alle.filter((id) => MINISPIELE[id].saeule === saeule);
        if (ids.length === 0) return null;
        const alleAn = ids.every((id) => aktiv.includes(id));
        const Symbol = saeulenSymbol[saeule];
        return (
          <Karte key={saeule} style={styles.gruppe}>
            <View style={styles.kopfzeile}>
              <View
                style={[
                  styles.feld,
                  {
                    backgroundColor: saeulenFlaeche[saeule].basis,
                    borderBottomColor: saeulenFlaeche[saeule].kante,
                  },
                ]}
              >
                <Symbol size={22} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
              </View>
              <Schrift art="ueberschrift" accessibilityRole="header" style={styles.flex}>
                {t(`saeule.${saeule}`)}
              </Schrift>
              <Knopf
                art="text"
                titel={t(alleAn ? 'hausregeln.alleAus' : 'hausregeln.alleAn')}
                onPress={() => speichere(schalteSpiele(alle, abgewaehlt, ids, !alleAn))}
                testID={`hausregeln-saeule-${saeule}`}
              />
            </View>
            {ids.map((id) => {
              const ab = MINISPIELE[id].minSpieler;
              const prinzip = t(`spiele.${id}.prinzip`);
              return (
                <Schalter
                  key={id}
                  titel={t(`spiele.${id}.name`)}
                  beschreibung={
                    ab > SPIELER_MIN
                      ? `${prinzip} ${t('hausregeln.abSpielern', { anzahl: ab })}`
                      : prinzip
                  }
                  wert={aktiv.includes(id)}
                  onAendern={(an) => speichere(schalteSpiel(alle, abgewaehlt, id, an))}
                  testID={`hausregeln-spiel-${id}`}
                />
              );
            })}
          </Karte>
        );
      })}
    </Bildschirm>
  );
}

const TEMPO_NAMEN = Object.keys(TEMPI) as TempoName[];

/** 0.75 → „0,75“ */
function formatiereFaktor(faktor: number): string {
  return faktor.toLocaleString('de-DE');
}

const styles = StyleSheet.create({
  gruppe: { padding: abstand.m, gap: abstand.s },
  kopfzeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
  /** Farbfeld der Säule wie in der Anleitung. */
  feld: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
