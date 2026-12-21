import de from '../i18n/de.json';
import { MINISPIELE, SPIEL_IDS } from './index';

/** Die Anleitung nennt jedes Spiel in seiner Säule und stimmt in den Zahlen (neue Spiele!). */
describe('Anleitung: Säulen', () => {
  it('nennt die Gesamtzahl der Minispiele', () => {
    expect(de.anleitung.saeulen.titel).toBe(`${SPIEL_IDS.length} Minispiele in vier Säulen`);
    expect(de.start.saeulenTitel).toBe(de.anleitung.saeulen.titel);
  });

  it('listet jedes Spiel in seiner Säule, mit der richtigen Anzahl', () => {
    for (const saeule of ['wissen', 'bluff', 'soziales', 'skill'] as const) {
      const ids = SPIEL_IDS.filter((id) => MINISPIELE[id].saeule === saeule);
      expect([saeule, de.anleitung.saeulen[saeule]]).toEqual([
        saeule,
        expect.stringContaining(`· ${ids.length} Spiele`),
      ]);
      const liste = de.anleitung.saeulen[`${saeule}Spiele`];
      for (const id of ids) {
        expect([id, liste.includes(de.spiele[id].name)]).toEqual([id, true]);
      }
    }
  });
});
