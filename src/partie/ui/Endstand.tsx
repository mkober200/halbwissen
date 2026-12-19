import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { PartieZustand } from '@/engine/partie';
import { Avatar } from '@/ui/Avatar';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';
import { symbol } from '@/ui/symbole';
import { abstand } from '@/ui/tokens';
import { spielerMitId } from './gemeinsam';
import { Rangliste } from './Rangliste';

/** Endstand (SPEC 4.5): Sieger groß, Rangliste, „Revanche“ und „Zum Start“. */
export function Endstand({
  zustand: z,
  onRevanche,
  onZumStart,
}: {
  zustand: PartieZustand;
  onRevanche: () => void;
  onZumStart: () => void;
}) {
  const { t } = useTranslation();
  const plaetze = z.endstand ?? [];
  const sieger = plaetze
    .filter((p) => p.platz === 1)
    .map((p) => spielerMitId(z.spieler, p.spieler));
  return (
    <View style={styles.block} testID="endstand">
      <Schrift art="etikett" gedaempft>
        {t('partie.endstand')}
      </Schrift>
      <View style={styles.sieger}>
        <View style={styles.avatare}>
          {sieger.map((s) => (
            <Avatar key={s.id} wahl={s.avatar} groesse={sieger.length > 1 ? 88 : 120} />
          ))}
        </View>
        <Schrift art="titel" mittig accessibilityRole="header" testID="sieger">
          {sieger.length > 1
            ? t('partie.geteilterSieg', { namen: sieger.map((s) => s.name).join(' & ') })
            : t('partie.gewinnt', { name: sieger[0]?.name ?? '' })}
        </Schrift>
      </View>
      <Rangliste
        eintraege={plaetze.map((p) => ({
          spieler: spielerMitId(z.spieler, p.spieler),
          platz: p.platz,
        }))}
        hervorheben={new Set(sieger.map((s) => s.id))}
      />
      <Knopf
        titel={t('partie.revanche')}
        symbol={symbol.revanche}
        onPress={onRevanche}
        testID="revanche"
      />
      <Knopf
        art="zweit"
        titel={t('partie.zumStart')}
        symbol={symbol.zumStart}
        onPress={onZumStart}
        testID="zum-start"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: abstand.m },
  sieger: { alignItems: 'center', gap: abstand.m, paddingVertical: abstand.m },
  avatare: { flexDirection: 'row', gap: abstand.m },
});
