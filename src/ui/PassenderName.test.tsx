import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { gemeinsamerNameFaktor, NAME_KLEINSTES, nameFaktor, PassenderName } from './PassenderName';
import { schriftgroesse } from './tokens';
import { zeilenBreite } from './trennung';

/** Prüfung 26.12.2026: Lange Namen wurden in engen Kacheln und in zwei Spalten zu „Ma…“. */
describe('PassenderName', () => {
  const pt = schriftgroesse.text;
  const breit = zeilenBreite('Maximilian', pt);

  it('lässt die Schrift, wie sie ist, solange der Name passt oder nichts gemessen ist', () => {
    expect(nameFaktor('Maximilian', null, pt)).toBe(1);
    expect(nameFaktor('Maximilian', breit, pt)).toBe(1);
    expect(nameFaktor('Mia', 60, pt)).toBe(1);
  });

  it('macht die Schrift genau so viel kleiner, dass der Name passt', () => {
    expect(nameFaktor('Maximilian', breit * 0.9, pt)).toBeCloseTo(0.9, 5);
  });

  it('wird nie kleiner als die kleinste Schrift der App (15 pt), danach kürzt die Zeile mit „…“', () => {
    expect(pt * NAME_KLEINSTES).toBeCloseTo(schriftgroesse.minimum, 5);
    expect(nameFaktor('Maximilian', breit * 0.4, pt)).toBe(NAME_KLEINSTES);
    expect(nameFaktor('Maximilian', 0, pt)).toBe(NAME_KLEINSTES);
  });

  it('nimmt für alle Kacheln einer Auswahl den kleinsten nötigen Faktor', () => {
    expect(gemeinsamerNameFaktor(['Mia', 'Ben'], breit * 0.9, pt)).toBe(1);
    expect(gemeinsamerNameFaktor(['Mia', 'Maximilian'], breit * 0.9, pt)).toBeCloseTo(0.9, 5);
    expect(gemeinsamerNameFaktor(['Mia', 'Maximilian'], null, pt)).toBe(1);
  });

  it('nimmt den festen Faktor, wenn einer vorgegeben ist', async () => {
    await render(<PassenderName name="Mia" faktor={0.9} testID="name" />);
    expect(StyleSheet.flatten(screen.getByTestId('name').props.style).fontSize).toBeCloseTo(
      pt * 0.9,
      3,
    );
  });

  it('stellt die Schrift nach der gemessenen Breite ein und behält die Zeilenhöhe', async () => {
    await render(<PassenderName name="Maximilian" testID="name" />);
    const stil = () => StyleSheet.flatten(screen.getByTestId('name').props.style);
    const vorher = stil();
    expect(vorher.fontSize).toBe(pt);
    await fireEvent(screen.getByTestId('name-platz'), 'layout', {
      nativeEvent: { layout: { width: breit * 0.9, height: 20, x: 0, y: 0 } },
    });
    expect(stil().fontSize).toBeCloseTo(pt * 0.9, 3);
    expect(stil().lineHeight).toBe(vorher.lineHeight);
    expect(screen.getByTestId('name').props.numberOfLines).toBe(1);
  });
});
