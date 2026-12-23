/**
 * Hänger-Jagd: ganze Lobby-Partien mit Bots, bei denen ständig Handys ausfallen und wiederkommen
 * (Funkloch, App geschlossen, Raum verlassen, auch beim Host). Geprüft wird nicht nur, dass die
 * Partie zu Ende geht, sondern dass kein einzelnes Handy stehen bleibt: Jedes verbundene Handy
 * muss nach kurzer Zeit den Stand des Hosts zeigen, seine eigene Sicht haben und nie einen
 * leeren Bildschirm (DECISIONS.md „Lobby: Ein Handy bleibt stehen“).
 */
import { type PartieAktion, type PartieZustand, rundenlogik } from '../engine/partie';
import { oeffentlicheSicht, privateSicht } from '../engine/sicht';
import { MAX_SCHRITTE, pruefeRegeln, waehleAktion } from '../engine/simulation';

import { Zufall } from '../engine/zufall';
import { HostSitzung } from './HostSitzung';
import type { LobbyVerbindung } from './LobbyVerbindung';

/** Ein simuliertes Handy, das man stören kann. */
export type JagdHandy = {
  ich: string;
  name: string;
  verbindung: LobbyVerbindung;
  /** Funkloch an oder aus. */
  trenne(weg: boolean): void;
  /** Mit dem Code wieder in den Raum (nach App-Neustart oder „Raum verlassen“). */
  /** Antwort: `drin`, oder der Grund der Ablehnung (z. B. `gesperrt`, `host-antwortet-nicht`). */
  kommeZurueck(): Promise<string>;
};

export type JagdWelt = {
  raumMit(anzahl: number): Promise<{ host: JagdHandy; gaeste: JagdHandy[]; code: string }>;
  /** Das neue Handy, oder der Grund der Ablehnung. */
  tritBei(code: string, name: string, zuschauen?: boolean): Promise<JagdHandy | string>;
  setze(): Promise<void>;
  vor(ms: number): Promise<void>;
};

export type Stoerung =
  | 'funkloch-kurz'
  | 'funkloch-lang'
  | 'app-zu'
  | 'verlassen'
  | 'host-funkloch-kurz'
  | 'host-funkloch-lang'
  | 'host-app-zu'
  | 'host-verlaesst';

export type JagdLauf = {
  endstand: boolean;
  schritte: number;
  fehler: string[];
  stoerungen: Record<Stoerung, number>;
  /** Welche Spiele in dieser Partie liefen. */
  spiele: string[];
};

export type JagdOptionen = {
  /** Wie oft pro Schritt etwas ausfällt (0 bis 1). */
  stoerRate?: number;
  /** Feste Spielerzahl; sonst 4 bis 8. */
  anzahl?: number;
  /** Ohne Entfernen, Nachzügler und Abbruch durch den Host: nur das Spiel selbst. */
  ruhig?: boolean;
  /** So viele Partien nacheinander im selben Raum („Nochmal“). Standard 1. */
  partien?: number;
};

/** So lange darf ein Handy hinterher sein, bevor es als stehen geblieben gilt. */
export const NACHSICHT_MS = 6_000;
const ZEIT_VOR_MS = 62_000;
const OHNE_HOST_HOECHSTENS_MS = 120_000;
const RUECKKEHR_VERSUCHE = 12;

type Platz = {
  handy: JagdHandy;
  /** Funkloch. */
  weg: boolean;
  /** App geschlossen oder Raum verlassen: Die Verbindung gibt es nicht mehr. */
  zu: boolean;
  /** Vom Host entfernt: kommt nie wieder. */
  raus: boolean;
  zuschauer: boolean;
};

function draht(wert: unknown): string {
  return JSON.stringify(wert);
}

function zustandVon(platz: Platz): PartieZustand | null {
  const sitzung = platz.handy.verbindung.aktuell;
  return sitzung instanceof HostSitzung ? sitzung.vollerZustand() : null;
}

export async function jageHaenger(
  seed: number,
  w: JagdWelt,
  optionen: JagdOptionen = {},
): Promise<JagdLauf> {
  const zufall = new Zufall(seed * 7919 + 1);
  const stoer = new Zufall(seed * 104_729 + 3);
  const rate = optionen.stoerRate ?? 0.03;
  const anzahl = optionen.anzahl ?? 4 + zufall.ganz(5);
  const { host, gaeste, code } = await w.raumMit(anzahl);
  const platz = (handy: JagdHandy, zuschauer = false): Platz => ({
    handy,
    weg: false,
    zu: false,
    raus: false,
    zuschauer,
  });
  const plaetze = new Map<string, Platz>([host, ...gaeste].map((h) => [h.ich, platz(h)]));
  if (zufall.zahl() < 0.5) {
    const z = await w.tritBei(code, 'Zuschauer', true);
    if (typeof z !== 'string') plaetze.set(z.ich, platz(z, true));
  }
  const stoerungen: JagdLauf['stoerungen'] = {
    'funkloch-kurz': 0,
    'funkloch-lang': 0,
    'app-zu': 0,
    verlassen: 0,
    'host-funkloch-kurz': 0,
    'host-funkloch-lang': 0,
    'host-app-zu': 0,
    'host-verlaesst': 0,
  };
  const fehler: string[] = [];
  const spiele: string[] = [];
  const verlauf: string[] = [];
  /** Wer wann wiederkommt, in simulierter Zeit seit Beginn. */
  let rueckkehr: { platz: Platz; wann: number; wie: 'funk' | 'code'; versuche?: number }[] = [];
  let zeit = 0;
  let schritte = 0;
  let nachzuegler = 0;

  const vor = async (ms: number) => {
    zeit += ms;
    await w.vor(ms);
  };
  const da = (p: Platz) => !p.weg && !p.zu && !p.raus;
  const merke = (was: string) => {
    verlauf.push(`${schritte}: ${was}`);
    if (verlauf.length > 8) verlauf.shift();
  };

  /** Das Handy, das gerade Host ist; null während eines Wechsels. */
  const hostPlatz = (): Platz | null => {
    const kandidaten = [...plaetze.values()].filter(
      (p) => da(p) && p.handy.verbindung.sicht().istHost && !p.handy.verbindung.sicht().ende,
    );
    return kandidaten.length === 1 ? kandidaten[0]! : null;
  };
  const warteAufHost = async (): Promise<Platz | null> => {
    for (let gewartet = 0; gewartet <= OHNE_HOST_HOECHSTENS_MS; gewartet += 1_000) {
      await holeZurueck();
      const p = hostPlatz();
      if (p) return p;
      await vor(1_000);
    }
    return null;
  };

  const holeZurueck = async () => {
    const faellig = rueckkehr.filter((r) => r.wann <= zeit);
    if (faellig.length === 0) return;
    rueckkehr = rueckkehr.filter((r) => r.wann > zeit);
    for (const r of faellig) {
      if (r.wie === 'funk') {
        r.platz.handy.trenne(false);
        r.platz.weg = false;
        merke(`${r.platz.handy.name} hat wieder Netz`);
      } else {
        const antwort = await r.platz.handy.kommeZurueck();
        const versuche = (r.versuche ?? 0) + 1;
        if (antwort === 'drin') {
          r.platz.zu = false;
          merke(`${r.platz.handy.name} ist mit dem Code zurück`);
        } else if (antwort === 'gesperrt') {
          r.platz.raus = true;
        } else if (versuche < RUECKKEHR_VERSUCHE) {
          // Gerade kein Host da (Wechsel): gleich noch einmal, wie ein Mensch es auch täte.
          merke(`${r.platz.handy.name} kommt nicht rein (${antwort})`);
          rueckkehr.push({ ...r, wann: zeit + 4_000, versuche });
        } else {
          r.platz.raus = true;
          fehler.push(
            `Schritt ${schritte}: ${r.platz.handy.name} kommt mit dem Code nicht zurück (${antwort}). Davor: ${verlauf.join(' | ')}`,
          );
        }
      }
      await w.setze();
    }
  };

  const stoere = async () => {
    const aktive = [...plaetze.values()].filter((p) => da(p) && !p.zuschauer);
    // Mindestens drei bleiben am Tisch, und nie sind mehr als zwei zugleich weg.
    if (aktive.length <= 3 || rueckkehr.length >= 2) return;
    const h = hostPlatz();
    if (!h) return;
    const wurf = stoer.zahl();
    const beimHost = wurf < 0.2;
    const ziel = beimHost ? h : stoer.waehle(aktive.filter((p) => p !== h));
    const art = stoer.ganz(4);
    const kurz = 1_000 + stoer.ganz(7_000);
    const lang = 12_000 + stoer.ganz(30_000);
    let wie: Stoerung;
    if (art === 0) {
      wie = beimHost ? 'host-funkloch-kurz' : 'funkloch-kurz';
      ziel.handy.trenne(true);
      ziel.weg = true;
      rueckkehr.push({ platz: ziel, wann: zeit + kurz, wie: 'funk' });
    } else if (art === 1) {
      wie = beimHost ? 'host-funkloch-lang' : 'funkloch-lang';
      ziel.handy.trenne(true);
      ziel.weg = true;
      rueckkehr.push({ platz: ziel, wann: zeit + lang, wie: 'funk' });
    } else if (art === 2) {
      wie = beimHost ? 'host-app-zu' : 'app-zu';
      ziel.handy.verbindung.schliesse();
      ziel.zu = true;
      rueckkehr.push({ platz: ziel, wann: zeit + (stoer.zahl() < 0.5 ? kurz : lang), wie: 'code' });
    } else {
      wie = beimHost ? 'host-verlaesst' : 'verlassen';
      ziel.zu = true;
      await ziel.handy.verbindung.verlasse();
      rueckkehr.push({ platz: ziel, wann: zeit + (stoer.zahl() < 0.5 ? kurz : lang), wie: 'code' });
    }
    stoerungen[wie] += 1;
    merke(`${wie} bei ${ziel.handy.name}`);
    await w.setze();
  };

  /** Was an den verbundenen Handys gerade nicht stimmt. */
  const maengel = (): string[] => {
    const h = hostPlatz();
    const z = h ? zustandVon(h) : null;
    if (!h || !z) return [];
    const liste: string[] = [...pruefeRegeln(z)];
    const soll = draht(oeffentlicheSicht(z));
    const wo = `${z.phase}${z.runde ? ` ${z.runde.id}/${rundenlogik(z.runde.id).schritt(z.runde.zustand).name}` : ''}`;
    for (const p of plaetze.values()) {
      if (!da(p)) continue;
      const sicht = p.handy.verbindung.sicht();
      if (sicht.ende) continue;
      const wer = p.handy.name;
      if (draht(sicht.partie) !== soll) {
        liste.push(`${wer} zeigt nicht den Stand des Hosts (${wo})`);
        continue;
      }
      const spielt = z.spieler.some((s) => s.id === p.handy.ich);
      const privat = spielt ? privateSicht(z, p.handy.ich) : null;
      if (draht(sicht.privat) !== draht(privat)) {
        liste.push(`${wer} hat nicht seine eigene Sicht (${wo})`);
        continue;
      }
      if (z.phase !== 'spiel' || !z.runde || z.pausiert) continue;
      const logik = rundenlogik(z.runde.id);
      const offen = logik.schritt(z.runde.zustand).offen;
      if (spielt && offen.includes(p.handy.ich) && !privat?.zug)
        liste.push(`${wer} ist dran, sein Handy weiß es aber nicht (${wo})`);
      if (!logik.lokal) continue;
      // Wie `LobbySpiel`: eigener Zug, sonst Warten, sonst die Anzeige für alle.
      const amZug = !!privat?.zug && privat.lokal !== null && privat.lokal !== undefined;
      const runde = sicht.partie?.runde as { ansicht?: { offen?: unknown[] }; anzeige?: unknown };
      const wartet = (runde?.ansicht?.offen ?? []).length > 0;
      const anzeige = runde?.anzeige !== undefined && runde?.anzeige !== null;
      if (!amZug && !wartet && !anzeige) liste.push(`${wer} sieht einen leeren Bildschirm (${wo})`);
    }
    return liste;
  };

  const pruefe = async (): Promise<boolean> => {
    if (maengel().length === 0) return true;
    // Wer gerade erst wiederkam, darf kurz hinterher sein.
    for (let gewartet = 0; gewartet < NACHSICHT_MS; gewartet += 1_000) {
      await vor(1_000);
      if (!(await warteAufHost())) break;
      if (maengel().length === 0) return true;
    }
    const liste = maengel();
    if (liste.length === 0 && hostPlatz()) return true;
    fehler.push(
      ...(liste.length > 0 ? liste : ['kein Host mehr']).map(
        (m) => `Schritt ${schritte}: ${m}. Davor: ${verlauf.join(' | ')}`,
      ),
    );
    return false;
  };

  const fuehreAus = async (h: Platz, aktion: PartieAktion) => {
    const vomHandy = async (id: string | undefined) => {
      const p = id ? plaetze.get(id) : h;
      // Wessen Handy gerade weg ist, der kann nichts eingeben: Die Zeit läuft weiter.
      if (!p || !da(p)) await vor(1_000);
      else p.handy.verbindung.sende(aktion);
    };
    switch (aktion.typ) {
      case 'spielerAussetzen':
      case 'spielerZurueck':
        // Das macht hier das Netz selbst (`stoere`).
        await vor(300);
        return;
      case 'spielerEntfernen': {
        const p = plaetze.get(aktion.spieler);
        if (optionen.ruhig || !p || p === h || !da(p)) return;
        const weg = await h.handy.verbindung.entferne(aktion.spieler);
        if (!weg.ok) return;
        p.raus = true;
        rueckkehr = rueckkehr.filter((r) => r.platz !== p);
        merke(`${p.handy.name} entfernt`);
        return;
      }
      case 'spielerHinzufuegen': {
        if (optionen.ruhig || plaetze.size >= 12) return;
        nachzuegler += 1;
        const neu = await w.tritBei(code, `Nachzügler ${nachzuegler}`);
        if (typeof neu === 'string') {
          // Voll ist in Ordnung; sonst hat der Host einen Beitritt nicht beantwortet.
          if (neu !== 'voll')
            fehler.push(
              `Schritt ${schritte}: Nachzügler kommt nicht in den Raum (${neu}). Davor: ${verlauf.join(' | ')}`,
            );
          return;
        }
        plaetze.set(neu.ich, platz(neu));
        merke(`${neu.name} kommt dazu`);
        return;
      }
      case 'beenden':
        if (!optionen.ruhig) h.handy.verbindung.sende(aktion);
        return;
      case 'joker':
      case 'jokerZiehen':
      case 'bereit':
        await vomHandy(aktion.spieler);
        return;
      case 'runde':
      case 'stechen': {
        const innen = aktion.aktion as { typ: string; spieler?: string };
        if (innen.typ === 'zeitAbgelaufen') {
          // Die Uhr läuft beim Host ab.
          await vor(ZEIT_VOR_MS);
          return;
        }
        await vomHandy(innen.spieler);
        return;
      }
      default:
        h.handy.verbindung.sende(aktion);
    }
  };

  /** Die App des Hosts wird geschlossen und gleich wieder geöffnet (zurück mit dem Code). */
  const hostStartetNeu = async (h: Platz): Promise<void> => {
    h.handy.verbindung.schliesse();
    const antwort = await h.handy.kommeZurueck();
    stoerungen['host-app-zu'] += 1;
    merke(`${h.handy.name} startet die App neu (${antwort})`);
    await w.setze();
  };

  /** Startet eine Partie vom Host aus; vorher sind alle wieder da. */
  const starte = async (): Promise<boolean> => {
    for (const r of rueckkehr) r.wann = zeit;
    await holeZurueck();
    await vor(NACHSICHT_MS);
    let h = await warteAufHost();
    if (h && stoer.zahl() < 0.4) {
      await hostStartetNeu(h);
      h = await warteAufHost();
    }
    if (!h) {
      fehler.push(`kein Host zum Starten. Davor: ${verlauf.join(' | ')}`);
      return false;
    }
    const start = await h.handy.verbindung.starte();
    if (!start.ok) {
      fehler.push(`Start: ${start.grund}. Davor: ${verlauf.join(' | ')}`);
      return false;
    }
    await w.setze();
    return true;
  };

  let ende = false;
  for (let partie = 0; partie < (optionen.partien ?? 1) && fehler.length === 0; partie += 1) {
    ende = false;
    if (!(await starte())) break;
    for (;;) {
      const h = await warteAufHost();
      if (!h) {
        fehler.push(`Schritt ${schritte}: kein Host mehr. Davor: ${verlauf.join(' | ')}`);
        break;
      }
      const z = zustandVon(h);
      if (!z) {
        // Der neue Host hat keinen gespeicherten Stand gefunden: Die Partie wäre verloren.
        fehler.push(
          `Schritt ${schritte}: Host ohne Partie (${h.handy.verbindung.sicht().raum.status}). Davor: ${verlauf.join(' | ')}`,
        );
        break;
      }
      if (z.phase === 'endstand') {
        ende = true;
        break;
      }
      if (schritte >= MAX_SCHRITTE) {
        fehler.push(`Hänger in Phase ${z.phase} (${z.runde?.id ?? '-'})`);
        break;
      }
      if (z.runde && spiele[spiele.length - 1] !== z.runde.id) spiele.push(z.runde.id);
      schritte += 1;
      if (stoer.zahl() < rate) await stoere();
      // Traf es den Host, sucht die nächste Runde den, der jetzt Host ist.
      if (!da(h)) continue;
      await fuehreAus(
        h,
        waehleAktion(z, zufall, () => `x${schritte}`),
      );
      await w.setze();
      // Zeit vergeht auch zwischen den Eingaben, sonst wäre nie jemand 10 Sekunden offline.
      if (stoer.zahl() < 0.3) await vor(300 + stoer.ganz(1_500));
      await holeZurueck();
      if (fehler.length > 0 || !(await pruefe())) break;
    }
    if (!ende) break;
    // Am Ende kommen alle zurück und müssen den Endstand sehen.
    for (const r of rueckkehr) r.wann = zeit;
    await holeZurueck();
    await vor(NACHSICHT_MS);
    for (const p of plaetze.values()) {
      if (!da(p)) continue;
      const sicht = p.handy.verbindung.sicht();
      if (sicht.ende) continue;
      if (sicht.partie?.phase !== 'endstand')
        fehler.push(
          `${p.handy.name} sieht den Endstand nicht (${sicht.partie?.phase ?? 'nichts'}). Davor: ${verlauf.join(' | ')}`,
        );
    }
  }

  for (const p of plaetze.values()) p.handy.verbindung.schliesse();
  return { endstand: ende, schritte, fehler, stoerungen, spiele };
}
