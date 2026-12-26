import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { stechenSchritt, type StechenAktion, type StechenZustand } from '@/engine/stechen';
import type { Spieler, SpielerId } from '@/engine/typen';
import { einheitHinweis, SchaetzEingabe } from '@/games/schaetzWette/ui/SchaetzEingabe';
import { Avatar } from '@/ui/Avatar';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';
import { mitEinheit } from '@/ui/zahlen';
import {
  ErgebnisKopf,
  FrageKopf,
  Reihum,
  Spannung,
  spielerMitId,
  WeiterKnopf,
  Block,
  useSehrEng,
  Zeilen,
} from './gemeinsam';
import { SpielerZeile } from './SpielerZeile';

/** Größe der Figuren auf dem Gegen-Bildschirm: bis 3, bis 6, mehr Beteiligte. */
const FIGUR = [72, 52, 36] as const;

type Props = {
  stechen: StechenZustand;
  spieler: readonly Spieler[];
  pausiert: boolean;
  senden: (aktion: StechenAktion) => void;
};

/** Stechen bei Gleichstand auf Platz 1 (DECISIONS.md): Gegen-Bildschirm, Schätzfrage, Auflösung. */
export function StechenAnsicht({ stechen: z, spieler, pausiert, senden }: Props) {
  const { t } = useTranslation();
  const schritt = stechenSchritt(z);
  const am = schritt.offen[0];
  const frage = z.fragen[z.index];
  // Viele Beteiligte (selten): kleinere Figuren, damit alle auf den Bildschirm passen.
  const sehrEng = useSehrEng();
  const viele = z.beteiligte.length > 6 ? 2 : z.beteiligte.length > 3 ? 1 : 0;
  const figur = FIGUR[Math.min(2, viele + (sehrEng ? 1 : 0))] ?? 36;

  if (z.schritt === 'gegen') {
    return (
      <Block testID="stechen-gegen">
        <ErgebnisKopf wert={t('stechen.titel')} unten={t('stechen.text')} />
        <View style={styles.gegen}>
          {z.beteiligte.map((id, i) => {
            const s = spielerMitId(spieler, id);
            return (
              <View key={id} style={styles.gegner}>
                {i > 0 ? (
                  <Schrift art="ueberschrift" gedaempft>
                    {t('stechen.gegen')}
                  </Schrift>
                ) : null}
                <Avatar wahl={s.avatar} groesse={figur} stimmung="dran" />
                <Schrift art="textFett">{s.name}</Schrift>
              </View>
            );
          })}
        </View>
        <WeiterKnopf sofort titel={t('stechen.los')} onPress={() => senden({ typ: 'weiter' })} />
      </Block>
    );
  }

  if (z.schritt === 'schaetzen' && am && frage) {
    return (
      <Reihum
        key={`stechen-${z.index}-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <FrageKopf
          oben={
            z.index > 0 ? t('stechen.titelNummer', { nummer: z.index + 1 }) : t('stechen.titel')
          }
          frage={frage.frage}
          unten={einheitHinweis(t, frage.einheit)}
        />
        <SchaetzEingabe
          einheit={frage.einheit}
          onFertig={(wert) => senden({ typ: 'schaetzung', spieler: am, wert })}
        />
      </Reihum>
    );
  }

  const runde = z.runden[z.runden.length - 1];
  if (z.schritt === 'aufloesung' && runde) {
    const naechste = new Set<SpielerId>(runde.naechste);
    // Hat niemand geschätzt, liegt auch niemand „gleich nah“ (Lobby-Test 26.12., B28).
    const niemand = runde.beteiligte.every((id) => typeof runde.schaetzungen[id] !== 'number');
    const zeilen = runde.beteiligte.map((id) => {
      const s = spielerMitId(spieler, id);
      const wert = runde.schaetzungen[id];
      return (
        <SpielerZeile
          key={id}
          name={s.name}
          avatar={s.avatar}
          hervorgehoben={naechste.has(id)}
          zusatz={
            typeof wert === 'number'
              ? mitEinheit(wert, runde.frage.einheit)
              : t('partie.keineEingabe')
          }
        />
      );
    });
    return (
      <Spannung key={`stechen-aufloesung-${z.index}`}>
        <Block testID="stechen-aufloesung">
          <FrageKopf frage={runde.frage.frage} />
          <Schrift art="titel">{mitEinheit(runde.frage.antwort, runde.frage.einheit)}</Schrift>
          {/* Ab vier Beteiligten eng untereinander, ab acht in zwei Spalten wie jede Auflösung. */}
          {runde.beteiligte.length > 3 ? <Zeilen>{zeilen}</Zeilen> : zeilen}
          <Schrift art="ueberschrift">
            {z.sieger
              ? t('stechen.sieger', { name: spielerMitId(spieler, z.sieger).name })
              : z.index + 1 < z.fragen.length
                ? t(niemand ? 'stechen.nochmalNiemand' : 'stechen.nochmal')
                : t(niemand ? 'stechen.geteiltNiemand' : 'stechen.geteilt')}
          </Schrift>
          <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
        </Block>
      </Spannung>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  gegen: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: abstand.m,
    paddingVertical: abstand.l,
  },
  gegner: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
});
