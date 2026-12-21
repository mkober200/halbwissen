import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import { HALBE_HALBE } from '@/engine/scoring';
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
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { useFenster } from '@/ui/fenster';
import { useBandFarbe } from '@/ui/Kopfband';
import { Knopf } from '@/ui/Knopf';
import { KartenRueckseite } from '@/ui/SaeulenKarte';
import { Schrift } from '@/ui/Schrift';
import { SpielChip } from '@/ui/SpielChip';
import { Taste } from '@/ui/Taste';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, kraeftigerRand, radius } from '@/ui/tokens';
import { useBewegungReduziert } from '@/ui/zugang';
import { formatiereZahl } from '@/ui/zahlen';
import {
  ansicht,
  halbeHalbe,
  type HalbeHalbeAktion,
  type HalbeHalbeZustand,
  topf,
  type Wahl,
} from '../logic';
import { AUFDECKEN_ABSTAND_MS, WahlKarteUmdrehen, WahlKarteVorne } from './WahlKarte';

type Props = RundenProps<HalbeHalbeZustand, HalbeHalbeAktion>;

/**
 * Halbe-halbe (DECISIONS.md „Halbe-halbe: Teilen oder Nehmen“): Gruppen sehen, laut
 * verhandeln, verdeckt Teilen oder Nehmen wählen, Karten Gruppe für Gruppe umdrehen.
 */
export function HalbeHalbeRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const lobby = useLobbyZug();
  const schritt = halbeHalbe.schritt(z);
  if (z.schritt === 'verhandeln') return <Verhandeln key={schritt.name} {...props} />;
  if (z.schritt === 'waehlen') {
    if (lobby) {
      return lobby.ich && schritt.offen.includes(lobby.ich) ? (
        <Waehlen key={schritt.name} {...props} wer={lobby.ich} />
      ) : (
        <Verhandeln key={schritt.name} {...props} warten />
      );
    }
    const am = schritt.offen[0];
    if (!am) return null;
    return (
      <Reihum
        key={schritt.name}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Waehlen {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key={schritt.name}>
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Alle Gruppen mit Topf, die eigene hervorgehoben; auch für die Lobby-Ansicht der Wartenden. */
export function GruppenListe({
  offen,
  spieler,
  ich,
}: {
  offen: ReturnType<typeof ansicht>;
  spieler: Props['spieler'];
  ich: SpielerId | null;
}) {
  return (
    <View style={styles.gruppen} testID="hh-gruppen">
      {offen.gruppen.map((g) => (
        <Gruppe
          key={g.spieler.join('-')}
          spieler={spieler}
          ids={g.spieler}
          betrag={g.topf}
          hervor={ich !== null && g.spieler.includes(ich)}
        />
      ))}
    </View>
  );
}

/** Eine Gruppe als Karte: Namen und Topf. */
function Gruppe({
  spieler,
  ids,
  betrag,
  hervor = false,
}: {
  spieler: Props['spieler'];
  ids: readonly SpielerId[];
  betrag: number;
  hervor?: boolean;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const band = useBandFarbe();
  return (
    <View
      style={[
        styles.gruppe,
        { borderColor: hervor ? band.basis : farben.linien, backgroundColor: farben.flaeche },
        hervor && styles.gruppeHervor,
      ]}
    >
      <Schrift art="textFett" style={styles.flex} numberOfLines={2}>
        {ids.map((id) => spielerMitId(spieler, id).name).join(' · ')}
      </Schrift>
      <View style={styles.topf}>
        <SpielChip groesse={20} />
        <Schrift art="textFett">{t('halbeHalbe.topf', { betrag: formatiereZahl(betrag) })}</Schrift>
      </View>
    </View>
  );
}

/** Gruppen und Töpfe; die Runde verhandelt laut. In der Lobby auch die Ansicht beim Warten. */
function Verhandeln(props: Props & { warten?: boolean }) {
  const { zustand: z, spieler, pausiert, senden, warten = false } = props;
  const { t } = useTranslation();
  const lobby = useLobbyZug();
  const offen = ansicht(z);
  const schritt = halbeHalbe.schritt(z);
  const ich = lobby?.ich ?? null;
  return (
    <View style={styles.block}>
      <BandBlock luft>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="etikett">
              {t('halbeHalbe.oben', { nummer: offen.runde, anzahl: offen.anzahl })}
            </Schrift>
            <Schrift art="ueberschrift">
              {t(warten ? 'halbeHalbe.warten' : 'halbeHalbe.verhandelt')}
            </Schrift>
          </View>
          {schritt.timerMs !== null ? (
            <Timer
              key={schritt.name}
              dauerMs={schritt.timerMs}
              laeuft={!pausiert}
              onAbgelaufen={
                lobby ? undefined : () => senden({ typ: 'zeitAbgelaufen', spieler: '' })
              }
              groesse={56}
              gefuellt
              testID="hh-timer"
            />
          ) : null}
        </View>
      </BandBlock>
      <Schrift art="klein" gedaempft mittig>
        {t('halbeHalbe.regel')}
      </Schrift>
      <GruppenListe offen={offen} spieler={spieler} ich={ich} />
      {!warten && (!lobby || lobby.istHost) ? (
        <Knopf
          titel={t('halbeHalbe.fertigVerhandelt')}
          deaktiviert={pausiert}
          onPress={() => senden({ typ: 'verhandelt' })}
          testID="hh-verhandelt"
        />
      ) : null}
    </View>
  );
}

/** Zwei Karten zur Wahl; die gewählte hebt sich ab, dann verdeckt ablegen. */
function Waehlen(props: Props & { wer: SpielerId }) {
  const { zustand: z, spieler, pausiert, senden, wer } = props;
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const fenster = useFenster();
  const offen = ansicht(z);
  const gruppe = offen.gruppen.find((g) => g.spieler.includes(wer));
  const ganzerTopf = gruppe ? topf(gruppe.spieler) : HALBE_HALBE.proKopf * 2;
  const [wahl, setWahl] = useState<Wahl | null>(null);
  const andere = (gruppe?.spieler ?? [])
    .filter((id) => id !== wer)
    .map((id) => spielerMitId(spieler, id).name)
    .join(' und ');
  const breite = Math.min(150, Math.round((fenster.width - abstand.m * 3 - abstand.l * 2) / 2));
  const texte: Record<Wahl, string> = {
    teilen: t('halbeHalbe.teilenText', { betrag: formatiereZahl(HALBE_HALBE.proKopf) }),
    nehmen: t('halbeHalbe.nehmenText', { betrag: formatiereZahl(ganzerTopf) }),
  };
  return (
    <View style={styles.block}>
      <Schrift art="etikett" gedaempft mittig>
        {t('halbeHalbe.mit', { namen: andere })}
      </Schrift>
      <Schrift art="ueberschrift" mittig>
        {t('halbeHalbe.frage')}
      </Schrift>
      <View style={styles.karten}>
        {(['teilen', 'nehmen'] as const).map((w) => {
          const gewaehlt = wahl === w;
          return (
            <Taste
              key={w}
              accessibilityRole="button"
              accessibilityLabel={`${t(`halbeHalbe.${w}`)}. ${texte[w]}`}
              accessibilityState={{ selected: gewaehlt, disabled: pausiert }}
              disabled={pausiert}
              onPress={() => setWahl(w)}
              testID={`hh-${w}`}
              style={[
                styles.wahl,
                {
                  borderColor: gewaehlt ? kraeftigerRand[modus] : 'transparent',
                  backgroundColor: gewaehlt ? farben.flaeche : 'transparent',
                  opacity: wahl !== null && !gewaehlt ? 0.55 : 1,
                },
              ]}
            >
              <WahlKarteVorne wahl={w} breite={breite} />
              <Schrift art="klein" mittig style={{ width: breite }}>
                {texte[w]}
              </Schrift>
            </Taste>
          );
        })}
      </View>
      <Schrift art="klein" gedaempft mittig>
        {t('halbeHalbe.regel')}
      </Schrift>
      <Knopf
        titel={t(wahl === null ? 'halbeHalbe.waehleKarte' : 'halbeHalbe.ablegen')}
        deaktiviert={pausiert || wahl === null}
        onPress={() => {
          if (wahl !== null) senden({ typ: 'waehlen', spieler: wer, wahl });
        }}
        testID="hh-ablegen"
      />
    </View>
  );
}

/**
 * Auflösung: Gruppe für Gruppe werden die Karten nacheinander umgedreht; erst wenn alle Karten
 * einer Gruppe offen liegen, stehen Ergebnis und Chips da.
 */
function Aufloesung(props: Props) {
  const { zustand: z, spieler, senden } = props;
  const { t } = useTranslation();
  const reduziert = useBewegungReduziert();
  const offen = ansicht(z);
  const chips = offen.verlauf[offen.verlauf.length - 1] ?? {};
  const einig = offen.gruppen.filter((g) => g.ausgang === 'geteilt').length;
  const gesamt = offen.gruppen.reduce((n, g) => n + g.spieler.length, 0);
  // Wie viele Karten schon offen liegen (alle, wenn Bewegung reduziert ist).
  const [offenZahl, setOffenZahl] = useState(reduziert ? gesamt : 0);
  useEffect(() => {
    if (offenZahl >= gesamt) return;
    const zeit = setTimeout(
      () => setOffenZahl((n) => n + 1),
      offenZahl === 0 ? 0 : AUFDECKEN_ABSTAND_MS,
    );
    return () => clearTimeout(zeit);
  }, [gesamt, offenZahl]);
  // Erste Karte jeder Gruppe in der Reihenfolge des Aufdeckens.
  const starts = offen.gruppen.map((_, i) =>
    offen.gruppen.slice(0, i).reduce((n, g) => n + g.spieler.length, 0),
  );
  return (
    <View style={styles.block} testID="aufloesung">
      <ErgebnisKopf
        oben={t('halbeHalbe.oben', { nummer: offen.runde, anzahl: offen.anzahl })}
        // Erst wenn alle Karten offen liegen, sonst nimmt der Kopf das Ergebnis vorweg.
        wert={
          offenZahl >= gesamt
            ? t('halbeHalbe.einig', { count: einig, anzahl: offen.gruppen.length })
            : t('halbeHalbe.umdrehen')
        }
        klein
        testID="hh-ergebnis"
      />
      {offen.gruppen.map((g, gi) => {
        const erste = starts[gi] ?? 0;
        // Fertig, sobald die letzte Karte der Gruppe umgedreht wird.
        const fertig = offenZahl >= erste + g.spieler.length;
        const nehmer = g.nehmer?.[0];
        return (
          <View key={g.spieler.join('-')} style={styles.block}>
            <Schrift art="klein" gedaempft={!fertig} mittig testID={`hh-ausgang-${g.spieler[0]}`}>
              {fertig && g.ausgang
                ? t(`halbeHalbe.ausgang.${g.ausgang}`, {
                    betrag: formatiereZahl(g.ausgang === 'geteilt' ? HALBE_HALBE.proKopf : g.topf),
                    name: nehmer ? spielerMitId(spieler, nehmer).name : '',
                  })
                : t('halbeHalbe.topf', { betrag: formatiereZahl(g.topf) })}
            </Schrift>
            <Zeilen>
              {g.spieler.map((id, i) => {
                const p = spielerMitId(spieler, id);
                const karte = offen.karten[id] ?? 'teilen';
                const sichtbar = offenZahl > erste + i;
                return (
                  <SpielerZeile
                    key={id}
                    name={p.name}
                    avatar={p.avatar}
                    vorne={
                      sichtbar ? (
                        <WahlKarteUmdrehen wahl={karte} breite={30} verzoegerungMs={0} />
                      ) : (
                        <View style={styles.miniPlatz}>
                          <KartenRueckseite breite={30} />
                        </View>
                      )
                    }
                    zusatz={
                      sichtbar
                        ? t(
                            karte === 'nehmen'
                              ? 'halbeHalbe.zeileNehmen'
                              : 'halbeHalbe.zeileTeilen',
                          )
                        : t('halbeHalbe.verdeckt')
                    }
                    hinten={fertig ? <ChipDelta betrag={chips[id] ?? 0} spieler={id} /> : null}
                    hervorgehoben={fertig && (chips[id] ?? 0) > 0}
                  />
                );
              })}
            </Zeilen>
          </View>
        );
      })}
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.s },
  flex: { flex: 1 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  gruppen: { gap: abstand.xs },
  gruppe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    borderWidth: 2,
    borderRadius: radius.kachel - 4,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
  },
  gruppeHervor: { borderWidth: 3 },
  topf: { flexDirection: 'row', alignItems: 'center', gap: abstand.xs },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  karten: { flexDirection: 'row', justifyContent: 'center', gap: abstand.m },
  wahl: {
    alignItems: 'center',
    gap: abstand.xs,
    padding: abstand.s,
    borderWidth: 3,
    borderRadius: radius.kachel,
  },
  miniPlatz: { width: 30 },
});
