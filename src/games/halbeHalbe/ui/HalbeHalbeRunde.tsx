import { Children, type ReactNode, useEffect, useState } from 'react';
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
  Block,
  useSehrEng,
} from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { ZweiSpaltenProvider } from '@/partie/ui/zweiSpalten';
import { useFenster } from '@/ui/fenster';
import { useBandFarbe } from '@/ui/Kopfband';
import { EinsatzRegler } from '@/ui/EinsatzRegler';
import { Knopf } from '@/ui/Knopf';
import { KartenRueckseite } from '@/ui/SaeulenKarte';
import { Schrift } from '@/ui/Schrift';
import { SpielChip } from '@/ui/SpielChip';
import { Taste } from '@/ui/Taste';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, kraeftigerRand, radius } from '@/ui/tokens';
import { useBewegungReduziert, useHaptik } from '@/ui/zugang';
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
  if (z.schritt === 'aufteilen') {
    const wer = lobby ? lobby.ich : (schritt.offen[0] ?? null);
    if (!wer || !schritt.offen.includes(wer))
      return <Verhandeln key={schritt.name} {...props} warten />;
    // Einer stellt ein, die anderen der Gruppe segnen ab (Lars 25.12.2026).
    const gruppe = ansicht(z).gruppen.find((g) => g.spieler.includes(wer));
    if (gruppe?.vorgeschlagen && gruppe.einsteller !== wer)
      return <Absegnen key={schritt.name} {...props} wer={wer} />;
    return <Aufteilen key={schritt.name} {...props} wer={wer} />;
  }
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

/**
 * Die Uhr für den, der gerade dran ist. In der Lobby läuft die Zeit beim Host ab (je Gruppe eine
 * eigene Uhr, Lobby-Test A17); die Uhr hier zeigt sie nur an. Am einen Handy misst sie selbst.
 */
function ZugUhr({
  schrittName,
  timerMs,
  pausiert,
  onAbgelaufen,
}: {
  schrittName: string;
  timerMs: number | null;
  pausiert: boolean;
  onAbgelaufen: () => void;
}) {
  const lobby = useLobbyZug();
  if (lobby) {
    return lobby.frist ? (
      <Timer
        key={lobby.frist.name}
        dauerMs={lobby.frist.dauerMs}
        festeZeit
        laeuft={lobby.frist.endet !== null}
        groesse={56}
        gefuellt
        testID="hh-timer"
      />
    ) : null;
  }
  return timerMs !== null ? (
    <Timer
      key={schrittName}
      dauerMs={timerMs}
      laeuft={!pausiert}
      onAbgelaufen={onAbgelaufen}
      groesse={56}
      gefuellt
      testID="hh-timer"
    />
  ) : null;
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
          anteile={g.festgelegt ? g.anteile : undefined}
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
  anteile,
  hervor = false,
}: {
  spieler: Props['spieler'];
  ids: readonly SpielerId[];
  betrag: number;
  /** Die festgelegte Aufteilung; dann steht hinter jedem Namen sein Teil. */
  anteile?: Readonly<Record<SpielerId, number>>;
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
        {ids
          .map((id) => {
            const name = spielerMitId(spieler, id).name;
            return anteile ? `${name} ${formatiereZahl(anteile[id] ?? 0)}` : name;
          })
          .join(' · ')}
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
  // Passt der Bildschirm sonst nicht, entfällt die Regel: Sie steht auf der Spielkarte.
  const sehrEng = useSehrEng();
  return (
    <Block eng>
      <BandBlock>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="ueberschrift">
              {t(
                !warten
                  ? 'halbeHalbe.verhandelt'
                  : z.schritt === 'aufteilen'
                    ? 'halbeHalbe.aufteilenWarten'
                    : 'halbeHalbe.warten',
              )}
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
      {sehrEng ? null : (
        <Schrift art="klein" gedaempft mittig testID="hh-regel">
          {t('halbeHalbe.regel')}
        </Schrift>
      )}
      <GruppenListe offen={offen} spieler={spieler} ich={ich} />
      {!warten ? (
        <Schrift art="klein" gedaempft mittig>
          {t('halbeHalbe.verhandelnHinweis')}
        </Schrift>
      ) : null}
      {!warten && (!lobby || lobby.istHost) ? (
        <Knopf
          titel={t('halbeHalbe.fertigVerhandelt')}
          deaktiviert={pausiert}
          onPress={() => senden({ typ: 'verhandelt' })}
          testID="hh-verhandelt"
        />
      ) : null}
    </Block>
  );
}

/**
 * Die Gruppe stellt ein, wer wie viel bekommt, wenn alle teilen (DECISIONS.md „Halbe-halbe:
 * Aufteilung aushandeln“): bei einem Paar ein Regler, bei einer Dreiergruppe zwei; der Letzte
 * bekommt den Rest. Zehnerschritte, vorgewählt gleich verteilt.
 */
function Aufteilen(props: Props & { wer: SpielerId }) {
  const { zustand: z, spieler, pausiert, senden, wer } = props;
  const { t } = useTranslation();
  const schritt = halbeHalbe.schritt(z);
  const gruppe = ansicht(z).gruppen.find((g) => g.spieler.includes(wer));
  const ids = gruppe?.spieler ?? [wer];
  const ganz = gruppe?.topf ?? HALBE_HALBE.proKopf * 2;
  const schrittweite = HALBE_HALBE.aufteilenSchritt;
  // Alle außer dem Letzten haben einen Regler; der Letzte bekommt, was übrig ist. Nach „Ändern“
  // stehen die zuletzt eingestellten Werte da.
  const [werte, setWerte] = useState<number[]>(() =>
    ids.slice(0, -1).map((id) => gruppe?.anteile[id] ?? HALBE_HALBE.proKopf),
  );
  const vergeben = werte.reduce((n, w) => n + w, 0);
  const anteile: Record<SpielerId, number> = Object.fromEntries(
    ids.map((id, i) => [id, i < werte.length ? werte[i]! : ganz - vergeben]),
  );
  const name = (id: SpielerId) => spielerMitId(spieler, id).name;
  // Passt der Bildschirm sonst nicht, bleibt von der Erklärung nur der Satz, der nicht auf der
  // Spielkarte steht (DECISIONS.md „Kleinstes Android-Handy: Knöpfe ganz im Bild“).
  const sehrEng = useSehrEng();
  return (
    <Block eng testID="hh-aufteilen">
      <BandBlock>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="etikett">{ids.map(name).join(' · ')}</Schrift>
            <Schrift art="ueberschrift">
              {t('halbeHalbe.einstellenFrage', { name: name(wer) })}
            </Schrift>
          </View>
          <ZugUhr
            schrittName={schritt.name}
            timerMs={schritt.timerMs}
            pausiert={pausiert}
            onAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: wer })}
          />
        </View>
      </BandBlock>
      {gruppe?.geaendertVon ? (
        <Schrift art="textFett" mittig testID="hh-geaendert">
          {t('halbeHalbe.willAnders', { name: name(gruppe.geaendertVon) })}
        </Schrift>
      ) : null}
      <Schrift art="klein" gedaempft mittig testID="hh-einstellen-hinweis">
        {/* Zu zweit gibt es nur einen anderen: „Danach sagt Ben, ob es passt“ (Prüfung 26.12.2026). */}
        {sehrEng
          ? t('halbeHalbe.einstellenHinweisKurz')
          : ids.length === 2
            ? t('halbeHalbe.einstellenHinweisPaar', {
                betrag: formatiereZahl(ganz),
                name: name(ids.find((id) => id !== wer) ?? wer),
              })
            : t('halbeHalbe.einstellenHinweis', { betrag: formatiereZahl(ganz) })}
      </Schrift>
      {werte.map((wert, i) => {
        const id = ids[i]!;
        // Höchstens so viel, wie die Regler davor übrig lassen.
        const max = ganz - werte.slice(0, i).reduce((n, w) => n + w, 0);
        return (
          <View key={id} style={styles.regler}>
            <View style={styles.zeile}>
              <Schrift art="textFett" style={styles.flex}>
                {t('halbeHalbe.bekommt', { name: name(id) })}
              </Schrift>
              <Schrift art="textFett" testID={`hh-anteil-${id}`}>
                {formatiereZahl(wert)}
              </Schrift>
            </View>
            {/* Zu dritt: Der zweite Regler geht nur bis zu dem, was nach dem ersten übrig ist. */}
            {i > 0 ? (
              <Schrift art="klein" gedaempft testID={`hh-rest-${i}`}>
                {t('halbeHalbe.reglerRest', {
                  rest: formatiereZahl(max),
                  namen: ids.slice(0, i).map(name).join(' und '),
                })}
              </Schrift>
            ) : null}
            <EinsatzRegler
              wert={wert}
              max={max}
              schritt={schrittweite}
              beschriftung={t('halbeHalbe.anteilVon', { name: name(id) })}
              testID={`hh-regler-${i}`}
              onAendern={(neu) =>
                setWerte((alt) => {
                  const naechste = [...alt];
                  naechste[i] = neu;
                  // Spätere Regler dürfen zusammen nicht mehr als den Rest haben.
                  let rest = ganz - naechste.slice(0, i + 1).reduce((n, w) => n + w, 0);
                  for (let j = i + 1; j < naechste.length; j += 1) {
                    naechste[j] = Math.min(naechste[j]!, rest);
                    rest -= naechste[j]!;
                  }
                  return naechste;
                })
              }
            />
          </View>
        );
      })}
      <View style={styles.zeile}>
        <Schrift art="textFett" style={styles.flex}>
          {t('halbeHalbe.bekommtRest', { name: name(ids[ids.length - 1]!) })}
        </Schrift>
        <Schrift art="textFett" testID={`hh-anteil-${ids[ids.length - 1]}`}>
          {formatiereZahl(anteile[ids[ids.length - 1]!] ?? 0)}
        </Schrift>
      </View>
      <Knopf
        titel={t(ids.length > 1 ? 'halbeHalbe.vorschlagen' : 'halbeHalbe.festlegen')}
        deaktiviert={pausiert}
        onPress={() => senden({ typ: 'aufteilen', spieler: wer, anteile })}
        testID="hh-festlegen"
      />
    </Block>
  );
}

/**
 * Die anderen der Gruppe sehen, was der Einsteller eingestellt hat, und tippen „Passt“ oder
 * „Ändern“ (Lars 25.12.2026). Erst wenn alle zustimmen, steht die Aufteilung.
 */
function Absegnen(props: Props & { wer: SpielerId }) {
  const { zustand: z, spieler, pausiert, senden, wer } = props;
  const { t } = useTranslation();
  const schritt = halbeHalbe.schritt(z);
  const gruppe = ansicht(z).gruppen.find((g) => g.spieler.includes(wer));
  if (!gruppe) return null;
  const name = (id: SpielerId) => spielerMitId(spieler, id).name;
  return (
    <Block eng testID="hh-absegnen">
      <BandBlock>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="etikett">{gruppe.spieler.map(name).join(' · ')}</Schrift>
            <Schrift art="ueberschrift">
              {t('halbeHalbe.absegnenFrage', { name: name(wer) })}
            </Schrift>
          </View>
          <ZugUhr
            schrittName={schritt.name}
            timerMs={schritt.timerMs}
            pausiert={pausiert}
            onAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: wer })}
          />
        </View>
      </BandBlock>
      <Schrift art="klein" gedaempft mittig>
        {t('halbeHalbe.absegnenHinweis', { name: name(gruppe.einsteller) })}
      </Schrift>
      {gruppe.spieler.map((id) => (
        <View key={id} style={styles.zeile}>
          <Schrift art="textFett" style={styles.flex}>
            {t('halbeHalbe.bekommt', { name: name(id) })}
          </Schrift>
          <Schrift art="textFett" testID={`hh-vorschlag-${id}`}>
            {formatiereZahl(gruppe.anteile[id] ?? 0)}
          </Schrift>
        </View>
      ))}
      <Knopf
        titel={t('halbeHalbe.passt')}
        deaktiviert={pausiert}
        onPress={() => senden({ typ: 'absegnen', spieler: wer, ok: true })}
        testID="hh-passt"
      />
      <Knopf
        art="zweit"
        titel={t('halbeHalbe.aendern')}
        deaktiviert={pausiert}
        onPress={() => senden({ typ: 'absegnen', spieler: wer, ok: false })}
        testID="hh-aendern"
      />
    </Block>
  );
}

/** Zwei Karten zur Wahl; die gewählte hebt sich ab, dann verdeckt ablegen. */
function Waehlen(props: Props & { wer: SpielerId }) {
  const { zustand: z, spieler, pausiert, senden, wer } = props;
  const { t } = useTranslation();
  const lobby = useLobbyZug();
  const { farben, modus } = useTheme();
  const fenster = useFenster();
  const offen = ansicht(z);
  const gruppe = offen.gruppen.find((g) => g.spieler.includes(wer));
  const ganzerTopf = gruppe ? topf(gruppe.spieler) : HALBE_HALBE.proKopf * 2;
  const [wahl, setWahl] = useState<Wahl | null>(null);
  const haptik = useHaptik();
  // „Du und Hugo“, zu dritt „du, Hugo und Ida“.
  const namen = [
    t('halbeHalbe.du'),
    ...(gruppe?.spieler ?? [])
      .filter((id) => id !== wer)
      .map((id) => spielerMitId(spieler, id).name),
  ];
  const andere = t('start.fortsetzen.und', {
    erste: namen.slice(0, -1).join(', '),
    letzter: namen[namen.length - 1],
  });
  // Passt der Bildschirm sonst nicht, entfällt die Regel unter den Karten: Sie steht auf der
  // Spielkarte, und unter jeder Karte steht, was sie bringt.
  const sehrEng = useSehrEng();
  const breite = Math.min(150, Math.round((fenster.width - abstand.m * 3 - abstand.l * 2) / 2));
  const texte: Record<Wahl, string> = {
    teilen: t('halbeHalbe.teilenText', {
      betrag: formatiereZahl(gruppe?.anteile[wer] ?? HALBE_HALBE.proKopf),
    }),
    nehmen: t('halbeHalbe.nehmenText', { betrag: formatiereZahl(ganzerTopf) }),
  };
  return (
    <Block eng>
      <Schrift art="etikett" gedaempft mittig>
        {t('halbeHalbe.mit', { namen: andere })}
      </Schrift>
      {lobby ? (
        // In der Lobby sieht der Wählende die Uhr des Hosts (Lobby-Test A3); am einen Handy zeigt
        // sie das Weitergeben.
        <View style={styles.kopf}>
          <Schrift art="ueberschrift" style={styles.flex}>
            {t('halbeHalbe.frage')}
          </Schrift>
          <ZugUhr schrittName="" timerMs={null} pausiert={pausiert} onAbgelaufen={() => {}} />
        </View>
      ) : (
        <Schrift art="ueberschrift" mittig>
          {t('halbeHalbe.frage')}
        </Schrift>
      )}
      {gruppe?.zeitUm ? (
        <Schrift art="klein" gedaempft mittig testID="hh-zeit-um">
          {t('halbeHalbe.zeitUmGleich')}
        </Schrift>
      ) : null}
      <View style={styles.karten}>
        {(['teilen', 'nehmen'] as const).map((w) => {
          const gewaehlt = wahl === w;
          return (
            <Taste
              auswahl
              key={w}
              accessibilityRole="button"
              accessibilityLabel={`${t(`halbeHalbe.${w}`)}. ${texte[w]}`}
              accessibilityState={{ selected: gewaehlt, disabled: pausiert }}
              disabled={pausiert}
              onPress={() => {
                haptik('tipp');
                setWahl(w);
              }}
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
      {sehrEng ? null : (
        <Schrift art="klein" gedaempft mittig testID="hh-regel">
          {t('halbeHalbe.regel')}
        </Schrift>
      )}
      <Knopf
        titel={t(wahl === null ? 'halbeHalbe.waehleKarte' : 'halbeHalbe.ablegen')}
        deaktiviert={pausiert || wahl === null}
        onPress={() => {
          if (wahl === null) return;
          haptik('tipp');
          senden({ typ: 'waehlen', spieler: wer, wahl });
        }}
        testID="hh-ablegen"
      />
    </Block>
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
  const sehrEng = useSehrEng();
  const offen = ansicht(z);
  const chips = offen.verlauf[offen.verlauf.length - 1] ?? {};
  // Wer keine Karte gelegt hat, hat nicht geteilt und bekommt nichts (DECISIONS.md
  // „Entscheidungen nach dem Lobby-Test“, b): Solche Gruppen zählen nicht als „geteilt“.
  const ohneKarte = (g: (typeof offen.gruppen)[number]) =>
    g.spieler.filter((id) => offen.keineKarte.includes(id));
  const ausgangVon = (g: (typeof offen.gruppen)[number]) => {
    // Der Partner ist weg: Er hat nicht gewählt und bekommt seinen Teil (Lobby-Test A16).
    if (g.allein) return 'allein';
    if (g.ausgang !== 'geteilt') return g.ausgang;
    const ohne = ohneKarte(g).length;
    // Lief die Zeit beim Aufteilen ab, war nichts abgesprochen: Dann steht da nicht „wie
    // abgesprochen“ (Lobby-Test 26.12., B21).
    if (ohne === 0) return g.zeitUm ? 'geteiltGleich' : 'geteilt';
    return ohne === g.spieler.length ? 'ohneKarte' : 'teilsOhneKarte';
  };
  // Wer allein übrig war, hat nicht gewählt und zählt hier nicht mit.
  const gewertet = offen.gruppen.filter((g) => !g.allein);
  const einig = gewertet.filter((g) =>
    ['geteilt', 'geteiltGleich'].includes(ausgangVon(g) ?? ''),
  ).length;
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
  // Viele Gruppen stehen in zwei Spalten: dort kurze Texte und keine Karte vorn in der Zeile, sonst
  // passt der Name nicht mehr (Lobby-Test 24.12. mit 12 Spielern).
  // Sehr knapp (kleinstes Handy) stehen schon drei Gruppen so: Sonst läge „Weiter“ mit sechs
  // Spielern unter dem Bildschirm.
  const zwei =
    offen.gruppen.length >= ZWEI_SPALTEN_GRUPPEN ||
    (sehrEng && offen.gruppen.length >= ZWEI_SPALTEN_GRUPPEN_ENG);
  const starts = offen.gruppen.map((_, i) =>
    offen.gruppen.slice(0, i).reduce((n, g) => n + g.spieler.length, 0),
  );
  return (
    <Block eng testID="aufloesung">
      <ErgebnisKopf
        // Erst wenn alle Karten offen liegen, sonst nimmt der Kopf das Ergebnis vorweg.
        wert={
          offenZahl >= gesamt
            ? gewertet.length <= 1
              ? t(einig === 1 ? 'halbeHalbe.eineGruppeGeteilt' : 'halbeHalbe.eineGruppeNicht')
              : t('halbeHalbe.einig', { count: einig, anzahl: gewertet.length })
            : t('halbeHalbe.umdrehen')
        }
        klein
        testID="hh-ergebnis"
      />
      <GruppenSpalten zwei={zwei}>
        {offen.gruppen.map((g, gi) => {
          const erste = starts[gi] ?? 0;
          // Fertig, sobald die letzte Karte der Gruppe umgedreht wird.
          const fertig = offenZahl >= erste + g.spieler.length;
          const nehmer = g.nehmer?.[0];
          return (
            <Block key={g.spieler.join('-')} eng>
              <Schrift art="klein" gedaempft={!fertig} mittig testID={`hh-ausgang-${g.spieler[0]}`}>
                {fertig && g.ausgang
                  ? t(`halbeHalbe.${zwei ? 'ausgangKurz' : 'ausgang'}.${ausgangVon(g)!}`, {
                      betrag: formatiereZahl(g.topf),
                      name: nehmer ? spielerMitId(spieler, nehmer).name : '',
                      namen: ohneKarte(g)
                        .map((id) => spielerMitId(spieler, id).name)
                        .join(', '),
                    })
                  : t('halbeHalbe.topf', { betrag: formatiereZahl(g.topf) })}
              </Schrift>
              <Zeilen>
                {g.spieler.map((id, i) => {
                  const p = spielerMitId(spieler, id);
                  const karte = offen.karten[id] ?? 'teilen';
                  // Keine Karte gelegt (Zeit um): bekommt nichts, es gibt nichts umzudrehen.
                  const ohne = offen.keineKarte.includes(id);
                  // Allein übrig: Er hat keine Karte gelegt, also gibt es keine umzudrehen und
                  // in der Zeile steht nicht „teilt“ (Lobby-Test 26.12., B21).
                  const allein = g.allein;
                  const sichtbar = offenZahl > erste + i;
                  return (
                    <SpielerZeile
                      key={id}
                      name={p.name}
                      avatar={p.avatar}
                      vorne={
                        zwei ? undefined : sichtbar && !ohne && !allein ? (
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
                              allein
                                ? 'halbeHalbe.zeileAllein'
                                : ohne
                                  ? 'halbeHalbe.zeileOhneKarte'
                                  : karte === 'nehmen'
                                    ? 'halbeHalbe.zeileNehmen'
                                    : 'halbeHalbe.zeileTeilen',
                            )
                          : t(zwei ? 'halbeHalbe.verdecktKurz' : 'halbeHalbe.verdeckt')
                      }
                      hinten={fertig ? <ChipDelta betrag={chips[id] ?? 0} spieler={id} /> : null}
                      hervorgehoben={fertig && (chips[id] ?? 0) > 0}
                    />
                  );
                })}
              </Zeilen>
            </Block>
          );
        })}
      </GruppenSpalten>
      {/* Liegen noch Karten verdeckt, deckt der erste Tipp alle auf, erst der zweite geht weiter
          (10b: sonst sah niemand den Rest). */}
      <WeiterKnopf
        onPress={() => (offenZahl < gesamt ? setOffenZahl(gesamt) : senden({ typ: 'weiter' }))}
      />
    </Block>
  );
}

/** Ab so vielen Gruppen (8 Spieler) stehen sie in zwei Spalten, sonst scrollt die Auflösung. */
const ZWEI_SPALTEN_GRUPPEN = 4;
const ZWEI_SPALTEN_GRUPPEN_ENG = 3;

/**
 * Viele Gruppen: links die vordere Hälfte, rechts die hintere, jede Zeile knapp wie in zwei
 * Spalten. Bei 12 Spielern lag „Weiter“ sonst unter dem Bildschirm (Lobby-Test 24.12.2026).
 */
function GruppenSpalten({ zwei, children }: { zwei: boolean; children: ReactNode }) {
  if (!zwei) return <>{children}</>;
  const alle = Children.toArray(children);
  const halb = Math.ceil(alle.length / 2);
  return (
    <ZweiSpaltenProvider value>
      <View style={styles.spalten} testID="hh-zwei-spalten">
        <View style={styles.spalte}>{alle.slice(0, halb)}</View>
        <View style={styles.spalte}>{alle.slice(halb)}</View>
      </View>
    </ZweiSpaltenProvider>
  );
}

const styles = StyleSheet.create({
  spalten: { flexDirection: 'row', gap: 6 },
  spalte: { flex: 1, gap: abstand.s },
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
  regler: { gap: abstand.xs },
});
