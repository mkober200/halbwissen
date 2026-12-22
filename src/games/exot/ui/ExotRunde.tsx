import { useState } from 'react';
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
  WeiterKnopf,
  Zeilen,
} from '@/partie/ui/gemeinsam';
import { useAbgabeBeiZeitende } from '@/partie/ui/Zeitende';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { useSchriftFaktor } from '@/ui/zugang';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, kraeftigerRand, radius, schriftgroesse } from '@/ui/tokens';
import { ansicht, exot, type ExotAktion, type ExotZustand, type Gruppe } from '../logic';

type Props = RundenProps<ExotZustand, ExotAktion>;

/**
 * Exot (SPEC 6.5, DECISIONS.md „Exot: Ablauf und Sonderfälle“): Das Handy geht verdeckt reihum,
 * jeder schreibt eine Antwort. Danach prüft die Runde, was nicht in der Liste steht, und alle
 * Antworten werden aufgedeckt. In der Lobby (DECISIONS.md „Exot in der Lobby“) schreibt jeder
 * am eigenen Handy, und bei „Zählt das?“ stimmt jeder für sich ab.
 */
export function ExotRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = exot.schritt(z);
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
  if (z.schritt === 'pruefen') return <Pruefen key={schritt.name} {...props} />;
  if (z.schritt === 'aufdecken') {
    return (
      <Spannung key={schritt.name}>
        <Aufdecken {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Thema und Buchstabe, groß. */
export function Aufgabe({ zustand: z, luft = false }: Pick<Props, 'zustand'> & { luft?: boolean }) {
  const { t } = useTranslation();
  const offen = ansicht(z);
  return (
    <BandBlock luft={luft}>
      <View style={styles.kopf}>
        <View style={styles.flex}>
          <Schrift art="etikett">
            {t('exot.aufgabe', { nummer: offen.nummer, anzahl: offen.anzahl })}
          </Schrift>
          <Schrift art="ueberschrift" testID="ex-thema">
            {offen.thema}
          </Schrift>
        </View>
        <Schrift
          art="titel"
          style={styles.buchstabe}
          accessibilityLabel={t('exot.buchstabeA11y', { buchstabe: offen.buchstabe })}
          testID="ex-buchstabe"
        >
          {offen.buchstabe}
        </Schrift>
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
  const buchstabe = ansicht(z).buchstabe ?? '';
  const abgeben = (): boolean => {
    if (text.trim() === '') return false;
    senden({ typ: 'schreiben', spieler: wer, text });
    return true;
  };
  useAbgabeBeiZeitende(abgeben);
  return (
    <View style={styles.block}>
      <Aufgabe {...props} luft />
      <Schrift art="klein" gedaempft mittig>
        {t('exot.hinweis', { buchstabe })}
      </Schrift>
      <TextInput
        value={text}
        onChangeText={(neu) => setText(neu.slice(0, 40))}
        maxLength={40}
        placeholder={t('exot.eingabe', { buchstabe })}
        placeholderTextColor={farben.textGedaempft}
        accessibilityLabel={t('exot.eingabe', { buchstabe })}
        autoCorrect={false}
        autoCapitalize="sentences"
        // In der Lobby ist man sofort dran: Die Tastatur geht gleich auf.
        autoFocus={lobby !== null}
        returnKeyType="done"
        onSubmitEditing={abgeben}
        testID="ex-eingabe"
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
            titel={t('exot.nichts')}
            art="zweit"
            onPress={() => senden({ typ: 'zeitAbgelaufen', spieler: wer })}
            testID="ex-nichts"
          />
        </View>
        <View style={styles.flex}>
          <Knopf
            titel={t('exot.abgeben')}
            deaktiviert={text.trim() === ''}
            onPress={abgeben}
            testID="ex-abgeben"
          />
        </View>
      </View>
    </View>
  );
}

function namen(gruppe: Gruppe, spieler: Props['spieler']): string {
  return gruppe.spieler.map((id) => spielerMitId(spieler, id).name).join(', ');
}

/** Nicht in der Liste: Die Runde entscheidet laut, einer tippt. In der Lobby stimmt jeder ab. */
function Pruefen(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const { t } = useTranslation();
  const offen = ansicht(z);
  const p = offen.pruefung;
  const schritt = exot.schritt(z);
  const lobby = useLobbyZug();
  const ich = lobby?.ich ?? null;
  const urteil = (zaehlt: boolean) =>
    senden(ich !== null ? { typ: 'stimme', spieler: ich, zaehlt } : { typ: 'urteil', zaehlt });
  if (!p) return null;
  return (
    <View style={styles.block} testID="ex-pruefen">
      <BandBlock luft>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="etikett">
              {t('exot.pruefenOben', { thema: offen.thema, buchstabe: offen.buchstabe })}
            </Schrift>
            <Schrift art="ueberschrift">{t('exot.zaehltDas')}</Schrift>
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
              testID="ex-timer"
            />
          ) : !lobby && schritt.timerMs !== null ? (
            <Timer
              key={schritt.name}
              dauerMs={schritt.timerMs}
              laeuft={!pausiert}
              onAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: p.spieler[0] ?? '' })}
              groesse={56}
              gefuellt
              testID="ex-timer"
            />
          ) : null}
        </View>
      </BandBlock>
      <Schrift art="titel" mittig testID="ex-eingegeben">
        „{p.anzeige}“
      </Schrift>
      <Schrift mittig>{t('exot.nichtInListe', { namen: namen(p, spieler) })}</Schrift>
      <Schrift art="klein" gedaempft mittig>
        {t(lobby ? 'exot.lobbyPruefenHinweis' : 'exot.pruefenHinweis')}
      </Schrift>
      <Knopf
        titel={t('exot.zaehlt')}
        deaktiviert={pausiert}
        onPress={() => urteil(true)}
        testID="ex-zaehlt"
      />
      <Knopf
        titel={t('exot.zaehltNicht')}
        art="zweit"
        deaktiviert={pausiert}
        onPress={() => urteil(false)}
        testID="ex-zaehlt-nicht"
      />
    </View>
  );
}

type Ausgang = 'einzigartig' | 'doppelt' | 'falsch' | 'buchstabe' | 'nichts';

function ausgangVon(gruppe: Gruppe | undefined): Ausgang {
  if (!gruppe) return 'nichts';
  if (gruppe.quelle === 'buchstabe') return 'buchstabe';
  if (!gruppe.zaehlt) return 'falsch';
  return gruppe.spieler.length === 1 ? 'einzigartig' : 'doppelt';
}

function Aufdecken(props: Props) {
  const { zustand: z, spieler, senden } = props;
  const { t } = useTranslation();
  const offen = ansicht(z);
  const chips = offen.verlauf[offen.verlauf.length - 1] ?? {};
  const gruppeVon = (id: SpielerId) => offen.antwortGruppen.find((g) => g.spieler.includes(id));
  const reihe = [...z.teilnehmer].sort((a, b) => (chips[b] ?? 0) - (chips[a] ?? 0));
  return (
    <View style={styles.block} testID="aufloesung">
      <ErgebnisKopf
        wert={t('exot.ergebnis', { thema: offen.thema, buchstabe: offen.buchstabe })}
        klein
      />
      <Zeilen>
        {reihe.map((id) => {
          const p = spielerMitId(spieler, id);
          const gruppe = gruppeVon(id);
          const ausgang = ausgangVon(gruppe);
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={
                gruppe
                  ? t(`exot.ausgang.${ausgang}`, { antwort: gruppe.anzeige })
                  : t('exot.ausgang.nichts')
              }
              hinten={<ChipDelta betrag={chips[id] ?? 0} spieler={id} />}
              hervorgehoben={ausgang === 'einzigartig'}
            />
          );
        })}
      </Zeilen>
      {offen.beispiele.length > 0 ? (
        <Schrift art="klein" gedaempft mittig testID="ex-beispiele">
          {t('exot.beispiele', { liste: offen.beispiele.join(', ') })}
        </Schrift>
      ) : null}
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.s },
  flex: { flex: 1 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  buchstabe: { fontSize: 56, lineHeight: 64, minWidth: 56, textAlign: 'center' },
  feld: {
    minHeight: 52,
    borderWidth: 2,
    borderRadius: radius.kachel - 4,
    paddingHorizontal: abstand.m,
  },
  knoepfe: { flexDirection: 'row', gap: abstand.s },
});
