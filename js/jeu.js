// Le déroulé du jeu : les trois archipels, Ysaure et la carte de soi.
(function () {
  'use strict';
  const D = window.DONNEES;
  const Q = window.Causerie;
  const C = window.Coeur;
  const scene = document.getElementById('scene');
  const aide = document.getElementById('aide');
  const histoire = new window.inkjs.Story(D.histoire);

  const NOMS = {
    miroirs: "L'île aux miroirs",
    brumes: 'La baie des brumes',
    reflexes: 'Le récif des réflexes',
    ballons: 'La crique aux ballons',
    sphinx: 'Le rocher du sphinx',
    lanternes: 'Le temple aux lanternes',
    lagune: 'La lagune qui chante',
    atoll: "L'atoll brisé",
    gue: 'Le gué du passeur',
    source: 'La source aux jarres',
    crypte: 'La crypte au code',
    mur: 'Le mur aux signes'
  };
  // Les trois mers. La première invite à se regarder ; les deux autres, à jouer.
  const MERS = {
    reflets: { lieu: 'quai', carte: 'Carte en pixels : quatre îles autour d\'un phare', consigne: 'Cliquez sur une île. Vous pouvez lire votre carte dès la première.' },
    enigmes: { lieu: 'enigmes', carte: 'Carte en pixels au crépuscule : quatre îles à énigmes', consigne: 'Cliquez sur une île. Chaque énigme résolue donne une perle.' },
    batisseurs: { lieu: 'batisseurs', carte: 'Carte en pixels sous une aurore : quatre îles de bâtisseurs', consigne: 'Un bac, des jarres, une serrure, un mur : chaque épreuve donne une perle.' }
  };
  const VOGUER = { reflets: 'Revenir aux reflets', enigmes: 'Voguer vers les énigmes', batisseurs: 'Voguer vers les bâtisseurs' };
  const PERLES_PHARE = 4;
  const PERLES_TOUTES = 8;
  const E = window.Enigmes;
  const M = window.CarteMarine;
  const perles = new Set();      // une par énigme résolue
  let archipel = 'reflets';
  const decouvertes = new Set();   // les mers déjà présentées par Ysaure
  let phareOuvert = false;
  let lieu = 'quai';             // où l'on est, pour les conseils d'Ysaure
  let enCours = null;            // l'énigme affichée, et ce qu'Ysaure peut y faire
  let auSeuil = null;            // l'île abordée, tant qu'on n'a rien lancé
  let muet = false;
  const ysaure = Q.session();
  // Une seconde lecture du récit, pour causer sans perdre le fil de la scène en cours.
  const palabres = new window.inkjs.Story(D.histoire);
  const complicite = n => palabres.variablesState.$('complicite', palabres.variablesState.$('complicite') + n);
  const causerie = document.getElementById('causerie');
  const btnParler = document.getElementById('btn-parler');
  const decor = (id, classe = '') => el('img', { class: `decor ${classe}`, src: `img/decors/${id}.png`, alt: '', onerror: e => e.target.remove() });
  const resultats = {};
  let arrivee = true;   // Ysaure se présente une seule fois.
  const positions = { reflets: null, enigmes: null, batisseurs: null };
  let nettoyer = () => {};

  const S = window.Secrets;
  const carnet = C.carnetSecrets();
  const annonce = document.getElementById('secret');
  let rafraichirMer = () => {};

  function el(nom, attributs = {}, ...enfants) {
    const n = document.createElement(nom);
    for (const [cle, valeur] of Object.entries(attributs)) {
      if (cle.startsWith('on')) n.addEventListener(cle.slice(2), valeur);
      else if (valeur !== false && valeur != null) n.setAttribute(cle, valeur === true ? '' : valeur);
    }
    n.append(...enfants.flat().filter(e => e != null && e !== false));
    return n;
  }

  const bouton = (texte, action, principal) =>
    el('button', { type: 'button', class: principal ? 'principal' : null, onclick: action }, texte);

  function changer(...contenu) {
    nettoyer();
    nettoyer = () => {};
    rafraichirMer = () => {};
    enCours = null;
    auSeuil = null;
    annonce.hidden = true;
    btnParler.hidden = false;
    delete document.body.dataset.ile;
    const dedans = scene.contains(document.activeElement);
    scene.replaceChildren(...contenu.filter(Boolean));
    // Le bouton utilisé a disparu : au clavier, on repart du haut du nouvel écran.
    if (dedans) scene.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  // Les sept pierres du carnet, qui écrivent un mot à mesure des trouvailles.
  const pierres = () => el('span', {
    class: 'pierres', role: 'img', 'aria-label': `${carnet.liste().length} secrets trouvés sur 7`
  }, Array.from({ length: 7 }, (_, i) => el('b', {}, carnet.mot()[i] || '')));

  function frapper(id) {
    if (!carnet.frapper(id)) return;
    const secret = S.lieux[id];
    annonce.replaceChildren(
      el('h3', {}, 'Secret trouvé : ' + secret.titre),
      el('p', {}, secret.texte),
      pierres(),
      carnet.complet()
        ? el('div', {}, el('h3', {}, 'V.I.T.R.I.O.L.'), el('p', {}, S.final))
        : el('p', {}, `Il en reste ${7 - carnet.liste().length}.`),
      bouton('Fermer', () => { annonce.hidden = true; }));
    annonce.hidden = false;
    annonce.scrollTop = 0;
    rafraichirMer();
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') annonce.hidden = true; });

  // Une réplique d'Ysaure, avec ses choix ; `ensuite` fournit les boutons une fois qu'elle a fini.
  function dialogue(passage, ensuite) {
    const paroles = el('div');
    const image = el('img', { src: 'img/ysaure.png', alt: 'Ysaure, mage des marées' });
    // Rien à chercher autour du questionnaire d'humeur.
    const visage = passage.startsWith('brumes') ? image : el('button', {
      type: 'button', class: 'portrait', 'aria-label': 'Ysaure, mage des marées',
      onclick: () => frapper('portrait')
    }, image);
    const boite = el('div', { class: 'dialogue' }, visage, paroles);
    histoire.ChoosePathString(passage);
    (function dire() {
      const lignes = [];
      while (histoire.canContinue) lignes.push(histoire.Continue().trim());
      const choix = histoire.currentChoices.map((c, i) =>
        bouton(c.text, () => { histoire.ChooseChoiceIndex(i); dire(); }));
      const boutons = choix.length ? choix : ensuite();
      paroles.replaceChildren(
        ...lignes.filter(Boolean).map(t => el('p', {}, t)),
        el('div', { class: 'actions' }, boutons));
    })();
    return boite;
  }

  // La mer : trois archipels
  function mer() {
    const reflets = archipel === 'reflets';
    lieu = MERS[archipel].lieu;
    const toile = el('canvas', { role: 'img', 'aria-label': MERS[archipel].carte });
    const carte = M.creer(toile, archipel);
    const faites = Object.keys(M.ARCHIPELS[archipel]).filter(id => resultats[id] || perles.has(id));
    let enRoute = false;
    // Les îles sont ouvertes dès l'arrivée, et c'est toute l'île qui se clique.
    const iles = Object.entries(M.ARCHIPELS[archipel]).map(([id, p]) => el('button', {
      type: 'button',
      class: 'ile' + (faites.includes(id) ? ' faite' : ''),
      style: `left:${p.x / 3.2}%; top:${(p.y + 4) / 2}%`,
      onclick: async () => {
        if (enRoute) return;
        enRoute = true;
        arrivee = false;
        await carte.voguer(id);
        if (!toile.isConnected) return;   // on a changé d'écran pendant la traversée
        positions[archipel] = id;
        seuil(id);
      }
    }, el('span', {}, NOMS[id])));

    const phareAPortee = perles.size >= PERLES_PHARE;
    let boite = null;
    if (!reflets && !decouvertes.has(archipel)) {
      decouvertes.add(archipel);
      boite = dialogue(archipel, () => []);
    } else if (!reflets && phareAPortee && !phareOuvert) {
      boite = dialogue('phare_final', () => [bouton('Monter au phare', monterAuPhare, true)]);
    } else if (reflets) {
      boite = arrivee
        ? dialogue('quai', () => { arrivee = false; return []; })
        : Object.keys(resultats).length === 4
          ? dialogue('bilan', () => [bouton('Lire ma carte', bilan, true)])
          : null;
    }

    // Les cachettes, posées par-dessus la première mer.
    const [bx, by] = M.portDe(positions.reflets);
    const caches = !reflets ? [] : Object.entries(S.lieux).filter(([, s]) => s.nom).map(([id, s]) => {
      const [x, y, l, h] = s.zone || [bx - 12, by - 14, 26, 22];
      return el('button', {
        type: 'button', class: 'cache', 'data-secret': id, 'aria-label': s.nom,
        style: `left:${x / 3.2}%; top:${y / 2}%; width:${l / 3.2}%; height:${h / 2}%`,
        onclick: () => frapper(id)
      });
    });
    const carnetVu = el('span', { class: 'carnet' });
    const montrerCarnet = () => {
      if (!reflets) {
        carnetVu.replaceChildren('Perles', el('span', { class: 'perles', role: 'img', 'aria-label': `${perles.size} perles sur ${PERLES_TOUTES}` },
          Array.from({ length: PERLES_TOUTES }, (_, i) => el('i', { class: i < perles.size ? 'pleine' : null }))));
        return;
      }
      carte.reveler(carnet.liste());
      if (carnet.liste().length) carnetVu.replaceChildren('Secrets', pierres());
    };

    changer(el('div', { class: 'pont' },
      el('div', {},
        el('div', { class: 'mer' }, toile, iles, caches),
        el('div', { class: 'sous-mer' }, carnetVu,
          Object.keys(MERS).filter(nom => nom !== archipel).map(nom => bouton(VOGUER[nom], () => {
            arrivee = false;
            archipel = nom;
            mer();
          })),
          !reflets && phareAPortee ? bouton('Monter au phare', monterAuPhare) : null,
          // Les quatre reflets explorés : c'est Ysaure qui propose la carte.
          [1, 2, 3].includes(Object.keys(resultats).length) ? bouton('Lire ma carte', bilan) : null)),
      boite || el('p', { class: 'consigne-mer' }, MERS[archipel].consigne)));
    carte.montrer(faites, positions[archipel], !reflets && phareOuvert);
    nettoyer = carte.arreter;
    rafraichirMer = montrerCarnet;
    montrerCarnet();
  }

  // Les énigmes : des jeux, qui ne mesurent rien.
  let son = null;
  function reveiller() { try { son = son || new AudioContext(); son.resume(); } catch { son = null; } }
  function note(frequence, duree = .22) {
    if (muet) return;
    reveiller();
    if (!son) return;
    const onde = son.createOscillator();
    const volume = son.createGain();
    onde.type = 'triangle';
    onde.frequency.value = frequence;
    volume.gain.setValueAtTime(.12, son.currentTime);
    volume.gain.exponentialRampToValueAtTime(.001, son.currentTime + duree);
    onde.connect(volume).connect(son.destination);
    onde.start();
    onde.stop(son.currentTime + duree);
  }

  // Sur les écrans d'île, la peinture du lieu baigne aussi le fond.
  function ambiance(id) {
    document.body.style.setProperty('--ile', `url(img/decors/${id}.png)`);
    document.body.dataset.ile = id;
  }

  // La règle reste sous les yeux pendant qu'on joue.
  const REGLES = {
    sphinx: 'Écrivez votre réponse, puis validez. Un mot suffit, une phrase aussi.',
    lanternes: 'Allumez les neuf lanternes. En toucher une change aussi ses voisines.',
    lagune: 'Écoutez l\'air, puis touchez les coquillages dans le même ordre.',
    atoll: 'Touchez une dalle voisine du vide pour la faire glisser et retrouver le modèle.',
    gue: 'Faites passer les trois sur l\'autre rive, un à la fois. Sans moi, la loutre mange le poisson, et le poisson mange les algues.',
    source: 'Remplissez, videz ou versez d\'une jarre dans l\'autre, jusqu\'à obtenir la mesure demandée.',
    crypte: 'Trouvez les quatre signes, tous différents, et leur ordre. Après chaque essai, la serrure dit combien sont bien ou mal placés.',
    mur: 'Déchiffrez le mot gravé à l\'aide de la clé, puis écrivez-le.'
  };

  function atelier(id, contenu, outils) {
    lieu = id;
    const mot = el('p', { class: 'mot', role: 'status' });
    const dire = texte => { mot.textContent = texte; };
    changer(el('h2', {}, NOMS[id]), el('div', { class: 'enigme' },
      el('p', { class: 'regle' }, REGLES[id]),
      contenu(dire, () => resoudre(id)), mot,
      el('div', { class: 'actions' },
        bouton('Un conseil', () => dire(outils.indice(false))),
        bouton('Revenir à la mer', mer))));
    enCours = { id, ...outils };
    ambiance(id);
  }

  const SOUVENIRS = {
    sphinx: '« Le sphinx et moi jouons depuis des années, dit Ysaure. Personne ne l\'avait encore fait taire avant le thé. »',
    lanternes: '« Neuf flammes d\'un coup. Le gardien d\'avant moi y passait ses nuits, et il trichait. »',
    lagune: '« Les coquillages ne chantent que pour qui écoute jusqu\'au bout. Gardez cette perle. »',
    atoll: '« La mosaïque tient de nouveau. Certaines choses se réparent pièce par pièce, sans forcer. »',
    gue: '« Tout le monde est passé, et personne n\'a été dîner. Parfois, avancer demande de ramener quelqu\'un. »',
    source: '« La mesure juste, avec deux jarres qui ne la connaissent pas. Les bâtisseurs auraient applaudi. »',
    crypte: '« La porte s\'ouvre. Vous avez écouté ce que chaque refus vous disait : c\'est la vraie clé. »',
    mur: '« Vous lisez la pierre. Peu de voyageurs prennent le temps d\'apprendre une écriture pour un seul mot. »'
  };

  function resoudre(id) {
    const neuve = !perles.has(id);
    perles.add(id);
    if (neuve) complicite(2);
    palabres.variablesState.$('perles', perles.size);
    [523, 659, 784].forEach((f, i) => setTimeout(() => note(f, .3), i * 130));
    changer(el('h2', {}, NOMS[id]), decor(id, 'court'), el('div', { class: 'enigme gagnee' },
      el('span', { class: 'grosse-perle', 'aria-hidden': 'true' }),
      el('h3', {}, neuve ? 'Une perle !' : 'Résolue une fois de plus'),
      el('p', {}, SOUVENIRS[id]),
      neuve && perles.size === PERLES_PHARE && !phareOuvert ? el('p', {}, 'Quatre perles : la lanterne du phare peut maintenant s\'ouvrir.') : null,
      el('div', { class: 'actions' }, bouton('Reprendre la mer', mer, true),
        perles.size >= PERLES_PHARE && !phareOuvert ? bouton('Monter au phare', monterAuPhare) : null,
        bouton('En parler avec Ysaure', parler))));
    ambiance(id);
  }

  function champReponse(valider) {
    const champ = el('input', { type: 'text', id: 'reponse', autocomplete: 'off', 'aria-label': 'Votre réponse' });
    // Après une erreur, le texte est sélectionné : on peut taper la suite par-dessus.
    return el('form', { class: 'saisie', onsubmit: e => { e.preventDefault(); valider(champ.value, champ); champ.focus(); champ.select(); } },
      champ, el('button', { type: 'submit', class: 'principal' }, 'Répondre'));
  }

  function sphinx() {
    let i = 0;
    let rates = 0;
    let champ = null;
    const reponseAttendue = () => E.normaliser(E.DEVINETTES[i].reponse);
    atelier('sphinx', (dire, gagne) => {
      const compte = el('p', { class: 'compte' });
      const question = el('p', { class: 'question' });
      const montrer = () => {
        compte.textContent = `Devinette ${i + 1} sur ${E.DEVINETTES.length}`;
        question.textContent = E.DEVINETTES[i].question;
      };
      montrer();
      const formulaire = champReponse(texte => {
        const { reponse } = E.DEVINETTES[i];
        if (!E.devine(i, texte)) {
          rates++;
          dire(rates > 2
            ? `Le sphinx soupire. Cela commence par « ${E.normaliser(reponse)[0].toUpperCase()} ».`
            : 'Le sphinx ne bronche pas. Cherchez encore.');
          return;
        }
        i++;
        rates = 0;
        champ.value = '';
        if (i === E.DEVINETTES.length) return gagne();
        montrer();
        dire(`C'est cela : ${reponse}. Le sphinx s'incline.`);
      });
      champ = formulaire.querySelector('input');
      return [compte, question, formulaire];
    }, {
      indice: fort => fort
        ? `Je ne la soufflerai pas en entier : cela commence par « ${reponseAttendue()[0].toUpperCase()} » et compte ${reponseAttendue().length} lettres.`
        : E.DEVINETTES[i].indice,
      repeter: () => E.DEVINETTES[i].question,
      recommencer: sphinx,
      repondre: texte => { champ.value = texte; champ.form.requestSubmit(); }
    });
  }

  function lanternes() {
    const jeu = E.lanternes();
    let coups = 0;
    let feux = [];
    const peindre = () => feux.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(jeu.cases()[i]));
      b.classList.remove('conseil');
    });
    const RANGS = ['en haut', 'au milieu', 'en bas'];
    const COLONNES = ['à gauche', 'au centre', 'à droite'];
    atelier('lanternes', (dire, gagne) => {
      feux = Array.from({ length: 9 }, (_, i) => el('button', {
        type: 'button', class: 'lanterne', 'aria-label': `Lanterne ${i + 1}`,
        onclick: () => {
          jeu.toucher(i);
          note(300 + i * 40, .15);
          peindre();
          dire(`${C.accord(++coups, 'touche')}.`);
          if (jeu.resolu()) gagne();
        }
      }));
      peindre();
      return el('div', { class: 'grille feux' }, feux);
    }, {
      indice: fort => {
        const i = jeu.solution()[0];
        feux[i].classList.add('conseil');
        return fort
          ? `Touchez la lanterne ${RANGS[Math.floor(i / 3)]}, ${COLONNES[i % 3]}.`
          : 'Ysaure désigne une lanterne : essayez celle qui palpite.';
      },
      recommencer: lanternes,
      jouer: (objet, n) => objet === 'lanterne' ? { apres: () => feux[n - 1].click() } : null
    });
  }

  function lagune() {
    const jeu = E.coquillages();
    const AIRS = [['Corail', 262], ['Ambre', 330], ['Lagon', 392], ['Nacre', 523]];
    let conques = [];
    let attentes = [];
    const plusTard = (action, delai) => attentes.push(setTimeout(action, delai));
    const fermer = ferme => conques.forEach(b => { b.disabled = ferme; });
    function allumer(k) {
      conques[k].classList.add('allume');
      note(AIRS[k][1], .3);
      plusTard(() => conques[k].classList.remove('allume'), 300);
    }
    function ecouter() {
      reveiller();
      jeu.reprendre();
      attentes.forEach(clearTimeout);
      conques.forEach(b => b.classList.remove('allume'));
      fermer(true);
      const air = jeu.sequence();
      air.forEach((k, n) => plusTard(() => allumer(k), 250 + n * 450));
      plusTard(() => fermer(false), 250 + air.length * 450);
    }
    let dire = () => {};
    const lancer = () => { dire(`Manche ${jeu.manche()} sur ${jeu.manches}.`); ecouter(); };
    atelier('lagune', (annoncer, gagne) => {
      dire = annoncer;
      conques = AIRS.map(([nom], k) => el('button', {
        type: 'button', class: `conque c${k}`, disabled: true,
        onclick: () => {
          allumer(k);
          const retour = jeu.jouer(k);
          if (retour === 'gagne') return gagne();
          if (retour === 'continue') return;
          dire(retour === 'manche' ? 'Juste ! L\'air s\'allonge.' : 'Fausse note. Écoutez de nouveau.');
          fermer(true);
          plusTard(ecouter, 800);
        }
      }, el('span', {}, nom)));
      return [el('div', { class: 'conques' }, conques),
        el('div', { class: 'actions' }, bouton('Écouter l\'air', lancer, true))];
    }, {
      indice: fort => fort
        ? `L'air de cette manche : ${jeu.sequence().map(k => AIRS[k][0]).join(', ')}.`
        : 'Fredonnez l\'air à voix basse, puis rejouez-le sans vous presser.',
      rejouer: lancer,
      recommencer: lagune,
      jouer: (objet, n) => {
        if (objet !== 'conque') return null;
        if (conques[n - 1].disabled) return { lignes: ['Écoutez d\'abord l\'air : écrivez « rejoue l\'air ».'] };
        return { apres: () => conques[n - 1].click() };
      }
    });
    nettoyer = () => attentes.forEach(clearTimeout);
  }

  function atoll() {
    const jeu = E.taquin();
    let coups = 0;
    let dalles = [];
    const peindre = () => jeu.cases().forEach((v, i) => {
      const b = dalles[i];
      b.textContent = v === 8 ? '' : String(v + 1);
      b.className = v === 8 ? 'dalle vide' : 'dalle';
      b.dataset.v = v;
      b.style.backgroundPosition = `${(v % 3) * 50}% ${Math.floor(v / 3) * 50}%`;
      b.setAttribute('aria-label', v === 8 ? 'Case vide' : `Dalle ${v + 1}`);
    });
    atelier('atoll', (dire, gagne) => {
      dalles = Array.from({ length: 9 }, (_, i) => el('button', {
        type: 'button',
        onclick: () => {
          if (!jeu.glisser(i)) return;
          note(180 + i * 20, .08);
          peindre();
          dire(`${C.accord(++coups, 'coup')}.`);
          if (jeu.resolu()) gagne();
        }
      }));
      peindre();
      return el('div', { class: 'taquin' },
        el('div', { class: 'grille dalles' }, dalles),
        el('figure', {}, el('img', { src: 'img/decors/atoll.png', alt: 'L\'image à reconstituer' }), el('figcaption', {}, 'Le modèle')));
    }, {
      indice: fort => fort
        ? `Faites glisser la dalle ${jeu.cases()[jeu.solution()[0]] + 1}.`
        : 'Placez d\'abord la rangée du haut, 1, 2, 3. La case vide doit finir en bas à droite.',
      recommencer: atoll,
      jouer: (objet, n) => {
        if (objet !== 'dalle') return null;
        const i = jeu.cases().indexOf(n - 1);
        const vide = jeu.cases().indexOf(8);
        const voisine = Math.abs(i % 3 - vide % 3) + Math.abs(Math.floor(i / 3) - Math.floor(vide / 3)) === 1;
        if (!voisine) return { lignes: [`La dalle ${n} ne peut pas glisser : elle ne touche pas le vide.`] };
        return { apres: () => dalles[i].click() };
      }
    });
  }

  function monterAuPhare() {
    lieu = 'phare';
    const mot = el('p', { class: 'mot', role: 'status' });
    const question = '« Je suis l\'île que vous n\'avez pas fini d\'explorer, et que pourtant vous ne quittez jamais. Qui suis-je ? »';
    changer(el('h2', {}, 'La lanterne du phare'), decor('quai'), el('div', { class: 'enigme' },
      el('p', { class: 'question' }, question),
      champReponse(texte => {
        if (!E.grandeEnigme(texte)) { mot.textContent = 'La flamme vacille. Cherchez plus près.'; return; }
        phareOuvert = true;
        complicite(3);
        [392, 494, 587, 784].forEach((f, i) => setTimeout(() => note(f, .4), i * 160));
        changer(el('h2', {}, 'La lanterne s\'embrase'), decor('quai'), el('div', { class: 'enigme gagnee' },
          el('p', {}, '« Vous-même, dit Ysaure. Les îles n\'étaient que des miroirs, des brumes et des jeux. Le voyage, lui, continue hors de l\'écran. »'),
          el('div', { class: 'actions' }, bouton('Voir la mer illuminée', mer, true), bouton('Parler à Ysaure', parler))));
      }), mot,
      el('div', { class: 'actions' }, bouton('Revenir à la mer', mer))));
    const champ = scene.querySelector('#reponse');
    enCours = {
      id: 'phare',
      indice: fort => fort ? 'Trois lettres, et vous les portez partout avec vous.' : CONSEILS.phare,
      repeter: () => question,
      repondre: texte => { champ.value = texte; champ.form.requestSubmit(); }
    };
    ambiance('quai');
  }

  // Causer avec Ysaure
  const HUMEURS = { joie: 'Elle sourit.', reve: 'Elle songe.', grave: 'Elle vous écoute avec attention.' };
  const CONSEILS = {
    quai: 'Commencez par l\'île qui vous attire. Il n\'y a pas d\'ordre, et un second archipel vous attend.',
    enigmes: 'Les lanternes sont traîtresses, la lagune demande de bonnes oreilles. Le sphinx, lui, aime les mots simples.',
    miroirs: 'Répondez sans vous corriger : le premier reflet est souvent le bon.',
    reflexes: 'Gardez la main près du bouton, et l\'œil sur la forme.',
    ballons: 'Personne ne sait quand un ballon éclate. Moi non plus.',
    sphinx: 'Dites le mot qu\'un enfant dirait.',
    lanternes: 'Toucher deux fois la même lanterne ne change rien. Choisissez lesquelles toucher une fois.',
    lagune: 'Fredonnez l\'air avant de le rejouer.',
    atoll: 'La rangée du haut, puis la colonne de gauche : le reste suit.',
    batisseurs: 'Au gué, pensez au retour. Aux jarres, au transvasement. À la crypte, changez peu à la fois. Au mur, lisez la clé.',
    gue: 'Ramener quelqu\'un n\'est pas reculer.',
    source: 'Regardez ce qui reste dans une jarre quand l\'autre est pleine.',
    crypte: 'Changez un seul signe à la fois, et écoutez la serrure.',
    mur: 'Les bords du signe sont les bords de la case.',
    phare: 'Cherchez plus près que la mer. Bien plus près.'
  };
  const fil = document.getElementById('fil');
  const choixCauserie = document.getElementById('causerie-choix');

  // Ce qu'Ysaure fait quand on lui demande quelque chose : `lignes` remplace sa réplique, `apres` agit sur le jeu.
  const contexte = () => ({
    lieu, perles: perles.size, secrets: carnet.liste().length, explorees: Object.keys(resultats), resolues: [...perles], phareOuvert
  });
  const REGLES_LIEUX = {
    quai: 'Cliquez sur une île, explorez-en autant que vous voulez, puis lisez votre carte.',
    enigmes: 'Choisissez une île : chaque énigme résolue donne une perle.',
    batisseurs: 'Choisissez une île : chaque épreuve résolue donne une perle.',
    miroirs: 'Choisissez la traversée, puis répondez à chaque phrase. Les touches 1 à 5 marchent aussi.',
    brumes: 'Une question à la fois, sur vos deux dernières semaines. Rien n\'est envoyé.',
    reflexes: 'Touchez les ronds, laissez passer les octogones.',
    ballons: 'Soufflez pour gagner des points, encaissez avant que le ballon n\'éclate.'
  };
  const conseil = fort => enCours?.indice ? enCours.indice(fort) : CONSEILS[lieu] || CONSEILS.quai;

  function aller(ou) {
    arrivee = false;
    if (ou === 'mer') return { apres: mer };
    if (ou in MERS) return { apres: () => { archipel = ou; mer(); } };
    if (ou === 'bilan') {
      return Object.keys(resultats).length || perles.size
        ? { apres: bilan }
        : { lignes: ['Votre carte est encore vierge : explorez une île d\'abord.'] };
    }
    if (ou === 'phare') {
      if (perles.size < PERLES_PHARE) return { lignes: [`La lanterne reste fermée : il faut quatre perles, vous en avez ${perles.size}.`] };
      return { apres: phareOuvert ? () => { archipel = 'enigmes'; mer(); } : monterAuPhare };
    }
    return { apres: () => {
      archipel = Object.keys(M.ARCHIPELS).find(nom => ou in M.ARCHIPELS[nom]) || 'reflets';
      positions[archipel] = ou;
      seuil(ou);
    } };
  }

  function agir(action) {
    const rien = texte => ({ lignes: [texte] });
    switch (action.type) {
      case 'aller': return aller(action.cible);
      case 'indice': return rien(conseil(action.fort));
      case 'commencer': {
        const id = auSeuil;
        return id ? { apres: () => ENTREES[id]()[0].click() } : rien('Abordez d\'abord une île : « emmène-moi au sphinx », par exemple.');
      }
      case 'regle': return rien(REGLES[enCours?.id || lieu] || REGLES_LIEUX[lieu] || CONSEILS.phare);
      case 'repeter': return rien(enCours?.repeter?.() || (enCours?.rejouer ? 'Écrivez « rejoue l\'air ».' : 'Aucune question n\'attend devant nous.'));
      case 'rejouer': return enCours?.rejouer ? { apres: enCours.rejouer } : rien('Rien à rejouer ici : c\'est à la lagune qu\'on chante.');
      case 'recommencer': return enCours?.recommencer ? { apres: enCours.recommencer } : rien('Il n\'y a pas d\'énigme en cours à recommencer.');
      case 'repondre': {
        const repondre = enCours?.repondre;
        return repondre ? { apres: () => repondre(action.texte) } : rien('Personne n\'attend de réponse ici. Le sphinx, lui, en raffole.');
      }
      case 'toucher': return enCours?.jouer?.(action.objet, action.n, action) || rien(AILLEURS[action.objet] || `Il n'y a pas de ${action.objet} à toucher ici.`);
      case 'son': muet = !action.actif; if (muet) window.speechSynthesis?.cancel(); return {};
      case 'voix': return reglerVoix(action.actif);
      case 'fermer': return { apres: () => {} };
      case 'effacer': return { apres: () => window.location.reload() };
      default: return {};
    }
  }

  const AILLEURS = {
    passeur: 'Le bac est au gué : écrivez « emmène-moi au gué ».',
    jarre: 'Les jarres sont à la source : écrivez « emmène-moi à la source ».',
    code: 'La serrure est dans la crypte : écrivez « emmène-moi à la crypte ».'
  };

  // La voix d'Ysaure : seulement une voix française installée sur l'appareil, pour que rien ne parte en ligne.
  let voixActive = false;
  const btnVoix = document.getElementById('causerie-voix');
  const voixFrancaise = () => window.speechSynthesis?.getVoices().find(v => v.lang.toLowerCase().startsWith('fr') && v.localService);
  function prononcer(texte) {
    const voix = voixActive && !muet && voixFrancaise();
    if (!voix) return;
    const parole = new window.SpeechSynthesisUtterance(texte.replace(/[«»◆◇]/g, ''));
    parole.voice = voix;
    parole.lang = voix.lang;
    window.speechSynthesis.speak(parole);
  }
  function reglerVoix(actif) {
    if (actif && !voixFrancaise()) return { lignes: ['Je ne trouve pas de voix française installée sur cet appareil : je continue par écrit.'] };
    voixActive = actif;
    if (actif) muet = false;
    else window.speechSynthesis?.cancel();
    btnVoix.setAttribute('aria-pressed', String(actif));
    return {};
  }
  if (window.speechSynthesis) {
    window.speechSynthesis.getVoices();   // certains navigateurs ne chargent la liste qu'à la première demande
    btnVoix.hidden = false;
    btnVoix.addEventListener('click', () => {
      const effet = reglerVoix(!voixActive);
      dit('elle', effet.lignes ? effet.lignes[0] : voixActive ? 'Je vais vous lire mes réponses.' : 'Je me tais, et j\'écris.');
    });
  }

  // Elle répond d'abord, puis referme la conversation pour qu'on voie ce qu'elle fait.
  let aFaire = null;
  let minuterie = 0;
  function executer() {
    clearTimeout(minuterie);
    const action = aFaire;
    aFaire = null;
    action?.();
  }
  // Échap ferme avant la fin du délai : on agit alors tout de suite. Le navigateur peut livrer cet événement
  // avec retard, d'où la vérification que la conversation n'a pas été rouverte entre-temps.
  causerie.addEventListener('close', () => { if (!causerie.open) { window.speechSynthesis?.cancel(); executer(); } });
  const fermer = () => { causerie.close(); executer(); };

  function dit(qui, texte) {
    // Espaces insécables : un guillemet ou un « ? » ne part pas seul à la ligne.
    fil.append(el('p', { class: qui }, texte.replace(/« /g, '«\u00a0').replace(/ ([»?!:;])/g, '\u00a0$1')));
    fil.scrollTop = fil.scrollHeight;
    if (qui === 'elle') prononcer(texte);
  }
  function humeur(h) {
    causerie.dataset.humeur = h;
    document.getElementById('causerie-humeur').textContent = HUMEURS[h] || '';
  }
  function jauger() {
    const n = Math.min(5, Math.ceil(palabres.variablesState.$('complicite') / 2));
    document.getElementById('complicite').textContent = 'Complicité ' + '◆'.repeat(n) + '◇'.repeat(5 - n);
  }
  function derouler() {
    while (palabres.canContinue) {
      const ligne = palabres.Continue().trim();
      const marque = (palabres.currentTags || []).find(t => t.startsWith('humeur:'));
      if (marque) humeur(marque.slice(7).trim());
      if (ligne) dit('elle', ligne);
    }
    choixCauserie.replaceChildren(
      ...palabres.currentChoices.map((c, i) => bouton(c.text, () => {
        dit('moi', c.text);
        palabres.ChooseChoiceIndex(i);
        derouler();
      })),
      bouton('Un conseil ?', () => dit('elle', conseil(false))),
      bouton('Que puis-je vous demander ?', () => {
        dit('moi', 'Que puis-je vous demander ?');
        ysaure.comprendre('que peux-tu faire').lignes.forEach(l => dit('elle', l));
      }));
    jauger();
  }
  function parler() {
    palabres.variablesState.$('perles', perles.size);
    fil.replaceChildren();
    humeur('joie');
    palabres.ChoosePathString('causerie');
    causerie.showModal();
    derouler();
    if (ysaure.nom()) dit('elle', `Heureuse de vous retrouver, ${ysaure.nom()}.`);
  }
  // Compréhension avancée, facultative : proposée seulement si ses fichiers accompagnent le jeu.
  const btnSens = document.getElementById('causerie-sens');
  let lireSens = null;
  let lectures = Promise.resolve();      // une phrase à la fois, dans l'ordre où elles sont dites
  if (location.protocol !== 'file:') {
    fetch('comprehension/moteur/transformers.min.js', { method: 'HEAD' }).then(r => {
      btnSens.hidden = !r.ok;
      document.getElementById('apropos-sens').hidden = !r.ok;
    }).catch(() => {});
  }
  btnSens.addEventListener('click', async () => {
    btnSens.disabled = true;
    btnSens.textContent = 'Chargement du modèle…';
    try {
      lireSens = await Sens.charger(Ressemblance.EXEMPLES);
      btnSens.textContent = 'Ysaure écoute le sens de vos phrases';
    } catch (erreur) {
      console.warn(erreur);
      btnSens.disabled = false;
      btnSens.textContent = 'Le chargement a échoué : réessayer (60 Mo)';
    }
  });

  let confidences = 0;
  document.getElementById('causerie-saisie').addEventListener('submit', e => {
    e.preventDefault();
    const champ = document.getElementById('mot');
    const texte = champ.value.trim();
    if (!texte) return;
    champ.value = '';
    if (!lireSens) return entendre(texte);
    lectures = lectures.then(async () => entendre(texte, await lireSens(texte).catch(() => null)));
  });
  function entendre(texte, sens) {
    window.speechSynthesis?.cancel();
    executer();                  // un ordre encore en attente est exécuté, jamais oublié
    const r = ysaure.comprendre(texte, { ...contexte(), sens });
    const effet = r.action ? agir(r.action) : {};
    dit('moi', texte);
    (effet.lignes || r.lignes).forEach(l => dit('elle', l));
    humeur(r.humeur);
    if (confidences++ < 4) { complicite(1); jauger(); }
    // Le texte d'aide « vous venez de signaler… » ne vaut que pour une détresse.
    if (r.aide) ouvrirAide(r.intention === 'detresse', r.vitale);
    if (effet.apres) {
      aFaire = effet.apres;
      minuterie = setTimeout(fermer, 900);
    }
  }
  document.getElementById('causerie-fermer').addEventListener('click', fermer);
  btnParler.addEventListener('click', parler);

  // Le seuil d'une île
  const ENTREES = {
    miroirs: () => [
      bouton('Traversée courte : 30 questions', () => miroirs(true), true),
      bouton('Traversée complète : 120 questions', () => miroirs(false))],
    brumes: () => [bouton('Répondre aux questions (2 minutes)', brumes, true)],
    reflexes: () => [bouton('Jouer (moins d\'une minute)', reflexes, true)],
    ballons: () => [bouton('Gonfler 10 ballons', ballons, true)],
    sphinx: () => [bouton('Écouter la première devinette', sphinx, true)],
    lanternes: () => [bouton('Entrer dans le temple', lanternes, true)],
    lagune: () => [bouton('Approcher des coquillages', lagune, true)],
    atoll: () => [bouton('Réparer la mosaïque', atoll, true)],
    gue: () => [bouton('Prendre la perche du bac', epreuves.gue, true)],
    source: () => [bouton('Saisir les jarres', epreuves.source, true)],
    crypte: () => [bouton('Toucher la serrure', epreuves.crypte, true)],
    mur: () => [bouton('Déchiffrer le mur', epreuves.mur, true)]
  };
  const PASSAGES_ENIGMES = ['sphinx', 'lanternes', 'lagune', 'atoll', 'gue', 'source', 'crypte', 'mur'];

  function seuil(id) {
    lieu = id;
    changer(
      el('h2', {}, NOMS[id]),
      decor(id),
      dialogue(PASSAGES_ENIGMES.includes(id) ? id : id + '_avant', () => [...ENTREES[id](), bouton('Revenir à la mer', mer)]));
    btnParler.hidden = id === 'brumes';
    auSeuil = id;
    ambiance(id);
  }

  function accoster(id, resultat) {
    if (!resultats[id]) complicite(1);
    resultats[id] = resultat;
    changer(
      el('h2', {}, NOMS[id]),
      decor(id),
      dialogue(id + '_apres', () => [
        bouton('Reprendre la mer', mer, true),
        bouton('Lire ma carte', bilan)]));
    btnParler.hidden = id === 'brumes';
    ambiance(id);
  }

  // Questionnaires : une question à la fois.
  function questionner(liste, fin, apresReponse) {
    const reponses = [];
    let i = 0;
    function touche(e) {
      const n = Number(e.key);
      if (!aide.open && n >= 1 && n <= liste(reponses)[i].choix.length) repondre(n - 1);
    }
    function repondre(k) {
      reponses[i] = liste(reponses)[i].choix[k].valeur;
      apresReponse?.(i, reponses);
      i++;
      if (i < liste(reponses).length) afficher();
      else fin(reponses.slice(0, i));
    }
    function afficher() {
      const questions = liste(reponses);
      const q = questions[i];
      scene.replaceChildren(el('div', { class: 'feuille' },
        el('div', { class: 'maree' }, el('span', { style: `width:${i / questions.length * 100}%` })),
        el('p', { class: 'compte' }, `Question ${i + 1} sur ${questions.length}`),
        q.consigne ? el('p', { class: 'consigne' }, q.consigne) : null,
        el('p', { class: 'question' }, q.texte),
        el('div', { class: 'reponses' }, q.choix.map((c, k) => el('button', {
          type: 'button',
          class: reponses[i] === c.valeur ? 'choisie' : null,
          onclick: () => repondre(k)
        }, el('kbd', {}, String(k + 1)), c.texte))),
        el('div', { class: 'actions' },
          i > 0 ? bouton('Question précédente', () => { i--; afficher(); }) : null,
          bouton('Faire demi-tour', mer))));
      scene.querySelector('.reponses button').focus();
    }
    changer();
    btnParler.hidden = true;
    document.addEventListener('keydown', touche);
    nettoyer = () => document.removeEventListener('keydown', touche);
    afficher();
  }

  function miroirs(court) {
    const questions = court ? C.apercu(D.bigfive.questions) : D.bigfive.questions;
    const liste = questions.map(q => ({ ...q, consigne: 'En général, à quel point cela vous décrit-il ?' }));
    questionner(() => liste, valeurs => {
      const reponses = questions.map((q, i) => ({ domain: q.domain, facet: q.facet, score: valeurs[i] }));
      accoster('miroirs', { court, traits: window.calculerBigFive(reponses) });
    });
  }

  function brumes() {
    const avec = q => q.questions.map(x => ({ ...x, consigne: q.consigne }));
    const phq = avec(D.phq9);
    const gad = avec(D.gad7);
    phq[9].consigne = null;   // la 10e question porte sa propre formulation
    // La 10e question du PHQ-9 ne se pose que si au moins un problème a été signalé.
    const demandeRetentissement = r => !(r.length >= 9 && r.slice(0, 9).every(v => v === 0));
    const liste = r => [...(demandeRetentissement(r) ? phq : phq.slice(0, 9)), ...gad];
    questionner(liste, valeurs => {
      const debutGad = valeurs.length - gad.length;
      const partiePhq = valeurs.slice(0, debutGad);
      accoster('brumes', {
        phq: C.scorePHQ9(partiePhq),
        gad: C.scoreGAD7(valeurs.slice(debutGad)),
        alerte: C.alerteSecurite(partiePhq)
      });
    }, (i, r) => {
      if (i === 8 && C.alerteSecurite(r)) ouvrirAide(true);
    });
  }

  // Mini-jeux : les scénarios jsPsych d'origine, avec des textes en français.
  function arene(id, consigne, scenario, mesurer) {
    const cible = el('div', { class: 'arene', id: 'arene' });
    let abandon = false;
    changer(cible, el('div', { class: 'arene-bas' }, el('span', {}, consigne),
      bouton('Faire demi-tour', () => { abandon = true; jsPsych.abortExperiment(); mer(); })));
    btnParler.hidden = true;
    const jsPsych = window.initJsPsych({
      display_element: cible,
      on_finish: () => { if (!abandon) accoster(id, mesurer(jsPsych.data.get().values())); }
    });
    const espace = e => {
      if (e.code !== 'Space') return;
      e.preventDefault();
      cible.querySelector('#go-nogo-btn:not([disabled])')?.click();
    };
    if (id === 'reflexes') {
      document.addEventListener('keydown', espace);
      nettoyer = () => document.removeEventListener('keydown', espace);
    }
    jsPsych.run([scenario(jsPsych)]);
  }

  function reflexes() {
    arene('reflexes', 'Rond : touchez (ou barre d\'espace). Octogone : ne faites rien.',
      jsPsych => window.jsPsychTimelineGoNoGo.createTimeline(jsPsych, {
        num_blocks: 1, num_trials: 40, probability: 0.75,
        trial_timeout: 800, fixation_duration: 400,
        text_object: { stimulusButton: 'Toucher' }
      }),
      C.statsReflexes);
  }

  function ballons() {
    arene('ballons', 'Soufflez pour gagner des points, encaissez avant que le ballon n\'éclate.',
      jsPsych => window.jsPsychTimelineBart.createTimeline(jsPsych, {
        num_blocks: 1, trials_per_block: 10, max_pumps: 20,
        show_instructions: false, show_end_results: false,
        text_object: {
          pump_button: 'Souffler', collect_button: 'Encaisser',
          current_value_label: 'Valeur du ballon', total_points_label: 'Total',
          point_display_format: p => `${p} points`, total_points_format: p => `${p}`
        }
      }),
      C.statsBallons);
  }

  // La carte de soi
  const NIVEAUX = { low: 'plutôt bas', neutral: 'au milieu', high: 'plutôt haut' };

  function carteMiroirs({ court, traits }) {
    return el('section', {},
      el('h3', {}, 'Votre caractère'),
      el('p', { class: 'note' }, court
        ? 'Aperçu sur 30 questions : indicatif seulement. La traversée complète est plus solide.'
        : 'Inventaire IPIP-NEO, 120 questions.'),
      el('p', { class: 'note' }, 'Les explications sont les textes d\'origine, et ils parlent fort. Plus votre repère est près du milieu, moins ils vous concernent.'),
      ['O', 'C', 'E', 'A', 'N'].map(d => {
        const t = D.bigfive.traits[d];
        const r = traits[d];
        return el('div', { class: 'trait' },
          el('p', {}, el('strong', {}, t.titre), ` : ${NIVEAUX[r.result]}`),
          el('div', {
            class: 'jauge', role: 'img',
            'aria-label': `${t.titre} : ${C.position(r.score, r.count)} sur 100`
          }, el('i'), el('span', { style: `left:${C.position(r.score, r.count)}%` })),
          el('details', {}, el('summary', {}, 'Ce que cela peut vouloir dire'),
            el('p', {}, t.resume), el('p', {}, t.niveaux[r.result])));
      }));
  }

  function carteBrumes({ phq, gad, alerte }) {
    const lourd = phq >= 10 || gad >= 10;
    return el('section', { class: alerte || lourd ? 'alerte' : null },
      el('h3', {}, 'Vos deux dernières semaines'),
      el('p', {}, el('strong', {}, 'Humeur (PHQ-9) : '), `${phq} sur 27, niveau ${C.niveauPHQ9(phq)}.`),
      el('p', {}, el('strong', {}, 'Inquiétude (GAD-7) : '), `${gad} sur 21, niveau ${C.niveauGAD7(gad)}.`),
      el('p', {}, 'Ce sont des questionnaires de repérage. Ils aident à décider s\'il faut en parler, ils ne disent pas ce que vous avez.'),
      lourd ? el('p', {}, el('strong', {}, 'À ce niveau, il est conseillé d\'en parler à votre médecin. Vous pouvez lui montrer cette page.')) : null,
      alerte ? el('p', {}, el('strong', {}, 'Vous avez signalé des pensées de mort ou de blessure. Ne les gardez pas pour vous : appelez le 3114, gratuit, jour et nuit. En urgence, le 15 ou le 112.')) : null);
  }

  function carteReflexes(r) {
    return el('section', {},
      el('h3', {}, 'Vos réflexes'),
      el('p', {}, `${C.accord(r.goReussis, 'rond')} sur ${r.go} touché${r.goReussis > 1 ? 's' : ''}`
        + (r.tempsMoyen == null ? '.' : `, en ${r.tempsMoyen} millisecondes en moyenne.`)),
      el('p', {}, `Devant l'octogone, votre main a cédé ${r.faussesAlertes} fois sur ${r.nogo}.`),
      el('p', { class: 'note' }, 'Une partie aussi courte ne permet aucune conclusion sur votre impulsivité ou votre attention.'));
  }

  function carteBallons(r) {
    return el('section', {},
      el('h3', {}, 'Votre goût du risque, ce jour-là'),
      el('p', {}, `${C.accord(r.ballons, 'ballon')}, dont ${C.accord(r.eclates, 'éclaté')}.`),
      el('p', {}, r.pompesMoyennes == null
        ? 'Aucun n\'a été encaissé.'
        : `Vous encaissiez après ${C.accord(r.pompesMoyennes, 'souffle')} en moyenne (éclatement possible entre le 1er et le 20e).`),
      el('p', { class: 'note' }, 'Les chercheurs se servent de ce jeu pour comparer des groupes. Pour une seule personne, une partie dit peu de chose.'));
  }

  const SECTIONS = { miroirs: carteMiroirs, brumes: carteBrumes, reflexes: carteReflexes, ballons: carteBallons };

  function bilan() {
    const vues = Object.keys(SECTIONS).filter(id => resultats[id]);
    changer(el('div', { class: 'bilan' },
      el('h2', {}, 'Votre carte'),
      el('p', {}, 'Elle montre des réponses et une partie de jeu, pas une personne entière. Ce n\'est pas un diagnostic.'),
      vues.map(id => SECTIONS[id](resultats[id])),
      perles.size ? el('section', {}, el('h3', {}, 'Vos perles'),
        el('p', {}, `${C.accord(perles.size, 'perle')} sur ${PERLES_TOUTES}. Ce sont des jeux : ils ne disent rien de votre intelligence.`)) : null,
      el('div', { class: 'actions' },
        bouton('Retour à la mer', mer, true),
        bouton('Imprimer', () => window.print()),
        bouton('Tout effacer', () => window.location.reload()))));
  }

  // Aide, toujours à portée.
  function ouvrirAide(depuisReponse, vitale = false) {
    document.getElementById('aide-texte').textContent = vitale
      ? 'Appelez le 15 ou le 112 maintenant, sans attendre. C\'est une urgence médicale.'
      : depuisReponse === true
        ? 'Vous venez de signaler des pensées de mort ou de vous blesser. Vous n\'avez pas à les porter sans aide.'
        : 'Si vous traversez un moment difficile, vous pouvez appeler.';
    document.querySelector('#aide-actions button').textContent = depuisReponse === true ? 'Continuer' : 'Fermer';
    aide.showModal();
  }
  document.getElementById('btn-aide').addEventListener('click', ouvrirAide);
  document.getElementById('btn-apropos').addEventListener('click', () => document.getElementById('apropos').showModal());

  const epreuves = window.Epreuves({ E, C, el, bouton, atelier, champReponse, note });
  mer();
})();
