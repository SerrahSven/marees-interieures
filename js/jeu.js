// Le déroulé du jeu : la mer, les quatre îles et la carte de soi.
(function () {
  'use strict';
  const D = window.DONNEES;
  const C = window.Coeur;
  const scene = document.getElementById('scene');
  const aide = document.getElementById('aide');
  const histoire = new window.inkjs.Story(D.histoire);

  const NOMS = {
    miroirs: "L'île aux miroirs",
    brumes: 'La baie des brumes',
    reflexes: 'Le récif des réflexes',
    ballons: 'La crique aux ballons'
  };
  const resultats = {};
  let arrivee = true;   // Ysaure se présente une seule fois.
  let position = null;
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
    annonce.hidden = true;
    scene.replaceChildren(...contenu);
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

  // La mer
  function mer() {
    const toile = el('canvas', {
      role: 'img', 'aria-label': 'Carte en pixels : quatre îles autour d\'un phare'
    });
    const carte = window.CarteMarine.creer(toile);
    let enRoute = false;
    // Les îles sont ouvertes dès l'arrivée, et c'est toute l'île qui se clique.
    const iles = Object.entries(window.CarteMarine.ILES).map(([id, p]) => el('button', {
      type: 'button',
      class: 'ile' + (resultats[id] ? ' faite' : ''),
      style: `left:${p.x / 3.2}%; top:${(p.y + 4) / 2}%`,
      onclick: async () => {
        if (enRoute) return;
        enRoute = true;
        arrivee = false;
        await carte.voguer(id);
        if (!toile.isConnected) return;   // on a changé d'écran pendant la traversée
        position = id;
        seuil(id);
      }
    }, el('span', {}, NOMS[id])));
    const boite = arrivee
      ? dialogue('quai', () => { arrivee = false; return []; })
      : Object.keys(resultats).length === 4
        ? dialogue('bilan', () => [bouton('Lire ma carte', bilan, true)])
        : null;

    // Les cachettes, posées par-dessus la mer.
    const [bx, by] = window.CarteMarine.portDe(position);
    const caches = Object.entries(S.lieux).filter(([, s]) => s.nom).map(([id, s]) => {
      const [x, y, l, h] = s.zone || [bx - 12, by - 14, 26, 22];
      return el('button', {
        type: 'button', class: 'cache', 'data-secret': id, 'aria-label': s.nom,
        style: `left:${x / 3.2}%; top:${y / 2}%; width:${l / 3.2}%; height:${h / 2}%`,
        onclick: () => frapper(id)
      });
    });
    const carnetVu = el('span', { class: 'carnet' });
    const montrerCarnet = () => {
      carte.reveler(carnet.liste());
      if (carnet.liste().length) carnetVu.replaceChildren('Secrets des bâtisseurs', pierres());
    };

    changer(el('div', { class: 'pont' },
      el('div', {},
        el('div', { class: 'mer' }, toile, iles, caches),
        el('div', { class: 'sous-mer' }, carnetVu,
          // Les quatre îles explorées : c'est Ysaure qui propose la carte.
          [1, 2, 3].includes(Object.keys(resultats).length) ? bouton('Lire ma carte', bilan) : null)),
      boite || el('p', { class: 'consigne-mer' }, 'Cliquez sur une île. Vous pouvez lire votre carte dès la première.')));
    carte.montrer(Object.keys(resultats), position);
    nettoyer = carte.arreter;
    rafraichirMer = montrerCarnet;
    montrerCarnet();
  }

  // Le seuil d'une île
  const ENTREES = {
    miroirs: () => [
      bouton('Traversée courte : 30 questions', () => miroirs(true), true),
      bouton('Traversée complète : 120 questions', () => miroirs(false))],
    brumes: () => [bouton('Répondre aux questions (2 minutes)', brumes, true)],
    reflexes: () => [bouton('Jouer (moins d\'une minute)', reflexes, true)],
    ballons: () => [bouton('Gonfler 10 ballons', ballons, true)]
  };

  function seuil(id) {
    changer(
      el('h2', {}, NOMS[id]),
      dialogue(id + '_avant', () => [...ENTREES[id](), bouton('Revenir à la mer', mer)]));
  }

  function accoster(id, resultat) {
    resultats[id] = resultat;
    changer(
      el('h2', {}, NOMS[id]),
      dialogue(id + '_apres', () => [
        bouton('Reprendre la mer', mer, true),
        bouton('Lire ma carte', bilan)]));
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
      el('div', { class: 'actions' },
        bouton('Retour à la mer', mer, true),
        bouton('Imprimer', () => window.print()),
        bouton('Tout effacer', () => window.location.reload()))));
  }

  // Aide, toujours à portée.
  function ouvrirAide(depuisReponse) {
    document.getElementById('aide-texte').textContent = depuisReponse === true
      ? 'Vous venez de signaler des pensées de mort ou de vous blesser. Vous n\'avez pas à les porter sans aide.'
      : 'Si vous traversez un moment difficile, vous pouvez appeler.';
    document.querySelector('#aide-actions button').textContent = depuisReponse === true ? 'Continuer' : 'Fermer';
    aide.showModal();
  }
  document.getElementById('btn-aide').addEventListener('click', ouvrirAide);

  mer();
})();
