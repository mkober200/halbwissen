/**
 * Erklärvideos (DECISIONS.md „Erklärvideos zu den Spielen“): vertont die Sprechtexte aus
 * `data/erklaerungen/skripte.json` mit ElevenLabs und schreibt `src/erklaerung/dateien.ts`.
 *
 *   npm run erklaerungen                 nur prüfen und `dateien.ts` neu schreiben, kostet nichts
 *   npm run erklaerungen -- --vertonen   fehlende oder geänderte Texte vertonen (kostet Zeichen)
 *   npm run erklaerungen -- --vertonen schaetzWette   nur dieses Spiel
 *
 * Ein Text wird nur neu vertont, wenn er sich geändert hat (Prüfsumme in `zeiten.json`). So
 * kostet ein zweiter Lauf keine Zeichen. Der Schlüssel kommt aus der Umgebung
 * (`ELEVENLABS_API_KEY`); in Claude-Projekten setzt ihn der Netzwerk-Proxy ein.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  type Erklaerzeiten,
  erklaerSkripte,
  erklaerZeiten,
  sprechtext,
  szenenStarts,
} from '../src/erklaerung/skript';
import { erklaerPruefsumme } from './erklaerPruefsumme';

const WURZEL = join(__dirname, '..');
const SKRIPTE = join(WURZEL, 'data/erklaerungen/skripte.json');
const ZEITEN = join(WURZEL, 'data/erklaerungen/zeiten.json');
const ASSETS = join(WURZEL, 'assets/erklaerungen');
const DATEIEN = join(WURZEL, 'src/erklaerung/dateien.ts');

const args = process.argv.slice(2);
const vertonen = args.includes('--vertonen');
const nur = args.filter((a) => !a.startsWith('--'));

const skripte = erklaerSkripte.parse(JSON.parse(readFileSync(SKRIPTE, 'utf8')));
const zeiten: Erklaerzeiten = existsSync(ZEITEN)
  ? erklaerZeiten.parse(JSON.parse(readFileSync(ZEITEN, 'utf8')))
  : {};

function pruefsumme(text: string): string {
  return erklaerPruefsumme(skripte, text);
}

type Antwort = {
  audio_base64: string;
  alignment: { characters: string[]; character_start_times_seconds: number[] };
};

async function vertone(text: string): Promise<Antwort> {
  const url =
    `https://api.elevenlabs.io/v1/text-to-speech/${skripte.stimme.id}/with-timestamps` +
    '?output_format=mp3_44100_128';
  const antwort = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': process.env.ELEVENLABS_API_KEY ?? 'proxy-injected',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text,
      model_id: skripte.modell,
      language_code: 'de',
      voice_settings: skripte.einstellungen,
    }),
  });
  if (!antwort.ok) {
    throw new Error(
      `ElevenLabs antwortet ${antwort.status}: ${(await antwort.text()).slice(0, 300)}`,
    );
  }
  return (await antwort.json()) as Antwort;
}

/**
 * Sprache braucht keine 128 kbit/s: Mit ffmpeg auf 48 kbit/s mono, so bleibt die App klein
 * (etwa 200 KB pro Spiel statt 550 KB). Ohne ffmpeg bleibt die Datei, wie sie kam.
 */
function verkleinere(datei: string): void {
  const tmp = `${datei}.klein.mp3`;
  const lauf = spawnSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-i',
    datei,
    '-ac',
    '1',
    '-b:a',
    '48k',
    tmp,
  ]);
  if (lauf.status === 0) renameSync(tmp, datei);
  else console.warn('  (ffmpeg fehlt oder scheitert, Ton bleibt in voller Größe)');
}

async function main() {
  let fehler = 0;
  let zeichen = 0;
  const ids = Object.keys(skripte.spiele).sort();
  for (const id of ids) {
    const spiel = skripte.spiele[id]!;
    for (const szene of spiel.szenen) {
      if (!existsSync(join(ASSETS, id, szene.bild))) {
        console.error(`✗ ${id}: Bild ${szene.bild} fehlt in assets/erklaerungen/${id}/`);
        fehler++;
      }
    }
    const text = sprechtext(spiel.szenen);
    const summe = pruefsumme(text);
    const ton = join(ASSETS, id, 'ton.mp3');
    const aktuell = zeiten[id]?.pruefsumme === summe && existsSync(ton);
    if (aktuell) continue;
    if (!vertonen || (nur.length > 0 && !nur.includes(id))) {
      console.log(`• ${id}: noch nicht vertont (${text.length} Zeichen)`);
      continue;
    }
    console.log(`→ ${id}: vertone ${text.length} Zeichen …`);
    const antwort = await vertone(text);
    mkdirSync(join(ASSETS, id), { recursive: true });
    writeFileSync(ton, Buffer.from(antwort.audio_base64, 'base64'));
    verkleinere(ton);
    const starts = antwort.alignment.character_start_times_seconds;
    const ende = antwort.alignment.character_start_times_seconds.at(-1) ?? 0;
    zeiten[id] = {
      pruefsumme: summe,
      ab: szenenStarts(spiel.szenen).map((i) => Math.round((starts[i] ?? 0) * 100) / 100),
      dauer: Math.round((ende + 0.6) * 100) / 100,
    };
    zeichen += text.length;
  }

  writeFileSync(ZEITEN, JSON.stringify(zeiten, null, 2) + '\n');

  const fertig = ids.filter((id) => zeiten[id] && existsSync(join(ASSETS, id, 'ton.mp3')));
  const zeilen = fertig.map((id) => {
    const bilder = skripte.spiele[id]!.szenen.map(
      (s) => `require('../../assets/erklaerungen/${id}/${s.bild}')`,
    );
    return (
      `  ${id}: {\n    ton: require('../../assets/erklaerungen/${id}/ton.mp3'),\n` +
      `    bilder: [\n${bilder.map((b) => `      ${b},`).join('\n')}\n    ],\n  },`
    );
  });
  writeFileSync(
    DATEIEN,
    [
      '/**',
      ' * Von `npm run erklaerungen` geschrieben, nicht von Hand ändern. Ton und Bilder je Spiel;',
      ' * die Texte stehen in `data/erklaerungen/skripte.json`, die Zeiten in `zeiten.json`.',
      ' */',
      'export const ERKLAER_DATEIEN: Record<string, { ton: number; bilder: number[] }> = {',
      ...zeilen,
      '};',
      '',
    ].join('\n'),
  );
  spawnSync('npx', ['prettier', '--write', ZEITEN, DATEIEN], { stdio: 'ignore' });
  console.log(
    `${fertig.length} von ${ids.length} Spielen vertont.` +
      (zeichen ? ` Diesmal ${zeichen} Zeichen verbraucht.` : ''),
  );
  if (fehler) process.exit(1);
}

void main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
