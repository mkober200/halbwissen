import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { kontext, ok, spielerListe } from '@/engine/testhilfen';
import { Zufall } from '@/engine/zufall';
import type { Frage } from '../inhalt';
import { einerMeinung, type EinerMeinungAktion, type EinerMeinungZustand } from '../logic';

import { EinerMeinungRunde } from './EinerMeinungRunde';

const helden: Frage = {
  id: 'eim-000132',
  frage: 'Welchen Superhelden kennt jedes Kind?',
  synonyme: [
    ['Spider-Man', 'Spinnenmann'],
    ['Superman', 'Supermann'],
  ],
};
const leute = spielerListe(4).map((s, i) => ({ ...s, name: ['Ana', 'Ben', 'Cem', 'Dea'][i]! }));
const start = () =>
  einerMeinung.start({ spieler: leute, modus: 'einHandy' }, [helden], new Zufall(1));
const tu = (z: EinerMeinungZustand, a: EinerMeinungAktion) =>
  ok(einerMeinung.reduce(z, a, kontext(leute))).zustand;

async function warte(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

async function zeige(zustand: EinerMeinungZustand, senden = jest.fn()) {
  const ansicht = await render(
    <EinerMeinungRunde zustand={zustand} spieler={leute} pausiert={false} senden={senden} />,
  );
  return { ...ansicht, senden };
}

describe('Einer Meinung am einen Handy (DECISIONS.md „Zweite Testrunde“)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('zeigt nach jeder Antwort die Weitergabe für den Nächsten und eine frische Uhr', async () => {
    let z = start();
    const { rerender } = await zeige(z);
    // Der Erste deckt auf und schreibt.
    expect(screen.getByTestId('weitergabe')).toHaveTextContent(/Ana/);
    await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
    await warte(700);
    expect(screen.getByTestId('eingabe-timer')).toBeOnTheScreen();
    z = tu(z, { typ: 'schreiben', spieler: 's1', text: 'Superman' });
    await rerender(
      <EinerMeinungRunde zustand={z} spieler={leute} pausiert={false} senden={jest.fn()} />,
    );
    // Früher blieb hier das Eingabefeld des Ersten stehen, ohne Weitergabe und mit alter Uhr.
    expect(screen.getByTestId('weitergabe')).toHaveTextContent(/Ben/);
    expect(screen.queryByTestId('eim-eingabe')).toBeNull();
  });

  it('zeigt zusammengelegte Karten mit allen Antworten und in der Auflösung jedem seine eigene', async () => {
    let z = start();
    for (const [spieler, text] of [
      ['s1', 'Superman'],
      ['s2', 'Spider-Man'],
      ['s3', 'spinnenmann'],
      ['s4', 'Batman'],
    ] as const) {
      z = tu(z, { typ: 'schreiben', spieler, text });
    }
    // Von selbst liegen nur Spider-Man und Spinnenmann zusammen.
    expect(z.gruppen.map((g) => g.anzeige)).toEqual(['Superman', 'Spider-Man', 'Batman']);
    // Die Runde legt die Spider-Man-Karte auf Superman: Beide Antworten bleiben lesbar.
    z = tu(z, { typ: 'zusammenlegen', von: 1, nach: 0 });
    const { rerender } = await zeige(z);
    expect(screen.getByTestId('eim-karte-text-0')).toHaveTextContent(
      'Superman / Spider-Man / spinnenmann',
    );
    z = tu(z, { typ: 'festlegen' });
    await rerender(
      <EinerMeinungRunde zustand={z} spieler={leute} pausiert={false} senden={jest.fn()} />,
    );
    await warte(5000);
    const text = screen.getByTestId('aufloesung');
    expect(text).toHaveTextContent(/„Spider-Man“ – mit 2 weiteren/);
    expect(text).toHaveTextContent(/„spinnenmann“ – mit 2 weiteren/);
    expect(text).toHaveTextContent(/„Superman“ – mit 2 weiteren/);
  });
});
