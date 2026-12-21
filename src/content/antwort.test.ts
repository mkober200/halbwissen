import { istRichtig, korrekturGrenzen, levenshtein, normalisiere, toleranz } from './antwort';

describe('Antworten prüfen (SPEC 17.6)', () => {
  it('normalisiert Schreibweisen', () => {
    expect(normalisiere('  Der Bodensee! ')).toBe('bodensee');
    expect(normalisiere('Straße')).toBe(normalisiere('STRASSE'));
    expect(normalisiere('Müller')).toBe('mueller');
    expect(normalisiere('Ein Apfel')).toBe('apfel');
    expect(normalisiere('Drei Fragezeichen')).toBe('3 fragezeichen');
    expect(normalisiere('zwölf')).toBe('12');
    expect(normalisiere('Coca-Cola')).toBe('coca cola');
  });

  it('lässt einen einzelnen Artikel stehen', () => {
    expect(normalisiere('Die')).toBe('die');
  });

  it('erkennt Aliase', () => {
    expect(istRichtig('USA', 'Vereinigte Staaten', ['USA', 'Amerika'])).toBe(true);
    expect(istRichtig('Kanada', 'Vereinigte Staaten', ['USA'])).toBe(false);
  });

  it('toleriert Tippfehler je nach Länge', () => {
    expect([3, 4, 7, 8, 20].map(toleranz)).toEqual([0, 1, 1, 2, 2]);
    expect(istRichtig('Rom', 'Rom')).toBe(true);
    expect(istRichtig('Rim', 'Rom')).toBe(false);
    expect(istRichtig('Pariz', 'Paris')).toBe(true);
    expect(istRichtig('Parzz', 'Paris')).toBe(false);
    expect(istRichtig('Amstredam', 'Amsterdam')).toBe(true);
    expect(istRichtig('Amstrdm', 'Amsterdam')).toBe(true);
    expect(istRichtig('Amstr', 'Amsterdam')).toBe(false);
  });

  it('wertet leere Eingaben als falsch', () => {
    expect(istRichtig('  ', 'Rom')).toBe(false);
    expect(istRichtig('?!', 'Rom')).toBe(false);
  });

  it('rechnet den Levenshtein-Abstand', () => {
    expect(levenshtein('kitten', 'sitting')).toBe(3);
    expect(levenshtein('', 'abc')).toBe(3);
    expect(levenshtein('abc', 'abc')).toBe(0);
    expect(levenshtein('abcdef', 'uvwxyz', 1)).toBe(2);
  });
});

describe('korrekturGrenzen (Listen-Spiele)', () => {
  it('nimmt ab 5 Zeichen einen Buchstaben mehr an, kurze Wörter bleiben streng', () => {
    expect(korrekturGrenzen(3)).toEqual({ auto: 0, frage: 0 });
    expect(korrekturGrenzen(4)).toEqual({ auto: 1, frage: 2 });
    expect(korrekturGrenzen(6)).toEqual({ auto: 2, frage: 2 });
    expect(korrekturGrenzen(11)).toEqual({ auto: 3, frage: 4 });
  });
});

describe('Zeichen mit Bedeutung', () => {
  it('unterscheidet C++ und C#', () => {
    expect(normalisiere('C++')).toBe('c plus plus');
    expect(normalisiere('C#')).toBe('c sharp');
    expect(normalisiere('C#')).not.toBe(normalisiere('C++'));
    expect(normalisiere('C Sharp')).toBe(normalisiere('C#'));
  });
});
