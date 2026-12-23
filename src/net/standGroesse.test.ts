import { ladeGebuendeltePools } from '../content/gebuendelt';
import { inhaltsQuelle } from '../content/ziehen';
import { neuePartie, reducePartie } from '../engine/partie';
import { oeffentlicheSicht } from '../engine/sicht';
import { waehleAktion } from '../engine/simulation';
import { Zufall } from '../engine/zufall';
import type { SpielId } from '../engine/typen';

/** Grenze für `oeffentlich/stand` in firebase/database.rules.json (Zeichen). */
const GRENZE = 400_000;

/**
 * Der Stand, den der Host an alle schickt, muss auch bei einem Spiel am Stück über die meisten
 * Runden unter der Grenze der Datenbank bleiben. Sonst lehnt Firebase ihn ab und die Handys der
 * anderen bleiben stehen (Fund der Gesamtprüfung 23.12.2026: Umrisse & Flaggen bis 12 MB,
 * Ich trau mir das zu bis 470 KB, weil spätere Bilder und Themen den Stand aufblähten).
 */
describe('Größe des Lobby-Stands mit echten Inhalten', () => {
  const pools = ladeGebuendeltePools({ vollversion: true } as never);
  it.each<SpielId>(['umrisseFlaggen', 'ichTrauMirDasZu'])(
    '%s am Stück, 12 Spieler, 25 Runden',
    (spiel) => {
      let groesster = 0;
      for (const schwierigkeit of [1, 2] as const) {
        const zufall = new Zufall(7);
        let k = 0;
        const id = () => `p${(k += 1)}`;
        const spieler = Array.from({ length: 12 }, () => {
          const s = id();
          return { id: s, name: s, avatar: null };
        });
        const start = neuePartie({
          modus: 'lobby',
          laenge: 'normal',
          spieler,
          seed: 7,
          inhalte: inhaltsQuelle(pools, {}, { schwierigkeit, ab18: false }),
          schwierigkeit,
          joker: false,
          nurSpiele: [spiel],
          runden: 25,
          finale: false,
        });
        if (!start.ok) throw new Error(start.grund);
        let z = start.wert;
        for (let i = 0; i < 40_000 && z.phase !== 'endstand'; i += 1) {
          const aktion = waehleAktion(z, zufall, id);
          // Bis zum Ende spielen, damit das ganze Spiel am Stück durchläuft.
          if (aktion.typ === 'beenden' || aktion.typ === 'spielerEntfernen') continue;
          const r = reducePartie(z, aktion);
          if (!r.ok) continue;
          z = r.wert;
          const laenge = JSON.stringify({ t: 'stand', partie: oeffentlicheSicht(z) }).length;
          groesster = Math.max(groesster, laenge);
        }
      }
      expect(groesster).toBeGreaterThan(0);
      expect(groesster).toBeLessThan(GRENZE);
    },
  );
});
