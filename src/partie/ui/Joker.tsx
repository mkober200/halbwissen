/**
 * Joker im Ein-Handy-Modus (SPEC 8, DECISIONS.md „Joker“): die kurze Erklärung zu Beginn,
 * die Leiste auf der Spielkarte mit „Joker einsetzen“ und die Wahl von Spieler und Gegner.
 */
import type { TFunction } from 'i18next';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  JOKER_MIT_ZIEL,
  JOKER_TYPEN,
  type JokerEinsatz,
  type JokerTyp,
  nochZiehen,
} from '@/engine/joker';
import {
  jokerFensterOffen,
  jokerSperre,
  jokerVerdeckt,
  jokerZiele,
  type PartieAktion,
  type PartieZustand,
} from '@/engine/partie';
import type { SpielerId } from '@/engine/typen';
import { KARTEN } from '@/games/karten';
import { useKlang } from '@/ui/klang';
import { EinpassSeite } from '@/ui/EinpassSeite';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useKarteKnapp, useNebenDemLos } from '@/ui/Spielkarte';
import { jokerSymbol, SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  kante,
  neutralFlaeche,
  radius,
  schriftgroesse,
  textAufFlaeche,
} from '@/ui/tokens';
import { useSchriftFaktor } from '@/ui/zugang';
import { BandBlock, SpielerWahl, spielerMitId, useKurzerBildschirm, useSehrEng } from './gemeinsam';
import { JokerZiehen } from './JokerZiehen';

/**
 * Vor der ersten Spielkarte (DECISIONS.md „Joker“): erst kurz erklären, was Joker sind und was
 * jeder kann, dann zieht jeder seinen Joker. Danach kommt die Spielkarte (`children`).
 */
export function JokerTor({
  zustand: z,
  senden,
  children,
}: {
  zustand: PartieZustand;
  senden: (aktion: PartieAktion) => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  // Wer gerade seine aufgedeckte Karte sieht; bleibt, bis er auf „Weiter“ tippt.
  const [zeige, setZeige] = useState<SpielerId | null>(null);
  if (!z.joker.an) return <>{children}</>;
  if (!z.joker.vorgestellt) {
    return <JokerErklaerung onVerstanden={() => senden({ typ: 'jokerVorgestellt' })} />;
  }
  const offen = nochZiehen(
    z.joker,
    z.spieler.map((s) => s.id),
  );
  const am = zeige ?? offen[0];
  const hand = am ? z.joker.haende[am] : undefined;
  if (!am || !hand) return <>{children}</>;
  const karte = z.joker.karten[am];
  const gezogen = karte ? hand.indexOf(karte.typ) : null;
  const naechster = offen.find((id) => id !== am);
  return (
    <JokerZiehen
      key={am}
      spieler={spielerMitId(z.spieler, am)}
      hand={hand}
      gezogen={gezogen}
      onZiehen={(index) => {
        setZeige(am);
        senden({ typ: 'jokerZiehen', spieler: am, index });
      }}
      weiterTitel={
        naechster
          ? t('joker.weiterZu', { name: spielerMitId(z.spieler, naechster).name })
          : t('joker.zurRunde')
      }
      onWeiter={() => setZeige(null)}
    />
  );
}

/** Was Joker sind und was jeder der vier kann. */
export function JokerErklaerung({
  onVerstanden,
  wartetText,
  knopfTitel,
  fuss,
}: {
  onVerstanden: () => void;
  /** Lobby: statt des Knopfs, auf wen alle warten. */
  wartetText?: string;
  /** Lobby: „Ich bin bereit“ statt „Verstanden“. */
  knopfTitel?: string;
  /** Lobby: unter dem Knopf, wie viele bereit sind. */
  fuss?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <EinpassSeite
      schluessel="joker-erklaerung"
      testID="joker-erklaerung"
      oben={<JokerTitel />}
      unten={
        <>
          {wartetText !== undefined ? (
            <Schrift gedaempft mittig accessibilityLiveRegion="polite" testID="joker-wartet">
              {wartetText}
            </Schrift>
          ) : (
            <Knopf
              titel={knopfTitel ?? t('joker.verstanden')}
              onPress={onVerstanden}
              testID="joker-verstanden"
            />
          )}
          {fuss}
        </>
      }
    >
      <JokerListe />
    </EinpassSeite>
  );
}

/** „Eure Joker“ im Farbband. */
function JokerTitel() {
  const { t } = useTranslation();
  const kurz = useKurzerBildschirm();
  return (
    <BandBlock einzug={abstand.l}>
      <Schrift art={kurz ? 'ueberschrift' : 'titel'} mittig accessibilityRole="header">
        {t('joker.titel')}
      </Schrift>
    </BandBlock>
  );
}

/** Einleitung und die vier Joker; rückt auf knappen Stufen zusammen. */
function JokerListe() {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const kurz = useKurzerBildschirm();
  // Knappste Stufe: Die Einleitung entfällt, was jeder Joker kann, bleibt ganz stehen.
  const sehrEng = useSehrEng();
  const faktor = useSchriftFaktor();
  return (
    <View style={[styles.liste, kurz && styles.listeKurz]}>
      {sehrEng ? null : (
        <Schrift art={kurz ? 'klein' : 'text'} testID="joker-einleitung">
          {t('joker.einleitung')}
        </Schrift>
      )}
      {JOKER_TYPEN.map((typ) => {
        const Symbol = jokerSymbol[typ];
        return (
          <View
            key={typ}
            style={[
              styles.joker,
              kurz && styles.jokerKurz,
              { borderColor: farben.linien, backgroundColor: farben.flaeche },
            ]}
            testID={`joker-typ-${typ}`}
          >
            {/* Knappste Stufe: ohne Symbol, damit der Text breiter läuft und kürzer wird. */}
            {sehrEng ? null : (
              <View
                style={[
                  styles.jokerMarke,
                  kurz && styles.jokerMarkeKurz,
                  { backgroundColor: neutralFlaeche.basis },
                ]}
              >
                <Symbol size={kurz ? 20 : 22} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
              </View>
            )}
            <View style={styles.flex}>
              {sehrEng ? (
                // Knappste Stufe: Name und Wirkung in einem Absatz, das spart je eine Zeile.
                <Schrift art="klein">
                  <Schrift
                    art="textFett"
                    style={{ fontSize: schriftgroesse.minimum * faktor }}
                  >{`${t(`joker.typ.${typ}.name`)}: `}</Schrift>
                  {t(`joker.typ.${typ}.wirkung`)}
                </Schrift>
              ) : (
                <>
                  <Schrift art="textFett">{t(`joker.typ.${typ}.name`)}</Schrift>
                  <Schrift art="klein">{t(`joker.typ.${typ}.wirkung`)}</Schrift>
                </>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/**
 * Ansage eines eingesetzten Jokers für alle („Tim halbiert die Zeit von Lea!“). Vor und während
 * der Runde ohne den Gegner: „Mia geht auf Diebestour!“ (DECISIONS.md).
 */
export function jokerAnsage(t: TFunction, z: PartieZustand, e: JokerEinsatz): string {
  const name = spielerMitId(z.spieler, e.spieler).name;
  // In der Lobby fehlt der Gegner im öffentlichen Stand, solange er verdeckt ist (Lobby-Test 23.12.:
  // vorher „Emil wollte  bestehlen …“ schon vor der Runde).
  if (jokerVerdeckt(z, e) || (JOKER_MIT_ZIEL.has(e.typ) && e.ziel === undefined))
    return t(`joker.typ.${e.typ}.ansageOhneZiel`, { name });
  const ziel = e.ziel ? spielerMitId(z.spieler, e.ziel).name : '';
  const spielName = (id: string | undefined) =>
    id && id in KARTEN ? t(KARTEN[id as keyof typeof KARTEN].name) : '';
  // Taschendieb im Zwischenstand: mit Beute, oder dass nichts zu holen war. Hat der Dieb oder
  // sein Ziel ausgesetzt, steht das da: „Nichts zu holen“ stimmte dann nicht (Lobby-Test 26.12.,
  // B22). Wer ganz entfernt wurde, hat keinen Namen mehr.
  const unbekannt = (n: string) => n === '' || n === '?';
  const schluessel =
    e.typ !== 'taschendieb' || e.beute
      ? (`joker.typ.${e.typ}.ansage` as const)
      : e.ausgefallen === 'dieb'
        ? unbekannt(name)
          ? 'joker.typ.taschendieb.ansageDiebFort'
          : 'joker.typ.taschendieb.ansageDiebWeg'
        : e.ausgefallen === 'ziel'
          ? unbekannt(ziel)
            ? 'joker.typ.taschendieb.ansageZielFort'
            : 'joker.typ.taschendieb.ansageZielWeg'
          : 'joker.typ.taschendieb.ansageLeer';
  return t(schluessel, {
    name,
    ziel,
    beute: e.beute ?? 0,
    alt: spielName(e.vorher),
    neu: spielName(e.nachher),
  });
}

/**
 * Eine Joker-Ansage über „Los geht’s“ („Mia ist als Taschendieb unterwegs!“). Braucht die
 * Spielkarte schon die kleine Schrift, steht sie flacher und kleiner (DECISIONS.md „Hauptknopf
 * immer erreichbar“).
 */
export function JokerAnsageZeile({
  typ,
  text,
  index,
}: {
  typ: JokerTyp;
  text: string;
  index: number;
}) {
  const { farben } = useTheme();
  const knapp = useKarteKnapp();
  const faktor = useSchriftFaktor();
  const Symbol = jokerSymbol[typ];
  return (
    <View
      style={[
        styles.ansage,
        knapp && styles.ansageKnapp,
        { borderColor: farben.text, backgroundColor: farben.flaeche },
      ]}
      accessibilityLiveRegion="polite"
      testID={`joker-ansage-${index}`}
    >
      <Symbol size={knapp ? 20 : 24} color={farben.text} weight={SYMBOL_GEWICHT} />
      <Schrift
        art="textFett"
        style={[
          styles.flex,
          knapp && {
            fontSize: schriftgroesse.minimum * faktor,
            lineHeight: Math.round(schriftgroesse.minimum * faktor * 1.3),
          },
        ]}
      >
        {text}
      </Schrift>
    </View>
  );
}

/** Steht auf der Spielkarte der Knopf „Joker einsetzen“? Nur dann kommt er neben „Los geht’s“. */
export function jokerKnopfDa(z: PartieZustand): boolean {
  return z.joker.an && jokerFensterOffen(z) && z.spieler.some((s) => jokerSperre(z, s.id) === null);
}

/**
 * Auf der Spielkarte über „Los geht’s“: die Joker dieser Runde und der Knopf
 * „Joker einsetzen“, solange noch jemand einen einsetzen kann. `teil` zeigt nur die Ansagen
 * oder nur den Knopf: Auf der knappsten Stufe der Spielkarte steht der Knopf neben
 * „Los geht’s“, die Ansagen darüber (`Spielkarte` `knopfNebenLos`).
 */
export function JokerLeiste({
  zustand: z,
  senden,
  onOeffnen,
  teil,
}: {
  zustand: PartieZustand;
  senden: (aktion: PartieAktion) => void;
  /** Meldet, dass jemand „Joker einsetzen“ getippt hat, z. B. um das Banner anzuhalten. */
  onOeffnen?: () => void;
  teil?: 'ansagen' | 'knopf';
}) {
  const { t } = useTranslation();
  const [offen, setOffen] = useState(false);
  const klang = useKlang();
  // Kleines iPhone: Der Knopf steht neben „Los geht’s“ und ist darum nur so breit wie nötig.
  const neben = useNebenDemLos();
  if (!z.joker.an) return null;
  const ansagen = teil !== 'knopf';
  const knopf = teil !== 'ansagen' && jokerKnopfDa(z);
  if (!knopf && (!ansagen || z.joker.runde.length === 0)) return null;

  return (
    <View style={styles.leiste}>
      {(ansagen ? z.joker.runde : []).map((e, i) => (
        <JokerAnsageZeile key={i} typ={e.typ} text={jokerAnsage(t, z, e)} index={i} />
      ))}
      {knopf ? (
        <View style={styles.knopfZeile}>
          <View style={neben ? undefined : styles.flex}>
            <Knopf
              titel={neben ? t('joker.kurz') : t('joker.einsetzen')}
              beschriftung={t('joker.einsetzen')}
              art="zweit"
              symbol={symbol.joker}
              kompakt={neben}
              onPress={() => {
                onOeffnen?.();
                setOffen(true);
              }}
              testID="joker-einsetzen"
            />
          </View>
        </View>
      ) : null}
      {knopf ? (
        <JokerWahl
          sichtbar={offen}
          zustand={z}
          onFertig={(spieler, ziel) => {
            setOffen(false);
            klang('joker');
            senden({ typ: 'joker', spieler, ...(ziel ? { ziel } : {}) });
          }}
          onAbbrechen={() => setOffen(false)}
        />
      ) : null}
    </View>
  );
}

/** Erst wählen, wer seinen Joker einsetzt, dann bei Bedarf den Gegner (SPEC 8). */
function JokerWahl({
  sichtbar,
  zustand: z,
  onFertig,
  onAbbrechen,
}: {
  sichtbar: boolean;
  zustand: PartieZustand;
  onFertig: (spieler: SpielerId, ziel?: SpielerId) => void;
  onAbbrechen: () => void;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const [wer, setWer] = useState<SpielerId | null>(null);
  const schliessen = () => {
    setWer(null);
    onAbbrechen();
  };

  const grundText = (id: SpielerId): string => {
    const karte = z.joker.karten[id];
    const name = karte ? t(`joker.typ.${karte.typ}.name`) : '';
    const sperre = jokerSperre(z, id);
    const grund =
      sperre === 'joker-benutzt'
        ? t('joker.benutzt')
        : sperre === 'joker-nicht-hier'
          ? t('joker.nichtHier')
          : sperre === 'keine-wette'
            ? // In den schmalen Kacheln ab 7 Spielern passt der lange Satz nicht in drei Zeilen.
              t(z.spieler.length > 6 ? 'joker.keineWetteKurz' : 'joker.keineWette')
            : sperre === 'kein-ersatz'
              ? t('joker.keinErsatz')
              : sperre === 'schon-veto'
                ? t('joker.schonVeto')
                : null;
    return grund ? `${name} · ${grund}` : name;
  };

  const karte = wer ? z.joker.karten[wer] : undefined;
  const mitZiel = karte && JOKER_MIT_ZIEL.has(karte.typ);
  const ziele = wer ? new Set(jokerZiele(z, wer)) : new Set<SpielerId>();

  return (
    <Modal visible={sichtbar} animationType="slide" onRequestClose={schliessen}>
      <SafeAreaView style={[styles.vollbild, { backgroundColor: farben.hintergrund }]}>
        <View style={styles.wahl} testID="joker-wahl">
          {wer && mitZiel ? (
            <EinpassSeite
              schluessel="joker-ziel"
              oben={
                <>
                  <Schrift art="ueberschrift" accessibilityRole="header">
                    {t('joker.gegnerWaehlen', { name: spielerMitId(z.spieler, wer).name })}
                  </Schrift>
                  <Schrift gedaempft>{t(`joker.typ.${karte.typ}.wirkung`)}</Schrift>
                </>
              }
              unten={<Knopf titel={t('joker.zurueck')} art="text" onPress={() => setWer(null)} />}
            >
              <SpielerWahl
                spieler={z.spieler.filter((s) => s.id !== wer)}
                gewaehlt={null}
                gesperrt={new Set(z.spieler.map((s) => s.id).filter((id) => !ziele.has(id)))}
                onWahl={(ziel) => {
                  setWer(null);
                  onFertig(wer, ziel);
                }}
                beschriftung={t('lobby.jokerZiel')}
                raster
                testID="joker-ziel"
              />
            </EinpassSeite>
          ) : (
            <EinpassSeite
              schluessel="joker-spieler"
              oben={
                <Schrift art="ueberschrift" accessibilityRole="header">
                  {t('joker.werSetztEin')}
                </Schrift>
              }
              unten={<Knopf titel={t('joker.abbrechen')} art="text" onPress={schliessen} />}
            >
              <SpielerWahl
                spieler={z.spieler}
                gewaehlt={null}
                gesperrt={new Set(z.spieler.map((s) => s.id).filter((id) => jokerSperre(z, id)))}
                zusatz={(s) => grundText(s.id)}
                zusatzZeilen={3}
                onWahl={(id) => {
                  const k = z.joker.karten[id];
                  if (k && JOKER_MIT_ZIEL.has(k.typ)) setWer(id);
                  else onFertig(id);
                }}
                beschriftung={t('joker.werSetztEin')}
                // Bis 6 Spieler untereinander, damit Joker und Grund ganz lesbar sind.
                raster={z.spieler.length > 6}
                testID="joker-spieler"
              />
            </EinpassSeite>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  liste: { gap: abstand.s },
  listeKurz: { gap: abstand.xs },
  joker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s + 2,
    borderWidth: 2,
    borderBottomWidth: 2 + kante.kachel,
    borderRadius: radius.kachel,
    paddingHorizontal: abstand.s + 2,
    paddingVertical: abstand.xs,
  },
  jokerKurz: { paddingVertical: 2 },
  jokerMarke: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jokerMarkeKurz: { width: 32, height: 32, borderRadius: 16 },
  leiste: { gap: abstand.s },
  knopfZeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  ansage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    borderWidth: 2,
    borderRadius: radius.klein,
    padding: abstand.s,
  },
  ansageKnapp: { paddingVertical: abstand.xs, gap: abstand.xs + 2 },
  vollbild: { flex: 1 },
  wahl: {
    flex: 1,
    gap: abstand.m,
    padding: abstand.l,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
});
