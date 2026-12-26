import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import {
  BandBlock,
  ChipDelta,
  ErgebnisKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  useKurzerBildschirm,
  useSehrEng,
  useWinzig,
  ZU_ZWEIT_AB_WINZIG,
  WeiterKnopf,
  Zeilen,
  Block,
} from '@/partie/ui/gemeinsam';
import { useAbgabeBeiZeitende } from '@/partie/ui/Zeitende';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useSchriftFaktor } from '@/ui/zugang';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, gewaehltFlaeche, kraeftigerRand, radius, schriftgroesse } from '@/ui/tokens';
import {
  ansicht,
  chipsFuerRang,
  topZehn,
  type TopZehnAktion,
  type TopZehnZustand,
  type Zug,
} from '../logic';

type Props = RundenProps<TopZehnZustand, TopZehnAktion>;

/**
 * Top-10-Liste (SPEC 6.4, DECISIONS.md „Top-10-Liste: Ablauf und Sonderfälle“): Das Handy geht
 * offen reihum. Oben die Liste mit den gefundenen Plätzen, darunter das Eingabefeld.
 */
export function TopZehnRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = topZehn.schritt(z);
  const am = schritt.offen[0];
  const [schlussGesehen, setSchlussGesehen] = useState(false);
  const zurAufloesung = useCallback(() => setSchlussGesehen(true), []);
  if (z.schritt === 'nennen' && am) {
    // Kommt ein anderer dran, gibt es wie überall die Weitergabe an ihn (Wunsch des Nutzers
    // 23.12.2026). Ist nur noch einer drin, spielt er ohne Weitergabe weiter.
    const vorher = z.zuege[z.zuege.length - 1]?.spieler;
    return (
      <Reihum
        key={schritt.name}
        spieler={spielerMitId(spieler, am)}
        geheim={vorher !== undefined && vorher !== am}
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Nennen {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'pruefen') return <Pruefen key={schritt.name} {...props} />;
  if (z.schritt === 'aufloesung') {
    // Erst in Ruhe lesen, was zuletzt passiert ist, dann die Chips (Wunsch des Nutzers
    // 22.12.2026: sonst ging es zu schnell zur Verteilung). In der Lobby tippt jeder für sich.
    if (!schlussGesehen) {
      return <Schluss {...props} onWeiter={zurAufloesung} />;
    }
    return (
      <Spannung key="tz-aufloesung">
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Lobby: So lange steht der letzte Zug da, bevor die Chips von selbst kommen. */
export const SCHLUSS_LOBBY_MS = 5_000;

/** Der letzte Zug und die Liste, wie sie am Ende steht, bevor die Chips kommen. */
function Schluss(props: Props & { onWeiter: () => void }) {
  const { zustand: z, spieler, onWeiter } = props;
  const { t } = useTranslation();
  const zug = z.zuege[z.zuege.length - 1];
  // Lobby: Nach ein paar Sekunden geht es von selbst weiter, damit kein Handy (und kein
  // Zuschauer am Fernseher) hängen bleibt.
  const lobby = z.modus === 'lobby';
  useEffect(() => {
    if (!lobby) return;
    const warte = setTimeout(onWeiter, SCHLUSS_LOBBY_MS);
    return () => clearTimeout(warte);
  }, [lobby, onWeiter]);
  return (
    <Block eng testID="tz-schluss">
      <Titel {...props} />
      <Liste {...props} />
      {zug ? (
        <Schrift art="ueberschrift" mittig testID="tz-schluss-zug">
          {t(`topZehn.ausgang.${zug.ausgang}`, {
            name: spielerMitId(spieler, zug.spieler).name,
            eingabe: zug.eingabe ?? '',
          })}
        </Schrift>
      ) : null}
      <Knopf titel={t('topZehn.zurAufloesung')} onPress={onWeiter} testID="tz-zur-aufloesung" />
    </Block>
  );
}

function Liste({ zustand: z, spieler, alle }: Props & { alle?: boolean }) {
  return <Plaetze plaetze={ansicht(z).plaetze} spieler={spieler} alle={alle} />;
}

/** Die zehn Plätze in zwei Spalten; gefundene mit Antwort und Finder, die anderen leer. */
export function Plaetze({
  plaetze,
  spieler,
  alle,
}: Pick<Props, 'spieler'> & {
  plaetze: ReturnType<typeof ansicht>['plaetze'];
  alle?: boolean;
}) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const kurz = useKurzerBildschirm();
  // Auflösung, sehr knapp: Antwort und Finder stehen enger untereinander, damit „Weiter“ im Bild
  // bleibt. Beide Zeilen bleiben.
  const eng = useSehrEng() && !!alle;
  const spalten = [plaetze.slice(0, 5), plaetze.slice(5, 10)];
  return (
    <View style={styles.liste} testID="tz-liste">
      {spalten.map((spalte, i) => (
        <View key={i} style={styles.spalte}>
          {spalte.map((p) => {
            const gefunden = p.von !== null;
            return (
              <View
                key={p.rang}
                testID={`tz-platz-${p.rang}`}
                accessible
                accessibilityLabel={
                  p.antwort
                    ? t('topZehn.platzA11y', { rang: p.rang, antwort: p.antwort })
                    : t('topZehn.platzLeerA11y', { rang: p.rang })
                }
                style={[
                  styles.platz,
                  kurz && styles.platzKurz,
                  eng && styles.platzEng,
                  {
                    borderColor: gefunden ? farben.akzent : kraeftigerRand[modus],
                    backgroundColor: gefunden ? gewaehltFlaeche[modus] : farben.flaeche,
                  },
                ]}
              >
                <Schrift art="textFett" style={styles.rang}>
                  {p.rang}
                </Schrift>
                <View style={styles.flex}>
                  <Schrift
                    art={p.antwort ? 'textFett' : 'klein'}
                    gedaempft={!p.antwort}
                    numberOfLines={1}
                    style={eng ? styles.antwortEng : null}
                  >
                    {p.antwort ?? `+${chipsFuerRang(p.rang)}`}
                  </Schrift>
                  {alle && p.von ? (
                    <Schrift
                      art="klein"
                      gedaempft
                      numberOfLines={1}
                      style={eng ? styles.finderEng : null}
                    >
                      {spielerMitId(spieler, p.von).name}
                    </Schrift>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Kopf: Titel der Liste und Stand. */
function Titel({ zustand: z }: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.titel}>
      <Schrift art="textFett" testID="tz-titel">
        {z.liste?.titel}
      </Schrift>
      {z.liste ? (
        <Schrift art="klein" gedaempft>
          {t('topZehn.stand', { jahr: z.liste.stand })}
        </Schrift>
      ) : null}
    </View>
  );
}

/** Was beim letzten Zug passiert ist, z. B. „Mia: „Paris“ ist nicht dabei. Raus.“ */
export function LetzterZug({ zug, spieler }: { zug: Zug | undefined } & Pick<Props, 'spieler'>) {
  const { t } = useTranslation();
  if (!zug) return null;
  const name = spielerMitId(spieler, zug.spieler).name;
  return (
    <Schrift
      art="klein"
      gedaempft={zug.ausgang !== 'treffer'}
      mittig
      accessibilityLiveRegion="polite"
      testID="tz-letzter"
    >
      {t(`topZehn.ausgang.${zug.ausgang}`, { name, eingabe: zug.eingabe ?? '' })}
    </Schrift>
  );
}

function Nennen(props: Props & { wer: SpielerId }) {
  const { zustand: z, spieler, senden, wer } = props;
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const faktor = useSchriftFaktor();
  const [text, setText] = useState('');
  // Lobby: Das Feld ist sofort bereit, niemand muss erst das Handy übernehmen.
  const lobby = useLobbyZug();
  const abgeben = (): boolean => {
    if (text.trim() === '') return false;
    senden({ typ: 'nennen', spieler: wer, text });
    return true;
  };
  useAbgabeBeiZeitende(abgeben);
  return (
    <Block eng>
      <Titel {...props} />
      <Liste {...props} />
      <LetzterZug zug={z.zuege[z.zuege.length - 1]} spieler={spieler} />
      <TextInput
        value={text}
        onChangeText={(neu) => setText(neu.slice(0, 60))}
        maxLength={60}
        placeholder={t('topZehn.eingabe')}
        placeholderTextColor={farben.textGedaempft}
        accessibilityLabel={t('topZehn.eingabe')}
        autoCorrect={false}
        autoCapitalize="sentences"
        returnKeyType="done"
        autoFocus={lobby !== null}
        onSubmitEditing={abgeben}
        testID="tz-eingabe"
        style={[
          styles.feld,
          {
            borderColor: kraeftigerRand[modus],
            backgroundColor: farben.flaeche,
            color: farben.text,
            fontSize: schriftgroesse.text * faktor,
          },
        ]}
      />
      <View style={styles.knoepfe}>
        <View style={styles.flex}>
          <Knopf
            titel={t('topZehn.passen')}
            art="zweit"
            onPress={() => senden({ typ: 'passen', spieler: wer })}
            testID="tz-passen"
          />
        </View>
        <View style={styles.flex}>
          <Knopf
            titel={t('topZehn.nennen')}
            deaktiviert={text.trim() === ''}
            onPress={abgeben}
            testID="tz-nennen"
          />
        </View>
      </View>
    </Block>
  );
}

/** Nur fast richtig: Die Runde entscheidet laut, einer tippt. */
function Pruefen(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const offen = ansicht(z);
  const p = offen.pruefung;
  const schritt = topZehn.schritt(z);
  // Lobby (SPEC 6.4): Jeder gibt auf dem eigenen Handy seinen Daumen ab.
  const lobby = useLobbyZug();
  const ich = lobby?.ich ?? null;
  const urteil = (zaehlt: boolean) =>
    senden(ich !== null ? { typ: 'daumen', spieler: ich, zaehlt } : { typ: 'urteil', zaehlt });
  if (!p) return null;
  return (
    <Block eng testID="tz-pruefen">
      <BandBlock>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="etikett">{t('topZehn.pruefenOben')}</Schrift>
            <Schrift art="ueberschrift">{t('topZehn.zaehltDas')}</Schrift>
          </View>
          {lobby?.frist ? (
            // Die Zeit läuft beim Host ab; die Uhr hier zeigt sie nur an.
            <Timer
              key={lobby.frist.name}
              dauerMs={lobby.frist.dauerMs}
              festeZeit
              laeuft={lobby.frist.endet !== null}
              groesse={56}
              gefuellt
              testID="tz-timer"
            />
          ) : !lobby && schritt.timerMs !== null ? (
            <Timer
              key={schritt.name}
              dauerMs={schritt.timerMs}
              laeuft={!pausiert}
              onAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: p.spieler })}
              groesse={56}
              gefuellt
              testID="tz-timer"
            />
          ) : null}
        </View>
      </BandBlock>
      <Schrift art="titel" mittig testID="tz-eingegeben">
        „{p.eingabe}“
      </Schrift>
      <Schrift mittig>
        {t('topZehn.vermutet', {
          name: spielerMitId(spieler, p.spieler).name,
          antwort: p.vermutet ?? '',
        })}
      </Schrift>
      <Schrift art="klein" gedaempft mittig>
        {t(lobby ? 'topZehn.lobbyPruefenHinweis' : 'topZehn.pruefenHinweis')}
      </Schrift>
      <Knopf
        titel={t('topZehn.zaehlt')}
        deaktiviert={pausiert}
        onPress={() => urteil(true)}
        testID="tz-zaehlt"
      />
      <Knopf
        titel={t('topZehn.zaehltNicht')}
        art="zweit"
        deaktiviert={pausiert}
        onPress={() => urteil(false)}
        testID="tz-zaehlt-nicht"
      />
    </Block>
  );
}

function Aufloesung(props: Props) {
  const { zustand: z, spieler, senden } = props;
  const { t } = useTranslation();
  const chips = z.ergebnis?.chips ?? {};
  const gefunden = Object.keys(z.gefunden).length;
  const anzahl = (id: SpielerId) => Object.values(z.gefunden).filter((x) => x === id).length;
  const reihe = [...z.teilnehmer].sort((a, b) => (chips[b] ?? 0) - (chips[a] ?? 0));
  // Kleinstes Android-Handy: Mit sechs Spielern lag „Weiter“ unter dem Bildschirm. Dort stehen
  // die Spieler schon ab sechs in zwei Spalten.
  const winzig = useWinzig();
  return (
    <Block eng testID="aufloesung">
      <ErgebnisKopf wert={t('topZehn.ende', { anzahl: gefunden })} klein />
      <Liste {...props} alle />
      <Zeilen zuZweitAb={winzig ? ZU_ZWEIT_AB_WINZIG : undefined}>
        {reihe.map((id) => {
          const p = spielerMitId(spieler, id);
          const n = anzahl(id);
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={n > 0 ? t('topZehn.treffer', { count: n }) : t('topZehn.keinTreffer')}
              hinten={<ChipDelta betrag={chips[id] ?? 0} spieler={id} />}
              hervorgehoben={n > 0}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  titel: { gap: 2 },
  liste: { flexDirection: 'row', gap: abstand.xs },
  spalte: { flex: 1, gap: abstand.xs },
  platz: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.xs,
    minHeight: 40,
    paddingHorizontal: abstand.s,
    paddingVertical: 2,
    borderWidth: 2,
    borderRadius: radius.kachel - 6,
  },
  platzKurz: { minHeight: 34 },
  platzEng: { minHeight: 0, paddingVertical: 0 },
  antwortEng: { lineHeight: 21 },
  finderEng: { lineHeight: 18 },
  rang: { minWidth: 20, textAlign: 'right' },
  feld: {
    minHeight: 52,
    borderWidth: 2,
    borderRadius: radius.kachel - 4,
    paddingHorizontal: abstand.m,
  },
  knoepfe: { flexDirection: 'row', gap: abstand.s },
});
