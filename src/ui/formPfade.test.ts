import {
  bogenPfad,
  ellipsePfad,
  formenAlsPfade,
  kreisPfad,
  LEERER_PFAD,
  linienPfad,
  rechteckPfad,
} from './formPfade';

describe('Formen als Pfad', () => {
  it('zeichnet den Kreis ab „3 Uhr“ im Uhrzeigersinn, wie der Kreis der Bibliothek', () => {
    expect(kreisPfad(50, 50, 46)).toBe('M96 50A46 46 0 1 1 4 50A46 46 0 1 1 96 50Z');
  });

  it('rundet auf drei Stellen und schreibt nie NaN', () => {
    expect(kreisPfad(1 / 3, 2 / 3, 1.23456)).toBe(
      'M1.568 0.667A1.235 1.235 0 1 1 -0.901 0.667A1.235 1.235 0 1 1 1.568 0.667Z',
    );
    expect(kreisPfad(Number.NaN, 5, 5)).toBe(LEERER_PFAD);
    expect(kreisPfad(5, 5, Number.POSITIVE_INFINITY)).toBe(LEERER_PFAD);
    expect(kreisPfad(5, 5, undefined as unknown as number)).toBe(LEERER_PFAD);
  });

  it('zeichnet den Bogen des Kopfbands und nichts, solange die Breite fehlt', () => {
    expect(bogenPfad(390, 28)).toBe('M0 0H390Q195 56 0 0Z');
    expect(bogenPfad(0, 28)).toBe(LEERER_PFAD);
    expect(bogenPfad(Number.NaN, 28)).toBe(LEERER_PFAD);
    expect(bogenPfad(390, undefined as unknown as number)).toBe(LEERER_PFAD);
  });

  it('zeichnet nichts bei einem Kreis ohne Radius', () => {
    expect(kreisPfad(5, 5, 0)).toBe(LEERER_PFAD);
    expect(kreisPfad(5, 5, -2)).toBe(LEERER_PFAD);
  });

  it('zeichnet die Ellipse mit beiden Halbachsen', () => {
    expect(ellipsePfad(10, 20, 4, 2)).toBe('M14 20A4 2 0 1 1 6 20A4 2 0 1 1 14 20Z');
  });

  it('zeichnet das Rechteck ohne Ecken als vier Kanten', () => {
    expect(rechteckPfad(1, 2, 10, 5)).toBe('M1 2H11V7H1Z');
  });

  it('zeichnet runde Ecken und macht sie nie größer als die halbe Seite', () => {
    expect(rechteckPfad(0, 0, 10, 6, 2)).toBe(
      'M2 0H8A2 2 0 0 1 10 2V4A2 2 0 0 1 8 6H2A2 2 0 0 1 0 4V2A2 2 0 0 1 2 0Z',
    );
    expect(rechteckPfad(0, 0, 4, 20, 9)).toBe(
      'M2 0H2A2 9 0 0 1 4 9V11A2 9 0 0 1 2 20H2A2 9 0 0 1 0 11V9A2 9 0 0 1 2 0Z',
    );
  });

  it('zeichnet nichts bei einem Rechteck ohne Breite oder Höhe', () => {
    expect(rechteckPfad(0, 0, 0, 5)).toBe(LEERER_PFAD);
    expect(rechteckPfad(0, 0, 5, -1)).toBe(LEERER_PFAD);
    expect(rechteckPfad(0, 0, Number.NaN, 5)).toBe(LEERER_PFAD);
  });

  it('zeichnet die Linie', () => {
    expect(linienPfad(0, 1, 2, 3)).toBe('M0 1L2 3');
    expect(linienPfad(0, 1, Number.NaN, 3)).toBe(LEERER_PFAD);
  });
});

describe('formenAlsPfade', () => {
  it('wandelt Kreis, Ellipse, Rechteck und Linie um und behält die übrigen Angaben', () => {
    const xml =
      '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="2" fill="#f00" opacity=".5"/>' +
      '<ellipse cx="1" cy="2" rx="3" ry="4" stroke="#000"/>' +
      '<rect x="1" y="1" width="4" height="2" rx="1" id="a"/>' +
      '<line x1="0" y1="0" x2="5" y2="5" stroke-width="2"/></svg>';
    expect(formenAlsPfade(xml)).toBe(
      '<svg viewBox="0 0 10 10"><path d="M7 5A2 2 0 1 1 3 5A2 2 0 1 1 7 5Z" fill="#f00" opacity=".5"/>' +
        '<path d="M4 2A3 4 0 1 1 -2 2A3 4 0 1 1 4 2Z" stroke="#000"/>' +
        '<path d="M2 1H4A1 1 0 0 1 5 2V2A1 1 0 0 1 4 3H2A1 1 0 0 1 1 2V2A1 1 0 0 1 2 1Z" id="a"/>' +
        '<path d="M0 0L5 5" stroke-width="2"/></svg>',
    );
  });

  it('nimmt fehlende Maße als 0, wie SVG es vorsieht', () => {
    expect(formenAlsPfade('<circle r="3"/>')).toBe(
      '<path d="M3 0A3 3 0 1 1 -3 0A3 3 0 1 1 3 0Z"/>',
    );
    expect(formenAlsPfade('<rect width="2" height="1"/>')).toBe('<path d="M0 0H2V1H0Z"/>');
    expect(formenAlsPfade("<rect width='2' height='1' ry='9'/>")).toBe(
      '<path d="M1 0H1A1 0.5 0 0 1 2 0.5V0.5A1 0.5 0 0 1 1 1H1A1 0.5 0 0 1 0 0.5V0.5A1 0.5 0 0 1 1 0Z"/>',
    );
  });

  it('wandelt auch die Form mit eigenem Schluss-Tag um', () => {
    expect(formenAlsPfade('<circle cx="1" cy="1" r="1" fill="red"></circle>')).toBe(
      '<path d="M2 1A1 1 0 1 1 0 1A1 1 0 1 1 2 1Z" fill="red"/>',
    );
  });

  it('lässt stehen, was sich nicht ausrechnen lässt', () => {
    const prozent = '<rect x="0" y="0" width="100%" height="5"/>';
    expect(formenAlsPfade(prozent)).toBe(prozent);
    const mitInhalt = '<circle cx="1" cy="1" r="1"><title>x</title></circle>';
    expect(formenAlsPfade(mitInhalt)).toBe(mitInhalt);
  });

  it('fasst Pfade, Verläufe und Gruppen nicht an', () => {
    const xml =
      '<svg><defs><linearGradient id="g"><stop offset="0"/></linearGradient>' +
      '<clipPath id="c"><path d="M0 0H1V1Z"/></clipPath></defs><g clip-path="url(#c)"><path d="M0 0"/></g></svg>';
    expect(formenAlsPfade(xml)).toBe(xml);
  });
});
