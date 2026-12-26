import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { Spieler } from '@/engine/typen';
import { Zufall } from '@/engine/zufall';
import { LobbyZugKontext } from '@/partie/ui/LobbyZugKontext';
import { ENGE_MAX, EngeProvider } from '@/ui/enge';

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

/** DECISIONS.md „Erfundene Wahrheit: jeder erfindet zu seinem Wort“. */
describe('Erfundene Wahrheit: jeder erfindet zu seinem eigenen Wort', () => {
  const ZWEITER: Begriff = {
    ...BEGRIFF,
    id: 'ew-test2',
    begriff: 'Schlamassel',
    antwort: 'Eine verfahrene, unangenehme Lage.',
  };

  it('gibt das Handy reihum, und jeder sieht nur sein eigenes Wort mit seiner Wahrheit', async () => {
    let z = erfundeneWahrheit.start(
      { spieler: SPIELER, modus: 'einHandy' },
      [BEGRIFF, ZWEITER],
      new Zufall(1),
    );
    // Das Handy geht in der Sitzreihenfolge reihum, jeder zu seinem eigenen Wort.
    const [erster, zweiter] = erfundeneWahrheit.schritt(z).offen as [string, string];
    const wortVon = (id: string) => [BEGRIFF, ZWEITER][z.erfinder.indexOf(id)]!;
    const [w1, w2] = [wortVon(erster), wortVon(zweiter)];
    const senden = jest.fn();
    await render(
      <ErfundeneWahrheitRunde zustand={z} spieler={SPIELER} pausiert={false} senden={senden} />,
    );
    expect(screen.getByTestId('weitergabe')).toHaveTextContent(
      new RegExp(`Spieler ${erster.toUpperCase()}`),
    );
    await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
    await vor(700);
    expect(screen.getByTestId('ew-begriff')).toHaveTextContent(w1.begriff);
    expect(screen.getByTestId('ew-wahr')).toHaveTextContent(w1.antwort);
    expect(screen.queryByText(new RegExp(w2.begriff))).toBeNull();
    await fireEvent.changeText(screen.getByTestId('ew-eingabe'), 'Ein Hut für Kutscher');
    await fireEvent(screen.getByTestId('ew-abgeben'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({
      typ: 'erfinden',
      spieler: erster,
      text: 'Ein Hut für Kutscher',
    });
    await screen.unmount();

    const r = erfundeneWahrheit.reduce(z, senden.mock.calls[0]![0], {
      spieler: SPIELER,
      chips: {},
    });
    if (!r.ok) throw new Error(r.grund);
    z = r.wert.zustand;
    await render(
      <ErfundeneWahrheitRunde zustand={z} spieler={SPIELER} pausiert={false} senden={senden} />,
    );
    expect(screen.getByTestId('weitergabe')).toHaveTextContent(
      new RegExp(`Spieler ${zweiter.toUpperCase()}`),
    );
    await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
    await vor(700);
    expect(screen.getByTestId('ew-begriff')).toHaveTextContent(w2.begriff);
    expect(screen.getByTestId('ew-wahr')).toHaveTextContent(w2.antwort);
    expect(screen.queryByText(new RegExp(w1.begriff))).toBeNull();
    expect(screen.queryByText(/Kutscher/)).toBeNull();
  });

  it('sagt in der Auflösung „hat nichts erfunden“, wenn dem Erfinder nichts einfiel (Lobby-Test 25.12., B3)', async () => {
    const kontext = { spieler: SPIELER, chips: {} };
    const tu = (
      z: ErfundeneWahrheitZustand,
      aktion: Parameters<typeof erfundeneWahrheit.reduce>[1],
    ) => {
      const r = erfundeneWahrheit.reduce(z, aktion, kontext);
      if (!r.ok) throw new Error(r.grund);
      return r.wert.zustand;
    };
    const spiele = async (text: string) => {
      let z = neu();
      const erfinder = erfundeneWahrheit.schritt(z).offen[0]!;
      // „Mir fällt nichts ein“ schickt dasselbe wie eine abgelaufene Zeit.
      z = tu(
        z,
        text === ''
          ? { typ: 'zeitAbgelaufen', spieler: erfinder }
          : { typ: 'erfinden', spieler: erfinder, text },
      );
      // Alle anderen wählen die erste Erklärung.
      for (let n = 0; n < 6 && erfundeneWahrheit.schritt(z).offen.length > 0; n += 1) {
        const wer = erfundeneWahrheit.schritt(z).offen[0]!;
        z = tu(z, { typ: 'waehlen', spieler: wer, option: 0 });
      }
      const ansicht = await render(
        <ErfundeneWahrheitRunde
          zustand={z}
          spieler={SPIELER}
          pausiert={false}
          senden={jest.fn()}
        />,
      );
      await vor(3_000);
      const name = SPIELER.find((s) => s.id === erfinder)!.name;
      return { ansicht, name };
    };
    const leer = await spiele('');
    expect(screen.getByTestId('aufloesung')).toHaveTextContent(/hat nichts erfunden/);
    expect(screen.queryByText(/hat niemanden hereingelegt/)).toBeNull();
    await leer.ansicht.unmount();
    await spiele('Ein Hut für Kutscher');
    expect(screen.queryByText(/hat nichts erfunden/)).toBeNull();
  });

  it('kürzt auf sehr kleinen Handys die Zeile unter einer Erklärung, statt sie abzuschneiden (Prüfung 26.12.)', async () => {
    const kontext = { spieler: SPIELER, chips: {} };
    let z = neu();
    const tu = (aktion: Parameters<typeof erfundeneWahrheit.reduce>[1]) => {
      const r = erfundeneWahrheit.reduce(z, aktion, kontext);
      if (!r.ok) throw new Error(r.grund);
      z = r.wert.zustand;
    };
    tu({
      typ: 'erfinden',
      spieler: erfundeneWahrheit.schritt(z).offen[0]!,
      text: 'Ein Hut für Kutscher',
    });
    for (let n = 0; n < 6 && erfundeneWahrheit.schritt(z).offen.length > 0; n += 1)
      tu({ typ: 'waehlen', spieler: erfundeneWahrheit.schritt(z).offen[0]!, option: 0 });
    await render(
      <EngeProvider value={ENGE_MAX}>
        <ErfundeneWahrheitRunde zustand={z} spieler={SPIELER} pausiert={false} senden={jest.fn()} />
      </EngeProvider>,
    );
    await vor(3_000);
    const zeilen = () =>
      [0, 1, 2].map((i) => textVon(screen.getByTestId(`ew-aufgedeckt-dazu-${i}`)));
    // Ohne gemessene Breite steht der ganze Text da.
    expect(zeilen().every((text) => / · /.test(text))).toBe(true);
    // Breit genug: bleibt ganz. Viel zu schmal: nur noch, woher die Erklärung kommt.
    const messe = async (breite: number) => {
      for (const i of [0, 1, 2])
        await fireEvent(screen.getByTestId(`ew-aufgedeckt-dazu-${i}-platz`), 'layout', {
          nativeEvent: { layout: { width: breite } },
        });
    };
    await messe(600);
    expect(zeilen().every((text) => / · /.test(text))).toBe(true);
    await messe(120);
    expect(zeilen().sort()).toEqual(
      ['Die wahre Erklärung', 'Erfunden von Spieler C', 'Köder der App'].sort(),
    );
  });

  it('zeigt die Erklärung auf kleinen, sehr knappen Handys hinter einem Knopf (Prüfung 26.12.)', async () => {
    const kontext = { spieler: SPIELER, chips: {} };
    let z = neu();
    const tu = (aktion: Parameters<typeof erfundeneWahrheit.reduce>[1]) => {
      const r = erfundeneWahrheit.reduce(z, aktion, kontext);
      if (!r.ok) throw new Error(r.grund);
      z = r.wert.zustand;
    };
    tu({ typ: 'zeitAbgelaufen', spieler: erfundeneWahrheit.schritt(z).offen[0]! });
    for (let n = 0; n < 6 && erfundeneWahrheit.schritt(z).offen.length > 0; n += 1)
      tu({ typ: 'waehlen', spieler: erfundeneWahrheit.schritt(z).offen[0]!, option: 0 });
    const runde = (
      <ErfundeneWahrheitRunde zustand={z} spieler={SPIELER} pausiert={false} senden={jest.fn()} />
    );
    // Normal hohes Handy: Die Erklärung steht da, auch wenn es knapp ist.
    const gross = await render(<EngeProvider value={ENGE_MAX}>{runde}</EngeProvider>);
    await vor(3_000);
    expect(screen.getByTestId('ew-erklaerung')).toHaveTextContent(BEGRIFF.erklaerung);
    expect(screen.queryByTestId('ew-erklaerung-knopf')).toBeNull();
    await gross.unmount();

    // Kleines Handy (640 hoch) und sehr knapp: Knopf statt Text, der Text steht im Fenster.
    const dims = jest
      .spyOn(jest.requireActual('react-native'), 'useWindowDimensions')
      .mockReturnValue({ width: 360, height: 640, scale: 2, fontScale: 1 });
    await render(<EngeProvider value={ENGE_MAX}>{runde}</EngeProvider>);
    await vor(3_000);
    expect(screen.queryByTestId('ew-erklaerung')).toBeNull();
    await fireEvent.press(screen.getByTestId('ew-erklaerung-knopf'));
    expect(screen.getByTestId('ew-erklaerung-fenster')).toHaveTextContent(
      new RegExp(BEGRIFF.erklaerung.slice(0, 30)),
    );
    dims.mockRestore();
  });
});

function textVon(e: { props: { children?: unknown } }): string {
  return String(e.props.children ?? '');
}
