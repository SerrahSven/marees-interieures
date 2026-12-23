// Les énigmes du second archipel, sans écran : utilisable dans la page et dans les tests.
// Rien ici ne mesure la personne : ce sont des jeux.
(function (racine) {
  'use strict';

  const plat = texte => String(texte).toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
  const sansArticle = texte => texte.replace(/^(?:(?:un|une|le|la|l|les|des|du|de) )+/, '');
  const normaliser = texte => sansArticle(plat(texte));

  // « C'est un trou, je crois » vaut « trou » ; « ce n'est pas un trou » ne vaut rien.
  const DEBUT = /^(?:(?:je (?:pense|crois|dirais|reponds)|j dirais)(?: que)? )?(?:(?:c est|ce serait|serait ce|est ce(?: que c est)?|ca doit etre|la reponse est)(?: (?:surement|peut etre))? )?/;
  const FIN = / (?:non|je crois|je pense|peut etre|bien sur)$/;
  const essentiel = texte => sansArticle(plat(texte).replace(DEBUT, '').replace(FIN, ''));

  const DEVINETTES = [
    { question: 'Plus on m\'en retire, plus je grandis. Qui suis-je ?', reponse: 'un trou', accepte: ['trou', 'trous'], indice: 'On me creuse.' },
    { question: 'J\'ai des villes sans maisons, des rivières sans eau et des montagnes sans pierres.', reponse: 'une carte', accepte: ['carte', 'cartes', 'carte geographique', 'carte marine', 'carte du monde', 'mappemonde', 'planisphere', 'atlas', 'globe', 'plan'], indice: 'Un marin me déplie.' },
    { question: 'Je réponds sans bouche et j\'entends sans oreilles.', reponse: 'l\'écho', accepte: ['echo', 'echos'], indice: 'Criez dans une grotte.' },
    { question: 'Plus je sèche, plus je suis mouillée.', reponse: 'une serviette', accepte: ['serviette', 'serviette de bain', 'serviette de plage', 'eponge'], indice: 'On m\'emporte après la baignade.' },
    { question: 'Il suffit de dire mon nom pour me briser.', reponse: 'le silence', accepte: ['silence'], indice: 'Chut.' }
  ];

  const devine = (i, texte) => DEVINETTES[i].accepte.includes(essentiel(texte));

  const SOI = ['moi', 'moi meme', 'mon moi', 'soi', 'soi meme', 'toi', 'toi meme', 'vous', 'vous meme', 'nous', 'nous meme', 'nous memes'];
  const grandeEnigme = texte => SOI.includes(essentiel(texte));

  const voisines = i => [i, i - 3, i + 3, i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1].filter(k => k >= 0 && k < 9);

  // Neuf lanternes : en toucher une change aussi ses voisines. Il faut les allumer toutes.
  function lanternes(hasard = Math.random) {
    const cases = Array(9).fill(true);
    const toucher = i => voisines(i).forEach(k => { cases[k] = !cases[k]; });
    do {
      for (let i = 0; i < 9; i++) if (hasard() < .5) toucher(i);
    } while (cases.every(Boolean));
    return {
      cases: () => [...cases],
      toucher,
      resolu: () => cases.every(Boolean),
      // La plus courte suite de touches qui allume tout.
      solution() {
        let meilleure = null;
        for (let masque = 0; masque < 512; masque++) {
          const essai = [...cases];
          const touches = [];
          for (let i = 0; i < 9; i++) {
            if (!(masque & 1 << i)) continue;
            touches.push(i);
            voisines(i).forEach(k => { essai[k] = !essai[k]; });
          }
          if (essai.every(Boolean) && (!meilleure || touches.length < meilleure.length)) meilleure = touches;
        }
        return meilleure;
      }
    };
  }

  // Les coquillages chantent : on rejoue leur air, un peu plus long à chaque manche.
  function coquillages(hasard = Math.random, derniere = 5) {
    const air = Array.from({ length: derniere }, () => Math.floor(hasard() * 4));
    let longueur = 2;
    let rang = 0;
    return {
      sequence: () => air.slice(0, longueur),
      manche: () => longueur - 1,
      manches: derniere - 1,
      // Quand l'air est rejoué, on repart de sa première note.
      reprendre() { rang = 0; },
      jouer(k) {
        if (k !== air[rang]) { rang = 0; return 'faux'; }
        rang++;
        if (rang < longueur) return 'continue';
        rang = 0;
        if (longueur === derniere) return 'gagne';
        longueur++;
        return 'manche';
      }
    };
  }

  // Taquin 3 × 3 ; 8 est la case vide. Mélangé par de vrais coups, donc toujours soluble.
  function taquin(hasard = Math.random) {
    const cases = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    const glissables = () => voisines(cases.indexOf(8)).filter(k => k !== cases.indexOf(8));
    const glisser = i => {
      if (!glissables().includes(i)) return false;
      const vide = cases.indexOf(8);
      [cases[vide], cases[i]] = [cases[i], cases[vide]];
      return true;
    };
    const resolu = () => cases.every((v, i) => v === i);
    let avant = -1;
    do {
      for (let n = 0; n < 24; n++) {
        const choix = glissables().filter(k => k !== avant);
        avant = cases.indexOf(8);
        glisser(choix[Math.floor(hasard() * choix.length)]);
      }
    } while (resolu());
    // La plus courte suite de dalles à toucher, cherchée en largeur (181 440 dispositions au plus).
    function solution() {
      const depart = cases.join('');
      const venu = new Map([[depart, null]]);
      const file = [depart];
      for (let n = 0; n < file.length && !venu.has('012345678'); n++) {
        const vide = file[n].indexOf('8');
        for (const k of voisines(vide)) {
          if (k === vide) continue;
          const essai = file[n].split('');
          [essai[vide], essai[k]] = [essai[k], essai[vide]];
          const suivant = essai.join('');
          if (!venu.has(suivant)) { venu.set(suivant, [file[n], k]); file.push(suivant); }
        }
      }
      const coups = [];
      for (let etat = '012345678'; venu.get(etat); etat = venu.get(etat)[0]) coups.unshift(venu.get(etat)[1]);
      return coups;
    }
    return { cases: () => [...cases], glisser, resolu, solution };
  }

  // Le bac d'Ysaure : elle n'emporte qu'un passager, et certains ne restent pas seuls ensemble.
  const PASSAGERS = ['loutre', 'poisson', 'algues'];
  const DANGERS = [['loutre', 'poisson', 'La loutre mangerait le poisson'], ['poisson', 'algues', 'Le poisson mangerait les algues']];
  function traversee(etat, qui) {
    if (qui && etat[qui] !== etat.barque) return { resultat: 'impossible' };
    const suivant = { ...etat, barque: etat.barque === 'depart' ? 'arrivee' : 'depart' };
    if (qui) suivant[qui] = suivant.barque;
    const danger = DANGERS.find(([a, b]) => suivant[a] === suivant[b] && suivant[a] !== suivant.barque);
    return danger ? { resultat: 'refus', pourquoi: danger[2] } : { resultat: 'ok', suivant };
  }
  const arrives = etat => PASSAGERS.every(p => etat[p] === 'arrivee');

  function passeur() {
    let etat = { barque: 'depart', loutre: 'depart', poisson: 'depart', algues: 'depart' };
    return {
      etat: () => ({ ...etat }),
      resolu: () => arrives(etat),
      // Une traversée dangereuse est refusée, sans rien changer : on ne perd jamais.
      passer(qui) {
        const { resultat, pourquoi, suivant } = traversee(etat, qui);
        if (suivant) etat = suivant;
        return { resultat: suivant && arrives(etat) ? 'gagne' : resultat, pourquoi };
      },
      solution() {
        const cle = e => Object.values(e).join();
        const vus = new Set([cle(etat)]);
        const file = [[etat, []]];
        for (let n = 0; n < file.length; n++) {
          const [courant, chemin] = file[n];
          if (arrives(courant)) return chemin;
          for (const qui of [null, ...PASSAGERS]) {
            const { suivant } = traversee(courant, qui);
            if (suivant && !vus.has(cle(suivant))) { vus.add(cle(suivant)); file.push([suivant, [...chemin, qui]]); }
          }
        }
        return [];
      }
    };
  }

  // Deux jarres et une source : obtenir une mesure exacte.
  const PROBLEMES = [{ capacites: [3, 5], but: 4 }, { capacites: [4, 9], but: 6 }, { capacites: [3, 7], but: 5 }];
  function verse(niveaux, capacites, geste, i) {
    const n = [...niveaux];
    if (geste === 'remplir') n[i] = capacites[i];
    else if (geste === 'vider') n[i] = 0;
    else {
      const quantite = Math.min(n[i], capacites[1 - i] - n[1 - i]);
      n[i] -= quantite;
      n[1 - i] += quantite;
    }
    return n;
  }
  function jarres(hasard = Math.random) {
    const { capacites, but } = PROBLEMES[Math.floor(hasard() * PROBLEMES.length)];
    let niveaux = [0, 0];
    return {
      capacites, but,
      niveaux: () => [...niveaux],
      resolu: () => niveaux.includes(but),
      // Faux quand le geste ne changerait rien.
      faire(geste, i) {
        const n = verse(niveaux, capacites, geste, i);
        if (n.join() === niveaux.join()) return false;
        niveaux = n;
        return true;
      },
      solution() {
        const vus = new Set([niveaux.join()]);
        const file = [[niveaux, []]];
        for (let k = 0; k < file.length; k++) {
          const [courant, chemin] = file[k];
          if (courant.includes(but)) return chemin;
          for (const geste of ['remplir', 'vider', 'verser']) {
            for (const i of [0, 1]) {
              const n = verse(courant, capacites, geste, i);
              if (!vus.has(n.join())) { vus.add(n.join()); file.push([n, [...chemin, [geste, i]]]); }
            }
          }
        }
        return [];
      }
    };
  }

  // La serrure de la crypte : quatre signes différents parmi six, à déduire.
  const SIGNES_CODE = ['ancre', 'étoile', 'lune', 'vague', 'clé', 'coquille'];
  function code(hasard = Math.random) {
    const reste = [...SIGNES_CODE];
    const secret = Array.from({ length: 4 }, () => reste.splice(Math.floor(hasard() * reste.length), 1)[0]);
    const essais = [];
    return {
      solution: () => [...secret],
      essais: () => essais.map(e => ({ ...e })),
      essayer(proposition) {
        if (proposition.length !== 4 || new Set(proposition).size !== 4 || !proposition.every(s => SIGNES_CODE.includes(s))) {
          return { erreur: 'quatre signes différents' };
        }
        const bien = proposition.filter((s, i) => s === secret[i]).length;
        const mal = proposition.filter(s => secret.includes(s)).length - bien;
        essais.push({ proposition: [...proposition], bien, mal });
        return { bien, mal, gagne: bien === 4 };
      }
    };
  }

  // Le chiffre des francs-maçons : chaque lettre est la case d'une grille, avec ou sans point.
  function glyphe(lettre) {
    const n = lettre.toUpperCase().charCodeAt(0) - 65;
    if (n < 18) {
      const rang = Math.floor(n % 9 / 3);
      const colonne = n % 3;
      return { cotes: [rang > 0 && 'haut', rang < 2 && 'bas', colonne > 0 && 'gauche', colonne < 2 && 'droite'].filter(Boolean), point: n >= 9 };
    }
    return { pointe: ['bas', 'droite', 'gauche', 'haut'][(n - 18) % 4], point: n >= 22 };
  }
  const MOTS = ['PHARE', 'MAREE', 'LUMIERE', 'COMPAS', 'EQUERRE', 'SILENCE', 'PIERRE', 'ACACIA', 'ANCRE', 'ETOILE'];
  function signes(hasard = Math.random) {
    const mot = MOTS[Math.floor(hasard() * MOTS.length)];
    return { mot: () => mot, devine: texte => essentiel(texte) === mot.toLowerCase() };
  }

  const Enigmes = {
    normaliser, essentiel, DEVINETTES, devine, grandeEnigme, lanternes, coquillages, taquin,
    passeur, jarres, PROBLEMES, code, SIGNES_CODE, glyphe, MOTS, signes
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Enigmes;
  else racine.Enigmes = Enigmes;
})(this);
