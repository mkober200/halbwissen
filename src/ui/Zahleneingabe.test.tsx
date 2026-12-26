import '@/i18n';

import { render, screen } from '@testing-library/react-native';
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native';

import { TIPPFLAECHE_MIN } from './tokens';
import { Zahleneingabe } from './Zahleneingabe';

/** DECISIONS.md „Schätz & Wette: Knöpfe auf dem kleinsten Handy im Bild“ */
describe('Zahleneingabe, sehr knapp gesetzt', () => {
  type Stil = { minHeight?: number; fontSize?: number };
  const stil = (el: { props: { style?: unknown } }): Stil => {
    const roh = el.props.style;
    const wert =
      typeof roh === 'function'
        ? (roh as (z: { pressed: boolean }) => unknown)({ pressed: false })
        : roh;
    return StyleSheet.flatten(wert as StyleProp<ViewStyle>) as Stil;
  };

  it('hat eine kleinere Anzeige und engere Reihen', async () => {
    const ansicht = await render(<Zahleneingabe wert="" onAendern={() => {}} einheit="Meter" />);
    const normal = stil(screen.getByTestId('zahleneingabe-wert')).fontSize ?? 0;
    await ansicht.rerender(<Zahleneingabe wert="" onAendern={() => {}} einheit="Meter" eng />);
    const eng = stil(screen.getByTestId('zahleneingabe-wert')).fontSize ?? 0;
    expect(eng).toBeLessThan(normal);
    // Die Zahl bleibt die größte Schrift auf dem Bildschirm.
    expect(eng).toBeGreaterThanOrEqual(26);
  });

  it('lässt die Tasten mindestens 48 pt hoch', async () => {
    await render(<Zahleneingabe wert="12" onAendern={() => {}} eng />);
    for (const taste of screen.getAllByRole('button'))
      expect(stil(taste).minHeight).toBeGreaterThanOrEqual(TIPPFLAECHE_MIN);
    expect(screen.getAllByRole('button')).toHaveLength(11);
  });
});
