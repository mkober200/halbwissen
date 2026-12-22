import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import { EINER_MEINUNG } from '@/engine/scoring';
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
} from '@/partie/ui/gemeinsam';
import { useAbgabeBeiZeitende } from '@/partie/ui/Zeitende';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { useWartenAuf } from '@/partie/ui/WeiterKontext';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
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
import {
  ansicht,
  eigeneAntwort,
  einerMeinung,
  schreibweisen,
  type EinerMeinungAktion,
  type EinerMeinungZustand,
  type Gruppe,
} from '../logic';

type Props = RundenProps<EinerMeinungZustand, EinerMeinungAktion>;

/**
 * Einer Meinung (SPEC 6.13, DECISIONS.md „Einer Meinung: Ablauf und Sonderfälle“): Das Handy
 * geht verdeckt reihum, jeder schreibt eine kurze Antwort. Danach legt die Runde Karten zusammen,
 * die dasselbe meinen (antippen, dann die passende Karte antippen), und die Gruppen werden
 * aufgedeckt.
 */
export function EinerMeinungRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = einerMeinung.schritt(z);
  const am = schritt.offen[0];
  if (z.schritt === 'schreiben' && am) {
    return (
      <Reihum
        // Pro Spieler neu: sonst fehlen die Weitergabe und die frische Uhr für den Nächsten.
        key={`${schritt.name}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Schreiben key={am} {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'zusammenlegen') return <Zusammenlegen key={schritt.name} {...props} />;
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key={schritt.name}>
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Die Frage im farbigen Kopf. */
export function FrageKopf({
  zustand: z,
  oben,
  luft = false,
  rechts,
}: Pick<Props, 'zustand'> & { oben: string; luft?: boolean; rechts?: React.ReactNode }) {
  const offen = ansicht(z);
  return (
    <BandBlock luft={luft}>
      <View style={styles.kopf}>
        <View style={styles.flex}>
          <Schrift art="etikett">{oben}</Schrift>
          <Schrift art="ueberschrift" testID="eim-frage">
            {offen.frage}
          </Schrift>
        </View>
        {rechts}
      </View>
    </BandBlock>
  );
}

function Schreiben(props: Props & { wer: SpielerId }) {
  const { zustand: z, senden, wer } = props;
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const faktor = useSchriftFaktor();
  const [text, setText] = useState('');
  const lobby = useLobbyZug();
  const offen = ansicht(z);
  const abgeben = (): boolean => {
    if (text.trim() === '') return false;
    senden({ typ: 'schreiben', spieler: wer, text });
    return true;
  };
  useAbgabeBeiZeitende(abgeben);
  return (
    <View style={styles.block}>
      <FrageKopf
        {...props}
        oben={t('einerMeinung.frage', { nummer: offen.nummer, anzahl: offen.anzahl })}
        luft
      />
      <Schrift art="klein" gedaempft mittig>
        {t('einerMeinung.hinweis')}
      </Schrift>
      <TextInput
        value={text}
        onChangeText={(neu) => setText(neu.slice(0, EINER_MEINUNG.maxZeichen))}
        maxLength={EINER_MEINUNG.maxZeichen}
        placeholder={t('einerMeinung.eingabe')}
        placeholderTextColor={farben.textGedaempft}
        accessibilityLabel={t('einerMeinung.eingabe')}
        autoCorrect={false}
        autoCapitalize="sentences"
        autoFocus={lobby !== null}
        returnKeyType="done"
        onSubmitEditing={abgeben}
        testID="eim-eingabe"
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
            titel={t('einerMeinung.nichts')}
            art="zweit"
            onPress={() => senden({ typ: 'zeitAbgelaufen', spieler: wer })}
            testID="eim-nichts"
          />
        </View>
        <View style={styles.flex}>
          <Knopf
            titel={t('einerMeinung.abgeben')}
            deaktiviert={text.trim() === ''}
            onPress={abgeben}
            testID="eim-abgeben"
          />
        </View>
      </View>
    </View>
  );
}

/** Alle Schreibweisen einer Karte: „Superman / Spider-Man“. */
function kartenText(gruppe: Gruppe | undefined): string {
  return gruppe ? schreibweisen(gruppe).join(' / ') : '';
}

function namen(gruppe: Gruppe, spieler: Props['spieler']): string {
  return gruppe.spieler.map((id) => spielerMitId(spieler, id).name).join(', ');
}

/**
 * Karten zusammenlegen (SPEC 6.13 Schritt 3): erst eine Karte antippen, dann die, zu der sie
 * gehört. Die Runde sagt laut, was dasselbe ist; wer das Handy hält, tippt.
 *
 * Lobby (DECISIONS.md „Einer Meinung in der Lobby“): Alle sehen die Karten, nur der Host tippt.
 * Die Zeit läuft beim Host ab.
 */
function Zusammenlegen(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const { farben } = useTheme();
  const band = useBandFarbe();
  const offen = ansicht(z);
  const schritt = einerMeinung.schritt(z);
  const lobby = useLobbyZug();
  const host = useWartenAuf();
  // Im Ein-Handy-Modus tippt, wer das Handy hält; in der Lobby nur der Host.
  const darf = !lobby || lobby.istHost;
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);
  const tippe = (i: number) => {
    if (gewaehlt === null) setGewaehlt(i);
    else if (gewaehlt === i) setGewaehlt(null);
    else {
      senden({ typ: 'zusammenlegen', von: gewaehlt, nach: i });
      setGewaehlt(null);
    }
  };
  // Lobby: Die Uhr zeigt nur an. Ist die Zeit um, löst der Host von selbst auf.
  const uhr =
    schritt.timerMs !== null ? (
      <Timer
        key={schritt.name}
        dauerMs={schritt.timerMs}
        laeuft={!pausiert}
        onAbgelaufen={
          lobby
            ? undefined
            : () => senden({ typ: 'zeitAbgelaufen', spieler: z.teilnehmer[0] ?? '' })
        }
        groesse={56}
        gefuellt
        testID="eim-timer"
      />
    ) : null;
  return (
    <View style={styles.block} testID="eim-zusammenlegen">
      <FrageKopf {...props} oben={t('einerMeinung.zusammenlegenOben')} luft rechts={uhr} />
      <Schrift art="klein" gedaempft mittig>
        {!darf
          ? t('einerMeinung.lobbyHostLegt', { name: host ?? '' })
          : gewaehlt !== null
            ? t('einerMeinung.zusammenlegenZiel', {
                antwort: kartenText(offen.karten[gewaehlt]),
              })
            : t(lobby ? 'einerMeinung.lobbyHinweis' : 'einerMeinung.zusammenlegenHinweis')}
      </Schrift>
      <View style={styles.karten}>
        {offen.karten.map((g, i) => {
          const aktiv = gewaehlt === i;
          return (
            <Taste
              key={`${g.anzeige}-${g.spieler.join('-')}`}
              accessibilityRole={darf ? 'button' : 'text'}
              accessibilityState={darf ? { selected: aktiv, disabled: pausiert } : undefined}
              accessibilityLabel={t('einerMeinung.karteA11y', {
                antwort: kartenText(g),
                anzahl: g.spieler.length,
              })}
              disabled={pausiert || !darf}
              onPress={() => tippe(i)}
              testID={`eim-karte-${i}`}
              style={({ pressed }) => [
                styles.karte,
                {
                  borderColor: aktiv ? band.basis : farben.linien,
                  backgroundColor: pressed ? farben.linien : farben.flaeche,
                },
                aktiv && styles.karteAktiv,
              ]}
            >
              <View style={styles.karteZeile}>
                <Schrift art="textFett" style={styles.flex} testID={`eim-karte-text-${i}`}>
                  {kartenText(g)}
                </Schrift>
                {g.spieler.length > 1 ? (
                  <View style={[styles.zahl, { backgroundColor: band.basis }]}>
                    <Schrift art="klein" farbe={textAufFlaeche}>
                      {`×${g.spieler.length}`}
                    </Schrift>
                  </View>
                ) : null}
              </View>
              <Schrift art="klein" gedaempft numberOfLines={1}>
                {namen(g, spieler)}
              </Schrift>
            </Taste>
          );
        })}
      </View>
      {darf ? (
        <View style={styles.knoepfe}>
          {offen.veraendert ? (
            <View style={styles.flex}>
              <Knopf
                titel={t('einerMeinung.zuruecksetzen')}
                art="zweit"
                kompakt
                deaktiviert={pausiert}
                onPress={() => {
                  setGewaehlt(null);
                  senden({ typ: 'zuruecksetzen' });
                }}
                testID="eim-zuruecksetzen"
              />
            </View>
          ) : null}
          <View style={styles.flex}>
            <Knopf
              titel={t('einerMeinung.fertig')}
              // Zu zweit nebeneinander: weniger Rand, damit „Zurücksetzen“ in eine Zeile passt.
              kompakt={offen.veraendert}
              deaktiviert={pausiert}
              onPress={() => senden({ typ: 'festlegen' })}
              testID="eim-fertig"
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function Aufloesung(props: Props) {
  const { zustand: z, spieler, senden } = props;
  const { t } = useTranslation();
  const offen = ansicht(z);
  const chips = offen.verlauf[offen.verlauf.length - 1] ?? {};
  // Größte Gruppe zuerst, darin die Spieler; wer nichts hatte, kommt ans Ende.
  const zeilen = [
    ...offen.karten.flatMap((g) => g.spieler.map((id) => ({ id, gruppe: g as Gruppe | null }))),
    ...offen.ohneAntwort.map((id) => ({ id, gruppe: null })),
  ];
  // Gold für alle in der größten Gruppe (bei Gleichstand mehrere Gruppen), wenn sie mehr als einer hat.
  const groesste = Math.max(0, ...offen.karten.map((g) => g.spieler.length));
  return (
    <View style={styles.block} testID="aufloesung">
      <ErgebnisKopf wert={offen.frage ?? ''} klein />
      <Zeilen>
        {zeilen.map(({ id, gruppe }) => {
          const p = spielerMitId(spieler, id);
          const andere = gruppe ? gruppe.spieler.length - 1 : 0;
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={
                gruppe
                  ? t(andere > 0 ? 'einerMeinung.gleich' : 'einerMeinung.allein', {
                      // Die eigene Antwort, so wie sie geschrieben wurde: Die Karte kann nach
                      // dem Zusammenlegen anders heißen.
                      antwort: eigeneAntwort(gruppe, id),
                      count: andere,
                    })
                  : t('einerMeinung.keine')
              }
              hinten={<ChipDelta betrag={chips[id] ?? 0} spieler={id} />}
              hervorgehoben={andere > 0 && gruppe?.spieler.length === groesste}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.s },
  flex: { flex: 1 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  feld: {
    minHeight: 52,
    borderWidth: 2,
    borderRadius: radius.kachel - 4,
    paddingHorizontal: abstand.m,
  },
  knoepfe: { flexDirection: 'row', gap: abstand.s },
  karten: { flexDirection: 'row', flexWrap: 'wrap', gap: abstand.s },
  karte: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    borderWidth: 2,
    borderRadius: radius.kachel - 4,
    paddingHorizontal: abstand.s + 2,
    paddingVertical: abstand.xs + 2,
    gap: 2,
    justifyContent: 'center',
  },
  karteAktiv: { borderWidth: 4 },
  karteZeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.xs },
  zahl: { borderRadius: 10, paddingHorizontal: 6, minWidth: 28, alignItems: 'center' },
});
