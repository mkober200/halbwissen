import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { NAME_MAX_ZEICHEN } from '@/einstellungen/schema';
import { setzeEinstellung, useEinstellung } from '@/einstellungen/store';
import { AVATAR_TEILE, type AvatarTeil, type AvatarWahl, zufallsAvatar } from '@/engine/avatar';
import { Avatar, avatarFarbe } from '@/ui/Avatar';
import { AUGENFARBE, HAAR, HAUT, OBERTEILFARBE } from '@/ui/avatare/mensch';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  gewaehltFlaeche,
  kante,
  kraeftigerRand,
  radius,
  schriftfamilie,
  schriftgroesse,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { useSchriftFaktor } from '@/ui/zugang';
import { Taste } from '@/ui/Taste';

export { zufallsAvatar };

export type ProfilEntwurf = { name: string; avatar: AvatarWahl };

/** Speichert Name (ohne Leerzeichen am Rand) und Avatar dauerhaft. */
export async function speichereProfil({ name, avatar }: ProfilEntwurf): Promise<void> {
  await setzeEinstellung('name', name.trim());
  await setzeEinstellung('avatar', avatar);
}

/** Zustand des Editors, vorbelegt mit den gespeicherten Werten. */
export function useProfilEntwurf() {
  const gespeicherterName = useEinstellung('name');
  const gespeicherterAvatar = useEinstellung('avatar');
  const [name, setName] = useState(gespeicherterName);
  const [avatar, setAvatar] = useState<AvatarWahl>(() => gespeicherterAvatar ?? zufallsAvatar());
  return { entwurf: { name, avatar }, setName, setAvatar };
}

/** Die Reiter des Baukastens und welche Teile jeder zeigt (DECISIONS.md). */
export const REITER = [
  { id: 'haut', teile: ['haut', 'sommersprossen'] },
  { id: 'frisur', teile: ['frisur', 'haarfarbe'] },
  { id: 'gesicht', teile: ['augen', 'augenfarbe', 'bart'] },
  { id: 'extras', teile: ['extra'] },
  { id: 'kleidung', teile: ['oberteil', 'oberteilFarbe', 'farbe'] },
] as const;
type ReiterId = (typeof REITER)[number]['id'];
type Teil = AvatarTeil | 'sommersprossen';

/** Teile, die man als Farbe wählt statt als Bild. */
const FARBTEILE = new Set<Teil>(['haut', 'haarfarbe', 'augenfarbe', 'oberteilFarbe', 'farbe']);

type Props = {
  entwurf: ProfilEntwurf;
  setName: (name: string) => void;
  setAvatar: (avatar: AvatarWahl) => void;
};

/**
 * Name eingeben und die eigene Figur bauen (SPEC 11, 15.1, DECISIONS.md „Menschliche Figuren zum
 * Selbstbauen“). Wird im Onboarding, in den Einstellungen und für neue Mitspieler genutzt.
 * Die Vorschau zeigt immer das normale Gesicht.
 */
export function ProfilEditor({ entwurf, setName, setAvatar }: Props) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const faktor = useSchriftFaktor();
  const [reiter, setReiter] = useState<ReiterId>('frisur');
  const { name, avatar } = entwurf;
  const Wuerfel = symbol.wuerfel;
  const rand = kraeftigerRand[modus];
  const aktiv = REITER.find((r) => r.id === reiter) ?? REITER[0];

  return (
    <View style={styles.ganz}>
      <View style={styles.vorschau}>
        <Avatar wahl={avatar} groesse={148} testID="profil-vorschau" />
        <Taste
          accessibilityRole="button"
          accessibilityLabel={t('profil.zufallBeschriftung')}
          onPress={() => setAvatar(zufallsAvatar())}
          testID="profil-zufall"
          style={[styles.zufall, { backgroundColor: farben.flaeche, borderColor: rand }]}
        >
          <Wuerfel size={22} color={farben.text} weight="fill" />
          <Schrift art="textFett">{t('profil.zufall')}</Schrift>
        </Taste>
      </View>

      <View style={styles.feld}>
        <TextInput
          value={name}
          onChangeText={(text) => setName(text.slice(0, NAME_MAX_ZEICHEN))}
          maxLength={NAME_MAX_ZEICHEN}
          placeholder={t('profil.name')}
          placeholderTextColor={farben.textGedaempft}
          accessibilityLabel={t('profil.name')}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
          testID="profil-name"
          style={[
            styles.eingabe,
            {
              borderColor: rand,
              backgroundColor: farben.flaeche,
              color: farben.text,
              fontSize: schriftgroesse.ueberschrift * faktor,
            },
          ]}
        />
        <Schrift art="klein" gedaempft>
          {t('profil.zeichen', { anzahl: name.length, max: NAME_MAX_ZEICHEN })}
        </Schrift>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.reiterLeiste}
        contentContainerStyle={styles.reiter}
        accessibilityRole="tablist"
      >
        {REITER.map((r) => {
          const an = r.id === reiter;
          return (
            <Taste
              sofort={false}
              key={r.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: an }}
              onPress={() => setReiter(r.id)}
              testID={`reiter-${r.id}`}
              style={[
                styles.reiterKnopf,
                an
                  ? { backgroundColor: farben.text, borderColor: farben.text }
                  : { backgroundColor: farben.flaeche, borderColor: farben.linien },
              ]}
            >
              <Schrift art="textFett" farbe={an ? farben.hintergrund : farben.text}>
                {t(`profil.reiter.${r.id}`)}
              </Schrift>
            </Taste>
          );
        })}
      </ScrollView>

      {aktiv.teile.map((teil) => (
        <View key={teil} style={styles.feld}>
          <Schrift art="etikett" gedaempft accessibilityRole="header">
            {t(`profil.teil.${teil}`)}
          </Schrift>
          <TeilWahl teil={teil} avatar={avatar} setAvatar={setAvatar} />
        </View>
      ))}
    </View>
  );
}

function farbeVon(teil: Teil, index: number, hintergruende: (i: number) => string): string {
  switch (teil) {
    case 'haut':
      return HAUT[index][0];
    case 'haarfarbe':
      return HAAR[index][0];
    case 'augenfarbe':
      return AUGENFARBE[index];
    case 'oberteilFarbe':
      return OBERTEILFARBE[index][0];
    default:
      return hintergruende(index);
  }
}

/** Die Möglichkeiten eines Teils: Farben als Kreise, alles andere als kleine Vorschau der Figur. */
function TeilWahl({
  teil,
  avatar,
  setAvatar,
}: {
  teil: Teil;
  avatar: AvatarWahl;
  setAvatar: (avatar: AvatarWahl) => void;
}) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const Haken = symbol.haken;
  const name = t(`profil.teil.${teil}`);

  if (teil === 'sommersprossen') {
    return (
      <View style={styles.kacheln} accessibilityRole="radiogroup" accessibilityLabel={name}>
        {[false, true].map((mit) => (
          <Kachel
            key={String(mit)}
            gewaehlt={avatar.sommersprossen === mit}
            beschriftung={t(mit ? 'profil.mit' : 'profil.ohne')}
            onPress={() => setAvatar({ ...avatar, sommersprossen: mit })}
            testID={`teil-sommersprossen-${mit ? 1 : 0}`}
          >
            <Avatar wahl={{ ...avatar, sommersprossen: mit }} groesse={56} ohneKreis />
          </Kachel>
        ))}
      </View>
    );
  }

  const anzahl = AVATAR_TEILE[teil];
  const liste = Array.from({ length: anzahl }, (_, i) => i);
  const beschriftung = (i: number) => t('profil.wahl', { teil: name, nummer: i + 1, anzahl });

  if (FARBTEILE.has(teil)) {
    return (
      <View style={styles.farben} accessibilityRole="radiogroup" accessibilityLabel={name}>
        {liste.map((i) => {
          const gewaehlt = avatar[teil] === i;
          return (
            <Taste
              key={i}
              accessibilityRole="radio"
              accessibilityState={{ checked: gewaehlt }}
              accessibilityLabel={beschriftung(i)}
              onPress={() => setAvatar({ ...avatar, [teil]: i })}
              testID={`teil-${teil}-${i}`}
              style={styles.farbTipp}
            >
              <View
                style={[
                  styles.farbe,
                  {
                    backgroundColor: farbeVon(teil, i, (n) => avatarFarbe(farben, n)),
                    borderColor: gewaehlt ? farben.akzent : kraeftigerRand[modus],
                  },
                  gewaehlt && styles.farbeGewaehlt,
                ]}
              >
                {gewaehlt ? (
                  <View style={[styles.haken, { backgroundColor: farben.akzent }]}>
                    <Haken size={14} color={farben.flaeche} weight={SYMBOL_GEWICHT} />
                  </View>
                ) : null}
              </View>
            </Taste>
          );
        })}
      </View>
    );
  }

  return (
    <View style={styles.kacheln} accessibilityRole="radiogroup" accessibilityLabel={name}>
      {liste.map((i) => (
        <Kachel
          key={i}
          gewaehlt={avatar[teil] === i}
          beschriftung={beschriftung(i)}
          onPress={() => setAvatar({ ...avatar, [teil]: i })}
          testID={`teil-${teil}-${i}`}
        >
          <Avatar wahl={{ ...avatar, [teil]: i }} groesse={56} ohneKreis />
        </Kachel>
      ))}
    </View>
  );
}

function Kachel({
  gewaehlt,
  beschriftung,
  onPress,
  testID,
  children,
}: {
  gewaehlt: boolean;
  beschriftung: string;
  onPress: () => void;
  testID: string;
  children: React.ReactNode;
}) {
  const { farben, modus } = useTheme();
  return (
    <View style={styles.zelle}>
      <Taste
        accessibilityRole="radio"
        accessibilityState={{ checked: gewaehlt }}
        accessibilityLabel={beschriftung}
        onPress={onPress}
        testID={testID}
        style={[
          styles.kachel,
          gewaehlt
            ? { backgroundColor: gewaehltFlaeche[modus], borderColor: farben.akzent }
            : { backgroundColor: farben.flaeche, borderColor: farben.linien },
          gewaehlt && styles.kachelGewaehlt,
        ]}
      >
        {children}
      </Taste>
    </View>
  );
}

const styles = StyleSheet.create({
  ganz: { gap: abstand.m, width: '100%' },
  vorschau: { alignItems: 'center', gap: abstand.s },
  zufall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: abstand.s,
    minHeight: TIPPFLAECHE_MIN,
    paddingHorizontal: abstand.m,
    borderWidth: 2.5,
    borderBottomWidth: kante.kachel + 1,
    borderRadius: TIPPFLAECHE_MIN / 2,
  },
  feld: { gap: abstand.s },
  eingabe: {
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    borderWidth: 2.5,
    borderBottomWidth: kante.kachel + 1,
    borderRadius: radius.karte,
    paddingHorizontal: abstand.m,
    fontFamily: schriftfamilie.titelExtra,
  },
  reiterLeiste: { marginHorizontal: -abstand.l, flexGrow: 0 },
  reiter: { gap: abstand.s, paddingHorizontal: abstand.l },
  reiterKnopf: {
    minHeight: TIPPFLAECHE_MIN,
    paddingHorizontal: abstand.m,
    borderRadius: TIPPFLAECHE_MIN / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kacheln: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -abstand.xs },
  zelle: { width: '25%', padding: abstand.xs },
  kachel: {
    height: 72,
    borderWidth: 2,
    borderBottomWidth: kante.kachel,
    borderRadius: radius.karte,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kachelGewaehlt: { borderWidth: 3, borderBottomWidth: kante.kachel + 1 },
  farben: { flexDirection: 'row', flexWrap: 'wrap', gap: abstand.xs },
  farbTipp: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    alignItems: 'center',
    justifyContent: 'center',
  },
  farbe: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  farbeGewaehlt: { width: 44, height: 44, borderRadius: 22, borderWidth: 4 },
  haken: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
