'use strict';
/* ══ LE DÉCOR ET LA COULEUR DU MANNEQUIN VIRTUEL (2026-12-28, sa capture : « la couleur n'est pas conservée… on veut de la couleur, des
   décors vraiment beaux du style studio… pas toujours le même par vêtement, mais pour le même vêtement le même décor ») ══
   LE DÉCOR : une clé d'ici, sa description au relais (tnb-proxy.php TNB_DECORS_PRO). Tiré par ARTICLE, jamais de la couleur du
   vêtement (il s'y fondrait). LA COULEUR : le vêtement seul est isolé sur l'original et sur le rendu (evf-sam), puis ramené à sa
   couleur d'origine, clarté comprise ; ni la peau ni le décor ne bougent. */
const DECORS = { set_terracotta: 'orange brun rouge', set_sauge: 'vert', set_bleu: 'bleu', set_rose: 'rose rouge', set_ocre: 'jaune orange brun beige',
  set_lavande: 'violet', set_emeraude: 'vert noir', set_peche: 'orange rose beige', set_canard: 'bleu vert noir', set_prune: 'rouge violet noir',
  /* (2026-12-28, sa demande : « des décors pour chaque saison que nous allons choisir manuellement… vraiment beaux et originaux ») */
  hiver_route: '', hiver_montagnes: '', hiver_village: 'jaune', hiver_lac: 'bleu', hiver_foret: '', hiver_chalet: 'brun',
  printemps_cerisiers: 'rose', printemps_tulipes: 'rouge', printemps_verger: '', printemps_jardin: 'violet', printemps_cascade: 'vert', printemps_pont: '',
  ete_plage: 'orange', ete_lavande: 'violet', ete_falaise: 'bleu', ete_tournesols: 'jaune', ete_quai: '', ete_dunes: 'beige brun',
  automne_foret: 'rouge', automne_sentier: 'jaune', automne_lac: '', automne_vignoble: 'violet', automne_pont: 'rouge', automne_champ: 'beige',
  ville_pave: 'beige', ville_paris: '', ville_fleuriste: 'vert', ville_galerie: 'jaune', ville_vieuxquebec: 'gris', ville_escalier: 'orange' };
const SAISONS = ['hiver', 'printemps', 'ete', 'automne', 'ville'];
// les fonds simples, dits en mots
const AUTRES = { studio_gris: 'a plain seamless light-grey photo studio background, soft even lighting, no props',
  studio_blanc: 'a plain seamless pure white photo studio background, soft even lighting, no props',
  studio_beige: 'a plain seamless warm beige photo studio background, soft even lighting, no props',
  rue: 'an elegant city street, softly blurred background, natural daylight', cafe: 'a cosy upscale cafe, softly blurred background, warm light',
  interieur: 'a bright chic apartment interior, softly blurred background, natural window light',
  nature: 'a green park with trees, softly blurred background, natural daylight', plage: 'a sunny beach, softly blurred background',
  hiver: 'a snowy winter street in Quebec, softly blurred background, soft daylight' };
const FAMILLES = [['rouge', /rouge|bordeaux|bourgogne|cerise|rubis|\bvin\b|brique/], ['rose', /rose|fuchsia|magenta|framboise|corail/], ['orange', /orange|rouille|terracotta|saumon|p[êe]che|abricot|cuivre|caramel|cognac/],
  ['jaune', /jaune|moutarde|\bor\b|dor[ée]|ocre|safran/], ['vert', /vert|kaki|olive|sauge|menthe|[ée]meraude|for[êe]t/], ['bleu', /bleu|marine|denim|turquoise|cyan|sarcelle|canard|ciel|p[ée]trole/],
  ['violet', /violet|mauve|lilas|lavande|prune|aubergine/], ['brun', /brun|marron|chocolat|camel|taupe|tabac|noisette|caf[ée]|chameau|fauve|caramel|cognac/], ['beige', /beige|cr[èe]me|[ée]cru|sable|ivoire|avoine/], ['noir', /noir|charbon|anthracite|marine/]];
const famillesDe = (couleur) => FAMILLES.filter(([, r]) => r.test(String(couleur || '').toLowerCase())).map(([f]) => f);
const graine = (t) => { let h = 7; String(t || '').split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) % 99991; }); return h; };
// choix : « pro » (studio coloré), « hiver_auto »… (la saison choisie, le décor tiré par article), ou un décor précis
function decorPour(cle, couleur, choix) {
  if (DECORS[choix] != null) return choix;
  const sa = SAISONS.find((x) => choix === x + '_auto'), debut = sa ? sa + '_' : 'set_';
  const f = famillesDe(couleur), tous = Object.keys(DECORS).filter((k) => k.indexOf(debut) === 0), l = tous.filter((k) => !DECORS[k].split(' ').some((x) => f.indexOf(x) >= 0)), c = l.length ? l : tous;
  return c[graine(cle) % c.length];
}
/* LA PERSONNE ET LE DÉCOR D'UN ARTICLE (sa règle : « la seule chose qui change, c'est la position du mannequin ») : la dernière photo faite
   dans ce décor sert d'image de RÉFÉRENCE aux suivantes. */
const deLArticle = (ctx, id) => { if (!id) return []; try { return require('./photos-donnees').lire(ctx.magasin).items.filter((i) => i && (i.linkedId === id || i.produitPrevu === id) && DECORS[i.decor] != null && i.src); } catch (e) { return []; } };
const referenceProduit = (ctx, id, decor) => { const l = deLArticle(ctx, String(id || '')).filter((i) => i.decor === decor).sort((a, b) => (b.role === 'dos') - (a.role === 'dos')); return l.length ? String(l[l.length - 1].src) : ''; };
const dernierDecor = (ctx, id) => { const l = deLArticle(ctx, String(id || '')); return l.length ? l[l.length - 1].decor : ''; };
/* Le décor d'une FICHE : celui de ses photos déjà faites (l'importation l'a noté), sinon le sien, toujours le même. */
function decorProduit(ctx, x, choix) {
  const id = String((x && x.produit) || ''), D = require('./donnees');
  const debut = choix && /_auto$/.test(choix) ? choix.slice(0, -4) : 'set_', v = deLArticle(ctx, id).filter((i) => i.decor.indexOf(debut) === 0).pop();
  if (DECORS[choix] == null && v) return v.decor;
  let p = null; try { p = id ? D.produit(ctx.magasin, id) : null; } catch (e) {}
  const cle = (p && p.sku) || (x && x.sku) || id || (x && x.nom) || '';
  return cle ? decorPour(cle, p && Array.isArray(p.colors) ? p.colors[0] : '', choix) : (DECORS[choix] != null ? choix : '');
}

/* Le prix d'une génération comprend UNE pièce : la personne du rendu (une fois), puis la pièce sur l'original et sur le rendu. */
const COUT_MASQUE = 0.005, COUT_COULEUR = 0.015, COUT_PIECE = 0.01;
const masqueDe = async (ctx, image, quoi, meta) => { const j = await require('./fal').falAppel(ctx, 'fal-ai/evf-sam', { prompt: quoi, image_url: await ctx.images.versJpeg(image), mask_only: true, fill_holes: true }, 'couleur_mannequin', true, meta, COUT_MASQUE);
  return (j && j.image) || ''; };
// (2026-12-29, sa capture : le visage repeint de la couleur du vêtement) personne : ce qui ne doit JAMAIS changer de couleur
const PERSONNE = 'the face, neck, hair, hands and bare skin of the person, without clothes';
async function isolerTout(ctx, image, quoi, meta, personne) {
  const j = await masqueDe(ctx, image, quoi, meta), r = j ? await ctx.images.isolerMasque(image, j, personne || '') : null;
  return r && r.image && r.part > 0.015 && r.part < 0.8 ? r : null;
}
async function isoler(ctx, image, quoi, meta) { const r = await isolerTout(ctx, image, quoi, meta); return r ? r.image : ''; }
/* sources : la photo de tout le vêtement, ou une par pièce (dans l'ordre de noms). Rien ne lève : le rendu payé reste toujours. */
async function couleurMannequin(ctx, sources, rendu, noms, meta, accord) {
  const mot = (n) => { const m = /^([a-z]+)\b(?= \(|$)/.exec(String(n || '')); return m && m[1] !== 'garment' && m[1] !== 'set' ? 'the ' + m[1] : ''; };
  let image = rendu, corrigee = null, accorde = false, motif = '', cout = COUT_MASQUE, personne = '';
  try { personne = await masqueDe(ctx, rendu, PERSONNE, meta); } catch (e) { personne = ''; }
  for (let i = 0; i < sources.length; i++) {
    const quoi = ((sources.length > 1 || noms.length < 2) && mot(noms[i])) || 'all the clothes', p = quoi + ', without skin, hair, hands or shoes';
    try {
      cout += COUT_PIECE;
      const [a, vb] = await Promise.all([isoler(ctx, sources[i], p, meta), isolerTout(ctx, image, p, meta, personne)]), b = vb && vb.image;
      if (!a || !b) { motif = a ? 'rendu_sans_vetement' : 'source_sans_vetement'; continue; }
      // un tissu couleur peau, et la personne introuvable : rien ne les sépare ; le rendu reste tel quel, à regarder
      if (vb.peauDouteuse) { motif = 'peau_touchee'; continue; }
      const c = await ctx.images.assortirCouleur(a, b, { clarte: 0.85, max: 18 });
      /* (2026-12-29, sa capture : le pantalon d'une autre teinte que le haut) la même couleur PARTOUT : l'ombre de la photo d'origine
         n'est pas la couleur du tissu */
      const u = ctx.images.accorder && (sources.length < 2 || !(accord && accord.uni)) ? await ctx.images.accorder((c && c.image) || b, { reflets: false, uni: !!(accord && accord.uni) }).catch(() => null) : null;
      /* (2027-01-01, sa capture : un satin rendu pâle et mat) l'original a le DERNIER mot, après l'accord haut/bas */
      const base = (u && u.image) || (c && c.image) || b, z = ctx.images.caler ? await ctx.images.caler(a, base).catch(() => null) : null;
      const loin = z && z.reste && (z.reste.clarte > 6 || z.reste.teinte > 6) ? 'couleur_ecart' : '';
      if (z && z.image) { const f = await ctx.images.poserDessus(image, z.image); if (f && f.image) { image = f.image; accorde = !!(u && u.image); corrigee = c && c.image ? { avant: c.avant, apres: c.apres } : { avant: z.avant.clarte + z.avant.teinte, apres: z.reste.clarte + z.reste.teinte }; if (loin) motif = loin; continue; } }
      if (loin) motif = loin;
      if (u && u.image) { const f = await ctx.images.poserDessus(image, u.image); if (f && f.image) { image = f.image; accorde = true; if (c && c.image) corrigee = { avant: c.avant, apres: c.apres }; continue; } }
      if (c && c.image) { const f = await ctx.images.poserDessus(image, c.image); if (f && f.image) { image = f.image; corrigee = { avant: c.avant, apres: c.apres }; } else motif = (f && f.motif) || 'echec'; }
      else if (c && (c.err || c.motif) && c.motif !== 'deja_fidele') motif = c.motif || 'echec';
    } catch (e) { motif = (e && e.motif) || 'echec'; }
  }
  // des pièces photographiées séparément, de la même couleur : accordées entre elles
  if (sources.length > 1 && accord && accord.uni && ctx.images.accorder) try {
    cout += COUT_MASQUE; const t = await accorderPorte(ctx, image, meta, { uni: true }, personne); if (t.image) { image = t.image; accorde = true; }
  } catch (e) { /* le rendu reste */ }
  return { image, corrigee, accorde, motif, cout };
}
/* Une photo PORTÉE déjà faite : la couleur de ses vêtements accordée, sans original et sans crédit (deux masques, 1 ¢ au plus). */
async function accorderPorte(ctx, image, meta, opt, personne) {
  const q = 'all the clothes, without skin, hair, hands or shoes';
  if (personne == null) try { personne = await masqueDe(ctx, image, PERSONNE, meta); } catch (e) { personne = ''; }
  const v = await isolerTout(ctx, image, q, meta, personne); if (!v || !v.image) return { motif: 'rendu_sans_vetement' };
  if (v.peauDouteuse) return { motif: 'peau_touchee' };
  const u = await ctx.images.accorder(v.image, Object.assign({}, opt, { reflets: false, droit: false })); if (!u || !u.image) return { motif: (u && (u.motif || u.err)) || 'echec' };
  const f = await ctx.images.poserDessus(image, u.image); return f && f.image ? Object.assign({}, u, { image: f.image, symetrie: null }) : { motif: (f && f.motif) || 'echec' };
}
/* (2026-12-29, sa capture) CHAQUE VÊTEMENT PORTÉ prend la couleur de SA pièce isolée. pieces : [{ quoi (anglais), image }]. Un masque pour la
   personne, un par pièce ; un refus laisse ce vêtement tel quel. Rend { image, faites, cout, motif }. */
async function teindreDesPieces(ctx, photo, pieces, meta) {
  let image = photo, faites = 0, motif = '', cout = COUT_MASQUE, personne = '';
  try { personne = await masqueDe(ctx, photo, PERSONNE, meta); } catch (e) { personne = ''; }
  for (const p of pieces) try {
    cout += COUT_MASQUE; const v = await isolerTout(ctx, image, p.quoi + ', without skin, hair, hands or shoes', meta, personne);
    if (!v || !v.image) { motif = 'rendu_sans_vetement'; continue; } if (v.peauDouteuse) { motif = 'peau_touchee'; continue; }
    const c = await ctx.images.teindre(v.image, p.image); if (!c || !c.image) { motif = (c && c.motif) || 'echec'; continue; }
    const f = await ctx.images.poserDessus(image, c.image); if (f && f.image) { image = f.image; faites++; } else motif = (f && f.motif) || 'echec';
  } catch (e) { motif = (e && e.motif) || 'echec'; }
  return { image, faites, cout, motif };
}
module.exports = { teindreDesPieces, COUT_MASQUE, isoler, COUT_PIECE, AUTRES, SAISONS, graine, referenceProduit, dernierDecor, DECORS, famillesDe, decorPour, decorProduit, couleurMannequin, accorderPorte, COUT_COULEUR };
