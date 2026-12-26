import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { SPIELER_MAX, SPIELER_MIN } from '@/engine/scoring';
import type { SpielerId, SpielId } from '@/engine/typen';
import { MINISPIELE } from '@/games';
import type { LobbySicht } from '@/net/sitzung';
import { MusikKnopf } from '@/partie/ui/MusikKnopf';
import { Avatar } from '@/ui/Avatar';
import { Karte } from '@/ui/Karte';
import { FensterProvider } from '@/ui/fenster';
import { Knopf } from '@/ui/Knopf';
import { BandFarbeProvider, useBandFarbe } from '@/ui/Kopfband';
import { Schrift, SchriftFarbeProvider } from '@/ui/Schrift';
import { PlatzMelderProvider } from '@/ui/Scrollflaeche';
import { spielSymbol, SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { Taste } from '@/ui/Taste';
import { useTheme } from '@/ui/theme';
import { formatiereZahl } from '@/ui/zahlen';
import {
  abstand,
  akzentFlaeche,
  harteKante,
  kante,
  kraeftigerRand,
  neutralFlaeche,
  radius,
  saeulenFlaeche,
  textAufFlaeche,
  textAufGold,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';

import { type Mitglied, spielerIm, zuschauerIm } from '../raum';
import { LobbyPartie } from './LobbyPartie';
import { useQuerformat } from './querformat';

/** Die Leinwand ist immer so hoch (in pt); die Breite folgt dem Gerät, mindestens 4:3. */
export const LEINWAND_HOEHE = 720;
const LEINWAND_BREITE_MIN = 960;
/** Höher wird der Inhalt nie, auch wenn das Gerät hochkant steht. */
const INHALT_HOEHE_MAX = 820;
/** Die Bühne in der Mitte ist so breit wie ein großes Handy. */
export const BUEHNE_BREITE = 430;
/** Passt ein Bildschirm nicht auf die Bühne, wird sie höchstens um so viel verkleinert. */
export const BUEHNE_FAKTOR_MAX = 1.7;
/** So lange wartet die Bühne nach einer Messung, bevor sie sich anpasst. */
export const MESSPAUSE_MS = 120;
const RAND = abstand.l;
const RAHMEN = 3;
const UNTERKANTE = kante.knopf + 2;
const OHNE_RAND = { top: 0, right: 0, bottom: 0, left: 0 };

type Props = { sicht: LobbySicht; onVerlassen: () => void };

/** Auf dem iPhone heißt Spiegeln AirPlay, auf Android Streamen: passendes Symbol und Schritte. */
function fernseherArt() {
  return Platform.OS === 'ios'
    ? {
        Symbol: symbol.airplay,
        schritte: ['fernseherIos1', 'fernseherIos2', 'fernseherIos3'] as const,
      }
    : {
        Symbol: symbol.streamen,
        schritte: ['fernseherAndroid1', 'fernseherAndroid2', 'fernseherAndroid3'] as const,
      };
}

/**
 * Großer Bildschirm (DECISIONS.md „Großer Bildschirm: Stufe 1“): Ein Zuschauer-Gerät im
 * Querformat, das auf den Fernseher gespiegelt wird. Links der Raum-Code und die Runde, in der
 * Mitte die Partie so, wie Zuschauer sie sehen, rechts alle Spieler mit einem Haken für
 * „fertig“. Geheimes kann hier nicht stehen: Zuschauer bekommen vom Host nur Öffentliches.
 *
 * Alles liegt auf einer Leinwand fester Höhe, die als Ganzes auf das Gerät skaliert wird. So
 * sieht der Bildschirm auf jedem Gerät gleich aus, und die Schrift wächst mit dem Fernseher.
 */
export function GrosserBildschirm({ sicht, onVerlassen }: Props) {
  useQuerformat();
  const { t } = useTranslation();
  const { farben } = useTheme();
  const geraet = useWindowDimensions();
  const rand = useSafeAreaInsets();
  const breit = Math.max(1, geraet.width - rand.left - rand.right);
  const hoch = Math.max(1, geraet.height - rand.top - rand.bottom);
  const massstab = Math.min(hoch / LEINWAND_HOEHE, breit / LEINWAND_BREITE_MIN);
  const leinwand = { width: breit / massstab, height: hoch / massstab };
  const hochkant = geraet.height > geraet.width;
  const inhaltHoehe = Math.min(leinwand.height, INHALT_HOEHE_MAX);
  const [hilfe, setHilfe] = useState(false);

  return (
    <View
      style={[styles.wurzel, { backgroundColor: farben.hintergrund }]}
      testID="grosser-bildschirm"
    >
      <View
        style={[
          styles.leinwand,
          {
            left: rand.left,
            top: rand.top,
            width: leinwand.width,
            height: leinwand.height,
            transform: [{ scale: massstab }],
          },
        ]}
      >
        {hochkant ? (
          <Schrift art="ueberschrift" mittig testID="gross-quer">
            {t('gross.quer')}
          </Schrift>
        ) : null}
        <View style={[styles.inhalt, { height: inhaltHoehe - (hochkant ? 64 : 0) }]}>
          <Links sicht={sicht} onVerlassen={onVerlassen} onFernseher={() => setHilfe(true)} />
          {sicht.partie ? (
            <>
              <Buehne
                hoehe={inhaltHoehe - (hochkant ? 64 : 0) - 2 * RAND}
                schluessel={bildschirmVon(sicht)}
              >
                <LobbyPartie sicht={sicht} onVerlassen={onVerlassen} gross />
              </Buehne>
              <SpielerSpalte sicht={sicht} />
            </>
          ) : (
            <Wartende sicht={sicht} />
          )}
        </View>
        {hilfe ? <FernseherHilfe onSchliessen={() => setHilfe(false)} /> : null}
      </View>
    </View>
  );
}

/**
 * Hilfe zum Spiegeln (DECISIONS.md „Großer Bildschirm: Knopf ‚Auf Fernseher zeigen‘“). Eine App
 * darf das Spiegeln weder auf dem iPhone noch auf Android selbst starten, darum erklärt der
 * Knopf die drei Handgriffe im Kontrollzentrum bzw. in den Schnelleinstellungen.
 */
function FernseherHilfe({ onSchliessen }: { onSchliessen: () => void }) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const { Symbol: FernseherSymbol, schritte } = fernseherArt();
  return (
    <View style={styles.abdunkeln} testID="gross-fernseher-hilfe">
      <Karte style={[styles.hilfeKarte, { borderColor: kraeftigerRand[modus] }]}>
        <View style={styles.hilfeKopf}>
          <FernseherSymbol size={40} color={farben.text} weight={SYMBOL_GEWICHT} />
          <Schrift art="titel" accessibilityRole="header" style={styles.flex}>
            {t('gross.fernseherTitel')}
          </Schrift>
        </View>
        {schritte.map((s, i) => (
          <View key={s} style={styles.schritt} testID={`gross-fernseher-${s}`}>
            <View style={[styles.nummer, { backgroundColor: akzentFlaeche.basis }]}>
              <Schrift art="textFett" farbe={textAufFlaeche}>
                {i + 1}
              </Schrift>
            </View>
            <Schrift art="prinzip" style={styles.flex}>
              {t(`gross.${s}`)}
            </Schrift>
          </View>
        ))}
        <Schrift gedaempft>{t('gross.fernseherHinweis')}</Schrift>
        <Knopf
          titel={t('gross.fernseherVerstanden')}
          onPress={onSchliessen}
          testID="gross-fernseher-verstanden"
        />
      </Karte>
    </View>
  );
}

/** Runder Knopf neben der Musik, in der Partie statt des beschrifteten Knopfs. */
function FernseherKnopf({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const band = useBandFarbe();
  const FernseherSymbol = fernseherArt().Symbol;
  return (
    <Taste
      accessibilityRole="button"
      accessibilityLabel={t('gross.fernseher')}
      onPress={onPress}
      style={styles.symbolKnopf}
      testID="gross-fernseher"
    >
      <View style={[styles.symbolKreis, { backgroundColor: band.kante }]}>
        <FernseherSymbol size={24} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
      </View>
    </Taste>
  );
}

/** Kennung des gezeigten Bildschirms: Phase, Runde, Spiel und Schritt. */
function bildschirmVon(sicht: LobbySicht): string {
  const partie = sicht.partie;
  if (!partie) return '';
  const schritt = (partie.runde?.ansicht as { schritt?: unknown } | undefined)?.schritt;
  return [
    partie.phase,
    partie.rundeIndex,
    partie.runde?.id ?? '',
    typeof schritt === 'string' ? schritt : '',
  ].join('|');
}

/**
 * Die Partie im Hochformat, mit eigener Größe statt der des Geräts. Auf dem Fernseher kann
 * niemand scrollen: Ist ein Bildschirm höher als die Bühne, wird sie als Ganzes kleiner
 * gezeichnet, bis er passt. Jeder neue Bildschirm beginnt wieder in voller Größe.
 */
function Buehne({
  hoehe,
  schluessel,
  children,
}: {
  hoehe: number;
  schluessel: string;
  children: ReactNode;
}) {
  const { farben, modus } = useTheme();
  // Der Faktor gilt nur für den Bildschirm, für den er gemessen wurde.
  const [stand, setStand] = useState({ schluessel, faktor: 1 });
  const faktor = stand.schluessel === schluessel ? stand.faktor : 1;
  const innenHoehe = hoehe - RAHMEN - UNTERKANTE;
  const innenBreite = BUEHNE_BREITE - 2 * RAHMEN;
  const wartet = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (wartet.current) clearTimeout(wartet.current);
    },
    [],
  );
  const meldePlatz = useCallback(
    (inhalt: number, platz: number) => {
      // Höhe und Inhalt werden einzeln gemessen: erst rechnen, wenn beide zur Ruhe gekommen sind.
      if (wartet.current) clearTimeout(wartet.current);
      wartet.current = setTimeout(() => {
        wartet.current = null;
        if (inhalt <= platz + 1) return;
        setStand((alt) => {
          const f = alt.schluessel === schluessel ? alt.faktor : 1;
          // Kopf und Ränder über der Scrollfläche wachsen nicht mit dem Inhalt.
          const fest = f * innenHoehe - platz;
          const noetig = Math.ceil(((inhalt + fest) / innenHoehe) * 100) / 100;
          return { schluessel, faktor: Math.min(BUEHNE_FAKTOR_MAX, Math.max(f, noetig)) };
        });
      }, MESSPAUSE_MS);
    },
    [innenHoehe, schluessel],
  );
  return (
    <View
      style={[
        styles.buehne,
        { height: hoehe, borderColor: kraeftigerRand[modus], backgroundColor: farben.hintergrund },
      ]}
      testID="gross-buehne"
    >
      <View
        style={[
          styles.buehneInnen,
          {
            width: innenBreite * faktor,
            height: innenHoehe * faktor,
            transform: [{ scale: 1 / faktor }],
          },
        ]}
        testID="gross-buehne-innen"
      >
        {/* Die Höhe bleibt die eines kleinen Handys: So bleiben die Bildschirme bei ihrer knappen
            Fassung, auch wenn die Bühne verkleinert gezeichnet wird. */}
        <FensterProvider value={{ width: innenBreite * faktor, height: innenHoehe }}>
          <SafeAreaInsetsContext.Provider value={OHNE_RAND}>
            <PlatzMelderProvider value={meldePlatz}>{children}</PlatzMelderProvider>
          </SafeAreaInsetsContext.Provider>
        </FensterProvider>
      </View>
    </View>
  );
}

/** Der Raum-Code in großen Kacheln. */
function Code({ code, gross }: { code: string; gross: boolean }) {
  const { t } = useTranslation();
  return (
    <View
      accessible
      accessibilityLabel={t('lobby.codeBeschriftung', { code: code.split('').join(' ') })}
      style={styles.code}
      testID="gross-code"
    >
      {code.split('').map((zeichen, i) => (
        <View
          key={i}
          style={[
            styles.zeichen,
            gross ? styles.zeichenGross : styles.zeichenKlein,
            { borderColor: harteKante.hell },
          ]}
        >
          <Schrift
            art="logo"
            farbe={textAufGold}
            style={gross ? styles.buchstabeGross : styles.buchstabeKlein}
          >
            {zeichen}
          </Schrift>
        </View>
      ))}
    </View>
  );
}

/**
 * Linke Farbfläche: Logo, Raum-Code und wie man mitmacht. In der Partie kleiner, dafür mit der
 * Runde. Unten Musik und „Beenden“ (mit Nachfrage, damit niemand den Fernseher versehentlich
 * abschaltet).
 */
function Links({ sicht, onVerlassen, onFernseher }: Props & { onFernseher: () => void }) {
  const { t } = useTranslation();
  const [frage, setFrage] = useState(false);
  const { raum, partie } = sicht;
  const flaeche = partie ? neutralFlaeche : akzentFlaeche;
  const plan = partie ? (partie.plan[partie.rundeIndex] ?? null) : null;
  const runde = !partie
    ? null
    : partie.phase === 'stechen'
      ? t('stechen.titel')
      : partie.phase === 'endstand'
        ? t('partie.endstand')
        : plan?.id === 'finale'
          ? t('partie.finale')
          : t('gross.runde', { nummer: partie.rundeIndex + 1, anzahl: partie.plan.length });
  return (
    <BandFarbeProvider value={flaeche}>
      <SchriftFarbeProvider value={textAufFlaeche}>
        <View
          style={[
            styles.links,
            partie ? styles.linksPartie : styles.linksWarten,
            { backgroundColor: flaeche.basis, borderColor: flaeche.kante },
          ]}
          testID="gross-links"
        >
          {/* Musik (und in der Partie das Fernseher-Symbol) oben rechts in der Ecke. */}
          <View style={styles.kopfZeile}>
            <Schrift
              art={partie ? 'ueberschrift' : 'titel'}
              accessibilityRole="header"
              style={styles.flex}
            >
              {t('gross.logo')}
            </Schrift>
            {partie ? <FernseherKnopf onPress={onFernseher} /> : null}
            <MusikKnopf testID="gross-musik" />
          </View>
          <View style={styles.block}>
            <Schrift art="etikett">{t('lobby.raumCode')}</Schrift>
            <Code code={raum.code} gross={!partie} />
          </View>
          {partie ? (
            <>
              {/* Nach dem Finale gibt es keine nächste Runde mehr, in die jemand einsteigen könnte. */}
              {partie.phase === 'endstand' ? null : (
                <Schrift testID="gross-einsteigen">{t('lobby.neueSpielerText')}</Schrift>
              )}
              <View style={styles.block}>
                <Schrift art="titel" testID="gross-runde">
                  {runde}
                </Schrift>
                {/* Erst wenn die Runde läuft: Vorher würde der Name die Auslosung verraten. */}
                {partie.phase === 'spiel' && plan && plan.id !== 'finale' ? (
                  <View style={styles.spiel} testID="gross-spiel">
                    <SpielSymbol id={plan.id} />
                    <Schrift art="prinzip" style={styles.flex}>
                      {t(`spiele.${plan.id}.name`)}
                    </Schrift>
                  </View>
                ) : null}
                {partie.pausiert ? (
                  <Schrift art="textFett" testID="gross-pausiert">
                    {t('partie.pausiert')}
                  </Schrift>
                ) : null}
              </View>
            </>
          ) : (
            <View style={styles.block}>
              <Schrift art="ueberschrift">{t('gross.mitmachenTitel')}</Schrift>
              {(['schritt1', 'schritt2', 'schritt3'] as const).map((s, i) => (
                <View key={s} style={styles.schritt}>
                  <View style={[styles.nummer, { backgroundColor: flaeche.kante }]}>
                    <Schrift art="textFett">{i + 1}</Schrift>
                  </View>
                  <Schrift art="prinzip" style={styles.flex}>
                    {t(`gross.${s}`)}
                  </Schrift>
                </View>
              ))}
            </View>
          )}
          <View style={styles.fuss}>
            {frage ? (
              <View style={styles.block}>
                <Schrift art="textFett">{t('gross.wirklich')}</Schrift>
                <View style={styles.knoepfe}>
                  <View style={styles.flex}>
                    <Knopf
                      titel={t('gross.ja')}
                      kompakt
                      onPress={onVerlassen}
                      testID="gross-beenden-ja"
                    />
                  </View>
                  <View style={styles.flex}>
                    <Knopf
                      titel={t('gross.nein')}
                      art="zweit"
                      kompakt
                      onPress={() => setFrage(false)}
                      testID="gross-beenden-nein"
                    />
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.block}>
                {/* Im Warteraum, wo eingerichtet wird, beschriftet; in der Partie oben als Symbol. */}
                {partie ? null : (
                  <Knopf
                    titel={t('gross.fernseher')}
                    symbol={fernseherArt().Symbol}
                    art="zweit"
                    kompakt
                    onPress={onFernseher}
                    testID="gross-fernseher-gross"
                  />
                )}
                <Knopf
                  titel={t('gross.beenden')}
                  symbol={symbol.verlassen}
                  art="zweit"
                  kompakt
                  onPress={() => setFrage(true)}
                  testID="gross-beenden"
                />
              </View>
            )}
          </View>
        </View>
      </SchriftFarbeProvider>
    </BandFarbeProvider>
  );
}

function SpielSymbol({ id }: { id: SpielId }) {
  const Symbol = spielSymbol[id];
  const flaeche = saeulenFlaeche[MINISPIELE[id].saeule];
  return (
    <View style={[styles.symbol, { backgroundColor: flaeche.basis }]}>
      <Symbol size={28} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
    </View>
  );
}

/** Warteraum: alle, die schon da sind, groß genug für den Fernseher. */
function Wartende({ sicht }: { sicht: LobbySicht }) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const { raum } = sicht;
  const spieler = spielerIm(raum);
  const zuschauer = zuschauerIm(raum).filter((m) => m.id !== sicht.ich);
  const host = raum.mitglieder.find((m) => m.id === raum.hostId);
  const viele = spieler.length > 8;
  return (
    <View style={styles.wartende} testID="gross-warteraum">
      <Schrift art="titel" accessibilityRole="header">
        {t('einHandy.spieler', { anzahl: spieler.length, max: SPIELER_MAX })}
      </Schrift>
      <View style={styles.raster}>
        {spieler.map((m) => (
          <View key={m.id} style={viele ? styles.zelleDrei : styles.zelleZwei}>
            <View
              style={[
                styles.kachel,
                { borderColor: kraeftigerRand[modus], backgroundColor: farben.flaeche },
                m.anwesend ? null : styles.abwesend,
              ]}
              testID={`gross-spieler-${m.id}`}
            >
              <Avatar wahl={m.avatar} groesse={viele ? 48 : 64} />
              <Schrift
                art={viele ? 'ueberschrift' : 'prinzip'}
                numberOfLines={1}
                style={styles.flex}
              >
                {m.name}
              </Schrift>
            </View>
          </View>
        ))}
      </View>
      {zuschauer.length > 0 ? (
        <Schrift gedaempft testID="gross-zuschauer">
          {t('lobby.zuschauerAnzahl', { count: zuschauer.length })}
        </Schrift>
      ) : null}
      <View style={styles.fuss}>
        <Schrift art="prinzip" testID="gross-warten">
          {spieler.length < SPIELER_MIN
            ? t('gross.zuWenige', { count: SPIELER_MIN - spieler.length })
            : t('lobby.hostStartet', { name: host?.name ?? '' })}
        </Schrift>
      </View>
    </View>
  );
}

/** Wer in diesem Moment noch etwas eingeben muss (`offen` der Rundenlogik, Joker ziehen). */
function offenVon(sicht: LobbySicht): SpielerId[] | null {
  const partie = sicht.partie;
  if (!partie) return null;
  if (partie.phase === 'spielkarte') return partie.jokerOffen.length > 0 ? partie.jokerOffen : null;
  if (partie.phase !== 'spiel') return null;
  const offen = (partie.runde?.ansicht as { offen?: unknown } | undefined)?.offen;
  return Array.isArray(offen) && offen.length > 0 ? (offen as SpielerId[]) : null;
}

/**
 * Rechte Spalte in der Partie: alle Spieler in fester Reihenfolge, mit ihren Chips. Solange jemand
 * etwas eingeben muss, steht bei den Fertigen ein Haken und bei den anderen ein leerer Kreis.
 * Während einer Runde und im Zwischenstand stehen die Chips vor der Runde da: Den neuen Stand
 * zeigt erst der Zwischenstand mit Trommelwirbel (DECISIONS „Vorschläge aus dem Prüfbericht“, 26).
 */
function SpielerSpalte({ sicht }: { sicht: LobbySicht }) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const partie = sicht.partie!;
  const offen = offenVon(sicht);
  const mitglieder = new Map<string, Mitglied>(sicht.raum.mitglieder.map((m) => [m.id, m]));
  const viele = partie.spieler.length > 7;
  const Haken = symbol.erfolg;
  const groesse = viele ? 28 : 36;
  const alterStand = partie.phase === 'spiel' || partie.phase === 'zwischenstand';
  return (
    <View style={styles.spalte} testID="gross-spieler">
      <View style={styles.spaltenKopf}>
        <Schrift art="ueberschrift" accessibilityRole="header">
          {t('gross.spieler')}
        </Schrift>
        {offen ? (
          <Schrift art="klein" gedaempft testID="gross-legende">
            {t('gross.legende')}
          </Schrift>
        ) : null}
      </View>
      <View style={viele ? styles.zeilenEng : styles.zeilen}>
        {partie.spieler.map((s) => {
          const wartet = offen?.includes(s.id) ?? false;
          // Blass: wer gerade nicht verbunden ist oder den Raum verlassen hat (Lobby-Test 25.12., B9).
          const mitglied = mitglieder.get(s.id);
          const weg = !mitglied || mitglied.anwesend === false;
          const chips = formatiereZahl(
            alterStand ? (partie.chipsVorRunde[s.id] ?? s.chips) : s.chips,
          );
          const name = t('gross.mitChips', { name: s.name, chips });
          return (
            <View
              key={s.id}
              accessible
              accessibilityLabel={
                !offen ? name : t(wartet ? 'gross.ueberlegt' : 'gross.fertig', { name })
              }
              style={[
                styles.zeile,
                viele ? styles.zeileEng : null,
                { borderColor: kraeftigerRand[modus], backgroundColor: farben.flaeche },
                weg ? styles.abwesend : null,
              ]}
              testID={`gross-zeile-${s.id}`}
            >
              <Avatar wahl={s.avatar} groesse={viele ? 32 : 44} />
              <Schrift
                art={viele ? 'textFett' : 'ueberschrift'}
                numberOfLines={1}
                style={styles.flex}
              >
                {s.name}
              </Schrift>
              <Schrift art={viele ? 'textFett' : 'ueberschrift'} testID={`gross-chips-${s.id}`}>
                {chips}
              </Schrift>
              {!offen ? null : wartet ? (
                <View
                  style={[
                    styles.kreis,
                    { width: groesse - 6, height: groesse - 6, borderColor: farben.textGedaempft },
                  ]}
                  testID={`gross-offen-${s.id}`}
                />
              ) : (
                <View testID={`gross-fertig-${s.id}`}>
                  <Haken size={groesse} color={farben.richtig} weight="fill" />
                </View>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wurzel: { flex: 1, overflow: 'hidden' },
  leinwand: { position: 'absolute', transformOrigin: 'top left', justifyContent: 'center' },
  inhalt: { flexDirection: 'row', padding: RAND, gap: RAND },
  flex: { flex: 1 },
  block: { gap: abstand.s },
  links: {
    borderRadius: radius.gross + 6,
    borderWidth: RAHMEN,
    borderBottomWidth: kante.knopf + 2,
    padding: abstand.l,
    gap: abstand.l,
  },
  linksPartie: { flex: 1, minWidth: 0 },
  linksWarten: { flex: 1.15, minWidth: 0 },
  code: { flexDirection: 'row', gap: abstand.s },
  zeichen: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: textAufFlaeche,
    borderWidth: RAHMEN,
    borderBottomWidth: kante.knopf,
    borderRadius: radius.karte,
  },
  zeichenKlein: { flex: 1, maxWidth: 64, height: 76 },
  zeichenGross: { flex: 1, maxWidth: 130, height: 150 },
  buchstabeKlein: { fontSize: 40, lineHeight: 46 },
  buchstabeGross: { fontSize: 96, lineHeight: 106 },
  schritt: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  spiel: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  symbol: {
    width: 48,
    height: 48,
    borderRadius: radius.karte,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nummer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fuss: { marginTop: 'auto' },
  knoepfe: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  buehneInnen: { transformOrigin: 'top left' },
  buehne: {
    width: BUEHNE_BREITE,
    borderWidth: RAHMEN,
    borderBottomWidth: UNTERKANTE,
    borderRadius: radius.gross + 6,
    overflow: 'hidden',
  },
  wartende: { flex: 1, minWidth: 0, gap: abstand.m, paddingVertical: abstand.s },
  raster: { flexDirection: 'row', flexWrap: 'wrap', margin: -abstand.xs },
  zelleZwei: { width: '50%', padding: abstand.xs },
  zelleDrei: { width: '33.33%', padding: abstand.xs },
  kachel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    paddingHorizontal: abstand.s,
    paddingVertical: abstand.s,
    borderWidth: 2,
    borderBottomWidth: kante.kachel,
    borderRadius: radius.kachel,
  },
  abwesend: { opacity: 0.5 },
  spalte: { flex: 1, minWidth: 0, gap: abstand.s, paddingVertical: abstand.s },
  spaltenKopf: { gap: 2 },
  zeilen: { gap: abstand.s },
  zeilenEng: { gap: abstand.xs },
  zeile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    minHeight: 60,
    paddingHorizontal: abstand.s,
    borderWidth: 2,
    borderBottomWidth: kante.kachel,
    borderRadius: radius.kachel,
  },
  zeileEng: { minHeight: 44 },
  kreis: { borderWidth: 3, borderRadius: 99, marginHorizontal: 3 },
  kopfZeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.xs },
  symbolKnopf: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbolKreis: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  abdunkeln: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: abstand.l,
    backgroundColor: 'rgba(20, 19, 24, 0.6)',
  },
  hilfeKarte: {
    width: 560,
    maxWidth: '100%',
    gap: abstand.m,
    padding: abstand.l,
    borderWidth: 2.5,
    borderBottomWidth: kante.knopf,
    borderRadius: radius.gross,
  },
  hilfeKopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
});
