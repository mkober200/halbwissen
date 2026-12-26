import type { TFunction } from 'i18next';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ZEITSTRAHL } from '@/engine/scoring';
import type { SpielerId } from '@/engine/typen';
import {
  ChipDelta,
  ErgebnisKopf,
  FrageKopf,
  Merkzettel,
  Reihum,
  type RundenProps,
  Spannung,
  spielerMitId,
  WeiterKnopf,
  Zeilen,
  Block,
  useSehrEng,
} from '@/partie/ui/gemeinsam';
import { GleichstandHinweis, wettText } from '@/partie/ui/Gleichstand';
import { RUECKMELDUNG_MS, useRueckmeldung } from '@/partie/ui/Rueckmeldung';
import { SiegerwetteEingabe } from '@/partie/ui/SiegerwetteEingabe';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { useErgebnisKlang } from '@/ui/ergebnisKlang';
import { useBandFarbe } from '@/ui/Kopfband';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  minusFlaeche,
  plusFlaeche,
  radius,
  textAufFlaeche,
  TIPPFLAECHE_MIN,
  ziffernTabellarisch,
} from '@/ui/tokens';
import type { Ereignis } from '../inhalt';
import {
  aktuellesEreignis,
  letztesEreignis,
  passt,
  zeitstrahl,
  type ZeitstrahlAktion,
  type ZeitstrahlZustand,
} from '../logic';
import { Taste } from '@/ui/Taste';

type Props = RundenProps<ZeitstrahlZustand, ZeitstrahlAktion>;

/** Kennzeichen für „Zeit abgelaufen“ in der Rückmeldung. */
const ZEIT_UM = -1;

/** Jahreszahl zum Anzeigen, vor Christus mit „v. Chr.“. */
export function jahrText(t: TFunction, jahr: number): string {
  return jahr < 0 ? t('zeitstrahl.vChr', { jahr: -jahr }) : String(jahr);
}

/**
 * Zeitstrahl (DECISIONS.md „Zeitstrahl: Ablauf und Sonderfälle“): Erst wettet jeder geheim, wer
 * am Ende die meisten Ereignisse liegen hat. Dann ist reihum jeder dran: ein neues Ereignis ohne
 * Jahr, Tipp auf die Lücke im eigenen Zeitstrahl. Nach dem Tipp steht kurz das Jahr da.
 */
/** Am einen Handy: so viel länger steht die Rückmeldung, wenn es ein „Gut zu wissen“ gibt. */
export const ZUSATZ_LESEN_MS = 4_000;

export function ZeitstrahlRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = zeitstrahl.schritt(z);
  const am = schritt.offen[0];
  const rueckmeldung = useRueckmeldung();

  if (z.schritt === 'wetten' && am) {
    return (
      <Reihum
        key={`zs-wette-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Wetten {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'legen' && am) {
    const schluessel = `${am}-${z.zug}`;
    // Mit „Gut zu wissen“ bleibt die Rückmeldung länger stehen, damit man es lesen kann.
    const dauer = aktuellesEreignis(z, am)?.zusatz
      ? RUECKMELDUNG_MS + ZUSATZ_LESEN_MS
      : RUECKMELDUNG_MS;
    return (
      // Jeder macht seine Züge am Stück: Weitergegeben wird nur, wenn der Nächste dran ist; der
      // Timer beginnt mit jedem Zug neu.
      <Reihum
        key={`zs-${am}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        timerSchluessel={schluessel}
        // Bei Zeitende zeigt der Zug selbst „Zeit um!“ mit dem Jahr.
        ohneZeitUm
        pausiert={pausiert || rueckmeldung.aktiv}
        onZeitAbgelaufen={() =>
          rueckmeldung.tippe(
            schluessel,
            ZEIT_UM,
            () => senden({ typ: 'zeitAbgelaufen', spieler: am }),
            dauer,
          )
        }
      >
        <Zug
          key={schluessel}
          {...props}
          wer={am}
          gewaehlt={rueckmeldung.fuer(schluessel)}
          onTipp={(luecke) =>
            rueckmeldung.tippe(
              schluessel,
              luecke,
              () => senden({ typ: 'legen', spieler: am, luecke }),
              dauer,
            )
          }
        />
      </Reihum>
    );
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="zs-aufloesung">
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

function Wetten({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const teilnehmer = z.teilnehmer.map((id) => spielerMitId(spieler, id));
  const nameVon = (id: SpielerId | null) => (id ? spielerMitId(spieler, id).name : '');
  return (
    <SiegerwetteEingabe
      spieler={teilnehmer}
      chips={spielerMitId(spieler, wer).chips}
      frage={t('zeitstrahl.wetteFrage')}
      knopf={(wette) =>
        wette.einsatz > 0 && wette.auf
          ? t('zeitstrahl.setzenMit', { betrag: wette.einsatz, name: nameVon(wette.auf) })
          : t('zeitstrahl.setzenOhne')
      }
      onAbgeben={(wette) => senden({ typ: 'wette', spieler: wer, ...wette })}
    />
  );
}

/**
 * Ein Zug: oben das neue Ereignis, darunter der eigene Zeitstrahl von früh nach spät mit einer
 * Lücke vor, zwischen und nach den liegenden Ereignissen.
 */
function Zug({
  zustand: z,
  wer,
  gewaehlt,
  onTipp,
}: Props & {
  wer: SpielerId;
  /** Getippte Lücke (oder ZEIT_UM), solange die Rückmeldung steht. */
  gewaehlt: number | null;
  onTipp: (luecke: number) => void;
}) {
  const { t } = useTranslation();
  const e = aktuellesEreignis(z, wer);
  const leiste = z.leisten[wer] ?? [];
  const richtig =
    !!e && gewaehlt !== null && gewaehlt !== ZEIT_UM && passt(leiste, e.jahr, gewaehlt);
  // Zeit um hat schon seinen eigenen Klang (Timer).
  useErgebnisKlang(
    gewaehlt === null || gewaehlt === ZEIT_UM ? null : richtig,
    `${wer}-${z.wuerfe[wer]?.length ?? 0}`,
  );
  if (!e) return null;
  const nummer = (z.wuerfe[wer]?.length ?? 0) + 1;
  const jahr = jahrText(t, e.jahr);
  const oben = [
    t('zeitstrahl.zugVon', { nummer, anzahl: z.maxZuege }),
    // Schluss ist, sobald das Ziel liegt: In der Lobby (7 Züge) wäre „von 8“ nie zu erreichen.
    t('zeitstrahl.liegen', {
      anzahl: leiste.length,
      ziel: Math.min(z.maxZuege + 1, ZEITSTRAHL.ziel),
    }),
  ].join(' · ');

  return (
    <Block testID={`zs-zug-${wer}`}>
      <FrageKopf
        oben={oben}
        frage={e.ereignis}
        unten={t('zeitstrahl.frage')}
        kompakt
        testID="zs-ereignis"
      />
      {gewaehlt !== null ? (
        <Merkzettel
          art={richtig ? 'richtig' : 'falsch'}
          titel={
            gewaehlt === ZEIT_UM
              ? t('zeitstrahl.zeitUm', { jahr })
              : richtig
                ? t('zeitstrahl.richtig', { jahr })
                : t('zeitstrahl.falsch', { jahr })
          }
          text={e.zusatz ? t('partie.gutZuWissen', { text: e.zusatz }) : undefined}
          testID="zs-rueckmeldung"
        />
      ) : (
        <Eben z={z} />
      )}
      <View style={styles.strahl} accessibilityRole="list">
        {leiste.map((liegend, i) => (
          <Fragment key={liegend.id}>
            <Luecke
              index={i}
              vorher={leiste[i - 1]}
              nachher={liegend}
              gewaehlt={gewaehlt}
              neu={gewaehlt === i ? { ereignis: e, richtig } : null}
              onTipp={onTipp}
            />
            <Eintrag ereignis={liegend} />
          </Fragment>
        ))}
        <Luecke
          index={leiste.length}
          vorher={leiste[leiste.length - 1]}
          nachher={undefined}
          gewaehlt={gewaehlt}
          neu={gewaehlt === leiste.length ? { ereignis: e, richtig } : null}
          onTipp={onTipp}
        />
      </View>
    </Block>
  );
}

/**
 * Lobby: „Gut zu wissen“ zum Ereignis des letzten Zugs, sobald dessen Jahr für alle aufgedeckt ist
 * (DECISIONS.md „Gut zu wissen nach der Auflösung“).
 */
function Eben({ z }: { z: ZeitstrahlZustand }) {
  const { t } = useTranslation();
  const e = letztesEreignis(z);
  if (!e?.zusatz) return null;
  return (
    <Merkzettel
      oben={t('zeitstrahl.eben', { jahr: jahrText(t, e.jahr), ereignis: e.ereignis })}
      text={t('partie.gutZuWissen', { text: e.zusatz })}
      testID="zs-eben"
    />
  );
}

/** Ein liegendes Ereignis: Jahr links, Text rechts. */
function Eintrag({ ereignis, art }: { ereignis: Ereignis; art?: 'richtig' | 'falsch' }) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const band = useBandFarbe();
  // Passt der Zeitstrahl nicht auf den Bildschirm, sind die liegenden Ereignisse flacher: zwei
  // Zeilen Text statt drei, das Jahr schmaler (DECISIONS.md „Kleinstes Android-Handy: Knöpfe ganz im Bild“).
  const sehrEng = useSehrEng();
  const farbe = art === 'richtig' ? plusFlaeche : art === 'falsch' ? minusFlaeche : band.basis;
  return (
    <View
      style={[
        styles.eintrag,
        { backgroundColor: farben.flaeche, borderColor: art ? farbe : farben.linien },
        art ? styles.markiert : null,
      ]}
      accessibilityLabel={`${jahrText(t, ereignis.jahr)}: ${ereignis.ereignis}`}
      testID={`zs-eintrag-${ereignis.id}`}
    >
      <View style={[styles.jahr, sehrEng && styles.jahrEng, { backgroundColor: farbe }]}>
        <Schrift art="textFett" farbe={textAufFlaeche} style={ziffernTabellarisch}>
          {jahrText(t, ereignis.jahr)}
        </Schrift>
      </View>
      <Schrift
        art="klein"
        style={styles.flex}
        numberOfLines={sehrEng ? 2 : 3}
        testID={`zs-eintrag-text-${ereignis.id}`}
      >
        {ereignis.ereignis}
      </Schrift>
    </View>
  );
}

/**
 * Eine Lücke zum Antippen. Nach dem Tipp steht dort kurz das neue Ereignis mit Jahr, grün wenn
 * es passt, rot wenn nicht.
 */
function Luecke({
  index,
  vorher,
  nachher,
  gewaehlt,
  neu,
  onTipp,
}: {
  index: number;
  vorher: Ereignis | undefined;
  nachher: Ereignis | undefined;
  gewaehlt: number | null;
  neu: { ereignis: Ereignis; richtig: boolean } | null;
  onTipp: (luecke: number) => void;
}) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const band = useBandFarbe();
  const sehrEng = useSehrEng();
  if (neu) return <Eintrag ereignis={neu.ereignis} art={neu.richtig ? 'richtig' : 'falsch'} />;
  // Sehr knapp: Solange die Rückmeldung steht, entfallen die gesperrten Lücken. So bleiben
  // „Gut zu wissen“ und die Leiste zusammen im Bild.
  if (gewaehlt !== null && sehrEng) return null;
  const label = t('zeitstrahl.hierHinA11y', {
    vorher: vorher ? jahrText(t, vorher.jahr) : t('zeitstrahl.anfang'),
    nachher: nachher ? jahrText(t, nachher.jahr) : t('zeitstrahl.ende'),
  });
  const gesperrt = gewaehlt !== null;
  return (
    <Taste
      auswahl
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: gesperrt }}
      disabled={gesperrt}
      onPress={() => onTipp(index)}
      testID={`zs-luecke-${index}`}
      style={({ pressed }) => [
        styles.luecke,
        {
          borderColor: band.basis,
          backgroundColor: pressed ? farben.linien : 'transparent',
          opacity: gesperrt ? 0.4 : 1,
        },
      ]}
    >
      <Schrift art="textFett" farbe={farben.text}>
        {`+ ${t('zeitstrahl.hierHin')}`}
      </Schrift>
    </Taste>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const e = z.ergebnis;
  if (!e) return null;
  const reihe = [...z.teilnehmer].sort((a, b) => (e.anzahl[b] ?? 0) - (e.anzahl[a] ?? 0));
  const namen = e.erste.map((id) => spielerMitId(spieler, id).name).join(', ');
  return (
    <Block testID="aufloesung">
      <ErgebnisKopf
        wert={e.erste.length > 0 ? t('zeitstrahl.meiste', { namen }) : t('zeitstrahl.niemand')}
        klein
      />
      <Eben z={z} />
      <GleichstandHinweis vorn={e.erste} spieler={spieler} />
      <Zeilen>
        {reihe.map((id) => {
          const p = spielerMitId(spieler, id);
          const gespielt = (z.wuerfe[id]?.length ?? 0) > 0;
          const teile = [
            gespielt
              ? t('zeitstrahl.anzahl', { count: e.anzahl[id] ?? 0 })
              : t('zeitstrahl.nichtGespielt'),
          ];
          const zuWette = wettText(t, spieler, z.wetten[id], e.erste);
          if (zuWette) teile.push(zuWette);
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={teile.join(' · ')}
              hinten={<ChipDelta betrag={e.chips[id] ?? 0} spieler={id} />}
              hervorgehoben={e.erste.includes(id)}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  strahl: { gap: abstand.xs },
  eintrag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    minHeight: 44,
    paddingRight: abstand.s,
    borderWidth: 2,
    borderRadius: radius.kachel,
    overflow: 'hidden',
  },
  markiert: { borderWidth: 3 },
  jahr: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 96,
    paddingHorizontal: abstand.s,
  },
  jahrEng: { minWidth: 76 },
  luecke: {
    minHeight: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: radius.kachel,
  },
});
