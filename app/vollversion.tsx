import type { Icon } from 'phosphor-react-native';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ZUSATZPAKETE, type Zusatzpaket } from '@/entitlements';
import { beispielFrage } from '@/entitlements/beispiele';
import {
  kaufDienst,
  kaufeMitFrist,
  nimmProbeKaufZurueck,
  stelleWiederHerMitFrist,
  type KaufErgebnis,
  useVollversion,
} from '@/kauf';
import { Bildschirm } from '@/ui/Bildschirm';
import { Karte } from '@/ui/Karte';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { paketSymbol, SYMBOL_GEWICHT, vollversionSymbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  akzentFlaeche,
  type Flaechenfarbe,
  goldFlaeche,
  kraeftigerRand,
  neutralFlaeche,
  radius,
  saeulenFlaeche,
  textAufFlaeche,
  textAufGold,
} from '@/ui/tokens';

/** „Nach Mitternacht“ gibt es nur mit 18+, darum steht es am Ende der Liste. */
const PAKETE_SICHTBAR = [...ZUSATZPAKETE].sort(
  (a, b) => Number(a === 'mitternacht') - Number(b === 'mitternacht'),
);

/** Kachelfarben reihum aus den Säulenfarben, „Nach Mitternacht“ dunkel. */
const KACHEL_FARBEN: readonly Flaechenfarbe[] = [
  saeulenFlaeche.wissen,
  saeulenFlaeche.soziales,
  saeulenFlaeche.skill,
  saeulenFlaeche.bluff,
  akzentFlaeche,
];

type Meldung =
  Exclude<KaufErgebnis, 'gekauft' | 'abgebrochen'> | 'wiederhergestellt' | 'nichtsGefunden';

type Vorteil = { symbol: Icon; titel: string; text: string; farbe: Flaechenfarbe };

/**
 * Vollversion (DECISIONS.md „Werbung und Vollversion zum Start“, „Zusatzpakete der Vollversion“,
 * „Insider-Paket: eigene Fragen der Runde“, „Partielänge: 6, 8 oder 10 Runden, frei mit
 * Vollversion“, „Vorschau der Vollversion“): eine anschauliche Vorschau mit allem, was der
 * einmalige Kauf bringt, und dem Kaufen-Knopf. Alle Spiele sind auch ohne Kauf dabei. Chips
 * kann man nie kaufen.
 */
export default function Vollversion() {
  const { t } = useTranslation();
  const vollversion = useVollversion();
  const [preis, setPreis] = useState<string | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [meldung, setMeldung] = useState<Meldung | null>(null);
  // Die Meldung steht beim Knopf, der sie ausgelöst hat (sonst sieht man sie nicht).
  const [meldungBei, setMeldungBei] = useState<'kauf' | 'wiederherstellen'>('kauf');
  const probe = kaufDienst().art === 'probe';

  useEffect(() => {
    let aktiv = true;
    void kaufDienst()
      .preis()
      .then((p) => {
        if (aktiv) setPreis(p);
      });
    return () => {
      aktiv = false;
    };
  }, []);

  const kaufen = async () => {
    setLaeuft(true);
    setMeldung(null);
    setMeldungBei('kauf');
    const ergebnis = await kaufeMitFrist(kaufDienst());
    setLaeuft(false);
    if (ergebnis === 'fehler' || ergebnis === 'ausstehend') setMeldung(ergebnis);
  };

  const wiederherstellen = async () => {
    setLaeuft(true);
    setMeldung(null);
    setMeldungBei('wiederherstellen');
    const hat = await stelleWiederHerMitFrist(kaufDienst());
    setLaeuft(false);
    setMeldung(hat === null ? 'fehler' : hat ? 'wiederhergestellt' : 'nichtsGefunden');
  };

  const vorteile: Vorteil[] = [
    {
      symbol: vollversionSymbol.werbung,
      titel: t('vollversion.werbungTitel'),
      text: t('vollversion.werbungText'),
      farbe: akzentFlaeche,
    },
    {
      symbol: vollversionSymbol.pakete,
      titel: t('vollversion.paketeVorteilTitel', { anzahl: ZUSATZPAKETE.length }),
      text: t('vollversion.paketeVorteilText'),
      farbe: saeulenFlaeche.wissen,
    },
    {
      symbol: vollversionSymbol.offline,
      titel: t('vollversion.offlineTitel'),
      text: t('vollversion.offlineText'),
      farbe: saeulenFlaeche.skill,
    },
    {
      symbol: vollversionSymbol.eigeneFragen,
      titel: t('vollversion.eigeneTitel'),
      text: t('vollversion.eigeneText'),
      farbe: saeulenFlaeche.soziales,
    },
    {
      symbol: vollversionSymbol.runden,
      titel: t('vollversion.rundenTitel'),
      text: t('vollversion.rundenText'),
      farbe: saeulenFlaeche.skill,
    },
    {
      symbol: vollversionSymbol.spiele,
      titel: t('vollversion.spieleTitel'),
      text: t('vollversion.spieleText'),
      farbe: saeulenFlaeche.bluff,
    },
  ];

  const meldungText = meldung ? (
    <Schrift mittig accessibilityLiveRegion="polite" testID="vollversion-meldung">
      {t(`vollversion.${meldung}`)}
    </Schrift>
  ) : null;

  return (
    <Bildschirm
      titel={t('vollversion.titel')}
      onZurueck={() => router.back()}
      testID="vollversion"
      unten={
        vollversion ? null : (
          <View style={styles.unten}>
            {meldung && meldungBei === 'kauf' ? meldungText : null}
            <Knopf
              titel={
                laeuft
                  ? t('vollversion.laedt')
                  : preis
                    ? t('vollversion.kaufen', { preis })
                    : t('vollversion.kaufenOhnePreis')
              }
              deaktiviert={laeuft}
              onPress={() => void kaufen()}
              testID="vollversion-kaufen"
            />
          </View>
        )
      }
    >
      <Kopf vollversion={vollversion} preis={preis} />

      <View style={styles.liste}>
        {vorteile.map((v) => (
          <VorteilZeile key={v.titel} {...v} />
        ))}
      </View>

      <EigeneFrageBeispiel />

      <Schrift art="ueberschrift" accessibilityRole="header">
        {t('vollversion.paketeTitel')}
      </Schrift>
      <View style={styles.raster} testID="vollversion-pakete">
        {PAKETE_SICHTBAR.map((paket, i) => (
          <PaketKachel
            key={paket}
            paket={paket}
            farbe={
              paket === 'mitternacht'
                ? neutralFlaeche
                : (KACHEL_FARBEN[i % KACHEL_FARBEN.length] as Flaechenfarbe)
            }
          />
        ))}
      </View>

      <Karte style={styles.karte}>
        <Schrift>{t('vollversion.vorteilEinmal')}</Schrift>
        <Schrift gedaempft>{t('vollversion.lobbyHinweis')}</Schrift>
        <Schrift gedaempft>{t('vollversion.vorteilSpiele')}</Schrift>
      </Karte>

      {probe ? (
        <Schrift art="klein" gedaempft mittig>
          {t('vollversion.probeHinweis')}
        </Schrift>
      ) : null}

      <Knopf
        art="text"
        titel={t('vollversion.wiederherstellen')}
        deaktiviert={laeuft}
        onPress={() => void wiederherstellen()}
        testID="vollversion-wiederherstellen"
      />
      {meldung && meldungBei === 'wiederherstellen' ? meldungText : null}
      {probe && vollversion && nimmProbeKaufZurueck ? (
        <Knopf
          art="text"
          titel={t('vollversion.probeZuruecknehmen')}
          onPress={nimmProbeKaufZurueck}
          testID="vollversion-probe-zurueck"
        />
      ) : null}
    </Bildschirm>
  );
}

/** Große rote Karte oben: was es ist und was es kostet. */
function Kopf({ vollversion, preis }: { vollversion: boolean; preis: string | null }) {
  const { t } = useTranslation();
  return (
    <View
      style={[
        styles.kopf,
        { backgroundColor: akzentFlaeche.basis, borderBottomColor: akzentFlaeche.kante },
      ]}
    >
      <View style={[styles.schild, { backgroundColor: goldFlaeche.basis }]}>
        <Schrift art="etikett" farbe={textAufGold}>
          {vollversion
            ? t('vollversion.schildGekauft')
            : preis
              ? t('vollversion.schild', { preis })
              : t('vollversion.schildOhnePreis')}
        </Schrift>
      </View>
      <Schrift art="titel" farbe={textAufFlaeche} mittig accessibilityRole="header">
        {vollversion ? t('vollversion.gekauft') : t('vollversion.ueberschrift')}
      </Schrift>
      <Schrift farbe={textAufFlaeche} mittig>
        {vollversion ? t('vollversion.gekauftText') : t('vollversion.untertitel')}
      </Schrift>
    </View>
  );
}

function VorteilZeile({ symbol: Symbol, titel, text, farbe }: Vorteil) {
  return (
    <Karte style={styles.vorteil}>
      <View style={[styles.feld, { backgroundColor: farbe.basis, borderBottomColor: farbe.kante }]}>
        <Symbol size={26} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
      </View>
      <View style={styles.vorteilText}>
        <Schrift art="textFett">{titel}</Schrift>
        <Schrift gedaempft>{text}</Schrift>
      </View>
    </Karte>
  );
}

/** So sieht eine eigene Frage in der Partie aus: eine kleine Fragekarte mit Schild. */
function EigeneFrageBeispiel() {
  const { t } = useTranslation();
  const { modus } = useTheme();
  return (
    <View style={styles.beispiel}>
      <Schrift art="etikett" gedaempft>
        {t('vollversion.beispielTitel')}
      </Schrift>
      <Karte style={[styles.beispielKarte, { borderColor: kraeftigerRand[modus] }]}>
        <View
          style={[
            styles.schild,
            styles.schildLinks,
            { backgroundColor: saeulenFlaeche.soziales.basis },
          ]}
        >
          <Schrift art="etikett" farbe={textAufFlaeche}>
            {t('vollversion.beispielEtikett')}
          </Schrift>
        </View>
        <Schrift art="ueberschrift">{t('eigeneFragen.beispiel_werVonUns')}</Schrift>
      </Karte>
    </View>
  );
}

function PaketKachel({ paket, farbe }: { paket: Zusatzpaket; farbe: Flaechenfarbe }) {
  const { t } = useTranslation();
  const Symbol = paketSymbol[paket];
  const frage = beispielFrage(paket);
  return (
    <View
      style={[styles.kachel, { backgroundColor: farbe.basis, borderBottomColor: farbe.kante }]}
      testID={`vollversion-paket-${paket}`}
    >
      <Symbol size={28} color={textAufFlaeche} weight={SYMBOL_GEWICHT} />
      <Schrift art="textFett" farbe={textAufFlaeche}>
        {t(`vollversion.pakete.${paket}`)}
      </Schrift>
      <Schrift art="klein" farbe={textAufFlaeche}>
        {frage ?? t('vollversion.nurAb18')}
      </Schrift>
    </View>
  );
}

const styles = StyleSheet.create({
  unten: { gap: abstand.s },
  kopf: {
    borderRadius: radius.gross,
    borderBottomWidth: 6,
    padding: abstand.l,
    gap: abstand.s,
    alignItems: 'center',
  },
  schild: {
    borderRadius: radius.klein,
    paddingHorizontal: abstand.s,
    paddingVertical: abstand.xs,
    alignSelf: 'center',
  },
  schildLinks: { alignSelf: 'flex-start' },
  liste: { gap: abstand.s },
  vorteil: { flexDirection: 'row', alignItems: 'center', gap: abstand.m, padding: abstand.m },
  vorteilText: { flex: 1, gap: abstand.xs },
  feld: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  beispiel: { gap: abstand.s },
  beispielKarte: { padding: abstand.m, gap: abstand.s, borderWidth: 2.5 },
  raster: { flexDirection: 'row', flexWrap: 'wrap', gap: abstand.s },
  kachel: {
    width: '48.5%',
    minHeight: 150,
    borderRadius: radius.kachel,
    borderBottomWidth: 4,
    padding: abstand.m,
    gap: abstand.xs,
  },
  karte: { padding: abstand.m, gap: abstand.s },
});
