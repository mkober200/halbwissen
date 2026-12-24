import {
  BEKANNT_AB,
  FluechtigerGespieltSpeicher,
  type GespieltDatenbank,
  istBekannt,
  kenntJemandNicht,
  profilVon,
  SqliteGespieltSpeicher,
  hatNeuling,
  VERTRAUT_AB,
  zaehle,
} from './gespielt';

describe('Gespielte Spiele zählen (SPEC 10.2)', () => {
  it('gilt ab zwei Runden als bekannt, und zwar für alle aktuellen Spieler', () => {
    expect(BEKANNT_AB).toBe(2);
    let g = zaehle({}, 'innereUhr', ['Ana', 'Ben']);
    expect(istBekannt(g, 'innereUhr', ['Ana', 'Ben'])).toBe(false);
    g = zaehle(g, 'innereUhr', ['Ana', 'Ben']);
    expect(istBekannt(g, 'innereUhr', ['Ana', 'Ben'])).toBe(true);
    // Ein neuer Spieler: wieder die volle Karte.
    expect(istBekannt(g, 'innereUhr', ['Ana', 'Ben', 'Cem'])).toBe(false);
    expect(istBekannt(g, 'chipturm', ['Ana', 'Ben'])).toBe(false);
    expect(istBekannt(g, 'innereUhr', [])).toBe(false);
  });

  it('Neuling bis zur vierten Runde: Dann steht das Banner länger (Lars 24.12.2026)', () => {
    expect(VERTRAUT_AB).toBe(4);
    let g = zaehle(zaehle({}, 'innereUhr', ['Ana', 'Ben']), 'innereUhr', ['Ana', 'Ben']);
    expect(hatNeuling(g, 'innereUhr', ['Ana', 'Ben'])).toBe(true);
    g = zaehle(zaehle(g, 'innereUhr', ['Ana', 'Ben']), 'innereUhr', ['Ana']);
    expect(hatNeuling(g, 'innereUhr', ['Ana'])).toBe(false);
    expect(hatNeuling(g, 'innereUhr', ['Ana', 'Ben'])).toBe(true);
    g = zaehle(g, 'innereUhr', ['Ben']);
    expect(hatNeuling(g, 'innereUhr', ['ana', 'BEN'])).toBe(false);
  });

  it('zählt jeden Namen als Profil, ohne Groß- und Kleinschreibung', () => {
    expect(profilVon('  Lars ')).toBe('lars');
    const g = zaehle(zaehle({}, 'finale', ['Lars']), 'finale', ['lars']);
    expect(istBekannt(g, 'finale', ['LARS'])).toBe(true);
    // Zwei gleiche Namen in einer Partie zählen einmal.
    expect(zaehle({}, 'finale', ['Mia', 'mia']).mia?.finale).toBe(1);
  });

  it('merkt sich die Zählung im Arbeitsspeicher', async () => {
    const speicher = new FluechtigerGespieltSpeicher();
    await speicher.merke('chipturm', ['Ana']);
    await speicher.merke('chipturm', ['Ana']);
    expect((await speicher.lade()).ana?.chipturm).toBe(2);
  });

  it('schreibt in SQLite mit Hochzählen', async () => {
    const zeilen = new Map<string, number>();
    const db: GespieltDatenbank = {
      getAllAsync: <T>() =>
        Promise.resolve(
          [...zeilen].map(([k, anzahl]) => {
            const [profil, spiel] = k.split('|');
            return { profil, spiel, anzahl } as T;
          }),
        ),
      runAsync: (_sql, profil, spiel) => {
        const k = `${String(profil)}|${String(spiel)}`;
        zeilen.set(k, (zeilen.get(k) ?? 0) + 1);
        return Promise.resolve();
      },
      withTransactionAsync: (aufgabe) => aufgabe(),
    };
    const speicher = new SqliteGespieltSpeicher(db);
    await speicher.merke('wundertuete', ['Ana', 'Ben']);
    await speicher.merke('wundertuete', ['Ana']);
    expect(await speicher.lade()).toEqual({ ana: { wundertuete: 2 }, ben: { wundertuete: 1 } });
  });
});

describe('Erklärvideo vor dem Spiel (DECISIONS.md)', () => {
  it('startet nur, wenn jemand das Spiel noch nie gespielt hat', () => {
    const einmal = zaehle({}, 'reaktion', ['Ana', 'Ben']);
    expect(kenntJemandNicht(einmal, 'reaktion', ['Ana', 'Ben'])).toBe(false);
    expect(kenntJemandNicht(einmal, 'reaktion', ['Ana', 'Ben', 'Cem'])).toBe(true);
    expect(kenntJemandNicht(einmal, 'summen', ['Ana'])).toBe(true);
    expect(kenntJemandNicht(einmal, 'reaktion', [' ana '])).toBe(false);
  });
});
