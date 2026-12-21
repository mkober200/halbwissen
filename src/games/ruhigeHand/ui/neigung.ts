/**
 * Neigung des Handys für Ruhige Hand, in Bildschirmrichtung (x nach rechts, y nach unten, je
 * etwa −1 bis 1). In der App über den Beschleunigungssensor; die Web-App hat eine eigene
 * Fassung (`neigung.web.ts`).
 */
import { Accelerometer } from 'expo-sensors';
import { Platform } from 'react-native';

/** `da`: Sensor liefert Werte. `erlaubnis`: erst nach einem Tipp auf „Bewegung erlauben“ (iPhone im Browser). */
export type SensorStand = 'da' | 'fehlt' | 'erlaubnis';

export type Neigung = { x: number; y: number };

export async function pruefeSensor(): Promise<SensorStand> {
  try {
    const ja = await Accelerometer.isAvailableAsync();
    // Manche Geräte melden einen Sensor, liefern aber nichts: Abo einmal ausprobieren.
    if (ja) Accelerometer.addListener(() => undefined).remove();
    return ja ? 'da' : 'fehlt';
  } catch {
    return 'fehlt';
  }
}

/** In der App ist keine Erlaubnis nötig. */
export function erlaubeSensor(): Promise<boolean> {
  return Promise.resolve(true);
}

export function aboNeigung(rueckruf: (neigung: Neigung) => void): () => void {
  Accelerometer.setUpdateInterval(16);
  // iOS meldet die Schwerkraft, Android die Gegenkraft: Vorzeichen angleichen.
  const vz = Platform.OS === 'android' ? -1 : 1;
  const abo = Accelerometer.addListener(({ x, y }) => rueckruf({ x: vz * x, y: -vz * y }));
  return () => abo.remove();
}
