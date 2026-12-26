/**
 * Lobby: kürzere Spiele, Mindestzahl an Spielern und Prognose (DECISIONS.md „Lobby: kürzere
 * Spiele“ und „Mindestzahl an Spielern pro Spiel“).
 */
import { MINISPIELE, SPIEL_IDS } from '../games';
import { FRAGEN_PRO_SPIELER } from '../games/fachgebiet/logic';
import { glaubstDuMir, sprecherAnzahl } from '../games/glaubstDuMir/logic';
import { durchgaenge } from '../games/innereUhr/logic';
import { personenAnzahl } from '../games/kennstDuMich/logic';
import { fragenAnzahl as schaetzFragen } from '../games/schaetzWette/logic';
import { summen, summerAnzahl } from '../games/summen/logic';
import { fragenAnzahl } from '../games/werVonUns/logic';
import de from '../i18n/de.json';
import { LOBBY_SPIELE } from '../lobby/spiele';
import { dauerSekunden, prognoseMinuten } from './dauer';
import { neuePartie } from './partie';
import { RUNDEN, UMRISSE_FLAGGEN, ZEITSTRAHL } from './scoring';
import { testInhalte } from './simulation';
import { spielerListe } from './testhilfen';
import { Zufall } from './zufall';

describe('Lobby: kürzere Spiele', () => {
  it('spielt in der Lobby weniger Durchgänge als früher, egal wie viele mitspielen', () => {
    for (const n of [3, 5, 8, 12]) {
      expect(durchgaenge(n, 'lobby')).toBe(1);
      expect(fragenAnzahl(n, 'lobby')).toBe(2);
      // Kennst du mich?: jeder einmal im Mittelpunkt (Lars 25.12.2026).
      expect(personenAnzahl(n, 'lobby')).toBe(n);
      // Schätz & Wette hat immer 3 Fragen (DECISIONS.md „Schätz & Wette: wieder 3 Fragen …“),
      // Fachgebiet 3 Fragen pro Spieler.
      expect(schaetzFragen(n, 'lobby')).toBe(3);
      expect(FRAGEN_PRO_SPIELER).toBe(3);
    }
    // Glaubst du mir?: in der Lobby jeder einmal Sprecher, am einen Handy höchstens 4 (Lars 25.12.2026).
    expect([3, 8, 12].map((n) => sprecherAnzahl(n, 'lobby'))).toEqual([3, 8, 12]);
    expect([3, 4, 8].map((n) => sprecherAnzahl(n, 'einHandy'))).toEqual([3, 4, 4]);
    // Summen: etwa die Hälfte summt (DECISIONS.md „Summen: mehr Summer bei mehr Spielern“).
    expect([3, 5, 8, 12].map((n) => summerAnzahl(n, 'lobby'))).toEqual([2, 3, 4, 5]);
    expect([summerAnzahl(8, 'einHandy'), summerAnzahl(2, 'einHandy')]).toEqual([4, 2]);
    expect(ZEITSTRAHL.zuegeLobby).toBe(7);
    expect(UMRISSE_FLAGGEN.lobbyBilder).toBe(6);
  });

  it('hat in der Lobby zu sechst 6 verschiedene Sprecher und 3 Summer', () => {
    const spieler = spielerListe(6);
    const inhalte = testInhalte();
    const zufall = new Zufall(3);
    const g = glaubstDuMir.start(
      { spieler, modus: 'lobby' },
      inhalte('glaubstDuMir', glaubstDuMir.inhaltsbedarf(6, 'lobby'), new Set(), zufall) as never,
      zufall,
    );
    expect(new Set(g.runden.map((r) => r.sprecher)).size).toBe(6);
    const s = summen.start(
      { spieler, modus: 'lobby' },
      inhalte('summen', summen.inhaltsbedarf(6, 'lobby'), new Set(), zufall) as never,
      zufall,
    );
    expect(s.summer).toHaveLength(3);
  });

  it('schätzt jedes Spiel in der Lobby auf höchstens 4 Minuten, fast unabhängig von der Spielerzahl', () => {
    for (const id of LOBBY_SPIELE) {
      for (const n of [3, 6, 12]) {
        // Ich trau mir das zu: Geboten wird reihum und geliefert 90 Sekunden lang (Wunsch des
        // Nutzers), bei vielen Spielern bis etwa 5,5 Minuten.
        // Summen: Mit mehr Spielern summen mehr, mit 5 Summern à 30 s etwa 5 Minuten.
        // Erfundene Wahrheit: Jeder erfindet zu seinem eigenen Wort, und alle Wörter werden
        // durchgegangen (Wunsch des Nutzers 25.12.2026), zu zwölft etwa 9 Minuten.
        // Kennst du mich?: Jeder steht einmal im Mittelpunkt (Lars 25.12.2026).
        const hoechstens =
          id === 'ichTrauMirDasZu'
            ? 330
            : id === 'summen'
              ? 300
              : id === 'erfundeneWahrheit'
                ? 45 + n * 40 + 30
                : id === 'kennstDuMich'
                  ? n * 40 + 30
                  : id === 'glaubstDuMir'
                    ? n * 50 + 30
                    : 240;
        expect([id, dauerSekunden(id, 'lobby', n) <= hoechstens]).toEqual([id, true]);
      }
      // Nur wo einer nach dem anderen dran ist, zählt die Spielerzahl.
      const reihum = [
        'topZehn',
        'knappDaneben',
        'reaktion',
        'ichTrauMirDasZu',
        'summen',
        'erfundeneWahrheit',
        'kennstDuMich',
        'glaubstDuMir',
      ];
      // Einer Meinung hat ab 6 Spielern nur 2 Fragen (DECISIONS.md „Einer Meinung: Lobby ab 6
      // Spielern 2 Fragen“), wird mit mehr Spielern also kürzer.
      if (id === 'einerMeinung') {
        expect(dauerSekunden(id, 'lobby', 12)).toBeLessThan(dauerSekunden(id, 'lobby', 4));
      } else if (!reihum.includes(id)) {
        expect([id, dauerSekunden(id, 'lobby', 12)]).toEqual([id, dauerSekunden(id, 'lobby', 4)]);
      }
    }
  });

  it('sagt für die Lobby etwa 15, 20 und 25 Minuten voraus, kürzer als auf einem Handy', () => {
    for (const n of [3, 5, 8, 12]) {
      const lobby = (['kurz', 'normal', 'lang'] as const).map((l) =>
        prognoseMinuten(l, 'lobby', n, LOBBY_SPIELE),
      );
      // Geschätzt, nicht gemessen: Mit jedem neuen Spiel verschiebt sich der Schnitt etwas.
      // Seit 22.12.2026 Kurz 6, Normal 8, Lang 10 Runden (Lars). Seit dem neuen Finale mit drei
      // Fragen und der Zeitliste 10e etwa 5 Minuten mehr. Seit Kennst du mich?, Glaubst du mir? und
      // Erfundene Wahrheit jeden einmal drannehmen (25.12.2026), dauert es zu zwölft etwas länger.
      expect([15, 20, 25]).toContain(lobby[0]);
      expect([20, 25, 30]).toContain(lobby[1]);
      expect([25, 30, 35]).toContain(lobby[2]);
      expect(prognoseMinuten('normal', 'einHandy', n)).toBeGreaterThan(lobby[1]!);
    }
  });
});

describe('Mindestzahl an Spielern pro Spiel', () => {
  const AB_VIER = ['einerMeinung', 'exot', 'handAufsHerz', 'werVonUns'];

  it('lost „Wer von uns …?“, „Ganz ehrlich“, Exot und Einer Meinung erst ab 4 Spielern aus', () => {
    expect(SPIEL_IDS.filter((id) => MINISPIELE[id].minSpieler > 3).sort()).toEqual(AB_VIER);
    // Kein Spiel verlangt mehr als 4.
    expect(SPIEL_IDS.every((id) => MINISPIELE[id].minSpieler <= 4)).toBe(true);
    for (const modus of ['einHandy', 'lobby'] as const) {
      const gesehen = { drei: new Set<string>(), vier: new Set<string>() };
      for (let seed = 1; seed <= 60; seed += 1) {
        for (const [name, anzahl] of [
          ['drei', 3],
          ['vier', 4],
        ] as const) {
          const partie = neuePartie({
            modus,
            laenge: 'lang',
            spieler: spielerListe(anzahl),
            seed,
            inhalte: testInhalte(),
            joker: false,
          });
          if (!partie.ok) throw new Error(partie.grund);
          for (const p of partie.wert.plan) gesehen[name].add(p.id);
          // Auch zu dritt reicht es für eine lange Partie.
          expect(partie.wert.plan).toHaveLength(RUNDEN.lang);
        }
      }
      expect(AB_VIER.filter((id) => gesehen.drei.has(id))).toEqual([]);
      expect(AB_VIER.filter((id) => gesehen.vier.has(id))).toEqual(AB_VIER);
    }
  });

  it('lässt zu dritt genug Spiele für jede Länge, auch in der Lobby', () => {
    const zuDritt = (ids: readonly string[]) =>
      ids.filter((id) => MINISPIELE[id as keyof typeof MINISPIELE].minSpieler <= 3);
    // Eine lange Partie braucht 14 Spiele und das Finale.
    expect(zuDritt(SPIEL_IDS).length).toBeGreaterThanOrEqual(18);
    expect(zuDritt(LOBBY_SPIELE).length).toBeGreaterThanOrEqual(RUNDEN.lang - 1);
    // Mindestens vier Spiele in Reserve, damit das Veto auch zu dritt ein neues Spiel bringt.
    expect(zuDritt(SPIEL_IDS).length - (RUNDEN.lang - 1)).toBeGreaterThanOrEqual(4);
  });

  it('nennt in der Anleitung jedes Spiel, das erst ab 4 Spielern kommt, und wie viele bleiben', () => {
    const text = de.anleitung.modi.p1;
    for (const id of AB_VIER) {
      expect([id, text.includes(de.spiele[id as 'exot'].name)]).toEqual([id, true]);
    }
    expect(text).toContain('erst ab 4 Spielern');
    const zuDritt = SPIEL_IDS.filter((id) => MINISPIELE[id].minSpieler <= 3).length;
    expect(text).toContain(`Zu dritt bleiben ${zuDritt} Spiele`);
  });
});
