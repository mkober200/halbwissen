import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import {
  ChipDelta,
  FrageKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { abstand, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';
import { formatiereSekunden } from '@/ui/zahlen';
import { fachgebiet, type FachgebietAktion, type FachgebietZustand } from '../logic';

type Props = RundenProps<FachgebietZustand, FachgebietAktion>;

const BUCHSTABEN = ['A', 'B', 'C', 'D'] as const;
/** So lange bleibt nach dem Tipp die richtige Antwort grün stehen (DECISIONS.md). */
export const RUECKMELDUNG_MS = 1200;

/** Der abgegebene Tipp, solange die Rückmeldung zu sehen ist. */
type Rueckmeldung = { wer: SpielerId; nummer: number; wahl: number; zeitMs: number };

/**
 * Fachgebiet (DECISIONS.md): Ein Zug pro Spieler, geheim. Erst das Thema und die Wette auf den,
 * der am meisten weiß, dann die Fragen nacheinander. Ein Tipp auf eine Antwort gibt sie ab.
 */
export function FachgebietRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = fachgebiet.schritt(z);
  const am = schritt.offen[0];
  // Nach dem Tipp sieht man kurz, ob er richtig war; erst dann wird er abgegeben. Die Zeit für
  // die Wertung ist schon beim Tippen gemessen, der Timer steht so lange.
  const [rueckmeldung, setRueckmeldung] = useState<Rueckmeldung | null>(null);
  const rueckmeldungTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (rueckmeldungTimer.current) clearTimeout(rueckmeldungTimer.current);
    },
    [],
  );
  const tippe = (r: Rueckmeldung) => {
    setRueckmeldung(r);
    rueckmeldungTimer.current = setTimeout(() => {
      rueckmeldungTimer.current = null;
      setRueckmeldung(null);
      senden({ typ: 'antwort', spieler: r.wer, wahl: r.wahl, zeitMs: r.zeitMs });
    }, RUECKMELDUNG_MS);
  };

  if (z.schritt === 'spielen' && am) {
    const setzt = schritt.name === 'setzen';
    const nummer = z.antworten[am]?.length ?? 0;
    return (
      // Ein Schlüssel pro Spieler: Die Weitergabe kommt einmal, der Timer startet je Frage neu.
      <Reihum
        key={`fachgebiet-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        timerSchluessel={setzt ? 'setzen' : `frage-${nummer}`}
        pausiert={pausiert || rueckmeldung !== null}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        {setzt ? (
          <Setzen {...props} wer={am} />
        ) : (
          <Frage
            key={nummer}
            {...props}
            wer={am}
            nummer={nummer}
            gewaehlt={
              rueckmeldung?.wer === am && rueckmeldung.nummer === nummer ? rueckmeldung.wahl : null
            }
            onTipp={(wahl, zeitMs) => tippe({ wer: am, nummer, wahl, zeitMs })}
          />
        )}
      </Reihum>
    );
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="aufloesung">
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Erst nur das Thema: Wer kennt sich da aus? Darauf setzen, dann kommen die Fragen. */
function Setzen({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  const nameVon = (id: SpielerId | null) => (id ? spielerMitId(spieler, id).name : '');
  return (
    <View style={styles.block}>
      <View>
        <Schrift art="etikett" gedaempft>
          {t('fachgebiet.dasThema')}
        </Schrift>
        <Schrift art="titel" accessibilityRole="header" testID="fachgebiet-thema">
          {z.thema?.thema ?? ''}
        </Schrift>
      </View>
      <SiegerwetteEingabe
        spieler={teilnehmer}
        chips={spielerMitId(spieler, wer).chips}
        frage={t('fachgebiet.wetteFrage')}
        knopf={(wette) =>
          wette.einsatz > 0 && wette.auf
            ? t('fachgebiet.setzenMit', { betrag: wette.einsatz, name: nameVon(wette.auf) })
            : t('fachgebiet.setzenOhne')
        }
        onAbgeben={(wette) => senden({ typ: 'wette', spieler: wer, ...wette })}
      />
    </View>
  );
}

/** Uhrzeit für die Zeitmessung. Wird nur in Effekten und beim Antippen gelesen, nie beim Zeichnen. */
function jetzt(): number {
  return performance.now();
}

/** Eine Frage mit vier Antworten. Die Zeit läuft ab dem Anzeigen, Pausen zählen nicht mit. */
function Frage({
  zustand: z,
  pausiert,
  nummer,
  gewaehlt,
  onTipp,
}: Props & {
  wer: SpielerId;
  nummer: number;
  /** Getippte Antwort, solange die Rückmeldung steht. */
  gewaehlt: number | null;
  onTipp: (wahl: number, zeitMs: number) => void;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const start = useRef(0);
  const pauseSeit = useRef<number | null>(null);
  const pausiertMs = useRef(0);

  useEffect(() => {
    start.current = performance.now();
  }, []);
  useEffect(() => {
    if (pausiert) {
      pauseSeit.current = performance.now();
    } else if (pauseSeit.current !== null) {
      pausiertMs.current += performance.now() - pauseSeit.current;
      pauseSeit.current = null;
    }
  }, [pausiert]);

  const waehle = (wahl: number) => {
    const zeitMs = Math.max(0, jetzt() - start.current - pausiertMs.current);
    onTipp(wahl, zeitMs);
  };
  const frage = z.thema?.fragen[nummer];
  if (!frage) return null;
  const getippt = gewaehlt !== null;
  return (
    <View style={styles.block}>
      <FrageKopf
        oben={t('fachgebiet.frageVon', {
          nummer: nummer + 1,
          anzahl: z.anzahl,
          thema: z.thema?.thema ?? '',
        })}
        frage={frage.frage}
        kompakt
      />
      {frage.optionen.map((option, i) => {
        const richtig = getippt && i === frage.richtig;
        const falsch = getippt && i === gewaehlt && !richtig;
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={`${BUCHSTABEN[i]}: ${option}`}
            accessibilityState={{ disabled: pausiert || getippt, selected: i === gewaehlt }}
            disabled={pausiert || getippt}
            onPress={() => waehle(i)}
            testID={`fach-option-${i}`}
            style={({ pressed }) => [
              styles.option,
              {
                borderColor: richtig ? farben.richtig : falsch ? farben.falsch : farben.text,
                backgroundColor: pressed ? farben.linien : farben.flaeche,
              },
              (richtig || falsch) && styles.optionMarkiert,
            ]}
          >
            <Schrift art="ueberschrift">{BUCHSTABEN[i]}</Schrift>
            <View style={styles.flex}>
              <Schrift art="textFett">{option}</Schrift>
              {richtig || falsch ? (
                <Schrift art="klein" farbe={richtig ? farben.richtig : farben.falsch}>
                  {richtig ? t('fachgebiet.richtigeAntwort') : t('fachgebiet.deinTipp')}
                </Schrift>
              ) : null}
            </View>
          </Pressable>
        );
      })}
      {getippt ? (
        <Schrift
          art="textFett"
          farbe={gewaehlt === frage.richtig ? farben.richtig : farben.falsch}
          accessibilityLiveRegion="polite"
          testID="fach-rueckmeldung"
        >
          {gewaehlt === frage.richtig ? t('fachgebiet.richtig') : t('fachgebiet.falsch')}
        </Schrift>
      ) : (
        <Schrift art="klein" gedaempft>
          {t('fachgebiet.hinweis')}
        </Schrift>
      )}
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const e = z.ergebnis;
  if (!e || !z.thema) return null;
  const fragen = z.thema.fragen.slice(0, z.anzahl);
  // Die Besten zuerst: mehr Treffer, dann weniger Zeit.
  const reihenfolge = Object.keys(e.treffer).sort(
    (a, b) => (e.treffer[b] ?? 0) - (e.treffer[a] ?? 0) || (e.zeitMs[a] ?? 0) - (e.zeitMs[b] ?? 0),
  );
  const beste = e.beste.map((id) => spielerMitId(spieler, id).name);
  return (
    <View style={styles.block} testID="aufloesung">
      <View>
        <Schrift art="etikett" gedaempft>
          {z.thema.thema}
        </Schrift>
        <Schrift art="ueberschrift" accessibilityRole="header">
          {beste.length > 0
            ? t('fachgebiet.besteIst', { namen: beste.join(', ') })
            : t('fachgebiet.keinTreffer')}
        </Schrift>
      </View>
      <View style={styles.loesungen}>
        {fragen.map((f, i) => (
          <View key={i}>
            <Schrift art="klein" gedaempft>
              {`${i + 1}. ${f.frage}`}
            </Schrift>
            <Schrift art="textFett">{`${BUCHSTABEN[f.richtig]}: ${f.optionen[f.richtig]}`}</Schrift>
          </View>
        ))}
      </View>
      {reihenfolge.map((id) => {
        const s = spielerMitId(spieler, id);
        const wette = e.wetten[id];
        const teile = [
          t('fachgebiet.treffer', { anzahl: e.treffer[id] ?? 0, von: fragen.length }),
          t('fachgebiet.sekunden', { zeit: formatiereSekunden(e.zeitMs[id] ?? 0) }),
        ];
        const opfer = e.geklaut?.[id];
        if (opfer) teile.push(t('joker.geklautVon', { name: spielerMitId(spieler, opfer).name }));
        if (wette && wette.auf && wette.einsatz > 0) {
          teile.push(
            t('fachgebiet.gesetztAuf', {
              betrag: wette.einsatz,
              name: spielerMitId(spieler, wette.auf).name,
            }),
          );
        }
        return (
          <SpielerZeile
            key={id}
            name={s.name}
            avatar={s.avatar}
            zusatz={teile.join(' · ')}
            hinten={<ChipDelta betrag={e.chips[id] ?? 0} spieler={id} />}
            hervorgehoben={e.beste.includes(id)}
          />
        );
      })}
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  loesungen: { gap: abstand.s },
  flex: { flex: 1 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.m,
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
    borderWidth: 2,
    borderRadius: radius.klein,
  },
  optionMarkiert: { borderWidth: 4 },
});
