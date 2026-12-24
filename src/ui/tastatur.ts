import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/** Ist die Bildschirmtastatur gerade offen? */
export function useTastaturOffen(): boolean {
  const [offen, setOffen] = useState(false);
  useEffect(() => {
    const zeigen = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const weg = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const abos = [
      Keyboard.addListener(zeigen, () => setOffen(true)),
      Keyboard.addListener(weg, () => setOffen(false)),
    ];
    return () => abos.forEach((abo) => abo.remove());
  }, []);
  return offen;
}
