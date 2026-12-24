import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ModusKarte } from '@/bildschirme/ModusKarte';
import { useVollversion } from '@/kauf';
import { useEinstellung } from '@/einstellungen/store';
import { useLobbyStore } from '@/lobby/store';
import { Bildschirm } from '@/ui/Bildschirm';
import { symbol, vollversionSymbol } from '@/ui/symbole';
import { abstand, goldFlaeche, textAufGold } from '@/ui/tokens';

/**
 * Modus wählen (SPEC 4.1, 16.8): Ein Handy, Lobby erstellen oder Lobby beitreten, darunter ohne
 * Vollversion die Karte zur Vorschau der Vollversion (DECISIONS.md „Vorschau der Vollversion“),
 * mit Vollversion die Karte zu den eigenen Fragen.
 * Die Lobby lässt sich antippen, sobald ein Dienst dahintersteht; sonst trägt sie das Schild
 * „Bald“ (DECISIONS.md).
 */
export default function Spielen() {
  const { t } = useTranslation();
  const lobby = useLobbyStore((s) => s.verfuegbar);
  const vollversion = useVollversion();
  const imRaum = useLobbyStore((s) => s.sicht !== null);
  const letzterRaum = useEinstellung('letzterRaum');
  const eigeneFragen = useEinstellung('eigeneFragen');
  return (
    <Bildschirm
      titel={t('modus.titel')}
      onZurueck={() => router.back()}
      mittig
      kopfTiefer
      testID="modus"
    >
      <View style={styles.liste}>
        {/* Nach einem Neustart der App zurück auf den eigenen Platz (DECISIONS.md „Lobby:
            Hängenbleiben und Wiedereinstieg“). */}
        {lobby && letzterRaum !== '' ? (
          <ModusKarte
            titel={t('modus.zurueckInRaum', { code: letzterRaum })}
            text={t('modus.zurueckInRaumText')}
            symbol={symbol.geraete}
            onPress={() =>
              imRaum
                ? router.push('/lobby/raum')
                : router.push({
                    pathname: '/lobby/beitreten',
                    params: { code: letzterRaum, sofort: '1' },
                  })
            }
            testID="modus-zurueck-in-raum"
          />
        ) : null}
        <ModusKarte
          titel={t('modus.einHandy')}
          text={t('modus.einHandyText')}
          symbol={symbol.handy}
          onPress={() => router.push('/ein-handy')}
          testID="modus-ein-handy"
        />
        <ModusKarte
          titel={t('modus.lobbyErstellen')}
          text={t('modus.lobbyErstellenText')}
          symbol={symbol.geraete}
          onPress={lobby ? () => router.push('/lobby/erstellen') : undefined}
          testID="modus-lobby-erstellen"
        />
        <ModusKarte
          titel={t('modus.lobbyBeitreten')}
          text={t('modus.lobbyBeitretenText')}
          symbol={symbol.qrCode}
          onPress={lobby ? () => router.push('/lobby/beitreten') : undefined}
          testID="modus-lobby-beitreten"
        />
        {/* Vorschau der Vollversion (Lars 22.12.2026). Nach dem Kauf führt dieselbe Karte zu den
            eigenen Fragen (DECISIONS.md „Nach dem Kauf: Karte „Eigene Fragen““). */}
        {vollversion ? (
          <ModusKarte
            titel={
              eigeneFragen.length > 0
                ? t('eigeneFragen.knopfAnzahl', { anzahl: eigeneFragen.length })
                : t('eigeneFragen.knopf')
            }
            text={t('modus.eigeneFragenText')}
            symbol={vollversionSymbol.eigeneFragen}
            feld={goldFlaeche}
            symbolFarbe={textAufGold}
            onPress={() => router.push('/eigene-fragen')}
            testID="modus-eigene-fragen"
          />
        ) : (
          <ModusKarte
            titel={t('modus.vollversion')}
            text={t('modus.vollversionText')}
            symbol={symbol.krone}
            feld={goldFlaeche}
            symbolFarbe={textAufGold}
            onPress={() => router.push('/vollversion')}
            testID="modus-vollversion"
          />
        )}
      </View>
    </Bildschirm>
  );
}

const styles = StyleSheet.create({
  // Etwas Luft unter dem Banner „Modus wählen“ (Lars 23.12.2026).
  liste: { gap: abstand.m, paddingTop: abstand.l },
});
