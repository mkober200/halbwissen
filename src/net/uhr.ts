/**
 * Die Uhr der Lobby-Sitzungen. Im Spiel die echte Zeit; in Tests eine, die man von Hand
 * vorstellt, damit Timer, Herzschlag und Host-Wechsel ohne Warten prüfbar sind.
 */
export interface Uhr {
  jetzt(): number;
  /** Ruft `aufgabe` nach `ms` Millisekunden auf. Gibt eine Funktion zum Abbrechen zurück. */
  nach(ms: number, aufgabe: () => void): () => void;
}

export const echteUhr: Uhr = {
  jetzt: () => Date.now(),
  nach: (ms, aufgabe) => {
    const zeit = setTimeout(aufgabe, ms);
    return () => clearTimeout(zeit);
  },
};

/** Uhr für Tests: Die Zeit vergeht nur mit `vor(ms)`. */
export class TestUhr implements Uhr {
  private zeit = 1_000_000;
  private naechste = 0;
  private geplant: { id: number; wann: number; aufgabe: () => void }[] = [];

  jetzt(): number {
    return this.zeit;
  }

  nach(ms: number, aufgabe: () => void): () => void {
    const id = (this.naechste += 1);
    this.geplant.push({ id, wann: this.zeit + Math.max(0, ms), aufgabe });
    return () => {
      this.geplant = this.geplant.filter((g) => g.id !== id);
    };
  }

  /** Stellt die Uhr vor und führt alles aus, was bis dahin fällig wird, in der Reihenfolge der Zeit. */
  vor(ms: number, zwischendurch: () => void = () => {}): void {
    const ziel = this.zeit + ms;
    for (;;) {
      const faellig = this.geplant
        .filter((g) => g.wann <= ziel)
        .sort((a, b) => a.wann - b.wann || a.id - b.id)[0];
      if (!faellig) break;
      this.geplant = this.geplant.filter((g) => g.id !== faellig.id);
      this.zeit = Math.max(this.zeit, faellig.wann);
      faellig.aufgabe();
      zwischendurch();
    }
    this.zeit = ziel;
    zwischendurch();
  }

  /** Wann der nächste Timer fällig ist; null ohne Timer. */
  naechsteFaellig(): number | null {
    return this.geplant.length > 0 ? Math.min(...this.geplant.map((g) => g.wann)) : null;
  }
}
