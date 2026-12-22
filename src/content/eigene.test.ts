import { Zufall } from '../engine/zufall';
import { behauptungEintragSchema } from '../games/glaubstDuMir/inhalt';
import { handAufsHerzEintragSchema } from '../games/handAufsHerz/inhalt';
import { werVonUnsEintragSchema } from '../games/werVonUns/inhalt';
import {
  alsEintraege,
  EIGENE_HOECHSTENS,
  eigeneFragenSchema,
  eigeneId,
  entferne,
  fuegeHinzu,
  istEigen,
  istGueltig,
  mitEigenen,
} from './eigene';
import { ladeGebuendeltePools } from './gebuendelt';
import { inhaltsQuelle } from './ziehen';

const TEXTE = { erklaerung: 'Eine eigene Behauptung.', quelle: 'Eigene Frage' };

describe('Insider-Paket: eigene Fragen (DECISIONS „Insider-Paket: eigene Fragen der Runde“)', () => {
  it('vergibt fortlaufende Nummern, auch nach dem Löschen', () => {
    let liste = fuegeHinzu([], {
      spiel: 'werVonUns',
      text: 'Wer von uns singt am lautesten?',
      ab18: false,
    });
    liste = fuegeHinzu(liste, {
      spiel: 'handAufsHerz',
      text: 'Hast du schon mal gelogen?',
      ab18: false,
    });
    liste = entferne(liste, 1);
    liste = fuegeHinzu(liste, {
      spiel: 'werVonUns',
      text: 'Wer von uns tanzt am besten?',
      ab18: true,
    });
    expect(liste.map((f) => f.nr)).toEqual([2, 3]);
    expect(eigeneId(3)).toBe('eig-000003');
    expect(istEigen('eig-000003')).toBe(true);
    expect(istEigen('wvu-000003')).toBe(false);
  });

  it('nimmt nur gültige Eingaben: Mindestlänge, und bei Glaubst du mir? stimmt/Unsinn', () => {
    expect(istGueltig({ spiel: 'werVonUns', text: '  kurz  ', ab18: false })).toBe(false);
    expect(
      istGueltig({ spiel: 'glaubstDuMir', text: 'Tim war schon in Japan.', ab18: false }),
    ).toBe(false);
    expect(
      istGueltig({
        spiel: 'glaubstDuMir',
        text: 'Tim war schon in Japan.',
        ab18: false,
        wahr: false,
      }),
    ).toBe(true);
    expect(fuegeHinzu([], { spiel: 'werVonUns', text: 'kurz', ab18: false })).toEqual([]);
  });

  it('bereinigt Leerzeichen und speichert wahr nur bei Glaubst du mir?', () => {
    const [frage] = fuegeHinzu([], {
      spiel: 'handAufsHerz',
      text: '  Hast   du schon mal   gelogen? ',
      ab18: false,
      wahr: true,
    });
    expect(frage).toEqual({
      nr: 1,
      spiel: 'handAufsHerz',
      text: 'Hast du schon mal gelogen?',
      ab18: false,
    });
  });

  it('nimmt höchstens die erlaubte Anzahl', () => {
    let liste = fuegeHinzu([], {
      spiel: 'werVonUns',
      text: 'Wer von uns ist Nummer 0?',
      ab18: false,
    });
    for (let i = 1; i < EIGENE_HOECHSTENS + 5; i++) {
      liste = fuegeHinzu(liste, {
        spiel: 'werVonUns',
        text: `Wer von uns ist Nummer ${i}?`,
        ab18: false,
      });
    }
    expect(liste).toHaveLength(EIGENE_HOECHSTENS);
  });

  it('liest gespeicherte Daten und lässt kaputte Einträge einzeln weg', () => {
    const gelesen = eigeneFragenSchema.parse([
      { nr: 1, spiel: 'werVonUns', text: 'Wer von uns lacht am lautesten?', ab18: false },
      { nr: 2, spiel: 'quatsch', text: 'Wer von uns lacht am lautesten?', ab18: false },
      'kaputt',
    ]);
    expect(gelesen.map((f) => f.nr)).toEqual([1]);
    expect(eigeneFragenSchema.parse('kaputt')).toEqual([]);
  });

  it('macht daraus gültige Einträge der drei Spiele', () => {
    let liste = fuegeHinzu([], {
      spiel: 'werVonUns',
      text: 'Wer von uns lacht am lautesten?',
      ab18: false,
    });
    liste = fuegeHinzu(liste, {
      spiel: 'handAufsHerz',
      text: 'Hast du schon mal gelogen?',
      ab18: true,
    });
    liste = fuegeHinzu(liste, {
      spiel: 'glaubstDuMir',
      text: 'Lena hat einen Preis im Sackhüpfen gewonnen.',
      ab18: false,
      wahr: false,
    });
    const [wvu, hah, gdm] = alsEintraege(liste, TEXTE);
    expect(werVonUnsEintragSchema.safeParse(wvu).success).toBe(true);
    expect(handAufsHerzEintragSchema.safeParse(hah).success).toBe(true);
    expect(hah?.altersstufe).toBe('erwachsen');
    // Ohne „dass“: Die Runde liest dann den ganzen Satz vor („… Das stimmt.“).
    expect(behauptungEintragSchema.omit({ dass: true }).safeParse(gdm).success).toBe(true);
    expect(gdm).toMatchObject({ wahr: false, erklaerung: TEXTE.erklaerung });
  });

  it('zieht eigene Fragen vor allen fertigen, 18+-Fragen nur mit 18+', () => {
    let liste = fuegeHinzu([], {
      spiel: 'werVonUns',
      text: 'Wer von uns lacht am lautesten?',
      ab18: false,
    });
    liste = fuegeHinzu(liste, {
      spiel: 'werVonUns',
      text: 'Wer von uns flirtet am meisten?',
      ab18: true,
    });
    const pools = mitEigenen(ladeGebuendeltePools(), liste, TEXTE);
    const ohne18 = inhaltsQuelle(pools, {}, { schwierigkeit: 2, ab18: false });
    expect(ohne18('werVonUns', 3, new Set(), new Zufall(1)).map((e) => e.id)[0]).toBe('eig-000001');
    expect(
      ohne18('werVonUns', 3, new Set(), new Zufall(1))
        .map((e) => e.id)
        .includes('eig-000002'),
    ).toBe(false);
    const mit18 = inhaltsQuelle(pools, {}, { schwierigkeit: 2, ab18: true });
    expect(
      mit18('werVonUns', 3, new Set(), new Zufall(1))
        .slice(0, 2)
        .map((e) => e.id)
        .sort(),
    ).toEqual(['eig-000001', 'eig-000002']);
  });

  it('ändert die Pools nicht, wenn es keine eigenen Fragen gibt', () => {
    const pools = ladeGebuendeltePools();
    expect(mitEigenen(pools, [], TEXTE)).toBe(pools);
  });
});
