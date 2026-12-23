// La mer en pixels : quatre îles, un phare, une barque. Tout est dessiné par le code.
window.CarteMarine = (function () {
  'use strict';
  const L = 320, H = 200;
  const ILES = {
    miroirs: { x: 66, y: 52, port: [104, 66] },
    brumes: { x: 252, y: 52, port: [214, 66] },
    reflexes: { x: 66, y: 146, port: [106, 146] },
    ballons: { x: 252, y: 146, port: [212, 146] }
  };
  const PHARE = { x: 160, y: 94, port: [160, 128] };
  const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function creer(toile) {
    toile.width = L;
    toile.height = H;
    const g = toile.getContext('2d');
    let faites = new Set();
    let secrets = new Set();
    let barque = PHARE.port.slice();
    let tic = 0;
    let minuterie = null;

    const rect = (c, x, y, l, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), l, h); };
    const ovale = (c, cx, cy, rx, ry) => {
      for (let dy = -ry; dy <= ry; dy++) {
        const l = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry))));
        rect(c, cx - l, cy + dy, l * 2, 1);
      }
    };

    function eau() {
      ['#245f70', '#1f5565', '#1b4b5b', '#174150', '#133846'].forEach((c, i) => rect(c, 0, i * 40, L, 40));
      for (let i = 0; i < 90; i++) {
        const y = (i * 47) % H;
        const x = (i * 83 + Math.floor(tic / 2) * (i % 2 ? 1 : -1) + L * 50) % L;
        rect('#3d8a93', x, y, 5, 1);
        rect('#3d8a93', x + 2, y - 1, 2, 1);
      }
    }

    function terre(x, y) {
      ovale('#9fd8d2', x, y + 6, 36, 15);
      ovale('#d9b77a', x, y + 5, 32, 12);
      ovale('#4d8a5f', x, y + 2, 24, 9);
    }

    function cristal(x, y, h) {
      for (let i = 0; i < h; i++) {
        const l = Math.max(1, Math.min(4, Math.floor(i / 3) + 1));
        rect('#bdf0ea', x - l, y - h + i, l, 1);
        rect('#6fc3c4', x, y - h + i, l, 1);
      }
    }

    function miroirs({ x, y }) {
      terre(x, y);
      cristal(x - 12, y + 4, 18);
      cristal(x + 2, y + 2, 27);
      cristal(x + 15, y + 6, 14);
      if (tic % 6 < 3) rect('#ffffff', x + 1, y - 21, 2, 2);
    }

    function brumes({ x, y }) {
      terre(x, y);
      [[-13, 0], [0, -4], [12, 1]].forEach(([dx, dy]) => {
        for (let i = 0; i < 10; i++) rect('#2c5a4a', x + dx - Math.floor(i / 2), y + dy - 14 + i, Math.floor(i / 2) * 2 + 1, 1);
        rect('#5a3d2b', x + dx, y + dy - 4, 1, 4);
      });
      const d = Math.round(Math.sin(tic / 9) * 4);
      g.globalAlpha = .55;
      rect('#e4f1ec', x - 34 + d, y - 9, 46, 3);
      rect('#e4f1ec', x - 8 - d, y - 2, 44, 3);
      rect('#e4f1ec', x - 26 + d, y + 6, 38, 2);
      g.globalAlpha = 1;
    }

    function reflexes({ x, y }) {
      ovale('#9fd8d2', x, y + 6, 36, 14);
      [[-18, 5, 9], [-2, 0, 12], [16, 7, 8]].forEach(([dx, dy, r]) => {
        ovale('#5f7885', x + dx, y + dy, r, Math.round(r * .65));
        ovale('#819aa5', x + dx - 2, y + dy - 2, Math.round(r / 2), 3);
      });
      [[-24, -4], [24, -2], [7, 9]].forEach(([dx, dy]) => {
        rect('#e2765a', x + dx, y + dy - 6, 2, 8);
        rect('#e2765a', x + dx - 3, y + dy - 4, 2, 3);
        rect('#e2765a', x + dx + 3, y + dy - 5, 2, 3);
      });
      ovale('#f2c98a', x - 9, y - 13, 4, 4);
      rect('#c9503a', x + 6, y - 17, 6, 9);
      rect('#c9503a', x + 4, y - 15, 10, 5);
    }

    function ballons({ x, y }) {
      terre(x, y);
      [[-13, -15, '#c9503a'], [2, -24, '#f2c98a'], [15, -12, '#6fc3c4']].forEach(([dx, dy, c], i) => {
        const b = calme ? 0 : Math.round(Math.sin(tic / 7 + i * 2));
        rect('#e4f1ec', x + dx, y + dy + 7 + b, 1, -dy - 6 - b);
        ovale(c, x + dx, y + dy + b, 6, 7);
        rect('#ffffff', x + dx - 3, y + dy - 4 + b, 2, 2);
      });
    }

    function phare() {
      const { x, y } = PHARE;
      ovale('#9fd8d2', x, y + 22, 24, 9);
      ovale('#7d8f8a', x, y + 20, 20, 7);
      for (let i = 0; i < 34; i++) {
        const l = 4 + Math.floor(i / 8);
        rect(Math.floor(i / 7) % 2 ? '#c9503a' : '#e4f1ec', x - l, y - 16 + i, l * 2, 1);
      }
      rect('#12242c', x - 6, y - 25, 12, 9);
      rect(faites.size ? '#ffe2a8' : '#6d7f86', x - 4, y - 23, 8, 6);
      rect('#12242c', x - 7, y - 28, 14, 3);
      // Le faisceau grandit avec le nombre d'îles explorées.
      if (faites.size) {
        g.globalAlpha = .12 + faites.size * .06;
        for (let i = 0; i < 14 + faites.size * 12; i++) {
          const h = 1 + Math.floor(i / 5);
          rect('#ffe2a8', x + 6 + i, y - 20 - h / 2, 1, h);
          rect('#ffe2a8', x - 7 - i, y - 20 - h / 2, 1, h);
        }
        g.globalAlpha = 1;
      }
    }

    function fanal({ x, y }) {
      const haut = tic % 4 < 2 ? 5 : 4;
      rect('#5a3d2b', x + 27, y - 2, 2, 9);
      rect('#f29b4b', x + 26, y - 2 - haut, 4, haut);
      rect('#ffe2a8', x + 27, y - 4, 2, 2);
    }

    function esquif() {
      const [x, y] = barque;
      const b = calme ? 0 : Math.round(Math.sin(tic / 5));
      rect('#12242c', x, y - 12 + b, 1, 12);
      for (let i = 0; i < 9; i++) rect('#f4e6c8', x + 1, y - 11 + i + b, i + 1, 1);
      rect('#7a3b35', x - 8, y + b, 18, 3);
      rect('#5a2b27', x - 6, y + 3 + b, 14, 2);
      rect('#9fd8d2', x - 10, y + 5, 22, 1);
    }

    // Les secrets des bâtisseurs : un décor discret, qui se révèle une fois trouvé.
    function pixels(motif, x, y, couleur, t = 1) {
      motif.forEach((rang, j) => [...rang].forEach((p, i) => { if (p === '#') rect(couleur, x + i * t, y + j * t, t, t); }));
    }

    function ligne(couleur, x0, y0, x1, y1) {
      const pas = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let i = 0; i <= pas; i++) rect(couleur, x0 + (x1 - x0) * i / pas, y0 + (y1 - y0) * i / pas, 1, 1);
    }

    function constellation() {
      const etoiles = [[160, 5], [149, 28], [171, 28], [147, 15], [173, 15], [160, 33]];
      if (secrets.has('constellation')) {
        ligne('#f2c98a', 160, 5, 149, 28);     // le compas
        ligne('#f2c98a', 160, 5, 171, 28);
        ligne('#ffe2a8', 147, 15, 160, 33);    // l'équerre
        ligne('#ffe2a8', 173, 15, 160, 33);
      }
      etoiles.forEach(([x, y], i) => {
        const vive = (tic + i * 5) % 24 < 6;
        rect(vive ? '#ffffff' : '#bfe3df', x, y, vive ? 2 : 1, vive ? 2 : 1);
      });
    }

    function colonnes() {
      const haut = secrets.has('colonnes');
      [[150, ['..#', '..#', '..#', '#.#', '.#.']], [170, ['##.', '#.#', '##.', '#.#', '##.']]].forEach(([x, lettre]) => {
        if (haut) {
          rect('#e4f1ec', x - 5, 172, 11, 22);
          rect('#f2c98a', x - 7, 169, 15, 3);
          rect('#f2c98a', x - 6, 194, 13, 3);
          pixels(lettre, x - 3, 178, '#12242c', 2);
        } else {
          rect('#7d8f8a', x - 3, 188, 7, 5);
          rect('#97a8a2', x - 3, 187, 5, 1);
          rect('#9fd8d2', x - 6, 193, 13, 1);
        }
      });
    }

    function pierre() {
      rect('#9fd8d2', 9, 110, 23, 1);
      if (secrets.has('pierre')) {
        for (let i = 0; i < 4; i++) rect('#d5dfdb', 14 + i, 96 - i + 1, 13, 1);
        rect('#aebcb7', 14, 98, 12, 12);
        rect('#7d8f8a', 26, 96, 3, 12);
      } else {
        ovale('#7d8f8a', 20, 104, 10, 5);
        ovale('#8c9d97', 18, 101, 5, 4);
        rect('#5f7885', 23, 100, 4, 3);
        rect('#aebcb7', 15, 99, 3, 2);
      }
    }

    function acacia() {
      const fleuri = secrets.has('acacia');
      ovale('#9fd8d2', 298, 111, 14, 4);
      ovale('#d9b77a', 298, 110, 11, 3);
      rect('#5a3d2b', 297, 101, 2, 9);
      ovale('#4d8a5f', 298, 100, 9, 4);
      ovale('#5fa06f', 294, 97, 6, 3);
      ovale('#5fa06f', 303, 97, 5, 3);
      if (fleuri) [[291, 97], [296, 94], [300, 100], [305, 96], [294, 101], [302, 93], [298, 97]]
        .forEach(([x, y]) => rect('#ffd84a', x, y, 2, 2));
    }

    function lettreG() {
      if (!secrets.has('phare')) return;
      g.globalAlpha = .28;
      ovale('#ffe2a8', 160, 53, 10, 10);
      g.globalAlpha = 1;
      pixels(['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'], 158, 50, '#ffe2a8');
    }

    function filAPlomb() {
      if (!secrets.has('fil')) return;
      const [x, y] = barque;
      rect('#f4e6c8', x + 9, y + 2, 1, 14);
      rect('#c9a15a', x + 8, y + 16, 3, 2);
      rect('#c9a15a', x + 9, y + 18, 1, 2);
    }

    // Les sept trouvés : pavé mosaïque, delta lumineux et houppe à nœuds.
    function temple() {
      for (let x = 0; x < L; x += 6) {
        for (let y = 188; y < H; y += 6) rect((x + y - 188) % 12 === 0 ? '#e4f1ec' : '#12242c', x, y, 6, 6);
      }
      ligne('#ffe2a8', 160, 41, 146, 63);
      ligne('#ffe2a8', 160, 41, 174, 63);
      ligne('#ffe2a8', 146, 63, 174, 63);
      for (let x = 2; x < L; x += 10) { rect('#f2c98a', x, 1, 6, 1); rect('#f2c98a', x + 7, 0, 2, 3); }
      for (let y = 2; y < 186; y += 10) {
        [1, L - 2].forEach(x => { rect('#f2c98a', x, y, 1, 6); rect('#f2c98a', x - 1, y + 7, 3, 2); });
      }
    }

    function dessiner() {
      eau();
      miroirs(ILES.miroirs);
      brumes(ILES.brumes);
      reflexes(ILES.reflexes);
      ballons(ILES.ballons);
      constellation();
      pierre();
      acacia();
      if (secrets.size === 7) temple();
      colonnes();
      phare();
      lettreG();
      faites.forEach(id => fanal(ILES[id]));
      filAPlomb();
      esquif();
    }

    function arreter() { clearInterval(minuterie); minuterie = null; }

    return {
      montrer(nouvellesFaites, ou) {
        faites = new Set(nouvellesFaites);
        barque = (ILES[ou] || PHARE).port.slice();
        arreter();
        dessiner();
        if (!calme) minuterie = setInterval(() => { tic++; dessiner(); }, 140);
      },
      voguer(ou) {
        const depart = barque.slice();
        const arrivee = ILES[ou].port;
        if (calme) { barque = arrivee.slice(); dessiner(); return Promise.resolve(); }
        return new Promise(fini => {
          let pas = 0;
          const marche = setInterval(() => {
            pas++;
            barque = [0, 1].map(i => depart[i] + (arrivee[i] - depart[i]) * pas / 20);
            dessiner();
            if (pas === 20) { clearInterval(marche); fini(); }
          }, 35);
        });
      },
      reveler(trouves) { secrets = new Set(trouves); dessiner(); },
      arreter
    };
  }

  return { creer, ILES, portDe: ou => (ILES[ou] || PHARE).port };
})();
