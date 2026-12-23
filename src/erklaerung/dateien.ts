/**
 * Von `npm run erklaerungen` geschrieben, nicht von Hand ändern. Ton und Bilder je Spiel;
 * die Texte stehen in `data/erklaerungen/skripte.json`, die Zeiten in `zeiten.json`.
 */
export const ERKLAER_DATEIEN: Record<string, { ton: number; bilder: number[] }> = {
  buchstabensalat: {
    ton: require('../../assets/erklaerungen/buchstabensalat/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/buchstabensalat/1-karte.jpg'),
      require('../../assets/erklaerungen/buchstabensalat/2-legen.jpg'),
      require('../../assets/erklaerungen/buchstabensalat/3-chips.jpg'),
    ],
  },
  chipturm: {
    ton: require('../../assets/erklaerungen/chipturm/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/chipturm/1-karte.jpg'),
      require('../../assets/erklaerungen/chipturm/2-bauen.jpg'),
      require('../../assets/erklaerungen/chipturm/3-aufloesung.jpg'),
      require('../../assets/erklaerungen/chipturm/4-chips.jpg'),
    ],
  },
  derTopf: {
    ton: require('../../assets/erklaerungen/derTopf/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/derTopf/1-karte.jpg'),
      require('../../assets/erklaerungen/derTopf/2-einzahlen.jpg'),
      require('../../assets/erklaerungen/derTopf/3-summe.jpg'),
      require('../../assets/erklaerungen/derTopf/4-aufloesung.jpg'),
      require('../../assets/erklaerungen/derTopf/5-chips.jpg'),
    ],
  },
  einerMeinung: {
    ton: require('../../assets/erklaerungen/einerMeinung/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/einerMeinung/1-karte.jpg'),
      require('../../assets/erklaerungen/einerMeinung/2-schreiben.jpg'),
      require('../../assets/erklaerungen/einerMeinung/3-aufloesung.jpg'),
      require('../../assets/erklaerungen/einerMeinung/4-chips.jpg'),
    ],
  },
  erfundeneWahrheit: {
    ton: require('../../assets/erklaerungen/erfundeneWahrheit/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/erfundeneWahrheit/1-karte.jpg'),
      require('../../assets/erklaerungen/erfundeneWahrheit/2-erfinden.jpg'),
      require('../../assets/erklaerungen/erfundeneWahrheit/3-waehlen.jpg'),
      require('../../assets/erklaerungen/erfundeneWahrheit/4-aufloesung.jpg'),
      require('../../assets/erklaerungen/erfundeneWahrheit/5-chips.jpg'),
    ],
  },
  exot: {
    ton: require('../../assets/erklaerungen/exot/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/exot/1-karte.jpg'),
      require('../../assets/erklaerungen/exot/2-schreiben.jpg'),
      require('../../assets/erklaerungen/exot/3-aufloesung.jpg'),
      require('../../assets/erklaerungen/exot/4-chips.jpg'),
    ],
  },
  fachgebiet: {
    ton: require('../../assets/erklaerungen/fachgebiet/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/fachgebiet/1-karte.jpg'),
      require('../../assets/erklaerungen/fachgebiet/2-wette.jpg'),
      require('../../assets/erklaerungen/fachgebiet/3-frage.jpg'),
      require('../../assets/erklaerungen/fachgebiet/4-aufloesung.jpg'),
      require('../../assets/erklaerungen/fachgebiet/5-chips.jpg'),
    ],
  },
  finale: {
    ton: require('../../assets/erklaerungen/finale/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/finale/1-karte.jpg'),
      require('../../assets/erklaerungen/finale/2-thema.jpg'),
      require('../../assets/erklaerungen/finale/3-setzen.jpg'),
      require('../../assets/erklaerungen/finale/4-frage.jpg'),
      require('../../assets/erklaerungen/finale/5-aufloesung.jpg'),
      require('../../assets/erklaerungen/finale/6-chips.jpg'),
    ],
  },
  fuenfHinweise: {
    ton: require('../../assets/erklaerungen/fuenfHinweise/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/fuenfHinweise/1-karte.jpg'),
      require('../../assets/erklaerungen/fuenfHinweise/2-raten.jpg'),
      require('../../assets/erklaerungen/fuenfHinweise/3-aufloesung.jpg'),
      require('../../assets/erklaerungen/fuenfHinweise/4-chips.jpg'),
    ],
  },
  geraeuschemacher: {
    ton: require('../../assets/erklaerungen/geraeuschemacher/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/geraeuschemacher/1-karte.jpg'),
      require('../../assets/erklaerungen/geraeuschemacher/2-waehlen.jpg'),
      require('../../assets/erklaerungen/geraeuschemacher/3-raten.jpg'),
      require('../../assets/erklaerungen/geraeuschemacher/4-chips.jpg'),
    ],
  },
  glaubstDuMir: {
    ton: require('../../assets/erklaerungen/glaubstDuMir/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/glaubstDuMir/1-karte.jpg'),
      require('../../assets/erklaerungen/glaubstDuMir/2-sprecher.jpg'),
      require('../../assets/erklaerungen/glaubstDuMir/3-vorlesen.jpg'),
      require('../../assets/erklaerungen/glaubstDuMir/4-wette.jpg'),
      require('../../assets/erklaerungen/glaubstDuMir/5-chips.jpg'),
    ],
  },
  halbeHalbe: {
    ton: require('../../assets/erklaerungen/halbeHalbe/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/halbeHalbe/1-karte.jpg'),
      require('../../assets/erklaerungen/halbeHalbe/2-aufteilen.jpg'),
      require('../../assets/erklaerungen/halbeHalbe/3-waehlen.jpg'),
      require('../../assets/erklaerungen/halbeHalbe/4-aufloesung.jpg'),
      require('../../assets/erklaerungen/halbeHalbe/5-chips.jpg'),
    ],
  },
  handAufsHerz: {
    ton: require('../../assets/erklaerungen/handAufsHerz/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/handAufsHerz/1-karte.jpg'),
      require('../../assets/erklaerungen/handAufsHerz/2-antwort.jpg'),
      require('../../assets/erklaerungen/handAufsHerz/3-schaetzen.jpg'),
      require('../../assets/erklaerungen/handAufsHerz/4-aufloesung.jpg'),
      require('../../assets/erklaerungen/handAufsHerz/5-chips.jpg'),
    ],
  },
  hoeherOderTiefer: {
    ton: require('../../assets/erklaerungen/hoeherOderTiefer/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/hoeherOderTiefer/1-karte.jpg'),
      require('../../assets/erklaerungen/hoeherOderTiefer/2-wette.jpg'),
      require('../../assets/erklaerungen/hoeherOderTiefer/3-vergleich.jpg'),
      require('../../assets/erklaerungen/hoeherOderTiefer/4-aufloesung.jpg'),
      require('../../assets/erklaerungen/hoeherOderTiefer/5-chips.jpg'),
    ],
  },
  ichTrauMirDasZu: {
    ton: require('../../assets/erklaerungen/ichTrauMirDasZu/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/ichTrauMirDasZu/1-karte.jpg'),
      require('../../assets/erklaerungen/ichTrauMirDasZu/2-bieten.jpg'),
      require('../../assets/erklaerungen/ichTrauMirDasZu/3-liefern.jpg'),
      require('../../assets/erklaerungen/ichTrauMirDasZu/4-aufloesung.jpg'),
      require('../../assets/erklaerungen/ichTrauMirDasZu/5-chips.jpg'),
    ],
  },
  innereUhr: {
    ton: require('../../assets/erklaerungen/innereUhr/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/innereUhr/1-karte.jpg'),
      require('../../assets/erklaerungen/innereUhr/2-wette.jpg'),
      require('../../assets/erklaerungen/innereUhr/3-messen.jpg'),
      require('../../assets/erklaerungen/innereUhr/4-aufloesung.jpg'),
      require('../../assets/erklaerungen/innereUhr/5-chips.jpg'),
    ],
  },
  kennstDuMich: {
    ton: require('../../assets/erklaerungen/kennstDuMich/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/kennstDuMich/1-karte.jpg'),
      require('../../assets/erklaerungen/kennstDuMich/2-waehlen.jpg'),
      require('../../assets/erklaerungen/kennstDuMich/3-tipp.jpg'),
      require('../../assets/erklaerungen/kennstDuMich/4-aufloesung.jpg'),
      require('../../assets/erklaerungen/kennstDuMich/5-chips.jpg'),
    ],
  },
  knappDaneben: {
    ton: require('../../assets/erklaerungen/knappDaneben/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/knappDaneben/1-karte.jpg'),
      require('../../assets/erklaerungen/knappDaneben/2-tippen.jpg'),
      require('../../assets/erklaerungen/knappDaneben/3-niete.jpg'),
      require('../../assets/erklaerungen/knappDaneben/4-chips.jpg'),
    ],
  },
  merkDirDas: {
    ton: require('../../assets/erklaerungen/merkDirDas/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/merkDirDas/1-karte.jpg'),
      require('../../assets/erklaerungen/merkDirDas/2-ansehen.jpg'),
      require('../../assets/erklaerungen/merkDirDas/3-finden.jpg'),
      require('../../assets/erklaerungen/merkDirDas/4-chips.jpg'),
    ],
  },
  reaktion: {
    ton: require('../../assets/erklaerungen/reaktion/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/reaktion/1-karte.jpg'),
      require('../../assets/erklaerungen/reaktion/2-wette.jpg'),
      require('../../assets/erklaerungen/reaktion/3-warten.jpg'),
      require('../../assets/erklaerungen/reaktion/4-jetzt.jpg'),
      require('../../assets/erklaerungen/reaktion/5-chips.jpg'),
    ],
  },
  ruhigeHand: {
    ton: require('../../assets/erklaerungen/ruhigeHand/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/ruhigeHand/1-karte.jpg'),
      require('../../assets/erklaerungen/ruhigeHand/2-neigen.jpg'),
      require('../../assets/erklaerungen/ruhigeHand/3-aufloesung.jpg'),
      require('../../assets/erklaerungen/ruhigeHand/4-chips.jpg'),
    ],
  },
  schaetzWette: {
    ton: require('../../assets/erklaerungen/schaetzWette/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/schaetzWette/1-karte.jpg'),
      require('../../assets/erklaerungen/schaetzWette/2-wette.jpg'),
      require('../../assets/erklaerungen/schaetzWette/3-schaetzen.jpg'),
      require('../../assets/erklaerungen/schaetzWette/4-aufloesung.jpg'),
      require('../../assets/erklaerungen/schaetzWette/5-chips.jpg'),
    ],
  },
  summen: {
    ton: require('../../assets/erklaerungen/summen/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/summen/1-karte.jpg'),
      require('../../assets/erklaerungen/summen/2-waehlen.jpg'),
      require('../../assets/erklaerungen/summen/3-summen.jpg'),
      require('../../assets/erklaerungen/summen/4-chips.jpg'),
    ],
  },
  topZehn: {
    ton: require('../../assets/erklaerungen/topZehn/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/topZehn/1-karte.jpg'),
      require('../../assets/erklaerungen/topZehn/2-eintippen.jpg'),
      require('../../assets/erklaerungen/topZehn/3-aufloesung.jpg'),
      require('../../assets/erklaerungen/topZehn/4-chips.jpg'),
    ],
  },
  umrisseFlaggen: {
    ton: require('../../assets/erklaerungen/umrisseFlaggen/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/umrisseFlaggen/1-karte.jpg'),
      require('../../assets/erklaerungen/umrisseFlaggen/2-raten.jpg'),
      require('../../assets/erklaerungen/umrisseFlaggen/3-aufloesung.jpg'),
      require('../../assets/erklaerungen/umrisseFlaggen/4-chips.jpg'),
    ],
  },
  werVonUns: {
    ton: require('../../assets/erklaerungen/werVonUns/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/werVonUns/1-karte.jpg'),
      require('../../assets/erklaerungen/werVonUns/2-abstimmen.jpg'),
      require('../../assets/erklaerungen/werVonUns/3-aufloesung.jpg'),
      require('../../assets/erklaerungen/werVonUns/4-chips.jpg'),
    ],
  },
  wundertuete: {
    ton: require('../../assets/erklaerungen/wundertuete/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/wundertuete/1-karte.jpg'),
      require('../../assets/erklaerungen/wundertuete/2-bieten.jpg'),
      require('../../assets/erklaerungen/wundertuete/3-aufloesung.jpg'),
      require('../../assets/erklaerungen/wundertuete/4-chips.jpg'),
    ],
  },
  zeitstrahl: {
    ton: require('../../assets/erklaerungen/zeitstrahl/ton.mp3'),
    bilder: [
      require('../../assets/erklaerungen/zeitstrahl/1-karte.jpg'),
      require('../../assets/erklaerungen/zeitstrahl/2-einordnen.jpg'),
      require('../../assets/erklaerungen/zeitstrahl/3-liegen.jpg'),
      require('../../assets/erklaerungen/zeitstrahl/4-chips.jpg'),
    ],
  },
};
