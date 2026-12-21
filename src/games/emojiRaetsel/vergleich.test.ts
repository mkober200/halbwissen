import paket from '../../../content/emojiRaetsel/paket-001.json';
import { abstand, antwortPasst, normalisiere, stamm } from './vergleich';

describe('Emoji-Rätsel: Antworten vergleichen', () => {
  it('macht Groß und klein, Umlaute, Akzente und Satzzeichen gleich', () => {
    expect(normalisiere('  Die Eiskönigin – Völlig unverfroren! ')).toBe(
      'die eiskoenigin voellig unverfroren',
    );
    expect(normalisiere('Pokémon & Füße')).toBe('pokemon und fuesse');
    expect(stamm('schweine')).toBe('schwein');
    expect(stamm('koechin')).toBe('koech');
    expect(stamm('hai')).toBe('hai');
  });

  it('zählt Tippfehler, auch vertauschte Buchstaben', () => {
    expect(abstand('titanic', 'titanic')).toBe(0);
    expect(abstand('titanic', 'titanik')).toBe(1);
    expect(abstand('titanic', 'tiatnic')).toBe(1);
    expect(abstand('titanic', 'tanic')).toBe(2);
    expect(abstand('abc', 'xyzxyz', 1)).toBeGreaterThan(1);
  });

  it.each([
    ['Der König der Löwen', [], 'könig der löwen'],
    ['Der König der Löwen', [], 'Koenig Loewen'],
    ['Der König der Löwen', [], 'der könich der löwn'],
    ['Der König der Löwen', ['The Lion King'], 'lion king'],
    ['Titanic', [], 'Titanik'],
    ['Zahnarzt', ['Zahnärztin'], 'zahnärtztin'],
    ['Feuerwehrmann', [], 'Feuerwehr'],
    ['Der frühe Vogel fängt den Wurm', [], 'früher vogel fängt wurm'],
    ['Der frühe Vogel fängt den Wurm', [], 'Vogel Wurm'],
    ['Harry Potter und der Stein der Weisen', [], 'harry potter'],
    ['Spider-Man', [], 'spiderman'],
    ['Tischlein deck dich', [], 'Tischleindeckdich'],
    ['Wenn die Katze aus dem Haus ist, tanzen die Mäuse', [], 'katze aus haus mäuse tanzen'],
    ['Schwein gehabt', ['Schweineglück', 'Sau Glück', 'Glück gehabt'], 'Schweine Glück'],
    ['Schwein gehabt', ['Schweineglück', 'Sau Glück', 'Glück gehabt'], 'sau glück'],
    ['Schwein gehabt', ['Schweineglück', 'Sau Glück', 'Glück gehabt'], 'Sauglück'],
    ['99 Luftballons', [], '99 Luftballon'],
    ['E.T. – Der Außerirdische', ['E.T.'], 'et'],
  ])('lässt für „%s“ (%j) die Antwort „%s“ gelten', (loesung, aliase, eingabe) => {
    expect(antwortPasst(eingabe, loesung, aliase)).toBe(true);
  });

  it.each([
    ['Der König der Löwen', [], 'König'],
    ['Der König der Löwen', [], 'der die das'],
    ['Titanic', [], 'Schiff'],
    ['Titanic', [], ''],
    ['Titanic', [], '   '],
    ['Koch', ['Köchin'], 'Kuchen'],
    ['Hausmeister', [], 'Haus'],
    ['Rom', [], 'Ro'],
    ['Oben', ['Up'], 'Ofen'],
    ['Der frühe Vogel fängt den Wurm', [], 'Vogel'],
    ['Harry Potter', [], 'Harry'],
    ['Schwein gehabt', [], 'Pech gehabt'],
  ])('lässt für „%s“ (%j) die Antwort „%s“ nicht gelten', (loesung, aliase, eingabe) => {
    expect(antwortPasst(eingabe, loesung, aliase)).toBe(false);
  });

  it('verwechselt keine zwei Rätsel der gleichen Art miteinander', () => {
    const alle = paket as { id: string; art: string; loesung: string; aliase: string[] }[];
    expect(alle.length).toBeGreaterThan(200);
    const verwechselt: string[] = [];
    for (const a of alle) {
      // Die eigene Lösung und jede eigene Schreibweise gilt immer.
      for (const eigene of [a.loesung, ...a.aliase]) {
        if (!antwortPasst(eigene, a.loesung, a.aliase)) verwechselt.push(`${a.id}: ${eigene}`);
      }
      for (const b of alle) {
        if (a.id === b.id || a.art !== b.art) continue;
        if (antwortPasst(b.loesung, a.loesung, a.aliase)) {
          verwechselt.push(`${b.loesung} gilt für ${a.loesung}`);
        }
      }
    }
    expect(verwechselt).toEqual([]);
  });
});
