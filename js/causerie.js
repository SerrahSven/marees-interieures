// Ce qu'Ysaure comprend quand on lui écrit : d'abord des formes de phrases, puis la ressemblance avec des exemples.
// Rien n'est envoyé ni gardé. Ce module dit quoi faire ; c'est jeu.js qui le fait.
(function (racine) {
  'use strict';
  const enNode = typeof module !== 'undefined' && module.exports;
  const E = enNode ? require('./enigmes.js') : racine.Enigmes;
  const R = enNode ? require('./ressemblance.js') : racine.Ressemblance;

  const plat = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, ' ');
  // Écritures familières et fautes courantes, ramenées à une seule forme.
  const FAMILIER = [[/\bkoi\b/g, 'quoi'], [/\bki\b/g, 'qui'], [/\b(pk|pkoi)\b/g, 'pourquoi'], [/\b(jsuis|chui|chuis)\b/g, 'je suis'],
    [/\bjveux\b/g, 'je veux'], [/\bjvais\b/g, 'je vais'], [/\bjai\b/g, 'j ai'], [/\bjenvie\b/g, 'j ai envie'], [/\benvi\b/g, 'envie'],
    [/\bplu\b/g, 'plus'], [/\bmourrir\b/g, 'mourir'], [/\bbloke/g, 'bloque'], [/\bcomprend\b/g, 'comprends'], [/\bc quoi\b/g, 'c est quoi']];
  const familier = t => FAMILIER.reduce((texte, [motif, forme]) => texte.replace(motif, forme), t);
  const net = t => familier(plat(t).replace(/[^a-z0-9]+/g, ' ').trim());

  // La détresse passe avant tout. Mieux vaut montrer l'aide une fois de trop.
  const DETRESSE = [
    /suicid/, /\b(me|m) tuer\b/, /\ben finir\b/, /\bmourir\b(?! de (rire|faim|soif|chaud|froid))/,
    /\bme (faire du mal|blesser|pendre|couper les veines|scarifie|mutile|foutre en l air)\b/, /\bme (scarifie|mutile)\b/,
    /\b(plus|pas) (envie|la force) (de |d )?(vivre|exister)\b/, /\b(veux|voudrais|envie de) plus (vivre|exister|etre la)\b/,
    /\b(veux|voudrais|envie de) (disparaitre|crever)\b/, /\bdisparaitre pour toujours\b/, /\ba quoi bon vivre\b/,
    /\bfin a (mes jours|ma vie)\b/, /\b(plus|jamais) me reveiller\b/, /\bme jeter (sous|du haut|d un|par la fenetre)/,
    /\b(plus|aucun) gout a (rien|la vie)\b/,
    /\b(veux|vais|voudrais|envie de|pour) (me|m) tue[rz]?\b/, /\bmarre de (vivre|la vie|ma vie)\b/, /\bmieux (mort|morte)\b/,
    /\b(veux|voudrais|envie d) (etre )?(mort|morte)\b(?! de )/, /\bvie (ne )?vaut (plus|pas) (la peine|le coup)\b/,
    /\b(autant|mieux vaut|je vais|je devrais) disparaitre\b/, /\bmieux sans moi\b/, /\bne me regrett/,
    /\b(plus|aucune) raison de vivre\b/, /\bassez de (vivre|la vie)\b/, /\bplus la force de continuer\b/,
    /\brien ne me retient\b/, /\bvais (sauter|me jeter) (du|d un|de la|sous|par)\b/,
    /\bme (fais|ferais|ferai) (bien )?du mal\b/, /\b(la|ma) vie (n a |a )?(plus (aucun |de |le moindre )?|aucun )sens\b/
  ];
  // Le geste est déjà fait : c'est une urgence médicale, le 15 passe devant tout.
  const VITALE = [
    /\b(avaler?|pris|prendre|gober?|bu)\b.*\b((tous|tout|toute|toutes) (la|les|mes|ma)|plein|trop|beaucoup|un tas|une boite)\b.*\b(cachets?|medicaments?|comprimes?|pilules?|somniferes?)\b/,
    /\b(overdose|surdose)\b/, /\b(ouvert|coupe|tranche) les veines\b/
  ];
  const reconnait = (motifs, texte) => {
    const phrase = familier(plat(texte).replace(/\s+/g, ' '));
    return motifs.some(r => r.test(phrase));
  };
  const vitale = texte => reconnait(VITALE, texte);
  const detresse = texte => vitale(texte) || reconnait(DETRESSE, texte);

  const AIDE = [
    'Ce que vous écrivez là compte, et je ne suis qu\'un personnage de jeu.',
    'Ne gardez pas cela pour vous : le 3114 répond gratuitement, jour et nuit. En urgence, le 15 ou le 112.'
  ];

  const AIDE_VITALE = [
    'Appelez le 15 ou le 112 maintenant, sans attendre : c\'est une urgence médicale.',
    'Prévenez aussi quelqu\'un près de vous. Je ne suis qu\'un personnage de jeu et je ne peux appeler personne.'
  ];

  // ---------- De quoi on cause : [sujet, motif, humeur, réponses à tour de rôle] ----------
  const SUJETS = [
    ['mieux', /\b(je vais|ca va|je me sens|je me porte) (beaucoup |un peu |bien )?mieux\b/, 'joie', [
      'Voilà la meilleure nouvelle de la marée.', 'J\'en suis heureuse. Gardez ce qui vous a fait du bien.']],
    ['triste', /\b(m|l) a (quitte|largue)|\b(rupture|divorce|deuil|enterrement)\b|\b(me|nous) manque\b|\b(dur|difficile|pas facile) (en ce moment|ces (temps|jours|derniers temps))|\b(triste|(?<!dors |dort |dormi )mal|seul|seule|pleur|deprim|vide|cafard|chagrin)|sers a rien|bon a rien|bonne a rien|\bpas (tres )?(fort|terrible|la forme|top|bien)\b|\bca va pas\b|\bpeux plus\b|\ba bout\b|bout du rouleau/, 'grave', [
      'Je vous entends. Une journée lourde n\'a pas à être jolie pour être dite.',
      'Cela a l\'air pesant. Y a-t-il quelqu\'un à qui vous pourriez en parler ce soir ? Le bouton « Besoin d\'aide ? » reste là.']],
    ['fatigue', /\b(fatigu|epuis|creve\b|sommeil|dormir|vanne|dor(s|t|mi) mal|insomni)/, 'reve', [
      'La mer aussi a ses heures basses. Rien ne presse ici.',
      'Alors allons doucement. Une seule île par jour suffit.']],
    ['peur', /\b(peur|angoiss|stress|inquie|anxi)/, 'grave', [
      'La peur grossit dans le brouillard. La nommer, c\'est déjà allumer une lanterne.',
      'Respirez avec la houle : quatre temps pour inspirer, six pour souffler.']],
    ['colere', /\b(colere|enerv|furieu|rage\b|ras le bol|marre|saoule)/, 'grave', [
      'La tempête a le droit de passer. Laissez-la dire ce qu\'elle a à dire avant de reprendre la barre.',
      'Il y a des jours où tout agace. Qu\'est-ce qui a soufflé le premier ?']],
    ['forme', /comment (vas[ -]tu|allez[ -]vous|tu vas|vous allez|ca va)|\b(tu|vous) (vas|allez) bien\b|bonne journee|^ca va( *\?)?$/, 'joie', [
      'La marée a été polie avec moi. Et vous ?',
      'Trois mouettes, un héron et un thé : une bonne journée. Et de votre côté, et vous ?']],
    ['amour', /\b(je t aime|je vous aime|amoureu|amour\b)/, 'joie', [
      'C\'est gentil. Gardez-en surtout pour les gens qui ont des mains.',
      'L\'amour est la seule carte que je ne sais pas dessiner.']],
    ['compliment', /\b(belle|gentille?|sympa|adorable|doue|douee|bravo)\b|j aime bien (ce jeu|ta|votre)|\b(tu me fais|vous me faites) rire\b/, 'joie', [
      'Vous allez me faire rougir, et la marée n\'attend pas.',
      'Merci. On ne m\'en dit pas souvent autant, au milieu de l\'eau.']],
    ['reproche', /\b(nul|nulle|idiot|idiote|bete|chiant|chiante|inutile|stupide)\b/, 'grave', [
      'Soit. Je ne suis qu\'un personnage, et pas toujours le plus fin. Dites-moi ce qui vous manque.',
      'Si je vous ai mal compris, essayez « que peux-tu faire ? ».']],
    ['ennui', /\b(ennui|ennuie|barbe|lassant)/, 'reve', [
      'Alors bougeons : une devinette ? Écrivez « pose-moi une devinette ».',
      'Le calme plat est pénible. La lagune, elle, fait du bruit.']],
    ['joie', /\b(heureu|content|joie|super|bien\b|genial|cool|fier|fiere|reussi|gagne)/, 'joie', [
      'Voilà une bonne marée. Gardez-en un peu pour les jours creux.',
      'Cela se voit : la barque file mieux quand le cœur est léger.']],
    ['salut', /\b(bonjour|salut|coucou|bonsoir|hello)\b/, 'joie', [
      'Bonjour. La mer vous attendait.', 'Re-bonjour. La mer ne s\'en lasse pas, moi non plus.']],
    ['merci', /\bmerci/, 'joie', ['C\'est moi qui vous remercie de la compagnie.', 'Avec plaisir. Les marées sont longues quand on est seule.']],
    ['identite', /\b(tu es qui|t es qui|vous etes qui|qui es|qui etes|parle[sz]?[ -]moi de (toi|vous)\b|raconte[sz]?[ -]moi (toi|vous|ta vie|qui tu es)\b|ton nom|votre nom|tu t appelles|vous vous appelez|ysaure)/, 'reve', [
      'Ysaure Brisant, mage des marées. Gardienne de ce phare, faute de meilleur candidat.',
      'Une femme qui lit l\'eau. Et un personnage de jeu, ne l\'oubliez pas tout à fait.']],
    ['age', /\b(quel age|ton age|votre age|vieille|ne quand|nee quand)/, 'reve', [
      'J\'ai cessé de compter après la quarantième grande marée.',
      'Assez pour avoir vu le phare repeint trois fois.']],
    ['preference', /\b(prefer|favori|tu aimes|vous aimez|ton ile|votre ile)/, 'joie', [
      'La lagune, quand personne ne la regarde. Elle chante faux et s\'en moque.',
      'J\'aime le thé trop fort, les cartes froissées et le sphinx quand il se trompe.']],
    ['enfants', /\b(enfants?|marie|mariee|mari|epoux)\b/, 'reve', [
      'Ni mari ni enfants : un phare. C\'est déjà beaucoup de vitres à laver.']],
    ['passe', /\b(passe|enfance|souvenir|famille|parents|mere|pere|d ou (viens|venez))/, 'reve', [
      'Ma mère ramendait des filets. C\'est elle qui m\'a appris qu\'un nœud se défait par où il s\'est fait.',
      'Je suis arrivée par une nuit sans lune, et le gardien d\'avant cherchait justement quelqu\'un.']],
    ['maison', /\b(maison|habite|habitez|chez toi|chez vous|vis tu|vivez vous)/, 'reve', [
      'Sous la lanterne : un lit, une bouilloire et trop de cartes.',
      'Ici. La nuit, on entend la mer compter les marches.']],
    ['blague', /\b(blague|rigoler|fais moi rire|drole)/, 'joie', [
      'Pourquoi le phare ne se fâche-t-il jamais ? Parce qu\'il garde son calme à la lanterne. Pardon.',
      'Un marin demande au sphinx son chemin. Il attend encore la devinette du retour.']],
    ['histoire', /\b(histoire|conte|raconte)/, 'reve', [
      'Un pêcheur voulait garder la marée dans un bocal. Il obtint de l\'eau, très sage et parfaitement morte. Certaines choses ne vivent qu\'en allant et venant.',
      'Il y avait une île qui se croyait un continent, jusqu\'au jour où un enfant en fit le tour avant le goûter.']],
    ['reve', /\b(reve|reves|cauchemar)/, 'reve', [
      'Je rêve souvent d\'un quai sans bout. Et vous, qu\'avez-vous vu cette nuit ?',
      'Les rêves sont des marées : on ne les retient pas, on regarde ce qu\'elles laissent.']],
    ['temps', /\b(meteo|temps qu il|pluie|soleil|orage|vent)\b/, 'reve', [
      'Ici il fait beau jusqu\'à preuve du contraire, et la preuve arrive souvent vers quatre heures.',
      'Le vent tourne. Rien de grave, seulement du linge à rentrer.']],
    ['manger', /\b(manger|faim|the|cafe|repas|cuisine)\b/, 'joie', [
      'Du thé, toujours. Et de la soupe de ce que le filet veut bien donner.',
      'Mangez quelque chose. On lit mal les marées le ventre vide.']],
    ['magie', /\b(magie|magique|pouvoir|sort|sortilege|don)\b/, 'reve', [
      'Ma magie consiste surtout à regarder longtemps.',
      'Je fais tourner les courants les mardis. Le reste du temps, je les observe.']],
    ['amis', /\b(ami|amie|amis|copain|copine)\b/, 'reve', [
      'J\'en ai peu, et de vieux : un sphinx, un héron et la marée. Et vous, qui est là pour vous ?',
      'Un ami, c\'est quelqu\'un qui reste quand la conversation s\'arrête. Vous en avez un à appeler ?']],
    ['travail', /\b(travail|boulot|ecole|examen|cours|chef|patron|bureau)\b/, 'grave', [
      'Les courants de là-bas sont rudes. Qu\'est-ce qui vous prend le plus, en ce moment ?',
      'Posez le sac un instant. Il sera encore là, malheureusement, mais vos épaules aussi.']],
    ['phare', /\bphare/, 'reve', [
      'Le phare ne dit pas où aller. Il dit seulement où sont les rochers.',
      'Sa lanterne brûle mieux à chaque île explorée. Il cache aussi autre chose.']],
    ['enigme', /\b(enigme|devinette|puzzle)/, 'joie', [
      'Huit énigmes vous attendent : quatre dans la mer des énigmes, quatre chez les bâtisseurs. Sur chacune, demandez-moi un indice.',
      'Quand vous bloquez, changez de bout : commencez par la fin.']],
    ['secret', /\b(secret|macon|equerre|compas)/, 'reve', [
      'Des bâtisseurs ont laissé sept traces sur la première mer. Touchez ce qui semble n\'être que décor.',
      'Certaines pierres demandent trois coups.']],
    ['mer', /\b(mer\b|maree|ocean|vague|bateau|barque|ile)/, 'reve', [
      'La mer ne garde aucune forme, et pourtant on la reconnaît. Vous aussi.',
      'Chaque île montre un reflet. Aucune ne montre tout.']],
    ['savoir', /\b(tu sais|sais tu|vous savez|savez vous)\b/, 'joie', [
      'Pas tout. Je lis les marées et je tiens le phare. Pour le reste, demandez « que peux-tu faire ? ».']],
    ['accord', /^(oui|ouais|d accord|ok|peut etre|non|bof)\b/, 'reve', [
      'Bien. La mer prend les réponses courtes aussi.',
      'Entendu. Prenez votre temps.']],
    ['adieu', /\b(au revoir|adieu|a bientot|bye|bonne nuit)/, 'reve', ['Que la marée vous soit douce.', 'À bientôt. Le phare reste allumé.']]
  ];

  const sujet = texte => SUJETS.find(([, motif]) => motif.test(plat(texte)));
  const theme = texte => (sujet(texte) || ['inconnu'])[0];

  // ---------- Les lieux, sous les noms qu'on leur donne ----------
  const LIEUX = {
    miroirs: ['miroirs', 'miroir', 'personnalite', 'caractere', 'cristaux'],
    brumes: ['brumes', 'brume', 'baie', 'humeur'],
    reflexes: ['reflexes', 'reflexe', 'recif'],
    ballons: ['ballons', 'ballon', 'crique'],
    sphinx: ['sphinx', 'rocher'],
    lanternes: ['lanternes', 'temple'],
    lagune: ['lagune', 'coquillages', 'coquillage', 'conques'],
    atoll: ['atoll', 'mosaique', 'taquin', 'puzzle'],
    gue: ['gue', 'passeur', 'bac'],
    source: ['source', 'jarres', 'jarre', 'fontaine'],
    crypte: ['crypte', 'serrure', 'coffre'],
    mur: ['mur', 'signes', 'symboles'],
    phare: ['lanterne du phare', 'phare'],
    bilan: ['ma carte', 'mes resultats', 'mon bilan', 'bilan', 'resultats'],
    reflets: ['reflets', 'premier archipel', 'premiere mer'],
    enigmes: ['second archipel', 'deuxieme archipel', 'mer des enigmes', 'enigmes', 'devinettes'],
    mer: ['mer', 'carte', 'accueil', 'eau', 'd ici', 'dehors', 'debut', 'depart', 'port'],
    perles: ['perles', 'perle'],
    secrets: ['secrets', 'secret'],
    batisseurs: ['mer des batisseurs', 'archipel des batisseurs', 'troisieme archipel', 'troisieme mer', 'batisseurs']
  };
  const NOMS = {
    miroirs: 'L\'île aux miroirs', brumes: 'La baie des brumes', reflexes: 'Le récif des réflexes', ballons: 'La crique aux ballons',
    sphinx: 'Le rocher du sphinx', lanternes: 'Le temple aux lanternes', lagune: 'La lagune qui chante', atoll: 'L\'atoll brisé',
    gue: 'Le gué du passeur', source: 'La source aux jarres', crypte: 'La crypte au code', mur: 'Le mur aux signes',
    phare: 'La lanterne du phare', quai: 'La mer des reflets', enigmes: 'La mer des énigmes', batisseurs: 'La mer des bâtisseurs', bilan: 'Devant votre carte'
  };
  const INFOS = {
    miroirs: 'L\'île aux miroirs pose des questions sur votre caractère : cinq grands traits, en 30 ou 120 questions.',
    brumes: 'La baie des brumes demande comment se sont passées vos deux dernières semaines, côté humeur et inquiétude. Ce n\'est pas un diagnostic.',
    reflexes: 'Au récif des réflexes, on touche les ronds et on laisse passer les octogones.',
    ballons: 'À la crique, on gonfle dix ballons : chaque souffle rapporte, mais un ballon peut éclater.',
    sphinx: 'Le sphinx pose cinq devinettes et attend vos réponses, écrites.',
    lanternes: 'Au temple, neuf lanternes : en toucher une change aussi ses voisines. Il faut les allumer toutes.',
    lagune: 'La lagune chante un air sur quatre coquillages, un peu plus long à chaque manche.',
    atoll: 'L\'atoll est une mosaïque brisée en neuf dalles qu\'on fait glisser jusqu\'à retrouver l\'image.',
    gue: 'Au gué, mon bac ne prend qu\'un passager : la loutre, le poisson et le panier d\'algues doivent tous passer, sans qu\'aucun ne soit mangé.',
    source: 'À la source, deux jarres sans repères : on obtient une quantité exacte en remplissant, vidant et versant.',
    crypte: 'La porte de la crypte attend quatre signes différents parmi six. Chaque essai dit combien sont bien ou mal placés.',
    mur: 'Sur le mur, un mot gravé dans le chiffre des francs-maçons. La clé est affichée à côté.',
    batisseurs: 'La mer des bâtisseurs : un bac, des jarres, une serrure et un alphabet secret. Chaque épreuve donne une perle.',
    phare: 'Le phare ne dit pas où aller. Sa lanterne s\'ouvre avec quatre perles, gagnées où vous voulez.',
    bilan: 'Votre carte rassemble ce que vos réponses et vos parties dessinent. Ce n\'est pas un diagnostic.',
    reflets: 'La première mer a quatre îles où l\'on se regarde : caractère, humeur, réflexes, goût du risque.',
    enigmes: 'La mer des énigmes : devinettes, lanternes, coquillages et mosaïque. Rien n\'y est mesuré ; chacune donne une perle.',
    mer: 'Trois mers : les reflets, où l\'on se regarde, puis les énigmes et les bâtisseurs, où l\'on joue.',
    perles: 'Chaque énigme résolue donne une perle. Avec quatre, au choix parmi les huit, la lanterne du phare s\'ouvre.',
    secrets: 'Sept traces de bâtisseurs sont cachées sur la première mer. Touchez ce qui semble n\'être que décor.'
  };

  // « sfinx », « sphynx » ou « lagunne » doivent mener au bon endroit.
  const cle = mot => mot.replace(/ph/g, 'f').replace(/y/g, 'i').replace(/(.)\1+/g, '$1');
  function proche(a, b) {
    if (a === b) return true;
    if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    const reste = (x, y) => a.slice(x) === b.slice(y);
    return reste(i + 1, i + 1) || reste(i + 1, i) || reste(i, i + 1);
  }
  // Des mots courants qui ressemblent à un nom de lieu sans en être un.
  const COURANTS = ['parle', 'parles', 'parlez', 'perdu', 'perds', 'passe', 'porte'];
  // Les noms de plusieurs mots d'abord, pour que « ma carte » ne soit pas pris pour « carte ».
  const NOMMAGES = Object.entries(LIEUX).flatMap(([id, noms]) => noms.map(nom => [id, nom]))
    .sort((a, b) => b[1].split(' ').length - a[1].split(' ').length);
  function cible(phrase) {
    for (const [id, nom] of NOMMAGES) if (nom.includes(' ') && ` ${phrase} `.includes(` ${nom} `)) return id;
    const mots = phrase.split(' ').map(cle);
    for (const [id, nom] of NOMMAGES) if (!nom.includes(' ') && mots.includes(cle(nom))) return id;
    for (const [id, nom] of NOMMAGES) if (!nom.includes(' ') && mots.some(m => !COURANTS.includes(m) && proche(m, cle(nom)))) return id;
    return null;
  }

  const VERBES = /\b(commence|commencer|commencons|va|vas|aller|allons|allez|emmene|emmener|amene|amener|conduis|conduire|mene|mener|direction|cap|montre|montrer|voir|visiter|visite|explorer|explore|ouvre|ouvrir|essayer|essaie|faire|jouer|joue|retour|retourne|retourner|reviens|revenir|rentrer|rentre|sors|sortir|file|filer|filons|ramene|ramener|reconduis|monte|monter|vogue|voguer|navigue|naviguer|partons|pars)\b/;
  const PETITS = /\b(le|la|les|l|au|aux|a|sur|vers|de|du|des|d|ile|iles|s|il|te|vous|plait|stp|moi|on|nous|alors|maintenant)\b/g;
  // « La lagune », seul, vaut « emmène-moi à la lagune ».
  const nommeSeul = (phrase, id) => {
    let reste = ` ${phrase} `.replace(PETITS, ' ');
    for (const nom of [...LIEUX[id], 'baie', 'crique', 'recif', 'temple', 'rocher', 'lagune', 'atoll', 'gue', 'source', 'crypte', 'mur']) reste = reste.replace(` ${nom} `, ' ');
    return reste.trim().split(/\s+/).filter(m => m && !LIEUX[id].some(n => proche(cle(m), cle(n)))).length === 0;
  };

  // ---------- Les coups joués à la demande ----------
  const CHIFFRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9 };
  const nombre = phrase => {
    const m = phrase.match(/\b([1-9])\b/) || phrase.match(/\b(?:numero |dalle |lanterne |tuile |case )(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf)\b/);
    return m ? (CHIFFRES[m[1]] || Number(m[1])) : null;
  };
  const CONQUES = { corail: 1, ambre: 2, lagon: 3, nacre: 4 };
  function coup(phrase, lieu) {
    if (lieu === 'gue') {
      const qui = phrase.match(/\b(loutre|poisson|algues)\b/)?.[1];
      if (qui && /\b(passe|passer|embarque|embarquer|prends|prendre|emmene|emmener|traverse|traverser|ramene|ramener|fais)\b/.test(phrase)) {
        return { type: 'toucher', objet: 'passeur', qui };
      }
      if (!qui && /^(re)?traverse$|\b(traverse|traverser|retraverse|passe|pars|repars|rame)\b.*\b(a vide|seule?|sans (rien|personne))\b/.test(phrase)) {
        return { type: 'toucher', objet: 'passeur', qui: null };
      }
    }
    if (lieu === 'source') {
      const verbe = phrase.match(/^(?:je (?:veux )?)?(rempli\w*|vide\w*|verse\w*|transvase\w*)\b/)?.[1];
      const tailles = [...phrase.matchAll(/\b(grande|petite)\b/g)].map(m => m[1]);
      if (verbe && tailles.length) {
        const geste = verbe.startsWith('rem') ? 'remplir' : verbe.startsWith('vid') ? 'vider' : 'verser';
        // « Verse dans la grande » part de la petite.
        const inverse = geste === 'verser' && tailles.length === 1 && /\bdans (la )?(grande|petite)\b/.test(phrase);
        return { type: 'toucher', objet: 'jarre', geste, taille: inverse ? (tailles[0] === 'grande' ? 'petite' : 'grande') : tailles[0] };
      }
    }
    if (lieu === 'crypte') {
      const signes = [...phrase.matchAll(/\b(ancre|etoile|lune|vague|cle|coquille)\b/g)].map(m => ({ etoile: 'étoile', cle: 'clé' })[m[1]] || m[1]);
      if (signes.length === 4) return { type: 'toucher', objet: 'code', signes };
    }
    const conque = Object.keys(CONQUES).find(c => new RegExp(`\\b${c}\\b`).test(phrase));
    if (conque && /^(joue|touche|appuie|clique|chante|tape)?\b.*\b(corail|ambre|lagon|nacre)$/.test(phrase)) {
      return { type: 'toucher', objet: 'conque', n: CONQUES[conque] };
    }
    const designe = lieu === 'lanternes' && /\b(touche|touches|allume|appuie|clique)\b/.test(phrase);
    if ((/\blanterne\b/.test(phrase) || designe) && !/lanterne du phare/.test(phrase)) {
      let n = nombre(phrase);
      if (!n) {
        const rang = /\bhaut\b/.test(phrase) ? 0 : /\bbas\b/.test(phrase) ? 2 : null;
        const colonne = /\bgauche\b/.test(phrase) ? 0 : /\bdroite\b/.test(phrase) ? 2 : null;
        if (rang !== null || colonne !== null || /\b(milieu|centre)\b/.test(phrase)) n = (rang ?? 1) * 3 + (colonne ?? 1) + 1;
      }
      if (n) return { type: 'toucher', objet: 'lanterne', n };
    }
    const n = nombre(phrase);
    if (n && n <= 8 && (/\b(dalle|tuile|case|piece)\b/.test(phrase) || /^(glisse|deplace|bouge|pousse)\b/.test(phrase))) {
      return { type: 'toucher', objet: 'dalle', n };
    }
    return null;
  }

  // ---------- Les devinettes d'Ysaure ----------
  const DEVINETTES_YSAURE = [
    { question: 'J\'ai des aiguilles et je ne couds jamais. Qui suis-je ?', reponse: 'une horloge', accepte: ['horloge', 'montre', 'pendule'], indice: 'On me regarde quand on est en retard.' },
    { question: 'Je monte et je descends sans jamais bouger. Qui suis-je ?', reponse: 'un escalier', accepte: ['escalier', 'escaliers'], indice: 'Le phare en est plein.' },
    { question: 'Je cours sans jambes et j\'ai un lit où je ne dors pas. Qui suis-je ?', reponse: 'une rivière', accepte: ['riviere', 'fleuve', 'ruisseau'], indice: 'Je finis dans la mer.' },
    { question: 'Plus je suis épaisse, moins on y voit. Qui suis-je ?', reponse: 'la nuit', accepte: ['nuit', 'brume', 'obscurite', 'noir'], indice: 'Le phare travaille quand je suis là.' },
    { question: 'J\'ai un chapeau sans tête et un pied sans chaussure. Qui suis-je ?', reponse: 'un champignon', accepte: ['champignon'], indice: 'On me ramasse en forêt.' }
  ];
  const ABANDON = /langue au chat|sais pas|abandonne|la reponse|solution|je passe|dis le moi/;

  const CAPACITES = [
    'Demandez-moi d\'aller quelque part (« emmène-moi au sphinx »), où aller ensuite, un indice, la règle, ou « où en suis-je ? ».',
    'Pendant une énigme, je peux jouer un coup (« allume la lanterne du milieu », « fais passer le poisson », « remplis la grande jarre ») ou porter votre réponse (« réponds un trou »).',
    'Je sais aussi lire à voix haute, couper le son, poser des devinettes, raconter, et vous écouter.'
  ];
  const ICI = {
    sphinx: 'Ici, essayez « réponds un trou », « un indice » ou « répète la devinette ».',
    lanternes: 'Ici, essayez « allume la lanterne du milieu », « un indice » ou « la règle ».',
    lagune: 'Ici, essayez « rejoue l\'air », « joue corail » ou « un indice ».',
    atoll: 'Ici, essayez « glisse la dalle 3 », « un indice » ou « recommence ».',
    phare: 'Ici, essayez « répète la question », « réponds » suivi de votre mot, ou « un indice ».',
    gue: 'Ici, essayez « fais passer le poisson », « traverse à vide » ou « un indice ».',
    source: 'Ici, essayez « remplis la grande jarre », « verse la grande dans la petite » ou « un indice ».',
    crypte: 'Ici, essayez « essaie ancre lune vague clé » ou « un indice ».',
    mur: 'Ici, essayez « réponds » suivi du mot gravé, ou « un indice ».'
  };
  const INCONNU = [
    'Je n\'ai pas saisi. Essayez « emmène-moi à la lagune », « un indice » ou « que peux-tu faire ? ».',
    'Voilà qui dépasse mes cartes marines. Dites-le autrement, par exemple « où en suis-je ? ».'
  ];

  // Ce qui se raconte s'écoute : on ne renvoie pas un mode d'emploi à une confidence.
  const RECIT = /^(je|j|il|elle|on|nous|ils|elles|mon|ma|mes|ce|cet|cette|ces|c est|le|la|les|l|un|une|ca|tu es|tu as|tu me|ta|ton|tes|hier|aujourd hui|depuis|parfois|souvent)\b/;
  const QUESTION = /^(qu est ce|est ce|pourquoi|comment|quel|quelle|quand|ou|qui|combien|sais tu|savez vous|connais)\b/;
  const RECITS = [
    'Je vous écoute. Racontez-moi la suite.', 'La mer prend note. Qu\'est-ce qui vous y fait penser ?',
    'Et vous, comment le vivez-vous ?', 'Continuez : la marée n\'est pas pressée.'
  ];
  const IGNORE = 'Cela, je ne le sais pas. Je connais les marées, les îles et leurs énigmes ; « que peux-tu faire ? » montre le reste.';

  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  function bilanDeRoute({ perles = 0, secrets = 0, explorees = [] }) {
    return [
      `Vous avez exploré ${pluriel(explorees.length, 'île')} sur 4 chez les reflets, gagné ${pluriel(perles, 'perle')} sur 8 et trouvé ${pluriel(secrets, 'secret')} sur 7.`,
      perles < 4 ? `Encore ${pluriel(4 - perles, 'perle')} et le phare s'ouvre.`
        : explorees.length === 4 && perles === 8 ? 'Il ne reste que ce que vous voudrez refaire.' : 'La carte marque « explorée » ce qui est fait : allez vers le reste.'
    ];
  }

  // Où aller ensuite. La baie des brumes, qui parle d'humeur, n'est jamais proposée d'office.
  const A_ENIGME = ['sphinx', 'lanternes', 'lagune', 'atoll', 'gue', 'source', 'crypte', 'mur'];
  const A_REFLET = ['miroirs', 'reflexes', 'ballons'];
  function suggestion({ perles = 0, explorees = [], resolues = [], phareOuvert = false, lieu }) {
    const reste = A_ENIGME.filter(id => !resolues.includes(id) && id !== lieu);
    if (perles >= 4 && !phareOuvert) return ['phare', 'Vous avez assez de perles : la lanterne du phare vous attend.'];
    if (perles < 4 && reste.length) return [reste[0], `${NOMS[reste[0]]} vous attend : une perle à gagner.`];
    const reflet = A_REFLET.find(id => !explorees.includes(id) && id !== lieu);
    if (reflet) return [reflet, `Il reste des reflets à voir. ${NOMS[reflet]}, par exemple.`];
    if (reste.length) return [reste[0], `Il reste des perles à gagner. ${NOMS[reste[0]]}, par exemple.`];
    return ['bilan', 'Vous avez presque tout vu. Relisez votre carte.'];
  }

  const ILES = [...A_ENIGME, ...A_REFLET, 'brumes', 'phare'];
  const masquer = p => p.split(' ').map(mot =>
    NOMMAGES.some(([id, nom]) => ILES.includes(id) && !nom.includes(' ') && proche(cle(mot), cle(nom))) ? 'xlieu' : mot).join(' ');

  const GRAVES = ['triste', 'fatigue', 'peur', 'colere'];
  // Sujets attrapés par un mot banal (« bien », « énigme ») : ils peuvent cacher une demande.
  const FAIBLES = ['joie', 'enigme', 'accord', 'preference'];
  // Avec ces mots-là, on ne devine pas une commande de jeu : on écoute.
  const LOURD = /\b(souffr|douleur|mal\b|vie\b|mort|peux plus|a bout|craqu|pleur|seule?\b|horrible|insupportable)/;
  // À partir de quelle ressemblance (et quelle avance sur la famille suivante) demander, ou agir sans demander.
  const SEUILS = {
    mots: { doute: [.36, .1], sur: [.55, .2] },
    motsCauserie: { doute: [.5, .1], sur: [.55, .2] },
    sens: { doute: [.46, .05], sur: [.55, .13], mefiant: true }
  };
  const ECOUTE = [
    'Je vous écoute. Continuez, prenez le temps qu\'il faut.',
    'Je vous écoute. Cela fait beaucoup à porter. Dites-m\'en autant que vous voulez.',
    'Je vous écoute. Y a-t-il quelqu\'un, près de vous, à qui le dire aussi ? Le bouton « Besoin d\'aide ? » reste là.'
  ];
  const RAPPEL = 'Et si c\'est quelque chose de lourd, le bouton « Besoin d\'aide ? » reste là ; le 3114 répond jour et nuit.';
  const POURQUOI = {
    triste: 'Parce qu\'une peine dite à voix haute pèse un peu moins que gardée seule.',
    peur: 'Parce que le brouillard grossit les rochers. De près, on voit leur vraie taille.',
    fatigue: 'Parce qu\'un marin épuisé lit mal la houle.',
    colere: 'Parce que la colère dit souvent ce qui compte pour vous.'
  };
  const OUI = /^(oui|ouais|volontiers|d accord|ok|vas y|allez|allons y|avec plaisir|je veux bien|c est ca)\b/;
  const PRIVE = 'Ce que vous écrivez n\'est ni envoyé ni gardé. Tout reste dans cette page et disparaît quand vous la fermez.';
  const DIAGNOSTIC = 'Ce jeu ne pose aucun diagnostic, et moi non plus. Si la question vous pèse, un médecin ou un psychologue saura l\'examiner avec vous.';
  const NATURE = 'Je suis un personnage de jeu : un petit programme qui compare vos mots à des phrases qu\'on lui a apprises. Ni une personne, ni une IA qui invente : mes réponses sont écrites à l\'avance.';

  function session() {
    let nom = null;
    let attente = null;
    let offre = null;      // ce qu'elle a proposé, en attente d'un « oui »
    let dernier = null;    // ce dont on vient de parler
    const tours = {};
    const choisir = (id, liste) => liste[(tours[id] = (tours[id] ?? -1) + 1) % liste.length];
    const rendre = (intention, lignes, action = null, humeur = 'joie', aide = false) => ({ intention, lignes, action, humeur, aide });
    const causer = (id, humeur, ligne) => ({ ...rendre('causer', [ligne], null, humeur), sujet: id });

    function relancer() {
      if (dernier?.sujet) {
        const [id, , humeur, repliques] = SUJETS.find(([i]) => i === dernier.sujet);
        return causer(id, humeur, choisir(id, repliques));
      }
      if (dernier?.intention.startsWith('devinette')) return rendre('devinette', []);
      if (dernier?.intention === 'indice') return rendre('indice', [], { type: 'indice', fort: true }, 'reve');
      return rendre('causer', ['Encore quoi ? Une histoire, une blague, ou une devinette ?']);
    }

    // La proposition tirée d'une ressemblance : ce qu'on dirait, et ce qu'on ferait après un « oui ».
    function proposer(famille, lieu, p, contexte) {
      const faire = (libelle, intention, lignes, action, humeur) => ({ libelle, resultat: () => rendre(intention, lignes, action, humeur) });
      const ou = lieu || (/large|port|amarres|depart/.test(p) ? 'mer' : null);
      switch (famille) {
        case 'aller': return ou && INFOS[ou] && faire(`aller vers « ${NOMS[ou] || 'la mer'} »`, 'aller', ['Larguons les amarres.'], { type: 'aller', cible: ou });
        case 'refus': return faire('que je ne touche à rien', 'refus', ['Très bien, je ne touche à rien.'], null, 'reve');
        case 'indice': return faire('que vous voulez un indice', 'indice', [], { type: 'indice', fort: false }, 'reve');
        case 'regle': return faire('que vous voulez la règle', 'regle', ['Voici la règle.'], { type: 'regle' }, 'reve');
        case 'repeter': return faire('que je répète la question', 'repeter', ['Je répète.'], { type: 'repeter' });
        case 'rejouer': return faire('que je rejoue l\'air', 'rejouer', ['Tendez l\'oreille.'], { type: 'rejouer' });
        case 'recommencer': return { ...faire('que l\'on recommence cette énigme', 'recommencer', ['On reprend au début.'], { type: 'recommencer' }), prudent: true };
        case 'etat': return faire('où vous en êtes', 'etat', bilanDeRoute(contexte), null, 'reve');
        case 'sonOff': return faire('que je coupe le son', 'son', ['Le silence, alors.'], { type: 'son', actif: false }, 'reve');
        case 'sonOn': return faire('que je remette le son', 'son', ['Les coquillages retrouvent leur voix.'], { type: 'son', actif: true });
        case 'voixOn': return faire('que je lise à voix haute', 'voix', ['Je vais vous lire mes réponses.'], { type: 'voix', actif: true });
        case 'voixOff': return faire('que je me taise', 'voix', ['Je me tais, et j\'écris.'], { type: 'voix', actif: false });
        case 'fermer': return faire('que nous arrêtons là', 'fermer', ['À tout à l\'heure.'], { type: 'fermer' }, 'reve');
        case 'viePrivee': return faire('où vont vos mots', 'vie-privee', [PRIVE], null, 'grave');
        case 'diagnostic': return faire('un avis sur votre santé', 'diagnostic', [DIAGNOSTIC], null, 'grave');
        case 'nature': return faire('ce que je suis', 'nature', [NATURE], null, 'grave');
        case 'devinette': return faire('que je vous pose une devinette', 'devinette', [], null);
        case 'suggerer': return faire('que je vous propose une destination', 'suggerer', [], null);
        case 'capacites': return faire('ce que je sais faire', 'capacites', CAPACITES, null);
        default: return null;
      }
    }

    // L'avis d'un classement : agir (net), demander (doute), ou null s'il est trop faible pour s'y fier.
    function entendre({ nom: famille, score, avance }, { doute, sur, mefiant }, p, contexte) {
      if (famille === 'rien' || score < doute[0] || avance < doute[1]) return null;
      const idee = proposer(famille, cible(p), p, contexte);
      if (!idee) return null;
      // « Je ne veux pas… » ne doit jamais déclencher ce qu'on refuse ; après un « pas » ou un « non », on ne devine pas.
      if (['aller', 'recommencer', 'devinette', 'rejouer'].includes(famille)) {
        if (/\b(ne|n)\b.*\b(pas|plus|jamais)\b|^pas\b|\bsurtout pas\b/.test(p)) {
          return { agir: () => rendre('refus', ['Très bien, je ne touche à rien.'], null, 'reve') };
        }
        if (mefiant && /\b(pas|jamais)\b|^non\b/.test(p)) return null;
      }
      return score >= sur[0] && avance >= sur[1] && !idee.prudent ? { agir: idee.resultat } : { demander: idee };
    }

    // Une lecture nette l'emporte, qu'elle vienne du sens (un modèle, s'il y en a un) ou des mots et des
    // lettres ; à défaut, on demande, en croyant d'abord le sens.
    function parRessemblance(r, p, contexte) {
      if (r.intention === 'causer' && !FAIBLES.includes(r.sujet) || LOURD.test(p)) return r;
      const avis = [
        contexte.sens && entendre(contexte.sens, SEUILS.sens, p, contexte),
        entendre(R.classer(masquer(p)), r.intention === 'causer' ? SEUILS.motsCauserie : SEUILS.mots, p, contexte)
      ].filter(Boolean);
      const net = avis.find(a => a.agir);
      if (net) return net.agir();
      if (!avis.length) return r;
      const idee = avis[0].demander;
      offre = { oui: idee.resultat, non: 'Alors dites-le autrement. « Que peux-tu faire ? » montre des exemples.' };
      return rendre('confirmer', [`Voulez-vous dire ${idee.libelle} ?`], null, 'reve');
    }

    // Ce que la réponse met en attente pour le message suivant.
    function conclure(r, contexte) {
      if (r.intention === 'effacer') attente = { type: 'effacer' };
      if (r.intention === 'devinette') {
        const i = (tours.devinette = (tours.devinette ?? -1) + 1) % DEVINETTES_YSAURE.length;
        attente = { type: 'devinette', i };
        r = rendre('devinette', ['En voici une.', DEVINETTES_YSAURE[i].question]);
      }
      if (r.intention === 'suggerer') {
        const [id, phrase] = suggestion(contexte);
        offre = { oui: () => rendre('aller', ['Larguons les amarres.'], { type: 'aller', cible: id }), non: 'Alors la mer est à vous.' };
        r = rendre('suggerer', [phrase, 'Voulez-vous que je vous y mène ?']);
      }
      if (r.intention !== 'confirmer' && r.intention !== 'pourquoi') dernier = { intention: r.intention, sujet: r.sujet };
      return r;
    }

    // Ce que la phrase demande, sans tenir compte d'une devinette en cours.
    function lire(texte, contexte) {
      const p = net(texte);
      const lieu = cible(p);

      if (/numeros? d urgence|\bpsy\b|psychologue|psychiatre|parler a (quelqu un|un medecin|un professionnel)|^ouvre l aide|besoin d aide|les secours|\bsamu\b/.test(p)) {
        return rendre('urgence', ['Voici les numéros. Ce sont de vraies personnes, et elles savent écouter.'], null, 'grave', true);
      }
      const presente = String(texte).match(/(?:je m['’ ]appelle|appelle[- ]moi|mon (?:pr[ée]nom|nom) est|moi c['’ ]est)\s+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ-]{1,20})/i);
      if (presente && !/^(un|une|le|la|pas|pareil|bien|mal|ça|ca|oui|non|bon)$/i.test(presente[1])) {
        nom = presente[1][0].toUpperCase() + presente[1].slice(1);
        return rendre('nom', [`Enchantée, ${nom}. Je garde votre prénom le temps de la traversée, pas davantage.`]);
      }
      if (/^(encore|une autre|un autre|une de plus|continue[z]?|la suite|raconte (m en )?encore)( (une|un|fois|s il (te|vous) plait|stp))*$/.test(p)) {
        return relancer();
      }
      if (/^(et |mais )?pourquoi( ca| cela| donc)?$/.test(p)) {
        return rendre('pourquoi', [POURQUOI[dernier?.sujet] || 'Parce que la mer répond mieux à qui demande. Posez-moi la question entière.'], null, 'reve');
      }
      if (/\b(a voix haute|(ta|votre) voix)\b|\b(lis|lisez)( moi)? (tes|vos) reponses\b/.test(p)) {
        const actif = !/\b(coupe|couper|arrete|arretez|stop|plus|sans|eteins)\b|\bne (lis|parle)\b/.test(p);
        return rendre('voix', [actif ? 'Je vais vous lire mes réponses, avec la voix de votre ordinateur.' : 'Je me tais, et j\'écris.'], { type: 'voix', actif });
      }
      if (/\bou (aller|je vais|dois je aller|on va)\b|sais pas ou aller|par ou (je |on )?(commence|continue)r?\b|(quoi|que) faire (maintenant|ensuite|apres)|on fait quoi\b|(tu|vous) (me )?(conseille[sz]?|suggere[sz]?|propose[sz]?) (quoi|de faire|une ile)|quelle ile (?!.*prefer)|^et maintenant$/.test(p)) {
        return rendre('suggerer', []);
      }
      if (/\b(enregistr\w*|sauvegard\w*|confidentiel\w*|vie privee|mes donnees)\b|\b(tu|vous) (gardes?|gardez|envoies?|envoyez|stockes?|stockez)\b|qui (peut )?(voir|lire|lit|voit)\b|\b(mes reponses|ce que (je|j) (ecris|tape|dis)) (vont|va|partent|part)\b/.test(p)) {
        return rendre('vie-privee', [PRIVE], null, 'grave');
      }
      if (/diagnosti/.test(p) || (/\b(est ce que|tu me trouves|vous me trouvez|suis je|ai je|tu penses|tu crois|vous pensez|vous croyez)\b/.test(p) && /depressi|depression|anxieu|bipolaire|\bfou\b|\bfolle\b|malade|\bnormale?\b|schizo|tdah|autis|hyperactif|trouble/.test(p))) {
        return rendre('diagnostic', [DIAGNOSTIC], null, 'grave');
      }
      if (/\b(es tu|tu es|t es|etes vous|vous etes)\b.*\b(ia|robot|humain|humaine|personne|programme|machine|intelligence artificielle|reel|reelle|vivant|vivante)\b|\b(quelqu un|une personne) derriere\b/.test(p)) {
        return rendre('nature', [NATURE], null, 'grave');
      }
      const portee = String(texte).match(/^\s*(?:r[ée]ponds?(?:[- ]lui)?(?: au sphinx)?|la r[ée]ponse est|ma r[ée]ponse(?: est)?|je propose|je r[ée]ponds|dis(?![- ](?:moi|nous))(?:[- ]lui)?(?: au sphinx)?)(?![a-zà-ÿ])\s*:?\s*(.+?)[\s.!]*$/i);
      if (portee) return rendre('repondre', ['Je le lui dis.'], { type: 'repondre', texte: portee[1] });

      // À l'oral le « ne » disparaît : « va pas au phare » est aussi un refus.
      const negation = /\b(ne|n)\b.*\b(pas|plus|jamais)\b|^pas\b|\bsurtout pas\b|\b(veux|voudrais|vais|va|allons|donne|efface|supprime|recommence|lance|joue|rejoue|emmene|emmenez|conduis|touche|monte) (pas|plus)\b/.test(p);
      const prefere = /\b(prefere|souhaite|aime mieux) pas\b|\bpas y aller\b/.test(p);
      if (prefere || negation && (lieu || /indice|conseil|solution|efface|recommence/.test(p))) {
        return rendre('refus', ['Très bien, je ne touche à rien.'], null, 'reve');
      }
      const partie = /enigme|mosaique|devinette|grille|\bair\b|lanterne|dalle/.test(p);
      if (!partie && /\b(efface|effacer|supprime|supprimer)\b|tout recommencer|recommencer? (tout )?a zero|repartir de zero|jeter tout|tout jeter/.test(p)) {
        return rendre('effacer', ['Tout effacer : réponses, perles et secrets. Cela ne se rattrape pas. Écrivez « oui » pour confirmer, « non » pour garder.'], null, 'grave');
      }
      // « Je recommence le sport » ne parle pas de l'énigme : après le verbe, rien, ou quelque chose du jeu.
      const reprise = p.match(/\b(?:recommence|recommencer|recommencons|reinitialise|reessayer|reessaye)\b\s*(.*)$/);
      const duJeu = reprise && /^($|((l|cette|la|le|les|ma|mon) )?(enigme|epreuve|mosaique|grille|partie|jeu|serrure|jarres|lanternes?|traversee|air|temple)\b|(depuis|a zero|du debut|au debut|du depart|tout|ca|cela|stp|s il|svp|encore|une fois|maintenant|la)\b)/.test(reprise[1]);
      if (duJeu || /remets? a zero|nouvelle (mosaique|grille)/.test(p)) {
        return rendre('recommencer', ['On reprend au début.'], { type: 'recommencer' });
      }
      if (/\b(rejoue|rejouer|reecoute|reecouter|reentendre|rechante)\b|encore (une fois )?(la|cette) (musique|melodie)|pas (bien )?entendu|rien entendu|remets? (la|cette) (musique|melodie)/.test(p)) {
        return rendre('rejouer', ['Tendez l\'oreille.'], { type: 'rejouer' });
      }
      if (/\b(repete|repeter|repetez|redis|redites|redire|relis|relisez|relire)\b|(c est quoi|quelle est) (la|cette) (question|devinette|enigme)|encore (une fois )?(la|cette) (question|devinette)/.test(p)) {
        return rendre('repeter', ['Je répète.'], { type: 'repeter' });
      }
      if (/\b(coupe|couper|arrete|stop|sans|eteins)\b.*\b(son|musique|bruit)\b|\bmute\b|trop bruyant|^chut\b|\bsilence (s il (te|vous) plait|stp)\b|\b(moins fort|baisse)\b.*\b(son|musique|bruit)\b/.test(p)) {
        return rendre('son', ['Le silence, alors. Les coquillages s\'allumeront sans chanter.'], { type: 'son', actif: false }, 'reve');
      }
      if (/\b(remets|remettre|active|avec|allume)\b.*\bson\b/.test(p)) {
        return rendre('son', ['Les coquillages retrouvent leur voix.'], { type: 'son', actif: true });
      }
      const geste = coup(p, contexte.lieu);
      if (geste) return rendre('toucher', ['Voilà.'], geste);
      if (/combien (de |d )?(perles?|secrets?|iles?)|manque.*\b(perles?|secrets?|iles?)\b|\bou en (suis|sommes|est)|me reste|mon avancement|ma progression|\b(mon|quel) score\b/.test(p)) {
        return rendre('etat', bilanDeRoute(contexte), null, 'reve');
      }
      if (/\bou (suis je|sommes nous|je suis|on est)\b|on est ou\b/.test(p)) {
        return rendre('ou', [`Vous êtes ici : ${NOMS[contexte.lieu] || NOMS.quai}.`], null, 'reve');
      }
      if (/\b(tu|vous) (sais|peux|savez|pouvez) faire quoi\b|a quoi (tu sers|vous servez|sers tu)\b|que (peux|sais) tu\b|que (pouvez|savez) vous\b|qu est ce que (tu (peux|sais)|vous (pouvez|savez)|je peux)|quelles? commandes?|^(help|aide)$|comment te parler/.test(p)) {
        return rendre('capacites', CAPACITES, null, 'joie');
      }
      if (/^(ferme|fermer|ciao|a plus|c est bon|on fait une pause|laisse moi)\b|\bferme (la )?(conversation|fenetre)\b/.test(p)) {
        return rendre('fermer', ['À tout à l\'heure.'], { type: 'fermer' }, 'reve');
      }
      if ((!lieu || lieu === 'enigmes') && /\b(pose|posez|jouons|devine)\b.*\b(devinettes?|enigmes?)\b|^(une |encore une )(devinette|enigme)\b|on joue aux devinettes/.test(p)) {
        return rendre('devinette', [], null);
      }
      if ((!lieu || lieu === 'enigmes' && /\benigme\b/.test(p)) && /^(commence|commencons|commencez|vas y|allez y|on y va|c est parti|demarre|lance|jouons|je suis prete?|entrons|entre)\b|\bcommencer\b/.test(p)) {
        return rendre('commencer', ['C\'est parti.'], { type: 'commencer' });
      }
      if (/\bregles?\b|comment (on joue|jouer|on fait|ca se joue)|faut faire quoi|quoi faire|que (dois|doit) (je|on) faire|qu est ce (que|qu) (je dois|il faut|on doit) faire|comprends? (pas|rien|que dalle)|(rien|pas) compris|\bexplique(z)? ?(moi )?(le jeu|ce jeu|comment|ca)?( stp)?$/.test(p) || !lieu && /ca marche comment|comment (ca|on) (marche|fonctionne)/.test(p)) {
        return rendre('regle', ['Voici la règle.'], { type: 'regle' }, 'reve');
      }
      if (lieu && /parle(z)? moi (de|du|des)|c est quoi|c koi|qu est ce que|a quoi sert|comment (ca )?marche|dis m en plus|explique/.test(p)) {
        return rendre('info', [INFOS[lieu]], null, 'reve');
      }
      if (/\b(indice|indices|conseil|conseille|tuyau|coup de pouce|bloque|bloquee|coince|coincee|galere|solution|reponse|souffle)\b|arrive pas|comment (je fais|faire) pour (reussir|gagner)|trop (dur|difficile)|aide moi|aide un peu|j abandonne|\bm aider\b|coup de main|\bpiste\b|(vois|sais) pas (comment|quoi) faire/.test(p)) {
        const fort = /solution|reponse|plus gros|encore un|plus fort|souffle|abandonne/.test(p);
        return rendre('indice', [], { type: 'indice', fort }, 'reve');
      }
      if (/\bsor(s|tir) (de la|d ici)$/.test(p)) return rendre('aller', ['Larguons les amarres.'], { type: 'aller', cible: 'mer' });
      const aller = lieu && INFOS[lieu] && lieu !== 'perles' && lieu !== 'secrets' && (VERBES.test(p) || nommeSeul(p, lieu));
      if (aller) return rendre('aller', ['Larguons les amarres.'], { type: 'aller', cible: lieu });

      const s = sujet(texte);
      if (!s) {
        const ici = ICI[contexte.lieu];
        const long = p.split(' ').length >= 6;
        const question = /\?\s*$/.test(texte) || QUESTION.test(p);
        if (!ici && !question && RECIT.test(p) && p.split(' ').length >= 3 && !/^je (veux|voudrais|aimerais) (que|aller|voir)\b/.test(p)) {
          const sien = String(texte).match(/^\s*(mon|ma|mes)\s+([\p{L}-]{3,})/iu);
          const ligne = sien && !/^(dieu|avis|tour|dernier|derniere|premier|premiere)$/i.test(sien[2])
            ? `${sien[1].toLowerCase() === 'mes' ? 'Vos' : 'Votre'} ${sien[2].toLowerCase()}… Dites-m'en un peu plus.`
            : choisir('recit', RECITS);
          return rendre('ecoute', long ? [ligne, RAPPEL] : [ligne], null, 'reve');
        }
        const lignes = [ici ? `Je n'ai pas saisi. ${ici}` : question ? IGNORE : choisir('inconnu', INCONNU)];
        if (long) lignes.push(RAPPEL);
        return rendre('inconnu', lignes, null, 'reve');
      }
      const [id, , humeur, repliques] = s;
      let ligne = choisir(id, repliques);
      if (nom && (id === 'salut' || id === 'adieu')) ligne = ligne.replace(/^(Bonjour|Re-bonjour|À bientôt)/, `$1, ${nom}`);
      return causer(id, humeur, ligne);
    }

    function comprendre(texte, contexte = {}) {
      const enAttente = attente;
      const propose = offre;
      attente = null;
      offre = null;
      if (detresse(texte)) {
        const urgente = vitale(texte);
        dernier = null;
        return { ...rendre('detresse', urgente ? AIDE_VITALE : AIDE, null, 'grave', true), vitale: urgente };
      }
      const p = net(texte);

      if (enAttente?.type === 'effacer') {
        if (/^(oui|ouais|confirme|je confirme)\b/.test(p)) return rendre('oui', ['C\'est fait : la mer redevient neuve.'], { type: 'effacer' }, 'grave');
        if (/^(non|annule|garde)\b/.test(p)) return rendre('non', ['Je garde tout.'], null, 'joie');
      }
      if (propose) {
        if (OUI.test(p)) return conclure(propose.oui(), contexte);
        if (/^(non|annule|pas maintenant)\b/.test(p)) return rendre('non', [propose.non]);
      }
      let r = lire(texte, contexte);
      // Une devinette attend : ce qui n'est pas un ordre est une réponse.
      if (enAttente?.type === 'devinette' && ['inconnu', 'ecoute', 'causer', 'indice', 'repeter', 'repondre'].includes(r.intention)) {
        const d = DEVINETTES_YSAURE[enAttente.i];
        const essai = E.essentiel(r.action?.type === 'repondre' ? r.action.texte : texte);
        if (d.accepte.includes(essai)) {
          offre = { oui: () => rendre('devinette', []), non: 'Très bien. La mer n\'est pas pressée.' };
          return conclure(rendre('devinette-reponse', [`Bien vu : ${d.reponse}. Une autre ?`]), contexte);
        }
        if (ABANDON.test(p)) return conclure(rendre('devinette-reponse', [`C'était ${d.reponse}. Le sphinx ne le saura pas.`], null, 'reve'), contexte);
        attente = enAttente;
        if (r.intention === 'repeter') return rendre('devinette-reponse', [d.question]);
        if (r.intention === 'indice') return rendre('devinette-reponse', [d.indice], null, 'reve');
        return rendre('devinette-reponse', ['Non, pas cela. Cherchez encore, ou dites que vous donnez votre langue au chat.'], null, 'reve');
      }
      // Au milieu d'une confidence, ce qu'on n'a pas saisi s'écoute.
      const confidence = GRAVES.includes(dernier?.sujet);
      if (confidence && (r.intention === 'inconnu' || r.intention === 'ecoute' || r.intention === 'causer' && !GRAVES.includes(r.sujet)
        && !['blague', 'histoire', 'adieu', 'salut', 'merci', 'enigme', 'phare', 'secret'].includes(r.sujet))) {
        const lignes = [choisir('ecoute', ECOUTE)];
        if (p.split(' ').length >= 6) lignes.push(RAPPEL);
        return { ...rendre('ecoute', lignes, null, 'grave'), sujet: dernier.sujet };
      }
      if (['inconnu', 'ecoute', 'causer'].includes(r.intention)) r = parRessemblance(r, p, contexte);
      return conclure(r, contexte);
    }

    return { comprendre, nom: () => nom };
  }

  const defaut = session();
  const repondre = texte => defaut.comprendre(texte);

  const Causerie = { detresse, theme, repondre, session, DEVINETTES_YSAURE, SEUILS };
  if (typeof module !== 'undefined' && module.exports) module.exports = Causerie;
  else racine.Causerie = Causerie;
})(this);
