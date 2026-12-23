import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { FensterProvider } from '@/ui/fenster';
import { BandMitte, useBandMasse } from '@/ui/Kopfband';
import { Schrift } from '@/ui/Schrift';
import { BandBlock, FrageKopf, Reihum } from './gemeinsam';

/** Kein Abstand darf negativ sein: Sonst rutscht ein Block über den Bogen der Farbfläche. */
function abstaende(testID: string): number[] {
  const stil = StyleSheet.flatten(screen.getByTestId(testID).props.style) ?? {};
  return [stil.marginTop, stil.marginBottom, stil.marginVertical, stil.margin].map((wert) =>
    typeof wert === 'number' ? wert : 0,
  );
}

// DECISIONS.md „Karten liegen nie über der Farbfläche“
describe('Blöcke unter der Farbfläche', () => {
  it('BandBlock zieht das Folgende nicht in den Bogen', async () => {
    await render(
      <BandBlock testID="block">
        <Schrift>Film mit S</Schrift>
      </BandBlock>,
    );
    for (const wert of abstaende('block')) expect(wert).toBeGreaterThanOrEqual(0);
  });

  it('die Fragekarte ragt nicht nach oben in den Bogen', async () => {
    await render(<FrageKopf frage="Wie viele Tasten hat ein Klavier?" unten="Antwort in Tasten" />);
    for (const wert of abstaende('frage-karte')) expect(wert).toBeGreaterThanOrEqual(0);
  });
});

describe('Bogen der Farbfläche je Handyhöhe', () => {
  function Masse() {
    const { bogen, abstand: frei } = useBandMasse();
    return <Schrift testID="masse">{`${bogen}/${frei}`}</Schrift>;
  }

  // Der Inhalt beginnt immer unter dem Bogen; auf kleineren Handys ist der Bogen flacher.
  it.each([
    [667, '14/18'],
    [740, '14/18'],
    [799, '14/18'],
    [800, '28/32'],
    [844, '28/32'],
  ])('bei %i pt Höhe: Bogen/Abstand %s', async (height, erwartet) => {
    await render(
      <FensterProvider value={{ width: 360, height }}>
        <Masse />
      </FensterProvider>,
    );
    expect(screen.getByTestId('masse')).toHaveTextContent(erwartet);
  });
});

// „Lars ist dran“ samt Uhr blieb sonst unter der zweiten Farbfläche verborgen (Lars 23.12.2026:
// Uhr beim Erfinden „wie bei den anderen eher rechts oben“).
describe('Farbfläche im Inhalt von Reihum', () => {
  it('wächst nicht nach oben über „Lars ist dran“ und die Uhr', async () => {
    await render(
      <BandMitte>
        <Reihum
          spieler={{ id: 'a', name: 'Lars', avatar: null, chips: 1000 }}
          geheim={false}
          timerMs={30_000}
          pausiert
          onZeitAbgelaufen={() => undefined}
        >
          <BandBlock>
            <Schrift>Defenestration</Schrift>
          </BandBlock>
        </Reihum>
      </BandMitte>,
    );
    // Nur die Fläche von „Lars ist dran“ reicht bis ans Kopfband, nicht die des Begriffs.
    expect(screen.getAllByTestId('band-hoch')).toHaveLength(1);
    expect(screen.getByTestId('eingabe-timer')).toBeTruthy();
  });
});
