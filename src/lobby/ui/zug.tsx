/**
 * Bausteine für die Einzel-Ansicht in der Lobby (DECISIONS.md „Lobby“): Jeder spielt auf dem
 * eigenen Handy, alle gleichzeitig. Den Weitergabe-Screen gibt es hier nicht.
 */
import { createContext, type ReactNode, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { BasisAktion } from '@/engine/minispiel';
import type { Spieler, SpielerId } from '@/engine/typen';
import type { Frist } from '@/net/sitzung';
import { spielerMitId, useKurzerBildschirm } from '@/partie/ui/gemeinsam';
import { HalbiertZeile, useHalbiertVon } from '@/partie/ui/JokerKontext';
import { useAbgabeVorFristende, useZeitende, ZeitendeKontext } from '@/partie/ui/Zeitende';
import { Avatar } from '@/ui/Avatar';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, kante, radius } from '@/ui/tokens';

/** Was jede Einzel-Ansicht eines Spiels bekommt: nur Öffentliches und das Eigene. */
export type LobbySpielProps<Ansicht, Eigenes, Aktion> = {
  ansicht: Ansicht;
  /** Null für Zuschauer. */
  eigenes: Eigenes | null;
  ich: SpielerId;
  spieler: readonly Spieler[];
  pausiert: boolean;
  /** Die eigene Frist; sie läuft beim Host ab (SPEC 18.4). */
  frist: Frist | null;
  senden: (aktion: Aktion | BasisAktion) => void;
};

/**
 * Die Uhr für alle, die warten (DECISIONS.md „Timer: genug Zeit und Eingetipptes zählt“): so lange
 * haben die anderen noch. Kommt vom Host; null, wenn keine Zeit läuft.
 */
export const WarteUhrKontext = createContext<Frist | null>(null);

type ZugProps = {
  spieler: Spieler;
  frist: Frist | null;
  /** Ohne Uhr, z. B. bei der Inneren Uhr: Dort darf keine Zeit zu sehen sein. */
  ohneTimer?: boolean;
  /** Joker „Zeit halbieren“ wirkt hier: Wer getroffen ist, liest es unter „Du bist dran“. */
  halbierbar?: boolean;
  children: ReactNode;
};

/**
 * Der eigene Zug: oben „Du bist dran“ mit der eigenen Figur und der Uhr, darunter die Eingabe.
 * Die Zeit läuft beim Host ab; die Uhr hier zeigt sie nur an.
 */
export function MeinZug({
  spieler,
  frist,
  ohneTimer = false,
  halbierbar = false,
  children,
}: ZugProps) {
  const { t } = useTranslation();
  // Joker „Zeit halbieren“: Der Getroffene liest es unter „Du bist dran“.
  const halbiertVon = useHalbiertVon(spieler.id, halbierbar);
  const kurz = useKurzerBildschirm();
  // Was schon eingetippt ist, zählt beim Fristende (DECISIONS.md „Timer: genug Zeit und Eingetipptes zählt“).
  const zeitende = useZeitende();
  useAbgabeVorFristende(zeitende.abgeben, frist?.endet ?? null, frist?.name ?? null);
  return (
    <View style={[styles.zug, kurz && styles.zugKurz]} testID="mein-zug">
      <View style={styles.dran}>
        <Avatar wahl={spieler.avatar} groesse={kurz ? 32 : 40} stimmung="dran" />
        <View style={styles.flex}>
          <Schrift art="ueberschrift" numberOfLines={halbiertVon ? 1 : 2}>
            {t('lobby.duBistDran')}
          </Schrift>
          <HalbiertZeile von={halbiertVon} />
        </View>
        {frist && !ohneTimer ? (
          <Timer
            key={frist.name}
            dauerMs={frist.dauerMs}
            bis={frist}
            festeZeit
            zeitUm
            laeuft={frist.endet !== null}
            groesse={kurz ? 48 : 56}
            testID="eingabe-timer"
          />
        ) : null}
      </View>
      <ZeitendeKontext.Provider value={zeitende.kontext}>{children}</ZeitendeKontext.Provider>
    </View>
  );
}

/**
 * Was die anderen gerade tun, für „Noch 2 stimmen ab“ (Wunsch des Nutzers 22.12.2026: nicht
 * überall „überlegt“, sondern je nach Spiel).
 */
export type Taetigkeit =
  | 'ueberlegt'
  | 'stimmtAb'
  | 'entscheidet'
  | 'schaetzt'
  | 'raet'
  | 'schreibt'
  | 'spielt'
  | 'baut'
  | 'antwortet'
  | 'tippt';

type WartenProps = {
  /** Was oben steht, z. B. die Frage. */
  children?: ReactNode;
  /** Was man selbst abgegeben hat, z. B. „Deine Schätzung: 1.200“. Ohne Angabe: Zuschauer. */
  abgegeben?: string | null;
  /** Wer noch überlegt. */
  offen: readonly SpielerId[];
  spieler: readonly Spieler[];
  /** Ohne Uhr, z. B. bei der Inneren Uhr: Dort darf keine Zeit zu sehen sein. */
  ohneUhr?: boolean;
  /** Einer ist allein dran (z. B. der Sprecher): „Lars ist am Zug“ statt „Noch 1 überlegt“. */
  amZug?: boolean;
  /** Was die anderen tun: „Noch 2 stimmen ab“. Ohne Angabe „überlegen“. */
  taetigkeit?: Taetigkeit;
};

/**
 * Nach der eigenen Eingabe, oder als Zuschauer: Man sieht, wer noch überlegt. Was die anderen
 * eingegeben haben, steht erst in der Auflösung.
 */
export function Warten({
  children,
  abgegeben,
  offen,
  spieler,
  ohneUhr = false,
  amZug = false,
  taetigkeit = 'ueberlegt',
}: WartenProps) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const uhr = useContext(WarteUhrKontext);
  return (
    <View style={styles.zug} testID="lobby-warten">
      {children}
      {abgegeben !== undefined ? (
        <View
          style={[
            styles.abgegeben,
            { backgroundColor: farben.flaeche, borderColor: farben.linien },
          ]}
          testID="lobby-abgegeben"
        >
          <Schrift art="textFett">{t('lobby.abgegeben')}</Schrift>
          {abgegeben ? <Schrift>{abgegeben}</Schrift> : null}
        </View>
      ) : null}
      <View style={styles.dran}>
        <Schrift art="etikett" gedaempft style={styles.flex} testID="lobby-noch-dran">
          {amZug && offen.length === 1
            ? t('lobby.istAmZug', { name: spielerMitId(spieler, offen[0]!).name })
            : t(`lobby.noch.${taetigkeit}`, { count: offen.length })}
        </Schrift>
        {uhr && !ohneUhr && offen.length > 0 ? (
          <Timer
            key={uhr.name}
            dauerMs={uhr.dauerMs}
            bis={uhr}
            festeZeit
            leise
            laeuft={uhr.endet !== null}
            groesse={48}
            testID="warten-timer"
          />
        ) : null}
      </View>
      <View style={styles.offen}>
        {offen.map((id) => {
          const s = spielerMitId(spieler, id);
          return (
            <View key={id} style={styles.person} testID={`lobby-offen-${id}`}>
              <Avatar wahl={s.avatar} groesse={44} stimmung="dran" />
              <Schrift art="klein" numberOfLines={1}>
                {s.name}
              </Schrift>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  zug: { gap: abstand.m },
  zugKurz: { gap: abstand.s },
  dran: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  flex: { flex: 1 },
  abgegeben: {
    gap: abstand.xs,
    padding: abstand.m,
    borderWidth: 2,
    borderBottomWidth: kante.kachel,
    borderRadius: radius.kachel,
  },
  offen: { flexDirection: 'row', flexWrap: 'wrap', gap: abstand.m },
  person: { alignItems: 'center', gap: abstand.xs, width: 64 },
});
