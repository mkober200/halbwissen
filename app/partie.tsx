import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { doppelterEinsatz, halbierteZeit } from '@/engine/joker';
import { aktuellerPlan, type PartieAktion, type PartieZustand } from '@/engine/partie';
import type { StechenAktion } from '@/engine/stechen';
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
import type { MerkDirDasZustand } from '@/games/merkDirDas/logic';
import { MerkDirDasRunde } from '@/games/merkDirDas/ui/MerkDirDasRunde';
import type { ReaktionZustand } from '@/games/reaktion/logic';
import { ReaktionRunde } from '@/games/reaktion/ui/ReaktionRunde';
import { WundertueteRunde } from '@/games/wundertuete/ui/WundertueteRunde';
import { WerVonUnsRunde } from '@/games/werVonUns/ui/WerVonUnsRunde';
import { revanche, sende, usePartieStore, verlassePartie } from '@/partie/store';
import { Endstand } from '@/partie/ui/Endstand';
import { Spannung } from '@/partie/ui/gemeinsam';
import { HostMenue } from '@/partie/ui/HostMenue';
import { JokerTor } from '@/partie/ui/Joker';
import { JokerKontext } from '@/partie/ui/JokerKontext';
import { SpielkartenAnsicht } from '@/partie/ui/SpielkartenAnsicht';
import { RundenStart } from '@/partie/ui/RundenStart';
import { setzeEinstellung, useEinstellung } from '@/einstellungen/store';
import { useHintergrundmusik } from '@/ui/musik';
import { StechenAnsicht } from '@/partie/ui/StechenAnsicht';
import { Zwischenstand } from '@/partie/ui/Zwischenstand';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, spielSymbol, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, TIPPFLAECHE_MIN } from '@/ui/tokens';

/**
 * Die laufende Partie im Ein-Handy-Modus (SPEC 4.4): zeigt je nach Phase Spielkarte, Runde,
 * Zwischenstand, Stechen oder Endstand. Oben stehen Runde, „?“ und das Host-Menü.
 */
export default function Partie() {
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
  const jokerWirkung = useMemo(
    () => ({
      halbiert: halbierteZeit(jokerRunde ? { runde: jokerRunde } : undefined),
      doppelt: doppelterEinsatz(jokerRunde ? { runde: jokerRunde } : undefined),
    }),
    [jokerRunde],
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
        <Inhalt zustand={z} weiter={weiter} />
      </JokerKontext.Provider>
      <HostMenue
        // Im Endstand ist das Menü nie offen, damit nichts über „Revanche“ liegt.
        sichtbar={menue && z.phase !== 'endstand'}
        zustand={z}
        senden={(aktion: PartieAktion) => sende(aktion)}
        onSpielerHinzufuegen={() => router.push('/ein-handy/neuer-spieler?ziel=partie')}
        onSchliessen={() => setMenue(false)}
      />
      {plan ? (
        <Modal visible={anleitung} animationType="slide" onRequestClose={hilfeSchliessen}>
          <Vollbild>
            <SpielkartenAnsicht id={plan.id} onLos={hilfeSchliessen} />
          </Vollbild>
        </Modal>
      ) : null}
    </Rahmen>
  );
}

function Inhalt({ zustand: z, weiter }: { zustand: PartieZustand; weiter: () => void }) {
  const rundeSenden = (aktion: { typ: string }) => sende({ typ: 'runde', aktion });
  const basis = { spieler: z.spieler, pausiert: z.pausiert, senden: rundeSenden };

  switch (z.phase) {
    case 'zwischenstand':
      // Erst ein kurzer Trommelwirbel, dann der Zwischenstand (Wunsch des Nutzers).
      return (
        <Spannung key={`zwischenstand-${z.rundeIndex}`} trommel>
          <Zwischenstand zustand={z} onWeiter={weiter} />
        </Spannung>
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
          onRevanche={() => void revanche()}
          onZumStart={() => verlassePartie()}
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
        case 'finale':
          return <FinaleRunde {...basis} zustand={runde.zustand as FinaleZustand} />;
      }
      return null;
    }
    default:
      return null;
  }
}

/** Kopfzeile mit „Runde 2 von 4“, „?“ und Menü; darunter der Inhalt. */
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
  const plan = aktuellerPlan(z);
  const Hilfe = symbol.hilfe;
  const Menue = symbol.menue;
  const titel =
    z.phase === 'stechen'
      ? t('stechen.titel')
      : z.phase === 'endstand'
        ? t('partie.endstand')
        : plan?.id === 'finale'
          ? t('partie.finale')
          : t('partie.rundeVon', { nummer: z.rundeIndex + 1, anzahl: z.plan.length });
  const spielkarte = z.phase === 'spielkarte' && plan;
  // Erst im Spiel: Auf der Spielkarte würde das Symbol oben das Ergebnis der Auslosung verraten.
  const SpielSymbol = plan && z.phase === 'spiel' ? spielSymbol[plan.id] : null;

  return (
    <SafeAreaView style={[styles.wurzel, { backgroundColor: farben.hintergrund }]} testID="partie">
      <View style={styles.kopf}>
        <View style={styles.titel} accessible accessibilityRole="header">
          <View style={styles.titelZeile}>
            {SpielSymbol ? (
              <SpielSymbol size={20} color={farben.text} weight={SYMBOL_GEWICHT} />
            ) : null}
            <Schrift art="textFett" testID="partie-runde">
              {titel}
            </Schrift>
          </View>
          {z.pausiert ? (
            <Schrift art="klein" farbe={farben.akzent} testID="partie-pausiert">
              {t('partie.pausiert')}
            </Schrift>
          ) : null}
        </View>
        <MusikKnopf />
        {onHilfe ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('partie.hilfe')}
            onPress={onHilfe}
            style={styles.symbolKnopf}
            testID="partie-hilfe"
          >
            <Hilfe size={28} color={farben.text} weight={SYMBOL_GEWICHT} />
          </Pressable>
        ) : null}
        {onMenue ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('partie.menue')}
            onPress={onMenue}
            style={styles.symbolKnopf}
            testID="partie-menue"
          >
            <Menue size={28} color={farben.text} weight={SYMBOL_GEWICHT} />
          </Pressable>
        ) : null}
      </View>
      {spielkarte ? (
        <View style={styles.karte}>
          <JokerTor zustand={z} senden={sende}>
            <RundenStart key={`${z.rundeIndex}-${plan.id}`} zustand={z} senden={sende} />
          </JokerTor>
          {children}
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.inhalt} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

/** Noten-Knopf links neben dem „?“: Musik an oder aus. Aus = durchgestrichen. */
function MusikKnopf() {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const an = useEinstellung('musik');
  const Noten = symbol.musik;
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: an }}
      accessibilityLabel={t(an ? 'partie.musikAn' : 'partie.musikAus')}
      onPress={() => void setzeEinstellung('musik', !an)}
      style={styles.symbolKnopf}
      testID="partie-musik"
    >
      <Noten size={28} color={an ? farben.text : farben.textGedaempft} weight={SYMBOL_GEWICHT} />
      {an ? null : (
        <View
          pointerEvents="none"
          style={[
            styles.durchgestrichen,
            { backgroundColor: farben.textGedaempft, borderColor: farben.hintergrund },
          ]}
        />
      )}
    </Pressable>
  );
}

function Vollbild({ children }: { children: React.ReactNode }) {
  const { farben } = useTheme();
  return (
    <SafeAreaView style={[styles.wurzel, styles.karte, { backgroundColor: farben.hintergrund }]}>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wurzel: { flex: 1 },
  kopf: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.xs,
    paddingHorizontal: abstand.m,
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  titel: { flex: 1 },
  titelZeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.xs },
  symbolKnopf: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durchgestrichen: {
    position: 'absolute',
    width: 36,
    height: 6,
    borderRadius: 3,
    borderWidth: 1.5,
    transform: [{ rotate: '-45deg' }],
  },
  karte: {
    flex: 1,
    padding: abstand.l,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  inhalt: {
    flexGrow: 1,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
    gap: abstand.m,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
});
