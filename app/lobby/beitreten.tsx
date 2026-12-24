import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { setzeEinstellung, useEinstellung } from '@/einstellungen/store';
import { bereinigeCode, istCode } from '@/lobby/code';
import { tritLobbyBei, useLobbyStore } from '@/lobby/store';
import { CodeFeld, NameFeld } from '@/lobby/ui/Eingaben';
import { lobbyFehler, useLobbyProfil } from '@/lobby/ui/gemeinsam';
import { Avatar } from '@/ui/Avatar';
import { Banner } from '@/ui/Banner';
import { Bildschirm } from '@/ui/Bildschirm';
import { Knopf } from '@/ui/Knopf';
import { useTastaturOffen } from '@/ui/tastatur';
import { Schalter } from '@/ui/Schalter';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { abstand } from '@/ui/tokens';

/**
 * Lobby beitreten (SPEC 3.3): den 4-stelligen Code eintippen. Ein Einladungslink
 * (`halbwissen://join/CODE`) füllt den Code schon aus. Wer nur zusehen will, wählt „Zuschauen“
 * (SPEC 13); dazu „Großer Bildschirm“, wenn das Gerät auf den Fernseher gespiegelt wird
 * (DECISIONS.md „Großer Bildschirm: Stufe 1“).
 */
export default function LobbyBeitreten() {
  const { t } = useTranslation();
  const { code: ausLink, sofort } = useLocalSearchParams<{ code?: string; sofort?: string }>();
  const { name, setName, avatar, merke } = useLobbyProfil();
  const probe = useLobbyStore((s) => s.probe);
  const letzterRaum = useEinstellung('letzterRaum');
  const [code, setCode] = useState(() => bereinigeCode(ausLink ?? ''));
  const [zuschauen, setZuschauen] = useState(false);
  const [gross, setGross] = useState(false);
  const tastatur = useTastaturOffen();
  const [laeuft, setLaeuft] = useState(false);
  const [grund, setGrund] = useState<string | null>(null);
  const bereit = istCode(code) && name.trim() !== '';

  const beitreten = async () => {
    setLaeuft(true);
    setGrund(null);
    merke();
    const ergebnis = await tritLobbyBei(
      code,
      { name: name.trim(), avatar },
      zuschauen,
      zuschauen && gross,
    );
    setLaeuft(false);
    if (ergebnis.ok) router.replace('/lobby/raum');
    else {
      setGrund(ergebnis.grund);
      // Den Raum gibt es nicht mehr: „Zurück in den Raum“ verschwindet.
      if (ergebnis.grund === 'kein-raum' && code === letzterRaum)
        void setzeEinstellung('letzterRaum', '');
    }
  };

  // „Zurück in den Raum“ (nach einem Neustart): gleich beitreten, wenn Code und Name da sind. Klappt
  // es nicht, bleibt die Seite mit dem Grund stehen.
  const schonVersucht = useRef(false);
  useEffect(() => {
    if (sofort !== '1' || schonVersucht.current || !bereit) return;
    schonVersucht.current = true;
    void beitreten();
    // Nur einmal beim Öffnen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sofort, bereit]);

  const knopfleiste = (
    <View style={styles.unten}>
      {grund ? (
        <Schrift mittig testID="lobby-fehler">
          {lobbyFehler(t, grund)}
        </Schrift>
      ) : null}
      <Knopf
        titel={t(
          zuschauen && gross
            ? 'gross.knopf'
            : zuschauen
              ? 'lobby.zuschauenKnopf'
              : 'lobby.beitretenKnopf',
        )}
        symbol={symbol.spielen}
        deaktiviert={!bereit || laeuft}
        onPress={() => void beitreten()}
        testID="lobby-beitreten-knopf"
      />
    </View>
  );
  return (
    <Bildschirm
      titel={t('modus.lobbyBeitreten')}
      onZurueck={() => router.back()}
      testID="lobby-beitreten"
      // Bei offener Tastatur steht der Knopf am Ende der Seite statt fest unten: Sonst verdeckte er
      // den Schalter „Großer Bildschirm“ (Lobby-Test 24.12.).
      unten={tastatur ? undefined : knopfleiste}
    >
      {probe ? (
        <Banner art="info" titel={t('lobby.probeTitel')} text={t('lobby.probeBeitreten')} />
      ) : null}
      <View style={styles.abschnitt}>
        <Schrift art="ueberschrift" accessibilityRole="header" mittig>
          {t('lobby.codeFrage')}
        </Schrift>
        <CodeFeld
          wert={code}
          onAendern={(neu) => {
            setCode(neu);
            setGrund(null);
          }}
        />
        <Schrift gedaempft mittig>
          {t('lobby.codeHinweis')}
        </Schrift>
      </View>
      <View style={styles.zeile}>
        <Avatar wahl={avatar} groesse={56} />
        <View style={styles.flex}>
          <NameFeld wert={name} onAendern={setName} />
        </View>
      </View>
      <Schalter
        titel={t('lobby.zuschauen')}
        beschreibung={t('lobby.zuschauenText')}
        wert={zuschauen}
        onAendern={setZuschauen}
        testID="lobby-zuschauen"
      />
      {zuschauen ? (
        <Schalter
          titel={t('gross.schalter')}
          beschreibung={t('gross.schalterText')}
          wert={gross}
          onAendern={setGross}
          testID="lobby-gross"
        />
      ) : null}
      {tastatur ? knopfleiste : null}
    </Bildschirm>
  );
}

const styles = StyleSheet.create({
  unten: { gap: abstand.s },
  abschnitt: { gap: abstand.m },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
});
