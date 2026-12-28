'use strict';
/* ══ « RÉDIGER AVEC L'IA » (pont.js produitDecrire ; admin.js _redigerFiche, _enDataUrl, _anglicismesDans) ══
   La photo (adresse R2 relue, ou data:) est ramenée à 1 280 px en JPEG dans la page d'images, puis envoyée au relais
   Claude (ia-texte-proxy.php). Une fibre ou un anglicisme nommé malgré la consigne → UNE seconde demande.
   La consigne est recopiée MOT POUR MOT du site : le banc compare le corps de la requête. */
const { non } = require('../outils');
const CLES = require('../cles.json');
const FIB = require('../fibres');
const NOMS = require('../noms-produits');

const ANGLICISMES = CLES.ANGLICISMES, TONS_DESC = CLES.TONS_DESC;
const anglicismesDans = (t) => {
  const txt = ' ' + String(t || '').toLowerCase() + ' ';
  return ANGLICISMES.filter(([m]) => new RegExp('(^|[^a-zà-ÿ-])' + m.replace(/[-\s]/g, '[-\s]?') + '([^a-zà-ÿ-]|$)', 'i').test(txt)).map(([m]) => m);
};
const REGLE_FRANCAIS = ` RÈGLE DE LANGUE, pour le nom comme pour la description : un français québécois soigné, SANS AUCUN `
  + `ANGLICISME. N'emploie jamais : ` + ANGLICISMES.map(([m, f]) => `« ${m} » (dis plutôt : ${f})`).join(', ') + `.`;

async function enDataUrl(ctx, src) {
  let s = String(src || '');
  if (!/^data:/.test(s)) {
    const r = await ctx.post('r2-upload.php', { session: (await ctx.jeton()) || null, action: 'fetch', url: s });
    const j = r.json;
    if (!j || !j.ok || !j.dataUrl) throw new Error((j && j.error) || 'Relecture R2 échouée.');
    s = j.dataUrl;
  }
  const out = await ctx.images.versJpeg(s);
  if (!out) throw new Error('photo_illisible');
  return out;
}

async function redigerFiche(ctx, { id, nom, categorie, couleurs, imageDataUrl, ton, avecNom }) {
  if (!imageDataUrl) throw new Error('photo_absente');
  let image;
  try { image = await enDataUrl(ctx, imageDataUrl); } catch (e) { throw new Error('photo_illisible'); }
  const marque = ctx.magasin.get('elg_brand_name') || 'SANDRIZA';
    const contexte = (!avecNom && nom ? ` Nom du produit : ${nom}.` : '')
      + (categorie ? ` Catégorie : ${categorie}.` : '')
      + (couleurs ? ` Couleurs offertes : ${couleurs}.` : '');
    const regleDesc = `${TONS_DESC[ton] || TONS_DESC.chaleureux}. Décris la coupe, l'aspect et le toucher du tissu, et une `
      + `occasion de porter, sur un ton vendeur qui donne envie d'acheter. N'invente aucun détail invérifiable (prix). `
      + `Ne répète pas le nom du produit au début.`;
    /* (2026-11-04, sa demande) AUCUN NOM DE FIBRE : la loi (C.R.C. c. 1551, art. 22-24) exige la composition complète
       dès qu'une page de vente nomme une fibre. Le texte généré ne doit donc jamais en nommer — ni dans le NOM, ni
       dans la DESCRIPTION — ni parler de provenance (« importé » exige le pays). Les mots d'aspect et de tissage restent permis. */
    const regleFibres = ` RÈGLE ABSOLUE, pour le nom comme pour la description : ne nomme AUCUNE fibre ni matière textile `
      + `(ni coton, lin, laine, mérinos, soie, cachemire, alpaga, mohair, angora, viscose, rayonne, modal, lyocell, acétate, `
      + `polyester, nylon, polyamide, acrylique, élasthanne, spandex, lycra, bambou, chanvre, ni « fibres naturelles »), `
      + `même si la photo semble le montrer, et ne parle ni de provenance ni d'importation. Décris plutôt l'aspect et le `
      + `toucher (fluide, soyeux, doux, léger, chaud, texturé, mat, satiné) ou le tissage s'il se voit (satin, jersey, `
      + `tricot, denim, velours, dentelle, côtelé).`;
    const noms = avecNom ? NOMS.pourIa(ctx.magasin, id, []) : null;   // (2026-12-28) jamais un nom déjà porté
    const consigne = avecNom
      ? `Tu es rédacteur pour la boutique de mode québécoise ${marque}. En observant ce vêtement sur la photo, propose `
        + `en français québécois : (1) un NOM DE PRODUIT ORIGINAL, à la manière de la boutique (« Chemise Walla », « T-shirt Franklin ») : `
        + `le type de pièce suivi d'un nom propre évocateur et élégant — un prénom, une ville, un lieu ou un mot poétique qui `
        + `colle à l'allure du vêtement (ex. « Chandail Margaux », « Robe Alizé », « Veste Tadoussac », « Jupe Céleste ») ; `
        + `JAMAIS une simple description (« Chandail court ample » est refusé), 2 à 4 mots, 40 caractères au plus, sans le nom `
        + `de la marque, sans émoji, sans guillemets, sans point final ; (2) une DESCRIPTION de vente ${regleDesc}`
        + regleFibres + REGLE_FRANCAIS + noms.regle + contexte
        + ` Réponds par un objet JSON : {"nom": "…", "description": "…"}.`
      : `Tu es rédacteur pour la boutique de mode québécoise ${marque}. `
        + `En observant ce vêtement sur la photo, rédige une description de vente en français québécois, ${regleDesc}`
        + regleFibres + REGLE_FRANCAIS + ` Réponds par la description seule, sans titre ni guillemets.`
        + contexte;
  const appeler = async (texteConsigne) => {
    let rep;
    try {
      const r = await ctx.post('ia-texte-proxy.php', Object.assign({ modele: 'claude-sonnet-5', consigne: texteConsigne, images: [image],
        plafondJetons: avecNom ? 700 : 500, geste: avecNom ? 'nom+description' : 'description' }, avecNom ? { json: true } : {}));
      rep = r.illisible ? { ok: false, error: 'HTTP ' + r.status } : r.json;
    } catch (e) {
      throw new Error('Le service d’écriture IA est injoignable.');
    }
    if (!rep || !rep.ok) {
      if (rep && (rep.motif === 'cle_absente' || /cl[ée].*(absente|manquante)/i.test(String(rep.error || '')))) throw new Error('cle_absente');
      throw new Error(String((rep && (rep.error || rep.motif)) || 'échec'));
    }
    const net = (t) => String(t || '').trim().replace(/^["«\s]+|["»\s]+$/g, '');
    if (avecNom) {
      const st = rep.structure || {};
      const texte = net(st.description);
      const nomIa = net(st.nom).replace(/[.!]+$/, '').slice(0, 70).trim();
      if (!texte && !nomIa) throw new Error('reponse_vide');
      return { nom: nomIa, texte };
    }
    const texte = net(rep.texte);
    if (!texte) throw new Error('reponse_vide');
    return { nom: '', texte };
  };
  const nommees = (r) => FIB.fibresNommees(r.nom + ' ' + r.texte).map((x) => x.mot);
  let res = await appeler(consigne);
  let mots = nommees(res), angl = anglicismesDans(res.nom + ' ' + res.texte);
  let pris = !!(noms && noms.pris(res.nom));
  // deux reprises au plus : la seconde seulement pour un nom encore déjà porté
  for (let tour = 0; tour < 2 && (pris || (!tour && (mots.length || angl.length))); tour++) {
    const nomRefuse = res.nom;
    res = await appeler(consigne
      + (mots.length ? ` ⚠ Ta proposition précédente nommait « ${mots.join(' », « ')} » : c'est interdit. Réécris sans aucun nom de fibre ni de matière textile.` : '')
      + (angl.length ? ` ⚠ Ta proposition précédente employait des anglicismes (« ${angl.join(' », « ')} ») : remplace-les par leurs équivalents français.` : '')
      + (pris ? ` ⚠ Le nom « ${nomRefuse} » est déjà pris : choisis un tout autre nom propre.` : ''));
    mots = nommees(res); angl = anglicismesDans(res.nom + ' ' + res.texte); pris = !!(noms && noms.pris(res.nom));
  }
  return Object.assign(res, { fibres: mots, anglicismes: angl, nomPris: pris });
}

module.exports = {
  'produit:decrire': async (ctx, donnees) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('products:edit')) && !(await ctx.droit('products:add'))) return non('droit');
    const d = (donnees && typeof donnees === 'object') ? donnees : {};
    if (!d.imageDataUrl) return non('photo_absente');
    try {
      const r = await redigerFiche(ctx, {
        id: String(d.id || ''),
        nom: String(d.nom || ''),
        categorie: String(d.categorie || ''),
        couleurs: Array.isArray(d.couleurs) ? d.couleurs.join(', ') : String(d.couleurs || ''),
        imageDataUrl: String(d.imageDataUrl),
        ton: ['chaleureux', 'sobre', 'court'].indexOf(String(d.ton || '')) >= 0 ? String(d.ton) : 'chaleureux',
        avecNom: !!d.avecNom,
      });
      const fibres = Array.isArray(r.fibres) ? r.fibres : [];
      const anglicismes = Array.isArray(r.anglicismes) ? r.anglicismes : []; // (2026-12-01, constat) repérés, jamais transmis
      return d.avecNom ? Object.assign({ ok: true, texte: r.texte, nom: r.nom, fibres, anglicismes }, r.nomPris ? { nomPris: true } : {}) : { ok: true, texte: r.texte, fibres, anglicismes };
    } catch (e) {
      const m = String((e && e.message) || '');
      if (m === 'cle_absente') return { ok: false, motif: 'ia', detail: 'Clé d’écriture IA absente : Configuration › Clés et plafond de dépense IA.' };
      if (m === 'photo_absente') return non('photo_absente');
      if (m === 'photo_illisible') return { ok: false, motif: 'ia', detail: 'La photo principale n’a pas pu être relue pour l’envoyer.' };
      return { ok: false, motif: 'ia', detail: m };
    }
  },
  /* pont.js collectionDecrire → admin.js _redigerDescription (= _redigerFiche sans nom, rend le texte) : la description d'une
     COLLECTION à partir de sa photo — la même rédaction que la fiche produit, catégorie « collection de mode ». */
  'collection:decrire': async (ctx, donnees) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('collections:edit')) && !(await ctx.droit('collections:add'))) return non('droit');
    const d = (donnees && typeof donnees === 'object') ? donnees : {};
    if (!d.imageDataUrl) return non('photo_absente');
    try {
      const r = await redigerFiche(ctx, { nom: String(d.nom || ''), categorie: 'collection de mode', couleurs: '', imageDataUrl: String(d.imageDataUrl), avecNom: false });
      return { ok: true, texte: r.texte };
    } catch (e) {
      const m = String((e && e.message) || '');
      if (m === 'cle_absente') return non('cle_absente');
      if (m === 'photo_absente') return non('photo_absente');
      return { ok: false, motif: 'ia', detail: m };
    }
  },
};
