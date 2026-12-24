import { type ReactNode, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import { ICH_TRAU, WETT_VORWAHL } from '@/engine/scoring';
import {
  BandBlock,
  ChipDelta,
  ErgebnisKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
  Zeilen,
  Block,
} from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { WettEinsatz } from '@/partie/ui/WettEinsatz';
import { Auswahl } from '@/ui/Auswahl';
import { useBandFarbe } from '@/ui/Kopfband';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { Taste } from '@/ui/Taste';
import { useSchriftFaktor } from '@/ui/zugang';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import {
  abstand,
  kraeftigerRand,
  radius,
  schriftgroesse,
  textAufFlaeche,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { ansicht, ichTrauMirDasZu, type IchTrauAktion, type IchTrauZustand } from '../logic';

type Props = RundenProps<IchTrauZustand, IchTrauAktion>;

/**
 * Ich trau mir das zu (DECISIONS.md „Ich trau mir das zu: Ablauf und Sonderfälle“): bieten,
 * wetten, liefern, unbekannte Antworten prüfen, Auflösung.
 */
export function IchTrauRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const lobby = useLobbyZug();
  const schritt = ichTrauMirDasZu.schritt(z);
  if (z.schritt === 'bieten') return <Bieten key={schritt.name} {...props} />;
  if (z.schritt === 'wetten') {
    const am = schritt.offen[0];
    if (lobby) {
      const ich = lobby.ich;
      // „Du bist dran“ mit der Uhr des Hosts, wie in den anderen Spielen (Lobby-Test 23.12.:
      // vorher sah, wer gerade wettet, keine Uhr).
      return ich && schritt.offen.includes(ich) ? (
        <Reihum
          key={schritt.name}
          spieler={spielerMitId(spieler, ich)}
          geheim={false}
          timerMs={schritt.timerMs}
          pausiert={pausiert}
          onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: ich })}
        >
          <Wette {...props} wer={ich} />
        </Reihum>
      ) : (
        <Warten {...props} text="wetteFrage" />
      );
    }
    if (!am) return null;
    return (
      <Reihum
        key={schritt.name}
        spieler={spielerMitId(spieler, am)}
        geheim={false}
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Wette {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'liefern') return <Liefern key={schritt.name} {...props} />;
  if (z.schritt === 'pruefen') return <Pruefen key={schritt.name} {...props} />;
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key={schritt.name}>
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Thema im farbigen Kopf, rechts die Uhr (am einen Handy läuft sie hier ab). */
function Kopf({
  zustand: z,
  pausiert,
  senden,
  oben,
  titel,
  uhr = true,
}: Props & { oben?: string; titel?: string; uhr?: boolean }) {
  const lobby = useLobbyZug();
  const offen = ansicht(z);
  const schritt = ichTrauMirDasZu.schritt(z);
  const wer = schritt.offen[0] ?? z.teilnehmer[0] ?? '';
  return (
    <ThemaBand
      oben={oben}
      titel={titel ?? offen.thema}
      uhr={
        uhr && schritt.timerMs !== null ? (
          // Lobby: die Uhr des Hosts, wenn dieses Handy am Zug ist; sonst zeigt sie nur an.
          lobby?.frist ? (
            <Timer
              key={lobby.frist.name}
              dauerMs={lobby.frist.dauerMs}
              bis={lobby.frist}
              festeZeit
              laeuft={lobby.frist.endet !== null}
              groesse={56}
              gefuellt
              testID="itm-timer"
            />
          ) : (
            <Timer
              key={schritt.name}
              dauerMs={schritt.timerMs}
              festeZeit={schritt.festeZeit}
              laeuft={!pausiert}
              onAbgelaufen={
                lobby ? undefined : () => senden({ typ: 'zeitAbgelaufen', spieler: wer })
              }
              groesse={56}
              gefuellt
              testID="itm-timer"
            />
          )
        ) : null
      }
    />
  );
}

/** Der farbige Kopf mit Thema und Uhr; auch für die Lobby-Ansicht der Wartenden. */
export function ThemaBand({
  oben,
  titel,
  uhr,
}: {
  /** Kleine Zeile über dem Thema; der Durchgang steht im Kopfschild. */
  oben?: string;
  titel: string;
  uhr: ReactNode;
}) {
  return (
    <BandBlock>
      <View style={styles.kopf}>
        <View style={styles.flex}>
          {oben ? <Schrift art="etikett">{oben}</Schrift> : null}
          <Schrift art="ueberschrift" testID="itm-thema">
            {titel}
          </Schrift>
        </View>
        {uhr}
      </View>
    </BandBlock>
  );
}

function Bieten(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const { farben } = useTheme();
  const lobby = useLobbyZug();
  const offen = ansicht(z);
  const dran = offen.dran;
  const mindestens = Math.max(ICH_TRAU.minGebot, (offen.gebot?.zahl ?? 0) + 1);
  const [zahl, setZahl] = useState(Math.min(offen.hoechstes, mindestens));
  const ich = !lobby || lobby.ich === dran;
  const hoechster = offen.gebot ? spielerMitId(spieler, offen.gebot.von) : null;
  return (
    <Block eng>
      <Kopf {...props} />
      <Schrift art="textFett" mittig testID="itm-stand">
        {hoechster
          ? t('ichTrauMirDasZu.hoechstesGebot', { zahl: offen.gebot!.zahl, name: hoechster.name })
          : t('ichTrauMirDasZu.nochKeinGebot')}
      </Schrift>
      <GebotsMarken offen={offen} spieler={spieler} />
      {dran ? (
        <Schrift art="ueberschrift" mittig>
          {t('ichTrauMirDasZu.dran', { name: spielerMitId(spieler, dran).name })}
        </Schrift>
      ) : null}
      {ich ? (
        <>
          <Schrift art="klein" gedaempft mittig>
            {t('ichTrauMirDasZu.bietenHinweis', { hoechstes: offen.hoechstes })}
          </Schrift>
          <View style={styles.zaehler}>
            <Taste
              accessibilityRole="button"
              accessibilityLabel={t('ichTrauMirDasZu.weniger')}
              disabled={pausiert || zahl <= mindestens}
              onPress={() => setZahl((n) => Math.max(mindestens, n - 1))}
              testID="itm-weniger"
              style={[
                styles.rund,
                { borderColor: farben.linien, opacity: zahl <= mindestens ? 0.4 : 1 },
              ]}
            >
              <Schrift art="ueberschrift">−</Schrift>
            </Taste>
            <Schrift art="ueberschrift" style={styles.zahl} testID="itm-zahl">
              {String(Math.max(zahl, mindestens))}
            </Schrift>
            <Taste
              accessibilityRole="button"
              accessibilityLabel={t('ichTrauMirDasZu.mehr')}
              disabled={pausiert || zahl >= offen.hoechstes}
              onPress={() => setZahl((n) => Math.min(offen.hoechstes, Math.max(n, mindestens) + 1))}
              testID="itm-mehr"
              style={[
                styles.rund,
                { borderColor: farben.linien, opacity: zahl >= offen.hoechstes ? 0.4 : 1 },
              ]}
            >
              <Schrift art="ueberschrift">+</Schrift>
            </Taste>
          </View>
          <View style={styles.knoepfe}>
            <View style={styles.flex}>
              <Knopf
                titel={t('ichTrauMirDasZu.aussteigen')}
                art="zweit"
                deaktiviert={pausiert || !offen.gebot}
                onPress={() => dran && senden({ typ: 'aussteigen', spieler: dran })}
                testID="itm-aussteigen"
              />
            </View>
            <View style={styles.flex}>
              <Knopf
                titel={t('ichTrauMirDasZu.bieten', { zahl: Math.max(zahl, mindestens) })}
                deaktiviert={pausiert || mindestens > offen.hoechstes}
                onPress={() =>
                  dran && senden({ typ: 'bieten', spieler: dran, zahl: Math.max(zahl, mindestens) })
                }
                testID="itm-bieten"
              />
            </View>
          </View>
        </>
      ) : null}
    </Block>
  );
}

type Offen = ReturnType<typeof ansicht>;

/** Wer mitbietet: wer dran ist (dick), wer ausgestiegen ist, wer das Höchstgebot hält. */
export function GebotsMarken({ offen, spieler }: { offen: Offen; spieler: Props['spieler'] }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const band = useBandFarbe();
  return (
    <View style={styles.reihe} testID="itm-marken">
      {offen.reihe.map((id) => {
        const p = spielerMitId(spieler, id);
        const aktiv = id === offen.dran;
        const raus = offen.raus.includes(id);
        return (
          <View
            key={id}
            style={[
              styles.marke,
              { borderColor: aktiv ? band.basis : farben.linien, opacity: raus ? 0.5 : 1 },
              aktiv && styles.markeAktiv,
            ]}
          >
            <Schrift art={aktiv ? 'textFett' : 'klein'} numberOfLines={1}>
              {p.name}
            </Schrift>
            {raus || offen.gebot?.von === id ? (
              <Schrift art="klein" gedaempft>
                {raus ? t('ichTrauMirDasZu.raus') : String(offen.gebot!.zahl)}
              </Schrift>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

/** Lobby: Wer nichts zu tun hat, sieht, worum es geht. */
function Warten(props: Props & { text: 'wetteFrage' }) {
  const { zustand: z, spieler } = props;
  const { t } = useTranslation();
  const offen = ansicht(z);
  const name = offen.gebot ? spielerMitId(spieler, offen.gebot.von).name : '';
  return (
    <Block eng>
      <Kopf {...props} />
      <Schrift art="ueberschrift" mittig>
        {t(`ichTrauMirDasZu.${props.text}`, { name, zahl: offen.gebot?.zahl ?? 0 })}
      </Schrift>
    </Block>
  );
}

function Wette(props: Props & { wer: SpielerId }) {
  const { zustand: z, spieler, pausiert, senden, wer } = props;
  const { t } = useTranslation();
  const offen = ansicht(z);
  const [schafft, setSchafft] = useState<boolean | null>(null);
  const [einsatz, setEinsatz] = useState(0);
  const chips = spielerMitId(spieler, wer).chips;
  const name = offen.gebot ? spielerMitId(spieler, offen.gebot.von).name : '';
  const frage = t('ichTrauMirDasZu.wetteFrage', { name, zahl: offen.gebot?.zahl ?? 0 });
  const wahl =
    schafft === null ? '' : t(schafft ? 'ichTrauMirDasZu.schafft' : 'ichTrauMirDasZu.schafftNicht');
  return (
    <Block eng>
      <Schrift art="etikett" gedaempft>
        {offen.thema}
      </Schrift>
      <Schrift art="ueberschrift">{frage}</Schrift>
      <Auswahl<string>
        beschriftung={frage}
        wert={schafft === null ? '' : schafft ? 'ja' : 'nein'}
        onWahl={(wert) => {
          if (schafft === null && einsatz === 0) setEinsatz(Math.min(WETT_VORWAHL, chips));
          setSchafft(wert === 'ja');
        }}
        optionen={[
          { wert: 'ja', titel: t('ichTrauMirDasZu.schafft') },
          { wert: 'nein', titel: t('ichTrauMirDasZu.schafftNicht') },
        ]}
        testID="itm-wahl"
      />
      <WettEinsatz
        titel={t('siegerwette.wieViel')}
        chips={chips}
        wert={einsatz}
        onAendern={setEinsatz}
        testID="itm-einsatz"
      />
      <View style={styles.knoepfe}>
        <View style={styles.flex}>
          <Knopf
            titel={t('ichTrauMirDasZu.keineWette')}
            art="zweit"
            kompakt
            deaktiviert={pausiert}
            onPress={() => senden({ typ: 'wette', spieler: wer, schafft: true, einsatz: 0 })}
            testID="itm-keine-wette"
          />
        </View>
        <View style={styles.flex}>
          <Knopf
            titel={
              schafft === null
                ? t('partie.fertig')
                : einsatz > 0
                  ? t('ichTrauMirDasZu.setzenMit', { wahl, betrag: einsatz })
                  : t('ichTrauMirDasZu.setzenOhne', { wahl })
            }
            kompakt
            deaktiviert={pausiert || schafft === null}
            onPress={() => {
              if (schafft !== null) senden({ typ: 'wette', spieler: wer, schafft, einsatz });
            }}
            testID="itm-setzen"
          />
        </View>
      </View>
    </Block>
  );
}

function Liefern(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const faktor = useSchriftFaktor();
  const lobby = useLobbyZug();
  const offen = ansicht(z);
  const wer = offen.gebot?.von ?? '';
  const name = spielerMitId(spieler, wer).name;
  const ich = !lobby || lobby.ich === wer;
  const [text, setText] = useState('');
  const feld = useRef<React.ComponentRef<typeof TextInput>>(null);
  const eintragen = () => {
    if (text.trim() === '' || pausiert) return;
    senden({ typ: 'antwort', spieler: wer, text });
    setText('');
    feld.current?.focus();
  };
  return (
    <Block eng>
      <Kopf
        {...props}
        oben={t('ichTrauMirDasZu.liefernOben', { name, zahl: offen.gebot?.zahl ?? 0 })}
      />
      <Schrift art="titel" mittig testID="itm-treffer">
        {t('ichTrauMirDasZu.stand', { treffer: offen.treffer, zahl: offen.gebot?.zahl ?? 0 })}
      </Schrift>
      {ich ? (
        <>
          <TextInput
            ref={feld}
            value={text}
            onChangeText={(neu) => setText(neu.slice(0, ICH_TRAU.maxZeichen))}
            maxLength={ICH_TRAU.maxZeichen}
            placeholder={t('ichTrauMirDasZu.eingabe')}
            placeholderTextColor={farben.textGedaempft}
            accessibilityLabel={t('ichTrauMirDasZu.eingabe')}
            autoCorrect={false}
            autoCapitalize="sentences"
            autoFocus
            blurOnSubmit={false}
            returnKeyType="next"
            onSubmitEditing={eintragen}
            testID="itm-eingabe"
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
                titel={t('ichTrauMirDasZu.fertig')}
                art="zweit"
                kompakt
                deaktiviert={pausiert}
                onPress={() => senden({ typ: 'fertigGetippt', spieler: wer })}
                testID="itm-fertig"
              />
            </View>
            <View style={styles.flex}>
              <Knopf
                titel={t('ichTrauMirDasZu.eintragen')}
                kompakt
                deaktiviert={pausiert || text.trim() === ''}
                onPress={eintragen}
                testID="itm-eintragen"
              />
            </View>
          </View>
        </>
      ) : null}
      <EingabenListe offen={offen} />
    </Block>
  );
}

/** Die getippten Antworten, neueste zuerst: grün zählt, grau doppelt, gelb wird geprüft. */
export function EingabenListe({ offen }: { offen: Offen }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const band = useBandFarbe();
  return (
    <View style={styles.marken} testID="itm-eingaben">
      {[...offen.eingaben].reverse().map((e, i) => {
        const zaehlt = e.status === 'treffer' || e.zaehlt === true;
        const nein = e.status === 'doppelt' || e.zaehlt === false;
        return (
          <View
            key={`${offen.eingaben.length - i}`}
            style={[
              styles.antwort,
              {
                borderColor: zaehlt ? farben.richtig : nein ? farben.linien : band.basis,
                backgroundColor: farben.flaeche,
                opacity: nein ? 0.6 : 1,
              },
            ]}
          >
            <Schrift art={zaehlt ? 'textFett' : 'klein'} numberOfLines={1}>
              {e.text}
            </Schrift>
            {!zaehlt ? (
              <Schrift art="klein" gedaempft>
                {t(
                  e.status === 'doppelt'
                    ? 'ichTrauMirDasZu.doppelt'
                    : e.zaehlt === false
                      ? 'ichTrauMirDasZu.zaehltNicht'
                      : 'ichTrauMirDasZu.fraglich',
                )}
              </Schrift>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function Pruefen(props: Props) {
  const { zustand: z, pausiert, senden } = props;
  const { t } = useTranslation();
  const band = useBandFarbe();
  const lobby = useLobbyZug();
  const offen = ansicht(z);
  const eingabe = offen.pruefen !== null ? offen.eingaben[offen.pruefen] : null;
  const darf = !lobby || lobby.istHost;
  return (
    <Block eng>
      <Kopf {...props} oben={t('ichTrauMirDasZu.pruefenOben')} />
      <Schrift art="titel" mittig testID="itm-treffer">
        {t('ichTrauMirDasZu.stand', { treffer: offen.treffer, zahl: offen.gebot?.zahl ?? 0 })}
      </Schrift>
      <View style={[styles.frage, { backgroundColor: band.basis, borderColor: band.kante }]}>
        <Schrift art="ueberschrift" farbe={textAufFlaeche} mittig testID="itm-pruefen-text">
          {t('ichTrauMirDasZu.pruefenFrage', { text: eingabe?.text ?? '', thema: offen.thema })}
        </Schrift>
      </View>
      <Schrift art="klein" gedaempft mittig>
        {t(
          !darf
            ? 'ichTrauMirDasZu.pruefenLobby'
            : lobby
              ? 'ichTrauMirDasZu.pruefenHost'
              : 'ichTrauMirDasZu.pruefenHinweis',
        )}
      </Schrift>
      {darf ? (
        <View style={styles.knoepfe}>
          <View style={styles.flex}>
            <Knopf
              titel={t('ichTrauMirDasZu.nein')}
              art="zweit"
              deaktiviert={pausiert}
              onPress={() => senden({ typ: 'urteil', zaehlt: false })}
              testID="itm-zaehlt-nicht"
            />
          </View>
          <View style={styles.flex}>
            <Knopf
              titel={t('ichTrauMirDasZu.zaehlt')}
              deaktiviert={pausiert}
              onPress={() => senden({ typ: 'urteil', zaehlt: true })}
              testID="itm-zaehlt"
            />
          </View>
        </View>
      ) : null}
    </Block>
  );
}

function Aufloesung(props: Props) {
  const { zustand: z, spieler, senden } = props;
  const { t } = useTranslation();
  const offen = ansicht(z);
  const chips = offen.verlauf[offen.verlauf.length - 1] ?? {};
  const wer = offen.gebot?.von ?? null;
  const name = wer ? spielerMitId(spieler, wer).name : '';
  const zahl = offen.gebot?.zahl ?? 0;
  const zeilen = wer ? [wer, ...z.teilnehmer.filter((id) => id !== wer)] : z.teilnehmer;
  return (
    <Block eng testID="aufloesung">
      <ErgebnisKopf
        oben={
          offen.geschafft === null
            ? t('ichTrauMirDasZu.abgebrochen', { thema: offen.thema })
            : t(offen.geschafft ? 'ichTrauMirDasZu.geschafft' : 'ichTrauMirDasZu.verfehlt', {
                name,
              })
        }
        wert={t('ichTrauMirDasZu.ergebnis', { treffer: offen.treffer, zahl })}
        unten={
          offen.beispiele.length > 0
            ? t('ichTrauMirDasZu.beispiele', { liste: offen.beispiele.join(', ') })
            : undefined
        }
        klein
        testID="itm-ergebnis"
      />
      <Zeilen>
        {zeilen
          .filter((id) => z.teilnehmer.includes(id))
          .map((id) => {
            const p = spielerMitId(spieler, id);
            const w = offen.einsaetze[id];
            const zusatz =
              id === wer
                ? t('ichTrauMirDasZu.zeileBieter', { zahl })
                : w && w.einsatz > 0
                  ? t('ichTrauMirDasZu.zeileWette', {
                      betrag: w.einsatz,
                      wahl: t(
                        w.schafft ? 'ichTrauMirDasZu.schafft' : 'ichTrauMirDasZu.schafftNicht',
                      ),
                    })
                  : t('ichTrauMirDasZu.zeileKeine');
            return (
              <SpielerZeile
                key={id}
                name={p.name}
                avatar={p.avatar}
                zusatz={zusatz}
                hinten={<ChipDelta betrag={chips[id] ?? 0} spieler={id} />}
                hervorgehoben={(chips[id] ?? 0) > 0}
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
  reihe: { flexDirection: 'row', flexWrap: 'wrap', gap: abstand.xs, justifyContent: 'center' },
  marke: {
    borderWidth: 1,
    borderRadius: radius.kachel - 4,
    paddingHorizontal: abstand.s,
    paddingVertical: 2,
    alignItems: 'center',
    minWidth: 64,
  },
  markeAktiv: { borderWidth: 3 },
  zaehler: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: abstand.l,
  },
  rund: {
    width: TIPPFLAECHE_MIN + 8,
    height: TIPPFLAECHE_MIN + 8,
    borderRadius: (TIPPFLAECHE_MIN + 8) / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zahl: { minWidth: 56, textAlign: 'center', fontSize: 40, lineHeight: 48 },
  knoepfe: { flexDirection: 'row', gap: abstand.s, alignItems: 'center' },
  feld: {
    minHeight: 52,
    borderWidth: 2,
    borderRadius: radius.kachel - 4,
    paddingHorizontal: abstand.m,
  },
  marken: { flexDirection: 'row', flexWrap: 'wrap', gap: abstand.xs },
  antwort: {
    borderWidth: 2,
    borderRadius: radius.kachel - 4,
    paddingHorizontal: abstand.s,
    paddingVertical: 2,
  },
  frage: {
    borderWidth: 2,
    borderRadius: radius.kachel,
    padding: abstand.m,
  },
});
