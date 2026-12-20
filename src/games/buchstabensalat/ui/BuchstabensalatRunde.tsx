import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { BUCHSTABENSALAT } from '@/engine/scoring';
import type { SpielerId } from '@/engine/typen';
import {
  ChipDelta,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { RUECKMELDUNG_MS } from '@/partie/ui/Rueckmeldung';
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
  buchstabensalat,
  type BuchstabensalatAktion,
  type BuchstabensalatZustand,
  istLoesung,
} from '../logic';

type Props = RundenProps<BuchstabensalatZustand, BuchstabensalatAktion>;

/** So lange bleibt ein falsches Wort stehen, dann sind die Steine wieder frei. */
const FALSCH_MS = 900;

const jetzt = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

/**
 * Buchstabensalat (SPEC 6.22, DECISIONS.md): Reihum hat jeder ein eigenes Wort. Erst das Handy
 * weitergeben und starten, dann die Steine in der richtigen Reihenfolge antippen.
 */
export function BuchstabensalatRunde(props: Props) {
  const { zustand: z } = props;
  const am = buchstabensalat.schritt(z).offen[0];
  if (z.schritt === 'spielen' && am) {
    return <Zug key={`bs-${z.aktuell}-${am}`} {...props} wer={am} />;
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

function Zug({ zustand: z, spieler, pausiert, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const haptik = useHaptik();
  const [gestartet, setGestartet] = useState(false);
  // Indizes der angetippten Steine, in Reihenfolge.
  const [gelegt, setGelegt] = useState<number[]>([]);
  const [ergebnis, setErgebnis] = useState<'richtig' | 'falsch' | null>(null);
  const durchgang = z.durchgaenge[z.aktuell];
  const aufgabe = durchgang?.aufgaben[wer];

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

  if (!aufgabe || !durchgang) return null;
  const s = spielerMitId(spieler, wer);
  const steine = aufgabe.steine;

  if (!gestartet) {
    return (
      <View style={styles.block} testID="bs-bereit">
        <View style={styles.dran}>
          <Avatar wahl={s.avatar} groesse={56} stimmung="dran" />
          <Schrift art="titel" style={styles.flex}>
            {t('buchstabensalat.bereit', { name: s.name })}
          </Schrift>
        </View>
        <Schrift art="etikett" gedaempft>
          {t('buchstabensalat.durchgang', {
            nummer: z.aktuell + 1,
            anzahl: z.durchgaenge.length,
            laenge: durchgang.laenge,
          })}
        </Schrift>
        <Schrift>{t('buchstabensalat.bereitText')}</Schrift>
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
  const chips = z.chips ?? {};
  const reihe = [...z.teilnehmer].sort((a, b) => (chips[b] ?? 0) - (chips[a] ?? 0));
  const sieger = reihe.filter((id) => (chips[id] ?? 0) > 0);
  const sekunden = (ms: number) => (ms / 1000).toFixed(1).replace('.', ',');
  return (
    <View style={styles.block} testID="aufloesung">
      <Schrift art="ueberschrift" accessibilityRole="header">
        {sieger.length > 0
          ? t('buchstabensalat.schnellste', {
              namen: sieger.map((id) => spielerMitId(spieler, id).name).join(', '),
            })
          : t('buchstabensalat.keiner')}
      </Schrift>
      {reihe.map((id) => {
        const p = spielerMitId(spieler, id);
        const teile = z.durchgaenge.map((d) => {
          const a = d.antworten[id];
          const gesucht = d.aufgaben[id]?.wort ?? '';
          return a
            ? t('buchstabensalat.geschafft', { wort: a.eingabe, sekunden: sekunden(a.zeitMs) })
            : t('buchstabensalat.nichtGeschafft', { wort: gesucht });
        });
        return (
          <SpielerZeile
            key={id}
            name={p.name}
            avatar={p.avatar}
            zusatz={teile.join(' · ')}
            hinten={<ChipDelta betrag={chips[id] ?? 0} spieler={id} />}
            hervorgehoben={(chips[id] ?? 0) > 0}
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
