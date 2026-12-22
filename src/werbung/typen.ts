/**
 * Werbung nach der Partie (DECISIONS.md „Werbung und Vollversion zum Start“): ein Vollbild nach
 * der Siegerehrung, nie während einer Partie, nie mit Vollversion.
 */
export type WerbeDienst = {
  art: 'admob' | 'probe' | 'keine';
  /** Holt die Einwilligung (EU) und lädt die erste Werbung vor. */
  start(): Promise<void>;
  /**
   * Zeigt die vorgeladene Werbung. Fertig, wenn sie geschlossen ist oder keine bereitstand.
   * `true`: eine Werbung lief; `false`: keine (meist offline), dann kommt die eigene Werbung.
   */
  zeige(): Promise<boolean>;
  /** Googles Fenster, um die Einwilligung zu ändern oder zu widerrufen (Einstellungen). */
  zeigeDatenschutzAuswahl(): Promise<void>;
};
