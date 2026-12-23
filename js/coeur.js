// Calculs du jeu, sans écran : utilisable dans la page et dans les tests.
(function (racine) {
  'use strict';

  function somme(reponses, nombre) {
    let total = 0;
    for (let i = 0; i < nombre; i++) {
      if (typeof reponses[i] !== 'number') return null;
      total += reponses[i];
    }
    return total;
  }

  // Seuils publiés par les auteurs des deux questionnaires.
  const niveau = (seuils, total) => seuils.find(([max]) => total <= max)[1];
  const SEUILS_PHQ9 = [[4, 'minimal'], [9, 'léger'], [14, 'modéré'], [19, 'modérément sévère'], [27, 'sévère']];
  const SEUILS_GAD7 = [[4, 'minimal'], [9, 'léger'], [14, 'modéré'], [21, 'sévère']];

  const moyenne = valeurs => valeurs.length
    ? Math.round(valeurs.reduce((a, b) => a + b, 0) / valeurs.length)
    : null;

  const COUPS = { phare: 3, constellation: 1, colonnes: 1, pierre: 3, fil: 1, acacia: 1, portrait: 3 };

  const Coeur = {
    scorePHQ9: reponses => somme(reponses, 9),
    scoreGAD7: reponses => somme(reponses, 7),
    niveauPHQ9: total => niveau(SEUILS_PHQ9, total),
    niveauGAD7: total => niveau(SEUILS_GAD7, total),
    alerteSecurite: reponses => reponses[8] > 0,

    apercu(items) {
      const vues = new Set();
      return items.filter(q => {
        const cle = q.domain + q.facet;
        if (vues.has(cle)) return false;
        vues.add(cle);
        return true;
      });
    },

    position: (score, nombre) => Math.round((score - nombre) / (nombre * 4) * 100),

    accord: (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`,

    // Les sept secrets des bâtisseurs : certains demandent trois coups.
    SECRETS: Object.keys(COUPS),
    carnetSecrets() {
      const coups = {};
      const trouves = [];
      return {
        frapper(id) {
          if (!Object.hasOwn(COUPS, id) || trouves.includes(id)) return false;
          coups[id] = (coups[id] || 0) + 1;
          if (coups[id] < COUPS[id]) return false;
          trouves.push(id);
          return true;
        },
        trouve: id => trouves.includes(id),
        liste: () => [...trouves],
        mot: () => 'VITRIOL'.slice(0, trouves.length),
        complet: () => trouves.length === Object.keys(COUPS).length
      };
    },

    statsBallons(lignes) {
      const essais = lignes.filter(l => typeof l.popped === 'boolean');
      return {
        ballons: essais.length,
        eclates: essais.filter(l => l.popped).length,
        pompesMoyennes: moyenne(essais.filter(l => !l.popped).map(l => l.pumps))
      };
    },

    statsReflexes(lignes) {
      const essais = lignes.filter(l => typeof l.is_go_trial === 'boolean');
      const go = essais.filter(l => l.is_go_trial);
      const nogo = essais.filter(l => !l.is_go_trial);
      const reussis = go.filter(l => l.response === 0);
      return {
        go: go.length,
        goReussis: reussis.length,
        nogo: nogo.length,
        faussesAlertes: nogo.filter(l => l.response === 0).length,
        tempsMoyen: moyenne(reussis.map(l => l.rt))
      };
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Coeur;
  else racine.Coeur = Coeur;
})(this);
