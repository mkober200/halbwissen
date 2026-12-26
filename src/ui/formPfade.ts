/**
 * Kreise, Ellipsen, Rechtecke und Linien als Pfad (DECISIONS.md „Zeichnungen: Formen nur noch als
 * Pfad“). Die Grafik-Bibliothek stürzt auf Android ab, wenn sie einen Kreis oder ein Rechteck
 * zeichnet, bevor dessen Maße bei ihr angekommen sind (Absturz im Test von 10h am 26.12.2026).
 * Ein Pfad hat diese Stelle nicht: Fehlt ihm etwas, zeichnet er nichts.
 *
 * Reines TypeScript, damit es sich ohne Handy prüfen lässt.
 */

/** Eine Zahl für den Pfad: höchstens drei Nachkommastellen, nie „NaN“ oder „Infinity“. */
function z(wert: number): string {
  if (!Number.isFinite(wert)) return '0';
  const gerundet = Math.round(wert * 1000) / 1000;
  return String(Object.is(gerundet, -0) ? 0 : gerundet);
}

/** Der Pfad für „nichts“: gültig, aber ohne Fläche und ohne Strich. */
export const LEERER_PFAD = 'M0 0';

/**
 * Ein Kreis als Pfad. Er beginnt wie der Kreis der Bibliothek rechts („3 Uhr“) und läuft im
 * Uhrzeigersinn, damit gestrichelte Ringe und der Zeit-Ring genauso aussehen wie vorher.
 */
export function kreisPfad(cx: number, cy: number, r: number): string {
  return ellipsePfad(cx, cy, r, r);
}

export function ellipsePfad(cx: number, cy: number, rx: number, ry: number): string {
  if (![cx, cy, rx, ry].every(Number.isFinite) || !(rx > 0) || !(ry > 0)) return LEERER_PFAD;
  const a = `A${z(rx)} ${z(ry)} 0 1 1`;
  return `M${z(cx + rx)} ${z(cy)}${a} ${z(cx - rx)} ${z(cy)}${a} ${z(cx + rx)} ${z(cy)}Z`;
}

/** Ein Rechteck als Pfad, auf Wunsch mit runden Ecken (nie größer als die halbe Seite). */
export function rechteckPfad(
  x: number,
  y: number,
  breite: number,
  hoehe: number,
  rx = 0,
  ry = rx,
): string {
  if (![x, y, breite, hoehe].every(Number.isFinite) || !(breite > 0) || !(hoehe > 0)) {
    return LEERER_PFAD;
  }
  const eckeX = Math.min(Number.isFinite(rx) && rx > 0 ? rx : 0, breite / 2);
  const eckeY = Math.min(Number.isFinite(ry) && ry > 0 ? ry : 0, hoehe / 2);
  const rechts = x + breite;
  const unten = y + hoehe;
  if (!(eckeX > 0) || !(eckeY > 0)) {
    return `M${z(x)} ${z(y)}H${z(rechts)}V${z(unten)}H${z(x)}Z`;
  }
  const a = `A${z(eckeX)} ${z(eckeY)} 0 0 1`;
  return (
    `M${z(x + eckeX)} ${z(y)}H${z(rechts - eckeX)}${a} ${z(rechts)} ${z(y + eckeY)}` +
    `V${z(unten - eckeY)}${a} ${z(rechts - eckeX)} ${z(unten)}` +
    `H${z(x + eckeX)}${a} ${z(x)} ${z(unten - eckeY)}` +
    `V${z(y + eckeY)}${a} ${z(x + eckeX)} ${z(y)}Z`
  );
}

export function linienPfad(x1: number, y1: number, x2: number, y2: number): string {
  if (![x1, y1, x2, y2].every(Number.isFinite)) return LEERER_PFAD;
  return `M${z(x1)} ${z(y1)}L${z(x2)} ${z(y2)}`;
}

/**
 * Der Bogen unter einer Farbfläche: oben gerade, in der Mitte um `tiefe` durchhängend. Ohne
 * gültige Maße (Layout noch nicht gemessen) der leere Pfad.
 */
export function bogenPfad(breite: number, tiefe: number): string {
  if (!Number.isFinite(breite) || !Number.isFinite(tiefe) || !(breite > 0)) return LEERER_PFAD;
  return `M0 0H${z(breite)}Q${z(breite / 2)} ${z(tiefe * 2)} 0 0Z`;
}

const FORM = /<(circle|ellipse|rect|line)\b([^<>]*?)(?:\/>|>\s*<\/\1\s*>)/g;
const ATTRIBUT = /([:\w-]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
/** Maße, die im Pfad aufgehen und darum nicht stehen bleiben. */
const MASSE: Record<string, readonly string[]> = {
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
  line: ['x1', 'y1', 'x2', 'y2'],
};

/** Liest eine Länge ohne Einheit (oder in px). Prozent und andere Einheiten: nicht umwandelbar. */
function zahl(text: string | undefined, ohne: number): number | null {
  if (text === undefined) return ohne;
  const treffer = /^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s*(?:px)?\s*$/.exec(text);
  return treffer ? Number(treffer[1]) : null;
}

/**
 * Wandelt in einer fertigen Zeichnung (Figuren, Flaggen) jeden Kreis, jede Ellipse, jedes
 * Rechteck und jede Linie in einen Pfad um. Farbe, Strich, Verschiebung und alle anderen Angaben
 * bleiben, wie sie sind. Eine Form mit Maßen in Prozent oder mit eigenem Inhalt bleibt unverändert,
 * weil sich ihr Pfad nicht ausrechnen lässt.
 */
export function formenAlsPfade(xml: string): string {
  return xml.replace(FORM, (ganz: string, name: string, angaben: string) => {
    const werte: Record<string, string> = {};
    for (const treffer of angaben.matchAll(ATTRIBUT)) {
      werte[treffer[1]] = treffer[3] ?? treffer[4] ?? '';
    }
    const m = (schluessel: string, ohne = 0) => zahl(werte[schluessel], ohne);
    let d: string | null = null;
    if (name === 'circle') {
      const [cx, cy, r] = [m('cx'), m('cy'), m('r')];
      if (cx !== null && cy !== null && r !== null) d = kreisPfad(cx, cy, r);
    } else if (name === 'ellipse') {
      const [cx, cy, rx, ry] = [m('cx'), m('cy'), m('rx'), m('ry')];
      if (cx !== null && cy !== null && rx !== null && ry !== null) {
        d = ellipsePfad(cx, cy, rx, ry);
      }
    } else if (name === 'rect') {
      const [x, y, breite, hoehe] = [m('x'), m('y'), m('width'), m('height')];
      // Ist nur eine der beiden Ecken angegeben, gilt sie für beide (wie in SVG).
      const rx = m(werte.rx !== undefined ? 'rx' : 'ry');
      const ry = m(werte.ry !== undefined ? 'ry' : 'rx');
      if (
        x !== null &&
        y !== null &&
        breite !== null &&
        hoehe !== null &&
        rx !== null &&
        ry !== null
      ) {
        d = rechteckPfad(x, y, breite, hoehe, rx, ry);
      }
    } else {
      const [x1, y1, x2, y2] = [m('x1'), m('y1'), m('x2'), m('y2')];
      if (x1 !== null && y1 !== null && x2 !== null && y2 !== null) d = linienPfad(x1, y1, x2, y2);
    }
    if (d === null) return ganz;
    const rest = angaben
      .replace(ATTRIBUT, (angabe: string, schluessel: string) =>
        MASSE[name].includes(schluessel) ? '' : angabe,
      )
      .replace(/\s+/g, ' ')
      .trim();
    return `<path d="${d}"${rest ? ` ${rest}` : ''}/>`;
  });
}
