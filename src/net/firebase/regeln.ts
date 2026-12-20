/**
 * Wertet die Sicherheitsregeln der Realtime Database aus (`firebase/database.rules.json`), so
 * wie Firebase es tut. Nur für Tests: Damit prüft der Baum im Arbeitsspeicher jeden Zugriff
 * gegen dieselben Regeln, die auch in Firebase gelten.
 *
 * Nachgebaut sind die Teile, die unsere Regeln benutzen:
 * - `.read` und `.write` gelten nach unten weiter: Erlaubt eine Regel auf dem Weg von der
 *   Wurzel zum Pfad den Zugriff, ist er erlaubt.
 * - `.validate` muss überall gelten, wo nach dem Schreiben etwas steht: auf dem Weg zum Pfad
 *   und in allem, was darunter neu geschrieben wird. Beim Löschen gilt es nicht.
 * - `data` ist der Stand vorher, `newData` der Stand danach, `root` die ganze Datenbank vorher.
 * - Ein Fehler in einer Regel (z. B. `auth.uid` ohne Anmeldung) zählt als „nein“.
 */
import type { Wert } from './baum';

type Knoten = Wert | null | undefined;
export type Regeln = { [schluessel: string]: Regeln | string | boolean };

function kind(wert: Knoten, name: string): Knoten {
  return wert !== null && typeof wert === 'object' ? wert[name] : undefined;
}

export function anPfad(wurzel: Knoten, teile: readonly string[]): Knoten {
  let wert = wurzel;
  for (const teil of teile) wert = kind(wert, teil);
  return wert;
}

/** Ein Blick auf eine Stelle der Datenbank, wie `data` und `newData` in den Regeln. */
class Blick {
  constructor(
    private readonly wurzel: Knoten,
    private readonly teile: readonly string[],
  ) {}

  private wert(): Knoten {
    return anPfad(this.wurzel, this.teile);
  }
  val(): Wert | null {
    return this.wert() ?? null;
  }
  exists(): boolean {
    return (this.wert() ?? null) !== null;
  }
  child(pfad: string): Blick {
    return new Blick(this.wurzel, [...this.teile, ...pfad.split('/').filter(Boolean)]);
  }
  parent(): Blick {
    return new Blick(this.wurzel, this.teile.slice(0, -1));
  }
  hasChild(name: string): boolean {
    return this.child(name).exists();
  }
  hasChildren(namen?: readonly string[]): boolean {
    const wert = this.wert();
    if (wert === null || typeof wert !== 'object') return false;
    return namen ? namen.every((n) => this.hasChild(n)) : Object.keys(wert).length > 0;
  }
  isString(): boolean {
    return typeof this.wert() === 'string';
  }
  isNumber(): boolean {
    return typeof this.wert() === 'number';
  }
  isBoolean(): boolean {
    return typeof this.wert() === 'boolean';
  }
}

const uebersetzt = new Map<string, (...werte: unknown[]) => unknown>();

function werteAus(
  regel: string | boolean,
  umgebung: Record<string, unknown>,
  variablen: Record<string, string>,
): boolean {
  if (typeof regel === 'boolean') return regel;
  const namen = [...Object.keys(umgebung), ...Object.keys(variablen)];
  const schluessel = `${namen.join(',')}|${regel}`;
  let funktion = uebersetzt.get(schluessel);
  if (!funktion) {
    // Die Regelsprache ist ein Ausschnitt von JavaScript; nur `matches` heißt dort anders.
    const ausdruck = regel.replace(/\.matches\(/g, '.match(');
    funktion = new Function(...namen, `"use strict"; return (${ausdruck});`) as (
      ...werte: unknown[]
    ) => unknown;
    uebersetzt.set(schluessel, funktion);
  }
  try {
    return Boolean(funktion(...Object.values(umgebung), ...Object.values(variablen)));
  } catch {
    return false;
  }
}

type Stufe = { regeln: Regeln; variablen: Record<string, string> };

/** Die Regel-Knoten auf dem Weg von der Wurzel bis zum Pfad; null, wo es keine Regeln gibt. */
function weg(regeln: Regeln, teile: readonly string[]): (Stufe | null)[] {
  const stufen: (Stufe | null)[] = [{ regeln, variablen: {} }];
  let aktuell: Stufe | null = stufen[0]!;
  for (const teil of teile) {
    aktuell = aktuell ? abwaerts(aktuell, teil) : null;
    stufen.push(aktuell);
  }
  return stufen;
}

function abwaerts(stufe: Stufe, teil: string): Stufe | null {
  const genau = stufe.regeln[teil];
  if (genau !== null && typeof genau === 'object') {
    return { regeln: genau, variablen: stufe.variablen };
  }
  const platzhalter = Object.keys(stufe.regeln).find((k) => k.startsWith('$'));
  if (!platzhalter) return null;
  return {
    regeln: stufe.regeln[platzhalter] as Regeln,
    variablen: { ...stufe.variablen, [platzhalter]: teil },
  };
}

export type Anfrage = {
  regeln: Regeln;
  uid: string | null;
  jetzt: number;
  /** Die ganze Datenbank vor dem Zugriff. */
  vorher: Knoten;
};

function umgebung(a: Anfrage, nachher: Knoten, teile: readonly string[]) {
  return {
    auth: a.uid === null ? null : { uid: a.uid },
    now: a.jetzt,
    root: new Blick(a.vorher, []),
    data: new Blick(a.vorher, teile),
    newData: new Blick(nachher, teile),
  };
}

export function darfLesen(a: Anfrage, teile: readonly string[]): boolean {
  return weg(a.regeln, teile).some((stufe, tiefe) => {
    const regel = stufe?.regeln['.read'];
    if (regel === undefined || typeof regel === 'object') return false;
    return werteAus(regel, umgebung(a, a.vorher, teile.slice(0, tiefe)), stufe!.variablen);
  });
}

/** Prüft `.validate` an dieser Stelle und in allem darunter, wo nachher etwas steht. */
function gueltig(a: Anfrage, nachher: Knoten, stufe: Stufe | null, teile: string[]): boolean {
  const wert = anPfad(nachher, teile);
  if ((wert ?? null) === null) return true;
  if (!stufe) return true;
  const regel = stufe.regeln['.validate'];
  if (regel !== undefined && typeof regel !== 'object') {
    if (!werteAus(regel, umgebung(a, nachher, teile), stufe.variablen)) return false;
  }
  if (wert === undefined || wert === null || typeof wert !== 'object') return true;
  return Object.keys(wert).every((name) =>
    gueltig(a, nachher, abwaerts(stufe, name), [...teile, name]),
  );
}

/**
 * Ob ein Schreibvorgang auf diesen Pfad erlaubt ist. `nachher` ist die ganze Datenbank nach
 * dem Schreiben (bei mehreren Pfaden auf einmal: nach allen zusammen).
 */
export function darfSchreiben(a: Anfrage, nachher: Knoten, teile: readonly string[]): boolean {
  const stufen = weg(a.regeln, teile);
  const erlaubt = stufen.some((stufe, tiefe) => {
    const regel = stufe?.regeln['.write'];
    if (regel === undefined || typeof regel === 'object') return false;
    return werteAus(regel, umgebung(a, nachher, teile.slice(0, tiefe)), stufe!.variablen);
  });
  if (!erlaubt) return false;
  // `.validate` auf dem Weg nach unten (ohne die Stelle selbst) …
  for (let tiefe = 0; tiefe < teile.length; tiefe += 1) {
    const stufe = stufen[tiefe];
    const stelle = teile.slice(0, tiefe);
    const regel = stufe?.regeln['.validate'];
    if (regel === undefined || typeof regel === 'object') continue;
    if ((anPfad(nachher, stelle) ?? null) === null) continue;
    if (!werteAus(regel, umgebung(a, nachher, stelle), stufe!.variablen)) return false;
  }
  // … und an der Stelle selbst mit allem darunter.
  return gueltig(a, nachher, stufen[teile.length] ?? null, [...teile]);
}
