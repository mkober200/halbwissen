import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { kontext, ok, spielerListe } from '@/engine/testhilfen';
import { Zufall } from '@/engine/zufall';
import type { Aufgabe } from '../inhalt';
import { exot } from '../logic';

import { ExotRunde } from './ExotRunde';

const tier: Aufgabe = {
  id: 'ex-000001',
  thema: 'Tier',
  buchstabe: 'K',
  antworten: ['Katze', 'Kuh', 'Krokodil', 'Koala'].map((antwort) => ({ antwort, aliase: [] })),
};
const leute = spielerListe(4).map((s, i) => ({ ...s, name: ['Ana', 'Ben', 'Cem', 'Dea'][i]! }));

async function warte(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

describe('Exot am einen Handy (DECISIONS.md „Zweite Testrunde“)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('zeigt nach jeder Antwort die Weitergabe für den Nächsten und eine frische Uhr', async () => {
    let z = exot.start({ spieler: leute, modus: 'einHandy' }, [tier], new Zufall(1));
    const senden = jest.fn();
    const { rerender } = await render(
      <ExotRunde zustand={z} spieler={leute} pausiert={false} senden={senden} />,
    );
    expect(screen.getByTestId('weitergabe')).toHaveTextContent(/Ana/);
    await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
    await warte(700);
    expect(screen.getByTestId('eingabe-timer')).toBeOnTheScreen();
    // 20 der 30 Sekunden sind um, dann gibt der Erste ab.
    await warte(20_000);
    z = ok(
      exot.reduce(z, { typ: 'schreiben', spieler: 's1', text: 'Katze' }, kontext(leute)),
    ).zustand;
    await rerender(<ExotRunde zustand={z} spieler={leute} pausiert={false} senden={senden} />);
    // Früher blieb hier das Eingabefeld stehen, ohne Weitergabe und mit der alten Uhr.
    expect(screen.getByTestId('weitergabe')).toHaveTextContent(/Ben/);
    await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
    await warte(700);
    // Der Zweite hat wieder die vollen 30 Sekunden: Nach 25 ist noch nichts abgelaufen.
    await warte(25_000);
    expect(senden).not.toHaveBeenCalled();
    await warte(6_000);
    expect(senden).toHaveBeenCalledWith({ typ: 'zeitAbgelaufen', spieler: 's2' });
  });
});
