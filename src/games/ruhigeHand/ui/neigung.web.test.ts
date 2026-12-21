type Modul = typeof import('./neigung.web');

/** Jedes Mal frisch laden: Die Erlaubnis merkt sich das Modul. */
function lade(): Modul {
  let modul: Modul | undefined;
  jest.isolateModules(() => {
    modul = jest.requireActual<Modul>('./neigung.web');
  });
  if (!modul) throw new Error('nicht geladen');
  return modul;
}

type Hoerer = (e: { beta: number | null; gamma: number | null }) => void;

/** Simuliert Safari: Werte kommen erst nach der Erlaubnis. */
function richteBrowserEin(antwort: 'granted' | 'denied' | null) {
  const hoerer = new Set<Hoerer>();
  let erlaubt = antwort === null;
  const g = globalThis as Record<string, unknown>;
  g.addEventListener = (_: string, f: Hoerer) => {
    hoerer.add(f);
    if (erlaubt) setTimeout(() => f({ beta: 10, gamma: 20 }), 5);
  };
  g.removeEventListener = (_: string, f: Hoerer) => hoerer.delete(f);
  g.DeviceOrientationEvent =
    antwort === null
      ? {}
      : {
          requestPermission: () => {
            erlaubt = antwort === 'granted';
            return Promise.resolve(antwort);
          },
        };
  return hoerer;
}

describe('Neigung im Browser: Erlaubnis', () => {
  const g = globalThis as Record<string, unknown>;
  const vorher = {
    add: g.addEventListener,
    remove: g.removeEventListener,
    ereignis: g.DeviceOrientationEvent,
  };
  afterEach(() => {
    g.addEventListener = vorher.add;
    g.removeEventListener = vorher.remove;
    g.DeviceOrientationEvent = vorher.ereignis;
  });

  it('iPhone: erst „erlaubnis“, nach Ja liefert der Sensor', async () => {
    richteBrowserEin('granted');
    const n = lade();
    expect(await n.pruefeSensor()).toBe('erlaubnis');
    expect(await n.erlaubeSensor()).toBe(true);
    expect(await n.pruefeSensor()).toBe('da');
  });

  it('iPhone: nach Nein geht es ohne Sensor weiter', async () => {
    richteBrowserEin('denied');
    const n = lade();
    expect(await n.erlaubeSensor()).toBe(false);
    expect(await n.pruefeSensor()).toBe('erlaubnis');
  });

  it('Android: ohne Frage gleich da', async () => {
    richteBrowserEin(null);
    const n = lade();
    expect(await n.pruefeSensor()).toBe('da');
  });

  it('Computer ohne Ereignis: fehlt', async () => {
    richteBrowserEin(null);
    delete g.DeviceOrientationEvent;
    const n = lade();
    expect(await n.pruefeSensor()).toBe('fehlt');
  });

  it('Abo rechnet Winkel in Neigung um und lässt sich beenden', async () => {
    const hoerer = richteBrowserEin(null);
    const n = lade();
    const werte: { x: number; y: number }[] = [];
    const ende = n.aboNeigung((w) => werte.push(w));
    await new Promise((r) => setTimeout(r, 20));
    expect(werte[0]?.y).toBeCloseTo(Math.sin((10 * Math.PI) / 180), 5);
    ende();
    expect(hoerer.size).toBe(0);
  });
});
