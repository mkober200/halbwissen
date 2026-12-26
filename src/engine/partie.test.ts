import { MINISPIELE } from '../games';
import {
  aktuellerSchritt,
  chipsVon,
  endeNachFinale,
  neuePartie,
  neuerSpielerSpieltNochMit,
  oeffentlicherZustand,
  type PartieAktion,
  type PartieZustand,
  reducePartie,
  spielerzahlZumStart,
  veraenderung,
  rundenzahl,
} from './partie';
import { NACHRUECKEN_MINDESTENS, RETTUNGSRING, RUNDEN, STARTCHIPS } from './scoring';
import { pruefeRegeln, testInhalte } from './simulation';
import { ok } from './testhilfen';
import type { Laenge, NeuerSpieler } from './typen';

const neu = (anzahl: number): NeuerSpieler[] =>
  Array.from({ length: anzahl }, (_, i) => ({
    id: `s${i + 1}`,
    name: `Spieler ${i + 1}`,
    avatar: null,
  }));

function partie(anzahl = 4, laenge: Laenge = 'normal', seed = 1): PartieZustand {
  return ok(
    neuePartie({ modus: 'einHandy', laenge, spieler: neu(anzahl), seed, inhalte: testInhalte() }),
  );
}

const tu = (z: PartieZustand, ...aktionen: PartieAktion[]) =>
  aktionen.reduce((stand, aktion) => ok(reducePartie(stand, aktion)), z);

/** Lässt in der laufenden Runde alle Timer ablaufen, bis die Runde endet. */
function rundeOhneEingaben(z: PartieZustand): PartieZustand {
  let stand = z;
  for (let i = 0; stand.phase === 'spiel' && i < 500; i += 1) {
    const schritt = aktuellerSchritt(stand);
    // Ruf-Modus (Emoji-Rätsel, Umrisse & Flaggen): niemand ist „offen“, aber die Uhr läuft.
    const offen = schritt?.offen[0] ?? (schritt?.timerMs ? stand.spieler[0]?.id : undefined);
    const aktion = offen ? { typ: 'zeitAbgelaufen', spieler: offen } : { typ: 'weiter' };
    stand = tu(stand, { typ: 'runde', aktion });
  }
  return stand;
}

/** Spielt bis zum Ende, ohne dass jemand etwas eingibt. */
function bisZumEnde(z: PartieZustand): { ende: PartieZustand; phasen: string[] } {
  let stand = z;
  const phasen: string[] = [stand.phase];
  for (let i = 0; stand.phase !== 'endstand' && stand.phase !== 'stechen' && i < 100; i += 1) {
    if (stand.phase === 'spielkarte') stand = tu(stand, { typ: 'losGehts' });
    else if (stand.phase === 'spiel') stand = rundeOhneEingaben(stand);
    else stand = tu(stand, { typ: 'weiter' });
    phasen.push(stand.phase);
  }
  return { ende: stand, phasen };
}

describe('Partie anlegen (SPEC 4.1–4.3)', () => {
  it('braucht 3 bis 12 Spieler', () => {
    const anlegen = (n: number) =>
      neuePartie({
        modus: 'einHandy',
        laenge: 'kurz',
        spieler: neu(n),
        seed: 1,
        inhalte: testInhalte(),
      });
    expect(anlegen(2)).toEqual({ ok: false, grund: 'spielerzahl' });
    expect(anlegen(13)).toEqual({ ok: false, grund: 'spielerzahl' });
    expect(anlegen(3).ok).toBe(true);
    expect(anlegen(12).ok).toBe(true);
  });

  it('lehnt doppelte und leere Namen ab', () => {
    const spieler = neu(3);
    const anlegen = (liste: NeuerSpieler[]) =>
      neuePartie({
        modus: 'einHandy',
        laenge: 'kurz',
        spieler: liste,
        seed: 1,
        inhalte: testInhalte(),
      });
    expect(
      anlegen([...spieler.slice(0, 2), { id: 'x', name: ' spieler 1 ', avatar: null }]),
    ).toEqual({ ok: false, grund: 'name-doppelt' });
    expect(anlegen([...spieler.slice(0, 2), { id: 'x', name: '  ', avatar: null }])).toEqual({
      ok: false,
      grund: 'name-leer',
    });
  });

  it('startet alle mit 1.000 Chips und endet mit dem Finale', () => {
    const z = partie();
    expect(z.spieler.every((s) => s.chips === STARTCHIPS)).toBe(true);
    expect(z.plan[z.plan.length - 1]?.id).toBe('finale');
    expect(z.geplanteRunden).toBe(RUNDEN.normal);
    // Gibt es weniger Minispiele als Runden, wird die Partie kürzer (SPEC 4.3 Punkt 6).
    expect(z.plan).toHaveLength(Math.min(Object.keys(MINISPIELE).length, RUNDEN.normal - 1) + 1);
    expect(z.phase).toBe('spielkarte');
  });

  it('hat Kurz 6, Normal 8, Lang 10 Runden mit Finale (Lars 22.12.2026)', () => {
    expect(RUNDEN).toEqual({ kurz: 6, normal: 8, lang: 10 });
  });

  it('nimmt die eigene Rundenzahl der Vollversion statt der Länge, begrenzt auf 2 bis 25', () => {
    const anlegen = (runden: number) =>
      ok(
        neuePartie({
          modus: 'einHandy',
          laenge: 'kurz',
          runden,
          spieler: neu(4),
          seed: 1,
          inhalte: testInhalte(),
        }),
      );
    const zwoelf = anlegen(12);
    expect(zwoelf.geplanteRunden).toBe(12);
    expect(zwoelf.plan).toHaveLength(12);
    expect(
      anlegen(2)
        .plan.map((p) => p.id)
        .at(-1),
    ).toBe('finale');
    expect(anlegen(2).plan).toHaveLength(2);
    expect(anlegen(99).geplanteRunden).toBe(25);
    expect(rundenzahl({ laenge: 'lang' })).toBe(10);
  });

  it('wiederholt bei eigener Rundenzahl die gewählten Spiele mit neuen Inhalten (auch ein einzelnes)', () => {
    const z = ok(
      neuePartie({
        modus: 'einHandy',
        laenge: 'kurz',
        runden: 5,
        nurSpiele: ['schaetzWette'],
        spieler: neu(4),
        seed: 3,
        inhalte: testInhalte(),
      }),
    );
    expect(z.plan.map((p) => p.id)).toEqual([
      'schaetzWette',
      'schaetzWette',
      'schaetzWette',
      'schaetzWette',
      'finale',
    ]);
    const ids = z.plan.flatMap((p) => p.inhalte.map((i) => i.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('lässt das Finale weg, wenn es aus ist: jede Runde ist ein Spiel, dann Siegerehrung', () => {
    const z = ok(
      neuePartie({
        modus: 'einHandy',
        laenge: 'kurz',
        runden: 3,
        finale: false,
        nurSpiele: ['schaetzWette', 'fachgebiet'],
        spieler: neu(4),
        seed: 2,
        inhalte: testInhalte(),
      }),
    );
    expect(z.plan).toHaveLength(3);
    expect(z.plan.some((p) => p.id === 'finale')).toBe(false);
    const { ende, phasen } = bisZumEnde(z);
    expect(['endstand', 'stechen']).toContain(ende.phase);
    expect(phasen).not.toContain('finale');
  });

  it('wiederholt ohne eigene Rundenzahl nichts und behält das Finale', () => {
    const z = ok(
      neuePartie({
        modus: 'einHandy',
        laenge: 'lang',
        finale: false,
        nurSpiele: ['schaetzWette', 'fachgebiet'],
        spieler: neu(4),
        seed: 2,
        inhalte: testInhalte(),
      }),
    );
    expect(z.plan.map((p) => p.id).sort()).toEqual(['fachgebiet', 'finale', 'schaetzWette']);
  });

  it('ergibt mit gleichem Seed dieselbe Partie', () => {
    expect(partie(5, 'lang', 9)).toEqual(partie(5, 'lang', 9));
  });
});

describe('Ablauf einer Partie (SPEC 4.4)', () => {
  it('geht Spielkarte → Spiel → Zwischenstand bis zum Finale und Endstand', () => {
    const z = endeNachFinale(partie());
    expect(z.phase).toBe('stechen'); // Alle haben 1.000 Chips: Gleichstand auf Platz 1.

    // Unterschiedliche Chips, damit kein Stechen nötig ist.
    const start = partie();
    const verteilt = {
      ...start,
      spieler: start.spieler.map((s, i) => ({ ...s, chips: 1000 + i })),
    };
    const { ende, phasen } = bisZumEnde(verteilt);
    expect(ende.phase).toBe('endstand');
    expect(phasen.filter((p) => p === 'zwischenstand')).toHaveLength(start.plan.length - 1);
    expect(ende.chipsVorFinale).not.toBeNull();
    expect(ende.endstand?.map((p) => p.spieler)).toEqual(['s4', 's3', 's2', 's1']);
  });

  it('nimmt Aktionen nur in der passenden Phase an', () => {
    const z = partie();
    expect(reducePartie(z, { typ: 'weiter' })).toEqual({ ok: false, grund: 'falsche-phase' });
    expect(reducePartie(z, { typ: 'runde', aktion: { typ: 'weiter' } }).ok).toBe(false);
    expect(reducePartie(tu(z, { typ: 'losGehts' }), { typ: 'losGehts' }).ok).toBe(false);
  });

  it('blockiert während der Pause alles außer Fortsetzen und Host-Aktionen', () => {
    const z = tu(partie(), { typ: 'pause' });
    expect(reducePartie(z, { typ: 'losGehts' })).toEqual({ ok: false, grund: 'pausiert' });
    expect(tu(z, { typ: 'fortsetzen' }, { typ: 'losGehts' }).phase).toBe('spiel');
  });

  it('zeigt im Zwischenstand die Veränderung seit Rundenbeginn', () => {
    const z = tu(partie(), { typ: 'losGehts' });
    const geaendert = {
      ...z,
      spieler: z.spieler.map((s, i) => (i === 0 ? { ...s, chips: s.chips + 150 } : s)),
    };
    expect(veraenderung(geaendert)).toEqual({ s1: 150, s2: 0, s3: 0, s4: 0 });
  });

  it('gibt zu Rundenbeginn allen mit 0 Chips den Rettungsring (SPEC 5)', () => {
    const z = partie();
    const pleite = {
      ...z,
      spieler: z.spieler.map((s) => (s.id === 's2' ? { ...s, chips: 0 } : s)),
    };
    const runde = tu(pleite, { typ: 'losGehts' });
    expect(runde.spieler.find((s) => s.id === 's2')?.chips).toBe(RETTUNGSRING);
    expect(runde.rettungsring).toEqual(['s2']);
    expect(runde.chipsVorRunde.s2).toBe(0);
    expect(veraenderung(runde).s2).toBe(RETTUNGSRING);
  });

  it('merkt sich die Chipstände vor dem Finale', () => {
    const z = partie();
    const finaleIndex = z.plan.length - 1;
    const vorFinale = tu({ ...z, rundeIndex: finaleIndex }, { typ: 'losGehts' });
    expect(vorFinale.runde?.id).toBe('finale');
    expect(vorFinale.chipsVorFinale).toEqual(chipsVon(vorFinale.spieler));
  });
});

describe('Host-Menü (SPEC 4.6)', () => {
  it('entfernt Spieler, aber nie unter 3', () => {
    const z = tu(partie(4), { typ: 'spielerEntfernen', spieler: 's4' });
    expect(z.spieler.map((s) => s.id)).toEqual(['s1', 's2', 's3']);
    expect(reducePartie(z, { typ: 'spielerEntfernen', spieler: 's1' })).toEqual({
      ok: false,
      grund: 'zu-wenige-spieler',
    });
  });

  it('lässt Entfernte nicht wieder beitreten', () => {
    const z = tu(partie(4), { typ: 'spielerEntfernen', spieler: 's4' });
    expect(
      reducePartie(z, {
        typ: 'spielerHinzufuegen',
        spieler: { id: 's4', name: 'Neu', avatar: null },
      }),
    ).toEqual({ ok: false, grund: 'entfernt' });
  });

  it('lässt Neue zur nächsten Runde mit dem niedrigsten Chipstand einsteigen, mindestens 500', () => {
    const z = partie(3);
    const niedrig = {
      ...z,
      spieler: z.spieler.map((s, i) => ({ ...s, chips: [900, 200, 700][i] as number })),
    };
    const mitNeuem = tu(niedrig, {
      typ: 'spielerHinzufuegen',
      spieler: { id: 'n', name: 'Neu', avatar: null },
    });
    expect(mitNeuem.spieler).toHaveLength(3);
    const runde = tu(mitNeuem, { typ: 'losGehts' });
    expect(runde.spieler.find((s) => s.id === 'n')?.chips).toBe(NACHRUECKEN_MINDESTENS);

    const hoch = { ...z, spieler: z.spieler.map((s) => ({ ...s, chips: 800 })) };
    const runde2 = tu(
      hoch,
      { typ: 'spielerHinzufuegen', spieler: { id: 'n', name: 'Neu', avatar: null } },
      { typ: 'losGehts' },
    );
    expect(runde2.spieler.find((s) => s.id === 'n')?.chips).toBe(800);
  });

  it('zählt auf der Spielkarte schon mit, wer beim Start einsteigt', () => {
    const z = partie(4);
    expect(z.phase).toBe('spielkarte');
    expect(spielerzahlZumStart(z)).toBe(4);
    const mitNeuem = tu(z, {
      typ: 'spielerHinzufuegen',
      spieler: { id: 'n', name: 'Neu', avatar: null },
    });
    // Am Tisch sitzen noch vier, die Runde spielen aber fünf: Danach richtet sich die Spielkarte.
    expect(mitNeuem.spieler).toHaveLength(4);
    expect(spielerzahlZumStart(mitNeuem)).toBe(5);
    const runde = tu(mitNeuem, { typ: 'losGehts' });
    expect(runde.spieler).toHaveLength(5);
    expect(spielerzahlZumStart(runde)).toBe(5);
    // Wer während der Runde dazukommt, spielt sie nicht mit.
    const spaeter = tu(runde, {
      typ: 'spielerHinzufuegen',
      spieler: { id: 'm', name: 'Später', avatar: null },
    });
    expect(spielerzahlZumStart(spaeter)).toBe(5);
    // Ins Finale steigt niemand neu ein.
    const vorFinale = tu(
      { ...z, rundeIndex: z.plan.length - 1 },
      { typ: 'spielerHinzufuegen', spieler: { id: 'n', name: 'Neu', avatar: null } },
    );
    expect(spielerzahlZumStart(vorFinale)).toBe(4);
  });

  it('lässt Neue nicht ins Finale einsteigen: Sie schauen zu und bleiben für die Revanche', () => {
    const z = partie(3);
    const vorFinale: PartieZustand = { ...z, rundeIndex: z.plan.length - 1 };
    expect(vorFinale.plan[vorFinale.rundeIndex]?.id).toBe('finale');
    expect(neuerSpielerSpieltNochMit(z)).toBe(true);
    expect(neuerSpielerSpieltNochMit(vorFinale)).toBe(false);
    const finale = tu(
      vorFinale,
      { typ: 'spielerHinzufuegen', spieler: { id: 'n', name: 'Neu', avatar: null } },
      { typ: 'losGehts' },
    );
    expect(finale.phase).toBe('spiel');
    expect(finale.spieler.map((s) => s.id)).not.toContain('n');
    expect(finale.wartend.map((s) => s.id)).toEqual(['n']);
    // Wer nur offline war, kommt auch im Finale mit seinen Chips zurück.
    const zurueck = tu(
      {
        ...vorFinale,
        spieler: vorFinale.spieler.slice(1),
        wartend: [{ ...vorFinale.spieler[0]!, chips: 640 }],
      },
      { typ: 'losGehts' },
    );
    expect(zurueck.spieler.find((s) => s.id === vorFinale.spieler[0]!.id)?.chips).toBe(640);
  });

  it('lehnt doppelte Namen und mehr als 12 Spieler ab', () => {
    expect(
      reducePartie(partie(3), {
        typ: 'spielerHinzufuegen',
        spieler: { id: 'n', name: 'Spieler 1', avatar: null },
      }),
    ).toEqual({ ok: false, grund: 'name-doppelt' });
    expect(
      reducePartie(partie(12), {
        typ: 'spielerHinzufuegen',
        spieler: { id: 'n', name: 'Neu', avatar: null },
      }),
    ).toEqual({ ok: false, grund: 'spielerzahl' });
  });

  it('beendet sofort zum Endstand, auch bei Gleichstand ohne Stechen', () => {
    const sofort = tu(partie(3), { typ: 'beenden' });
    expect(sofort.phase).toBe('endstand');
    expect(sofort.runde).toBeNull();
    // Platz 1 gibt es nur einmal (das Los entscheidet), gleiche Chips teilen sich Platz 2.
    expect(sofort.endstand?.map((p) => p.platz)).toEqual([1, 2, 2]);
  });

  it('beendet auch ein laufendes Stechen sofort, das Los vergibt die Plätze', () => {
    const stechen = endeNachFinale(partie(3));
    expect(stechen.phase).toBe('stechen');
    expect(stechen.stechen?.beteiligte).toEqual(['s1', 's2', 's3']);
    const ende = tu(stechen, { typ: 'beenden' });
    expect(ende.phase).toBe('endstand');
    expect(ende.endstand?.map((p) => p.platz)).toEqual([1, 2, 2]);
    expect(reducePartie(ende, { typ: 'beenden' }).ok).toBe(false);
  });

  it('beendet ein Stechen durch Entfernen, wenn nur einer übrig bleibt', () => {
    const z = partie(4);
    const zwei = { ...z, spieler: z.spieler.map((s, i) => ({ ...s, chips: i < 2 ? 900 : 100 })) };
    const stechen = endeNachFinale(zwei);
    expect(stechen.stechen?.beteiligte).toEqual(['s1', 's2']);
    const ende = tu(stechen, { typ: 'spielerEntfernen', spieler: 's1' });
    expect(ende.phase).toBe('endstand');
    expect(ende.endstand?.[0]).toMatchObject({ spieler: 's2', platz: 1 });
  });

  it('spielt das Stechen über die Partie bis zum Sieger', () => {
    const stechen = endeNachFinale(partie(3));
    const frage = stechen.stechen!.fragen[0]!;
    const ende = tu(
      stechen,
      { typ: 'stechen', aktion: { typ: 'weiter' } },
      { typ: 'stechen', aktion: { typ: 'schaetzung', spieler: 's1', wert: frage.antwort + 5 } },
      { typ: 'stechen', aktion: { typ: 'schaetzung', spieler: 's2', wert: frage.antwort } },
      { typ: 'stechen', aktion: { typ: 'schaetzung', spieler: 's3', wert: frage.antwort + 9 } },
      { typ: 'stechen', aktion: { typ: 'weiter' } },
    );
    expect(ende.phase).toBe('endstand');
    expect(ende.endstand?.[0]).toMatchObject({ spieler: 's2', platz: 1 });
    // Das Stechen ändert keine Chips.
    expect(ende.spieler.every((s) => s.chips === STARTCHIPS)).toBe(true);
  });
});

describe('Öffentlicher Zustand (SPEC 18.3)', () => {
  it('enthält keine Inhalte, Stechen-Fragen oder Geheimnisse', () => {
    const z = tu(partie(), { typ: 'losGehts' });
    const sichtbar = oeffentlicherZustand(z);
    expect(sichtbar).not.toHaveProperty('stechenFragen');
    expect(sichtbar.plan.every((p) => Object.keys(p).join() === 'id')).toBe(true);
    expect(pruefeRegeln(z)).toEqual([]);
  });
});
