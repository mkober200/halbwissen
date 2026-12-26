import '@/i18n';

import { act, render, screen } from '@testing-library/react-native';

import { spielerListe } from '@/engine/testhilfen';
import type { FinaleAnsicht, FinaleEigenes } from '@/games/finale/logic';

import { FinaleLobby } from './FinaleLobby';

const leute = spielerListe(3);

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const ansicht = {
  schritt: 'aufdecken',
  aufdeckung: leute.map((s, i) => ({
    spieler: s.id,
    einsatz: 100,
    stufe: 1,
    richtig: i,
    aenderung: i * 20 - 20,
  })),
  aufgedeckt: leute.length,
} as unknown as FinaleAnsicht;

const eigenes = {
  loesungen: [1, 2, 3].map((n) => ({
    frage: `Frage ${n}?`,
    thema: 'Test',
    optionen: ['A', 'B', 'C', 'D'],
    richtig: 1,
    erklaerung: `Eine lange Erklärung zu Frage ${n}.`,
    gewaehlt: n === 1 ? 1 : 0,
  })),
} as unknown as FinaleEigenes;

describe('Finale in der Lobby: Aufdecken (Lobby-Test 26.12., 12 Spieler)', () => {
  it('„Weiter“ steht über den eigenen Fragen, nicht unter den langen Erklärungen', async () => {
    await render(
      <FinaleLobby
        ansicht={ansicht}
        eigenes={eigenes}
        ich={leute[0]!.id}
        spieler={leute}
        pausiert={false}
        frist={null}
        senden={() => {}}
      />,
    );
    // Erst der kurze Trommelwirbel, dann die Ergebnisse.
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    const baum = JSON.stringify(screen.toJSON());
    const weiter = baum.indexOf('partie-weiter');
    const fragen = baum.indexOf('finale-loesungen');
    expect(weiter).toBeGreaterThan(-1);
    expect(fragen).toBeGreaterThan(weiter);
    // Die Erklärungen stehen weiter da, nur eben darunter.
    expect(screen.getByText(/Eine lange Erklärung zu Frage 3\./)).toBeOnTheScreen();
  });

  it('zeigt Zuschauern und dem großen Bildschirm statt „Aufdecken“ einen Satz (B24)', async () => {
    const offen = { ...ansicht, aufgedeckt: 1 } as FinaleAnsicht;
    const zuschauer = await render(
      <FinaleLobby
        ansicht={offen}
        eigenes={null}
        ich="zuschauer-1"
        spieler={leute}
        pausiert={false}
        frist={null}
        senden={() => {}}
      />,
    );
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    expect(screen.getByTestId('finale-zusehen')).toHaveTextContent('Die Spieler decken auf.');
    expect(screen.queryByTestId('finale-naechster')).toBeNull();
    await zuschauer.unmount();
    // Mitspieler behalten den Knopf.
    await render(
      <FinaleLobby
        ansicht={offen}
        eigenes={eigenes}
        ich={leute[1]!.id}
        spieler={leute}
        pausiert={false}
        frist={null}
        senden={() => {}}
      />,
    );
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    expect(screen.getByTestId('finale-naechster')).toBeOnTheScreen();
    expect(screen.queryByTestId('finale-zusehen')).toBeNull();
  });
});
