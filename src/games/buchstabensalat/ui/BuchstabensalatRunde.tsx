import { staffelSatz } from '@/partie/staffelText';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  Easing,
  type LayoutChangeEvent,
  type LayoutRectangle,
  StyleSheet,
  View,
} from 'react-native';

import { BUCHSTABENSALAT, ZEITRENNEN } from '@/engine/scoring';
import { zeigePlatz } from '@/engine/zeitrennen';
import type { SpielerId } from '@/engine/typen';
import {
  BandBlock,
  Bereit,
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
import { GleichstandHinweis, wettText } from '@/partie/ui/Gleichstand';
import { RUECKMELDUNG_MS } from '@/partie/ui/Rueckmeldung';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { useKlang } from '@/ui/klang';
import { useErgebnisKlang } from '@/ui/ergebnisKlang';
import { Avatar } from '@/ui/Avatar';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import {
  abstand,
  kante,
  kraeftigerRand,
  minusFlaeche,
  plusFlaeche,
  radius,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { useHaptik, useSchriftFaktor } from '@/ui/zugang';
import {
  aktuelleAufgabe,
  buchstabensalat,
  type BuchstabensalatAktion,
  type BuchstabensalatZustand,
  istLoesung,
  anzahlAufgaben,
  wortNummer,
  nichtGeschafft,
} from '../logic';
import { Taste } from '@/ui/Taste';

type Props = RundenProps<BuchstabensalatZustand, BuchstabensalatAktion>;

/** So lange bleibt ein falsches Wort stehen, dann sind die Steine wieder frei. */
const FALSCH_MS = 900;
/** Auflösung nach Zeitablauf: Abstand zwischen zwei fliegenden Buchstaben, Flugdauer, Pause danach. */
const FLUG_ABSTAND_MS = 420;
const FLUG_MS = 700;
const LOESUNG_STEHT_MS = 3000;

type Flieger = {
  weg: {
    stein: LayoutRectangle;
    von: { x: number; y: number };
    dx: number;
    dy: number;
    faktor: number;
  } | null;
  wert: Animated.Value;
};

/**
 * Welcher Stein in welches Feld fliegt, damit die Lösung entsteht: Buchstabe für Buchstabe der
 * erste noch freie Stein mit diesem Buchstaben.
 */
export function flugPlan(steine: readonly string[], wort: string): number[] {
  const frei = steine.map((_, i) => i);
  return [...wort].map((b) => {
    const i = frei.findIndex((j) => steine[j] === b);
    return i < 0 ? -1 : frei.splice(i, 1)[0]!;
  });
}

const jetzt = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

/**
 * Buchstabensalat (SPEC 6.22, DECISIONS.md): Erst wettet jeder geheim, wer am Ende vorn liegt.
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
  const { farben, modus } = useTheme();
  const haptik = useHaptik();
  const [gestartet, setGestartet] = useState(false);
  // Indizes der angetippten Steine, in Reihenfolge.
  const [gelegt, setGelegt] = useState<number[]>([]);
  const [ergebnis, setErgebnis] = useState<'richtig' | 'falsch' | null>(null);
  useErgebnisKlang(ergebnis === null ? null : ergebnis === 'richtig');
  const klang = useKlang();
  // Zeit abgelaufen: Die Lösung fliegt Buchstabe für Buchstabe in die Felder (Wunsch des Nutzers).
  const [aufloesen, setAufloesen] = useState(false);
  const [angekommen, setAngekommen] = useState(0);
  const [flieger, setFlieger] = useState<Flieger[]>([]);
  const lage = useRef({
    reihe: null as LayoutRectangle | null,
    felder: [] as (LayoutRectangle | undefined)[],
    steineBox: null as LayoutRectangle | null,
    steine: [] as (LayoutRectangle | undefined)[],
  });
  const aufgabe = aktuelleAufgabe(z, wer);
  const nummer = wortNummer(z, wer);
  // Großbuchstaben mit Punkten (Ä, Ö, Ü) ragen über die enge Titelzeile hinaus und wurden oben
  // abgeschnitten (Meldung des Nutzers): Buchstaben bekommen eine höhere Zeile.
  const faktor = useSchriftFaktor();
  const zeileFuer = (groesse: number) => ({
    lineHeight: Math.round(groesse * faktor * 1.5),
    includeFontPadding: false,
  });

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
  const plan = flugPlan(steine, aufgabe.wort);

  const loesungZeigen = () => {
    if (zeit.current) clearTimeout(zeit.current);
    setErgebnis(null);
    setGelegt([]);
    setAufloesen(true);
    setAngekommen(0);
    haptik('fehler');
    klang('buchstaben');
    const neu = plan.map((_, k) => ({ weg: weg(k), wert: new Animated.Value(0) }));
    setFlieger(neu);
    // Jeder Buchstabe fliegt für sich. Mit `Animated.stagger` hielt das Ende des ersten Flugs
    // (sein Stein verschwindet) alle übrigen an, und nur die ersten beiden flogen (Meldung des
    // Nutzers 23.12.2026).
    neu.forEach(({ wert }, k) => {
      Animated.timing(wert, {
        toValue: 1,
        duration: FLUG_MS,
        delay: k * FLUG_ABSTAND_MS,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }).start();
    });
    plan.forEach((_, k) => {
      setTimeout(() => setAngekommen((n) => Math.max(n, k + 1)), k * FLUG_ABSTAND_MS + FLUG_MS);
    });
    zeit.current = setTimeout(
      () => senden({ typ: 'zeitAbgelaufen', spieler: wer }),
      (plan.length - 1) * FLUG_ABSTAND_MS + FLUG_MS + LOESUNG_STEHT_MS,
    );
  };

  /** Der Weg eines Steins in sein Feld, relativ zum Zug-Bereich. */
  const weg = (k: number) => {
    const l = lage.current;
    const stein = l.steine[plan[k] ?? -1];
    const feld = l.felder[k];
    if (!l.reihe || !l.steineBox || !stein || !feld) return null;
    const von = {
      x: l.steineBox.x + stein.x + stein.width / 2,
      y: l.steineBox.y + stein.y + stein.height / 2,
    };
    const nach = {
      x: l.reihe.x + feld.x + feld.width / 2,
      y: l.reihe.y + feld.y + feld.height / 2,
    };
    return {
      stein,
      von,
      dx: nach.x - von.x,
      dy: nach.y - von.y,
      faktor: feld.height / stein.height,
    };
  };

  if (!gestartet) {
    return (
      <Bereit
        spieler={s}
        titel={
          nummer === 0
            ? t('buchstabensalat.bereit', { name: s.name })
            : t('buchstabensalat.naechstesWort')
        }
        oben={t('buchstabensalat.wortNummer', {
          nummer: nummer + 1,
          anzahl: anzahlAufgaben(z),
          laenge: steine.length,
        })}
        text={nummer === 0 ? t('buchstabensalat.bereitText') : undefined}
        fett={
          nummer === 0
            ? t('zeitrennen.chips', {
                plaetze: staffelSatz(t, ZEITRENNEN.sieger, z.teilnehmer.length),
              })
            : undefined
        }
        knopf={t('buchstabensalat.los', { name: s.name })}
        onLos={() => {
          beginn.current = jetzt();
          pauseSeit.current = null;
          setGestartet(true);
        }}
        deaktiviert={pausiert}
        testID="bs-bereit"
        knopfTestID="bs-start"
      />
    );
  }

  /** Ein gelegter Buchstabe geht durch erneutes Antippen wieder weg (Wunsch des Nutzers). */
  const wegnehmen = (index: number) => {
    if (ergebnis || aufloesen || pausiert || !gelegt.includes(index)) return;
    haptik('tipp');
    setGelegt((alt) => alt.filter((i) => i !== index));
  };

  const tippen = (index: number) => {
    if (gelegt.includes(index)) {
      wegnehmen(index);
      return;
    }
    if (ergebnis || aufloesen || pausiert) return;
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

  const rahmen =
    ergebnis === 'richtig'
      ? plusFlaeche
      : ergebnis === 'falsch'
        ? minusFlaeche
        : kraeftigerRand[modus];

  return (
    <View style={styles.zug} testID={`bs-zug-${wer}`}>
      <BandBlock>
        <View style={styles.dran}>
          <Avatar wahl={s.avatar} groesse={44} stimmung="dran" />
          <Schrift art="ueberschrift" style={styles.flex} numberOfLines={2}>
            {t('buchstabensalat.frage')}
          </Schrift>
          <Timer
            dauerMs={BUCHSTABENSALAT.zeitMs}
            festeZeit
            laeuft={!pausiert && ergebnis !== 'richtig' && !aufloesen}
            onAbgelaufen={loesungZeigen}
            groesse={52}
            gefuellt
            testID="bs-timer"
          />
        </View>
      </BandBlock>

      {/* Das gelegte Wort: ein Feld pro Buchstabe. */}
      <View
        style={styles.reihe}
        accessible
        accessibilityLabel={t('buchstabensalat.gelegt', {
          wort: gelegt.map((i) => steine[i]).join('') || '–',
        })}
        accessibilityLiveRegion="polite"
        onLayout={(e: LayoutChangeEvent) => {
          lage.current.reihe = e.nativeEvent.layout;
        }}
        testID="bs-wort"
      >
        {steine.map((_, i) => (
          <Taste
            key={i}
            accessible={false}
            disabled={gelegt[i] === undefined}
            onPress={() => {
              const stein = gelegt[i];
              if (stein !== undefined) wegnehmen(stein);
            }}
            onLayout={(e: LayoutChangeEvent) => {
              lage.current.felder[i] = e.nativeEvent.layout;
            }}
            testID={`bs-feld-${i}`}
            style={[
              styles.feld,
              {
                borderColor: aufloesen ? farben.falsch : rahmen,
                backgroundColor: farben.flaeche,
              },
            ]}
          >
            <Schrift art="ueberschrift" mittig style={[styles.buchstabe, zeileFuer(22)]}>
              {aufloesen
                ? i < angekommen
                  ? (aufgabe.wort[i] ?? '')
                  : ''
                : gelegt[i] !== undefined
                  ? steine[gelegt[i]!]
                  : ''}
            </Schrift>
          </Taste>
        ))}
      </View>
      <Schrift
        art="textFett"
        mittig
        farbe={ergebnis === 'richtig' ? farben.richtig : farben.falsch}
        testID="bs-rueckmeldung"
      >
        {aufloesen
          ? t('buchstabensalat.loesungWar', { wort: aufgabe.wort })
          : ergebnis === 'richtig'
            ? t('buchstabensalat.richtig')
            : ergebnis === 'falsch'
              ? t('buchstabensalat.keinWort')
              : ' '}
      </Schrift>

      {/* Die Steine zum Antippen. */}
      <View
        style={styles.steine}
        onLayout={(e: LayoutChangeEvent) => {
          lage.current.steineBox = e.nativeEvent.layout;
        }}
      >
        {steine.map((b, i) => {
          const benutzt = gelegt.includes(i) || (aufloesen && plan.includes(i));
          return (
            <Taste
              key={i}
              accessibilityRole="button"
              accessibilityLabel={b}
              accessibilityState={{ selected: benutzt }}
              onPress={() => tippen(i)}
              onLayout={(e: LayoutChangeEvent) => {
                lage.current.steine[i] = e.nativeEvent.layout;
              }}
              style={[
                styles.stein,
                { backgroundColor: farben.flaeche, borderColor: farben.linien },
                benutzt && styles.benutzt,
              ]}
              testID={`bs-stein-${i}`}
            >
              <Schrift art="titel" mittig style={[styles.buchstabe, zeileFuer(34)]}>
                {b}
              </Schrift>
            </Taste>
          );
        })}
      </View>
      {/* Die fliegenden Buchstaben der Lösung, über allem. */}
      {aufloesen
        ? flieger.map(({ weg: w, wert }, k) => {
            if (!w || k < angekommen) return null;
            return (
              <Animated.View
                key={k}
                pointerEvents="none"
                style={[
                  styles.stein,
                  styles.flieger,
                  {
                    left: w.von.x - w.stein.width / 2,
                    top: w.von.y - w.stein.height / 2,
                    backgroundColor: farben.flaeche,
                    borderColor: farben.falsch,
                    opacity: wert.interpolate({ inputRange: [0, 0.01, 1], outputRange: [0, 1, 1] }),
                    transform: [
                      {
                        translateX: wert.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, w.dx],
                        }),
                      },
                      {
                        translateY: wert.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, w.dy],
                        }),
                      },
                      {
                        scale: wert.interpolate({
                          inputRange: [0, 0.5, 1],
                          outputRange: [1, 1.15, w.faktor],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Schrift art="titel" mittig style={[styles.buchstabe, zeileFuer(34)]}>
                  {aufgabe.wort[k]}
                </Schrift>
              </Animated.View>
            );
          })
        : null}
      <Schrift art="klein" mittig testID="bs-hinweis">
        {t('buchstabensalat.wegnehmen')}
      </Schrift>
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const e = z.ergebnis;
  if (!e) return null;
  // Nach Platz: Wer alles geschafft hat, steht vorn (`werteZeitrennen`); ohne Platz ganz unten.
  const rang = (id: SpielerId) => e.platz[id] ?? Number.POSITIVE_INFINITY;
  const reihe = [...z.teilnehmer].sort((a, b) => rang(a) - rang(b));
  const sekunden = (ms: number) => (ms / 1000).toFixed(1).replace('.', ',');
  const geschafft = (id: SpielerId) =>
    (z.antworten[id] ?? []).filter((a) => !nichtGeschafft(a)).length;
  return (
    <Block testID="aufloesung">
      <ErgebnisKopf
        wert={
          e.erste.length > 0
            ? t('buchstabensalat.vorn', {
                namen: e.erste.map((id) => spielerMitId(spieler, id).name).join(', '),
              })
            : t('buchstabensalat.keiner')
        }
        klein
      />
      <GleichstandHinweis vorn={e.erste} spieler={spieler} />
      <Zeilen>
        {reihe.map((id) => {
          const p = spielerMitId(spieler, id);
          const gesamt = e.zeiten[id];
          const ergebnis =
            gesamt === null || gesamt === undefined
              ? t('buchstabensalat.nichtsGeschafft')
              : t('buchstabensalat.gesamtZeit', {
                  sekunden: sekunden(gesamt),
                  geschafft: geschafft(id),
                  anzahl: anzahlAufgaben(z),
                });
          // „Platz N“ nur, wenn der Platz Chips bringt. Platz, Anzahl und Zeit stehen im selben
          // Teil: Die Zeile zeigt nur den ersten Teil vor „ · “, sonst stünde dort nur „Platz 1“.
          // In zwei Spalten (ab 8 Spielern) ist dafür kein Platz: Dort bleibt es bei „Platz 1“.
          const platz = zeigePlatz(e.platz[id], geschafft(id), z.teilnehmer.length)
            ? e.platz[id]
            : undefined;
          const teile: string[] = [
            platz === undefined ? ergebnis : t('zeitrennen.platzMit', { platz, ergebnis }),
          ];
          const zuWette = wettText(t, spieler, z.wetten[id], e.erste);
          if (zuWette) teile.push(zuWette);
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={teile.join(' · ')}
              zusatzSchmal={platz === undefined ? undefined : t('zeitrennen.platz', { platz })}
              hinten={<ChipDelta betrag={e.chips[id] ?? 0} spieler={id} />}
              hervorgehoben={e.erste.includes(id)}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}

const styles = StyleSheet.create({
  zug: { flex: 1, gap: abstand.m, position: 'relative' },
  dran: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
  reihe: { flexDirection: 'row', justifyContent: 'center', gap: abstand.xs },
  feld: {
    flex: 1,
    maxWidth: 52,
    aspectRatio: 0.85,
    borderWidth: 2.5,
    borderBottomWidth: 2.5 + kante.kachel,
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
    borderBottomWidth: 2 + kante.kachel,
    borderRadius: radius.kachel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benutzt: { opacity: 0.25 },
  flieger: { position: 'absolute' },
  // Volle Breite, damit schmale Buchstaben wie „I“ nie abgeschnitten werden.
  buchstabe: { alignSelf: 'stretch' },
});
