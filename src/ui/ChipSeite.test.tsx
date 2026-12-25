import { render, screen } from '@testing-library/react-native';
import { View } from 'react-native';

import { ChipSeite, SCHMAL_UNTER } from './ChipSeite';

describe('Chip von der Seite (Hänger nach winzigem letzten Chip, 25.12.2026)', () => {
  it('zeichnet sehr schmale Reste als schlichte Fläche, breitere als Grafik', async () => {
    await render(
      <View testID="schmal">
        <ChipSeite breite={0.7} hoehe={14} farbe="#000" />
      </View>,
    );
    expect(JSON.stringify(screen.toJSON())).not.toContain('RNSVG');
    await screen.unmount();
    await render(
      <View testID="breit">
        <ChipSeite breite={SCHMAL_UNTER + 40} hoehe={14} farbe="#000" />
      </View>,
    );
    expect(JSON.stringify(screen.toJSON())).toContain('RNSVG');
  });

  it('zeichnet nichts bei Breite 0 oder kaputten Werten', async () => {
    await render(
      <View testID="leer">
        <ChipSeite breite={0} hoehe={14} farbe="#000" />
        <ChipSeite breite={Number.NaN} hoehe={14} farbe="#000" />
      </View>,
    );
    expect(screen.getByTestId('leer').children).toHaveLength(0);
  });
});
