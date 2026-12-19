/**
 * Zufall nur über einen Seed (SPEC 18.3). Der Stand des Generators steht im Partie-Zustand,
 * damit jede Partie reproduzierbar und testbar ist. Verfahren: mulberry32 (32 Bit, schnell,
 * ausreichend gleichmäßig für Spiele).
 */
export class Zufall {
  private stand: number;

  constructor(seed: number) {
    this.stand = seed >>> 0;
  }

  /** Aktueller Stand, zum Zurückschreiben in den Zustand. */
  get seed(): number {
    return this.stand >>> 0;
  }

  /** Gleichverteilte Zahl in [0, 1). */
  zahl(): number {
    this.stand = (this.stand + 0x6d2b79f5) >>> 0;
    let t = this.stand;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Ganze Zahl in [0, anzahl). */
  ganz(anzahl: number): number {
    if (anzahl <= 0) throw new Error('anzahl muss größer als 0 sein');
    return Math.floor(this.zahl() * anzahl);
  }

  /** Ein zufälliges Element. */
  waehle<T>(liste: readonly T[]): T {
    if (liste.length === 0) throw new Error('Leere Liste');
    return liste[this.ganz(liste.length)] as T;
  }

  /** Neue, gemischte Kopie (Fisher-Yates). */
  mischen<T>(liste: readonly T[]): T[] {
    const kopie = [...liste];
    for (let i = kopie.length - 1; i > 0; i -= 1) {
      const j = this.ganz(i + 1);
      [kopie[i], kopie[j]] = [kopie[j] as T, kopie[i] as T];
    }
    return kopie;
  }

  /** Index eines Elements, gezogen nach Gewicht. Gewichte ≤ 0 werden nie gezogen. */
  gewichtet(gewichte: readonly number[]): number {
    const summe = gewichte.reduce((s, g) => s + Math.max(0, g), 0);
    if (summe <= 0) throw new Error('Kein Gewicht größer als 0');
    let ziel = this.zahl() * summe;
    for (let i = 0; i < gewichte.length; i += 1) {
      const g = Math.max(0, gewichte[i] ?? 0);
      if (ziel < g) return i;
      ziel -= g;
    }
    // Rundung: das letzte Element mit Gewicht > 0.
    for (let i = gewichte.length - 1; i >= 0; i -= 1) if ((gewichte[i] ?? 0) > 0) return i;
    return 0;
  }
}
