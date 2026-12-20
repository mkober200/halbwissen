import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { MERK_DIR_DAS } from '@/engine/scoring';
import type { SpielerId } from '@/engine/typen';
import {
  ChipDelta,
  type RundenProps,
  Spannung,
  spielerMitId,
  useKurzerBildschirm,
  WeiterKnopf,
} from '@/partie/ui/gemeinsam';
import { RUECKMELDUNG_MS } from '@/partie/ui/Rueckmeldung';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Avatar } from '@/ui/Avatar';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, kante, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';
import { useHaptik } from '@/ui/zugang';
import {
  type Aufgabe,
  merkDirDas,
  type MerkDirDasAktion,
  type MerkDirDasZustand,
  SYMBOLE,
  waehlbar,
} from '../logic';
import { MERK_SYMBOLE } from './symbolset';

type Props = RundenProps<MerkDirDasZustand, MerkDirDasAktion>;

const NACH_ID = new Map(SYMBOLE.map((s) => [s.id, s]));

const jetzt = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

/**
 * Merk dir das (SPEC 6.21, DECISIONS.md): Reihum hat jeder einen eigenen Durchgang. Erst das
 * Handy weitergeben und starten, dann 8 s ansehen, dann auf Zeit das Neue bzw. Fehlende tippen.
 */
export function MerkDirDasRunde(props: Props) {
  const { zustand: z } = props;
  const am = merkDirDas.schritt(z).offen[0];
  if (z.schritt === 'spielen' && am) {
    return <Zug key={`md-${z.aktuell}-${am}`} {...props} wer={am} />;
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="md-aufloesung">
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

type Phase = 'bereit' | 'ansehen' | 'antworten';

function Zug({ zustand: z, spieler, pausiert, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const haptik = useHaptik();
  const [phase, setPhase] = useState<Phase>('bereit');
  const [getippt, setGetippt] = useState<string | null>(null);
  const aufgabe = z.durchgaenge[z.aktuell]?.aufgaben[wer];
  // Stoppuhr ab dem geänderten Bild; Pausen zählen nicht mit.
  const beginn = useRef(0);
  const pauseSeit = useRef<number | null>(null);
  useEffect(() => {
    if (phase !== 'antworten') return;
    if (pausiert) pauseSeit.current = jetzt();
    else if (pauseSeit.current !== null) {
      beginn.current += jetzt() - pauseSeit.current;
      pauseSeit.current = null;
    }
  }, [pausiert, phase]);

  // Nach dem Tipp kurz grün bzw. rot, dann abgeben.
  const abgabe = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (abgabe.current) clearTimeout(abgabe.current);
    },
    [],
  );

  const s = spielerMitId(spieler, wer);
  if (!aufgabe) return null;

  const tippen = (id: string) => {
    if (getippt !== null || pausiert) return;
    const zeitMs = Math.max(0, Math.round(jetzt() - beginn.current));
    setGetippt(id);
    haptik(id === aufgabe.loesung ? 'erfolg' : 'fehler');
    abgabe.current = setTimeout(
      () => senden({ typ: 'antwort', spieler: wer, wahl: id, zeitMs }),
      RUECKMELDUNG_MS,
    );
  };

  function zurAntwort() {
    beginn.current = jetzt();
    pauseSeit.current = null;
    setPhase('antworten');
  }

  if (phase === 'bereit') {
    return (
      <View style={styles.block} testID="md-bereit">
        <View style={styles.dran}>
          <Avatar wahl={s.avatar} groesse={56} stimmung="dran" />
          <Schrift art="titel" style={styles.flex}>
            {t('merkDirDas.bereit', { name: s.name })}
          </Schrift>
        </View>
        <Schrift>
          {aufgabe.variante === 'neu' ? t('merkDirDas.bereitNeu') : t('merkDirDas.bereitFehlt')}
        </Schrift>
        <Knopf
          titel={t('merkDirDas.los', { name: s.name })}
          onPress={() => setPhase('ansehen')}
          deaktiviert={pausiert}
          testID="md-start"
        />
      </View>
    );
  }

  if (phase === 'ansehen') {
    return (
      <View style={styles.zug} testID="md-ansehen">
        <Kopf
          titel={t('merkDirDas.merken')}
          dauerMs={MERK_DIR_DAS.ansehenMs}
          laeuft={!pausiert}
          onAbgelaufen={zurAntwort}
        />
        <Raster ids={aufgabe.vorher} />
      </View>
    );
  }

  const richtig = getippt !== null ? aufgabe.loesung : null;
  return (
    <View style={styles.zug} testID="md-antworten">
      <Kopf
        key="antworten"
        titel={aufgabe.variante === 'neu' ? t('merkDirDas.frageNeu') : t('merkDirDas.frageFehlt')}
        dauerMs={MERK_DIR_DAS.antwortMs}
        laeuft={!pausiert && getippt === null}
        onAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: wer })}
      />
      {getippt !== null ? (
        <Schrift
          art="textFett"
          farbe={getippt === aufgabe.loesung ? farben.richtig : farben.falsch}
          testID="md-rueckmeldung"
          accessibilityLiveRegion="assertive"
        >
          {getippt === aufgabe.loesung ? t('merkDirDas.richtig') : t('merkDirDas.falsch')}
        </Schrift>
      ) : null}
      {aufgabe.variante === 'neu' ? (
        <Raster ids={aufgabe.nachher} onTippen={tippen} getippt={getippt} richtig={richtig} />
      ) : (
        <>
          <Raster ids={aufgabe.nachher} klein />
          <Schrift art="textFett">{t('merkDirDas.waehle')}</Schrift>
          <Optionen aufgabe={aufgabe} onTippen={tippen} getippt={getippt} richtig={richtig} />
        </>
      )}
    </View>
  );
}

function Kopf({
  titel,
  dauerMs,
  laeuft,
  onAbgelaufen,
}: {
  titel: string;
  dauerMs: number;
  laeuft: boolean;
  onAbgelaufen: () => void;
}) {
  return (
    <View style={styles.dran}>
      <Schrift art="ueberschrift" style={styles.flex} accessibilityLiveRegion="polite">
        {titel}
      </Schrift>
      <Timer
        dauerMs={dauerMs}
        laeuft={laeuft}
        onAbgelaufen={onAbgelaufen}
        groesse={48}
        testID="md-timer"
      />
    </View>
  );
}

/** Die Symbole im Raster 4 × 3. Mit `onTippen` sind sie Knöpfe. */
function Raster({
  ids,
  onTippen,
  getippt = null,
  richtig = null,
  klein = false,
}: {
  ids: readonly string[];
  onTippen?: (id: string) => void;
  getippt?: string | null;
  richtig?: string | null;
  klein?: boolean;
}) {
  const kurz = useKurzerBildschirm();
  const groesse = klein || kurz ? 34 : 44;
  return (
    <View style={styles.raster}>
      {ids.map((id) => (
        <View key={id} style={styles.zelle}>
          <SymbolKachel
            id={id}
            groesse={groesse}
            onTippen={onTippen}
            zustand={id === richtig ? 'richtig' : id === getippt ? 'falsch' : null}
            klein={klein}
          />
        </View>
      ))}
    </View>
  );
}

function SymbolKachel({
  id,
  groesse,
  onTippen,
  zustand,
  klein = false,
}: {
  id: string;
  groesse: number;
  onTippen?: (id: string) => void;
  zustand: 'richtig' | 'falsch' | null;
  klein?: boolean;
}) {
  const { farben } = useTheme();
  const eintrag = NACH_ID.get(id);
  const Symbol = eintrag ? MERK_SYMBOLE[eintrag.symbol] : undefined;
  const rand =
    zustand === 'richtig' ? farben.richtig : zustand === 'falsch' ? farben.falsch : farben.linien;
  const inhalt = (
    <View
      style={[
        styles.kachel,
        klein && styles.kachelKlein,
        { backgroundColor: farben.flaeche, borderColor: rand },
        zustand && styles.kachelMarkiert,
      ]}
    >
      {Symbol ? <Symbol size={groesse} color={farben.text} weight={SYMBOL_GEWICHT} /> : null}
    </View>
  );
  if (!onTippen) {
    return (
      <View accessible accessibilityLabel={eintrag?.name}>
        {inhalt}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={eintrag?.name}
      onPress={() => onTippen(id)}
      testID={`md-symbol-${id}`}
    >
      {inhalt}
    </Pressable>
  );
}

/** Variante „Fehlt“: 4 Möglichkeiten, groß zum Tippen. */
function Optionen({
  aufgabe,
  onTippen,
  getippt,
  richtig,
}: {
  aufgabe: Aufgabe;
  onTippen: (id: string) => void;
  getippt: string | null;
  richtig: string | null;
}) {
  return (
    <View style={styles.optionen}>
      {waehlbar(aufgabe).map((id) => (
        <View key={id} style={styles.option}>
          <SymbolKachel
            id={id}
            groesse={44}
            onTippen={onTippen}
            zustand={id === richtig ? 'richtig' : id === getippt ? 'falsch' : null}
          />
        </View>
      ))}
    </View>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const d = z.durchgaenge[z.durchgaenge.length - 1];
  if (!d) return null;
  const chips = z.chips ?? {};
  const zeit = (id: SpielerId) => {
    const a = d.antworten[id];
    return a?.richtig ? a.zeitMs : Number.POSITIVE_INFINITY;
  };
  const reihe = [...z.teilnehmer].sort((a, b) => zeit(a) - zeit(b));
  const sieger = d.sieger?.[0];
  return (
    <View style={styles.block} testID="aufloesung">
      <Schrift art="ueberschrift" accessibilityRole="header">
        {sieger
          ? t('merkDirDas.schnellster', { name: spielerMitId(spieler, sieger).name })
          : t('merkDirDas.keiner')}
      </Schrift>
      {reihe.map((id) => {
        const p = spielerMitId(spieler, id);
        const a = d.antworten[id];
        const zusatz = !a
          ? t('merkDirDas.keineEingabe')
          : a.richtig
            ? t('merkDirDas.richtigZeit', {
                sekunden: (a.zeitMs / 1000).toFixed(2).replace('.', ','),
              })
            : t('merkDirDas.falschGetippt');
        return (
          <SpielerZeile
            key={id}
            name={p.name}
            avatar={p.avatar}
            zusatz={zusatz}
            hinten={<ChipDelta betrag={chips[id] ?? 0} spieler={id} />}
            hervorgehoben={id === sieger}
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
  raster: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -abstand.xs },
  zelle: { width: '25%', padding: abstand.xs },
  kachel: {
    aspectRatio: 1,
    minHeight: TIPPFLAECHE_MIN,
    borderWidth: 2,
    // Wie eine Karte im neuen Design: dickere Unterkante (DECISIONS.md „Neues Design“).
    borderBottomWidth: kante.kachel,
    borderRadius: radius.kachel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kachelKlein: { aspectRatio: 1.25 },
  kachelMarkiert: { borderWidth: 4, borderBottomWidth: kante.kachel + 2 },
  optionen: { flexDirection: 'row', marginHorizontal: -abstand.xs },
  option: { flex: 1, padding: abstand.xs },
});
