import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { ModusKarte } from '../bildschirme/ModusKarte';
import { StufenWahl } from '../partie/ui/StufenWahl';
import type { Spielstufe } from '../content/ziehen';
import { Banner } from './Banner';
import { Bildschirm } from './Bildschirm';
import { DialogKarte } from './Dialog';
import { Schalter } from './Schalter';
import { Schrift } from './Schrift';
import { symbol } from './symbole';

function SchalterTest() {
  const [an, setAn] = useState(false);
  return <Schalter titel="Sound" beschreibung="Klack" wert={an} onAendern={setAn} testID="s" />;
}

function AlterTest() {
  const [stufe, setStufe] = useState<Spielstufe>({ schwierigkeit: 2, ab18: false });
  return <StufenWahl wert={stufe} onWahl={setStufe} />;
}

describe('Menüs im neuen Design', () => {
  it('Bildschirm zeigt den Titel als Überschrift und „Zurück“ ruft zurück', async () => {
    const zurueck = jest.fn();
    await render(
      <Bildschirm titel="Einstellungen" onZurueck={zurueck} unten={<Schrift>Unten</Schrift>}>
        <Schrift>Inhalt</Schrift>
      </Bildschirm>,
    );
    expect(screen.getByRole('header')).toHaveTextContent('Einstellungen');
    expect(screen.getByText('Inhalt')).toBeOnTheScreen();
    expect(screen.getByText('Unten')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Zurück'));
    expect(zurueck).toHaveBeenCalledTimes(1);
  });

  it('Bildschirm ohne Titel hat keine Kopfzeile', async () => {
    await render(
      <Bildschirm>
        <Schrift>Inhalt</Schrift>
      </Bildschirm>,
    );
    expect(screen.queryByRole('header')).toBeNull();
    expect(screen.queryByTestId('zurueck')).toBeNull();
  });

  it('Schalter schaltet beim Antippen der Zeile um und meldet den Zustand', async () => {
    await render(<SchalterTest />);
    const zeile = screen.getByTestId('s');
    expect(zeile).not.toBeChecked();
    await fireEvent.press(zeile);
    expect(zeile).toBeChecked();
    await fireEvent.press(zeile);
    expect(zeile).not.toBeChecked();
  });

  it('Stufenwahl: Stufe sofort, 18+ erst nach der Bestätigung, aus ohne Rückfrage', async () => {
    await render(<AlterTest />);
    expect(screen.getByTestId('alter-mittel')).toBeChecked();
    await fireEvent.press(screen.getByTestId('alter-schwer'));
    expect(screen.getByTestId('alter-schwer')).toBeChecked();
    expect(screen.getByTestId('alter-mittel')).not.toBeChecked();
    await fireEvent.press(screen.getByTestId('alter-ab18'));
    expect(screen.getByTestId('alter-ab18')).not.toBeChecked();
    await fireEvent.press(screen.getByTestId('alters-dialog-ja'));
    expect(screen.getByTestId('alter-ab18')).toBeChecked();
    expect(screen.getByTestId('alter-schwer')).toBeChecked();
    await fireEvent.press(screen.getByTestId('alter-ab18'));
    expect(screen.getByTestId('alter-ab18')).not.toBeChecked();
  });

  it('Modus-Karte: ohne Aktion gesperrt und mit „Bald“ beschriftet', async () => {
    const los = jest.fn();
    await render(
      <>
        <ModusKarte titel="Ein Handy" text="Text" symbol={symbol.handy} onPress={los} testID="a" />
        <ModusKarte titel="Lobby" text="Text" symbol={symbol.geraete} testID="b" />
      </>,
    );
    await fireEvent.press(screen.getByTestId('a'));
    expect(los).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('b')).toBeDisabled();
    expect(screen.getByText('Bald')).toBeOnTheScreen();
  });

  it('Dialog und Banner zeigen Titel, Text und Aktionen', async () => {
    const ja = jest.fn();
    await render(
      <>
        <DialogKarte
          titel="Sicher?"
          text="Wirklich"
          haupt={{ titel: 'Ja', onPress: ja }}
          testID="d"
        />
        <Banner art="fehler" titel="Oje" text="Verbindung weg" testID="b" />
      </>,
    );
    await fireEvent.press(screen.getByTestId('d-ja'));
    expect(ja).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('b')).toHaveTextContent(/Oje.*Verbindung weg/);
  });
});
