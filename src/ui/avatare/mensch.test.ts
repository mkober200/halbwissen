import { AVATAR_TEIL_IDS, AVATAR_TEILE, type AvatarWahl, type Stimmung } from '../../engine/avatar';
import { AUGENFARBE, avatarSvg, HAAR, HAUT, OBERTEILFARBE } from './mensch';

const BASIS: AvatarWahl = {
  farbe: 0,
  haut: 0,
  frisur: 0,
  haarfarbe: 0,
  augen: 0,
  augenfarbe: 0,
  bart: 0,
  extra: 0,
  oberteil: 0,
  oberteilFarbe: 0,
  sommersprossen: false,
};

const STIMMUNGEN: Stimmung[] = ['normal', 'dran', 'froh', 'traurig'];

function pruefe(svg: string) {
  expect(svg.startsWith('<svg')).toBe(true);
  expect(svg.endsWith('</svg>')).toBe(true);
  expect(svg).not.toMatch(/NaN|undefined|null|\[object/);
  // Jede id nur einmal, sonst greifen Ausschnitte (clipPath) ins falsche Bild.
  const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  expect(new Set(ids).size).toBe(ids.length);
  // Jeder Verweis zeigt auf eine id, die es im Bild gibt.
  for (const m of svg.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(m[1]);
}

describe('Zeichnung der Figur', () => {
  it('hat für jede Möglichkeit eine Farbe', () => {
    expect(HAUT).toHaveLength(AVATAR_TEILE.haut);
    expect(HAAR).toHaveLength(AVATAR_TEILE.haarfarbe);
    expect(AUGENFARBE).toHaveLength(AVATAR_TEILE.augenfarbe);
    expect(OBERTEILFARBE).toHaveLength(AVATAR_TEILE.oberteilFarbe);
  });

  it('zeichnet jede Möglichkeit jedes Teils in jeder Stimmung', () => {
    for (const teil of AVATAR_TEIL_IDS) {
      for (let i = 0; i < AVATAR_TEILE[teil]; i++) {
        for (const stimmung of STIMMUNGEN) {
          pruefe(avatarSvg({ ...BASIS, [teil]: i }, '#2E6BD9', 'a', { stimmung }));
        }
      }
    }
    pruefe(avatarSvg({ ...BASIS, sommersprossen: true }, '#2E6BD9', 'a'));
  });

  it('zeichnet Hüte zusammen mit jeder Frisur und jedem Bart', () => {
    for (let frisur = 0; frisur < AVATAR_TEILE.frisur; frisur++) {
      for (let extra = 0; extra < AVATAR_TEILE.extra; extra++) {
        for (let bart = 0; bart < AVATAR_TEILE.bart; bart++) {
          pruefe(avatarSvg({ ...BASIS, frisur, extra, bart }, null, 'b'));
        }
      }
    }
  });

  it('zeichnet jedes Teil sichtbar anders', () => {
    // Die Hintergrundfarbe (`farbe`) kommt als fertiger Farbwert von außen.
    for (const teil of AVATAR_TEIL_IDS.filter((t) => t !== 'farbe')) {
      const bilder = new Set<string>();
      for (let i = 0; i < AVATAR_TEILE[teil]; i++) {
        bilder.add(avatarSvg({ ...BASIS, [teil]: i }, '#123456', 'c'));
      }
      expect([teil, bilder.size]).toEqual([teil, AVATAR_TEILE[teil]]);
    }
  });

  it('zeigt vier verschiedene Gesichter', () => {
    const bilder = new Set(
      STIMMUNGEN.map((stimmung) => avatarSvg(BASIS, '#123456', 'd', { stimmung })),
    );
    expect(bilder.size).toBe(4);
    expect(avatarSvg(BASIS, '#123456', 'd')).toBe(
      avatarSvg(BASIS, '#123456', 'd', { stimmung: 'normal' }),
    );
  });

  it('trennt zwei Figuren auf demselben Bildschirm über das Präfix', () => {
    const a = avatarSvg(BASIS, '#123456', 'spieler-1');
    const b = avatarSvg(BASIS, '#123456', 'spieler-2');
    const ids = (svg: string) => [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids(a).some((id) => ids(b).includes(id))).toBe(false);
  });

  it('zeichnet ohne Figur einen leeren Umriss', () => {
    pruefe(avatarSvg(null, '#DDDDDD', 'e'));
    expect(avatarSvg(null, '#DDDDDD', 'e')).not.toBe(avatarSvg(BASIS, '#DDDDDD', 'e'));
  });
});
