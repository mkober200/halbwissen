import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Keyboard } from 'react-native';

import { Scrollflaeche } from './Scrollflaeche';
import { Schrift } from './Schrift';
import { scrolleNachOben } from './scrollen';

jest.mock('./scrollen', () => ({ scrolleNachOben: jest.fn() }));

type Hoerer = () => void;

describe('Scrollflaeche (DECISIONS „Nichts bleibt oben abgeschnitten“)', () => {
  const hoerer: Record<string, Hoerer[]> = {};
  const scrollTo = scrolleNachOben as jest.Mock;

  beforeEach(() => {
    for (const k of Object.keys(hoerer)) delete hoerer[k];
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((name: string, fn: Hoerer) => {
      const liste = (hoerer[name] ??= []);
      liste.push(fn);
      return { remove: () => void liste.splice(liste.indexOf(fn), 1) };
    }) as never);
    scrollTo.mockClear();
  });
  afterEach(() => jest.restoreAllMocks());

  async function zeige(schluessel = 'a') {
    const ansicht = await render(
      <Scrollflaeche schluessel={schluessel}>
        <Schrift>Inhalt</Schrift>
      </Scrollflaeche>,
    );
    const flaeche = screen.getByTestId('scrollflaeche');
    return { ansicht, flaeche };
  }

  /** Meldet Höhe der Fläche und des Inhalts wie das Gerät. */
  async function masse(flaeche: ReturnType<typeof screen.getByTestId>, h: number, i: number) {
    await fireEvent(flaeche, 'layout', { nativeEvent: { layout: { height: h } } });
    await fireEvent(flaeche, 'contentSizeChange', 390, i);
  }

  async function tastatur(name: string) {
    await act(async () => {
      for (const fn of [...(hoerer[name] ?? [])]) fn();
    });
  }

  it('scrollt nicht, wenn der Inhalt passt, und scrollt, wenn er zu hoch ist', async () => {
    const { flaeche } = await zeige();
    await masse(flaeche, 700, 700);
    expect(screen.getByTestId('scrollflaeche').props.scrollEnabled).toBe(false);
    await masse(flaeche, 700, 900);
    expect(screen.getByTestId('scrollflaeche').props.scrollEnabled).toBe(true);
  });

  it('springt zurück nach oben, wenn die Tastatur zugeht und der Inhalt passt', async () => {
    const { flaeche } = await zeige();
    await masse(flaeche, 700, 700);
    await tastatur('keyboardDidShow');
    scrollTo.mockClear();
    await tastatur('keyboardDidHide');
    expect(scrollTo).toHaveBeenCalled();
  });

  it('lässt einen langen Inhalt beim Schließen der Tastatur, wo er ist', async () => {
    const { flaeche } = await zeige();
    await masse(flaeche, 700, 1200);
    await tastatur('keyboardDidShow');
    scrollTo.mockClear();
    await tastatur('keyboardDidHide');
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('schiebt bei offener Tastatur nichts zurück, damit das Eingabefeld sichtbar bleibt', async () => {
    const { flaeche } = await zeige();
    await masse(flaeche, 700, 700);
    await tastatur('keyboardDidShow');
    scrollTo.mockClear();
    await fireEvent.scroll(flaeche, { nativeEvent: { contentOffset: { y: 120 } } });
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('holt einen verschobenen Inhalt zurück, wenn alles passt und keine Tastatur offen ist', async () => {
    const { flaeche } = await zeige();
    await masse(flaeche, 700, 700);
    scrollTo.mockClear();
    await fireEvent.scroll(flaeche, { nativeEvent: { contentOffset: { y: 120 } } });
    expect(scrollTo).toHaveBeenCalled();
  });

  it('beginnt bei einem neuen Bildschirm wieder oben, auch wenn der Inhalt lang ist', async () => {
    const { ansicht, flaeche } = await zeige('zwischenstand|1');
    await masse(flaeche, 700, 1200);
    scrollTo.mockClear();
    await ansicht.rerender(
      <Scrollflaeche schluessel="spiel|2">
        <Schrift>Inhalt</Schrift>
      </Scrollflaeche>,
    );
    expect(scrollTo).toHaveBeenCalled();
  });
});
