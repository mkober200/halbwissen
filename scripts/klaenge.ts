/**
 * Erzeugt die Klänge der App rein rechnerisch (keine fremden Aufnahmen, keine Lizenzfragen):
 * assets/klaenge/chip.wav   – ein Chip landet auf einem anderen („klack“)
 * assets/klaenge/stapel.wav – mehrere Chips fallen schnell hintereinander auf einen Stapel
 * assets/klaenge/trommel.wav – kurzer Trommelwirbel (1,5 s) mit Schlag am Ende
 * Aufruf: npm run klaenge
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RATE = 44_100;

/** Fester Zufall, damit die Dateien bei jedem Lauf gleich sind. */
function zufall(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Ein Klack: kurze, schnell abklingende Obertöne wie bei Ton-Chips, dazu ein kleiner Anschlag. */
function klack(
  ziel: Float32Array,
  startS: number,
  lautstaerke: number,
  tonhoehe: number,
  seed: number,
) {
  const r = zufall(seed);
  const teile = [
    { f: 2650, a: 0.5, abkling: 0.028 },
    { f: 3900, a: 0.35, abkling: 0.022 },
    { f: 5350, a: 0.25, abkling: 0.016 },
    { f: 7100, a: 0.15, abkling: 0.011 },
  ];
  const start = Math.floor(startS * RATE);
  const laenge = Math.floor(0.09 * RATE);
  for (let i = 0; i < laenge && start + i < ziel.length; i += 1) {
    const t = i / RATE;
    let wert = 0;
    for (const { f, a, abkling } of teile) {
      wert += a * Math.sin(2 * Math.PI * f * tonhoehe * t) * Math.exp(-t / abkling);
    }
    // Anschlag: 3 ms Rauschen und ein dumpfer Ton für das Gewicht des Chips.
    wert += (r() * 2 - 1) * 0.6 * Math.exp(-t / 0.0015);
    wert += 0.35 * Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t / 0.012);
    ziel[start + i]! += wert * lautstaerke;
  }
}

function alsWav(proben: Float32Array): Buffer {
  let spitze = 0;
  for (const p of proben) spitze = Math.max(spitze, Math.abs(p));
  const faktor = spitze > 0 ? 0.8 / spitze : 1;
  const daten = Buffer.alloc(proben.length * 2);
  proben.forEach((p, i) => {
    // Kurzes Ein- und Ausblenden gegen Knackser an den Rändern.
    const rand = Math.min(1, i / 32, (proben.length - i) / 256);
    daten.writeInt16LE(Math.round(Math.max(-1, Math.min(1, p * faktor * rand)) * 32767), i * 2);
  });
  const kopf = Buffer.alloc(44);
  kopf.write('RIFF', 0);
  kopf.writeUInt32LE(36 + daten.length, 4);
  kopf.write('WAVE', 8);
  kopf.write('fmt ', 12);
  kopf.writeUInt32LE(16, 16);
  kopf.writeUInt16LE(1, 20);
  kopf.writeUInt16LE(1, 22);
  kopf.writeUInt32LE(RATE, 24);
  kopf.writeUInt32LE(RATE * 2, 28);
  kopf.writeUInt16LE(2, 32);
  kopf.writeUInt16LE(16, 34);
  kopf.write('data', 36);
  kopf.writeUInt32LE(daten.length, 40);
  return Buffer.concat([kopf, daten]);
}

const ordner = join(__dirname, '..', 'assets', 'klaenge');
mkdirSync(ordner, { recursive: true });

const chip = new Float32Array(Math.floor(0.12 * RATE));
klack(chip, 0, 1, 1, 7);
writeFileSync(join(ordner, 'chip.wav'), alsWav(chip));

// Stapel: 10 Chips im Takt des Podiums (55 ms), leicht unterschiedlich hoch und laut.
const stapel = new Float32Array(Math.floor(0.7 * RATE));
const r = zufall(11);
for (let i = 0; i < 10; i += 1) {
  klack(stapel, i * 0.055 + r() * 0.006, 0.7 + r() * 0.3, 0.94 + r() * 0.12, 100 + i);
}
writeFileSync(join(ordner, 'stapel.wav'), alsWav(stapel));

/** Ein Schlag auf die kleine Trommel: Rauschen mit Teppich plus kurzer Kesselton. */
function schlag(
  ziel: Float32Array,
  startS: number,
  lautstaerke: number,
  seed: number,
  lang = 0.06,
) {
  const r = zufall(seed);
  const start = Math.floor(startS * RATE);
  const laenge = Math.floor((lang + 0.04) * RATE);
  let tief = 0;
  for (let i = 0; i < laenge && start + i < ziel.length; i += 1) {
    const t = i / RATE;
    const rauschen = r() * 2 - 1;
    // Einfacher Hochpass, damit das Rauschen nach Snare-Teppich klingt und nicht nach Wind.
    tief += 0.12 * (rauschen - tief);
    const teppich = (rauschen - tief) * Math.exp(-t / lang);
    const kessel = 0.6 * Math.sin(2 * Math.PI * 185 * t) * Math.exp(-t / 0.03);
    ziel[start + i]! += (teppich * 0.9 + kessel) * lautstaerke;
  }
}

// Trommelwirbel: Schläge alle 38 ms, leise anschwellend, am Ende ein kräftiger Schlag.
const trommel = new Float32Array(Math.floor(1.75 * RATE));
const rt = zufall(23);
const WIRBEL_S = 1.35;
for (let i = 0; i * 0.038 < WIRBEL_S; i += 1) {
  const t = i * 0.038 + rt() * 0.004;
  const anschwellen = 0.25 + 0.55 * (t / WIRBEL_S);
  // Abwechselnd linke und rechte Hand, die eine etwas lauter.
  schlag(trommel, t, anschwellen * (i % 2 === 0 ? 1 : 0.8), 300 + i, 0.05);
}
schlag(trommel, WIRBEL_S + 0.03, 1.6, 999, 0.22);
writeFileSync(join(ordner, 'trommel.wav'), alsWav(trommel));

console.log('Klänge erzeugt: chip.wav, stapel.wav, trommel.wav in assets/klaenge');
