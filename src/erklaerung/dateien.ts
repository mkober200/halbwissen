/**
 * Von `npm run erklaerungen` geschrieben, nicht von Hand ändern. Ton und Bilder je Spiel;
 * die Texte stehen in `data/erklaerungen/skripte.json`, die Zeiten in `zeiten.json`.
 */
export const ERKLAER_DATEIEN: Record<string, { ton: number; bilder: number[] }> = {
  schaetzWette: {
    ton: require('../../assets/erklaerungen/schaetzWette/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/schaetzWette/1-karte.jpg'),
      require('../../assets/erklaerungen/schaetzWette/2-wette.jpg'),
      require('../../assets/erklaerungen/schaetzWette/3-schaetzen.jpg'),
      require('../../assets/erklaerungen/schaetzWette/4-aufloesung.jpg'),
    ],
  },
};
