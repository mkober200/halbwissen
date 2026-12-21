import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Schrift } from '@/ui/Schrift';
import { BandBlock } from './gemeinsam';

describe('BandBlock', () => {
  it('zieht das Folgende in den Bogen, damit eine Karte hineinragt', async () => {
    await render(
      <BandBlock testID="block">
        <Schrift>Film mit S</Schrift>
      </BandBlock>,
    );
    const stil = StyleSheet.flatten(screen.getByTestId('block').props.style);
    expect(stil.marginBottom).toBeLessThan(0);
  });

  it('lässt mit „luft“ den normalen Abstand für Fließtext', async () => {
    await render(
      <BandBlock luft testID="block">
        <Schrift>Film mit S</Schrift>
      </BandBlock>,
    );
    const stil = StyleSheet.flatten(screen.getByTestId('block').props.style) ?? {};
    expect(stil.marginBottom ?? 0).toBe(0);
  });
});
