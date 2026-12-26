import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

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

  it('nennt den Ersten (alles geschafft, am schnellsten) und zeigt beim anderen, wie viel er geschafft hat', async () => {
    await render(
      <MerkDirDasRunde zustand={aufloesung()} spieler={leute} pausiert={false} senden={() => {}} />,
    );
    // Erst kommt die Spannungspause („Und …“), dann die Auflösung.
    await act(() => jest.advanceTimersByTime(5_000));
    const name = (id: string) => leute.find((s) => s.id === id)!.name;
    expect(screen.getByText(`Platz 1: ${name('s2')}`)).toBeTruthy();
    // In der Zeile stehen Platz, Anzahl und Zeit zusammen, nicht nur „Platz 1“ (Prüfung 25.12.).
    expect(screen.getByText('Platz 1: 3 von 3 richtig, 24,0 s gesamt')).toBeTruthy();
    expect(screen.getByText('Platz 2: 3 von 3 richtig, 27,0 s gesamt')).toBeTruthy();
    // Platz 3 bringt zu dritt keine Chips: Dort steht statt des Platzes, wie viel geschafft ist.
    expect(screen.getByText(/^2 von 3 richtig/)).toBeTruthy();
    expect(screen.queryByText(/Platz 3/)).toBeNull();
  });

  it('zeigt in zwei Spalten (ab 8 Spielern) nur den Platz, weil die Zeile schmal ist', async () => {
    const acht = spielerListe(8);
    const kontext = { spieler: acht, chips: Object.fromEntries(acht.map((s) => [s.id, 1000])) };
    let z = spieleRunde(
      merkDirDas,
      merkDirDas.start({ spieler: acht, modus: 'einHandy' }, [], new Zufall(3)),
      acht,
      acht.map((s) => ({ typ: 'wette', spieler: s.id, auf: null, einsatz: 0 })),
    ).zustand;
    // Jeder löst alles, der Erste am schnellsten, der Letzte am langsamsten.
    for (const [i, s] of acht.entries()) {
      while (aktuelleAufgabe(z, s.id)) {
        const r = merkDirDas.reduce(
          z,
          {
            typ: 'antwort',
            spieler: s.id,
            wahl: aktuelleAufgabe(z, s.id)!.loesung,
            zeitMs: 1000 * (i + 1),
          },
          kontext as never,
        );
        if (!r.ok) throw new Error(r.grund);
        z = r.wert.zustand;
      }
    }
    await render(<MerkDirDasRunde zustand={z} spieler={acht} pausiert={false} senden={() => {}} />);
    await act(() => jest.advanceTimersByTime(5_000));
    expect(screen.getByTestId('zeilen-zwei-spalten')).toBeTruthy();
    // Zu acht bringen die Plätze 1 bis 5 Chips.
    for (const platz of [1, 2, 3, 4, 5]) expect(screen.getByText(`Platz ${platz}`)).toBeTruthy();
    expect(screen.queryByText(/^Platz 1: \d/)).toBeNull();
    expect(screen.queryByText('Platz 6')).toBeNull();
  });
});

describe('Merk dir das: Pause deckt die Aufgabe ab (Vorschlag 22)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('legt in der Pause ein Schild über die Symbole und nimmt es danach wieder weg', async () => {
    const z = spieleRunde(
      merkDirDas,
      merkDirDas.start({ spieler: leute, modus: 'einHandy' }, [], new Zufall(3)),
      leute,
      leute.map((s) => ({ typ: 'wette', spieler: s.id, auf: null, einsatz: 0 }) as const),
    ).zustand;
    const ansicht = await render(
      <MerkDirDasRunde zustand={z} spieler={leute} pausiert={false} senden={() => {}} />,
    );
    await fireEvent.press(screen.getByTestId('md-start'));
    expect(screen.getByTestId('md-antworten')).toBeTruthy();
    expect(screen.queryByTestId('md-pause-schild')).toBeNull();
    await ansicht.rerender(
      <MerkDirDasRunde zustand={z} spieler={leute} pausiert senden={() => {}} />,
    );
    expect(screen.getByTestId('md-pause-schild')).toHaveTextContent(
      'Pause. Die Aufgabe ist verdeckt, bis es weitergeht.',
    );
    await ansicht.rerender(
      <MerkDirDasRunde zustand={z} spieler={leute} pausiert={false} senden={() => {}} />,
    );
    expect(screen.queryByTestId('md-pause-schild')).toBeNull();
  });
});
