// Les quatre épreuves de la mer des bâtisseurs : le bac, les jarres, la serrure et le mur gravé.
(function () {
  'use strict';

  const SVG = 'http://www.w3.org/2000/svg';
  function svg(nom, attributs = {}, ...enfants) {
    const n = document.createElementNS(SVG, nom);
    for (const [cle, valeur] of Object.entries(attributs)) n.setAttribute(cle, valeur);
    n.append(...enfants);
    return n;
  }

  // De petits dessins en pixels : une lettre par couleur, un point pour le vide.
  function dessin(lignes, couleurs) {
    const carres = [];
    lignes.forEach((ligne, y) => [...ligne].forEach((c, x) => {
      if (couleurs[c]) carres.push(svg('rect', { x, y, width: 1.02, height: 1.02, fill: couleurs[c] }));
    }));
    return svg('svg', { viewBox: `0 0 ${lignes[0].length} ${lignes.length}`, class: 'sprite', 'aria-hidden': 'true' }, ...carres);
  }

  const DESSINS = {
    loutre: [['........bb..', '.......bbbb.', '.......bnbbb', '.......ccccb', '..bbbbbbbb..', '.bbbbbbbbb..', 'bbbccccccb..', 'bb.b....b...', 'b...........'],
      { b: '#76523a', c: '#d9b98c', n: '#12242c' }],
    poisson: [['............', '....ooo.....', 'o..ooooo....', 'oo.ooooooo..', 'oooooooonoo.', 'oo.cccccoo..', 'o...cccc....', '....ooo.....'],
      { o: '#e2765a', c: '#f6c9a0', n: '#12242c' }],
    algues: [['..v......v..', '..vv..v..v..', '...v..vv.vv.', '..vv...v..v.', '..v...vv.vv.', '.pppppppppp.', '.pqpqpqpqpp.', '..pppppppp..'],
      { v: '#3f8a54', p: '#8d6440', q: '#c99a62' }],
    bac: [['......m.....', '......mr....', '......mrr...', '......m.....', 'pppppppppppp', '.pqqqqqqqqp.', '..pppppppp..'],
      { m: '#4a3122', r: '#c9503a', p: '#76523a', q: '#b38a5c' }],
    'ancre': [['...###...', '...#.#...', '...###...', '....#....', '..#####..', '....#....', '#...#...#', '##..#..##', '.#######.'], { '#': '#35505e' }],
    'étoile': [['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..##.##..', '.##...##.', '.#.....#.'], { '#': '#a8760a' }],
    'lune': [['...####..', '..###....', '.###.....', '###......', '###......', '###......', '.###.....', '..###....', '...####..'], { '#': '#5d4b8c' }],
    'vague': [['.........', '...##....', '..####...', '.##..##.#', '##....###', '.........', '..##...##', '.####.###', '##..###..'], { '#': '#1f6f8b' }],
    'clé': [['..###....', '.#...#...', '.#...#...', '..###....', '...#.....', '...#.....', '...###...', '...#.....', '...##....'], { '#': '#8a5a2b' }],
    'coquille': [['...###...', '.##.#.##.', '#..#.#..#', '#.#.#.#.#', '#.#.#.#.#', '.#.###.#.', '..#####..', '...###...', '..#####..'], { '#': '#b0483a' }]
  };
  const image = nom => dessin(...DESSINS[nom]);

  // ---------- Le chiffre des francs-maçons ----------
  const BORDS = { haut: [4, 4, 20, 4], bas: [4, 20, 20, 20], gauche: [4, 4, 4, 20], droite: [20, 4, 20, 20] };
  const POINTES = {
    bas: ['4,4 12,19 20,4', 12, 9], haut: ['4,20 12,5 20,20', 12, 15],
    droite: ['4,4 19,12 4,20', 9, 12], gauche: ['20,4 5,12 20,20', 15, 12]
  };
  const trait = { fill: 'none', stroke: 'currentColor', 'stroke-width': 2.6, 'stroke-linecap': 'square' };
  function signe({ cotes, pointe, point }) {
    const forme = cotes
      ? cotes.map(c => { const [x1, y1, x2, y2] = BORDS[c]; return svg('line', { x1, y1, x2, y2, ...trait }); })
      : [svg('polyline', { points: POINTES[pointe][0], ...trait })];
    const [cx, cy] = cotes ? [12, 12] : POINTES[pointe].slice(1);
    if (point) forme.push(svg('circle', { cx, cy, r: 2.4, fill: 'currentColor' }));
    const nom = (cotes ? `côtés ${cotes.join(', ')}` : `pointe vers ${pointe === 'bas' || pointe === 'haut' ? 'le ' + pointe : 'la ' + pointe}`)
      + (point ? ', avec un point' : ', sans point');
    return svg('svg', { viewBox: '0 0 24 24', class: 'glyphe', role: 'img', 'aria-label': `Signe : ${nom}` }, ...forme);
  }

  // La clé : deux grilles et deux croix, la seconde de chaque paire marquée d'un point.
  function cle() {
    const lettre = (t, x, y) => { const n = svg('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central' }); n.textContent = t; return n; };
    const ligne = (x1, y1, x2, y2) => svg('line', { x1, y1, x2, y2, stroke: 'currentColor', 'stroke-width': 1.6 });
    const point = (cx, cy) => svg('circle', { cx, cy, r: 2, fill: 'currentColor' });
    const grille = (lettres, points) => svg('svg', { viewBox: '0 0 72 72', role: 'img', 'aria-label': `Grille ${points ? 'à points ' : ''}: ${[...lettres].join(' ')}, de gauche à droite puis de haut en bas` },
      ligne(24, 2, 24, 70), ligne(48, 2, 48, 70), ligne(2, 24, 70, 24), ligne(2, 48, 70, 48),
      ...[...lettres].flatMap((t, i) => {
        const x = 12 + (i % 3) * 24, y = 12 + Math.floor(i / 3) * 24;
        return points ? [lettre(t, x, y - 3), point(x, y + 7)] : [lettre(t, x, y)];
      }));
    const croix = (lettres, points) => svg('svg', { viewBox: '0 0 72 72', role: 'img', 'aria-label': `Croix ${points ? 'à points ' : ''}: en haut ${lettres[0]}, à gauche ${lettres[1]}, à droite ${lettres[2]}, en bas ${lettres[3]}` },
      ligne(4, 4, 68, 68), ligne(68, 4, 4, 68),
      lettre(lettres[0], 36, 12), lettre(lettres[1], 12, 36), lettre(lettres[2], 60, 36), lettre(lettres[3], 36, 60),
      ...(points ? [point(36, 24), point(24, 36), point(48, 36), point(36, 48)] : []));
    return [grille('ABCDEFGHI', false), grille('JKLMNOPQR', true), croix('STUV', false), croix('WXYZ', true)];
  }

  window.Epreuves = ({ E, C, el, bouton, atelier, champReponse, note }) => {
    const NOMS_PASSAGERS = { loutre: 'la loutre', poisson: 'le poisson', algues: 'les algues' };
    const majuscule = t => t[0].toUpperCase() + t.slice(1);

    // ---------- Le gué du passeur ----------
    function gue() {
      const jeu = E.passeur();
      let traversees = 0;
      let dire = () => {};
      let gagne = () => {};
      let rives, eau, boutons, compte;
      function peindre() {
        const etat = jeu.etat();
        for (const [cote, rive] of Object.entries(rives)) {
          const presents = Object.keys(NOMS_PASSAGERS).filter(q => etat[q] === cote);
          rive.replaceChildren(
            el('h3', {}, cote === 'depart' ? 'Départ' : 'Arrivée'),
            ...presents.map(q => el('p', { class: 'passager' }, image(q), el('span', {}, majuscule(NOMS_PASSAGERS[q])))),
            presents.length ? '' : el('p', { class: 'passager vide' }, 'Personne'));
        }
        eau.dataset.barque = etat.barque;
        eau.setAttribute('aria-label', `Le bac est à la rive ${etat.barque === 'depart' ? 'de départ' : 'd\'arrivée'}`);
        for (const [qui, b] of boutons) b.disabled = Boolean(qui) && etat[qui] !== etat.barque;
        compte.textContent = C.accord(traversees, 'traversée');
      }
      function passer(qui) {
        const { resultat, pourquoi } = jeu.passer(qui);
        if (resultat === 'refus') return dire(`${pourquoi}. Le bac n'a pas bougé.`);
        if (resultat === 'impossible') return dire('Ce passager est sur l\'autre rive.');
        traversees++;
        note(jeu.etat().barque === 'arrivee' ? 330 : 247, .25);
        peindre();
        dire(qui ? `${majuscule(NOMS_PASSAGERS[qui])} ${qui === 'algues' ? 'traversent' : 'traverse'} avec moi.` : 'Je traverse à vide.');
        if (resultat === 'gagne') gagne();
      }
      atelier('gue', (annoncer, reussir) => {
        dire = annoncer;
        gagne = reussir;
        rives = { depart: el('div', { class: 'rive', 'data-rive': 'depart' }), arrivee: el('div', { class: 'rive', 'data-rive': 'arrivee' }) };
        eau = el('div', { class: 'riviere', role: 'img' }, image('bac'));
        boutons = [...Object.keys(NOMS_PASSAGERS), null].map(qui =>
          [qui, bouton(qui ? `Passer ${NOMS_PASSAGERS[qui]}` : 'Traverser à vide', () => passer(qui))]);
        compte = el('p', { class: 'compte' });
        peindre();
        return [el('div', { class: 'gue' }, rives.depart, eau, rives.arrivee), compte,
          el('div', { class: 'actions coups' }, boutons.map(([, b]) => b))];
      }, {
        indice: fort => {
          if (!fort) return 'Rien n\'interdit de reprendre quelqu\'un sur la rive d\'arrivée pour le ramener.';
          const qui = jeu.solution()[0];
          return qui ? `Faites passer ${NOMS_PASSAGERS[qui]}.` : 'Traversez à vide.';
        },
        recommencer: gue,
        jouer: (objet, n, action) => {
          if (objet !== 'passeur') return null;
          const etat = jeu.etat();
          if (action.qui && etat[action.qui] !== etat.barque) return { lignes: ['Ce passager est sur l\'autre rive.'] };
          return { apres: () => passer(action.qui) };
        }
      });
    }

    // ---------- La source aux jarres ----------
    const TAILLES = ['petite', 'grande'];
    function source(tirage = Math.random()) {
      const jeu = E.jarres(() => tirage);
      let gestes = 0;
      let dire = () => {};
      let gagne = () => {};
      let postes, compte;
      const phrase = (geste, i) => geste === 'verser'
        ? `verser la ${TAILLES[i]} dans la ${TAILLES[1 - i]}`
        : `${geste} la ${TAILLES[i]} jarre`;
      function peindre() {
        const niveaux = jeu.niveaux();
        postes.forEach(({ eau, legende }, i) => {
          eau.style.height = `${niveaux[i] / jeu.capacites[i] * 100}%`;
          legende.textContent = `${majuscule(TAILLES[i])} jarre : ${niveaux[i]} sur ${jeu.capacites[i]}`;
        });
        compte.textContent = C.accord(gestes, 'geste');
      }
      function faire(geste, i) {
        if (!jeu.faire(geste, i)) return dire('Ce geste ne changerait rien.');
        gestes++;
        note(geste === 'vider' ? 220 : 294 + i * 50, .18);
        peindre();
        dire(`${majuscule(phrase(geste, i))} : c'est fait.`);
        if (jeu.resolu()) gagne();
      }
      atelier('source', (annoncer, reussir) => {
        dire = annoncer;
        gagne = reussir;
        postes = TAILLES.map((taille, i) => {
          const eau = el('div', { class: 'eau' });
          const legende = el('p', { class: 'legende' });
          const geste = (texte, nom) => el('button', { type: 'button', 'aria-label': majuscule(phrase(nom, i)), onclick: () => faire(nom, i) }, texte);
          const noeud = el('div', { class: 'poste' },
            el('div', { class: 'jarre', style: `--mesures:${jeu.capacites[i]}; height:${jeu.capacites[i] * 0.85 + 1}rem`, 'aria-hidden': 'true' }, eau),
            legende,
            el('div', { class: 'gestes' }, geste('Remplir', 'remplir'), geste('Vider', 'vider'), geste(`Verser dans la ${TAILLES[1 - i]}`, 'verser')));
          return { noeud, eau, legende };
        });
        compte = el('p', { class: 'compte' });
        peindre();
        return [el('p', { class: 'question' }, `Obtenez exactement ${jeu.but} mesures dans l'une des deux jarres.`),
          el('div', { class: 'jarres' }, postes.map(p => p.noeud)), compte,
          el('div', { class: 'actions' }, bouton('Tout vider et reprendre', () => source(tirage)))];
      }, {
        indice: fort => {
          if (!fort) return 'Verser une jarre dans l\'autre jusqu\'à ce qu\'elle soit pleine laisse parfois une mesure intéressante dans la première.';
          const [geste, i] = jeu.solution()[0];
          return `Essayez de ${phrase(geste, i)}.`;
        },
        repeter: () => `Obtenez exactement ${jeu.but} mesures dans l'une des deux jarres.`,
        recommencer: () => source(tirage),
        jouer: (objet, n, action) => objet === 'jarre'
          ? { apres: () => faire(action.geste, TAILLES.indexOf(action.taille)) }
          : null
      });
    }

    // ---------- La crypte au code ----------
    function crypte() {
      const jeu = E.code();
      let choix = [];
      let reveles = 0;
      let dire = () => {};
      let gagne = () => {};
      let cadrans, touches, valider, effacer, journal;
      function peindre() {
        cadrans.forEach((b, i) => {
          const nom = choix[i];
          b.replaceChildren(...(nom ? [image(nom)] : []));
          b.disabled = !nom;
          b.setAttribute('aria-label', nom ? `Cadran ${i + 1} : ${nom}. Toucher pour l'enlever.` : `Cadran ${i + 1} : vide`);
        });
        touches.forEach(([nom, b]) => { b.disabled = choix.includes(nom) || choix.length === 4; });
        valider.disabled = choix.length !== 4;
        effacer.disabled = !choix.length;
      }
      function essayer() {
        const retour = jeu.essayer(choix);
        if (retour.erreur) return dire('Il faut quatre signes différents.');
        journal.prepend(el('li', {},
          el('span', { class: 'suite' }, choix.map(nom => el('span', { title: nom }, image(nom), el('span', { class: 'sr' }, nom)))),
          el('span', {}, `${C.accord(retour.bien, 'bien placé')}, ${C.accord(retour.mal, 'mal placé')}`)));
        const bilan = `${C.accord(retour.bien, 'signe')} à sa place, ${retour.mal} ailleurs.`;
        choix = [];
        note(retour.gagne ? 523 : 196 + retour.bien * 60, .2);
        const auClavier = document.activeElement === valider;
        peindre();
        if (auClavier) touches[0][1].focus();
        dire(bilan);
        if (retour.gagne) gagne();
      }
      atelier('crypte', (annoncer, reussir) => {
        dire = annoncer;
        gagne = reussir;
        cadrans = Array.from({ length: 4 }, (_, i) => el('button', {
          type: 'button', class: 'cadran', onclick: () => { choix.splice(i, 1); peindre(); }
        }));
        touches = E.SIGNES_CODE.map(nom => [nom, el('button', {
          type: 'button', class: 'touche', 'data-signe': nom, onclick: () => { choix.push(nom); note(300 + choix.length * 40, .1); peindre(); }
        }, image(nom), el('span', {}, nom))]);
        valider = el('button', { type: 'button', class: 'principal', onclick: essayer }, 'Essayer la serrure');
        effacer = bouton('Effacer', () => { choix = []; peindre(); });
        journal = el('ol', { class: 'essais', 'aria-label': 'Vos essais, le plus récent en haut', reversed: true });
        peindre();
        return [el('div', { class: 'serrure', role: 'group', 'aria-label': 'Les quatre cadrans' }, cadrans),
          el('div', { class: 'signes', role: 'group', 'aria-label': 'Les six signes' }, touches.map(([, b]) => b)),
          el('div', { class: 'actions' }, valider, effacer), journal];
      }, {
        indice: fort => {
          if (!fort) return 'Changez un seul signe à la fois : la réponse de la serrure dira ce que ce signe valait.';
          const secret = jeu.solution();
          const rang = Math.min(reveles++, 3);
          return `Le cadran ${rang + 1} demande ${secret[rang] === 'étoile' ? 'l\'étoile' : secret[rang] === 'ancre' ? 'l\'ancre' : 'la ' + secret[rang]}.`;
        },
        recommencer: crypte,
        jouer: (objet, n, action) => objet === 'code'
          ? { apres: () => { choix = [...action.signes]; peindre(); essayer(); } }
          : null
      });
    }

    // ---------- Le mur aux signes ----------
    function mur() {
      const jeu = E.signes();
      const mot = jeu.mot();
      let rates = 0;
      let reveles = 0;
      let champ = null;
      const question = 'Quel mot les bâtisseurs ont-ils gravé sur ce mur ?';
      const lettre = rang => `La lettre numéro ${rang + 1} est « ${mot[rang]} ».`;
      atelier('mur', (dire, gagne) => {
        const formulaire = champReponse(texte => {
          if (jeu.devine(texte)) return gagne();
          rates++;
          dire(rates > 2 ? `Le mur reste muet. ${lettre(0)}` : 'Le mur reste muet. Relisez chaque signe sur la clé.');
        });
        champ = formulaire.querySelector('input');
        return [el('p', { class: 'question' }, question),
          el('div', { class: 'gravure', role: 'group', 'aria-label': `Un mot de ${mot.length} signes` }, [...mot].map(l => signe(E.glyphe(l)))),
          formulaire,
          el('div', { class: 'cle', role: 'group', 'aria-label': 'La clé du chiffre' }, cle()),
          el('div', { class: 'actions' }, bouton('Un autre mot', mur))];
      }, {
        indice: fort => fort
          ? lettre(Math.min(reveles++, mot.length - 2))
          : 'Chaque signe dessine les bords de la case où se trouve sa lettre. Un point renvoie à la grille, ou à la croix, qui en porte.',
        repeter: () => question,
        recommencer: mur,
        repondre: texte => { champ.value = texte; champ.form.requestSubmit(); }
      });
    }

    return { gue, source: () => source(), crypte, mur };
  };
})();
