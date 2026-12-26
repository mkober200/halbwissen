import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { setzeEinstellung, useEinstellung } from '@/einstellungen/store';
import { ZUSATZPAKETE } from '@/entitlements';
import { CHAOS_WAHL } from '@/engine/chaos';
import { SAEULEN } from '@/engine/saeulen';
import { RUNDEN_FREI, type Startchips, SPIELER_MIN, STARTCHIPS_WAHL } from '@/engine/scoring';
import { TEMPI, type TempoName } from '@/engine/timer';
import type { SpielId } from '@/engine/typen';
import { MINISPIELE, SPIEL_IDS } from '@/games';
import { LOBBY_SPIELE } from '@/lobby/spiele';
import {
  ABWAHL_KOSTENLOS,
  type AbwahlGrenze,
  aktiveSpiele,
  schalteSpiel,
  schalteSpiele,
} from '@/partie/hausregeln';
import { Taste } from '@/ui/Taste';
import { useTheme } from '@/ui/theme';
import { Auswahl } from '@/ui/Auswahl';
import { Bildschirm } from '@/ui/Bildschirm';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schalter } from '@/ui/Schalter';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, saeulenSymbol } from '@/ui/symbole';
import {
  abstand,
  kante,
  radius,
  saeulenFlaeche,
  textAufFlaeche,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';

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
  const chaos = useEinstellung('chaos');
  const tempo = useEinstellung('tempo');
  const startchips = useEinstellung('startchips');
  const vollversion = useEinstellung('vollversion');
  const rundenzahl = useEinstellung('rundenzahl');
  const ohnePakete = useEinstellung('abgewaehltePakete');
  const finale = useEinstellung('finale');
  const [grenze, setGrenze] = useState<AbwahlGrenze | null>(null);
  const aktiv = aktiveSpiele(alle, abgewaehlt, vollversion);

  const waehleChaos = (wert: string) =>
    void setzeEinstellung('chaos', CHAOS_WAHL.find((w) => String(w) === wert) ?? 'auto');

  const speichere = (neu: string[] | AbwahlGrenze) => {
    if (typeof neu === 'string') {
      setGrenze(neu);
      return;
    }
    setGrenze(null);
    void setzeEinstellung('abgewaehlteSpiele', neu);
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
        <Schrift art="textFett">{t('hausregeln.chaos')}</Schrift>
        {/* Oben Aus und Auto, darunter die feste Zahl 1 bis 5 (jede Taste breit genug). */}
        <Auswahl<string>
          beschriftung={t('hausregeln.chaos')}
          wert={String(chaos)}
          onWahl={waehleChaos}
          optionen={CHAOS_WAHL.filter((w) => typeof w === 'string').map((w) => ({
            wert: w,
            titel: t(`hausregeln.chaosWahl.${w}`),
          }))}
          testID="hausregeln-chaos"
        />
        <Auswahl<string>
          beschriftung={t('hausregeln.chaosFest')}
          wert={String(chaos)}
          onWahl={waehleChaos}
          kompakt
          optionen={CHAOS_WAHL.filter((w) => typeof w === 'number').map((w) => ({
            wert: String(w),
            titel: String(w),
          }))}
          testID="hausregeln-chaos-anzahl"
        />
        <Schrift art="klein" gedaempft>
          {t('hausregeln.chaosBeschreibung')}
        </Schrift>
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

      <Karte style={styles.gruppe}>
        <Schalter
          titel={t('hausregeln.eigeneRunden')}
          beschreibung={t(
            vollversion ? 'hausregeln.eigeneRundenBeschreibung' : 'hausregeln.nurVollversion',
          )}
          wert={vollversion && rundenzahl !== null}
          onAendern={(an) => {
            if (!vollversion) {
              router.push('/vollversion');
              return;
            }
            void setzeEinstellung('rundenzahl', an ? RUNDEN_FREI.standard : null);
          }}
          testID="hausregeln-eigene-runden"
        />
        {vollversion && rundenzahl !== null ? (
          <>
            <RundenRegler
              wert={rundenzahl}
              finale={finale}
              onAendern={(neu) => void setzeEinstellung('rundenzahl', neu)}
            />
            <Schalter
              titel={t('hausregeln.finale')}
              beschreibung={t('hausregeln.finaleBeschreibung')}
              wert={finale}
              onAendern={(an) => void setzeEinstellung('finale', an)}
              testID="hausregeln-finale"
            />
          </>
        ) : null}
      </Karte>

      {vollversion ? (
        <PaketSchalter
          aus={ohnePakete}
          onAendern={(neu) => void setzeEinstellung('abgewaehltePakete', neu)}
        />
      ) : null}

      <View style={styles.kopfzeile}>
        <Schrift art="ueberschrift" accessibilityRole="header" style={styles.flex}>
          {t('hausregeln.spiele', { anzahl: aktiv.length, von: alle.length })}
        </Schrift>
      </View>
      {/* Ist die Grenze erreicht, sagt der fette Satz darunter dasselbe: dann nur der (Prüfung 25.12.2026). */}
      {vollversion || grenze === 'kostenlos' ? null : (
        <Schrift art="klein" gedaempft testID="hausregeln-abwahl-hinweis">
          {t('hausregeln.abwahlKostenlos', { anzahl: ABWAHL_KOSTENLOS })}
        </Schrift>
      )}
      {grenze ? (
        <Schrift art="textFett" testID="hausregeln-letztes">
          {grenze === 'kostenlos'
            ? t('hausregeln.abwahlGrenze', { anzahl: ABWAHL_KOSTENLOS })
            : t(vollversion ? 'hausregeln.letztesSpielVollversion' : 'hausregeln.letztesSpiel')}
        </Schrift>
      ) : null}
      {grenze === 'kostenlos' ? (
        <Knopf
          art="zweit"
          titel={t('vollversion.titel')}
          onPress={() => router.push('/vollversion')}
          testID="hausregeln-zur-vollversion"
        />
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
                onPress={() =>
                  speichere(schalteSpiele(alle, abgewaehlt, ids, !alleAn, vollversion))
                }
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
                  onAendern={(an) => speichere(schalteSpiel(alle, abgewaehlt, id, an, vollversion))}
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

/** Eigene Rundenzahl mit „−“ und „+“ (Runden mit Finale). */
/**
 * Zusatzpakete einzeln an- und ausschalten (nur Vollversion, DECISIONS.md „Zusatzpakete einzeln
 * an- und ausschalten“). Gespeichert werden die ausgeschalteten; in der Lobby gilt das Handy des Hosts.
 */
function PaketSchalter({
  aus,
  onAendern,
}: {
  aus: readonly string[];
  onAendern: (neu: string[]) => void;
}) {
  const { t } = useTranslation();
  const an = ZUSATZPAKETE.filter((p) => !aus.includes(p));
  const alleAn = an.length === ZUSATZPAKETE.length;
  return (
    <Karte style={styles.gruppe} testID="hausregeln-pakete">
      <View style={styles.kopfzeile}>
        <Schrift art="ueberschrift" accessibilityRole="header" style={styles.flex}>
          {t('hausregeln.pakete', { anzahl: an.length, von: ZUSATZPAKETE.length })}
        </Schrift>
        <Knopf
          art="text"
          titel={t(alleAn ? 'hausregeln.alleAus' : 'hausregeln.alleAn')}
          onPress={() => onAendern(alleAn ? [...ZUSATZPAKETE] : [])}
          testID="hausregeln-pakete-alle"
        />
      </View>
      <Schrift art="klein" gedaempft>
        {t('hausregeln.paketeBeschreibung')}
      </Schrift>
      {ZUSATZPAKETE.map((paket) => (
        <Schalter
          key={paket}
          titel={t(`vollversion.pakete.${paket}`)}
          beschreibung={paket === 'mitternacht' ? t('vollversion.nurAb18') : undefined}
          wert={!aus.includes(paket)}
          onAendern={(neuAn) => onAendern(neuAn ? aus.filter((p) => p !== paket) : [...aus, paket])}
          testID={`hausregeln-paket-${paket}`}
        />
      ))}
    </Karte>
  );
}

function RundenRegler({
  wert,
  finale,
  onAendern,
}: {
  wert: number;
  finale: boolean;
  onAendern: (neu: number) => void;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const knopf = (zeichen: string, neu: number, aus: boolean, testID: string, label: string) => (
    <Taste
      onPress={() => onAendern(neu)}
      disabled={aus}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: aus }}
      testID={testID}
      style={[
        styles.regelKnopf,
        { borderColor: farben.linien, backgroundColor: farben.flaeche, opacity: aus ? 0.4 : 1 },
      ]}
    >
      <Schrift art="titel" mittig>
        {zeichen}
      </Schrift>
    </Taste>
  );
  return (
    <View style={styles.regler}>
      {knopf(
        '−',
        wert - 1,
        wert <= RUNDEN_FREI.min,
        'hausregeln-runden-minus',
        t('hausregeln.wenigerRunden'),
      )}
      <View style={styles.flex}>
        <Schrift art="zahl" mittig accessibilityLiveRegion="polite" testID="hausregeln-runden">
          {wert}
        </Schrift>
        <Schrift art="klein" gedaempft mittig>
          {finale
            ? t('hausregeln.rundenMitFinale', { count: wert - 1 })
            : t('hausregeln.rundenOhneFinale', { anzahl: wert })}
        </Schrift>
      </View>
      {knopf(
        '+',
        wert + 1,
        wert >= RUNDEN_FREI.max,
        'hausregeln-runden-plus',
        t('hausregeln.mehrRunden'),
      )}
    </View>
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
  regler: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  regelKnopf: {
    width: TIPPFLAECHE_MIN + abstand.s,
    height: TIPPFLAECHE_MIN + abstand.s,
    borderWidth: 2.5,
    borderBottomWidth: kante.kachel + 1,
    borderRadius: radius.karte,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
