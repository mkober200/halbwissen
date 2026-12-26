import { chaosVerdoppelt } from '@/engine/chaos';
import { gibZeitZumZeichnen } from '@/ui/zeichnen';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Icon } from 'phosphor-react-native';
import {
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { doppelterEinsatz, halbierteZeit, zeitHalbiertVon } from '@/engine/joker';
import {
  aktuellerPlan,
  chaosAnkuendigen,
  durchgangDerRunde,
  chaosDerRunde,
  istChaosRunde,
  type PartieAktion,
  type PartieZustand,
  spielerzahlZumStart,
} from '@/engine/partie';
import type { StechenAktion } from '@/engine/stechen';
import { MINISPIELE } from '@/games';
import { FinaleRunde } from '@/games/finale/ui/FinaleRunde';
import type { FachgebietZustand } from '@/games/fachgebiet/logic';
import { FachgebietRunde } from '@/games/fachgebiet/ui/FachgebietRunde';
import type { FinaleZustand } from '@/games/finale/logic';
import { InnereUhrRunde } from '@/games/innereUhr/ui/InnereUhrRunde';
import type { InnereUhrZustand } from '@/games/innereUhr/logic';
import type { HoeherOderTieferZustand } from '@/games/hoeherOderTiefer/logic';
import { HoeherOderTieferRunde } from '@/games/hoeherOderTiefer/ui/HoeherOderTieferRunde';
import type { KennstDuMichZustand } from '@/games/kennstDuMich/logic';
import { KennstDuMichRunde } from '@/games/kennstDuMich/ui/KennstDuMichRunde';
import type { SchaetzWetteZustand } from '@/games/schaetzWette/logic';
import { SchaetzWetteRunde } from '@/games/schaetzWette/ui/SchaetzWetteRunde';
import type { GlaubstDuMirZustand } from '@/games/glaubstDuMir/logic';
import { GlaubstDuMirRunde } from '@/games/glaubstDuMir/ui/GlaubstDuMirRunde';
import type { HandAufsHerzZustand } from '@/games/handAufsHerz/logic';
import { HandAufsHerzRunde } from '@/games/handAufsHerz/ui/HandAufsHerzRunde';
import type { WerVonUnsZustand } from '@/games/werVonUns/logic';
import type { WundertueteZustand } from '@/games/wundertuete/logic';
import type { ChipturmZustand } from '@/games/chipturm/logic';
import { ChipturmRunde } from '@/games/chipturm/ui/ChipturmRunde';
import type { BuchstabensalatZustand } from '@/games/buchstabensalat/logic';
import { BuchstabensalatRunde } from '@/games/buchstabensalat/ui/BuchstabensalatRunde';
import type { RuhigeHandZustand } from '@/games/ruhigeHand/logic';
import { RuhigeHandRunde } from '@/games/ruhigeHand/ui/RuhigeHandRunde';
import type { TopZehnZustand } from '@/games/topZehn/logic';
import type { KnappDanebenZustand } from '@/games/knappDaneben/logic';
import { KnappDanebenRunde } from '@/games/knappDaneben/ui/KnappDanebenRunde';
import { TopZehnRunde } from '@/games/topZehn/ui/TopZehnRunde';
import type { ExotZustand } from '@/games/exot/logic';
import type { EinerMeinungZustand } from '@/games/einerMeinung/logic';
import type { FuenfHinweiseZustand } from '@/games/fuenfHinweise/logic';
import type { IchTrauZustand } from '@/games/ichTrauMirDasZu/logic';
import type { HalbeHalbeZustand } from '@/games/halbeHalbe/logic';
import { HalbeHalbeRunde } from '@/games/halbeHalbe/ui/HalbeHalbeRunde';
import type { DerTopfZustand } from '@/games/derTopf/logic';
import { DerTopfRunde } from '@/games/derTopf/ui/DerTopfRunde';
import { IchTrauRunde } from '@/games/ichTrauMirDasZu/ui/IchTrauRunde';
import { FuenfHinweiseRunde } from '@/games/fuenfHinweise/ui/FuenfHinweiseRunde';
import { EinerMeinungRunde } from '@/games/einerMeinung/ui/EinerMeinungRunde';
import type { ErfundeneWahrheitZustand } from '@/games/erfundeneWahrheit/logic';
import { ErfundeneWahrheitRunde } from '@/games/erfundeneWahrheit/ui/ErfundeneWahrheitRunde';
import { ExotRunde } from '@/games/exot/ui/ExotRunde';
import type { UmrisseFlaggenZustand } from '@/games/umrisseFlaggen/logic';
import { UmrisseFlaggenRunde } from '@/games/umrisseFlaggen/ui/UmrisseFlaggenRunde';
import type { SummenZustand } from '@/games/summen/logic';
import { SummenRunde } from '@/games/summen/ui/SummenRunde';
import type { GeraeuschemacherZustand } from '@/games/geraeuschemacher/logic';
import { GeraeuschemacherRunde } from '@/games/geraeuschemacher/ui/GeraeuschemacherRunde';
import type { ZeitstrahlZustand } from '@/games/zeitstrahl/logic';
import { ZeitstrahlRunde } from '@/games/zeitstrahl/ui/ZeitstrahlRunde';
import type { MerkDirDasZustand } from '@/games/merkDirDas/logic';
import { MerkDirDasRunde } from '@/games/merkDirDas/ui/MerkDirDasRunde';
import type { ReaktionZustand } from '@/games/reaktion/logic';
import { ReaktionRunde } from '@/games/reaktion/ui/ReaktionRunde';
import { WundertueteRunde } from '@/games/wundertuete/ui/WundertueteRunde';
import { WerVonUnsRunde } from '@/games/werVonUns/ui/WerVonUnsRunde';
import { revanche, sende, usePartieStore, verlassePartie } from '@/partie/store';
import { DurchgangZeile } from '@/partie/ui/DurchgangZeile';
import { useKopfDurchgang } from '@/partie/ui/kopfDurchgang';
import { Endstand } from '@/partie/ui/Endstand';
import { Spannung } from '@/partie/ui/gemeinsam';
import { HostMenue } from '@/partie/ui/HostMenue';
import { bildschirmArt, bildschirmSchluessel } from '@/partie/bildschirmSchluessel';
import { JokerTor } from '@/partie/ui/Joker';
import { JokerKontext } from '@/partie/ui/JokerKontext';
import { TempoKontext } from '@/ui/tempo';
import { MitPosten } from '@/partie/ui/PostenKontext';
import { MusikKnopf } from '@/partie/ui/MusikKnopf';
import { SpielkartenAnsicht } from '@/partie/ui/SpielkartenAnsicht';
import { ChaosVorZwischenstand } from '@/partie/ui/ChaosRunde';
import { PartieFortschritt, partieAnteil } from '@/partie/ui/PartieFortschritt';
import { RundenStart } from '@/partie/ui/RundenStart';
import { useHintergrundmusik } from '@/ui/musik';
import { StechenAnsicht } from '@/partie/ui/StechenAnsicht';
import { Zwischenstand } from '@/partie/ui/Zwischenstand';
import {
  Bandbogen,
  BandMitte,
  BandFarbeProvider,
  BandVollProvider,
  INHALT_MAX,
  useBandFarbe,
  useBandMasse,
} from '@/ui/Kopfband';
import { Schrift } from '@/ui/Schrift';
import { useEinpassen } from '@/ui/einpassen';
import { EngeProvider } from '@/ui/enge';
import { PlatzMelderProvider, Scrollflaeche } from '@/ui/Scrollflaeche';
import { SYMBOL_GEWICHT, spielSymbol, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  akzentFlaeche,
  type Flaechenfarbe,
  neutralFlaeche,
  saeulenFlaeche,
  schriftgroesse,
  textAufFlaeche,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { faktorFuerZeileGenau, fassungFuerZeile } from '@/ui/trennung';
import { useSchriftFaktor } from '@/ui/zugang';
import { Taste } from '@/ui/Taste';
import { useMitOnlineGrenze, useNachWerbung } from '@/werbung';

/**
 * Die laufende Partie im Ein-Handy-Modus (SPEC 4.4): zeigt je nach Phase Spielkarte, Runde,
 * Zwischenstand, Stechen oder Endstand. Oben stehen Runde, „?“ und das Host-Menü.
 */
export default function Partie() {
  const { t } = useTranslation();
  const z = usePartieStore((s) => s.zustand);
  const [menue, setMenue] = useState(false);
  const [anleitung, setAnleitung] = useState(false);
  // Leise Hintergrundmusik, solange die Partie offen ist (DECISIONS.md „Hintergrundmusik“).
  useHintergrundmusik(!!z);

  useEffect(() => {
    if (!z) router.replace('/start');
  }, [z]);

  // Android-Zurück öffnet das Host-Menü, statt die Partie zu verlassen (DECISIONS.md).
  useEffect(() => {
    const abo = BackHandler.addEventListener('hardwareBackPress', () => {
      if (z?.phase === 'endstand') {
        verlassePartie();
        return true;
      }
      setMenue(true);
      return true;
    });
    return () => abo.remove();
  }, [z?.phase]);

  const weiter = useCallback(() => {
    sende({ typ: 'weiter' });
  }, []);

  // Joker dieser Runde für Timer und Chip-Anzeigen (SPEC 8).
  const jokerRunde = z?.joker.runde;
  // Chaos-Runde „Sicherheitsnetz“ im Spiel: Verluste zeigen „· vorerst“ (Lars 25.12.2026, Lobby-Test A15).
  const netz = z?.phase === 'spiel' && chaosDerRunde(z)?.regel === 'sicherheitsnetz';
  // Chaos-Runde „Alles doppelt“ oder „Aufholjagd“ im Spiel: Die Werte tragen ein „×2“.
  const chaosRegel = z?.phase === 'spiel' ? chaosDerRunde(z)?.regel : undefined;
  const chipsVorRunde = z?.chipsVorRunde;
  const chaos = useMemo(
    () => chaosVerdoppelt(chaosRegel, chipsVorRunde ?? {}),
    [chaosRegel, chipsVorRunde],
  );
  const jokerSpieler = z?.spieler;
  const jokerWirkung = useMemo(
    () => ({
      halbiert: halbierteZeit(jokerRunde ? { runde: jokerRunde } : undefined),
      halbiertVon: new Map(
        [...zeitHalbiertVon(jokerRunde ? { runde: jokerRunde } : undefined)].map(([ziel, von]) => [
          ziel,
          jokerSpieler?.find((s) => s.id === von)?.name ?? '',
        ]),
      ),
      doppelt: doppelterEinsatz(jokerRunde ? { runde: jokerRunde } : undefined),
      netz,
      chaos,
    }),
    [jokerRunde, jokerSpieler, netz, chaos],
  );

  if (!z) return null;

  const plan = aktuellerPlan(z);
  // Das „?“ zeigt die Spielkarte und pausiert den Timer (SPEC 10.2 Punkt 4).
  const hilfeOeffnen = () => {
    if (!z.pausiert) sende({ typ: 'pause' });
    setAnleitung(true);
  };
  const hilfeSchliessen = () => {
    setAnleitung(false);
    sende({ typ: 'fortsetzen' });
  };

  return (
    <Rahmen
      zustand={z}
      onHilfe={plan && z.phase !== 'endstand' ? hilfeOeffnen : undefined}
      onMenue={z.phase !== 'endstand' ? () => setMenue(true) : undefined}
    >
      <JokerKontext.Provider value={jokerWirkung}>
        {/* Hausregel „Tempo“ für alle Timer (SPEC 4.8, 15.2). */}
        <TempoKontext.Provider value={z.tempo ?? 1}>
          <MitPosten
            spiel={z.runde?.id ?? null}
            zustand={z.runde?.zustand}
            spieler={z.spieler}
            erklaeren={z.rundeIndex === 0}
          >
            <Inhalt zustand={z} weiter={weiter} />
          </MitPosten>
        </TempoKontext.Provider>
      </JokerKontext.Provider>
      <HostMenue
        // Im Endstand ist das Menü nie offen, damit nichts über „Revanche“ liegt.
        sichtbar={menue && z.phase !== 'endstand'}
        zustand={z}
        senden={(aktion: PartieAktion) => sende(aktion)}
        onSpielerHinzufuegen={() => router.push('/ein-handy/neuer-spieler?ziel=partie')}
        onSchliessen={() => setMenue(false)}
        onVerlassen={() => verlassePartie()}
      />
      {plan ? (
        <Modal visible={anleitung} animationType="slide" onRequestClose={hilfeSchliessen}>
          <Vollbild>
            <SpielkartenAnsicht
              id={plan.id}
              onLos={hilfeSchliessen}
              losTitel={t('partie.schliessen')}
              spielerzahl={spielerzahlZumStart(z)}
            />
          </Vollbild>
        </Modal>
      ) : null}
    </Rahmen>
  );
}

function Inhalt({ zustand: z, weiter }: { zustand: PartieZustand; weiter: () => void }) {
  const rundeSenden = (aktion: { typ: string }) => sende({ typ: 'runde', aktion });
  const basis = { spieler: z.spieler, pausiert: z.pausiert, senden: rundeSenden };
  // Nach der Siegerehrung kommt ohne Vollversion erst die Werbung (DECISIONS.md).
  const nachWerbungAlle = useNachWerbung();
  // Ohne Internet darf die nächste Partie erst nach zwei Partien nicht starten (DECISIONS.md
  // „Werbung ohne Internet: eigene Werbung und Grenze“); laufende Partien sind nie betroffen.
  const mitOnlineGrenze = useMitOnlineGrenze();
  const [revancheLaedt, setRevancheLaedt] = useState(false);
  const starteRevanche = () => {
    setRevancheLaedt(true);
    // Erst den Drehkreis zeigen, dann die neue Partie zusammenstellen.
    void gibZeitZumZeichnen()
      .then(revanche)
      .finally(() => setRevancheLaedt(false));
  };
  // Je Siegerehrung nur einmal Werbung, auch wenn man nach „Zurück“ noch einmal tippt.
  const schonWerbung = useRef(false);
  useEffect(() => {
    if (z.phase !== 'endstand') schonWerbung.current = false;
  }, [z.phase]);
  const nachWerbung = (weiter: () => void) => {
    if (schonWerbung.current) {
      weiter();
      return;
    }
    schonWerbung.current = true;
    nachWerbungAlle(weiter);
  };

  switch (z.phase) {
    case 'zwischenstand':
      // Erst ein kurzer Trommelwirbel, dann der Zwischenstand (Wunsch des Nutzers).
      return (
        <ChaosVorZwischenstand
          key={`zwischenstand-${z.rundeIndex}`}
          chaos={chaosAnkuendigen(z) ? chaosDerRunde(z, z.rundeIndex + 1) : null}
        >
          <Spannung trommel>
            <Zwischenstand zustand={z} onWeiter={weiter} />
          </Spannung>
        </ChaosVorZwischenstand>
      );
    case 'stechen':
      return z.stechen ? (
        <StechenAnsicht
          stechen={z.stechen}
          spieler={z.spieler}
          pausiert={z.pausiert}
          senden={(aktion: StechenAktion) => sende({ typ: 'stechen', aktion })}
        />
      ) : null;
    case 'endstand':
      return (
        <Endstand
          zustand={z}
          onRevanche={() => nachWerbung(() => mitOnlineGrenze(starteRevanche))}
          revancheLaedt={revancheLaedt}
          onZumStart={() => nachWerbung(() => verlassePartie())}
        />
      );
    case 'spiel': {
      const runde = z.runde;
      if (!runde) return null;
      switch (runde.id) {
        case 'schaetzWette':
          return <SchaetzWetteRunde {...basis} zustand={runde.zustand as SchaetzWetteZustand} />;
        case 'werVonUns':
          return <WerVonUnsRunde {...basis} zustand={runde.zustand as WerVonUnsZustand} />;
        case 'innereUhr':
          return <InnereUhrRunde {...basis} zustand={runde.zustand as InnereUhrZustand} />;
        case 'glaubstDuMir':
          return <GlaubstDuMirRunde {...basis} zustand={runde.zustand as GlaubstDuMirZustand} />;
        case 'handAufsHerz':
          return <HandAufsHerzRunde {...basis} zustand={runde.zustand as HandAufsHerzZustand} />;
        case 'fachgebiet':
          return <FachgebietRunde {...basis} zustand={runde.zustand as FachgebietZustand} />;
        case 'kennstDuMich':
          return <KennstDuMichRunde {...basis} zustand={runde.zustand as KennstDuMichZustand} />;
        case 'hoeherOderTiefer':
          return (
            <HoeherOderTieferRunde {...basis} zustand={runde.zustand as HoeherOderTieferZustand} />
          );
        case 'wundertuete':
          return <WundertueteRunde {...basis} zustand={runde.zustand as WundertueteZustand} />;
        case 'chipturm':
          return <ChipturmRunde {...basis} zustand={runde.zustand as ChipturmZustand} />;
        case 'reaktion':
          return <ReaktionRunde {...basis} zustand={runde.zustand as ReaktionZustand} />;
        case 'merkDirDas':
          return <MerkDirDasRunde {...basis} zustand={runde.zustand as MerkDirDasZustand} />;
        case 'buchstabensalat':
          return (
            <BuchstabensalatRunde {...basis} zustand={runde.zustand as BuchstabensalatZustand} />
          );
        case 'ruhigeHand':
          return <RuhigeHandRunde {...basis} zustand={runde.zustand as RuhigeHandZustand} />;
        case 'zeitstrahl':
          return <ZeitstrahlRunde {...basis} zustand={runde.zustand as ZeitstrahlZustand} />;
        case 'summen':
          return <SummenRunde {...basis} zustand={runde.zustand as SummenZustand} />;
        case 'geraeuschemacher':
          return (
            <GeraeuschemacherRunde {...basis} zustand={runde.zustand as GeraeuschemacherZustand} />
          );
        case 'umrisseFlaggen':
          return (
            <UmrisseFlaggenRunde {...basis} zustand={runde.zustand as UmrisseFlaggenZustand} />
          );
        case 'topZehn':
          return <TopZehnRunde {...basis} zustand={runde.zustand as TopZehnZustand} />;
        case 'knappDaneben':
          return <KnappDanebenRunde {...basis} zustand={runde.zustand as KnappDanebenZustand} />;
        case 'erfundeneWahrheit':
          return (
            <ErfundeneWahrheitRunde
              {...basis}
              zustand={runde.zustand as ErfundeneWahrheitZustand}
            />
          );
        case 'einerMeinung':
          return <EinerMeinungRunde {...basis} zustand={runde.zustand as EinerMeinungZustand} />;
        case 'fuenfHinweise':
          return <FuenfHinweiseRunde {...basis} zustand={runde.zustand as FuenfHinweiseZustand} />;
        case 'ichTrauMirDasZu':
          return <IchTrauRunde {...basis} zustand={runde.zustand as IchTrauZustand} />;
        case 'halbeHalbe':
          return <HalbeHalbeRunde {...basis} zustand={runde.zustand as HalbeHalbeZustand} />;
        case 'derTopf':
          return <DerTopfRunde {...basis} zustand={runde.zustand as DerTopfZustand} />;
        case 'exot':
          return <ExotRunde {...basis} zustand={runde.zustand as ExotZustand} />;
        case 'finale':
          return <FinaleRunde {...basis} zustand={runde.zustand as FinaleZustand} />;
      }
      return null;
    }
    default:
      return null;
  }
}

/** Farbe des Kopfbands: Säulenfarbe, sobald das Spiel feststeht, Signalrot im Finale, sonst dunkel. */
function bandFarbe(z: PartieZustand, gelost: boolean): Flaechenfarbe {
  const plan = aktuellerPlan(z);
  // Auch der Zwischenstand bleibt in der Farbe des Spiels, das gerade lief (Wunsch des Nutzers
  // 23.12.: grau wirkte trostlos).
  const imSpiel =
    z.phase === 'spiel' || z.phase === 'zwischenstand' || (z.phase === 'spielkarte' && gelost);
  if (!plan || !imSpiel) return neutralFlaeche;
  return plan.id === 'finale' ? akzentFlaeche : saeulenFlaeche[MINISPIELE[plan.id].saeule];
}

/**
 * Kopfband in der Farbe der Säule mit „Runde 2 von 4“, Musik, „?“ und Menü; darunter der Inhalt
 * (DECISIONS.md „Spielbildschirme im neuen Design“). Der Inhalt kann das Band mit `BandFuss`
 * fortsetzen oder mit `useBandVoll` den ganzen Bildschirm färben.
 */
function Rahmen({
  zustand: z,
  onHilfe,
  onMenue,
  children,
}: {
  zustand: PartieZustand;
  onHilfe?: () => void;
  onMenue?: () => void;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const rand = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const plan = aktuellerPlan(z);
  const Hilfe = symbol.hilfe;
  const Menue = symbol.menue;
  const istRunde = z.phase !== 'stechen' && z.phase !== 'endstand' && plan?.id !== 'finale';
  const zahlen = { nummer: z.rundeIndex + 1, anzahl: z.plan.length };
  // Während der Chaos-Runde steht sie oben dabei (DECISIONS.md „Chaos-Runde“).
  const chaos = z.phase === 'spiel' && istChaosRunde(z) ? ` · ${t('chaos.imKopf')}` : '';
  const titel =
    z.phase === 'stechen'
      ? t('stechen.titel')
      : z.phase === 'endstand'
        ? t('partie.endstand')
        : plan?.id === 'finale'
          ? t('partie.finale')
          : t('partie.rundeVon', zahlen) + chaos;
  const spielkarte = z.phase === 'spielkarte' && plan;
  // Erst im Spiel: Auf der Spielkarte würde das Symbol oben das Ergebnis der Auslosung verraten.
  const SpielSymbol = plan && z.phase === 'spiel' ? spielSymbol[plan.id] : null;
  // Das Schild bleibt einzeilig (DECISIONS.md „Kopfschild am einen Handy: immer eine Zeile“):
  // Passt „Runde 5 von 6 · Chaos“ nicht, wird die Schrift etwas kleiner, danach steht
  // „Runde 5/6 · Chaos“ und zuletzt „5/6 · Chaos“ da, wie im Schild der Lobby.
  const [schildPlatz, setSchildPlatz] = useState<number | null>(null);
  const schriftFaktor = useSchriftFaktor();
  const innen =
    schildPlatz === null
      ? null
      : schildPlatz - 2 * PILLE_RAND - (SpielSymbol ? SYMBOL_IM_SCHILD + PILLE_LUECKE : 0);
  const schild = fassungFuerZeile(
    istRunde
      ? [titel, t('lobby.rundeKurz', zahlen) + chaos, t('lobby.rundeZahl', zahlen) + chaos]
      : [titel],
    innen,
    schriftgroesse.text * schriftFaktor,
    TITEL_MIN,
  );
  const kopfDurchgang = useKopfDurchgang();
  const durchgang = (z.phase === 'spiel' ? kopfDurchgang : null) ?? durchgangDerRunde(z);
  const durchgangText = durchgang
    ? t(`partie.durchgang.${durchgang.art}`, { nummer: durchgang.nummer, anzahl: durchgang.anzahl })
    : '';
  const durchgangPasst =
    innen === null
      ? 1
      : faktorFuerZeileGenau(durchgangText, innen, schriftgroesse.minimum * schriftFaktor);
  // Passt „Durchgang 1 von 3“ auch verkleinert nicht, steht „Durchgang 1/3“ da.
  const durchgangKurz = !!durchgang && durchgangPasst < DURCHGANG_MIN;
  const durchgangKleiner =
    durchgang && durchgangKurz && innen !== null
      ? Math.max(
          DURCHGANG_MIN,
          faktorFuerZeileGenau(
            t(`partie.durchgangKurz.${durchgang.art}`, {
              nummer: durchgang.nummer,
              anzahl: durchgang.anzahl,
            }),
            innen,
            schriftgroesse.minimum * schriftFaktor,
          ),
        )
      : Math.max(DURCHGANG_MIN, durchgangPasst);
  // Die Auslosung dieser Runde ist durch: Ab jetzt darf das Band die Farbe der Säule zeigen.
  const rundenSchluessel = `${z.rundeIndex}-${plan?.id ?? ''}`;
  const [gelost, setGelost] = useState<string | null>(null);
  const band = bandFarbe(z, plan?.id === 'finale' || gelost === rundenSchluessel);
  const [voll, setVoll] = useState(false);
  // Passt ein Bildschirm nicht, wird er knapper gesetzt (DECISIONS.md „Kein Scrollen: Bildschirme
  // passen sich an“).
  const einpassen = useEinpassen(bildschirmSchluessel(z), bildschirmArt(z));
  const masse = useBandMasse(einpassen.enge);
  // Die Spielkarte setzt sich selbst knapper und zieht ihr Farbband um den normalen Abstand nach
  // oben (`BandFuss` ohne Stufe). Der Rand darüber muss dazu passen, sonst überdeckte das Band die
  // Schilder im Kopf, wenn die Stufe des vorigen Bildschirms noch galt (iPhone 14 Plus, 10c).
  const masseKarte = useBandMasse(0);
  const bogen = voll ? null : (
    <View
      pointerEvents="none"
      style={[styles.bogen, { left: -Math.max(0, (width - INHALT_MAX) / 2) }]}
    >
      <Bandbogen farbe={band.basis} breite={width} tiefe={masse.bogen} />
    </View>
  );

  return (
    <BandFarbeProvider value={band}>
      <BandVollProvider value={setVoll}>
        <View
          style={[styles.wurzel, { backgroundColor: voll ? band.basis : farben.hintergrund }]}
          testID="partie"
        >
          <View style={{ backgroundColor: band.basis, paddingTop: rand.top }}>
            <View style={styles.kopf}>
              <View
                style={styles.titel}
                accessible
                accessibilityRole="header"
                // Vorgelesen wird immer die ganze Fassung, auch wenn das Schild gekürzt ist.
                accessibilityLabel={durchgangText ? `${titel}, ${durchgangText}` : titel}
                onLayout={(e) => {
                  // Liegt ein anderer Bildschirm darüber, meldet der Browser die Breite 0: Die
                  // letzte echte Breite gilt weiter, sonst spränge das Schild kurz auf „2/6“.
                  const breite = Math.round(e.nativeEvent.layout.width);
                  if (breite > 0) setSchildPlatz(breite);
                }}
              >
                <View style={[styles.pille, { backgroundColor: band.kante }]}>
                  {SpielSymbol ? (
                    <SpielSymbol
                      size={SYMBOL_IM_SCHILD}
                      color={textAufFlaeche}
                      weight={SYMBOL_GEWICHT}
                    />
                  ) : null}
                  <View style={styles.pilleText}>
                    <Schrift
                      art="textFett"
                      farbe={textAufFlaeche}
                      numberOfLines={1}
                      verkleinern={schild.verkleinern}
                      // Sicherheitsnetz auf dem Handy: Ist die Schrift dort breiter als geschätzt,
                      // schrumpft sie von selbst, statt mit „…“ zu enden.
                      adjustsFontSizeToFit
                      minimumFontScale={TITEL_MIN}
                      testID="partie-runde"
                    >
                      {schild.text}
                    </Schrift>
                    <DurchgangZeile
                      durchgang={durchgang}
                      verkleinern={durchgangKleiner}
                      kurz={durchgangKurz}
                    />
                  </View>
                </View>
                {z.pausiert ? (
                  <Schrift art="klein" farbe={textAufFlaeche} testID="partie-pausiert">
                    {t('partie.pausiert')}
                  </Schrift>
                ) : null}
              </View>
              <MusikKnopf />
              {onHilfe ? (
                <KopfKnopf
                  symbol={Hilfe}
                  beschriftung={t('partie.hilfe')}
                  onPress={onHilfe}
                  // Während Joker-Ziehen und Walze würde die Spielkarte das Spiel verraten.
                  gesperrt={
                    z.phase === 'spielkarte' && plan?.id !== 'finale' && gelost !== rundenSchluessel
                  }
                  testID="partie-hilfe"
                />
              ) : null}
              {onMenue ? (
                <KopfKnopf
                  symbol={Menue}
                  beschriftung={t('partie.menue')}
                  onPress={onMenue}
                  testID="partie-menue"
                />
              ) : null}
            </View>
            {/* Wie weit die Partie ist, unauffällig unten im Band (Lars 25.12.2026). */}
            <PartieFortschritt
              anteil={partieAnteil({
                phase: z.phase,
                rundeIndex: z.rundeIndex,
                planLaenge: z.plan.length,
                durchgang: durchgangDerRunde(z),
              })}
            />
          </View>
          {spielkarte ? (
            <View
              style={[
                styles.karte,
                { paddingTop: masseKarte.abstand, paddingBottom: abstand.l + rand.bottom },
              ]}
            >
              {bogen}
              <JokerTor zustand={z} senden={sende}>
                <RundenStart
                  key={rundenSchluessel}
                  zustand={z}
                  senden={sende}
                  onGelost={() => setGelost(rundenSchluessel)}
                />
              </JokerTor>
              {children}
            </View>
          ) : (
            // Mit Tastatur (Top-10-Liste, Exot, Schätzen) rückt der Inhalt auf dem iPhone über sie,
            // wie in der Lobby; Android verkleinert das Fenster von selbst.
            <KeyboardAvoidingView
              style={styles.wurzel}
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
              <PlatzMelderProvider value={einpassen.meldePlatz}>
                <Scrollflaeche
                  schluessel={bildschirmSchluessel(z)}
                  contentContainerStyle={[
                    styles.inhalt,
                    { paddingTop: masse.abstand, paddingBottom: abstand.s + rand.bottom },
                  ]}
                >
                  <EngeProvider value={einpassen.enge}>
                    {bogen}
                    <BandMitte>{children}</BandMitte>
                  </EngeProvider>
                </Scrollflaeche>
              </PlatzMelderProvider>
            </KeyboardAvoidingView>
          )}
        </View>
      </BandVollProvider>
    </BandFarbeProvider>
  );
}

/** Runder Symbol-Knopf im Kopfband: weißes Symbol auf der dunkleren Bandfarbe, 48 pt Tippfläche. */
function KopfKnopf({
  symbol: Symbol,
  beschriftung,
  onPress,
  gesperrt = false,
  testID,
}: {
  symbol: Icon;
  beschriftung: string;
  onPress: () => void;
  gesperrt?: boolean;
  testID: string;
}) {
  const band = useBandFarbe();
  return (
    <Taste
      accessibilityRole="button"
      accessibilityLabel={beschriftung}
      accessibilityState={{ disabled: gesperrt }}
      disabled={gesperrt}
      onPress={onPress}
      style={[styles.symbolKnopf, gesperrt && styles.gesperrt]}
      testID={testID}
    >
      <View style={[styles.kreis, { backgroundColor: band.kante }]}>
        <Symbol size={24} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
      </View>
    </Taste>
  );
}

/** Die Spielkarte über „?“: gleiche Farbfläche oben wie im Spiel. */
function Vollbild({ children }: { children: React.ReactNode }) {
  const { farben } = useTheme();
  const band = useBandFarbe();
  const rand = useSafeAreaInsets();
  const masse = useBandMasse();
  return (
    <View style={[styles.wurzel, { backgroundColor: farben.hintergrund }]}>
      <View style={{ backgroundColor: band.basis, height: rand.top }} />
      <View
        style={[
          styles.karte,
          { paddingTop: masse.abstand, paddingBottom: abstand.l + rand.bottom },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

/** Rand links und rechts im Kopfschild. */
const PILLE_RAND = abstand.m - 2;
/** Abstand zwischen Spielsymbol und Schrift im Kopfschild. */
const PILLE_LUECKE = abstand.xs + 2;
const SYMBOL_IM_SCHILD = 18;
/** Kleiner als die kleinste Schrift der App wird der Titel im Schild nicht. */
const TITEL_MIN = schriftgroesse.minimum / schriftgroesse.text;
/** So weit darf die zweite Zeile („Durchgang 1 von 3“) schrumpfen, bevor die kurze Form kommt. */
const DURCHGANG_MIN = 0.7;

const styles = StyleSheet.create({
  wurzel: { flex: 1 },
  kopf: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: abstand.m,
    minHeight: TIPPFLAECHE_MIN + abstand.xs,
    width: '100%',
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
  titel: { flex: 1, alignItems: 'flex-start', gap: 2 },
  pille: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: PILLE_LUECKE,
    minHeight: 36,
    paddingHorizontal: PILLE_RAND,
    // Mit der Durchgang-Zeile ist das Schild zweizeilig und braucht oben und unten etwas Luft.
    paddingVertical: 3,
    borderRadius: 18,
  },
  pilleText: { flexShrink: 1 },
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
    maxWidth: INHALT_MAX,
    alignSelf: 'center',
  },
});
