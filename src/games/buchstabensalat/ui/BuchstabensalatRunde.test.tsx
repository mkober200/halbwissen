import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { spielerListe, spieleRunde } from '@/engine/testhilfen';
import { Zufall } from '@/engine/zufall';
import { aktuelleAufgabe, buchstabensalat, type BuchstabensalatAktion } from '../logic';

import { BuchstabensalatRunde } from './BuchstabensalatRunde';

const leute = spielerListe(3);

async function zeigeZug() {
  const start = buchstabensalat.start({ spieler: leute, modus: 'einHandy' }, [], new Zufall(7));
  const { zustand } = spieleRunde(
    buchstabensalat,
    start,
    leute,
    leute.map((s) => ({ typ: 'wette', spieler: s.id, auf: null, einsatz: 0 }) as const),
  );
  const am = buchstabensalat.schritt(zustand).offen[0]!;
  const steine = aktuelleAufgabe(zustand, am)!.steine;
  const gesendet: BuchstabensalatAktion[] = [];
  await render(
    <BuchstabensalatRunde
      zustand={zustand}
      spieler={leute}
      pausiert={false}
      senden={(a) => gesendet.push(a as BuchstabensalatAktion)}
    />,
  );
  await fireEvent.press(screen.getByTestId('bs-start'));
  return { steine, gesendet };
}

const gelegt = () => screen.getByTestId('bs-wort').props.accessibilityLabel as string;

describe('Buchstabensalat: Buchstaben durch erneutes Antippen wegnehmen (DECISIONS.md)', () => {
  it('hat keinen Zurück-Knopf mehr, sondern einen Hinweis', async () => {
    await zeigeZug();
    expect(screen.queryByTestId('bs-zurueck')).toBeNull();
    expect(screen.getByTestId('bs-hinweis')).toBeTruthy();
  });

  it('nimmt einen gelegten Buchstaben weg, wenn man den Stein noch mal antippt', async () => {
    const { steine } = await zeigeZug();
    await fireEvent.press(screen.getByTestId('bs-stein-0'));
    await fireEvent.press(screen.getByTestId('bs-stein-1'));
    expect(gelegt()).toBe(`Gelegt: ${steine[0]}${steine[1]}`);
    // Den ersten Stein noch mal: weg, der zweite rückt nach vorn.
    await fireEvent.press(screen.getByTestId('bs-stein-0'));
    expect(gelegt()).toBe(`Gelegt: ${steine[1]}`);
  });

  it('nimmt einen Buchstaben auch weg, wenn man sein Feld im Wort antippt', async () => {
    const { steine } = await zeigeZug();
    await fireEvent.press(screen.getByTestId('bs-stein-2'));
    await fireEvent.press(screen.getByTestId('bs-stein-0'));
    expect(gelegt()).toBe(`Gelegt: ${steine[2]}${steine[0]}`);
    await fireEvent.press(screen.getByTestId('bs-feld-0'));
    expect(gelegt()).toBe(`Gelegt: ${steine[0]}`);
  });
});
