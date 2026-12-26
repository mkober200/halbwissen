import { FluechtigerGesehenSpeicher } from '../content/gesehen';
import { useEinstellungsStore } from '../einstellungen/store';
import { STANDARD_EINSTELLUNGEN } from '../einstellungen/schema';
import { setzeDienste, usePartieStore } from '../partie/store';
import { legePartieAn } from './store';

const spieler = ['Ana', 'Ben', 'Cem', 'Dan', 'Eva'].map((name, i) => ({
  id: `s${i}`,
  name,
  avatar: null,
}));
const einstellungen = { laenge: 'kurz', schwierigkeit: 2, ab18: false } as const;

let seed = 0;
beforeEach(() => {
  const gesehen = new FluechtigerGesehenSpeicher();
  seed = 20;
  setzeDienste({ gesehen: () => Promise.resolve(gesehen), seed: () => (seed += 1) });
  usePartieStore.setState({ verlauf: { letzte: [], vorletzte: [] } });
  useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN });
});

/** Lobby-Test 25.12., A10: Die Revanche brachte dieselben Spiele wieder. */
describe('Lobby: Die Revanche lost andere Spiele aus (SPEC 4.3)', () => {
  const spiele = (e: Awaited<ReturnType<typeof legePartieAn>>) =>
    e.ok ? e.wert.plan.map((p) => p.id).filter((id) => id !== 'finale') : [];

  it('schreibt beim Anlegen auf, welche Spiele die Partie bringt', async () => {
    const eins = spiele(await legePartieAn({ spieler, einstellungen }));
    expect(eins.length).toBeGreaterThan(0);
    expect(usePartieStore.getState().verlauf).toEqual({ letzte: eins, vorletzte: [] });
    const zwei = spiele(await legePartieAn({ spieler, einstellungen }));
    expect(usePartieStore.getState().verlauf).toEqual({ letzte: zwei, vorletzte: eins });
  });

  it('bringt in drei Partien nacheinander deutlich seltener ein Spiel doppelt als ohne Verlauf', async () => {
    const doppelte = async (mitVerlauf: boolean) => {
      let anzahl = 0;
      for (let lauf = 0; lauf < 20; lauf += 1) {
        usePartieStore.setState({ verlauf: { letzte: [], vorletzte: [] } });
        const alle: string[] = [];
        for (let partie = 0; partie < 3; partie += 1) {
          if (!mitVerlauf) usePartieStore.setState({ verlauf: { letzte: [], vorletzte: [] } });
          alle.push(...spiele(await legePartieAn({ spieler, einstellungen })));
        }
        anzahl += alle.length - new Set(alle).size;
      }
      return anzahl;
    };
    const ohne = await doppelte(false);
    const mit = await doppelte(true);
    // Ganz ausgeschlossen ist es nicht: Ein Spiel der letzten Partie kommt mit Gewicht 0,3.
    expect(mit).toBeLessThan(ohne * 0.7);
  });
});
