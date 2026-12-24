import { create } from 'zustand';

import {
  type Einstellungen,
  type EinstellungsSchluessel,
  leseEinstellungen,
  STANDARD_EINSTELLUNGEN,
} from './schema';
import type { EinstellungsSpeicher } from './speicher';

type Zustand = {
  werte: Einstellungen;
  /** true, sobald die gespeicherten Werte geladen sind (oder das Laden aufgegeben wurde). */
  geladen: boolean;
};

export const useEinstellungsStore = create<Zustand>(() => ({
  werte: STANDARD_EINSTELLUNGEN,
  geladen: false,
}));

let speicher: EinstellungsSpeicher | null = null;

/**
 * Lädt die gespeicherten Einstellungen. Schlägt das Laden fehl, startet die App
 * mit den Standardwerten, statt hängen zu bleiben.
 */
export async function ladeEinstellungen(neuerSpeicher: EinstellungsSpeicher): Promise<void> {
  speicher = neuerSpeicher;
  let werte = STANDARD_EINSTELLUNGEN;
  try {
    werte = leseEinstellungen(await neuerSpeicher.lade());
  } catch (fehler) {
    console.warn('Einstellungen konnten nicht geladen werden.', fehler);
  }
  useEinstellungsStore.setState({ werte, geladen: true });
}

/**
 * Die Datenbank war beim Start zu langsam, und die App lief mit `zwischendurch` (nur im
 * Arbeitsspeicher). Jetzt ist sie da: gespeicherte Werte übernehmen; was seitdem geändert wurde,
 * hat Vorrang und wird nachgespeichert.
 */
export async function uebernimmSpaetenSpeicher(
  neu: EinstellungsSpeicher,
  zwischendurch: EinstellungsSpeicher,
): Promise<void> {
  if (speicher !== zwischendurch) return;
  speicher = neu;
  const gespeichert = await neu.lade();
  const geaendert = await zwischendurch.lade();
  if (Object.keys(geaendert).length > 0) await neu.speichere(geaendert as Partial<Einstellungen>);
  useEinstellungsStore.setState({
    werte: leseEinstellungen({ ...gespeichert, ...geaendert }),
    geladen: true,
  });
}

/** Ändert eine Einstellung sofort in der App und speichert sie dauerhaft. */
export async function setzeEinstellung<S extends EinstellungsSchluessel>(
  schluessel: S,
  wert: Einstellungen[S],
): Promise<void> {
  const werte = leseEinstellungen({ ...useEinstellungsStore.getState().werte, [schluessel]: wert });
  useEinstellungsStore.setState({ werte });
  try {
    await speicher?.speichere({ [schluessel]: werte[schluessel] });
  } catch (fehler) {
    console.warn('Einstellung konnte nicht gespeichert werden.', fehler);
  }
}

/** Setzt mehrere Einstellungen auf einmal und speichert sie in einem Schritt. */
export async function setzeEinstellungen(neu: Partial<Einstellungen>): Promise<void> {
  const werte = leseEinstellungen({ ...useEinstellungsStore.getState().werte, ...neu });
  useEinstellungsStore.setState({ werte });
  const geaendert: Record<string, unknown> = {};
  for (const schluessel of Object.keys(neu) as EinstellungsSchluessel[])
    geaendert[schluessel] = werte[schluessel];
  try {
    await speicher?.speichere(geaendert as Partial<Einstellungen>);
  } catch (fehler) {
    console.warn('Einstellungen konnten nicht gespeichert werden.', fehler);
  }
}

/** Liest eine einzelne Einstellung und rendert neu, wenn sie sich ändert. */
export function useEinstellung<S extends EinstellungsSchluessel>(schluessel: S): Einstellungen[S] {
  return useEinstellungsStore((zustand) => zustand.werte[schluessel]);
}
