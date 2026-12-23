import type { BasisAktion } from '../../engine/minispiel';
import { postenAbweichung } from '../../engine/posten';
import { ICH_TRAU } from '../../engine/scoring';
import { kontext, ok, spielerListe } from '../../engine/testhilfen';
import type { Modus } from '../../engine/typen';
import { Zufall } from '../../engine/zufall';
import type { Thema } from './inhalt';
import {
  ansicht,
  bieterChips,
  findeAntwort,
  hoechstesGebot,
  ichTrauMirDasZu as spiel,
  type IchTrauAktion,
  type IchTrauZustand,
} from './logic';

type Aktion = IchTrauAktion | BasisAktion;
const NAMEN = [
  'Volkswagen',
  'Mercedes-Benz',
  'Audi',
  'Porsche',
  'Opel',
  'Ford',
  'Toyota',
  'Renault',
  'Peugeot',
  'Fiat',
  'Ferrari',
  'Lamborghini',
  'Skoda',
  'Seat',
  'Volvo',
  'Honda',
  'Mazda',
  'Nissan',
  'Kia',
  'Hyundai',
  'Tesla',
  'Bugatti',
  'Jaguar',
  'Citroen',
  'Dacia',
];
const autos: Thema = {
  id: 'itm-000001',
  thema: 'Automarken',
  antworten: NAMEN.map((antwort) => ({
    antwort,
    aliase: antwort === 'Volkswagen' ? ['VW'] : antwort === 'Mercedes-Benz' ? ['Mercedes'] : [],
  })),
};
const leute = spielerListe(4);
const ids = leute.map((s) => s.id);
const [a, b, c, d] = ids as [string, string, string, string];
const k = kontext(leute);
const neu = (modus: Modus = 'einHandy') =>
  spiel.start({ spieler: leute, modus }, [autos, { ...autos, id: 'itm-000002' }], new Zufall(1));
const versuch = (z: IchTrauZustand, x: Aktion) => spiel.reduce(z, x, k);
const tu = (z: IchTrauZustand, x: Aktion) => ok(versuch(z, x));

/** a bietet n, alle anderen steigen aus. */
const bieteUndRaus = (n: number) => {
  let z = tu(neu(), { typ: 'bieten', spieler: a, zahl: n }).zustand;
  for (const id of [b, c, d]) z = tu(z, { typ: 'aussteigen', spieler: id }).zustand;
  return z;
};
/** b, c, d wetten. */
const wetten = (z: IchTrauZustand, w: [boolean, number][]) => {
  [b, c, d].forEach((id, i) => {
    const [schafft, einsatz] = w[i]!;
    z = tu(z, { typ: 'wette', spieler: id, schafft, einsatz }).zustand;
  });
  return z;
};

describe('Ich trau mir das zu: Wertung', () => {
  it('geschafft +15 pro Antwort und +150 dazu, ohne Obergrenze; verfehlt nichts', () => {
    expect(bieterChips(3, true)).toBe(195);
    expect(bieterChips(5, true)).toBe(225);
    expect(bieterChips(12, true)).toBe(330);
    expect(bieterChips(30, true)).toBe(600);
    expect(bieterChips(5, false)).toBe(0);
    expect(bieterChips(20, false)).toBe(0);
  });

  it('höchstes Gebot: nie mehr als die Liste hergibt', () => {
    expect(hoechstesGebot(autos)).toBe(25);
    expect(hoechstesGebot({ antworten: Array(80).fill(autos.antworten[0]) })).toBe(
      ICH_TRAU.maxGebot,
    );
  });

  it('erkennt Antworten großzügig: Alias, Tippfehler, Teil eines Namens', () => {
    expect(findeAntwort('VW', autos)).toBe(0);
    expect(findeAntwort('mercedes', autos)).toBe(1);
    expect(findeAntwort('Benz', autos)).toBe(1);
    expect(findeAntwort('Porsch', autos)).toBe(3);
    expect(findeAntwort('Trabant', autos)).toBe(-1);
  });
});

describe('Ich trau mir das zu: Bieten', () => {
  it('wer anfängt, muss bieten; mindestens 3', () => {
    const z = neu();
    expect(spiel.schritt(z).offen).toEqual([a]);
    expect(versuch(z, { typ: 'aussteigen', spieler: a }).ok).toBe(false);
    expect(versuch(z, { typ: 'bieten', spieler: a, zahl: 2 }).ok).toBe(false);
    expect(versuch(z, { typ: 'bieten', spieler: b, zahl: 5 }).ok).toBe(false);
  });

  it('reihum höher bieten oder aussteigen; der Letzte im Spiel liefert', () => {
    let z = tu(neu(), { typ: 'bieten', spieler: a, zahl: 4 }).zustand;
    expect(versuch(z, { typ: 'bieten', spieler: b, zahl: 4 }).ok).toBe(false);
    z = tu(z, { typ: 'bieten', spieler: b, zahl: 6 }).zustand;
    z = tu(z, { typ: 'aussteigen', spieler: c }).zustand;
    z = tu(z, { typ: 'aussteigen', spieler: d }).zustand;
    expect(ansicht(z).dran).toBe(a);
    z = tu(z, { typ: 'bieten', spieler: a, zahl: 8 }).zustand;
    expect(ansicht(z).dran).toBe(b);
    z = tu(z, { typ: 'aussteigen', spieler: b }).zustand;
    expect(z.schritt).toBe('wetten');
    expect(z.gebot).toEqual({ von: a, zahl: 8 });
  });

  it('Zeit um: ohne Gebot das kleinste, sonst raus', () => {
    let z = tu(neu(), { typ: 'zeitAbgelaufen', spieler: a }).zustand;
    expect(z.gebot).toEqual({ von: a, zahl: 3 });
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: b }).zustand;
    expect(z.raus).toEqual([b]);
  });

  it('das zweite Thema fängt jemand anderes an', () => {
    let z = bieteUndRaus(3);
    z = wetten(z, [
      [true, 0],
      [true, 0],
      [true, 0],
    ]);
    z = tu(z, { typ: 'fertigGetippt', spieler: a }).zustand;
    z = tu(z, { typ: 'weiter' }).zustand;
    expect(spiel.schritt(z).offen).toEqual([b]);
  });
});

describe('Ich trau mir das zu: Wetten und Liefern', () => {
  it('am einen Handy wetten die anderen reihum, der Bieter nicht', () => {
    const z = bieteUndRaus(3);
    expect(spiel.schritt(z).offen).toEqual([b]);
    expect(versuch(z, { typ: 'wette', spieler: a, schafft: true, einsatz: 50 }).ok).toBe(false);
    expect(versuch(z, { typ: 'wette', spieler: b, schafft: true, einsatz: 310 }).ok).toBe(false);
  });

  it('Gebot erreicht: sofort geschafft, Wetten doppelt oder nichts', () => {
    let z = wetten(bieteUndRaus(3), [
      [true, 100],
      [false, 50],
      [true, 0],
    ]);
    expect(z.schritt).toBe('liefern');
    expect(spiel.schritt(z).timerMs).toBe(60_000);
    z = tu(z, { typ: 'antwort', spieler: a, text: 'VW' }).zustand;
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Volkswagen' }).zustand; // doppelt
    expect(ansicht(z).treffer).toBe(1);
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Audi' }).zustand;
    const r = tu(z, { typ: 'antwort', spieler: a, text: 'Ferari' });
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(r.chips).toEqual({ [a]: 195, [b]: 100, [c]: -50 });
    expect(postenAbweichung(r.chips, spiel.posten!(r.zustand))).toBeNull();
  });

  it('nicht geschafft: nichts für den Bieter; jedes Unbekannte wird trotzdem geprüft', () => {
    let z = wetten(bieteUndRaus(5), [
      [true, 100],
      [false, 50],
      [true, 0],
    ]);
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Audi' }).zustand;
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Trabant' }).zustand;
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Wartburg' }).zustand;
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: a }).zustand;
    // Auch wenn 5 nicht mehr zu schaffen sind, kommen alle unbekannten Antworten dran
    // (Wunsch des Nutzers 23.12.2026), auch nach einem „Zählt nicht“.
    expect(z.schritt).toBe('pruefen');
    expect(z.pruefen).toBe(1);
    z = tu(z, { typ: 'urteil', zaehlt: false }).zustand;
    expect(z.schritt).toBe('pruefen');
    expect(z.pruefen).toBe(2);
    const r = tu(z, { typ: 'urteil', zaehlt: true });
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(r.chips).toEqual({ [a]: 0, [b]: -100, [c]: 50 });
    expect(postenAbweichung(r.chips, spiel.posten!(r.zustand))).toBeNull();
  });

  it('„Zählt das?“ für unbekannte Antworten, die das Gebot noch retten können', () => {
    let z = wetten(bieteUndRaus(3), [
      [true, 0],
      [true, 0],
      [true, 0],
    ]);
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Audi' }).zustand;
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Trabant' }).zustand;
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Trabbi' }).zustand;
    z = tu(z, { typ: 'antwort', spieler: a, text: 'trabant' }).zustand; // doppelt
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Wartburg' }).zustand;
    z = tu(z, { typ: 'fertigGetippt', spieler: a }).zustand;
    expect(z.schritt).toBe('pruefen');
    expect(ansicht(z).eingaben[z.pruefen!]!.text).toBe('Trabant');
    z = tu(z, { typ: 'urteil', zaehlt: true }).zustand;
    expect(ansicht(z).eingaben[z.pruefen!]!.text).toBe('Trabbi');
    z = tu(z, { typ: 'urteil', zaehlt: false }).zustand;
    expect(ansicht(z).eingaben[z.pruefen!]!.text).toBe('Wartburg');
    expect(ansicht(z).eingaben[3]!.status).toBe('doppelt');
    const r = tu(z, { typ: 'urteil', zaehlt: true });
    expect(r.zustand.geschafft).toBe(true);
    expect(r.chips).toEqual({ [a]: 195 });
  });

  it('nur der Bieter tippt', () => {
    const z = wetten(bieteUndRaus(3), [
      [true, 0],
      [true, 0],
      [true, 0],
    ]);
    expect(versuch(z, { typ: 'antwort', spieler: b, text: 'Audi' }).ok).toBe(false);
  });

  it('keine Obergrenze pro Thema und pro Auftritt', () => {
    let z = bieteUndRaus(12);
    z = wetten(z, [
      [true, 0],
      [true, 0],
      [true, 0],
    ]);
    for (const n of NAMEN.slice(0, 12)) {
      if (z.schritt === 'liefern') z = tu(z, { typ: 'antwort', spieler: a, text: n }).zustand;
    }
    expect(z.verlauf[0]).toEqual({ [a]: 330 });
    // Zweites Thema: a bietet wieder hoch.
    z = tu(z, { typ: 'weiter' }).zustand;
    z = tu(z, { typ: 'bieten', spieler: b, zahl: 3 }).zustand;
    z = tu(z, { typ: 'bieten', spieler: c, zahl: 4 }).zustand;
    z = tu(z, { typ: 'aussteigen', spieler: d }).zustand;
    z = tu(z, { typ: 'bieten', spieler: a, zahl: 12 }).zustand;
    z = tu(z, { typ: 'aussteigen', spieler: b }).zustand;
    z = tu(z, { typ: 'aussteigen', spieler: c }).zustand;
    for (const id of [b, c, d])
      z = tu(z, { typ: 'wette', spieler: id, schafft: true, einsatz: 0 }).zustand;
    let chips: Record<string, number> | undefined;
    for (const n of NAMEN.slice(0, 12)) {
      if (z.schritt === 'liefern') {
        const r = tu(z, { typ: 'antwort', spieler: a, text: n });
        z = r.zustand;
        chips = r.chips;
      }
    }
    expect(chips).toEqual({ [a]: 330 });
    expect(postenAbweichung(chips, spiel.posten!(z))).toBeNull();
    expect(spiel.posten!(z)![a]).toEqual([{ art: 'gebotGeschafft', betrag: 330, anzahl: 12 }]);
  });

  it('der Bieter geht: Thema endet ohne Chips', () => {
    const z = wetten(bieteUndRaus(5), [
      [true, 100],
      [false, 50],
      [true, 0],
    ]);
    const r = spiel.spielerEntfernt(z, a, k);
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(r.chips).toEqual({});
  });
});

describe('Ich trau mir das zu in der Lobby', () => {
  it('alle wetten gleichzeitig', () => {
    let z = tu(neu('lobby'), { typ: 'bieten', spieler: a, zahl: 3 }).zustand;
    for (const id of [b, c, d]) z = tu(z, { typ: 'aussteigen', spieler: id }).zustand;
    expect(spiel.schritt(z).offen).toEqual([b, c, d]);
  });

  it('das eigene Handy sieht weder die Liste noch fremde Wetten', () => {
    let z = tu(neu('lobby'), { typ: 'bieten', spieler: a, zahl: 3 }).zustand;
    for (const id of [b, c, d]) z = tu(z, { typ: 'aussteigen', spieler: id }).zustand;
    z = tu(z, { typ: 'wette', spieler: b, schafft: false, einsatz: 120 }).zustand;
    const fuerC = JSON.stringify(spiel.lokal!(z, c));
    expect(fuerC).not.toContain('Lamborghini');
    expect(fuerC).not.toContain('120');
    expect(JSON.stringify(spiel.lokal!(z, b))).toContain('120');
    expect(JSON.stringify(ansicht(z))).not.toContain('120');
  });

  /** Lobby: a bietet n, die anderen steigen aus, dann wetten b, c, d ohne Einsatz. */
  const lobbyLiefern = (n: number) => {
    let z = tu(neu('lobby'), { typ: 'bieten', spieler: a, zahl: n }).zustand;
    for (const id of [b, c, d]) z = tu(z, { typ: 'aussteigen', spieler: id }).zustand;
    for (const id of [b, c, d]) {
      z = tu(z, { typ: 'wette', spieler: id, schafft: true, einsatz: 0 }).zustand;
    }
    return z;
  };

  it('die Uhr läuft nur für den ab, der dran ist', () => {
    const z = neu('lobby');
    expect(ansicht(z).offen).toEqual([a]);
    expect(versuch(z, { typ: 'zeitAbgelaufen', spieler: b }).ok).toBe(false);
    expect(tu(z, { typ: 'zeitAbgelaufen', spieler: a }).zustand.gebot).toEqual({ von: a, zahl: 3 });
  });

  it('beim Wetten verfällt nur die eigene Wette', () => {
    let z = tu(neu('lobby'), { typ: 'bieten', spieler: a, zahl: 3 }).zustand;
    for (const id of [b, c, d]) z = tu(z, { typ: 'aussteigen', spieler: id }).zustand;
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: b }).zustand;
    expect(z.wetten).toEqual({ [b]: null });
    expect(spiel.schritt(z).offen).toEqual([c, d]);
    expect(versuch(z, { typ: 'zeitAbgelaufen', spieler: a }).ok).toBe(false);
    expect(versuch(z, { typ: 'zeitAbgelaufen', spieler: b }).ok).toBe(false);
  });

  it('nur der Bieter kann sein Liefern beenden', () => {
    const z = lobbyLiefern(3);
    expect(z.schritt).toBe('liefern');
    expect(ansicht(z).offen).toEqual([a]);
    expect(versuch(z, { typ: 'zeitAbgelaufen', spieler: b }).ok).toBe(false);
    expect(tu(z, { typ: 'zeitAbgelaufen', spieler: a }).zustand.schritt).toBe('aufloesung');
  });

  it('„Zählt das?“: der Host entscheidet, sonst zählt es nach der Uhr beim Host nicht', () => {
    let z = lobbyLiefern(3);
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Audi' }).zustand;
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Opel' }).zustand;
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Trabant' }).zustand;
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Wartburg' }).zustand;
    z = tu(z, { typ: 'fertigGetippt', spieler: a }).zustand;
    expect(z.schritt).toBe('pruefen');
    expect(ansicht(z).offen).toEqual([]);
    expect(spiel.ablauf!(z)).toEqual({ name: 'pruefen-0-2', timerMs: ICH_TRAU.pruefenMs });
    // Niemand darf die Uhr für alle ablaufen lassen.
    for (const id of ids) expect(versuch(z, { typ: 'zeitAbgelaufen', spieler: id }).ok).toBe(false);
    z = tu(z, { typ: 'weiter' }).zustand;
    expect(z.eingaben[2]!.zaehlt).toBe(false);
    expect(spiel.ablauf!(z)).toEqual({ name: 'pruefen-0-3', timerMs: ICH_TRAU.pruefenMs });
    const r = tu(z, { typ: 'urteil', zaehlt: true });
    expect(r.zustand.schritt).toBe('aufloesung');
    expect(r.zustand.geschafft).toBe(true);
    expect(spiel.ablauf!(r.zustand)).toBeNull();
  });

  it('am einen Handy gibt es keine Uhr beim Host', () => {
    let z = bieteUndRaus(3);
    z = wetten(z, [
      [true, 0],
      [true, 0],
      [true, 0],
    ]);
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Audi' }).zustand;
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Trabant' }).zustand;
    z = tu(z, { typ: 'antwort', spieler: a, text: 'Wartburg' }).zustand;
    z = tu(z, { typ: 'fertigGetippt', spieler: a }).zustand;
    expect(z.schritt).toBe('pruefen');
    expect(spiel.ablauf!(z)).toBeNull();
    expect(versuch(z, { typ: 'weiter' }).ok).toBe(false);
  });

  it('fremde Wetten bleiben verdeckt, auch verfallene', () => {
    let z = tu(neu('lobby'), { typ: 'bieten', spieler: a, zahl: 3 }).zustand;
    for (const id of [b, c, d]) z = tu(z, { typ: 'aussteigen', spieler: id }).zustand;
    const verfallen = tu(z, { typ: 'zeitAbgelaufen', spieler: b }).zustand;
    const gesetzt = tu(z, { typ: 'wette', spieler: b, schafft: false, einsatz: 0 }).zustand;
    expect(JSON.stringify(spiel.lokal!(verfallen, c))).toBe(
      JSON.stringify(spiel.lokal!(gesetzt, c)),
    );
  });
});

describe('Ich trau mir das zu: verfehlt kostet nichts', () => {
  it('verfehlt bringt dem Bieter nichts und kostet ihn nichts, auch bei wenig Chips', () => {
    let z = wetten(bieteUndRaus(20), [
      [false, 0],
      [false, 0],
      [false, 0],
    ]);
    expect(z.schritt).toBe('liefern');
    const arm = kontext(leute.map((s) => (s.id === a ? { ...s, chips: 150 } : s)));
    const e = ok(spiel.reduce(z, { typ: 'zeitAbgelaufen', spieler: a }, arm));
    z = e.zustand;
    expect(z.schritt).toBe('aufloesung');
    expect(e.chips?.[a] ?? 0).toBe(0);
    expect(z.verlauf.at(-1)?.[a] ?? 0).toBe(0);
    expect(spiel.posten!(z)![a]).toBeUndefined();
    expect(postenAbweichung(e.chips!, spiel.posten!(z))).toBeNull();
  });

  it('zählt für „Lexikon“ nur ein geschafftes Gebot, keine gewonnene Wette', () => {
    let z = wetten(bieteUndRaus(3), [
      [true, 100],
      [false, 100],
      [true, 0],
    ]);
    for (const text of ['VW', 'Audi', 'Opel']) {
      z = tu(z, { typ: 'antwort', spieler: a, text }).zustand;
    }
    expect(z.schritt).toBe('aufloesung');
    expect(z.verlauf.at(-1)).toEqual({ [a]: 195, [b]: 100, [c]: -100 });
    expect(spiel.statistik(z)).toEqual({ [a]: { richtigWissen: 1 } });
  });
});
