import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { GERAEUSCHEMACHER } from '@/engine/scoring';
import type { SpielerId } from '@/engine/typen';
import {
  Block,
  ChipDelta,
  ErgebnisKopf,
  FrageKopf,
  Merkzettel,
  Reihum,
  type RundenProps,
  Spannung,
  SpielerWahl,
  spielerMitId,
  WeiterKnopf,
  Zeilen,
} from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { AntwortOption } from '@/partie/ui/Rueckmeldung';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Knopf } from '@/ui/Knopf';

import {
  geraeuschemacher,
  type GeraeuschemacherAktion,
  type GeraeuschemacherZustand,
  neueMoeglich,
  vorschlaege,
} from '../logic';

type Props = RundenProps<GeraeuschemacherZustand, GeraeuschemacherAktion>;

const BUCHSTABEN = ['A', 'B'] as const;

/**
 * Geräuschemacher (DECISIONS.md „Geräuschemacher: Ablauf und Sonderfälle“): Der Geräuschemacher
 * bekommt das Handy, wählt geheim eines von 2 Geräuschen und macht es 30 Sekunden lang nach,
 * ohne Wörter. Wer es zuerst errät, tippt er an.
 */
export function GeraeuschemacherRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = geraeuschemacher.schritt(z);
  const am = schritt.offen[0];
  if (z.schritt === 'waehlen' && am) {
    return (
      <Reihum
        key={`gm-waehlen-${z.index}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        timerSchluessel={schritt.name}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Waehlen {...props} wer={am} />
      </Reihum>
    );
  }
  if ((z.schritt === 'raten' || z.schritt === 'wer') && am) {
    return (
      <Reihum
        key={`gm-raten-${z.index}`}
        spieler={spielerMitId(spieler, am)}
        geheim={false}
        timerMs={schritt.timerMs}
        timerSchluessel={schritt.name}
        festeZeit={schritt.festeZeit}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Raten {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="gm-aufloesung">
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Zwei Geräusche zur Wahl, dazu bis zu 3-mal „Neue Vorschläge“. */
function Waehlen({ zustand: z, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  // Lobby: Jeder hat sein eigenes Handy, „nicht hinschauen“ passt dort nicht (Lobby-Test 23.12.).
  const lobby = useLobbyZug();
  return (
    <Block testID="gm-waehlen">
      <Merkzettel
        fett={t('geraeuschemacher.waehlen')}
        text={t(lobby ? 'geraeuschemacher.waehlenTextLobby' : 'geraeuschemacher.waehlenText')}
      />
      {vorschlaege(z).map((b, i) => (
        <AntwortOption
          key={b.id}
          buchstabe={BUCHSTABEN[i] ?? String(i + 1)}
          text={b.begriff}
          richtig={false}
          falsch={false}
          disabled={false}
          onPress={() => senden({ typ: 'waehle', spieler: wer, wahl: i })}
          testID={`gm-vorschlag-${i}`}
        />
      ))}
      {neueMoeglich(z) ? (
        <Knopf
          titel={t('geraeuschemacher.neue', { anzahl: GERAEUSCHEMACHER.neueMax - z.neu })}
          art="zweit"
          onPress={() => senden({ typ: 'neueVorschlaege', spieler: wer })}
          testID="gm-neue"
        />
      ) : null}
    </Block>
  );
}

/**
 * Das Geräusch groß für den Geräuschemacher, darunter: Wer hat es zuerst erraten? Geht schon
 * während der 30 Sekunden.
 */
function Raten({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const [rater, setRater] = useState<SpielerId | null>(null);
  const begriff = z.gewaehlt;
  if (!begriff) return null;
  const andere = z.teilnehmer.filter((id) => id !== wer).map((id) => spielerMitId(spieler, id));
  return (
    <Block testID="gm-raten">
      <FrageKopf
        oben={t('geraeuschemacher.deinGeraeusch')}
        frage={begriff.begriff}
        unten={z.schritt === 'wer' ? t('geraeuschemacher.zeitUm') : t('geraeuschemacher.mach')}
        kompakt
        testID="gm-begriff"
      />
      <SpielerWahl
        spieler={andere}
        gewaehlt={rater}
        onWahl={setRater}
        beschriftung={t('geraeuschemacher.werFrage')}
        raster
        testID="gm-rater"
      />
      <Knopf
        titel={
          rater
            ? t('geraeuschemacher.erratenVon', { name: spielerMitId(spieler, rater).name })
            : t('geraeuschemacher.waehleRater')
        }
        deaktiviert={!rater}
        onPress={() => senden({ typ: 'erraten', spieler: wer, rater })}
        testID="gm-erraten"
      />
      <Knopf
        titel={t('geraeuschemacher.keiner')}
        art="zweit"
        onPress={() => senden({ typ: 'erraten', spieler: wer, rater: null })}
        testID="gm-keiner"
      />
    </Block>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const chips = z.ergebnis?.chips ?? {};
  const erraten = z.auftritte.filter((a) => a.rater).length;
  return (
    <Block testID="aufloesung">
      <ErgebnisKopf
        wert={t('geraeuschemacher.ende', { anzahl: erraten, gesamt: z.auftritte.length })}
        klein
      />
      <Zeilen>
        {z.teilnehmer.map((id) => {
          const p = spielerMitId(spieler, id);
          const teile: string[] = [];
          for (const a of z.auftritte) {
            if (a.macher === id) {
              const von = a.rater ? spielerMitId(spieler, a.rater).name : null;
              teile.push(
                `${t('geraeuschemacher.machte', { begriff: a.begriff.begriff })}, ${
                  von
                    ? t('geraeuschemacher.erraten', { name: von })
                    : t('geraeuschemacher.nichtErraten')
                }`,
              );
            }
            if (a.rater === id)
              teile.push(t('geraeuschemacher.geraten', { begriff: a.begriff.begriff }));
          }
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={teile.join(' · ') || undefined}
              mehrZeigen
              hinten={<ChipDelta betrag={chips[id] ?? 0} spieler={id} />}
              hervorgehoben={(chips[id] ?? 0) > 0}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}
