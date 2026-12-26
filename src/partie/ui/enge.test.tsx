import '@/i18n';

import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import type { Avatar, Spieler } from '@/engine/typen';
import { type Enge, EngeProvider } from '@/ui/enge';
import { FensterProvider } from '@/ui/fenster';
import { useBandMasse } from '@/ui/Kopfband';
import { Schrift } from '@/ui/Schrift';
import { abstand } from '@/ui/tokens';
import { GleichstandHinweis } from './Gleichstand';
import {
  Block,
  ChipDelta,
  ErgebnisKopf,
  FrageKopf,
  frageSchriftEng,
  SpielerWahl,
  useWinzig,
  Zeilen,
  ZU_ZWEIT_AB_WINZIG,
} from './gemeinsam';
import { SpielerZeile } from './SpielerZeile';

const AVATAR = { figur: 0, farbe: 0 } as unknown as Avatar;
const SPIELER: Spieler[] = ['Lars', 'Ben', 'Lea'].map((name, i) => ({
  id: `s${i}`,
  name,
  avatar: AVATAR,
  chips: 1000,
}));

/** Ein Bildschirm auf einem normalen iPhone, so knapp gesetzt wie angegeben. */
function Schirm({
  enge,
  hoehe = 844,
  children,
}: {
  enge: Enge;
  hoehe?: number;
  children: React.ReactNode;
}) {
  return (
    <FensterProvider value={{ width: 390, height: hoehe }}>
      <EngeProvider value={enge}>{children}</EngeProvider>
    </FensterProvider>
  );
}

function Liste({ anzahl }: { anzahl: number }) {
  return (
    <Zeilen>
      {Array.from({ length: anzahl }, (_, i) => (
        <SpielerZeile
          key={i}
          name={`Spieler ${i + 1}`}
          avatar={AVATAR}
          zusatz={`${i + 1}.405 Tassen · 160 auf Mia`}
          hinten={<ChipDelta betrag={i === 0 ? 150 : -50} />}
          testID={`zeile-${i}`}
        />
      ))}
    </Zeilen>
  );
}

const zeilenRichtung = (testID: string) =>
  StyleSheet.flatten(screen.getByTestId(testID).props.style)?.flexDirection;

// DECISIONS.md „Kein Scrollen: Bildschirme passen sich an“
describe('knapp gesetzte Bildschirme', () => {
  it.each([
    [0, abstand.m],
    [1, abstand.s],
    [2, abstand.s],
    [3, abstand.xs + 2],
  ] as const)('Stufe %i: Bausteine haben %i pt Abstand', async (enge, erwartet) => {
    await render(
      <Schirm enge={enge}>
        <Block testID="block">
          <Schrift>Eins</Schrift>
        </Block>
      </Schirm>,
    );
    expect(StyleSheet.flatten(screen.getByTestId('block').props.style)?.gap).toBe(erwartet);
  });

  it('ein Block, der schon eng ist, wird erst auf der letzten Stufe noch enger', async () => {
    const ansicht = await render(
      <Schirm enge={0}>
        <Block eng testID="block" />
      </Schirm>,
    );
    expect(StyleSheet.flatten(screen.getByTestId('block').props.style)?.gap).toBe(abstand.s);
    await ansicht.rerender(
      <Schirm enge={3}>
        <Block eng testID="block" />
      </Schirm>,
    );
    expect(StyleSheet.flatten(screen.getByTestId('block').props.style)?.gap).toBe(abstand.xs + 2);
  });

  it('Stufe 0 auf dem normalen iPhone: Fragekarte wie bisher', async () => {
    await render(
      <Schirm enge={0}>
        <FrageKopf frage="Wie viele Tasten hat ein Klavier?" />
      </Schirm>,
    );
    expect(screen.getByTestId('frage-karte')).toBeOnTheScreen();
  });

  it('Stufe 1 rafft nur leicht: flacher Bogen, die Fragekarte bleibt', async () => {
    function Masse() {
      return <Schrift testID="bogen">{String(useBandMasse().bogen)}</Schrift>;
    }
    const ansicht = await render(
      <Schirm enge={0}>
        <FrageKopf frage="Wie viele Tasten hat ein Klavier?" />
        <Masse />
      </Schirm>,
    );
    expect(screen.getByTestId('bogen')).toHaveTextContent('28');
    await ansicht.rerender(
      <Schirm enge={1}>
        <FrageKopf frage="Wie viele Tasten hat ein Klavier?" />
        <Masse />
      </Schirm>,
    );
    expect(screen.getByTestId('frage-karte')).toBeOnTheScreen();
    expect(screen.getByTestId('bogen')).toHaveTextContent('14');
  });

  it('ab Stufe 2 gilt die Fassung der kleinen Handys: Frage ohne Karte, flacher Bogen', async () => {
    function Masse() {
      return <Schrift testID="bogen">{String(useBandMasse().bogen)}</Schrift>;
    }
    await render(
      <Schirm enge={2}>
        <FrageKopf frage="Wie viele Tasten hat ein Klavier?" />
        <Masse />
      </Schirm>,
    );
    expect(screen.queryByTestId('frage-karte')).toBeNull();
    expect(screen.getByText('Wie viele Tasten hat ein Klavier?')).toBeOnTheScreen();
    expect(screen.getByTestId('bogen')).toHaveTextContent('14');
  });

  // DECISIONS.md „Schätz & Wette: Knöpfe auf dem kleinsten Handy im Bild“
  describe('lange Frage auf der knappsten Stufe', () => {
    const LANG =
      'Wie viele Kilometer legt die Küstenseeschwalbe im Laufe eines Jahres zwischen Arktis und Antarktis zurück?';
    const groesse = (text: string) =>
      StyleSheet.flatten(screen.getByText(text).props.style)?.fontSize;

    it('wird je nach Länge kleiner, aber nie kleiner als 15 pt', () => {
      expect(frageSchriftEng(50)).toBeNull();
      expect(frageSchriftEng(51)).toEqual({ groesse: 19, zeile: 24 });
      expect(frageSchriftEng(115)).toEqual({ groesse: 19, zeile: 24 });
      expect(frageSchriftEng(116)).toEqual({ groesse: 17, zeile: 21 });
      expect(frageSchriftEng(146)).toEqual({ groesse: 16, zeile: 20 });
      // Kleinstes Android-Handy: über 70 Zeichen noch 1 pt kleiner, sonst gleich.
      expect(frageSchriftEng(70, true)).toEqual({ groesse: 19, zeile: 24 });
      expect(frageSchriftEng(71, true)).toEqual({ groesse: 18, zeile: 22 });
      expect(frageSchriftEng(116, true)).toEqual({ groesse: 17, zeile: 21 });
      expect(frageSchriftEng(40, true)).toBeNull();
      for (let zeichen = 0; zeichen <= 400; zeichen += 1)
        expect(frageSchriftEng(zeichen)?.groesse ?? 22).toBeGreaterThanOrEqual(15);
    });

    it('steht auf Stufe 3 kleiner da, auf Stufe 2 wie bisher', async () => {
      const ansicht = await render(
        <Schirm enge={2}>
          <FrageKopf frage={LANG} />
        </Schirm>,
      );
      expect(groesse(LANG)).toBe(22);
      await ansicht.rerender(
        <Schirm enge={3}>
          <FrageKopf frage={LANG} />
        </Schirm>,
      );
      expect(groesse(LANG)).toBe(19);
    });

    it('lässt eine kurze Frage auch auf Stufe 3 groß', async () => {
      await render(
        <Schirm enge={3}>
          <FrageKopf frage="Wie viele Tasten hat ein Klavier?" />
        </Schirm>,
      );
      expect(groesse('Wie viele Tasten hat ein Klavier?')).toBe(22);
    });
  });

  it('auf Stufe 3 stehen drei Spieler zum Wetten nebeneinander, vorher untereinander', async () => {
    const wahl = (
      <SpielerWahl
        spieler={SPIELER}
        gewaehlt={null}
        onWahl={() => {}}
        beschriftung="Wer liegt am nächsten?"
        raster
        testID="wette-ziel"
      />
    );
    const ansicht = await render(<Schirm enge={2}>{wahl}</Schirm>);
    expect(JSON.stringify(ansicht.toJSON())).toContain('"width":"100%"');
    await ansicht.rerender(<Schirm enge={3}>{wahl}</Schirm>);
    expect(JSON.stringify(ansicht.toJSON())).toContain('"width":"33.333%"');
    expect(JSON.stringify(ansicht.toJSON())).not.toContain('"width":"100%"');
  });

  it('unter 720 pt nutzbarer Höhe gilt die knappe Fassung von Anfang an', async () => {
    await render(
      <Schirm enge={0} hoehe={719}>
        <FrageKopf frage="Wie viele Tasten hat ein Klavier?" />
      </Schirm>,
    );
    expect(screen.queryByTestId('frage-karte')).toBeNull();
  });

  it('Stufe 3: Name und Zusatz der Spielerzeile stehen in einer Zeile', async () => {
    const ansicht = await render(
      <Schirm enge={2}>
        <Liste anzahl={4} />
      </Schirm>,
    );
    const zusatz = () => screen.getByText('1.405 Tassen');
    expect(zeilenRichtung('zeile-0')).toBe('row');
    // Bis Stufe 2 steht der Zusatz unter dem Namen und darf zwei Zeilen haben.
    expect(zusatz().props.numberOfLines).toBe(2);
    await ansicht.rerender(
      <Schirm enge={3}>
        <Liste anzahl={4} />
      </Schirm>,
    );
    expect(zusatz().props.numberOfLines).toBe(1);
    expect(screen.getByText('Spieler 1')).toBeOnTheScreen();
    expect(screen.getByText('+150')).toBeOnTheScreen();
  });

  it('Stufe 3 in zwei Spalten: nur Name und Chips, der Zusatz steht hinter dem „!“', async () => {
    await render(
      <Schirm enge={3}>
        <Liste anzahl={9} />
      </Schirm>,
    );
    expect(screen.getByTestId('zeilen-zwei-spalten')).toBeOnTheScreen();
    expect(screen.queryByText('1.405 Tassen')).toBeNull();
    expect(screen.getByText('Spieler 9')).toBeOnTheScreen();
    expect(screen.getAllByText('−50').length + screen.getAllByText('+150').length).toBe(9);
  });

  it('kleines Handy, Stufe 3, sieben Zeilen: so flach wie möglich; auf dem normalen iPhone nicht', async () => {
    const hoehe = (testID: string) =>
      StyleSheet.flatten(screen.getByTestId(testID).props.style)?.borderBottomWidth;
    const ansicht = await render(
      <Schirm enge={3} hoehe={667}>
        <Liste anzahl={7} />
      </Schirm>,
    );
    expect(hoehe('zeile-0')).toBe(3);
    await ansicht.rerender(
      <Schirm enge={3} hoehe={844}>
        <Liste anzahl={7} />
      </Schirm>,
    );
    expect(hoehe('zeile-0')).toBe(4);
    await ansicht.rerender(
      <Schirm enge={3} hoehe={667}>
        <Liste anzahl={4} />
      </Schirm>,
    );
    expect(hoehe('zeile-0')).toBe(4);
  });

  describe('kleinstes Android-Handy (DECISIONS.md „Kleinstes Android-Handy: Knöpfe ganz im Bild“)', () => {
    function Probe() {
      return <Text testID="winzig">{useWinzig() ? 'ja' : 'nein'}</Text>;
    }
    const winzig = async (enge: Enge, hoehe: number) => {
      const ansicht = await render(
        <Schirm enge={enge} hoehe={hoehe}>
          <Probe />
        </Schirm>,
      );
      const text = screen.getByTestId('winzig').props.children as string;
      await ansicht.unmount();
      return text;
    };

    it('gilt nur unter 600 pt nutzbarer Höhe und nur auf der knappsten Stufe', async () => {
      expect(await winzig(3, 568)).toBe('ja');
      expect(await winzig(3, 599)).toBe('ja');
      // 360 × 640 in der Web-Vorschau und das iPhone SE: nicht winzig.
      expect(await winzig(3, 640)).toBe('nein');
      expect(await winzig(3, 667)).toBe('nein');
      // Passt der Bildschirm auf Stufe 2, bleibt er, wie er ist.
      expect(await winzig(2, 568)).toBe('nein');
    });

    it('rückt die Bausteine und die Reihen von vier Spalten Spielern enger zusammen', async () => {
      const zwoelf: Spieler[] = Array.from({ length: 12 }, (_, i) => ({
        id: `p${i}`,
        name: `Sp ${i + 1}`,
        avatar: AVATAR,
        chips: 1000,
      }));
      const schirm = (hoehe: number) => (
        <Schirm enge={3} hoehe={hoehe}>
          <Block testID="block">
            <SpielerWahl
              spieler={zwoelf}
              gewaehlt={null}
              onWahl={() => undefined}
              beschriftung="Wer?"
              raster
              testID="wahl"
            />
          </Block>
        </Schirm>
      );
      const zelle = () =>
        StyleSheet.flatten(screen.getByTestId('wahl-p0').parent?.props.style) as {
          paddingVertical?: number;
          width?: string;
        };
      const ansicht = await render(schirm(640));
      expect(StyleSheet.flatten(screen.getByTestId('block').props.style).gap).toBe(abstand.xs + 2);
      expect(zelle().width).toBe('25%');
      expect(zelle().paddingVertical).toBeUndefined();
      await ansicht.rerender(schirm(568));
      expect(StyleSheet.flatten(screen.getByTestId('block').props.style).gap).toBe(abstand.xs);
      expect(zelle().paddingVertical).toBe(2);
    });

    it('eine volle Auflösung kann schon sechs Zeilen in zwei Spalten stellen', async () => {
      const zeilen = (ab?: number) => (
        <Schirm enge={3} hoehe={568}>
          <Zeilen zuZweitAb={ab}>
            {Array.from({ length: 6 }, (_, i) => (
              <SpielerZeile key={i} name={`Spieler ${i + 1}`} avatar={AVATAR} />
            ))}
          </Zeilen>
        </Schirm>
      );
      const ansicht = await render(zeilen());
      expect(screen.queryByTestId('zeilen-zwei-spalten')).toBeNull();
      await ansicht.rerender(zeilen(ZU_ZWEIT_AB_WINZIG));
      expect(screen.getByTestId('zeilen-zwei-spalten')).toBeTruthy();
      // Fünf Zeilen bleiben auch dann untereinander.
      await ansicht.rerender(
        <Schirm enge={3} hoehe={568}>
          <Zeilen zuZweitAb={ZU_ZWEIT_AB_WINZIG}>
            {Array.from({ length: 5 }, (_, i) => (
              <SpielerZeile key={i} name={`Spieler ${i + 1}`} avatar={AVATAR} />
            ))}
          </Zeilen>
        </Schirm>,
      );
      expect(screen.queryByTestId('zeilen-zwei-spalten')).toBeNull();
    });
  });

  it('der Gleichstand-Hinweis ist ab Stufe 1 ein kurzer Satz', async () => {
    const ansicht = await render(
      <Schirm enge={0}>
        <GleichstandHinweis vorn={['s0', 's1']} spieler={SPIELER} />
      </Schirm>,
    );
    expect(screen.getByTestId('gleichstand')).toHaveTextContent(
      'Gleichstand an der Spitze: Lars, Ben. Sie teilen sich die Chips ihres Platzes. Wer auf einen von ihnen gesetzt hat, bekommt seinen Einsatz zurück.',
    );
    await ansicht.rerender(
      <Schirm enge={1}>
        <GleichstandHinweis vorn={['s0', 's1']} spieler={SPIELER} />
      </Schirm>,
    );
    expect(screen.getByTestId('gleichstand')).toHaveTextContent(
      'Gleichstand an der Spitze: Lars, Ben. Sie teilen sich die Chips, Einsätze auf sie zurück.',
    );
    await ansicht.rerender(
      <Schirm enge={1}>
        <GleichstandHinweis vorn={['s0', 's1']} spieler={SPIELER} ohneBonus />
      </Schirm>,
    );
    expect(screen.getByTestId('gleichstand')).toHaveTextContent(
      'Gleichstand an der Spitze: Lars, Ben. Kein Bonus, Einsätze auf sie zurück.',
    );
  });

  it('Stufe 3: Im Ergebnis-Kopf entfällt die Frage zur Erinnerung, die Antwort bleibt', async () => {
    const ansicht = await render(
      <Schirm enge={2}>
        <ErgebnisKopf frage="Wie lang ist der Kanal?" oben="Richtig ist" wert="98 Kilometer" />
      </Schirm>,
    );
    expect(screen.getByText('Wie lang ist der Kanal?')).toBeOnTheScreen();
    await ansicht.rerender(
      <Schirm enge={3}>
        <ErgebnisKopf frage="Wie lang ist der Kanal?" oben="Richtig ist" wert="98 Kilometer" />
      </Schirm>,
    );
    expect(screen.queryByText('Wie lang ist der Kanal?')).toBeNull();
    expect(screen.getByText('98 Kilometer')).toBeOnTheScreen();
  });
});
