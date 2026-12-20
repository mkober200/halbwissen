import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { BandFuss, BandMitte } from './Kopfband';
import { Schrift } from './Schrift';

describe('BandMitte (DECISIONS „Alles senkrecht mittig“)', () => {
  it('setzt den Inhalt senkrecht in die Mitte', async () => {
    await render(
      <BandMitte>
        <Schrift>Zwischenstand</Schrift>
      </BandMitte>,
    );
    expect(screen.getByText('Zwischenstand')).toBeOnTheScreen();
    expect(StyleSheet.flatten(screen.getByTestId('band-mitte').props.style)).toMatchObject({
      flexGrow: 1,
      justifyContent: 'center',
    });
  });

  it('lässt die Farbfläche nach oben bis ans Kopfband wachsen', async () => {
    await render(
      <BandMitte>
        <BandFuss>
          <Schrift>Lars ist dran</Schrift>
        </BandFuss>
      </BandMitte>,
    );
    const hoch = StyleSheet.flatten(screen.getByTestId('band-hoch').props.style);
    expect(hoch).toMatchObject({ position: 'absolute', bottom: '100%' });
    expect(hoch.height).toBeGreaterThanOrEqual(1400);
    expect(screen.getByTestId('band-hoch').props.pointerEvents).toBe('none');
  });

  it('ohne BandMitte bleibt die Farbfläche, wie sie ist', async () => {
    await render(
      <BandFuss>
        <Schrift>Lars ist dran</Schrift>
      </BandFuss>,
    );
    expect(screen.queryByTestId('band-hoch')).toBeNull();
  });
});
