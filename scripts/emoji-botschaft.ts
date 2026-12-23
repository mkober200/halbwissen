/**
 * Bündelt die Twemoji-Bilder für die Emoji-Botschaft (DECISIONS.md „Emoji-Botschaft: Ablauf und
 * Sonderfälle“): genau die Emojis der Auswahl in `data/emojiBotschaft/auswahl.json`, als SVG-Text
 * in `src/games/emojiBotschaft/twemoji.ts`. So sehen iPhone und Android dasselbe (SPEC 17.5).
 * Aufruf: `npm run emoji:botschaft`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const AUSWAHL = join(__dirname, '..', 'data', 'emojiBotschaft', 'auswahl.json');
const QUELLE = join(__dirname, '..', 'node_modules', '@twemoji', 'svg');
const ZIEL = join(__dirname, '..', 'src', 'games', 'emojiBotschaft', 'twemoji.ts');

/** Dateiname bei Twemoji: Codepunkte in hex, FE0F fällt weg, außer in ZWJ-Folgen. */
function dateiname(emoji: string): string {
  let punkte = [...emoji].map((z) => z.codePointAt(0)!);
  if (!punkte.includes(0x200d)) punkte = punkte.filter((p) => p !== 0xfe0f);
  return `${punkte.map((p) => p.toString(16)).join('-')}.svg`;
}

const { gruppen } = JSON.parse(readFileSync(AUSWAHL, 'utf8')) as {
  gruppen: { id: string; emojis: string[] }[];
};
const bilder: Record<string, string> = {};
for (const emoji of gruppen.flatMap((g) => g.emojis)) {
  const svg = readFileSync(join(QUELLE, dateiname(emoji)), 'utf8').trim();
  bilder[emoji] = svg.replace(/\s+/g, ' ');
}

writeFileSync(
  ZIEL,
  `// Erzeugt mit \`npm run emoji:botschaft\` aus \`@twemoji/svg\` 15.0.0. Nicht von Hand ändern.\n` +
    `// Twemoji-Grafiken: Copyright Twitter, Inc and other contributors, CC-BY 4.0 (data/LICENSES.md).\n` +
    `export const TWEMOJI: Readonly<Record<string, string>> = ${JSON.stringify(bilder, null, 2)};\n`,
);
console.log(`${Object.keys(bilder).length} Emojis gebündelt.`);
