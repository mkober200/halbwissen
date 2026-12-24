import { gibZeitZumZeichnen } from '@/ui/zeichnen';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { Spielstufe } from '@/content/ziehen';
import { setzeEinstellung, useEinstellung } from '@/einstellungen/store';
import type { Laenge } from '@/engine/typen';
import { prognoseMinuten } from '@/engine/dauer';
import { SPIELER_MAX, SPIELER_MIN } from '@/engine/scoring';
import { TEMPI } from '@/engine/timer';
import { SPIEL_IDS } from '@/games';
import {
  entferne,
  fuegeHinzu,
  nameVergeben,
  useSpielerAuswahl,
  vorbelegen,
} from '@/partie/auswahl';
import { richtePartieDiensteEin } from '@/partie/dienste';
import { ICH, letzteRunde, type Mitspieler } from '@/partie/mitspieler';
import {
  aktiveSpiele,
  eigeneRunden,
  mitFinale,
  moeglicheSpiele,
  passendeLaenge,
  rundenDerLaenge,
} from '@/partie/hausregeln';
import { starteEinHandyPartie } from '@/partie/store';
import { HausregelnZeile } from '@/partie/ui/HausregelnZeile';
import { SpieleHinweis } from '@/partie/ui/SpieleHinweis';
import { StufenWahl } from '@/partie/ui/StufenWahl';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { holeMitspieler, vergissMitspieler } from '@/partie/mitspielerLaden';
import { Auswahl } from '@/ui/Auswahl';
import { Avatar } from '@/ui/Avatar';
import { Bildschirm } from '@/ui/Bildschirm';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, kante, radius, TIPPFLAECHE_MIN } from '@/ui/tokens';
import { Taste } from '@/ui/Taste';
import { useMitOnlineGrenze } from '@/werbung';

/**
 * Ein Handy einrichten (SPEC 3.2, 4.1): Spieler, Schwierigkeit und Länge wählen, dann „Spiel starten“.
 * Das eigene Profil und die Spieler der letzten Partie sind schon ausgewählt (DECISIONS.md).
 * Die zuletzt gewählte Schwierigkeit ist vorgewählt, 18+ aber nie: Das muss jede Partie bestätigen.
 */
export default function EinHandy() {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const name = useEinstellung('name');
  const avatar = useEinstellung('avatar');
  const { spieler, vorbelegt } = useSpielerAuswahl();
  const [zuletzt, setZuletzt] = useState<Mitspieler[]>([]);
  const gespeicherteStufe = useEinstellung('schwierigkeit');
  const [stufe, setStufe] = useState<Spielstufe>({
    schwierigkeit: gespeicherteStufe,
    ab18: false,
  });
  const [laenge, setLaenge] = useState<Laenge>('normal');
  const [startet, setStartet] = useState(false);
  const [bearbeiten, setBearbeiten] = useState(false);
  const Entfernen = symbol.schliessen;
  const Plus = symbol.plus;
  const Papierkorb = symbol.papierkorb;

  useEffect(() => {
    let aktiv = true;
    void holeMitspieler().then((liste) => {
      if (!aktiv) return;
      setZuletzt(liste);
      if (!useSpielerAuswahl.getState().vorbelegt) {
        const ich = name.trim() ? [{ id: ICH, name: name.trim(), avatar }] : [];
        const letzte = letzteRunde(liste).filter((m) => !nameVergeben(m.name, ich));
        vorbelegen(
          [
            ...ich,
            ...letzte.map(({ id, name: n, avatar: a }) => ({ id, name: n, avatar: a })),
          ].slice(0, SPIELER_MAX),
        );
      }
    });
    return () => {
      aktiv = false;
    };
  }, [name, avatar]);

  const nichtAusgewaehlt = zuletzt.filter((m) => !spieler.some((s) => s.id === m.id));
  const voll = spieler.length >= SPIELER_MAX;
  const genug = spieler.length >= SPIELER_MIN;
  const jokerAn = useEinstellung('joker');
  const abgewaehlt = useEinstellung('abgewaehlteSpiele');
  const tempo = useEinstellung('tempo');
  const startchips = useEinstellung('startchips');
  const wortfilter = useEinstellung('wortfilter');
  const chaos = useEinstellung('chaos');
  // Hausregeln (SPEC 15.2): nur Spiele, die nicht abgewählt sind.
  const vollversion = useEinstellung('vollversion');
  const rundenzahl = useEinstellung('rundenzahl');
  const finaleAn = useEinstellung('finale');
  // Eigene Rundenzahl aus den Hausregeln (nur Vollversion) ersetzt die Länge.
  const runden = eigeneRunden({ vollversion, rundenzahl });
  const finale = mitFinale({ vollversion, rundenzahl, finale: finaleAn });
  const aktiv = aktiveSpiele(SPIEL_IDS, abgewaehlt, vollversion);
  const spielerzahl = Math.max(SPIELER_MIN, spieler.length);
  const moeglich = moeglicheSpiele(aktiv, spielerzahl);
  const alleAn = aktiv.length === SPIEL_IDS.length;
  // Sind Spiele abgewählt, ist die Länge vorgewählt, bei der alle ausgewählten Spiele drankommen
  // (Wunsch des Nutzers 22.12.2026). Ändert man danach die Länge selbst, bleibt sie so.
  const auswahl = alleAn || moeglich === 0 ? null : moeglich;
  const [letzteAuswahl, setLetzteAuswahl] = useState<number | null>(null);
  if (auswahl !== letzteAuswahl) {
    setLetzteAuswahl(auswahl);
    if (auswahl !== null) setLaenge(passendeLaenge(auswahl));
  }

  const mitOnlineGrenze = useMitOnlineGrenze();
  const starten = async () => {
    setStartet(true);
    // Erst den Drehkreis zeigen, dann rechnen: Das Zusammenstellen blockiert kurz.
    await gibZeitZumZeichnen();
    richtePartieDiensteEin();
    const ergebnis = await starteEinHandyPartie({
      spieler,
      laenge,
      ...(runden === null ? {} : { runden, finale }),
      stufe,
      joker: jokerAn,
      // Nur mitgeben, wenn etwas abgewählt ist: Dann bleibt eine Revanche nach einem Update offen
      // für neue Spiele.
      nurSpiele: aktiv.length < SPIEL_IDS.length ? aktiv : undefined,
      tempo: TEMPI[tempo],
      startchips,
      wortfilter,
      chaos,
    });
    setStartet(false);
    if (ergebnis.ok) router.replace('/partie');
  };

  return (
    <Bildschirm
      titel={t('einHandy.titel')}
      onZurueck={() => router.back()}
      testID="ein-handy"
      unten={
        <View style={styles.unten}>
          {!genug ? (
            <Schrift gedaempft mittig>
              {t('einHandy.mindestens', { anzahl: SPIELER_MIN })}
            </Schrift>
          ) : null}
          <Knopf
            titel={t('einHandy.starten')}
            symbol={symbol.spielen}
            deaktiviert={!genug || !vorbelegt || moeglich === 0}
            laedt={startet}
            onPress={() => mitOnlineGrenze(() => void starten())}
            testID="ein-handy-starten"
          />
        </View>
      }
    >
      <View style={styles.abschnitt}>
        <Schrift art="ueberschrift" accessibilityRole="header">
          {t('einHandy.spieler', { anzahl: spieler.length, max: SPIELER_MAX })}
        </Schrift>
        {spieler.map((s) => (
          <SpielerZeile
            key={s.id}
            name={s.name}
            avatar={s.avatar}
            zusatz={s.id === ICH ? t('einHandy.du') : undefined}
            testID={`spieler-${s.id}`}
            hinten={
              <Taste
                accessibilityRole="button"
                accessibilityLabel={t('einHandy.entfernen', { name: s.name })}
                onPress={() => entferne(s.id)}
                hitSlop={abstand.s}
                style={styles.symbolKnopf}
              >
                <Entfernen size={24} color={farben.textGedaempft} weight={SYMBOL_GEWICHT} />
              </Taste>
            }
          />
        ))}
        <Knopf
          art="zweit"
          titel={t('einHandy.neuerSpieler')}
          symbol={symbol.hinzufuegen}
          deaktiviert={voll}
          onPress={() => router.push('/ein-handy/neuer-spieler')}
          testID="ein-handy-neu"
        />
        {voll ? (
          <Schrift art="klein" gedaempft mittig testID="ein-handy-voll">
            {t('einHandy.voll', { max: SPIELER_MAX })}
          </Schrift>
        ) : null}
      </View>

      {nichtAusgewaehlt.length > 0 ? (
        <View style={styles.abschnitt}>
          <View style={styles.kopfzeile}>
            <Schrift art="ueberschrift" accessibilityRole="header" style={styles.flex}>
              {t('einHandy.zuletzt')}
            </Schrift>
            <Knopf
              art="text"
              titel={bearbeiten ? t('einHandy.bearbeitenFertig') : t('einHandy.bearbeiten')}
              onPress={() => setBearbeiten(!bearbeiten)}
              testID="zuletzt-bearbeiten"
            />
          </View>
          {bearbeiten ? <Schrift gedaempft>{t('einHandy.loeschenHinweis')}</Schrift> : null}
          <View style={styles.chips}>
            {nichtAusgewaehlt.map((m) => {
              const gesperrt = !bearbeiten && (voll || nameVergeben(m.name, spieler));
              return (
                <Taste
                  key={m.id}
                  accessibilityRole="button"
                  accessibilityLabel={
                    bearbeiten
                      ? t('einHandy.loeschen', { name: m.name })
                      : t('einHandy.dazunehmen', { name: m.name })
                  }
                  accessibilityState={{ disabled: gesperrt }}
                  disabled={gesperrt}
                  onPress={() => {
                    if (!bearbeiten) {
                      fuegeHinzu({ id: m.id, name: m.name, avatar: m.avatar });
                      return;
                    }
                    void vergissMitspieler(m.id);
                    const rest = zuletzt.filter((x) => x.id !== m.id);
                    setZuletzt(rest);
                    if (!rest.some((x) => !spieler.some((s) => s.id === x.id)))
                      setBearbeiten(false);
                  }}
                  testID={`zuletzt-${m.id}`}
                  style={({ pressed }) => [
                    styles.chip,
                    { borderColor: farben.linien, backgroundColor: farben.flaeche },
                    (pressed || gesperrt) && styles.gedrueckt,
                  ]}
                >
                  <Avatar wahl={m.avatar} groesse={32} />
                  <Schrift art="textFett">{m.name}</Schrift>
                  {bearbeiten ? (
                    <Papierkorb size={20} color={farben.falsch} weight={SYMBOL_GEWICHT} />
                  ) : (
                    <Plus size={20} color={farben.text} weight={SYMBOL_GEWICHT} />
                  )}
                </Taste>
              );
            })}
          </View>
        </View>
      ) : null}

      <View style={styles.abschnitt}>
        <Schrift art="ueberschrift" accessibilityRole="header">
          {t('alter.titel')}
        </Schrift>
        <StufenWahl
          wert={stufe}
          onWahl={(neu) => {
            setStufe(neu);
            void setzeEinstellung('schwierigkeit', neu.schwierigkeit);
          }}
        />
      </View>

      <View style={styles.abschnitt}>
        <Schrift art="ueberschrift" accessibilityRole="header">
          {t('einHandy.laenge')}
        </Schrift>
        {runden === null ? (
          <Auswahl<Laenge>
            beschriftung={t('einHandy.laenge')}
            wert={laenge}
            onWahl={setLaenge}
            optionen={LAENGEN.map((l) => ({
              wert: l,
              titel: t(`einHandy.${l}`),
              // Graue Prognose der Dauer für diese Spielerzahl (DECISIONS.md „Ein Handy: kürzere
              // Spiele“), mindestens für 3 Spieler gerechnet.
              // Rundenzahl inkl. Finale (Lars 22.12.2026: Kurz 6, Normal 8, Lang 10).
              zusatz: t('einHandy.rundenUndDauerZeilen', {
                runden: rundenDerLaenge(l, moeglich),
                dauer: t('einHandy.dauer', {
                  minuten: prognoseMinuten(l, 'einHandy', spielerzahl, aktiv),
                }),
              }),
            }))}
            testID="ein-handy-laenge"
          />
        ) : (
          <Schrift testID="ein-handy-eigene-runden">
            {t(finale ? 'einHandy.eigeneRunden' : 'einHandy.eigeneRundenOhneFinale', {
              anzahl: runden,
              dauer: t('einHandy.dauer', {
                minuten: prognoseMinuten(runden, 'einHandy', spielerzahl, aktiv, finale),
              }),
            })}
          </Schrift>
        )}
        <SpieleHinweis
          aktiv={aktiv}
          spielerzahl={spielerzahl}
          laenge={runden ?? laenge}
          finale={finale}
          bereich="einHandy"
          testID="ein-handy-kuerzer"
        />
      </View>

      <HausregelnZeile alle={SPIEL_IDS} />
    </Bildschirm>
  );
}

const LAENGEN: readonly Laenge[] = ['kurz', 'normal', 'lang'];

const styles = StyleSheet.create({
  abschnitt: { gap: abstand.s },
  unten: { gap: abstand.s },
  symbolKnopf: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -abstand.s,
  },
  kopfzeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: abstand.s },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    minHeight: TIPPFLAECHE_MIN,
    paddingHorizontal: abstand.m,
    borderWidth: 2,
    borderBottomWidth: 2 + kante.kachel,
    borderRadius: radius.kachel - 4,
  },
  gedrueckt: { opacity: 0.5 },
});
