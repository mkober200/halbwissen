import '@/i18n';
import fs from 'fs';
import path from 'path';

import { render, screen } from '@testing-library/react-native';
import Svg from 'react-native-svg';

import { type AvatarWahl } from '@/engine/avatar';

import { Avatar } from './Avatar';
import { avatarSvg } from './avatare/mensch';
import { ChipSeite } from './ChipSeite';
import { Kreis, Rechteck, SvgZeichnung } from './Formen';
import { formenAlsPfade } from './formPfade';
import { HalbChip } from './HalbChip';
import { Muster } from './Kopfband';
import { SaeulenMuster } from './SaeulenMuster';
import { SpielChip } from './SpielChip';
import { Timer } from './Timer';

/**
 * DECISIONS.md „Zeichnungen: Formen nur noch als Pfad“: Kreis, Ellipse, Rechteck und Linie der
 * Grafik-Bibliothek ließen die App auf Android abstürzen, wenn sie gezeichnet wurden, bevor ihre
 * Maße angekommen waren (Test von 10h, 26.12.2026). Nichts in der App darf sie noch benutzen.
 */
const GEFAEHRLICH = /RNSVG(Circle|Ellipse|Rect|Line)\b/;
const FORM_IM_TEXT = /<(circle|ellipse|rect|line)\b/;

const FIGUR: AvatarWahl = {
  farbe: 1,
  haut: 2,
  frisur: 3,
  haarfarbe: 1,
  augen: 1,
  augenfarbe: 2,
  bart: 1,
  extra: 2,
  oberteil: 1,
  oberteilFarbe: 2,
  sommersprossen: true,
};

function gezeichnet(): string {
  return JSON.stringify(screen.toJSON());
}

describe('Formen nur noch als Pfad', () => {
  it('zeichnet Kreis und Rechteck als Pfad', async () => {
    await render(
      <Svg width={20} height={20}>
        <Kreis cx={10} cy={10} r={5} fill="#000" />
        <Rechteck x={1} y={2} breite={8} hoehe={4} ecke={1} fill="#000" />
      </Svg>,
    );
    expect(gezeichnet()).toContain('RNSVGPath');
    expect(gezeichnet()).not.toMatch(GEFAEHRLICH);
  });

  it('wandelt Formen in fertigen Zeichnungen in Pfade um', async () => {
    await render(
      <SvgZeichnung
        xml='<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="2"/><rect width="3" height="3"/><ellipse cx="2" cy="2" rx="1" ry="2"/><line x1="0" y1="0" x2="5" y2="5" stroke="#000"/></svg>'
        width={10}
        height={10}
      />,
    );
    expect(gezeichnet()).toContain('RNSVGPath');
    expect(gezeichnet()).not.toMatch(GEFAEHRLICH);
  });

  it.each([
    ['Zeit-Ring', <Timer key="t" dauerMs={10_000} laeuft={false} />],
    ['Chip von der Seite', <ChipSeite key="c" breite={80} hoehe={14} farbe="#000" versatz={1} />],
    ['Spiel-Chip', <SpielChip key="s" groesse={24} />],
    ['Markenzeichen', <HalbChip key="h" groesse={96} />],
    ['Figur', <Avatar key="a" wahl={FIGUR} groesse={48} stimmung="froh" />],
    ['Figur ohne Wahl', <Avatar key="a0" wahl={null} groesse={48} />],
    ['Chip-Ringe im Kopf', <Muster key="m" farbe="#fff" breite={360} hoehe={120} />],
    ['Muster Wissen', <SaeulenMuster key="w" saeule="wissen" farbe="#fff" hoehe={8} />],
    ['Muster Soziales', <SaeulenMuster key="so" saeule="soziales" farbe="#fff" hoehe={8} />],
  ])('%s kommt ohne Kreis und Rechteck der Bibliothek aus', async (_name, element) => {
    await render(element);
    expect(gezeichnet()).toContain('RNSVG');
    expect(gezeichnet()).not.toMatch(GEFAEHRLICH);
  });

  it('lässt in keiner Figur eine Form übrig', () => {
    for (const stimmung of ['normal', 'dran', 'froh', 'traurig'] as const) {
      for (const extra of [0, 1, 2, 3, 4, 5]) {
        const xml = avatarSvg({ ...FIGUR, extra, bart: extra % 3 }, '#123456', 'x', {
          stimmung,
          ring: '#000',
          silhouette: '#888',
        });
        expect(formenAlsPfade(xml)).not.toMatch(FORM_IM_TEXT);
      }
    }
    const leer = avatarSvg(null, '#123456', 'x', {
      stimmung: 'normal',
      ring: '#000',
      silhouette: '#888',
    });
    expect(formenAlsPfade(leer)).not.toMatch(FORM_IM_TEXT);
  });

  it('lässt in keiner Flagge eine Form übrig', () => {
    const ordner = path.join(process.cwd(), 'content/umrisseFlaggen');
    let flaggen = 0;
    for (const datei of fs.readdirSync(ordner)) {
      const eintraege = JSON.parse(fs.readFileSync(path.join(ordner, datei), 'utf8')) as {
        id: string;
        svg?: string;
      }[];
      for (const eintrag of eintraege) {
        if (!eintrag.svg) continue;
        flaggen += 1;
        expect({ id: eintrag.id, rest: FORM_IM_TEXT.test(formenAlsPfade(eintrag.svg)) }).toEqual({
          id: eintrag.id,
          rest: false,
        });
      }
    }
    expect(flaggen).toBeGreaterThan(100);
  });
});
