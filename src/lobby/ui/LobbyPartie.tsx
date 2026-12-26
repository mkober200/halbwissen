import { chaosVerdoppelt } from '@/engine/chaos';
import { useEffect, useMemo, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { BackHandler, KeyboardAvoidingView, Modal, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { doppelterEinsatz, halbierteZeit, JOKER_TYPEN, zeitHalbiertVon } from '@/engine/joker';
import {
  chaosDerRunde,
  neuerSpielerSpieltNochMit,
  nochNichtBereit,
  videoSchauerJetzt,
  spielerzahlZumStart,
} from '@/engine/partie';
import type { PartieAktion, PartieZustand } from '@/engine/partie';
import { SPIELER_MIN } from '@/engine/scoring';
import { ZWISCHENSTAND_LOBBY_MS } from '@/engine/timer';
import type { OeffentlichePartie } from '@/engine/sicht';
import type { FinaleAnsicht, FinaleEigenes } from '@/games/finale/logic';
import type { InnereUhrAnsicht, InnereUhrEigenes } from '@/games/innereUhr/logic';
import type { SchaetzWetteAnsicht, SchaetzWetteEigenes } from '@/games/schaetzWette/logic';
import type { WerVonUnsAnsicht, WerVonUnsEigenes } from '@/games/werVonUns/logic';
import type { LobbySicht } from '@/net/sitzung';
import { MINISPIELE } from '@/games';
import { spielerIm } from '@/lobby/raum';
import { LOBBY_SPIELE } from '@/lobby/spiele';
import { DurchgangZeile } from '@/partie/ui/DurchgangZeile';
import { useKopfDurchgang } from '@/partie/ui/kopfDurchgang';
import { Auslosung } from '@/partie/ui/Auslosung';
import { Endstand } from '@/partie/ui/Endstand';
import { merkeAussetzende, Spannung, spielerMitId } from '@/partie/ui/gemeinsam';
import { HostMenue } from '@/partie/ui/HostMenue';
import { JokerErklaerung } from '@/partie/ui/Joker';
import { JokerKontext } from '@/partie/ui/JokerKontext';
import { TempoKontext } from '@/ui/tempo';
import { MitPosten } from '@/partie/ui/PostenKontext';
import { JokerZiehen } from '@/partie/ui/JokerZiehen';
import { MusikKnopf } from '@/partie/ui/MusikKnopf';
import { LobbyMenue } from './LobbyMenue';
import { MeldenKarte } from './Melden';
import { SpielkartenAnsicht } from '@/partie/ui/SpielkartenAnsicht';
import { ErklaerVideo } from '@/erklaerung/ErklaerVideo';
import { VetoAnsage, vetoDieserRunde } from '@/partie/ui/VetoAnsage';
import { VideoOderAnleitung } from '@/partie/ui/VideoOderAnleitung';
import { PartieFortschritt, partieAnteil } from '@/partie/ui/PartieFortschritt';
import { erklaervideo } from '@/erklaerung/videos';
import { KARTEN } from '@/games/karten';
import { WeiterKontext } from '@/partie/ui/WeiterKontext';
import { ChaosAnkuendigung, ChaosHinweis, ChaosVorZwischenstand } from '@/partie/ui/ChaosRunde';
import { Zwischenstand } from '@/partie/ui/Zwischenstand';
import { Banner } from '@/ui/Banner';
import { ChipAnzeige } from '@/ui/ChipAnzeige';
import { Dialog } from '@/ui/Dialog';
import { Knopf } from '@/ui/Knopf';
import { useHintergrundmusik } from '@/ui/musik';
import {
  Bandbogen,
  BandFarbeProvider,
  BandMitte,
  BandVollProvider,
  INHALT_MAX,
  useBandMasse,
} from '@/ui/Kopfband';
import { Schrift } from '@/ui/Schrift';
import { useNachWerbung } from '@/werbung';
import { useEinpassen } from '@/ui/einpassen';
import { EngeProvider } from '@/ui/enge';
import { PlatzMelderProvider, Scrollflaeche } from '@/ui/Scrollflaeche';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { Taste } from '@/ui/Taste';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  akzentFlaeche,
  neutralFlaeche,
  saeulenFlaeche,
  schriftgroesse,
  textAufFlaeche,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { faktorFuerZeile } from '@/ui/trennung';
import { useSchriftFaktor } from '@/ui/zugang';

import { entferneAusLobby, sendeLobby, starteLobbyPartie, useLobbyStore } from '../store';
import { LobbyJokerLeiste, lobbyJokerKnopfDa } from './LobbyJoker';
import { LobbySpiel } from './LobbySpiel';
import { LobbyStechen } from './LobbyStechen';
import { LOBBY_RUNDEN } from './runden';
import { ZuschauerEnde } from './ZuschauerEnde';
import { FinaleLobby } from './spiele/FinaleLobby';
import { InnereUhrLobby } from './spiele/InnereUhrLobby';
import { SchaetzWetteLobby } from './spiele/SchaetzWetteLobby';
import { WerVonUnsLobby } from './spiele/WerVonUnsLobby';
import { WarteUhrKontext } from './zug';
import { useFenster } from '@/ui/fenster';

/**
 * Die öffentliche Partie für Bausteine, die sonst den vollen Zustand bekommen (Zwischenstand,
 * Endstand, Host-Menü, Joker-Ansage). Sie lesen nur Felder, die auch öffentlich sind: Spieler,
 * Chips, Phase, Plan-Kennungen, Joker dieser Runde, Statistik und Endstand.
 */
/**
 * Ob das Spiel gerade steht: Pause, die Spielleitung hat keine Verbindung oder dieses Handy hat
 * keine (DECISIONS.md „Funde aus dem Nachtest von 10a“). Dann ist nichts zu tippen, die Uhren
 * stehen.
 */
function steht(sicht: LobbySicht): boolean {
  return (sicht.partie?.pausiert ?? false) || sicht.hostFehlt || !sicht.verbunden;
}

function alsZustand(partie: OeffentlichePartie): PartieZustand {
  return partie as unknown as PartieZustand;
}

/** So lange steht der Hinweis „… ist offline und setzt aus“ oben. */
const OFFLINE_HINWEIS_MS = 6_000;

type Props = {
  sicht: LobbySicht;
  onVerlassen: () => void;
  /**
   * Bühne auf dem großen Bildschirm (DECISIONS.md „Großer Bildschirm: Stufe 1“): Im Kopf steht
   * nur die Runde; Musik und „Beenden“ sitzen dort neben der Bühne.
   */
  gross?: boolean;
};

/**
 * Die Partie auf dem eigenen Handy (SPEC 3.3, 4.4, 18.4): Jeder sieht nur Öffentliches und sein
 * Eigenes und spielt gleichzeitig mit allen anderen. Den Ablauf führt der Host: Nur bei ihm gibt
 * es „Los geht’s“, „Weiter“ und das Host-Menü.
 */
export function LobbyPartie({ sicht, onVerlassen, gross = false }: Props) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const [menue, setMenue] = useState(false);
  const kopfDurchgang = useKopfDurchgang();
  const [anleitung, setAnleitung] = useState(false);
  const [neue, setNeue] = useState(false);
  // Die Auslosung dieser Runde ist durch: Ab jetzt darf das Band die Farbe der Säule zeigen.
  const [gelost, setGelost] = useState<string | null>(null);
  const [voll, setVoll] = useState(false);
  // Für welche Abwesenden der Hinweis „… ist offline und setzt aus“ schon durchgelaufen ist.
  const [gemeldet, setGemeldet] = useState<string | null>(null);
  const rand = useSafeAreaInsets();
  const { width } = useFenster();
  // So breit darf das Rundenschild neben Chips und Knöpfen werden (Lobby-Test 23.12.: auf
  // schmalen Handys schoben sich die Chips über „Runde 10/…“).
  const [schildPlatz, setSchildPlatz] = useState<number | null>(null);
  const schriftFaktor = useSchriftFaktor();
  useHintergrundmusik(true);
  // Chips oben: der Stand von vor der Auflösung, solange sie läuft (Lobby-Test 25.12., A4: Die
  // Zahl sprang schon beim Trommelwirbel und verriet das Ergebnis vor dem Aufdecken).
  const [chipsVorher, setChipsVorher] = useState<number | null>(null);
  /** Die Runde, deren Zwischenstand schon zu sehen ist (nach Ansage und Trommelwirbel). */
  const [standGezeigt, setStandGezeigt] = useState<number | null>(null);

  const partie = sicht.partie;
  const phase = partie?.phase;
  // Zuschauer können jederzeit gehen, auch während Podium und Ehrungen (Wunsch des Nutzers).
  const zuschauer = !sicht.istHost && !partie?.spieler.some((s) => s.id === sicht.ich);
  // Android-Zurück öffnet das Menü, statt die Partie zu verlassen (DECISIONS.md).
  useEffect(() => {
    const abo = BackHandler.addEventListener('hardwareBackPress', () => {
      if (zuschauer || phase !== 'endstand') setMenue(true);
      return true;
    });
    return () => abo.remove();
  }, [phase, zuschauer]);

  // Joker dieser Runde für die Chip-Anzeigen (SPEC 8).
  const jokerRunde = partie?.joker.runde;
  // Chaos-Runde „Sicherheitsnetz“ im Spiel: Verluste zeigen „· vorerst“ (Lars 25.12.2026, Lobby-Test A15).
  const netz = partie?.phase === 'spiel' && chaosDerRunde(partie)?.regel === 'sicherheitsnetz';
  // Chaos-Runde „Alles doppelt“ oder „Aufholjagd“ im Spiel: Die Werte tragen ein „×2“.
  const chaosRegel = partie?.phase === 'spiel' ? chaosDerRunde(partie)?.regel : undefined;
  const chipsVorRunde = partie?.chipsVorRunde;
  const chaos = useMemo(
    () => chaosVerdoppelt(chaosRegel, chipsVorRunde ?? {}),
    [chaosRegel, chipsVorRunde],
  );
  const jokerSpieler = partie?.spieler;
  // Wer mir die Zeit halbiert hat, steht bis zur Auflösung nur in meiner eigenen Sicht: Das Ziel
  // ist für alle anderen verdeckt (Durchspieltest 9z).
  const meineId = sicht.ich;
  const meinHalbierer = sicht.privat?.joker.halbiertVon ?? null;
  const jokerWirkung = useMemo(() => {
    const von = new Map(zeitHalbiertVon(jokerRunde ? { runde: jokerRunde } : undefined));
    if (meinHalbierer) von.set(meineId, meinHalbierer);
    return {
      halbiert: new Set([
        ...halbierteZeit(jokerRunde ? { runde: jokerRunde } : undefined),
        ...von.keys(),
      ]),
      halbiertVon: new Map(
        [...von].map(([ziel, wer]) => [ziel, jokerSpieler?.find((s) => s.id === wer)?.name ?? '']),
      ),
      doppelt: doppelterEinsatz(jokerRunde ? { runde: jokerRunde } : undefined),
      netz,
      chaos,
    };
  }, [jokerRunde, jokerSpieler, meineId, meinHalbierer, netz, chaos]);

  // Neuer Bildschirm (Phase, Runde, Schritt oder eigener Zug): Die Scrollfläche beginnt wieder oben
  // (DECISIONS.md „Nichts bleibt oben abgeschnitten“). Im eigenen Zug bleibt sie stehen.
  const schritt = (partie?.runde?.ansicht as { schritt?: unknown } | undefined)?.schritt;
  const schrittName = typeof schritt === 'string' ? schritt : '';
  const zugName = sicht.privat?.zug?.name ?? '';
  const bildschirm = [
    partie?.phase ?? '',
    partie?.rundeIndex ?? 0,
    partie?.runde?.id ?? '',
    schrittName,
    zugName,
  ].join('|');
  // Passt ein Bildschirm nicht, wird er knapper gesetzt, wie im Ein-Handy-Modus (DECISIONS.md
  // „Kein Scrollen: Bildschirme passen sich an“). Der eigene Zug sieht anders aus als das Warten.
  const einpassen = useEinpassen(
    bildschirm,
    [
      'lobby',
      partie?.phase ?? '',
      partie?.runde?.id ?? '',
      schrittName,
      zugName,
      partie?.spieler.length ?? 0,
    ].join('|'),
  );
  const masse = useBandMasse(einpassen.enge);
  // Die Spielkarte setzt sich selbst knapper und zieht ihr Farbband um den normalen Abstand nach
  // oben (`BandFuss` ohne Stufe). Der Rand darüber muss dazu passen, sonst überdeckte das Band die
  // Schilder im Kopf, wenn die Stufe des vorigen Bildschirms noch galt (iPhone 14 Plus, 10c).
  const masseKarte = useBandMasse(0);

  if (!partie) return null;
  const { raum, istHost, ich } = sicht;
  const z = alsZustand(partie);
  const plan = partie.plan[partie.rundeIndex] ?? null;
  const host = raum.mitglieder.find((m) => m.id === raum.hostId);
  const selbst = partie.spieler.find((s) => s.id === ich);
  // Wer offline war, setzt aus und behält seine Chips (DECISIONS.md „Lobby: Wer offline ist,
  // setzt aus“). Er sieht sie weiter und erfährt, wann er wieder dabei ist.
  const aussetzer = selbst
    ? undefined
    : [...partie.wartend, ...(partie.abwesend ?? [])].find(
        (s) => s.id === ich && s.chips !== undefined,
      );
  // Solange eine Auflösung läuft (niemand muss etwas eingeben) und bis der Zwischenstand wirklich
  // zu sehen ist, bleibt oben der alte Stand stehen. Das Finale regelt es selbst (siehe unten).
  const aufloesungLaeuft =
    (partie.phase === 'spiel' &&
      partie.runde?.id !== 'finale' &&
      partie.runde?.anzeige !== undefined) ||
    (partie.phase === 'zwischenstand' && standGezeigt !== partie.rundeIndex);
  const meineChips = selbst?.chips ?? null;
  if (!aufloesungLaeuft && chipsVorher !== meineChips) setChipsVorher(meineChips);
  // Finale: Beim Aufdecken stehen die neuen Chips schon fest. Oben steht bis zum Weiter der Stand
  // davor, sonst verrät er das eigene Ergebnis vor dem Aufdecken (10b).
  const finaleAufdeckung =
    partie.phase === 'spiel' && partie.runde?.id === 'finale'
      ? (partie.runde.ansicht as FinaleAnsicht)
      : null;
  const finaleNoch =
    finaleAufdeckung?.schritt === 'aufdecken'
      ? (finaleAufdeckung.aufdeckung.find((a) => a.spieler === ich)?.aenderung ?? 0)
      : 0;
  // Neu im Raum, während schon gespielt wird: Er steigt beim nächsten Spiel ein, ins Finale nie,
  // dann erst bei der Revanche (Lobby-Test 24.12.: vorher ohne Hinweis).
  const nachruecker =
    !selbst && !aussetzer && partie.wartend.some((s) => s.id === ich && s.chips === undefined);
  const bestiehlt = partie.spieler.find((s) => s.id === sicht.privat?.joker.bestiehlt);
  const letztesSpielLaeuft =
    partie.phase === 'stechen' ||
    (partie.phase === 'spiel' && partie.rundeIndex >= partie.plan.length - 1);
  // Wer aussetzt, behält in der laufenden Auflösung Namen und Bild (A18).
  merkeAussetzende(aussetzendeVon(partie));
  const abwesend = (partie.abwesend ?? []).filter((s) => s.id !== ich);
  const abwesendSchluessel = abwesend.map((s) => s.id).join(',');
  // Melden (DECISIONS.md „Melden in der Lobby“): den Inhalt der laufenden Runde oder jemanden im Raum.
  const melden = {
    raum: raum.code,
    spiel: partie.phase === 'spiel' || partie.phase === 'spielkarte' ? (plan?.id ?? null) : null,
    runde: partie.phase === 'spiel' || partie.phase === 'spielkarte' ? partie.rundeIndex + 1 : null,
    mitspieler: raum.mitglieder
      .filter((m) => m.id !== ich)
      .map((m) => ({ id: m.id, name: m.name })),
  };
  const Hilfe = symbol.hilfe;
  const hilfeGesperrt =
    partie.phase === 'spielkarte' &&
    plan?.id !== 'finale' &&
    (partie.vorspann === 'joker' || partie.vorspann === 'walze');
  const Menue = symbol.menue;
  const Verlassen = symbol.verlassen;
  const titel =
    partie.phase === 'stechen'
      ? t('stechen.titel')
      : partie.phase === 'endstand'
        ? t('partie.endstand')
        : plan?.id === 'finale'
          ? t('partie.finale')
          : // Kurz, damit neben Chips, Musik, „?“ und Menü alles in eine Zeile passt.
            t('lobby.rundeKurz', { nummer: partie.rundeIndex + 1, anzahl: partie.plan.length });
  const durchgangRoh =
    (partie.phase === 'spiel' ? kopfDurchgang : null) ?? partie.runde?.durchgang ?? null;
  const durchgang = durchgangRoh?.still ? null : durchgangRoh;
  const durchgangText = durchgang
    ? t(`partie.durchgang.${durchgang.art}`, { nummer: durchgang.nummer, anzahl: durchgang.anzahl })
    : '';
  // Reicht der Platz nicht, steht nur „10/12“ da, und die Schrift wird etwas kleiner.
  const innen = schildPlatz === null ? null : schildPlatz - 2 * PILLE_RAND;
  const passt = (text: string, pt: number) =>
    innen === null ? 1 : faktorFuerZeile(text, innen, pt * schriftFaktor);
  const istRunde =
    partie.phase !== 'stechen' && partie.phase !== 'endstand' && plan?.id !== 'finale';
  const zeigeTitel =
    istRunde && passt(titel, schriftgroesse.text) < TITEL_MIN
      ? t('lobby.rundeZahl', { nummer: partie.rundeIndex + 1, anzahl: partie.plan.length })
      : titel;
  const titelKleiner = Math.max(TITEL_MIN, passt(zeigeTitel, schriftgroesse.text));
  // Passt „Duell 1 von 2“ auch verkleinert nicht, steht „Duell 1/2“ da (Gegenprüfung 24.12.2026,
  // 360 pt breit als Zuschauer).
  const durchgangKurz = !!durchgang && passt(durchgangText, schriftgroesse.minimum) < 0.7;
  const durchgangZeigen =
    durchgang && durchgangKurz
      ? t(`partie.durchgangKurz.${durchgang.art}`, {
          nummer: durchgang.nummer,
          anzahl: durchgang.anzahl,
        })
      : durchgangText;
  const durchgangKleiner = Math.max(0.7, passt(durchgangZeigen, schriftgroesse.minimum));

  // Kopfband wie im Ein-Handy-Modus: Säulenfarbe, sobald das Spiel feststeht, Signalrot im Finale.
  const rundenSchluessel = `${partie.rundeIndex}-${plan?.id ?? ''}`;
  const imSpiel =
    partie.phase === 'spiel' ||
    partie.phase === 'zwischenstand' ||
    (partie.phase === 'spielkarte' && (plan?.id === 'finale' || gelost === rundenSchluessel));
  const band =
    !plan || !imSpiel
      ? neutralFlaeche
      : plan.id === 'finale'
        ? akzentFlaeche
        : saeulenFlaeche[MINISPIELE[plan.id].saeule];
  const bogen = voll ? null : (
    <View
      pointerEvents="none"
      style={[styles.bogen, { left: -Math.max(0, (width - INHALT_MAX) / 2) }]}
    >
      <Bandbogen farbe={band.basis} breite={width} tiefe={masse.bogen} />
    </View>
  );

  // Entfernen geht über den Raum, damit der Spieler auch nicht wieder beitreten kann (SPEC 4.6).
  const hostSenden = (aktion: PartieAktion) => {
    if (aktion.typ === 'spielerEntfernen') void entferneAusLobby(aktion.spieler);
    else sendeLobby(aktion);
  };

  return (
    <BandFarbeProvider value={band}>
      <BandVollProvider value={setVoll}>
        <View
          style={[styles.wurzel, { backgroundColor: voll ? band.basis : farben.hintergrund }]}
          testID="lobby-partie"
        >
          <View style={{ backgroundColor: band.basis, paddingTop: rand.top }}>
            <View style={styles.kopf}>
              <View
                style={styles.titel}
                accessible
                accessibilityRole="header"
                accessibilityLabel={durchgangText ? `${titel}, ${durchgangText}` : titel}
                onLayout={(e) => setSchildPlatz(Math.round(e.nativeEvent.layout.width))}
              >
                <View style={[styles.pille, { backgroundColor: band.kante }]}>
                  <View style={styles.pilleText}>
                    <Schrift
                      art="textFett"
                      farbe={textAufFlaeche}
                      numberOfLines={1}
                      verkleinern={titelKleiner}
                      testID="partie-runde"
                    >
                      {zeigeTitel}
                    </Schrift>
                    <DurchgangZeile
                      durchgang={durchgang}
                      verkleinern={durchgangKleiner}
                      kurz={durchgangKurz}
                    />
                  </View>
                </View>
                {partie.pausiert ? (
                  <Schrift art="klein" farbe={textAufFlaeche} testID="partie-pausiert">
                    {t('partie.pausiert')}
                  </Schrift>
                ) : null}
              </View>
              {gross ? null : selbst || aussetzer ? (
                <View style={[styles.chips, { backgroundColor: farben.flaeche }]}>
                  <ChipAnzeige
                    betrag={
                      selbst && aufloesungLaeuft && chipsVorher !== null
                        ? chipsVorher
                        : (selbst?.chips ?? aussetzer?.chips ?? 0) - (selbst ? finaleNoch : 0)
                    }
                    testID="lobby-meine-chips"
                  />
                </View>
              ) : (
                <View style={[styles.chips, { backgroundColor: band.kante }]}>
                  <Schrift art="etikett" farbe={textAufFlaeche} testID="lobby-zuschauer-schild">
                    {t('lobby.zuschauerSchild')}
                  </Schrift>
                </View>
              )}
              {/* Jeder schaltet die Musik auf seinem eigenen Handy (DECISIONS.md). */}
              {gross ? null : <MusikKnopf testID="lobby-musik" />}
              {!gross && plan && partie.phase !== 'endstand' ? (
                <Taste
                  accessibilityRole="button"
                  accessibilityLabel={t('partie.hilfe')}
                  // Während Joker-Ziehen und Walze würde die Spielkarte das Spiel verraten.
                  accessibilityState={{ disabled: hilfeGesperrt }}
                  disabled={hilfeGesperrt}
                  onPress={() => setAnleitung(true)}
                  style={[styles.symbolKnopf, hilfeGesperrt && styles.gesperrt]}
                  testID="partie-hilfe"
                >
                  <View style={[styles.kreis, { backgroundColor: band.kante }]}>
                    <Hilfe size={24} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
                  </View>
                </Taste>
              ) : null}
              {!gross && zuschauer ? (
                <Taste
                  accessibilityRole="button"
                  accessibilityLabel={t('lobby.verlassen')}
                  onPress={() => setMenue(true)}
                  style={styles.symbolKnopf}
                  testID="lobby-zuschauer-verlassen"
                >
                  <View style={[styles.kreis, { backgroundColor: band.kante }]}>
                    <Verlassen size={24} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
                  </View>
                </Taste>
              ) : !gross && partie.phase !== 'endstand' ? (
                <Taste
                  accessibilityRole="button"
                  accessibilityLabel={t('partie.menue')}
                  onPress={() => setMenue(true)}
                  style={styles.symbolKnopf}
                  testID="partie-menue"
                >
                  <View style={[styles.kreis, { backgroundColor: band.kante }]}>
                    <Menue size={24} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
                  </View>
                </Taste>
              ) : null}
            </View>
            {/* Wie weit die Partie ist, unauffällig unten im Band (Lars 25.12.2026). */}
            <PartieFortschritt
              anteil={partieAnteil({
                phase: partie.phase,
                rundeIndex: partie.rundeIndex,
                planLaenge: partie.plan.length,
                durchgang,
              })}
            />
            {!sicht.verbunden || sicht.hostFehlt ? (
              <View style={styles.hinweis}>
                <Banner
                  art="fehler"
                  text={t(
                    !sicht.verbunden
                      ? sicht.istHost
                        ? 'lobby.verbindungWegHost'
                        : 'lobby.verbindungWeg'
                      : 'lobby.hostFehlt',
                  )}
                  testID="lobby-getrennt"
                />
              </View>
            ) : null}
            {aussetzer && partie.phase !== 'endstand' ? (
              <View style={styles.hinweis}>
                <Banner
                  art="info"
                  text={t(
                    letztesSpielLaeuft
                      ? 'lobby.wiederDaEnde'
                      : partie.phase === 'spiel'
                        ? 'lobby.wiederDa'
                        : 'lobby.wiederDaGleich',
                  )}
                  testID="lobby-setzt-aus"
                />
              </View>
            ) : null}
            {nachruecker && partie.phase !== 'endstand' ? (
              <View style={styles.hinweis}>
                <Banner
                  art="info"
                  text={t(
                    neuerSpielerSpieltNochMit(partie)
                      ? 'lobby.nachruecker'
                      : 'lobby.nachrueckerEnde',
                  )}
                  testID="lobby-nachruecker"
                />
              </View>
            ) : null}
            {/* Joker „Taschendieb“: Nur das Handy des Diebs kennt das Ziel (DECISIONS.md „Joker:
                Taschendieb statt Ergebnis klauen“). */}
            {partie.phase === 'spiel' && bestiehlt ? (
              <View style={styles.hinweis}>
                <Banner
                  art="info"
                  text={t('joker.bestiehlt', { name: bestiehlt.name })}
                  testID="lobby-bestiehlt"
                />
              </View>
            ) : null}
            {abwesend.length > 0 && gemeldet !== abwesendSchluessel ? (
              <View style={styles.hinweis}>
                <Banner
                  key={abwesendSchluessel}
                  art="info"
                  text={abwesendText(t, abwesend, raum)}
                  dauerMs={OFFLINE_HINWEIS_MS}
                  onFertig={() => setGemeldet(abwesendSchluessel)}
                  testID="lobby-offline"
                />
              </View>
            ) : null}
          </View>

          <JokerKontext.Provider value={jokerWirkung}>
            {/* Hausregel „Tempo“: Fristen vom Host sind schon umgerechnet, die Anzeigen für
                Wartende rechnen hier (SPEC 4.8, 15.2). */}
            <TempoKontext.Provider value={partie.tempo ?? 1}>
              <WeiterKontext.Provider
                value={istHost ? { wartenAuf: null } : { wartenAuf: host?.name ?? '' }}
              >
                {partie.phase === 'spielkarte' && plan ? (
                  <View
                    style={[
                      styles.karte,
                      { paddingTop: masseKarte.abstand, paddingBottom: abstand.l + rand.bottom },
                    ]}
                  >
                    {bogen}
                    <RundenStart
                      key={rundenSchluessel}
                      sicht={sicht}
                      zustand={z}
                      onGelost={() => setGelost(rundenSchluessel)}
                    />
                  </View>
                ) : (
                  // Mit Tastatur (Emoji-Rätsel) rückt der Inhalt auf dem iPhone über sie; Android
                  // verkleinert das Fenster von selbst.
                  <KeyboardAvoidingView
                    style={styles.wurzel}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    // In der Pause nimmt das Spiel keine Tipps an, auch keine Einsätze (10b).
                    pointerEvents={partie.pausiert ? 'none' : 'auto'}
                    testID="lobby-spielflaeche"
                  >
                    <PlatzMelderProvider value={einpassen.meldePlatz}>
                      <Scrollflaeche
                        schluessel={bildschirm}
                        contentContainerStyle={[
                          styles.inhalt,
                          { paddingTop: masse.abstand, paddingBottom: abstand.s + rand.bottom },
                        ]}
                      >
                        <EngeProvider value={einpassen.enge}>
                          {bogen}
                          {/* Senkrecht mittig wie im Ein-Handy-Modus (DECISIONS.md „Alles senkrecht mittig“). */}
                          <BandMitte>
                            <WarteUhrKontext.Provider value={sicht.uhr}>
                              <Inhalt
                                sicht={sicht}
                                zustand={z}
                                onVerlassen={onVerlassen}
                                zuschauer={zuschauer}
                                gross={gross}
                                onStandGezeigt={() => setStandGezeigt(partie.rundeIndex)}
                              />
                            </WarteUhrKontext.Provider>
                          </BandMitte>
                        </EngeProvider>
                      </Scrollflaeche>
                    </PlatzMelderProvider>
                  </KeyboardAvoidingView>
                )}
              </WeiterKontext.Provider>
            </TempoKontext.Provider>
          </JokerKontext.Provider>
        </View>

        {istHost ? (
          <HostMenue
            sichtbar={menue && partie.phase !== 'endstand'}
            zustand={z}
            senden={hostSenden}
            onSpielerHinzufuegen={() => setNeue(true)}
            onSchliessen={() => setMenue(false)}
            onRaumVerlassen={onVerlassen}
            ich={sicht.ich}
            meldenKarte={(zurueck, schliessen) => (
              <MeldenKarte {...melden} onZurueck={zurueck} onFertig={schliessen} />
            )}
          />
        ) : (
          <LobbyMenue
            sichtbar={menue && (zuschauer || partie.phase !== 'endstand')}
            onSchliessen={() => setMenue(false)}
            onVerlassen={onVerlassen}
            melden={melden}
          />
        )}
        <Dialog
          sichtbar={neue}
          titel={t('lobby.neueSpielerTitel', { code: raum.code })}
          text={t('lobby.neueSpielerText')}
          haupt={{ titel: t('partie.schliessen'), onPress: () => setNeue(false) }}
          onSchliessen={() => setNeue(false)}
          testID="lobby-neue-spieler"
        />
        {plan ? (
          // In der Lobby läuft die Zeit weiter, während die Spielkarte offen ist (SPEC 10.2).
          <Modal
            visible={anleitung}
            animationType="slide"
            onRequestClose={() => setAnleitung(false)}
          >
            <SafeAreaView
              style={[
                styles.wurzel,
                styles.karte,
                styles.modal,
                { backgroundColor: farben.hintergrund },
              ]}
            >
              <SpielkartenAnsicht
                id={plan.id}
                onLos={() => setAnleitung(false)}
                losTitel={t('partie.schliessen')}
                spielerzahl={spielerzahlZumStart(alsZustand(partie))}
                lobby
              />
            </SafeAreaView>
          </Modal>
        ) : null}
      </BandVollProvider>
    </BandFarbeProvider>
  );
}

type TeilProps = { sicht: LobbySicht; zustand: PartieZustand };

/**
 * Anfang einer Runde auf dem eigenen Handy (DECISIONS.md „Lobby: Joker-Ziehen und Walze
 * gleichzeitig, der Host schaltet weiter“): Der Vorspann steht im Zustand des Hosts, deshalb
 * sehen alle Handys zur selben Zeit dasselbe. Erst ziehen alle ihren Joker (nur der Host kann
 * „Spiel auslosen“), dann läuft die Walze überall gleich (nur der Host kann überspringen), dann
 * die Spielkarte mit „Ich bin bereit“.
 */
function RundenStart({ sicht, zustand: z, onGelost }: TeilProps & { onGelost: () => void }) {
  const { t } = useTranslation();
  const { istHost, ich, privat, raum } = sicht;
  const partie = sicht.partie!;
  const plan = partie.plan[partie.rundeIndex]!;
  const selbst = spielerMitId(partie.spieler, ich);
  const vorspann = partie.vorspann ?? 'karte';
  // Für welche Runde hier die Walze läuft und ihr Ergebnis noch nicht lange genug stand. Ist der
  // Host schon weiter, steht das geloste Spiel trotzdem noch kurz da (Lars 23.12.2026).
  const walzeHier = vorspann === 'walze' ? partie.rundeIndex : null;
  const [walzeLaeuft, setWalzeLaeuft] = useState<number | null>(walzeHier);
  const [zuletztWalze, setZuletztWalze] = useState(walzeHier);
  if (walzeHier !== zuletztWalze) {
    setZuletztWalze(walzeHier);
    if (walzeHier !== null) setWalzeLaeuft(walzeHier);
  }
  const nachlauf = vorspann === 'karte' && walzeLaeuft === partie.rundeIndex;
  const [chaosGezeigt, setChaosGezeigt] = useState(false);
  const veto = vorspann === 'walze' ? vetoDieserRunde(z) : undefined;
  const [vetoGezeigt, setVetoGezeigt] = useState(false);
  // Vor der Spielkarte wählt jeder für sich: Video oder Anleitung (DECISIONS.md „Vor dem Spiel:
  // Video oder Anleitung“). Das Video läuft mit Ton auf dem eigenen Handy und endet auf der Karte.
  const [wahl, setWahl] = useState<'offen' | 'video' | 'karte'>(() =>
    erklaervideo(plan.id) ? 'offen' : 'karte',
  );
  const istSpielerHier = partie.spieler.some((s) => s.id === ich);
  const [videoAuf, setVideoAuf] = useState(false);
  const schaut = wahl === 'video' || videoAuf;
  // Der Host erfährt, wer gerade schaut, für den Wartetext der anderen.
  useEffect(() => {
    if (!istSpielerHier || !schaut) return;
    sendeLobby({ typ: 'video', spieler: ich, schaut: true });
    return () => sendeLobby({ typ: 'video', spieler: ich, schaut: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schaut, istSpielerHier]);

  // Sobald die Spielkarte da ist, zeigt das Band die Farbe der Säule.
  useEffect(() => {
    if (vorspann === 'karte' && !nachlauf) onGelost();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vorspann, nachlauf]);

  // Erst tippt jeder, der ziehen muss, an der Erklärung „Ich bin bereit“ (DECISIONS.md „Lobby:
  // Alle tippen „Bereit“, bevor die Joker gezogen werden“). Sind alle bereit, geht es bei allen
  // zugleich zu den Karten. Wie auf der Spielkarte überspringt der Host Handys ohne Verbindung
  // und kann nach 30 Sekunden ohne die Letzten freigeben.
  const freigegeben = partie.joker.vorgestellt;

  if (vorspann === 'joker') {
    const offen = partie.jokerOffen.map((id) => spielerMitId(partie.spieler, id).name);
    if (!freigegeben) {
      const bereit = partie.bereit ?? [];
      const fehlen = partie.jokerOffen.filter((id) => !bereit.includes(id));
      const mussZiehen = !!privat?.joker.ziehen;
      const ichBereit = mussZiehen && !fehlen.includes(ich);
      const nichtDa = fehlen.filter((id) => !raum.mitglieder.find((m) => m.id === id)?.anwesend);
      const namen = (ids: string[]) => ids.map((id) => spielerMitId(partie.spieler, id).name);
      const freigeben = () => sendeLobby({ typ: 'jokerVorgestellt' });
      return (
        <>
          <BereitStart
            aktiv={istHost}
            pausiert={steht(sicht)}
            runde={partie.rundeIndex}
            alleDaBereit={fehlen.length > 0 && fehlen.length === nichtDa.length}
            hostBereit={ichBereit || !mussZiehen}
            onLos={freigeben}
          />
          <JokerErklaerung
            onVerstanden={() => {
              if (mussZiehen) sendeLobby({ typ: 'bereit', spieler: ich });
            }}
            knopfTitel={t('lobby.bereit')}
            wartetText={!mussZiehen || ichBereit ? wartenAufText(t, namen(fehlen)) : undefined}
            fuss={
              <BereitStand
                bereit={partie.jokerOffen.length - fehlen.length}
                alle={partie.jokerOffen.length}
                nichtDa={namen(nichtDa)}
                trotzdem={istHost && (ichBereit || !mussZiehen) && fehlen.length > 0}
                runde={partie.rundeIndex}
                onTrotzdem={freigeben}
                text={t('lobby.jokerBereitStand', {
                  bereit: partie.jokerOffen.length - fehlen.length,
                  alle: partie.jokerOffen.length,
                })}
              />
            }
          />
        </>
      );
    }
    // Nach dem Ziehen tippt jeder „Ich bin bereit“; sind alle bereit, startet die Walze von selbst
    // (Wunsch des Nutzers 26.12.2026). Handys ohne Verbindung überspringt der Host nach kurzer
    // Pause, nach 30 Sekunden kann er ohne die Letzten weiter.
    const fehlenNach = partie.jokerNochNichtBereit ?? [];
    const mussBestaetigen = fehlenNach.includes(ich);
    const hatGezogen = !!privat?.joker.karte;
    const nichtDaNach = fehlenNach.filter(
      (id) => !raum.mitglieder.find((m) => m.id === id)?.anwesend,
    );
    const namenNach = (ids: string[]) => ids.map((id) => spielerMitId(partie.spieler, id).name);
    const zumLosen = () => sendeLobby({ typ: 'auslosen' });
    const alleNach = partie.jokerZieher ?? 0;
    const fuss = (
      <View style={styles.leiste}>
        <BereitStart
          aktiv={istHost}
          pausiert={steht(sicht)}
          runde={partie.rundeIndex}
          alleDaBereit={fehlenNach.length > 0 && fehlenNach.length === nichtDaNach.length}
          hostBereit={!fehlenNach.includes(ich)}
          onLos={zumLosen}
        />
        {mussBestaetigen && hatGezogen ? (
          <Knopf
            titel={t('lobby.bereit')}
            onPress={() => sendeLobby({ typ: 'bereit', spieler: ich })}
            testID="lobby-joker-bereit"
          />
        ) : (
          <Schrift gedaempft mittig accessibilityLiveRegion="polite" testID="lobby-joker-wartet">
            {offen.length > 0
              ? t('lobby.jokerOffen', { namen: offen.join(', ') })
              : wartenAufText(t, namenNach(fehlenNach))}
          </Schrift>
        )}
        <BereitStand
          bereit={alleNach - fehlenNach.length}
          alle={alleNach}
          nichtDa={namenNach(nichtDaNach)}
          trotzdem={istHost && !mussBestaetigen && fehlenNach.length > 0}
          runde={partie.rundeIndex}
          onTrotzdem={zumLosen}
          text={t('lobby.jokerGezogenStand', {
            bereit: alleNach - fehlenNach.length,
            alle: alleNach,
          })}
        />
      </View>
    );
    if (privat && (privat.joker.ziehen || privat.joker.karte)) {
      const karte = privat.joker.karte;
      // Vor dem Ziehen liegen die Karten verdeckt: Was darunter ist, weiß nur der Host.
      const hand = privat.joker.hand ?? JOKER_TYPEN;
      return (
        <JokerZiehen
          spieler={selbst}
          hand={hand}
          gezogen={karte && privat.joker.hand ? hand.indexOf(karte.typ) : null}
          onZiehen={(index) => sendeLobby({ typ: 'jokerZiehen', spieler: ich, index })}
          weiterTitel={t('partie.weiter')}
          onWeiter={() => {}}
          fuss={fuss}
        />
      );
    }
    // Zuschauer und Spieler ohne Karten: wer noch zieht.
    return (
      <View style={styles.wartend}>
        <Schrift art="ueberschrift" mittig accessibilityRole="header">
          {t('lobby.jokerZiehenAlle')}
        </Schrift>
        {fuss}
      </View>
    );
  }

  if ((vorspann === 'walze' || nachlauf) && plan.id !== 'finale') {
    // Nach einem Veto erst die Ansage, dann die Walze (DECISIONS.md „Veto mit Ansage und neuer
    // Walze“). Die Walze des Hosts startet erst danach, also schickt er „gelost“ später.
    if (veto && !vetoGezeigt) {
      const wer = spielerMitId(partie.spieler, veto.spieler).name;
      return <VetoAnsage name={wer} onFertig={() => setVetoGezeigt(true)} />;
    }
    return (
      <Auslosung
        key={partie.rundeIndex}
        ziel={plan.id}
        runde={partie.rundeIndex}
        aus={partie.waehlbar?.filter((id) => LOBBY_SPIELE.includes(id)) ?? LOBBY_SPIELE}
        fest={!istHost}
        hinweis={istHost ? t('lobby.walzeHost') : undefined}
        anhalten={nachlauf}
        lobby
        onFertig={() => {
          setWalzeLaeuft(null);
          if (istHost && vorspann === 'walze') sendeLobby({ typ: 'gelost' });
        }}
      />
    );
  }

  // Chaos-Runde (DECISIONS.md „Chaos-Runde“): nach der Walze auf jedem Handy die Ankündigung,
  // danach steht die Regel über den Jokern. Nach einem Veto nur dann noch einmal, wenn die Regel
  // zum neuen Spiel neu gelost wurde (DECISIONS.md „Chaos-Ansage nach einem Veto“).
  const chaos = chaosDerRunde(partie);
  const chaosNeuGelost = !!vetoDieserRunde(z) && chaos?.neuFuer === plan.id;
  if (chaos && !chaosGezeigt && (partie.joker.runde.length === 0 || chaosNeuGelost)) {
    return (
      <ChaosAnkuendigung regel={chaos.regel} onWeiter={() => setChaosGezeigt(true)} vonSelbst />
    );
  }
  const offen = partie.jokerOffen.map((id) => spielerMitId(partie.spieler, id).name);
  const leiste = (
    <View style={styles.leiste}>
      {chaos ? <ChaosHinweis regel={chaos.regel} /> : null}
      <LobbyJokerLeiste
        zustand={z}
        privat={privat}
        ich={ich}
        spieler={partie.spieler}
        senden={sendeLobby}
        teil="ansagen"
      />
      {offen.length > 0 ? (
        <Schrift art="klein" gedaempft mittig testID="lobby-joker-offen">
          {t('lobby.jokerOffen', { namen: offen.join(', ') })}
        </Schrift>
      ) : null}
    </View>
  );

  // „Ich bin bereit“ (DECISIONS.md „Lobby: Ich bin bereit vor jeder Runde“): Jeder Spieler
  // bestätigt, dass er die Spielkarte gelesen hat; sind alle bereit, startet die Runde.
  const fehlen = nochNichtBereit(partie);
  const istSpieler = partie.spieler.some((s) => s.id === ich);
  const ichBereit = istSpieler && !fehlen.includes(ich);
  const namen = (ids: string[]) => ids.map((id) => spielerMitId(partie.spieler, id).name);
  const nichtDa = fehlen.filter((id) => !raum.mitglieder.find((m) => m.id === id)?.anwesend);
  const schauen = videoSchauerJetzt(partie).filter((id) => fehlen.includes(id));
  const wartetText =
    !istSpieler || ichBereit
      ? wartenAufText(t, namen(fehlen.filter((id) => !schauen.includes(id))), namen(schauen))
      : undefined;
  const bereitStart = (
    <BereitStart
      aktiv={istHost}
      pausiert={steht(sicht)}
      runde={partie.rundeIndex}
      alleDaBereit={fehlen.length > 0 && fehlen.length === nichtDa.length}
      hostBereit={ichBereit}
    />
  );
  const bereitStand = (
    <BereitStand
      bereit={partie.spieler.length - fehlen.length}
      alle={partie.spieler.length}
      nichtDa={namen(nichtDa)}
      trotzdem={istHost && ichBereit && fehlen.length > 0}
      runde={partie.rundeIndex}
    />
  );
  const video = wahl === 'video' ? erklaervideo(plan.id) : null;

  if (wahl === 'offen' && istSpieler && !ichBereit) {
    return (
      <>
        {bereitStart}
        <VideoOderAnleitung
          id={plan.id}
          lobby
          onVideo={() => setWahl('video')}
          onAnleitung={() => setWahl('karte')}
          onDirekt={() => sendeLobby({ typ: 'bereit', spieler: ich })}
          unten={
            <>
              {lobbyJokerKnopfDa(z, privat) ? (
                <LobbyJokerLeiste
                  zustand={z}
                  privat={privat}
                  ich={ich}
                  spieler={partie.spieler}
                  senden={sendeLobby}
                  teil="knopf"
                />
              ) : null}
              {bereitStand}
            </>
          }
        />
      </>
    );
  }

  return (
    <>
      {bereitStart}
      {video ? (
        <ErklaerVideo
          video={video}
          titel={t(KARTEN[plan.id].name)}
          sichtbar
          onSchliessen={() => setWahl('karte')}
          vonVorn
          schliesstAmEnde
        />
      ) : null}
      <SpielkartenAnsicht
        id={plan.id}
        onVideoOffen={setVideoAuf}
        onLos={() => {
          if (istSpieler) sendeLobby({ typ: 'bereit', spieler: ich });
        }}
        losTitel={t('lobby.bereit')}
        wartetText={wartetText}
        vorDemKnopf={leiste}
        knopfNebenLos={
          lobbyJokerKnopfDa(z, privat) ? (
            <LobbyJokerLeiste
              zustand={z}
              privat={privat}
              ich={ich}
              spieler={partie.spieler}
              senden={sendeLobby}
              teil="knopf"
            />
          ) : null
        }
        unterDemKnopf={bereitStand}
        spielerzahl={spielerzahlZumStart(alsZustand(partie))}
        lobby
      />
    </>
  );
}

/** Nach so langer Wartezeit kann der Host die Runde auch ohne die Letzten starten. */
export const TROTZDEM_NACH_MS = 30_000;
/** Kurze Pause, bevor der Host ohne nicht verbundene Spieler startet. */
const OHNE_GETRENNTE_NACH_MS = 2_000;

/**
 * Auf wen dieses Handy wartet. Wer gerade das Erklärvideo schaut, steht extra da („Mia schaut
 * noch das Video“), damit man weiß, warum es dauert.
 */
function wartenAufText(t: TFunction, namen: string[], schauen: string[] = []): string {
  if (namen.length + schauen.length === 0) return t('spielkarte.los');
  if (namen.length + schauen.length > 3)
    return t('lobby.wartenAufViele', { count: namen.length + schauen.length });
  const teile: string[] = [];
  if (namen.length > 0) teile.push(t('lobby.wartenAuf', { namen: namen.join(', ') }));
  if (schauen.length > 0)
    teile.push(t('lobby.schautVideo', { count: schauen.length, namen: schauen.join(' und ') }));
  return teile.join('. ');
}

/**
 * Beim Host: Sind alle verbundenen Spieler bereit und fehlen nur Handys ohne Verbindung (App
 * geschlossen, kein Netz), startet er die Runde nach kurzer Pause ohne sie. So bleibt die Partie
 * nie hängen, weil jemand gegangen ist.
 */
function BereitStart({
  aktiv,
  pausiert,
  runde,
  alleDaBereit,
  hostBereit,
  onLos = () => sendeLobby({ typ: 'losGehts' }),
}: {
  aktiv: boolean;
  pausiert: boolean;
  runde: number;
  alleDaBereit: boolean;
  hostBereit: boolean;
  /** Was „ohne sie weiter“ heißt; sonst startet die Runde. */
  onLos?: () => void;
}) {
  const los = aktiv && !pausiert && alleDaBereit && hostBereit;
  useEffect(() => {
    if (!los) return;
    const zeit = setTimeout(onLos, OHNE_GETRENNTE_NACH_MS);
    return () => clearTimeout(zeit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [los, runde]);
  return null;
}

/** Unter dem Knopf: wie viele bereit sind, wer übersprungen wird, und beim Host „Trotzdem starten“. */
function BereitStand({
  bereit,
  alle,
  nichtDa,
  trotzdem,
  runde,
  onTrotzdem = () => sendeLobby({ typ: 'losGehts' }),
  text,
}: {
  bereit: number;
  alle: number;
  nichtDa: string[];
  trotzdem: boolean;
  runde: number;
  onTrotzdem?: () => void;
  /** Statt „… Es geht los, wenn alle bereit sind.“ */
  text?: string;
}) {
  const { t } = useTranslation();
  // Die Wartezeit beginnt neu, sobald der Host bereit ist, und in jeder Runde.
  const [abgelaufenIn, setAbgelaufenIn] = useState<number | null>(null);
  useEffect(() => {
    if (!trotzdem) return;
    const zeit = setTimeout(() => setAbgelaufenIn(runde), TROTZDEM_NACH_MS);
    return () => {
      clearTimeout(zeit);
      setAbgelaufenIn(null);
    };
  }, [trotzdem, runde]);
  const abgelaufen = abgelaufenIn === runde;
  if (bereit === alle) return null;
  return (
    <View style={styles.bereitStand}>
      <Schrift art="klein" gedaempft mittig testID="lobby-bereit-stand">
        {nichtDa.length > 0
          ? t(nichtDa.length === 1 ? 'lobby.bereitOfflineEiner' : 'lobby.bereitOfflineMehrere', {
              namen: nichtDa.join(', '),
            })
          : (text ?? t('lobby.bereitStand', { bereit, alle }))}
      </Schrift>
      {trotzdem && abgelaufen ? (
        <Knopf
          art="text"
          titel={t('lobby.trotzdemStarten')}
          onPress={onTrotzdem}
          testID="lobby-trotzdem-starten"
        />
      ) : null}
    </View>
  );
}

function Inhalt({
  sicht,
  zustand: z,
  onVerlassen,
  zuschauer,
  gross,
  onStandGezeigt,
}: TeilProps & {
  onVerlassen: () => void;
  zuschauer: boolean;
  gross: boolean;
  /** Der Zwischenstand ist jetzt wirklich zu sehen: Ab da zeigt der Kopf die neuen Chips. */
  onStandGezeigt: () => void;
}) {
  const { t } = useTranslation();
  const { istHost, ich, privat, frist, raum } = sicht;
  const partie = sicht.partie!;
  const host = raum.mitglieder.find((m) => m.id === raum.hostId);
  // Nur wer wirklich Zuschauer ist, geht nach dem Endstand von selbst zum Start. Wer als Spieler
  // im Finale dazukam, bleibt für die Revanche im Raum.
  const zuschauerRolle = raum.mitglieder.find((m) => m.id === ich)?.rolle === 'zuschauer';
  // Wer nur zuschaut, weil der Raum voll war, bleibt und rückt bei der Revanche nach (Vorschlag 24).
  const wartetAufPlatz = useLobbyStore((s) => s.wartetAufPlatz);
  // Nach der Siegerehrung kommt ohne Vollversion erst die Werbung, aber nur auf „Zum Start“:
  // Die Revanche des Hosts wartet nicht auf eine Werbung, sonst warten alle anderen mit
  // (DECISIONS.md „Werbung und Vollversion zum Start“). Der große Bildschirm zeigt keine.
  const nachWerbung = useNachWerbung();
  const zumStartNachWerbung = gross ? onVerlassen : () => nachWerbung(onVerlassen);
  const rundeSenden = (aktion: { typ: string }) => sendeLobby({ typ: 'runde', aktion });
  const basis = {
    ich,
    spieler: partie.spieler,
    pausiert: steht(sicht),
    frist,
    senden: rundeSenden,
  };

  switch (partie.phase) {
    case 'zwischenstand':
      return (
        // Am Stück: erst die Ankündigung der Chaos-Runde, jedes Handy für sich (DECISIONS.md
        // „Chaos-Runde“).
        <ChaosVorZwischenstand
          key={`zwischenstand-${partie.rundeIndex}`}
          chaos={partie.chaosAnkuendigen ? chaosDerRunde(partie, partie.rundeIndex + 1) : null}
          vonSelbst
        >
          <Spannung trommel>
            <BeimErscheinen tu={onStandGezeigt} />
            {/* Beim Host geht es nach 7 Sekunden von selbst weiter; seine Sitzung zählt mit. */}
            <Zwischenstand
              zustand={z}
              dauerMs={ZWISCHENSTAND_LOBBY_MS}
              ich={zuschauer ? undefined : ich}
              onWeiter={() => {
                if (istHost) sendeLobby({ typ: 'weiter' });
              }}
            />
          </Spannung>
        </ChaosVorZwischenstand>
      );
    case 'stechen':
      return (
        <LobbyStechen
          partie={partie}
          privat={privat}
          ich={ich}
          frist={frist}
          senden={(aktion) => sendeLobby({ typ: 'stechen', aktion })}
        />
      );
    case 'endstand':
      return (
        <>
          <Endstand
            zustand={z}
            onRevanche={istHost ? () => void starteLobbyPartie() : undefined}
            revancheGesperrt={
              spielerIm(sicht.raum).length < SPIELER_MIN
                ? t('lobby.revancheZuWenige', { anzahl: SPIELER_MIN })
                : undefined
            }
            onZumStart={zumStartNachWerbung}
            gross={gross}
          />
          {/* Zuschauer gehen nach einer Weile von selbst zum Start, außer sie schauen weiter zu;
              der große Bildschirm bleibt stehen, bis jemand „Beenden“ tippt. */}
          {zuschauer && zuschauerRolle && wartetAufPlatz && !gross ? (
            <Schrift gedaempft mittig testID="lobby-nachruecken">
              {t('lobby.nachrueckenEnde', { name: host?.name ?? '' })}
            </Schrift>
          ) : zuschauer && zuschauerRolle && !gross ? (
            <ZuschauerEnde host={host?.name ?? ''} onZumStart={onVerlassen} />
          ) : !istHost ? (
            <Schrift gedaempft mittig testID="lobby-revanche-hinweis">
              {/* Zu wenige im Raum: Auch die Gäste lesen, warum es keine Revanche gibt (B25). */}
              {spielerIm(sicht.raum).length < SPIELER_MIN
                ? t('lobby.revancheZuWenige', { anzahl: SPIELER_MIN })
                : t('lobby.revancheHinweis', { name: host?.name ?? '' })}
            </Schrift>
          ) : null}
        </>
      );
    case 'spiel': {
      const runde = partie.runde;
      if (!runde) return null;
      // Zuschauer haben keine eigene Sicht (SPEC 13).
      const eigenes = privat ? privat.runde : null;
      switch (runde.id) {
        case 'schaetzWette':
          return (
            <SchaetzWetteLobby
              {...basis}
              ansicht={runde.ansicht as SchaetzWetteAnsicht}
              eigenes={eigenes as SchaetzWetteEigenes | null}
            />
          );
        case 'werVonUns':
          return (
            <WerVonUnsLobby
              {...basis}
              ansicht={runde.ansicht as WerVonUnsAnsicht}
              eigenes={eigenes as WerVonUnsEigenes | null}
            />
          );
        case 'innereUhr':
          return (
            <InnereUhrLobby
              {...basis}
              ansicht={runde.ansicht as InnereUhrAnsicht}
              eigenes={eigenes as InnereUhrEigenes | null}
            />
          );
        case 'finale':
          return (
            <FinaleLobby
              {...basis}
              ansicht={runde.ansicht as FinaleAnsicht}
              eigenes={eigenes as FinaleEigenes | null}
            />
          );
        default: {
          // Alle anderen Spiele laufen mit ihrem Bildschirm aus dem Ein-Handy-Modus.
          const eintrag = LOBBY_RUNDEN[runde.id];
          if (!eintrag) {
            // Kommt nicht vor: Die Lobby lost nur Spiele aus `LOBBY_SPIELE` aus.
            return <Schrift testID="lobby-spiel-fehlt">{t('lobby.spielFehlt')}</Schrift>;
          }
          return (
            <MitPosten
              spiel={runde.id}
              zustand={runde.anzeige}
              spieler={partie.spieler}
              // Auf dem großen Bildschirm kann niemand das „!“ antippen (Lobby-Test 26.12., B26).
              erklaeren={partie.rundeIndex === 0 && !gross}
            >
              <LobbySpiel
                // Ein neuer Auftritt beginnt frisch, auch wenn dasselbe Spiel noch einmal kommt.
                key={`${partie.rundeIndex}-${runde.id}`}
                eintrag={eintrag}
                ansicht={runde.ansicht}
                anzeige={runde.anzeige}
                privat={privat}
                ich={ich}
                istHost={istHost}
                spieler={partie.spieler}
                pausiert={steht(sicht)}
                frist={frist}
                abgelehnt={sicht.abgelehnt?.nr ?? null}
                senden={rundeSenden}
              />
            </MitPosten>
          );
        }
      }
    }
    default:
      return null;
  }
}

/** Meldet einmal, sobald es zu sehen ist (z. B. der Zwischenstand nach dem Trommelwirbel). */
function BeimErscheinen({ tu }: { tu: () => void }) {
  useEffect(() => {
    tu();
    // Nur einmal beim Erscheinen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

/**
 * Wer aussetzt: Wer selbst „Raum verlassen“ getippt hat, ist nicht „offline“, sondern gegangen
 * (Lobby-Test 25.12., B15). Im Raum steht er dann nicht mehr.
 */
export function abwesendText(
  t: TFunction,
  abwesend: readonly { id: string; name: string }[],
  raum: LobbySicht['raum'],
): string {
  const imRaum = new Set(raum.mitglieder.map((m) => m.id));
  const namen = (liste: readonly { name: string }[]) => liste.map((s) => s.name).join(', ');
  const gegangen = abwesend.filter((s) => !imRaum.has(s.id));
  const offline = abwesend.filter((s) => imRaum.has(s.id));
  const saetze: string[] = [];
  if (gegangen.length > 0)
    saetze.push(
      t(gegangen.length === 1 ? 'lobby.gegangenEiner' : 'lobby.gegangenMehrere', {
        namen: namen(gegangen),
      }),
    );
  if (offline.length > 0)
    saetze.push(
      t(offline.length === 1 ? 'lobby.offlineEiner' : 'lobby.offlineMehrere', {
        namen: namen(offline),
      }),
    );
  return saetze.join(' ');
}

/** Alle, die gerade nicht mitspielen, aber im laufenden Spiel noch genannt werden können. */
function aussetzendeVon(partie: OeffentlichePartie) {
  return [...(partie.abwesend ?? []), ...partie.wartend];
}

/** Innenrand des Rundenschilds links und rechts. */
const PILLE_RAND = abstand.m - 2;
/** So weit darf „Runde 10/12“ kleiner werden (17 auf 15 pt, SPEC 16.3), sonst steht nur „10/12“ da. */
const TITEL_MIN = schriftgroesse.minimum / schriftgroesse.text;

const styles = StyleSheet.create({
  wurzel: { flex: 1 },
  kopf: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.xs,
    paddingHorizontal: abstand.m,
    minHeight: TIPPFLAECHE_MIN + abstand.xs,
    width: '100%',
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
  titel: { flex: 1, minWidth: 0, alignItems: 'flex-start', gap: 2 },
  pille: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.xs + 2,
    minHeight: 36,
    maxWidth: '100%',
    paddingHorizontal: PILLE_RAND,
    // Mit der Durchgang-Zeile ist das Schild zweizeilig und braucht oben und unten etwas Luft.
    paddingVertical: 3,
    borderRadius: 18,
  },
  pilleText: { flexShrink: 1, minWidth: 0 },
  chips: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: abstand.s,
    borderRadius: 18,
  },
  symbolKnopf: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -abstand.xs,
  },
  gesperrt: { opacity: 0.4 },
  kreis: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bogen: { position: 'absolute', top: 0 },
  modal: { paddingVertical: abstand.l },
  hinweis: {
    paddingHorizontal: abstand.m,
    paddingBottom: abstand.xs,
    width: '100%',
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
  karte: {
    flex: 1,
    paddingHorizontal: abstand.l,
    width: '100%',
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
  inhalt: {
    flexGrow: 1,
    paddingHorizontal: abstand.m,
    gap: abstand.m,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  leiste: { gap: abstand.s },
  wartend: { flex: 1, justifyContent: 'center', gap: abstand.l },
  bereitStand: { alignItems: 'center', gap: abstand.xs },
});
