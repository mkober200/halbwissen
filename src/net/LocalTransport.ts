/** Ein Handy: Aktionen gehen direkt an die Engine auf diesem Gerät. */
import { type PartieAktion, type PartieZustand, reducePartie } from '../engine/partie';
import type { Ergebnis } from '../engine/typen';
import type { Transport, Zuhoerer } from './transport';

export class LocalTransport implements Transport {
  private stand: PartieZustand;
  private readonly zuhoerer = new Set<Zuhoerer>();

  constructor(start: PartieZustand) {
    this.stand = start;
  }

  zustand(): PartieZustand {
    return this.stand;
  }

  senden(aktion: PartieAktion): Ergebnis<PartieZustand> {
    const ergebnis = reducePartie(this.stand, aktion);
    if (ergebnis.ok) {
      this.stand = ergebnis.wert;
      for (const zuhoerer of this.zuhoerer) zuhoerer(this.stand);
    }
    return ergebnis;
  }

  abonnieren(zuhoerer: Zuhoerer): () => void {
    this.zuhoerer.add(zuhoerer);
    return () => {
      this.zuhoerer.delete(zuhoerer);
    };
  }
}
