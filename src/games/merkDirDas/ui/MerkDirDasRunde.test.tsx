import '@/i18n';

import { act, render, screen } from '@testing-library/react-native';

import { spielerListe, spieleRunde } from '@/engine/testhilfen';
import { Zufall } from '@/engine/zufall';
import { aktuelleAufgabe, merkDirDas, type MerkDirDasZustand } from '../logic';

import { MerkDirDasRunde } from './MerkDirDasRunde';

const leute = spielerListe(3);
const k = { spieler: leute, chips: { s1: 1000, s2: 1000, s3: 1000 } };

/** s1 ist insgesamt am schnellsten, verpasst aber die letzte Aufgabe (DECISIONS.md). */
function aufloesung(): MerkDirDasZustand {
  let z = spieleRunde(
    merkDirDas,
    merkDirDas.start({ spieler: leute, modus: 'einHandy' }, [], new Zufall(3)),
    leute,
    [
      { typ: 'wette', spieler: 's1', auf: 's2', einsatz: 90 },
      { typ: 'wette', spieler: 's2', auf: null, einsatz: 0 },
      { typ: 'wette', spieler: 's3', auf: null, einsatz: 0 },
    ],
  ).zustand;
  const zeiten: Record<string, (number | null)[]> = {
    s1: [1000, 1000, null],
    s2: [8000, 8000, 8000],
    s3: [9000, 9000, 9000],
  };
  for (const id of ['s1', 's2', 's3']) {
    for (const t of zeiten[id]!) {
      const aktion =
        t === null
          ? ({ typ: 'zeitAbgelaufen', spieler: id } as const)
          : ({
              typ: 'antwort',
              spieler: id,
              wahl: aktuelleAufgabe(z, id)!.loesung,
              zeitMs: t,
            } as const);
      const r = merkDirDas.reduce(z, aktion, k as never);
      if (!r.ok) throw new Error(r.grund);
      z = r.wert.zustand;
    }
  }
  return z;
}

describe('Merk dir das: Auflösung, wenn der Schnellste eine Aufgabe verpasst hat', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('nennt den Schnellsten, der alles geschafft hat, und zeigt beim anderen, wie viel er geschafft hat', async () => {
    await render(
      <MerkDirDasRunde zustand={aufloesung()} spieler={leute} pausiert={false} senden={() => {}} />,
    );
    // Erst kommt die Spannungspause („Und …“), dann die Auflösung.
    await act(() => jest.advanceTimersByTime(5_000));
    const name = (id: string) => leute.find((s) => s.id === id)!.name;
    expect(screen.getByText(`Am schnellsten: ${name('s2')}`)).toBeTruthy();
    // Platz 3 bringt zu dritt keine Chips: Dort steht statt des Platzes, wie viel geschafft ist.
    expect(screen.getByText('Platz 1')).toBeTruthy();
    expect(screen.getByText(/^2 von 3 richtig/)).toBeTruthy();
    expect(screen.queryByText('Platz 3')).toBeNull();
  });
});
