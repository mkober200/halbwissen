import de from '@/i18n/de.json';

import {
  faktorFuerLaengstesWort,
  faktorFuerZeile,
  fassungFuerZeile,
  zeilenBreite,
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

describe('fassungFuerZeile (Rundenschild am einen Handy)', () => {
  const fassungen = ['Runde 5 von 6 · Chaos', 'Runde 5/6 · Chaos', '5/6 · Chaos'] as const;
  const kleinstes = 15 / 17;

  it('nimmt die lange Fassung, solange sie höchstens leicht verkleinert in die Zeile passt', () => {
    expect(fassungFuerZeile(fassungen, 400, 17, kleinstes)).toEqual({
      text: 'Runde 5 von 6 · Chaos',
      verkleinern: 1,
    });
    const knapp = fassungFuerZeile(fassungen, 175, 17, kleinstes);
    expect(knapp.text).toBe('Runde 5 von 6 · Chaos');
    expect(knapp.verkleinern).toBeGreaterThanOrEqual(kleinstes);
    expect(knapp.verkleinern).toBeLessThan(1);
  });

  it('weicht auf die kürzere Fassung aus, statt die Schrift zu klein zu machen oder umzubrechen', () => {
    expect(fassungFuerZeile(fassungen, 160, 17, kleinstes).text).toBe('Runde 5/6 · Chaos');
    expect(fassungFuerZeile(fassungen, 120, 17, kleinstes).text).toBe('5/6 · Chaos');
  });

  it('nimmt die kürzeste Fassung mit der kleinsten erlaubten Schrift, wenn nichts passt', () => {
    expect(fassungFuerZeile(fassungen, 40, 17, kleinstes)).toEqual({
      text: '5/6 · Chaos',
      verkleinern: kleinstes,
    });
  });

  it('zeigt die lange Fassung in voller Größe, solange die Breite noch nicht gemessen ist', () => {
    expect(fassungFuerZeile(fassungen, null, 17, kleinstes)).toEqual({
      text: 'Runde 5 von 6 · Chaos',
      verkleinern: 1,
    });
  });
});

describe('zeilenBreite (Schätzung Zeichen für Zeichen)', () => {
  // In der Web-Vorschau gemessene Breiten in der fetten Text-Schrift bei 17 pt.
  const gemessen: [string, number][] = [
    ['Runde 5 von 6 · Chaos', 180.9],
    ['Runde 10 von 10 · Chaos', 197.2],
    ['Runde 5/6 · Chaos', 149.3],
    ['5/6 · Chaos', 94],
  ];

  it('liegt nie unter der echten Breite und höchstens ein Zehntel darüber', () => {
    for (const [text, echt] of gemessen) {
      const geschaetzt = zeilenBreite(text, 17);
      expect(geschaetzt).toBeGreaterThanOrEqual(echt);
      expect(geschaetzt).toBeLessThanOrEqual(echt * 1.1);
    }
  });

  it('lässt „Runde 5 von 6 · Chaos“ auf einem Handy mit 390 pt Breite in der langen Fassung stehen', () => {
    // 390 pt breit: Im Schild bleiben neben Symbol und Rändern 174 pt für die Schrift.
    const wahl = fassungFuerZeile(
      ['Runde 5 von 6 · Chaos', 'Runde 5/6 · Chaos', '5/6 · Chaos'],
      174,
      17,
      15 / 17,
    );
    expect(wahl.text).toBe('Runde 5 von 6 · Chaos');
    expect(wahl.verkleinern).toBeGreaterThan(0.9);
  });
});
