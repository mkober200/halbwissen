import { isValidElement, type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { Stimmung } from '@/engine/avatar';
import type { Avatar as AvatarTyp } from '@/engine/typen';
import { Avatar } from '@/ui/Avatar';
import { Schrift, SchriftFarbeProvider } from '@/ui/Schrift';
import { Taste } from '@/ui/Taste';
import { useTheme } from '@/ui/theme';
import { useSchriftFaktor } from '@/ui/zugang';
import { chipInfoTeile, ChipInfoFenster, ChipInfoMarke, sichtbarePosten } from './ChipInfo';
import { ChipDelta, useSehrEng } from './gemeinsam';
import { useJokerWirkung } from './JokerKontext';
import { usePosten } from './PostenKontext';
import { kurzerZusatz, useFlach, useZweiSpalten } from './zweiSpalten';
import {
  abstand,
  goldFlaeche,
  harteKante,
  kante,
  radius,
  schriftgroesse,
  textAufGold,
} from '@/ui/tokens';
import { useFenster } from '@/ui/fenster';
import { PassenderName } from '@/ui/PassenderName';
import { formatiereZahl } from '@/ui/zahlen';
import type { Posten } from '@/engine/posten';
import { NORMALE_SCHRIFT_BREITE, zeilenBreite } from '@/ui/trennung';

/** So weit wird der Zusatz in der dichten Zeile höchstens verkleinert, bevor er abgeschnitten wird. */
export const DICHT_KLEINSTES = 0.78;
/** Reicht das nicht, wird auch der Name ein wenig kleiner. */
export const DICHT_NAME_KLEINSTES = 0.88;

/**
 * Dichte Zeile (sehr kleine Handys): Passt der Zusatz neben einem langen Namen nicht ganz, wird
 * erst er etwas kleiner, dann auch der Name, statt dass der Zusatz abgeschnitten wird („Maximilian ·
 * Wahrheit gef…“, Prüfung 26.12.2026 auf 360 × 640). Ohne gemessene Breite bleibt die Schrift,
 * wie sie ist.
 */
export function dichtFaktoren(
  name: string,
  zusatz: string,
  platz: number | null,
  schriftFaktor: number,
): { name: number; zusatz: number } {
  if (platz === null) return { name: 1, zusatz: 1 };
  const noetig =
    zeilenBreite(zusatz, schriftgroesse.minimum * schriftFaktor) * NORMALE_SCHRIFT_BREITE;
  const fuer = (nameFaktor: number) => {
    const frei =
      platz - zeilenBreite(name, schriftgroesse.text * schriftFaktor * nameFaktor) - abstand.s;
    return noetig <= 0 || frei >= noetig ? 1 : Math.max(0, frei) / noetig;
  };
  const voll = fuer(1);
  if (voll >= DICHT_KLEINSTES) return { name: 1, zusatz: voll };
  return {
    name: DICHT_NAME_KLEINSTES,
    zusatz: Math.max(DICHT_KLEINSTES, fuer(DICHT_NAME_KLEINSTES)),
  };
}

type Props = {
  name: string;
  avatar: AvatarTyp;
  /** Kleiner Text unter dem Namen. */
  zusatz?: string;
  /**
   * Kurzfassung des Zusatzes für die schmale Zeile in zwei Spalten, z. B. nur „Platz 1“. Ohne
   * Angabe steht dort der erste Teil des Zusatzes (`kurzerZusatz`).
   */
  zusatzSchmal?: string;
  /**
   * Kurzfassung für sehr knappe Bildschirme, auf denen Name und Zusatz in einer Zeile stehen
   * (kleine Handys): Dort wurde ein langer Zusatz abgeschnitten („hat 1 Spieler herei…“,
   * Lobby-Test 25.12., B2). Gilt auch in zwei Spalten, wenn `zusatzSchmal` fehlt.
   */
  zusatzKnapp?: string;
  /** Mehrere Teile im Zusatz: „(und 1 mehr)“ anhängen statt den Rest still wegzulassen. */
  mehrZeigen?: boolean;
  /** So viele Teile des Zusatzes stehen in der Zeile (Standard 1), der Rest im Fenster. */
  zeilenTeile?: number;
  /** Links vor dem Avatar, z. B. der Platz. */
  vorne?: ReactNode;
  /** Rechts, z. B. Chips oder ein Knopf. */
  hinten?: ReactNode;
  /** Sieger-Zeile: Chip-Gold mit Tintenrand. */
  hervorgehoben?: boolean;
  /**
   * Gesicht der Figur. Nur mit Grund anders als normal: `froh`, wenn der Spieler hier Chips
   * gewinnt, `traurig`, wenn er welche verliert (DECISIONS.md „Menschliche Figuren“).
   * Ohne Angabe richtet es sich nach der Chip-Veränderung, die rechts in der Zeile steht.
   */
  stimmung?: Stimmung;
  /** Lange Rangliste auf einem sehr knapp gesetzten Bildschirm: kleinste Figur, kaum Rand. */
  winzig?: boolean;
  testID?: string;
};

/** Gesicht zu einer Chip-Veränderung: gewonnen froh, verloren traurig, sonst normal. */
export function stimmungFuer(delta: number | undefined): Stimmung {
  if (!delta) return 'normal';
  return delta > 0 ? 'froh' : 'traurig';
}

/**
 * Was die Siegerwette dem Spieler in dieser Runde gebracht hat, aus seinen Posten: Summe der
 * Wett-Posten, 0 bei „Gleichstand, Einsatz zurück“, null ohne Wette.
 */
export function wetteDerZeile(posten: readonly Posten[] | undefined): number | null {
  const wetten = (posten ?? []).filter(
    (p) => p.art === 'wetteGewonnen' || p.art === 'wetteVerloren' || p.art === 'wetteZurueck',
  );
  return wetten.length === 0 ? null : wetten.reduce((summe, p) => summe + p.betrag, 0);
}

/**
 * Eine Zeile mit Avatar und Name, für Spielerlisten, Auflösungen und Ranglisten: Fläche mit
 * harter Unterkante, die Sieger-Zeile in Chip-Gold (DECISIONS.md „Spielbildschirme im neuen Design“).
 */
export function SpielerZeile({
  name,
  avatar,
  zusatz,
  zusatzSchmal,
  zusatzKnapp,
  mehrZeigen = false,
  zeilenTeile = 1,
  vorne,
  hinten,
  hervorgehoben,
  stimmung,
  winzig: winzigGewollt = false,
  testID,
}: Props) {
  const flach = useFlach();
  const winzig = winzigGewollt || flach;
  const { farben, modus } = useTheme();
  // Auf normal hohen Handys kompakter, damit Auflösungen ohne Scrollen passen.
  const eng = useFenster().height < 900;
  // In zwei Spalten hat die Zeile nur die halbe Breite: kleinere Figur und Schrift, kurzer Zusatz.
  const schmal = useZweiSpalten();
  // Passt der Bildschirm selbst knapp gesetzt nicht: Name und Zusatz in einer Zeile, in zwei
  // Spalten nur der Name. Der ganze Zusatz steht weiter im Fenster hinter dem „!“.
  const dicht = useSehrEng();
  const faktor = useSchriftFaktor();
  // Breite für Name und Zusatz in der dichten Zeile, sobald sie gemessen ist.
  const [dichtPlatz, setDichtPlatz] = useState<number | null>(null);
  // Steht rechts ein Gewinn oder Verlust, zeigt die Figur ihn auch im Gesicht.
  const mitChips =
    isValidElement<{ betrag: number; spieler?: string }>(hinten) && hinten.type === ChipDelta;
  const ausDelta = mitChips ? stimmungFuer(hinten.props.betrag) : 'normal';
  // Zeile einer Auflösung (rechts stehen Chips): Ein Tipp zeigt, wie sie zustande kamen.
  const { t } = useTranslation();
  const [info, setInfo] = useState(false);
  const wissen = usePosten();
  const { doppelt } = useJokerWirkung();
  // Das „!“ steht direkt neben dem Ergebnis (Wunsch des Nutzers, DECISIONS.md „Info-Knopf neben
  // dem Ergebnis“). In der Zeile steht nur das Wichtigste, alles andere im Fenster dahinter.
  // Nur das „!“ selbst öffnet das Fenster, nicht die ganze Zeile (Wunsch des Nutzers 23.12.).
  // Die Tippfläche reicht unsichtbar über das kleine Zeichen hinaus, damit sie 48 pt hat.
  const rechts = mitChips ? (
    <View style={styles.rechts}>
      {hinten}
      <Taste
        accessibilityRole="button"
        accessibilityLabel={t('partie.chipInfo.oeffnen', { name })}
        onPress={() => setInfo(true)}
        hitSlop={MARKEN_TREFFER}
        testID={testID ? `${testID}-info` : 'chip-info-oeffnen'}
      >
        <ChipInfoMarke gross={!schmal} aufGold={hervorgehoben} />
      </Taste>
    </View>
  ) : (
    hinten
  );
  // Mit Chip-Info steht nur der erste Teil da, der Rest im Fenster. Mit `mehrZeigen` sagt die
  // Zeile, dass es mehr gibt, sonst wirkt die Summe der Chips wie zu einer einzigen Sache (10b,
  // Geräuschemacher und Summen).
  const teile = mitChips && zusatz ? chipInfoTeile(zusatz) : [];
  // Ging eine Siegerwette auf oder verloren, steht sie mit in der Zeile („Serie: 1 · Wette +300“),
  // damit man ohne das „!“ sieht, woher die Chips kommen (Vorschlag 11 des Prüfberichts).
  const wette =
    mitChips && wissen?.wetteInZeile && hinten.props.spieler !== undefined
      ? wetteDerZeile(wissen.posten[hinten.props.spieler])
      : null;
  const erstes = teile.length > 0 ? teile.slice(0, zeilenTeile).join(' · ') : zusatz;
  const wetteText =
    wette === null
      ? null
      : wette === 0
        ? t('partie.zeileWetteZurueck')
        : t('partie.zeileWette', {
            betrag: wette > 0 ? `+${formatiereZahl(wette)}` : formatiereZahl(wette),
          });
  const mitWette = (text: string | undefined) =>
    [text, wetteText].filter((x): x is string => !!x).join(' · ') || undefined;
  const kurz =
    mehrZeigen && teile.length > 1
      ? t('partie.zusatzMehr', { erstes: teile[0], anzahl: teile.length - 1 })
      : mitChips && zusatz
        ? mitWette(erstes)
        : mitChips && wette !== null
          ? mitWette(undefined)
          : zusatz;
  const dichtMass = dichtFaktoren(name, zusatzKnapp ?? kurz ?? '', dichtPlatz, faktor);
  const zeile = (
    <View
      testID={testID}
      style={[
        styles.zeile,
        hervorgehoben
          ? { backgroundColor: goldFlaeche.basis, borderColor: harteKante[modus] }
          : { backgroundColor: farben.flaeche, borderColor: farben.linien },
        eng && styles.eng,
        schmal && styles.schmal,
        dicht && (schmal ? styles.schmalDicht : styles.dicht),
        winzig && styles.winzig,
      ]}
    >
      {vorne}
      <Avatar
        wahl={avatar}
        groesse={winzig ? 22 : schmal && dicht ? 24 : schmal || dicht ? 28 : eng ? 34 : 44}
        stimmung={stimmung ?? ausDelta}
      />
      {schmal ? (
        // Halbe Breite: Name und Chips in einer Zeile, der kurze Zusatz darunter über die ganze Breite.
        <View style={styles.name}>
          <View style={styles.schmalKopf}>
            <Schrift
              art="textFett"
              numberOfLines={1}
              style={[
                styles.name,
                {
                  fontSize: schriftgroesse.minimum * faktor,
                  lineHeight: (schriftgroesse.minimum + 4) * faktor,
                },
              ]}
            >
              {name}
            </Schrift>
            {rechts}
          </View>
          {zusatz && !dicht ? (
            <Schrift art="klein" gedaempft numberOfLines={1}>
              {zusatzSchmal ?? zusatzKnapp ?? kurzerZusatz(kurz ?? '')}
            </Schrift>
          ) : null}
        </View>
      ) : dicht ? (
        <>
          {/* Eigener Schlüssel: Wechselt die Zeile erst später in die dichte Fassung, entsteht die
            Fläche neu. Sonst meldet die Web-Vorschau ihre Breite nicht (sie beobachtet nur, was beim
            Entstehen schon gemessen werden sollte). */}
          <View
            key="dicht"
            style={styles.dichtText}
            onLayout={(e) => setDichtPlatz(e.nativeEvent.layout.width)}
          >
            <Schrift
              art="textFett"
              numberOfLines={1}
              style={styles.dichtName}
              verkleinern={dichtMass.name}
            >
              {name}
            </Schrift>
            {kurz ? (
              <Schrift
                art="klein"
                gedaempft
                numberOfLines={1}
                style={styles.name}
                verkleinern={dichtMass.zusatz}
                testID="zeile-zusatz-dicht"
              >
                {zusatzKnapp ?? kurz}
              </Schrift>
            ) : null}
          </View>
          {rechts}
        </>
      ) : (
        <>
          <View style={styles.name}>
            <PassenderName name={name} />
            {kurz ? (
              <Schrift art="klein" gedaempft numberOfLines={2}>
                {kurz}
              </Schrift>
            ) : null}
          </View>
          {rechts}
        </>
      )}
    </View>
  );
  // Auf Gold ist alle Schrift Tinte, auch im dunklen Design.
  const farbig = hervorgehoben ? (
    <SchriftFarbeProvider value={textAufGold}>{zeile}</SchriftFarbeProvider>
  ) : (
    zeile
  );
  if (!mitChips) return farbig;
  return (
    <>
      {farbig}
      {info ? (
        <ChipInfoFenster
          sichtbar
          name={name}
          avatar={avatar}
          zusatz={zusatz}
          chips={hinten}
          posten={
            hinten.props.spieler !== undefined
              ? sichtbarePosten(
                  wissen?.posten[hinten.props.spieler],
                  hinten.props.betrag,
                  doppelt.has(hinten.props.spieler),
                )
              : null
          }
          namen={wissen?.namen}
          onSchliessen={() => setInfo(false)}
        />
      ) : null}
    </>
  );
}

/** Das „!“ ist 18–22 pt groß: So weit nimmt es Tipps rundherum an (mind. 48 pt). */
const MARKEN_TREFFER = { top: 14, bottom: 14, left: 10, right: 14 } as const;

const styles = StyleSheet.create({
  zeile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    minHeight: 56,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
    borderWidth: 2,
    borderBottomWidth: 2 + kante.kachel,
    borderRadius: radius.kachel,
  },
  eng: {
    minHeight: 0,
    paddingVertical: 2,
    borderBottomWidth: 5,
    paddingHorizontal: abstand.s + 2,
    gap: abstand.s,
  },
  // Feste Mindesthöhe: Zeilen mit und ohne Zusatz bleiben in beiden Spalten auf einer Linie.
  schmal: {
    minHeight: 54,
    paddingVertical: 3,
    paddingHorizontal: 6,
    gap: 6,
    borderBottomWidth: 5,
  },
  schmalDicht: { minHeight: 0, paddingVertical: 2, borderBottomWidth: 4 },
  dicht: { paddingVertical: 1, borderBottomWidth: 4 },
  winzig: { paddingVertical: 0, borderBottomWidth: 3 },
  dichtText: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: abstand.s },
  dichtName: { flexShrink: 1 },
  schmalKopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.xs },
  name: { flex: 1 },
  rechts: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
