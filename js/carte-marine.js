// La mer en pixels : trois archipels, un phare, une barque. Tout est dessiné par le code,
// sur une toile deux fois plus fine que la grille de 320 × 200 qui sert aux positions.
window.CarteMarine = (function () {
  'use strict';
  const L = 320, H = 200, F = 2;
  const COINS = [[66, 52, 104, 66], [252, 52, 214, 66], [66, 146, 106, 146], [252, 146, 212, 146]];
  const placer = noms => Object.fromEntries(noms.map((n, i) =>
    [n, { x: COINS[i][0], y: COINS[i][1], port: [COINS[i][2], COINS[i][3]] }]));
  const ARCHIPELS = {
    reflets: placer(['miroirs', 'brumes', 'reflexes', 'ballons']),
    enigmes: placer(['sphinx', 'lanternes', 'lagune', 'atoll']),
    batisseurs: placer(['gue', 'source', 'crypte', 'mur'])
  };
  const TOUTES = Object.assign({}, ...Object.values(ARCHIPELS));
  const PHARE = { x: 160, y: 94, port: [160, 128] };
  const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Un hasard répétable, pour que la mer et les rivages aient toujours le même grain.
  function hacher(x, y) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function bruit(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hacher(xi, yi), b = hacher(xi + 1, yi), c = hacher(xi, yi + 1), d = hacher(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const fbm = (x, y) => bruit(x, y) * .55 + bruit(x * 2.1, y * 2.1) * .3 + bruit(x * 4.3, y * 4.3) * .15;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);

  const rvb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const gamme = (...tons) => tons.map(rvb);
  const MERS = {
    reflets: gamme('#0e2b39', '#133847', '#184554', '#1e5462', '#25646f', '#2f777e', '#3d8d8c', '#57a69d', '#83c7b7'),
    enigmes: gamme('#13122b', '#1a1938', '#222247', '#2b2d57', '#353a68', '#444a78', '#585d88', '#737a98', '#9a9aac'),
    batisseurs: gamme('#081320', '#0c1b2c', '#102439', '#152e46', '#1b3a53', '#234860', '#2e586d', '#40717e', '#679598')
  };
  const SABLE = gamme('#94734a', '#b8955c', '#d6b377', '#e8cc92', '#f6e5b6');
  const HERBE = gamme('#234b37', '#2f6042', '#40774e', '#568f58', '#76ab64');
  const ROCHE = gamme('#2f424c', '#455e69', '#5f7885', '#7f99a3', '#a9bfc5');
  const ECUME = gamme('#8fcfc8', '#cdeee6', '#f4fcf9');
  const ton = (tons, v) => tons[Math.max(0, Math.min(tons.length - 1, Math.round(v * (tons.length - 1))))];

  // Les terres de chaque archipel : centre, demi-axes, nature du sol.
  const terre = (x, y, rx, ry, sol, anneau) => ({ x, y, rx, ry, sol, anneau });
  const TERRES = {
    reflets: [
      terre(66, 59, 37, 16, HERBE), terre(252, 59, 37, 16, HERBE), terre(66, 153, 37, 15, ROCHE), terre(252, 153, 37, 16, SABLE),
      terre(160, 115, 24, 10, ROCHE), terre(20, 107, 14, 7, ROCHE), terre(298, 111, 15, 7, HERBE),
      terre(118, 20, 6, 3, ROCHE), terre(216, 183, 7, 3, ROCHE), terre(32, 189, 8, 3, ROCHE)
    ],
    enigmes: [
      terre(66, 59, 37, 16, SABLE), terre(252, 59, 37, 16, HERBE), terre(66, 153, 37, 16, HERBE), terre(252, 152, 39, 19, SABLE, true),
      terre(160, 115, 24, 10, ROCHE), terre(124, 182, 8, 3, ROCHE), terre(300, 100, 6, 3, ROCHE), terre(22, 104, 7, 3, ROCHE)
    ],
    batisseurs: [
      terre(66, 59, 37, 16, HERBE), terre(252, 59, 37, 16, ROCHE), terre(66, 153, 37, 16, ROCHE), terre(252, 153, 37, 16, SABLE),
      terre(160, 115, 24, 10, ROCHE), terre(196, 16, 7, 3, ROCHE), terre(20, 110, 9, 4, ROCHE), terre(298, 104, 8, 3, ROCHE)
    ]
  };
  function relief(t, x, y) {
    const d = Math.hypot((x - t.x) / t.rx, (y - t.y) / t.ry) + (fbm(x / 6, y / 4) - .5) * .55;
    if (!t.anneau) return 1 - d;
    // Un atoll : un anneau de sable autour d'un lagon peu profond.
    return d > .76 ? .36 - (d - .76) * 1.7 : Math.max(-.2, .36 - (.76 - d) * 2.2);
  }

  // Le sol et l'eau, calculés point par point une fois pour toutes.
  const memoire = {};
  function terrain(nom) {
    if (memoire[nom]) return memoire[nom];
    const l = L * F, h = H * F;
    const image = new ImageData(l, h);
    const eau = new Uint8Array(l * h);
    const rivage = [];
    const soir = nom === 'enigmes';
    const nuit = nom === 'batisseurs';
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < l; i++) {
        const x = i / F, y = j / F, grain = BAYER[(j & 3) * 4 + (i & 3)];
        let haut = -9, ici = null;
        for (const t of TERRES[nom]) {
          if (Math.abs(x - t.x) > t.rx * 1.9 || Math.abs(y - t.y) > t.ry * 1.9 + 3) continue;
          const v = relief(t, x, y);
          if (v > haut) { haut = v; ici = t; }
        }
        let c;
        if (haut > .05) {
          const pente = haut - relief(ici, x - 1.5, y - 1.5);   // lumière venue du nord-ouest
          const matiere = bruit(x / 2.2, y / 1.7) - .5 + (hacher(i, j) - .5) * .45;
          if (ici.sol === HERBE && haut > .34) c = ton(HERBE, .5 + matiere * .6 - pente * 1.5 + grain * .2);
          else if (ici.sol === ROCHE && haut > .18) c = ton(ROCHE, .48 + (fbm(x / 3, y / 2.2) - .5) * 1.6 - pente * 2 + grain * .22);
          else c = ton(SABLE, (haut < .13 ? .22 : .68) + matiere * .35 - pente * .8 + grain * .2);
        } else if (haut > -.06) {
          c = ton(ECUME, .5 + (bruit(x / 1.4, y) - .5) * 1.5 + grain * .5);
        } else {
          const courant = fbm(x / 34, y / 15) - .5;
          const rides = bruit(x / 9 + fbm(x / 20, y / 8) * 3, y / 2.2) - .5;
          const fond = haut > -.62 ? (haut + .62) / .56 : 0;
          c = ton(MERS[nom], .36 - y / H * .2 + courant * .55 + rides * .22 + fond * fond * .62 + grain * .11);
          eau[j * l + i] = 1;
        }
        let [r, v, b] = c;
        if (soir) {
          if (haut > -.06) { r = r * .8 + 18; v = v * .68 + 16; b = b * .78 + 40; }
          // Le couchant embrase le haut de la carte.
          const lueur = Math.max(0, 1 - y / 62) * (.55 + grain * .12);
          r += (196 - r) * lueur; v += (104 - v) * lueur; b += (96 - b) * lueur;
        }
        if (nuit && haut > -.06) { r = r * .66 + 8; v = v * .72 + 14; b = b * .78 + 34; }
        if (haut > -.11 && haut <= -.03) rivage.push(i, j);
        image.data.set([r, v, b, 255], (j * l + i) * 4);
      }
    }
    return (memoire[nom] = { image, eau, rivage });
  }

  function creer(toile, nom = 'reflets') {
    toile.width = L * F;
    toile.height = H * F;
    const vue = toile.getContext('2d');
    const fond = document.createElement('canvas');
    fond.width = L * F;
    fond.height = H * F;
    const derriere = fond.getContext('2d');
    const iles = ARCHIPELS[nom];
    const reflets = nom === 'reflets';
    const { image, eau, rivage } = terrain(nom);
    let g = vue;
    let faites = new Set();
    let secrets = new Set();
    let barque = PHARE.port.slice();
    let sillage = [];
    let illumine = false;
    let tic = 0;
    let minuterie = null;

    const demi = v => Math.round(v * F) / F;
    const rect = (c, x, y, l, h) => { g.fillStyle = c; g.fillRect(demi(x), demi(y), Math.max(.5, demi(l)), Math.max(.5, demi(h))); };
    const ovale = (c, cx, cy, rx, ry) => {
      for (let dy = -ry; dy <= ry; dy += .5) {
        const l = rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)));
        rect(c, cx - l, cy + dy, l * 2, .5);
      }
    };
    const voile = (opacite, dessin) => { g.globalAlpha = Math.max(0, opacite); dessin(); g.globalAlpha = 1; };
    const ombre = (x, y, rx, ry) => voile(.3, () => ovale('#0b1a20', x, y, rx, ry));
    const ligne = (c, x0, y0, x1, y1, e = 1) => {
      const pas = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * F));
      for (let i = 0; i <= pas; i++) rect(c, x0 + (x1 - x0) * i / pas, y0 + (y1 - y0) * i / pas, e, e);
    };
    const triangle = (c, x, base, l, h) => { for (let i = 0; i < h; i += .5) rect(c, x - l * i / h, base - h + i, l * 2 * i / h, .5); };
    const pixels = (motif, x, y, couleur, t = 1) =>
      motif.forEach((rang, j) => [...rang].forEach((p, i) => { if (p === '#') rect(couleur, x + i * t, y + j * t, t, t); }));

    // Ce qui pousse et ce qui se dresse.
    function sapin(x, y, h) {
      ombre(x + 3, y + .5, h * .4, h * .12);
      rect('#4a3122', x - .5, y - 3, 1.5, 3.5);
      for (let k = 0; k < 3; k++) {
        const base = y - 2 - k * h * .25, t = h * .5 - k * h * .06, d = h * .36 - k * h * .08;
        triangle('#1c4034', x, base, d, t);
        triangle('#2f6147', x - d * .25, base - .5, d * .6, t * .9);
        rect('#538d66', x - d * .6, base - 1.5, d * .4, .5);
      }
    }
    function feuillu(x, y, r) {
      ombre(x + 3, y + .5, r, r * .35);
      rect('#5a3d2b', x - .5, y - r, 1.5, r + .5);
      [['#204834', 0, 0, 1], ['#356b46', -.18, -.16, .8], ['#549059', -.32, -.32, .52], ['#86bb6f', -.44, -.46, .24]]
        .forEach(([c, dx, dy, k]) => ovale(c, x + dx * r, y - r * 1.4 + dy * r, r * k, r * k * .8));
      for (let i = 0; i < 18; i++) rect(i % 3 ? '#2a5a40' : '#9ccc82', x + (hacher(i, r * 7 | 0) - .5) * r * 1.6, y - r * 1.4 + (hacher(r * 3 | 0, i) - .5) * r, .5, .5);
    }
    function palmier(x, y, h, sens) {
      ombre(x + 4, y + 1, 7, 2);
      let px = x, py = y;
      for (let i = 0; i < h; i++) {
        px = x + sens * (i * i) / (h * 3);
        py = y - i;
        rect(i % 3 ? '#96693f' : '#5a3d2b', px, py, 1.5, 1);
      }
      [[-10, 1], [-7, -4], [0, -6], [7, -4], [10, 1], [4, 4], [-4, 4]].forEach(([dx, dy]) => {
        for (let k = 0; k <= 1; k += .06) {
          const fx = px + dx * k, fy = py + dy * k + k * k * 4;
          rect('#2b5a42', fx, fy, 1.5, 1);
          rect('#6dab6c', fx, fy - .5, 1, .5);
          if (k > .2) rect('#3a7049', fx, fy + 1, .5, 2 * (1 - k));
        }
      });
      rect('#7a4a25', px - 1, py + .5, 1.5, 1.5);
      rect('#a86a34', px + 1, py + 1, 1.5, 1.5);
    }
    function rocher(x, y, r) {
      ombre(x + 2, y + r * .35, r, r * .35);
      ovale('#354b56', x, y, r, r * .65);
      ovale('#5b7481', x - r * .12, y - r * .1, r * .82, r * .5);
      ovale('#829ba6', x - r * .3, y - r * .22, r * .45, r * .28);
      rect('#c4d6da', x - r * .48, y - r * .38, r * .3, .5);
      ligne('#2a3f49', x + r * .1, y - r * .45, x + r * .35, y + r * .15, .5);
      voile(.8, () => ovale('#d9f3ec', x, y + r * .68, r * .8, .5));
    }
    function herbes(x, y, n, rx, ry, graine) {
      for (let i = 0; i < n; i++) {
        const px = x + (hacher(i, graine) - .5) * rx * 2, py = y + (hacher(graine, i) - .5) * ry * 2;
        rect('#8dc078', px, py - 1.5, .5, 1.5);
        rect('#2a5a40', px + .5, py - 1, .5, 1);
        rect('#6da566', px + 1, py - 2, .5, 2);
        if (i % 5 === 0) rect(i % 2 ? '#ffd84a' : '#f7f1ff', px + .5, py - 2.5, 1, 1);
      }
    }
    function cristal(x, y, h, l) {
      ombre(x + 3, y, l * 1.4, l * .45);
      for (let i = 0; i < h; i += .5) {
        const w = i < h * .22 ? l * i / (h * .22) : l;
        rect('#d5f8f1', x - w, y - h + i, w * .55, .5);
        rect('#8bdad5', x - w * .45, y - h + i, w * .75, .5);
        rect('#4596a8', x + w * .3, y - h + i, w * .7, .5);
      }
      ligne('#ffffff', x - l * .5, y - h * .74, x - l * .5, y - h * .25, .5);
      ligne('#2b6d82', x + l * .3, y - h * .8, x + l * .3, y - 1, .5);
      rect('#245a6c', x - l, y - .5, l * 2, 1);
    }
    function corail(x, y, h, c) {
      const branche = (x0, y0, angle, n) => {
        const x1 = x0 + Math.sin(angle) * n, y1 = y0 - Math.cos(angle) * n;
        ligne(c, x0, y0, x1, y1, n > 3 ? 1.5 : 1);
        if (n > 2.4) { branche(x1, y1, angle - .65, n * .66); branche(x1, y1, angle + .65, n * .66); }
        else rect('#ffe1d6', x1, y1, 1, 1);
      };
      branche(x, y, 0, h * .5);
    }
    function etoile(x, y) {
      for (let k = 0; k < 5; k++) ligne('#f29b4b', x, y, x + Math.sin(k * 1.257) * 4, y - Math.cos(k * 1.257) * 2.6, 1);
      rect('#ffd9a8', x, y, 1, 1);
    }
    function coquillage(x, y, r, c) {
      ombre(x + 2, y + .5, r, r * .3);
      for (let dy = -r; dy <= 0; dy += .5) {
        const l = r * Math.sqrt(Math.max(0, 1 - (dy * dy) / (r * r)));
        rect(c, x - l, y + dy, l * 2, .5);
      }
      for (let a = -1.3; a <= 1.3; a += .43) ligne('#9a6f86', x, y, x + Math.sin(a) * r * .94, y - Math.cos(a) * r * .94, .5);
      ligne('#ffffff', x - r * .7, y - r * .55, x - r * .2, y - r * .95, .5);
      rect('#7c5568', x - r * .4, y, r * .8, 1.5);
      ovale('#ffffff', x, y - 1.5, 1.5, 1.5);
    }
    function colonne(x, y, h) {
      ombre(x + 3, y + 1, 5, 1.5);
      rect('#bfa977', x - 2.5, y - h, 5, h);
      rect('#e6d3a4', x - 2.5, y - h, 1.5, h);
      rect('#8f7a52', x + 1, y - h, 1.5, h);
      for (let i = 4; i < h; i += 4) rect('#8f7a52', x - 2.5, y - i, 5, .5);
      rect('#e6d3a4', x - 3.5, y - 1, 7, 2);
      rect('#bfa977', x - 2.5, y - h - 1.5, 2, 1.5);
      rect('#bfa977', x + .5, y - h - .5, 1.5, .5);
    }
    function toit(x, y, l) {
      for (let i = 0; i < 5; i += .5) rect(i % 1 ? '#27505c' : '#1a353f', x - l + i * 1.7, y - i, (l - i * 1.7) * 2, .5);
      [-1, 1].forEach(s => { rect('#d9a441', x + s * l - .5, y - 1.5, 1, 1.5); rect('#d9a441', x + s * (l + 1) - .5, y - 2.5, 1, 1); });
      rect('#d9a441', x - l, y + .5, l * 2, .5);
    }
    function jetee({ x, port: [px, py] }) {
      const s = px > x ? -1 : 1;
      ombre(px + s * 9, py + 4, 8, 1.5);
      for (let i = 3; i <= 15; i += 1.5) {
        rect('#b38a5c', px + s * i - .5, py - 1.5, 1, 4);
        rect('#6b4a32', px + s * i + .5, py - 1.5, .5, 4);
      }
      [3, 9, 15].forEach(i => { rect('#3b291c', px + s * i - .5, py - 3, 1, 2); rect('#3b291c', px + s * i - .5, py + 2.5, 1, 2.5); });
    }

    const DECORS = {
      miroirs({ x, y }) {
        [[-19, 10, 8], [18, 11, 6]].forEach(([dx, dy, r]) => {
          ovale('#2f5e60', x + dx, y + dy, r + 1, r * .42 + .5);
          ovale('#66bcc0', x + dx, y + dy, r, r * .42);
          rect('#eafffb', x + dx - r * .5, y + dy - 1.5, r * .7, .5);
          rect('#bdf0ea', x + dx - r * .2, y + dy + 1, r * .6, .5);
        });
        [[-24, 2], [23, 0], [-6, 13]].forEach(([dx, dy]) => rocher(x + dx, y + dy, 4));
        cristal(x - 12, y + 6, 22, 4);
        cristal(x + 3, y + 4, 32, 5.5);
        cristal(x + 16, y + 8, 18, 3.5);
        cristal(x - 4, y + 11, 11, 2);
        cristal(x + 10, y + 12, 8, 1.5);
        cristal(x - 23, y + 12, 7, 1.5);
        herbes(x, y + 9, 24, 28, 6, 3);
      },
      brumes({ x, y }) {
        [[-23, 5, 15], [-11, -1, 22], [19, 1, 19], [28, 8, 13], [-30, 11, 10]].forEach(([dx, dy, h]) => sapin(x + dx, y + dy, h));
        ombre(x + 9, y + 11, 11, 3);
        rect('#76523a', x - 3, y + 1, 15, 9);
        for (let i = 3; i < 10; i += 2) rect('#4a3122', x - 3, y + i, 15, .5);
        triangle('#6d342f', x + 4.5, y + 2, 10.5, 8);
        triangle('#98493e', x + 3, y + 1.5, 7, 6.5);
        rect('#4a3122', x + 8, y - 6, 2.5, 5);
        rect('#2b1c14', x - .5, y + 4.5, 4, 5.5);
        rect('#ffd36b', x + 6, y + 3.5, 4, 3.5);
        rect('#4a3122', x + 7.75, y + 3.5, .5, 3.5);
        rect('#4a3122', x + 6, y + 5, 4, .5);
        sapin(x + 15, y + 12, 11);
        sapin(x - 18, y + 12, 9);
        rocher(x - 8, y + 13, 4);
        rocher(x + 23, y + 13, 3);
        herbes(x, y + 10, 16, 30, 5, 9);
      },
      reflexes({ x, y }) {
        [[-21, 5, 10], [-4, -1, 13], [17, 7, 9], [-31, 12, 5], [6, 11, 5]].forEach(([dx, dy, r]) => rocher(x + dx, y + dy, r));
        ligne('#5a3d2b', x + 9, y - 2, x + 13, y - 24, 1.5);
        ligne('#5a3d2b', x + 5, y - 19, x + 20, y - 17, 1);
        for (let i = 0; i < 11; i++) rect(i % 4 === 3 ? '#b8ac90' : '#e3d8bb', x + 7 + i * .5, y - 18 + i, 9 - i * .6 - (i % 3), 1);
        [[-27, -2, 11], [26, 0, 10], [9, 13, 8], [-11, 10, 7]].forEach(([dx, dy, h], i) => corail(x + dx, y + dy, h, i % 2 ? '#f29b8a' : '#e2765a'));
        coquillage(x - 10, y - 10, 4.5, '#f2c98a');
        etoile(x + 27, y + 10);
        etoile(x - 15, y + 14);
      },
      ballons({ x, y }) {
        palmier(x - 25, y + 9, 23, -1);
        palmier(x + 28, y + 8, 18, 1);
        [-19, 1, 21].forEach(dx => { rect('#6b4a32', x + dx, y - 3, 1.5, 12); rect('#b38a5c', x + dx, y - 3, .5, 12); });
        [[-19, 1], [1, 21]].forEach(([a, b]) => {
          for (let k = 0; k <= 1; k += .12) {
            const fx = x + a + (b - a) * k, fy = y - 2.5 + Math.sin(k * Math.PI) * 3;
            const teinte = ['#c9503a', '#f2c98a', '#6fc3c4'][Math.round(k * 8) % 3];
            rect('#4a3122', fx, fy, 2.5, .5);
            rect(teinte, fx, fy + .5, 2, 1);
            rect(teinte, fx + .5, fy + 1.5, 1, 1);
          }
        });
        ombre(x + 5, y + 14, 9, 2);
        rect('#a57a4e', x - 5, y + 7, 12, 6);
        rect('#76523a', x - 5, y + 10, 12, .5);
        for (let i = 0; i < 14; i += 2) rect(i % 4 ? '#f7f1e2' : '#c9503a', x - 6 + i, y + 4, 2, 3);
        coquillage(x - 14, y + 13, 3, '#f7d9c4');
        etoile(x + 16, y + 13);
      },
      sphinx({ x, y }) {
        colonne(x - 29, y + 10, 15);
        colonne(x + 30, y + 6, 10);
        colonne(x + 24, y + 13, 5);
        ombre(x + 5, y + 13, 22, 3.5);
        rect('#927d55', x - 19, y + 7, 38, 6);
        rect('#d3bc86', x - 19, y + 7, 38, 1.5);
        for (let i = -15; i < 19; i += 7) rect('#6d5c3d', x + i, y + 8.5, .5, 4.5);
        ovale('#a98d5c', x + 5, y + 2, 14, 6);
        ovale('#c9ad78', x + 3, y + 1, 11, 4.5);
        ovale('#b89c68', x + 13, y + 2.5, 5.5, 4.5);
        ovale('#dcc48f', x + 12, y + .5, 3.5, 2.5);
        ligne('#8a7048', x + 18, y + 6, x + 6, y + 7, 1);
        rect('#d8c08b', x - 17, y + 4, 12, 3);
        rect('#efdcab', x - 17, y + 4, 12, 1);
        [-16, -14, -12].forEach(i => rect('#8a7048', x + i, y + 5.5, .5, 1.5));
        rect('#c9ad78', x - 9, y - 7, 8, 12);
        for (let i = 0; i < 14; i++) rect(i % 2 ? '#2f6676' : '#d9a441', x - 8 - i * .32, y - 18 + i, 6 + i * .64, 1);
        ovale('#e5cc96', x - 5, y - 12, 3.5, 4.5);
        rect('#3a2a18', x - 7, y - 13.5, 1.5, 1);
        rect('#3a2a18', x - 4, y - 13.5, 1.5, 1);
        rect('#b0935f', x - 5.25, y - 12.5, .5, 2);
        rect('#8a5a3a', x - 6.5, y - 9.5, 3, .5);
        rect('#d9a441', x - 5.5, y - 20, 1, 2.5);
        palmier(x + 18, y - 3, 14, 1);
        rocher(x - 21, y + 14, 3);
      },
      lanternes({ x, y }) {
        feuillu(x - 29, y + 8, 7);
        feuillu(x + 30, y + 6, 8);
        feuillu(x - 21, y - 1, 6);
        ombre(x + 6, y + 12, 18, 4);
        for (let k = 0; k < 4; k++) {
          rect('#697a7c', x - 15 + k * 2, y + 10 - k * 2.5, 30 - k * 4, 2.5);
          rect('#a9bbb8', x - 15 + k * 2, y + 10 - k * 2.5, 30 - k * 4, .5);
        }
        rect('#7c302c', x - 11, y - 11, 22, 11);
        [-11, -6, 4, 9].forEach(dx => { rect('#c9503a', x + dx, y - 11, 2, 11); rect('#e8765c', x + dx, y - 11, .5, 11); });
        rect('#2b1c14', x - 3, y - 8, 6, 8);
        rect('#ffd36b', x - 2, y - 6, 4, 6);
        rect('#7c302c', x - .25, y - 6, .5, 6);
        toit(x, y - 11, 17);
        rect('#7c302c', x - 6, y - 20, 12, 5);
        [-4, 0, 3].forEach(dx => rect('#ffd36b', x + dx, y - 18.5, 1.5, 2));
        toit(x, y - 20, 11);
        rect('#d9a441', x - .5, y - 30, 1, 6);
        ovale('#d9a441', x, y - 30, 1.5, 1.5);
        herbes(x, y + 12, 14, 30, 4, 21);
      },
      lagune({ x, y }) {
        ovale('#e8cc92', x + 2, y + 7, 20, 8.5);
        ovale('#2a8285', x + 2, y + 7, 17.5, 7);
        ovale('#4fb3ac', x + 2, y + 7.5, 14, 5.5);
        ovale('#8fe0d2', x - 1, y + 6.5, 8, 2.5);
        rocher(x - 17, y - 3, 8);
        rocher(x + 10, y - 7, 9);
        rocher(x - 5, y - 10, 11);
        feuillu(x - 28, y + 9, 7);
        palmier(x + 28, y + 9, 21, 1);
        [[-14, -9], [6, -15], [17, -4]].forEach(([dx, dy]) => {
          for (let a = -1.4; a <= 1.4; a += .35) ligne('#4f9a5a', x + dx, y + dy, x + dx + Math.sin(a) * 6, y + dy - Math.cos(a) * 4, .5);
        });
        coquillage(x - 20, y + 13, 7, '#f2c4d0');
        coquillage(x + 21, y + 13, 6, '#f2d9a8');
        coquillage(x + 6, y + 16, 4.5, '#dcd0f2');
        herbes(x, y + 2, 14, 30, 5, 33);
      },
      atoll({ x, y }) {
        const carreaux = ['#c9503a', '#f2c98a', '#e4f1ec', '#2f8f8b', '#7e6fa8'];
        voile(.8, () => {
          for (let j = -2; j <= 2; j++) {
            for (let i = -4; i <= 3; i++) {
              if (Math.hypot((i + .5) / 4.3, j / 2.6) > 1) continue;
              rect(carreaux[(i * 3 + j * 7 + 60) % 5], x + i * 4.5, y + 5 + j * 3, 4, 2.5);
              rect('#ffffff', x + i * 4.5, y + 5 + j * 3, 4, .5);
            }
          }
        });
        palmier(x - 31, y + 8, 20, -1);
        palmier(x + 31, y + 5, 16, 1);
        palmier(x + 8, y - 8, 13, 1);
        rocher(x - 18, y - 6, 4);
        ombre(x + 22, y + 17, 7, 2);
        rect('#6b4a32', x + 15, y + 11, 11, 6);
        rect('#8d6440', x + 15, y + 9, 11, 3);
        rect('#d9a441', x + 15, y + 11.5, 11, 1);
        rect('#d9a441', x + 17, y + 9, 1, 8);
        rect('#d9a441', x + 23, y + 9, 1, 8);
        rect('#ffe2a8', x + 20, y + 12, 1.5, 2);
        etoile(x - 26, y + 14);
      },
      gue({ x, y }) {
        ovale('#1c3854', x + 3, y + 7, 30, 4.5);
        ovale('#2e586d', x + 3, y + 7.5, 28, 3);
        [[-19, 7], [-13, 9], [-6, 8]].forEach(([dx, dy]) => rocher(x + dx, y + dy, 2.5));
        [-27, 31].forEach(dx => { rect('#5a3d2b', x + dx, y - 6, 1.5, 14); rect('#d9a441', x + dx - .5, y - 7, 2.5, 1.5); });
        ligne('#c9a15a', x - 26, y - 4, x + 31, y - 4, .5);
        ombre(x + 14, y + 11, 11, 2);
        rect('#8d6440', x + 4, y + 6, 20, 4);
        rect('#b38a5c', x + 4, y + 6, 20, 1);
        [7, 12, 17].forEach(dx => rect('#4a3122', x + dx, y + 6, .5, 4));
        rect('#4a3122', x + 21, y - 4, 1, 10);
        // le panier d'algues
        rect('#76523a', x + 7, y + 2.5, 6, 3.5);
        rect('#b38a5c', x + 7, y + 2.5, 6, .5);
        [8, 9.5, 11].forEach(dx => ligne('#56a069', x + dx, y + 2.5, x + dx + .8, y - .5, .5));
        sapin(x - 24, y + 1, 17);
        sapin(x - 13, y - 4, 13);
        feuillu(x + 26, y - 1, 6);
        // la loutre
        ovale('#6b4a32', x - 4, y + 1, 4.5, 2.5);
        ovale('#8d6440', x + 0, y - 1, 2.2, 2);
        rect('#f6ead0', x + .5, y - .5, 1.5, 1);
        rect('#12242c', x + .5, y - 2, .5, .5);
        ligne('#6b4a32', x - 8, y + 1, x - 12, y - 1, 1);
        for (let i = -30; i < -17; i += 2.5) { rect('#4f9a5a', x + i, y + 6, .5, 6); rect('#8d6440', x + i - .5, y + 5, 1.5, 2); }
        herbes(x, y + 13, 18, 30, 4, 55);
      },
      source({ x, y }) {
        rocher(x - 12, y - 6, 10);
        rocher(x + 8, y - 9, 12);
        rocher(x + 24, y - 1, 7);
        ombre(x + 3, y + 11, 20, 4);
        rect('#697a7c', x - 15, y + 5, 34, 7);
        rect('#a9bbb8', x - 15, y + 4, 34, 2);
        [-9, -1, 7, 13].forEach(dx => rect('#4f5f66', x + dx, y + 6.5, .5, 5));
        ovale('#4fb3ac', x + 2, y + 4.5, 14, 2);
        rect('#8fe0d2', x + 1, y - 5, 3, 10);
        rect('#d9fbf4', x + 1.5, y - 5, 1, 10);
        rect('#a9bbb8', x - .5, y - 7, 6, 2.5);
        // la grande jarre et la petite
        [[-23, 7, 5, 7], [27, 10, 3.5, 5]].forEach(([dx, dy, l, h]) => {
          ombre(x + dx + 2, y + dy + h * .9, l * 1.2, 1.5);
          ovale('#a8552f', x + dx, y + dy, l, h * .8);
          ovale('#cd7544', x + dx - l * .25, y + dy - h * .2, l * .55, h * .5);
          rect('#8a3f22', x + dx - l * .5, y + dy - h - .5, l, 2);
          rect('#e0995f', x + dx - l * .65, y + dy - h - 1.5, l * 1.3, 1);
          rect('#f2c98a', x + dx - l * .9, y + dy, l * 1.8, .5);
        });
        feuillu(x - 30, y - 1, 6);
        palmier(x + 31, y - 2, 15, 1);
        herbes(x, y + 13, 16, 30, 4, 61);
      },
      crypte({ x, y }) {
        rocher(x - 24, y + 4, 9);
        rocher(x + 26, y + 5, 8);
        ombre(x + 5, y + 12, 22, 4);
        ovale('#4a5f68', x, y - 2, 20, 14);
        rect('#4a5f68', x - 20, y - 2, 40, 13);
        ovale('#6b848e', x - 3, y - 5, 14, 8);
        ovale('#2f424c', x, y, 9, 9);
        rect('#2f424c', x - 9, y, 18, 11);
        ovale('#12242c', x, y + 1, 7, 7);
        rect('#12242c', x - 7, y + 1, 14, 10);
        rect('#76523a', x - .5, y - 4, 1, 15);
        [[-4, 2], [4, 2], [-4, 7], [4, 7]].forEach(([dx, dy]) => { ovale('#d9a441', x + dx, y + dy, 1.8, 1.8); rect('#12242c', x + dx - .25, y + dy - .5, .5, 1.5); });
        rect('#a9bbb8', x - 12, y + 11, 24, 2);
        rect('#697a7c', x - 14, y + 13, 28, 2);
        [-14, 12.5].forEach(dx => { rect('#5a3d2b', x + dx, y - 1, 1.5, 9); rect('#697a7c', x + dx - .5, y - 2, 2.5, 1.5); });
        sapin(x - 30, y + 10, 13);
        sapin(x + 32, y + 11, 11);
        herbes(x, y + 14, 10, 30, 3, 71);
      },
      mur({ x, y }) {
        ombre(x + 5, y + 10, 30, 4);
        for (let rang = 0; rang < 5; rang++) {
          for (let k = -5; k < 5; k++) {
            const bx = x + k * 6 + (rang % 2) * 3, by = y + 6 - rang * 4;
            if (rang === 4 && (k < -2 || k > 1)) continue;
            rect(hacher(k + 9, rang) > .5 ? '#c8b283' : '#b39c6d', bx, by, 5.5, 3.5);
            rect('#e2cf9f', bx, by, 5.5, .5);
          }
        }
        // quelques signes gravés
        const trait = (x0, y0, x1, y1) => ligne('#5b4a2e', x + x0, y + y0, x + x1, y + y1, .5);
        trait(-24, -1, -21, -1); trait(-21, -1, -21, 2);
        trait(-13, -5, -13, -2); trait(-13, -2, -10, -2); trait(-10, -2, -10, -5);
        trait(-2, -1, 0, 2); trait(0, 2, 2, -1);
        trait(10, -6, 13, -6); trait(10, -6, 10, -3); trait(10, -3, 13, -3);
        trait(19, -1, 22, 1); trait(22, 1, 19, 3);
        rect('#5b4a2e', x - 12, y - 4, .5, .5);
        rect('#5b4a2e', x + 11.5, y - 5, .5, .5);
        colonne(x - 33, y + 9, 22);
        colonne(x + 33, y + 9, 22);
        // l'équerre et le maillet du tailleur
        rect('#d9a441', x - 20, y + 12, 1, 4); rect('#d9a441', x - 20, y + 15, 7, 1);
        rect('#76523a', x + 12, y + 12, 5, 3); ligne('#b38a5c', x + 17, y + 13.5, x + 23, y + 15, 1);
        rect('#b39c6d', x + 2, y + 12, 6, 4); rect('#e2cf9f', x + 2, y + 12, 6, 1);
        herbes(x, y + 11, 12, 34, 3, 83);
      }
    };

    function phare() {
      const { x, y } = PHARE;
      rocher(x - 16, y + 19, 8);
      rocher(x + 16, y + 21, 7);
      rocher(x + 6, y + 25, 5);
      for (let i = 0; i < 4; i++) rect(i % 2 ? '#7f99a3' : '#c4d6da', x - 3 - i, y + 18 + i * 1.5, 6 + i * 2, 1.5);
      ombre(x + 8, y + 18, 12, 3);
      for (let i = 0; i < 34; i += .5) {
        const l = 4.5 + i / 9, rouge = Math.floor(i / 7) % 2;
        rect(rouge ? '#c9503a' : '#e8f0ec', x - l, y - 16 + i, l * 2, .5);
        rect(rouge ? '#8f3526' : '#aebfb9', x + l * .35, y - 16 + i, l * .65, .5);
        rect(rouge ? '#e07a64' : '#ffffff', x - l, y - 16 + i, 1.5, .5);
      }
      voile(.3, () => {
        for (let i = 0; i < 34; i += 2.5) {
          const l = 4.5 + i / 9;
          rect('#3a1d18', x - l, y - 16 + i, l * 2, .5);
          for (let bx = -l + (i % 5 ? 1.5 : 0); bx < l; bx += 3.5) rect('#3a1d18', x + bx, y - 16 + i, .5, 2.5);
        }
      });
      [[-2, -9], [-.5, 2]].forEach(([dx, dy]) => {
        rect('#f2c98a', x + dx - .5, y + dy - .5, 4, 5);
        rect('#12242c', x + dx, y + dy, 3, 4.5);
        rect('#f2c98a', x + dx + 1.25, y + dy, .5, 4.5);
      });
      ovale('#4a3122', x, y + 13, 3, 3);
      rect('#4a3122', x - 3, y + 13, 6, 5);
      rect('#f2c98a', x + 1, y + 14.5, 1, 1);
      rect('#12242c', x - 8.5, y - 18, 17, 2);
      rect('#12242c', x - 5.5, y - 26, 11, 8);
      triangle('#8f3526', x, y - 25.5, 7.5, 6);
      triangle('#c9503a', x - 1.5, y - 25.5, 5, 5);
      rect('#12242c', x - 7.5, y - 26, 15, 1);
      rect('#d9a441', x - .5, y - 35, 1, 4);
      ovale('#d9a441', x, y - 35, 1.5, 1.5);
    }

    // Les secrets des bâtisseurs : un décor discret, qui se révèle une fois trouvé.
    function colonnes() {
      const haut = secrets.has('colonnes');
      [[150, ['..#', '..#', '..#', '#.#', '.#.']], [170, ['##.', '#.#', '##.', '#.#', '##.']]].forEach(([x, lettre]) => {
        if (haut) {
          rect('#e4f1ec', x - 5, 172, 11, 22);
          rect('#ffffff', x - 5, 172, 2, 22);
          rect('#aebfb9', x + 4, 172, 2, 22);
          rect('#f2c98a', x - 7, 169, 15, 3);
          rect('#f2c98a', x - 6, 194, 13, 3);
          ovale('#d9a441', x + .5, 167, 3, 2);
          pixels(lettre, x - 3, 178, '#12242c', 2);
        } else {
          rect('#7d8f8a', x - 3, 188, 7, 5);
          rect('#b6c8c2', x - 3, 187, 5, 1);
          rect('#5f7885', x + 2, 188, 2, 5);
          rect('#3d5560', x - 1, 189, .5, 3);
          rect('#9fd8d2', x - 6, 193, 13, 1);
        }
      });
    }
    function pierre() {
      if (secrets.has('pierre')) {
        for (let i = 0; i < 4; i += .5) rect('#e3ece8', 14 + i, 97 - i, 13, .5);
        rect('#aebcb7', 14, 97, 12, 12);
        rect('#c9d5d0', 14, 97, 3, 12);
        for (let i = 0; i < 4; i += .5) rect('#7d8f8a', 26 + i, 97 - i, .5, 12);
        rect('#f2c98a', 18, 101, 4, 4);
      } else {
        rocher(20, 104, 10);
        rocher(17, 100, 5);
        rect('#5f7885', 23, 99, 4, 3);
        rect('#c4d6da', 15, 98, 3, 1.5);
      }
    }
    function acacia() {
      ombre(302, 110, 9, 2);
      ligne('#5a3d2b', 298, 110, 297, 101, 1.5);
      ligne('#5a3d2b', 297.5, 104, 303, 98, 1);
      ligne('#5a3d2b', 297.5, 105, 292, 99, 1);
      [['#356b46', 298, 98, 10, 3.5], ['#549059', 293, 96, 6, 2.5], ['#549059', 303, 96, 6, 2.5], ['#86bb6f', 297, 94.5, 4, 1.5]]
        .forEach(([c, x, y, rx, ry]) => ovale(c, x, y, rx, ry));
      if (secrets.has('acacia')) [[291, 96], [296, 93], [300, 99], [305, 95], [294, 99], [302, 93], [298, 96], [289, 98]]
        .forEach(([x, y]) => { rect('#ffd84a', x, y, 2, 2); rect('#fff3b0', x, y, 1, 1); });
      herbes(298, 111, 8, 11, 2, 41);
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

    function roseDesVents(x, y) {
      voile(.75, () => {
        for (let a = 0; a < 6.28; a += .06) {
          rect('#f4e6c8', x + Math.sin(a) * 9, y + Math.cos(a) * 9, .5, .5);
          rect('#f4e6c8', x + Math.sin(a) * 6, y + Math.cos(a) * 6, .5, .5);
        }
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4, r = k % 2 ? 7 : 13;
          ligne(k % 2 ? '#c9a15a' : '#f4e6c8', x, y, x + Math.sin(a) * r, y - Math.cos(a) * r, .5);
        }
        triangle('#c9503a', x, y, 2, 12);
        pixels(['#..#', '##.#', '#.##', '#..#'], x - 1, y - 18, '#f4e6c8', .5);
      });
    }

    function peindreFond() {
      derriere.setTransform(1, 0, 0, 1, 0, 0);
      derriere.putImageData(image, 0, 0);
      derriere.setTransform(F, 0, 0, F, 0, 0);
      g = derriere;
      roseDesVents(301, 27);
      Object.values(iles).forEach(jetee);
      Object.entries(iles).forEach(([id, p]) => DECORS[id](p));
      if (reflets) {
        pierre();
        acacia();
        if (secrets.size === 7) temple();
        colonnes();
      }
      phare();
      g = vue;
    }

    const libre = (x, y) => eau[Math.round(y * F) * L * F + Math.round(x * F)] === 1;

    // Tout ce qui bouge.
    const VIE = {
      miroirs({ x, y }) {
        [[3, -28], [-12, -14], [16, -8]].forEach(([dx, dy], i) => {
          if ((tic + i * 7) % 18 > 4) return;
          rect('#ffffff', x + dx - 3, y + dy, 7, .5);
          rect('#ffffff', x + dx, y + dy - 3, .5, 7);
        });
      },
      brumes({ x, y }) {
        const d = Math.sin(tic / 9) * 5;
        [[-36, -10, 48, 3, .4], [-8, -3, 46, 3, .34], [-28, 7, 40, 2.5, .3], [-2, 14, 30, 2, .24]].forEach(([dx, dy, l, h, a], i) => voile(a, () => {
          const px = x + dx + (i % 2 ? -d : d);
          rect('#e4f1ec', px, y + dy, l, h);
          rect('#e4f1ec', px + 6, y + dy - 1, l * .6, 1);
          rect('#e4f1ec', px + 12, y + dy + h, l * .5, 1);
        }));
        for (let i = 0; i < 4; i++) {
          const k = (tic + i * 6) % 24;
          voile(.5 - k / 50, () => ovale('#e4f1ec', x + 9 + k / 3 + Math.sin(k / 3), y - 8 - k * .7, 1 + k / 12, 1 + k / 14));
        }
      },
      reflexes({ x, y }) {
        [[-32, 14], [-4, 9], [23, 13], [-20, 12]].forEach(([dx, dy], i) => {
          const k = (tic + i * 8) % 22;
          if (k > 8) return;
          voile(1 - k / 10, () => {
            for (let n = -2; n <= 2; n++) rect('#ffffff', x + dx + n * (1 + k * .5), y + dy - k * (2 - Math.abs(n) * .6) * .6, 1, 1);
          });
        });
      },
      ballons({ x, y }) {
        [[-13, -15, '#c9503a', '#f08a72', 6], [2, -25, '#f2c98a', '#ffe9bd', 7], [15, -12, '#3f9ea0', '#9ee0dc', 6], [-4, -8, '#7e6fa8', '#bcb0dc', 4], [24, -22, '#e2765a', '#ffb49e', 4]]
          .forEach(([dx, dy, c, clair, r], i) => {
            const b = calme ? 0 : Math.sin(tic / 7 + i * 2) * 1.5;
            ligne('#f4e6c8', x + dx, y + dy + r + b, x + dx * .6 + 1, y + 2, .5);
            ovale(c, x + dx, y + dy + b, r, r * 1.2);
            ovale(clair, x + dx - r * .35, y + dy - r * .4 + b, r * .3, r * .45);
            rect('#ffffff', x + dx - r * .5, y + dy - r * .7 + b, 1, 1);
            rect(c, x + dx - 1, y + dy + r * 1.2 + b, 2, 1);
          });
      },
      sphinx({ x, y }) {
        if (tic % 46 < 7) { rect('#8ff0ff', x - 7, y - 13.5, 1.5, 1); rect('#8ff0ff', x - 4, y - 13.5, 1.5, 1); }
        for (let i = 0; i < 12; i++) {
          const k = (tic * 1.3 + i * 17) % 70;
          voile(.6, () => rect('#f6e5b6', x - 35 + k, y + 4 + (i % 5) * 3 + Math.sin((k + i) / 5), 1.5, .5));
        }
      },
      lanternes({ x, y }) {
        [[-22, 6], [-18, 11], [-12, 14], [12, 14], [18, 11], [22, 6], [-14, -7], [14, -7], [0, -34]].forEach(([dx, dy], i) => {
          const f = calme ? 0 : Math.sin(tic / 2 + i * 1.9);
          voile(.18 + f * .05, () => ovale('#ffd36b', x + dx, y + dy, 5, 5));
          rect('#3b291c', x + dx - .25, y + dy + 2, .5, 3);
          ovale('#c9503a', x + dx, y + dy, 2, 2.5);
          ovale('#ffd36b', x + dx, y + dy, 1, 1.5 + f * .4);
          rect('#3b291c', x + dx - 1.5, y + dy - 3, 3, .5);
        });
        for (let i = 0; i < 9; i++) {
          if ((tic + i * 4) % 14 < 6) rect('#e8ff9a', x - 34 + hacher(i, 5) * 68 + Math.sin(tic / 6 + i) * 3, y - 18 + hacher(5, i) * 34, 1, 1);
        }
      },
      lagune({ x, y }) {
        for (let i = 0; i < 17; i += .5) {
          rect('#bdf0ea', x - 4, y - 12 + i, 5, .5);
          for (let n = 0; n < 5; n++) if ((i * 3 + n * 5 - tic * 4 + 400) % 11 < 4) rect('#ffffff', x - 4 + n, y - 12 + i, 1, .5);
        }
        for (let n = 0; n < 3; n++) {
          const r = (tic + n * 5) % 15;
          voile(1 - r / 15, () => { rect('#ffffff', x - 2 - r * .8, y + 5 + r * .15, 2, .5); rect('#ffffff', x + r * .8, y + 5 + r * .15, 2, .5); });
        }
      },
      atoll({ x, y }) {
        for (let i = 0; i < 7; i++) {
          if ((tic + i * 3) % 16 < 5) voile(.8, () => rect('#ffffff', x - 16 + hacher(i, 9) * 30 + (tic % 6) * .5, y - 1 + hacher(9, i) * 12, 3, .5));
        }
      },
      gue({ x, y }) {
        for (let i = 0; i < 9; i++) {
          const k = (tic + i * 7) % 54;
          voile(.55, () => rect('#d9fbf4', x - 24 + k, y + 5 + (i % 3) * 1.6, 3, .5));
        }
        const k = tic % 50;
        if (k < 6) rect('#f6e5b6', x + 27 + k * .5, y + 9 - Math.sin(k / 5 * Math.PI) * 4, 2, 1);
      },
      source({ x, y }) {
        for (let i = 0; i < 10; i += .5) if ((i * 3 - tic * 4 + 400) % 7 < 3) rect('#ffffff', x + 2, y - 5 + i, 1, .5);
        const r = tic % 12;
        voile(1 - r / 12, () => { rect('#d9fbf4', x - r * .8, y + 4.5, 2, .5); rect('#d9fbf4', x + 4 + r * .8, y + 4.5, 2, .5); });
      },
      crypte({ x, y }) {
        [-13.25, 13.25].forEach((dx, i) => {
          const f = calme ? 0 : Math.sin(tic / 2 + i * 2);
          voile(.2 + f * .06, () => ovale('#ffb84d', x + dx, y - 4, 5.5, 5.5));
          triangle('#f29b4b', x + dx, y - 2, 1.8, 4 + f);
          rect('#ffe2a8', x + dx - .5, y - 4, 1, 2);
        });
        const allume = Math.floor(tic / 6) % 4;
        const [dx, dy] = [[-4, 2], [4, 2], [4, 7], [-4, 7]][allume];
        voile(.7, () => ovale('#8ff0ff', x + dx, y + dy, 2, 2));
      },
      mur({ x, y }) {
        const signes = [[-22.5, 0], [-11.5, -3.5], [0, 0], [11.5, -4.5], [20.5, 1]];
        const [dx, dy] = signes[Math.floor(tic / 9) % signes.length];
        voile(.45, () => ovale('#8ff0ff', x + dx, y + dy, 3, 3));
        for (let i = 0; i < 6; i++) if ((tic + i * 5) % 20 < 5) rect('#ffe2a8', x - 28 + hacher(i, 3) * 56, y - 18 + hacher(3, i) * 12, 1, 1);
      }
    };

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
        if (vive) { rect('#bfe3df', x - 1.5, y + .5, 5, .5); rect('#bfe3df', x + .5, y - 1.5, .5, 5); }
      });
    }

    function lumiere() {
      const { x, y } = PHARE;
      const allume = faites.size > 0 || illumine;
      rect(allume ? '#ffe2a8' : '#6d7f86', x - 4, y - 24, 8, 6);
      rect(allume ? '#ffffff' : '#8fa3aa', x - 3, y - 23, 2, 4);
      rect('#12242c', x - .5, y - 24, 1, 6);
      if (!allume) return;
      voile(.16, () => ovale('#ffe2a8', x, y - 21, 13 + faites.size, 11 + faites.size));
      // Le faisceau grandit avec le nombre d'îles explorées.
      const portee = 14 + faites.size * 12;
      voile(.1 + faites.size * .045, () => {
        for (let i = 0; i < portee; i++) {
          const h = 1 + i / 5;
          rect('#ffe2a8', x + 6 + i, y - 21 - h / 2, 1, h);
          rect('#ffe2a8', x - 7 - i, y - 21 - h / 2, 1, h);
        }
      });
      if (!illumine) return;
      voile(.3, () => {
        for (let k = 0; k < 10; k++) {
          const a = k * Math.PI / 5 + tic / 22;
          for (let r = 12; r < 120; r += 2) rect('#ffe2a8', x + Math.cos(a) * r, y - 21 + Math.sin(a) * r * .7, 1 + r / 60, 1 + r / 60);
        }
      });
    }

    function fanal({ x, y }) {
      const haut = tic % 4 < 2 ? 6 : 5;
      voile(.2, () => ovale('#ffe2a8', x + 28, y - 4, 6, 6));
      rect('#5a3d2b', x + 27, y - 2, 2, 10);
      rect('#12242c', x + 25.5, y - 2.5, 5, 1);
      triangle('#f29b4b', x + 28, y - 2, 2.5, haut);
      rect('#ffe2a8', x + 27, y - 4.5, 2, 2);
      if (reflets) return;
      const flotte = calme ? 0 : Math.sin(tic / 6);   // la perle gagnée
      ovale('#e9ecff', x + 28, y - 11 - flotte, 2.5, 2.5);
      rect('#ffffff', x + 27, y - 12.5 - flotte, 1, 1);
    }

    function filAPlomb() {
      if (!secrets.has('fil')) return;
      const [x, y] = barque;
      rect('#f4e6c8', x + 9, y + 2, .5, 14);
      rect('#c9a15a', x + 8, y + 16, 3, 2);
      rect('#c9a15a', x + 9, y + 18, 1, 2);
    }

    // La barque d'Ysaure, avec Ysaure à la barre.
    function esquif() {
      const [x, y] = barque;
      const b = calme ? 0 : Math.sin(tic / 5);
      sillage.forEach(([sx, sy], i) => voile(.7 * (i + 1) / sillage.length, () => {
        const e = sillage.length - i;
        rect('#e9fffb', sx - 4 - e, sy + 5 - e * .5, 4, .5);
        rect('#e9fffb', sx - 4 - e, sy + 5 + e * .5, 4, .5);
      }));
      ombre(x + 1, y + 6, 13, 2.5);
      rect('#3b291c', x, y - 20 + b, 1, 20);
      for (let i = 0; i < 16; i += .5) {
        rect('#f6ead0', x + 1, y - 18 + i + b, i * .72, .5);
        rect('#d8c7a2', x + 1 + i * .55, y - 18 + i + b, i * .17, .5);
      }
      [6, 11].forEach(i => rect('#c4b08a', x + 1, y - 18 + i + b, i * .72, .5));
      triangle('#c9503a', x + 3, y - 18.5 + b + (tic % 4 < 2 ? 0 : .5), 3.5, 2.5);
      rect('#8d4c3f', x - 11, y + b, 23, 2);
      rect('#e0ac4c', x - 11, y + b, 23, .5);
      rect('#6b352d', x - 10, y + 2 + b, 21, 1.5);
      rect('#48231e', x - 8, y + 3.5 + b, 17, 1.5);
      [-6, -1, 4, 9].forEach(dx => rect('#3a1c18', x + dx, y + .5 + b, .5, 3));
      rect('#2b4f8a', x - 7, y - 5 + b, 4, 5);
      rect('#4a74b8', x - 7, y - 5 + b, 1.5, 5);
      rect('#d9a441', x - 7, y - 2.5 + b, 4, .5);
      rect('#f0c7a0', x - 6.5, y - 7.5 + b, 3, 2.5);
      rect('#dfeaf2', x - 7.5, y - 7.5 + b, 1, 4);
      rect('#dfeaf2', x - 3.5, y - 7.5 + b, 1, 4);
      rect('#1f3566', x - 8.5, y - 8 + b, 7, 1);
      triangle('#1f3566', x - 5, y - 8 + b, 2.5, 6);
      rect('#d9a441', x - 7, y - 9 + b, 4, .5);
      rect('#5a3d2b', x - 9.5, y - 10 + b, .5, 10);
      voile(.35, () => ovale('#8ff0ff', x - 9.25, y - 11.5 + b, 3, 3));
      ovale('#d9fbff', x - 9.25, y - 11.5 + b, 1, 1);
      voile(.8, () => { rect('#cdeee6', x - 13, y + 5.5, 9, .5); rect('#cdeee6', x + 2, y + 6, 13, .5); });
    }

    function dessiner() {
      g = vue;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(fond, 0, 0);
      g.setTransform(F, 0, 0, F, 0, 0);
      const t = calme ? 0 : tic;
      const [reflet, crete] = { reflets: ['#5fb0ab', '#d9fbf4'], enigmes: ['#7d7bb0', '#ffd9b0'], batisseurs: ['#3f7f8c', '#bfeee2'] }[nom];
      for (let i = 0; i < 170; i++) {
        const y = 3 + hacher(i, 1) * (H - 6);
        const x = (hacher(i, 2) * (L - 12) + t * (i % 2 ? .25 : -.2) + (L - 12) * 40) % (L - 12) + 4;
        const e = (t + i * 7) % 40;
        if (e > 14) continue;
        const l = 1 + (e < 7 ? e : 14 - e) * .7;
        if (libre(x - l / 2, y) && libre(x + l / 2, y)) rect(e > 4 && e < 10 ? crete : reflet, x - l / 2, y, l, .5);
      }
      voile(.9, () => {
        for (let k = 0; k < rivage.length; k += 2) {
          const i = rivage[k], j = rivage[k + 1];
          if ((i * 3 + j * 5 + t * 4) % 53 < 9) rect('#ffffff', i / F, j / F, .5, .5);
        }
      });
      Object.entries(iles).forEach(([id, p]) => VIE[id](p));
      voile(.1, () => [[0, 34, 26, 9], [190, 164, 32, 10]].forEach(([dx, y, rx, ry]) => {
        const x = (dx + t * .35) % (L + 90) - 45;
        ovale('#04121a', x, y, rx, ry);
        ovale('#04121a', x + 17, y - 4, rx * .6, ry * .8);
      }));
      if (reflets) {
        constellation();
        if (secrets.has('phare')) {
          voile(.28, () => ovale('#ffe2a8', 160, 49, 10, 10));
          pixels(['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'], 158, 46, '#ffe2a8');
        }
      } else if (nom === 'batisseurs') {
        // Une aurore au-dessus de la mer des bâtisseurs, et un mince croissant.
        for (let x = 0; x < L; x += 2) {
          const h = 9 + Math.sin(x / 23 + t / 17) * 5 + Math.sin(x / 9 - t / 11) * 2;
          voile(.13, () => rect(x % 40 < 20 ? '#5fe0b0' : '#7fb8ff', x, 0, 2, h));
          voile(.3, () => rect('#bfffe2', x, h, 2, .5));
        }
        for (let i = 0; i < 34; i++) {
          if ((t + i * 5) % 23 > 3) rect('#e4f1ec', 4 + hacher(i, 91) * 312, 2 + hacher(91, i) * 30, .5, .5);
        }
        ovale('#dfeaf2', 298, 15, 6, 6);
        ovale('#0c1b2c', 295.5, 13.5, 5.5, 5.5);
      } else {
        for (let i = 0; i < 26; i++) {
          if ((t + i * 3) % 21 > 3) rect('#fff1d6', 4 + hacher(i, 77) * 312, 2 + hacher(77, i) * 24, i % 5 ? .5 : 1, i % 5 ? .5 : 1);
        }
        ovale('#fdf0cf', 20, 17, 8, 8);
        ovale('#e6d3a8', 17, 15, 2, 2);
        ovale('#e6d3a8', 23, 20, 1.5, 1.5);
        for (let i = 0; i < 7; i++) voile(.5 - i * .06, () => rect('#fdf0cf', 13 + i + Math.sin(t / 4 + i) * 2, 29 + i * 3, 14 - i * 2, .5));
      }
      lumiere();
      faites.forEach(id => iles[id] && fanal(iles[id]));
      filAPlomb();
      esquif();
      // Un poisson saute de temps en temps, et les mouettes passent.
      const saut = t % 60, n = Math.floor(t / 60);
      const px = 20 + hacher(n, 3) * 270, py = 20 + hacher(3, n) * 160;
      if (t && saut < 9 && libre(px, py) && libre(px + 9, py)) {
        const hauteur = Math.sin(saut / 8 * Math.PI) * 8;
        rect('#dbe9ee', px + saut, py - hauteur, 3, 1.5);
        rect('#8fb4c2', px + saut - 1.5, py - hauteur - .5, 1.5, 2);
        voile(.7, () => { rect('#ffffff', px - 2, py + 1, 5, .5); rect('#ffffff', px + 6, py + 1, 5, .5); });
      }
      for (let k = 0; k < 4; k++) {
        const x = (k * 97 + t * (1 + k * .18)) % (L + 60) - 30;
        const y = 22 + k * 47 + Math.sin(t / 9 + k) * 5;
        const a = Math.floor(t / 2 + k) % 2 ? 2 : -.5;
        voile(.25, () => rect('#04121a', x - 2, y + 9, 5, 1));
        ligne('#f7fbfa', x - 3.5, y - a, x - .5, y, .5);
        ligne('#f7fbfa', x + .5, y, x + 3.5, y - a, .5);
        rect('#f7fbfa', x - .5, y - .5, 1.5, 1.5);
      }
    }

    function arreter() { clearInterval(minuterie); minuterie = null; }

    return {
      montrer(nouvellesFaites, ou, brille) {
        faites = new Set(nouvellesFaites);
        illumine = Boolean(brille);
        barque = (TOUTES[ou] || PHARE).port.slice();
        sillage = [];
        arreter();
        peindreFond();
        dessiner();
        if (!calme) minuterie = setInterval(() => { tic++; dessiner(); }, 140);
      },
      voguer(ou) {
        const depart = barque.slice();
        const arrivee = TOUTES[ou].port;
        if (calme) { barque = arrivee.slice(); dessiner(); return Promise.resolve(); }
        return new Promise(fini => {
          let pas = 0;
          const marche = setInterval(() => {
            pas++;
            const k = pas / 24, doux = k * k * (3 - 2 * k);
            sillage.push(barque);
            if (sillage.length > 8) sillage.shift();
            barque = [0, 1].map(i => depart[i] + (arrivee[i] - depart[i]) * doux);
            dessiner();
            if (pas === 24) { clearInterval(marche); sillage = []; fini(); }
          }, 32);
        });
      },
      reveler(trouves) {
        if (trouves.length === secrets.size && trouves.every(id => secrets.has(id))) return;
        secrets = new Set(trouves);
        peindreFond();
        dessiner();
      },
      arreter
    };
  }

  return { creer, ARCHIPELS, ILES: ARCHIPELS.reflets, portDe: ou => (TOUTES[ou] || PHARE).port };
})();
