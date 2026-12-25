import '@/i18n';

import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

import { aktuellerSchritt, vetoUebrig } from '@/engine/partie';
import { teilschritt, type FinaleZustand } from '@/games/finale/logic';
import {
  aktuelleAufgabe as salatAufgabe,
  type BuchstabensalatZustand,
} from '@/games/buchstabensalat/logic';
import type { GlaubstDuMirZustand } from '@/games/glaubstDuMir/logic';
import { aktuelleAufgabe, type MerkDirDasZustand } from '@/games/merkDirDas/logic';
import type { ReaktionZustand } from '@/games/reaktion/logic';
import type { WundertueteZustand } from '@/games/wundertuete/logic';
import { REAKTION } from '@/engine/scoring';
import { TIMER_MS } from '@/engine/timer';
import { FluechtigerGesehenSpeicher } from '@/content/gesehen';
import { MINISPIELE } from '@/games';
import { FluechtigerGespieltSpeicher } from '@/partie/gespielt';
import { FluechtigerMitspielerSpeicher } from '@/partie/mitspieler';
import {
  holeDienste,
  sende,
  setzeDienste,
  setzePartieFort,
  starteEinHandyPartie,
  usePartieStore,
  verlassePartie,
} from '@/partie/store';

import Partie from '../../app/partie';
import type { Pools } from '@/content/ziehen';
import festerVorrat from '../fixtures/partie-vorrat.json';
import { WALZE_HALTEN_MS, WALZE_MS } from '@/partie/ui/Auslosung';
import { VETO_ANSAGE_MS } from '@/partie/ui/VetoAnsage';
import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';
import { bewegung } from '@/ui/tokens';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
}));
const mockRouter = (jest.requireMock('expo-router') as { router: Record<string, jest.Mock> })
  .router;

const SPIELER = ['Ana', 'Ben', 'Cem'].map((name, i) => ({ id: `s${i}`, name, avatar: null }));

async function warte(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

async function druecke(testID: string) {
  await fireEvent.press(screen.getByTestId(testID));
}

/** Joker-Erklärung und Joker ziehen zu Beginn: einen Schritt weiter. false, wenn nichts mehr kommt. */
async function jokerSchritt(): Promise<boolean> {
  for (const id of ['joker-verstanden', 'joker-weiter', 'joker-verdeckt-1']) {
    const knopf = screen.queryByTestId(id);
    if (knopf && !knopf.props.accessibilityState?.disabled) {
      await fireEvent.press(knopf);
      return true;
    }
  }
  return false;
}

/** Bis zur ersten Spielkarte: Joker erklären lassen und alle ziehen lassen. */
async function zurSpielkarte(anleitung = true) {
  for (let i = 0; i < 20 && (await jokerSchritt()); i += 1);
  await ueberspringeAuslosung();
  // Vor neuen Spielen: „Video ansehen“ oder „Anleitung lesen“ (DECISIONS.md).
  if (anleitung && screen.queryByTestId('wahl-anleitung')) await druecke('wahl-anleitung');
}

/**
 * Die Auslosung (Walze) vor der Spielkarte per Tippen überspringen: Das erste Tippen zeigt das
 * Ergebnis, das zweite geht weiter.
 */
async function ueberspringeAuslosung() {
  for (let i = 0; i < 2; i += 1) {
    const walze = screen.queryByTestId('auslosung');
    if (walze) await fireEvent.press(walze);
  }
}

/** Ein Schritt durch die Oberfläche: macht, was gerade zu tun ist. */
async function schritt(): Promise<void> {
  if (screen.queryByTestId('auslosung')) {
    await ueberspringeAuslosung();
    return;
  }
  const halten = screen.queryByTestId('halten-knopf');
  if (halten) {
    await fireEvent(halten, 'pressIn');
    await warte(700);
    return;
  }
  if (screen.queryByTestId('spannung')) {
    await warte(1600);
    return;
  }
  // Vor neuen Spielen: „Video ansehen“ oder „Anleitung lesen“. Hier immer die Anleitung.
  if (screen.queryByTestId('wahl-anleitung')) return druecke('wahl-anleitung');
  const z = usePartieStore.getState().zustand!;
  if (z.phase === 'spielkarte') {
    if (await jokerSchritt()) return;
    return druecke('spielkarte-los');
  }
  if (z.phase === 'zwischenstand') return druecke('partie-weiter');
  if (z.phase === 'stechen') {
    if (z.stechen?.schritt === 'schaetzen') {
      await fireEvent.press(screen.getByLabelText('7'));
      return druecke('schaetzung-fertig');
    }
    return druecke('partie-weiter');
  }
  const runde = z.runde!;
  const name = aktuellerSchritt(z)?.name;
  switch (runde.id) {
    case 'schaetzWette':
      if (name === 'schaetzen') {
        await fireEvent.press(screen.getByLabelText('4'));
        await fireEvent.press(screen.getByLabelText('2'));
        return druecke('schaetzung-fertig');
      }
      if (name === 'wetten') {
        await druecke('wette-ziel-s1');
        return druecke('wette-abgeben');
      }
      return druecke('partie-weiter');
    case 'werVonUns':
      // Ein Bildschirm: Der Name ist Stimme und Tipp zugleich.
      if (name === 'abstimmen') {
        await druecke('wette-ziel-s1');
        return druecke('wette-abgeben');
      }
      return druecke('partie-weiter');
    case 'glaubstDuMir':
      if (name === 'sprechen') {
        // Erst die Lösung, dann bekommt nur der Sprecher den Satz „Es stimmt, dass …“.
        if (screen.queryByTestId('vorlesen')) return druecke('vorgelesen');
        return druecke('zum-satz');
      }
      if (name === 'wetten') {
        // Kein Daumen-Bildschirm mehr: direkt abstimmen.
        expect(screen.queryByTestId('daumen')).toBeNull();
        // Den Satz hören die anderen nur, auf dem Bildschirm steht er nicht.
        const g = runde.zustand as GlaubstDuMirZustand;
        const satz = g.runden[g.index]!.behauptung.behauptung;
        expect(screen.queryByText(satz, { exact: false })).toBeNull();
        await fireEvent.press(screen.getByLabelText('Ich glaube es'));
        return druecke('glaube-abgeben');
      }
      return druecke('partie-weiter');
    case 'handAufsHerz':
      if (name === 'antworten') {
        await fireEvent.press(screen.getByLabelText('Ja'));
        return druecke('hah-abgeben');
      }
      return druecke('partie-weiter');
    case 'fachgebiet':
      if (name === 'setzen') {
        await druecke('wette-ziel-s1');
        return druecke('wette-abgeben');
      }
      if (name === 'fragen') {
        // Nach dem Tipp steht die richtige Antwort kurz grün da, dann geht es weiter.
        if (screen.queryByTestId('rueckmeldung')) return void (await warte(1300));
        return druecke('fach-option-0');
      }
      return druecke('partie-weiter');
    case 'kennstDuMich':
      if (name === 'waehlen') return druecke('kdm-wahl-0');
      if (name === 'tippen') {
        // Nach dem Tipp kommt sofort der Nächste, ob er stimmt, zeigt erst die Auflösung.
        await fireEvent.press(within(screen.getByTestId('kdm-tipp')).getAllByRole('radio')[0]!);
        await druecke('kdm-abgeben');
        expect(screen.queryByTestId('kdm-rueckmeldung')).toBeNull();
        return;
      }
      return druecke('partie-weiter');
    case 'hoeherOderTiefer':
      if (name === 'wetten') {
        await druecke('wette-ziel-s1');
        return druecke('wette-abgeben');
      }
      // Ana tippt immer a, die anderen immer b: so scheidet jemand aus.
      if (name === 'vergleich') {
        return druecke(aktuellerSchritt(z)!.offen[0] === 's0' ? 'hot-a' : 'hot-b');
      }
      return druecke('partie-weiter');
    case 'ruhigeHand':
      if (name === 'wetten') {
        await druecke('wette-ziel-s1');
        return druecke('wette-abgeben');
      }
      if (name !== 'spielen') return druecke('partie-weiter');
      if (screen.queryByTestId('rh-start')) {
        // Erst prüft die App, ob es einen Bewegungssensor gibt (im Test: nein).
        await warte(10);
        return druecke('rh-start');
      }
      // 3 s Countdown, 10 s spielen, dann steht das Ergebnis kurz da.
      return void (await warte(15_000));
    case 'zeitstrahl':
      if (name === 'wetten') {
        await druecke('wette-ziel-s1');
        return druecke('wette-abgeben');
      }
      if (name?.startsWith('legen-')) {
        // Nach dem Tipp steht kurz das Jahr da, dann geht es weiter.
        if (screen.queryByTestId('zs-rueckmeldung')) return void (await warte(1300));
        return druecke('zs-luecke-0');
      }
      return druecke('partie-weiter');
    case 'umrisseFlaggen':
      if (name?.startsWith('raten-')) return druecke('uf-aufdecken');
      if (name?.startsWith('wer-')) {
        await fireEvent.press(within(screen.getByTestId('uf-rater')).getAllByRole('radio')[0]!);
        return druecke('uf-treffer');
      }
      return druecke('partie-weiter');
    case 'erfundeneWahrheit':
      if (name?.startsWith('erfinden-')) return druecke('ew-nichts');
      if (name?.startsWith('waehlen-')) return druecke('ew-option-0');
      return druecke('partie-weiter');
    case 'einerMeinung':
      if (name?.startsWith('schreiben-')) return druecke('eim-nichts');
      if (name?.startsWith('zusammenlegen-')) return druecke('eim-fertig');
      return druecke('partie-weiter');
    case 'fuenfHinweise':
      if (name?.startsWith('raten-')) return druecke('fh-naechster');
      return druecke('partie-weiter');
    case 'ichTrauMirDasZu':
      if (name?.startsWith('bieten-')) return druecke('itm-bieten');
      if (name?.startsWith('wetten-')) return druecke('itm-keine-wette');
      if (name?.startsWith('liefern-')) return druecke('itm-fertig');
      if (name?.startsWith('pruefen-')) return druecke('itm-zaehlt-nicht');
      return druecke('partie-weiter');
    case 'halbeHalbe':
      if (name?.startsWith('verhandeln-')) return druecke('hh-verhandelt');
      if (name?.startsWith('aufteilen-'))
        return druecke(screen.queryByTestId('hh-passt') ? 'hh-passt' : 'hh-festlegen');
      if (name?.startsWith('waehlen-')) {
        await druecke('hh-teilen');
        return druecke('hh-ablegen');
      }
      return druecke('partie-weiter');
    case 'derTopf':
      if (name?.startsWith('einzahlen-')) return druecke('topf-geben');
      return druecke('partie-weiter');
    case 'exot':
      if (name?.startsWith('schreiben-')) return druecke('ex-nichts');
      if (name?.startsWith('pruefen-')) return druecke('ex-zaehlt');
      return druecke('partie-weiter');
    case 'knappDaneben':
      if (name?.startsWith('tippen-')) return druecke('kd-aussteigen');
      if (screen.queryByTestId('kd-zur-aufloesung')) return druecke('kd-zur-aufloesung');
      return druecke('partie-weiter');
    case 'topZehn':
      if (name?.startsWith('nennen-')) return druecke('tz-passen');
      if (name?.startsWith('pruefen-')) return druecke('tz-zaehlt');
      if (screen.queryByTestId('tz-zur-aufloesung')) return druecke('tz-zur-aufloesung');
      return druecke('partie-weiter');
    case 'summen':
      if (name?.startsWith('waehlen-')) return druecke('sm-vorschlag-0');
      if (name?.startsWith('summen-') || name?.startsWith('wer-')) {
        // Erst den ersten Rater antippen, dann bestätigen.
        await fireEvent.press(within(screen.getByTestId('sm-rater')).getAllByRole('radio')[0]!);
        return druecke('sm-erraten');
      }
      return druecke('partie-weiter');
    case 'geraeuschemacher':
      if (name?.startsWith('waehlen-')) return druecke('gm-vorschlag-0');
      if (name?.startsWith('raten-') || name?.startsWith('wer-')) {
        await fireEvent.press(within(screen.getByTestId('gm-rater')).getAllByRole('radio')[0]!);
        return druecke('gm-erraten');
      }
      return druecke('partie-weiter');
    case 'chipturm':
      if (name === 'wetten') {
        await druecke('wette-ziel-s1');
        return druecke('wette-abgeben');
      }
      if (name === 'bauen') {
        if (screen.queryByTestId('ct-start')) return druecke('ct-start');
        // Kein Timer: zweimal fallen lassen, dann den Zug beenden, als wäre einer danebengefallen.
        expect(screen.queryByTestId('ct-timer')).toBeNull();
        const wer = aktuellerSchritt(z)?.offen[0];
        await warte(400);
        await druecke('ct-feld');
        await warte(700);
        await druecke('ct-feld');
        await warte(700);
        const jetzt = usePartieStore.getState().zustand;
        if (wer && jetzt?.runde?.id === 'chipturm' && aktuellerSchritt(jetzt)?.offen[0] === wer) {
          await act(async () =>
            sende({ typ: 'runde', aktion: { typ: 'fertig', spieler: wer } as { typ: string } }),
          );
        }
        return;
      }
      return druecke('partie-weiter');
    case 'reaktion': {
      const r = runde.zustand as ReaktionZustand;
      const d = r.duelle[r.aktuell]!;
      if (name === 'wetten') {
        await druecke(`wette-ziel-${d.a}`);
        return druecke('wette-abgeben');
      }
      if (screen.queryByTestId('re-start')) return druecke('re-start');
      if (screen.queryByTestId('re-feld')) {
        // Nach dem Signal tippt immer der untere Duellant; dann steht kurz das Ergebnis da.
        if (name === 'duell') {
          await warte(REAKTION.wartenMaxMs + 100);
          await fireEvent(screen.getByTestId(`re-haelfte-${d.a}`), 'pressIn');
        }
        await warte(2100);
        return;
      }
      return druecke('partie-weiter');
    }
    case 'buchstabensalat': {
      if (name === 'wetten') {
        await druecke('wette-ziel-s1');
        return druecke('wette-abgeben');
      }
      if (name !== 'spielen') return druecke('partie-weiter');
      if (screen.queryByTestId('bs-start')) return druecke('bs-start');
      if (screen.getByTestId('bs-rueckmeldung').props.children !== ' ')
        return void (await warte(1300));
      // Die Steine in der Reihenfolge des gesuchten Worts antippen.
      const b = runde.zustand as BuchstabensalatZustand;
      const wer = aktuellerSchritt(z)!.offen[0]!;
      const a = salatAufgabe(b, wer)!;
      const frei = a.steine.map((_, i) => i);
      for (const buchstabe of a.wort) {
        const i = frei.findIndex((j) => a.steine[j] === buchstabe);
        await druecke(`bs-stein-${frei[i]}`);
        frei.splice(i, 1);
      }
      return;
    }
    case 'merkDirDas': {
      if (name === 'wetten') {
        await druecke('wette-ziel-s1');
        return druecke('wette-abgeben');
      }
      if (name !== 'spielen') return druecke('partie-weiter');
      if (screen.queryByTestId('md-start')) return druecke('md-start');
      if (screen.queryByTestId('md-rueckmeldung')) return void (await warte(1300));
      // Immer die richtige Lösung tippen.
      const m = runde.zustand as MerkDirDasZustand;
      const wer = aktuellerSchritt(z)!.offen[0]!;
      const loesung = aktuelleAufgabe(m, wer)!.loesung;
      return druecke(`md-symbol-${loesung}`);
    }
    case 'wundertuete':
      // Ana bietet einmal, dann läuft der Countdown ab.
      if (name === 'versteigerung') {
        const w = runde.zustand as WundertueteZustand;
        // Erst bekommt der Halter dieser Tüte das Handy.
        if (screen.queryByTestId('wt-los')) return druecke('wt-los');
        if (w.gebote.length === 0) return druecke('wt-bieter-s0');
        // Nach „Zum Dritten“ steht noch kurz „Verkauft!“ da.
        await warte(TIMER_MS.zuschlag + TIMER_MS.verkauft + 700);
        return;
      }
      return druecke('partie-weiter');
    case 'innereUhr':
      if (name === 'messen') {
        await druecke('uhr-start');
        await warte(10_000);
        return druecke('uhr-stopp');
      }
      if (name === 'wetten') {
        // Siegerwette auf jeden: die Namen stehen zur Wahl (hier ohne Einsatz).
        return druecke('wette-abgeben');
      }
      return druecke('partie-weiter');
    case 'finale': {
      const f = runde.zustand as FinaleZustand;
      if (f.schritt === 'eingabe') {
        const am = aktuellerSchritt(z)!.offen[0]!;
        if (teilschritt(f, am) === 'einsatz') {
          await druecke('einsatz-haelfte');
          return druecke('einsatz-setzen');
        }
        // Ob die Antwort stimmt, zeigt erst das Aufdecken (Wunsch des Nutzers 22.12.2026).
        const frage = f.zugeteilt[am]![f.antworten[am]!.length]!;
        await druecke(`option-${am === 's0' ? frage.richtig : 0}`);
        expect(screen.queryByTestId('rueckmeldung')).toBeNull();
        return;
      }
      if (screen.queryByTestId('finale-naechster')) return druecke('finale-naechster');
      return druecke('partie-weiter');
    }
  }
}

beforeEach(() => {
  jest.useFakeTimers();
  mockRouter.replace!.mockClear();
  let zeit = 0;
  setzeDienste({
    gesehen: () => Promise.resolve(new FluechtigerGesehenSpeicher()),
    mitspieler: () => Promise.resolve(new FluechtigerMitspielerSpeicher()),
    gespielt: () => Promise.resolve(new FluechtigerGespieltSpeicher()),
    jetzt: () => (zeit += 1),
    seed: () => 3,
  });
});

afterEach(() => {
  verlassePartie();
  jest.useRealTimers();
});

describe('Partie im Ein-Handy-Modus', () => {
  it('spielt eine ganze Partie mit 3 Spielern durch die Oberfläche bis zum Endstand', async () => {
    // Fester Vorrat (ein Auszug vom 25.12.2026): Neue, geänderte oder ruhende Inhalte ändern sonst,
    // was mit demselben Zufall drankommt, und der Ablauf wäre ein anderer.
    const echtePools = holeDienste().pools;
    setzeDienste({ pools: () => festerVorrat as unknown as Pools });
    try {
      await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    } finally {
      setzeDienste({ pools: echtePools });
    }
    await render(<Partie />);
    expect(screen.getByTestId('partie-runde')).toHaveTextContent('Runde 1 von 8');
    const gesehen = new Set<string>();
    const durchgaenge = new Set<string>();
    for (let i = 0; i < 1500 && usePartieStore.getState().zustand?.phase !== 'endstand'; i += 1) {
      const phase = usePartieStore.getState().zustand!.phase;
      gesehen.add(phase);
      // Kopfschild: der Durchgang des Spiels steht nur im laufenden Spiel unter der Runde.
      const zeile = screen.queryByTestId('partie-durchgang');
      if (zeile) {
        expect(phase).toBe('spiel');
        durchgaenge.add(String(zeile.props.children));
      }
      await schritt();
    }
    expect(usePartieStore.getState().zustand?.phase).toBe('endstand');
    expect(durchgaenge.size).toBeGreaterThan(3);
    for (const text of durchgaenge) expect(text).toMatch(/^[A-ZÄÖÜ][a-zäöü]+ \d+ von \d+$/);
    expect(gesehen).toEqual(
      expect.objectContaining(new Set(['spielkarte', 'spiel', 'zwischenstand'])),
    );
    expect(screen.getByTestId('endstand')).toBeOnTheScreen();
    // Die Siegerehrung deckt den Sieger erst nach Platz 3 und 2 auf; ein Tipp zeigt alles.
    expect(screen.queryByTestId('sieger')).toBeNull();
    await druecke('podium');
    expect(screen.getByTestId('sieger')).toHaveTextContent(/gewinnt/);

    await druecke('revanche');
    await act(async () => {
      await Promise.resolve();
    });
    expect(usePartieStore.getState().zustand?.phase).toBe('spielkarte');

    await druecke('partie-menue');
    await druecke('menue-siegerehrung');
    await fireEvent.press(screen.getAllByText('Siegerehrung jetzt').at(-1)!);
    expect(usePartieStore.getState().zustand?.phase).toBe('endstand');
  }, 30_000); // Ganze Partie durch die Oberfläche, dauert unter Last länger.

  it('spielt mit 4 Spielern alle Spiele, auch Ganz ehrlich', async () => {
    const vier = [...SPIELER, { id: 's3', name: 'Dora', avatar: null }];
    await starteEinHandyPartie({ spieler: vier, laenge: 'lang' });
    await render(<Partie />);
    const gespielt = new Set<string>();
    for (let i = 0; i < 2000 && usePartieStore.getState().zustand?.phase !== 'endstand'; i += 1) {
      const runde = usePartieStore.getState().zustand?.runde;
      if (runde) gespielt.add(runde.id);
      await schritt();
    }
    expect(usePartieStore.getState().zustand?.phase).toBe('endstand');
    // „Lang“ hat 15 Runden inklusive Finale. Seit Zeitstrahl gibt es mehr Spiele als Plätze,
    // dann fällt eines aus; jedes gespielte muss aber durch die Oberfläche gelaufen sein.
    const alle = new Set([
      'schaetzWette',
      'werVonUns',
      'wundertuete',
      'chipturm',
      'innereUhr',
      'glaubstDuMir',
      'handAufsHerz',
      'fachgebiet',
      'kennstDuMich',
      'hoeherOderTiefer',
      'reaktion',
      'merkDirDas',
      'buchstabensalat',
      'ruhigeHand',
      'zeitstrahl',
      'summen',
      'geraeuschemacher',
      'umrisseFlaggen',
      'topZehn',
      'knappDaneben',
      'exot',
      'erfundeneWahrheit',
      'einerMeinung',
      'fuenfHinweise',
      'ichTrauMirDasZu',
      'halbeHalbe',
      'derTopf',
      'finale',
    ]);
    expect(gespielt.size).toBe(10);
    expect(gespielt.has('finale')).toBe(true);
    for (const id of gespielt) expect(alle).toContain(id);
  }, 30_000); // Spielt eine ganze Partie mit allen Spielen durch, das dauert unter Last länger.

  it('führt mit „Zum Start“ aus dem Endstand zurück', async () => {
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    for (let i = 0; i < 1500 && usePartieStore.getState().zustand?.phase !== 'endstand'; i += 1) {
      await schritt();
    }
    await druecke('zum-start');
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
  }, 30_000); // Spielt eine ganze Partie durch, das dauert unter Last länger.

  it('versteckt geheime Eingaben hinter dem Weitergabe-Screen', async () => {
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    // Bis zur ersten geheimen Eingabe vorspulen.
    for (let i = 0; i < 80 && !screen.queryByTestId('halten-knopf'); i += 1) await schritt();
    expect(screen.getByText(/Gib das Handy an/)).toBeOnTheScreen();
    expect(screen.queryByTestId('eingabe-timer')).toBeNull();
  });

  it('pausiert mit dem „?“ und zeigt die Spielkarte', async () => {
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    await zurSpielkarte();
    await druecke('spielkarte-los');
    await druecke('partie-hilfe');
    expect(usePartieStore.getState().zustand?.pausiert).toBe(true);
    expect(screen.getByTestId('partie-pausiert')).toBeOnTheScreen();
    expect(screen.getAllByTestId(/^spielkarte-/).length).toBeGreaterThan(0);
    await fireEvent.press(screen.getAllByTestId('spielkarte-los').at(-1)!);
    expect(usePartieStore.getState().zustand?.pausiert).toBe(false);
  });

  it('schaltet die Musik über das Fenster am Noten-Knopf aus und wieder an', async () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, musik: true },
      geladen: true,
    });
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    const audio = jest.requireMock('expo-audio') as { __player: { play: jest.Mock } };
    expect(audio.__player.play).toHaveBeenCalled();
    // Der Noten-Knopf öffnet „Ton“ mit Musik und Spielgeräuschen (DECISIONS.md).
    await druecke('partie-musik');
    await druecke('ton-musik');
    expect(useEinstellungsStore.getState().werte.musik).toBe(false);
    await druecke('ton-musik');
    expect(useEinstellungsStore.getState().werte.musik).toBe(true);
    await druecke('partie-musik-zu');
  });

  it('„Siegerehrung jetzt“ im Host-Menü führt direkt zum Endstand, ohne Stechen', async () => {
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    await druecke('partie-menue');
    expect(screen.getByTestId('host-menue')).toBeOnTheScreen();
    await druecke('menue-siegerehrung');
    expect(screen.getByText('Siegerehrung jetzt?')).toBeOnTheScreen();
    await fireEvent.press(screen.getAllByText('Siegerehrung jetzt').at(-1)!);
    expect(usePartieStore.getState().zustand?.phase).toBe('endstand');
    expect(screen.getByTestId('endstand')).toBeOnTheScreen();
    await druecke('zum-start');
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
  });

  it('„Partie beenden“ im Host-Menü führt zum Start, ohne Siegerehrung', async () => {
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    await druecke('partie-menue');
    await druecke('menue-beenden');
    expect(screen.getByText('Partie beenden?')).toBeOnTheScreen();
    await druecke('rueckfrage-ja');
    expect(usePartieStore.getState().zustand).toBeNull();
    expect(screen.queryByTestId('endstand')).toBeNull();
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
  });

  it('zeigt die Rückfrage zur Siegerehrung im Menü-Fenster und startet danach eine Revanche', async () => {
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    await druecke('partie-menue');
    await druecke('menue-siegerehrung');
    // Nur ein Fenster: Die Rückfrage ersetzt die Menü-Karte (sonst hängt iOS ein Fenster fest).
    expect(screen.getByTestId('rueckfrage')).toBeOnTheScreen();
    expect(screen.queryByTestId('menue-siegerehrung')).toBeNull();
    await druecke('rueckfrage-ja');
    expect(screen.queryByTestId('host-menue')).toBeNull();
    await druecke('revanche');
    expect(usePartieStore.getState().zustand?.phase).not.toBe('endstand');
  });

  it('pausiert über das Host-Menü', async () => {
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    await druecke('partie-menue');
    await druecke('menue-pause');
    expect(usePartieStore.getState().zustand?.pausiert).toBe(true);
    expect(screen.getByTestId('partie-pausiert')).toBeOnTheScreen();
  });

  it('erklärt zu Beginn die Joker, lässt jeden ziehen und einen einsetzen', async () => {
    // Fester Vorrat wie oben: Sonst bestimmen neue oder ruhende Inhalte das erste Spiel mit, und
    // bei einem Spiel ohne Einsatz (etwa Umrisse & Flaggen) lässt sich „Doppelter Einsatz“ nicht spielen.
    // Auch der Verlauf der Partien aus den Tests davor bestimmt den Plan mit, deshalb leer starten.
    usePartieStore.setState({ verlauf: { letzte: [], vorletzte: [] } });
    const echtePools = holeDienste().pools;
    setzeDienste({ pools: () => festerVorrat as unknown as Pools });
    try {
      await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    } finally {
      setzeDienste({ pools: echtePools });
    }
    await render(<Partie />);
    expect(screen.getByTestId('joker-erklaerung')).toBeOnTheScreen();
    expect(screen.getByText('Doppelter Einsatz')).toBeOnTheScreen();
    await druecke('joker-verstanden');
    expect(screen.getByText('Ana, ziehe deinen Joker!')).toBeOnTheScreen();
    expect(screen.queryByTestId('joker-weiter')).toBeNull();
    // Ana tippt auf die Karte, unter der „Doppelter Einsatz“ liegt.
    const hand = usePartieStore.getState().zustand!.joker.haende['s0']!;
    await druecke(`joker-verdeckt-${hand.indexOf('doppelterEinsatz')}`);
    expect(usePartieStore.getState().zustand!.joker.karten['s0']?.typ).toBe('doppelterEinsatz');
    expect(screen.getByText('Ana, dein Joker:')).toBeOnTheScreen();
    expect(screen.getByTestId('joker-weiter')).toHaveTextContent('Weiter zu Ben');
    await druecke('joker-weiter');
    await druecke('joker-verdeckt-0');
    await druecke('joker-weiter');
    await druecke('joker-verdeckt-3');
    expect(screen.getByTestId('joker-weiter')).toHaveTextContent('Zur ersten Runde');
    await druecke('joker-weiter');
    // Erst die Auslosung: Die Walze läuft aus und bleibt auf dem gelosten Spiel stehen.
    const erstes = usePartieStore.getState().zustand!.plan[0]!.id;
    expect(screen.getByTestId('auslosung')).toBeOnTheScreen();
    await warte(WALZE_MS);
    expect(screen.getByTestId(`auslosung-ziel-${erstes}`)).toBeOnTheScreen();
    await warte(WALZE_HALTEN_MS);
    expect(screen.queryByTestId('auslosung')).toBeNull();
    expect(screen.getByTestId('video-oder-anleitung')).toBeOnTheScreen();
    await druecke('wahl-anleitung');
    expect(screen.getByTestId('spielkarte-los')).toBeOnTheScreen();

    await druecke('joker-einsetzen');
    await druecke('joker-spieler-s0');
    expect(usePartieStore.getState().zustand!.joker.karten['s0']?.benutzt).toBe(true);
    expect(screen.getByText('Ana spielt mit doppeltem Einsatz!')).toBeOnTheScreen();
  });

  it('Veto geht immer und zeigt keine „übrigen Spiele“ mehr', async () => {
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'lang' });
    await render(<Partie />);
    await zurSpielkarte();
    const z = usePartieStore.getState().zustand!;
    const mitVeto = {
      ...z,
      joker: {
        ...z.joker,
        karten: { ...z.joker.karten, s0: { typ: 'veto' as const, benutzt: false } },
      },
    };
    await act(async () => usePartieStore.setState({ zustand: mitVeto }));
    expect(screen.queryByTestId('joker-veto-uebrig')).toBeNull();
    expect(vetoUebrig(mitVeto).length).toBeGreaterThan(0);
    // Veto einsetzen: Das neue Spiel wird wieder per Walze ausgelost.
    const vorher = mitVeto.plan[0]!.id;
    await druecke('joker-einsetzen');
    await druecke('joker-spieler-s0');
    const neu = usePartieStore.getState().zustand!.plan[0]!.id;
    expect(neu).not.toBe(vorher);
    // Erst die Ansage (DECISIONS.md „Veto mit Ansage und neuer Walze“), dann die Walze.
    expect(screen.getByTestId('veto-ansage-text')).toHaveTextContent('Ana legt ein Veto ein!');
    await warte(VETO_ANSAGE_MS);
    expect(screen.getByTestId('auslosung')).toBeOnTheScreen();
    await warte(WALZE_MS);
    expect(screen.getByTestId(`auslosung-ziel-${neu}`)).toBeOnTheScreen();
  });

  it('zeigt nach einem Veto die Chaos-Ansage noch einmal, wenn die Regel neu gelost wurde', async () => {
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'lang' });
    await render(<Partie />);
    await zurSpielkarte();
    const z = usePartieStore.getState().zustand!;
    // Chaos-Runde mit „Alles doppelt“; als Ersatz kommen nur Spiele ohne Wette in Frage.
    const ohneWette = z.reserve.filter(
      (e) =>
        e.id !== 'finale' && !['wundertuete', 'derTopf'].includes(e.id) && !MINISPIELE[e.id].wette,
    );
    expect(ohneWette.length).toBeGreaterThan(0);
    const mitVeto = {
      ...z,
      reserve: ohneWette,
      chaosRunden: [{ runde: z.rundeIndex, regel: 'allesDoppelt' as const }],
      joker: {
        ...z.joker,
        karten: { ...z.joker.karten, s0: { typ: 'veto' as const, benutzt: false } },
      },
    };
    // In die Engine laden (nicht nur ins Bild), damit das Veto mit diesem Stand rechnet.
    const { einrichtung } = usePartieStore.getState();
    await act(async () =>
      setzePartieFort({
        format: 0,
        appStand: null,
        zeit: 0,
        einrichtung: einrichtung!,
        zustand: mitVeto,
      }),
    );
    // Die erste Ansage der Chaos-Runde läuft durch, dann steht die Karte da.
    await warte(10_000);
    expect(screen.getByTestId('chaos-ankuendigung-allesDoppelt')).toBeOnTheScreen();
    await druecke('chaos-weiter');
    if (screen.queryByTestId('wahl-anleitung')) await druecke('wahl-anleitung');
    await druecke('joker-einsetzen');
    await druecke('joker-spieler-s0');
    const regel = usePartieStore.getState().zustand!.chaosRunden![0]!.regel;
    expect(regel).not.toBe('allesDoppelt');
    await warte(VETO_ANSAGE_MS);
    await warte(WALZE_MS + WALZE_HALTEN_MS);
    // DECISIONS.md „Chaos-Ansage nach einem Veto“.
    expect(screen.getByTestId(`chaos-ankuendigung-${regel}`)).toBeOnTheScreen();
  });

  it('spielt vor dem Zwischenstand den Trommelwirbel', async () => {
    const audio = jest.requireMock('expo-audio') as { __player: { play: jest.Mock } };
    audio.__player.play.mockClear();
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    for (
      let i = 0;
      i < 300 && usePartieStore.getState().zustand?.phase !== 'zwischenstand';
      i += 1
    ) {
      await schritt();
    }
    expect(usePartieStore.getState().zustand?.phase).toBe('zwischenstand');
    // Der Bildschirm wurde gerade gewechselt: erst die Spannung mit Klang, dann die Rangliste.
    expect(screen.getByTestId('spannung')).toBeOnTheScreen();
    expect(audio.__player.play).toHaveBeenCalled();
    expect(screen.queryByTestId('zwischenstand')).toBeNull();
    // Der Wirbel braucht seine Länge (DECISIONS.md „Trommelwirbel … nach Lars' Vorbild“).
    await warte(bewegung.trommelwirbel - 100);
    expect(screen.queryByTestId('zwischenstand')).toBeNull();
    await warte(100);
    expect(screen.getByTestId('zwischenstand')).toBeOnTheScreen();
  }, 30_000);

  it('kehrt ohne Partie zum Start zurück', async () => {
    await render(<Partie />);
    expect(mockRouter.replace).toHaveBeenCalledWith('/start');
  });
});

describe('Banner für bekannte Spiele (SPEC 10.2)', () => {
  /** Alle drei haben jedes Spiel schon oft (Standard: viermal) auf diesem Handy gespielt. */
  async function allesBekannt(mal = 4) {
    const speicher = new FluechtigerGespieltSpeicher();
    const namen = SPIELER.map((s) => s.name);
    for (const spiel of [...Object.keys(MINISPIELE), 'finale'] as const) {
      for (let i = 0; i < mal; i += 1) await speicher.merke(spiel as never, namen);
    }
    setzeDienste({ gespielt: () => Promise.resolve(speicher) });
  }

  it('zeigt 4 Sekunden das Banner und startet dann von selbst', async () => {
    await allesBekannt();
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    await zurSpielkarte();
    const id = usePartieStore.getState().zustand!.plan[0]!.id;
    expect(screen.getByTestId(`spielbanner-${id}`)).toBeOnTheScreen();
    expect(screen.queryByTestId('spielkarte-los')).toBeNull();
    await warte(3900);
    expect(usePartieStore.getState().zustand?.phase).toBe('spielkarte');
    await warte(200);
    expect(usePartieStore.getState().zustand?.phase).toBe('spiel');
  });

  it('steht 7 Sekunden, solange jemand das Spiel erst zwei- oder dreimal gespielt hat', async () => {
    await allesBekannt(2);
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    await zurSpielkarte();
    const id = usePartieStore.getState().zustand!.plan[0]!.id;
    expect(screen.getByTestId(`spielbanner-${id}`)).toBeOnTheScreen();
    await warte(6900);
    expect(usePartieStore.getState().zustand?.phase).toBe('spielkarte');
    await warte(200);
    expect(usePartieStore.getState().zustand?.phase).toBe('spiel');
  });

  it('zeigt die volle Karte, sobald ein neuer Spieler dabei ist', async () => {
    await allesBekannt();
    const vier = [...SPIELER, { id: 's3', name: 'Dora', avatar: null }];
    await starteEinHandyPartie({ spieler: vier, laenge: 'normal' });
    await render(<Partie />);
    await zurSpielkarte();
    expect(screen.getByTestId('spielkarte-los')).toBeOnTheScreen();
    await warte(5000);
    expect(usePartieStore.getState().zustand?.phase).toBe('spielkarte');
  });

  it('fragt vor der vollen Karte „Video ansehen“ oder „Anleitung lesen“', async () => {
    await allesBekannt();
    const vier = [...SPIELER, { id: 's3', name: 'Dora', avatar: null }];
    await starteEinHandyPartie({ spieler: vier, laenge: 'normal' });
    await render(<Partie />);
    await zurSpielkarte(false);
    // DECISIONS.md „Vor dem Spiel: Video oder Anleitung“: Nichts startet von selbst.
    expect(screen.getByTestId('video-oder-anleitung')).toBeOnTheScreen();
    expect(screen.queryByTestId('erklaervideo')).toBeNull();
    await warte(10_000);
    expect(screen.getByTestId('video-oder-anleitung')).toBeOnTheScreen();
    // Das Video endet auf der Spielkarte.
    await druecke('wahl-video');
    expect(screen.getByTestId('erklaervideo')).toBeOnTheScreen();
    await druecke('erklaervideo-schliessen');
    expect(screen.queryByTestId('erklaervideo')).toBeNull();
    expect(screen.getByTestId('spielkarte-los')).toBeOnTheScreen();
    expect(usePartieStore.getState().zustand?.phase).toBe('spielkarte');
  });

  it('„Anleitung lesen“ führt ohne Video direkt zur Karte', async () => {
    await allesBekannt(1);
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    await zurSpielkarte(false);
    await druecke('wahl-anleitung');
    expect(screen.getByTestId('spielkarte-los')).toBeOnTheScreen();
    expect(screen.queryByTestId('erklaervideo')).toBeNull();
  });

  it('„Direkt zum Spiel“ startet die Runde ohne Video und Spielkarte (Lars 25.12.2026)', async () => {
    await allesBekannt(1);
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    await zurSpielkarte(false);
    expect(screen.getByTestId('wahl-direkt')).toHaveTextContent('Direkt zum Spiel');
    await druecke('wahl-direkt');
    expect(screen.queryByTestId('erklaervideo')).toBeNull();
    expect(screen.queryByTestId('spielkarte-los')).toBeNull();
    expect(usePartieStore.getState().zustand?.phase).toBe('spiel');
  });

  it('hält das Banner an, wenn jemand einen Joker einsetzen will', async () => {
    await allesBekannt();
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    await zurSpielkarte();
    await druecke('joker-einsetzen');
    await warte(5000);
    expect(usePartieStore.getState().zustand?.phase).toBe('spielkarte');
    expect(screen.getByTestId('banner-los')).toBeOnTheScreen();
  });

  it('zählt jede gestartete Runde für alle Spieler', async () => {
    await starteEinHandyPartie({ spieler: SPIELER, laenge: 'normal' });
    await render(<Partie />);
    await zurSpielkarte();
    const id = usePartieStore.getState().zustand!.plan[0]!.id;
    expect(usePartieStore.getState().gespielt).toEqual({});
    await druecke('spielkarte-los');
    const { gespielt } = usePartieStore.getState();
    expect(['ana', 'ben', 'cem'].map((p) => gespielt[p]?.[id])).toEqual([1, 1, 1]);
  });
});
