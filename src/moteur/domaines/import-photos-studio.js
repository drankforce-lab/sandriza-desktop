'use strict';
/* ══ IMPORTATION DE PHOTOS — LOT 2 : LE STUDIO, À SA DEMANDE, ET LE CONTRÔLE DE QUALITÉ (2026-12-07) ═══════════════════
   Sa demande : « me demande aussi si on doit utiliser le Studio pour isoler les vêtements, s'assure que le contrôle de
   qualité au niveau des images est bon après le travail du Studio, par exemple pour isoler le vêtement du mannequin ».
   Maquettes validées : étape 2 « Studio, à votre demande », étape 3 « Contrôle de qualité ».

     · importphotos:studioPlan      une proposition par photo (Aucun · Fond uni · Isoler du mannequin · Mise à plat) et
                                     sa raison — d'après l'analyse du lot 1 ; rien n'est décidé sans elle ;
     · importphotos:studioChoisir   ce qu'elle choisit : une photo, toute une pièce, le palier, le fond ;
     · importphotos:studioEstimer   le prix AVANT, demandé au relais (lui seul connaît le barème) : par traitement, le
                                     total, et le budget restant ;
     · importphotos:studioUn        UNE photo traitée (payant), rangée dans la Photothèque sous le même lot, puis
                                     CONTRÔLÉE ; refusée : elle attend une décision, JAMAIS relancée toute seule ;
     · importphotos:qualiteDecider  accepter · garder l'original · refaire (au palier choisi) ;
     · importphotos:studioTerminer  l'étape close quand chaque photo traitée a sa décision.

   LE CONTRÔLE DE QUALITÉ (il n'en existait AUCUN après le Studio, sauf l'écart de teinte) :
     1. AU PIXEL, dans la page d'images : résolution, fond uni (bande du bord), cadrage (la pièce coupée ? sa hauteur),
        netteté (laplacien, comparé à l'original) ;
     2. LA COULEUR : l'écart de teinte du vêtement (studio:teinte, Lab) entre l'original et le résultat ;
     3. AU REGARD (Claude, l'original et le résultat côte à côte) : restes du mannequin, d'un cintre ou d'une personne,
        partie manquante, élément inventé, forme, bords et halo, détails perdus, couleur.
     Un contrôle BLOQUANT (non) refuse la photo ; un AVERTISSEMENT (att) la met « à regarder ». Les mesures partent en
     CHIFFRES (cle, r, v) : la fenêtre les écrit dans sa langue.
   ⚠ L'ORIGINAL N'EST JAMAIS TOUCHÉ : le résultat est une NOUVELLE photo de la Photothèque ; un résultat refusé ou remplacé
     est retiré de la Photothèque (sauf s'il est déjà sur une fiche). */
const { non } = require('../outils');
const IP = () => require('./import-photos').interne;
const PH = require('../photos-donnees');
const PE = require('../produits-ecriture');

const GESTES = ['aucun', 'detourage', 'fantome', 'plat', 'humain', 'bijou'];
/* (2026-12-31, sa demande : « l'automatisation lors de l'importation des bijoux et accessoires ») un accessoire en TISSU garde le détourage : le modèle
   redessinerait son imprimé. */
const ACC_TISSU = ['foulard', 'chapeau', 'gants'];
/* (2026-12-20) LE MANNEQUIN VIRTUEL — sa demande : « nous donner le choix de prendre un mannequin virtuel dans la liste ;
   si tu en as au moins un de sélectionné, tu ajoutes une autre étape pour définir les détails du mannequin pour chacun
   avant la génération ». Les détails sont rangés en CODES (la fenêtre les écrit dans sa langue) ; le relais
   (photoroom-proxy.php, voie « humain », The New Black product_to_model) les reçoit en mots anglais : genre et âge dans
   ses champs, le reste dans la description de la personne et de la scène. */
const MQ = {
  genre: ['femme', 'homme'],
  silhouette: ['mince', 'moyenne', 'ronde', 'athletique'],
  origine: ['hasard', 'caucasienne', 'africaine', 'asiatique', 'latine', 'moyen_orient', 'sud_asiatique', 'metissee'],
  pose: ['hasard', '34turn', 'hanche', 'croisee', 'cheveux', 'appui', 'regardcote', 'standing', 'powerstance', 'walkingforward', 'handinpocket', 'crossedarms', 'overtheshoulder', 'back', 'seated', 'adjustingclothing'],
  decor: ['pro'].concat(require('../decors').SAISONS.map((x) => x + '_auto'), Object.keys(require('../decors').DECORS), ['studio_gris', 'studio_blanc', 'studio_beige', 'rue', 'cafe', 'interieur', 'nature', 'plage', 'hiver']),
  expression: ['sourire', 'neutre'],
  cadrage: ['entier', 'rapproche'],
};
const MQ_DEF = { genre: 'femme', age: 30, silhouette: 'moyenne', origine: 'hasard', cheveux: '', pose: 'hasard', decor: 'pro', expression: 'sourire', cadrage: 'entier', extra: '' };
const MQ_MOTS = {
  silhouette: { mince: 'slim build', moyenne: 'average build', ronde: 'curvy plus-size build', athletique: 'athletic toned build' },
  origine: { hasard: '', caucasienne: 'of Caucasian descent', africaine: 'of African descent', asiatique: 'of East Asian descent',
    latine: 'of Latin American descent', moyen_orient: 'of Middle Eastern descent', sud_asiatique: 'of South Asian descent', metissee: 'of mixed heritage' },
  decor: Object.assign({ pro: 'pro' }, require('../decors').AUTRES),
};
const mqTxt = (v, n) => String(v == null ? '' : v).replace(/[<>{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
function mannequinDe(m) {
  /* (2026-12-28) « des poses aléatoires mais vendeuses », un décor professionnel : les photos restées aux ANCIENS réglages d'office
     (trois-quarts, studio gris) prennent les nouveaux ; un choix fait depuis (v: 2) ne bouge pas. */
  const vieux = m && m.v !== 2 && m.pose === '34turn' && m.decor === 'studio_gris';
  const x = Object.assign({}, MQ_DEF, m || {}, vieux ? { pose: 'hasard', decor: 'pro' } : {}), o = { v: 2 };
  Object.keys(MQ).forEach((k) => { o[k] = MQ[k].indexOf(String(x[k])) >= 0 ? String(x[k]) : MQ_DEF[k]; });
  o.age = Math.max(20, Math.min(60, Math.round((Number(x.age) || MQ_DEF.age) / 5) * 5));   // les seuls âges que The New Black accepte
  o.cheveux = mqTxt(x.cheveux, 80);
  o.extra = mqTxt(x.extra, 240);
  if (x.decorLibre) o.decorLibre = true;   // (2026-12-28) cette photo a son propre décor
  return o;
}
// les « options » du relais (voie humain) : mots anglais pour la scène, la personne ; la pose reste une clé du relais
/* t : { tirage, tirageDecor } — les photos d'un article partagent leur décor, chacune a SA pose */
function optionsMannequin(m, t) {
  const q = mannequinDe(m);
  const personne = [MQ_MOTS.silhouette[q.silhouette], MQ_MOTS.origine[q.origine], q.cheveux ? 'hair: ' + q.cheveux : ''].filter(Boolean).join(', ');
  return Object.assign({ genre: q.genre, age: q.age, silhouette: q.silhouette, origine: q.origine }, t || {}, { pose: q.pose, decor: (t && t.decor && /^pro$|_auto$/.test(q.decor)) ? t.decor : (MQ_MOTS.decor[q.decor] || q.decor), sourire: q.expression === 'sourire' ? 1 : 0, cadrage: q.cadrage,
    extra: [personne && (q.cheveux || ['moyenne', ''].indexOf(q.silhouette) < 0 || q.origine !== 'hasard') ? 'The model: ' + personne : '', q.extra].filter(Boolean).join('. ') });
}
/* (2026-12-28, sa règle : « pour le même vêtement, la seule chose qui change, c'est la position du mannequin ») LA PHOTO MODÈLE : la première
   photo portée réussie du même vêtement, faite avec les mêmes choix de personne et de décor. Les suivantes partent avec elle. */
const sigMq = (m) => { const q = mannequinDe(m); return [q.genre, q.age, q.silhouette, q.origine, q.cheveux, q.decor, q.extra].join('|'); };
// sans le décor : la même personne, ailleurs (sa demande : « changer le décor pour une autre pose »)
const sansLieu = (sig) => String(sig || '').split('|').filter((x, i) => i !== 5).join('|');
const rang = (q) => { const s = q.studio, C = (s.qc && s.qc.controles) || []; if (s.choix === 'resultat') return 0; if (s.choix === 'original') return 9; if (!s.qc || s.qc.verdict !== 'non') return 1;
  return C.some((c) => c.cle === 'anomalie' && c.r === 'non') || !(s.mqCouleur >= 2) ? 9 : 2; };
/* (2026-12-29, sa demande : « un mannequin pour un vêtement complet, une différente pour un autre vêtement ») à tour de rôle dans le lot : deux
   vêtements ne tombent plus sur la même personne ; noté sur le groupe dès la première photo. */
function personneDe(lot, p) {
  const G = lot.groupes || [], i = G.findIndex((x) => x.id === p.groupe), g = G[i];
  if (g && g.personne != null) return g.personne;
  const pris = G.filter((x) => x.personne != null).map((x) => x.personne % 12), h = require('../decors').graine(String(lot.id || ''));
  let n = h + Math.max(0, i); for (let k = 0; k < 12 && pris.indexOf(n % 12) >= 0; k++) n++;
  return n;
}
function modeleDe(lot, p, ailleurs) {
  const net = ailleurs ? sansLieu : (x) => x, sig = net(sigMq(p.studio && p.studio.mannequin));
  const l = lot.photos.filter((q) => q !== p && p.groupe && q.groupe === p.groupe && q.role !== 'ecarter' && q.studio && q.studio.geste === 'humain' && q.studio.etat === 'fait' && q.studio.resultat
    && net(q.studio.sigMq) === sig && rang(q) < 9);
  /* (2026-12-29, sa capture : la coiffure change à la photo 5) Une photo « à refaire » pour son VÊTEMENT montre quand même la bonne personne :
     écartée, la suivante partait avec une autre. Seul un défaut de la personne l'écarte ; une photo acceptée passe d'abord. */
  l.sort((a, b) => ((vueDe(a) === 'dos') - (vueDe(b) === 'dos')) || (rang(a) - rang(b)));
  return l[0] || null;   // un dos ne montre pas le visage : un devant d'abord
}
function tirageDe(lot, p) {
  const freres = lot.photos.filter((x) => (x.groupe || '') === (p.groupe || '') && x.studio && x.studio.geste === 'humain');
  let h = 7; String((lot.id || '') + '|' + (p.groupe || p.id)).split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) % 99991; });
  // un décor par article, noté sur son groupe dès la première photo ; jamais de la couleur du vêtement
  const DC = require('../decors'), g = (lot.groupes || []).find((x) => x.id === p.groupe);
  const choix = mannequinDe(p.studio && p.studio.mannequin).decor, note = (g && g.decors && g.decors[choix]) || (choix === 'pro' && g && g.decor);
  const decor = note && DC.DECORS[note] != null ? note : DC.decorPour((lot.id || '') + '|' + (p.groupe || p.id), (g && g.couleur) || ((p.analyse && p.analyse.couleurs) || [])[0], choix);
  return { decor, tirageDecor: h, tiragePersonne: personneDe(lot, p), tirage: h + Math.max(0, freres.indexOf(p)) + ((p.studio && p.studio.tour) || 0) };
}
/* ══ L'ENSEMBLE PORTÉ (2026-12-28, sa demande : « un haut et un bas doivent bien se combiner sur le mannequin virtuel ») ══ Une photo de
   l'ensemble complet part seule, ses pièces nommées ; une photo d'UNE pièce part avec celle des autres pièces, sous le même angle. Avant :
   « cette pièce SEULEMENT, laisse les autres » — le reste de la tenue était inventé. null hors ensemble. */
function tenueDe(lot, p) {
  const g = (lot.groupes || []).find((x) => x.id === p.groupe), P = g && g.ensemble && Array.isArray(g.ensemble.pieces) ? g.ensemble.pieces.slice(0, 3) : [];
  if (P.length < 2) return null;
  if (!(p.piece > 0)) return { pieces: P, autres: [] };
  const dos = vueDe(p) === 'dos', note = (q) => (q.role === 'face' ? 4 : 0) + (q.role === 'plat' ? 3 : 0) + (q.role === 'porte' ? 2 : 0) + (vueDe(q) === vueDe(p) ? 5 : 0) - (q.role === 'detail' || q.role === 'etiquette' ? 20 : 0);
  const autres = [], pieces = [P[p.piece - 1] || P[0]];
  for (let k = 0; k < P.length; k++) {
    if (k === p.piece - 1) continue;
    const c = lot.photos.filter((q) => q !== p && q.groupe === p.groupe && q.piece === k + 1 && q.role !== 'ecarter' && note(q) >= 0 && (vueDe(q) === 'dos') === dos).sort((a, b) => note(b) - note(a))[0];
    if (!c) return { manque: P[k].nom || P[k].type || '', dos };
    autres.push(c); pieces.push(P[k]);
  }
  return { pieces, autres };
}
/* (2026-12-29, sa capture : « les photos sur le côté… il invente le vêtement ») LE DEVANT D'UNE PHOTO DE CÔTÉ : la photo de face du même
   vêtement (la même pièce ; sinon, pour un ensemble complet, la face de chaque pièce) part avec elle. The New Black prend 3 images. */
function vuesDe(lot, p, place) {
  if (!p.groupe || ['cote', 'trois_quarts'].indexOf(vueDe(p)) < 0 || !(place > 0)) return [];
  const note = (q) => (q.role === 'face' ? 4 : 0) + (q.role === 'porte' ? 2 : 0) + (q.role === 'plat' ? 1 : 0);
  const faces = lot.photos.filter((q) => q !== p && q.groupe === p.groupe && ['ecarter', 'detail', 'etiquette', 'dos'].indexOf(q.role) < 0 && vueDe(q) === 'face').sort((a, b) => note(b) - note(a));
  const meme = faces.find((q) => (q.piece || 0) === (p.piece || 0)) || (p.piece > 0 ? faces.find((q) => !(q.piece > 0)) : null);
  if (meme) return [meme];
  const l = []; faces.forEach((q) => { if (!l.some((x) => x.piece === q.piece)) l.push(q); });
  return p.piece > 0 ? [] : l.slice(0, place);
}
const PALIERS = ['standard', 'pro', 'ultra'];
/* (2026-12-20, sa capture : une vue de CÔTÉ revenue de face, inventée ; et « il a fabriqué un gilet quand c'est un
   châle ») L'ANGLE de chaque photo (l'analyse le donne, elle le corrige au Studio) et CE QU'EST la pièce, dits au
   générateur. Une photo qui n'est pas de face, ou une pièce drapée, part en « Free Prompt » (defroisser : même
   chemin, même barème au relais) : « Ghost Mannequin » refait tout de face et n'écoute pas la consigne. */
const VUES = ['face', 'trois_quarts', 'cote', 'dos'];
/* CE QU'EST LA PIÈCE, dit au générateur. (2026-12-22) Le nom de VENTE (« Nuit de velours ») ne dit rien : la description de
   l'analyse prend le relais. Dans un ensemble : toutes ses pièces nommées, ou la seule que la photo présente. */
function vetementDe(lot, p) {
  const en = require('./studio').interne.pieceEn;
  const g = (lot.groupes || []).find((x) => x.id === p.groupe), nom = String((g && g.nom) || '').trim(), vu = String((p.analyse && p.analyse.piece) || '').trim();
  const mot = (n) => { const e = en(n); return e ? e + ' (' + n + ')' : n; };
  const ens = g && g.ensemble && Array.isArray(g.ensemble.pieces) ? g.ensemble.pieces.map((x) => String(x.nom || '').trim()).filter(Boolean) : [];
  if (ens.length > 1 && p.piece > 0 && ens[p.piece - 1]) return (mot(ens[p.piece - 1]) + ' ONLY, one piece of a set; leave every other garment out').slice(0, 240);
  if (ens.length > 1) return ('set of ' + ens.length + ' matching pieces: ' + ens.map(mot).join(' + ') + '; keep ALL the pieces, each in its place').slice(0, 240);
  const freres = lot.photos.filter((q) => q.groupe && q.groupe === p.groupe && q !== p).map((q) => (q.analyse && q.analyse.piece) || '');
  const e = en(nom, vu, ...freres);
  const dit = en(nom) ? nom : (vu || nom);
  return (e ? e + ' (' + dit + ')' : dit).slice(0, 240);
}
/* (2026-12-29, ses captures) CE QUI DOIT ÊTRE DROIT, ET D'UNE SEULE COULEUR. redresse : tout vêtement isolé sauf une pièce drapée (elle garde sa
   pose) ; droit : la symétrie ne se mesure que de face et de dos. uni : les pièces d'un ensemble annoncées de la même couleur, sans motif. */
const redresse = (lot, p) => !!p.studio && p.studio.geste === 'fantome' && !require('../images-controle').estDrape(vetementDe(lot, p));
function accordDe(lot, p) {
  const g = (lot.groupes || []).find((x) => x.id === p.groupe) || {}, F = p.groupe ? lot.photos.filter((q) => q.groupe === p.groupe && q.role !== 'etiquette' && q.role !== 'ecarter') : [p];
  const C = F.map((q) => (q.analyse && q.analyse.couleurs) || []).filter((c) => c.length), motif = F.some((q) => /ray|carreau|fleur|impri|l[ée]opard|animal|pois|d[ée]grad|bloc|floral|g[ée]om/i.test(String((q.analyse && q.analyse.motif) || '')));
  const uni = !!(g.ensemble && (g.ensemble.pieces || []).length > 1) && !(p.piece > 0 && p.studio.geste !== 'humain') && C.length > 0 && !motif && C.every((c) => c.length === 1 && c[0] === C[0][0]);
  return { uni, couleurs: [].concat(...C, g.couleur ? [g.couleur] : []).slice(0, 12), droit: redresse(lot, p) && ['face', 'dos'].indexOf(vueDe(p)) >= 0 };
}
/* (2026-12-29, sa capture : manches et capuche ROSES, le dos et le côté blancs) une couleur chaude annoncée protège la teinte : à raison pour un
   vêtement beige, à tort quand l'analyse a pris le reflet du mannequin pour du beige. Les AUTRES vues du même vêtement tranchent : si aucune n'a
   de tissu chaud, le nom chaud est retiré, et le reflet se corrige. Mesure au poste, sans frais. */
const CHAUDE = /beige|camel|brun|marron|caramel|cognac|taupe|sable|nude|rose|p[êe]che|saumon|corail|rouille|terracotta|ocre|orange|jaune|moutarde|dor[ée]|\bor\b|cuivr|bronze|rouge|chocolat|caf[ée]|mocha/i;
async function accordVu(ctx, lot, p) {
  const a = accordDe(lot, p); if (p.studio.geste !== 'fantome' || !ctx.images.couleursLues || !a.couleurs.some((c) => CHAUDE.test(c))) return a;
  const L = lot.photos.filter((q) => q.id !== p.id && q.groupe && q.groupe === p.groupe && (q.piece || 0) === (p.piece || 0) && q.role !== 'ecarter' && q.studio && q.studio.geste === 'fantome' && q.studio.etat === 'fait' && q.studio.resultat).slice(0, 2);
  if (!L.length) return a;
  for (const q of L) try {
    const r = await ctx.images.couleursLues(await chargeable(ctx, srcResultat(ctx, q))), g = r && r.groupes; if (!g || !g.length) return a;
    if (g.reduce((t, x) => t + (x.rgb[0] > x.rgb[2] + 14 && x.rgb[0] >= x.rgb[1] ? x.part : 0), 0) > 0.08) return a;
  } catch (e) { return a; }
  return Object.assign({}, a, { couleurs: a.couleurs.filter((c) => !CHAUDE.test(c)).concat('neutre') });
}
/* (2026-12-29, ses captures : corrigées sans crédit, toujours de travers, et « acceptées ») LE BRAS PLIÉ NE SE CORRIGE QU'EN REGÉNÉRANT : la photo
   redevient à décider, et « Refaire droites » la propose avec son prix. CONSIGNE : la version de la consigne qui a fait le rendu (2 = droit). */
const CONSIGNE = 2, TORDU = 0.84;
const DROITE = 'the garment kept the pose of the mannequin: a sleeve was bent and the garment leaned. This time show it straight, both sleeves hanging down, shoulders and hem level';
const aRefaireDroite = (s) => ((s.qc && s.qc.controles) || []).some((c) => (c.cle === 'droit' && c.r !== 'ok') || (c.cle === 'plis' && c.r === 'non'));
function noterTordue(s, lot) {
  if (lot && lot.etape === 'studio_fini') lot.etape = 'studio';   // une décision est à reprendre
  s.qc = s.qc || { verdict: 'non', controles: [] };
  s.qc.controles = (s.qc.controles || []).filter((c) => c.cle !== 'droit').concat([{ cle: 'droit', r: 'non', v: { pose: true, ou: '' } }]);
  s.qc.verdict = 'non'; delete s.choix;
}
/* CE QUI A ÉTÉ REFUSÉ, dit au générateur pour l'essai suivant : la même consigne redonnait la même faute, payée deux fois. */
function correctionDe(qc, droite) {
  const o = droite ? [typeof droite === 'string' ? droite : DROITE] : [];
  ((qc && qc.controles) || []).filter((c) => c.r === 'non' || (c.r === 'att' && c.cle === 'details')).forEach((c) => {
    const v = c.v || {};
    if (droite && (c.cle === 'droit' || c.cle === 'silhouette')) return;   // « garde la forme de la photo » contredirait « droit »
    if (c.cle === 'silhouette') o.push(v.ecart > 14 ? 'the piece came out ' + (v.etroit ? 'too narrow and too long' : 'too wide and too short') + '; keep the exact width-to-length proportions of the source' : 'the outline, sides, length or hem were redrawn; keep them as in the source');
    else if (c.cle === 'droit') o.push('the garment kept the pose of the mannequin or was crooked; show it straight, shoulders level, both sleeves hanging down, no arm bent');
    else if (c.cle === 'plis') o.push('the fabric was wrinkled; steam and press it perfectly smooth');
    else if (c.cle === 'motif') o.push('the print was redrawn; copy it at the same scale and contrast');
    else if (c.cle === 'vue') o.push(v.nature ? 'the piece was turned into another kind of garment' : 'the camera angle changed; keep the angle of the source');
    else if (c.cle === 'mannequin') o.push('parts of the mannequin, arms, hands or stand were still visible; remove them all');
    else if (c.cle === 'forme') o.push(v.manque ? 'a part of the piece was missing; show it entirely' : 'an element that does not exist was added; add nothing');
    else if (c.cle === 'ensemble') o.push('a piece of the set disappeared; keep them all');
    else if (c.cle === 'couleur') o.push('the color shifted; keep the exact hue of the source');
    else if (c.cle === 'cadrage') o.push('the piece was cut by the frame; show it whole with a margin');
    else if (c.cle === 'details') o.push('details were lost; keep fringes, fur, lace and texture');
    else if (c.cle === 'anomalie') o.push('the person had deformed hands, face or limbs');
  });
  return o.join('. ').slice(0, 390);
}
const vueDe = (p) => (p.studio && VUES.indexOf(p.studio.vue) >= 0 ? p.studio.vue : ((p.analyse && p.analyse.vue) || (p.role === 'dos' ? 'dos' : 'face')));
/* (2026-12-20, sa capture : « ça ne marche toujours pas » — la vue de côté était restée « Vue de face ») L'ANGLE
   DÉTECTÉ, pas demandé : les photos analysées AVANT le champ « vue » (ou dont l'analyse l'a manqué) sont regardées par
   Claude, 4 à la fois, avant l'estimation. Un angle choisi à la main (vueSure) n'est jamais remplacé. Une seule
   détection à la fois par lot (l'estimation est relancée à chaque changement). */
const aDetecter = (lot) => lot.photos.filter((p) => p.role !== 'ecarter' && p.studio && p.studio.etat === 'a_faire'
  && p.studio.geste !== 'aucun' && p.studio.geste !== 'detourage' && p.studio.geste !== 'bijou' && !p.studio.vueSure && !(p.analyse && 'vue' in p.analyse));
async function detecterVues(ctx, lotId) {
  const en = ctx.etat.__ipVues || (ctx.etat.__ipVues = {});
  if (en[lotId]) return en[lotId];
  en[lotId] = (async () => {
    const lot0 = IP().trouver(IP().lire(ctx), lotId);
    if (!lot0) return;
    const L = aDetecter(lot0);
    const paquets = [];
    for (let i = 0; i < L.length; i += 4) paquets.push(L.slice(i, i + 4));
    const trouve = {}; let cout = 0;
    const un = async (pq) => {
      const imgs = [], ids = [];
      for (const p of pq) { let j = ''; try { j = await IP().jpegDe(ctx, p); } catch (e) { j = ''; } if (j) { imgs.push(j); ids.push(p.id); } }
      if (!imgs.length) return;
      const r = await IP().demander(ctx, { consigne: `Voici ${imgs.length} photo(s) d'un vêtement ou accessoire, numérotées de 1 à ${imgs.length}. `
        + `Pour CHACUNE, donne l'ANGLE sous lequel la pièce est photographiée : face (de devant), trois_quarts, cote (de profil), dos `
        + `(de derrière). Réponds par {"vues": [{"n": 1, "vue": …}, …]}.`, images: imgs, plafondJetons: 60 * imgs.length + 80, geste: 'import-photos:angle' });
      if (!r.ok) return;
      cout += r.cout || 0;
      (Array.isArray(r.s.vues) ? r.s.vues : []).forEach((x, k) => {
        const n = Number(x && x.n) || k + 1, v = String((x && x.vue) || '');
        if (ids[n - 1] && VUES.indexOf(v) >= 0) trouve[ids[n - 1]] = v;
      });
    };
    for (let i = 0; i < paquets.length; i += 3) await Promise.all(paquets.slice(i, i + 3).map(un));
    const o = IP().lire(ctx), lot = IP().trouver(o, lotId);
    if (!lot) return;
    lot.photos.forEach((p) => {
      if (!p.studio || p.studio.vueSure) return;
      if (trouve[p.id]) { p.studio.vue = trouve[p.id]; if (p.analyse) p.analyse.vue = trouve[p.id]; }
      else if (L.some((q) => q.id === p.id) && p.analyse) p.analyse.vue = p.studio.vue || 'face';   // illisible : on ne redemande pas
    });
    lot.cout = Math.round(((lot.cout || 0) + cout) * 10000) / 10000;
    IP().ecrire(ctx, o);
  })().finally(() => { delete en[lotId]; });
  return en[lotId];
}
// « libre » : la voie Free Prompt (angle gardé, pièce drapée)
// (2026-12-22) TOUJOURS : c'est la seule voie qui écoute la consigne (angle, silhouette, motif, ce qui a été refusé) — au même prix
const libreDe = () => true;
const FONDS = { blanc: '#FFFFFF', clair: '#F4F2EE' };
const MODELE_QC = 'claude-sonnet-5';

// ── la proposition, d'après l'analyse : la raison part en CODE (la fenêtre l'écrit) ──
function proposer(p, g) {
  const a = p.analyse || {}, genre = (g && g.genre) || a.genre || 'autre';
  /* (2026-12-22, son signalement : « pourquoi mes vues de détail ou portées se placent à aucun traitement ») Une vue de côté
     sur mannequin passait pour « portée » (la main du mannequin) ou « détail » : un vêtement porté, ou vu en entier, s'isole
     comme les autres. Le vrai gros plan et l'étiquette restent tels quels. */
  const entier = p.role === 'porte' || (p.role === 'detail' && (a.mannequin || (['cote', 'trois_quarts'].indexOf(a.vue) >= 0 && !a.coupee)));
  if (entier && (genre === 'vetement' || (g && g.ensemble))) return { geste: 'fantome', raison: g && g.ensemble && !(p.piece > 0) ? 'ensemble_mannequin' : 'mannequin' };
  if (['ecarter', 'etiquette', 'detail', 'porte'].indexOf(p.role) >= 0) return { geste: 'aucun', raison: 'role_' + (p.role || 'autre') };
  /* (2026-12-07) L'ENSEMBLE COMPLET sur une photo : jamais « à plat » (deux pièces ne se posent pas en une) ; sur
     mannequin, on l'isole avec TOUTES ses pièces — le contrôle de qualité compte qu'aucune n'a disparu. */
  if (g && g.ensemble && !(p.piece > 0)) {
    if (a.mannequin) return { geste: 'fantome', raison: 'ensemble_mannequin' };
    if (a.fond === 'encombre') return { geste: 'detourage', raison: 'ensemble_fond' };
    return { geste: 'aucun', raison: a.fond === 'blanc' ? 'deja_fond_blanc' : 'fond_uni' };
  }
  if (genre === 'vetement') {
    if (a.mannequin) return { geste: 'fantome', raison: 'mannequin' };
    if (a.fond === 'encombre') return { geste: 'detourage', raison: 'fond_charge' };
    if (p.role === 'plat') return { geste: 'aucun', raison: 'deja_plat' };
    return { geste: 'aucun', raison: a.fond === 'blanc' ? 'deja_fond_blanc' : 'fond_uni' };
  }
  if (a.fond === 'blanc') return { geste: 'aucun', raison: 'deja_fond_blanc' };
  if (genre === 'bijou' || (genre === 'accessoire' && ACC_TISSU.indexOf((g && g.type) || a.type) < 0)) return { geste: 'bijou', raison: 'bijou_hd' };
  return { geste: 'detourage', raison: a.fond === 'encombre' ? 'fond_charge' : 'objet_fond' };
}

function planDe(lot) {
  const G = {}; (lot.groupes || []).forEach((g) => { G[g.id] = g; });
  lot.studio = Object.assign({ fond: 'blanc' }, lot.studio || {});
  lot.photos.forEach((p) => {
    const s = p.studio;
    // un plan fait AVANT cette règle : la proposition se refait une seule fois, là où personne n'a rien choisi
    const vieux = s && s.geste === 'aucun' && s.propose === 'aucun' && s.etat === 'sans' && /^role_(detail|porte)$/.test(s.raison || '')
      && (lot.etape === 'confirme' || lot.etape === 'studio');
    if (s && s.geste && !vieux) return;
    const pr = proposer(p, G[p.groupe]);
    if (vieux && pr.geste === 'aucun') return;
    p.studio = { geste: pr.geste, propose: pr.geste, raison: pr.raison, palier: 'standard', etat: pr.geste === 'aucun' ? 'sans' : 'a_faire', essais: 0 };
  });
  // (2026-12-22) un rendu RETROUVÉ n'a jamais été contrôlé : il se regarde, il n'est pas « réussi » d'office
  lot.photos.forEach((p) => { const s = p.studio;
    if (s && s.etat === 'fait' && s.qc && s.qc.verdict === 'ok' && !(s.qc.controles || []).length) { s.qc = { verdict: 'att', controles: [{ cle: 'regard', r: 'att', v: {} }] }; delete s.choix; } });
  lot.photos.forEach((p) => { if (p.studio && VUES.indexOf(p.studio.vue) < 0) p.studio.vue = vueDe(p); });
}

const resumeStudio = (lot) => {
  const n = { a_faire: 0, fait: 0, echec: 0, sans: 0, decides: 0, aRegarder: 0 };
  lot.photos.forEach((p) => {
    const s = p.studio || {};
    if (p.role === 'ecarter') return;
    n[s.etat] = (n[s.etat] || 0) + 1;
    if (s.choix) n.decides++;
    else if (s.etat === 'fait' || s.etat === 'echec') n.aRegarder++;
  });
  return n;
};

async function chargeable(ctx, src) {
  let d = String(src || '');
  if (/^https:\/\//i.test(d)) d = await PE.relireObjet(ctx, d);
  if (!/^data:image\//i.test(d)) throw Object.assign(new Error('photo_format'), { motif: 'photo_format' });
  return d;
}
// l'original EN PLEINE DÉFINITION (le Studio en a besoin) : l'image de la Photothèque
async function originalPlein(ctx, p) {
  const it = PH.lireAvecMemoire(ctx).items.find((x) => x.id === p.id);
  const src = it ? (it.src || '') : (p.apercu || '');
  return chargeable(ctx, src);
}

/* ── LE CONTRÔLE AU PIXEL : une vraie fonction, envoyée telle quelle à la page d'images (executer) ── */
const QUALITE_PIXELS = async (res, ori) => {
  const charger = (d) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('illisible')); i.src = d; });
  const lire = (im, max) => {
    const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.max(1, Math.round(im.naturalWidth * s)), h = Math.max(1, Math.round(im.naturalHeight * s));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h);
    return { w, h, d: g.getImageData(0, 0, w, h).data };
  };
  const nettete = (A, x0, y0, x1, y1) => {
    const { w, d } = A; let s = 0, s2 = 0, n = 0;
    const gris = (x, y) => { const i = (y * w + x) * 4; return d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; };
    for (let y = Math.max(1, y0); y < Math.min(A.h - 1, y1); y += 1) {
      for (let x = Math.max(1, x0); x < Math.min(w - 1, x1); x += 1) {
        const l = 4 * gris(x, y) - gris(x - 1, y) - gris(x + 1, y) - gris(x, y - 1) - gris(x, y + 1);
        s += l; s2 += l * l; n++;
      }
    }
    if (!n) return 0;
    const m = s / n; return Math.round((s2 / n - m * m) * 10) / 10;
  };
  try {
    const im = await charger(res), W = im.naturalWidth, H = im.naturalHeight;
    const A = lire(im, 900), { w, h, d } = A;
    const b = Math.max(2, Math.round(Math.min(w, h) * 0.02));
    let r = 0, g = 0, bl = 0, n = 0, transp = 0;
    const bord = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (x >= b && x < w - b && y >= b && y < h - b) continue;
      const i = (y * w + x) * 4;
      if (d[i + 3] < 20) { transp++; continue; }
      r += d[i]; g += d[i + 1]; bl += d[i + 2]; n++; bord.push(i);
    }
    const transparent = transp > (transp + n) * 0.6;
    const fr = n ? r / n : 255, fg = n ? g / n : 255, fb = n ? bl / n : 255;
    let uni = 0;
    bord.forEach((i) => { if (Math.abs(d[i] - fr) + Math.abs(d[i + 1] - fg) + Math.abs(d[i + 2] - fb) <= 30) uni++; });
    const fondUni = transparent ? 100 : (bord.length ? Math.round(1000 * uni / bord.length) / 10 : 0);
    let x0 = w, y0 = h, x1 = -1, y1 = -1, aire = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const piece = transparent ? d[i + 3] > 128 : (d[i + 3] > 128 && Math.abs(d[i] - fr) + Math.abs(d[i + 1] - fg) + Math.abs(d[i + 2] - fb) > 36);
      if (!piece) continue;
      aire++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    const vide = aire < w * h * 0.01;
    const m = 1;
    const coupe = !vide && (x0 <= m || y0 <= m || x1 >= w - 1 - m || y1 >= h - 1 - m);
    const nr = vide ? 0 : nettete(A, x0, y0, x1 + 1, y1 + 1);
    let no = null, oL = 0, oH = 0;
    if (ori) {
      const io = await charger(ori); oL = io.naturalWidth; oH = io.naturalHeight;
      const B = lire(io, 900);
      no = nettete(B, Math.round(B.w * 0.2), Math.round(B.h * 0.15), Math.round(B.w * 0.8), Math.round(B.h * 0.85));
    }
    const hex = (v) => ('0' + Math.round(v).toString(16)).slice(-2);
    return { largeur: W, hauteur: H, transparent, fond: '#' + hex(fr) + hex(fg) + hex(fb), fondUni, vide, coupe,
      hauteurRel: vide ? 0 : Math.round(100 * (y1 - y0 + 1) / h), largeurRel: vide ? 0 : Math.round(100 * (x1 - x0 + 1) / w),
      nettete: nr, netteteOrig: no, oL, oH };
  } catch (e) { return { err: String((e && e.message) || e) }; }
};

const BUTS = {
  humain: 'faire PORTER exactement ce vêtement par un mannequin virtuel (une personne générée), dans une scène',
  fantome: 'retirer le mannequin et montrer le vêtement seul, comme porté par un mannequin invisible, sur un fond uni',
  plat: 'présenter le vêtement à plat, propre et défroissé, sur un fond uni',
  bijou: 'refaire en haute définition la photo de ce bijou ou accessoire, posé sur un décor sobre de studio (socle, buste ou coussin de velours) avec une ombre douce, SANS le redessiner. Le présentoir, la main ou le tissu retirés, la netteté et des '
    + 'reflets plus propres sont VOULUS, comme la partie cachée complétée dans la continuité ; mais compte les pierres, les maillons et les gravures : un nombre, une forme, un espacement ou un contact changé = ajoutInvente true',
  detourage: 'garder la pièce TELLE QUELLE et remplacer seulement le fond par un fond uni',
};
/* (2026-12-07) Ce que la photo doit montrer quand elle appartient à un ENSEMBLE : toutes ses pièces (photo de l'ensemble)
   ou la seule pièce qu'elle présente. null hors ensemble. */
function vueEnsemble(lot, p) {
  const g = (lot.groupes || []).find((x) => x.id === p.groupe);
  if (!g || !g.ensemble || !Array.isArray(g.ensemble.pieces)) return null;
  const noms = g.ensemble.pieces.map((x) => x.nom);
  return p.piece > 0 ? { seule: noms[p.piece - 1] || '', total: noms.length, noms } : { seule: '', total: noms.length, noms };
}
// [gauche, haut, droite, bas] en %, ou null si la réponse ne tient pas debout
const boiteNette = (b) => {
  const v = (Array.isArray(b) ? b : []).map(Number);
  return v.length === 4 && v.every((x) => x >= 0 && x <= 100) && v[2] - v[0] >= 10 && v[3] - v[1] >= 10 ? v : null;
};
/* Les PROPORTIONS (largeur / hauteur de la pièce), original contre résultat : le changement en %, ou null si non mesurable.
   Résultat : mesuré au pixel sur son fond uni. Original : le rectangle lu par l'IA, aux dimensions réelles de la photo. */
/* (2026-12-27, sa capture : deux châles parfaits marqués « à refaire ») la pièce qui TOUCHE LE BORD de l'original y est coupée :
   son rectangle n'est pas le sien, et le résultat (la pièce entière) paraissait déformé. */
const origCoupee = (b) => !!b && (b[0] <= 2 || b[1] <= 2 || b[2] >= 98 || b[3] >= 98);
function proportions(px, boite) {
  if (origCoupee(boite)) return null;
  if (!px || px.err || px.vide || px.coupe || !(px.oL > 0 && px.oH > 0) || !boite || !(px.largeurRel > 0 && px.hauteurRel > 0)) return null;
  if (!px.transparent && px.fondUni < 90) return null;
  const o = ((boite[2] - boite[0]) * px.oL) / ((boite[3] - boite[1]) * px.oH);
  const r = (px.largeurRel * px.largeur) / (px.hauteurRel * px.hauteur);
  return { ecart: Math.round(100 * (Math.exp(Math.abs(Math.log(r / o))) - 1)), etroit: r < o };
}
async function regardIA(ctx, avant, apres, geste, ens, piece, pres, memes, net) {
  if (geste === 'humain') return regardHumain(ctx, avant, apres, ens, pres, 0, memes);
  const consigne = `Contrôle de qualité d'une photo produit pour une boutique de mode en ligne. Image 1 : la photo d'ORIGINE. `
    + `Image 2 : le RÉSULTAT d'un traitement dont le but était de ${BUTS[geste] || BUTS.detourage}. Compare-les attentivement. `
    + (piece ? `La pièce est : ${piece}. ` : '')
    + (/^scarf\b/.test(String(piece || '')) ? `Une écharpe n'a NI dos NI doublure : l'espace entre ses deux pans doit être VIDE (le fond) ; du tissu ajouté derrière ou entre les pans = ajoutInvente true. ` : '')
    /* (2026-12-20, sa capture : « la génération passe en double pour chaque photo ») « une partie qu'on ne voit pas sur
       l'original » refusait le fantôme NORMAL — il montre l'intérieur du dos et la doublure par l'ouverture — et chaque
       photo repartait en reprise. Seul l'ANGLE compte ici. */
    + `Champs obligatoires aussi : vueChangee (true SEULEMENT si l'ANGLE de vue a changé : une vue de côté, de trois-quarts ou `
    + `de dos devenue une vue de face, ou l'inverse. L'intérieur, la doublure ou le dos intérieur visibles par l'ouverture d'un `
    + `vêtement isolé sont NORMAUX et ne comptent pas), `
    + `natureChangee (true si le résultat a changé la NATURE de la pièce : un châle, poncho ou cape devenu gilet, veste ou cardigan, `
    + `un châle ou une écharpe RECTANGULAIRE devenu poncho, kimono ou cape taillée, `
    + `des manches, emmanchures, boutons, revers ou un col ajoutés), vueOrigine (l'angle de la photo d'ORIGINE : face | `
    + `trois_quarts | cote | dos). `
    /* (2026-12-22, sa capture : un châle large et court revenu étroit et long, jugé « silhouette conservée ») On demande où est
       la pièce sur l'ORIGINAL (le poste en calcule les proportions) et si la pièce a été redrapée. */
    + `silhouetteChangee (true si la pièce a été REDESSINÉE ou redrapée : devenue plus étroite, plus large, plus longue ou plus courte, `
    + `côtés ou manches descendus ou relevés, ourlet droit devenu arrondi ou en pointes ; sois SÉVÈRE, compare les contours), `
    + `boite (sur l'Image 1, le rectangle qui entoure la PIÈCE SEULE — franges et poignets compris, sans la tête, les mains, les bras nus `
    + `ni le pied du mannequin — en pourcentages de l'image : [gauche, haut, droite, bas]). `
    /* (2026-12-29, sa capture : un dos penché, le bras plié comme le mannequin, froissé — jugé « réussi ») */
    + (net ? `Le vêtement DOIT être présenté DROIT et repassé, sans la pose du mannequin : des manches ou des jambes ramenées le long du corps, un vêtement `
      + `remis d'aplomb, des plis effacés sont VOULUS et ne comptent NI dans silhouetteChangee NI dans formeConservee. Champs supplémentaires, à juger SÉVÈREMENT sur le `
      + `RÉSULTAT : poseGardee (true si une manche est pliée au coude, levée, ou appuyée sur une hanche ou dans une poche, ou si une hanche ou un genou pousse le tissu), `
      + `deTravers (true si le vêtement penche, épaules ou ourlet inclinés, sauf coupe asymétrique visible sur l'original), `
      + `plis ("aucun", "legers" ou "marques" : faux plis et froissures du tissu ; les côtes, fronces et drapés de la coupe ne comptent pas). ` : '')
    + (ens && !ens.seule ? `La photo montre un ENSEMBLE de ${ens.total} pièces vendues ensemble (${ens.noms.join(', ')}) : le résultat doit les `
      + `garder TOUTES, entières. Champ supplémentaire : piecesPresentes (le nombre de ces pièces visibles sur le RÉSULTAT) ; s'il en `
      + `manque une, partieManquante = true et « ou » la nomme. ` : '')
    + (ens && ens.seule ? `La photo présente « ${ens.seule} », une pièce d'un ensemble : seule cette pièce compte. ` : '')
    + `Champs : restesMannequin (true si une partie d'un mannequin, d'un buste, d'un support, d'un cintre, d'une main ou d'une `
    + `personne reste visible sur le résultat), ou (où se trouve le défaut principal, 6 mots au plus, sinon ""), `
    + `partieManquante (true s'il manque une partie de la pièce : manche, bretelle, col, bas coupé, fermoir…), ajoutInvente `
    + `(true si le résultat ajoute un élément absent de l'original : poche, bouton, motif, texte, couture), formeConservee `
    + `(0 à 100 : la silhouette de la pièce est-elle la même), bordsPropres (true si les contours sont nets, sans halo ni reste `
    + `de l'ancien fond), couleurFidele (true si la couleur est la même que l'original), motifFidele (true si l'imprimé ou le motif est le MÊME : `
    + `même taille et même nombre de motifs, même espacement, mêmes formes, même contraste ; false s'il a été redessiné, `
    + `agrandi, simplifié ou délavé ; true s'il n'y a pas de motif), detailsPerdus (true si `
    + `des détails visibles sur l'original — dentelle, broderie, texture, bijou — ont disparu ou sont devenus flous), `
    + `resume (une phrase en français). Réponds par {"restesMannequin": …, "ou": …, "partieManquante": …, "ajoutInvente": …, `
    + `"formeConservee": …, "bordsPropres": …, "couleurFidele": …, "motifFidele": …, "detailsPerdus": …, "vueChangee": …, "natureChangee": …, "silhouetteChangee": …, "boite": [0, 0, 100, 100], ${net ? '"poseGardee": …, "deTravers": …, "plis": …, ' : ''}"resume": …}.`;
  const r = await IP().demander(ctx, { consigne, images: [avant, apres], plafondJetons: 700, geste: 'import-photos:qualite' });
  if (!r.ok) return r;
  const s = r.s || {};
  return { ok: true, cout: r.cout, v: {
    restesMannequin: !!s.restesMannequin, ou: IP().txt(s.ou, 60), partieManquante: !!s.partieManquante, ajoutInvente: !!s.ajoutInvente,
    formeConservee: Math.max(0, Math.min(100, Math.round(Number(s.formeConservee) || 0))), bordsPropres: s.bordsPropres !== false,
    couleurFidele: s.couleurFidele !== false, motifFidele: s.motifFidele !== false, detailsPerdus: !!s.detailsPerdus, resume: IP().txt(s.resume, 200),
    silhouetteChangee: !!s.silhouetteChangee, boite: boiteNette(s.boite),
    ...(net ? { net: true, poseGardee: !!s.poseGardee, deTravers: !!s.deTravers, plis: s.plis === 'marques' ? 'marques' : (s.plis === 'legers' ? 'legers' : 'aucun') } : {}),
    vueChangee: !!s.vueChangee, natureChangee: !!s.natureChangee, vueOrigine: VUES.indexOf(String(s.vueOrigine || '')) >= 0 ? String(s.vueOrigine) : '',
    piecesPresentes: (ens && !ens.seule && s.piecesPresentes != null) ? Math.max(0, Math.round(Number(s.piecesPresentes) || 0)) : null } };
}

/* (2026-12-20) LE REGARD SUR UNE PHOTO PORTÉE : ce n'est plus « reste-t-il un mannequin » mais « est-ce bien LE MÊME
   vêtement, et la personne est-elle crédible » (mains, doigts, visage, membres). */
async function regardHumain(ctx, avant, apres, ens, pres, nv, memes) {
  const src = [].concat(avant), N = src.length, NP = N - (nv || 0);   // (2026-12-28) une image par pièce de l'ensemble, puis le résultat
  const consigne = `Contrôle de qualité d'une photo de mode pour une boutique en ligne. ` + (NP > 1 ? `Images 1 à ${NP} : les pièces d'ORIGINE, une par image. ` : `Image 1 : le vêtement d'ORIGINE (sur mannequin, cintre ou à plat). `)
    + (nv ? `${nv > 1 ? `Images ${NP + 1} à ${N}` : `Image ${N}`} : le MÊME vêtement d'origine, vu DE FACE. Tout ce que le RÉSULTAT montre du devant (encolure, fermeture éclair, tirette, boutons, poches, coutures) doit s'y trouver : absent, partieManquante ; différent, ajoutInvente. ` : '')
    + `Image ${N + 1} : le RÉSULTAT, où un mannequin virtuel (une personne générée) doit PORTER exactement ${NP > 1 ? 'ces pièces, ensemble' : 'ce vêtement'}. `
    + (ens && !ens.seule ? `Le vêtement est un ENSEMBLE de ${ens.total} pièces (${ens.noms.join(', ')}) : la personne doit les porter TOUTES. `
      + `Champ supplémentaire : piecesPresentes (le nombre de ces pièces portées sur le RÉSULTAT). ` : '')
    + (ens && ens.seule ? `Seule la pièce « ${ens.seule} » compte. ` : '')
    + (pres ? `Le cadrage est RAPPROCHÉ, VOULU : l'image s'arrête sous les genoux. Ce qui est hors du cadre (bas du pantalon ou de la robe, pieds, chaussures) n'est NI manquant, NI raccourci, NI un corps coupé. ` : '')
    + `Compare le VÊTEMENT, pas le décor. Champs : partieManquante (true s'il manque une partie du vêtement : manche, col, frange, `
    + `bordure, fourrure, longueur raccourcie…), ajoutInvente (true si le vêtement porté a un élément absent de l'original : poche, `
    + `bouton, motif, texte, doublure), formeConservee (0 à 100 : même coupe, même longueur, même tombé), couleurFidele (true si la `
    + `couleur et le motif sont les mêmes), detailsPerdus (true si des détails de l'original — franges, fourrure, broderie, texture, `
    + `motif — ont disparu ou sont devenus flous), anomalie (true si la personne a un défaut visible : mains ou doigts déformés, `
    + `visage abîmé, visage, cou, mains ou cheveux d'une teinte anormale — gris, bleus ou de la couleur du vêtement —, membre en trop ou manquant, corps coupé, vêtement porté de façon impossible), ou (où se trouve le défaut `
    + `principal, 6 mots au plus, sinon ""), resume (une phrase en français). Réponds par {"partieManquante": …, "ajoutInvente": …, `
    + `"formeConservee": …, "couleurFidele": …, "detailsPerdus": …, "anomalie": …, "ou": …, "resume": …}.`
    + (memes ? ` L'Image ${N + 2} est une AUTRE photo de la même séance : elle ne sert QU'À comparer la personne. Champ supplémentaire : memePersonne (false si, sur le RÉSULTAT, ce n'est pas la même personne ou pas la même coiffure : longueur, couleur, cheveux lâchés ou attachés ; true si on ne peut pas juger).` : '');
  const r = await IP().demander(ctx, { consigne, images: src.concat([apres], memes ? [memes] : []), plafondJetons: 500, geste: 'import-photos:qualite' });
  if (!r.ok) return r;
  const s = r.s || {};
  return { ok: true, cout: r.cout, v: {
    humain: true, autrePersonne: !!memes && s.memePersonne === false, anomalie: !!s.anomalie, restesMannequin: false, ou: IP().txt(s.ou, 60), partieManquante: !!s.partieManquante,
    ajoutInvente: !!s.ajoutInvente, formeConservee: Math.max(0, Math.min(100, Math.round(Number(s.formeConservee) || 0))),
    bordsPropres: true, couleurFidele: s.couleurFidele !== false, detailsPerdus: !!s.detailsPerdus, resume: IP().txt(s.resume, 200),
    piecesPresentes: (ens && !ens.seule && s.piecesPresentes != null) ? Math.max(0, Math.round(Number(s.piecesPresentes) || 0)) : null } };
}

/* Les contrôles, en chiffres. r : ok | att | non. */
function juger(px, teinte, vu, ens, geste, symetrie, scene) {
  // scene : un bijou posé sur une pierre, un marbre… — comme pour le mannequin, ni fond uni, ni cadrage, ni netteté à mesurer au pixel
  const hum = geste === 'humain' || !!scene;   // (2026-12-20) une scène : ni fond uni, ni cadrage serré, ni netteté comparable à mesurer
  const C = [];
  const pose = (cle, r, v) => C.push({ cle, r, v: v || {} });
  if (px && !px.err) {
    const grand = Math.max(px.largeur, px.hauteur);
    pose('resolution', grand >= 1500 ? 'ok' : (grand >= 1000 ? 'att' : 'non'), { l: px.largeur, h: px.hauteur });
    if (!hum) pose('fond', px.fondUni >= 97 ? 'ok' : (px.fondUni >= 90 ? 'att' : 'non'), { pct: px.fondUni, transparent: px.transparent });
    if (hum) { /* la personne remplit l'image : rien à mesurer ici */ }
    else if (px.vide) pose('cadrage', 'non', { vide: true });
    else pose('cadrage', px.coupe ? 'non' : ((px.hauteurRel < 55 && px.largeurRel < 55) ? 'att' : 'ok'), { h: px.hauteurRel, l: px.largeurRel, coupe: px.coupe });
    if (!hum && px.netteteOrig != null && px.netteteOrig > 0) {
      const ratio = Math.round(100 * px.nettete / px.netteteOrig) / 100;
      pose('nettete', ratio >= 0.45 ? 'ok' : 'att', { ratio });
    }
  } else pose('pixels', 'att', { illisible: true });
  if (teinte && teinte.ok) {
    const t = Math.round(Number(teinte.teinte) || 0);
    if (teinte.dejaAccordee || teinte.meme) pose('couleur', 'ok', { teinte: teinte.dejaAccordee ? null : t });
    /* (2026-12-20, sa capture : « écart de teinte 169° » sur un châle aux mêmes couleurs) Un écart énorme que le regard
       de l'IA contredit vient du DÉCOR de l'original (porte, meuble) mesuré à la place de la pièce : à regarder, pas refusé. */
    else if (t > 60 && vu && vu.ok && vu.v.couleurFidele) pose('couleur', 'att', { teinte: t, doute: true });
    else pose('couleur', t > 25 ? 'non' : (t > 12 ? 'att' : 'ok'), { teinte: t });
  }
  if (vu && vu.ok) {
    const v = vu.v;
    if (v.humain) pose('anomalie', v.anomalie ? 'non' : (v.autrePersonne ? 'att' : 'ok'), { ou: v.anomalie ? v.ou : (v.autrePersonne ? 'personne ou coiffure différente des autres photos' : '') });
    // (2026-12-20) l'angle et la nature de la pièce : une face inventée, un châle devenu gilet — refusés
    if (!v.humain) pose('vue', (v.vueChangee || v.natureChangee) ? 'non' : 'ok', { vue: !!v.vueChangee, nature: !!v.natureChangee, ou: (v.vueChangee || v.natureChangee) ? v.ou : '' });
    if (v.humain) { /* la personne : son contrôle à elle */ }
    else pose('mannequin', v.restesMannequin ? 'non' : 'ok', { ou: v.restesMannequin ? v.ou : '' });
    pose('forme', (v.partieManquante || v.ajoutInvente) ? 'non' : (v.formeConservee < 85 ? 'att' : 'ok'),
      { pct: v.formeConservee, manque: v.partieManquante, invente: v.ajoutInvente, ou: (v.partieManquante || v.ajoutInvente) ? v.ou : '' });
    // (2026-12-22) les proportions MESURÉES : plus de 25 % d'écart, ce n'est plus la pièce photographiée
    if (!v.humain) {
      const pr = proportions(px, v.boite), loin = pr && pr.ecart > (v.net ? 70 : 25), doute = pr && pr.ecart > (v.net ? 45 : 14);   // des bras redescendus rétrécissent le contour
      // (2026-12-27) seule la MESURE refuse ; l'IA qui voit une différence sans mesure pour l'appuyer demande de regarder
      const coupee = !pr && origCoupee(v.boite);
      pose('silhouette', loin ? 'non' : (doute || v.silhouetteChangee || (!pr && !coupee) ? 'att' : 'ok'),
        { ecart: pr ? pr.ecart : null, etroit: !!(pr && pr.etroit), vu: !!v.silhouetteChangee, coupee });
    }
    if (v.net) {
      const faux = v.poseGardee || v.deTravers, bas = symetrie != null && symetrie < 0.84;
      pose('droit', faux ? 'non' : (bas ? 'att' : 'ok'), { pose: !!v.poseGardee, ou: faux ? v.ou : '' });
      pose('plis', v.plis === 'marques' ? 'non' : 'ok', {});
    }
    // l'ensemble complet : chaque pièce doit être restée (une pièce perdue refuse la photo)
    if (ens && !ens.seule && v.piecesPresentes != null) pose('ensemble', v.piecesPresentes < ens.total ? 'non' : 'ok', { n: Math.min(v.piecesPresentes, ens.total), total: ens.total });
    if (!v.humain) pose('bords', v.bordsPropres ? 'ok' : 'att', {});
    pose('details', v.detailsPerdus ? 'att' : 'ok', {});
    /* (2026-12-21, sa capture : un léopard aux taches deux fois plus grosses et délavées, accepté) un imprimé REDESSINÉ
       n'est plus la pièce vendue : refusé, comme une nature changée. */
    if (!v.humain && v.motifFidele === false) pose('motif', 'non', { ou: v.ou });
    if (!v.couleurFidele && !C.some((c) => c.cle === 'couleur' && c.r !== 'ok')) pose('couleurVue', 'att', {});
  } else pose('regard', 'att', { motif: (vu && vu.motif) || 'echec' });
  // un bijou REDESSINÉ par une IA ne s'accepte jamais tout seul : la personne compare
  if (geste === 'bijou') pose('integrite', 'att', {});
  const verdict = C.some((c) => c.r === 'non') ? 'non' : (C.some((c) => c.r === 'att') ? 'att' : 'ok');
  return { verdict, controles: C, resume: (vu && vu.ok && vu.v.resume) || '' };
}

async function retirerResultat(ctx, res) {
  if (!res || !res.id) return;
  try { await require('./photos')['photos:supprimer'](ctx, res.id, true); } catch (e) {}
}

async function ranger(ctx, lot, p, image, tel) {
  const avant = ctx.etat.lotCourant || null;
  ctx.etat.lotCourant = { id: lot.lotPhototheque, nom: lot.nom, source: 'Import photos', ts: lot.cree };
  try { return await require('./studio')['studio:enregistrer'](ctx, { image, nom: String(p.nom || 'photo').replace(/[.][a-z0-9]+$/i, '') + '-studio', cadrer: tel ? false : undefined }); }
  finally { ctx.etat.lotCourant = avant; }
}

/* (2027-01-02, sa règle : « si un produit a plusieurs photos il faut qu'il ait un fond identique ») le fond d'une AUTRE photo déjà faite de la même pièce. */
const FB = require('../fonds-bijoux');
function fondDuGroupe(ctx, lot, p) {
  const f = p.groupe ? lot.photos.filter((q) => q !== p && q.groupe === p.groupe && q.role !== 'ecarter' && q.studio && q.studio.geste === 'bijou' && q.studio.etat === 'fait' && q.studio.resultat) : [];
  for (const q of f) { const it = PH.lireAvecMemoire(ctx).items.find((x) => x.id === q.studio.resultat.id), fond = it && FB.duDecor(it.decor); if (fond) return fond; }
  return '';
}
/* ── UNE photo : le traitement, le rangement, le contrôle ── */
// tnbId : la FINITION seule est refaite, sur le rendu déjà payé (aucun crédit) ; le contrôle de qualité d'avant reste
async function traiterPhoto(ctx, lot, p, palierForce, tnbId) {
  const s = p.studio, geste = s.geste, palier = palierForce || s.palier || 'standard';
  const fond = FONDS[(lot.studio && lot.studio.fond) || 'blanc'] || FONDS.blanc;
  const ST = require('./studio');
  let png = '', cout = 0, contourFait = false, idRendu = '', decor = '', couleurMotif = '', symetrie = null; const accord = await accordVu(ctx, lot, p);
  const original = await originalPlein(ctx, p);
  // une pièce sans photo sous cet angle : dit AVANT de payer
  const tenue = geste === 'humain' ? tenueDe(lot, p) : null;
  if (tenue && tenue.manque != null) return { ok: false, motif: tenue.dos ? 'ensemble_piece_dos' : 'ensemble_piece_photo', detail: tenue.manque };
  let modeleRef = '';
  const memeLieu = geste === 'humain' ? modeleDe(lot, p) : null, mod = memeLieu || (geste === 'humain' ? modeleDe(lot, p, true) : null);
  if (mod) { const it = PH.lireAvecMemoire(ctx).items.find((x) => x.id === mod.studio.resultat.id); modeleRef = String((it && it.src) || mod.studio.resultat.apercu || ''); }
  const sources = [original]; if (tenue) for (const q of tenue.autres) sources.push(await originalPlein(ctx, q));
  const vues = geste === 'humain' && !tnbId ? vuesDe(lot, p, 3 - sources.length) : [], autresVues = [];
  for (const q of vues) autresVues.push({ image: await originalPlein(ctx, q), vue: 'face' });
  if (geste === 'detourage') {
    try { png = await chargeable(ctx, await PH.detourerIA(ctx, original, { photo: p.id, code: p.code || '', nom: p.nom || '' })); }
    catch (e) { return { ok: false, motif: (e && e.motif === 'plafond') ? 'plafond' : 'detourage', detail: String((e && e.message) || e) }; }
    cout = 0.002;
  } else {
    const r = await ST['studio:traiter'](ctx, Object.assign({ photoId: p.id, geste, palier, prixAnnonce: (s.prixAnnonce != null && (!palierForce || palierForce === s.palier)) ? s.prixAnnonce : undefined,
      photo: p.id, photoCode: p.code || '', photoNom: p.nom || '', produitNom: 'Importation de photos', discret: true },
      // (2026-12-20) le mannequin virtuel garde SA scène : aucun fond transparent, les détails choisis à l'étape « Mannequin »
      { vetement: vetementDe(lot, p), vue: vueDe(p), correction: (s.resultat && redresse(lot, p) ? correctionDe(s.qc, true) : s.correction) || '', accord }, tnbId ? { tnbId, prixAnnonce: undefined } : {},
      geste === 'humain' ? Object.assign({ options: optionsMannequin(s.mannequin, tirageDe(lot, p)), modeleRef: modeleRef || undefined, modeleLieu: mod && !memeLieu ? false : undefined, memeModele: false, autresVues: autresVues.length ? autresVues : undefined }, tenue ? { pieces: tenue.pieces, imagesEnsemble: sources.slice(1) } : {}) : { fondTransparent: true },
      // (2026-12-20) ce qu'est la pièce, et son angle : la voie Free Prompt quand il le faut (même barème que l'estimation)
      geste === 'fantome' ? { defroisser: libreDe(lot, p) } : {},
      geste === 'bijou' ? { produitNom: String((p.analyse && p.analyse.piece) || ''), prixAnnonce: s.prixAnnonce, vetement: '', fond: FB.valide(lot.studio && lot.studio.fondBijou), collier: !!p.analyse && p.analyse.type === 'collier', bracelet: !!p.analyse && p.analyse.type === 'bracelet', fondGroupe: fondDuGroupe(ctx, lot, p) } : {}));
    if (!r || !r.ok || !r.image) return r && r.ok === false ? r : { ok: false, motif: 'echec' };
    png = await chargeable(ctx, r.image); decor = r.decor || ''; if (geste === 'humain') couleurMotif = r.couleurMotif || ''; if (geste === 'bijou') couleurMotif = r.upNote || '';
    if (accord.droit && r.accord) symetrie = r.accord.symetrie;
    contourFait = geste === 'fantome' && !!r.transparent; idRendu = r.tnbId || '';
    cout = tnbId ? (geste === 'humain' ? r.coutCouleur || 0 : 0.004) : (Number(s.prixUnite) || 0) + Math.max(0, (r.coutCouleur || 0) - require('../decors').COUT_COULEUR);   // l'isolement d'une pièce est dans le prix ; les suivantes s'ajoutent
    if (geste === 'plat' && !r.transparent) {
      try { png = await chargeable(ctx, await PH.detourerIA(ctx, png, { photo: p.id, code: p.code || '', nom: p.nom || '' })); cout += 0.002; } catch (e) { /* le fond de The New Black reste */ }
    }
  }
  // la finition du Studio (îlots, contour, cadrage serré) et le fond choisi
  let fini = png;
  if (geste !== 'humain' && geste !== 'bijou') { try { const f = await ctx.images.finirFantome(png, fond, contourFait); if (f && f.image) fini = f.image; } catch (e) {} }
  const etape = (phase) => { const A = ctx.etat.avanceMq; if (A && A[p.id]) A[p.id] = { phase, t0: ctx.maintenant() }; };
  etape('rangement');
  // rangé dans la Photothèque, sous le lot de l'import (cadré 3:4 par studio:enregistrer)
  const en = await ranger(ctx, lot, p, fini, geste === 'humain' || (geste === 'bijou' && !!decor && decor !== 'bijou_blanc'));   // une scène est déjà au format 3:4 : la recadrer laisserait une couture dans son décor
  if (!en || !en.ok || !en.photo) return en || non('echec');
  if (decor) try { await ST.interne.etiqueter(ctx, en.photo.code || en.photo.id, { decor }); } catch (e) { /* le décor se retrouve aussi sur le groupe */ }
  const resultat = { id: en.photo.id, code: en.photo.code, apercu: en.photo.apercu || en.url || '' };
  if (tnbId) return { ok: true, resultat, cout, symetrie, tnbId: idRendu || tnbId, couleurMotif };
  etape('controle');
  let memes = ''; if (modeleRef) try { memes = await ctx.images.versJpeg(await chargeable(ctx, modeleRef)); } catch (e) { memes = ''; }
  // le contrôle : au pixel, la couleur, le regard
  let px = null, teinte = null, vu = null; const pres = geste === 'humain' && mannequinDe(s.mannequin).cadrage === 'rapproche';
  const ens = tenue ? { seule: '', total: tenue.pieces.length, noms: tenue.pieces.map((x) => x.nom) } : vueEnsemble(lot, p);
  try { px = await ctx.images.executer(QUALITE_PIXELS.toString(), fini, original); } catch (e) { px = { err: 'executer' }; }
  // une tenue à plusieurs pièces, ou une scène : la couleur d'UNE pièce ne se mesure pas sur toute l'image, l'IA la compare
  try { teinte = tenue ? null : await ST['studio:teinte'](ctx, { image: fini, reference: original }); } catch (e) { teinte = null; }
  try {
    const a1 = await IP().jpegDe(ctx, p), a2 = await ctx.images.versJpeg(fini);
    if ((tenue || vues.length) && a1 && a2) { const L = [a1]; let nv = 0; for (const q of (tenue ? tenue.autres : [])) { const j = await IP().jpegDe(ctx, q); if (j) L.push(j); } for (const q of vues) { const j = await IP().jpegDe(ctx, q); if (j) { L.push(j); nv++; } } vu = await regardHumain(ctx, L, a2, ens, pres, nv, memes); }
    else vu = (a1 && a2) ? await regardIA(ctx, a1, a2, geste, ens, vetementDe(lot, p), pres, memes, redresse(lot, p)) : { ok: false, motif: 'photo_illisible' };
  } catch (e) { vu = { ok: false, motif: 'echec' }; }
  const scene = geste === 'bijou' && !!decor && decor !== 'bijou_blanc'; if (scene && teinte && !teinte.dejaAccordee) teinte = null;
  const qc = juger(px, teinte, vu, ens, geste, symetrie, scene);
  // la couleur n'a pas pu être ramenée à l'original : à regarder, jamais acceptée d'office
  if (couleurMotif) { if (!qc.controles.some((c) => /^couleur/.test(c.cle) && c.r !== 'ok')) qc.controles.push({ cle: 'couleurVue', r: 'att', v: {} }); if (qc.verdict === 'ok') qc.verdict = 'att'; }
  return { ok: true, resultat, qc, palier, cout, decor, sigMq: geste === 'humain' ? sigMq(s.mannequin) : undefined, tnbId: idRendu, coutIA: (vu && vu.ok && vu.cout) || 0, vignette: '',
    vueOrigine: (vu && vu.ok && vu.v.vueOrigine) || '' };
}

// la version de la finition (2026-12-27) : 2 = contour qui respecte les brins ; 3 = franges découpées sur le rendu payé, contre son fond blanc ;
// 4 = même luminosité partout (plus d'assombrissement au rangement), couleur suivie teinte par teinte
// 5 (2026-12-29) = reflets de peau et taches effacés, pièces d'un ensemble de la même teinte, vêtement d'aplomb
const FINITION = 6;
// la couleur du mannequin virtuel (2026-12-29) : 2 = la peau, les cheveux et le métal ne changent plus
// 3 = le haut et le bas d'une même couleur ont la même teinte
// 4 = l'original a le dernier mot sur la clarté, le lustre et la teinte (2027-01-01)
const MQ_COULEUR = 4;

/* ══ L'ENSEMBLE DÉCOMPOSÉ, À L'IMPORTATION (2026-12-28, sa question : « où est mon vêtement décomposé ? ») ══ Une fois l'ensemble porté, chaque
   pièce est isolée (1 crédit, sauf celle qui a déjà sa photo détourée), puis l'image principale est composée au poste, sans frais. Le tout
   est rangé sur le groupe (g.decompo) : la fiche et la cabine s'en servent. */
const estFaite = (p) => p.studio && p.studio.resultat && p.studio.etat === 'fait' && p.studio.choix !== 'original';
const NETS = ['fantome', 'plat', 'detourage', 'bijou'];
function decompoDe(lot, g) {
  const P = g && g.ensemble && Array.isArray(g.ensemble.pieces) ? g.ensemble.pieces.slice(0, 3) : [];
  if (P.length < 2) return null;
  const ph = lot.photos.filter((p) => p.groupe === g.id && p.role !== 'ecarter' && p.role !== 'etiquette' && p.studio), d = g.decompo || {};
  const portees = ph.filter((p) => p.studio.geste === 'humain'), faites = portees.filter((p) => estFaite(p) && vueDe(p) !== 'dos');
  const portee = faites.find((p) => !(p.studio.qc && p.studio.qc.verdict === 'non')) || faites[0] || null;
  const devant = (l) => ['face', 'plat', 'porte'].map((r) => l.find((p) => p.role === r)).find(Boolean) || l.find((p) => p.role !== 'dos' && p.role !== 'detail') || null;
  const entier = devant(ph.filter((p) => !(p.piece > 0)));
  const pieces = P.map((x, i) => {
    const l = ph.filter((p) => p.piece === i + 1 && vueDe(p) !== 'dos'), nette = l.find((p) => NETS.indexOf(p.studio.geste) >= 0 && p.studio.etat !== 'echec' && p.studio.choix !== 'original') || null;
    const deja = d.pieces && d.pieces[i] && d.pieces[i].url && d.pieces[i].nom === x.nom ? d.pieces[i] : null;
    return { i, nom: x.nom, type: x.type, deja, nette, source: devant(l) || entier, seule: !!devant(l) };
  });
  return { g, P, portee, portees, prevue: portees.some((p) => vueDe(p) !== 'dos' && p.studio.etat === 'a_faire' || p.studio.etat === 'cours'), pieces, d,
    aIsoler: pieces.filter((x) => !x.deja && !x.nette).map((x) => x.i), possible: pieces.every((x) => x.deja || x.nette || x.source) };
}
const srcResultat = (ctx, p) => { const it = PH.lireAvecMemoire(ctx).items.find((x) => x.id === p.studio.resultat.id); return String((it && it.src) || p.studio.resultat.apercu || ''); };
const COMPO = 3;   // la mise en page du montage : un montage d'avant se recompose, sans frais
const aJour = (D) => !!(D.d.compo === COMPO && !aTeindre(D).length && D.d.montage && D.portee && D.d.portee === D.portee.studio.resultat.id && !D.aIsoler.length && D.d.signe === signePieces(D));
const signePieces = (D) => D.pieces.map((x) => (x.deja ? x.deja.id || x.deja.url : (x.nette && x.nette.studio.resultat ? x.nette.studio.resultat.id : ''))).join('|');
/* (2026-12-29, sa capture) les photos PORTÉES dont les vêtements n'ont pas encore la couleur de leurs pièces (une fois par jeu de pièces) */
const aTeindre = (D) => D.portees.filter((p) => estFaite(p) && p.studio.teintePieces !== signePieces(D));
const coutTeinte = (n, k) => Math.round(k * (n + 1) * require('../decors').COUT_MASQUE * 10000) / 10000;
async function planDecompo(ctx, lot, prix) {
  const L = (lot.groupes || []).map((g) => decompoDe(lot, g)).filter((D) => D && D.possible && (D.portee || D.prevue) && !(lot.fiches && lot.fiches[D.g.id] && lot.fiches[D.g.id].produitId));
  const groupes = L.filter((D) => !aJour(D)).map((D) => ({ id: D.g.id, nom: D.g.nom || '', aIsoler: D.aIsoler, noms: D.aIsoler.map((i) => D.P[i].nom), prete: !!D.portee,
    teinte: coutTeinte(D.P.length, D.aIsoler.length ? D.portees.filter((p) => p.studio.choix !== 'original').length : aTeindre(D).length) }));
  const n = groupes.reduce((t, x) => t + x.aIsoler.length, 0), r = { groupes, n, unite: 0, credits: 0, total: 0, teinte: Math.round(groupes.reduce((t, x) => t + x.teinte, 0) * 10000) / 10000, actif: !(lot.studio && lot.studio.sansDecompo) };
  if (groupes.length || prix) {
    const e = await require('./studio')['studio:estimer'](ctx, { geste: 'fantome', palier: 'standard', nb: 1, defroisser: true });
    if (!e || !e.ok) return Object.assign(r, { erreur: (e && e.motif) || 'estimation' });
    r.unite = Number(e.coutMax) || 0; r.credits = n * (Number(e.credits) || 0); r.total = Math.round(r.unite * n * 10000) / 10000;
  }
  return r;
}

/* UNE photo portée, ses vêtements à la couleur de leurs pièces : quelques masques (½ ¢ chacun), aucun crédit. Essayée une fois par jeu de
   pièces, réussie ou non : jamais refacturée en boucle. */
async function teindreUne(ctx, lotId, gid, id) {
  const { lot } = relire(ctx, lotId), D = decompoDe(lot, lot.groupes.find((x) => x.id === String(gid))), p = lot.photos.find((x) => x.id === id), ancien = p.studio.resultat, signe = signePieces(D);
  const en = require('./studio').interne.piecesEn(D.P).map((n) => String(n || '').replace(/ \(.*$/, '')), pieces = [];
  let r = { faites: 0, cout: 0 }, neuf = null;
  try {
    for (const x of D.pieces) { const im = await require('./produit-photos').interne.pieceNette(ctx, x.deja ? x.deja.url : srcResultat(ctx, x.nette)); if (im) pieces.push({ quoi: 'the ' + en[x.i], image: im }); }
    if (pieces.length) r = await require('../decors').teindreDesPieces(ctx, await chargeable(ctx, srcResultat(ctx, p)), pieces, { photo: p.id, photoNom: p.nom });
    if (r.faites) { const e = await ranger(ctx, lot, p, r.image, true); if (e && e.ok && e.photo && e.url) neuf = { id: e.photo.id, code: e.photo.code, apercu: e.photo.apercu || e.url }; }
  } catch (e) { neuf = null; }
  const { o, lot: l2 } = relire(ctx, lotId), q = l2 && l2.photos.find((x) => x.id === id);
  if (!q || !q.studio || !q.studio.resultat || q.studio.resultat.id !== ancien.id) { if (neuf) await retirerResultat(ctx, neuf); return { ratee: true }; }
  q.studio.teintePieces = signe; if (neuf) q.studio.resultat = neuf;
  l2.coutStudio = Math.round(((l2.coutStudio || 0) + r.cout) * 10000) / 10000; IP().ecrire(ctx, o);
  if (neuf && neuf.id !== ancien.id) await retirerResultat(ctx, ancien);
  return { ratee: !neuf || r.faites < D.pieces.length };
}

function relire(ctx, lotId) {
  const o = IP().lire(ctx), lot = IP().trouver(o, lotId);
  return { o, lot };
}

/* (2026-12-29, sa capture : denim bleu de face, gris de côté) LES AUTRES VUES À LA COULEUR DE LA FACE, au poste, sans frais, une fois par photo de
   face. La photo changée redevient à regarder : si le côté était vraiment d'une autre couleur, c'est à la personne de le voir. */
// une vue de côté est souvent classée « détail » (aucun rôle « côté ») : isolée du mannequin, c'est une vue. VUES_V : la version du calcul
const HORS_VUE = ['ecarter', 'etiquette'], VUES_V = 2;
const faceDe = (lot, p) => (!p || !p.groupe || !p.studio || p.studio.geste !== 'fantome' || !estFaite(p) || vueDe(p) === 'face' || HORS_VUE.indexOf(p.role) >= 0 ? null
  : lot.photos.find((q) => q.id !== p.id && q.groupe === p.groupe && (q.piece || 0) === (p.piece || 0) && HORS_VUE.indexOf(q.role) < 0 && q.studio && q.studio.geste === 'fantome' && estFaite(q) && vueDe(q) === 'face') || null);
const signeVue = (face) => face.studio.resultat.id + ':' + VUES_V;
async function accorderVue(ctx, lotId, id) {
  const { lot } = relire(ctx, lotId), p = lot && lot.photos.find((x) => x.id === id), face = lot && faceDe(lot, p);
  if (!face || !ctx.images.accorderVues || p.studio.vuesDe === signeVue(face)) return null;
  const ancien = p.studio.resultat, signe = signeVue(face); let neuf = null, laissee = '';
  try {
    const r = await ctx.images.accorderVues(await chargeable(ctx, srcResultat(ctx, p)), await chargeable(ctx, srcResultat(ctx, face)));
    if (!r || r.err) return null;
    if (!r.image && ['deja_pareilles', 'autre_tissu'].indexOf(r.motif) < 0) laissee = r.motif || 'echec';
    if (r.image) { const e = await ranger(ctx, lot, p, r.image); if (!e || !e.ok || !e.photo) return null; neuf = { id: e.photo.id, code: e.photo.code, apercu: e.photo.apercu || e.url || '' }; }
  } catch (e) { return null; }
  const { o, lot: l2 } = relire(ctx, lotId), q = l2 && l2.photos.find((x) => x.id === id);
  if (!q || !q.studio || !q.studio.resultat || q.studio.resultat.id !== ancien.id) { if (neuf) await retirerResultat(ctx, neuf); return null; }
  const s = q.studio; s.vuesDe = signe;
  if (neuf) { s.resultat = neuf; s.qc = s.qc || { verdict: 'att', controles: [] }; s.qc.controles = (s.qc.controles || []).filter((c) => c.cle !== 'vues').concat([{ cle: 'vues', r: 'att', v: {} }]);
    if (s.qc.verdict === 'ok') s.qc.verdict = 'att'; delete s.choix; if (l2.etape === 'studio_fini') l2.etape = 'studio'; }
  IP().ecrire(ctx, o); if (neuf && neuf.id !== ancien.id) await retirerResultat(ctx, ancien);
  return { photo: q, change: !!neuf, laissee };
}

module.exports = {
  'importphotos:studioPlan': (ctx, lotId) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (['confirme', 'studio', 'studio_fini'].indexOf(lot.etape) < 0) return non('lot_pas_confirme');
    // (2026-12-07) les photos choisies doivent d'abord être importées dans la Photothèque (importphotos:deposer)
    if (IP().aDeposer(lot).length) return non('depot_incomplet', { n: IP().aDeposer(lot).length });
    planDe(lot);
    if (lot.etape === 'confirme') lot.etape = 'studio';
    IP().ecrire(ctx, o);
    return { ok: true, lot, resume: resumeStudio(lot) };
  }),

  'importphotos:studioChoisir': (ctx, lotId, ch) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    planDe(lot);
    const c = ch || {};
    /* (2026-12-20, sa demande : « une option pour reprendre la génération à partir de l'original ») Le résultat est
       retiré de la Photothèque, la photo repart « à traiter » depuis son ORIGINAL (jamais touché) : on peut alors
       changer le traitement, l'angle ou le palier avant de relancer. */
    if (c.reprendre) {
      const p = lot.photos.find((x) => x.id === String(c.reprendre));
      if (!p || !p.studio) return non('photo_introuvable');
      if (p.studio.etat === 'cours') return non('studio_en_cours');
      // ce qui n'allait pas part avec la reprise ; si le contrôle n'avait rien vu, c'est la personne qui a jugé
      p.studio.correction = correctionDe(p.studio.qc, !!p.studio.resultat && redresse(lot, p)) || (p.studio.resultat ? 'the result did not match the source photo; stay strictly faithful to its shape, proportions, length and hem' : '');
      if (p.studio.resultat) await retirerResultat(ctx, p.studio.resultat);
      ['resultat', 'choix', 'qc', 'motif', 'detail', 'prixAnnonce', 'tnbId', 'finition', 'consigne', 'mqCouleur', 'renduPerdu', 'vuesDe'].forEach((k) => { delete p.studio[k]; });
      p.studio.essais = 0;
      if (p.studio.geste === 'aucun') p.studio.geste = p.studio.propose && p.studio.propose !== 'aucun' ? p.studio.propose : 'fantome';
      p.studio.etat = 'a_faire';
      if (lot.etape === 'studio_fini') lot.etape = 'studio';
      IP().ecrire(ctx, o);
      return { ok: true, lot, resume: resumeStudio(lot) };
    }
    const poser = (p) => {
      const s = p.studio;
      if (s.etat === 'fait' || s.etat === 'cours') return;   // un résultat existe : on décide au contrôle de qualité
      if (c.geste != null) { s.geste = IP().un(c.geste, GESTES, s.geste); s.etat = s.geste === 'aucun' ? 'sans' : 'a_faire'; delete s.choix; }
      if (c.palier != null) s.palier = IP().un(c.palier, PALIERS, s.palier);
      if (c.vue != null) { s.vue = IP().un(c.vue, VUES, s.vue); s.vueSure = true; }
      // une photo de DOS se porte de dos : le relais y veille, quelle que soit la pose (tnb_champs_mannequin)
      if (s.geste === 'humain') {
        // une photo ajoutée au même vêtement prend sa personne et son décor
        const fr = s.mannequin ? null : ((l) => l.find((q) => !q.studio.mannequin.decorLibre) || l[0])(lot.photos.filter((q) => q !== p && p.groupe && q.groupe === p.groupe && q.studio.geste === 'humain' && q.studio.mannequin));
        s.mannequin = mannequinDe(Object.assign({}, fr ? Object.assign({}, mannequinDe(fr.studio.mannequin), { pose: MQ_DEF.pose, decorLibre: false }) : (s.mannequin ? mannequinDe(s.mannequin) : {}), c.mannequin || {}));
      }
    };
    // la personne et le décor valent pour TOUT le vêtement ; la pose et l'expression restent propres à chaque photo
    const communs = {}; Object.keys(c.mannequin || {}).forEach((k) => { if (k !== 'pose' && k !== 'expression' && k !== 'cadrage' && k !== 'decorLibre') communs[k] = c.mannequin[k]; });
    if (c.photo) { const p = lot.photos.find((x) => x.id === String(c.photo)); if (!p) return non('photo_introuvable'); poser(p);
      // un décor propre à cette photo ne touche pas les autres ; celui du vêtement ne touche pas les photos qui ont le leur
      if (p.studio.mannequin && p.studio.mannequin.decorLibre) delete communs.decor;
      if (c.mannequin && c.mannequin.decorLibre === false) { const fr = lot.photos.find((q) => q !== p && p.groupe && q.groupe === p.groupe && q.studio.geste === 'humain' && q.studio.mannequin && !q.studio.mannequin.decorLibre); if (fr && p.studio.mannequin) p.studio.mannequin.decor = mannequinDe(fr.studio.mannequin).decor; }
      if (Object.keys(communs).length && p.groupe) lot.photos.forEach((q) => { if (q !== p && q.groupe === p.groupe && q.studio.geste === 'humain' && q.studio.etat === 'a_faire') { const m0 = mannequinDe(q.studio.mannequin); q.studio.mannequin = mannequinDe(Object.assign({}, m0, communs, m0.decorLibre ? { decor: m0.decor } : {})); } }); }
    else if (c.groupe) lot.photos.filter((p) => p.groupe === String(c.groupe) && p.role !== 'ecarter').forEach(poser);
    else if (c.tous === 'propose') lot.photos.forEach((p) => { if (p.studio.etat === 'fait' || p.studio.etat === 'cours') return; p.studio.geste = p.studio.propose; p.studio.etat = p.studio.geste === 'aucun' ? 'sans' : 'a_faire'; });
    // (2026-12-20) la même PERSONNE pour toutes les photos qui attendent ; chaque vêtement garde son décor et ses poses
    else if (c.mannequinTous) lot.photos.forEach((p) => { if (p.studio.geste === 'humain' && p.studio.etat === 'a_faire') { const m0 = mannequinDe(p.studio.mannequin), t = mannequinDe(c.mannequinTous); p.studio.mannequin = mannequinDe(Object.assign({}, t, { pose: m0.pose, decor: m0.decor, expression: m0.expression, cadrage: m0.cadrage, decorLibre: m0.decorLibre })); } });
    else if (c.tous === 'aucun') lot.photos.forEach((p) => { if (p.studio.etat !== 'fait' && p.studio.etat !== 'cours') { p.studio.geste = 'aucun'; p.studio.etat = 'sans'; } });
    if (c.decomposer != null) lot.studio.sansDecompo = !c.decomposer;
    if (c.fondBijou != null) lot.studio.fondBijou = FB.valide(c.fondBijou);
    if (c.fond != null) lot.studio.fond = FONDS[c.fond] ? c.fond : lot.studio.fond;
    IP().ecrire(ctx, o);
    return { ok: true, lot, resume: resumeStudio(lot) };
  }),

  'importphotos:studioEstimer': (ctx, lotId) => IP().garde(ctx, async () => {
    { const l0 = relire(ctx, lotId).lot; if (l0) { planDe(l0); if (aDetecter(l0).length) await detecterVues(ctx, lotId); } }
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    planDe(lot);
    const ST = require('./studio');
    const aFaire = lot.photos.filter((p) => p.role !== 'ecarter' && p.studio.etat === 'a_faire');
    const groupes = {};
    aFaire.forEach((p) => { const k = p.studio.geste === 'fantome' ? 'fantome:' + p.studio.palier + (libreDe(lot, p) ? ':libre' : '') : p.studio.geste; (groupes[k] = groupes[k] || []).push(p); });
    const lignes = [];
    let total = 0, max = 0, budget = null;
    for (const k of Object.keys(groupes)) {
      const [geste, palier, libre] = k.split(':');
      const r = await ST['studio:estimer'](ctx, { geste, palier: palier || 'standard', nb: 1, defroisser: !!libre });
      if (!r || !r.ok) return Object.assign({ ok: false, motif: (r && r.motif) || 'estimation' }, r && r.detail ? { detail: r.detail } : {});
      const unite = Number(r.coutMax) || 0;
      groupes[k].forEach((p) => { p.studio.prixUnite = unite; p.studio.prixAnnonce = geste === 'fantome' || geste === 'bijou' ? unite : undefined; });
      const n = groupes[k].length;
      total += unite * n;
      max += unite * n;
      if (r.budget) budget = r.budget;
      lignes.push({ geste, palier: palier || '', n, unite, prixPaliers: r.prixPaliers || null, credits: Number(r.credits) || 0 });
      // (2026-12-20, sa demande : « les coûts en crédits dans la progression générale ») le prix d'un crédit The New Black
      if (Number(r.prixCredit) > 0) lot.studio.prixCredit = Number(r.prixCredit);
    }
    // le contrôle de qualité regarde chaque résultat (Claude, 2 images) : ~ 1 ¢ la photo
    const ia = Math.round(aFaire.length * 0.012 * 1000) / 1000;
    lot.studio.estime = { total: Math.round(total * 10000) / 10000, max: Math.round(max * 10000) / 10000, ia, n: aFaire.length, ts: ctx.maintenant() };
    IP().ecrire(ctx, o);
    const decompo = await planDecompo(ctx, lot);
    const credits = lignes.reduce((t, l) => t + (l.credits || 0) * l.n, 0);
    return { ok: true, lignes, total: lot.studio.estime.total, max: lot.studio.estime.max, ia, n: aFaire.length, budget, lot, decompo,
      credits, prixCredit: lot.studio.prixCredit || 0 };
  }),

  /* (2026-12-20) L'AVANCEMENT de la photo en cours : la génération discrète de la file (le même calcul que le panneau
     des tâches : l'étape chez The New Black pèse sa durée estimée, les autres 4 s ; jamais 100 % avant la fin). Aucune
     génération suivie (fond uni, mannequin virtuel…) ou génération finie : « controle » (le regard de qualité). */
  'importphotos:avancement': (ctx, lotId, photoId) => IP().garde(ctx, async () => {
    const GN = require('../generations');
    const mq = (ctx.etat.avanceMq || {})[String(photoId || '')];
    if (mq) {
      const s = Math.max(0, ctx.maintenant() - mq.t0), d = ctx.etat.dureeMq || 45000;
      // une attente plus longue que d'habitude ralentit la barre, elle ne la fige pas
      const pct = mq.phase === 'preparation' ? 3 : mq.phase === 'generation' ? 5 + Math.round(75 * (1 - Math.exp(-1.7 * s / d))) : mq.phase === 'couleur' ? Math.min(92, 82 + Math.round(s / 1500)) : 95;
      return { ok: true, pct, phase: mq.phase, essai: 1 };
    }
    const l = GN.charger(ctx).filter((g) => g && g.discret && g.photo === String(photoId || ''));
    const g = l[l.length - 1];
    if (!g) return { ok: true, pct: null, phase: 'attente' };
    if (g.etat !== 'cours') return { ok: true, pct: 100, phase: 'controle', essai: l.length };
    const t = ctx.maintenant();
    let tot = 0, fait = 0;
    (g.etapes || []).forEach((e) => {
      const w = /New Black/.test(String(e.lib || '')) ? (Number(g.dureeEstimee) || 45) : 4;
      tot += w;
      if (e.etat === 'fait') fait += w;
      else if (e.etat === 'cours') fait += Math.min(0.95, Math.max(0, (t - (e.t0 || t)) / 1000) / w) * w;
    });
    return { ok: true, pct: tot ? Math.min(99, Math.round(fait / tot * 100)) : 0, phase: 'generation', essai: l.length };
  }),

  'importphotos:studioUn': (ctx, lotId, photoId, palier) => IP().garde(ctx, async () => {
    if (!(await ctx.droit('photos:edit'))) return non('droit_photos');
    let { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    planDe(lot);
    let p = lot.photos.find((x) => x.id === String(photoId || ''));
    if (!p) return non('photo_introuvable');
    if (p.studio.geste === 'aucun') return non('rien_a_faire');
    const palierVoulu = palier ? IP().un(palier, PALIERS, p.studio.palier) : null;
    const ancien = p.studio.resultat || null;
    if (ancien || p.studio.correction) p.studio.tour = (p.studio.tour || 0) + 1;   // refaite : une autre pose
    p.studio.etat = 'cours'; IP().ecrire(ctx, o);
    /* (2026-12-27, sa règle : « je veux être sûr que ça soit seulement 1 crédit par photo ») UNE demande = UNE génération.
       Un résultat refusé au contrôle n'est JAMAIS relancé tout seul (c'était un 2ᵉ crédit, ou 3 de plus en Pro) : il attend
       sa décision — accepter, refaire (confirmé) ou garder l'original. */
    const AV = ctx.etat.avanceMq = ctx.etat.avanceMq || {};
    if (p.studio.geste === 'humain') AV[p.id] = { phase: 'preparation', t0: ctx.maintenant() };
    let r; try { r = await traiterPhoto(ctx, lot, p, palierVoulu); } finally { delete AV[String(photoId)]; }
    ({ o, lot } = relire(ctx, lotId));
    if (!lot) return non('lot_introuvable');
    p = lot.photos.find((x) => x.id === String(photoId || ''));
    if (!p) return non('photo_introuvable');
    // l'angle lu par le contrôle sur l'original, gardé (sauf un angle choisi à la main)
    if (r.ok && r.vueOrigine && !p.studio.vueSure) { p.studio.vue = r.vueOrigine; if (p.analyse) p.analyse.vue = r.vueOrigine; }
    if (!r.ok) {
      p.studio.etat = ancien ? 'fait' : 'echec'; p.studio.motif = r.motif || 'echec'; p.studio.detail = IP().txt(r.detail, 200);
      IP().ecrire(ctx, o);
      return Object.assign({}, r, { photo: p });
    }
    if (ancien && ancien.id !== r.resultat.id) await retirerResultat(ctx, ancien);
    p.studio.etat = 'fait'; delete p.studio.motif; delete p.studio.detail; delete p.studio.choix;
    p.studio.resultat = r.resultat; p.studio.qc = r.qc; p.studio.palierFait = r.palier;
    if (p.studio.geste === 'humain') { p.studio.sigMq = r.sigMq;
      const gd = (lot.groupes || []).find((x) => x.id === p.groupe); if (gd && gd.personne == null) gd.personne = personneDe(lot, p); if (gd && r.decor) { gd.decors = gd.decors || {}; const ch = mannequinDe(p.studio.mannequin).decor; if (!gd.decors[ch]) gd.decors[ch] = r.decor; } }
    if (r.tnbId) p.studio.tnbId = r.tnbId; else delete p.studio.tnbId;
    delete p.studio.renduPerdu; delete p.studio.vuesDe;
    p.studio.finition = FINITION; if (p.studio.geste === 'humain') p.studio.mqCouleur = MQ_COULEUR; else p.studio.consigne = CONSIGNE;
    p.studio.essais = (p.studio.essais || 0) + 1; delete p.studio.repris; delete p.studio.premierQc; delete p.studio.repriseRatee;
    if (r.qc.verdict === 'ok') p.studio.choix = 'resultat';   // réussie : acceptée d'office (elle peut revenir dessus)
    lot.coutStudio = Math.round(((lot.coutStudio || 0) + r.cout) * 10000) / 10000;
    lot.cout = Math.round(((lot.cout || 0) + r.coutIA) * 10000) / 10000;
    if (lot.etape === 'confirme') lot.etape = 'studio';
    IP().ecrire(ctx, o);
    const av = await accorderVue(ctx, lotId, p.id);
    return { ok: true, photo: av ? av.photo : p, cout: r.cout };
  }),

  /* (2026-12-27, sa demande : « je ne veux pas repayer de crédit… corrige toutes les photos déjà traitées ») LA FINITION SEULE :
     le rendu déjà payé est relu chez The New Black, détouré et fini de nouveau. AUCUNE génération ; sa décision et le
     contrôle restent ; en cas d'échec, le résultat d'avant reste en place. */
  /* Les vêtements de travers du lot, et ce que coûte leur reprise. Un rendu de l'ancienne consigne, jamais mesuré, l'est ici, sans frais ; les
     vues de côté ne se mesurent pas : seul le regard du contrôle les y met. Rien n'est lancé. */
  'importphotos:droitesPlan': (ctx, lotId) => IP().garde(ctx, async () => {
    if (!(await ctx.droit('photos:edit'))) return non('droit_photos');
    let { o, lot } = relire(ctx, lotId); if (!lot) return non('lot_introuvable');
    if (['studio', 'studio_fini'].indexOf(lot.etape) < 0) return non('studio_ferme');
    const C = lot.photos.filter((p) => p.role !== 'ecarter' && p.studio && p.studio.etat === 'fait' && p.studio.resultat && p.studio.choix !== 'original' && redresse(lot, p)), mesures = {};
    for (const p of C) if (!aRefaireDroite(p.studio) && p.studio.consigne !== CONSIGNE && ['face', 'dos'].indexOf(vueDe(p)) >= 0 && ctx.images.accorder) try {
      const a = await ctx.images.accorder(await chargeable(ctx, srcResultat(ctx, p)), { droit: true }); if (a && a.symetrie != null) mesures[p.id] = a.symetrie;
    } catch (e) { /* illisible : non proposée */ }
    ({ o, lot } = relire(ctx, lotId)); if (!lot) return non('lot_introuvable');
    const L = lot.photos.filter((p) => C.some((q) => q.id === p.id) && p.studio && p.studio.etat === 'fait' && (aRefaireDroite(p.studio) || mesures[p.id] < TORDU)), prix = {}; let total = 0, credits = 0;
    for (const p of L) {
      const s = p.studio, pal = s.palierFait || s.palier || 'standard';
      if (!prix[pal]) { const r = await require('./studio')['studio:estimer'](ctx, { geste: 'fantome', palier: pal, nb: 1, defroisser: true }); if (!r || !r.ok) return Object.assign({ ok: false, motif: (r && r.motif) || 'estimation' }, r && r.detail ? { detail: r.detail } : {}); prix[pal] = r; }
      if (mesures[p.id] < TORDU) noterTordue(s, lot);
      s.palier = pal; s.prixUnite = s.prixAnnonce = Number(prix[pal].coutMax) || 0; total += s.prixUnite; credits += Number(prix[pal].credits) || 0;
    }
    IP().ecrire(ctx, o);
    return { ok: true, ids: L.map((p) => p.id), total: Math.round(total * 10000) / 10000, credits, lot };
  }),

  'importphotos:refaireFinition': (ctx, lotId, photoId) => IP().garde(ctx, async () => {
    if (!(await ctx.droit('photos:edit'))) return non('droit_photos');
    let { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (['studio', 'studio_fini'].indexOf(lot.etape) < 0) return non('studio_ferme');
    let p = lot.photos.find((x) => x.id === String(photoId || ''));
    if (!p) return non('photo_introuvable');
    const suite = async (r) => { const a = await accorderVue(ctx, lotId, String(photoId)); return a ? Object.assign(r, { photo: a.photo, accordee: a.change, laissee: a.laissee }) : r; };
    // déjà corrigée : il ne reste que sa couleur à mettre d'accord avec la photo de face
    if (p.studio && p.studio.geste === 'fantome' && p.studio.finition === FINITION && faceDe(lot, p)) { const a = await accorderVue(ctx, lotId, p.id); return a ? { ok: true, photo: a.photo, cout: 0, accordee: a.change, laissee: a.laissee } : non('photo_illisible'); }
    const ancien = p.studio && p.studio.resultat;
    const hum = p.studio.geste === 'humain';
    if (!ancien || (!hum && p.studio.geste !== 'fantome') || p.studio.etat !== 'fait') return non('rien_a_faire');
    /* le rendu payé n'existe plus (The New Black l'efface après 48 h) : la découpe et la couleur restent, mais la LUMINOSITÉ se
       remet au niveau des autres sur l'image rangée ; noté, le bouton ne propose plus cette photo */
    const perdu = async (r) => {
      if (hum) { const x = relire(ctx, lotId), q = x.lot && x.lot.photos.find((y) => y.id === p.id); if (!q || !q.studio) return r;
        q.studio.renduPerdu = true; q.studio.mqCouleur = MQ_COULEUR; IP().ecrire(ctx, x.o); return Object.assign({}, r, { photo: q }); }
      let neuf = null, clair = false, tordue = false;
      try {
        const it = PH.lireAvecMemoire(ctx).items.find((y) => y.id === ancien.id);
        const base = await chargeable(ctx, (it && it.src) || ancien.apercu || ''), f = await ctx.images.eclaircir(base);
        if (f && f.nul) clair = true;
        const u = f && !f.err && ctx.images.accorder ? await ctx.images.accorder(f.image || base, await accordVu(ctx, lot, p)).catch(() => null) : null;
        if (u && u.image) f.image = u.image; tordue = !!u && accordDe(lot, p).droit && u.symetrie != null && u.symetrie < TORDU;
        if (f && f.image) { const en = await ranger(ctx, lot, p, f.image); if (en && en.ok && en.photo) { neuf = { id: en.photo.id, code: en.photo.code, apercu: en.photo.apercu || en.url || '' }; clair = true; } }
      } catch (e) { neuf = null; }
      if (!clair) return r;   // rien n'a pu être relu : la photo reste proposée
      const x = relire(ctx, lotId), q = x.lot && x.lot.photos.find((y) => y.id === p.id);
      if (!q || !q.studio || !q.studio.resultat || q.studio.resultat.id !== ancien.id) { if (neuf) await retirerResultat(ctx, neuf); return non('lot_modifie'); }
      q.studio.renduPerdu = true; q.studio.finition = FINITION; if (neuf) { q.studio.resultat = neuf; delete q.studio.vuesDe; } if (tordue) noterTordue(q.studio, x.lot);
      IP().ecrire(ctx, x.o); if (neuf && neuf.id !== ancien.id) await retirerResultat(ctx, ancien);
      return suite(Object.assign({}, r, { photo: q, eclaircie: !!neuf, aRedresser: tordue })); };
    let id = p.studio.tnbId || '';
    if (!id) { const d = await require('./studio').interne.dernierRendu(ctx, p.id, false, hum); if (!d.ok) return d.motif === 'rendu_introuvable' ? perdu(d) : d; id = d.id; }
    const r = await traiterPhoto(ctx, lot, p, p.studio.palierFait || null, id);
    if (!r.ok) return r.motif === 'rendu_expire' ? perdu(r) : r;
    ({ o, lot } = relire(ctx, lotId));
    p = lot && lot.photos.find((x) => x.id === String(photoId || ''));
    // entre-temps, la photo a été reprise ou refaite ailleurs : ce résultat-ci n'a plus sa place
    if (!p || !p.studio.resultat || p.studio.resultat.id !== ancien.id) { await retirerResultat(ctx, r.resultat); return non('lot_modifie'); }
    p.studio.resultat = r.resultat; p.studio.tnbId = r.tnbId; p.studio.finition = FINITION; delete p.studio.vuesDe; if (hum) p.studio.mqCouleur = MQ_COULEUR;
    // un bras plié ne se déplie pas sans nouvelle génération : dit, jamais lancé d'office
    const aRedresser = r.symetrie != null && r.symetrie < TORDU; if (aRedresser) noterTordue(p.studio, lot);
    lot.coutStudio = Math.round(((lot.coutStudio || 0) + r.cout) * 10000) / 10000;
    IP().ecrire(ctx, o);
    if (ancien.id !== r.resultat.id) await retirerResultat(ctx, ancien);
    return suite({ ok: true, photo: p, cout: r.cout, aRedresser });
  }),

  'importphotos:decompoPlan': (ctx, lotId, prix) => IP().garde(ctx, async () => {
    const { lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    return { ok: true, decompo: await planDecompo(ctx, lot, !!prix) };
  }),
  /* UNE pièce isolée : une demande = une génération, au prix annoncé (prix absent = refus). */
  'importphotos:decomposerPiece': (ctx, lotId, gid, i, prix) => IP().garde(ctx, async () => {
    if (!(await ctx.droit('photos:edit'))) return non('droit_photos');
    const { lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (lot.etape !== 'studio') return non('studio_ferme');
    const D = decompoDe(lot, lot.groupes.find((x) => x.id === String(gid))), x = D && D.pieces[parseInt(i, 10)];
    if (!x || !x.source) return non('ensemble_piece_photo');
    if (!(Number(prix) > 0)) return non('prix_change');
    const avant = ctx.etat.lotCourant || null; let r;
    ctx.etat.lotCourant = { id: lot.lotPhototheque, nom: lot.nom, source: 'Import photos', ts: lot.cree };
    try { r = await require('./produit-photos')['produit:ensPiece'](ctx, { image: await originalPlein(ctx, x.source), pieces: D.P, i: x.i, deLEnsemble: !x.seule, prixAnnonce: Number(prix), cle: lot.id + ':' + gid, nom: D.g.nom || 'ensemble' }); }
    finally { ctx.etat.lotCourant = avant; }
    if (!r || !r.ok) return r || non('echec');
    if (!r.rangee) return non('depot', { detail: r.detail || '' });
    const { o: o2, lot: l2 } = relire(ctx, lotId), g2 = l2 && l2.groupes.find((y) => y.id === String(gid));
    if (!g2) return non('lot_modifie');
    const d = g2.decompo = g2.decompo || {}, vieux = (d.pieces || [])[x.i];
    d.pieces = Array.isArray(d.pieces) ? d.pieces : []; while (d.pieces.length < x.i) d.pieces.push(null);
    d.pieces[x.i] = { url: r.url, id: r.id || '', nom: x.nom };
    l2.coutStudio = Math.round(((l2.coutStudio || 0) + Number(prix)) * 10000) / 10000;
    IP().ecrire(ctx, o2);
    if (vieux && vieux.id && vieux.id !== r.id) await retirerResultat(ctx, vieux);
    return { ok: true, lot: l2, cout: Number(prix) };
  }),
  /* LE MONTAGE : au poste, sans frais ; refait quand la photo portée ou une pièce change. */
  'importphotos:decomposerMontage': (ctx, lotId, gid) => IP().garde(ctx, async () => {
    if (!(await ctx.droit('photos:edit'))) return non('droit_photos');
    let { lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (lot.etape !== 'studio') return non('studio_ferme');
    let D = decompoDe(lot, lot.groupes.find((x) => x.id === String(gid)));
    if (!D || !D.portee) return non('ensemble_sans_portee');
    if (D.pieces.some((x) => !x.deja && !(x.nette && estFaite(x.nette)))) return non('ensemble_a_isoler');
    if (aJour(D)) return { ok: true, lot };
    let teinteRatee = 0;
    for (const id of aTeindre(D).map((p) => p.id)) {
      const t = await teindreUne(ctx, lotId, gid, id); if (t.ratee) teinteRatee++;
      lot = relire(ctx, lotId).lot; D = lot && decompoDe(lot, lot.groupes.find((x) => x.id === String(gid))); if (!D || !D.portee) return non('lot_modifie');
    }
    const PP = require('./produit-photos'), url = srcResultat(ctx, D.portee), faces = D.pieces.map((x) => (x.deja ? x.deja.url : srcResultat(ctx, x.nette)));
    const m = await PP['produit:ensMontage'](ctx, { portee: url, pieces: D.pieces.map((x, k) => ({ face: faces[k], type: x.type })) });
    if (!m.ok) return m;
    const avant = ctx.etat.lotCourant || null; let r;
    ctx.etat.lotCourant = { id: lot.lotPhototheque, nom: lot.nom, source: 'Import photos', ts: lot.cree };
    try { r = await PP['produit:ensPoser'](ctx, { image: m.image, planche: m.planche, nom: D.g.nom || 'ensemble' }); } finally { ctx.etat.lotCourant = avant; }
    if (!r.ok) return r;
    const { o: o2, lot: l2 } = relire(ctx, lotId), g2 = l2 && l2.groupes.find((y) => y.id === String(gid));
    if (!g2) return non('lot_modifie');
    const d = g2.decompo = g2.decompo || {}, vieux = [d.montage, d.cabine];
    Object.assign(d, { compo: COMPO, montage: { url: r.url, id: r.id || '' }, cabine: { url: r.cabine, id: r.cabineId || '' }, portee: D.portee.studio.resultat.id, porteeUrl: url, faces, signe: signePieces(D) });
    IP().ecrire(ctx, o2);
    for (const v of vieux) if (v && v.id && v.id !== r.id && v.id !== r.cabineId) await retirerResultat(ctx, v);
    return teinteRatee ? { ok: true, lot: l2, teinteRatee } : { ok: true, lot: l2 };
  }),

  /* (2026-12-27, sa demande : « un bouton pour accepter tout en un clic ») les photos ENCORE à décider qui ont un résultat ;
     une décision déjà prise (original gardé) reste, une photo sans résultat attend la sienne. */
  'importphotos:qualiteToutAccepter': (ctx, lotId) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    if (lot.etape !== 'studio') return non('studio_ferme');
    const att = lot.photos.filter((p) => p.role !== 'ecarter' && p.studio && !p.studio.choix && (p.studio.etat === 'fait' || p.studio.etat === 'echec'));
    const L = att.filter((p) => p.studio.etat === 'fait' && p.studio.resultat);
    if (!L.length) return non('rien_a_accepter');
    L.forEach((p) => { p.studio.choix = 'resultat'; });
    IP().ecrire(ctx, o);
    return { ok: true, lot, n: L.length, refusees: L.filter((p) => p.studio.qc && p.studio.qc.verdict === 'non').length, reste: att.length - L.length };
  }),

  'importphotos:qualiteDecider': (ctx, lotId, photoId, decision) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    const p = lot.photos.find((x) => x.id === String(photoId || ''));
    if (!p || !p.studio) return non('photo_introuvable');
    const d = String(decision || '');
    if (d === 'accepter') { if (!p.studio.resultat) return non('rien_a_accepter'); p.studio.choix = 'resultat'; }
    else if (d === 'original') {
      p.studio.choix = 'original';
      if (p.studio.resultat) { await retirerResultat(ctx, p.studio.resultat); delete p.studio.resultat; p.studio.etat = 'fait'; }
    } else if (d === 'annuler') delete p.studio.choix;
    else return non('decision_inconnue');
    IP().ecrire(ctx, o);
    return { ok: true, photo: p, resume: resumeStudio(lot) };
  }),

  'importphotos:studioTerminer': (ctx, lotId) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    planDe(lot);
    const reste = lot.photos.filter((p) => p.role !== 'ecarter' && (p.studio.etat === 'a_faire' || p.studio.etat === 'cours'));
    if (reste.length) return non('studio_en_attente', { n: reste.length });
    const sans = lot.photos.filter((p) => p.role !== 'ecarter' && (p.studio.etat === 'fait' || p.studio.etat === 'echec') && !p.studio.choix);
    if (sans.length) return non('qualite_a_decider', { n: sans.length });
    lot.etape = 'studio_fini'; lot.studioFiniLe = ctx.maintenant();
    IP().ecrire(ctx, o);
    return { ok: true, lot };
  }),

  'importphotos:studioRouvrir': (ctx, lotId) => IP().garde(ctx, async () => {
    const { o, lot } = relire(ctx, lotId);
    if (!lot) return non('lot_introuvable');
    // (lot 3) depuis les fiches aussi : les fiches restent, leurs photos suivent les nouveaux choix
    if (['studio_fini', 'fiches'].indexOf(lot.etape) < 0) return non('lot_pas_fini');
    lot.etape = 'studio';
    IP().ecrire(ctx, o);
    return { ok: true, lot };
  }),
};
Object.defineProperty(module.exports, 'interne', { value: { regardIA, TORDU, decompoDe, planDecompo, vuesDe, personneDe, modeleDe, sigMq, regardHumain, tenueDe, tirageDe, traiterPhoto, proposer, juger, correctionDe, aRefaireDroite, accordDe, accordVu, optionsMannequin, proportions, boiteNette, QUALITE_PIXELS, mannequinDe, vetementDe, libreDe, detecterVues, aDetecter }, enumerable: false });
