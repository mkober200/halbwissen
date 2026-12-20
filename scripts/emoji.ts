/**
 * Bündelt die Twemoji-Bilder fürs Emoji-Rätsel (SPEC 6.17, 17.5): nur die Emojis, die in
 * `content/emojiRaetsel` vorkommen, als SVG-Text in `src/games/emojiRaetsel/twemoji.ts`.
 * So sehen iPhone und Android dasselbe. Aufruf: `npm run emoji`.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const INHALT = join(__dirname, '..', 'content', 'emojiRaetsel');
const QUELLE = join(__dirname, '..', 'node_modules', '@twemoji', 'svg');
const ZIEL = join(__dirname, '..', 'src', 'games', 'emojiRaetsel', 'twemoji.ts');

/** Dateiname bei Twemoji: Codepunkte in hex, FE0F fällt weg, außer in ZWJ-Folgen. */
function dateiname(emoji: string): string {
  let punkte = [...emoji].map((z) => z.codePointAt(0)!);
  if (!punkte.includes(0x200d)) punkte = punkte.filter((p) => p !== 0xfe0f);
  return `${punkte.map((p) => p.toString(16)).join('-')}.svg`;
}

const zerleger = new Intl.Segmenter('de', { granularity: 'grapheme' });
const emojis = new Set<string>();
for (const datei of readdirSync(INHALT).filter((d) => d.endsWith('.json'))) {
  const eintraege = JSON.parse(readFileSync(join(INHALT, datei), 'utf8')) as { emojis: string }[];
  for (const e of eintraege) {
    for (const { segment } of zerleger.segment(e.emojis)) emojis.add(segment);
  }
}

const bilder: Record<string, string> = {};
for (const emoji of [...emojis].sort()) {
  const svg = readFileSync(join(QUELLE, dateiname(emoji)), 'utf8').trim();
  bilder[emoji] = svg.replace(/\s+/g, ' ');
}

writeFileSync(
  ZIEL,
  `// Erzeugt mit \`npm run emoji\` aus \`@twemoji/svg\` 15.0.0. Nicht von Hand ändern.\n` +
    `// Twemoji-Grafiken: Copyright Twitter, Inc and other contributors, CC-BY 4.0 (data/LICENSES.md).\n` +
    `export const TWEMOJI: Readonly<Record<string, string>> = ${JSON.stringify(bilder, null, 2)};\n`,
);
console.log(`${Object.keys(bilder).length} Emojis gebündelt.`);
