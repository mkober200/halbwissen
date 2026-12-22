import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Schrift } from '@/ui/Schrift';
import { BandBlock, FrageKopf } from './gemeinsam';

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
