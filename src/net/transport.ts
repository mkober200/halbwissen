/**
 * Transport zwischen Oberfläche und Engine (SPEC 18.3). Ein Handy nutzt `LocalTransport`,
 * die Lobby in Phase 3 einen eigenen Transport mit derselben Engine.
 */
import type { PartieAktion, PartieZustand } from '../engine/partie';
import type { Ergebnis } from '../engine/typen';

export type Zuhoerer = (zustand: PartieZustand) => void;

export interface Transport {
  /** Aktueller Stand der Partie. */
  zustand(): PartieZustand;
  /** Schickt eine Absicht an die Engine. Ungültiges ändert nichts und liefert den Grund. */
  senden(aktion: PartieAktion): Ergebnis<PartieZustand>;
  /** Meldet jeden neuen Stand. Gibt eine Funktion zum Abmelden zurück. */
  abonnieren(zuhoerer: Zuhoerer): () => void;
}
