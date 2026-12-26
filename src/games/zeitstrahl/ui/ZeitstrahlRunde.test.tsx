import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { spielerListe, spieleRunde } from '@/engine/testhilfen';
import { Zufall } from '@/engine/zufall';
import { RUECKMELDUNG_MS } from '@/partie/ui/Rueckmeldung';
import type { Ereignis } from '../inhalt';
import { aktuellesEreignis, zeitstrahl, type ZeitstrahlAktion } from '../logic';

import { ZeitstrahlRunde } from './ZeitstrahlRunde';

const ereignisse: Ereignis[] = Array.from({ length: 20 }, (_, i) => ({
  id: `zs-${i}`,
  ereignis: `Testereignis Nummer ${i}`,
  jahr: i % 2 === 0 ? 1000 + i * 50 : -(100 + i * 10),
}));
const spieler = spielerListe(3).map((s, i) => ({ ...s, name: ['Ana', 'Ben', 'Cem'][i] ?? s.id }));

async function warte(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

function nachWetten() {
  const start = zeitstrahl.start(
    { spieler: spielerListe(3), modus: 'einHandy' },
    ereignisse,
    new Zufall(3),
  );
  return spieleRunde(
    zeitstrahl,
    start,
    spielerListe(3),
    spielerListe(3).map((s) => ({ typ: 'wette', spieler: s.id, auf: null, einsatz: 0 })),
  ).zustand;
}

async function zeichne(senden: (a: ZeitstrahlAktion | { typ: string }) => void) {
  await render(
    <ZeitstrahlRunde zustand={nachWetten()} spieler={spieler} pausiert={false} senden={senden} />,
  );
  await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
  await warte(700);
}

describe('Zeitstrahl: Zug (DECISIONS.md)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('zeigt das Ereignis ohne Jahr, nach dem Tipp kurz das Jahr, dann wird gelegt', async () => {
    const z = nachWetten();
    const wer = zeitstrahl.schritt(z).offen[0]!;
    const e = aktuellesEreignis(z, wer)!;
    const start = z.leisten[wer]![0]!;
    const gesendet: (ZeitstrahlAktion | { typ: string })[] = [];
    await zeichne((a) => gesendet.push(a));
    expect(screen.getByTestId('zs-ereignis')).toHaveTextContent(e.ereignis);
    // Zwei Lücken: vor und nach dem Start-Ereignis.
    expect(screen.getByTestId('zs-luecke-0')).toBeOnTheScreen();
    expect(screen.getByTestId('zs-luecke-1')).toBeOnTheScreen();
    const richtigeLuecke = e.jahr <= start.jahr ? 0 : 1;
    await fireEvent.press(screen.getByTestId(`zs-luecke-${richtigeLuecke}`));
    expect(gesendet).toEqual([]);
    expect(screen.getByTestId('zs-rueckmeldung')).toHaveTextContent(/^Richtig!/);
    // Kein zweiter Tipp während der Rückmeldung.
    expect(screen.queryByTestId(`zs-luecke-${richtigeLuecke}`)).toBeNull();
    await warte(RUECKMELDUNG_MS);
    expect(gesendet).toEqual([{ typ: 'legen', spieler: wer, luecke: richtigeLuecke }]);
  });

  it('nennt als Ziel nie mehr Ereignisse, als bis zum Spielende liegen können (Lobby: 7 Züge)', async () => {
    // In der Lobby hat jeder 7 Züge, Schluss ist aber bei 6 liegenden Ereignissen.
    const z = { ...nachWetten(), maxZuege: 7 };
    await render(
      <ZeitstrahlRunde zustand={z} spieler={spieler} pausiert={false} senden={() => {}} />,
    );
    await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
    await warte(700);
    expect(screen.getByText(/Zug 1 von 7 · 1 von 6 liegen/)).toBeOnTheScreen();
    expect(screen.queryByText(/von 8 liegen/)).toBeNull();
  });

  it('sagt bei falschem Tipp das richtige Jahr', async () => {
    const z = nachWetten();
    const wer = zeitstrahl.schritt(z).offen[0]!;
    const e = aktuellesEreignis(z, wer)!;
    const start = z.leisten[wer]![0]!;
    await zeichne(() => undefined);
    const falscheLuecke = e.jahr <= start.jahr ? 1 : 0;
    await fireEvent.press(screen.getByTestId(`zs-luecke-${falscheLuecke}`));
    const jahr = e.jahr < 0 ? `${-e.jahr} v. Chr.` : String(e.jahr);
    expect(screen.getByTestId('zs-rueckmeldung')).toHaveTextContent(`Falsch! Es war ${jahr}.`);
  });

  it('zeigt bei abgelaufener Zeit das Jahr und meldet dann den Ablauf', async () => {
    const wer = zeitstrahl.schritt(nachWetten()).offen[0]!;
    const gesendet: (ZeitstrahlAktion | { typ: string })[] = [];
    await zeichne((a) => gesendet.push(a));
    await warte(40_000);
    expect(screen.getByTestId('zs-rueckmeldung')).toHaveTextContent(/^Zeit um!/);
    expect(gesendet).toEqual([]);
    await warte(RUECKMELDUNG_MS);
    expect(gesendet).toEqual([{ typ: 'zeitAbgelaufen', spieler: wer }]);
  });
});
