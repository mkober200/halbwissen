/**
 * Die Welt für die Hänger-Jagd (`../haengerjagd`): simulierte Handys über die Firebase-Anbindung
 * der App, mit der Datenbank im Arbeitsspeicher und den echten Sicherheitsregeln. Jedes Handy
 * lässt sich vom Netz trennen und kommt mit dem Code wieder in den Raum.
 */
import type { JagdHandy, JagdWelt } from '../haengerjagd';
import { LobbyVerbindung } from '../LobbyVerbindung';
import type { WeltOptionen } from '../testwelt';
import type { FirebaseDienst } from './FirebaseDienst';
import type { SpeicherBaum } from './speicherBaum';
import { firebaseWelt } from './testwelt';

type Geraet = { baum: SpeicherBaum; dienst: FirebaseDienst };

export function jagdWelt(seed: number, optionen: WeltOptionen = {}): JagdWelt {
  const w = firebaseWelt(seed, optionen);

  /** Tritt bei und lässt dabei die Zeit laufen: Antwortet kein Host, gibt der Beitritt auf. */
  const betritt = async (
    g: Geraet,
    code: string,
    name: string,
    zuschauen: boolean,
  ): Promise<LobbyVerbindung | string> => {
    const aufruf = g.dienst.tritBei(code, { name, avatar: null }, zuschauen);
    let fertig = false;
    void aufruf.finally(() => {
      fertig = true;
    });
    for (let runde = 0; runde < 200 && !fertig; runde += 1) {
      await w.setze();
      if (!fertig) await w.vor(250);
    }
    if (!fertig) return 'beitritt-wird-nicht-fertig';
    const zugang = await aufruf;
    if (!zugang.ok) return zugang.grund;
    const verbindung = new LobbyVerbindung({
      dienst: g.dienst,
      zugang: zugang.wert,
      uhr: w.uhr,
      anlegen: w.anlegen,
    });
    await w.setze();
    return verbindung;
  };

  const alsJagd = (g: Geraet, verbindung: LobbyVerbindung, name: string, code: string) => {
    const handy: JagdHandy = {
      ich: verbindung.sicht().ich,
      name,
      verbindung,
      trenne: (weg) => g.baum.setzeVerbunden(!weg),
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
    const g = w.handy();
    const verbindung = await betritt(g, code, name, zuschauen);
    return typeof verbindung === 'string' ? verbindung : alsJagd(g, verbindung, name, code);
  };

  return {
    setze: w.setze,
    vor: w.vor,
    tritBei,
    raumMit: async (anzahl) => {
      const host = await w.erstelle('Host');
      const code = host.verbindung.sicht().raum.code;
      const gaeste: JagdHandy[] = [];
      for (let i = 1; i < anzahl; i += 1) {
        const gast = await tritBei(code, `Gast ${i}`);
        if (typeof gast === 'string') throw new Error(`Beitritt abgelehnt: ${gast}`);
        gaeste.push(gast);
      }
      return { host: alsJagd(host, host.verbindung, 'Host', code), gaeste, code };
    },
  };
}
