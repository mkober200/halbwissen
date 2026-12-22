import Constants from 'expo-constants';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, ScrollView, StyleSheet, TextInput } from 'react-native';

import type { KontaktGrund } from '@/kontakt/kontakt';
import { holeKontaktBaum } from '@/kontakt/kontakt';
import {
  INHALT_GRUENDE,
  type InhaltGrund,
  MELDUNG_KOMMENTAR_MAX,
  sendeMeldung,
  SPIELER_GRUENDE,
  type SpielerGrund,
} from '@/kontakt/meldung';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { ScrolltProvider } from '@/ui/Scrollflaeche';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  kante,
  kraeftigerRand,
  radius,
  schriftfamilie,
  schriftgroesse,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { useSchriftFaktor } from '@/ui/zugang';

export type MeldenProps = {
  /** Raum-Code. */
  raum: string;
  /** Spiel der laufenden Runde, sonst null. */
  spiel: string | null;
  /** Runde, von 1 an gezählt, sonst null. */
  runde: number | null;
  /** Wen man melden kann: alle anderen im Raum. */
  mitspieler: readonly { id: string; name: string }[];
  /** Zurück zum Menü, aus dem das Melden geöffnet wurde. */
  onZurueck: () => void;
  /** Alles schließen. */
  onFertig: () => void;
};

type Ziel = { art: 'inhalt' } | { art: 'spieler'; name: string };
type Schritt =
  | { art: 'was' }
  | { art: 'grund'; ziel: Ziel }
  | { art: 'senden'; ziel: Ziel; grund: InhaltGrund | SpielerGrund }
  | { art: 'fertig'; ziel: Ziel };

/**
 * Melden in der Lobby (DECISIONS.md „Melden in der Lobby“): erst wählen, was gemeint ist (Inhalt
 * dieser Runde oder ein Mitspieler), dann den Grund, dann freiwillig ein Kommentar. Nur die Karte,
 * ohne eigenes Fenster: Sie steht im Menü-Fenster, das schon offen ist (siehe `DialogKarte`).
 */
export function MeldenKarte({ raum, spiel, runde, mitspieler, onZurueck, onFertig }: MeldenProps) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const faktor = useSchriftFaktor();
  const [schritt, setzeSchritt] = useState<Schritt>({ art: 'was' });
  const [kommentar, setzeKommentar] = useState('');
  const [sendet, setzeSendet] = useState(false);
  const [fehler, setzeFehler] = useState<KontaktGrund | null>(null);

  const senden = async (ziel: Ziel, grund: InhaltGrund | SpielerGrund) => {
    setzeSendet(true);
    setzeFehler(null);
    const gemeinsam = { raum, spiel, runde, kommentar };
    const app = `${Platform.OS} ${Constants.expoConfig?.version ?? '?'}`;
    const ergebnis = await sendeMeldung(
      holeKontaktBaum(),
      ziel.art === 'inhalt'
        ? { ...gemeinsam, art: 'inhalt', grund: grund as InhaltGrund }
        : { ...gemeinsam, art: 'spieler', grund: grund as SpielerGrund, name: ziel.name },
      app,
    );
    setzeSendet(false);
    if (ergebnis.ok) setzeSchritt({ art: 'fertig', ziel });
    else setzeFehler(ergebnis.grund as KontaktGrund);
  };

  const zielName = (ziel: Ziel) =>
    ziel.art === 'inhalt' ? t('melden.inhalt') : t('melden.spielerZiel', { name: ziel.name });

  return (
    <Karte style={[styles.karte, { borderColor: kraeftigerRand[modus] }]} testID="melden">
      <ScrollView contentContainerStyle={styles.inhalt} keyboardShouldPersistTaps="handled">
        <ScrolltProvider value>
          <Schrift art="ueberschrift" accessibilityRole="header">
            {schritt.art === 'fertig' ? t('melden.danke') : t('melden.titel')}
          </Schrift>

          {schritt.art === 'was' ? (
            <>
              <Schrift gedaempft>{t('melden.wasText')}</Schrift>
              {spiel ? (
                <Knopf
                  art="zweit"
                  titel={t('melden.inhalt')}
                  onPress={() => setzeSchritt({ art: 'grund', ziel: { art: 'inhalt' } })}
                  testID="melden-inhalt"
                />
              ) : null}
              {mitspieler.map((m) => (
                <Knopf
                  key={m.id}
                  art="zweit"
                  titel={t('melden.spielerZiel', { name: m.name })}
                  onPress={() =>
                    setzeSchritt({ art: 'grund', ziel: { art: 'spieler', name: m.name } })
                  }
                  testID={`melden-spieler-${m.id}`}
                />
              ))}
              <Knopf art="text" titel={t('allgemein.zurueck')} onPress={onZurueck} />
            </>
          ) : null}

          {schritt.art === 'grund' ? (
            <>
              <Schrift gedaempft>{t('melden.grundText', { ziel: zielName(schritt.ziel) })}</Schrift>
              {(schritt.ziel.art === 'inhalt' ? INHALT_GRUENDE : SPIELER_GRUENDE).map((g) => (
                <Knopf
                  key={g}
                  art="zweit"
                  titel={t(`melden.grund.${g}`)}
                  onPress={() => setzeSchritt({ art: 'senden', ziel: schritt.ziel, grund: g })}
                  testID={`melden-grund-${g}`}
                />
              ))}
              <Knopf
                art="text"
                titel={t('allgemein.zurueck')}
                onPress={() => setzeSchritt({ art: 'was' })}
              />
            </>
          ) : null}

          {schritt.art === 'senden' ? (
            <>
              <Schrift gedaempft>
                {t('melden.zusammenfassung', {
                  ziel: zielName(schritt.ziel),
                  grund: t(`melden.grund.${schritt.grund}`),
                })}
              </Schrift>
              <Schrift art="textFett">{t('melden.kommentar')}</Schrift>
              <TextInput
                accessibilityLabel={t('melden.kommentar')}
                value={kommentar}
                onChangeText={setzeKommentar}
                maxLength={MELDUNG_KOMMENTAR_MAX}
                multiline
                textAlignVertical="top"
                placeholder={t('melden.kommentarBeispiel')}
                placeholderTextColor={farben.textGedaempft}
                style={[
                  styles.feld,
                  {
                    borderColor: kraeftigerRand[modus],
                    backgroundColor: farben.flaeche,
                    color: farben.text,
                    fontSize: schriftgroesse.text * faktor,
                  },
                ]}
                testID="melden-kommentar"
              />
              {fehler ? (
                <Schrift art="textFett" accessibilityLiveRegion="polite" testID="melden-fehler">
                  {t(`melden.fehler.${fehler}`)}
                </Schrift>
              ) : null}
              <Schrift art="klein" gedaempft>
                {t('melden.datenschutz')}
              </Schrift>
              <Knopf
                titel={sendet ? t('melden.sendet') : t('melden.senden')}
                deaktiviert={sendet}
                onPress={() => void senden(schritt.ziel, schritt.grund)}
                testID="melden-senden"
              />
              <Knopf
                art="text"
                titel={t('allgemein.zurueck')}
                onPress={() => setzeSchritt({ art: 'grund', ziel: schritt.ziel })}
              />
            </>
          ) : null}

          {schritt.art === 'fertig' ? (
            <>
              <Schrift testID="melden-fertig">{t('melden.dankeText')}</Schrift>
              {schritt.ziel.art === 'spieler' ? (
                <Schrift gedaempft>{t('melden.entfernenHinweis')}</Schrift>
              ) : null}
              <Knopf titel={t('partie.schliessen')} onPress={onFertig} testID="melden-schliessen" />
            </>
          ) : null}
        </ScrolltProvider>
      </ScrollView>
    </Karte>
  );
}

const styles = StyleSheet.create({
  karte: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '90%',
    borderWidth: 2.5,
    borderBottomWidth: kante.knopf,
    borderRadius: radius.gross,
  },
  inhalt: { gap: abstand.s },
  feld: {
    minHeight: TIPPFLAECHE_MIN * 2,
    borderWidth: 2.5,
    borderBottomWidth: kante.kachel + 1,
    borderRadius: radius.karte,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
    fontFamily: schriftfamilie.text,
  },
});
