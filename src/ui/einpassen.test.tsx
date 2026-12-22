import { act, render, screen } from '@testing-library/react-native';
import { useEffect } from 'react';

import { EINPASSEN_PAUSE_MS, naechsteEnge, useEinpassen, vergissEnge } from './einpassen';
import { FensterProvider } from './fenster';
import { type PlatzMelder, PlatzMelderProvider } from './Scrollflaeche';
import { Schrift } from './Schrift';

/** Der Melder, den der Rahmen der Scrollfläche gibt; die Probe reicht ihn an den Test weiter. */
const melder: { aktuell: PlatzMelder } = { aktuell: () => undefined };
const melde: PlatzMelder = (inhalt, platz) => melder.aktuell(inhalt, platz);

function Probe({ schluessel, art }: { schluessel: string; art: string }) {
  const { enge, meldePlatz } = useEinpassen(schluessel, art);
  useEffect(() => {
    melder.aktuell = meldePlatz;
  }, [meldePlatz]);
  return <Schrift testID="enge">{String(enge)}</Schrift>;
}

async function zeige(
  schluessel = 'spiel|0|schaetzWette|eingabe|m1',
  art = 'spiel|schaetzWette|eingabe|4',
  hoehe = 844,
) {
  return render(
    <FensterProvider value={{ width: 390, height: hoehe }}>
      <Probe schluessel={schluessel} art={art} />
    </FensterProvider>,
  );
}

/** Die Scrollfläche meldet Inhalt und Platz; gerechnet wird erst nach einer kurzen Pause. */
async function messe(inhalt: number, platz: number) {
  await act(async () => {
    melde(inhalt, platz);
    jest.advanceTimersByTime(EINPASSEN_PAUSE_MS + 10);
  });
}

// DECISIONS.md „Kein Scrollen: Bildschirme passen sich an“
describe('Bildschirm wird knapper gesetzt, wenn er nicht passt', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    vergissEnge();
  });
  afterEach(() => jest.useRealTimers());

  it('passt der Inhalt, bleibt alles normal', async () => {
    await zeige();
    await messe(600, 700);
    expect(screen.getByTestId('enge')).toHaveTextContent('0');
  });

  it('fehlt wenig Platz: erst leicht gerafft, dann knapp, dann sehr knapp, nie zurück', async () => {
    await zeige();
    await messe(715, 700);
    expect(screen.getByTestId('enge')).toHaveTextContent('1');
    await messe(708, 700);
    expect(screen.getByTestId('enge')).toHaveTextContent('2');
    await messe(704, 700);
    expect(screen.getByTestId('enge')).toHaveTextContent('3');
    // Knapper geht es nicht, und passt es wieder, bleibt die Stufe (sonst spränge der Bildschirm).
    await messe(704, 700);
    await messe(600, 700);
    expect(screen.getByTestId('enge')).toHaveTextContent('3');
  });

  it('bringt eine Stufe nichts, folgt die nächste von selbst', async () => {
    await zeige();
    await messe(713, 700);
    expect(screen.getByTestId('enge')).toHaveTextContent('1');
    // Der Inhalt ist gleich hoch geblieben: Die Scrollfläche meldet sich nicht noch einmal.
    await act(async () => {
      jest.advanceTimersByTime(2 * EINPASSEN_PAUSE_MS + 10);
    });
    expect(screen.getByTestId('enge')).toHaveTextContent('2');
  });

  it('fehlt mehr Platz: gleich die knappe Fassung', async () => {
    await zeige();
    await messe(750, 700);
    expect(screen.getByTestId('enge')).toHaveTextContent('2');
  });

  it('fehlt viel Platz: gleich die sehr knappe Fassung', async () => {
    await zeige();
    await messe(800, 700);
    expect(screen.getByTestId('enge')).toHaveTextContent('3');
  });

  it('kleines Handy: Die knappe Fassung steht schon, die leichte Stufe wird übersprungen', async () => {
    await zeige(undefined, undefined, 667);
    await messe(560, 550);
    expect(screen.getByTestId('enge')).toHaveTextContent('2');
    await messe(556, 550);
    expect(screen.getByTestId('enge')).toHaveTextContent('3');
  });

  it.each([
    [0, 10, false, 1],
    [0, 24, false, 1],
    [0, 25, false, 2],
    [0, 94, false, 2],
    [0, 95, false, 3],
    [1, 70, false, 2],
    [1, 71, false, 3],
    [2, 1, false, 3],
    [0, 10, true, 2],
    [0, 70, true, 2],
    [0, 71, true, 3],
    [2, 5, true, 3],
  ] as const)(
    'Stufe %i, es fehlen %i pt (kleines Handy: %s): weiter mit Stufe %i',
    (bisher, fehlt, klein, neu) => {
      expect(naechsteEnge(bisher, fehlt, klein)).toBe(neu);
    },
  );

  it('gerechnet wird erst, wenn die Messung zur Ruhe gekommen ist', async () => {
    await zeige();
    await act(async () => {
      melde(800, 700);
      jest.advanceTimersByTime(EINPASSEN_PAUSE_MS - 20);
      // Die Höhe des Inhalts kommt nach: Er passt doch.
      melde(650, 700);
      jest.advanceTimersByTime(EINPASSEN_PAUSE_MS + 10);
    });
    expect(screen.getByTestId('enge')).toHaveTextContent('0');
  });

  it('die Tastatur nimmt Platz weg: Das ändert nichts', async () => {
    await zeige();
    await messe(600, 380);
    expect(screen.getByTestId('enge')).toHaveTextContent('0');
  });

  it('derselbe Schritt beginnt beim nächsten Spieler gleich knapp, ein anderer wieder normal', async () => {
    const ansicht = await zeige();
    await messe(715, 700);
    expect(screen.getByTestId('enge')).toHaveTextContent('1');
    await ansicht.rerender(
      <FensterProvider value={{ width: 390, height: 844 }}>
        <Probe schluessel="spiel|0|schaetzWette|eingabe|m2" art="spiel|schaetzWette|eingabe|4" />
      </FensterProvider>,
    );
    expect(screen.getByTestId('enge')).toHaveTextContent('1');
    await ansicht.rerender(
      <FensterProvider value={{ width: 390, height: 844 }}>
        <Probe
          schluessel="spiel|0|schaetzWette|aufloesung|"
          art="spiel|schaetzWette|aufloesung|4"
        />
      </FensterProvider>,
    );
    expect(screen.getByTestId('enge')).toHaveTextContent('0');
  });

  it('eine alte Messung gilt nicht für den nächsten Bildschirm', async () => {
    const ansicht = await zeige();
    await act(async () => {
      melde(800, 700);
      jest.advanceTimersByTime(EINPASSEN_PAUSE_MS - 20);
    });
    await ansicht.rerender(
      <FensterProvider value={{ width: 390, height: 844 }}>
        <Probe schluessel="zwischenstand|0||" art="zwischenstand|||4" />
      </FensterProvider>,
    );
    // Der neue Bildschirm meldet sich mit seinen eigenen Maßen: Er passt.
    await messe(500, 700);
    expect(screen.getByTestId('enge')).toHaveTextContent('0');
  });

  it('auf dem großen Bildschirm verkleinert sich die Bühne selbst: nichts wird knapper', async () => {
    const aussen = jest.fn();
    await render(
      <FensterProvider value={{ width: 430, height: 700 }}>
        <PlatzMelderProvider value={aussen}>
          <Probe schluessel="a" art="a" />
        </PlatzMelderProvider>
      </FensterProvider>,
    );
    await messe(900, 600);
    expect(aussen).toHaveBeenCalledWith(900, 600);
    expect(screen.getByTestId('enge')).toHaveTextContent('0');
  });
});
