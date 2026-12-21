/**
 * Neigung im Browser (Web-App, DECISIONS.md „Web-App für Handys ohne App Store“) über das
 * Ereignis `deviceorientation`. Auf dem iPhone liefert Safari erst Werte, wenn der Spieler
 * einmal „Bewegung erlauben“ antippt; ohne Sensor (Computer) zieht man den Chip mit dem Finger.
 */
import type { Neigung, SensorStand } from './neigung';

export type { Neigung, SensorStand } from './neigung';

type Erlaubnis = () => Promise<'granted' | 'denied' | 'default'>;
type Ausrichtung = { beta: number | null; gamma: number | null };
type Fenster = {
  addEventListener?: (art: string, f: (e: Ausrichtung) => void) => void;
  removeEventListener?: (art: string, f: (e: Ausrichtung) => void) => void;
  DeviceOrientationEvent?: { requestPermission?: Erlaubnis };
};

const fenster = globalThis as unknown as Fenster;
const EREIGNIS = 'deviceorientation';

/** Die Erlaubnis gilt, solange die Seite offen ist. */
let erlaubt = false;

function brauchtErlaubnis(): boolean {
  return typeof fenster.DeviceOrientationEvent?.requestPermission === 'function';
}

/** Kommt innerhalb kurzer Zeit ein echter Wert? Computer ohne Sensor melden nichts oder `null`. */
function liefertWerte(wartenMs = 600): Promise<boolean> {
  const { addEventListener, removeEventListener } = fenster;
  if (!addEventListener || !removeEventListener || !fenster.DeviceOrientationEvent) {
    return Promise.resolve(false);
  }
  return new Promise((fertig) => {
    const hoerer = (e: Ausrichtung) => {
      if (e.beta === null || e.gamma === null) return;
      clearTimeout(zeit);
      removeEventListener.call(fenster, EREIGNIS, hoerer);
      fertig(true);
    };
    const zeit = setTimeout(() => {
      removeEventListener.call(fenster, EREIGNIS, hoerer);
      fertig(false);
    }, wartenMs);
    addEventListener.call(fenster, EREIGNIS, hoerer);
  });
}

export async function pruefeSensor(): Promise<SensorStand> {
  if (!fenster.DeviceOrientationEvent) return 'fehlt';
  if (brauchtErlaubnis() && !erlaubt) return 'erlaubnis';
  return (await liefertWerte()) ? 'da' : 'fehlt';
}

/**
 * Fragt nach der Erlaubnis. Muss direkt beim Loslassen eines Tipps aufgerufen werden, sonst
 * zeigt Safari die Frage nicht.
 */
export async function erlaubeSensor(): Promise<boolean> {
  const frage = fenster.DeviceOrientationEvent?.requestPermission;
  if (typeof frage !== 'function') return liefertWerte();
  try {
    erlaubt = (await frage()) === 'granted';
  } catch {
    erlaubt = false;
  }
  return erlaubt && (await liefertWerte(1000));
}

const GRAD = Math.PI / 180;

/** Richtung, in die der Chip rollt: Schwerkraft in Bildschirmrichtung aus den Kippwinkeln. */
export function neigungAusWinkeln(beta: number, gamma: number): Neigung {
  return { x: Math.sin(gamma * GRAD) * Math.cos(beta * GRAD), y: Math.sin(beta * GRAD) };
}

export function aboNeigung(rueckruf: (neigung: Neigung) => void): () => void {
  const { addEventListener, removeEventListener } = fenster;
  if (!addEventListener || !removeEventListener) return () => undefined;
  const hoerer = (e: Ausrichtung) => {
    if (e.beta === null || e.gamma === null) return;
    rueckruf(neigungAusWinkeln(e.beta, e.gamma));
  };
  addEventListener.call(fenster, EREIGNIS, hoerer);
  return () => removeEventListener.call(fenster, EREIGNIS, hoerer);
}
