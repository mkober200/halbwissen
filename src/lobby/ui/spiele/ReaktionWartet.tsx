import { useContext, useEffect, useRef, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { SpielerId } from '@/engine/typen';
import { type Durchgang, istFehlstart, LOBBY_VORLAUF_MS } from '@/games/reaktion/logic';
import { ergebnisText, Haelfte } from '@/games/reaktion/ui/ReaktionRunde';
import { FrageKopf, spielerMitId } from '@/partie/ui/gemeinsam';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';

import type { WartetProps } from '../LobbySpiel';
import { WarteUhrKontext } from '../zug';

/** Was öffentlich über den laufenden Durchgang bekannt ist (`oeffentlich` der Rundenlogik). */
type Live = {
  durchgang: number;
  /** Wartezeit bis zum Signal nach dem „Achtung …“. */
  signalNachMs: number;
  /** Wer schon getippt hat: Zeit seit dem Signal (negativ = zu früh), null = gar nicht. */
  getippt: Record<SpielerId, number | null>;
};

type Ansicht = {
  schritt: string;
  aktuell: number;
  /** Fehlt bei Ständen älterer Apps. */
  live?: Live | null;
  duelle: { a: SpielerId; b: SpielerId; durchgaenge: Durchgang[] }[];
};

type Phase = 'achtung' | 'warten' | 'signal';

/** So oft schaut ein zuschauendes Handy bis zum Signal auf die Uhr. */
const TAKT_MS = 50;

/**
 * Reaktion auf den Handys, die gerade nicht tippen (DECISIONS.md „Reaktion: Alle schauen live
 * zu“): Mitspieler, Zuschauer und großer Bildschirm sehen das Duell live mit, also das Signal, wer
 * getippt hat, wer den Durchgang gewinnt und den Stand. Tippen können nur die beiden Duellanten.
 * Ein Duellant, der schon getippt hat, sieht seine Zeit, bis der andere auch getippt hat.
 */
export function ReaktionWartet({ ansicht, ich, spieler }: WartetProps) {
  const { t } = useTranslation();
  const a = ansicht as Ansicht;
  const duell = a.duelle[a.aktuell];
  if (!duell) return null;
  const siege = (id: SpielerId) => duell.durchgaenge.filter((d) => d.sieger === id).length;
  const namen = {
    a: spielerMitId(spieler, duell.a).name,
    b: spielerMitId(spieler, duell.b).name,
  };
  if (a.schritt === 'wetten') return <FrageKopf frage={t('reaktion.lobbyWetten', namen)} />;
  const live = a.live;
  if (!live) {
    return (
      <FrageKopf
        frage={t('reaktion.lobbyDuellStand', { ...namen, sa: siege(duell.a), sb: siege(duell.b) })}
      />
    );
  }
  if (ich === duell.a || ich === duell.b) {
    const gegner = spielerMitId(spieler, ich === duell.a ? duell.b : duell.a).name;
    return <FrageKopf frage={eigenerTipp(t, live.getippt[ich], gegner)} />;
  }
  return (
    <LiveDuell
      // Jeder Durchgang beginnt frisch.
      key={`${a.aktuell}-${live.durchgang}`}
      aktuell={a.aktuell}
      live={live}
      duell={duell}
      namen={namen}
      siege={siege}
    />
  );
}

/** Was ein Duellant sieht, nachdem er getippt hat und der andere noch nicht. */
function eigenerTipp(t: TFunction, zeit: number | null | undefined, gegner: string): string {
  if (zeit === undefined) return t('reaktion.lobbyGegnerTippt', { name: gegner });
  if (zeit === null) return t('reaktion.lobbyDuZuLangsam', { name: gegner });
  if (istFehlstart(zeit)) return t('reaktion.lobbyDuZuFrueh', { name: gegner });
  return t('reaktion.lobbyDuGetippt', { ms: zeit, name: gegner });
}

/**
 * Wie weit der laufende Durchgang ist. Die Uhr des Hosts für das Duell gibt an, wann er begann:
 * So kommt das Signal hier zur selben Zeit wie bei den beiden Duellanten, auch wenn dieses Handy
 * erst mitten im Durchgang einsteigt. Ohne passende Uhr zählt der Moment, in dem er hier ankam.
 */
function useLivePhase(aktuell: number, live: Live): Phase {
  const uhr = useContext(WarteUhrKontext);
  const [angekommen] = useState(() => Date.now());
  const [jetzt, setJetzt] = useState(angekommen);
  const passend = uhr && uhr.name.endsWith(`duell-${aktuell}-${live.durchgang}`) ? uhr : null;
  const steht = passend !== null && passend.endet === null;
  const signalAb = LOBBY_VORLAUF_MS + live.signalNachMs;
  // Nach einer Pause beginnen die beiden Spieler den Abschnitt neu, in dem sie standen („Achtung“
  // oder das Warten aufs Signal). Die Zuschauenden tun dasselbe, sonst sähen sie „JETZT!“ früher
  // als die beiden und könnten es rufen (Lobby-Test 25.12., A9). `ab` ist null, solange es steht.
  const [neu, setNeu] = useState<{ von: number; ab: number | null } | null>(null);
  const vergangen = (jetzt: number) => {
    if (neu) return neu.ab === null ? neu.von : neu.von + (jetzt - neu.ab);
    if (!passend) return jetzt - angekommen;
    if (passend.endet === null) return passend.dauerMs - passend.restMs;
    return jetzt - (passend.endet - passend.dauerMs);
  };
  const messe = useRef(vergangen);
  useEffect(() => {
    messe.current = vergangen;
  });
  useEffect(() => {
    if (steht) {
      const v = messe.current(Date.now());
      const von = v < LOBBY_VORLAUF_MS ? 0 : v < signalAb ? LOBBY_VORLAUF_MS : v;
      setNeu((alt) => (alt?.ab === null ? alt : { von, ab: null }));
    } else {
      setNeu((alt) => (alt?.ab === null ? { von: alt.von, ab: Date.now() } : alt));
      setJetzt(Date.now());
    }
  }, [steht, signalAb]);
  // Wer gültig getippt hat, hat das Signal schon gesehen.
  const gueltig = Object.values(live.getippt).some((z) => z !== null && !istFehlstart(z));
  const v = vergangen(jetzt);
  const phase: Phase =
    gueltig || v >= signalAb ? 'signal' : v >= LOBBY_VORLAUF_MS ? 'warten' : 'achtung';

  // Bis zum Signal schaut das Handy alle 50 ms auf die Uhr.
  useEffect(() => {
    if (phase === 'signal' || steht) return;
    const takt = setInterval(() => setJetzt(Date.now()), TAKT_MS);
    return () => clearInterval(takt);
  }, [phase, steht]);

  return phase;
}

function LiveDuell({
  aktuell,
  live,
  duell,
  namen,
  siege,
}: {
  aktuell: number;
  live: Live;
  duell: Ansicht['duelle'][number];
  namen: { a: string; b: string };
  siege: (id: SpielerId) => number;
}) {
  const { t } = useTranslation();
  const phase = useLivePhase(aktuell, live);
  const letzter = duell.durchgaenge[live.durchgang - 1];

  const text = (id: SpielerId): string => {
    const zeit = live.getippt[id];
    if (zeit !== undefined) {
      if (zeit === null) return t('reaktion.zuLangsam');
      if (istFehlstart(zeit)) return t('reaktion.zuFrueh');
      return t('reaktion.lobbyZeit', { ms: zeit });
    }
    if (phase === 'achtung') return letzter ? ergebnisText(t, letzter, id) : t('reaktion.achtung');
    return phase === 'signal' ? t('reaktion.jetzt') : t('reaktion.warten');
  };
  const haelfte = (id: SpielerId, name: string) => (
    <Haelfte
      name={name}
      siege={siege(id)}
      phase={phase === 'signal' && live.getippt[id] === undefined ? 'signal' : 'warten'}
      ergebnis={undefined}
      text={text(id)}
      ich={id}
      zuschauen
    />
  );

  return (
    <View style={styles.live} testID="re-live">
      <Schrift art="etikett" mittig testID="re-zuschauen-hinweis">
        {t('reaktion.lobbyZuschauen', namen)}
      </Schrift>
      {haelfte(duell.a, namen.a)}
      {haelfte(duell.b, namen.b)}
    </View>
  );
}

const styles = StyleSheet.create({
  live: { gap: abstand.s, alignSelf: 'stretch' },
});
