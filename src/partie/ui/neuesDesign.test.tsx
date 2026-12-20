import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { leseAvatar } from '@/engine/avatar';
import { Auswahl } from '@/ui/Auswahl';

import {
  Bereit,
  ChipDelta,
  ErgebnisKopf,
  FrageKopf,
  hochkantFuer,
  Merkzettel,
  spaltenFuer,
} from './gemeinsam';
import { SpielerZeile, stimmungFuer } from './SpielerZeile';

const lisa = { id: 's1', name: 'Lisa', avatar: leseAvatar({ figur: 1, farbe: 1 }), chips: 1000 };

describe('Gesichter nach Gewinn und Verlust', () => {
  it('ist ohne Veränderung normal, bei Gewinn froh, bei Verlust traurig', () => {
    expect(stimmungFuer(undefined)).toBe('normal');
    expect(stimmungFuer(0)).toBe('normal');
    expect(stimmungFuer(150)).toBe('froh');
    expect(stimmungFuer(-50)).toBe('traurig');
  });

  it('zeigt die Zeile mit Name, Zusatz und Chip-Veränderung', async () => {
    await render(
      <SpielerZeile
        name="Lisa"
        avatar={lisa.avatar}
        zusatz="schätzt 3"
        hinten={<ChipDelta betrag={100} testID="delta" />}
        hervorgehoben
        testID="zeile"
      />,
    );
    expect(screen.getByTestId('zeile')).toBeOnTheScreen();
    expect(screen.getByText('schätzt 3')).toBeOnTheScreen();
    expect(screen.getByTestId('delta')).toHaveTextContent('+100');
  });

  it('schreibt Verlust mit Minus und keine Veränderung als ±0', async () => {
    await render(
      <>
        <ChipDelta betrag={-70} testID="minus" />
        <ChipDelta betrag={0} testID="null" />
      </>,
    );
    expect(screen.getByTestId('minus')).toHaveTextContent('−70');
    expect(screen.getByTestId('null')).toHaveTextContent('±0');
  });
});

describe('Spieler-Kacheln', () => {
  it('stehen bis sechs Spieler hochkant, auf kleinen Handys nie', () => {
    expect(hochkantFuer(3, false)).toBe(true);
    expect(hochkantFuer(6, false)).toBe(true);
    expect(hochkantFuer(7, false)).toBe(false);
    expect(hochkantFuer(5, true)).toBe(false);
  });

  it('bekommen mit mehr Spielern mehr Spalten', () => {
    expect(spaltenFuer(3, false)).toBe(1);
    expect(spaltenFuer(8, false)).toBe(2);
    expect(spaltenFuer(12, false)).toBe(3);
    expect(spaltenFuer(12, true)).toBe(4);
  });
});

describe('Bausteine der Spielbildschirme', () => {
  it('zeigt die Antwort als Überschrift mit Frage und Zeilen darum', async () => {
    await render(
      <ErgebnisKopf
        frage="Wie lang ist die Grenze?"
        oben="Richtig ist"
        wert="816 Kilometer"
        unten="Lisa war am nächsten dran"
        testID="antwort"
      />,
    );
    expect(screen.getByRole('header')).toHaveTextContent('816 Kilometer');
    expect(screen.getByTestId('antwort')).toHaveTextContent('816 Kilometer');
    expect(screen.getByText('Wie lang ist die Grenze?')).toBeOnTheScreen();
    expect(screen.getByText('Richtig ist')).toBeOnTheScreen();
    expect(screen.getByText('Lisa war am nächsten dran')).toBeOnTheScreen();
  });

  it('zeigt die Frage als Karte mit Nummer und Hinweis', async () => {
    await render(
      <FrageKopf frage="Was ist höher?" oben="Frage 1 von 2" unten="Antwort in Metern" />,
    );
    expect(screen.getByRole('header')).toHaveTextContent('Was ist höher?');
    expect(screen.getByText('Frage 1 von 2')).toBeOnTheScreen();
    expect(screen.getByText('Antwort in Metern')).toBeOnTheScreen();
  });

  it('zeigt auf dem Zettel Titel, Text und kleine Zeile', async () => {
    await render(
      <Merkzettel
        art="richtig"
        titel="Die Behauptung stimmt."
        text="Erklärung"
        klein="Nur du siehst das."
        testID="loesung"
      />,
    );
    expect(screen.getByTestId('loesung')).toHaveTextContent('Die Behauptung stimmt.');
    expect(screen.getByText('Erklärung')).toBeOnTheScreen();
    expect(screen.getByText('Nur du siehst das.')).toBeOnTheScreen();
  });

  it('startet den Zug erst mit dem Knopf, und gar nicht in der Pause', async () => {
    const onLos = jest.fn();
    const { rerender } = await render(
      <Bereit
        spieler={lisa}
        titel="Gib das Handy Lisa."
        oben="Durchgang 1 von 2"
        text="Tipp die Buchstaben an."
        knopf="Los, Lisa!"
        onLos={onLos}
        testID="bereit"
        knopfTestID="start"
      />,
    );
    expect(screen.getByText('Gib das Handy Lisa.')).toBeOnTheScreen();
    expect(screen.getByText('Durchgang 1 von 2')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('start'));
    expect(onLos).toHaveBeenCalledTimes(1);

    await rerender(
      <Bereit
        spieler={lisa}
        titel="Gib das Handy Lisa."
        text="Tipp die Buchstaben an."
        knopf="Los, Lisa!"
        onLos={onLos}
        deaktiviert
        knopfTestID="start"
      />,
    );
    await fireEvent.press(screen.getByTestId('start'));
    expect(onLos).toHaveBeenCalledTimes(1);
  });

  it('markiert in der Auswahl nur die gewählte Möglichkeit', async () => {
    const onWahl = jest.fn();
    await render(
      <Auswahl
        beschriftung="Und du?"
        wert="ja"
        onWahl={onWahl}
        optionen={[
          { wert: 'ja', titel: 'Ja' },
          { wert: 'nein', titel: 'Nein' },
        ]}
      />,
    );
    expect(screen.getByRole('radio', { name: 'Ja' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Nein' })).not.toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Nein' }));
    expect(onWahl).toHaveBeenCalledWith('nein');
  });
});
