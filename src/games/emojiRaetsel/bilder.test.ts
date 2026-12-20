import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { zerlege } from './bilder';

const ORDNER = join(__dirname, '..', '..', '..', 'content', 'emojiRaetsel');
const zerleger = new Intl.Segmenter('de', { granularity: 'grapheme' });

describe('Emoji-Bilder (SPEC 17.5)', () => {
  it('hat für jedes Emoji in den Inhalten ein Bild und zerlegt wie Unicode', () => {
    for (const datei of readdirSync(ORDNER).filter((d) => d.endsWith('.json'))) {
      const eintraege = JSON.parse(readFileSync(join(ORDNER, datei), 'utf8')) as {
        id: string;
        emojis: string;
      }[];
      for (const e of eintraege) {
        const erwartet = [...zerleger.segment(e.emojis)].map((s) => s.segment);
        expect([e.id, zerlege(e.emojis)]).toEqual([e.id, erwartet]);
      }
    }
  });
});
