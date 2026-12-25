import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { Spieler } from '@/engine/typen';
import { Zufall } from '@/engine/zufall';
import { LobbyZugKontext } from '@/partie/ui/LobbyZugKontext';

import type { Begriff } from '../inhalt';
import { erfundeneWahrheit, type ErfundeneWahrheitZustand } from '../logic';
import { ErfundeneWahrheitRunde } from './ErfundeneWahrheitRunde';

const SPIELER: Spieler[] = ['a', 'b', 'c'].map((id) => ({
  id,
  name: `Spieler ${id.toUpperCase()}`,
  avatar: null,
  chips: 1_000,
}));
const BEGRIFF: Begriff = {
  id: 'ew-test',
  begriff: 'Fisimatent',
  antwort: 'Ein altes Wort für unnötige Umstände.',
  aliase: [],
  koeder: ['Ein Werkzeug der Glasbläser.', 'Ein Tanz aus der Provence.'],
  erklaerung: 'Nur für den Test erfunden, damit die Eingabe geprüft werden kann.',
};

function neu(): ErfundeneWahrheitZustand {
  return erfundeneWahrheit.start({ spieler: SPIELER, modus: 'einHandy' }, [BEGRIFF], new Zufall(1));
}

const vor = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

/** DECISIONS.md „Timer: genug Zeit und Eingetipptes zählt“. */
describe('Erfundene Wahrheit: Zeit läuft beim Erfinden ab', () => {
  it('gibt am einen Handy ab, was schon eingetippt ist, statt einfach weiterzumachen', async () => {
    const z = neu();
    const wer = erfundeneWahrheit.schritt(z).offen[0]!;
    const senden = jest.fn();
    await render(
      <ErfundeneWahrheitRunde zustand={z} spieler={SPIELER} pausiert={false} senden={senden} />,
    );
    await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
    await vor(700);
    await fireEvent.changeText(screen.getByTestId('ew-eingabe'), 'Ein Hut für Kutscher');
    // 120 Sekunden zum Erfinden.
    await vor(119_000);
    expect(senden).not.toHaveBeenCalled();
    await vor(1_500);
    expect(senden).toHaveBeenCalledTimes(1);
    expect(senden).toHaveBeenCalledWith({
      typ: 'erfinden',
      spieler: wer,
      text: 'Ein Hut für Kutscher',
    });
  });

  it('zeigt die Uhr am einen Handy nur einmal, oben rechts im Band', async () => {
    const z = neu();
    await render(
      <ErfundeneWahrheitRunde zustand={z} spieler={SPIELER} pausiert={false} senden={jest.fn()} />,
    );
    await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
    await vor(700);
    expect(screen.getAllByTestId('eingabe-timer')).toHaveLength(1);
  });

  it('wertet ein leeres Feld wie bisher als keine Eingabe', async () => {
    const z = neu();
    const wer = erfundeneWahrheit.schritt(z).offen[0]!;
    const senden = jest.fn();
    await render(
      <ErfundeneWahrheitRunde zustand={z} spieler={SPIELER} pausiert={false} senden={senden} />,
    );
    await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
    await vor(700);
    await vor(121_000);
    expect(senden).toHaveBeenCalledWith({ typ: 'zeitAbgelaufen', spieler: wer });
  });

  it('gibt in der Lobby kurz vor dem Fristende ab, damit es beim Host noch ankommt', async () => {
    const z = neu();
    const wer = erfundeneWahrheit.schritt(z).offen[0]!;
    const senden = jest.fn();
    const frist = {
      name: 'erfinden-0',
      dauerMs: 90_000,
      endet: Date.now() + 90_000,
      restMs: 90_000,
    };
    await render(
      <LobbyZugKontext.Provider value={{ ich: wer, frist, istHost: false, pausiert: false }}>
        <ErfundeneWahrheitRunde zustand={z} spieler={SPIELER} pausiert={false} senden={senden} />
      </LobbyZugKontext.Provider>,
    );
    await fireEvent.changeText(screen.getByTestId('ew-eingabe'), 'Ein Hut für Kutscher');
    await vor(89_000);
    expect(senden).not.toHaveBeenCalled();
    await vor(800);
    expect(senden).toHaveBeenCalledWith({
      typ: 'erfinden',
      spieler: wer,
      text: 'Ein Hut für Kutscher',
    });
    // Die Zeit selbst lässt in der Lobby nur der Host ablaufen.
    expect(senden).not.toHaveBeenCalledWith(expect.objectContaining({ typ: 'zeitAbgelaufen' }));
  });
});
