/**
 * Ein Minispiel auf dem eigenen Handy (DECISIONS.md „Lobby: alle Spiele auf dem eigenen Handy“):
 * Der Host schickt jedem Handy den Zustand so, wie es ihn sehen darf (`lokal` der Rundenlogik).
 * Damit laufen dieselben Bildschirme wie im Ein-Handy-Modus, nur ohne „Gib das Handy weiter“.
 * Was die anderen eingegeben haben, kommt erst mit der Auflösung an.
 */
import type { ComponentType } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { BasisAktion } from '@/engine/minispiel';
import type { PrivateSicht } from '@/engine/sicht';
import type { Spieler, SpielerId } from '@/engine/typen';
import type { Frist } from '@/net/sitzung';
import type { RundenProps } from '@/partie/ui/gemeinsam';
import { LobbyZugKontext } from '@/partie/ui/LobbyZugKontext';
import { abstand } from '@/ui/tokens';

import { type Taetigkeit, Warten } from './zug';

/** Was beim Warten oben steht, z. B. „Lisa summt – ratet laut!“. */
export type WartetProps = {
  /** `oeffentlich` der Rundenlogik. */
  ansicht: unknown;
  /** Der eigene Zustand (`lokal`); null bei Zuschauern. */
  zustand: unknown;
  ich: SpielerId;
  spieler: readonly Spieler[];
};

/** Was ein Spiel für die Lobby mitbringt. */
export type LobbyEintrag = {
  /** Der Bildschirm aus dem Ein-Handy-Modus. */
  Runde: ComponentType<RundenProps<never, { typ: string }>>;
  Wartet?: ComponentType<WartetProps>;
  /**
   * Viele Eingaben kurz nacheinander (z. B. Chips stapeln): Das Handy wartet nach einer Eingabe
   * nicht auf die Antwort des Hosts.
   */
  fliessend?: boolean;
  /**
   * Das Spielfeld füllt den Bildschirm wie am einen Handy (z. B. der Spieltisch beim Chipturm,
   * Wunsch des Nutzers 23.12.2026: „soll so aussehen wie in der Handy-Version“).
   */
  vollflaeche?: boolean;
  /**
   * Ist gerade einer allein dran (z. B. der Sprecher bei „Glaubst du mir?“)? Dann sehen die
   * anderen „Lars ist am Zug“ statt „Noch 1 überlegt“.
   */
  amZug?: (ansicht: unknown) => boolean;
  /** Was die anderen gerade tun: „Noch 2 stimmen ab“ statt „Noch 2 überlegen“. */
  taetigkeit?: (ansicht: unknown) => Taetigkeit;
};

type Props = {
  eintrag: LobbyEintrag;
  /** `oeffentlich` der Rundenlogik. */
  ansicht: unknown;
  /** Anzeige-Schritte: der Zustand für alle (`lokal` ohne Spieler). */
  anzeige: unknown;
  /** Null für Zuschauer. */
  privat: PrivateSicht | null;
  ich: SpielerId;
  istHost: boolean;
  spieler: readonly Spieler[];
  pausiert: boolean;
  frist: Frist | null;
  /** Nummer der letzten abgelehnten eigenen Eingabe: Danach darf man es noch einmal versuchen. */
  abgelehnt: number | null;
  senden: (aktion: { typ: string } | BasisAktion) => void;
};

/** So lange wartet das Handy höchstens auf den neuen Stand, bevor man wieder tippen kann. */
export const ANTWORT_WARTEN_MS = 4_000;

export function LobbySpiel(props: Props) {
  const { eintrag, ansicht, anzeige, privat, ich, istHost, spieler, pausiert, frist } = props;
  const { abgelehnt, senden } = props;
  const offen = (ansicht as { offen?: readonly SpielerId[] } | null)?.offen ?? [];
  const lokal = privat?.lokal ?? null;
  const amZug = !!privat?.zug && lokal !== null;
  // Nach einer Eingabe bleibt der Bildschirm kurz stehen, bis der Host den neuen Stand schickt:
  // So zählt kein zweiter Tipp für die nächste Frage.
  const [gesendet, setGesendet] = useState<{ stand: unknown; abgelehnt: number | null } | null>(
    null,
  );
  const wartetAufHost =
    gesendet !== null && gesendet.stand === lokal && gesendet.abgelehnt === abgelehnt;
  useEffect(() => {
    if (!gesendet) return;
    const timer = setTimeout(() => setGesendet(null), ANTWORT_WARTEN_MS);
    return () => clearTimeout(timer);
  }, [gesendet]);

  const zugKontext = useMemo(
    () => ({ ich, frist, istHost, pausiert }),
    [ich, frist, istHost, pausiert],
  );
  const anzeigeKontext = useMemo(
    () => ({ ich, frist: null, istHost, pausiert }),
    [ich, istHost, pausiert],
  );
  const { Runde, Wartet } = eintrag;

  if (amZug) {
    return (
      <LobbyZugKontext.Provider value={zugKontext}>
        <View
          style={[
            styles.zug,
            eintrag.vollflaeche && styles.vollflaeche,
            wartetAufHost && styles.gesendet,
          ]}
          pointerEvents={wartetAufHost ? 'none' : 'auto'}
          testID="mein-zug"
        >
          <Runde
            zustand={lokal as never}
            spieler={spieler}
            pausiert={pausiert}
            senden={(aktion) => {
              if (wartetAufHost) return;
              if (!eintrag.fliessend) setGesendet({ stand: lokal, abgelehnt });
              senden(aktion);
            }}
          />
        </View>
      </LobbyZugKontext.Provider>
    );
  }
  if (offen.length > 0) {
    return (
      <Warten
        offen={offen}
        spieler={spieler}
        amZug={eintrag.amZug?.(ansicht) ?? false}
        taetigkeit={eintrag.taetigkeit?.(ansicht)}
      >
        {Wartet ? <Wartet ansicht={ansicht} zustand={lokal} ich={ich} spieler={spieler} /> : null}
      </Warten>
    );
  }
  if (anzeige === undefined || anzeige === null) return null;
  return (
    <LobbyZugKontext.Provider value={anzeigeKontext}>
      <Runde zustand={anzeige as never} spieler={spieler} pausiert={pausiert} senden={senden} />
    </LobbyZugKontext.Provider>
  );
}

const styles = StyleSheet.create({
  zug: { gap: abstand.m },
  vollflaeche: { flexGrow: 1, alignSelf: 'stretch' },
  gesendet: { opacity: 0.55 },
});
