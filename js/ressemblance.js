// Seconde chance quand aucune règle ne reconnaît la phrase : on la compare à des exemples, par les mots et
// les groupes de lettres qu'ils partagent. Un petit apprentissage sur place, sans modèle ni réseau.
// Les noms d'îles sont remplacés par « xlieu » avant la comparaison.
(function (racine) {
  'use strict';

  const EXEMPLES = {
    aller: [
      'je voudrais aller a xlieu', 'je tenterais bien xlieu', 'on essaie xlieu', 'si on allait a xlieu', 'xlieu me tente',
      'je choisis xlieu', 'retournons a xlieu', 'on retente xlieu', 'mettons le cap sur xlieu', 'pousse la barque jusqu a xlieu', 'je prends xlieu', 'on passe par xlieu',
      'conduisez la barque vers xlieu', 'faisons un tour a xlieu', 'xlieu ca me dit bien', 'accoste a xlieu', 'gagnons le large',
      'rentrons au port', 'on largue les amarres', 'ramene moi au point de depart'
    ],
    refus: [
      'laisse tomber xlieu', 'oublie xlieu', 'pas question', 'non merci pas ca', 'sans facon', 'je n y tiens pas',
      'on evite xlieu', 'pas maintenant', 'ne fais rien', 'annule ca', 'surtout ne change rien'
    ],
    indice: [
      'je seche', 'je cale', 'je suis perdu dans cette enigme', 'un petit truc pour avancer', 'mets moi sur la voie',
      'donne moi un coup de pouce', 'je n y arrive pas', 'comment m en sortir', 'sauve moi', 'eclaire moi', 'une petite aide',
      'je patauge', 'qu est ce que je dois essayer', 'file un tuyau', 'je ne trouve pas', 'c est trop complique pour moi'
    ],
    regle: [
      'comment ca se joue', 'on joue comment', 'comment on y joue', 'c est quoi le principe', 'quel est le but',
      'je ne comprends pas ce qu il faut faire', 'explique les consignes', 'a quoi on joue', 'que demande ce jeu',
      'comment fonctionne cette epreuve', 'rappelle moi comment on joue', 'je dois faire quoi exactement'
    ],
    repeter: [
      'tu as dit quoi', 'qu est ce que tu as dit', 'pardon tu disais', 'redis moi ca', 'j ai rate la question',
      'peux tu relire', 'c etait quoi deja', 'rappelle moi la question', 'la devinette c etait quoi'
    ],
    rejouer: [
      'j aimerais reentendre l air', 'fais chanter les coquillages', 'encore la melodie', 'joue le morceau une autre fois',
      'je veux ecouter de nouveau', 'repasse moi la musique', 'l air s il te plait'
    ],
    recommencer: [
      'je recommencerais bien', 'on repart du debut pour cette enigme', 'je me suis trompe je reprends', 'remise a zero',
      'encore une partie', 'on la refait', 'je veux rejouer depuis le debut', 'annule mes coups'
    ],
    etat: [
      'ou en est ma quete', 'c est quoi mon avancement', 'combien il m en reste', 'qu ai je deja fait', 'mon tableau de chasse',
      'j en ai fait combien', 'il me reste quoi', 'fais le point', 'quels sont mes progres', 'j ai gagne quoi jusqu ici'
    ],
    sonOff: [
      'tais toi un peu', 'ca fait trop de bruit', 'mets en sourdine', 'plus de son', 'les notes m agacent', 'baisse le volume', 'fais moins de bruit',
      'je prefere le calme', 'desactive l audio', 'pas de musique'
    ],
    sonOn: ['remets le son', 'je veux entendre la musique', 'active l audio', 'le son revient', 'fais de nouveau du bruit'],
    voixOn: [
      'parle a voix haute', 'lis tes reponses', 'je veux entendre ta voix', 'peux tu me parler pour de vrai', 'active ta voix',
      'lis moi ca', 'parle moi avec le son de ta voix'
    ],
    voixOff: ['arrete de parler a voix haute', 'coupe ta voix', 'ne lis plus tes reponses', 'reponds en silence'],
    fermer: [
      'bon j y vais', 'je te laisse', 'a la prochaine', 'on se revoit plus tard', 'fin de la discussion', 'j ai fini de causer',
      'je retourne jouer', 'a tout a l heure', 'allez salut', 'je file'
    ],
    viePrivee: [
      'vous gardez une trace', 'est ce que quelqu un lit nos echanges', 'mes donnees sont elles stockees',
      'c est confidentiel', 'ou partent mes reponses', 'tu retiens ce que je dis', 'suis je surveille', 'vous collectez des informations', 'mes secrets restent ils ici', 'rappelles tu tout ce que j ecris'
    ],
    diagnostic: [
      'tu crois que j ai un probleme', 'est ce que je vais bien dans ma tete', 'qu est ce que j ai comme maladie',
      'est ce grave ce que j ai', 'dis moi si je suis atteint', 'analyse ma personnalite et dis moi ce que j ai'
    ],
    nature: [
      'c est un vrai humain qui repond', 'je parle a une machine', 'tu es programme comment', 'il y a une personne qui tape',
      'es tu une intelligence artificielle', 'tu existes vraiment'
    ],
    devinette: [
      'invente moi une enigme', 'fais moi deviner quelque chose', 'teste moi avec une question', 'j ai envie d une colle',
      'a toi de me poser une devinette', 'jouons a deviner'
    ],
    suggerer: [
      'que me conseilles tu de faire', 'je ne sais pas ou aller', 'quelle destination maintenant', 'choisis pour moi', 'je ne sais plus quoi visiter',
      'ou pourrais je bien aller', 'qu y a t il a faire', 'propose moi quelque chose', 'guide moi pour la suite'
    ],
    capacites: [
      'qu est ce que je peux te dire', 'de quoi es tu capable', 'quelles sont tes fonctions', 'comment discuter avec toi',
      'quels ordres tu comprends'
    ],
    // Causerie ordinaire : ces exemples retiennent les autres quand on ne demande rien.
    rien: [
      'il fait beau aujourd hui', 'j ai mange des pates', 'ma soeur arrive demain', 'je regardais un film', 'mon chat dort',
      'c est joli ici', 'je pense a mes vacances', 'tu as de beaux cheveux', 'la mer me manque', 'je travaille trop',
      'j aime la musique douce', 'j ai faim', 'je suis content', 'tu as un animal', 'le voisin fait des travaux', 'quelle belle journee', 'raconte moi ta vie', 'je ne sais pas trop', 'peut etre bien', 'ah d accord'
    ]
  };

  // Les petits mots se retrouvent partout : ils ne doivent pas rapprocher deux phrases à eux seuls.
  const OUTILS = new Set(('a ai as au aux bien c ce ces d de des du elle en es est et il j je l la le les lui m ma mais me mes moi mon n ne nous '
    + 'on ou par pas plus pour qu que qui s sa se ses si son sur t ta te tes toi ton tu un une va vais vas vous y ca tout tres').split(' '));

  function traits(phrase) {
    const mots = phrase.split(' ').filter(Boolean);
    const liste = [];
    for (const mot of mots) {
      if (OUTILS.has(mot)) { liste.push('o:' + mot); continue; }
      liste.push('m:' + mot, 'r:' + mot.slice(0, 5));
      const borne = `^${mot}$`;
      for (let i = 0; i + 4 <= borne.length; i++) liste.push('g:' + borne.slice(i, i + 4));
    }
    for (let i = 0; i + 1 < mots.length; i++) liste.push(`b:${mots[i]} ${mots[i + 1]}`);
    return liste;
  }

  const tous = Object.entries(EXEMPLES).flatMap(([nom, phrases]) => phrases.map(phrase => ({ nom, phrase, traits: traits(phrase) })));
  const presence = new Map();
  for (const e of tous) for (const t of new Set(e.traits)) presence.set(t, (presence.get(t) || 0) + 1);
  // Ce qui est rare en dit plus long ; un trait jamais vu pèse comme le plus rare.
  const PART = { m: 1, r: .8, g: .35, b: .6, o: .25 };
  const poids = t => Math.log(1 + tous.length / (presence.get(t) || 1)) * PART[t[0]];

  function vecteur(liste) {
    const v = new Map();
    for (const t of liste) v.set(t, (v.get(t) || 0) + poids(t));
    const norme = Math.hypot(...v.values()) || 1;
    for (const [t, n] of v) v.set(t, n / norme);
    return v;
  }
  for (const e of tous) e.vecteur = vecteur(e.traits);

  // La meilleure famille d'exemples, sa ressemblance (0 à 1) et l'avance sur la suivante.
  function classer(phrase) {
    const v = vecteur(traits(phrase));
    const scores = new Map();
    for (const e of tous) {
      let s = 0;
      for (const [t, n] of v) s += n * (e.vecteur.get(t) || 0);
      if (s > (scores.get(e.nom) || 0)) scores.set(e.nom, s);
    }
    const [premier = ['rien', 0], second = ['rien', 0]] = [...scores].sort((a, b) => b[1] - a[1]);
    return { nom: premier[0], score: premier[1], avance: premier[1] - second[1] };
  }

  const Ressemblance = { classer, EXEMPLES };
  if (typeof module !== 'undefined' && module.exports) module.exports = Ressemblance;
  else racine.Ressemblance = Ressemblance;
})(this);
