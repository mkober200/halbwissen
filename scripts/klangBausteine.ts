/**
 * Bausteine für selbst errechnete Klänge (`npm run klaenge`): Chip-Klack, Trommeln, Holz,
 * Marimba, gefiltertes Rauschen und die WAV-Ausgabe. Keine fremden Aufnahmen.
 */
export const RATE = 44_100;

/** Fester Zufall, damit die Dateien bei jedem Lauf gleich sind. */
export function zufall(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Ein Klack: kurze, schnell abklingende Obertöne wie bei Ton-Chips, dazu ein kleiner Anschlag. */
export function klack(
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

/** `spitzeZiel` null: Proben unverändert übernehmen (schon auf ihre Lautheit gebracht). */
export function alsWav(
  proben: Float32Array,
  rate = RATE,
  spitzeZiel: number | null = 0.8,
  rand = true,
): Buffer {
  let spitze = 0;
  for (const p of proben) spitze = Math.max(spitze, Math.abs(p));
  const faktor = spitzeZiel !== null && spitze > 0 ? spitzeZiel / spitze : 1;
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

/**
 * Ein Schlag auf die kleine Trommel: Fell (fallender Ton um 230 Hz) plus Teppich aus gefiltertem
 * Rauschen, oben weich begrenzt (nichts Zischendes).
 */
export function snare(
  ziel: Float32Array,
  startS: number,
  lautstaerke: number,
  seed: number,
  teppichS: number,
) {
  const r = zufall(seed);
  const start = Math.floor(startS * RATE);
  const laenge = Math.floor((teppichS * 5 + 0.02) * RATE);
  let hoch = 0;
  let tief = 0;
  for (let i = 0; i < laenge && start + i < ziel.length; i += 1) {
    const t = i / RATE;
    const x = r() * 2 - 1;
    hoch += 0.16 * (x - hoch);
    tief += 0.6 * (x - hoch - tief);
    const teppich = tief * Math.exp(-t / teppichS);
    const f = 228 + 40 * Math.exp(-t / 0.008);
    const fell =
      0.6 * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.03) +
      0.25 * Math.sin(2 * Math.PI * 360 * t) * Math.exp(-t / 0.015);
    ziel[start + i]! += (teppich + fell) * lautstaerke * Math.min(1, i / 20);
  }
}

/** Basstrommel: tiefer, schnell fallender Ton. */
export function basstrommel(
  ziel: Float32Array,
  startS: number,
  lautstaerke: number,
  abklingS: number,
) {
  const start = Math.floor(startS * RATE);
  let phase = 0;
  for (let i = 0; i < RATE && start + i < ziel.length; i += 1) {
    const t = i / RATE;
    phase += (2 * Math.PI * (52 + 60 * Math.exp(-t / 0.035))) / RATE;
    ziel[start + i]! += Math.sin(phase) * Math.exp(-t / abklingS) * lautstaerke;
  }
}

/** Becken aus bandbegrenztem Rauschen (ohne hohe Sinustöne, DECISIONS.md). */
export function beckenSchlag(
  ziel: Float32Array,
  startS: number,
  lautstaerke: number,
  abklingS: number,
) {
  const r = zufall(4242);
  const start = Math.floor(startS * RATE);
  let a = 0;
  let b = 0;
  let c = 0;
  let d = 0;
  for (let i = 0; start + i < ziel.length && i < abklingS * 6 * RATE; i += 1) {
    const t = i / RATE;
    const x = r() * 2 - 1;
    a += 0.8 * (x - a);
    b += 0.35 * (a - b);
    c += 0.07 * (b - c);
    d += 0.5 * (b - c - d);
    const huelle =
      Math.min(1, t / 0.003) * (0.6 * Math.exp(-t / 0.08) + 0.4 * Math.exp(-t / abklingS));
    ziel[start + i]! += d * huelle * lautstaerke;
  }
}

/** Frequenz zu einer MIDI-Notennummer (60 = c'). */
export const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** Marimba-Stab: Grundton plus kurze Obertöne (Verhältnisse eines Holzstabs). */
export function marimba(z: Float32Array, t0: number, note: number, laut: number, abkl = 0.35) {
  const f = hz(note);
  const s = Math.floor(t0 * RATE);
  const teile = [
    [1, 1, abkl],
    [3.93, 0.25, abkl / 6],
    [9.2, 0.06, abkl / 15],
  ] as const;
  for (let i = 0; i < abkl * 5 * RATE && s + i < z.length; i += 1) {
    const t = i / RATE;
    let w = 0;
    for (const [r, a, d] of teile) w += a * Math.sin(2 * Math.PI * f * r * t) * Math.exp(-t / d);
    z[s + i]! += w * laut * Math.min(1, t / 0.002);
  }
}

/** Holzblock: tiefer, sehr kurzer Klopfer mit Frequenz `f`. */
export function holz(z: Float32Array, t0: number, f: number, laut: number, seed = 1, abkl = 0.025) {
  const r = zufall(seed);
  const s = Math.floor(t0 * RATE);
  for (let i = 0; i < abkl * 5 * RATE && s + i < z.length; i += 1) {
    const t = i / RATE;
    const w =
      Math.sin(2 * Math.PI * f * t) * Math.exp(-t / abkl) +
      0.4 * Math.sin(2 * Math.PI * f * 2.7 * t) * Math.exp(-t / (abkl * 0.4)) +
      (r() * 2 - 1) * 0.12 * Math.exp(-t / 0.001);
    z[s + i]! += w * laut;
  }
}

/**
 * Gefiltertes Rauschen (Wischen, Umblättern, Schieben): `huelle` und `filter` bekommen den
 * Anteil 0–1 der Dauer; `filter` ist die Stärke des Tiefpasses (klein = dumpf).
 */
export function rauschen(
  z: Float32Array,
  t0: number,
  dauer: number,
  huelle: (x: number) => number,
  filter: (x: number) => number,
  laut: number,
  seed = 5,
) {
  const r = zufall(seed);
  const s = Math.floor(t0 * RATE);
  let a = 0;
  let b = 0;
  for (let i = 0; i < dauer * RATE && s + i < z.length; i += 1) {
    const x = i / (dauer * RATE);
    const k = filter(x);
    a += k * (r() * 2 - 1 - a);
    b += k * (a - b);
    z[s + i]! += (a - b * 0.6) * huelle(x) * laut;
  }
}

/** Dumpfer Schlag: tiefer Ton, der von oben auf `f0` fällt. */
export function dumpf(z: Float32Array, t0: number, f0: number, laut: number, abkl: number) {
  const s = Math.floor(t0 * RATE);
  let ph = 0;
  for (let i = 0; i < abkl * 6 * RATE && s + i < z.length; i += 1) {
    const t = i / RATE;
    ph += (2 * Math.PI * (f0 + f0 * 0.8 * Math.exp(-t / 0.03))) / RATE;
    z[s + i]! += Math.sin(ph) * Math.exp(-t / abkl) * laut * Math.min(1, t / 0.002);
  }
}

/** Bringt Proben auf einen festen Effektivwert (dBFS) und begrenzt sanft. */
export function aufLautheit(p: Float32Array, dbfs: number, von = 0, bis = p.length) {
  let summe = 0;
  for (let i = von; i < bis; i += 1) summe += p[i]! ** 2;
  const faktor = 10 ** (dbfs / 20) / Math.sqrt(summe / Math.max(1, bis - von));
  for (let i = 0; i < p.length; i += 1) p[i] = Math.tanh(p[i]! * faktor);
}

/**
 * Harter Holzschlag (Auktionshammer): mehrere Holz-Eigentöne mit kurzem Abklingen, knackiger
 * Aufprall und ein dumpfer Tischton. `tief` < 1 macht Hammer und Block schwerer.
 */
export function holzSchlag(p: Float32Array, t0: number, laut: number, seed: number, tief = 1) {
  const r = zufall(seed);
  const s = Math.floor(t0 * RATE);
  const moden = [
    [310 * tief, 1, 0.05],
    [520 * tief, 0.8, 0.035],
    [870, 0.55, 0.022],
    [1350, 0.35, 0.012],
    [2100, 0.18, 0.006],
  ] as const;
  let a = 0;
  for (let i = 0; i < 0.3 * RATE && s + i < p.length; i += 1) {
    const t = i / RATE;
    let w = 0;
    for (const [f, amp, d] of moden) {
      w += amp * Math.sin(2 * Math.PI * f * t + seed) * Math.exp(-t / d);
    }
    a += 0.45 * (r() * 2 - 1 - a);
    w += a * 1.6 * Math.exp(-t / 0.0018);
    p[s + i]! += w * laut * Math.min(1, t / 0.0004);
  }
  dumpf(p, t0, 110 * tief, 0.9 * laut, 0.07);
}
