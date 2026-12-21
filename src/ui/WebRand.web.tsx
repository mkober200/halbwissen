/**
 * Sicherer Rand in der Web-App (DECISIONS.md „Web-App für Handys ohne App Store“).
 *
 * Vom Home-Bildschirm reicht die Seite unter die Statusleiste. react-native-safe-area-context
 * misst den Rand im Browser mit der alten Schreibweise `constant()`, sobald Safari sie noch
 * kennt; neuere iPhones liefern damit 0, und die Statusleiste deckte Knöpfe ab. Hier wird der
 * Rand selbst mit `env()` gemessen, beim Start mehrmals (Safari setzt ihn manchmal verspätet)
 * und bei jeder Größenänderung, und allen Bildschirmen darunter gegeben.
 */
import { type ReactNode, useEffect, useState } from 'react';
import { type EdgeInsets, SafeAreaInsetsContext } from 'react-native-safe-area-context';

type Navigator = { standalone?: boolean; userAgent?: string };

/** Mindestabstand oben, wenn ein iPhone mit Notch vom Home-Bildschirm trotzdem 0 meldet. */
const IPHONE_STATUSLEISTE = 47;

function messe(element: HTMLElement): EdgeInsets {
  const stil = getComputedStyle(element);
  const wert = (s: string) => Math.round(parseFloat(s) || 0);
  const rand = {
    top: wert(stil.paddingTop),
    right: wert(stil.paddingRight),
    bottom: wert(stil.paddingBottom),
    left: wert(stil.paddingLeft),
  };
  const nav = navigator as Navigator;
  const iphone = /iPhone/.test(nav.userAgent ?? '');
  const mitNotch = Math.max(screen.width, screen.height) >= 812;
  const vomHomeBildschirm =
    nav.standalone === true || matchMedia('(display-mode: standalone)').matches;
  if (rand.top === 0 && vomHomeBildschirm && iphone && mitNotch) {
    rand.top = IPHONE_STATUSLEISTE;
    rand.bottom = Math.max(rand.bottom, 34);
  }
  return rand;
}

const DURCHSICHTIG = /^(transparent|rgba\(.*,\s*0\))$/;

/** Farbe an dieser Höhe des Bildschirms (Kopfband, Startbild …); null, wenn nichts Farbiges dort ist. */
function farbeBei(y: number): string | null {
  let el = document.elementFromPoint(window.innerWidth / 2, y) as Element | null;
  while (el && el !== document.documentElement) {
    const stil = getComputedStyle(el);
    const svgFarbe = el instanceof SVGElement && stil.fill.startsWith('rgb') ? stil.fill : null;
    const farbe = svgFarbe ?? stil.backgroundColor;
    if (farbe && !DURCHSICHTIG.test(farbe)) return farbe;
    el = el.parentElement;
  }
  return null;
}

/**
 * Safari färbt den Streifen hinter Uhr und Akku in der `theme-color` (sonst dunkel verwischt).
 * Damit das Kopfband bis ganz oben reicht, bekommt er die Farbe, die gerade oben zu sehen ist.
 */
function useStatusleistenFarbe(): void {
  useEffect(() => {
    let letzte = '';
    const pruefe = () => {
      const oben = farbeBei(1);
      if (!oben) return;
      const unten = farbeBei(window.innerHeight - 2) ?? oben;
      if (`${oben}|${unten}` === letzte) return;
      letzte = `${oben}|${unten}`;
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove());
      const meta = document.createElement('meta');
      meta.name = 'theme-color';
      meta.content = oben;
      document.head.appendChild(meta);
      // Das iPhone (iOS 26) nimmt für den Verlauf hinter der Statusleiste die Seitenfarbe. Oben
      // die Farbe von oben, unten (hinter dem Home-Balken) die von unten, sonst war die unterste
      // Zeile im Dunkelmodus rot.
      for (const el of [document.documentElement, document.body]) {
        el.style.backgroundColor = unten;
        el.style.backgroundImage = `linear-gradient(to bottom, ${oben} 50%, ${unten} 50%)`;
      }
    };
    pruefe();
    const takt = setInterval(pruefe, 400);
    return () => clearInterval(takt);
  }, []);
}

export function WebRand({ children }: { children: ReactNode }) {
  const [rand, setRand] = useState<EdgeInsets | null>(null);
  useStatusleistenFarbe();

  useEffect(() => {
    const element = document.createElement('div');
    const s = element.style;
    s.position = 'fixed';
    s.top = '0';
    s.left = '0';
    s.width = '0';
    s.height = '0';
    s.visibility = 'hidden';
    s.pointerEvents = 'none';
    // `--hw-rand-*` nur für Tests am Computer, wo es keinen Rand gibt.
    s.paddingTop = 'max(env(safe-area-inset-top, 0px), var(--hw-rand-oben, 0px))';
    s.paddingRight = 'env(safe-area-inset-right, 0px)';
    s.paddingBottom = 'max(env(safe-area-inset-bottom, 0px), var(--hw-rand-unten, 0px))';
    s.paddingLeft = 'env(safe-area-inset-left, 0px)';
    document.body.appendChild(element);

    const neu = () =>
      setRand((alt) => {
        const r = messe(element);
        return alt &&
          alt.top === r.top &&
          alt.bottom === r.bottom &&
          alt.left === r.left &&
          alt.right === r.right
          ? alt
          : r;
      });
    neu();
    const zeiten = [100, 500, 1500].map((ms) => setTimeout(neu, ms));
    window.addEventListener('resize', neu);
    window.addEventListener('orientationchange', neu);
    return () => {
      zeiten.forEach(clearTimeout);
      window.removeEventListener('resize', neu);
      window.removeEventListener('orientationchange', neu);
      element.remove();
    };
  }, []);

  if (!rand) return children;
  return <SafeAreaInsetsContext.Provider value={rand}>{children}</SafeAreaInsetsContext.Provider>;
}
