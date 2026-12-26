/**
 * Die Lobby über Firebase (DECISIONS.md „Lobby: Firebase statt Supabase“): Realtime Database,
 * anonyme Anmeldung, Sicherheitsregeln (`firebase/database.rules.json`), kein Server-Code.
 *
 * Was sonst ein Server prüfen würde, steht in den Regeln (wer Host ist, wer lesen darf, wann
 * ein anderer Host werden darf) oder macht das Host-Handy: Es nimmt Beitritte an, mit denselben
 * Regeln wie überall (`tritBei` in `lobby/raum.ts`).
 */
import { type Ergebnis, erfolg, fehler } from '../../engine/typen';
import { neuerCode } from '../../lobby/code';
import {
  entferne,
  mitglied,
  neuerRaum,
  type Mitglied,
  type Profil,
  pruefeName,
  type Raum,
  type RaumEinstellungen,
  tritBei,
  verlasse,
  wechsleHost,
} from '../../lobby/raum';
import type { LobbyDienst, RaumAenderung, RaumZugang, Snapshot } from '../dienst';
import type { Leitung } from '../leitung';
import { echteUhr, type Uhr } from '../uhr';
import { type Baum, BaumFehler, pfade, type Schreibwert, SERVER_ZEIT } from './baum';
import { FirebaseLeitung } from './FirebaseLeitung';
import { leseRaumWert, mitgliedAlsWert, objekt, zahl } from './raumWert';

/** So lange wartet ein Handy darauf, dass der Host den Beitritt annimmt. */
export const BEITRITT_WARTEN_MS = 10_000;
/** So oft wird ein neuer Code probiert, wenn der gewürfelte schon vergeben ist. */
const CODE_VERSUCHE = 8;

function grundAus(fehlerWert: unknown, beiVerboten: string): string {
  return fehlerWert instanceof BaumFehler && fehlerWert.art === 'verboten'
    ? beiVerboten
    : 'offline';
}

export type FirebaseOptionen = {
  baum: Baum;
  uhr?: Uhr;
  zufall?: () => number;
};

export class FirebaseDienst implements LobbyDienst {
  private readonly baum: Baum;
  private readonly uhr: Uhr;
  private readonly zufall: () => number;
  private ich: string | null = null;

  constructor(o: FirebaseOptionen) {
    this.baum = o.baum;
    this.uhr = o.uhr ?? echteUhr;
    this.zufall = o.zufall ?? Math.random;
  }

  async anmelden(): Promise<Ergebnis<string>> {
    try {
      this.ich = await this.baum.anmelden();
      return erfolg(this.ich);
    } catch {
      return fehler('offline');
    }
  }

  private async kennung(): Promise<string> {
    this.ich ??= await this.baum.anmelden();
    return this.ich;
  }

  /** Der Raum, wie er in der Datenbank steht. Mitglieder und Sperren sehen nur Mitglieder. */
  private async lade(code: string): Promise<Ergebnis<Raum>> {
    const p = pfade(code);
    try {
      const meta = await this.baum.lies(p.meta);
      if (!meta) return fehler('kein-raum');
      const [mitglieder, gesperrt] = await Promise.all([
        this.baum.lies(p.mitglieder),
        this.baum.lies(p.gesperrt),
      ]);
      const raum = leseRaumWert(code, meta, mitglieder, gesperrt);
      return raum ? erfolg(raum) : fehler('kein-raum');
    } catch (grund) {
      // Wer kein Mitglied ist, darf die Mitglieder nicht lesen: Für ihn gibt es den Raum nicht.
      return fehler(grundAus(grund, 'kein-raum'));
    }
  }

  async erstelleRaum(
    profil: Profil,
    einstellungen: RaumEinstellungen,
  ): Promise<Ergebnis<RaumZugang>> {
    let ich: string;
    try {
      ich = await this.kennung();
    } catch {
      return fehler('offline');
    }
    for (let versuch = 0; versuch < CODE_VERSUCHE; versuch += 1) {
      const raum = neuerRaum(
        neuerCode(this.zufall),
        { ...profil, id: ich },
        einstellungen,
        this.baum.jetzt(),
      );
      if (!raum.ok) return raum;
      const host = raum.wert.mitglieder[0]!;
      try {
        // Ein Schreibvorgang für den ganzen Raum: Gibt es den Code schon, lehnen die Regeln ab.
        await this.baum.schreibe({
          [pfade(raum.wert.code).raum]: {
            meta: {
              hostId: ich,
              status: 'warteraum',
              einstellungen: { ...einstellungen },
              herzschlag: SERVER_ZEIT,
              erstellt: SERVER_ZEIT,
            },
            mitglieder: { [ich]: mitgliedAlsWert(host) },
          },
        });
        return erfolg({ raum: raum.wert, ich, rolle: 'spieler' });
      } catch (grund) {
        if (!(grund instanceof BaumFehler) || grund.art !== 'verboten') return fehler('offline');
      }
    }
    return fehler('offline');
  }

  async tritBei(code: string, profil: Profil, zuschauen: boolean): Promise<Ergebnis<RaumZugang>> {
    const p = pfade(code);
    let ich: string;
    try {
      ich = await this.kennung();
      if (!(await this.baum.lies(p.meta))) return fehler('kein-raum');
      // Wer schon drin ist (App neu gestartet), kommt auf seinen Platz zurück.
      const schonDa = objekt(await this.baum.lies(p.mitglied(ich)));
      if (schonDa) {
        const zugang = await this.zugang(code, ich);
        return zugang.ok ? erfolg({ ...zugang.wert, schonDrin: true as const }) : zugang;
      }
    } catch (grund) {
      return fehler(grundAus(grund, 'kein-raum'));
    }
    const grund = pruefeName(profil.name);
    if (grund) return fehler(grund);

    const anfrage = (mitVollversion: boolean) =>
      this.baum.schreibe({
        [p.antwort(ich)]: null,
        [p.anfrage(ich)]: {
          name: profil.name.trim(),
          avatar: JSON.stringify(profil.avatar ?? null),
          ...(mitVollversion ? { vollversion: true } : {}),
          zuschauen,
          zeit: SERVER_ZEIT,
        },
      });
    try {
      try {
        await anfrage(profil.vollversion === true);
      } catch (ersterFehler) {
        // Ältere Regeln kennen das Feld „vollversion“ noch nicht: dann ohne es beitreten.
        if (!profil.vollversion) throw ersterFehler;
        await anfrage(false);
      }
    } catch (fehlerWert) {
      // Die Regeln lassen Gesperrte gar nicht erst anfragen.
      return fehler(grundAus(fehlerWert, 'gesperrt'));
    }

    const antwort = await this.warteAufHost(code, ich);
    if (antwort !== 'drin') {
      void this.baum.schreibe({ [p.anfrage(ich)]: null, [p.antwort(ich)]: null }).catch(() => {});
      return fehler(antwort);
    }
    return this.zugang(code, ich);
  }

  /** Wartet, bis der Host den Beitritt angenommen oder abgelehnt hat. */
  private warteAufHost(code: string, ich: string): Promise<string> {
    const p = pfade(code);
    return new Promise((fertig) => {
      const aus: (() => void)[] = [];
      const ende = (ergebnis: string) => {
        for (const a of aus.splice(0)) a();
        fertig(ergebnis);
      };
      aus.push(this.uhr.nach(BEITRITT_WARTEN_MS, () => ende('host-antwortet-nicht')));
      aus.push(
        this.baum.beobachte(
          p.mitglied(ich),
          (wert) => {
            if (wert) ende('drin');
          },
          () => ende('offline'),
        ),
      );
      aus.push(
        this.baum.beobachte(
          p.antwort(ich),
          (wert) => {
            if (typeof wert === 'string') ende(wert);
          },
          () => ende('offline'),
        ),
      );
    });
  }

  private async zugang(code: string, ich: string): Promise<Ergebnis<RaumZugang>> {
    const raum = await this.lade(code);
    if (!raum.ok) return raum;
    const selbst = mitglied(raum.wert, ich);
    if (!selbst) return fehler('kein-raum');
    return erfolg({ raum: raum.wert, ich, rolle: selbst.rolle });
  }

  async ladeRaum(code: string): Promise<Ergebnis<Raum>> {
    const raum = await this.lade(code);
    if (!raum.ok) return raum;
    // Nur Mitglieder sehen ihren Raum (SPEC 18.5).
    if (!this.ich || !mitglied(raum.wert, this.ich)) return fehler('kein-raum');
    return raum;
  }

  async verlasse(code: string): Promise<Ergebnis<null>> {
    const p = pfade(code);
    const raum = await this.lade(code);
    if (!raum.ok) return raum;
    const ich = this.ich ?? '';
    const danach = verlasse(raum.wert, ich);
    if (!danach.ok) return danach;
    try {
      if (danach.wert === null && raum.wert.hostId === ich) {
        // Der letzte Spieler geht: Den Raum gibt es nicht mehr.
        await this.baum.schreibe({ [p.raum]: null });
      } else {
        // Abmeldung und „Tschüss“ an den Host in einem Schritt: Sieht der Host die Nachricht,
        // ist die Abmeldung schon geschrieben.
        await this.baum.schreibe({
          [p.mitglied(ich)]: null,
          [p.da(ich)]: null,
          ...(raum.wert.hostId !== ich
            ? {
                [p.absicht(this.baum.neuerSchluessel())]: {
                  von: ich,
                  n: JSON.stringify({ t: 'tschuess' }),
                },
              }
            : {}),
        });
      }
      return erfolg(null);
    } catch (grund) {
      return fehler(grundAus(grund, 'kein-raum'));
    }
  }

  async entferne(code: string, id: string): Promise<Ergebnis<null>> {
    const p = pfade(code);
    const raum = await this.lade(code);
    if (!raum.ok) return raum;
    const danach = entferne(raum.wert, this.ich ?? '', id);
    if (!danach.ok) return danach;
    try {
      await this.baum.schreibe({
        [p.mitglied(id)]: null,
        [p.sperre(id)]: true,
        [p.privat(id)]: null,
        [p.da(id)]: null,
        [p.anfrage(id)]: null,
      });
      return erfolg(null);
    } catch (grund) {
      return fehler(grundAus(grund, 'nur-host'));
    }
  }

  async speichereRaum(code: string, aenderung: RaumAenderung): Promise<Ergebnis<null>> {
    const p = pfade(code);
    const schreiben: Record<string, Schreibwert> = {};
    if (aenderung.einstellungen) schreiben[p.einstellungen] = { ...aenderung.einstellungen };
    if (aenderung.status) schreiben[p.status] = aenderung.status;
    for (const [id, rolle] of Object.entries(aenderung.rollen ?? {}))
      schreiben[`${p.mitglied(id)}/rolle`] = rolle;
    if (Object.keys(schreiben).length === 0) return erfolg(null);
    return this.alsHost(code, () => this.baum.schreibe(schreiben));
  }

  /** Was nur der Host darf: Lehnen die Regeln ab, ist ein anderer Host oder der Raum ist weg. */
  private async alsHost(code: string, aufgabe: () => Promise<void>): Promise<Ergebnis<null>> {
    try {
      await aufgabe();
      return erfolg(null);
    } catch (grund) {
      if (!(grund instanceof BaumFehler) || grund.art !== 'verboten') return fehler('offline');
      try {
        return fehler((await this.baum.lies(pfade(code).meta)) ? 'nur-host' : 'kein-raum');
      } catch {
        return fehler('nur-host');
      }
    }
  }

  neuVerbinden(): void {
    this.baum.neuVerbinden?.();
  }

  herzschlag(code: string): Promise<Ergebnis<null>> {
    return this.alsHost(code, () => this.baum.schreibe({ [pfade(code).herzschlag]: SERVER_ZEIT }));
  }

  async uebernimmHost(code: string): Promise<Ergebnis<Raum>> {
    const p = pfade(code);
    const raum = await this.ladeRaum(code);
    if (!raum.ok) return raum;
    const ich = this.ich ?? '';
    if (raum.wert.hostId === ich) {
      await this.herzschlag(code);
      return raum;
    }
    const neu = wechsleHost(raum.wert, ich);
    if (!neu.ok) return neu;
    try {
      // Die Regeln lassen das nur zu, wenn der Host gegangen ist oder sein Herzschlag älter
      // als 15 Sekunden ist (SPEC 18.4).
      await this.baum.schreibe({ [p.hostId]: ich, [p.herzschlag]: SERVER_ZEIT });
      return neu;
    } catch (grund) {
      return fehler(grundAus(grund, 'host-da'));
    }
  }

  speichereSnapshot(code: string, snapshot: Snapshot): Promise<Ergebnis<null>> {
    return this.alsHost(code, () =>
      this.baum.schreibe({
        [pfade(code).snapshot]: {
          version: snapshot.version,
          zustand: JSON.stringify(snapshot.zustand),
        },
      }),
    );
  }

  async ladeSnapshot(code: string): Promise<Ergebnis<Snapshot | null>> {
    try {
      const roh = objekt(await this.baum.lies(pfade(code).snapshot));
      if (!roh || typeof roh.zustand !== 'string') return erfolg(null);
      return erfolg({
        version: zahl(roh.version),
        zustand: JSON.parse(roh.zustand) as Snapshot['zustand'],
      });
    } catch (grund) {
      return fehler(grundAus(grund, 'nur-host'));
    }
  }

  verbinde(code: string, alsHost: boolean): Leitung {
    return new FirebaseLeitung({
      baum: this.baum,
      code,
      ich: this.ich ?? '',
      alsHost,
      beiAnfrage: (id, wunsch) => this.nimmAn(code, id, wunsch),
    });
  }

  /**
   * Host: nimmt einen Beitritt an oder lehnt ihn ab (SPEC 3.3): Sperre, doppelter Name,
   * höchstens 12 Spieler, danach Zuschauer.
   */
  private async nimmAn(
    code: string,
    id: string,
    wunsch: { name: string; avatar: Profil['avatar']; zuschauen: boolean; vollversion: boolean },
  ): Promise<void> {
    const p = pfade(code);
    const raum = await this.lade(code);
    if (!raum.ok || raum.wert.hostId !== this.ich) return;
    const ergebnis = tritBei(raum.wert, { ...wunsch, id }, this.baum.jetzt());
    if (!ergebnis.ok) {
      await this.baum.schreibe({ [p.antwort(id)]: ergebnis.grund, [p.anfrage(id)]: null });
      return;
    }
    const neu = mitglied(ergebnis.wert.raum, id)!;
    const nimmAuf = (m: Mitglied) =>
      this.baum.schreibe({ [p.mitglied(id)]: mitgliedAlsWert(m), [p.anfrage(id)]: null });
    try {
      await nimmAuf(neu);
    } catch (fehlerWert) {
      // Ältere Regeln kennen das Feld „vollversion“ noch nicht: dann ohne es aufnehmen.
      if (!neu.vollversion) throw fehlerWert;
      const { vollversion: _weg, ...ohne } = neu;
      await nimmAuf(ohne);
    }
  }
}
