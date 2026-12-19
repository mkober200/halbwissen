import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { type AvatarWahl, NAME_MAX_ZEICHEN } from '@/einstellungen/schema';
import { setzeEinstellung, useEinstellung } from '@/einstellungen/store';
import { FIGUR_IDS } from '@/ui/avatare/figuren';
import { Avatar, AVATAR_FARB_IDS, avatarFarbe } from '@/ui/Avatar';
import { Schrift } from '@/ui/Schrift';
import { SYMBOL_GEWICHT, symbol } from '@/ui/symbole';
import { useTheme } from '@/ui/theme';
import { abstand, radius, schriftfamilie, schriftgroesse, TIPPFLAECHE_MIN } from '@/ui/tokens';
import { useSchriftFaktor } from '@/ui/zugang';

/** Noch nichts gewählt: eine zufällige Figur, damit man in einem Tipp fertig ist (DECISIONS.md). */
export function zufallsAvatar(): AvatarWahl {
  return {
    figur: Math.floor(Math.random() * FIGUR_IDS.length),
    farbe: Math.floor(Math.random() * AVATAR_FARB_IDS.length),
  };
}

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

type Props = {
  entwurf: ProfilEntwurf;
  setName: (name: string) => void;
  setAvatar: (avatar: AvatarWahl) => void;
};

/** Name und Avatar wählen (SPEC 11, 15.1). Wird im Onboarding und in den Einstellungen genutzt. */
export function ProfilEditor({ entwurf, setName, setAvatar }: Props) {
  const { t } = useTranslation();
  const { farben } = useTheme();
  const faktor = useSchriftFaktor();
  const { name, avatar } = entwurf;
  const Haken = symbol.haken;

  return (
    <View style={styles.ganz}>
      <View style={styles.vorschau}>
        <Avatar wahl={avatar} groesse={136} />
      </View>

      <View style={styles.feld}>
        <Schrift art="textFett" nativeID="profil-name">
          {t('profil.name')}
        </Schrift>
        <TextInput
          value={name}
          onChangeText={(text) => setName(text.slice(0, NAME_MAX_ZEICHEN))}
          maxLength={NAME_MAX_ZEICHEN}
          accessibilityLabel={t('profil.name')}
          accessibilityLabelledBy="profil-name"
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
          testID="profil-name"
          style={[
            styles.eingabe,
            {
              borderColor: farben.text,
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

      <View style={styles.feld}>
        <Schrift art="textFett" accessibilityRole="header">
          {t('profil.figur')}
        </Schrift>
        <View style={styles.raster} accessibilityRole="radiogroup">
          {FIGUR_IDS.map((id, index) => {
            const gewaehlt = avatar.figur === index;
            return (
              <Pressable
                key={id}
                accessibilityRole="radio"
                accessibilityState={{ checked: gewaehlt }}
                accessibilityLabel={t(`avatar.figur.${id}`)}
                onPress={() => setAvatar({ ...avatar, figur: index })}
                testID={`figur-${id}`}
                style={[styles.figur, { borderColor: gewaehlt ? farben.text : 'transparent' }]}
              >
                <Avatar
                  wahl={{ figur: index, farbe: avatar.farbe }}
                  groesse={64}
                  beschriftung={t(`avatar.figur.${id}`)}
                />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.feld}>
        <Schrift art="textFett" accessibilityRole="header">
          {t('profil.farbe')}
        </Schrift>
        <View style={styles.farben} accessibilityRole="radiogroup">
          {AVATAR_FARB_IDS.map((id, index) => {
            const gewaehlt = avatar.farbe === index;
            return (
              <Pressable
                key={id}
                accessibilityRole="radio"
                accessibilityState={{ checked: gewaehlt }}
                accessibilityLabel={t(`avatar.farbe.${id}`)}
                onPress={() => setAvatar({ ...avatar, farbe: index })}
                testID={`farbe-${id}`}
                style={[
                  styles.farbe,
                  {
                    backgroundColor: avatarFarbe(farben, index),
                    borderColor: gewaehlt ? farben.text : farben.flaeche,
                  },
                ]}
              >
                {gewaehlt ? (
                  <Haken size={24} color={farben.flaeche} weight={SYMBOL_GEWICHT} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ganz: { gap: abstand.l, width: '100%' },
  vorschau: { alignItems: 'center' },
  feld: { gap: abstand.s },
  eingabe: {
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    borderWidth: 2,
    borderRadius: radius.karte,
    paddingHorizontal: abstand.m,
    fontFamily: schriftfamilie.titel,
  },
  raster: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: abstand.s,
    justifyContent: 'space-between',
  },
  figur: {
    borderWidth: 3,
    borderRadius: radius.karte,
    padding: 2,
  },
  farben: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: abstand.s,
    justifyContent: 'space-between',
  },
  farbe: {
    width: TIPPFLAECHE_MIN,
    height: TIPPFLAECHE_MIN,
    borderRadius: TIPPFLAECHE_MIN / 2,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
