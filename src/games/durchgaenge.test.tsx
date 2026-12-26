import '@/i18n';

import { render, screen } from '@testing-library/react-native';

import type { Durchgang } from '@/engine/minispiel';
import { chipsVon, durchgangDerRunde, neuePartie, reducePartie } from '@/engine/partie';
import type { PartieZustand } from '@/engine/partie';
import { oeffentlicheSicht } from '@/engine/sicht';
import { testInhalte } from '@/engine/simulation';
import type { Modus, SpielId } from '@/engine/typen';
import { Zufall } from '@/engine/zufall';
import { mitErstemSpiel } from '@/net/testwelt';
import { DurchgangZeile } from '@/partie/ui/DurchgangZeile';
import { SpielkartenAnsicht } from '@/partie/ui/SpielkartenAnsicht';

import { durchgaengeFuer } from './durchgaenge';
import { MINISPIELE, SPIEL_IDS } from '.';

function starte(id: SpielId, modus: Modus, anzahl: number, seed: number): PartieZustand {
  const spieler = Array.from({ length: anzahl }, (_, i) => ({
    id: `s${i + 1}`,
    name: `Spieler ${i + 1}`,
    avatar: null,
  }));
  const neu = neuePartie({
    modus,
    laenge: 'kurz',
    spieler,
    seed,
    inhalte: testInhalte(),
    joker: false,
  });
  if (!neu.ok) throw new Error(neu.grund);
  const los = reducePartie(mitErstemSpiel(neu.wert, id), { typ: 'losGehts' });
  if (!los.ok) throw new Error(los.grund);
  return los.wert;
}

/** Spielt das erste Spiel mit Bots zu Ende und sammelt, was die Kopfzeile dabei zeigt. */
function verlauf(id: SpielId, modus: Modus, anzahl: number, seed: number): (Durchgang | null)[] {
  const zufall = new Zufall(seed * 17 + 3);
  let z = starte(id, modus, anzahl, seed);
  const gesehen: (Durchgang | null)[] = [];
  for (let i = 0; i < 5000 && z.phase === 'spiel' && z.runde?.id === id; i += 1) {
    const d = durchgangDerRunde(z);
    gesehen.push(d);
    // Die Lobby schickt allen Handys dasselbe.
    expect(oeffentlicheSicht(z).runde?.durchgang ?? null).toEqual(d);
    const kontext = { spieler: z.spieler, chips: chipsVon(z.spieler) };
    const aktion = MINISPIELE[id].zufallsAktion(z.runde.zustand as never, kontext, zufall);
    const weiter = reducePartie(z, { typ: 'runde', aktion });
    if (weiter.ok) z = weiter.wert;
  }
  // Das Spiel ist wirklich zu Ende gespielt.
  expect(z.phase === 'spiel' && z.runde?.id === id).toBe(false);
  return gesehen;
}

const MIT_DURCHGANG = SPIEL_IDS.filter((id) => MINISPIELE[id].durchgang);

describe('Durchgänge im Spiel (DECISIONS.md „Durchgänge im Spiel“)', () => {
  it('gibt es für alle Spiele, in denen alle denselben Durchgang spielen', () => {
    expect([...MIT_DURCHGANG].sort()).toEqual(
      [
        'einerMeinung',
        'geraeuschemacher',
        'erfundeneWahrheit',
        'exot',
        'fuenfHinweise',
        'glaubstDuMir',
        'halbeHalbe',
        'handAufsHerz',
        'ichTrauMirDasZu',
        'innereUhr',
        'kennstDuMich',
        'reaktion',
        'schaetzWette',
        'summen',
        'umrisseFlaggen',
        'werVonUns',
        'wundertuete',
      ].sort(),
    );
  });

  describe.each(MIT_DURCHGANG)('%s', (id) => {
    it.each(['einHandy', 'lobby'] as const)(
      'zählt im Modus %s von 1 bis zur Anzahl, ohne zurückzuspringen',
      (modus) => {
        for (const anzahl of [4, 6]) {
          const gesehen = verlauf(id, modus, anzahl, anzahl + 1);
          expect(gesehen.length).toBeGreaterThan(0);
          const mit = gesehen.filter((d): d is Durchgang => d !== null);
          // Ein einziger Durchgang: Dann steht oben nichts.
          if (mit.length === 0) continue;
          expect(mit.length).toBe(gesehen.length);
          const gesamt = mit[0]!.anzahl;
          expect(gesamt).toBeGreaterThan(1);
          expect(mit[0]!.nummer).toBe(1);
          let vorher = 1;
          for (const d of mit) {
            expect(d.anzahl).toBe(gesamt);
            expect(d.nummer).toBeGreaterThanOrEqual(vorher);
            expect(d.nummer).toBeLessThanOrEqual(vorher + 1);
            vorher = d.nummer;
          }
          expect(vorher).toBe(gesamt);
          // Dieselbe Zahl wie auf der Spielkarte.
          const karte = durchgaengeFuer(id, anzahl, modus);
          if (karte) expect(gesamt).toBe(karte.anzahl);
        }
      },
    );
  });

  it('zeigt außerhalb eines Spiels nichts', () => {
    const spieler = ['Ada', 'Ben', 'Cem'].map((name, i) => ({ id: `s${i}`, name, avatar: null }));
    const neu = neuePartie({
      modus: 'einHandy',
      laenge: 'kurz',
      spieler,
      seed: 5,
      inhalte: testInhalte(),
      joker: false,
    });
    if (!neu.ok) throw new Error(neu.grund);
    expect(neu.wert.phase).not.toBe('spiel');
    expect(durchgangDerRunde(neu.wert)).toBeNull();
  });

  it('steht als Zeile im Kopfschild', async () => {
    const { rerender } = await render(
      <DurchgangZeile durchgang={{ art: 'fragen', nummer: 2, anzahl: 3 }} />,
    );
    expect(screen.getByTestId('partie-durchgang')).toHaveTextContent('Frage 2 von 3');
    await rerender(<DurchgangZeile durchgang={{ art: 'sprecher', nummer: 1, anzahl: 4 }} />);
    expect(screen.getByTestId('partie-durchgang')).toHaveTextContent('Sprecher 1 von 4');
    await rerender(<DurchgangZeile durchgang={{ art: 'durchgaenge', nummer: 3, anzahl: 3 }} />);
    expect(screen.getByTestId('partie-durchgang')).toHaveTextContent('Durchgang 3 von 3');
    await rerender(<DurchgangZeile durchgang={null} />);
    expect(screen.queryByTestId('partie-durchgang')).toBeNull();
    // Solange alle gleichzeitig schreiben, bleibt die Zeile leer (Lobby-Test 25.12., B6).
    await rerender(
      <DurchgangZeile durchgang={{ art: 'begriffe', nummer: 1, anzahl: 3, still: true }} />,
    );
    expect(screen.queryByTestId('partie-durchgang')).toBeNull();
  });
});

describe('Durchgänge auf der Spielkarte (DECISIONS.md „Zweite Testrunde“)', () => {
  it('nennt die Zahl passend zu Spielerzahl und Modus', () => {
    expect(durchgaengeFuer('werVonUns', 4, 'einHandy')).toEqual({ art: 'fragen', anzahl: 3 });
    expect(durchgaengeFuer('werVonUns', 6, 'einHandy')).toEqual({ art: 'fragen', anzahl: 2 });
    expect(durchgaengeFuer('werVonUns', 10, 'einHandy')).toEqual({ art: 'fragen', anzahl: 1 });
    expect(durchgaengeFuer('werVonUns', 4, 'lobby')).toEqual({ art: 'fragen', anzahl: 2 });
    expect(durchgaengeFuer('glaubstDuMir', 4, 'einHandy')).toEqual({ art: 'sprecher', anzahl: 4 });
    expect(durchgaengeFuer('glaubstDuMir', 3, 'einHandy')).toEqual({ art: 'sprecher', anzahl: 3 });
    expect(durchgaengeFuer('wundertuete', 4, 'einHandy')).toEqual({ art: 'tueten', anzahl: 3 });
  });

  it('sagt nichts, wo die Karte die Zahl schon nennt oder es nur einen Durchgang gibt', () => {
    for (const id of ['schaetzWette', 'halbeHalbe', 'chipturm', 'finale'] as const) {
      expect(durchgaengeFuer(id, 4, 'einHandy')).toBeNull();
    }
  });

  it('steht in der Partie vorn im ersten Schritt, außerhalb (ohne Spielerzahl) nicht', async () => {
    const { rerender } = await render(
      <SpielkartenAnsicht id="werVonUns" onLos={() => {}} spielerzahl={4} />,
    );
    expect(screen.getByText(/^3 Fragen\. Eine Frage erscheint/)).toBeOnTheScreen();
    await rerender(<SpielkartenAnsicht id="werVonUns" onLos={() => {}} spielerzahl={10} />);
    expect(screen.getByText(/^1 Frage\. Eine Frage erscheint/)).toBeOnTheScreen();
    await rerender(<SpielkartenAnsicht id="werVonUns" onLos={() => {}} />);
    expect(screen.getByText(/^Eine Frage erscheint/)).toBeOnTheScreen();
    await rerender(<SpielkartenAnsicht id="exot" onLos={() => {}} spielerzahl={4} lobby />);
    expect(screen.getByText(/^\d Aufgaben\. Ein Thema mit Anfangsbuchstabe/)).toBeOnTheScreen();
  });
});

describe('Halbe-halbe: Spielkarte nach Spielerzahl (Gegenprüfung 6)', () => {
  const schritt1 = async (spielerzahl: number | undefined, lobby = false) => {
    await render(
      <SpielkartenAnsicht
        id="halbeHalbe"
        onLos={() => {}}
        spielerzahl={spielerzahl}
        lobby={lobby}
      />,
    );
    return screen.getByText(/^Ihr spielt/);
  };

  it('nennt Paare, die Dreiergruppe und zu dritt die ganze Runde richtig', async () => {
    expect(await schritt1(4)).toHaveTextContent(/^Ihr spielt zu zweit\. Jedes Paar hat 200/);
    expect(await schritt1(12, true)).toHaveTextContent(/^Ihr spielt zu zweit\. Jedes Paar/);
    expect(await schritt1(5)).toHaveTextContent(/eine Gruppe zu dritt\. .*die Dreiergruppe 300\.$/);
    expect(await schritt1(11, true)).toHaveTextContent(/die Dreiergruppe 300\.$/);
    expect(await schritt1(3)).toHaveTextContent(/^Ihr spielt alle drei zusammen\. .*300 Chips\.$/);
    expect(await schritt1(undefined)).toHaveTextContent(/bei ungerader Zahl einmal zu dritt/);
  });

  it('gibt zu dritt ein Beispiel für drei (Vorschlag 36)', async () => {
    for (const lobby of [false, true]) {
      await render(
        <SpielkartenAnsicht id="halbeHalbe" onLos={() => {}} spielerzahl={3} lobby={lobby} />,
      );
      expect(screen.getByText(/^Macht laut aus/)).toHaveTextContent(/80, 100 und 120\./);
      await render(
        <SpielkartenAnsicht id="halbeHalbe" onLos={() => {}} spielerzahl={4} lobby={lobby} />,
      );
      expect(screen.getByText(/^Macht laut aus/)).toHaveTextContent(/80 für Mia und 120 für Ben/);
    }
  });
});

describe('Knapp daneben: Spielkarte nennt ab 7 Spielern zwei Listen (Vorschlag 23)', () => {
  it.each([
    [6, false, /^Zu einer Top-10-Liste/],
    [7, false, /^Es gibt zwei Listen, ihr spielt abwechselnd\./],
    [12, true, /^Es gibt zwei Listen/],
    [undefined, false, /^Zu einer Top-10-Liste/],
  ])('%s Spieler (Lobby: %s)', async (spielerzahl, lobby, text) => {
    await render(
      <SpielkartenAnsicht
        id="knappDaneben"
        onLos={() => {}}
        spielerzahl={spielerzahl}
        lobby={lobby}
      />,
    );
    expect(screen.getByText(/13 Kacheln/)).toHaveTextContent(text);
  });
});
