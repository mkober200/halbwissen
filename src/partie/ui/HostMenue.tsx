import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

import type { PartieAktion, PartieZustand } from '@/engine/partie';
import { SPIELER_MAX, SPIELER_MIN } from '@/engine/scoring';
import type { SpielerId } from '@/engine/typen';
import { DialogKarte } from '@/ui/Dialog';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { ScrolltProvider } from '@/ui/Scrollflaeche';
import { symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, kante, kraeftigerRand, radius } from '@/ui/tokens';
import { SpielerZeile } from './SpielerZeile';

type Props = {
  sichtbar: boolean;
  zustand: PartieZustand;
  senden: (aktion: PartieAktion) => void;
  onSpielerHinzufuegen: () => void;
  onSchliessen: () => void;
  /**
   * „Partie beenden“: zurück zum Start ohne Siegerehrung. Ohne Angabe gibt es den Knopf nicht
   * (Lobby); „Siegerehrung jetzt“ gibt es immer (DECISIONS.md „Partie beenden führt zum Start“).
   */
  onVerlassen?: () => void;
  /**
   * Lobby: „Melden“ (DECISIONS.md „Melden in der Lobby“). Liefert die Karte, die statt des Menüs
   * im selben Fenster steht; ohne Angabe gibt es den Knopf nicht (Ein Handy).
   */
  meldenKarte?: (zurueck: () => void, schliessen: () => void) => ReactNode;
  /**
   * Lobby: „Raum verlassen“ wie bei den Mitspielern; ein anderer Spieler übernimmt die
   * Spielleitung (SPEC 18.4, DECISIONS.md „Lobby: Host kann den Raum im Menü verlassen“).
   */
  onRaumVerlassen?: () => void;
  /**
   * Lobby: die Spielleitung selbst. Sie steht nicht in der Liste „Spieler entfernen“; für sie gibt
   * es „Raum verlassen“ (Lobby-Test 26.12., B27: „Entfernen“ bei sich selbst tat nichts).
   */
  ich?: SpielerId;
};

type Rueckfrage =
  | { art: 'beenden' }
  | { art: 'siegerehrung' }
  | { art: 'raumVerlassen' }
  | { art: 'entfernen'; id: string; name: string }
  | null;

const FRAGE = {
  beenden: { titel: 'partie.beendenFrage', text: 'partie.beendenText', ja: 'partie.beenden' },
  siegerehrung: {
    titel: 'partie.siegerehrungFrage',
    text: 'partie.siegerehrungText',
    ja: 'partie.siegerehrung',
  },
  raumVerlassen: {
    titel: 'lobby.verlassenFrage',
    text: 'lobby.verlassenHostText',
    ja: 'lobby.verlassen',
  },
} as const;

/** Host-Menü (SPEC 4.6). Im Ein-Handy-Modus darf es jeder öffnen. */
export function HostMenue({
  sichtbar,
  zustand: z,
  senden,
  onSpielerHinzufuegen,
  onSchliessen,
  onVerlassen,
  meldenKarte,
  onRaumVerlassen,
  ich,
}: Props) {
  const { t } = useTranslation();
  const { modus } = useTheme();
  const [entfernen, setEntfernen] = useState(false);
  const [rueckfrage, setRueckfrage] = useState<Rueckfrage>(null);
  const [melden, setMelden] = useState(false);
  const schliessen = () => {
    setEntfernen(false);
    setMelden(false);
    onSchliessen();
  };
  const voll = z.spieler.length + z.wartend.length + (z.abwesend?.length ?? 0) >= SPIELER_MAX;
  const hinzufuegenMoeglich = z.phase !== 'stechen' && !voll;
  const entfernenMoeglich = z.spieler.length > SPIELER_MIN;

  return (
    <Modal
      transparent
      visible={sichtbar}
      animationType="fade"
      onRequestClose={() =>
        rueckfrage ? setRueckfrage(null) : melden ? setMelden(false) : schliessen()
      }
      statusBarTranslucent
    >
      <View style={styles.abdunkeln} testID="host-menue">
        {melden && meldenKarte ? (
          meldenKarte(() => setMelden(false), schliessen)
        ) : rueckfrage ? (
          <DialogKarte
            titel={
              rueckfrage.art === 'entfernen'
                ? t('partie.entfernenFrage', { name: rueckfrage.name })
                : t(FRAGE[rueckfrage.art].titel)
            }
            text={
              rueckfrage.art === 'entfernen'
                ? t('partie.entfernenText')
                : t(FRAGE[rueckfrage.art].text)
            }
            haupt={{
              titel:
                rueckfrage.art === 'entfernen'
                  ? t('partie.entfernen')
                  : t(FRAGE[rueckfrage.art].ja),
              onPress: () => {
                if (rueckfrage.art === 'entfernen')
                  senden({ typ: 'spielerEntfernen', spieler: rueckfrage.id });
                // Die Engine-Aktion „beenden“ führt zum Endstand, also zur Siegerehrung.
                if (rueckfrage.art === 'siegerehrung') senden({ typ: 'beenden' });
                setRueckfrage(null);
                schliessen();
                if (rueckfrage.art === 'beenden') onVerlassen?.();
                if (rueckfrage.art === 'raumVerlassen') onRaumVerlassen?.();
              },
            }}
            zweit={{ titel: t('partie.abbrechen'), onPress: () => setRueckfrage(null) }}
            testID="rueckfrage"
          />
        ) : (
          <Karte style={[styles.karte, { borderColor: kraeftigerRand[modus] }]}>
            <ScrollView contentContainerStyle={styles.inhalt}>
              <ScrolltProvider value>
                <Schrift art="ueberschrift" accessibilityRole="header">
                  {entfernen ? t('partie.entfernenTitel') : t('partie.menue')}
                </Schrift>
                {entfernen ? (
                  <>
                    {/* Lobby: Gesperrt ist der ganze Raum, auch für die Revanche (Lobby-Test 25.12., B8). */}
                    <Schrift gedaempft testID="entfernen-hinweis">
                      {t(
                        z.modus === 'lobby'
                          ? 'partie.entfernenHinweisLobby'
                          : 'partie.entfernenHinweis',
                      )}
                    </Schrift>
                    {/* Auch wer in der Lobby offline ist und aussetzt, lässt sich ganz entfernen. */}
                    {[...z.spieler, ...z.wartend, ...(z.abwesend ?? [])]
                      .filter((s) => s.id !== ich)
                      .map((s) => (
                        <SpielerZeile
                          key={s.id}
                          name={s.name}
                          avatar={s.avatar}
                          hinten={
                            <Knopf
                              art="text"
                              titel={t('partie.entfernen')}
                              beschriftung={t('einHandy.entfernen', { name: s.name })}
                              deaktiviert={
                                !entfernenMoeglich && z.spieler.some((x) => x.id === s.id)
                              }
                              onPress={() =>
                                setRueckfrage({ art: 'entfernen', id: s.id, name: s.name })
                              }
                              testID={`entfernen-${s.id}`}
                            />
                          }
                        />
                      ))}
                    {!entfernenMoeglich ? (
                      <Schrift art="klein" gedaempft>
                        {t('partie.mindestens', { anzahl: SPIELER_MIN })}
                      </Schrift>
                    ) : null}
                    <Knopf
                      art="zweit"
                      titel={t('allgemein.zurueck')}
                      onPress={() => setEntfernen(false)}
                    />
                  </>
                ) : (
                  <>
                    <Knopf
                      art="zweit"
                      symbol={z.pausiert ? symbol.spielen : symbol.pause}
                      titel={z.pausiert ? t('partie.fortsetzen') : t('partie.pause')}
                      onPress={() => {
                        senden({ typ: z.pausiert ? 'fortsetzen' : 'pause' });
                        schliessen();
                      }}
                      testID="menue-pause"
                    />
                    <Knopf
                      art="zweit"
                      symbol={symbol.hinzufuegen}
                      titel={t('partie.hinzufuegen')}
                      deaktiviert={!hinzufuegenMoeglich}
                      onPress={() => {
                        schliessen();
                        onSpielerHinzufuegen();
                      }}
                      testID="menue-hinzufuegen"
                    />
                    {voll ? (
                      <Schrift art="klein" gedaempft mittig testID="menue-voll">
                        {t('einHandy.voll', { max: SPIELER_MAX })}
                      </Schrift>
                    ) : null}
                    <Knopf
                      art="zweit"
                      symbol={symbol.entfernen}
                      titel={t('partie.entfernen')}
                      onPress={() => setEntfernen(true)}
                      testID="menue-entfernen"
                    />
                    {meldenKarte ? (
                      <Knopf
                        art="zweit"
                        symbol={symbol.melden}
                        titel={t('melden.titel')}
                        onPress={() => setMelden(true)}
                        testID="menue-melden"
                      />
                    ) : null}
                    <Knopf
                      art="zweit"
                      symbol={symbol.ehrungen}
                      titel={t('partie.siegerehrung')}
                      onPress={() => setRueckfrage({ art: 'siegerehrung' })}
                      testID="menue-siegerehrung"
                    />
                    {onVerlassen ? (
                      <Knopf
                        art="zweit"
                        symbol={symbol.beenden}
                        titel={t('partie.beenden')}
                        onPress={() => setRueckfrage({ art: 'beenden' })}
                        testID="menue-beenden"
                      />
                    ) : null}
                    {onRaumVerlassen ? (
                      <Knopf
                        art="zweit"
                        symbol={symbol.verlassen}
                        titel={t('lobby.verlassen')}
                        onPress={() => setRueckfrage({ art: 'raumVerlassen' })}
                        testID="menue-raum-verlassen"
                      />
                    ) : null}
                    <Knopf
                      titel={t('partie.schliessen')}
                      onPress={schliessen}
                      testID="menue-schliessen"
                    />
                  </>
                )}
              </ScrolltProvider>
            </ScrollView>
          </Karte>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  abdunkeln: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: abstand.l,
    backgroundColor: 'rgba(20, 19, 24, 0.6)',
  },
  karte: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '90%',
    borderWidth: 2.5,
    borderBottomWidth: kante.knopf,
    borderRadius: radius.gross,
  },
  inhalt: { gap: abstand.s },
});
