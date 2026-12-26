import { merkeAussetzende, spielerMitId } from './gemeinsam';

const spieler = [
  { id: 's1', name: 'Anna', avatar: null, chips: 1000 },
  { id: 's2', name: 'Ben', avatar: null, chips: 900 },
];

/** Lobby-Test 25.12., A18: Wer in der Auflösung aussetzt, hieß plötzlich „?“. */
describe('spielerMitId', () => {
  afterEach(() => merkeAussetzende([]));

  it('findet, wer mitspielt', () => {
    expect(spielerMitId(spieler, 's2').name).toBe('Ben');
  });

  it('nennt Aussetzende weiter beim Namen', () => {
    merkeAussetzende([{ id: 's3', name: 'Cem', avatar: null }]);
    expect(spielerMitId(spieler, 's3')).toEqual({ id: 's3', name: 'Cem', avatar: null, chips: 0 });
  });

  it('zeigt nur bei ganz Unbekannten ein Fragezeichen', () => {
    expect(spielerMitId(spieler, 's9').name).toBe('?');
  });
});
