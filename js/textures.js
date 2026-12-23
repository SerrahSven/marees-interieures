// Les matières de l'interface, peintes au chargement : vélin marin, bois de barque, houle.
(function () {
  'use strict';
  function alea(graine) { return () => (graine = (graine * 48271) % 2147483647) / 2147483647; }

  function matiere(nom, taille, peindre) {
    const toile = document.createElement('canvas');
    toile.width = toile.height = taille;
    const g = toile.getContext('2d');
    const reste = v => ((Math.floor(v) % taille) + taille) % taille;
    // Chaque trait se répète aux bords, pour que le motif se raccorde.
    const point = (c, x, y, l = 1, h = 1) => {
      g.fillStyle = c;
      for (const dx of [0, -taille]) for (const dy of [0, -taille]) g.fillRect(reste(x) + dx, reste(y) + dy, l, h);
    };
    peindre(point, alea(taille * 31 + nom.length), taille, g);
    document.documentElement.style.setProperty('--tex-' + nom, `url(${toile.toDataURL()})`);
  }

  matiere('velin', 192, (point, h, t) => {
    for (let i = 0; i < 4200; i++) {
      point(h() < .5 ? 'rgba(46,104,100,.11)' : 'rgba(255,255,255,.6)', h() * t, h() * t, h() < .85 ? 1 : 2, 1);
    }
    for (let i = 0; i < 120; i++) {                       // fibres
      let x = h() * t, y = h() * t;
      for (let k = 0, n = 4 + h() * 10; k < n; k++) { point('rgba(70,110,100,.15)', x, y); x += 1; y += h() - .5; }
    }
    for (let i = 0; i < 9; i++) {                         // auréoles de sel
      const cx = h() * t, cy = h() * t, r = 6 + h() * 18;
      for (let a = 0; a < 6.28; a += .07) if (h() < .6) point('rgba(31,90,104,.1)', cx + Math.cos(a) * r, cy + Math.sin(a) * r * .7);
    }
  });

  matiere('bois', 48, (point, h, t, g) => {
    g.fillStyle = '#6b4a32';
    g.fillRect(0, 0, t, t);
    for (let i = 0; i < 260; i++) point(h() < .5 ? '#553923' : '#80593a', h() * t, h() * t, 2 + h() * 8, 1);
    for (let y = 0; y < t; y += 12) { point('#2b1c14', 0, y, t, 1); point('#a57a4e', 0, y + 1, t, 1); }
    for (let x = 4; x < t; x += 16) for (const y of [5, t - 7]) { point('#d9a441', x, y, 2, 2); point('#7a5a20', x + 1, y + 1); }
  });

  matiere('houle', 128, (point, h) => {
    for (let rang = 0; rang < 8; rang++) {
      for (let col = 0; col < 4; col++) {
        const cx = col * 32 + (rang % 2) * 16, cy = rang * 16 + 12;
        for (let a = .25; a < Math.PI - .25; a += .07) {
          point('rgba(111,195,196,.09)', cx + Math.cos(a) * 14, cy - Math.sin(a) * 8);
          if (h() < .5) point('rgba(4,18,26,.25)', cx + Math.cos(a) * 14, cy - Math.sin(a) * 8 + 2);
        }
      }
    }
    for (let i = 0; i < 500; i++) point('rgba(228,241,236,.05)', h() * 128, h() * 128);
  });
})();
