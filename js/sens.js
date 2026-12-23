// Facultatif : un petit modèle qui compare le SENS de la phrase à celui d'exemples. Il tourne dans le
// navigateur, avec des fichiers servis à côté du jeu : rien ne part ailleurs. Sans lui, le jeu reste entier.
(function (racine) {
  'use strict';

  const MODELE = 'Mozilla/moz-embeddings-en-fr';
  const ILES = /\b(sphinx|temple aux lanternes|lanternes?|lagune|atoll|mosaique|gue|source|crypte|mur|miroirs|baie des brumes|baie|brumes|recif|reflexes|crique|ballons|phare)\b/g;

  // Ce que le modèle compare : sans accents ni majuscules, les noms d'îles remplacés par « cette ile ».
  const aPlat = texte => String(texte).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(ILES, 'cette ile');
  const exemple = phrase => phrase.replace(/xlieu/g, 'cette ile');

  // La famille dont les trois exemples les plus proches ressemblent le plus, et son avance sur la suivante.
  function classer(v, exemples, voisins = 3) {
    const familles = new Map();
    for (const e of exemples) {
      let s = 0;
      for (let i = 0; i < v.length; i++) s += v[i] * e.v[i];
      if (!familles.has(e.nom)) familles.set(e.nom, []);
      familles.get(e.nom).push(s);
    }
    const [premier = ['rien', 0], second = ['rien', 0]] = [...familles].map(([nom, proches]) => {
      const haut = proches.sort((a, b) => b - a).slice(0, voisins);
      return [nom, haut.reduce((a, b) => a + b, 0) / haut.length];
    }).sort((a, b) => b[1] - a[1]);
    return { nom: premier[0], score: premier[1], avance: premier[1] - second[1] };
  }

  // Charge le modèle et apprend les exemples ; rend une fonction : phrase → Promise<{ nom, score, avance }>.
  async function charger(familles, base = 'comprehension/') {
    const chemin = suite => new URL(base + suite, document.baseURI).pathname;
    const T = await import(chemin('moteur/transformers.min.js'));
    T.env.allowRemoteModels = false;
    T.env.allowLocalModels = true;
    T.env.localModelPath = chemin('modele/');
    T.env.backends.onnx.wasm.wasmPaths = chemin('moteur/');
    T.env.backends.onnx.wasm.numThreads = 1;
    const extraire = await T.pipeline('feature-extraction', MODELE, { dtype: 'q8', device: 'wasm' });
    const vecteurs = async textes => (await extraire(textes.map(t => 'query: ' + t), { pooling: 'mean', normalize: true })).tolist();
    const connus = [];
    for (const [nom, phrases] of Object.entries(familles)) {
      for (const v of await vecteurs(phrases.map(exemple))) connus.push({ nom, v });
    }
    return async texte => classer((await vecteurs([aPlat(texte)]))[0], connus);
  }

  const Sens = { aPlat, exemple, classer, charger };
  if (typeof module !== 'undefined' && module.exports) module.exports = Sens;
  else racine.Sens = Sens;
})(this);
