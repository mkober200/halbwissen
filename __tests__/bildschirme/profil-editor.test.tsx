import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { ProfilEditor, REITER } from '@/bildschirme/ProfilEditor';
import { AVATAR_TEIL_IDS, AVATAR_TEILE, type AvatarWahl, leseAvatar } from '@/engine/avatar';

const START = leseAvatar({ figur: 0, farbe: 0 })!;
let stand: AvatarWahl = START;

function Probe() {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<AvatarWahl>(START);
  stand = avatar;
  return <ProfilEditor entwurf={{ name, avatar }} setName={setName} setAvatar={setAvatar} />;
}

describe('Figur bauen', () => {
  it('bietet jedes Teil der Figur in genau einem Reiter an', () => {
    const teile = REITER.flatMap((r) => [...r.teile]);
    expect([...teile].sort()).toEqual([...AVATAR_TEIL_IDS, 'sommersprossen'].sort());
  });

  it('zeigt alle Möglichkeiten und ändert genau das angetippte Teil', async () => {
    await render(<Probe />);
    for (const reiter of REITER) {
      await fireEvent.press(screen.getByTestId(`reiter-${reiter.id}`));
      for (const teil of reiter.teile) {
        if (teil === 'sommersprossen') {
          await fireEvent.press(screen.getByTestId('teil-sommersprossen-1'));
          expect(stand.sommersprossen).toBe(true);
          await fireEvent.press(screen.getByTestId('teil-sommersprossen-0'));
          expect(stand.sommersprossen).toBe(false);
          continue;
        }
        for (let i = 0; i < AVATAR_TEILE[teil]; i++) {
          const vorher = stand;
          await fireEvent.press(screen.getByTestId(`teil-${teil}-${i}`));
          expect(stand).toEqual({ ...vorher, [teil]: i });
        }
      }
    }
    // Tippt jedes einzelne Teil an (über 100 Mal neu zeichnen): Auf langsamen Rechnern dauert
    // das länger als die üblichen 5 Sekunden.
  }, 30_000);

  it('markiert die gewählte Möglichkeit', async () => {
    await render(<Probe />);
    await fireEvent.press(screen.getByTestId('teil-frisur-7'));
    expect(screen.getByTestId('teil-frisur-7')).toBeChecked();
    expect(screen.getByTestId('teil-frisur-6')).not.toBeChecked();
  });

  it('würfelt mit „Zufall“ eine neue, gültige Figur', async () => {
    await render(<Probe />);
    const bilder = new Set<string>();
    for (let i = 0; i < 12; i++) {
      await fireEvent.press(screen.getByTestId('profil-zufall'));
      expect(leseAvatar(stand)).toEqual(stand);
      bilder.add(JSON.stringify(stand));
    }
    expect(bilder.size).toBeGreaterThan(6);
  });

  it('kürzt den Namen auf 16 Zeichen', async () => {
    await render(<Probe />);
    await fireEvent.changeText(screen.getByTestId('profil-name'), 'x'.repeat(30));
    expect(screen.getByTestId('profil-name').props.value).toHaveLength(16);
    expect(screen.getByText('16 von 16 Zeichen')).toBeOnTheScreen();
  });
});
