import de from '@/i18n/de.json';

import {
  faktorFuerLaengstesWort,
  faktorFuerZeile,
  OHNE_TRENNSTELLE,
  TRENNSTELLEN,
  trenneName,
  zeichenProZeile,
} from './trennung';

describe('Spielnamen trennen', () => {
  it('trennt ein zu langes Wort mit Bindestrich an der sinnvollen Stelle', () => {
    expect(trenneName('Buchstabensalat', 12)).toBe('Buchstaben-\nsalat');
    expect(trenneName('Wundertüte', 8)).toBe('Wunder-\ntüte');
  });

  it('lässt Wörter in Ruhe, die in die Zeile passen', () => {
    expect(trenneName('Buchstabensalat', 15)).toBe('Buchstabensalat');
    expect(trenneName('Höher oder tiefer', 6)).toBe('Höher oder tiefer');
    expect(trenneName('Schätz & Wette', 5)).toBe('Schätz & Wette');
  });

  it('hält Auslassungspunkte am Wort davor', () => {
    expect(trenneName('Wer von uns …?', 10)).toBe('Wer von uns\u00A0…?');
  });

  it('trennt nur das lange Wort eines Namens aus mehreren Wörtern', () => {
    expect(trenneName('Mein Fachgebiet', 8)).toBe('Mein Fach-\ngebiet');
  });

  it('lässt nie einen kurzen Rest allein stehen', () => {
    for (const stelle of Object.values(TRENNSTELLEN)) {
      const [vorn, hinten] = stelle.split('|');
      expect(vorn!.length).toBeGreaterThanOrEqual(3);
      expect(hinten!.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('setzt bei Namen mit Bindestrich keinen zweiten', () => {
    expect(trenneName('Top-10-Liste', 7)).toBe('Top-10-\nListe');
  });

  it('hat für jedes lange Wort in einem Spielnamen eine Trennstelle', () => {
    const namen = Object.values(de.spiele).map((spiel) => spiel.name);
    expect(namen.length).toBeGreaterThan(10);
    for (const name of namen) {
      for (const wort of name.split(' ')) {
        if (wort.length <= OHNE_TRENNSTELLE) continue;
        expect({ wort, stelle: TRENNSTELLEN[wort] }).toEqual({
          wort,
          stelle: expect.stringContaining('|'),
        });
        expect(TRENNSTELLEN[wort]!.replace('|', '')).toBe(wort);
      }
    }
  });

  it('rechnet aus Breite und Schriftgröße, wie viele Zeichen passen', () => {
    expect(zeichenProZeile(320, 34)).toBe(15);
    expect(zeichenProZeile(248, 34)).toBe(11);
    expect(zeichenProZeile(0, 34)).toBe(1);
  });
});

describe('faktorFuerLaengstesWort', () => {
  it('lässt kurze Namen unverändert', () => {
    expect(faktorFuerLaengstesWort('Elbphilharmonie', 300, 22)).toBe(1);
  });
  it('verkleinert, bis das längste Teilwort nach dem Bindestrich passt', () => {
    // 300 pt bei 22 pt passen 21 Zeichen; „Riesenschildkröte“ hat 17 → passt.
    expect(faktorFuerLaengstesWort('Galápagos-Riesenschildkröte', 300, 22)).toBe(1);
    // 200 pt: 14 Zeichen passen, 17 nötig.
    const f = faktorFuerLaengstesWort('Galápagos-Riesenschildkröte', 200, 22);
    expect(f).toBeCloseTo(14 / 17);
    expect(zeichenProZeile(200, 22 * f)).toBeGreaterThanOrEqual(17);
  });
});

describe('faktorFuerZeile (Rundenschild der Lobby)', () => {
  it('lässt passenden Text in voller Größe und verkleinert zu langen', () => {
    expect(faktorFuerZeile('1/6', 100, 17)).toBe(1);
    const f = faktorFuerZeile('Runde 10/10', 100, 17);
    expect(f).toBeGreaterThan(0.8);
    expect(f).toBeLessThan(1);
    expect(faktorFuerZeile('Runde 10/10', 0, 17)).toBe(0);
  });
});
