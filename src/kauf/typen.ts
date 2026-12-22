/** Wie ein Kaufversuch ausging. */
export type KaufErgebnis = 'gekauft' | 'ausstehend' | 'abgebrochen' | 'fehler';

/**
 * Verbindung zum Store für die Vollversion (DECISIONS.md „Werbung und Vollversion zum Start“).
 * In der echten App spricht sie mit App Store bzw. Google Play (expo-iap). In Expo Go und im
 * Browser gibt es keinen Store, dort läuft ein Probe-Kauf, der nichts kostet.
 */
export type KaufDienst = {
  art: 'store' | 'probe' | 'keiner';
  /**
   * Verbindet sich mit dem Store und meldet über `onBesitz`, ob die Vollversion gekauft ist:
   * beim Start, nach einem Kauf und nach einem späteren Abschluss (z. B. Barzahlung).
   */
  start(onBesitz: (hat: boolean) => void): Promise<void>;
  /** Der Preis so, wie der Store ihn anzeigt (z. B. „4,99 €“), oder null, wenn unbekannt. */
  preis(): Promise<string | null>;
  kaufe(): Promise<KaufErgebnis>;
  /** Käufe wiederherstellen. true/false = gefunden oder nicht, null = Store nicht erreichbar. */
  wiederherstellen(): Promise<boolean | null>;
};
