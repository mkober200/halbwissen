import i18n from '@/i18n';

import { AtkinsonHyperlegible_400Regular } from '@expo-google-fonts/atkinson-hyperlegible/400Regular';
import { AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible/700Bold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import type { ErrorBoundaryProps } from 'expo-router';

import { ladeGespeicherteEinstellungen } from '@/einstellungen/laden';
import { useEinstellungsStore } from '@/einstellungen/store';
import { pruefeInhalteVorab } from '@/content/gebuendelt';
import { richteKaufEin } from '@/kauf';
import { richteLobbyEin } from '@/lobby/einrichten';
import { sperreHochformat } from '@/lobby/ui/querformat';
import { richtePartieDiensteEin } from '@/partie/dienste';
import { ladeKlaenge } from '@/ui/klang';
import { WebRand } from '@/ui/WebRand';
import { HinweisEinblendung } from '@/ui/HinweisEinblendung';
import { ZeitUmEinblendung } from '@/ui/ZeitUmEinblendung';
import { useTheme } from '@/ui/theme';
import { farben as palette, schriftfamilie } from '@/ui/tokens';
import { richteWerbungEin } from '@/werbung';
import { ProbeWerbung } from '@/werbung/ProbeWerbung';
import { WerbeEbene } from '@/werbung/WerbeEbene';

void SplashScreen.preventAutoHideAsync();

/**
 * Notbremse für den Start: Hängt das Laden von Schriften oder Einstellungen (so blieb auf
 * Android in Expo Go der Splash stehen), geht es nach dieser Zeit mit dem weiter, was da ist.
 */
export const START_HOECHSTENS_MS = 6000;

/**
 * Stürzt die Anzeige beim Start ab, zeigt die App den Fehler, statt hinter dem Splash zu hängen.
 * So lässt sich eine Meldung von einem Handy auch ohne Entwicklerwerkzeuge zuordnen.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const hell = palette.hell;
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);
  return (
    <View
      style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: hell.hintergrund }}
      testID="start-fehler"
    >
      <Text style={{ fontSize: 22, fontWeight: '700', color: hell.text, marginBottom: 12 }}>
        {i18n.t('app.startFehlerTitel')}
      </Text>
      <Text style={{ fontSize: 16, color: hell.text, marginBottom: 12 }}>
        {i18n.t('app.startFehlerText')}
      </Text>
      <Text selectable style={{ fontSize: 13, color: hell.textGedaempft, marginBottom: 24 }}>
        {error.message}
      </Text>
      <Text
        accessibilityRole="button"
        onPress={() => void retry()}
        style={{ fontSize: 18, fontWeight: '700', color: hell.text, paddingVertical: 14 }}
      >
        {i18n.t('app.startFehlerNeu')}
      </Text>
    </View>
  );
}

export default function RootLayout() {
  const [schriftenGeladen, schriftFehler] = useFonts({
    [schriftfamilie.titelExtra]: BricolageGrotesque_800ExtraBold,
    [schriftfamilie.titel]: BricolageGrotesque_700Bold,
    [schriftfamilie.text]: AtkinsonHyperlegible_400Regular,
    [schriftfamilie.textFett]: AtkinsonHyperlegible_700Bold,
  });
  const einstellungenGeladen = useEinstellungsStore((zustand) => zustand.geladen);
  const { farben, modus } = useTheme();
  const [notbremse, setNotbremse] = useState(false);
  // Der Splash bleibt stehen, bis Schriften und gespeicherte Einstellungen da sind, höchstens
  // aber START_HOECHSTENS_MS lang.
  const bereit =
    ((schriftenGeladen || schriftFehler !== null) && einstellungenGeladen) || notbremse;

  useEffect(() => {
    const zeit = setTimeout(() => {
      if (!useEinstellungsStore.getState().geladen) {
        console.warn('Start dauert zu lange, die App startet mit dem, was schon geladen ist.');
      }
      setNotbremse(true);
    }, START_HOECHSTENS_MS);
    void ladeGespeicherteEinstellungen();
    richtePartieDiensteEin();
    richteLobbyEin();
    ladeKlaenge();
    return () => clearTimeout(zeit);
  }, []);

  useEffect(() => {
    if (!bereit) return;
    void SplashScreen.hideAsync();
    // Erst nach dem Splash aufs Hochformat sperren: Ein Drehwunsch, solange der Splash steht,
    // kann ihn auf Android festhalten.
    sperreHochformat();
    // Fragen vorab prüfen, Datei für Datei, damit „Spiel starten“ später nicht warten muss.
    // Etwas später, damit das Intro ruhig läuft.
    const vorab = setTimeout(() => void pruefeInhalteVorab(), 2500);
    return () => clearTimeout(vorab);
  }, [bereit]);

  // Kauf und Werbung erst nach den Einstellungen, sonst überschriebe das Laden den Abgleich
  // mit dem Store (DECISIONS.md „Werbung und Vollversion zum Start“).
  useEffect(() => {
    if (!einstellungenGeladen) return;
    // Mit gekaufter Vollversion (z. B. auf einem neuen Handy) soll Googles Werbung gar nicht laden.
    void richteKaufEin().finally(richteWerbungEin);
  }, [einstellungenGeladen]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(farben.hintergrund);
  }, [farben.hintergrund]);

  if (!bereit) return null;

  return (
    <WebRand>
      <StatusBar style={modus === 'dunkel' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: farben.hintergrund },
        }}
      >
        {/* Das letzte Bild des Intros gleicht dem Startbildschirm, darum ohne Überblendung:
            die zeigte kurz einen leeren Bildschirm (DECISIONS.md). */}
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="start" options={{ animation: 'none' }} />
        <Stack.Screen name="einfuehrung" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="spielen" />
        <Stack.Screen name="anleitung" />
        <Stack.Screen name="hausregeln" />
        <Stack.Screen name="ein-handy/index" />
        <Stack.Screen name="ein-handy/neuer-spieler" options={{ presentation: 'modal' }} />
        {/* Während der Partie führt Zurück ins Host-Menü, nie aus der Partie (DECISIONS.md). */}
        <Stack.Screen name="partie" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="lobby/erstellen" />
        <Stack.Screen name="lobby/beitreten" />
        {/* Aus dem Raum führt nur „Raum verlassen“, nie eine Wischgeste. */}
        <Stack.Screen name="lobby/raum" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="join/[code]" options={{ animation: 'none' }} />
      </Stack>
      <ZeitUmEinblendung />
      <HinweisEinblendung />
      <ProbeWerbung />
      <WerbeEbene />
    </WebRand>
  );
}
