import {
  AVATAR_TEIL_IDS,
  AVATAR_TEILE,
  type AvatarWahl,
  leseAvatar,
  VORLAGEN,
  zufallsAvatar,
} from './avatar';

const FIGUR: AvatarWahl = {
  farbe: 5,
  haut: 4,
  frisur: 11,
  haarfarbe: 7,
  augen: 2,
  augenfarbe: 3,
  bart: 3,
  extra: 7,
  oberteil: 3,
  oberteilFarbe: 7,
  sommersprossen: true,
};

function gueltig(wahl: AvatarWahl): boolean {
  return AVATAR_TEIL_IDS.every(
    (teil) => Number.isInteger(wahl[teil]) && wahl[teil] >= 0 && wahl[teil] < AVATAR_TEILE[teil],
  );
}

describe('Figur aus dem Baukasten', () => {
  it('liest eine gespeicherte Figur unverändert', () => {
    expect(leseAvatar(FIGUR)).toEqual(FIGUR);
    expect(leseAvatar(JSON.parse(JSON.stringify(FIGUR)))).toEqual(FIGUR);
  });

  it('ersetzt nur die kaputten Teile durch die erste Möglichkeit', () => {
    const gelesen = leseAvatar({ ...FIGUR, frisur: 99, bart: 'voll', sommersprossen: 'ja' });
    expect(gelesen).toEqual({ ...FIGUR, frisur: 0, bart: 0, sommersprossen: false });
    expect(leseAvatar({ haut: 2 })).toEqual({
      farbe: 0,
      haut: 2,
      frisur: 0,
      haarfarbe: 0,
      augen: 0,
      augenfarbe: 0,
      bart: 0,
      extra: 0,
      oberteil: 0,
      oberteilFarbe: 0,
      sommersprossen: false,
    });
  });

  it('macht aus jeder früheren Tierfigur eine feste Menschenfigur mit derselben Farbe', () => {
    expect(VORLAGEN).toHaveLength(12);
    for (let figur = 0; figur < 12; figur++) {
      for (let farbe = 0; farbe < 6; farbe++) {
        const gelesen = leseAvatar({ figur, farbe });
        expect(gelesen).toEqual({ ...VORLAGEN[figur], farbe });
        expect(gelesen !== null && gueltig(gelesen)).toBe(true);
      }
    }
    // Zweimal lesen ändert nichts mehr.
    expect(leseAvatar(leseAvatar({ figur: 4, farbe: 1 }))).toEqual(
      leseAvatar({ figur: 4, farbe: 1 }),
    );
  });

  it('gibt jeder früheren Tierfigur ein anderes Aussehen', () => {
    const bilder = new Set(VORLAGEN.map((v) => JSON.stringify(v)));
    expect(bilder.size).toBe(VORLAGEN.length);
  });

  it('lehnt alles andere ab', () => {
    for (const roh of [null, undefined, 3, 'figur', [], {}, { figur: 12, farbe: 0 }]) {
      expect(leseAvatar(roh)).toBeNull();
    }
    expect(leseAvatar({ figur: 1, farbe: 6 })).toBeNull();
    expect(leseAvatar({ figur: 1.5, farbe: 0 })).toBeNull();
    expect(leseAvatar({ figur: -1, farbe: 0 })).toBeNull();
  });

  it('würfelt nur gültige Figuren, auch an den Rändern des Zufalls', () => {
    expect(gueltig(zufallsAvatar(() => 0))).toBe(true);
    expect(gueltig(zufallsAvatar(() => 0.999999))).toBe(true);
    let wert = 0.123;
    const zufall = () => (wert = (wert * 9301 + 0.49297) % 1);
    for (let i = 0; i < 300; i++) expect(gueltig(zufallsAvatar(zufall))).toBe(true);
  });

  it('würfelt bei gleichem Zufall dieselbe Figur', () => {
    const reihe = () => {
      let wert = 0.5;
      return () => (wert = (wert * 7.13 + 0.31) % 1);
    };
    expect(zufallsAvatar(reihe())).toEqual(zufallsAvatar(reihe()));
  });
});
