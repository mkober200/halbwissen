/**
 * Packt eine nahtlose Musikschleife platzsparend als AAC (.m4a), ohne Lücke an der Naht.
 *
 * AAC beginnt immer mit 1.024 Samples Anlauf und füllt das Ende mit Stille auf. Eine
 * Schnittliste („edit list“) in der Datei sagt dem Abspieler (iOS: AVPlayer, Android:
 * ExoPlayer), welchen Teil er wirklich spielen soll; beide schneiden Anlauf und Stille dann
 * sauber weg. Damit auch der Anfang so klingt, als käme er direkt nach dem Ende, steht vor
 * der Schleife noch einmal ihr letztes Stück (VORLAUF). Der Kodierer hat dann schon Klang
 * gehört, und die Schnittliste beginnt erst danach.
 *
 * Braucht ffmpeg. Einzeln aufrufen: `npx tsx scripts/schleifePacken.ts <ein.wav> <aus.m4a>`
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Anlauf des AAC-Kodierers in Samples (fest bei AAC-LC). */
const AAC_ANLAUF = 1024;
/** So viele Samples vom Ende der Schleife stehen zum Einschwingen noch einmal davor. */
const VORLAUF = 1024;
/** Bei 22.050 Hz mono klingt das wie die WAV-Datei (gemessen: Abstand rund 49 dB). */
const BITRATE = '96k';

type Wav = { rate: number; daten: Buffer; kopf: Buffer };

/** Liest eine einfache 16-Bit-PCM-WAV-Datei (wie `alsWav` sie schreibt). */
function leseWav(pfad: string): Wav {
  const b = readFileSync(pfad);
  let o = 12;
  let rate = 0;
  while (o < b.length) {
    const id = b.toString('latin1', o, o + 4);
    const groesse = b.readUInt32LE(o + 4);
    if (id === 'fmt ') {
      if (b.readUInt16LE(o + 8) !== 1 || b.readUInt16LE(o + 22) !== 16) {
        throw new Error('Nur 16-Bit-PCM-WAV wird unterstützt');
      }
      rate = b.readUInt32LE(o + 12);
    }
    if (id === 'data')
      return { rate, kopf: b.subarray(0, o + 8), daten: b.subarray(o + 8, o + 8 + groesse) };
    o += 8 + groesse + (groesse % 2);
  }
  throw new Error('WAV ohne Daten');
}

/** Sucht ein Kästchen (Box) im MP4 und gibt seine Startstelle zurück. */
function findeBox(b: Buffer, pfad: string[], von = 0, bis = b.length): number {
  let o = von;
  while (o + 8 <= bis) {
    const groesse = b.readUInt32BE(o);
    const typ = b.toString('latin1', o + 4, o + 8);
    if (typ === pfad[0]) {
      return pfad.length === 1 ? o : findeBox(b, pfad.slice(1), o + 8, o + groesse);
    }
    if (groesse < 8) break;
    o += groesse;
  }
  throw new Error(`Box ${pfad.join('/')} fehlt`);
}

export function packeSchleife(wavPfad: string, zielPfad: string): void {
  const wav = leseWav(wavPfad);
  const samples = wav.daten.length / 2;
  const vorlauf = wav.daten.subarray(wav.daten.length - VORLAUF * 2);
  const daten = Buffer.concat([vorlauf, wav.daten]);
  const kopf = Buffer.from(wav.kopf);
  kopf.writeUInt32LE(kopf.length - 8 + daten.length, 4);
  kopf.writeUInt32LE(daten.length, kopf.length - 4);
  const zwischen = join(tmpdir(), `schleife-${process.pid}.wav`);
  writeFileSync(zwischen, Buffer.concat([kopf, daten]));
  const lauf = spawnSync(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-i',
      zwischen,
      '-c:a',
      'aac',
      '-b:a',
      BITRATE,
      // Gleiche Zeitbasis wie die Samples, damit die Schnittliste aufs Sample genau ist.
      '-movie_timescale',
      String(wav.rate),
      zielPfad,
    ],
    { stdio: 'inherit' },
  );
  rmSync(zwischen, { force: true });
  if (lauf.status !== 0) throw new Error('ffmpeg fehlt oder scheitert');

  // Schnittliste so setzen, dass genau die Schleife spielt: nach Anlauf und Vorlauf, N Samples.
  const mp4 = readFileSync(zielPfad);
  const elst = findeBox(mp4, ['moov', 'trak', 'edts', 'elst']);
  if (mp4[elst + 8] !== 0 || mp4.readUInt32BE(elst + 12) !== 1) {
    throw new Error('Unerwartete Schnittliste');
  }
  mp4.writeUInt32BE(samples, elst + 16);
  mp4.writeInt32BE(AAC_ANLAUF + VORLAUF, elst + 20);
  // Gesamtlänge im Film-Kopf auf die Schleife setzen (Zeitbasis = Samplerate).
  const mvhd = findeBox(mp4, ['moov', 'mvhd']);
  if (mp4[mvhd + 8] !== 0 || mp4.readUInt32BE(mvhd + 20) !== wav.rate) {
    throw new Error('Unerwarteter Film-Kopf');
  }
  mp4.writeUInt32BE(samples, mvhd + 24);
  const tkhd = findeBox(mp4, ['moov', 'trak', 'tkhd']);
  if (mp4[tkhd + 8] === 0) mp4.writeUInt32BE(samples, tkhd + 28);
  writeFileSync(zielPfad, mp4);
}

if (require.main === module) {
  const [ein, aus] = process.argv.slice(2);
  if (!ein || !aus) throw new Error('Aufruf: tsx scripts/schleifePacken.ts <ein.wav> <aus.m4a>');
  packeSchleife(ein, aus);
  console.log(`Gepackt: ${aus}`);
}
