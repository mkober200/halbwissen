import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { spielerListe, spieleRunde } from '@/engine/testhilfen';
import { Zufall } from '@/engine/zufall';
import { finale, type FinaleAktion, type FinaleInhalt } from '../logic';

import { FinaleRunde } from './FinaleRunde';

const inhalte: FinaleInhalt[] = ([1, 2, 3] as const).flatMap((stufe) =>
  [0, 1, 2, 3].map((i) => ({
    id: `f${stufe}-${i}`,
    thema: `Thema ${stufe}`,
    frage: `Frage ${stufe}-${i}?`,
    optionen: ['Anna', 'Berta', 'Carla', 'Dora'] as [string, string, string, string],
    richtig: 2,
    erklaerung: 'Weil es so ist.',
    finaleStufe: stufe,
  })),
);
const leute = spielerListe(3).map((s, i) => ({
  ...s,
  name: ['Ana', 'Ben', 'Cem'][i]!,
  chips: [300, 1000, 600][i]!,
}));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('Finale am einen Handy: Lösungen ansehen (DECISIONS.md „Finale: Lösungen am einen Handy“)', () => {
  it('zeigt nach dem Aufdecken je Spieler seine drei Fragen mit der richtigen Antwort', async () => {
    const start = finale.start({ spieler: leute, modus: 'einHandy' }, inhalte, new Zufall(1));
    const aktionen: FinaleAktion[] = [];
    for (const [s, stufe, richtig] of [
      ['s1', 1, 3],
      ['s2', 3, 1],
      ['s3', 2, 2],
    ] as const) {
      aktionen.push({ typ: 'einsatz', spieler: s, betrag: 100, stufe });
      for (let i = 0; i < 3; i += 1)
        aktionen.push({ typ: 'antwort', spieler: s, option: i < richtig ? 2 : 0 });
    }
    const { zustand: gewertet } = spieleRunde(finale, start, leute, aktionen);
    expect(gewertet.schritt).toBe('aufdecken');
    // Aufdecken läuft über den Zustand: Ein Tipp schickt „aufdecken“ mit der neuen Zahl.
    const gesendet: unknown[] = [];
    const ansicht = await render(
      <FinaleRunde
        zustand={gewertet}
        spieler={leute}
        pausiert={false}
        senden={(a) => gesendet.push(a)}
      />,
    );
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    await fireEvent.press(screen.getByTestId('finale-naechster'));
    expect(gesendet).toEqual([{ typ: 'aufdecken', bis: 1 }]);
    const zustand = { ...gewertet, aufgedeckt: 3 };
    await ansicht.rerender(
      <FinaleRunde zustand={zustand} spieler={leute} pausiert={false} senden={() => {}} />,
    );
    await fireEvent.press(screen.getByTestId('finale-loesungen-ansehen'));
    // Zuerst der Spieler, der zuerst aufgedeckt wurde; die anderen per Auswahl.
    const erster = zustand.aufdeckung[0]!.spieler;
    const fragen = zustand.zugeteilt[erster]!;
    expect(screen.getByTestId('finale-loesung-0')).toHaveTextContent(`1. ${fragen[0]!.frage}`, {
      exact: false,
    });
    expect(screen.getByTestId('finale-loesung-0')).toHaveTextContent(/C: Carla\./);
    await fireEvent.press(screen.getByLabelText('Ben'));
    expect(screen.getByTestId('finale-loesung-0')).toHaveTextContent(/^1\. Frage 3-/);
    expect(screen.getByTestId('finale-loesung-0')).toHaveTextContent(
      /Richtig beantwortet: [A-D]: /,
    );
    expect(screen.getByTestId('finale-loesung-2')).toHaveTextContent(
      /Falsch beantwortet\. Lösung: [A-D]: /,
    );
    await fireEvent.press(screen.getByTestId('finale-loesungen-zurueck'));
    // Das Aufdecken bleibt, wie es war: alle Zeilen da, „Weiter“ erreichbar.
    expect(screen.getByTestId('finale-aufdecken')).toBeOnTheScreen();
    expect(screen.getByTestId('partie-weiter')).toBeOnTheScreen();
  });
});
