/**
 * Knappste Stufe der Spielkarte (kleines Handy mit Joker): Neben „Los geht’s“ steht nur der
 * Joker-Knopf. Ansagen wie „Anna ist als Taschendieb unterwegs!“ stehen darüber; vorher lagen sie
 * mit in der Zeile, nahmen die volle Breite, und „Los geht’s“ war 0 px breit (Durchspieltest 10b).
 */
import '@/i18n';

import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { KNAPPHEIT_PAUSE_MS, Spielkarte } from './Spielkarte';

async function aufKnappsteStufe() {
  const blatt = screen.getByTestId('spielkarte-blatt');
  for (let i = 0; i < 8; i += 1) {
    await fireEvent(blatt, 'layout', { nativeEvent: { layout: { height: 300 } } });
    await fireEvent(blatt, 'contentSizeChange', 390, 3_000 + i);
    await act(async () => {
      jest.advanceTimersByTime(KNAPPHEIT_PAUSE_MS + 10);
    });
  }
}

describe('Spielkarte: Knopf neben „Los geht’s“', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('setzt auf der knappsten Stufe nur den Knopf neben „Los geht’s“, die Ansagen darüber', async () => {
    await render(
      <Spielkarte
        name="Ich trau mir das zu"
        prinzip="Wie viele schaffst du?"
        schritte={['Eins', 'Zwei', 'Drei']}
        chips="Chips"
        onLos={() => {}}
        vorDemKnopf={
          <Text testID="ansage">Maximilian-Alexander ist als Taschendieb unterwegs!</Text>
        }
        knopfNebenLos={<Text testID="joker-knopf">Joker</Text>}
      />,
    );
    await aufKnappsteStufe();
    const los = screen.getByTestId('spielkarte-los');
    // Die Zeile mit „Los geht’s“: ihr Elternteil, dessen Elternteil die Reihe ist.
    let reihe = los.parent;
    while (reihe && StyleSheet.flatten(reihe.props.style)?.flexDirection !== 'row')
      reihe = reihe.parent;
    expect(reihe).toBeTruthy();
    expect(within(reihe!).getByTestId('joker-knopf')).toBeTruthy();
    expect(within(reihe!).queryByTestId('ansage')).toBeNull();
    expect(screen.getByTestId('ansage')).toBeTruthy();
    // „Los geht’s“ behält mindestens die halbe Breite, der Knopf daneben höchstens die Hälfte.
    const [links, rechts] = reihe!.children as unknown as { props: { style: unknown } }[];
    expect(StyleSheet.flatten(rechts!.props.style as never)).toMatchObject({ minWidth: '50%' });
    expect(StyleSheet.flatten(links!.props.style as never)).toMatchObject({ maxWidth: '50%' });
  });

  it('gibt „Los geht’s“ die ganze Breite, wenn daneben kein Knopf steht', async () => {
    // Lobby nach dem Einsetzen: Der eigene Joker ist weg. Vorher blieb die leere linke Spalte
    // samt Abstand stehen, und „Ich bin bereit“ war 8 px eingerückt (Gegenprüfung 10b).
    await render(
      <Spielkarte
        name="Ich trau mir das zu"
        prinzip="Wie viele schaffst du?"
        schritte={['Eins', 'Zwei', 'Drei']}
        chips="Chips"
        onLos={() => {}}
        knopfNebenLos={null}
      />,
    );
    await aufKnappsteStufe();
    let vorfahr = screen.getByTestId('spielkarte-los').parent;
    while (vorfahr) {
      expect(StyleSheet.flatten(vorfahr.props.style)?.flexDirection).not.toBe('row');
      vorfahr = vorfahr.parent;
    }
  });

  it('setzt den Knopf sonst über „Los geht’s“', async () => {
    await render(
      <Spielkarte
        name="Schätz & Wette"
        prinzip="Wer schätzt am besten?"
        schritte={['Eins', 'Zwei', 'Drei']}
        chips="Chips"
        onLos={() => {}}
        knopfNebenLos={<Text testID="joker-knopf">Joker</Text>}
      />,
    );
    expect(screen.getByTestId('joker-knopf')).toBeTruthy();
    expect(screen.getByTestId('spielkarte-los')).toBeTruthy();
  });
});
