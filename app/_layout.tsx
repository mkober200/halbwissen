import '@/i18n';

import { AtkinsonHyperlegible_400Regular } from '@expo-google-fonts/atkinson-hyperlegible/400Regular';
import { AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible/700Bold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';

import { ladeGespeicherteEinstellungen } from '@/einstellungen/laden';
import { useEinstellungsStore } from '@/einstellungen/store';
import { richteKaufEin } from '@/kauf';
import { richteLobbyEin } from '@/lobby/einrichten';
import { sperreHochformat } from '@/lobby/ui/querformat';
import { richtePartieDiensteEin } from '@/partie/dienste';
import { ladeKlaenge } from '@/ui/klang';
import { WebRand } from '@/ui/WebRand';
import { ZeitUmEinblendung } from '@/ui/ZeitUmEinblendung';
import { useTheme } from '@/ui/theme';
import { schriftfamilie } from '@/ui/tokens';
import { richteWerbungEin } from '@/werbung';
import { ProbeWerbung } from '@/werbung/ProbeWerbung';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [schriftenGeladen, schriftFehler] = useFonts({
    [schriftfamilie.titelExtra]: BricolageGrotesque_800ExtraBold,
    [schriftfamilie.titel]: BricolageGrotesque_700Bold,
    [schriftfamilie.text]: AtkinsonHyperlegible_400Regular,
    [schriftfamilie.textFett]: AtkinsonHyperlegible_700Bold,
  });
  const einstellungenGeladen = useEinstellungsStore((zustand) => zustand.geladen);
  const { farben, modus } = useTheme();
  // Der Splash bleibt stehen, bis Schriften und gespeicherte Einstellungen da sind.
  const bereit = (schriftenGeladen || schriftFehler !== null) && einstellungenGeladen;

  useEffect(() => {
    void ladeGespeicherteEinstellungen();
    sperreHochformat();
    richtePartieDiensteEin();
    richteLobbyEin();
    ladeKlaenge();
  }, []);

  useEffect(() => {
    if (bereit) void SplashScreen.hideAsync();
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
      <ProbeWerbung />
    </WebRand>
  );
}
