import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ScrolltProvider } from './Scrollflaeche';
import { Schrift } from './Schrift';
import { Taste } from './Taste';

const BERUEHRUNG = { nativeEvent: {} };

describe('Taste (DECISIONS „Knöpfe reagieren sofort“)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('löst schon beim Berühren aus und beim Loslassen nicht noch einmal', async () => {
    const tipp = jest.fn();
    await render(
      <Taste onPress={tipp} testID="t">
        <Schrift>Weiter</Schrift>
      </Taste>,
    );
    const taste = screen.getByTestId('t');
    await fireEvent(taste, 'pressIn', BERUEHRUNG);
    expect(tipp).toHaveBeenCalledTimes(1);
    await fireEvent.press(taste);
    await fireEvent(taste, 'pressOut', BERUEHRUNG);
    expect(tipp).toHaveBeenCalledTimes(1);
  });

  it('zählt jeden neuen Fingerdruck wieder, auch nach einem abgebrochenen', async () => {
    const tipp = jest.fn();
    await render(
      <Taste onPress={tipp} testID="t">
        <Schrift>Weiter</Schrift>
      </Taste>,
    );
    const taste = screen.getByTestId('t');
    // Erster Druck: Finger rutscht weg, es kommt kein „Loslassen auf dem Knopf“.
    await fireEvent(taste, 'pressIn', BERUEHRUNG);
    await fireEvent(taste, 'pressOut', BERUEHRUNG);
    await act(async () => {
      jest.runOnlyPendingTimers();
    });
    // Danach löst ein Screenreader (nur `onPress`, ohne Berührung) ganz normal aus.
    await fireEvent.press(taste);
    expect(tipp).toHaveBeenCalledTimes(2);
    await fireEvent(taste, 'pressIn', BERUEHRUNG);
    expect(tipp).toHaveBeenCalledTimes(3);
  });

  it('löst ohne Berührung über onPress aus (Screenreader)', async () => {
    const tipp = jest.fn();
    await render(
      <Taste onPress={tipp} testID="t">
        <Schrift>Weiter</Schrift>
      </Taste>,
    );
    await fireEvent.press(screen.getByTestId('t'));
    expect(tipp).toHaveBeenCalledTimes(1);
  });

  it('wartet auf das Loslassen, wenn sich der Bildschirm scrollen lässt', async () => {
    const tipp = jest.fn();
    await render(
      <ScrolltProvider value>
        <Taste onPress={tipp} testID="t">
          <Schrift>Weiter</Schrift>
        </Taste>
      </ScrolltProvider>,
    );
    const taste = screen.getByTestId('t');
    await fireEvent(taste, 'pressIn', BERUEHRUNG);
    expect(tipp).not.toHaveBeenCalled();
    await fireEvent.press(taste);
    expect(tipp).toHaveBeenCalledTimes(1);
  });

  it('wartet mit sofort={false} auf das Loslassen', async () => {
    const tipp = jest.fn();
    await render(
      <Taste sofort={false} onPress={tipp} testID="t">
        <Schrift>Haare</Schrift>
      </Taste>,
    );
    const taste = screen.getByTestId('t');
    await fireEvent(taste, 'pressIn', BERUEHRUNG);
    expect(tipp).not.toHaveBeenCalled();
    await fireEvent.press(taste);
    expect(tipp).toHaveBeenCalledTimes(1);
  });

  it('wartet auf das Loslassen, wenn langes Drücken etwas anderes tut', async () => {
    const tipp = jest.fn();
    const lang = jest.fn();
    await render(
      <Taste onPress={tipp} onLongPress={lang} testID="t">
        <Schrift>Weiter</Schrift>
      </Taste>,
    );
    await fireEvent(screen.getByTestId('t'), 'pressIn', BERUEHRUNG);
    expect(tipp).not.toHaveBeenCalled();
  });

  it('reicht onPressIn und onPressOut weiter und lässt den Finger weiter abrutschen', async () => {
    const rein = jest.fn();
    const raus = jest.fn();
    await render(
      <Taste onPress={() => undefined} onPressIn={rein} onPressOut={raus} testID="t">
        <Schrift>Weiter</Schrift>
      </Taste>,
    );
    const taste = screen.getByTestId('t');
    await fireEvent(taste, 'pressIn', BERUEHRUNG);
    await fireEvent(taste, 'pressOut', BERUEHRUNG);
    expect(rein).toHaveBeenCalledTimes(1);
    expect(raus).toHaveBeenCalledTimes(1);
  });

  it('ein gesperrter Knopf löst nicht aus', async () => {
    const tipp = jest.fn();
    await render(
      <Taste disabled onPress={tipp} testID="t">
        <Schrift>Weiter</Schrift>
      </Taste>,
    );
    const taste = screen.getByTestId('t');
    await fireEvent(taste, 'pressIn', BERUEHRUNG);
    await fireEvent.press(taste);
    expect(tipp).not.toHaveBeenCalled();
  });
});
