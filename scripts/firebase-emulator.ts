/**
 * Prüft die Firebase-Anbindung der Lobby von Ende zu Ende: das echte Firebase-SDK, die echten
 * Sicherheitsregeln (`firebase/database.rules.json`) und mehrere „Handys“ gegen den lokalen
 * Firebase-Emulator. Nichts davon berührt das echte Projekt.
 *
 * Start: `npm run test:firebase` (braucht Java; lädt beim ersten Mal den Emulator herunter).
 *
 * Mit `npm run test:firebase:echt` läuft dasselbe gegen das echte Projekt aus den drei
 * `EXPO_PUBLIC_FIREBASE_*`-Werten: So zeigt sich, ob die veröffentlichten Regeln zur Datei
 * passen. Dabei entstehen ein paar anonyme Test-Nutzer; die Test-Räume werden wieder gelöscht.
 */
import { deleteApp, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectDatabaseEmulator, getDatabase, goOffline, goOnline } from 'firebase/database';

import { oeffentlicheSicht, privateSicht } from '../src/engine/sicht';
import { Zufall } from '../src/engine/zufall';
import { kontaktPfade, sendeKontakt } from '../src/kontakt/kontakt';
import { HOST_WEG_NACH_MS } from '../src/lobby/raum';
import type { Baum } from '../src/net/firebase/baum';
import { BaumFehler, pfade, SERVER_ZEIT } from '../src/net/firebase/baum';
import { echterBaum } from '../src/net/firebase/echterBaum';
import { FirebaseDienst } from '../src/net/firebase/FirebaseDienst';
import { type JagdHandy, type JagdWelt, jageHaenger } from '../src/net/haengerjagd';
import { LobbyVerbindung } from '../src/net/LobbyVerbindung';
import { spieleUeberNetz } from '../src/net/netzsimulation';
import {
  TEST_EINSTELLUNGEN,
  testAnleger,
  vollerZustand,
  type WeltOptionen,
} from '../src/net/testwelt';
import { echteUhr, TestUhr, type Uhr } from '../src/net/uhr';

const PROJEKT = 'demo-halbwissen';
/** Gegen das echte Projekt statt gegen den Emulator. */
const ECHT = process.env.FIREBASE_ECHT === '1';
/** So lange braucht die Datenbank höchstens, bis alle Handys eine Änderung haben. */
const RUHE_MS = ECHT ? 500 : 120;
/** Seeds der Hänger-Jagd; mit `JAGD=11,12,13` andere oder mehr. */
const JAGD_SEEDS = (process.env.JAGD ?? '11').split(',').filter(Boolean).map(Number);
/** Nur die Hänger-Jagd, ohne die übrigen Teile. */
const NUR_JAGD = process.env.NUR_JAGD === '1';
let appNr = 0;
const apps: ReturnType<typeof initializeApp>[] = [];
let geprueft = 0;

function pruefe(bedingung: unknown, was: string): void {
  geprueft += 1;
  if (!bedingung) throw new Error(`Fehlgeschlagen: ${was}`);
}

function gleich(a: unknown, b: unknown, was: string): void {
  pruefe(
    JSON.stringify(a) === JSON.stringify(b),
    `${was}\n  ist:  ${JSON.stringify(a)}\n  soll: ${JSON.stringify(b)}`,
  );
}

async function verboten(aufruf: Promise<unknown>, was: string): Promise<void> {
  try {
    await aufruf;
  } catch (grund) {
    pruefe(grund instanceof BaumFehler && grund.art === 'verboten', `${was}: ${String(grund)}`);
    return;
  }
  pruefe(false, `${was}: wurde erlaubt`);
}

const schlafe = (ms: number) => new Promise((fertig) => setTimeout(fertig, ms));

/** Wartet, bis die Bedingung gilt; die Datenbank antwortet über das Netz, nicht sofort. */
async function bis(bedingung: () => boolean, was: string, hoechstensMs = 8_000): Promise<void> {
  const ende = Date.now() + hoechstensMs;
  while (!bedingung()) {
    if (Date.now() > ende) throw new Error(`Zeit abgelaufen: ${was}`);
    await schlafe(25);
  }
  geprueft += 1;
}

type Geraet = { baum: Baum; dienst: FirebaseDienst; db: ReturnType<typeof getDatabase> };

const EMULATOR_WERTE = {
  apiKey: 'emulator',
  projectId: PROJEKT,
  databaseURL: `http://127.0.0.1:9000?ns=${PROJEKT}-default-rtdb`,
};

/** Die Werte des echten Projekts kommen nur aus der Umgebung und werden nie ausgegeben. */
function echteWerte(): typeof EMULATOR_WERTE | null {
  if (!ECHT) return null;
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  const databaseURL = process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL;
  const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
  if (!apiKey || !databaseURL || !projectId)
    throw new Error('Für das echte Projekt fehlen EXPO_PUBLIC_FIREBASE_*-Werte in der Umgebung.');
  return { apiKey, databaseURL, projectId };
}

const geraete: Geraet[] = [];
const codes = new Set<string>();

/** Löscht die Test-Räume wieder. Das darf nur, wer gerade Host ist; darum versucht es jedes Handy. */
async function raeumeAuf(): Promise<void> {
  for (const code of codes) {
    for (const g of geraete) {
      const weg = await g.baum.schreibe({ [pfade(code).raum]: null }).then(
        () => true,
        () => false,
      );
      if (weg) break;
    }
    const pruefer = geraete[geraete.length - 1]!;
    goOnline(pruefer.db);
    pruefe(
      (await pruefer.baum.lies(pfade(code).meta)) === null,
      `Raum ${code} ist wieder gelöscht`,
    );
  }
  codes.clear();
}

/** Ein „Handy“: eine eigene Firebase-App mit eigener anonymer Anmeldung. */
function geraet(zufall: () => number, uhr: Uhr): Geraet {
  appNr += 1;
  const app = initializeApp(echteWerte() ?? EMULATOR_WERTE, `handy-${appNr}`);
  apps.push(app);
  const auth = getAuth(app);
  const db = getDatabase(app);
  if (!ECHT) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectDatabaseEmulator(db, '127.0.0.1', 9000);
  }
  const baum = echterBaum(auth, db);
  const dienst = new FirebaseDienst({ baum, uhr, zufall });
  // Hier steht `goOffline` für ein totes Netz. Baute die Spielleitung ihre Verbindung neu auf
  // (`neuVerbinden` nach einem Hänger), wäre sie in der Probe sofort wieder online.
  dienst.neuVerbinden = () => {};
  const g = { baum, db, dienst };
  geraete.push(g);
  return g;
}

function welt(seed: number, uhr: Uhr, optionen: WeltOptionen = {}) {
  const zufall = new Zufall(seed);
  const anlegen = testAnleger(zufall, optionen);
  const wuerfel = () => zufall.zahl();
  /** Wartet, bis die Datenbank zur Ruhe gekommen ist. */
  const setze = () => schlafe(RUHE_MS);
  const erstelle = async (name: string) => {
    const g = geraet(wuerfel, uhr);
    const zugang = await g.dienst.erstelleRaum({ name, avatar: null }, TEST_EINSTELLUNGEN);
    if (!zugang.ok) throw new Error(`Raum nicht erstellt: ${zugang.grund}`);
    codes.add(zugang.wert.raum.code);
    const verbindung = new LobbyVerbindung({ dienst: g.dienst, zugang: zugang.wert, uhr, anlegen });
    await setze();
    return { ...g, verbindung, ich: zugang.wert.ich };
  };
  const tritBei = async (code: string, name: string, zuschauen = false) => {
    const g = geraet(wuerfel, uhr);
    const zugang = await g.dienst.tritBei(code, { name, avatar: null }, zuschauen);
    if (!zugang.ok) throw new Error(`Beitritt abgelehnt: ${zugang.grund}`);
    const verbindung = new LobbyVerbindung({ dienst: g.dienst, zugang: zugang.wert, uhr, anlegen });
    await setze();
    return { ...g, verbindung, ich: zugang.wert.ich };
  };
  const raumMit = async (anzahl: number) => {
    const host = await erstelle('Host');
    const code = host.verbindung.sicht().raum.code;
    const gaeste: Awaited<ReturnType<typeof tritBei>>[] = [];
    for (let i = 1; i < anzahl; i += 1) gaeste.push(await tritBei(code, `Gast ${i}`));
    return { host, gaeste, code, alle: [host, ...gaeste] };
  };
  return { wuerfel, setze, erstelle, tritBei, raumMit };
}

async function raumUndRegeln(): Promise<void> {
  const w = welt(1, echteUhr, { erstesSpiel: 'schaetzWette', joker: false });
  const { host, gaeste, code } = await w.raumMit(4);
  const [a, b, c] = gaeste as [(typeof gaeste)[0], (typeof gaeste)[0], (typeof gaeste)[0]];
  const p = pfade(code);
  pruefe(/^[A-Z0-9]{4}$/.test(code), 'Code hat 4 Zeichen');
  await bis(
    () =>
      [host, a, b, c].every(
        (h) =>
          h.verbindung
            .sicht()
            .raum.mitglieder.map((m) => m.name)
            .join() === 'Host,Gast 1,Gast 2,Gast 3' &&
          h.verbindung.sicht().raum.mitglieder.every((m) => m.anwesend),
      ),
    'alle sehen dieselben vier Mitglieder, alle anwesend',
  );

  // Beitritt: falscher Code, doppelter Name, leerer Name.
  const profil = (name: string) => ({ name, avatar: null });
  const neu = () => geraet(w.wuerfel, echteUhr);
  const falsch = code === 'ZZZZ' ? 'YYYY' : 'ZZZZ';
  gleich(
    await neu().dienst.tritBei(falsch, profil('Neu'), false),
    { ok: false, grund: 'kein-raum' },
    'falscher Code',
  );
  gleich(
    await neu().dienst.tritBei(code, profil('gast 1'), false),
    { ok: false, grund: 'name-doppelt' },
    'doppelter Name',
  );
  gleich(
    await neu().dienst.tritBei(code, profil(' '), false),
    { ok: false, grund: 'name-leer' },
    'leerer Name',
  );

  // Wer die Vollversion hat, steht so im Raum (DECISIONS „Lobby: Eine Vollversion im Raum reicht“).
  const vera = neu();
  const veraZugang = await vera.dienst.tritBei(
    code,
    { name: 'Vera', avatar: null, vollversion: true },
    false,
  );
  pruefe(veraZugang.ok, 'Beitritt mit Vollversion');
  const veraWert = veraZugang.ok
    ? ((await host.baum.lies(p.mitglied(veraZugang.wert.ich))) as { vollversion?: unknown } | null)
    : null;
  pruefe(veraWert?.vollversion === true, 'im Raum steht, dass Vera die Vollversion hat');
  if (veraZugang.ok) await vera.dienst.verlasse(code);

  // Partie starten, eine Eingabe machen, Sichten vergleichen.
  pruefe((await host.verbindung.starte()).ok, 'Partie startet');
  host.verbindung.sende({ typ: 'losGehts' });
  await bis(() => b.verbindung.sicht().partie?.phase === 'spiel', 'alle sind im Spiel');
  a.verbindung.sende({
    typ: 'runde',
    aktion: { typ: 'wette', spieler: a.ich, auf: b.ich, einsatz: 100 },
  } as never);
  a.verbindung.sende({
    typ: 'runde',
    aktion: { typ: 'schaetzung', spieler: a.ich, wert: 7 },
  } as never);
  await bis(
    () =>
      (a.verbindung.sicht().privat?.runde as { eigeneSchaetzung?: number } | undefined)
        ?.eigeneSchaetzung === 7,
    'a sieht seine eigene Schätzung',
  );
  await w.setze();
  const z = vollerZustand(host)!;
  for (const h of [host, a, b, c]) {
    gleich(
      h.verbindung.sicht().partie,
      JSON.parse(JSON.stringify(oeffentlicheSicht(z))),
      `${h.ich}: öffentlicher Stand`,
    );
    gleich(
      h.verbindung.sicht().privat,
      JSON.parse(JSON.stringify(privateSicht(z, h.ich))),
      `${h.ich}: private Sicht`,
    );
  }

  // Regeln: Geheimes bleibt geheim, nur der Host schreibt den Stand.
  await verboten(b.baum.lies(p.privat(a.ich)), 'b liest die private Sicht von a');
  await verboten(b.baum.lies(p.anHost), 'b liest die Absichten');
  await verboten(b.baum.lies(p.snapshot), 'b liest den Snapshot');
  await verboten(b.baum.lies(p.raum), 'b liest den ganzen Raum');
  await verboten(b.baum.schreibe({ [p.oeffentlich('stand')]: '{}' }), 'b schreibt den Stand');
  await verboten(b.baum.schreibe({ [p.privat(b.ich)]: '{}' }), 'b schreibt seine private Sicht');
  await verboten(b.baum.schreibe({ [p.status]: 'beendet' }), 'b ändert den Status');
  await verboten(b.baum.schreibe({ [p.mitglied(a.ich)]: null }), 'b entfernt a');
  await verboten(
    b.baum.schreibe({ [p.hostId]: b.ich }),
    'b macht sich zum Host, obwohl der Host da ist',
  );
  await verboten(
    b.baum.schreibe({ [p.absicht('x1')]: { von: a.ich, n: JSON.stringify({ t: 'hallo' }) } }),
    'b gibt sich als a aus',
  );
  const fremd = neu();
  await fremd.baum.anmelden();
  pruefe(await fremd.baum.lies(p.meta), 'ein Fremder sieht, dass es den Raum gibt');
  await verboten(fremd.baum.lies(p.mitglieder), 'ein Fremder liest die Mitglieder');
  await verboten(fremd.baum.lies(`${p.raum}/oeffentlich`), 'ein Fremder liest den Stand');
  await verboten(fremd.baum.lies('raeume'), 'ein Fremder listet alle Räume');
  await verboten(fremd.baum.schreibe({ [p.raum]: null }), 'ein Fremder löscht den Raum');
  const oeffentlich = JSON.stringify(await b.baum.lies(`${p.raum}/oeffentlich`));
  pruefe(!oeffentlich.includes('schaetzungen'), 'im öffentlichen Stand stehen keine Schätzungen');

  // Unterbrechung: b ist kurz weg und bekommt beim Wiederkommen den aktuellen Stand.
  goOffline(b.db);
  await bis(
    () => host.verbindung.sicht().raum.mitglieder.find((m) => m.id === b.ich)?.anwesend === false,
    'der Host sieht, dass b nicht verbunden ist',
  );
  host.verbindung.sende({ typ: 'pause' } as never);
  await w.setze();
  goOnline(b.db);
  await bis(
    () => b.verbindung.sicht().partie?.pausiert === true && b.verbindung.sicht().verbunden,
    'b hat nach der Rückkehr den aktuellen Stand',
  );

  // Entfernen: a fliegt raus und kommt nicht wieder rein.
  gleich(await host.verbindung.entferne(a.ich), { ok: true, wert: null }, 'Host entfernt a');
  await bis(() => a.verbindung.sicht().ende === 'entfernt', 'a erfährt, dass er entfernt wurde');
  gleich(
    await a.dienst.tritBei(code, profil('Nochmal'), false),
    { ok: false, grund: 'gesperrt' },
    'a kann nicht wieder beitreten',
  );

  for (const h of [host, a, b, c]) h.verbindung.schliesse();
}

async function hostWechsel(): Promise<void> {
  const w = welt(2, echteUhr, { erstesSpiel: 'schaetzWette', joker: false });
  const { host, gaeste, code } = await w.raumMit(4);
  const [a, b, c] = gaeste as [(typeof gaeste)[0], (typeof gaeste)[0], (typeof gaeste)[0]];
  pruefe((await host.verbindung.starte()).ok, 'Partie startet');
  await bis(() => c.verbindung.sicht().partie?.phase === 'spielkarte', 'alle sehen die Spielkarte');

  // Der Host verschwindet ohne Abschied (Akku leer): Nach 15 Sekunden übernimmt der Nächste.
  gleich(
    await a.dienst.uebernimmHost(code),
    { ok: false, grund: 'host-da' },
    'solange der Host da ist, kann niemand übernehmen',
  );
  const start = Date.now();
  goOffline(host.db);
  await bis(() => a.verbindung.sicht().istHost, 'a wird Host', HOST_WEG_NACH_MS + 15_000);
  const dauer = Date.now() - start;
  pruefe(dauer >= HOST_WEG_NACH_MS - 5_500, `Übernahme nicht zu früh (${dauer} ms)`);
  await bis(
    () =>
      [b, c].every(
        (h) => h.verbindung.sicht().raum.hostId === a.ich && !h.verbindung.sicht().hostFehlt,
      ),
    'alle kennen den neuen Host',
  );
  a.verbindung.sende({ typ: 'losGehts' });
  await bis(
    () => c.verbindung.sicht().partie?.phase === 'spiel',
    'mit dem neuen Host geht es weiter',
  );

  // Der alte Host kommt zurück und ist nur noch Mitspieler.
  goOnline(host.db);
  await bis(
    () => !host.verbindung.sicht().istHost && host.verbindung.sicht().partie?.phase === 'spiel',
    'der alte Host spielt als Mitspieler weiter',
    15_000,
  );

  // Der neue Host verabschiedet sich: Der Nächste übernimmt sofort.
  await a.verbindung.verlasse();
  await bis(
    () => host.verbindung.sicht().istHost || b.verbindung.sicht().istHost,
    'nach dem Abschied übernimmt sofort jemand',
    6_000,
  );
  for (const h of [host, a, b, c]) h.verbindung.schliesse();
}

async function ganzePartie(seed: number): Promise<void> {
  const uhr = new TestUhr();
  const w = welt(seed, uhr);
  const vor = async (ms: number) => {
    const ziel = uhr.jetzt() + ms;
    await w.setze();
    for (;;) {
      const faellig = uhr.naechsteFaellig();
      if (faellig === null || faellig > ziel) break;
      uhr.vor(Math.max(0, faellig - uhr.jetzt()));
      await w.setze();
    }
    uhr.vor(ziel - uhr.jetzt());
    await w.setze();
  };
  const lauf = await spieleUeberNetz(seed, {
    raumMit: w.raumMit,
    tritBei: w.tritBei,
    setze: async () => {
      await w.setze();
    },
    vor,
  });
  gleich(lauf.fehler, [], `ganze Partie (Seed ${seed}) ohne Abweichung`);
  pruefe(
    lauf.endstand,
    `ganze Partie (Seed ${seed}) erreicht den Endstand nach ${lauf.schritte} Schritten`,
  );
}

/**
 * Hänger-Jagd (DECISIONS.md „Lobby: Hänger-Jagd“): ganze Partien, bei denen Handys vom Netz gehen,
 * die App schließen oder den Raum verlassen und wiederkommen, auch das des Hosts. Hier mit der
 * echten Bibliothek: Was ein Handy ohne Netz schreibt, schickt sie beim Wiederkommen nach.
 */
async function haengerJagd(seed: number): Promise<void> {
  const uhr = new TestUhr();
  const zufall = new Zufall(seed);
  const anlegen = testAnleger(zufall);
  const wuerfel = () => zufall.zahl();
  const setze = async () => {
    await schlafe(RUHE_MS);
  };
  const vor = async (ms: number) => {
    const ziel = uhr.jetzt() + ms;
    await setze();
    for (;;) {
      const faellig = uhr.naechsteFaellig();
      if (faellig === null || faellig > ziel) break;
      uhr.vor(Math.max(0, faellig - uhr.jetzt()));
      await setze();
    }
    uhr.vor(ziel - uhr.jetzt());
    await setze();
  };
  /** Tritt bei; antwortet kein Host, läuft die Frist des Beitritts mit der Testuhr ab. */
  const betritt = async (g: Geraet, code: string, name: string, zuschauen: boolean) => {
    const aufruf = g.dienst.tritBei(code, { name, avatar: null }, zuschauen);
    let fertig = false;
    void aufruf.finally(() => {
      fertig = true;
    });
    for (let runde = 0; runde < 200 && !fertig; runde += 1) {
      await schlafe(100);
      if (runde % 10 === 9) uhr.vor(1_000);
    }
    if (!fertig) return 'beitritt-wird-nicht-fertig';
    const zugang = await aufruf;
    if (!zugang.ok) return zugang.grund;
    const verbindung = new LobbyVerbindung({ dienst: g.dienst, zugang: zugang.wert, uhr, anlegen });
    await setze();
    return verbindung;
  };
  const alsJagd = (g: Geraet, verbindung: LobbyVerbindung, name: string, code: string) => {
    const handy: JagdHandy = {
      ich: verbindung.sicht().ich,
      name,
      verbindung,
      trenne: (weg) => (weg ? goOffline(g.db) : goOnline(g.db)),
      kommeZurueck: async () => {
        const neu = await betritt(g, code, name, false);
        if (typeof neu === 'string') return neu;
        handy.verbindung = neu;
        return 'drin';
      },
    };
    return handy;
  };
  const tritBei: JagdWelt['tritBei'] = async (code, name, zuschauen = false) => {
    const g = geraet(wuerfel, uhr);
    const verbindung = await betritt(g, code, name, zuschauen);
    return typeof verbindung === 'string' ? verbindung : alsJagd(g, verbindung, name, code);
  };
  const lauf = await jageHaenger(
    seed,
    {
      setze,
      vor,
      tritBei,
      raumMit: async (anzahl) => {
        const g = geraet(wuerfel, uhr);
        const zugang = await g.dienst.erstelleRaum(
          { name: 'Host', avatar: null },
          TEST_EINSTELLUNGEN,
        );
        if (!zugang.ok) throw new Error(`Raum nicht erstellt: ${zugang.grund}`);
        const code = zugang.wert.raum.code;
        codes.add(code);
        const verbindung = new LobbyVerbindung({
          dienst: g.dienst,
          zugang: zugang.wert,
          uhr,
          anlegen,
        });
        await setze();
        const gaeste: JagdHandy[] = [];
        for (let i = 1; i < anzahl; i += 1) {
          const gast = await tritBei(code, `Gast ${i}`);
          if (typeof gast === 'string') throw new Error(`Beitritt abgelehnt: ${gast}`);
          gaeste.push(gast);
        }
        return { host: alsJagd(g, verbindung, 'Host', code), gaeste, code };
      },
    },
    { partien: 2, stoerRate: 0.06 },
  );
  for (const g of geraete) goOnline(g.db);
  await setze();
  const stoerungen = Object.values(lauf.stoerungen).reduce((a, b) => a + b, 0);
  console.log(
    `    Seed ${seed}: ${lauf.schritte} Schritte, ${stoerungen} Störungen, Spiele: ${lauf.spiele.join(', ')}`,
  );
  gleich(lauf.fehler, [], `Hänger-Jagd (Seed ${seed}): kein Handy bleibt stehen`);
  pruefe(lauf.endstand, `Hänger-Jagd (Seed ${seed}) erreicht den Endstand`);
}

/**
 * Kontaktformular (DECISIONS.md „Kontaktformular in der App“): nur im Emulator, damit im echten
 * Projekt keine Test-Nachrichten liegen bleiben, die nur die Konsole löschen kann.
 */
async function kontaktformular(): Promise<void> {
  const a = geraet(Math.random, echteUhr);
  const b = geraet(Math.random, echteUhr);
  gleich(
    await sendeKontakt(a.baum, 'Test', 'a@b.de', 'web 0'),
    { ok: true, wert: null },
    'Nachricht geht durch',
  );
  gleich(
    await sendeKontakt(a.baum, 'Gleich nochmal', '', 'web 0'),
    { ok: false, grund: 'zu-schnell' },
    'zweite Nachricht innerhalb einer Minute wird abgelehnt',
  );
  const ich = await a.baum.anmelden();
  const p = kontaktPfade(ich);
  await verboten(a.baum.lies(`kontakt/${ich}`), 'Absender liest seine Nachrichten');
  await verboten(b.baum.lies('kontakt'), 'Fremder liest alle Nachrichten');
  await verboten(a.baum.schreibe({ [p.zuletzt]: null }), 'Absender löscht die Zeitsperre');
  await verboten(
    b.baum.schreibe({
      [p.zuletzt]: SERVER_ZEIT,
      [p.nachricht('x')]: { text: 'Hi', zeit: SERVER_ZEIT, app: 'web' },
    }),
    'Fremder schreibt unter fremder Kennung',
  );
  const ichB = await b.baum.anmelden();
  const pb = kontaktPfade(ichB);
  await verboten(
    b.baum.schreibe({ [pb.nachricht('x')]: { text: 'Hi', zeit: SERVER_ZEIT, app: 'web' } }),
    'Nachricht ohne Zeitsperre',
  );
  await verboten(
    b.baum.schreibe({
      [pb.zuletzt]: SERVER_ZEIT,
      [pb.nachricht('x')]: { text: 'Hi', zeit: SERVER_ZEIT, app: 'web', name: 'Mia' },
    }),
    'Nachricht mit fremdem Feld',
  );
}

async function main(): Promise<void> {
  const teile: [string, () => Promise<void>][] = [
    ['Raum, Beitritt, Partie und Regeln', raumUndRegeln],
    ['Host-Wechsel', hostWechsel],
    ['Ganze Partie mit Bots', () => ganzePartie(4)],
    ...JAGD_SEEDS.map(
      (seed) =>
        [`Hänger-Jagd mit Ausfällen (Seed ${seed})`, () => haengerJagd(seed)] as [
          string,
          () => Promise<void>,
        ],
    ),
    ...(ECHT ? [] : ([['Kontaktformular', kontaktformular]] as [string, () => Promise<void>][])),
  ];
  for (const [name, teil] of teile) {
    if (NUR_JAGD && !name.startsWith('Hänger-Jagd')) continue;
    const start = Date.now();
    try {
      await teil();
    } catch (grund) {
      // Auch nach einem Fehler bleibt kein Test-Raum liegen.
      for (const g of geraete) goOnline(g.db);
      await raeumeAuf().catch(() => {});
      throw grund;
    }
    await raeumeAuf();
    console.log(`ok  ${name} (${((Date.now() - start) / 1000).toFixed(1)} s)`);
  }
  console.log(
    `\nFirebase-Anbindung (${ECHT ? 'echtes Projekt' : 'Emulator'}): ${geprueft} Prüfungen bestanden.`,
  );
}

main()
  .catch((grund: unknown) => {
    console.error(grund);
    process.exitCode = 1;
  })
  .finally(async () => {
    await Promise.all(apps.map((app) => deleteApp(app).catch(() => {})));
    process.exit();
  });
