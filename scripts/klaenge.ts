/**
 * Erzeugt die Klänge der App rein rechnerisch (keine fremden Aufnahmen, keine Lizenzfragen):
 * assets/klaenge/chip.wav   – ein Chip landet auf einem anderen („klack“)
 * assets/klaenge/stapel.wav – mehrere Chips fallen schnell hintereinander auf einen Stapel
 * assets/klaenge/trommel.wav – kurzer Trommelwirbel (1,5 s) mit Schlag am Ende
 * assets/klaenge/tick.wav   – leises Klicken für jeden Schritt am Einsatz-Regler
 * assets/klaenge/musik.wav   – sanfte Hintergrundmusik, nahtlos wiederholbar (gut 45 s)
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

function alsWav(proben: Float32Array, rate = RATE, spitzeZiel = 0.8, rand = true): Buffer {
  let spitze = 0;
  for (const p of proben) spitze = Math.max(spitze, Math.abs(p));
  const faktor = spitze > 0 ? spitzeZiel / spitze : 1;
  const daten = Buffer.alloc(proben.length * 2);
  proben.forEach((p, i) => {
    // Kurzes Ein- und Ausblenden gegen Knackser an den Rändern.
    const blende = rand ? Math.min(1, i / 32, (proben.length - i) / 256) : 1;
    daten.writeInt16LE(Math.round(Math.max(-1, Math.min(1, p * faktor * blende)) * 32767), i * 2);
  });
  const kopf = Buffer.alloc(44);
  kopf.write('RIFF', 0);
  kopf.writeUInt32LE(36 + daten.length, 4);
  kopf.write('WAVE', 8);
  kopf.write('fmt ', 12);
  kopf.writeUInt32LE(16, 16);
  kopf.writeUInt16LE(1, 20);
  kopf.writeUInt16LE(1, 22);
  kopf.writeUInt32LE(rate, 24);
  kopf.writeUInt32LE(rate * 2, 28);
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

// Tick: ein ganz kurzes, leises Klicken wie ein Rasten am Drehrad (Einsatz-Regler).
const tick = new Float32Array(Math.floor(0.03 * RATE));
for (let i = 0; i < tick.length; i += 1) {
  const t = i / RATE;
  tick[i] =
    0.6 * Math.sin(2 * Math.PI * 3200 * t) * Math.exp(-t / 0.0025) +
    0.4 * Math.sin(2 * Math.PI * 1400 * t) * Math.exp(-t / 0.004);
}
writeFileSync(join(ordner, 'tick.wav'), alsWav(tick, RATE, 0.35));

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

/*
 * Hintergrundmusik: ruhige Akkorde wie von einem E-Piano, ein weicher Bass und ab und zu ein
 * Glockenton, 76 Schläge pro Minute. Alles klingt in den Anfang hinein aus, darum ist die
 * Schleife nahtlos. Geringere Abtastrate, damit die Datei klein bleibt.
 */
const MUSIK_RATE = 22_050;
const SCHLAG_S = 60 / 76;
const TAKTE = 16;
const musik = new Float32Array(Math.round(TAKTE * 4 * SCHLAG_S * MUSIK_RATE));

/** Frequenz zu einer MIDI-Notennummer (60 = c'). */
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** Fügt einen Ton hinzu; was über das Ende hinausklingt, landet am Anfang (nahtlose Schleife). */
function ton(
  startS: number,
  note: number,
  laut: number,
  abklingS: number,
  obertoene: readonly number[],
  dauerS = abklingS * 4,
) {
  const f = hz(note);
  const start = Math.round(startS * MUSIK_RATE);
  const laenge = Math.round(dauerS * MUSIK_RATE);
  for (let i = 0; i < laenge; i += 1) {
    const t = i / MUSIK_RATE;
    const einschwingen = Math.min(1, t / 0.012);
    let wert = 0;
    obertoene.forEach((a, k) => {
      // Höhere Obertöne klingen schneller ab, das macht den Ton weich.
      wert += a * Math.sin(2 * Math.PI * f * (k + 1) * t) * Math.exp((-t * (k + 1)) / abklingS);
    });
    const ende = Math.min(1, (laenge - i) / (0.05 * MUSIK_RATE));
    musik[(start + i) % musik.length]! += wert * laut * einschwingen * ende;
  }
}

const EPIANO = [1, 0.32, 0.1, 0.04];
const BASS = [1, 0.25, 0.05];
const GLOCKE = [1, 0, 0.18, 0, 0.06];

// Akkorde (MIDI-Noten), je zwei Takte: Cmaj7, Am7, Dm7, G7sus4, Cmaj7, Fmaj7, Em7, Dm7 → G7.
const AKKORDE: readonly (readonly number[])[] = [
  [52, 55, 59, 60],
  [52, 55, 57, 60],
  [53, 57, 60, 62],
  [53, 55, 60, 62],
  [52, 55, 59, 60],
  [53, 57, 60, 64],
  [52, 55, 59, 62],
  [53, 57, 59, 62],
];
const BASSTOENE = [36, 33, 38, 31, 36, 41, 40, 38];
const rm = zufall(76);
const LEITER = [72, 74, 76, 79, 81, 84];

AKKORDE.forEach((akkord, a) => {
  for (let takt = 0; takt < 2; takt += 1) {
    const taktStart = (a * 2 + takt) * 4 * SCHLAG_S;
    // Akkord auf der Eins, leiser noch einmal auf „drei und“; leicht gebrochen wie gespielt.
    akkord.forEach((note, n) => {
      ton(taktStart + n * 0.018, note, 0.16, 1.6, EPIANO);
      ton(taktStart + 2.5 * SCHLAG_S + n * 0.012, note, 0.08, 0.9, EPIANO);
    });
    // Weicher Bass auf eins und drei, auf drei die Quinte.
    const grund = BASSTOENE[a]!;
    ton(taktStart, grund, 0.32, 0.9, BASS);
    ton(taktStart + 2 * SCHLAG_S, grund + 7, 0.22, 0.7, BASS);
    // Ab und zu ein Glockenton aus der Pentatonik, nie zu dicht.
    for (let schlag = 0; schlag < 4; schlag += 1) {
      if (rm() < 0.3) {
        const note = LEITER[Math.floor(rm() * LEITER.length)]!;
        ton(taktStart + (schlag + 0.5) * SCHLAG_S, note, 0.07, 0.7, GLOCKE);
      }
    }
  }
});

// Sanfter Tiefpass gegen jede Schärfe, zweimal im Kreis, damit auch die Naht gefiltert ist.
let tief = 0;
for (let runde = 0; runde < 2; runde += 1) {
  for (let i = 0; i < musik.length; i += 1) {
    tief += 0.35 * (musik[i]! - tief);
    if (runde === 1) musik[i] = tief;
  }
}
writeFileSync(join(ordner, 'musik.wav'), alsWav(musik, MUSIK_RATE, 0.5, false));

console.log(
  'Klänge erzeugt: chip.wav, tick.wav, stapel.wav, trommel.wav, musik.wav in assets/klaenge',
);
