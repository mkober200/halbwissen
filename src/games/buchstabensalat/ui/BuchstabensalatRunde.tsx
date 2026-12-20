import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { BUCHSTABENSALAT, ZEITRENNEN } from '@/engine/scoring';
import type { SpielerId } from '@/engine/typen';
import {
  ChipDelta,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { GleichstandHinweis, wettText } from '@/partie/ui/Gleichstand';
import { RUECKMELDUNG_MS } from '@/partie/ui/Rueckmeldung';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Avatar } from '@/ui/Avatar';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, kante, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';
import { useHaptik } from '@/ui/zugang';
import {
  aktuelleAufgabe,
  buchstabensalat,
  type BuchstabensalatAktion,
  type BuchstabensalatZustand,
  istLoesung,
  wortNummer,
} from '../logic';

type Props = RundenProps<BuchstabensalatZustand, BuchstabensalatAktion>;

/** So lange bleibt ein falsches Wort stehen, dann sind die Steine wieder frei. */
const FALSCH_MS = 900;

const jetzt = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

/**
 * Buchstabensalat (SPEC 6.22, DECISIONS.md): Erst wettet jeder geheim, wer am schnellsten ist.
 * Dann legt reihum jeder 3 eigene Wörter hintereinander: starten, die Steine in der richtigen
 * Reihenfolge antippen.
 */
export function BuchstabensalatRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = buchstabensalat.schritt(z);
  const am = schritt.offen[0];
  if (z.schritt === 'wetten' && am) {
    return (
      <Reihum
        key={`bs-wette-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Wetten {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'spielen' && am) {
    return <Zug key={`bs-${am}-${wortNummer(z, am)}`} {...props} wer={am} />;
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="bs-aufloesung">
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

function Wetten({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  const nameVon = (id: SpielerId | null) => (id ? spielerMitId(spieler, id).name : '');
  return (
    <SiegerwetteEingabe
      spieler={teilnehmer}
      chips={spielerMitId(spieler, wer).chips}
      frage={t('buchstabensalat.wetteFrage')}
      knopf={(wette) =>
        wette.einsatz > 0 && wette.auf
          ? t('buchstabensalat.setzenMit', { betrag: wette.einsatz, name: nameVon(wette.auf) })
          : t('buchstabensalat.setzenOhne')
      }
      onAbgeben={(wette) => senden({ typ: 'wette', spieler: wer, ...wette })}
    />
  );
}

function Zug({ zustand: z, spieler, pausiert, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const haptik = useHaptik();
  const [gestartet, setGestartet] = useState(false);
  // Indizes der angetippten Steine, in Reihenfolge.
  const [gelegt, setGelegt] = useState<number[]>([]);
  const [ergebnis, setErgebnis] = useState<'richtig' | 'falsch' | null>(null);
  const aufgabe = aktuelleAufgabe(z, wer);
  const nummer = wortNummer(z, wer);

  // Stoppuhr ab dem Start; Pausen zählen nicht mit.
  const beginn = useRef(0);
  const pauseSeit = useRef<number | null>(null);
  useEffect(() => {
    if (!gestartet) return;
    if (pausiert) pauseSeit.current = jetzt();
    else if (pauseSeit.current !== null) {
      beginn.current += jetzt() - pauseSeit.current;
      pauseSeit.current = null;
    }
  }, [pausiert, gestartet]);

  const zeit = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (zeit.current) clearTimeout(zeit.current);
    },
    [],
  );

  if (!aufgabe) return null;
  const s = spielerMitId(spieler, wer);
  const steine = aufgabe.steine;

  if (!gestartet) {
    return (
      <View style={styles.block} testID="bs-bereit">
        <View style={styles.dran}>
          <Avatar wahl={s.avatar} groesse={56} stimmung="dran" />
          <Schrift art="titel" style={styles.flex}>
            {nummer === 0
              ? t('buchstabensalat.bereit', { name: s.name })
              : t('buchstabensalat.naechstesWort')}
          </Schrift>
        </View>
        <Schrift art="etikett" gedaempft>
          {t('buchstabensalat.wortNummer', {
            nummer: nummer + 1,
            anzahl: ZEITRENNEN.aufgaben,
            laenge: steine.length,
          })}
        </Schrift>
        {nummer === 0 ? (
          <>
            <Schrift>{t('buchstabensalat.bereitText')}</Schrift>
            <Schrift art="textFett">{t('zeitrennen.chips')}</Schrift>
          </>
        ) : null}
        <Knopf
          titel={t('buchstabensalat.los', { name: s.name })}
          onPress={() => {
            beginn.current = jetzt();
            pauseSeit.current = null;
            setGestartet(true);
          }}
          deaktiviert={pausiert}
          testID="bs-start"
        />
      </View>
    );
  }

  const tippen = (index: number) => {
    if (ergebnis || pausiert || gelegt.includes(index)) return;
    haptik('tipp');
    const neu = [...gelegt, index];
    setGelegt(neu);
    if (neu.length < steine.length) return;
    const wort = neu.map((i) => steine[i]).join('');
    if (istLoesung(wort, aufgabe.wort)) {
      const zeitMs = Math.max(0, Math.round(jetzt() - beginn.current));
      setErgebnis('richtig');
      haptik('erfolg');
      zeit.current = setTimeout(
        () => senden({ typ: 'geloest', spieler: wer, eingabe: wort, zeitMs }),
        RUECKMELDUNG_MS,
      );
    } else {
      setErgebnis('falsch');
      haptik('fehler');
      zeit.current = setTimeout(() => {
        zeit.current = null;
        setErgebnis(null);
        setGelegt([]);
      }, FALSCH_MS);
    }
  };

  const Zurueck = symbol.zurueck;
  const rahmen =
    ergebnis === 'richtig' ? farben.richtig : ergebnis === 'falsch' ? farben.falsch : farben.linien;

  return (
    <View style={styles.zug} testID={`bs-zug-${wer}`}>
      <View style={styles.dran}>
        <Avatar wahl={s.avatar} groesse={40} stimmung="dran" />
        <Schrift art="ueberschrift" style={styles.flex} numberOfLines={1}>
          {t('buchstabensalat.frage')}
        </Schrift>
        <Timer
          dauerMs={BUCHSTABENSALAT.zeitMs}
          laeuft={!pausiert && ergebnis !== 'richtig'}
          onAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: wer })}
          groesse={48}
          testID="bs-timer"
        />
      </View>

      {/* Das gelegte Wort: ein Feld pro Buchstabe. */}
      <View
        style={styles.reihe}
        accessible
        accessibilityLabel={t('buchstabensalat.gelegt', {
          wort: gelegt.map((i) => steine[i]).join('') || '–',
        })}
        accessibilityLiveRegion="polite"
        testID="bs-wort"
      >
        {steine.map((_, i) => (
          <View
            key={i}
            style={[styles.feld, { borderColor: rahmen, backgroundColor: farben.flaeche }]}
          >
            <Schrift art="ueberschrift" mittig>
              {gelegt[i] !== undefined ? steine[gelegt[i]!] : ''}
            </Schrift>
          </View>
        ))}
      </View>
      <Schrift
        art="textFett"
        mittig
        farbe={ergebnis === 'richtig' ? farben.richtig : farben.falsch}
        testID="bs-rueckmeldung"
      >
        {ergebnis === 'richtig'
          ? t('buchstabensalat.richtig')
          : ergebnis === 'falsch'
            ? t('buchstabensalat.keinWort')
            : ' '}
      </Schrift>

      {/* Die Steine zum Antippen. */}
      <View style={styles.steine}>
        {steine.map((b, i) => {
          const benutzt = gelegt.includes(i);
          return (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={b}
              accessibilityState={{ disabled: benutzt }}
              onPress={() => tippen(i)}
              style={[
                styles.stein,
                { backgroundColor: farben.flaeche, borderColor: farben.linien },
                benutzt && styles.benutzt,
              ]}
              testID={`bs-stein-${i}`}
            >
              <Schrift art="titel" mittig>
                {b}
              </Schrift>
            </Pressable>
          );
        })}
      </View>
      <Knopf
        titel={t('buchstabensalat.zurueck')}
        art="zweit"
        symbol={Zurueck}
        deaktiviert={gelegt.length === 0 || ergebnis !== null}
        onPress={() => setGelegt((alt) => alt.slice(0, -1))}
        testID="bs-zurueck"
      />
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const e = z.ergebnis;
  if (!e) return null;
  const zeit = (id: SpielerId) => e.zeiten[id] ?? Number.POSITIVE_INFINITY;
  const reihe = [...z.teilnehmer].sort((a, b) => zeit(a) - zeit(b));
  const sekunden = (ms: number) => (ms / 1000).toFixed(1).replace('.', ',');
  return (
    <View style={styles.block} testID="aufloesung">
      <Schrift art="ueberschrift" accessibilityRole="header">
        {e.erste.length > 0
          ? t('buchstabensalat.schnellste', {
              namen: e.erste.map((id) => spielerMitId(spieler, id).name).join(', '),
            })
          : t('buchstabensalat.keiner')}
      </Schrift>
      <GleichstandHinweis vorn={e.erste} spieler={spieler} />
      {reihe.map((id) => {
        const p = spielerMitId(spieler, id);
        const antworten = z.antworten[id] ?? [];
        const gesamt = e.zeiten[id];
        const teile: string[] = [];
        if (e.platz[id] !== undefined) teile.push(t('zeitrennen.platz', { platz: e.platz[id] }));
        teile.push(
          gesamt === null || gesamt === undefined
            ? t('buchstabensalat.nichtsGeschafft')
            : t('buchstabensalat.gesamtZeit', {
                sekunden: sekunden(gesamt),
                geschafft: antworten.filter((a) => a !== null).length,
                anzahl: ZEITRENNEN.aufgaben,
              }),
        );
        const zuWette = wettText(t, spieler, z.wetten[id], e.erste);
        if (zuWette) teile.push(zuWette);
        return (
          <SpielerZeile
            key={id}
            name={p.name}
            avatar={p.avatar}
            zusatz={teile.join(' · ')}
            hinten={<ChipDelta betrag={e.chips[id] ?? 0} spieler={id} />}
            hervorgehoben={e.erste.includes(id)}
          />
        );
      })}
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  zug: { flex: 1, gap: abstand.m },
  dran: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
  reihe: { flexDirection: 'row', justifyContent: 'center', gap: abstand.xs },
  feld: {
    flex: 1,
    maxWidth: 52,
    aspectRatio: 0.85,
    borderWidth: 2,
    borderBottomWidth: kante.kachel,
    borderRadius: radius.karte,
    alignItems: 'center',
    justifyContent: 'center',
  },
  steine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: abstand.s,
    paddingVertical: abstand.m,
  },
  stein: {
    width: 60,
    height: 64,
    minHeight: TIPPFLAECHE_MIN,
    borderWidth: 2,
    borderBottomWidth: kante.kachel,
    borderRadius: radius.kachel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benutzt: { opacity: 0.25 },
});
