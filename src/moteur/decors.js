'use strict';
/* ══ LE DÉCOR ET LA COULEUR DU MANNEQUIN VIRTUEL (2026-12-28, sa capture : « la couleur n'est pas conservée… on veut de la couleur, des
   décors vraiment beaux du style studio… pas toujours le même par vêtement, mais pour le même vêtement le même décor ») ══
   LE DÉCOR : une clé d'ici, sa description au relais (tnb-proxy.php TNB_DECORS_PRO). Tiré par ARTICLE, jamais de la couleur du
   vêtement (il s'y fondrait). LA COULEUR : le vêtement seul est isolé sur l'original et sur le rendu (evf-sam), puis ramené à sa
   couleur d'origine, clarté comprise ; ni la peau ni le décor ne bougent. */
const DECORS = { set_terracotta: 'orange brun rouge', set_sauge: 'vert', set_bleu: 'bleu', set_rose: 'rose rouge', set_ocre: 'jaune orange brun beige',
  set_lavande: 'violet', set_emeraude: 'vert noir', set_peche: 'orange rose beige', set_canard: 'bleu vert noir', set_prune: 'rouge violet noir' };
const FAMILLES = [['rouge', /rouge|bordeaux|bourgogne|cerise|rubis|\bvin\b|brique/], ['rose', /rose|fuchsia|magenta|framboise|corail/], ['orange', /orange|rouille|terracotta|saumon|p[êe]che|abricot|cuivre|caramel|cognac/],
  ['jaune', /jaune|moutarde|\bor\b|dor[ée]|ocre|safran/], ['vert', /vert|kaki|olive|sauge|menthe|[ée]meraude|for[êe]t/], ['bleu', /bleu|marine|denim|turquoise|cyan|sarcelle|canard|ciel|p[ée]trole/],
  ['violet', /violet|mauve|lilas|lavande|prune|aubergine/], ['brun', /brun|marron|chocolat|camel|taupe|tabac|noisette|caf[ée]|chameau|fauve|caramel|cognac/], ['beige', /beige|cr[èe]me|[ée]cru|sable|ivoire|avoine/], ['noir', /noir|charbon|anthracite|marine/]];
const famillesDe = (couleur) => FAMILLES.filter(([, r]) => r.test(String(couleur || '').toLowerCase())).map(([f]) => f);
const graine = (t) => { let h = 7; String(t || '').split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) % 99991; }); return h; };
function decorPour(cle, couleur) {
  const f = famillesDe(couleur), tous = Object.keys(DECORS), l = tous.filter((k) => !DECORS[k].split(' ').some((x) => f.indexOf(x) >= 0)), c = l.length ? l : tous;
  return c[graine(cle) % c.length];
}
/* Le décor d'une FICHE : celui de ses photos déjà faites (l'importation l'a noté), sinon le sien, toujours le même. */
function decorProduit(ctx, x) {
  const id = String((x && x.produit) || ''), D = require('./donnees');
  if (id) { try { const v = require('./photos-donnees').lire(ctx.magasin).items.find((i) => i && i.linkedId === id && DECORS[i.decor]); if (v) return v.decor; } catch (e) {} }
  let p = null; try { p = id ? D.produit(ctx.magasin, id) : null; } catch (e) {}
  const cle = (p && p.sku) || (x && x.sku) || id || (x && x.nom) || '';
  return cle ? decorPour(cle, p && Array.isArray(p.colors) ? p.colors[0] : '') : '';
}

const COUT_COULEUR = 0.01;   // deux isolements à 0,005 $ US par pièce
async function isoler(ctx, image, quoi, meta) {
  const j = await require('./fal').falAppel(ctx, 'fal-ai/evf-sam', { prompt: quoi, image_url: await ctx.images.versJpeg(image), mask_only: true, fill_holes: true }, 'couleur_mannequin', true, meta, 0.005);
  const r = j && j.image ? await ctx.images.isolerMasque(image, j.image) : null;
  return r && r.image && r.part > 0.015 && r.part < 0.8 ? r.image : '';
}
/* sources : la photo de tout le vêtement, ou une par pièce (dans l'ordre de noms). Rien ne lève : le rendu payé reste toujours. */
async function couleurMannequin(ctx, sources, rendu, noms, meta) {
  const mot = (n) => { const m = /^([a-z]+)\b(?= \(|$)/.exec(String(n || '')); return m && m[1] !== 'garment' && m[1] !== 'set' ? 'the ' + m[1] : ''; };
  let image = rendu, corrigee = null, motif = '', cout = 0;
  for (let i = 0; i < sources.length; i++) {
    const quoi = ((sources.length > 1 || noms.length < 2) && mot(noms[i])) || 'all the clothes', p = quoi + ', without skin, hair, hands or shoes';
    try {
      cout += COUT_COULEUR;
      const [a, b] = await Promise.all([isoler(ctx, sources[i], p, meta), isoler(ctx, image, p, meta)]);
      if (!a || !b) { motif = a ? 'rendu_sans_vetement' : 'source_sans_vetement'; continue; }
      const c = await ctx.images.assortirCouleur(a, b, { clarte: 0.85, max: 18 });
      if (c && c.image) { const f = await ctx.images.poserDessus(image, c.image); if (f && f.image) { image = f.image; corrigee = { avant: c.avant, apres: c.apres }; } }
      else if (c && (c.err || c.motif) && c.motif !== 'deja_fidele') motif = c.motif || 'echec';
    } catch (e) { motif = (e && e.motif) || 'echec'; }
  }
  return { image, corrigee, motif, cout };
}
module.exports = { DECORS, famillesDe, decorPour, decorProduit, couleurMannequin, COUT_COULEUR };
