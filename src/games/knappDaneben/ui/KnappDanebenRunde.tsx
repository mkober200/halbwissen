import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import {
  Block,
  ChipDelta,
  ErgebnisKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  useSehrEng,
  WeiterKnopf,
  Zeilen,
} from '@/partie/ui/gemeinsam';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { Taste } from '@/ui/Taste';
import { useTheme } from '@/ui/theme';
import { ERGEBNIS_ZEIGEN_MS } from '@/ui/zeichnen';
import { useSchriftFaktor } from '@/ui/zugang';
import {
  abstand,
  gewaehltFlaeche,
  kraeftigerRand,
  minusFlaeche,
  plusFlaeche,
  radius,
  schriftfamilie,
  schriftgroesse,
  textAufFlaeche,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { NIETEN } from '../inhalt';
import {
  ansicht,
  knappDaneben,
  type KdZug,
  type KnappDanebenAktion,
  type KnappDanebenZustand,
} from '../logic';

type Props = RundenProps<KnappDanebenZustand, KnappDanebenAktion>;
type Ansicht = ReturnType<typeof ansicht>;
type Kacheln = Ansicht['kacheln'];

/**
 * Knapp daneben (DECISIONS.md „Knapp daneben: Ablauf und Sonderfälle“): Das Handy geht offen
 * reihum. Oben die Liste, darunter 13 Kacheln; wer dran ist, tippt eine an oder steigt aus.
 */
export function KnappDanebenRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = knappDaneben.schritt(z);
  const am = schritt.offen[0];
  const [schlussGesehen, setSchlussGesehen] = useState(false);
  const zurAufloesung = useCallback(() => setSchlussGesehen(true), []);
  // Am einen Handy sieht erst der, der getippt hat, kurz „Treffer!“ oder „Daneben“, bevor das
  // Handy weitergeht (Wunsch des Nutzers nach dem Android-Test).
  const zugZahl = z.zuege.length;
  const vorher = z.zuege[zugZahl - 1];
  const [gezeigt, setGezeigt] = useState(zugZahl);
  const ergebnisZeigen =
    ERGEBNIS_ZEIGEN_MS > 0 &&
    z.modus === 'einHandy' &&
    z.schritt === 'tippen' &&
    am !== undefined &&
    vorher !== undefined &&
    vorher.spieler !== am &&
    zugZahl > gezeigt;
  if (!ergebnisZeigen && gezeigt !== zugZahl) setGezeigt(zugZahl);
  useEffect(() => {
    if (!ergebnisZeigen) return;
    const warte = setTimeout(() => setGezeigt(zugZahl), ERGEBNIS_ZEIGEN_MS);
    return () => clearTimeout(warte);
  }, [ergebnisZeigen, zugZahl]);
  if (ergebnisZeigen && vorher) {
    return <ZugGezeigt {...props} zug={vorher} />;
  }
  if (z.schritt === 'tippen' && am) {
    // Wie bei Top-10: Kommt ein anderer dran, gibt es die Weitergabe an ihn.
    return (
      <Reihum
        key={schritt.name}
        spieler={spielerMitId(spieler, am)}
        geheim={vorher !== undefined && vorher.spieler !== am}
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Tippen {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'aufloesung') {
    // Erst in Ruhe sehen, was zuletzt passiert ist, dann die Chips (wie bei Top-10).
    if (!schlussGesehen) return <Schluss {...props} onWeiter={zurAufloesung} />;
    return (
      <Spannung key="kd-aufloesung">
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Kurz nach dem Tipp: die Liste mit der eben aufgedeckten Kachel und groß, was passiert ist. */
function ZugGezeigt({ zustand: z, spieler, zug }: Props & { zug: KdZug }) {
  const a = ansicht(z, zug.tisch);
  return (
    <Block eng testID="kd-zug-gezeigt">
      <Titel ansicht={a} />
      <KachelFeld kacheln={a.kacheln} spieler={spieler} />
      <LetzterZug zug={zug} spieler={spieler} gross />
    </Block>
  );
}

/** Lobby: So lange steht der letzte Zug da, bevor die Chips von selbst kommen. */
export const SCHLUSS_LOBBY_MS = 5_000;

/**
 * Alle Kacheln offen, dazu der letzte Zug. Bei zwei Listen erst die andere Liste, zuletzt die mit
 * dem letzten Zug; dann die Chips.
 */
function Schluss(props: Props & { onWeiter: () => void }) {
  const { zustand: z, spieler, onWeiter } = props;
  const { t } = useTranslation();
  const lobby = z.modus === 'lobby';
  const letzter = ansicht(z).tisch;
  const reihenfolge = [...z.tische.keys()].filter((i) => i !== letzter).concat(letzter);
  const [seite, setSeite] = useState(0);
  const amEnde = seite >= reihenfolge.length - 1;
  const weiter = useCallback(
    () => (amEnde ? onWeiter() : setSeite((s) => s + 1)),
    [amEnde, onWeiter],
  );
  useEffect(() => {
    if (!lobby) return;
    const warte = setTimeout(weiter, SCHLUSS_LOBBY_MS);
    return () => clearTimeout(warte);
  }, [lobby, weiter, seite]);
  const a = ansicht(z, reihenfolge[seite]);
  return (
    <Block eng testID="kd-schluss">
      <Titel ansicht={a} />
      <KachelFeld kacheln={a.kacheln} spieler={spieler} />
      <LetzterZug zug={a.letzterZug} spieler={spieler} gross />
      <Knopf
        titel={
          amEnde
            ? t('knappDaneben.zurAufloesung')
            : t('knappDaneben.zurListe', { nr: (reihenfolge[seite + 1] ?? 0) + 1 })
        }
        onPress={weiter}
        testID={amEnde ? 'kd-zur-aufloesung' : 'kd-zur-liste'}
      />
    </Block>
  );
}

/** Ab so vielen Zeichen braucht der Titel auf dem kleinsten Handy mehr als zwei Zeilen. */
const TITEL_LANG = 56;
const TITEL_ZEILE_ENG = 19;

/** Die Frage der Liste; bei zwei Listen mit „Liste 1:“ davor, damit jeder seinen Tisch erkennt. */
export function Titel({ ansicht: a }: { ansicht: Ansicht }) {
  const { t } = useTranslation();
  const faktor = useSchriftFaktor();
  const text =
    a.tischAnzahl > 1 ? t('knappDaneben.titelListe', { nr: a.tisch + 1, titel: a.titel }) : a.titel;
  // Sehr knapp: Ein langer Titel (drei Zeilen) steht in der kleinsten erlaubten Schrift, damit
  // die letzte Reihe des Feldes im Bild bleibt.
  const sehrEng = useSehrEng();
  const klein = sehrEng && (text?.length ?? 0) > TITEL_LANG;
  return (
    <Schrift
      art="textFett"
      mittig
      style={
        klein
          ? {
              fontSize: schriftgroesse.minimum * faktor,
              lineHeight: TITEL_ZEILE_ENG * faktor,
            }
          : null
      }
      testID="kd-titel"
    >
      {text}
    </Schrift>
  );
}

/**
 * Stand der Runde: wie viele Nieten unter wie vielen Kacheln noch liegen und was der nächste
 * Treffer bringt.
 */
export function Lage({ kacheln, naechster }: { kacheln: Kacheln; naechster: number }) {
  const { t } = useTranslation();
  const verdeckt = kacheln.filter((k) => k.art === null).length;
  const nieten = NIETEN - kacheln.filter((k) => k.art === 'niete').length;
  // Sehr knapp: dieselben drei Zahlen in einer Zeile, damit „Aussteigen“ im Bild bleibt.
  const eng = useSehrEng();
  return (
    <Schrift art="klein" gedaempft mittig testID="kd-lage">
      {t(eng ? 'knappDaneben.lageKurz' : 'knappDaneben.lage', {
        count: nieten,
        kacheln: verdeckt,
        naechster,
      })}
    </Schrift>
  );
}

/**
 * Die 13 Kacheln in zwei Spalten. Verdeckte sind antippbar, solange `onTippen` gesetzt ist;
 * aufgedeckte zeigen Platz und Finder, Nieten in Rot.
 */
export function KachelFeld({
  kacheln,
  spieler,
  onTippen,
  deaktiviert,
  danach,
}: Pick<Props, 'spieler'> & {
  kacheln: Kacheln;
  onTippen?: (index: number) => void;
  deaktiviert?: boolean;
  /**
   * Sehr knapp: Was sonst unter dem Feld stünde („Aussteigen“), steht in der letzten Reihe neben
   * der 13. Kachel, dort sind zwei Plätze frei.
   */
  danach?: ReactNode;
}) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  // Sehr knapp (kleines Handy, Enge 3): drei Spalten, so passen alle 13 Kacheln in fünf Reihen.
  const eng = useSehrEng();
  return (
    <View style={styles.feld} testID="kd-kacheln">
      {kacheln.map((k, i) => {
        const offen = k.art !== null;
        const flaeche =
          k.art === 'treffer' ? plusFlaeche : k.art === 'niete' ? minusFlaeche : farben.flaeche;
        const schrift = offen ? textAufFlaeche : farben.text;
        const label = offen
          ? t(k.art === 'treffer' ? 'knappDaneben.trefferA11y' : 'knappDaneben.nieteA11y', {
              text: k.text,
              rang: k.rang,
            })
          : k.text;
        const inhalt = (
          <>
            <Schrift
              art={eng ? 'klein' : 'textFett'}
              mittig
              // Sehr knapp: Eine verdeckte Kachel zeigt ihren Text ganz (drei Zeilen), eine offene
              // höchstens zwei, weil darunter noch Platz und Name stehen. So ist keine Reihe höher
              // als drei Zeilen und „Aussteigen“ bleibt im Bild.
              numberOfLines={eng && !offen ? 3 : 2}
              style={[styles.kachelText, eng && styles.kachelTextEng, { color: schrift }]}
              testID={`kd-kachel-text-${i}`}
            >
              {k.text}
            </Schrift>
            {offen ? (
              <Schrift
                art="klein"
                mittig
                numberOfLines={1}
                style={[eng && styles.kachelZeileEng, { color: schrift }]}
              >
                {k.art === 'treffer'
                  ? t('knappDaneben.platz', { rang: k.rang })
                  : t('knappDaneben.niete', { rang: k.rang })}
                {k.von ? ` · ${spielerMitId(spieler, k.von).name}` : ''}
              </Schrift>
            ) : null}
          </>
        );
        const stil = [
          styles.kachel,
          eng && styles.kachelEng,
          {
            backgroundColor: flaeche,
            borderColor: offen ? flaeche : kraeftigerRand[modus],
          },
        ];
        if (!offen && onTippen) {
          return (
            <Taste
              key={i}
              auswahl
              accessibilityRole="button"
              accessibilityLabel={label}
              disabled={deaktiviert}
              onPress={() => onTippen(i)}
              testID={`kd-kachel-${i}`}
              style={({ pressed }) => [
                ...stil,
                pressed && { backgroundColor: gewaehltFlaeche[modus] },
              ]}
            >
              {inhalt}
            </Taste>
          );
        }
        return (
          <View
            key={i}
            accessible
            accessibilityLabel={label}
            testID={`kd-kachel-${i}`}
            style={stil}
          >
            {inhalt}
          </View>
        );
      })}
      {danach ? (
        <View style={styles.danach} testID="kd-danach">
          {danach}
        </View>
      ) : null}
    </View>
  );
}

/** Was beim letzten Zug passiert ist, z. B. „Mia: Treffer! +30“. */
export function LetzterZug({
  zug,
  spieler,
  gross,
}: { zug: KdZug | undefined; gross?: boolean } & Pick<Props, 'spieler'>) {
  const { t } = useTranslation();
  // Sehr knapp: Auch der große Satz am Ende der Liste steht in Textgröße, damit der Knopf
  // darunter im Bild bleibt.
  const sehrEng = useSehrEng();
  if (!zug) return null;
  const name = spielerMitId(spieler, zug.spieler).name;
  return (
    <Schrift
      art={gross ? (sehrEng ? 'textFett' : 'ueberschrift') : 'klein'}
      gedaempft={!gross && zug.ausgang !== 'treffer'}
      mittig
      accessibilityLiveRegion="polite"
      testID="kd-letzter"
    >
      {t(
        zug.ausgang !== 'treffer' && zug.betrag === 0
          ? `knappDaneben.ausgangLeer.${zug.ausgang}`
          : `knappDaneben.ausgang.${zug.ausgang}`,
        { name, betrag: zug.betrag },
      )}
    </Schrift>
  );
}

function Tippen(props: Props & { wer: SpielerId }) {
  const { zustand: z, spieler, senden, pausiert, wer } = props;
  const { t } = useTranslation();
  const a = ansicht(z);
  const beutel = a.beutel[wer] ?? 0;
  // Sehr knapp (kleinstes Handy): „Aussteigen“ steht in der letzten Reihe neben der 13. Kachel
  // statt in einer eigenen Zeile darunter, damit nichts scrollt.
  const eng = useSehrEng();
  const aussteigen = (
    <Knopf
      titel={
        beutel > 0 ? t('knappDaneben.aussteigenMit', { beutel }) : t('knappDaneben.aussteigen')
      }
      art="zweit"
      kompakt={eng}
      deaktiviert={pausiert}
      onPress={() => senden({ typ: 'aussteigen', spieler: wer })}
      testID="kd-aussteigen"
    />
  );
  return (
    <Block eng>
      <Titel ansicht={a} />
      <Lage kacheln={a.kacheln} naechster={a.naechsterWert} />
      <KachelFeld
        kacheln={a.kacheln}
        spieler={spieler}
        deaktiviert={pausiert}
        onTippen={(kachel) => senden({ typ: 'tippen', spieler: wer, kachel })}
        danach={eng ? aussteigen : undefined}
      />
      {/* Sehr knapp: Wer getroffen hat, steht schon auf der Kachel. */}
      {eng ? null : <LetzterZug zug={a.letzterZug} spieler={spieler} />}
      {eng ? null : aussteigen}
    </Block>
  );
}

function Aufloesung(props: Props) {
  const { zustand: z, spieler, senden } = props;
  const { t } = useTranslation();
  const a = ansicht(z);
  const chips = z.ergebnis?.chips ?? {};
  const treffer = (id: SpielerId) =>
    z.zuege.filter((zug) => zug.spieler === id && zug.ausgang === 'treffer').length;
  const reihe = [...z.teilnehmer].sort((x, y) => (chips[y] ?? 0) - (chips[x] ?? 0));
  return (
    <Block eng testID="aufloesung">
      <ErgebnisKopf
        wert={t('knappDaneben.ende', { anzahl: a.gefunden, moeglich: a.moeglich })}
        klein
      />
      <Zeilen>
        {reihe.map((id) => {
          const p = spielerMitId(spieler, id);
          const n = treffer(id);
          const status = z.status[id];
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={
                status === 'niete'
                  ? n > 0
                    ? t('knappDaneben.zusatzNiete', { count: n })
                    : t('knappDaneben.zusatzNieteLeer')
                  : n > 0
                    ? t('knappDaneben.zusatz', { count: n })
                    : t('knappDaneben.keinTreffer')
              }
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
  feld: { flexDirection: 'row', flexWrap: 'wrap', gap: abstand.xs, justifyContent: 'center' },
  kachel: {
    flexBasis: '48%',
    minHeight: TIPPFLAECHE_MIN,
    justifyContent: 'center',
    paddingHorizontal: abstand.xs,
    paddingVertical: 2,
    borderWidth: 2,
    borderRadius: radius.kachel - 6,
  },
  kachelEng: { flexBasis: '31.5%' },
  // Zwei Plätze breit, neben der letzten Kachel.
  danach: { flexBasis: '64%', justifyContent: 'center' },
  kachelText: { lineHeight: 18 },
  kachelTextEng: { fontFamily: schriftfamilie.textFett, lineHeight: 16 },
  kachelZeileEng: { lineHeight: 17 },
});
