import '@/i18n';

import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { StyleSheet } from 'react-native';

import { kontext, ok, spielerListe, spieleRunde } from '@/engine/testhilfen';
import type { Spieler } from '@/engine/typen';
import { Zufall } from '@/engine/zufall';
import { ENGE_KNAPP, ENGE_MAX, EngeProvider } from '@/ui/enge';

import type { Begriff } from './erfundeneWahrheit/inhalt';
import { erfundeneWahrheit } from './erfundeneWahrheit/logic';
import { ErfundeneWahrheitRunde } from './erfundeneWahrheit/ui/ErfundeneWahrheitRunde';
import type { FachgebietThema } from './fachgebiet/inhalt';
import { fachgebiet, type FachgebietAktion } from './fachgebiet/logic';
import { FachgebietRunde } from './fachgebiet/ui/FachgebietRunde';
import type { Raetsel } from './fuenfHinweise/inhalt';
import { fuenfHinweise } from './fuenfHinweise/logic';
import { FuenfHinweiseRunde } from './fuenfHinweise/ui/FuenfHinweiseRunde';
import { halbeHalbe, type HalbeHalbeZustand } from './halbeHalbe/logic';
import { HalbeHalbeRunde } from './halbeHalbe/ui/HalbeHalbeRunde';
import type { KdListe } from './knappDaneben/inhalt';
import { knappDaneben, type KnappDanebenZustand } from './knappDaneben/logic';
import { KnappDanebenRunde } from './knappDaneben/ui/KnappDanebenRunde';
import { aktuelleAufgabe, merkDirDas, type MerkDirDasZustand } from './merkDirDas/logic';
import { MerkDirDasRunde } from './merkDirDas/ui/MerkDirDasRunde';
import type { Liste } from './topZehn/inhalt';
import { topZehn, type TopZehnZustand } from './topZehn/logic';
import { TopZehnRunde } from './topZehn/ui/TopZehnRunde';
import type { SchaetzFrage } from './schaetzWette/inhalt';
import { schaetzWette, type SchaetzWetteZustand, wettetGerade } from './schaetzWette/logic';
import { SchaetzWetteRunde } from './schaetzWette/ui/SchaetzWetteRunde';
import type { Bild } from './umrisseFlaggen/inhalt';
import { umrisseFlaggen } from './umrisseFlaggen/logic';
import { UmrisseFlaggenRunde } from './umrisseFlaggen/ui/UmrisseFlaggenRunde';
import type { Ereignis } from './zeitstrahl/inhalt';
import { zeitstrahl } from './zeitstrahl/logic';
import { ZeitstrahlRunde } from './zeitstrahl/ui/ZeitstrahlRunde';

/**
 * DECISIONS.md „Kleinstes Android-Handy: Knöpfe ganz im Bild“: Auf einem Android-Handy mit
 * 360 × 640 bleiben nach Status- und Navigationsleiste nur etwa 568 pt. Passt ein Bildschirm selbst
 * sehr knapp gesetzt (Stufe 3) nicht, greifen die Kürzungen hier. Auf Stufe 2 bleibt alles wie
 * vorher.
 */

const NAMEN = ['Anna', 'Mia', 'Ben', 'Lea', 'Tom', 'Kai', 'Ida', 'Max', 'Eva', 'Jan', 'Pia', 'Uwe'];
const leute = (n: number): Spieler[] =>
  spielerListe(n).map((s, i) => ({ ...s, name: NAMEN[i] ?? s.id }));

const vor = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

const eng = (kind: ReactElement, stufe: 0 | 1 | 2 | 3 = ENGE_MAX) => (
  <EngeProvider value={stufe}>{kind}</EngeProvider>
);

/** Fenster eines Android-Handys mit 360 × 640, von dem die Leisten rund 70 pt nehmen. */
function winzigesFenster() {
  return jest
    .spyOn(jest.requireActual('react-native'), 'useWindowDimensions')
    .mockReturnValue({ width: 360, height: 568, scale: 2, fontScale: 1 });
}

/** Am einen Handy kommt vor einem geheimen Zug die Weitergabe: Knopf halten. */
async function halte() {
  if (!screen.queryByTestId('halten-knopf')) return;
  await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
  await vor(700);
}

const stil = (testID: string) =>
  StyleSheet.flatten(screen.getByTestId(testID).props.style) as Record<string, unknown>;

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('Halbe-halbe auf dem kleinsten Handy', () => {
  const start = (n: number) =>
    halbeHalbe.start({ spieler: spielerListe(n), modus: 'einHandy' }, [], new Zufall(3));
  const tu = (z: HalbeHalbeZustand, n: number, aktion: Parameters<typeof halbeHalbe.reduce>[1]) =>
    ok(halbeHalbe.reduce(z, aktion, kontext(spielerListe(n)))).zustand;
  const runde = (z: HalbeHalbeZustand, n: number) => (
    <HalbeHalbeRunde zustand={z} spieler={leute(n)} pausiert={false} senden={jest.fn()} />
  );

  it('kürzt beim Aufteilen den Hinweis auf einen Satz', async () => {
    const z = tu(start(4), 4, { typ: 'verhandelt' });
    expect(z.schritt).toBe('aufteilen');
    const knapp = await render(eng(runde(z, 4), ENGE_KNAPP));
    await halte();
    const lang = String(screen.getByTestId('hh-einstellen-hinweis').props.children);
    await knapp.unmount();
    await render(eng(runde(z, 4)));
    await halte();
    const kurz = String(screen.getByTestId('hh-einstellen-hinweis').props.children);
    expect(kurz).toBe('Ohne Einigung wird gleich geteilt.');
    expect(lang.length).toBeGreaterThan(kurz.length);
  });

  it('lässt beim Wählen der Karte die Regel weg, die schon auf der Spielkarte stand', async () => {
    let z = tu(start(4), 4, { typ: 'verhandelt' });
    for (let i = 0; i < 20 && z.schritt === 'aufteilen'; i += 1)
      z = tu(z, 4, { typ: 'zeitAbgelaufen', spieler: halbeHalbe.schritt(z).offen[0]! });
    expect(z.schritt).toBe('waehlen');
    const knapp = await render(eng(runde(z, 4), ENGE_KNAPP));
    await halte();
    expect(screen.getByTestId('hh-regel')).toBeTruthy();
    await knapp.unmount();
    await render(eng(runde(z, 4)));
    await halte();
    expect(screen.queryByTestId('hh-regel')).toBeNull();
  });

  it('stellt drei Gruppen (sechs Spieler) in der Auflösung in zwei Spalten', async () => {
    let z = tu(start(6), 6, { typ: 'verhandelt' });
    for (let i = 0; i < 20 && z.schritt === 'aufteilen'; i += 1)
      z = tu(z, 6, { typ: 'zeitAbgelaufen', spieler: halbeHalbe.schritt(z).offen[0]! });
    for (let i = 0; i < 20 && z.schritt === 'waehlen'; i += 1)
      z = tu(z, 6, { typ: 'waehlen', spieler: halbeHalbe.schritt(z).offen[0]!, wahl: 'teilen' });
    expect(z.schritt).toBe('aufloesung');
    const knapp = await render(eng(runde(z, 6), ENGE_KNAPP));
    await vor(3_000);
    expect(screen.getByTestId('aufloesung')).toBeTruthy();
    expect(screen.queryByTestId('hh-zwei-spalten')).toBeNull();
    await knapp.unmount();
    await render(eng(runde(z, 6)));
    await vor(3_000);
    expect(screen.getByTestId('hh-zwei-spalten')).toBeTruthy();
  });
});

describe('Knapp daneben auf dem kleinsten Handy', () => {
  const LANG =
    'Die ersten 10 verschiedenen Gewinner des Europapokals der Landesmeister, nach erstem Titel';
  const liste = (titel: string): KdListe => ({
    id: 'kd-000001',
    titel,
    stand: 2025,
    eintraege: Array.from({ length: 13 }, (_, i) => ({ rang: i + 1, antwort: `Ding ${i + 1}` })),
  });
  const start = (titel = 'Die 10 größten Testdinge') =>
    knappDaneben.start(
      { spieler: spielerListe(3), modus: 'einHandy' },
      [liste(titel)],
      new Zufall(1),
    );
  const runde = (z: KnappDanebenZustand) => (
    <KnappDanebenRunde zustand={z} spieler={leute(3)} pausiert={false} senden={jest.fn()} />
  );
  /** Der Erste trifft Platz 1; danach ist er noch einmal dran oder der Nächste. */
  const nachTreffer = () => {
    const z = start();
    const tisch = z.tische[z.tisch]!;
    return ok(
      knappDaneben.reduce(
        z,
        {
          typ: 'tippen',
          spieler: knappDaneben.schritt(z).offen[0]!,
          kachel: tisch.raenge.indexOf(1),
        },
        kontext(spielerListe(3)),
      ),
    ).zustand;
  };

  it('stellt „Aussteigen“ neben die letzte Kachel und fasst die Lage in einer Zeile', async () => {
    const knapp = await render(eng(runde(start()), ENGE_KNAPP));
    await halte();
    expect(screen.queryByTestId('kd-danach')).toBeNull();
    expect(screen.getByTestId('kd-aussteigen')).toBeTruthy();
    await knapp.unmount();

    await render(eng(runde(start())));
    await halte();
    expect(within(screen.getByTestId('kd-danach')).getByTestId('kd-aussteigen')).toBeTruthy();
    expect(screen.getAllByTestId('kd-aussteigen')).toHaveLength(1);
    expect(screen.getByTestId('kd-lage')).toHaveTextContent(
      /^Noch 3 Nieten · 13 Kacheln · Treffer \+\d+$/,
    );
  });

  it('zeigt offene Kacheln mit höchstens zwei Zeilen Text, verdeckte ganz', async () => {
    const z = nachTreffer();
    const offen = z.tische[z.tisch]!.raenge.indexOf(1);
    const zu = z.tische[z.tisch]!.raenge.indexOf(2);
    await render(eng(runde(z)));
    await vor(5_000);
    await halte();
    expect(screen.getByTestId(`kd-kachel-text-${offen}`).props.numberOfLines).toBe(2);
    expect(screen.getByTestId(`kd-kachel-text-${zu}`).props.numberOfLines).toBe(3);
    // Wer getroffen hat, steht auf der Kachel: Die Zeile darunter entfällt.
    expect(screen.queryByTestId('kd-letzter')).toBeNull();
  });

  it('lässt auf Stufe 2 die Zeile zum letzten Zug stehen', async () => {
    await render(eng(runde(nachTreffer()), ENGE_KNAPP));
    await vor(5_000);
    await halte();
    expect(screen.getByTestId('kd-letzter')).toBeTruthy();
  });

  it('setzt einen langen Titel in der kleinsten erlaubten Schrift, einen kurzen nicht', async () => {
    const lang = await render(eng(runde(start(LANG))));
    await halte();
    expect(stil('kd-titel').fontSize).toBe(15);
    await lang.unmount();
    await render(eng(runde(start())));
    await halte();
    expect(stil('kd-titel').fontSize).not.toBe(15);
    await screen.unmount();
    await render(eng(runde(start(LANG)), ENGE_KNAPP));
    await halte();
    expect(stil('kd-titel').fontSize).not.toBe(15);
  });
});

describe('Top-10-Liste auf dem kleinsten Handy', () => {
  const liste: Liste = {
    id: 'top-000001',
    titel: 'Die 10 größten Städte Deutschlands',
    stand: 2023,
    eintraege: ['Berlin', 'Hamburg', 'München', 'Köln', 'Frankfurt', 'Düsseldorf'].map(
      (antwort, i) => ({ rang: i + 1, antwort, aliase: [] }),
    ),
  };
  const aufloesung = (): TopZehnZustand => {
    let z = topZehn.start({ spieler: spielerListe(6), modus: 'einHandy' }, [liste], new Zufall(1));
    for (let i = 0; i < 200 && z.schritt !== 'aufloesung'; i += 1)
      z = ok(
        topZehn.reduce(
          z,
          { typ: 'zeitAbgelaufen', spieler: topZehn.schritt(z).offen[0]! },
          kontext(spielerListe(6)),
        ),
      ).zustand;
    return z;
  };

  it('stellt sechs Spieler in der Auflösung in zwei Spalten, auf größeren Handys nicht', async () => {
    const z = aufloesung();
    expect(z.schritt).toBe('aufloesung');
    const runde = (
      <TopZehnRunde zustand={z} spieler={leute(6)} pausiert={false} senden={jest.fn()} />
    );
    const gross = await render(eng(runde));
    await vor(3_000);
    if (screen.queryByTestId('tz-zur-aufloesung'))
      await fireEvent.press(screen.getByTestId('tz-zur-aufloesung'));
    await vor(3_000);
    expect(screen.getByTestId('aufloesung')).toBeTruthy();
    expect(screen.queryByTestId('zeilen-zwei-spalten')).toBeNull();
    await gross.unmount();

    winzigesFenster();
    await render(eng(runde));
    await vor(3_000);
    if (screen.queryByTestId('tz-zur-aufloesung'))
      await fireEvent.press(screen.getByTestId('tz-zur-aufloesung'));
    await vor(3_000);
    expect(screen.getByTestId('zeilen-zwei-spalten')).toBeTruthy();
  });
});

describe('Fünf Hinweise auf dem kleinsten Handy', () => {
  const goethe: Raetsel = {
    id: 'fh-000001',
    art: 'person',
    loesung: 'Johann Wolfgang von Goethe',
    aliase: ['Goethe'],
    hinweise: ['Hinweis eins', 'Hinweis zwei', 'Hinweis drei', 'Hinweis vier', 'Hinweis fünf'],
  };

  it('stellt „Doch nicht“ neben „Raten“ statt darunter', async () => {
    const start = fuenfHinweise.start(
      { spieler: spielerListe(4), modus: 'einHandy' },
      [goethe],
      new Zufall(1),
    );
    const z = ok(
      fuenfHinweise.reduce(start, { typ: 'stopp', spieler: 's1' }, kontext(spielerListe(4))),
    ).zustand;
    const runde = (
      <FuenfHinweiseRunde zustand={z} spieler={leute(4)} pausiert={false} senden={jest.fn()} />
    );
    const knapp = await render(eng(runde, ENGE_KNAPP));
    await halte();
    expect(screen.queryByTestId('fh-knoepfe')).toBeNull();
    expect(screen.getByTestId('fh-doch-nicht')).toBeTruthy();
    await knapp.unmount();

    await render(eng(runde));
    await halte();
    const reihe = within(screen.getByTestId('fh-knoepfe'));
    expect(reihe.getByTestId('fh-doch-nicht')).toBeTruthy();
    expect(reihe.getByTestId('fh-raten')).toBeTruthy();
    expect(screen.getAllByTestId('fh-doch-nicht')).toHaveLength(1);
  });

  it('setzt bei drei Reihen Namen den neuen Hinweis kleiner und lässt „Jetzt richtig“ weg', async () => {
    const runde = (n: number) => (
      <FuenfHinweiseRunde
        zustand={fuenfHinweise.start(
          { spieler: spielerListe(n), modus: 'einHandy' },
          [goethe],
          new Zufall(1),
        )}
        spieler={leute(n)}
        pausiert={false}
        senden={jest.fn()}
      />
    );
    const fett = () => stil('fh-hinweis-0').fontFamily;

    // Größeres Handy, auch sehr knapp gesetzt: alles wie vorher.
    const gross = await render(eng(runde(12)));
    expect(screen.getByTestId('fh-jetzt')).toBeTruthy();
    const normal = stil('fh-hinweis-0').fontSize;
    await gross.unmount();

    winzigesFenster();
    // Acht Namen stehen in zwei Reihen: Die Zeile bleibt.
    const acht = await render(eng(runde(8)));
    expect(screen.getByTestId('fh-jetzt')).toBeTruthy();
    expect(stil('fh-hinweis-0').fontSize).toBe(normal);
    await acht.unmount();

    await render(eng(runde(12)));
    expect(screen.queryByTestId('fh-jetzt')).toBeNull();
    expect(Number(stil('fh-hinweis-0').fontSize)).toBeLessThan(Number(normal));
    expect(Number(stil('fh-hinweis-0').fontSize)).toBeGreaterThanOrEqual(15);
    expect(String(fett())).toMatch(/Bold/);
    // Die Namen zum Antippen und der Knopf darunter bleiben.
    expect(screen.getByTestId('fh-naechster')).toBeTruthy();
  });
});

describe('Fachgebiet auf dem kleinsten Handy', () => {
  const thema: FachgebietThema = {
    id: 'fg-000001',
    thema: 'Testthema',
    fragen: [1, 2, 0].map((richtig, i) => ({
      frage: `Testfrage Nummer ${i + 1}?`,
      optionen: ['Erste', 'Zweite', 'Dritte', 'Vierte'],
      richtig,
    })) as unknown as FachgebietThema['fragen'],
  };

  it('nennt bei Gleichstand die Namen nur in der Überschrift, nicht noch einmal darunter', async () => {
    const liste = spielerListe(3);
    const start = fachgebiet.start({ spieler: liste, modus: 'einHandy' }, [thema], new Zufall(1));
    const aktionen: FachgebietAktion[] = liste.flatMap((p) => [
      { typ: 'wette' as const, spieler: p.id, auf: null, einsatz: 0 },
      ...[1, 2, 0].map((wahl) => ({ typ: 'antwort' as const, spieler: p.id, wahl, zeitMs: 3000 })),
    ]);
    const { zustand } = spieleRunde(fachgebiet, start, liste, aktionen);
    expect(zustand.schritt).toBe('aufloesung');
    const runde = (
      <FachgebietRunde zustand={zustand} spieler={leute(3)} pausiert={false} senden={jest.fn()} />
    );
    const hinweis = () => String(screen.getByTestId('gleichstand').props.children);

    const gross = await render(eng(runde));
    await vor(3000);
    expect(hinweis()).toContain('Anna, Mia, Ben');
    await gross.unmount();

    winzigesFenster();
    await render(eng(runde));
    await vor(3000);
    expect(hinweis()).toBe('Chips geteilt, Einsätze auf sie zurück.');
    expect(screen.getByText(/Gleichstand vorn: Anna, Mia, Ben/)).toBeTruthy();
  });
});

describe('Schätz & Wette auf dem kleinsten Handy', () => {
  const frage: SchaetzFrage = {
    id: 'sw-000001',
    frage: 'Wie viele Nationalparks gibt es in Deutschland?',
    antwort: 100,
    einheit: 'Stück',
    zusatzfakt: 'Der erste war der Bayerische Wald.',
    quelle: 'Testquelle',
  };
  /** Spielt die erste Frage mit diesen drei Schätzungen bis zur Auflösung. */
  const bisAufloesung = (werte: [number, number, number]) => {
    const liste = spielerListe(3);
    let z = schaetzWette.start({ spieler: liste, modus: 'einHandy' }, [frage], new Zufall(1));
    while (z.schritt === 'schaetzen') {
      const dran = schaetzWette.schritt(z).offen[0] ?? 's1';
      const aktion = wettetGerade(z, dran)
        ? ({ typ: 'wette', spieler: dran, auf: null, einsatz: 0 } as const)
        : ({
            typ: 'schaetzung',
            spieler: dran,
            wert: werte[liste.findIndex((s) => s.id === dran)] ?? 1,
          } as const);
      z = ok(schaetzWette.reduce(z, aktion, kontext(liste))).zustand;
    }
    return z;
  };
  const runde = (z: SchaetzWetteZustand) => (
    <SchaetzWetteRunde zustand={z} spieler={leute(3)} pausiert={false} senden={jest.fn()} />
  );

  it('stellt den Wissenssatz bei Gleichstand hinter einen Knopf, sonst steht er da', async () => {
    const gleich = bisAufloesung([90, 110, 10]);
    expect(gleich.schritt).toBe('aufloesung');
    const klar = bisAufloesung([90, 50, 10]);

    // Größeres Handy, sehr knapp gesetzt: Der Satz steht auch bei Gleichstand da.
    const gross = await render(eng(runde(gleich)));
    await vor(3000);
    expect(screen.getByTestId('gleichstand')).toBeTruthy();
    expect(screen.getByTestId('gut-zu-wissen')).toBeTruthy();
    await gross.unmount();

    winzigesFenster();
    const ohne = await render(eng(runde(klar)));
    await vor(3000);
    expect(screen.queryByTestId('gleichstand')).toBeNull();
    expect(screen.getByTestId('gut-zu-wissen')).toBeTruthy();
    await ohne.unmount();

    await render(eng(runde(gleich)));
    await vor(3000);
    expect(screen.getByTestId('gleichstand')).toBeTruthy();
    expect(screen.queryByTestId('gut-zu-wissen')).toBeNull();
    // Der Satz geht nicht verloren: Ein Tipp öffnet ihn in einem Fenster.
    await fireEvent.press(screen.getByTestId('gut-zu-wissen-knopf'));
    expect(screen.getByText('Der erste war der Bayerische Wald.')).toBeTruthy();
  });
});

describe('Umrisse & Flaggen auf dem kleinsten Handy', () => {
  const bilder: Bild[] = Array.from({ length: 12 }, (_, i) => ({
    id: `uf-${String(i + 1).padStart(6, '0')}`,
    motiv: 'land',
    pfad: 'M0 0L10 0L10 10Z',
    loesung: `Lösung ${i + 1}`,
    schwierigkeit: ((i % 3) + 1) as 1 | 2 | 3,
  }));

  it('zeigt das Bild nach dem Aufdecken kleiner, damit beide Knöpfe im Bild bleiben', async () => {
    const start = umrisseFlaggen.start(
      { spieler: spielerListe(6), modus: 'einHandy' },
      bilder,
      new Zufall(1),
    );
    const z = ok(
      umrisseFlaggen.reduce(start, { typ: 'aufdecken' }, kontext(spielerListe(6))),
    ).zustand;
    const runde = (
      <UmrisseFlaggenRunde zustand={z} spieler={leute(6)} pausiert={false} senden={jest.fn()} />
    );
    /** Höhen aller Zeichnungen auf dem Bildschirm (Uhr, Figuren, Bild). */
    const hoehen = async () => {
      await fireEvent(screen.getByTestId('uf-bild-mitte'), 'layout', {
        nativeEvent: { layout: { width: 300, height: 200 } },
      });
      const baum = JSON.stringify(screen.toJSON());
      return [...baum.matchAll(/"bbHeight":"?(\d+)/g)].map((m) => Number(m[1]));
    };
    const gross = await render(eng(runde));
    expect(await hoehen()).toContain(112);
    await gross.unmount();

    winzigesFenster();
    await render(eng(runde));
    const winzig = await hoehen();
    expect(winzig).toContain(72);
    expect(winzig).not.toContain(112);
    expect(screen.getByTestId('uf-keiner')).toBeTruthy();
  });
});

describe('Zeitstrahl auf dem kleinsten Handy', () => {
  const ereignisse: Ereignis[] = Array.from({ length: 20 }, (_, i) => ({
    id: `zs-${i}`,
    ereignis: `Testereignis Nummer ${i}`,
    jahr: 1000 + i * 50,
  }));
  const nachWetten = () =>
    spieleRunde(
      zeitstrahl,
      zeitstrahl.start({ spieler: spielerListe(3), modus: 'einHandy' }, ereignisse, new Zufall(3)),
      spielerListe(3),
      spielerListe(3).map((s) => ({ typ: 'wette', spieler: s.id, auf: null, einsatz: 0 })),
    ).zustand;
  const runde = () => (
    <ZeitstrahlRunde
      zustand={nachWetten()}
      spieler={leute(3)}
      pausiert={false}
      senden={jest.fn()}
    />
  );

  it('blendet die gesperrten Lücken aus, solange die Rückmeldung steht', async () => {
    const knapp = await render(eng(runde(), ENGE_KNAPP));
    await halte();
    await fireEvent.press(screen.getByTestId('zs-luecke-0'));
    expect(screen.getByTestId('zs-rueckmeldung')).toBeTruthy();
    expect(screen.getByTestId('zs-luecke-1')).toBeTruthy();
    await knapp.unmount();

    await render(eng(runde()));
    await halte();
    expect(screen.getByTestId('zs-luecke-1')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('zs-luecke-0'));
    expect(screen.getByTestId('zs-rueckmeldung')).toBeTruthy();
    expect(screen.queryByTestId('zs-luecke-1')).toBeNull();
  });
});

describe('Merk dir das auf dem kleinsten Handy', () => {
  /** Erste Aufgabe der Art „Was fehlt unten?“. */
  const mitFehlt = (): { z: MerkDirDasZustand; wer: string } => {
    for (let seed = 1; seed < 60; seed += 1) {
      const z = spieleRunde(
        merkDirDas,
        merkDirDas.start({ spieler: spielerListe(3), modus: 'einHandy' }, [], new Zufall(seed)),
        spielerListe(3),
        spielerListe(3).map((s) => ({ typ: 'wette', spieler: s.id, auf: null, einsatz: 0 })),
      ).zustand;
      const wer = merkDirDas.schritt(z).offen[0]!;
      if (aktuelleAufgabe(z, wer)?.variante === 'fehlt') return { z, wer };
    }
    throw new Error('Keine Aufgabe „Was fehlt?“ gefunden.');
  };

  it('lässt den Satz unter der Überschrift weg, die schon „Was fehlt unten?“ fragt', async () => {
    const { z } = mitFehlt();
    const runde = (
      <MerkDirDasRunde zustand={z} spieler={leute(3)} pausiert={false} senden={jest.fn()} />
    );
    const knapp = await render(eng(runde, ENGE_KNAPP));
    await halte();
    await fireEvent.press(screen.getByTestId('md-start'));
    expect(screen.getByTestId('md-waehle-fehlt')).toBeTruthy();
    await knapp.unmount();

    await render(eng(runde));
    await halte();
    await fireEvent.press(screen.getByTestId('md-start'));
    expect(screen.getByTestId('md-antworten')).toBeTruthy();
    expect(screen.queryByTestId('md-waehle-fehlt')).toBeNull();
  });
});

describe('Erfundene Wahrheit auf dem kleinsten Handy', () => {
  const begriff = (i: number): Begriff => ({
    id: `ew-test-${i}`,
    begriff: `Fisimatent ${i}`,
    antwort: 'Ein altes Wort für unnötige Umstände.',
    aliase: [],
    koeder: ['Ein Werkzeug der Glasbläser.', 'Ein Tanz aus der Provence.'],
    erklaerung: 'Nur für den Test erfunden.',
  });

  it('stellt sechs Spieler in der Auflösung in zwei Spalten, auf größeren Handys nicht', async () => {
    const sechs = spielerListe(6);
    // Ein Wort: einer erfindet, die anderen fünf wählen.
    let z = erfundeneWahrheit.start(
      { spieler: sechs, modus: 'einHandy' },
      [begriff(1)],
      new Zufall(1),
    );
    const tu = (aktion: Parameters<typeof erfundeneWahrheit.reduce>[1]) => {
      z = ok(erfundeneWahrheit.reduce(z, aktion, { spieler: sechs, chips: {} })).zustand;
    };
    tu({ typ: 'zeitAbgelaufen', spieler: erfundeneWahrheit.schritt(z).offen[0]! });
    for (let n = 0; n < 12 && erfundeneWahrheit.schritt(z).offen.length > 0; n += 1)
      tu({ typ: 'waehlen', spieler: erfundeneWahrheit.schritt(z).offen[0]!, option: 0 });
    const runde = (
      <ErfundeneWahrheitRunde zustand={z} spieler={leute(6)} pausiert={false} senden={jest.fn()} />
    );
    const gross = await render(eng(runde));
    await vor(3_000);
    expect(screen.getByTestId('aufloesung')).toBeTruthy();
    expect(screen.queryByTestId('zeilen-zwei-spalten')).toBeNull();
    await gross.unmount();

    winzigesFenster();
    await render(eng(runde));
    await vor(3_000);
    expect(screen.getByTestId('zeilen-zwei-spalten')).toBeTruthy();
  });
});
