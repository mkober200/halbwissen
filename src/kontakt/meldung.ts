/**
 * Melden in der Lobby (DECISIONS.md „Melden in der Lobby“, SPEC 15.4/15.5): Wer in einem Raum
 * spielt oder zuschaut, kann den Inhalt der Runde oder einen Mitspieler melden. Die Meldung geht
 * denselben Weg wie das Kontaktformular (`kontakt/<Kennung>/nachrichten`): Nur der Anbieter liest
 * sie in der Firebase-Konsole, höchstens eine Nachricht pro Minute und Gerät.
 *
 * Die Zeilen der Meldung sind ein festes Format für den Anbieter, kein Text für die Spieler. Welcher
 * Inhalt gemeint ist, steht nicht darin: Die Kennungen kennt nur das Handy des Hosts, und sie
 * verraten bei manchen Spielen die Lösung. Spiel, Runde, Raum und der Kommentar reichen zum Finden.
 */
import type { Ergebnis } from '../engine/typen';
import type { Baum } from '../net/firebase/baum';
import { sendeKontakt } from './kontakt';

export const MELDUNG_KOMMENTAR_MAX = 500;

/** Gründe für einen Inhalt (SPEC 15.5). */
export const INHALT_GRUENDE = ['falsch', 'veraltet', 'unpassend', 'tippfehler'] as const;
/** Gründe für einen Mitspieler (Name oder eingegebene Antworten). */
export const SPIELER_GRUENDE = ['beleidigend', 'name', 'antwort', 'anderes'] as const;

export type InhaltGrund = (typeof INHALT_GRUENDE)[number];
export type SpielerGrund = (typeof SPIELER_GRUENDE)[number];

type Gemeinsam = {
  /** Raum-Code, damit sich Meldungen aus derselben Partie zuordnen lassen. */
  raum: string;
  /** Spiel der laufenden Runde, falls gerade eine läuft. */
  spiel: string | null;
  /** Runde, von 1 an gezählt; null außerhalb einer Runde. */
  runde: number | null;
  kommentar: string;
};

export type Meldung =
  | (Gemeinsam & { art: 'inhalt'; grund: InhaltGrund })
  | (Gemeinsam & { art: 'spieler'; grund: SpielerGrund; name: string });

/** Der Text, der beim Anbieter ankommt. */
export function meldungsText(m: Meldung): string {
  const zeilen = [
    `MELDUNG ${m.art === 'inhalt' ? 'Inhalt' : 'Mitspieler'}`,
    `Grund: ${m.grund}`,
    `Raum: ${m.raum}`,
  ];
  if (m.spiel) zeilen.push(`Spiel: ${m.spiel}`);
  if (m.runde !== null) zeilen.push(`Runde: ${m.runde}`);
  if (m.art === 'spieler') zeilen.push(`Gemeldet: ${m.name}`);
  const kommentar = m.kommentar.trim().slice(0, MELDUNG_KOMMENTAR_MAX);
  if (kommentar) zeilen.push(`Kommentar: ${kommentar}`);
  return zeilen.join('\n');
}

/** Schickt die Meldung; Fehler wie beim Kontaktformular (`zu-schnell`, `offline`, …). */
export function sendeMeldung(baum: Baum | null, m: Meldung, app: string): Promise<Ergebnis<null>> {
  return sendeKontakt(baum, meldungsText(m), '', app);
}
