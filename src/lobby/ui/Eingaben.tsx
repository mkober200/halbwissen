/** Eingabefelder der Lobby: der eigene Name und der 4-stellige Raum-Code (SPEC 3.3). */
import { type default as React, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { NAME_MAX_ZEICHEN } from '@/einstellungen/schema';
import { Schrift } from '@/ui/Schrift';
import { useTheme } from '@/ui/theme';
import {
  abstand,
  kante,
  kraeftigerRand,
  radius,
  schriftfamilie,
  schriftgroesse,
  TIPPFLAECHE_MIN,
} from '@/ui/tokens';
import { useSchriftFaktor } from '@/ui/zugang';

import { bereinigeCode, CODE_LAENGE } from '../code';

/** Der Name, unter dem man im Raum erscheint; vorbelegt mit dem aus dem Profil. */
export function NameFeld({ wert, onAendern }: { wert: string; onAendern: (name: string) => void }) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const faktor = useSchriftFaktor();
  return (
    <TextInput
      value={wert}
      onChangeText={(text) => onAendern(text.slice(0, NAME_MAX_ZEICHEN))}
      maxLength={NAME_MAX_ZEICHEN}
      placeholder={t('profil.name')}
      placeholderTextColor={farben.textGedaempft}
      accessibilityLabel={t('profil.name')}
      autoCapitalize="words"
      autoCorrect={false}
      returnKeyType="done"
      testID="lobby-name"
      style={[
        styles.name,
        {
          borderColor: kraeftigerRand[modus],
          backgroundColor: farben.flaeche,
          color: farben.text,
          fontSize: schriftgroesse.ueberschrift * faktor,
        },
      ]}
    />
  );
}

/**
 * Der Raum-Code als vier große Kästchen. Getippt wird in ein unsichtbares Feld darüber; was nicht
 * im Code-Alphabet steht, fällt weg. Ein eingefügter Einladungslink wird zum Code.
 */
export function CodeFeld({ wert, onAendern }: { wert: string; onAendern: (code: string) => void }) {
  const { t } = useTranslation();
  const { farben, modus } = useTheme();
  const feld = useRef<React.ComponentRef<typeof TextInput>>(null);
  const zeichen = Array.from({ length: CODE_LAENGE }, (_, i) => wert[i] ?? '');
  return (
    <Pressable onPress={() => feld.current?.focus()} style={styles.code} testID="lobby-code-feld">
      {zeichen.map((z, i) => (
        <View
          key={i}
          style={[
            styles.kaestchen,
            {
              backgroundColor: farben.flaeche,
              borderColor: i === wert.length ? farben.akzent : kraeftigerRand[modus],
            },
          ]}
        >
          <Schrift art="logo">{z}</Schrift>
        </View>
      ))}
      <TextInput
        ref={feld}
        value={wert}
        onChangeText={(text) => onAendern(bereinigeCode(text))}
        accessibilityLabel={t('lobby.code')}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        autoFocus
        returnKeyType="done"
        testID="lobby-code"
        caretHidden
        style={styles.unsichtbar}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  name: {
    minHeight: TIPPFLAECHE_MIN + abstand.s,
    borderWidth: 2.5,
    borderBottomWidth: kante.kachel + 1,
    borderRadius: radius.karte,
    paddingHorizontal: abstand.m,
    fontFamily: schriftfamilie.titelExtra,
  },
  code: { flexDirection: 'row', justifyContent: 'center', gap: abstand.s },
  kaestchen: {
    width: 64,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderBottomWidth: kante.kachel + 1,
    borderRadius: radius.karte,
  },
  // Das Feld liegt über den Kästchen, damit ein Tipp die Tastatur öffnet; man sieht es nicht.
  unsichtbar: { ...StyleSheet.absoluteFill, opacity: 0.01, color: 'transparent' },
});
