import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { prognoseMinuten } from '@/engine/dauer';
import { SPIELER_MAX, SPIELER_MIN } from '@/engine/scoring';
import type { Laenge } from '@/engine/typen';
import type { LobbySicht } from '@/net/sitzung';
import { useEinstellung } from '@/einstellungen/store';
import {
  aktiveSpiele,
  eigeneRunden,
  mitFinale,
  moeglicheSpiele,
  passendeLaenge,
  rundenDerLaenge,
} from '@/partie/hausregeln';
import { SpieleHinweis } from '@/partie/ui/SpieleHinweis';
import { STUFEN_NAMEN, StufenWahl } from '@/partie/ui/StufenWahl';
import { HausregelnZeile } from '@/partie/ui/HausregelnZeile';
import { useKlang } from '@/ui/klang';
import { Auswahl } from '@/ui/Auswahl';
import { Avatar } from '@/ui/Avatar';
import { Banner } from '@/ui/Banner';
import { Dialog } from '@/ui/Dialog';
import { Knopf } from '@/ui/Knopf';
import { Kopfband } from '@/ui/Kopfband';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { Taste } from '@/ui/Taste';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  akzentFlaeche,
  harteKante,
  kante,
  radius,
  textAufFlaeche,
  textAufGold,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';

import { einladungsLink } from '../code';
import { type Mitglied, spielerIm, zuschauerIm } from '../raum';
import { spieleNach } from '../regeln';
import { LOBBY_SPIELE } from '../spiele';
import { entferneAusLobby, starteLobbyPartie, stelleLobbyEin } from '../store';
import { lobbyFehler } from './gemeinsam';

type Props = {
  sicht: LobbySicht;
  /** Probe-Lobby: Die Mitspieler spielt das Handy selbst. */
  probe: boolean;
  onVerlassen: () => void;
};

/**
 * Warteraum (SPEC 3.3, 4.1): der Code groß oben, darunter alle, die schon da sind. Der Host
 * stellt Altersstufe und Länge ein und startet, sobald mindestens 3 Spieler da sind.
 */
export function Warteraum({ sicht, probe, onVerlassen }: Props) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const [weg, setWeg] = useState<Mitglied | null>(null);
  const [startet, setStartet] = useState(false);
  const [grund, setGrund] = useState<string | null>(null);
  const { raum, istHost, ich } = sicht;
  // Der Fernseher-Tipp gehört zum Zuschauen, Spieler brauchen ihr Handy selbst (Wunsch des Nutzers).
  const binZuschauer = raum.mitglieder.find((m) => m.id === ich)?.rolle === 'zuschauer';
  const spieler = spielerIm(raum);
  const zuschauer = zuschauerIm(raum);
  const genug = spieler.length >= SPIELER_MIN;
  // Kommt ein Spieler dazu, macht es leise „Plopp“ (Zuschauer nicht, das wären zu viele).
  const klang = useKlang();
  const anzahlVorher = useRef(spieler.length);
  useEffect(() => {
    if (spieler.length > anzahlVorher.current) klang('beitritt');
    anzahlVorher.current = spieler.length;
  }, [spieler.length, klang]);
  const host = raum.mitglieder.find((m) => m.id === raum.hostId);
  const { laenge, schwierigkeit, ab18 } = raum.einstellungen;
  const stufenName = t(`alter.${STUFEN_NAMEN[schwierigkeit]}.titel`);
  // Hausregeln des Raums (SPEC 15.2): vom Host, mit dem Stand an alle (DECISIONS.md „Lobby:
  // Hausregeln gelten für den ganzen Raum“). Ohne sie (Host mit älterer App) die eigenen des Hosts.
  const { regeln } = sicht;
  const abgewaehlt = useEinstellung('abgewaehlteSpiele');
  const vollversion = useEinstellung('vollversion');
  const rundenzahl = useEinstellung('rundenzahl');
  const finaleAn = useEinstellung('finale');
  const runden = regeln
    ? regeln.runden
    : istHost
      ? eigeneRunden({ vollversion, rundenzahl })
      : null;
  const finale = regeln ? regeln.finale : mitFinale({ vollversion, rundenzahl, finale: finaleAn });
  const aktiv = regeln
    ? spieleNach(regeln)
    : istHost
      ? aktiveSpiele(LOBBY_SPIELE, abgewaehlt, vollversion)
      : LOBBY_SPIELE;
  const spielerzahl = Math.max(SPIELER_MIN, spieler.length);
  const moeglich = moeglicheSpiele(aktiv, spielerzahl);
  const alleAn = aktiv.length === LOBBY_SPIELE.length;
  // Sind Spiele abgewählt, stellt der Host die Länge ein, bei der alle ausgewählten Spiele
  // drankommen (Wunsch des Nutzers 22.12.2026). Danach kann er sie selbst ändern.
  useEffect(() => {
    if (!istHost || alleAn || moeglich === 0) return;
    const passend = passendeLaenge(moeglich);
    if (passend !== raum.einstellungen.laenge) void stelleLobbyEin({ laenge: passend });
    // Nur wenn sich die Auswahl oder die Spielerzahl ändert, nicht bei jeder Längenwahl.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [istHost, alleAn, moeglich]);
  // Graue Prognose der Dauer (DECISIONS.md „Lobby: kürzere Spiele“): für die Lobby gerechnet,
  // mit den Spielen, die dort laufen, und mindestens für 3 Spieler.
  const dauer = (l: Laenge | number) =>
    t('einHandy.dauer', {
      minuten: prognoseMinuten(l, 'lobby', spielerzahl, aktiv, finale),
    });
  // Rundenzahl inkl. Finale (Lars 22.12.2026: Kurz 6, Normal 8, Lang 10) und Dauer.
  const mitRunden = (l: Laenge, zeilen = false) =>
    t(zeilen ? 'einHandy.rundenUndDauerZeilen' : 'einHandy.rundenUndDauer', {
      runden: rundenDerLaenge(l, moeglich),
      dauer: dauer(l),
    });
  const Zurueck = symbol.zurueck;
  const Schliessen = symbol.schliessen;

  const starten = async () => {
    setStartet(true);
    setGrund(null);
    const ergebnis = await starteLobbyPartie();
    setStartet(false);
    if (!ergebnis.ok) setGrund(ergebnis.grund);
  };

  const teilen = () => {
    void Share.share({
      message: t('lobby.einladung', { code: raum.code, link: einladungsLink(raum.code) }),
    }).catch(() => undefined);
  };

  return (
    <View style={[styles.wurzel, { backgroundColor: farben.hintergrund }]} testID="warteraum">
      <Kopfband farbe={akzentFlaeche} muster>
        <View style={styles.kopf}>
          <Taste
            accessibilityRole="button"
            accessibilityLabel={t('lobby.verlassen')}
            onPress={onVerlassen}
            hitSlop={abstand.s}
            style={styles.symbolKnopf}
            testID="lobby-verlassen"
          >
            <Zurueck size={28} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
          </Taste>
          <Schrift art="etikett" farbe={textAufFlaeche} style={styles.flex}>
            {t('lobby.raumCode')}
          </Schrift>
        </View>
        <View
          accessible
          accessibilityLabel={t('lobby.codeBeschriftung', { code: raum.code.split('').join(' ') })}
          style={styles.code}
          testID="lobby-raum-code"
        >
          {raum.code.split('').map((zeichen, i) => (
            <View key={i} style={[styles.zeichen, { borderColor: harteKante.hell }]}>
              <Schrift art="logo" farbe={textAufGold}>
                {zeichen}
              </Schrift>
            </View>
          ))}
        </View>
        <Schrift farbe={textAufFlaeche} mittig style={styles.unterCode}>
          {t('lobby.codeWeitersagen')}
        </Schrift>
      </Kopfband>

      <ScrollView contentContainerStyle={styles.inhalt}>
        {probe ? (
          <Banner art="info" titel={t('lobby.probeTitel')} text={t('lobby.probeText')} />
        ) : null}
        {!sicht.verbunden ? (
          <Banner art="fehler" text={t('lobby.verbindungWeg')} testID="lobby-getrennt" />
        ) : null}

        <View style={styles.abschnitt}>
          <Schrift art="ueberschrift" accessibilityRole="header">
            {t('einHandy.spieler', { anzahl: spieler.length, max: SPIELER_MAX })}
          </Schrift>
          {/* Gleich unter der Überschrift, damit auch der Host es ohne Scrollen sieht (Lobby-Test 24.12.). */}
          {zuschauer.length > 0 ? (
            <Schrift gedaempft testID="lobby-zuschauer">
              {t('lobby.zuschauerAnzahl', { count: zuschauer.length })}
            </Schrift>
          ) : null}
          <View style={styles.raster}>
            {spieler.map((m) => (
              <View key={m.id} style={styles.zelle}>
                <View
                  style={[
                    styles.kachel,
                    { backgroundColor: farben.flaeche, borderColor: farben.linien },
                    !m.anwesend && styles.abwesend,
                  ]}
                  testID={`lobby-mitglied-${m.id}`}
                >
                  <Avatar wahl={m.avatar} groesse={44} />
                  <View style={styles.flex}>
                    <Schrift art="textFett" numberOfLines={1}>
                      {m.name}
                    </Schrift>
                    <Schrift art="klein" gedaempft numberOfLines={1}>
                      {!m.anwesend
                        ? t('lobby.nichtVerbunden')
                        : m.id === raum.hostId
                          ? t(m.id === ich ? 'lobby.duHost' : 'lobby.host')
                          : m.id === ich
                            ? t('einHandy.du')
                            : t('lobby.mitgliedBereit')}
                    </Schrift>
                  </View>
                  {istHost && m.id !== ich ? (
                    <Taste
                      accessibilityRole="button"
                      accessibilityLabel={t('einHandy.entfernen', { name: m.name })}
                      onPress={() => setWeg(m)}
                      hitSlop={abstand.s}
                      style={styles.entfernen}
                      testID={`lobby-entfernen-${m.id}`}
                    >
                      <Schliessen size={20} color={farben.textGedaempft} weight={SYMBOL_GEWICHT} />
                    </Taste>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
          <Knopf
            art="zweit"
            titel={t('lobby.einladen')}
            symbol={symbol.hinzufuegen}
            onPress={teilen}
            testID="lobby-einladen"
          />
        </View>

        {istHost ? (
          <>
            <View style={styles.abschnitt}>
              <Schrift art="ueberschrift" accessibilityRole="header">
                {t('alter.titel')}
              </Schrift>
              <StufenWahl
                wert={{ schwierigkeit, ab18 }}
                onWahl={(stufe) => void stelleLobbyEin(stufe)}
              />
            </View>
            <View style={styles.abschnitt}>
              <Schrift art="ueberschrift" accessibilityRole="header">
                {t('einHandy.laenge')}
              </Schrift>
              {runden === null ? (
                <Auswahl<Laenge>
                  beschriftung={t('einHandy.laenge')}
                  wert={laenge}
                  onWahl={(neu) => void stelleLobbyEin({ laenge: neu })}
                  optionen={[
                    { wert: 'kurz', titel: t('einHandy.kurz'), zusatz: mitRunden('kurz', true) },
                    {
                      wert: 'normal',
                      titel: t('einHandy.normal'),
                      zusatz: mitRunden('normal', true),
                    },
                    { wert: 'lang', titel: t('einHandy.lang'), zusatz: mitRunden('lang', true) },
                  ]}
                  testID="lobby-laenge"
                />
              ) : (
                <Schrift testID="lobby-eigene-runden">
                  {t(finale ? 'einHandy.eigeneRunden' : 'einHandy.eigeneRundenOhneFinale', {
                    anzahl: runden,
                    dauer: dauer(runden),
                  })}
                </Schrift>
              )}
              <SpieleHinweis
                aktiv={aktiv}
                spielerzahl={spielerzahl}
                laenge={runden ?? laenge}
                finale={finale}
                bereich="lobby"
                testID="lobby-kuerzer"
              />
            </View>
            <HausregelnZeile alle={LOBBY_SPIELE} lobby regeln={regeln} testID="lobby-hausregeln" />
          </>
        ) : (
          <>
            <View style={styles.abschnitt}>
              <Schrift art="ueberschrift" accessibilityRole="header">
                {t('lobby.einstellungen')}
              </Schrift>
              <Schrift testID="lobby-einstellungen">
                {t('lobby.einstellungenText', {
                  stufe: ab18 ? `${stufenName} · ${t('alter.ab18.titel')}` : stufenName,
                  // Mit eigener Rundenzahl des Hosts zählt die, nicht Kurz/Normal/Lang.
                  laenge:
                    runden === null
                      ? `${t(`einHandy.${laenge}`)} (${mitRunden(laenge)})`
                      : t(finale ? 'einHandy.eigeneRunden' : 'einHandy.eigeneRundenOhneFinale', {
                          anzahl: runden,
                          dauer: dauer(runden),
                        }),
                })}
              </Schrift>
            </View>
            {regeln ? (
              <HausregelnZeile
                alle={LOBBY_SPIELE}
                regeln={regeln}
                nurAnzeigen
                testID="lobby-hausregeln"
              />
            ) : null}
          </>
        )}

        {binZuschauer ? (
          <Schrift gedaempft testID="lobby-tipp-fernseher">
            {t('lobby.tippFernseher')}
          </Schrift>
        ) : null}
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.unten}>
        {grund ? (
          <Schrift mittig testID="lobby-fehler">
            {lobbyFehler(t, grund)}
          </Schrift>
        ) : !genug ? (
          <Schrift gedaempft mittig>
            {t('einHandy.mindestens', { anzahl: SPIELER_MIN })}
          </Schrift>
        ) : null}
        {istHost ? (
          <Knopf
            titel={t('einHandy.starten')}
            symbol={symbol.spielen}
            deaktiviert={!genug || startet || moeglich === 0}
            onPress={() => void starten()}
            testID="lobby-starten"
          />
        ) : (
          <Schrift art="textFett" mittig testID="lobby-wartet">
            {sicht.hostFehlt
              ? t('lobby.hostFehltWarteraum')
              : t('lobby.hostStartet', { name: host?.name ?? '' })}
          </Schrift>
        )}
      </SafeAreaView>

      <Dialog
        sichtbar={weg !== null}
        titel={t('partie.entfernenFrage', { name: weg?.name ?? '' })}
        text={t('partie.entfernenText')}
        haupt={{
          titel: t('partie.entfernen'),
          onPress: () => {
            if (weg) void entferneAusLobby(weg.id);
            setWeg(null);
          },
        }}
        zweit={{ titel: t('allgemein.abbrechen'), onPress: () => setWeg(null) }}
        onSchliessen={() => setWeg(null)}
        testID="lobby-entfernen-dialog"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wurzel: { flex: 1 },
  flex: { flex: 1 },
  kopf: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    paddingHorizontal: abstand.m,
    minHeight: TIPPFLAECHE_MIN,
  },
  symbolKnopf: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -abstand.s,
  },
  code: { flexDirection: 'row', justifyContent: 'center', gap: abstand.s },
  zeichen: {
    width: 64,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: textAufFlaeche,
    borderWidth: 3,
    borderBottomWidth: kante.knopf,
    borderRadius: radius.karte,
  },
  unterCode: { paddingHorizontal: abstand.l, paddingTop: abstand.s, paddingBottom: abstand.xs },
  inhalt: {
    padding: abstand.l,
    paddingTop: abstand.m,
    gap: abstand.l,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  abschnitt: { gap: abstand.s },
  raster: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -abstand.xs },
  zelle: { width: '50%', padding: abstand.xs },
  kachel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    minHeight: TIPPFLAECHE_MIN + abstand.m,
    paddingHorizontal: abstand.s,
    borderWidth: 2,
    borderBottomWidth: kante.kachel,
    borderRadius: radius.kachel,
  },
  abwesend: { opacity: 0.5 },
  entfernen: {
    width: 32,
    height: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unten: {
    paddingHorizontal: abstand.l,
    paddingBottom: abstand.m,
    paddingTop: abstand.s,
    gap: abstand.s,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
});
