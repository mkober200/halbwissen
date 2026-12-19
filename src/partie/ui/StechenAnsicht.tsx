import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { stechenSchritt, type StechenAktion, type StechenZustand } from '@/engine/stechen';
import type { Spieler, SpielerId } from '@/engine/typen';
import { einheitHinweis, SchaetzEingabe } from '@/games/schaetzWette/ui/SchaetzEingabe';
import { Avatar } from '@/ui/Avatar';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';
import { mitEinheit } from '@/ui/zahlen';
import { FrageKopf, Reihum, Spannung, spielerMitId, WeiterKnopf } from './gemeinsam';
import { SpielerZeile } from './SpielerZeile';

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

  if (z.schritt === 'gegen') {
    return (
      <View style={styles.block} testID="stechen-gegen">
        <Schrift art="logo" mittig>
          {t('stechen.titel')}
        </Schrift>
        <Schrift mittig>{t('stechen.text')}</Schrift>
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
                <Avatar wahl={s.avatar} groesse={72} />
                <Schrift art="textFett">{s.name}</Schrift>
              </View>
            );
          })}
        </View>
        <WeiterKnopf titel={t('stechen.los')} onPress={() => senden({ typ: 'weiter' })} />
      </View>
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
          oben={t('stechen.titel')}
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
    return (
      <Spannung key={`stechen-aufloesung-${z.index}`}>
        <View style={styles.block} testID="stechen-aufloesung">
          <FrageKopf frage={runde.frage.frage} />
          <Schrift art="titel">{mitEinheit(runde.frage.antwort, runde.frage.einheit)}</Schrift>
          {runde.beteiligte.map((id) => {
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
          })}
          <Schrift art="ueberschrift">
            {z.sieger
              ? t('stechen.sieger', { name: spielerMitId(spieler, z.sieger).name })
              : z.index + 1 < z.fragen.length
                ? t('stechen.nochmal')
                : t('stechen.geteilt')}
          </Schrift>
          <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
        </View>
      </Spannung>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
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
