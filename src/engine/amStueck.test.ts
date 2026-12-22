/**
 * Eigene Rundenzahl mit einem einzigen Spiel: Es läuft am Stück, mit einem Zwischenstand nach
 * jedem Block (DECISIONS.md „Ein Spiel am Stück über mehrere Runden“).
 */
import { MINISPIELE, SPIEL_IDS } from '../games';
import {
  aktuellerSchritt,
  chipsVon,
  rundenlogik,
  durchgangDerRunde,
  neuePartie,
  type PartieAktion,
  type PartieZustand,
  reducePartie,
  vetoKandidaten,
} from './partie';
import { testInhalte } from './simulation';
import { ok } from './testhilfen';
import { Zufall } from './zufall';
import type { NeuerSpieler, SpielId } from './typen';

const neu = (anzahl: number): NeuerSpieler[] =>
  Array.from({ length: anzahl }, (_, i) => ({
    id: `s${i + 1}`,
    name: `Spieler ${i + 1}`,
    avatar: null,
  }));

const tu = (z: PartieZustand, ...aktionen: PartieAktion[]) =>
  aktionen.reduce((stand, aktion) => ok(reducePartie(stand, aktion)), z);

/** Ein Schritt im Spiel, ohne dass jemand etwas eingibt. In der Lobby spielen Bots. */
function schrittOhneEingabe(stand: PartieZustand, zufall?: Zufall): PartieZustand {
  if (zufall && stand.runde) {
    const kontext = { spieler: stand.spieler, chips: chipsVon(stand.spieler) };
    const aktion = rundenlogik(stand.runde.id).zufallsAktion(stand.runde.zustand, kontext, zufall);
    const ergebnis = reducePartie(stand, { typ: 'runde', aktion });
    return ergebnis.ok ? ergebnis.wert : stand;
  }
  const schritt = aktuellerSchritt(stand);
  const offen = schritt?.offen[0] ?? (schritt?.timerMs ? stand.spieler[0]?.id : undefined);
  const aktion = offen ? { typ: 'zeitAbgelaufen', spieler: offen } : { typ: 'weiter' };
  return tu(stand, { typ: 'runde', aktion });
}

type Lauf = { ende: PartieZustand; phasen: string[]; nachPause: (number | null)[] };

function spieleDurch(z: PartieZustand, zufall?: Zufall): Lauf {
  let stand = z;
  const phasen: string[] = [stand.phase];
  const nachPause: (number | null)[] = [];
  for (let i = 0; stand.phase !== 'endstand' && stand.phase !== 'stechen' && i < 20_000; i += 1) {
    const vorher = stand.phase;
    if (stand.phase === 'spielkarte') stand = tu(stand, { typ: 'losGehts' });
    else if (stand.phase === 'spiel') stand = schrittOhneEingabe(stand, zufall);
    else stand = tu(stand, { typ: 'weiter' });
    if (stand.phase !== vorher) phasen.push(stand.phase);
    if (vorher === 'zwischenstand' && stand.phase === 'spiel')
      nachPause.push(durchgangDerRunde(stand)?.nummer ?? null);
  }
  return { ende: stand, phasen, nachPause };
}

function einzeln(id: SpielId, runden: number, modus: 'einHandy' | 'lobby' = 'einHandy') {
  return ok(
    neuePartie({
      modus,
      laenge: 'kurz',
      runden,
      finale: false,
      nurSpiele: [id],
      spieler: neu(Math.max(4, MINISPIELE[id].minSpieler)),
      seed: 7,
      inhalte: testInhalte(),
    }),
  );
}

const AM_STUECK = SPIEL_IDS.filter((id) => MINISPIELE[id].amStueck);

describe('Ein Spiel am Stück über mehrere Runden', () => {
  it('gilt für alle Spiele mit Durchgängen außer Summen', () => {
    expect(AM_STUECK).not.toContain('summen');
    expect(AM_STUECK.length).toBeGreaterThanOrEqual(16);
  });

  it.each(AM_STUECK)(
    '%s: eine Spielkarte, Banner zählt durch, Zwischenstand nach jedem Block',
    (id) => {
      const z = einzeln(id, 3);
      expect(z.plan.map((p) => p.fortsetzung ?? false)).toEqual([false, true, true]);
      expect(z.plan[0]?.bloecke).toBe(3);

      const gestartet = tu(z, { typ: 'losGehts' });
      const d = durchgangDerRunde(gestartet);
      expect(d).not.toBeNull();
      const block = gestartet.runde?.block ?? 0;
      expect(block).toBeGreaterThan(0);
      expect(d!.anzahl).toBe(block * 3);

      const { ende, phasen, nachPause } = spieleDurch(z);
      expect(['endstand', 'stechen']).toContain(ende.phase);
      expect(phasen.filter((p) => p === 'spielkarte')).toHaveLength(1);
      // Zwei Pausen im Spiel, ein Zwischenstand am Ende.
      expect(phasen.filter((p) => p === 'zwischenstand')).toHaveLength(3);
      expect(nachPause).toEqual([block + 1, 2 * block + 1]);
    },
  );

  it.each(AM_STUECK)('%s: läuft auch in der Lobby am Stück', (id) => {
    const z = einzeln(id, 2, 'lobby');
    expect(z.plan.map((p) => p.fortsetzung ?? false)).toEqual([false, true]);
    const { ende, phasen, nachPause } = spieleDurch(z, new Zufall(3));
    expect(['endstand', 'stechen']).toContain(ende.phase);
    expect(phasen.filter((p) => p === 'spielkarte')).toHaveLength(1);
    expect(nachPause).toHaveLength(1);
  });

  it('zeigt im Zwischenstand nach einem Block nur die Chips dieses Blocks und gibt den Rettungsring', () => {
    let stand = tu(einzeln('schaetzWette', 2), { typ: 'losGehts' });
    while (stand.phase === 'spiel') stand = schrittOhneEingabe(stand);
    expect(stand.phase).toBe('zwischenstand');
    expect(stand.runde).not.toBeNull();
    const pleite = {
      ...stand,
      spieler: stand.spieler.map((s, i) => (i === 0 ? { ...s, chips: 0 } : s)),
    };
    const weiter = tu(pleite, { typ: 'weiter' });
    expect(weiter.phase).toBe('spiel');
    expect(weiter.rundeIndex).toBe(1);
    expect(weiter.rettungsring).toEqual(['s1']);
    expect(weiter.spieler[0]?.chips).toBeGreaterThan(0);
    expect(weiter.chipsVorRunde.s1).toBe(0);
  });

  it('kein Veto für ein Spiel am Stück', () => {
    expect(vetoKandidaten(einzeln('schaetzWette', 3))).toEqual([]);
  });

  it('Spiele ohne Durchgänge und Summen kommen weiter einzeln, jedes Mal mit Spielkarte', () => {
    for (const id of ['summen', 'fachgebiet', 'chipturm'] as SpielId[]) {
      const z = einzeln(id, 2);
      expect(z.plan.some((p) => p.fortsetzung)).toBe(false);
    }
  });

  it('mit zwei Spielen wechseln sie sich ab, nichts läuft am Stück', () => {
    const z = ok(
      neuePartie({
        modus: 'einHandy',
        laenge: 'kurz',
        runden: 4,
        finale: false,
        nurSpiele: ['schaetzWette', 'werVonUns'],
        spieler: neu(4),
        seed: 7,
        inhalte: testInhalte(),
      }),
    );
    expect(z.plan.some((p) => p.fortsetzung)).toBe(false);
  });
});

describe('Ein Spiel am Stück: Spieler im Zwischenstand', () => {
  function imBlockZwischenstand(): PartieZustand {
    let stand = tu(einzeln('schaetzWette', 3, 'lobby'), { typ: 'losGehts' });
    const zufall = new Zufall(5);
    while (stand.phase === 'spiel') stand = schrittOhneEingabe(stand, zufall);
    expect(stand.phase).toBe('zwischenstand');
    return stand;
  }

  it('wer im Zwischenstand gehen muss, fehlt auch im weiterlaufenden Spiel', () => {
    const z = tu(imBlockZwischenstand(), { typ: 'spielerAussetzen', spieler: 's2' });
    const weiter = tu(z, { typ: 'weiter' });
    expect(weiter.phase).toBe('spiel');
    expect(aktuellerSchritt(weiter)?.offen).not.toContain('s2');
  });

  it('wer zurückkommt, steigt erst nach dem ganzen Spiel wieder ein', () => {
    const weg = tu(imBlockZwischenstand(), { typ: 'spielerAussetzen', spieler: 's2' });
    const zurueck = tu(weg, { typ: 'spielerZurueck', spieler: 's2' });
    expect(zurueck.spieler.map((s) => s.id)).not.toContain('s2');
    expect(zurueck.wartend.map((s) => s.id)).toContain('s2');
  });
});
