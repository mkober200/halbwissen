import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import { HALBE_HALBE } from '@/engine/scoring';
import {
  BandBlock,
  ChipDelta,
  ErgebnisKopf,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
  Zeilen,
} from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { EinsatzRegler } from '@/ui/EinsatzRegler';
import { useBandFarbe } from '@/ui/Kopfband';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { SpielChip } from '@/ui/SpielChip';
import { useTheme } from '@/ui/theme';
import { Timer } from '@/ui/Timer';
import { abstand, radius } from '@/ui/tokens';
import { formatiereZahl } from '@/ui/zahlen';
import { ansicht, halbeHalbe, type HalbeHalbeAktion, type HalbeHalbeZustand, topf } from '../logic';

type Props = RundenProps<HalbeHalbeZustand, HalbeHalbeAktion>;

/**
 * Halbe-halbe (DECISIONS.md „Halbe-halbe: Ablauf und Sonderfälle“): Gruppen sehen, laut
 * verhandeln, verdeckt fordern, Auflösung Gruppe für Gruppe.
 */
export function HalbeHalbeRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const lobby = useLobbyZug();
  const schritt = halbeHalbe.schritt(z);
  if (z.schritt === 'verhandeln') return <Verhandeln key={schritt.name} {...props} />;
  if (z.schritt === 'fordern') {
    if (lobby) {
      return lobby.ich && schritt.offen.includes(lobby.ich) ? (
        <Fordern key={schritt.name} {...props} wer={lobby.ich} />
      ) : (
        <Verhandeln key={schritt.name} {...props} warten />
      );
    }
    const am = schritt.offen[0];
    if (!am) return null;
    return (
      <Reihum
        key={schritt.name}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Fordern {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key={schritt.name}>
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Alle Gruppen mit Topf, die eigene hervorgehoben; auch für die Lobby-Ansicht der Wartenden. */
export function GruppenListe({
  offen,
  spieler,
  ich,
}: {
  offen: ReturnType<typeof ansicht>;
  spieler: Props['spieler'];
  ich: SpielerId | null;
}) {
  return (
    <View style={styles.gruppen} testID="hh-gruppen">
      {offen.gruppen.map((g) => (
        <Gruppe
          key={g.spieler.join('-')}
          spieler={spieler}
          ids={g.spieler}
          betrag={g.topf}
          hervor={ich !== null && g.spieler.includes(ich)}
        />
      ))}
    </View>
  );
}

/** Eine Gruppe als Karte: Namen und Topf. */
function Gruppe({
  spieler,
  ids,
  betrag,
  hervor = false,
}: {
  spieler: Props['spieler'];
  ids: readonly SpielerId[];
  betrag: number;
  hervor?: boolean;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const band = useBandFarbe();
  return (
    <View
      style={[
        styles.gruppe,
        { borderColor: hervor ? band.basis : farben.linien, backgroundColor: farben.flaeche },
        hervor && styles.gruppeHervor,
      ]}
    >
      <Schrift art="textFett" style={styles.flex} numberOfLines={2}>
        {ids.map((id) => spielerMitId(spieler, id).name).join(' · ')}
      </Schrift>
      <View style={styles.topf}>
        <SpielChip groesse={20} />
        <Schrift art="textFett">{t('halbeHalbe.topf', { betrag: formatiereZahl(betrag) })}</Schrift>
      </View>
    </View>
  );
}

/** Gruppen und Töpfe; die Runde verhandelt laut. In der Lobby auch die Ansicht beim Warten. */
function Verhandeln(props: Props & { warten?: boolean }) {
  const { zustand: z, spieler, pausiert, senden, warten = false } = props;
  const { t } = useTranslation();
  const lobby = useLobbyZug();
  const offen = ansicht(z);
  const schritt = halbeHalbe.schritt(z);
  const ich = lobby?.ich ?? null;
  return (
    <View style={styles.block}>
      <BandBlock luft>
        <View style={styles.kopf}>
          <View style={styles.flex}>
            <Schrift art="etikett">
              {t('halbeHalbe.oben', { nummer: offen.runde, anzahl: offen.anzahl })}
            </Schrift>
            <Schrift art="ueberschrift">
              {t(warten ? 'halbeHalbe.warten' : 'halbeHalbe.verhandelt')}
            </Schrift>
          </View>
          {schritt.timerMs !== null ? (
            <Timer
              key={schritt.name}
              dauerMs={schritt.timerMs}
              laeuft={!pausiert}
              onAbgelaufen={
                lobby ? undefined : () => senden({ typ: 'zeitAbgelaufen', spieler: '' })
              }
              groesse={56}
              gefuellt
              testID="hh-timer"
            />
          ) : null}
        </View>
      </BandBlock>
      <Schrift art="klein" gedaempft mittig>
        {t('halbeHalbe.regel')}
      </Schrift>
      <GruppenListe offen={offen} spieler={spieler} ich={ich} />
      {!warten && (!lobby || lobby.istHost) ? (
        <Knopf
          titel={t('halbeHalbe.fertigVerhandelt')}
          deaktiviert={pausiert}
          onPress={() => senden({ typ: 'verhandelt' })}
          testID="hh-verhandelt"
        />
      ) : null}
    </View>
  );
}

function Fordern(props: Props & { wer: SpielerId }) {
  const { zustand: z, spieler, pausiert, senden, wer } = props;
  const { t } = useTranslation();
  const offen = ansicht(z);
  const gruppe = offen.gruppen.find((g) => g.spieler.includes(wer));
  const max = gruppe ? topf(gruppe.spieler) : HALBE_HALBE.proKopf * 2;
  const [betrag, setBetrag] = useState<number>(HALBE_HALBE.proKopf);
  const andere = (gruppe?.spieler ?? [])
    .filter((id) => id !== wer)
    .map((id) => spielerMitId(spieler, id).name)
    .join(' und ');
  return (
    <View style={styles.block}>
      <Schrift art="etikett" gedaempft>
        {t('halbeHalbe.mit', { namen: andere })}
      </Schrift>
      <Schrift art="ueberschrift">
        {t('halbeHalbe.wieViel', { betrag: formatiereZahl(max) })}
      </Schrift>
      <Schrift art="klein" gedaempft>
        {t('halbeHalbe.regel')}
      </Schrift>
      <View style={styles.zeile}>
        <View style={styles.betrag}>
          <SpielChip groesse={24} />
          <Schrift art="ueberschrift" testID="hh-betrag">
            {formatiereZahl(betrag)}
          </Schrift>
        </View>
        <View style={styles.flex}>
          <EinsatzRegler
            wert={betrag}
            max={max}
            schritt={HALBE_HALBE.schritt}
            onAendern={setBetrag}
            beschriftung={t('halbeHalbe.wieViel', { betrag: formatiereZahl(max) })}
            testID="hh-regler"
          />
        </View>
      </View>
      <Knopf
        titel={t('halbeHalbe.fordern', { betrag: formatiereZahl(betrag) })}
        deaktiviert={pausiert}
        onPress={() => senden({ typ: 'fordern', spieler: wer, betrag })}
        testID="hh-fordern"
      />
    </View>
  );
}

function Aufloesung(props: Props) {
  const { zustand: z, spieler, senden } = props;
  const { t } = useTranslation();
  const offen = ansicht(z);
  const chips = offen.verlauf[offen.verlauf.length - 1] ?? {};
  const einig = offen.gruppen.filter((g) => g.passt).length;
  return (
    <View style={styles.block} testID="aufloesung">
      <ErgebnisKopf
        oben={t('halbeHalbe.oben', { nummer: offen.runde, anzahl: offen.anzahl })}
        wert={t('halbeHalbe.einig', { count: einig, anzahl: offen.gruppen.length })}
        klein
        testID="hh-ergebnis"
      />
      {offen.gruppen.map((g) => (
        <View key={g.spieler.join('-')} style={styles.block}>
          <Schrift art="klein" gedaempft mittig>
            {t(g.passt ? 'halbeHalbe.passt' : 'halbeHalbe.geplatzt', {
              summe: formatiereZahl(g.summe ?? 0),
              topf: formatiereZahl(g.topf),
            })}
          </Schrift>
          <Zeilen>
            {g.spieler.map((id) => {
              const p = spielerMitId(spieler, id);
              return (
                <SpielerZeile
                  key={id}
                  name={p.name}
                  avatar={p.avatar}
                  zusatz={t('halbeHalbe.zeile', {
                    betrag: formatiereZahl(offen.betraege[id] ?? 0),
                  })}
                  hinten={<ChipDelta betrag={chips[id] ?? 0} spieler={id} />}
                  hervorgehoben={(chips[id] ?? 0) > 0}
                />
              );
            })}
          </Zeilen>
        </View>
      ))}
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.s },
  flex: { flex: 1 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: abstand.m },
  gruppen: { gap: abstand.xs },
  gruppe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    borderWidth: 2,
    borderRadius: radius.kachel - 4,
    paddingHorizontal: abstand.m,
    paddingVertical: abstand.s,
  },
  gruppeHervor: { borderWidth: 3 },
  topf: { flexDirection: 'row', alignItems: 'center', gap: abstand.xs },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: abstand.s },
  betrag: { flexDirection: 'row', alignItems: 'center', gap: abstand.xs, minWidth: 76 },
});
