import { neuePartie, reducePartie, rundenlogik, type RundenId } from './partie';
import {
  bonusPosten,
  buendele,
  gedeckelterPosten,
  postenAbweichung,
  postenSumme,
  siegerwettenPosten,
  staffelPosten,
  wettPosten,
} from './posten';
import { werteWetten } from './scoring';
import { werteSiegerwetten } from './siegerwette';
import { pruefePosten, testInhalte, waehleAktion } from './simulation';
import { werteStaffel } from './staffel';
import type { Modus } from './typen';
import { Zufall } from './zufall';

describe('Posten: Bausteine', () => {
  it('Siegerwetten: gewonnen, verloren und Gleichstand ergeben dieselben Chips wie die Wertung', () => {
    const wetten = {
      a: { auf: 'x', einsatz: 100 },
      b: { auf: 'y', einsatz: 50 },
      c: { auf: 'z', einsatz: 30 },
      d: null,
      e: { auf: null, einsatz: 0 },
    };
    // Sieger x.
    const posten = siegerwettenPosten(wetten, ['x']);
    expect(posten).toEqual({
      a: [{ art: 'wetteGewonnen', betrag: 100, ziel: 'x' }],
      b: [{ art: 'wetteVerloren', betrag: -50, ziel: 'y' }],
      c: [{ art: 'wetteVerloren', betrag: -30, ziel: 'z' }],
    });
    expect(postenAbweichung(werteSiegerwetten(wetten, ['x']), posten)).toBeNull();
    // Gleichstand x und y: Einsatz zurück für a und b, c verliert.
    const gleich = siegerwettenPosten(wetten, ['x', 'y']);
    expect(gleich.a).toEqual([{ art: 'wetteZurueck', betrag: 0, ziel: 'x' }]);
    expect(gleich.b).toEqual([{ art: 'wetteZurueck', betrag: 0, ziel: 'y' }]);
    expect(postenAbweichung(werteSiegerwetten(wetten, ['x', 'y']), gleich)).toBeNull();
  });

  it('Wetten ohne Ziel (Glaub ich / Glaub ich nicht)', () => {
    const eintraege = [
      { spieler: 'a', einsatz: 40, richtig: true },
      { spieler: 'b', einsatz: 20, richtig: false },
      { spieler: 'c', einsatz: 0, richtig: false },
    ];
    const posten = wettPosten(eintraege);
    expect(posten).toEqual({
      a: [{ art: 'wetteGewonnen', betrag: 40 }],
      b: [{ art: 'wetteVerloren', betrag: -20 }],
    });
    expect(postenAbweichung(werteWetten(eintraege), posten)).toBeNull();
  });

  it('Plätze aus der Staffel, Boni ohne Nullen', () => {
    const staffel = werteStaffel(
      { a: 1, b: 2, c: 3, d: 4, e: 5 },
      { sieger: 150, kleinerBesser: true, spielerzahl: 5 },
    );
    expect(staffelPosten(staffel)).toEqual({
      a: [{ art: 'platz', betrag: 150, anzahl: 1 }],
      b: [{ art: 'platz', betrag: 90, anzahl: 2 }],
      c: [{ art: 'platz', betrag: 45, anzahl: 3 }],
    });
    expect(bonusPosten({ a: 0, b: 50 }, 'richtigerTipp')).toEqual({
      b: [{ art: 'richtigerTipp', betrag: 50 }],
    });
  });

  it('Deckel: Abzug bis zum Höchstwert, Summe stimmt', () => {
    expect(gedeckelterPosten({ art: 'reingelegt', betrag: 200, anzahl: 2 }, 300)).toHaveLength(1);
    const posten = gedeckelterPosten({ art: 'reingelegt', betrag: 400, anzahl: 4 }, 300);
    expect(posten[1]).toEqual({ art: 'hoechstens', betrag: -100, anzahl: 300 });
    expect(postenSumme(posten)).toBe(300);
  });

  it('bündelt gleiche Posten und zählt mit', () => {
    expect(
      buendele([
        { art: 'platz', betrag: 100, anzahl: 1 },
        { art: 'platz', betrag: 60, anzahl: 2 },
        { art: 'platz', betrag: 100, anzahl: 1 },
      ]),
    ).toEqual([
      { art: 'platz', betrag: 200, anzahl: 1, mal: 2 },
      { art: 'platz', betrag: 60, anzahl: 2 },
    ]);
  });

  it('meldet den Spieler, bei dem Posten und Chips nicht passen', () => {
    expect(postenAbweichung({ a: 50 }, { a: [{ art: 'treffer', betrag: 50 }] })).toBeNull();
    expect(postenAbweichung({ a: 50 }, {})).toBe('a');
    expect(postenAbweichung({}, { b: [{ art: 'treffer', betrag: 20 }] })).toBe('b');
    expect(postenAbweichung({ c: 0 }, null)).toBeNull();
  });
});

describe('Posten in echten Partien', () => {
  it('jedes Spiel liefert Posten, die genau seine Chips ergeben (Ein Handy und Lobby)', () => {
    const geprueft = new Set<string>();
    for (let seed = 1; seed <= 160; seed += 1) {
      const zufall = new Zufall(seed);
      const modus: Modus = seed % 2 === 0 ? 'lobby' : 'einHandy';
      const n = 4 + (seed % 9);
      let zaehler = 0;
      const naechsteId = () => `b${(zaehler += 1)}`;
      const start = neuePartie({
        modus,
        laenge: 'lang',
        spieler: Array.from({ length: n }, () => {
          const id = naechsteId();
          return { id, name: `Bot ${id}`, avatar: null };
        }),
        seed,
        inhalte: testInhalte(),
      });
      if (!start.ok) throw new Error(start.grund);
      let z = start.wert;
      for (let schritt = 0; schritt < 20_000 && z.phase !== 'endstand'; schritt += 1) {
        const aktion = waehleAktion(z, zufall, naechsteId);
        expect(pruefePosten(z, aktion)).toBeNull();
        if (aktion.typ === 'runde' && z.runde && z.phase === 'spiel') {
          const logik = rundenlogik(z.runde.id);
          const r = logik.reduce(z.runde.zustand, aktion.aktion, {
            spieler: z.spieler,
            chips: Object.fromEntries(z.spieler.map((s) => [s.id, s.chips])),
          });
          if (r.ok && Object.values(r.wert.chips ?? {}).some((c) => c !== 0)) {
            geprueft.add(`${z.runde.id}`);
          }
        }
        const neu = reducePartie(z, aktion);
        if (neu.ok) z = neu.wert;
      }
    }
    const alle: RundenId[] = [
      'schaetzWette',
      'werVonUns',
      'innereUhr',
      'glaubstDuMir',
      'handAufsHerz',
      'fachgebiet',
      'kennstDuMich',
      'hoeherOderTiefer',
      'wundertuete',
      'chipturm',
      'reaktion',
      'merkDirDas',
      'buchstabensalat',
      'ruhigeHand',
      'zeitstrahl',
      'summen',
      'geraeuschemacher',
      'umrisseFlaggen',
      'topZehn',
      'knappDaneben',
      'exot',
      'erfundeneWahrheit',
      'einerMeinung',
      'fuenfHinweise',
      'finale',
    ];
    expect(alle.filter((id) => !geprueft.has(id))).toEqual([]);
  });
});
