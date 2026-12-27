'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/pageproduit.js) depuis i18n.js, currency.js, promo.js, shop.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, document, getComputedStyle, t, App, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout, szVigAttrs } = env;
const window = (() => {
const SZ_ENS_TYPE = { haut: ['Haut', 'Top'], bas: ['Bas', 'Bottom'], robe: ['Robe', 'Dress'], jupe: ['Jupe', 'Skirt'],
  pantalon: ['Pantalon', 'Pants'], veste: ['Veste', 'Jacket'], manteau: ['Manteau', 'Coat'], accessoire: ['Accessoire', 'Accessory'] };
function szEnsembleVoletHtml(p, en, apercu) {
  const e = p && p.ensemble;
  const pieces = (e && Array.isArray(e.pieces) ? e.pieces : []).filter((x) => x && x.nom);
  if (pieces.length < 2) return '';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sur = (u) => (apercu ? /^(https:\/\/|data:image\/)/ : /^https:\/\//).test(String(u || '')) ? String(u) : '';
  const titre = en ? `The set · ${pieces.length} pieces` : `L’ensemble · ${pieces.length} pièces`;
  return `<details class="pdp-volet pdp-ensemble" id="pdp-ensemble" open><summary>${titre}</summary><ul class="sz-ens-liste">`
    + pieces.map((x) => {
      const ty = SZ_ENS_TYPE[x.type] ? SZ_ENS_TYPE[x.type][en ? 1 : 0] : '';
      const im = sur(x.face);
      const dos = im ? sur(x.dos) : '';
      const face = im ? `<img src="${esc(im)}" alt="${esc(x.nom)}" width="300" height="400" loading="lazy" decoding="async">` : '<span class="sz-ens-vide"></span>';
      /* (2026-12-08) LE DOS DE LA PIÈCE : un clic (ou un toucher) retourne la photo ; un second la remet de face. Sans
         fonction globale (onclick en ligne) : le même balisage sert à l'aperçu de l'application. */
      const photo = dos
        ? `<button type="button" class="sz-ens-photo" aria-pressed="false" aria-label="${esc(x.nom)} — ${en ? 'show the back' : 'voir le dos'}" onclick="this.setAttribute('aria-pressed',this.getAttribute('aria-pressed')==='true'?'false':'true')">${face}`
          + `<img class="sz-ens-dos" src="${esc(dos)}" alt="${esc(x.nom)} — ${en ? 'back' : 'dos'}" width="300" height="400" loading="lazy" decoding="async">`
          + `<span class="sz-ens-bascule" aria-hidden="true"><span class="sz-ens-vd">${en ? 'Back' : 'Voir le dos'}</span><span class="sz-ens-vf">${en ? 'Front' : 'Voir la face'}</span></span></button>`
        : face;
      return `<li>${photo}`
        + `<span class="sz-ens-t"><strong>${esc(x.nom)}</strong>${ty ? `<small>${ty}</small>` : ''}</span></li>`;
    }).join('')
    + `</ul><p class="sz-ens-note">${en ? 'Sold as a complete set only — one size for the whole set.' : 'Vendu en ensemble complet seulement — une taille pour tout l’ensemble.'}</p></details>`;
}
function szEnsembleN(p) {
  const e = p && p.ensemble;
  const n = (e && Array.isArray(e.pieces) ? e.pieces : []).filter((x) => x && x.nom).length;
  return n >= 2 ? n : 0;
}
function szEnsembleEtiq(p, en) {
  const n = szEnsembleN(p);
  return n ? (en ? `Set · ${n} pieces` : `Ensemble · ${n} pièces`) : '';
}
const _lookZoneHtml = (p, lp) => {
  if (!p || p.category === 'robes') return '';
  const en = typeof Lang !== 'undefined' && Lang.isEN();
  const ref = DB.productRef(p);
  if (lp && lp.id === p.id) return `<span class="pdp-look-lien actif">✓ ${en ? 'Saved for a look' : 'Sauvegardé pour un look'}</span>`
    + `<button class="pdp-lien-sec pdp-look-retirer" onclick="clearLookItem()">${en ? 'Remove' : 'Retirer'}</button>`;
  if (lp) {
    const nom = String((en ? (lp.nameEN || lp.name) : lp.name) || '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
    return `<button class="pdp-look-lien" onclick="openOutfitComposer('${DB.productRef(lp)}','${ref}')">✦ ${en ? 'Create a look with “' + nom + '”' : 'Créer un look avec « ' + nom + ' »'}</button>`
      + `<button class="pdp-lien-sec pdp-look-retirer" onclick="saveLookItem('${ref}')">${en ? 'Replace saved item' : 'Remplacer l’article sauvegardé'}</button>`;
  }
  return `<button class="pdp-look-lien" onclick="saveLookItem('${ref}')">✦ ${en ? 'Save for a look' : 'Sauvegarder pour un look'}</button>`;
};
function _pdpMediasDe(p) {
  const r = { video: '', vue360: null, mannequin: null, modele3d: '' };
  if (!p) return r;
  const http = (u) => typeof u === 'string' && /^https?:\/\//i.test(u);
  if (http(p.video)) r.video = p.video;
  if (http(p.modele3d)) r.modele3d = p.modele3d;   // l'aperçu 3D (GLB), 2026-10-09
  if (Array.isArray(p.vue360)) {
    const v = p.vue360.filter(http).slice(0, 36);
    if (v.length >= 8) r.vue360 = v;
  }
  const m = p.mannequin;
  if (m && typeof m === 'object') {
    const prenom = String(m.prenom || '').trim();
    const cm = Math.round(Number(m.tailleCm));
    const taille = String(m.taillePortee || '').trim();
    if (prenom && taille && cm >= 120 && cm <= 220) r.mannequin = { prenom, tailleCm: cm, taillePortee: taille };
  }
  return r;
}
function _pdpFibreHtml(p, en) {
  const u = String((p && p.photoFibre) || '');
  if (!/^(https:\/\/|data:image\/)/.test(u)) return '';
  const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const t = en ? 'The fabric, up close' : 'La matière, de près';
  return `<section class="pdp-fibre" aria-label="${t}"><h3>${t}</h3>`
    + `<button type="button" class="pdp-fibre-img" onclick="_pdpFibreZoom(this.querySelector('img').src)" aria-label="${en ? 'Enlarge the fabric close-up' : 'Agrandir le gros plan de la matière'}">`
    + `<img src="${esc(u)}" width="1200" height="1200" alt="${en ? 'Fabric close-up' : 'Gros plan de la matière'}" loading="lazy" decoding="async"></button></section>`;
}
function szEntretienVoletHtml(p, en) {
  const d = szEntretienDe(p);
  if (!d.consignes.length && !d.autre && !d.composition) return '';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // (n° 58) Un accessoire n'a pas de « composition » textile : ses MATÉRIAUX. Et l'étiquette suit la langue.
  const acc = szEstAccessoire(p);
  const motC = acc ? (en ? 'Materials' : 'Matériaux') : 'Composition';
  const titre = d.composition ? (acc ? (en ? 'Materials and care' : 'Matériaux et entretien') : (en ? 'Composition and care' : 'Composition et entretien')) : (en ? 'Care instructions' : 'Entretien');
  return `<details class="pdp-volet pdp-entretien"><summary>${titre}</summary>`
    + (d.composition ? `<p class="sz-ent-compo"><strong>${motC}${en ? ':' : ' :'}</strong> ${esc(d.composition)}</p>` : '')
    + (d.consignes.length ? `<ul class="sz-ent-liste">${d.consignes.map((c) => `<li>${szEntretienIco(c)}<span>${esc(en ? c.en : c.fr)}</span></li>`).join('')}</ul>` : '')
    + (d.autre ? `<p class="sz-ent-autre">${esc(d.autre)}</p>` : '')
    + `</details>`;
}
function szEstAccessoire(p) {
  if (!p) return false;
  if (String(p.category || '').toLowerCase() === 'accessoires') return true;
  const ty = p.mesuresVetement && p.mesuresVetement.type;
  return !!(ty && SZ_DIM[ty]);
}
function szDimensionsVoletHtml(p, en) {
  const mv = p && p.mesuresVetement;
  if (!mv || !SZ_DIM[mv.type] || !mv.tailles) return '';
  const tailles = (Array.isArray(p.sizes) ? p.sizes : Object.keys(mv.tailles)).filter((t) => mv.tailles[t]);
  const cles = SZ_DIM[mv.type].filter((k) => tailles.some((t) => parseFloat(mv.tailles[t][k]) > 0));
  if (!tailles.length || !cles.length) return '';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lib = (k) => SZ_DIM_LIB[mv.type][k][en ? 1 : 0];
  // cm au millimètre ; en anglais, les pouces suivent entre parenthèses
  const val = (v) => { const cm = parseFloat(v); if (!(cm > 0)) return '—'; const t = en ? String(cm) : String(cm).replace('.', ',');
    return t + ' cm' + (en ? ' (' + (Math.round(cm / 2.54 * 10) / 10) + ' in)' : ''); };
  const titre = en ? 'Dimensions' : 'Dimensions';
  if (tailles.length === 1) {
    const r = mv.tailles[tailles[0]];
    return `<details class="pdp-volet pdp-dimensions"><summary>${titre}</summary><ul class="sz-dim-liste">`
      + cles.filter((k) => parseFloat(r[k]) > 0).map((k) => `<li><span>${lib(k)}</span><strong>${val(r[k])}</strong></li>`).join('') + `</ul></details>`;
  }
  return `<details class="pdp-volet pdp-dimensions"><summary>${titre}</summary><div class="szg-table"><table><thead><tr><th>${en ? 'Size' : 'Taille'}</th>`
    + cles.map((k) => `<th>${lib(k)}</th>`).join('') + `</tr></thead><tbody>`
    + tailles.map((t) => `<tr><td class="szg-nom">${esc(t)}</td>${cles.map((k) => `<td>${val(mv.tailles[t][k])}</td>`).join('')}</tr>`).join('')
    + `</tbody></table></div></details>`;
}
function szgReglages() {
  let d = {};
  try { d = JSON.parse(localStorage.getItem('elg_page_sizes') || '{}') || {}; } catch (e) { d = {}; }
  const sys = Array.isArray(d.systemes) ? d.systemes.filter((k) => SZG_SYSTEMES.some((s) => s.k === k)) : SZG_SYS_DEFAUT.slice();
  return { systemes: sys, unite: d.uniteDefaut === 'po' ? 'po' : 'cm', commentMesurer: d.commentMesurer !== false, calculateur: d.calculateur !== false };
}
function pdpMesuresTailleHtml(p, taille) {
  // (n° 58) Un accessoire montre ses dimensions dans son volet : pas de mesures du corps ni d'invitation au profil.
  if (szEstAccessoire(p)) return '';
  const mv = p && p.mesuresVetement;
  const g = mv && mv.tailles && mv.tailles[taille];
  if (!g) return _pdpRappelGuideHtml(p, taille);
  const en = typeof Lang !== 'undefined' && Lang.isEN();
  let unite = 'cm';
  try { const pr = JSON.parse(localStorage.getItem('elg_sz_pref') || '{}') || {}; if (pr.unite === 'po') unite = 'po'; } catch (e) {}
  const LIB = { longueur: ['Longueur', 'Length'], poitrine: ['Poitrine', 'Bust'], taille: ['Taille', 'Waist'], hanches: ['Hanches', 'Hips'],
    epaules: ['Épaules', 'Shoulders'], manche: ['Manche', 'Sleeve'], entrejambe: ['Entrejambe', 'Inseam'] };
  const TOUR = { poitrine: 1, taille: 1, hanches: 1 };
  const ordre = ['longueur', 'poitrine', 'taille', 'hanches', 'epaules', 'manche', 'entrejambe'];
  const val = (k) => { const cm = parseFloat(g[k]) * (TOUR[k] ? 2 : 1); if (!(cm > 0)) return ''; const x = unite === 'po' ? Math.round(cm / 2.54 * 2) / 2 : Math.round(cm); return (en ? String(x) : String(x).replace('.', ',')) + (unite === 'po' ? (en ? ' in' : ' po') : ' cm'); };
  const items = ordre.filter((k) => val(k)).map((k) => `<span class="pdp-mt-el"><span>${LIB[k][en ? 1 : 0]}</span><em>${val(k)}</em></span>`).join('');
  if (!items) return '';
  let invite = '';
  try {
    const u = (typeof Auth !== 'undefined' && Auth.getCurrentUser) ? Auth.getCurrentUser() : null;
    const aMes = u && u.mesures && (u.mesures.buste || u.mesures.taille || u.mesures.hanches);
    invite = _pdpInviteMesures(u, aMes, en);
  } catch (e) {}
  return `<div class="pdp-mt"><div class="pdp-mt-liste">${items}</div>${invite}</div>`;
}
function _pdpInviteMesures(u, aMes, en) {
  let cfg = {};
  try { cfg = JSON.parse(localStorage.getItem('elg_loyalty_pts') || '{}') || {}; } catch (e) { cfg = {}; }
  const pts = Number(cfg.profilPts == null ? 100 : cfg.profilPts) || 0;
  const offre = !!cfg.actif && pts > 0 && !(u && u.pointsProfil);
  const cible = u ? '#account?tab=profile' : '#login';
  if (offre) {
    return `<a class="pdp-mt-invite pdp-mt-offre" href="${cible}" onclick="App.navigate('${cible}');return false"><span class="pmo-txt">${en ? 'Complete your profile' : 'Complétez votre profil'}</span><span class="pmo-pts">+${pts} pts</span><span class="pmo-fl" aria-hidden="true">›</span></a>`;
  }
  if (aMes) return '';
  return `<a class="pdp-mt-invite" href="${cible}" onclick="App.navigate('${cible}');return false"><span>${en ? 'Add your measurements to get your suggested size' : 'Complétez vos mesures pour connaître votre taille suggérée'}</span><span aria-hidden="true">›</span></a>`;
}
function _pdpRappelGuideHtml(p, taille) {
  if (!p || !taille || typeof DB === 'undefined' || !DB.getSizeGuides) return '';
  const guides = DB.getSizeGuides() || [];
  const id = _guideIdResolu(p.sizeGuideId || '', p.category, guides);
  const g = id ? guides.find(x => x && x.id === id) : null;
  if (!g) return '';
  const norm = (v) => String(v == null ? '' : v).trim().toLowerCase();
  const row = (g.rows || []).find(r => Array.isArray(r) && norm(r[0]) === norm(taille));
  if (!row) return '';
  const en = typeof Lang !== 'undefined' && Lang.isEN();
  const unite = _szgPref().unite === 'po' ? 'po' : 'cm';
  const u = unite === 'po' ? (en ? ' in' : ' po') : ' cm';
  const items = _szgColonnes(g).filter(c => c.type === 'mesure' && /\d/.test(String(row[c.i] == null ? '' : row[c.i]))).map(c => {
    const h = String((g.headers || [])[c.i] || '');
    const lib = (typeof t === 'function' ? t(h) : h).replace(/\s*\((cm|po|in|pouces?)\)\s*|\s*\b(cm|po|in)\b\s*/gi, ' ').trim();
    return `<span class="pdp-mt-el"><span>${_szgEsc(lib)}</span><em>${_szgCellule(row[c.i], c.f, unite, en)}${u}</em></span>`;
  }).join('');
  if (!items) return '';
  let invite = '';
  try {
    const u = (typeof Auth !== 'undefined' && Auth.getCurrentUser) ? Auth.getCurrentUser() : null;
    const aMes = u && u.mesures && (u.mesures.buste || u.mesures.taille || u.mesures.hanches);
    invite = _pdpInviteMesures(u, aMes, en);
  } catch (e) {}
  return `<div class="pdp-mt"><div class="pdp-mt-titre"><span>${en ? 'Body measurements' : 'Mesures du corps'}</span><b>${_szgEsc(taille)}</b></div><div class="pdp-mt-liste">${items}</div>${invite}</div>`;
}
function _guideIdResolu(guideId, cat, guides) {
  if (guideId && !guides.some(x => x && x.id === guideId)) guideId = '';
  if (!guideId && cat && typeof DB !== 'undefined' && DB.getInvCats) {
    try {
      const c = (DB.getInvCats() || []).find(x => x && x.catKey === cat);
      if (c && c.sizeGuideId) guideId = c.sizeGuideId;
    } catch (e) {}
  }
  return guideId || '';
}
const _szgEsc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function _szgPref() {
  const r = szgReglages();
  let p = {};
  try { p = JSON.parse(localStorage.getItem('elg_sz_pref') || '{}') || {}; } catch (e) { p = {}; }
  const sys = r.systemes.includes(p.sys) ? p.sys : (r.systemes[0] || '');
  return { sys, unite: (p.unite === 'po' || p.unite === 'cm') ? p.unite : r.unite };
}
function _szgColonnes(g) {
  return (g.headers || []).map((h, i) => {
    if (!i) return { i, type: 'nom' };
    const sys = SZG_SYSTEMES.find((s) => s.re.test(String(h).trim()));
    if (sys) return { i, type: 'sys', sys: sys.k };
    const txt = String(h);
    const enPo = /\b(po|in|inch|pouces?)\b|"|″/i.test(txt), enCm = /\bcm\b/i.test(txt);
    const mesure = enPo || enCm || /buste|poitrine|taille|hanche|longueur|épaule|epaule|manche|entrejambe|tour|cuisse|pied|bust|chest|waist|hip|length|inseam|shoulder|sleeve|thigh|foot/i.test(txt);
    // « Taille » seule est le nom de la taille, pas un tour de taille.
    if (mesure && !/^\s*taille\s*$/i.test(txt) && !/^\s*size\s*$/i.test(txt)) return { i, type: 'mesure', f: enPo ? 2.54 : 1 };
    return { i, type: 'autre' };
  });
}
function _szgCellule(cell, f, unite, en) {
  const s = String(cell == null ? '' : cell);
  const n = s.replace(',', '.').match(/\d+(\.\d+)?/g);
  if (!n) return _szgEsc(s);
  const cm = n.slice(0, 2).map((x) => +x * f);
  const v = cm.map((x) => unite === 'po' ? _szgArr(x / 2.54) : Math.round(x));
  const txt = v.length > 1 && v[0] !== v[1] ? v.map(en ? String : _szgNum).join('–') : (en ? String(v[0]) : _szgNum(v[0]));
  return txt;
}
const _szgArr = (v) => Math.round(v * 2) / 2;
const _szgNum = (v) => String(v).replace('.', ',');
const SZG_SYSTEMES = [
  { k: 'us', fr: 'US / Canada', en: 'US / Canada', court: 'US', re: /^(us|usa|ca|can|canada|us\s*\/\s*ca|ca\s*\/\s*us)\b/i },
  { k: 'uk', fr: 'UK / Australie', en: 'UK / Australia', court: 'UK', re: /^(uk|au|uk\s*\/\s*au|au\s*\/\s*uk|r\.?-?u\.?)\b/i },
  { k: 'eu', fr: 'Europe (EU)', en: 'Europe (EU)', court: 'EU', re: /^(eu|ue|europe|européenne?)\b/i },
  { k: 'fr', fr: 'France', en: 'France', court: 'FR', re: /^(fr|france)\b/i },
  { k: 'it', fr: 'Italie', en: 'Italy', court: 'IT', re: /^(it|ita|italie|italy)\b/i },
];
const SZG_SYS_DEFAUT = ['us', 'uk', 'eu'];
const SZ_DIM = {
  collier: ['longueur', 'rallonge', 'pendentif', 'pendentifL'], bracelet: ['longueur', 'rallonge', 'largeur'],
  boucles: ['hauteur', 'largeur'], bague: ['diametre', 'largeur'], sac: ['largeur', 'hauteur', 'profondeur', 'anse'],
  ceinture: ['longueur', 'largeur'], chapeau: ['tour', 'bord'], foulard: ['longueur', 'largeur'],
  // (2026-12-07, n° 58) + montre, lunettes, broche, cheveux, gants, autre accessoire
  montre: ['boitier', 'longueur', 'largeur'], lunettes: ['verre', 'pont', 'branche'], broche: ['hauteur', 'largeur'],
  cheveux: ['longueur', 'largeur'], gants: ['tour', 'longueur'], accessoire: ['longueur', 'largeur', 'hauteur'],
};
const SZ_DIM_LIB = {
  collier: { longueur: ['Longueur de la chaîne', 'Chain length'], rallonge: ['Rallonge', 'Extender'], pendentif: ['Pendentif (hauteur)', 'Pendant (height)'], pendentifL: ['Pendentif (largeur)', 'Pendant (width)'] },
  bracelet: { longueur: ['Longueur', 'Length'], rallonge: ['Rallonge', 'Extender'], largeur: ['Largeur', 'Width'] },
  boucles: { hauteur: ['Hauteur', 'Height'], largeur: ['Largeur', 'Width'] },
  bague: { diametre: ['Diamètre intérieur', 'Inner diameter'], largeur: ['Largeur de l’anneau', 'Band width'] },
  sac: { largeur: ['Largeur', 'Width'], hauteur: ['Hauteur', 'Height'], profondeur: ['Profondeur', 'Depth'], anse: ['Anse ou bandoulière', 'Handle or strap drop'] },
  ceinture: { longueur: ['Longueur', 'Length'], largeur: ['Largeur', 'Width'] },
  chapeau: { tour: ['Tour de tête', 'Head circumference'], bord: ['Largeur du bord', 'Brim width'] },
  foulard: { longueur: ['Longueur', 'Length'], largeur: ['Largeur', 'Width'] },
  montre: { boitier: ['Boîtier (diamètre)', 'Case (diameter)'], longueur: ['Longueur du bracelet', 'Strap length'], largeur: ['Largeur du bracelet', 'Strap width'] },
  lunettes: { verre: ['Largeur d’un verre', 'Lens width'], pont: ['Pont', 'Bridge'], branche: ['Branche', 'Temple'] },
  broche: { hauteur: ['Hauteur', 'Height'], largeur: ['Largeur', 'Width'] },
  cheveux: { longueur: ['Longueur', 'Length'], largeur: ['Largeur', 'Width'] },
  gants: { tour: ['Tour de main', 'Hand circumference'], longueur: ['Longueur', 'Length'] },
  accessoire: { longueur: ['Longueur', 'Length'], largeur: ['Largeur', 'Width'], hauteur: ['Hauteur', 'Height'] },
};
function szEntretienIco(e) {
  const pts = (n, y) => Array.from({ length: n || 0 }, (_, i) => `<circle cx="${12 + (i - (n - 1) / 2) * 3.4}" cy="${y}" r="1" fill="currentColor" stroke="none"/>`).join('');
  let f = '';
  switch (e.g) {
    case 'lavage': f = '<path d="M3.5 8.5l1.8 10h13.4l1.8-10"/><path d="M3.5 8.5c1.4 1.3 2.8 1.3 4.2 0s2.8-1.3 4.3 0 2.8 1.3 4.2 0 2.8-1.3 4.3 0"/>'
      + (e.main ? '<path d="M10 13.5v-2.2a.9.9 0 0 1 1.8 0V13m0-1.6a.9.9 0 0 1 1.8 0v1.8m0-1a.9.9 0 0 1 1.8.2v2.2c0 1.5-1.2 2.6-2.7 2.6h-.6c-1 0-1.8-.5-2.3-1.3l-1.2-2"/>' : pts(e.pts, 14))
      + (e.trait ? '<path d="M5 21h14"/>' : ''); break;
    case 'javel': f = '<path d="M12 4l9 15.5H3z"/>' + (e.bandes ? '<path d="M10 9l-3.5 8M14 9l-3.5 8"/>' : ''); break;
    case 'sechage': f = '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/>'
      + (e.plat ? '<path d="M7 12h10"/>' : e.corde ? '<path d="M7 8c1.6 2.4 8.4 2.4 10 0M12 9.8V17"/>' : e.ombre ? '<path d="M3.5 9l5.5-5.5M3.5 13L13 3.5"/><path d="M12 9v7"/>'
        : '<circle cx="12" cy="12" r="5.5"/>' + pts(e.pts, 12)); break;
    case 'repassage': f = '<path d="M4 17.5h16c0-4.5-2.6-8-7-8H8.5"/><path d="M4 17.5c.4-3.5 2.4-6.5 5.5-8"/>' + pts(e.pts, 14.5); break;
    case 'sec': f = '<circle cx="12" cy="12" r="8.5"/>' + (e.lettre ? `<text x="12" y="15.6" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor" stroke="none" font-family="sans-serif">${e.lettre}</text>` : ''); break;
    default: f = '<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/>';
  }
  if (e.x) f += '<path d="M4 4l16 16M20 4L4 20"/>';
  return `<svg class="sz-ent-ico" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${f}</svg>`;
}
function szEntretienDe(p) {
  const e = (p && p.entretien && typeof p.entretien === 'object') ? p.entretien : {};
  const pris = new Set(Array.isArray(e.codes) ? e.codes.map(String) : []);
  return { consignes: SZ_ENTRETIEN.filter((c) => pris.has(c.k)), autre: String(e.autre || '').trim(), composition: String(e.composition || '').trim() };
}
const SZ_ENTRETIEN = [
  { k: 'lav_froid',     g: 'lavage', pts: 1, fr: 'Laver à la machine à l’eau froide', en: 'Machine wash cold' },
  { k: 'lav_30',        g: 'lavage', pts: 2, fr: 'Laver à la machine à 30 °C au plus', en: 'Machine wash at 30 °C (86 °F) max' },
  { k: 'lav_delicat',   g: 'lavage', pts: 1, trait: 1, fr: 'Cycle délicat', en: 'Gentle cycle' },
  { k: 'lav_main',      g: 'lavage', main: 1, fr: 'Laver à la main à l’eau froide', en: 'Hand wash cold' },
  { k: 'lav_couleurs',  g: 'lavage', fr: 'Laver avec des couleurs semblables', en: 'Wash with similar colours' },
  { k: 'lav_envers',    g: 'lavage', fr: 'Laver à l’envers', en: 'Wash inside out' },
  { k: 'lav_sac',       g: 'lavage', fr: 'Laver dans un sac à lessive en filet', en: 'Wash in a mesh laundry bag' },
  { k: 'lav_separe',    g: 'lavage', fr: 'Laver séparément les premières fois', en: 'Wash separately the first few times' },
  { k: 'pas_lavage',    g: 'lavage', x: 1, fr: 'Ne pas laver', en: 'Do not wash' },
  { k: 'pas_javel',     g: 'javel', x: 1, fr: 'Ne pas utiliser de javellisant', en: 'Do not bleach' },
  { k: 'javel_sans_cl', g: 'javel', bandes: 1, fr: 'Javellisant sans chlore seulement', en: 'Non-chlorine bleach only' },
  { k: 'sech_bas',      g: 'sechage', pts: 1, fr: 'Sécher par culbutage à basse température', en: 'Tumble dry low' },
  { k: 'pas_sech',      g: 'sechage', x: 1, fr: 'Ne pas sécher par culbutage', en: 'Do not tumble dry' },
  { k: 'sech_plat',     g: 'sechage', plat: 1, fr: 'Sécher à plat', en: 'Dry flat' },
  { k: 'sech_suspendu', g: 'sechage', corde: 1, fr: 'Suspendre pour sécher', en: 'Line dry' },
  { k: 'sech_ombre',    g: 'sechage', ombre: 1, fr: 'Sécher à l’ombre', en: 'Dry in the shade' },
  { k: 'pas_tordre',    g: 'sechage', fr: 'Ne pas tordre', en: 'Do not wring' },
  { k: 'rep_bas',       g: 'repassage', pts: 1, fr: 'Repasser à basse température au besoin', en: 'Low iron if needed' },
  { k: 'rep_moyen',     g: 'repassage', pts: 2, fr: 'Repasser à température moyenne', en: 'Iron on medium heat' },
  { k: 'rep_envers',    g: 'repassage', fr: 'Repasser à l’envers', en: 'Iron inside out' },
  { k: 'pas_rep_deco',  g: 'repassage', fr: 'Ne pas repasser les imprimés ni les ornements', en: 'Do not iron prints or embellishments' },
  { k: 'vapeur',        g: 'repassage', fr: 'Défroisser à la vapeur', en: 'Steam to remove wrinkles' },
  { k: 'pas_rep',       g: 'repassage', x: 1, fr: 'Ne pas repasser', en: 'Do not iron' },
  { k: 'sec_ok',        g: 'sec', lettre: 'P', fr: 'Nettoyage à sec permis', en: 'Dry clean' },
  { k: 'sec_seul',      g: 'sec', lettre: 'P', fr: 'Nettoyage à sec seulement', en: 'Dry clean only' },
  { k: 'pas_sec',       g: 'sec', x: 1, fr: 'Ne pas nettoyer à sec', en: 'Do not dry clean' },
  { k: 'pas_assoupl',   g: 'soin', fr: 'Ne pas utiliser d’assouplissant', en: 'Do not use fabric softener' },
  { k: 'detacher',      g: 'soin', fr: 'Détacher localement au besoin', en: 'Spot clean as needed' },
  { k: 'ranger_plie',   g: 'soin', fr: 'Ranger plié pour garder la forme', en: 'Store folded to keep its shape' },
];
function _gtTrouver(g, saisie) {
  const cols = _gtColonnes(g);
  // Écart de chaque rangée : 0 dans la plage, sinon la distance à la plage.
  const ecarts = (g.rows || []).map(row => {
    let tot = 0, depasse = false, lu = 0;
    Object.keys(saisie).forEach(k => {
      if (!cols[k]) return;
      const p = _gtPlage(row[cols[k].i], cols[k].f); if (!p) return; lu++;
      const v = saisie[k];
      if (v < p[0]) tot += p[0] - v; else if (v > p[1]) { tot += v - p[1]; depasse = true; }
    });
    return lu ? { tot, depasse } : null;
  });
  let best = -1;
  ecarts.forEach((x, i) => { if (x && (best < 0 || x.tot < ecarts[best].tot)) best = i; });
  if (best < 0) return null;
  // L'éloignement se juge sur la plage la PLUS PROCHE, avant de monter d'une taille ;
  // une mesure au-delà de la plage retenue : la taille suivante, s'il y en a une.
  const loin = ecarts[best].tot > 6;
  let entre = false;
  if (ecarts[best].tot > 0 && ecarts[best].depasse && ecarts[best + 1]) { best++; entre = true; }
  return { best, loin, entre, nom: String((g.rows[best] || [])[0] || '') };
}
return Object.assign(env.window || {}, { SZ_ENS_TYPE, szEnsembleVoletHtml, szEnsembleN, szEnsembleEtiq, _lookZoneHtml, _pdpMediasDe, _pdpFibreHtml, szEntretienVoletHtml, szEstAccessoire, szDimensionsVoletHtml, szgReglages, pdpMesuresTailleHtml, _pdpInviteMesures, _pdpRappelGuideHtml, _guideIdResolu, _szgEsc, _szgPref, _szgColonnes, _szgCellule, _szgArr, _szgNum, SZG_SYSTEMES, SZG_SYS_DEFAUT, SZ_DIM, SZ_DIM_LIB, szEntretienIco, szEntretienDe, SZ_ENTRETIEN, _gtTrouver });
})();
const { SZ_ENS_TYPE, szEnsembleVoletHtml, szEnsembleN, szEnsembleEtiq, _lookZoneHtml, _pdpMediasDe, _pdpFibreHtml, szEntretienVoletHtml, szEstAccessoire, szDimensionsVoletHtml, szgReglages, pdpMesuresTailleHtml, _pdpInviteMesures, _pdpRappelGuideHtml, _guideIdResolu, _szgEsc, _szgPref, _szgColonnes, _szgCellule, _szgArr, _szgNum, SZG_SYSTEMES, SZG_SYS_DEFAUT, SZ_DIM, SZ_DIM_LIB, szEntretienIco, szEntretienDe, SZ_ENTRETIEN, _gtTrouver } = window;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const endpoint = '/turso-proxy.php';
const upsertPatch = (table, id, champs, attendu, extra) => {
    const p = _upsertPatch0(table, id, champs, attendu, extra);
    // Au journal des verdicts (voir _reliableCall) : « absente » n'est pas un échec — l'écriture complète
    // qui suit y entre à son tour.
    _jvNoter(p.then((r) => !!(r && (r.ok || r.absent || r.conflit)), () => false)); // un conflit n'est pas un refus : chaque appelant le traite et le dit
    return p;
  };
const _upsertPatch0 = async (table, id, champs, attendu, extra) => {
    try {
      await call('upsert', Object.assign({}, extra || {}, { table, id, data: JSON.stringify(champs), patch: true, expect: attendu || null }));
      return { ok: true };
    } catch (e) {
      const corps = (e && e.data) || {};
      if (e && e.status === 409 && corps.error === 'conflict') {
        return { conflit: true, actuel: corps.current || {}, champs: corps.fields || [] };
      }
      // La ligne n'existe pas encore au nuage (produit tout juste créé, jamais
      // poussé) : l'appelant retombe sur l'écriture complète habituelle.
      if (e && e.status === 404) return { absent: true };
      // Le NIP des photos : le motif ET ce qu'il en reste (essais, minutes) — l'écran le dit et redemande.
      if (corps.error && /^photos_nip_/.test(corps.error)) return { ok: false, erreur: corps.error, nip: corps };
      return { ok: false, erreur: (e && e.message) || String(e) };
    }
  };
const groqChat = async ({ messages, model, max_tokens, temperature, signal } = {}) => {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'groq_chat', messages, model, max_tokens, temperature }),
        signal,
      });
      if (!res.ok) return null;
      const d = await res.json();
      return (d && d.ok && typeof d.content === 'string' && d.content) ? d.content : null;
    } catch { return null; }
  };
  let _jvN = 0; const _jv = [];
  const _jvOuverts = new Set(); let _jvCourant = null;
const _jvNoter = (p) => {
    _jvN++; _jv.push({ n: _jvN, p }); if (_jv.length > 400) _jv.splice(0, 200);
    if (_jvCourant && _jvOuverts.has(_jvCourant)) _jvCourant.ps.push(p);
    else _jvOuverts.forEach((j) => j.ps.push(p));
    return p;
  };
const setConfig = (key, value) => _reliableCall('set_config', { key, value }, 'configuration : ' + key);
let _lastListError = '', _lastListErrorData = null;
const lastListError = () => _lastListError;
const marketing = async (action, params) => {
    try { const j = await call('mk', Object.assign({ action }, params || {})); return Object.assign({ ok: true }, j || {}); }
    catch (e) { return Object.assign({}, (e && e.data) || {}, { ok: false, status: (e && e.status) || 0, error: ((e && e.data && e.data.error) || (e && e.message) || 'echec') }); }
  };
return Object.assign({}, env.turso, { setLocalOnly, setConfig, lastListError, marketing, upsertPatch, groqChat });
})();
const DB = (() => {
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const _sanitizeStockVal = v => typeof v === 'number' ? v
    : (v && typeof v === 'object') ? (Number(v.qty ?? v.quantity ?? v.value) || 0)
    : (parseInt(v, 10) || 0);
const _sanitizeStock = stock => {
    if (!stock || typeof stock !== 'object') return {};
    const clean = {};
    Object.keys(stock).forEach(k => { clean[k] = _sanitizeStockVal(stock[k]); });
    return clean;
  };
let _prives = [];
const getProducts    = () => {
    const base = get(keys.products);
    const tous = _prives.length ? base.concat(_prives.filter((x) => !base.some((p) => p.id === x.id))) : base;
    return tous.map(p => p.stock ? { ...p, stock: _sanitizeStock(p.stock) } : p);
  };
const getProductById = (id) => getProducts().find(p => p.id === id);
const productRef = (p) => (p && (p.ref || p.id)) || '';
const productRefById = (id) => { const p = getProductById(id); return p ? productRef(p) : String(id || ''); };
const getProductByRef = (x) => {
    const k = String(x || ''); if (!k) return undefined;
    const ps = getProducts();
    return ps.find(p => p.ref === k) || ps.find(p => p.id === k);
  };
const productIdOf = (x) => { const p = getProductByRef(x); return p ? p.id : String(x || ''); };
const updateProductLocal = (id, data) => {
    const prods = getProducts(); const i = prods.findIndex(p => p.id === id);
    if (i < 0) return null;
    prods[i] = { ...prods[i], ...data };
    TursoDB.setLocalOnly('elg_products', prods);
    return prods[i];
  };
const getOrders      = () => get(keys.orders);
const getOrdersByUser = (uid) => getOrders().filter(o => o.userId === uid);
const _SHIP_DEFAULTS = { freeThreshold: 100, freeThresholdIntl: 150, shippingCost: 14.99, international: false, priorityCost: 0 };
const getShippingConfig = () => {
    try {
      const raw = localStorage.getItem('elg_shipping_cfg');
      const c = raw ? { ..._SHIP_DEFAULTS, ...JSON.parse(raw) } : { ..._SHIP_DEFAULTS };
      delete c.canadaGratuit;
      return c;
    } catch { return { ..._SHIP_DEFAULTS }; }
  };
const canadaToujoursGratuit = () => false;
const getReturnPolicyConfig = () => {
    try {
      const r = JSON.parse(localStorage.getItem('elg_return_address')||'{}');
      let windowDays = parseInt(r.windowDays) || 30;
      if (windowDays % 2 !== 0) windowDays += 1; // garde-fou : toujours un nombre pair
      // ajustementSeuil : nombre minimal de retours « taille incorrecte » orientés
      // avant que la fenêtre Produit propose « taille petit / grand » (défaut 3).
      const ajustementSeuil = Math.max(1, Math.min(50, parseInt(r.ajustementSeuil, 10) || 3));
      /* (8.28.0, sa demande du 2026-11-05) LA PRIME SUR LE CRÉDIT BOUTIQUE : un remboursement versé en crédit vaut
         X % de plus. 0 = aucune (le défaut : donner de l'argent reste SA décision). Le SERVEUR la relit lui-même à la
         création du crédit (rb_ecrire, cs_prime_credit) — ce chiffre-ci ne sert qu'à l'AFFICHER. Borné 0 à 50. */
      const bonusCreditPct = Math.max(0, Math.min(50, parseInt(r.bonusCreditPct, 10) || 0));
      return { windowDays, halfDays: windowDays / 2, splitRefundEnabled: r.splitRefundEnabled !== false, ajustementSeuil, bonusCreditPct };
    } catch { return { windowDays: 30, halfDays: 15, splitRefundEnabled: true, ajustementSeuil: 3, bonusCreditPct: 0 }; }
  };
const getReturnPolicyDays = () => getReturnPolicyConfig().windowDays;
const ETATS_SECONDE_MAIN = { neuf: ['Comme neuf', 'Like new'], tresbon: ['Très bon état', 'Very good'], bon: ['Bon état', 'Good'] };
const getSizeGuides = () => { try { return JSON.parse(localStorage.getItem('elg_size_guides')||'[]'); } catch { return []; } };
const _INV_META_DEFAULTS = () => ({
    sizes: ['XS','S','M','L','XL','XXL','32','34','36','38','40','42','44','TU'],
    genres: [
      { key: 'femme', label: 'Femme', labelEN: 'Women' },
      { key: 'homme', label: 'Homme', labelEN: 'Men' },
      { key: 'enfants', label: 'Enfants', labelEN: 'Kids' },
      { key: 'unisexe', label: 'Unisexe', labelEN: 'Unisex' }
    ],
    ageGroups: [
      { key: 'adulte', label: 'Adulte', labelEN: 'Adult' },
      { key: 'juniors', label: 'Juniors (13-17)', labelEN: 'Juniors (13-17)' },
      { key: 'enfant', label: 'Enfant (3-12)', labelEN: 'Child (3-12)' },
      { key: 'bebe', label: 'Bébé (0-2)', labelEN: 'Baby (0-2)' }
    ],
    styles: [
      { key: 'casual', label: 'Casual', labelEN: 'Casual' },
      { key: 'elegant', label: 'Élégant', labelEN: 'Elegant' },
      { key: 'business', label: 'Business', labelEN: 'Business' },
      { key: 'soiree', label: 'Soirée', labelEN: 'Evening' },
      { key: 'boheme', label: 'Bohème', labelEN: 'Boho' },
      { key: 'sport', label: 'Sport & Active', labelEN: 'Sport & Active' }
    ],
    customColors: {},
    // Code court par couleur (nom minuscule → code, ex. "rouge" → "R") pour les
    // SKU de variante (voir colorCode/variantSku). Vide par défaut : un code est
    // dérivé automatiquement du nom tant qu'aucun n'est défini dans l'éditeur.
    colorCodes: {},
    // Étiquettes produit personnalisées : { key, label (FR), labelEN (EN), color }
    labels: [],
    // Seuil d'alerte de stock par défaut, en unités PAR VARIANTE. Dernier recours :
    // un produit sans seuil et une variante sans exception retombent ici. C'était
    // un 10 écrit en dur dans huit endroits, le même pour une robe et pour un
    // foulard (voir lowStockThreshold).
    lowStockDefault: 10,
    // ── PLAFOND D'URGENCE EN BOUTIQUE ──────────────────────────────────────
    // Le seuil de RÉACHAT et le message « faites vite » ne poursuivent pas le
    // même but : le premier sert à commander (il peut valoir 12 pour un article
    // acheté par la douzaine), le second à dire à une cliente qu'elle risque de
    // manquer la pièce. « Plus que 12 en stock, faites vite » ne presse personne
    // et abîme la confiance. La boutique n'affiche donc l'urgence qu'à partir de
    // ce nombre — le plus PETIT des deux l'emporte (voir showUrgency).
    lowStockShow: 5,
    // ── LIMITE D'ACHAT PAR COMMANDE ────────────────────────────────────────
    // Nombre maximal d'unités d'une MÊME VARIANTE dans une commande, même si
    // le stock est plus grand. C'était un 10 écrit en dur dans cinq endroits
    // de la boutique (fiche produit + panier) — avec 12 en stock, le client ne
    // pouvait pas en prendre plus de 10 et rien ne l'expliquait (2026-08-08).
    // Volontairement CONSERVÉE (elle évite de révéler le stock exact), mais
    // réglable : Inventaire → Attributs produits → Réachat.
    buyMax: 10,
    // Ventes minimales avant qu'un article puisse porter la flamme « en feu ».
    // Le classement seul ne suffit pas : dans une boutique qui démarre, le
    // premier tiers des articles vendus, c'est parfois un article à une vente.
    hotMinSales: 3,
    // Reprises déjà effectuées, pour qu'elles ne rejouent jamais : { clé: true }.
    // Une reprise qui se rejoue, c'est un renommage silencieux de plus.
    migr: {}
  });
let _imBrut = undefined, _imLu = null;
const _invMetaLue = () => {
    let r = null;
    try { r = localStorage.getItem('elg_inv_meta'); } catch (e) { r = null; }
    if (r === _imBrut && _imLu) return _imLu;
    _imBrut = r; _imLu = _invMetaDecoder(r);
    return _imLu;
  };
const getInvMeta = () => {
    const m = _invMetaLue();
    try { return JSON.parse(JSON.stringify(m)); } catch (e) { return _INV_META_DEFAULTS(); }
  };
const _invMetaDecoder = (r) => {
    try {
      const d = _INV_META_DEFAULTS();
      if (!r) return d;
      const m = JSON.parse(r);
      return {
        sizes: Array.isArray(m.sizes) ? m.sizes : d.sizes, sizeGroups: Array.isArray(m.sizeGroups) ? m.sizeGroups : [],
        genres: Array.isArray(m.genres) ? m.genres : d.genres,
        ageGroups: Array.isArray(m.ageGroups) ? m.ageGroups : d.ageGroups,
        styles: Array.isArray(m.styles) ? m.styles : d.styles,
        customColors: (m.customColors && typeof m.customColors === 'object') ? m.customColors : {},
        colorCodes: (m.colorCodes && typeof m.colorCodes === 'object') ? m.colorCodes : {},
        labels: Array.isArray(m.labels) ? m.labels : (d.labels || []),
        // ⚠ TOUT CHAMP ABSENT DE CETTE LISTE EST PERDU au premier enregistrement :
        // getInvMeta recopie champ par champ, l'écran de réglages réenregistre ce
        // qu'il a lu. Un `lowStockDefault` oublié ici serait revenu à 10 tout seul,
        // sans erreur nulle part.
        lowStockDefault: (Number(m.lowStockDefault) >= 0 ? Number(m.lowStockDefault) : d.lowStockDefault),
        lowStockShow: (Number(m.lowStockShow) >= 0 ? Number(m.lowStockShow) : d.lowStockShow),
        buyMax: (Number(m.buyMax) >= 1 ? Math.floor(Number(m.buyMax)) : d.buyMax),
        hotMinSales: (Number(m.hotMinSales) >= 0 ? Number(m.hotMinSales) : d.hotMinSales),
        migr: (m.migr && typeof m.migr === 'object') ? m.migr : {}
      };
    } catch { return _INV_META_DEFAULTS(); }
  };
const _num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };
const lowStockDefault = () => {
    const n = _num(_invMetaLue().lowStockDefault);
    return (n !== null && n >= 0) ? n : 10;
  };
const buyMax = () => {
    const n = _num(_invMetaLue().buyMax);
    return (n !== null && n >= 1) ? Math.floor(n) : 10;
  };
const precoActive = (p) => !!(p && p.precommande && p.precommande.actif);
const precoDate = (p) => {
    const d = precoActive(p) ? String(p.precommande.date || '') : '';
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
  };
const precoDelai = (p) => (precoActive(p) && String(p.precommande.delai || '') === '2-3') ? '2-3' : '';
const stockVariante = (p, key) => Math.max(0, Number(((p && p.stock) || {})[key]) || 0);
const dispoVente = (p, key) => {
    const s = stockVariante(p, key);
    if (s > 0 || !precoActive(p)) return s;
    return Object.prototype.hasOwnProperty.call((p && p.stock) || {}, key) ? buyMax() : 0;
  };
const estPreco = (p, key, qte) => precoActive(p) && stockVariante(p, key) < Math.max(1, Number(qte) || 1);
const precoDateTexte = (p, en) => {
    const d = precoDate(p); if (!d) return '';
    try { return new Date(d + 'T12:00:00').toLocaleDateString(en ? 'en-CA' : 'fr-CA', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; }
  };
let _hotCache = null;
const hotProductIds = () => {
    if (_hotCache) return _hotCache;
    let v = {};
    try { v = JSON.parse(localStorage.getItem('elg_product_sales') || '{}') || {}; } catch { v = {}; }
    const min = (() => { const n = _num(_invMetaLue().hotMinSales); return (n !== null && n >= 0) ? n : 3; })();
    const paires = Object.entries(v).map(([id, n]) => [id, Number(n) || 0])
      .filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    _hotCache = new Set(paires.length < 3 ? []
      : paires.slice(0, Math.ceil(paires.length / 3)).filter(([, n]) => n >= min).map(([id]) => id));
    return _hotCache;
  };
const isHot = (productId) => hotProductIds().has(String(productId));
return Object.assign({}, env.db, { productRef, productRefById, precoActive, updateProductLocal, getInvMeta, isHot, ETATS_SECONDE_MAIN, dispoVente, stockVariante, estPreco, canadaToujoursGratuit, getShippingConfig, precoDateTexte, precoDelai, productIdOf, getReturnPolicyDays, getOrdersByUser, getSizeGuides });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Lang = (() => {
const LANG_KEY  = 'elg_lang';
const CACHE_KEY = 'elg_i18n_cache';
let _lang = localStorage.getItem(LANG_KEY);
const _h = s => {
    let h = 5381;
    for (let i = 0; i < Math.min(s.length, 280); i++) h = ((h << 5) + h) ^ s.charCodeAt(i);
    return (h >>> 0).toString(36);
  };
const _gc = () => { try { return JSON.parse(localStorage.getItem(CACHE_KEY)||'{}'); } catch { return {}; } };
const _pc = c  => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch {} };
const D = {
    // Navigation
    'Boutique':'Shop', 'Vêtements':'Clothing', 'Panier':'Cart', 'Mon compte':'My Account',
    'Connexion':'Sign In', 'Se connecter':'Sign In', 'Déconnexion':'Sign Out',
    'Se déconnecter':'Sign Out', 'Administration':'Administration',
    'Accueil':'Home', 'Rechercher':'Search', 'Recherche':'Search',
    'Retour':'Back', 'Appliqué automatiquement à votre commande':'Applied automatically to your order', 'Voir tout':'View All', 'Bienvenue':'Welcome',

    // Catégories
    'Toutes les collections':'All Collections', 'Toutes':'All', 'Tout':'All',
    'Nouveautés':'New Arrivals', 'Robes':'Dresses', 'Hauts':'Tops',
    'Hauts & Blouses':'Tops & Blouses', 'Pantalons':'Pants',
    'Pantalons & Jeans':'Pants & Jeans', 'Jupes':'Skirts',
    'Manteaux':'Coats', 'Chaussures':'Shoes', 'Accessoires':'Accessories',
    'robes':'dresses', 'hauts':'tops', 'pantalons':'pants',
    'jupes':'skirts', 'manteaux':'coats', 'chaussures':'shoes', 'accessoires':'accessories',

    // Boutique / Produit
    'Ajouter au panier':'Add to Cart', 'En inventaire':'In Stock',
    'En rupture d\'inventaire':'Out of Stock', 'Rupture d\'inventaire':'Out of Stock',
    'Inventaire faible':'Low Stock', 'Épuisé':'Sold Out',
    "M'avertir du retour en inventaire":'Notify me when back in stock',
    'Taille':'Size', 'Tailles':'Sizes', 'Taille unique':'One Size',
    'Couleur':'Color', 'Couleurs':'Colors', 'Couleurs disponibles':'Available Colors',
    'Tailles disponibles':'Available Sizes', 'Quantité':'Quantity',
    'Description':'Description', 'Détails':'Details', 'Composition':'Composition',
    'Entretien':'Care', 'Avis':'Reviews', 'Laisser un avis':'Leave a Review',
    'Votre avis':'Your Review', 'Note':'Rating', 'Envoyer':'Submit',
    'Voir les détails':'View Details', 'Voir le produit':'View Product',
    'Produits similaires':'Similar Products', 'Vous pourriez aimer':'You Might Like',
    'Filtres':'Filters', 'Trier par':'Sort By', 'Pertinence':'Relevance',
    'Prix croissant':'Price: Low to High', 'Prix décroissant':'Price: High to Low',
    'Nouveautés en premier':'Newest First', 'Aucun produit trouvé':'No products found',
    'Résultats':'Results', 'Produit':'Product', 'produit':'product',
    'produits':'products', 'articles':'items', 'Article':'Item', 'article':'item',
    'Catégorie':'Category', 'Prix':'Price', 'Sous-total':'Subtotal', 'Total':'Total',
    'Gratuit':'Free', 'Promotion':'Promotion', 'Promotions':'Promotions',
    'Nouveau':'New', 'Solde':'Sale', 'Populaire':'Popular', 'Exclusif':'Exclusive', 'Vedette':'Featured',
    'Référence':'Reference', 'Choisir une taille':'Choose a size',
    'Choisir une couleur':'Choose a color', 'Guide des tailles':'Size Guide',
    'Guide des Tailles':'Size Guide', 'Guide des tailles':'Size Guide', 'Partager':'Share',
    'Copier le lien':'Copy link', 'Lien copié !':'Link copied!',
    'Voir la collection':'View Collection', 'Découvrir la collection':'Discover the Collection',
    'Voir tous les produits':'View all products', 'Voir la boutique':'Visit Shop',
    "Sélection de la semaine":"This Week's Selection", 'Coups de Coeur':'Our Favorites',
    'Nos univers':'Our Universes', 'Nos Collections':'Our Collections',
    'Toutes les catégories':'All Categories', 'Réinitialiser':'Reset',
    'Réinitialiser les filtres':'Reset Filters', 'Appliquer les filtres':'Apply Filters',
    'Appliquer':'Apply', 'Genre':'Gender', 'Femme':'Women', 'Homme':'Men',
    'Unisexe':'Unisex', "Groupe d'âge":'Age Group', 'Adulte':'Adult',
    'Prix ($ CAD)':'Price (CAD $)', 'Tri':'Sort', 'Par défaut':'Default',
    'Plus récent':'Newest', 'Moins cher':'Cheapest', 'Plus cher':'Most Expensive',
    'Collection':'Collection', 'Collections':'Collections',
    'Retour à la boutique':'Back to Shop', 'Afficher':'Show', 'Masquer':'Hide',
    'Aucun résultat trouvé':'No results found', 'Chargement...':'Loading...',

    // Panier & Commande
    'Mon panier':'My Cart', 'Votre panier':'Your Cart',
    'Votre panier est vide':'Your cart is empty',
    'Découvrez nos collections et ajoutez vos articles favoris.':'Browse our collections and add your favorite items.',
    'Continuer mes achats':'Continue Shopping',
    'Passer à la caisse':'Proceed to Checkout', 'Commander':'Order',
    'Passer la commande':'Place Order', 'Supprimer':'Remove', 'Modifier':'Edit',
    // Paiement hébergé : ce bouton n'enregistre pas la commande, il emmène sur la
    // page de paiement de Square — le libellé doit le dire dans les deux langues.
    'En cliquant sur « Procéder au paiement », vous serez dirigée vers la page de paiement de Square, puis ramenée ici. Votre numéro de carte ne transite jamais par notre site.':
      'When you click “Proceed to payment”, you will be taken to Square’s payment page and then brought back here. Your card number never passes through our site.',
    'Code promo':'Promo Code', 'Code de réduction':'Discount Code',
    'Code de bienvenue':'Welcome Code', 'Carte-cadeau':'Gift Card',
    'Code promo ou carte-cadeau':'Promo code or gift card',
    'Code promo et carte-cadeau déjà appliqués':'Promo code and gift card already applied',
    'Un code promo est déjà appliqué. Retirez-le pour en essayer un autre.':'A promo code is already applied. Remove it to try another one.',
    'Une carte-cadeau est déjà appliquée. Retirez-la pour en essayer une autre.':'A gift card is already applied. Remove it to try another one.',
    'Le code promo a été retiré : non cumulable avec une promotion ou un article en solde.':'The promo code was removed: it cannot be combined with a promotion or an item on sale.',
    'appliqué !':'applied!', 'de crédit appliqué !':'in credit applied!',
    'appliqué via code promo.':'applied via promo code.', 'Code invalide.':'Invalid code.',
    'Connexion requise pour utiliser un crédit.':'Sign in to use store credit.',
    'Code de crédit introuvable.':'Credit code not found.',
    'Ce crédit n\'appartient pas à votre compte.':'This credit does not belong to your account.',
    'Ce crédit est expiré.':'This credit has expired.', 'Ce crédit est épuisé.':'This credit is used up.',
    'Un crédit est déjà appliqué à cette commande.':'A credit is already applied to this order.',
    'Cartes-cadeaux':'Gift Cards', 'Crédit boutique':'Store Credit',
    'TPS':'GST', 'TVQ':'QST', 'Taxes':'Taxes', 'calculées à la caisse':'calculated at checkout',
    'Livraison':'Shipping', 'Livraison gratuite':'Free Shipping',
    'Livraison standard':'Standard Shipping', 'Livraison express':'Express Shipping',
    'Traitement Prioritaire':'Priority Processing', 'Livraison offerte':'Free Delivery',
    'Adresse de livraison':'Shipping Address', 'Prénom':'First Name',
    'Nom':'Last Name', 'Nom de famille':'Last Name', 'Courriel':'Email',
    'Adresse courriel':'Email Address', 'Téléphone':'Phone', 'Adresse':'Address',
    'Rue':'Street', 'Ville':'City', 'Province':'Province', 'Code postal':'Postal Code',
    'Pays':'Country', 'Entreprise':'Company', 'Compagnie':'Company',
    'Notes de commande':'Order Notes', 'Notes':'Notes',
    'Même adresse de facturation':'Same as billing address',
    'Adresse de facturation':'Billing Address', 'Résumé de la commande':'Order Summary',
    'Confirmation de commande':'Order Confirmation', 'Commande confirmée !':'Order Confirmed!',
    'Merci pour votre achat':'Thank you for your purchase',
    'Numéro de commande':'Order Number', 'Numéro de facture':'Invoice Number',
    'Voir ma facture':'View My Invoice', 'Continuer les achats':'Continue Shopping',
    'Voir mes commandes':'View My Orders', 'Paiement':'Payment',
    'Information':'Information', 'Réservation expirée':'Reservation expired',
    'Votre code de réduction':'Your discount code',
    'Non cumulable avec les promotions en cours':'Cannot be combined with current promotions',
    'Expédition prioritaire':'Priority Shipping',

    // Authentification
    'Se connecter':'Sign In', 'Créer un compte':'Create Account',
    'Mot de passe':'Password', 'Confirmer le mot de passe':'Confirm Password',
    'Mot de passe oublié ?':'Forgot Password?', 'Mot de passe oublié':'Forgot Password',
    'Se souvenir de moi':'Remember Me', 'Déjà un compte ?':'Already have an account?',
    'Pas encore de compte ?':'No account yet?', 'Créer votre compte':'Create Your Account',
    'Réinitialiser le mot de passe':'Reset Password', 'Envoyer le code':'Send Code',
    'Code de vérification':'Verification Code', 'Nouveau mot de passe':'New Password',
    'Retour à la connexion':'Back to Sign In', 'Ou':'Or',
    "Entrez l'adresse courriel associée à votre compte.":'Enter the email address associated with your account.',
    'Compte trouvé ✓ — Choisissez votre nouveau mot de passe.':'Account found ✓ — Choose your new password.',
    'Vérification du lien…':'Verifying the link…',
    'CONNEXION PORTAIL CLIENT':'CLIENT PORTAL LOGIN',
    'Accéder à votre compte':'Access Your Account',
    'Entrez le code envoyé à':'Enter the code sent to',

    // Compte
    'Mon profil':'My Profile', 'Mes commandes':'My Orders', 'Mes factures':'My Invoices',
    'Mes adresses':'My Addresses', 'Changer de mot de passe':'Change Password',
    'Historique des commandes':'Order History', 'Commande':'Order', 'Commandes':'Orders',
    'Statut':'Status', 'Date':'Date', 'Montant':'Amount', 'En cours':'In Progress',
    'Confirmée':'Confirmed', 'Expédiée':'Shipped', 'Livrée':'Delivered',
    'Annulée':'Cancelled', 'Retour demandé':'Return Requested',
    'En traitement':'Processing', 'Remboursée':'Refunded',
    'Facture':'Invoice', 'Factures':'Invoices', 'Recommander':'Reorder',
    'Télécharger la facture':'Download Invoice', 'Programme de fidélité':'Loyalty Program',
    'Points':'Points', 'Niveau':'Level', 'Mes points':'My Points',
    'Aucune commande pour le moment.':'No orders yet.', 'Aucune commande':'No orders',
    'Aucune facture':'No invoices',

    // Pied de page
    'Service Client':'Customer Service', 'Contactez-nous':'Contact Us', 'Contact':'Contact',
    'Retours & Échanges':'Returns & Exchanges', 'Mon Compte':'My Account',
    'Newsletter':'Newsletter', 'Offres exclusives et nouveautés':'Exclusive offers and new arrivals',
    "S'abonner":'Subscribe', 'Abonnez-vous':'Subscribe', 'Votre courriel':'Your email',
    'Tous droits réservés.':'All rights reserved.', 'Tous droits réservés':'All rights reserved',
    'Nos engagements':'Our Commitments', 'dès 150 $ au Canada':'on orders over $150 in Canada',
    'Retours faciles':'Easy Returns', 'sous 30 jours':'within 30 days',
    'Paiement sécurisé':'Secure Payment', 'transactions protégées':'protected transactions',
    'Politique de confidentialité':'Privacy Policy', 'Visiter la boutique':'Visit the Shop',
    'Mode féminine contemporaine.':'Contemporary women\'s fashion.',
    'Mode féminine contemporaine':'Contemporary women\'s fashion',

    // Éléments UI communs
    'Enregistrer':'Save', 'Annuler':'Cancel', 'Fermer':'Close', 'Voir les':'View all',
    'Ajouter':'Add', 'Créer':'Create', 'Confirmer':'Confirm',
    'Oui':'Yes', 'Non':'No', 'Suivant':'Next', 'Précédent':'Previous',
    'Charger plus':'Load More', 'Télécharger':'Download',
    'Copier':'Copy', 'Copié !':'Copied!', 'Voir la facture':'View Invoice',
    'Imprimer':'Print', 'Connexion requise':'Sign in required',
    'Continuer':'Continue', 'Commencer':'Get Started', 'Chercher':'Search',
    'Effacer':'Clear', 'Non disponible':'Not Available', 'Indisponible':'Unavailable',
    'En attente':'Pending', 'Sélectionner':'Select', 'Choisir':'Choose',
    'Obligatoire':'Required', 'Optionnel':'Optional',
    'Aucun résultat':'No results', 'Aucun produit':'No products', 'Ignorer':'Skip',

    // Messages de statut
    'Article ajouté au panier':'Item added to cart',
    'Article retiré du panier':'Item removed from cart',
    'Coupon appliqué':'Coupon applied', 'Coupon invalide':'Invalid coupon',
    'Code appliqué !':'Code applied!', 'Code invalide':'Invalid code',
    'Connexion réussie':'Sign in successful', 'Déconnexion réussie':'Signed out successfully',
    'Profil mis à jour':'Profile updated', 'Mot de passe modifié':'Password changed',
    'Configuration enregistrée.':'Configuration saved.',
    'Inscription réussie !':'Successfully signed up!',
    'Merci de votre inscription !':'Thank you for signing up!',

    // Promos / Offres
    'Offre de bienvenue':'Welcome Offer', 'Code de bienvenue':'Welcome Code',
    'Non cumulable':'Cannot be combined', 'Expire le':'Expires',
    'Valable pour 1 commande':'Valid for 1 order',
    "JE M'INSCRIS":'SIGN ME UP', "Je m'inscris":'Sign Me Up', "S'inscrire":'Sign Up',
    "Ignorer l'offre":'Skip the offer',
    'En vous inscrivant, vous acceptez de recevoir nos communications.':'By signing up, you agree to receive our communications.',

    // Contact
    'Nous écrire':'Write to Us', 'Votre nom':'Your Name', 'Votre message':'Your Message',
    'Sujet':'Subject', 'Message':'Message', 'Envoyer le message':'Send Message',
    "Heures d'ouverture":'Business Hours', 'Lundi au vendredi':'Monday to Friday',
    'Fermé':'Closed', 'Nos coordonnées':'Our Contact Info',

    // Facturation
    'Émise le':'Issued on', 'Échéance':'Due Date', 'Client':'Customer', 'Vendeur':'Seller',
    'Qté':'Qty', 'Remise':'Discount', 'Rabais':'Discount',
    'Payée':'Paid', 'Non payée':'Unpaid', 'Partiellement payée':'Partially Paid',

    // Newsletter
    'Infolettre':'Newsletter', 'Abonné avec succès !':'Successfully subscribed!',
    'Déjà abonné(e)':'Already subscribed', 'Se désabonner':'Unsubscribe',
    'Courriel invalide':'Invalid email',

    // Cartes-cadeaux
    'Acheter une carte-cadeau':'Buy a Gift Card', 'Offrir une carte-cadeau':'Give a Gift Card',
    'Solde disponible':'Available Balance', 'Code de la carte':'Card Code',
    'Destinataire':'Recipient', 'Expéditeur':'Sender', 'Message personnel':'Personal Message',
    'Livraison par courriel':'Email Delivery', 'Livraison physique':'Physical Delivery',
    'Choisir un montant':'Choose an Amount', 'Montant personnalisé':'Custom Amount',
    'Acheter':'Buy', 'Offrir':'Give',

    // Témoins (cookies)
    'Témoins de connexion (cookies)':'Cookies',
    'Accepter':'Accept', 'Accepter tout':'Accept All',
    'Continuer sans accepter':'Continue without accepting',

    // Chat en direct
    'Nous sommes en ligne':'We are online', 'Nous sommes hors ligne':'We are offline',
    'Envoyer un message':'Send a message', 'Votre message...':'Your message...',
    'Tapez votre message...':'Type your message...',
    'Tapez votre message ici...':'Type your message here...',
    'Chat en direct':'Live Chat', 'Support':'Support',
    'Hors ligne':'Offline', 'En ligne':'Online',
    'Évaluer cette conversation':'Rate this conversation',
    'Excellent':'Excellent', 'Bien':'Good', 'Passable':'Fair', 'Mauvais':'Poor',
    'Ajouter un commentaire (optionnel)':'Add a comment (optional)',
    "Envoyer l'évaluation":'Submit rating',
    'Nous avons bien reçu votre évaluation. Merci !':'We received your feedback. Thank you!',
    'Démarrer une conversation':'Start a conversation',
    'Laisser un message':'Leave a message', 'Votre message hors ligne':'Your offline message',
    'Fermer le chat':'Close Chat', 'Nouvelle conversation':'New Conversation',
    'Message envoyé':'Message sent', "Erreur d'envoi":'Send error',
    'Je préfère être contacté(e) par':'I prefer to be contacted by',
    'Votre numéro de téléphone':'Your phone number', 'Identification':'Identification',
    'Comment puis-je vous aider ?':'How can I help you?',
    "Comment puis-je vous aider aujourd'hui ?":'How can I help you today?',
    'Connecter avec un agent':'Connect with an agent',
    'Votre nom':'Your Name', 'Votre courriel':'Your email address',
    'Envoyer':'Send',

    // Mois
    'janvier':'January', 'février':'February', 'mars':'March', 'avril':'April',
    'mai':'May', 'juin':'June', 'juillet':'July', 'août':'August',
    'septembre':'September', 'octobre':'October', 'novembre':'November', 'décembre':'December',
    'Janvier':'January', 'Février':'February', 'Mars':'March', 'Avril':'April',
    'Mai':'May', 'Juin':'June', 'Juillet':'July', 'Août':'August',
    'Septembre':'September', 'Octobre':'October', 'Novembre':'November', 'Décembre':'December',

    // Jours
    'lundi':'Monday', 'mardi':'Tuesday', 'mercredi':'Wednesday',
    'jeudi':'Thursday', 'vendredi':'Friday', 'samedi':'Saturday', 'dimanche':'Sunday',
    'Lundi':'Monday', 'Mardi':'Tuesday', 'Mercredi':'Wednesday',
    'Jeudi':'Thursday', 'Vendredi':'Friday', 'Samedi':'Saturday', 'Dimanche':'Sunday',

    // Pages statiques
    'Foire aux questions':'Frequently Asked Questions', 'FAQ':'FAQ',
    'Retours & Échanges':'Returns & Exchanges', 'Politique de retour':'Return Policy',
    "Conditions d'utilisation":'Terms of Use',
    'Page introuvable':'Page Not Found', "Retour à l'accueil":'Back to Home',
    'Module Fidélisation non chargé.':'Loyalty module not loaded.',

    // Fidélité
    'Mes récompenses':'My Rewards', 'Gagner des points':'Earn Points',
    'Utiliser mes points':'Redeem Points',
    'Bronze':'Bronze', 'Argent':'Silver', 'Or':'Gold', 'Platine':'Platinum',

    // Onglets compte (avec icônes — clés sans emoji aussi)
    'Commandes':'Orders', 'Factures':'Invoices', 'État de compte':'Account Statement',
    'Profil':'Profile',
    '📦 Commandes':'📦 Orders', '📄 Factures':'📄 Invoices',
    '📊 État de compte':'📊 Account Statement', '👤 Profil':'👤 Profile',
    '🚪 Déconnexion':'🚪 Sign Out',

    // Boutons d'action compte
    '↩ Retour':'↩ Return', 'Demande de retour':'Return Request',
    'Retour demandé':'Return Requested', 'Remboursé':'Refunded',
    'Soumettre la demande':'Submit Request',
    'Motif du retour':'Return Reason',
    'Articles à retourner':'Items to Return',
    'Taille incorrecte':'Wrong Size', 'Ne correspond pas à la description':'Does Not Match Description',
    'Article défectueux':'Defective Item', "Changement d'avis":'Change of Mind',
    'Mauvaise couleur':'Wrong Color', 'Autre':'Other',
    '✅ Livré le':'✅ Delivered on',
    'Livré le':'Delivered on',

    // Statuts de commande
    'En attente':'Pending', 'Confirmée':'Confirmed', 'Expédiée':'Shipped',
    'Livrée':'Delivered', 'Annulée':'Cancelled', 'En traitement':'Processing',
    'Retour demandé':'Return Requested',

    // Tableau commandes
    'Commande':'Order', 'Articles':'Items', 'Suivi':'Tracking',
    'Mes commandes':'My Orders', 'Aucune commande':'No orders',

    // Navigation avec icônes
    '🔍':'🔍', 'Recherche…':'Search…',
    'Toutes les collections':'All Collections',
    'Hauts & Blouses':'Tops & Blouses',
    'Pantalons & Jeans':'Pants & Jeans',

    // Widget bienvenue
    'OBTENEZ':'GET', 'DE RABAIS':'OFF',
    "JE M'INSCRIS":'SIGN ME UP',
    "Ignorer l'offre":'Skip Offer',

    // Pied de page complet
    'Boutique':'Shop', 'Service Client':'Customer Service',
    // Pied de page refait (2026-10-06)
    'Aide':'Help', 'Mes favoris':'My favourites', 'Cabine d’essayage':'Fitting room', 'Soldes':'Sale', 'Recevoir mon code':'Get my code',
    'Retours et échanges':'Returns & exchanges', 'Nous joindre':'Contact us',
    'Mon Compte':'My Account', 'Newsletter':'Newsletter',
    'Offres exclusives et nouveautés':'Exclusive offers and new arrivals',
    "S'abonner":'Subscribe',
    'Livraison offerte':'Free Delivery', 'dès 150 $ au Canada':'on orders over $150 in Canada',
    'Retours faciles':'Easy Returns', 'sous 30 jours':'within 30 days',
    'Paiement sécurisé':'Secure Payment', 'transactions protégées':'protected transactions',
    'Tous droits réservés.':'All rights reserved.',

    // Chat
    '💬 Chat en direct':'💬 Live Chat',
    'Nous sommes en ligne !':'We are online!',
    'Nous sommes hors ligne':'We are offline',
    'Envoyer un message hors ligne':'Leave an offline message',
    'Votre prénom':'Your first name', 'Votre courriel':'Your email',
    'Votre message':'Your message', 'Envoyer':'Send',
    'Fermer le chat':'Close chat',

    // Formulaires / général
    'Obligatoire':'Required', 'Optionnel':'Optional ()',
    'Votre nom complet':'Your full name',
    'Entrez votre adresse courriel':'Enter your email address',
    "Entrez le code envoyé à votre courriel":'Enter the code sent to your email',
    'Nouveau mot de passe':'New password',
    'Confirmer le mot de passe':'Confirm password',

    // Promotions
    'Promotions en cours':'Current Promotions',
    'Code utilisé':'Code used', 'Code expiré':'Code expired',
    'Valable sur toute la boutique':'Valid sitewide',
    'Première commande seulement':'First order only',

    // Panier (clés manquantes)
    'Mon Panier':'My Cart', 'Récapitulatif':'Summary',
    'Gratuite':'Free', 'Retirer':'Remove',
    'ÉPUISÉ':'OUT OF STOCK',
    'Réservation valide':'Reservation valid',
    "Passé ce délai l'inventaire est libéré, mais votre panier reste intact.":'After this time the inventory is released, but your cart remains intact.',
    'Réservation expirée — inventaire non garanti':'Reservation expired — inventory not guaranteed',
    "L'inventaire sera vérifié à nouveau lors de la confirmation de la commande.":'Inventory will be verified again at order confirmation.',
    'Retirer les articles épuisés':'Remove out-of-stock items',
    'Offre spéciale':'Special Offer',
    'Plus que':'Only', 'pour la livraison gratuite !':'more for free shipping!',
    'TPS (5%)':'GST (5%)', 'TVQ (9.975%)':'QST (9.975%)',
    'Paiement 100% sécurisé':'100% Secure Payment',

    // Caisse
    'Finaliser la commande':'Checkout',
    'Confirmation':'Confirmation',
    'Informations de livraison':'Shipping Information',
    "Commander en tant qu'invité":'Continue as Guest',
    'Achat pour une entreprise':'Business purchase',
    "Nom de l'entreprise":'Company name',
    'Province / État / Région':'Province / State / Region',
    'Commencez à taper votre adresse…':'Start typing your address…',
    'Enregistrer cette adresse dans mon profil':'Save this address to my profile',
    'Notes de commande':'Order Notes',
    'Instructions spéciales de livraison...':'Special delivery instructions...',
    'Votre commande est traitée en priorité, ce qui peut mener à une livraison plus rapide.':'Your order is processed first, which may result in faster delivery.',
    'SSL sécurisé':'Secure SSL',
    "Adresse de facturation identique à l'adresse de livraison":'Billing address same as shipping',
    'Adresse de facturation':'Billing Address',
    'Enregistrer cette adresse de facturation dans mon profil':'Save billing address to my profile',
    'Numéro de carte':'Card Number',
    "Date d'expiration":'Expiry Date',
    'Code de sécurité':'Security Code',
    'Enregistrer cette carte pour mes prochaines commandes':'Save this card for future orders',
    'Votre commande':'Your Order',
    'Crédit boutique disponible':'Store credit available',
    'Appliquer tout':'Apply all',
    'Transaction sécurisée via Square':'Secure transaction via Square',
    'Transaction sécurisée via Square — crédit & débit acceptés':'Secure transaction via Square — credit & debit accepted',
    'BIENVENUE10 ou CRD-…':'WELCOME10 or CRD-…',
    'Réservation':'Reservation',
    'Total à payer':'Total Due',
    'Crédit boutique':'Store Credit',

    // Héro par défaut
    'Nouvelle Collection Printemps 2024':'New Spring 2024 Collection',
    "L'élégance au quotidien":'Everyday Elegance',
    "L'Élégance Authentique":'Authentic Elegance',
    'Nouvelle Collection':'New Collection',
    'Nouvelle diapo':'New Slide',
    'Découvrir':'Discover', 'Découvrir →':'Discover →',
    'Voir toute la collection':'View the Full Collection',
    'Voir tous les articles':'View All Items',

    // Sections boutique
    'De la même collection':'From the Same Collection',
    'Vous aimerez aussi':'You Might Also Like',
    'Collections à venir':'Collections Coming Soon',
    'Magasiner maintenant':'Shop Now',
    'Commande de 150 $ et plus':'Orders of $150+',
    'Livraison gratuite partout au Canada. Retours faciles sous 30 jours. Paiement sécurisé.':'Free shipping across Canada. Returns accepted within 30 days (see conditions). Secure payment.',
    'Livraison gratuite partout au Canada. Retour possible sur 30 jours (voir conditions). Paiement sécurisé.':'Free shipping across Canada. Returns accepted within 30 days (see conditions). Secure payment.',
    'Sélection de la semaine':"This Week's Selection",
    'Coups de Coeur':'Our Favorites',
    'Nos univers':'Our Universes',
    'Nos Collections':'Our Collections',

    // Filtres / étiquettes boutique
    'Robes':'Dresses', 'Hauts':'Tops', 'Pantalons':'Pants',
    'Jupes':'Skirts', 'Manteaux':'Coats', 'Chaussures':'Shoes',
    'Hauts & Blouses':'Tops & Blouses', 'Pantalons & Jeans':'Pants & Jeans',
    'Manteaux & Vestes':'Coats & Jackets',

    // Étiquettes produit / badge (incl. variantes MAJUSCULES des badges promo)
    'Nouveau':'New', 'Vedette':'Featured', 'Solde':'Sale', 'Populaire':'Popular',
    'Rupture':'Out of Stock',
    'NOUVEAU':'NEW', 'SOLDE':'SALE', 'SOLDES':'SALE', 'VEDETTE':'FEATURED', 'POPULAIRE':'POPULAR', 'EXCLUSIF':'EXCLUSIVE', 'PROMO':'PROMO', 'LIQUIDATION':'CLEARANCE',

    // Navigation
    'Accueil':'Home', 'Boutique':'Shop',
    'Nouveautés':'New Arrivals', 'Promotions':'Promotions',
    'Cartes cadeaux':'Gift Cards',
    'Mon profil':'My Profile',

    // Témoins (cookies)
    'Ce site utilise des':'This site uses',
    'pour mémoriser votre panier':'to remember your cart',

    // Admin — produits
    'Ajouter un produit':'Add a Product', 'Nouveau produit':'New Product',
    'Modifier le produit':'Edit Product', 'Supprimer le produit':'Delete Product',
    'Nom du produit':'Product Name', 'Description du produit':'Product Description',
    'Prix de vente':'Sale Price', 'Prix régulier':'Regular Price',
    'Catégorie':'Category', 'Inventaire':'Stock', 'Actif':'Active', 'Inactif':'Inactive',
    'Mis en avant':'Featured', 'Image du produit':'Product Image',
    'Gestion des produits':'Product Management', 'Liste des produits':'Product List',
    'Enregistrer le produit':'Save Product',
    'Aucun produit':'No Products',
    'Voir le produit en boutique':'View Product in Shop',

    // Admin — commandes
    'Gestion des commandes':'Order Management', 'Liste des commandes':'Order List',
    'Détails de la commande':'Order Details', 'Mettre à jour le statut':'Update Status',
    'Numéro de suivi':'Tracking Number', 'Notes administrateur':'Admin Notes',
    'Envoyer une notification':'Send Notification',
    'Marquer comme expédiée':'Mark as Shipped',
    'Marquer comme livrée':'Mark as Delivered',

    // Admin — clients
    'Gestion des clients':'Customer Management', 'Liste des clients':'Customer List',
    'Détails du client':'Customer Details',
    'Historique des achats':'Purchase History',
    'Créé le':'Created on', 'Dernière connexion':'Last Login',

    // Admin — général
    'Tableau de bord':'Dashboard', 'Paramètres':'Settings',
    'Configuration':'Configuration', 'Aperçu':'Overview',
    'Statistiques':'Statistics', 'Rapports':'Reports',
    'Enregistrer les modifications':'Save Changes',
    'Réinitialiser':'Reset', 'Exporter':'Export', 'Importer':'Import',
    'Rechercher...':'Search...', 'Filtrer':'Filter',
    'Aucun résultat':'No results', 'Chargement':'Loading',
    'Erreur':'Error', 'Succès':'Success', 'Avertissement':'Warning',
    'Confirmation requise':'Confirmation Required',
    'Cette action est irréversible.':'This action cannot be undone.',
    'Êtes-vous sûr ?':'Are you sure?',

    // Admin — boutique / homepage
    'Page d\'accueil':'Home Page', 'Sections de la page d\'accueil':'Home Page Sections',
    'Modifier le contenu':'Edit Content', 'Aperçu boutique →':'Shop Preview →',
    'Réinitialiser':'Reset', 'Ordre et visibilité':'Order & Visibility',
    'Diaporama plein écran':'Full-Screen Slideshow', 'Grille des catégories':'Category Grid',
    'Produits mis en avant':'Featured Products', 'Cartes des collections actives':'Active Collection Cards',
    'Bannière bas de page avec CTA':'Footer Banner with CTA',

    // Admin — navigation
    'Éléments du menu':'Menu Items', 'Ajouter un élément':'Add Item',
    'Sous-menu':'Submenu', 'Lien personnalisé':'Custom Link',

    // Admin — facturation
    'Gestion des factures':'Invoice Management', 'Créer une facture':'Create Invoice',
    'Facture payée':'Paid Invoice', 'Facture en attente':'Pending Invoice',

    // Boutique — pages statiques
    'Toute la Collection':'All Collections',
    'Livraison offerte':'Free Delivery', 'Commande de 150 $ et plus':'Orders of $150+',

    // Auth — formulaires login
    'Adresse courriel':'Email Address', 'Bienvenue !':'Welcome!',
    'Connectez-vous à votre compte':'Sign in to your account',
    'Créez votre compte':'Create your account',
    'Nom':'Last Name', 'Prénom':'First Name',

    // Compte client — profil
    'Informations personnelles':'Personal Information',
    'Modifier le mot de passe':'Change Password',
    "L'adresse courriel ne peut pas être modifiée ici.":'Email address cannot be changed here.',
    "Votre profil a été mis à jour.":'Your profile has been updated.',
    'Adresse de livraison préférée':'Preferred Shipping Address',
    'Aucune adresse enregistrée.':'No saved address.',
    'Enregistrer le profil':'Save Profile',

    // Compte client — commandes table
    'Articles':'Items', 'Commande':'Order', 'Suivi':'Tracking',
    'Vous n\'avez pas encore passé de commande.':'You haven\'t placed any orders yet.',
    'Découvrir la boutique':'Discover the Shop',
    '↩ Retour (30 j)':'↩ Return (30 d)',
    'Facture':'Invoice',
    'article':'item', 'articles':'items',

    // Retours
    'Demande de retour envoyée.':'Return request submitted.',
    'Initier un retour':'Initiate a Return',
    'Faire une demande de retour':'Submit a Return Request',
    'Connectez-vous à votre compte pour initier un retour.':'Sign in to your account to initiate a return.',
    'Retour à la boutique':'Back to Shop',
    'Retrouvez vos commandes dans votre compte et cliquez sur « Retour ».':'Find your orders in your account and click "Return".',

    // FAQ / Contact
    'Foire aux questions':'Frequently Asked Questions',
    'Posez-nous votre question':'Ask us your question',
    'Formulaire de contact':'Contact Form',
    'Envoyez-nous un message':'Send us a message',
    'Heures d\'ouverture':'Business Hours',

    // Recherche
    'Rechercher produits, collections…':'Search products, collections…',
    'Résultats de recherche':'Search Results',
    'Aucun produit ne correspond à votre recherche.':'No products match your search.',
    'Essayez d\'autres termes.':'Try other terms.',

    // Divers visibles
    'Voir plus':'View More', 'Voir moins':'View Less',
    'Fermer':'Close', 'Ouvrir':'Open',
    'Copier le code':'Copy Code',
    '30 j':'30 d',
    'Retour en cours':'Return pending',
    // Recherche, badges et titres de politiques restés en français (2026-10-07).
    'En solde':'On sale', 'Nouveauté':'New', 'Produits':'Products', 'Vente finale':'Final sale', 'résultats':'results', 'Voir tous les résultats':'See all results', 'Rechercher…':'Search…', 'Expédition & Livraison':'Shipping & Delivery', 'Conditions d\'utilisation des codes promotionnels':'Promotional Code Terms of Use',
    // Statuts de commande et onglet du compte restés en français en anglais (2026-10-07).
    'En préparation':'Preparing', 'Vérification':'Verification', 'En livraison':'Shipping', 'Vie privée':'Privacy',
    'Mes retours':'My Returns',
    'Vous n\'avez pas encore passé de commande.':'You haven\'t placed any orders yet.',
    'Découvrir la boutique':'Discover the Shop',
    'Livraison gratuite partout au Canada':'Free shipping across Canada',
    'Partager sur':'Share on',
    'Haut de page':'Back to Top',

    // Formulaires — placeholders et hints
    'Laisser vide pour conserver':'Leave blank to keep current',
    'Répéter le nouveau mot de passe':'Repeat new password',
    'Les mots de passe ne correspondent pas.':'Passwords do not match.',
    'Profil mis à jour et synchronisé !':'Profile updated!',
    'Enregistrement…':'Saving…',

    // Recherche
    'Aucun résultat pour':'No results for',
    'Voir tous les résultats pour':'View all results for',

    // Pages d'erreur
    'Page introuvable':'Page Not Found',
    "Cette page n'existe pas ou a été supprimée.":'This page does not exist or has been deleted.',

    // Divers
    'Enregistrer les modifications':'Save Changes',
    'Informations personnelles':'Personal Information',
    'Adresse de livraison préférée':'Preferred Shipping Address',
    "L'adresse courriel ne peut pas être modifiée ici.":'Email address cannot be changed here.',

    // Retours — service pages
    'Demande de retour soumise. Nous vous contacterons sous 2 jours ouvrables.':'Return request submitted. We will contact you within 2 business days.',
    'Vous devez être connecté pour initier un retour.':'You must be signed in to initiate a return.',
    'Votre satisfaction est notre priorité.':'Your satisfaction is our priority.',
    'Vous n\'avez pas trouvé votre réponse ?':'Didn\'t find your answer?',
    'Aucune question enregistrée pour l\'instant.':'No questions have been added yet.',

    // Collections — admin save-time auto-translate
    'Collections':'Collections',

    // Couleurs (noms français → anglais)
    'rouge':'red', 'bleu':'blue', 'noir':'black', 'blanc':'white',
    'rose':'pink', 'vert':'green', 'jaune':'yellow', 'gris':'grey',
    'beige':'beige', 'violet':'purple', 'marine':'navy', 'bordeaux':'burgundy',
    'turquoise':'turquoise', 'camel':'camel', 'ivoire':'ivory', 'crème':'cream',
    'nude':'nude', 'orange':'orange', 'corail':'coral', 'terracotta':'terracotta',
    'kaki':'khaki', 'olive':'olive', 'taupe':'taupe', 'chocolat':'chocolate',
    'cognac':'cognac', 'prune':'plum', 'lavande':'lavender', 'lilas':'lilac',
    'émeraude':'emerald', 'menthe':'mint', 'pêche':'peach', 'saumon':'salmon',
    'fuchsia':'fuchsia', 'moutarde':'mustard', 'rouille':'rust',
    'rouge vif':'bright red', 'bleu marine':'navy blue', 'rose poudré':'powder pink',
    'blanc cassé':'off-white', 'gris anthracite':'dark grey', 'vert kaki':'khaki green',
    'bleu ciel':'sky blue', 'rouge bordeaux':'burgundy red', 'rose gold':'rose gold',
    'bleu nuit':'midnight blue', 'gris perle':'pearl grey', 'multicolore':'multicolour',
    'bleu denim':'denim blue', 'bleu royal':'royal blue', 'gris chiné':'heather grey',
    'gris clair':'light grey', 'gris foncé':'dark grey', 'gris souris':'mouse grey',
    'bleu pétrole':'petrol blue', 'bleu glacier':'glacier blue', 'vert foncé':'dark green',
    'sauge':'sage', 'pistache':'pistachio', 'forêt':'forest', 'mousse':'moss',

    // Page produit — libellés
    '* Les couleurs peuvent légèrement varier entre l\'affichage en ligne et l\'article original.':'* Colors may slightly vary between online display and the actual item.',
    'Non inventorié':'Not Inventoried',
    'Plus que':'Only',
    'en inventaire':'in stock',
    '✦ Sauvegarder pour un look':'✦ Save for a look',
    '✓ Sauvegardé · Parcourez la boutique pour combiner':'✓ Saved · Browse the shop to combine',
    'Remplacer l\'article sauvegardé':'Replace saved item',
    'Créer un look avec':'Create a look with',
    '+ Panier':'+ Cart',

    // Filtres boutique
    'Aucun article trouvé':'No items found',
    'Essayez d\'autres filtres ou termes de recherche.':'Try different filters or search terms.',
    'Voir tous les articles':'View all items',
    'Nom A-Z':'Name A-Z',
    'Enfants':'Children', 'Bébé (0-2)':'Baby (0-2)',
    'Juniors (13-17)':'Juniors (13-17)', 'Enfant (3-12)':'Children (3-12)',
    'Élégant':'Elegant', 'Soirée':'Evening', 'Bohème':'Bohemian',
    'Tous':'All',

    // Badges confiance produit
    'Livraison gratuite dès 150 $':'Free shipping on $150+',
    'Retours gratuits sous 30 jours':'Free returns within 30 days',
    'Retour non autorisé pour ce produit':'Returns not accepted for this product',
    'Les retours ne sont pas acceptés pour cet article.':'Returns are not accepted for this item.',
    'VENTE FINALE':'FINAL SALE',
    'LIQUIDATION':'CLEARANCE',
    'Emballage éco-responsable':'Eco-friendly packaging',

    // Filtres photo produit
    'Doux':'Soft', 'Vif':'Vivid', 'Chaud':'Warm', 'Frais':'Cool', 'N&B':'B&W',

    // Salutations
    'Bonjour':'Hello',

    // Relevé de compte — billing
    'Résumé du compte':'Account Summary',
    'Total facturé':'Total Billed',
    'Total payé':'Total Paid',
    'Solde dû':'Balance Due',
    'Imprimer l\'état de compte':'Print Account Statement',
    '💳 Crédits boutique':'💳 Store Credits',
    '💳 Vos crédits boutique actifs':'💳 Your Active Store Credits',
    'utilisables à l\'achat':'usable at checkout',
    'expire le':'expires on',
    'Ces crédits s\'appliquent automatiquement lors de votre prochain achat.':'These credits apply automatically on your next purchase.',
    'Aucune facture':'No invoices',
    'Vos factures apparaîtront ici après vos achats.':'Your invoices will appear here after your purchases.',
    'Mes Factures':'My Invoices',
    'Voir':'View',
    'Non payée':'Unpaid', 'Payée':'Paid', 'En retard':'Overdue',
    'Commande démo':'Demo Order',
    'Facturé à':'Billed To', 'Livré à':'Shipped To',
    'Émise:':'Issued:', 'Échéance:':'Due:', 'Payée le:':'Paid on:',
    'Commande:':'Order:', 'Facture':'Invoice',
    '✓ PAYÉE':'✓ PAID', '⚠ EN RETARD':'⚠ OVERDUE', '⏳ EN ATTENTE DE PAIEMENT':'⏳ AWAITING PAYMENT',
    '🎭 COMMANDE DÉMO':'🎭 DEMO ORDER',

    // Widget newsletter offre
    '10% DE RABAIS!':'10% OFF!',
    'DE RABAIS!':'OFF!',
    'Inscrivez-vous à notre infolettre et recevez votre rabais de bienvenue sur votre première commande !':'Subscribe to our newsletter and receive your welcome discount on your first order!',
    'Entrez votre adresse courriel':'Enter your email address',
    'Vous êtes déjà inscrit(e) !':'You\'re already subscribed!',
    'Vous bénéficiez déjà de notre infolettre et de toutes nos offres exclusives.':'You already benefit from our newsletter and all our exclusive offers.',
    'Votre code vous a été envoyé par courriel.':'Your code has been sent to you by email.',
    'Votre code de bienvenue :':'Your welcome code:',
    'Valable pour 1 commande · Expire le':'Valid for 1 order · Expires',
    '· Non cumulable':'· Cannot be combined',

    // Guide des tailles — en-têtes de tableau
    'Taille':'Size', 'Buste (cm)':'Bust (cm)', 'Taille (cm)':'Waist (cm)', 'Hanches (cm)':'Hips (cm)',
    'Tour de taille (cm)':'Waist (cm)', 'Tour de hanches (cm)':'Hips (cm)',
    'Hauts, Blouses & Robes':'Tops, Blouses & Dresses', 'Pantalons & Jupes':'Pants & Skirts',
    'Guide des Tailles':'Size Guide', 'Trouvez la taille parfaite pour vous':'Find your perfect size',
    // Pages de service — titres et sous-titres par défaut
    'Foire aux questions':'Frequently Asked Questions',
    'Trouvez rapidement les réponses à vos questions.':'Quickly find the answers to your questions.',
    'Contactez-nous':'Contact us', 'Notre équipe est à votre disposition':'Our team is here for you',
    'Retours & Échanges':'Returns & Exchanges', 'Votre satisfaction est notre priorité':'Your satisfaction is our priority',
    // Pied de page de la boutique
    'Toutes les collections':'All collections', 'Hauts & Blouses':'Tops & Blouses',
    'Pantalons & Jeans':'Pants & Jeans',
    'Service Client':'Customer Service', 'Retours & Échanges':'Returns & Exchanges',
    'Nos politiques':'Our Policies',
    'Guide des Tailles':'Size Guide', 'Mon Compte':'My Account',
    'Mes commandes':'My orders', 'Créer un compte':'Create an account',
    'Nos engagements':'Our commitments', 'Livraison offerte':'Free shipping',
    'dès 150 $ au Canada':'on orders over $150 in Canada',
    'Retours faciles':'Easy returns', 'sous 30 jours':'within 30 days',
    'Paiement sécurisé':'Secure payment', 'transactions protégées':'protected transactions',

    // Brand slogans (navbar tagline)
    'ÉLÉGANCE · RAFFINEMENT · STYLE':'ELEGANCE · REFINEMENT · STYLE',
    'RAFFINEMENT · STYLE':'REFINEMENT · STYLE',
    'STYLE · RAFFINEMENT · ÉLÉGANCE':'STYLE · REFINEMENT · ELEGANCE',

    // Section eyebrows (homepage blocks)
    'EXPLORER PAR CATÉGORIE':'EXPLORE BY CATEGORY',
    'Explorer par catégorie':'Explore by category',
    'NOUVELLE COLLECTION':'NEW COLLECTION',
    'Nouvelle collection':'New collection',
    'NOUVELLE COLLECTION 2025':'NEW COLLECTION 2025',
    'NOUVELLE COLLECTION 2026':'NEW COLLECTION 2026',
    'NOUVELLE COLLECTION 2027':'NEW COLLECTION 2027',
    'NOS COLLECTIONS':'OUR COLLECTIONS',
    'COLLECTIONS':'COLLECTIONS',
    'SÉLECTION DE LA SEMAINE':"THIS WEEK'S SELECTION",
    'NOS UNIVERS':'OUR UNIVERSES',
    'LIVRAISON OFFERTE':'FREE DELIVERY',
    'COUP DE CŒUR':'OUR FAVORITES',
    'COUPS DE CŒUR':'OUR FAVORITES',
    'Nos univers':'Our Universes',
    // Common hero CTAs
    'Voir les robes':'Shop dresses', 'Explorer les robes':'Shop dresses',
    'Voir les hauts':'Shop tops', 'Explorer les hauts':'Shop tops',
    'Voir les manteaux':'Shop coats', 'Explorer les manteaux':'Shop coats',
    'Voir les pantalons':'Shop pants', 'Explorer les pantalons':'Shop pants',
    'Voir les jupes':'Shop skirts', 'Explorer les jupes':'Shop skirts',
    'Voir les chaussures':'Shop shoes', 'Explorer les chaussures':'Shop shoes',
    'Voir les accessoires':'Shop accessories', 'Explorer les accessoires':'Shop accessories',
    'Voir la collection':'View the collection', 'Explorer la collection':'Explore the collection',
    'Voir les nouveautés':'Shop new arrivals', 'Explorer les nouveautés':'Shop new arrivals',
    'Voir les soldes':'Shop sale', 'Explorer les soldes':'Shop sale',
    'Magasiner maintenant':'Shop now', 'En savoir plus':'Learn more',

    // Couleurs composées supplémentaires
    'vert forêt':'forest green', 'vert olive':'olive green', 'vert sauge':'sage green',
    'vert menthe':'mint green', 'vert émeraude':'emerald green', 'vert pistache':'pistachio green',
    'rouge cerise':'cherry red', 'rouge framboise':'raspberry red', 'rouge tomate':'tomato red',
    'rose pâle':'pale pink', 'rose bonbon':'candy pink', 'rose nude':'nude pink',
    'jaune soleil':'sun yellow', 'jaune pâle':'pale yellow', 'jaune moutarde':'mustard yellow',
    'gris argenté':'silver grey', 'gris béton':'concrete grey',
    'bleu lavande':'lavender blue', 'bleu turquoise':'turquoise blue',
    'blanc pur':'pure white', 'noir intense':'intense black', 'noir mat':'matte black',
    'brun':'brown', 'brun chocolat':'chocolate brown', 'brun noisette':'hazelnut brown',
    'argent':'silver', 'or':'gold', 'bronze':'bronze', 'cuivre':'copper',
    'floral':'floral', 'imprimé':'printed', 'rayé':'striped', 'à carreaux':'plaid',
    'léopard':'leopard', 'zébré':'zebra', 'camouflage':'camouflage',

    // ── Mots/fragments dynamiques pour notifications ──────────
    'ajouté au panier !':'added to cart!',
    'Quantité non disponible — il reste':'Insufficient quantity — only',
    'unité en inventaire':'unit in stock',
    'unités en inventaire':'units in stock',
    'déjà au panier':'already in cart',
    'unité disponible pour':'unit available for',
    'unités disponibles pour':'units available for',
    'Maximum':'Maximum',
    'adresse':'address',
    'facturation':'billing',
    'carte':'card',
    'enregistré dans votre profil.':'saved to your profile.',
    'enregistrés dans votre profil.':'saved to your profile.',
    // Bandeau livraison
    'Livraison au':'Shipping to',
    'Canada uniquement':'Canada only',
    "Nous n'expédions pas à l'international pour le moment.":"We don't ship internationally at this time.",

    // ── Notifications Toast — messages fixes ──────────────────

    // Panier & stock
    'ajouté au panier !':'added to cart!',
    'Inventaire épuisé pour la taille':'Out of stock for size',
    'Aucun crédit boutique disponible.':'No store credits available.',
    'Ce produit n\'est pas encore inventorié et ne peut pas être acheté.':'This product is not yet in inventory and cannot be purchased.',
    'Article retiré du panier.':'Item removed from cart.',
    'Articles épuisés retirés du panier.':'Out-of-stock items removed from cart.',
    'Articles épuisés retirés — vous serez avisé(e) à':'Out-of-stock items removed — you\'ll be notified at',
    'dès le retour en inventaire.':'when back in stock.',
    'Inventaire insuffisant pour :':'Insufficient stock for:',
    'Veuillez ajuster votre panier.':'Please adjust your cart.',
    '⏱ Réservation expirée — votre panier est conservé mais l\'inventaire n\'est plus garanti.':'⏱ Reservation expired — your cart is saved but stock is no longer guaranteed.',
    // Rappels stock
    'Rappel enregistré ! Vous serez avisé(e) à':'Reminder set! You\'ll be notified at',
    'Rappel activé ! Vous serez avisé(e) à':'Reminder activated! You\'ll be notified at',
    'dès que l\'inventaire sera disponible.':'as soon as stock is available.',
    'dès que':'as soon as',
    'sera disponible.':'is available.',
    'Vous êtes déjà inscrit(e) à ce rappel.':'You\'re already registered for this reminder.',
    // Paiement — options de paiement
    'Carte de crédit / Débit':'Credit / Debit Card',
    '4 × aux 2 sem. · sans intérêts':'4 × every 2 wks · no interest',
    '4× · AUX 2 SEMAINES · SANS INTÉRÊTS':'4× · EVERY 2 WEEKS · NO INTEREST',
    'Versements aux 2 semaines · Cliquez sur « Passer la commande » pour continuer vers Afterpay':'Payments every 2 weeks · Click "Place Order" to continue to Afterpay',
    'Payer avec Afterpay':'Pay with Afterpay',
    'Payer avec Apple Pay':'Pay with Apple Pay',
    'Afterpay non disponible pour ce montant':'Afterpay unavailable for this amount',
    'Paiement Afterpay annulé — commande non passée.':'Afterpay payment cancelled — order not placed.',
    'Apple Pay n\'est pas disponible sur cet appareil / navigateur.':'Apple Pay is not available on this device / browser.',
    'Cliquez sur « Payer avec Apple Pay » pour authentifier via Touch ID ou Face ID.':'Click "Pay with Apple Pay" to authenticate with Touch ID or Face ID.',
    'Carte enregistrée :':'Saved card:',
    'champs pré-remplis':'fields pre-filled',
    'Mode sandbox (test)':'Sandbox mode (test)',
    'Carte de test Square :':'Square test card:',
    'Les cartes de débit (Visa Débit, Interac) sont acceptées en production — le sandbox Square n\'accepte que ses propres numéros de test.':'Debit cards (Visa Debit, Interac) are accepted in production — Square sandbox only accepts its own test numbers.',
    'Paiement non complété.':'Payment not completed.',
    // Paiement — validation
    'Veuillez entrer un courriel valide.':'Please enter a valid email.',
    'Veuillez entrer une adresse courriel valide.':'Please enter a valid email address.',
    'Mot de passe trop court — minimum 8 caractères.':'Password too short — minimum 8 characters.',
    'Un compte existe déjà avec ce courriel. Connectez-vous ou continuez en tant qu\'invité.':'An account already exists with this email. Sign in or continue as a guest.',
    'Le formulaire de paiement Square n\'a pas pu s\'initialiser. Rechargez la page et réessayez.':'The Square payment form could not be initialized. Please reload and try again.',
    'Vérifiez les informations de paiement.':'Please check your payment information.',
    'La commande ne peut pas être passée : aucun identifiant de paiement Square reçu. Réessayez ou vérifiez la configuration Square.':'Order cannot be placed: no Square payment ID received. Retry or check your Square configuration.',
    'Paiement refusé :':'Payment declined:',
    'Erreur réseau Square :':'Square network error:',
    // Auth
    'Bienvenue,':'Welcome,',
    'Votre compte a été créé.':'Your account has been created.',
    'Mot de passe réinitialisé. Vous pouvez vous connecter.':'Password reset. You can now sign in.',
    'Accès réservé aux administrateurs.':'Admin access required.',
    'Veuillez remplir tous les champs obligatoires.':'Please fill in all required fields.',
    'Montant minimum : 10 $.':'Minimum amount: $10.',
    // Shop / Outfit
    'Agencement réinitialisé.':'Outfit reset.',
    'sauvegardé — parcourez la boutique pour choisir un article à combiner !':'saved — browse the store to pick an item to pair with it!',
    // Facturation
    'Facture introuvable.':'Invoice not found.',
    'Facture marquée comme payée.':'Invoice marked as paid.',
    'Statut de paiement annulé.':'Payment status cancelled.',
    'Facture supprimée.':'Invoice deleted.',
    'Choisissez un client.':'Select a customer.',
    // Promotions & coupons
    'Code et valeur requis.':'Code and value required.',
    'Ce code existe déjà.':'This code already exists.',
    'Coupon créé !':'Coupon created!',
    'Coupon mis à jour !':'Coupon updated!',
    'Montant invalide.':'Invalid amount.',
    'Offre créée ! Bannière activée.':'Offer created! Banner activated.',
    'Offre mise à jour !':'Offer updated!',
    'Nom requis.':'Name required.',
    'Message requis.':'Message required.',
    'Texte du badge requis.':'Badge text required.',
    'Promotion créée !':'Promotion created!',
    'Promotion mise à jour !':'Promotion updated!',
    'Valeur de rabais invalide.':'Invalid discount value.',
    'Sélectionnez au moins une catégorie.':'Select at least one category.',
    // Commandes / profil
    'Commande annulée.':'Order cancelled.',
    'Profil mis à jour.':'Profile updated.',
    'Mot de passe modifié.':'Password changed.',
    'Adresse enregistrée.':'Address saved.',
    // Paiements / Square
    'Configuration Square sauvegardée.':'Square configuration saved.',
    // Newsletter (client)
    'Vous êtes maintenant abonné(e) !':'You\'re now subscribed!',
    'Merci pour votre abonnement !':'Thank you for subscribing!',
    'Courriel invalide.':'Invalid email.',
    'Adresse courriel invalide.':'Invalid email address.',
    // Général
    'Lien copié !':'Link copied!',
    'Erreur.':'Error.',
    'Enregistré.':'Saved.',
    'Supprimé.':'Deleted.',
    'Erreur de chargement.':'Loading error.',
    'Opération réussie.':'Operation successful.',
    'Connexion requise.':'Sign in required.',
    'Veuillez vous connecter.':'Please sign in.',
    // Connexion / réinitialisation — textes RENDUS PAR LE SERVEUR (turso-proxy.php),
    // traduits à l'affichage par t() dans auth.js (le PHP reste en français).
    'Mot de passe incorrect.':'Incorrect password.',
    'Identifiant ou courriel introuvable.':'No account found for this email.',
    // (2026-10-25, audit H1-10) le serveur ne dit plus lequel des deux est faux, et compte les essais.
    'Identifiant ou mot de passe incorrect.':'Incorrect username or password.',
    'Trop de tentatives. Réessayez dans quelques minutes.':'Too many attempts. Please try again in a few minutes.',
    'Erreur de connexion au serveur. Réessayez.':'Could not reach the server. Please try again.',
    'Identifiants invalides.':'Invalid credentials.',
    'Ce compte a été fermé. Contactez-nous si vous souhaitez le réactiver.':'This account has been closed. Contact us if you would like to reactivate it.',
    'Ce compte a été désactivé.':'This account has been deactivated.',
    'Le mot de passe doit contenir au moins 8 caractères.':'Password must be at least 8 characters.',
    'Lien invalide. Veuillez refaire une demande.':'Invalid link. Please request a new one.',
    'Ce lien a expiré ou a déjà été utilisé. Veuillez refaire une demande.':'This link has expired or has already been used. Please request a new one.',
    'Ce lien de réinitialisation est invalide ou a expiré.':'This reset link is invalid or has expired.',
    'Enregistrer le nouveau mot de passe':'Save new password',
    'Envoi en cours…':'Sending…',
    // Panier / caisse
    'Aucune autre destination pour le moment':'No other destinations at the moment',
    'État / Région / Province':'State / Region / Province',
    'Voir les articles éligibles':'See eligible items',
    'Ajoutez':'Add', 'de plus et obtenez':'more and get', "l'autre gratuitement":'the other one free',
    'gratuits':'free', 'de plus pour obtenir':'more to get', 'un article gratuit':'a free item',
    'de plus pour profiter de':'more to get',
    'Promotion activée':'Promotion applied',
    'taxes':'taxes',
    'Transaction sécurisée':'Secure transaction',
    'Livraison gratuite obtenue !':'You\'ve unlocked free shipping!',
    'Progression vers la livraison gratuite':'Progress toward free shipping',
    'Payer avec':'Pay with',
    'Articles épuisés retirés du panier. Le rappel de réassort n\'a pas pu être enregistré.':'Sold-out items removed from your cart. The restock reminder could not be saved.',
    'Votre rappel n\'a pas pu être enregistré — vérifiez votre connexion et réessayez.':'Your reminder could not be saved — check your connection and try again.',
    'Vous avez déjà un compte ?':'Already have an account?',
    'Connectez-vous':'Sign in',
    // La caisse (2026-10-13, vu au rendu en anglais : ces deux-là restaient en français).
    'Coordonnées':'Contact details', 'Déjà client ?':'Already a customer?',
    // Noms pour lecteurs d'écran (2026-10-13, audit d'accessibilité).
    'Afficher le sous-menu':'Show submenu',
    'pour retrouver cette commande dans votre historique.':'to find this order in your order history.',
    'Vous resterez sur cette page et vos informations déjà saisies seront conservées.':'You will stay on this page and the information you have already entered will be kept.',
    'Obtenez {n} % sur votre prochaine commande':'Get {n}% off your next order',
    'Recevoir nos nouveautés et offres exclusives par courriel.':'Receive our new arrivals and exclusive offers by email.',
    'Abonnez-vous à notre infolettre — le code vous sera envoyé par courriel. Facultatif, désabonnement en tout temps.':'Subscribe to our newsletter — the code will be sent to you by email. Optional, unsubscribe at any time.',
    'Numéro de téléphone invalide.':'Invalid phone number.',
    'Paiement sur la page sécurisée de Square':'Pay on Square\'s secure page',
    'Réservation expirée — l\'inventaire sera vérifié à la confirmation.':'Reservation expired — stock will be checked when you confirm.',
    'Votre session de paiement a expiré, veuillez réessayer.':'Your payment session has expired, please try again.',
    // Compte client
    'Pour toute demande ou annulation concernant une commande, veuillez':'For any request or cancellation regarding an order, please',
    'remplir une demande de support':'submit a support request',
    'Changer le mot de passe':'Change password',
    'Langue préférée (courriels)':'Preferred language (emails)',
    'Langue utilisée pour vos courriels de commande et de communication.':'Language used for your order and communication emails.',
    'Mot de passe NON changé — réessayez.':'Password NOT changed — please try again.',
    "L'adresse courriel ne peut pas être modifiée ici. Contactez-nous pour la changer.":'Your email address cannot be changed here. Contact us to change it.',
    // Réactivation du compte (lien du courriel) — erreurs rendues par t()
    'Lien invalide.':'Invalid link.', 'Lien invalide ou expiré.':'Invalid or expired link.',
    'Ce lien de réactivation a expiré.':'This reactivation link has expired.',
    // Boutique : tiroir des filtres et tri
    'Trier les articles':'Sort items', 'Meilleur rabais':'Biggest discount',
    'Ma taille':'My size', 'en stock seulement':'in stock only', 'En stock seulement':'In stock only',
    'retirer':'remove', 'Prix minimum':'Minimum price', 'Prix maximum':'Maximum price',
    // Fiche produit
    'Produit introuvable':'Product not found', 'Vue principale':'Main view', 'Agrandir la photo':'Enlarge photo',
    // En-têtes des guides des tailles (tableaux de l'administration, passés par t())
    'Buste':'Bust', 'Tour de taille':'Waist', 'Hanches':'Hips',
    // Recommandations (titres des règles par défaut, fiche produit et panier)
    'Souvent commandés ensemble':'Frequently bought together',
    "D'autres clients ont acheté ces articles en même temps":'Other customers bought these items together',
    'Complétez votre look':'Complete your look',
    'Ces articles se marient parfaitement avec votre sélection':'These pieces go perfectly with your selection',
    'Des articles similaires sélectionnés pour vous':'Similar pieces picked for you',
    'Tendances du moment':'Trending now',
    'Les articles les plus populaires de notre boutique':'The most popular pieces in our shop',
    // ⚠ PAS de clé 'Français' : le sélecteur de langue (switcherHtml) affiche « Français »
    // en mode anglais, et applyPage() le changerait en « French ». app.js traduit sur place.
  };
const t = text => {
    if (_lang === 'fr' || !text) return text;
    const s = String(text);
    return D[s.trim()] || D[s] || s;
  };
const _MT_JUNK = /MYMEMORY WARNING|MYMEMORY ERROR|USED ALL AVAILABLE|FREE TRANSLATIONS|QUOTA|NEXT AVAILABLE IN|INVALID (SOURCE|TARGET)|PLEASE (TRY|CONTACT|SELECT)/i;
let _mmExhausted = false;
const _groqTranslateText = async (text) => {
    try {
      const ctrl = new AbortController();
      const tid  = setTimeout(() => ctrl.abort(), 6000);
      // Via le proxy serveur (op groq_chat) — la clé Groq n'est plus côté client.
      const raw = await TursoDB.groqChat({
        model:'openai/gpt-oss-120b',
        messages:[
          {role:'system',content:'Translate the user text from French to English. Keep any {{PLACEHOLDER}} tokens, numbers and prices exactly as-is. Output ONLY the translation, with no quotes, no notes.'},
          {role:'user',content:text}
        ],
        max_tokens:512, temperature:0.1, signal: ctrl.signal
      });
      clearTimeout(tid);
      if (!raw) return null;
      const tr = raw.trim().replace(/^["'`]+|["'`]+$/g,'').trim();
      return tr || null;
    } catch { return null; }
  };
const _apiTranslate = async text => {
    if (!text?.trim()) return text;
    const src   = text.trim();
    const cache = _gc();
    const key   = `en:${_h(src)}`;
    if (cache[key]) {
      // Auto-réparation : purger un avertissement d'API caché par erreur avant ce correctif.
      if (_MT_JUNK.test(cache[key])) { delete cache[key]; _pc(cache); }
      else return cache[key];
    }
    const srcNums = src.match(/\d+/g) || [];
    const _accept = (tr) => {
      if (!tr || tr.toLowerCase() === src.toLowerCase()) return null;
      if (_MT_JUNK.test(tr)) return null;                       // avertissement/quota → refus
      const trNums = tr.match(/\d+/g) || [];
      if (srcNums.some(n => !trNums.includes(n))) return null;  // chiffre perdu → refus
      return tr;
    };
    // 1) Groq d'abord (clé configurée) — pas de limite quotidienne bloquante
    const gOk = _accept(await _groqTranslateText(src));
    if (gOk) { cache[key] = gOk; _pc(cache); return gOk; }
    // 2) MyMemory en secours — sauté si le quota a déjà été constaté cette session
    if (!_mmExhausted) {
      try {
        const ctrl = new AbortController();
        const tid  = setTimeout(() => ctrl.abort(), 2500);
        const r    = await fetch(
          `https://api.mymemory.translated.net/get?q=${encodeURIComponent(src)}&langpair=fr|en&de=${encodeURIComponent('contact@sandriza.ca')}`,
          { signal: ctrl.signal }
        );
        clearTimeout(tid);
        const d  = await r.json();
        const status  = parseInt(d?.responseStatus, 10);
        const details = String(d?.responseDetails || '');
        // Quota dépassé / erreur : MyMemory répond 200 mais responseStatus 403/429
        // (ou un message d'avertissement). On coupe l'API pour la session et on garde le FR.
        if ((status && status !== 200) || _MT_JUNK.test(details)) { _mmExhausted = true; return text; }
        const tr = _accept(d?.responseData?.translatedText);
        if (tr) { cache[key] = tr; _pc(cache); return tr; }
      } catch {}
    }
    return text;
  };
const autoTranslate = async (text) => {
    if (!text?.trim()) return '';
    const inDict = D[text.trim()];
    if (inDict) return inDict;
    return _apiTranslate(text.trim());
  };
const get     = () => _lang;
const isEN    = () => _lang === 'en';
return { t, isEN, autoTranslate };
})();
const Currency = (() => {
const RATE_KEY    = 'elg_currency_rate';
const MODE_KEY    = 'elg_currency_mode';
const TTL         = 3600000;
const FALLBACK    = 1.36;
let _rate         = null;
let _stale        = false;
const isUSD = () => localStorage.getItem(MODE_KEY) === 'USD';
const getRate = () => {
    if (_rate) return _rate;
    try {
      const c = JSON.parse(localStorage.getItem(RATE_KEY) || '{}');
      if (c.rate && c.rate > 0) {
        _rate = parseFloat(c.rate);
        _stale = (Date.now() - (c.ts || 0)) >= TTL;
        return _rate;
      }
    } catch {}
    return null;
  };
const fmt = (cad) => {
    const n = parseFloat(cad || 0);
    if (isNaN(n)) return String(cad || '');
    if (isUSD()) {
      const rate = getRate() || FALLBACK;
      return '$ ' + (n / rate).toFixed(2) + ' USD';
    }
    /* LE PRIX S'ÉCRIT COMME ON LE LIT (refonte de la vitrine, 2026-10-03) :
       « 67,50 $ » en français — la virgule décimale et l'espace des milliers
       du Québec —, « $67.50 » en anglais. On affichait « 67.50 $ » dans les
       deux langues. ⚠ Affichage seulement : aucun calcul ne relit ce texte
       (vérifié), et fmtCAD, celui des factures, ne change pas. */
    const _en = typeof Lang !== 'undefined' && Lang.isEN && Lang.isEN();
    if (_en) return '$' + n.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return n.toLocaleString('fr-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' $';
  };
const fmtCourt = (cad) => {
    const n = parseFloat(cad || 0);
    if (isNaN(n)) return String(cad || '');
    const _en = typeof Lang !== 'undefined' && Lang.isEN && Lang.isEN();
    if (!isUSD()) {
      const entier = Number.isInteger(n);
      const o = { minimumFractionDigits: entier ? 0 : 2, maximumFractionDigits: 2 };
      // « 196,00 $ » : espace INSÉCABLE avant le $ — le symbole ne tombe jamais seul à la ligne (sa règle, 2026-10-09).
      return _en ? '$' + n.toLocaleString('en-CA', o) : n.toLocaleString('fr-CA', o) + ' $';
    }
    const u = n / (getRate() || FALLBACK);
    const o2 = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
    return _en ? 'US$' + u.toLocaleString('en-US', o2) : u.toLocaleString('fr-CA', o2) + ' $ US';
  };
return { fmt, fmtCourt };
})();
const Promo = (() => {
const KEYS = { promos:'elg_promos', coupons:'elg_coupons', giftcards:'elg_giftcards' };
const _L = (fr, en) => (typeof Lang !== 'undefined' && Lang.isEN && Lang.isEN()) ? en : fr;
const getPromos   = () => { try { return JSON.parse(localStorage.getItem(KEYS.promos))||[]; } catch { return []; } };
const _jourSeul = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const debutMs = item => !item.startDate ? null : _jourSeul(item.startDate)
    ? new Date(+item.startDate.slice(0,4), +item.startDate.slice(5,7) - 1, +item.startDate.slice(8,10)).getTime()
    : new Date(item.startDate).getTime();
const finMs = item => !item.endDate ? null : _jourSeul(item.endDate)
    ? new Date(+item.endDate.slice(0,4), +item.endDate.slice(5,7) - 1, +item.endDate.slice(8,10), 23, 59, 59, 999).getTime()
    : new Date(item.endDate).getTime();
const isActive = item => {
    if (!item.active) return false;
    const d = Date.now();
    if (item.startDate && debutMs(item) > d) return false;
    if (item.endDate   && finMs(item)   < d) return false;
    return true;
  };
const _pctEnsemble = (d) => {
    const v = parseFloat(d && d.percent != null ? d.percent : (d && d.discountValue));
    return (v > 0) ? Math.min(90, v) : 0;
  };
const _idsEnsemble = (d) => [...new Set(((d && d.productIds) || []).map(String).filter(Boolean))];
const getActiveEnsembles = () => getPromos()
    .filter(p => p && p.type==='discount' && p.discountType==='ensemble' && isActive(p))
    .filter(p => _idsEnsemble(p).length >= 2 && _pctEnsemble(p) > 0)
    .sort((a,b)=>(b.priority||0)-(a.priority||0));
const getEnsemblesForProduct = (productId) => {
    const id = String(productId || '');
    return id ? getActiveEnsembles().filter(p => _idsEnsemble(p).includes(id)) : [];
  };
const _getActiveDiscountsForProduct = (product) => {
    return getPromos().filter(p=>p.type==='discount'&&p.discountType!=='ensemble'&&isActive(p)).filter(p=>{
      if (p.appliesTo==='all') return true;
      if (p.appliesTo==='category') return (p.categories||[]).includes(product.category);
      if (p.appliesTo==='products') return (p.productIds||[]).includes(product.id);
      return false;
    }).sort((a,b)=>(b.priority||0)-(a.priority||0));
  };
const getDiscountedPrice = (product) => {
    const base = product.salePrice || product.price;
    // BOGO/palier ne réduisent pas le prix unitaire (dépend de la quantité au panier) —
    // seuls % et $ affichent un prix barré sur la fiche/carte produit.
    const discounts = _getActiveDiscountsForProduct(product).filter(d => d.discountType==='percent' || d.discountType==='fixed');
    if (!discounts.length) return { price:base, originalPrice:base, pct:0, hasDiscount:false };
    const d = discounts[0];
    const amt = d.discountType==='percent'
      ? parseFloat((base * d.discountValue / 100).toFixed(2))
      : Math.min(parseFloat(d.discountValue), base);
    const discountedPrice = parseFloat(Math.max(0, base - amt).toFixed(2));
    return { price:discountedPrice, originalPrice:base, pct:d.discountType==='percent'?d.discountValue:0, hasDiscount:discountedPrice<base, promoName:d.name };
  };
const getQuantityPromo = (product) => {
    const d = _getActiveDiscountsForProduct(product).find(p => p.discountType==='bogo' || p.discountType==='tiered');
    if (!d) return null;
    if (d.discountType === 'bogo') {
      const buy = Math.max(1, parseInt(d.bogoBuyQty)  || 2);
      const free = Math.max(1, parseInt(d.bogoFreeQty) || 1);
      // Offre limitée à un seul article précis : les 2 unités achetées sont forcément le même
      // produit, donc au même prix — la précision "(le moins cher)" n'a rien à clarifier et
      // est retirée. Dès que plusieurs produits distincts sont admissibles (categorie/boutique
      // entière, ou plusieurs produits choisis), elle reste utile et un lien permet de voir
      // tous les articles concernés par l'offre (voir shop.js, #shop?promo=).
      const isSingleProduct = d.appliesTo === 'products' && (d.productIds||[]).length === 1;
      const en = _L(false, true);
      const detail = en
        ? `Buy ${buy}, get ${free} free${isSingleProduct?'':' (cheapest one)'}`
        : `Achetez ${buy}, obtenez ${free} gratuit${free>1?'s':''}${isSingleProduct?'':' (le moins cher)'}`;
      const label = en ? `${buy} FOR ${Math.max(1, buy-free)}` : `${buy} POUR ${Math.max(1, buy-free)}`;
      return { promoId:d.id, type:'bogo', label, detail, buy, free, isSingleProduct };
    }
    const tiers = (d.tiers||[]).slice().sort((a,b)=>a.qty-b.qty);
    if (!tiers.length) return null;
    const en = _L(false, true);
    return { promoId:d.id, type:'tiered', label: en ? `FROM ${tiers[0].qty}: -${tiers[0].percent}%` : `DÈS ${tiers[0].qty} : -${tiers[0].percent}%`, detail:tiers.map(t=>`${t.qty}+ : -${t.percent}%`).join(' · '), tiers };
  };
const getProductBadges = (product, stacked, inline) => {
    const _now = Date.now();
    const badges = getPromos().filter(p=>p.type==='badge'&&isActive(p)).filter(p=>{
      if (p.autoExpirePerProduct && p.autoExpireDays) {
        const refDate = product.badgeResetAt || product.createdAt;
        if (refDate) {
          const ms = (p.autoExpireDays || 7) * 86400000;
          if (_now - new Date(refDate).getTime() > ms) return false;
        }
      }
      if (p.appliesTo==='all') return true;
      if (p.appliesTo==='category') return p.categories?.includes(product.category);
      if (p.appliesTo==='products') return p.productIds?.includes(product.id);
      return false;
    }).sort((a,b)=>(b.priority||0)-(a.priority||0)).slice(0,1);
    const _bTxt = b => (_L(false,true) && b.badgeTextEN) ? b.badgeTextEN : (typeof t==='function' ? t(b.badgeText||'PROMO') : (b.badgeText||'PROMO'));
    if (inline) return badges.map(b=>`<span class="badge badge-${b.badgeColor||'accent'}" style="${b.badgeColor==='custom'?`background:${b.customColor||'#C49A6C'};color:#fff`:''}">${_bTxt(b)}</span>`).join('');
    const top = stacked ? '2.5' : '0.75';
    return badges.map(b=>`<span class="badge badge-${b.badgeColor||'accent'} product-badge" style="top:${top}rem;${b.badgeColor==='custom'?`background:${b.customColor||'#C49A6C'};color:#fff`:''}">${_bTxt(b)}</span>`).join('');
  };
return { getQuantityPromo, getDiscountedPrice, getProductBadges, getEnsemblesForProduct };
})();
const Shop = (() => {
const _visPalier = (p) => !(p && p.secondeMain)
    && !(typeof Lancement !== 'undefined' && Lancement.cache && Lancement.cache(p))   // (8.29.0) collection pas encore ouverte
    && ((typeof Paliers === 'undefined' || !Paliers.produitVisible) || Paliers.produitVisible(p));
const CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
const _getCatLabel = (catKey, isEN) => {
    if (CAT_LABELS[catKey]) return t(CAT_LABELS[catKey]);
    const ic = (typeof DB !== 'undefined') ? DB.getInvCats().find(c=>c.catKey===catKey) : null;
    if (!ic) return catKey;
    return (isEN && ic.nameEN) ? ic.nameEN : (ic.name || catKey);
  };
const _translQueue = new Set();
const _scheduleNameTranslation = (p) => {
    if (!p || p.nameEN || _translQueue.has(p.id) || typeof Lang === 'undefined' || typeof DB === 'undefined') return;
    _translQueue.add(p.id);
    setTimeout(() => {
      Lang.autoTranslate(p.name).then(tr => {
        if (!tr || tr === p.name) return;
        DB.updateProductLocal(p.id, { nameEN: tr });
        if (typeof TursoDB !== 'undefined' && TursoDB.upsertPatch) {
          TursoDB.upsertPatch('products', p.id, { nameEN: tr }, null).catch(() => {});
        }
      }).catch(() => {}).finally(() => _translQueue.delete(p.id));
    }, _translQueue.size * 300); // stagger requests to avoid rate-limit
  };
const fmt = n => typeof Currency !== 'undefined' ? Currency.fmt(n) : (parseFloat(n).toFixed(2) + ' $');
const _VT_ICO = {
    camion:  '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    retour:  '<path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4"/>',
    cadenas: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    feuille: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19l7-7"/>',
    non:     '<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>',
  };
const _livGratuiteTxt = () => {
    try {
      const en = typeof Lang !== 'undefined' && Lang.isEN();
      // Canada offert sans minimum (2026-10-09).
      if (typeof DB !== 'undefined' && DB.canadaToujoursGratuit && DB.canadaToujoursGratuit()) return en ? 'Free shipping everywhere in Canada' : 'Livraison gratuite partout au Canada';
      const s = (typeof DB !== 'undefined' && DB.getShippingConfig) ? +DB.getShippingConfig().freeThreshold : 0;
      if (!(s > 0)) return t('Livraison gratuite dès 150 $');
      // En USD, le seuil CANADIEN est converti (le dollar canadien prime : 2026-10-04).
      const m = (typeof Currency !== 'undefined' && Currency.fmtCourt) ? Currency.fmtCourt(s)
        : (en ? '$' : '') + (Number.isInteger(s) ? String(s) : s.toFixed(2).replace('.', en ? '.' : ',')) + (en ? '' : ' $');
      // Le seuil CANADIEN (2026-10-07 : 100 $ au Canada, 150 $ à l'international — la phrase le dit).
      return en ? 'Free shipping in Canada on ' + m + '+' : 'Livraison gratuite au Canada dès ' + m;
    } catch (e) { return t('Livraison gratuite dès 150 $'); }
  };
const _vtIco = (k) => '<svg class="vt-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">' + (_VT_ICO[k] || '') + '</svg>';
const _precoTexte = (p, en) => {
    const d = DB.precoDateTexte(p, en);
    const dl = !d && DB.precoDelai && DB.precoDelai(p);   // (2026-12-03) « la livraison peut prendre 2 à 3 semaines »
    return en
      ? `<strong>Pre-order.</strong> ${d ? `Expected to ship around ${_esc(d)}.` : dl ? 'This piece is on order: delivery may take 2 to 3 weeks.' : 'This piece is on order and ships as soon as it arrives.'} Payment is taken when you order.`
      : `<strong>Précommande.</strong> ${d ? `Expédition prévue vers le ${_esc(d)}.` : dl ? 'Cette pièce est en commande : la livraison peut prendre 2 à 3 semaines.' : 'Cette pièce est en commande et part dès sa réception.'} Le paiement se fait à la commande.`;
  };
const _getDiscPct = p => {
    const dp = (typeof Promo !== 'undefined') ? Promo.getDiscountedPrice(p) : null;
    if (dp && dp.hasDiscount && dp.pct > 0) return dp.pct;
    return (p.salePrice && p.salePrice < p.price) ? Math.round((1 - p.salePrice / p.price) * 100) : 0;
  };
const _escA = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _prixCourtHtml = (p) => {
    const dp = (typeof Promo !== 'undefined' && Promo.getDiscountedPrice) ? Promo.getDiscountedPrice(p) : null;
    if (dp && dp.hasDiscount) return '<strong class="vt-prix-solde">' + fmt(dp.price) + '</strong><s>' + fmt(dp.originalPrice) + '</s>';
    if (p.salePrice && p.salePrice < p.price) return '<strong class="vt-prix-solde">' + fmt(p.salePrice) + '</strong><s>' + fmt(p.price) + '</s>';
    return '<strong>' + fmt(p.price) + '</strong>';
  };
const _retourVoir = (_isEN) => `<a class="gar-voir gar-voir-ic" href="#retours/retours" onclick="App.navigate('#retours/retours');return false" title="${_isEN ? 'See the return conditions' : 'Voir les conditions de retour'}" aria-label="${_isEN ? 'See the return conditions' : 'Voir les conditions de retour'}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.1"/></svg></a>`;
const _retourTitre = (_isEN, jours) => _isEN ? 'Returns accepted within ' + jours + ' days' : 'Retour possible sur ' + jours + ' jours';
const _lienProd = (p) => '#product?id=' + encodeURIComponent(DB.productRef ? DB.productRef(p) : p.id);
const _nomProd = (p, _isEN) => (_isEN && p.nameEN) ? p.nameEN : (p.name || '');
const _lkVisible = (x) => !!(x && x.active && !x.deleted);
const _lookPour = (pid) => {
    const p = DB.getProductById(pid);
    if (!p) return null;
    const ens = (typeof Promo !== 'undefined' && Promo.getEnsemblesForProduct) ? Promo.getEnsemblesForProduct(p.id) : [];
    for (const e of ens) {
      const pieces = (e.productIds || []).map(String).filter((id) => id !== String(p.id)).map((id) => DB.getProductById(id));
      // Un look dont une pièce n'est plus en ligne ne peut pas se compléter : on ne le promet pas.
      if (pieces.length && pieces.every(_lkVisible)) return { produit: p, pieces, ensemble: e };
    }
    let man = {};
    try { man = (typeof Recommendations !== 'undefined' && Recommendations.getManual) ? (Recommendations.getManual() || {}) : {}; } catch (e) { man = {}; }
    let ids = null;
    if (Array.isArray(man[p.id]) && man[p.id].length) ids = man[p.id].slice();
    else {
      const ancre = Object.keys(man).find((k) => Array.isArray(man[k]) && man[k].map(String).includes(String(p.id)));
      if (ancre) ids = [ancre].concat(man[ancre]);
    }
    if (!ids) return null;
    const vus = new Set([String(p.id)]);
    const pieces = ids.map(String).filter((id) => { if (vus.has(id)) return false; vus.add(id); return true; })
      .map((id) => DB.getProductById(id)).filter(_lkVisible).slice(0, 5);
    return pieces.length ? { produit: p, pieces, ensemble: null } : null;
  };
const _lkVariantes = (p) => {
    if (!p || !p.sku) return [];
    const tailles = (p.sizes && p.sizes.length) ? p.sizes : ['Unique'];
    const couleurs = (p.colors && p.colors.length) ? p.colors : ['Unique'];
    const out = [];
    // (8.27.0) DB.dispoVente : une variante épuisée d'un produit en précommande reste proposée.
    tailles.forEach((t) => couleurs.forEach((c) => { if (DB.dispoVente(p, t + '-' + c) > 0) out.push({ t, c }); }));
    return out;
  };
const lookGrabHtml = (pid) => {
    const _isEN = typeof Lang !== 'undefined' && Lang.isEN();
    const lk = _lookPour(DB.productIdOf ? DB.productIdOf(pid) : pid);
    if (!lk) return '';
    const pct = lk.ensemble ? (parseFloat(lk.ensemble.percent != null ? lk.ensemble.percent : lk.ensemble.discountValue) || 0) : 0;
    const carte = (x, principal) => {
      const vars = principal ? [] : _lkVariantes(x);
      const achetable = principal ? !!x.sku : vars.length > 0;
      const nom = _nomProd(x, _isEN), l = _lienProd(x);
      const multiC = (x.colors || []).length > 1;
      const lib = (v) => (v.t === 'Unique' ? '' : v.t) + (multiC ? (v.t === 'Unique' ? '' : ' · ') + couleurNom(v.c) : '');
      const choix = principal
        ? `<span class="lk-grab-var">${_isEN ? 'Size and colour chosen above' : 'Taille et couleur choisies plus haut'}</span>`
        : !vars.length ? `<a class="lk-grab-var" href="${l}" onclick="App.navigate('${l}');return false">${_isEN ? 'Out of stock — view' : 'Épuisé — voir'}</a>`
        : vars.length > 1 ? `<select class="lk-var" aria-label="${_isEN ? 'Size for' : 'Taille pour'} ${_escA(nom)}">${vars.map((v) => `<option value="${_escA(v.t + _LK_SEP + v.c)}">${_escA(lib(v) || (_isEN ? 'One size' : 'Taille unique'))}</option>`).join('')}</select>`
        : `<input type="hidden" class="lk-var" value="${_escA(vars[0].t + _LK_SEP + vars[0].c)}"><span class="lk-grab-var">${_escA(lib(vars[0]) || (_isEN ? 'One size' : 'Taille unique'))}</span>`;
      return `<div class="lk-grab-carte${principal ? ' lk-grab-principal' : ' lk-piece'}" data-lk-pid="${_escA(DB.productRef ? DB.productRef(x) : x.id)}" data-prix="${_prixNum(x)}"${achetable ? '' : ' data-lk-lien="1"'}>
        <label class="lk-grab-photo" style="background:${_TEINTES[(principal ? 0 : 1) % _TEINTES.length]}" data-fond-auto data-fond-cotes>
          <input type="checkbox" class="lk-grab-coche"${achetable ? ' checked' : ' disabled'} onchange="Shop.lookGrabMaj(this)" aria-label="${_escA(nom)}">
          ${x.image ? `<img ${szVigAttrs(x.image)} alt="" loading="lazy" width="160" height="213" onload="window.szFond&&szFond(this)" onerror="if(window.szVigRepli&&szVigRepli(this))return;this.onerror=null;this.style.display='none'">` : ''}
          ${principal ? `<span class="lk-grab-badge">${_isEN ? 'This item' : 'Cet article'}</span>` : ''}
        </label>
        <a class="lk-grab-nom" href="${l}" onclick="App.navigate('${l}');return false">${_escA(nom)}</a>
        <span class="lk-grab-prix">${_prixCourtHtml(x)}</span>
        ${choix}
      </div>`;
    };
    return `<section class="lk-grab" data-lk-pct="${pct}" aria-labelledby="lk-grab-titre">
      <div class="lk-grab-tete"><h3 id="lk-grab-titre">${_isEN ? 'Grab the whole look' : 'Prenez tout le look'}</h3>${pct > 0 ? `<span class="lk-grab-offre">${_isEN ? pct + '% off the full look' : '−' + pct + ' % sur le look complet'}</span>` : ''}</div>
      <div class="lk-grab-liste">${carte(lk.produit, true)}${lk.pieces.map((x) => carte(x, false)).join('')}</div>
      <div class="lk-grab-pied"><span class="lk-grab-total">${_isEN ? 'Total price' : 'Prix total'} <strong data-lk-total></strong></span>
        <button type="button" class="btn btn-primary btn-full lk-grab-btn" onclick="Shop.lookGrabAjouter(this)"></button></div>
    </section>`;
  };
const _VA_AVEC = {
    robes: ['chaussures', 'accessoires', 'manteaux'], hauts: ['pantalons', 'jupes', 'accessoires'],
    pantalons: ['hauts', 'chaussures', 'accessoires'], jupes: ['hauts', 'chaussures', 'accessoires'],
    manteaux: ['hauts', 'pantalons', 'accessoires'], chaussures: ['robes', 'pantalons', 'accessoires'],
    accessoires: ['robes', 'hauts', 'manteaux'],
  };
const tenueHtml = (p, _isEN) => {
    try {
      if (!p || _lookPour(p.id)) return '';
      const cats = _VA_AVEC[p.category] || [];
      if (!cats.length) return '';
      const _d = (x) => Date.parse(x.misEnVenteLe || x.createdAt || '') || 0;
      const dispo = (DB.getProducts() || []).filter((x) => x && String(x.id) !== String(p.id) && _lkVisible(x) && _lkVariantes(x).length)
        .sort((a, b) => _d(b) - _d(a));
      const choix = [], vus = new Set();
      cats.forEach((c) => { const x = dispo.find((y) => y.category === c && !vus.has(y.id)); if (x) { choix.push(x); vus.add(x.id); } });
      dispo.forEach((x) => { if (choix.length < 3 && cats.includes(x.category) && !vus.has(x.id)) { choix.push(x); vus.add(x.id); } });
      if (!choix.length) return '';
      return `<section class="vt-tenue" aria-labelledby="vt-tenue-t">
        <div class="vt-tenue-tete"><span class="section-eyebrow">${_isEN ? 'Complete the outfit' : 'Complétez la tenue'}</span>
          <h2 id="vt-tenue-t">${_isEN ? 'Wear it with' : 'Portée avec'}</h2></div>
        <div class="vt-tenue-grille">${choix.slice(0, 3).map((x) => renderProductCard(x)).join('')}
          <div class="vt-tenue-carte"><b>${_isEN ? 'The finishing touches' : 'La touche finale'}</b>
            <span>${_isEN ? 'Pieces chosen to go with this one. Tap + on a photo to add it in your size.' : 'Des pièces choisies pour aller avec celle-ci. Touchez + sur une photo pour l’ajouter dans votre taille.'}</span></div>
        </div></section>`;
    } catch (e) { return ''; }
  };
const _VUS_CLE = 'elg_vus_recemment', _VUS_MAX = 12;
const _vusLire = () => { try { const a = JSON.parse(localStorage.getItem(_VUS_CLE) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const _vusNoter = (id) => {
    if (!id) return;
    try { localStorage.setItem(_VUS_CLE, JSON.stringify([String(id)].concat(_vusLire().filter((x) => x !== String(id))).slice(0, _VUS_MAX))); } catch (e) {}
  };
const tagBadgeHtml = (p, extraClass) => {
    if (!p || !p.tag || p.finalSale) return '';
    const tag = p.tag;
    const ec = extraClass ? (' ' + extraClass) : '';
    if (tag.indexOf('lbl:') === 0) {
      let l = null;
      try { l = (typeof DB !== 'undefined' ? (DB.getInvMeta().labels || []) : []).find(x => x.key === tag.slice(4)); } catch (e) {}
      if (!l) return '';
      const isEN = typeof Lang !== 'undefined' && Lang.isEN();
      const txt = isEN ? (l.labelEN || l.label) : l.label;
      return `<span class="badge${ec}" style="background:${l.color||'#888'};color:${_tagContrast(l.color)}">${txt}</span>`;
    }
    const cls = tag === 'Solde' ? 'badge-error' : tag === 'Nouveau' ? 'badge-success' : 'badge-accent';
    return `<span class="badge ${cls}${ec}">${t(tag)}</span>`;
  };
const etiquettesHtml = (p, o) => {
    o = o || {};
    const _isEN = typeof Lang !== 'undefined' && Lang.isEN();
    const _discPct = _getDiscPct(p);
    const qtyPromo = o.qtyPromo !== undefined ? o.qtyPromo : ((typeof Promo !== 'undefined') ? Promo.getQuantityPromo(p) : null);
    const totalStock = o.totalStock !== undefined ? o.totalStock : Object.values(p.stock || {}).reduce((a, b) => a + Math.max(0, Number(b) || 0), 0);
    const isLookSaved = !!o.isLookSaved;
    const _etq = [];
    const _pctFin = (p.salePrice && p.salePrice < p.price) ? Math.round((1 - p.salePrice / p.price) * 100) : 0;
    if (p.finalSale) {
      _etq.push(`<span class="vt-etiq ${p.liquidation ? 'vt-etiq-liquid' : 'vt-etiq-finale'}">${p.liquidation ? (_isEN ? 'Clearance' : 'Liquidation') : (_isEN ? 'Final sale' : 'Vente finale')}${_pctFin > 0 ? ` <b>−${_pctFin}${_isEN ? '%' : ' %'}</b>` : ''}</span>`);
    } else if (_discPct > 0) {
      _etq.push(`<span class="vt-etiq vt-etiq-solde">${_isEN ? 'Sale' : 'Solde'} <b>−${_discPct}${_isEN ? '%' : ' %'}</b></span>`);
    }
    // La flamme rend l'offre plus vendeuse (2026-10-12, sa demande).
    if (qtyPromo) _etq.push(`<span class="vt-etiq vt-etiq-qte" title="${_esc(qtyPromo.detail)}"><span class="vt-flamme" aria-hidden="true">🔥</span> ${_esc(qtyPromo.label)}</span>`);
    if (p.tag && !(p.tag === 'Solde' && _discPct > 0)) { const b = tagBadgeHtml(p, 'vt-etiq'); if (b) _etq.push(b); }
    if (!p.finalSale && typeof Promo !== 'undefined') {
      const pb = Promo.getProductBadges(p, false, true);
      if (pb) _etq.push(pb.replace(/class="badge /g, 'class="vt-etiq badge '));
    }
    if (!p._preview && totalStock > 0 && DB.isHot(p.id)) _etq.push(`<span class="vt-etiq vt-etiq-chaud" title="${_isEN ? 'One of our best sellers right now' : 'Un de nos articles les plus vendus en ce moment'}">${_isEN ? 'Best seller' : 'Très demandé'}</span>`);
    // (8.29.0) Seconde main : l'étiquette dit l'état de la pièce.
    if (p.secondeMain) { const _et = (DB.ETATS_SECONDE_MAIN || {})[p.secondeMain.etat]; _etq.unshift(`<span class="vt-etiq vt-etiq-sm">${_isEN ? 'Pre-loved' : 'Seconde main'}${_et ? ' · ' + (_isEN ? _et[1] : _et[0]) : ''}</span>`); }
    // (8.27.0) Épuisé MAIS précommandable : l'étiquette le dit au lieu de « Épuisé ».
    if (!p._preview && totalStock === 0) _etq.push(DB.precoActive(p) && p.sku
      ? `<span class="vt-etiq vt-etiq-preco">${_isEN ? 'Pre-order' : 'Précommande'}</span>`
      : `<span class="vt-etiq vt-etiq-epuise">${t('Épuisé')}</span>`);
    if (szEnsembleN(p)) _etq.push(`<span class="vt-etiq vt-etiq-ens">${szEnsembleEtiq(p, _isEN)}</span>`);   // (2026-12-08) fiche d'ensemble
    // (2026-10-30, sa demande) l'article gardé pour un look n'a PLUS d'étiquette « Agencement » : une petite icône
    // discrète dans le coin bas droit de la photo (renderProductCard, .pc-look-ico).
    return _etq.length ? `<div class="vt-etiquettes vt-etiq-photo">${_etq.join('')}</div>` : '';
  };
const renderProductCard = (p) => {
    const _isEN = typeof Lang !== 'undefined' && Lang.isEN();
    if (_isEN && !p.nameEN) _scheduleNameTranslation(p);
    // (2026-10-25, audit G19) le nom ÉCHAPPÉ une fois pour toutes : un « < » ou un « & » cassait la carte.
    const pName = _esc((_isEN && p.nameEN) ? p.nameEN : p.name);
    const dPrice = (typeof Promo !== 'undefined') ? Promo.getDiscountedPrice(p) : null;
    const _discPct = _getDiscPct(p);
    const price = (dPrice && dPrice.hasDiscount)
      ? `<span class="price-line"><span class="product-price product-price-sale">${fmt(dPrice.price)}</span><span class="product-price-original">${fmt(dPrice.originalPrice)}</span></span>`
      : p.salePrice
        ? `<span class="price-line"><span class="product-price product-price-sale">${fmt(p.salePrice)}</span><span class="product-price-original">${fmt(p.price)}</span></span>`
        : `<span class="product-price">${fmt(p.price)}</span>`;
    const totalStock = Object.values(p.stock||{}).reduce((a,b)=>a+Math.max(0, Number(b) || 0),0);   // (8.27.0) sous zéro = précommandes
    const qtyPromo = (typeof Promo !== 'undefined') ? Promo.getQuantityPromo(p) : null;
    /* ⚠ LE REPLI QUAND L'IMAGE NE RÉPOND PAS (2026-08-22). Ses mots : « une
       fiche sans image est pire qu'une image lente ». Depuis que les images
       vivent dans R2 et non plus dans la fiche, une adresse peut ne rien
       rendre (objet effacé, seau inaccessible) — et le navigateur affiche
       alors sa petite icône d'image cassée, ce qui est PIRE que rien.
       `onerror` retire l'image ; l'aplat de couleur du conteneur, posé
       ci-dessous, reprend sa place. Il sert aussi pendant le chargement.
       ⚠ `onerror=null` d'abord : sans ça, un navigateur qui échoue à charger
       une seconde fois rappellerait le gestionnaire en boucle. */
    const imgHtml = p.image
      ? `<img ${szVigAttrs(p.image)} class="product-img-real" alt="${pName}" loading="lazy" onload="window.szFond&&szFond(this)" onerror="if(window.szVigRepli&&szVigRepli(this))return;this.onerror=null;this.style.display='none'">`
      /* SANS PHOTO (2026-10-16, sa capture) : le client voyait « Ajouter une photo pour visualiser » — une consigne
         d administration — sur un aplat de la couleur du produit qui jurait avec les autres tuiles. Le client voit
         maintenant le MÊME cadre que les autres et « Photo à venir » ; l aperçu de l administration garde sa consigne. */
      : (p._preview
        ? `<div class="product-img-placeholder" style="background:linear-gradient(145deg,${p.colorHex||'#E8DDD0'},${adjustColor(p.colorHex||'#E8DDD0',-20)});display:flex;flex-direction:column;align-items:center;justify-content:center;padding:1rem"><span style="font-size:0.7rem;color:rgba(255,255,255,0.75);text-align:center;line-height:1.5;font-style:italic">${_isEN?'Add a photo<br>to visualize':'Ajouter une photo<br>pour visualiser'}</span></div>`
        : `<div class="product-img-placeholder pc-sans-photo"><span>${_isEN?'Photo coming soon':'Photo à venir'}</span></div>`);
    /* LA 2ᵉ PHOTO AU SURVOL (2026-10-09, audit) — ordinateur seulement. Le dos, sinon une autre vue,
       sinon la 2ᵉ de la galerie : jamais la même que la principale. Chargée au PREMIER survol (data-src) :
       une grille de 50 cartes ne double pas son poids ; montrée seulement une fois chargée (.pret). */
    const _img2 = (() => {
      if (!p.image || p._preview) return '';
      const ai = p.additionalImages;
      const l = Array.isArray(ai) ? ai : (ai && typeof ai === 'object') ? ['derriere', 'autres', 'coteG', 'coteD', 'devant'].map((k) => ai[k]) : [];
      return l.find((u) => typeof u === 'string' && u && u !== p.image) || '';
    })();
    const img2Html = _img2 ? `<img ${szVigAttrs(_img2, 'data-src')} class="product-img-real pc-img2" alt="" aria-hidden="true" decoding="async" onload="this.classList.add('pret')" onerror="if(window.szVigRepli&&szVigRepli(this))return;this.remove()">` : '';
    const _lkId = localStorage.getItem('elg_look_p1');
    const isLookSaved = _lkId === p.id;
    const showCombine = !!(_lkId && _lkId !== p.id && p.category !== 'robes');
    const colors = p.colors || [];
    /* LES COULEURS EN TOUTES LETTRES (2026-10-18, sa demande : « retire les points de couleur, je veux quelque chose
       de plus professionnel — base-toi sur ce que font les boutiques de vêtements »). Les grandes enseignes (Zara,
       COS, Aritzia) n'alignent pas de pastilles sur la carte : une ligne de texte discrète — le NOM de la couleur
       quand il n'y en a qu'une, « 3 couleurs » sinon (leurs noms au survol). Les vignettes-photos restent sur la fiche. */
    const _nomsC = colors.map((c) => couleurNom(c));
    const colorRow = colors.length > 0
      ? `<div class="pc-couleurs" title="${_esc(_nomsC.join(' · '))}">${colors.length === 1 ? _esc(_nomsC[0]) : (colors.length + (_isEN ? ' colours' : ' couleurs'))}</div>`
      : '<div class="pc-couleurs-vide" aria-hidden="true"></div>';   // même hauteur pour toutes les cartes (2026-10-10)
    /* ══ LA VITRINE ÉDITORIALE (2026-10-09, maquette validée : « parfait, code comme ça ») ═════════
       ⚠ RENVERSÉ LE 2026-10-10 (look B) : les étiquettes sont de nouveau SUR la photo, en haut à
       gauche (`.vt-etiq-photo`, vitrine.css § 30). Ce qui suit décrit l'état du 2026-10-09.
       La photo est LIBRE : AUCUNE étiquette dessus (ses mots : « ils nuisent à la photo du vêtement »).
       Toutes les étiquettes passent JUSTE SOUS la vignette, en blocs de couleur pleine, chacune avec
       sa couleur : solde (bordeaux), vente finale, liquidation, offre sur la quantité (« 2 POUR 1 »,
       vert sauge), étiquette du produit et badges de promotion (leurs couleurs de l'administration),
       très demandé, épuisé, agencement. Seul le cœur reste sur la photo. Les prix ne passent JAMAIS
       à la ligne (règle du 2026-10-09) : l'économie en dollars disparaît sur téléphone. */
    const etiquettes = etiquettesHtml(p, { qtyPromo, totalStock, isLookSaved });
    // L'économie en dollars, à côté de l'ancien prix (cachée sur téléphone : l'étiquette dit déjà le %).
    const _avant = (dPrice && dPrice.hasDiscount) ? dPrice.originalPrice : (p.salePrice && p.salePrice < p.price ? p.price : 0);
    const _apres = (dPrice && dPrice.hasDiscount) ? dPrice.price : (p.salePrice && p.salePrice < p.price ? p.salePrice : 0);
    // Pas d'économie en dollars quand une offre sur la quantité (« 2 POUR 1 ») est affichée (sa demande, 2026-10-10).
    const eco = (!qtyPromo && _avant && _apres && _avant - _apres >= 1) ? `<span class="product-price-eco">−${fmt(_avant - _apres)}</span>` : '';
    const offreQte = qtyPromo ? `<div class="pc-offre">${_esc(qtyPromo.detail)}</div>` : '';
    return `
    <div class="product-card" onclick="App.navigate('#product?id=${DB.productRef(p)}')" tabindex="0" role="link"${img2Html ? ` onmouseenter="var i=this.querySelector('.pc-img2');if(i&&!i.src&&matchMedia('(hover:hover)').matches)i.src=i.dataset.src"` : ''}>
      <div class="product-image" style="background:linear-gradient(145deg,${p.colorHex||'#E8DDD0'},${adjustColor(p.colorHex||'#E8DDD0',-20)})${p.image ? (function(){ const q = (u) => "url('" + String(u).replace(/'/g, '%27').replace(/"/g, '%22') + "')", v = window.szVig(p.image);
          /* La vignette d'abord, l'original dessous : si la vignette n'existe pas encore, le flou retombe sur l'original. */
          return ';--pc-fond:' + q(v) + (v !== String(p.image) ? ',' + q(p.image) : ''); })() : ''}" data-fond-auto data-fond-cotes>
        ${imgHtml}
        ${img2Html}
        ${/* LE CŒUR SUR LA CARTE (vitrine 2026) : le même wlToggle que la fiche,
             mais sans redessiner la liste — un clic ne doit pas renvoyer en haut
             d'une page qu'on parcourait (data-wl-carte, voir wlToggle). */''}
        <button type="button" class="pc-fav${(typeof wlHas==='function'&&wlHas(p.id))?' actif':''}" data-wl-carte="1" aria-pressed="${(typeof wlHas==='function'&&wlHas(p.id))?'true':'false'}"
          aria-label="${_isEN?'Save to favourites':'Ajouter aux favoris'} : ${pName}" onclick="event.stopPropagation();wlToggle('${DB.productRef(p)}',this)">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>
        </button>
        ${/* LOOK B (2026-10-10, son choix) : les étiquettes REVIENNENT sur la photo, en haut à
             gauche (« c'était plus vendeur ») ; le « + » ouvre l'aperçu rapide (taille, couleur,
             ajout au panier) — il remplace la bande « Aperçu rapide » du survol. */''}
        ${etiquettes}
        ${!p._preview && (totalStock > 0 || (DB.precoActive(p) && p.sku)) ? `<button type="button" class="pc-ajout" onclick="event.stopPropagation();Shop.ajoutRapide('${DB.productRef(p)}')" aria-label="${_isEN ? 'Quick add' : 'Ajout rapide'} : ${pName}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
        </button>` : ''}
        ${isLookSaved ? `<span class="pc-look-ico" role="img" title="${_isEN ? 'Saved for a look' : 'Sauvegardé pour un look'}" aria-label="${_isEN ? 'Saved for a look' : 'Sauvegardé pour un look'}">✦</span>` : ''}
        ${showCombine ? `<div class="product-actions-hover">
          <button class="btn look-combine-btn btn-sm" onclick="event.stopPropagation();openOutfitComposer('${DB.productRefById(_lkId)}','${DB.productRef(p)}')">${_isEN?'Combine':'Combiner'}</button>
        </div>` : ''}
      </div>
      <div class="product-info">
        ${p.category ? `<div class="pc-cat">${_esc(_getCatLabel(p.category, _isEN))}</div>` : ''}
        <div class="pc-nom-ligne"><div class="product-name">${pName}</div>${_noteCarte(p, _isEN)}</div>
        <div class="product-prices">${price}${eco}</div>
        ${offreQte}
        ${colorRow}
      </div>
    </div>`;
  };
const _esc = (s) => String(s ?? '').replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getReviews = (productId) => {
    let all = [];
    try { all = JSON.parse(localStorage.getItem('elg_product_reviews') || '[]'); } catch { all = []; }
    if (!Array.isArray(all)) return [];
    // Liste d'AUTORISATION, jamais d'exclusion : seul « published » sort d'ici.
    // Un filtre `!== 'hidden'` laisserait passer les avis en attente d'approbation.
    return all.filter(r => r && r.productId === productId && r.status === 'published');
  };
const getReviewsAnyStatus = (productId) => {
    let all = [];
    try { all = JSON.parse(localStorage.getItem('elg_product_reviews') || '[]'); } catch { all = []; }
    return Array.isArray(all) ? all.filter(r => r && r.productId === productId) : [];
  };
const reviewStats = (productId) => {
    const l = getReviews(productId);
    if (!l.length) return null;
    const somme = l.reduce((s, r) => s + (Number(r.rating) || 0), 0);
    const fits = { petit: 0, fidele: 0, grand: 0 };
    l.forEach(r => { if (r.fit && fits[r.fit] !== undefined) fits[r.fit]++; });
    return { count: l.length, avg: Math.round((somme / l.length) * 10) / 10, fits, list: l };
  };
let _notesCache = { raw: null, map: null };
const _notesParProduit = () => {
    let raw = '[]';
    try { raw = localStorage.getItem('elg_product_reviews') || '[]'; } catch (e) {}
    if (raw === _notesCache.raw) return _notesCache.map;
    const map = {};
    let all = [];
    try { all = JSON.parse(raw); } catch (e) { all = []; }
    (Array.isArray(all) ? all : []).forEach((r) => {
      if (!r || r.status !== 'published' || r.productId == null) return;
      const m = map[r.productId] || (map[r.productId] = { count: 0, somme: 0 });
      m.count++; m.somme += Number(r.rating) || 0;
    });
    Object.keys(map).forEach((k) => { map[k].avg = Math.round((map[k].somme / map[k].count) * 10) / 10; });
    _notesCache = { raw, map };
    return map;
  };
const _noteTxt = (avg, en) => en ? avg.toFixed(1) : avg.toFixed(1).replace('.', ',');
const _nbAvis = (n, en) => n + ' ' + (en ? (n > 1 ? 'reviews' : 'review') : 'avis');
const _noteCarte = (p, en) => {
    const m = _notesParProduit()[p.id];
    if (!m || !m.count) return '';
    const lib = en ? `Rated ${_noteTxt(m.avg, en)} out of 5, ${_nbAvis(m.count, en)}` : `Note de ${_noteTxt(m.avg, en)} sur 5, ${_nbAvis(m.count, en)}`;
    return `<span class="pc-note" role="img" aria-label="${lib}"><svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><polygon fill="#C49A6C" points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26"/></svg>${_noteTxt(m.avg, en)}<span class="pc-note-nb">(${m.count})</span></span>`;
  };
const _notePrix = (p, en) => {
    const m = _notesParProduit()[p.id];
    if (!m || !m.count) return '';
    return `<button type="button" class="pdp-note" onclick="document.getElementById('pdp-avis')?.scrollIntoView({behavior:'smooth',block:'start'})"
      aria-label="${en ? `Rated ${_noteTxt(m.avg, en)} out of 5 — read the ${_nbAvis(m.count, en)}` : `Note de ${_noteTxt(m.avg, en)} sur 5 — lire les ${_nbAvis(m.count, en)}`}">${starsHtml(m.avg, 15)}<strong>${_noteTxt(m.avg, en)}</strong><span class="pdp-note-nb">${_nbAvis(m.count, en)}</span></button>`;
  };
const starsHtml = (note, taille = 15) => {
    const plein = '#C49A6C', vide = 'rgba(0,0,0,0.15)';
    let out = '<span style="display:inline-flex;gap:2px;vertical-align:middle">';
    for (let i = 1; i <= 5; i++) {
      const part = Math.max(0, Math.min(1, note - (i - 1)));
      const gid = 'st' + i + Math.random().toString(36).slice(2, 7);
      out += `<svg width="${taille}" height="${taille}" viewBox="0 0 24 24" aria-hidden="true">`
           + `<defs><linearGradient id="${gid}"><stop offset="${part * 100}%" stop-color="${plein}"/>`
           + `<stop offset="${part * 100}%" stop-color="${vide}"/></linearGradient></defs>`
           + `<polygon fill="url(#${gid})" points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26"/></svg>`;
    }
    return out + '</span>';
  };
const renderProductDetail = (id) => {
    const p = DB.getProductById(id);
    if (!p) return `<div class="container section"><div class="empty-cart"><h3>${t('Produit introuvable')}</h3><button class="btn btn-outline" onclick="App.navigate('#shop')">${t('Retour à la boutique')}</button></div></div>`;
    // En accès anticipé (paliers de fidélité, 2026-10-07) : la fiche ne s'ouvre qu'aux paliers qui y ont droit.
    if (!_visPalier(p)) {
      const _enA = typeof Lang !== 'undefined' && Lang.isEN();
      const _d = new Date(String((Paliers.datePublique && Paliers.datePublique(p)) || p.publieLe) + 'T12:00:00').toLocaleDateString(_enA ? 'en-CA' : 'fr-CA', { day: 'numeric', month: 'long', year: 'numeric' });
      return `<div class="container section"><div class="empty-cart"><h3>${_enA ? 'Coming soon' : 'Bientôt disponible'}</h3>`
        + `<p>${_enA ? `This new arrival is in early access for members with an eligible loyalty status. It will be available to everyone on ${_d}.` : `Cette nouveauté est en accès anticipé pour les membres dont le statut de fidélité y donne droit. Elle sera offerte à tous le ${_d}.`}</p>`
        + `<button class="btn btn-outline" onclick="App.navigate('#shop')">${t('Retour à la boutique')}</button></div></div>`;
    }
    if (p.active) _vusNoter(p.id);
    const _isEN = typeof Lang !== 'undefined' && Lang.isEN();
    if (_isEN && !p.nameEN) _scheduleNameTranslation(p);
    // (2026-10-25, audit G18/G19) le nom ÉCHAPPÉ pour le HTML (fil d'Ariane, alt, titre) ; le brut ne sert qu'aux
    // arguments JS des boutons, passés en vraies chaînes (un « " » dans le nom fermait l'attribut : bouton inerte).
    const pNameBrut = String(((_isEN && p.nameEN) ? p.nameEN : p.name) || '');
    const pName = _esc(pNameBrut);
    const _argJs = (x) => _esc(JSON.stringify(String(x == null ? '' : x)));
    const _descCacheKey = `elg_desc_en_${p.id}`;
    const _cachedDescEN = _isEN ? (localStorage.getItem(_descCacheKey) || p.descriptionEN) : null;
    const pDesc = window.renderIconTags ? window.renderIconTags((_isEN && _cachedDescEN) ? _cachedDescEN : (p.description || '')) : ((_isEN && _cachedDescEN) ? _cachedDescEN : (p.description || ''));
    if (_isEN && !_cachedDescEN && p.description && typeof Lang !== 'undefined' && typeof Lang.autoTranslate === 'function') {
      setTimeout(async () => {
        const en = await Lang.autoTranslate(p.description);
        if (en && en !== p.description) {
          localStorage.setItem(_descCacheKey, en);
          const el = document.getElementById('pdp-desc-text');
          if (el) el.textContent = en;
        }
      }, 150);
    }
    // (8.27.0) « disponible » = en stock, OU précommandable (interrupteur de la fiche) — DB.dispoVente.
    const sizeHasStock = s => (p.colors||[]).some(c => DB.dispoVente(p, `${s}-${c}`) > 0);
    const colorHasStock = (s, c) => DB.dispoVente(p, `${s}-${c}`) > 0;
    /* LA TAILLE DU PROFIL, PRÉSÉLECTIONNÉE (2026-10-29, sa demande) : si la cliente a déjà donné ses mesures (profil
       ou assistant « Trouvez la taille parfaite »), la fiche ouvre sur SA taille — quand elle est offerte et en stock.
       Sinon, comme avant : la première taille disponible. */
    /* (2026-12-07, n° 58, sa demande : « adapté à tous les types d'accessoires ») UN ACCESSOIRE ne se choisit pas
       d'après les mesures du corps : ni taille suggérée, ni assistant, ni guide des tailles des vêtements (sauf un guide
       posé exprès sur la fiche). Une taille unique (TU) ne s'affiche pas du tout : rien à choisir. */
    const _acc = szEstAccessoire(p);
    const _accTU = _acc && (p.sizes || []).length <= 1 && (p.sizes || []).every(x => /^(TU|Unique|OS|One size)$/i.test(x));
    const _sgFiche = (!_acc && window.gtSuggestion) ? (() => { try { return gtSuggestion(p.sizeGuideId || '', p.category, p); } catch (e) { return null; } })() : null;
    const _sgPrise = !!(_sgFiche && (p.sizes || []).includes(_sgFiche.nom) && sizeHasStock(_sgFiche.nom));
    // (8.27.0) Une variante EN MAIN d'abord ; une précommande seulement s'il n'y en a pas.
    const _enMain = (s2, c2) => DB.stockVariante(p, `${s2}-${c2}`) > 0;
    const initSize = _sgPrise ? _sgFiche.nom : ((p.sizes||[]).find(s2 => (p.colors||[]).some(c2 => _enMain(s2, c2))) || (p.sizes||[]).find(sizeHasStock) || p.sizes?.[0] || '');
    const initColor = (p.colors||[]).find(c => _enMain(initSize, c)) || (p.colors||[]).find(c => colorHasStock(initSize, c)) || p.colors?.[0] || '';
    const initStock = DB.dispoVente(p, `${initSize}-${initColor}`);
    const initPreco = initStock > 0 && DB.estPreco(p, `${initSize}-${initColor}`, 1);
    const _libAjout = !p.sku ? (_isEN ? 'Coming soon' : 'Bientôt disponible') : initStock === 0 ? t('Épuisé') : initPreco ? (_isEN ? 'Pre-order' : 'Précommander') : t('Ajouter au panier');
    /* « VOUS AIMEREZ AUSSI » (audit 2026-10-09) : c'étaient toujours les 4 PREMIERS de la catégorie,
       épuisés compris, sous l'étiquette « De la même collection » qui n'était pas vraie. Maintenant :
       la même catégorie, en stock seulement, dans un ordre qui change d'un article à l'autre (graine =
       l'identifiant, pour ne pas tourner à chaque redessin). */
    const _graine = (x) => { let h = 0; String(x).split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) | 0; }); return h; };
    const related = DB.getProducts()
      .filter(pr => pr.active && _visPalier(pr) && pr.category === p.category && pr.id !== p.id
        && Object.values(pr.stock || {}).some(n => n > 0))
      .sort((a, b) => _graine(p.id + a.id) - _graine(p.id + b.id)).slice(0, 4);
    const _lkId = localStorage.getItem('elg_look_p1');
    const _lkP  = _lkId ? DB.getProductById(_lkId) : null;
    const _lookBtnHtml = _lookZoneHtml(p, _lkP);
    return `
    <div class="container section" style="padding-top:1.5rem">
      <div class="breadcrumb">
        <a href="#home" onclick="App.navigate('#home')">${t('Accueil')}</a><span class="breadcrumb-sep">›</span>
        <a href="#shop" onclick="App.navigate('#shop')">${t('Vêtements')}</a><span class="breadcrumb-sep">›</span>
        <a href="#shop?cat=${p.category}" onclick="App.navigate('#shop?cat=${p.category}')">${_getCatLabel(p.category, _isEN)}</a><span class="breadcrumb-sep">›</span>
        <span>${pName}</span>
      </div>
      <div class="product-detail">
        <div class="product-gallery">
          <div class="product-main-image" style="position:relative">
            ${/* LE CŒUR, TOUJOURS EN HAUT À DROITE DE LA PHOTO (2026-10-10, sa demande), comme sur les cartes :
                 même wlToggle, bascule sur place (data-wl-carte), avec ou sans compte. */''}
            <button type="button" class="pc-fav pdp-coeur${(typeof wlHas==='function'&&wlHas(p.id))?' actif':''}" data-wl-carte="1" aria-pressed="${(typeof wlHas==='function'&&wlHas(p.id))?'true':'false'}"
              aria-label="${_isEN?'Save to favourites':'Ajouter aux favoris'} : ${pName}" onclick="event.stopPropagation();wlToggle('${DB.productRef(p)}',this)">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>
            </button>
            ${/* (2026-11-28, sa décision : « fais disparaître le look complètement, la cabine est suffisante ») plus de rond du look. */''}
            <div class="pdp-points" id="pdp-points" aria-hidden="true"></div>
            ${/* Même flamme que sur la vignette, même règle : le repère doit se
                 retrouver là où la décision se prend, sinon il ne sert qu'à
                 attirer le clic. */''}
            ${DB.isHot(p.id) ? `<span class="hot-badge" style="z-index:4" title="${
              _isEN ? 'One of our best sellers right now' : 'Un de nos articles les plus vendus en ce moment'}"
              aria-label="${_isEN ? 'Best seller' : 'Article très demandé'}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21c-4 0-6.5-2.6-6.5-6 0-3.3 2.3-5.3 3.5-7.5.4 1.6 1.2 2.7 2.4 3.3C11.2 7.4 12.6 5 15 3c-.2 3 1.2 4.6 2.4 6.3 1 1.4 1.6 2.9 1.6 4.7 0 4-3 7-7 7z"/></svg></span>` : ''}
            ${/* ⚠⚠ LES FILTRES SONT ANCRÉS À LA PHOTO, PAS AU CADRE, ET C'EST TOUTE
                 LA DIFFÉRENCE. Le cadre réserve 3/4 (aspect-ratio, pour que rien
                 ne saute au chargement — banc-images.js le vérifie) ; une photo
                 plus carrée que 3/4 ne le remplit donc pas, et `object-fit:contain`
                 la centre. Les pastilles, posées en `bottom:10px` du CADRE, se
                 retrouvaient alors DANS LE VIDE sous la photo, sur le fond de la
                 page — signalé le 2026-09-01, avec la photo qui semblait
                 « décalée vers le bas » : c'est la même cause, vue deux fois.
                 D'où l'enveloppe : l'image ne s'étire plus (`max-height`, pas
                 `height:100%`), sa boîte fait donc exactement la taille de la
                 photo, et les pastilles suivent la photo où qu'elle tombe.
                 ⚠ Le cadre garde sa place réservée : ne pas remplacer
                 l'aspect-ratio par une hauteur automatique pour « coller » à la
                 photo — ça rendrait le saut de mise en page qu'il empêche. */''}
            ${p.image
              ? `<span style="position:relative;display:inline-flex;max-width:100%;max-height:100%">
                 <img src="${p.image}" id="pdp-main-img" tabindex="0" role="button" aria-label="${t('Agrandir la photo')}" style="max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;cursor:pointer;transition:filter 0.35s;display:block" alt="${pName}" onclick="if(Date.now()-(window._pdpGlisse||0)<450)return;openPhotoLightbox(window._pdpMainIdx||0)" onerror="this.onerror=null;this.style.display='none'">
                 ${/* Les étiquettes ont QUITTÉ la photo (2026-10-09, sa décision : elles nuisaient au vêtement) :
                      elles vivent sous le nom, avant le prix (voir _pdpEtiquettes). */''}
                 ${/* LES FILTRES PHOTO (Lum, Vif, Chaud…) SONT RETIRÉS (2026-10-09, sa décision) : ils changeaient
                      la couleur du vêtement à l'écran — une cause de retour. La photo se montre telle quelle. */''}
                 </span>
                 ${/* LA SCÈNE DES MÉDIAS (vidéo du tombé, vue 360°) — 2026-10-07. Posée
                      PAR-DESSUS la photo, en position absolue dans le cadre qui
                      réserve déjà sa place (3/4) : rien ne saute quand on l'ouvre.
                      Vide et masquée tant qu'on ne choisit pas une vignette média :
                      une fiche sans vidéo ni 360 n'en porte même pas la trace. */''}
                 ${(_pdpMediasDe(p).video || _pdpMediasDe(p).vue360 || _pdpMediasDe(p).modele3d) ? `<div id="pdp-media-stage" class="pdp-media-stage" hidden style="position:absolute;inset:0;z-index:5;background:inherit"></div>` : ''}`
              : `<div class="pc-sans-photo" style="width:100%;height:100%"><span>${_isEN?'Photo coming soon':'Photo à venir'}</span></div>`
            }
          </div>
          ${(() => {
            const _raw = p.additionalImages;
            const _VL = _isEN
              ? { devant:'Front', derriere:'Back', coteG:'Left side', coteD:'Right side', autres:'More' }
              : { devant:'Face', derriere:'Derrière', coteG:'Côté G.', coteD:'Côté D.', autres:'Supp.' };
            let extrasMeta = [];
            if (Array.isArray(_raw)) {
              extrasMeta = _raw.filter(Boolean).map(src => ({ src, label:'' }));
            } else if (_raw && typeof _raw === 'object') {
              extrasMeta = ['devant','derriere','coteG','coteD','autres'].filter(k=>_raw[k]).map(k=>({ src:_raw[k], label:_VL[k] }));
            }
            // ⚠ LES VIGNETTES MÉDIAS VIENNENT APRÈS LES PHOTOS, ET SANS BALISE IMG.
            // Le changement de couleur (_applyColorOverlay) remplace les photos des
            // vignettes PAR LEUR RANG (`.gallery-thumb img`) : une balise image de
            // plus dans la rangée aurait reçu la photo d'une autre vue. L'aperçu
            // est donc un fond CSS, et le rang des photos reste celui d'avant.
            const _md = _pdpMediasDe(p);
            const _medias = [];
            if (_md.video) _medias.push({ type: 'video', fond: p.image, badge: '▶',
              aria: _isEN ? 'Watch the drape video' : 'Voir la vidéo du tombé' });
            if (_md.vue360) _medias.push({ type: '360', fond: _md.vue360[0], badge: '360°',
              aria: _isEN ? '360-degree view' : 'Vue à 360 degrés' });
            if (_md.modele3d) _medias.push({ type: '3d', fond: p.image, badge: '3D',
              aria: _isEN ? '3D preview — turn the garment' : 'Aperçu 3D — faire tourner le vêtement' });
            if (p.image && (extrasMeta.length > 0 || _medias.length > 0)) {
              const allItems = [{ src:p.image, label:'' }, ...extrasMeta].slice(0, 6);
              return `<div class="pdp-thumbs" style="display:grid;grid-template-columns:repeat(${allItems.length + _medias.length},1fr);gap:0.5rem;margin-top:0.5rem">
                ${allItems.map((item, i) =>
                  `<div class="gallery-thumb ${i===0?'active':''}" onclick="galleryThumbClick(${i})" tabindex="0" role="button" aria-label="${t('Photo')} ${i + 1}" style="position:relative">
                     <img src="${item.src}" style="width:100%;height:100%;object-fit:cover;transition:filter 0.35s" alt="${item.label ? '' : t('Vue principale')}">
                     ${item.label?`<span class="gallery-thumb-label" style="position:relative;z-index:2">${item.label}</span>`:''}
                   </div>`
                ).join('')}
                ${_medias.map((m) =>
                  `<button type="button" class="gallery-thumb pdp-media-thumb" data-media="${m.type}" onclick="pdpMediaOuvrir('${m.type}')" aria-label="${m.aria}" aria-pressed="false" style="position:relative;padding:0;background-image:url('${_esc(m.fond)}');background-size:cover;background-position:center;font:inherit">
                     <span aria-hidden="true" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.28);color:#fff;font-weight:700;font-size:${m.type === 'video' ? '1.1rem' : '0.78rem'};letter-spacing:0.04em;text-shadow:0 1px 3px rgba(0,0,0,0.5)">${m.badge}</span>
                   </button>`
                ).join('')}
              </div>`;
            } else if (!p.image) {
              return '';
            }
            return '';
          })()}
          ${(() => {
            // LE MANNEQUIN (2026-10-07, sa demande : « Sophie mesure 1,68 m et
            // porte un S »). Les trois morceaux, ou rien : une phrase à moitié
            // remplie renseignerait moins que pas de phrase.
            const _mq = _pdpMediasDe(p).mannequin;
            if (!_mq) return '';
            let _phrase;
            if (_isEN) {
              const _po = Math.round(_mq.tailleCm / 2.54);
              _phrase = `${_esc(_mq.prenom)} is ${Math.floor(_po / 12)}′${_po % 12}″ (${_mq.tailleCm} cm) and wears a ${_esc(_mq.taillePortee)}`;
            } else {
              _phrase = `${_esc(_mq.prenom)} mesure ${(_mq.tailleCm / 100).toFixed(2).replace('.', ',')} m et porte un ${_esc(_mq.taillePortee)}`;
            }
            return `<p class="pdp-mannequin" style="font-size:0.8rem;color:var(--c-text-muted);margin-top:0.6rem;text-align:center;line-height:1.4">${_phrase}</p>`;
          })()}
          <p style="font-size:0.67rem;color:var(--c-text-muted);font-style:italic;margin-top:0.45rem;text-align:center;line-height:1.4">${_isEN?"* Colors may slightly vary between online display and the actual item.":"* Les couleurs peuvent légèrement varier entre l'affichage en ligne et l'article original."}</p>
          ${Number(p.buyMaxClient) >= 1 ? `<p style="font-size:0.67rem;color:var(--c-text-muted);margin-top:0.2rem;text-align:center;line-height:1.4">${_isEN?`Limited to ${Math.floor(Number(p.buyMaxClient))} per customer.`:`Limité à ${Math.floor(Number(p.buyMaxClient))} par client.`}</p>` : ''}
        </div>
        <div class="product-detail-info" id="pdp-panel">
          <div class="product-category" style="margin-bottom:0.25rem">${_getCatLabel(p.category, _isEN)}</div>
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:0.75rem">
            <h1 class="product-detail-name">${pName}</h1>
            <button type="button" class="btn btn-ghost btn-sm" style="flex-shrink:0;white-space:nowrap" onclick="Shop.shareProduct('${DB.productRef(p)}',${_argJs(pNameBrut)})" title="${_isEN?'Share this product':'Partager ce produit'}">${_isEN?'Share':'Partager'}</button>
          </div>
          ${(() => {
            /* LES ÉTIQUETTES DE LA FICHE (2026-10-09) : sous le nom, jamais sur la photo ; même style que les cartes. */
            const _e = [];
            if (szEnsembleN(p)) _e.push(`<a href="#pdp-ensemble" class="vt-etiq vt-etiq-ens" onclick="var v=document.getElementById('pdp-ensemble');if(v){v.open=true;v.scrollIntoView({behavior:'smooth',block:'start'})}return false">${szEnsembleEtiq(p, _isEN)}</a>`);   // (2026-12-08)
            const _pf = (p.salePrice && p.salePrice < p.price) ? Math.round((1 - p.salePrice / p.price) * 100) : 0;
            if (p.finalSale) _e.push(`<span class="vt-etiq ${p.liquidation ? 'vt-etiq-liquid' : 'vt-etiq-finale'}">${p.liquidation ? (_isEN ? 'Clearance' : 'Liquidation') : (_isEN ? 'Final sale' : 'Vente finale')}${_pf > 0 ? ` <b>−${_pf}${_isEN ? '%' : ' %'}</b>` : ''}</span>`);
            // Même règle que la carte : un rabais se dit avec son pourcentage (« SOLDE −22 % »), et
            // l'étiquette « Solde » sans chiffre s'efface devant lui.
            const _dpct = !p.finalSale ? _getDiscPct(p) : 0;
            if (_dpct > 0) _e.push(`<span class="vt-etiq vt-etiq-solde">${_isEN ? 'Sale' : 'Solde'} <b>−${_dpct}${_isEN ? '%' : ' %'}</b></span>`);
            const _qp = (typeof Promo !== 'undefined') ? Promo.getQuantityPromo(p) : null;
            if (_qp) _e.push(`<span class="vt-etiq vt-etiq-qte" title="${_esc(_qp.detail)}"><span class="vt-flamme" aria-hidden="true">🔥</span> ${_esc(_qp.label)}</span>`);
            const _tb = (p.tag === 'Solde' && _dpct > 0) ? '' : tagBadgeHtml(p, 'vt-etiq'); if (_tb) _e.push(_tb);
            const _pb = !p.finalSale && typeof Promo !== 'undefined' ? Promo.getProductBadges(p, false, true) : '';
            if (_pb) _e.push(_pb.replace(/class="badge /g, 'class="vt-etiq badge '));
            return _e.length ? `<div class="vt-etiquettes pdp-etiquettes">${_e.join('')}</div>` : '';
          })()}
          <div class="product-detail-price">${(() => {
            /* Le prix ne se coupe JAMAIS (règle du 2026-10-09) : soldé en gras, l'ancien barré. */
            const dp = (typeof Promo !== 'undefined') ? Promo.getDiscountedPrice(p) : null;
            const apres = (dp && dp.hasDiscount) ? dp.price : (p.salePrice && p.salePrice < p.price ? p.salePrice : 0);
            const avant = (dp && dp.hasDiscount) ? dp.originalPrice : (apres ? p.price : 0);
            if (!apres) return `<span class="pdp-prix">${fmt(p.price)}</span>`;
            /* Prix soldé en rouge, ancien prix barré. PLUS DE CASE « −X % » ICI (2026-10-12, sa demande) :
               elle doublait l'étiquette « SOLDE −X % » posée sous le nom. */
            return `<span class="pdp-prix pdp-prix-solde">${fmt(apres)}</span><s class="pdp-prix-avant">${fmt(avant)}</s>`;
          })()}</div>
          ${_notePrix(p, _isEN)}
          ${p.secondeMain ? (() => { const _et = (DB.ETATS_SECONDE_MAIN || {})[p.secondeMain.etat]; return `<p class="vt-ajustement pdp-sm">${_isEN
            ? `<strong>Pre-loved${_et ? ' — ' + _et[1] : ''}.</strong> A one-of-a-kind piece, checked by our team.`
            : `<strong>Seconde main${_et ? ' — ' + _et[0].toLowerCase() : ''}.</strong> Une pièce unique, vérifiée par notre équipe.`}</p>`; })() : ''}
          ${(() => {
            const qp = (typeof Promo!=='undefined') ? Promo.getQuantityPromo(p) : null;
            if (!qp) return '';
            if (qp.type === 'tiered') {
              const chips = qp.tiers.map((tr,i) => `<span class="pdp-tier-chip${i===qp.tiers.length-1?' pdp-tier-chip-best':''}">${tr.qty}+ <strong>-${tr.percent}%</strong></span>`).join('<span class="pdp-tier-arrow">→</span>');
              return `<div class="pdp-qty-promo"><span class="pdp-qty-promo-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21c-4 0-6.5-2.6-6.5-6 0-3.3 2.3-5.3 3.5-7.5.4 1.6 1.2 2.7 2.4 3.3C11.2 7.4 12.6 5 15 3c-.2 3 1.2 4.6 2.4 6.3 1 1.4 1.6 2.9 1.6 4.7 0 4-3 7-7 7z"/></svg></span><div><strong>${_isEN?'Buy more, save more!':'Achetez plus, économisez plus !'}</strong><div class="pdp-tier-ladder">${chips}</div></div></div>`;
            }
            const _qpUrl = '#shop?promo=' + encodeURIComponent(qp.promoId || '').replace(/'/g, '%27');
            const eligibleLink = qp.isSingleProduct ? '' : `<a href="${_qpUrl}" onclick="App.navigate('${_qpUrl}');return false" class="pdp-qty-promo-link">${_isEN?'See eligible items':'Voir les articles éligibles'} →</a>`;
            return `<div class="pdp-qty-promo"><span class="pdp-qty-promo-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21c-4 0-6.5-2.6-6.5-6 0-3.3 2.3-5.3 3.5-7.5.4 1.6 1.2 2.7 2.4 3.3C11.2 7.4 12.6 5 15 3c-.2 3 1.2 4.6 2.4 6.3 1 1.4 1.6 2.9 1.6 4.7 0 4-3 7-7 7z"/></svg></span><div><strong>${_esc(qp.label)}</strong><div class="pdp-qty-promo-detail">${_esc(qp.detail)}</div>${eligibleLink}</div></div>`;
          })()}
          ${/* PLUS D'INDICATEUR D'INVENTAIRE (2026-10-04, sa demande : « nous ne
               voulons pas que les gens sachent notre inventaire »). Ni « En
               inventaire » ni « Plus que N en stock ». Un article épuisé se dit
               par le bouton (« Épuisé ») et « M'avertir du retour ». */''}
          <input type="hidden" id="pdp-product-id" value="${DB.productRef(p)}">
          <div class="pdp-bloc-couleur" style="margin-bottom:1.5rem">
            ${/* « COULEUR : NOIR » ET DES VIGNETTES PHOTO (2026-10-11, sa capture Micas). La vignette est la
                 photo de la couleur (colorVariants[c].main ; la 1re couleur = la photo du produit) ; sans
                 photo, la pastille de teinte d'avant. #pdp-color-name garde son id : selectColor l'écrit. */''}
            <div class="pdp-choix-tete"><span class="form-label">${t('Couleur')} :</span> <b id="pdp-color-name" class="pdp-choix-val">${couleurNom(initColor)}</b></div>
            <div class="color-grid pdp-coul-photos" id="pdp-colors">
              ${(p.colors||[]).map((c, ci) => {
                const avail = colorHasStock(initSize, c);
                const bg = colorNameToHex(c);
                const cv = (p.colorVariants || {})[c] || {};
                const photo = cv.main || (ci === 0 ? p.image : '');
                const fond = photo ? `background-color:#F1EFEC;background-image:url('${_esc(photo)}');background-size:cover;background-position:center` : `background:${bg}`;
                const inlineStyle = `style="${fond}${avail ? '' : ';opacity:0.35;cursor:not-allowed'}"`;
                return `<button class="color-btn ${photo ? 'pdp-coul-photo' : ''} ${c===initColor?'selected':''} ${!avail?'out':''}" ${inlineStyle} title="${couleurNom(c)}${!avail?' — '+(typeof Lang!=='undefined'&&Lang.isEN()?'Out of stock':'Épuisé'):''}" aria-label="${_esc(couleurNom(c))}" data-color="${c}" onclick="selectColor(this,this.dataset.color)" ${!avail?'disabled':''}></button>`;
              }).join('')}
            </div>
          </div>
          <div class="pdp-bloc-taille" style="margin-bottom:1.5rem">
            <div class="pdp-choix-tete">
              ${_accTU ? `<b id="pdp-taille-nom" class="pdp-choix-val" style="display:none">${_esc(initSize)}</b>` : `<span class="form-label">${szEnsembleN(p) ? (_isEN ? 'Set size' : 'Taille de l’ensemble') : t('Taille')} :</span> <b id="pdp-taille-nom" class="pdp-choix-val">${_esc(initSize)}</b>`}
              ${(_acc && !p.sizeGuideId) ? '' : `<span class="pdp-choix-sep" aria-hidden="true">|</span>
              <a href="#" class="pdp-guide-lien" onclick="showProductSizeGuide('${p.sizeGuideId||''}','${p.category}');return false"><svg width="22" height="14" viewBox="0 0 22 14" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="1" y="1" width="20" height="12" rx="1"/><path d="M5 1v5M9 1v3.5M13 1v5M17 1v3.5"/></svg>${t('Guide des tailles')}</a>`}
              <a href="#" class="pdp-guide-lien pdp-conseil-lien" onclick="if(window.Conseillere)Conseillere.ouvrir('${_escA(p.id)}');return false"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg>${(typeof Lang !== 'undefined' && Lang.isEN()) ? 'Style advice (AI)' : 'Conseil de style (IA)'}</a>
            </div>
            ${(() => {
              /* LA TAILLE SUGGÉRÉE (« mes mesures », 2026-10-06) : d'après les mesures du profil (ou
                 celles tapées dans le guide), seulement si la fiche propose cette taille. */
              const sg = _sgFiche;
              const _en = typeof Lang !== 'undefined' && Lang.isEN();
              const _u = (typeof Auth !== 'undefined' && Auth.getCurrentUser) ? Auth.getCurrentUser() : null;
              /* L'ASSISTANT « TROUVEZ LA TAILLE PARFAITE » (2026-10-11) : pour tout le monde, connecté
                 ou non — il remplace le renvoi au profil. Coupé avec le calculateur du guide. */
              const _tpOk = !_acc && window.szTailleParfaite && !(p.sizes || []).every(x => /^(TU|Unique)$/i.test(x)) && (!window.szgReglages || szgReglages().calculateur);
              const _tpLien = (txt) => _tpOk ? `<button type="button" class="vt-tp-lien" onclick="szTailleParfaite()"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="5" r="2.5"/><path d="M7 21l1.5-7L6 10l6-2 6 2-2.5 4L17 21"/></svg>${txt}</button>` : '';
              if (!sg || !(p.sizes || []).includes(sg.nom)) return _tpOk ? `<p class="vt-taille-suggeree">${_tpLien(_en ? 'Find your perfect size →' : 'Trouvez la taille parfaite →')}</p>` : '';
              const _pq = sg.pourquoi === 'vetement' ? (sg.estimees ? (_en ? 'from your estimated measurements and this garment’s' : 'd’après vos mesures estimées et celles du vêtement') : (_en ? 'from your measurements and this garment’s' : 'd’après vos mesures et celles du vêtement'))
                : sg.pourquoi === 'estimees' ? (_en ? 'from your estimated measurements' : 'd’après vos mesures estimées')
                : sg.pourquoi === 'habituelle' ? (_en ? 'from your usual size' : 'd’après votre taille habituelle')
                : sg.pourquoi === 'gardee' ? (_en ? 'from the sizes you kept' : 'd’après les tailles que vous avez gardées')
                : (_en ? 'from your measurements' : 'd’après vos mesures');
              /* (2026-10-29, sa demande) LA TAILLE EST DÉJÀ CONNUE : plus de lien vers l'assistant ; la taille est
                 SÉLECTIONNÉE (plus haut, initSize) et on dit d'où elle vient. Une note discrète — jamais alarmante — rappelle
                 que c'est une estimation et que le guide du vêtement fait foi au besoin. */
              const _src = _u ? (_en ? 'from your profile' : 'd’après votre profil') : (_en ? 'from your measurements' : 'd’après vos mesures');
              // Le détail sous la phrase seulement s'il AJOUTE quelque chose (mesures estimées, du vêtement, taille habituelle, correction).
              const _det = (sg.pourquoi && sg.pourquoi !== 'mesures') || sg.corrige ? `<small>${_pq}${sg.corrige ? (_en ? ', adjusted for this style' : ', ajustée pour ce modèle') : ''}</small>` : '';
              const _note = `<small class="vt-ts-indicatif">${_en ? 'An estimate — the size guide for this item can help if in doubt.' : 'À titre indicatif — au besoin, le guide de ce vêtement peut vous aider.'}</small>`;
              if (_sgPrise) return `<p class="vt-taille-suggeree">${_en ? 'Size ' : 'Taille '}<strong>${_esc(sg.nom)}</strong>${_en ? ' selected ' + _src : ' sélectionnée ' + _src}${sg.entre ? (_en ? ' (between two sizes)' : ' (entre deux tailles)') : ''}${_det}${_note}</p>`;
              // Sa taille existe mais n'est plus en stock : on la nomme sans la sélectionner.
              return `<p class="vt-taille-suggeree">${_en ? 'Your size: ' : 'Votre taille : '}<strong>${_esc(sg.nom)}</strong>${_en ? ' — sold out for now' : ' — épuisée pour le moment'}<small>${_pq}</small>${_note}</p>`;
            })()}
            ${(() => {
              /* L'AJUSTEMENT DU MODÈLE (2026-10-07) : un champ PUBLIC de la fiche
                 (`ajustement` : 'petit' | 'grand'), posé par l'équipe dans la
                 fenêtre Produit — qui propose une valeur d'après les retours
                 « taille incorrecte ». Les retours eux-mêmes ne quittent jamais
                 l'administration : la boutique ne lit que ce mot. */
              const _en = typeof Lang !== 'undefined' && Lang.isEN();
              if (_accTU) return '';   // (n° 58) une taille unique : rien au-dessus ni au-dessous
              if (p.ajustement === 'petit') return `<p class="vt-ajustement">${_en ? 'This style runs small: we recommend one size up.' : 'Ce modèle taille petit : nous conseillons la taille au-dessus.'}</p>`;
              if (p.ajustement === 'grand') return `<p class="vt-ajustement">${_en ? 'This style runs large: we recommend one size down.' : 'Ce modèle taille grand : nous conseillons la taille au-dessous.'}</p>`;
              return '';
            })()}
            <div class="size-grid" id="pdp-sizes"${_accTU ? ' style=display:none' : ''}>
              ${(p.sizes||[]).map(s => {
                const avail = sizeHasStock(s);
                const inlineStyle = avail ? '' : 'style="opacity:0.4;cursor:not-allowed;text-decoration:line-through;position:relative"';
                return `<button class="size-btn ${s===initSize?'selected':''} ${!avail?'out':''}" ${inlineStyle} data-size="${s}" onclick="selectSize(this,this.dataset.size)" ${!avail?'disabled':''} title="${!avail?s+' — '+(typeof Lang!=='undefined'&&Lang.isEN()?'Out of stock':'Épuisé'):s}">${s}</button>`;
              }).join('')}
            </div>
            <div id="pdp-mesures-taille">${window.pdpMesuresTailleHtml ? pdpMesuresTailleHtml(p, initSize) : ''}</div>
          </div>
          ${/* LA LIGNE D'ACHAT (vitrine 2026) : la quantité et le bouton côte à
               côte, comme sur la maquette validée le 2026-10-03. Mêmes ids, mêmes
               fonctions qu'avant : seul le rangement change. */''}
          <div class="pdp-achat">
            <div class="qty-control">
              <button class="qty-btn" onclick="changeQty(-1)" aria-label="${_isEN?'Decrease quantity':'Diminuer la quantité'}">−</button>
              <input class="qty-input" type="number" id="pdp-qty" aria-label="${t('Quantité')}" value="1" min="1" max="10" readonly>
              <button class="qty-btn" onclick="changeQty(1)" aria-label="${_isEN?'Increase quantity':'Augmenter la quantité'}">+</button>
            </div>
            <button class="btn btn-primary btn-lg btn-full" id="pdp-add-btn" onclick="Cart.addFromPDP('${DB.productRef(p)}')" ${!p.sku?'disabled':initStock===0?'disabled':''}>
              ${_libAjout}
            </button>
          </div>
          ${/* LA PRÉCOMMANDE (8.27.0) : dite sous le bouton, quand la variante choisie est épuisée et la fiche l'accepte. */''}
          <p class="pdp-preco" id="pdp-preco"${initPreco ? '' : ' hidden'}>${_precoTexte(p, _isEN)}</p>
          ${/* LA BARRE D'ACHAT COLLANTE (2026-10-09, audit) — téléphone seulement : quand la ligne d'achat
               sort de l'écran par le haut, le prix et le bouton restent en bas. Elle ne décide de RIEN :
               son bouton clique #pdp-add-btn, et son libellé/état en est la copie (voir _pdpBarreInit). */''}
          <div class="pdp-barre" id="pdp-barre" aria-hidden="true">
            <div class="pdp-barre-info">
              <div class="pdp-barre-nom">${_esc((_isEN && p.nameEN) ? p.nameEN : p.name)}</div>
              <div class="pdp-barre-prix" id="pdp-barre-prix"></div>
            </div>
            <button type="button" class="btn btn-primary pdp-barre-btn" id="pdp-barre-btn" tabindex="-1"
              onclick="document.getElementById('pdp-add-btn')?.click()">${_libAjout}</button>
          </div>
          <button class="btn btn-outline btn-full mt-sm" id="pdp-notify-btn" style="${p.sku&&(initStock===0||initPreco)?'':'display:none'}" onclick="notifyWhenAvailable('${DB.productRef(p)}',window._pdpSelectedSize,window._pdpSelectedColor,${_argJs(p.name || '')},this)">${t("M'avertir du retour en inventaire")}</button>
          ${/* (2026-11-28, sa capture : « on retire cela de toutes les fiches produit, ça prend trop de place ») Plus de « OU » +
               Apple Pay / Google Pay ni de ligne Afterpay sur la fiche : ils restent au panier et à la caisse. Les initialiseurs
               de cart.js (_initExpress…PDP) s'arrêtent d'eux-mêmes quand leur bloc est absent. */''}
          <div class="pdp-actions-sec">
          ${(() => {
            // « Garder pour plus tard » — juste sous l'ajout au panier, là où se
            // prend la décision de ne PAS acheter maintenant. C'est le moment où
            // la cliente allait fermer l'onglet.
            // Rien à proposer à une visiteuse non connectée : la liste de
            // souhaits est attachée au COMPTE (elle se perdrait au premier
            // nettoyage de cache), donc le bouton n'aurait fait que rediriger
            // vers la connexion. Une promesse qu'on ne tient pas au clic vaut
            // moins que pas de bouton du tout.
            // ⚠ `_me` n'existe qu'à partir de la section des avis, plus bas.
            const _connectee = (typeof Auth !== 'undefined') && !!Auth.getCurrentUser();
            if (!_connectee) return '';
            const dedans = window.wlHas && window.wlHas(p.id);
            return `<button class="pdp-lien-sec${dedans ? ' actif' : ''}"
              onclick="wlToggle('${DB.productRef(p)}', this)" aria-pressed="${dedans ? 'true' : 'false'}">
              ${dedans ? '♥' : '♡'} ${dedans
                ? (_isEN ? 'Saved for later' : 'Gardé pour plus tard')
                : (_isEN ? 'Save for later' : 'Garder pour plus tard')}
            </button>`;
          })()}
          <div id="pdp-look-area" hidden></div>
          <span id="pdp-cabine-lien"></span>
          </div>
          ${lookGrabHtml(p.id)}
          ${(() => {
            if (!p.finalSale) return '';
            const fp = p.finalSalePeriod;
            if (fp && fp.type === 'period' && fp.to) {
              const endDate = new Date(fp.to).toLocaleDateString(_isEN ? 'en-CA' : 'fr-CA', { year:'numeric', month:'long', day:'numeric' });
              return `<div style="margin-top:0.6rem;padding:0.6rem 0.85rem;background:linear-gradient(135deg,#7f1d1d,#b91c1c);color:#fff;border-radius:7px;font-size:0.8rem;font-weight:600;display:flex;align-items:center;gap:0.5rem">${_isEN?'Hurry! Offer ends on':'Faites vite ! Offre valide jusqu\'au'} ${endDate}</div>`;
            }
            return `<div style="margin-top:0.6rem;padding:0.55rem 0.85rem;background:rgba(127,29,29,0.07);border:1px solid rgba(127,29,29,0.2);border-radius:7px;font-size:0.78rem;color:#7f1d1d;display:flex;align-items:center;gap:0.4rem">${_isEN?'While supplies last':'Jusqu\'à épuisement de l\'inventaire'}</div>`;
          })()}
          ${/* LES GARANTIES REVIENNENT DANS LA COLONNE D'ACHAT, SOUS « Prenez tout le look » (2026-10-12, sa
               demande) : elles remplissent le vide sous « Ajouter la sélection ». */''}
          ${/* LES GARANTIES EN TUILES, L'ÉCO-RESPONSABLE EN SAUGE (vitrine 2026).
               Mêmes quatre phrases qu'avant, même règle de retour (un article en
               vente finale ou marqué sans retour le DIT, en rouge). */''}
          <div class="pdp-garanties">
            <span class="pdp-gar">${_vtIco('camion')}${_livGratuiteTxt()}</span>
            ${(p.noReturn || p.finalSale)
              ? `<span class="pdp-gar pdp-gar-non">${_vtIco('non')}${_isEN?'Returns not accepted for this product':'Retour non autorisé pour ce produit'}</span>`
              : `<span class="pdp-gar">${_vtIco('retour')}<span>${_retourTitre(_isEN, DB.getReturnPolicyDays())} ${_retourVoir(_isEN)}</span></span>`}
            <span class="pdp-gar">${_vtIco('cadenas')}${t('Paiement sécurisé')}</span>
            <span class="pdp-gar pdp-gar-eco">${_vtIco('feuille')}${t('Emballage éco-responsable')}</span>
          </div>
        </div>
      </div>
      ${/* DESCRIPTION ET LIVRAISON : SOUS LA PHOTO, AVANT LES AVIS (2026-10-12, sa demande). */''}
      <div class="container pdp-infos-bloc" style="padding-top:2.5rem">
        <div style="max-width:820px">
          ${window.szEnsembleVoletHtml ? szEnsembleVoletHtml(p, _isEN) : ''}
          <details class="pdp-volet" open>
            <summary>${t('Description')}</summary>
            <p style="font-size:0.92rem;line-height:1.7;color:var(--c-text)" id="pdp-desc-text">${pDesc}</p>
          </details>
          ${_pdpFibreHtml(p, _isEN)}
          ${window.szDimensionsVoletHtml ? szDimensionsVoletHtml(p, _isEN) : ''}
          ${window.szEntretienVoletHtml ? szEntretienVoletHtml(p, _isEN) : ''}
          <details class="pdp-volet">
            <summary>${_isEN?'Shipping and returns':'Livraison et retours'}</summary>
            <p style="font-size:0.9rem;line-height:1.7;color:var(--c-text);margin:0">${_livGratuiteTxt()}.<br>${(p.noReturn || p.finalSale)
              ? (_isEN?'This item cannot be returned.':'Cet article ne peut pas être retourné.')
              : _retourTitre(_isEN, DB.getReturnPolicyDays()) + '.'}</p>
            <!-- (2026-11-29, sa capture : « le lien n'est pas bien placé et on ne le voit pas bien ») : sur sa propre ligne, en or, avec sa flèche -->
            <a class="pdp-volet-lien" href="#retours" onclick="App.navigate('#retours');return false">${_isEN?'See our shipping and return policies':'Voir nos politiques de livraison et de retour'}<span aria-hidden="true">→</span></a>
          </details>
        </div>
      </div>
      ${(() => {
        // ── AVIS ──────────────────────────────────────────────────────────────
        const st = reviewStats(p.id);
        const _me = (typeof Auth !== 'undefined') ? Auth.getCurrentUser() : null;
        // L'IDENTIFIANT d'abord (audit 2026-10-09) : comparer le seul prénom donnait à une autre « Marie »
        // le statut « déjà écrit ». Le prénom ne sert plus que pour un avis ancien sans identifiant.
        const _miens = _me ? getReviewsAnyStatus(p.id).filter(r => r.userId ? String(r.userId) === String(_me.id) : (r.author && _me.firstName && r.author.startsWith(_me.firstName))) : [];
        const dejaEcrit = _miens.length > 0;
        const enAttente = _miens.some(r => r.status === 'pending');
        // ── QUI PEUT ÉCRIRE ────────────────────────────────────────────────────
        // ⚠ On ne propose d'écrire qu'à celles qui en ont RÉELLEMENT le droit :
        // le serveur exige une commande LIVRÉE contenant ce produit. Afficher le
        // formulaire à tout le monde — ou pire, inviter « soyez la première à
        // donner votre avis » — envoie contre un mur : le dépôt est refusé, et la
        // personne croit à une panne. Le même contrôle est refait côté serveur ;
        // celui-ci ne sert qu'à ne rien promettre qu'on ne tienne.
        const peutEcrire = (() => {
          if (!_me || typeof DB === 'undefined' || !DB.getOrdersByUser) return false;
          try {
            // ⚠ Les articles d'une commande portent `productId` (cart.js), pas `id` : comparer
            // `it.id` rendait ce test TOUJOURS faux — le formulaire ne s'ouvrait jamais, même
            // depuis l'invitation « Donner mon avis » (signalé le 2026-10-10).
            const _cles = new Set([String(p.id), String(p.ref || '')].filter(Boolean));
            return DB.getOrdersByUser(_me.id).some(o => (o.status === 'delivered')
              && (o.items || []).some(it => _cles.has(String(it.productId ?? it.id ?? ''))));
          } catch { return false; }
        })();
        const fitLbl = { petit: _isEN ? 'runs small' : 'taille petit',
                         fidele: _isEN ? 'true to size' : 'taille fidèle',
                         grand: _isEN ? 'runs large' : 'taille grand' };
        /* ══ L'EN-TÊTE DES AVIS, FAÇON MICAS (2026-10-11, sa demande : « on voit 5 étoiles et on a un
           bouton directement pour écrire un avis ») ══ La moyenne en grand avec ses 5 étoiles, la
           répartition 5 → 1, et le bouton « Écrire un avis » TOUJOURS là. Le bouton ne promet rien
           qu'on ne tienne : il ouvre le formulaire à qui a reçu l'article ; sinon il DIT pourquoi
           (connexion, commande pas encore livrée, avis déjà déposé) — voir Shop.avisEcrire.
           ⚠ Toujours pas de « 0 sur 5 » : sans avis, 5 étoiles vides et « Aucun avis pour l'instant ». */
        const _etatEcrire = !_me ? 'connexion' : dejaEcrit ? 'deja' : peutEcrire ? 'ok' : 'pas_livre';
        const _repart = [5, 4, 3, 2, 1].map((n) => {
          const c = st ? st.list.filter((r) => Math.round(Number(r.rating) || 0) === n).length : 0;
          const pct = st ? Math.round(c / st.count * 100) : 0;
          return `<div class="rv-barre"><span class="rv-barre-n">${n} <svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><polygon fill="#C49A6C" points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26"/></svg></span><span class="rv-barre-rail"><span style="width:${pct}%"></span></span><span class="rv-barre-c">${c}</span></div>`;
        }).join('');
        const _dom = st ? Object.entries(st.fits).sort((a, b) => b[1] - a[1])[0] : null;
        const _totFit = st ? st.fits.petit + st.fits.fidele + st.fits.grand : 0;
        const tete = `<div class="rv-resume">
            <div class="rv-moyenne">
              <strong class="rv-note">${st ? _noteTxt(st.avg, _isEN) : '–'}</strong>
              ${starsHtml(st ? st.avg : 0, 20)}
              <span class="rv-base">${st ? (_isEN ? `Based on ${_nbAvis(st.count, true)}` : `Selon ${_nbAvis(st.count, false)}`) : (_isEN ? 'No reviews yet' : "Aucun avis pour l'instant")}</span>
            </div>
            <div class="rv-repartition" aria-hidden="${st ? 'false' : 'true'}">${_repart}</div>
            <div class="rv-action">
              <button type="button" class="btn btn-primary rv-ecrire" data-etat="${_etatEcrire}" onclick="Shop.avisEcrire(this)">${_isEN ? 'Write a review' : 'Écrire un avis'}</button>
              ${(_totFit >= 3 && _dom && _dom[1] > 0) ? `<span class="rv-fit">${_isEN ? 'Fit: ' : 'Taille : '}<strong>${fitLbl[_dom[0]]}</strong></span>` : ''}
            </div>
          </div>
          <p class="rv-ecrire-msg" id="rv-ecrire-msg" role="status" aria-live="polite" hidden></p>`;
        // Ordre : la MEILLEURE note d'abord, la plus récente départageant les
        // ex æquo. ⚠ On ne coupe plus la liste (l'ancien `.slice(0, 6)` cachait
        // définitivement le 7e avis) : tout est rendu, et c'est la fenêtre
        // déroulante ci-dessous qui n'en montre que deux à la fois.
        const _avisTries = st ? [...st.list].sort((a, b) =>
          ((Number(b.rating) || 0) - (Number(a.rating) || 0))
          || String(b.createdAt || '').localeCompare(String(a.createdAt || ''))) : [];
        // ── LA PHOTO NE S'IMPOSE PLUS : ELLE S'OFFRE ───────────────────────────
        // Les vignettes de 84 px posaient un aplat de couleur sous chaque avis —
        // sur un tissu uni, un carré rouge vif de la taille d'un pouce écrase le
        // texte qu'on est venu lire et déséquilibre toute la fiche. Un lien discret
        // dit la même chose sans crier, et la visionneuse montre la photo EN GRAND
        // à qui la demande — mieux qu'une vignette de toute façon trop petite pour
        // juger d'un tombé. Les adresses partent dans un registre plutôt que dans
        // l'attribut `onclick` : une URL n'a pas à traverser du HTML.
        const liste = st ? _avisTries.map(r => {
          const _ph = (Array.isArray(r.photos) ? r.photos : []).slice(0, 3);
          if (_ph.length) (window._rvGal || (window._rvGal = {}))[r.id] = _ph;
          return `
            <div style="padding:1rem 0;border-top:1px solid var(--c-border)">
              <div style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;margin-bottom:0.35rem">
                ${starsHtml(Number(r.rating) || 0, 13)}
                <strong style="font-size:0.9rem">${_esc(r.author || '')}</strong>
                ${r.verified ? `<span style="font-size:0.72rem;color:#2E7D32;letter-spacing:0.04em">✓ ${_isEN ? 'Verified purchase' : 'Achat vérifié'}</span>` : ''}${r.recompense ? `<span style="font-size:0.72rem;color:#6B7080;letter-spacing:0.02em;margin-left:0.5rem">${_isEN ? 'Review rewarded with points' : 'Avis récompensé en points'}</span>` : ''}
                ${r.size ? `<span style="font-size:0.76rem;color:var(--c-text-muted)">${_isEN ? 'Size' : 'Taille'} ${_esc(r.size)}</span>` : ''}
                ${/* La photo tient en UN pictogramme, posé à la suite de la taille.
                     Elle reste une pièce à conviction qu'on va chercher, pas un
                     aplat de couleur qui écrase l'avis : la vignette de 84 px
                     déséquilibrait la fiche, et même le lien écrit prenait une
                     ligne pour lui seul. Le nombre de photos est dans l'infobulle
                     — la visionneuse, elle, affiche « 1 / 3 ». */''}
                ${_ph.length ? `<button type="button" onclick="rvGallery('${_esc(r.id)}',0)"
                        title="${_ph.length > 1
                          ? (_isEN ? `View the ${_ph.length} photos` : `Voir les ${_ph.length} photos`)
                          : (_isEN ? 'View the photo' : 'Voir la photo')}"
                        aria-label="${_ph.length > 1
                          ? (_isEN ? `View the ${_ph.length} photos` : `Voir les ${_ph.length} photos`)
                          : (_isEN ? 'View the photo' : 'Voir la photo')}"
                        style="background:none;border:none;padding:0;line-height:1;font-size:0.95rem;
                               cursor:zoom-in;user-select:none;opacity:.75">📷</button>` : ''}
              </div>
              ${r.title ? `<div style="font-weight:600;font-size:0.95rem;margin-bottom:0.2rem;overflow-wrap:anywhere">${_esc(r.title)}</div>` : ''}
              ${r.body ? `<p style="margin:0;font-size:0.92rem;line-height:1.6;color:var(--c-text);overflow-wrap:anywhere">${_esc(r.body)}</p>` : ''}
              ${r.reply ? `<div style="margin-top:0.55rem;padding:0.55rem 0.75rem;background:var(--c-accent-light);border-radius:6px;font-size:0.88rem;overflow-wrap:anywhere"><strong>${_isEN ? 'Our reply:' : 'Notre réponse :'}</strong> ${_esc(r.reply)}</div>` : ''}
            </div>`;
        }).join('') : '';
        // Le formulaire n'apparaît QUE pour une personne connectée. L'achat, lui,
        // est vérifié par le SERVEUR : ce test-ci n'est qu'un confort d'affichage,
        // il ne protège rien (voir review_submit).
        const form = (peutEcrire && !dejaEcrit) ? `
            <details id="pdp-avis-form" class="pdp-avis-form" style="margin-top:1rem;border:1px solid var(--c-border);border-radius:var(--radius);padding:0.9rem 1.1rem">
              <summary style="cursor:pointer;font-weight:600;user-select:none">${_isEN ? 'Your review' : 'Votre avis'}</summary>
              <div style="margin-top:0.9rem">
                ${/* LES AVIS RÉCOMPENSÉS (2026-10-07) : la même phrase que l'invitation, seulement
                     quand le serveur les dit offerts (programme actif ET boutique lancée). */''}
                ${(() => { const rc = (typeof Loyalty !== 'undefined' && Loyalty.avisRecompense) ? Loyalty.avisRecompense() : null;
                  if (!rc || !(rc.photoPts > 0)) return '';
                  const n = Number(rc.photoPts).toLocaleString(_isEN ? 'en-CA' : 'fr-CA');
                  return `<p style="margin:0 0 0.8rem;font-size:0.88rem;font-weight:600;color:var(--c-accent-text)">${_isEN
                    ? `Leave a review with a photo and receive ${n} points.`
                    : `Laissez un avis avec photo et recevez ${n} points.`}</p>`; })()}
                ${/* RELOOKING (2026-10-04) : la note en ÉTOILES et la taille en trois
                     pastilles, au lieu de deux menus déroulants. Les valeurs vivent
                     dans des champs cachés aux MÊMES identifiants : submitReview
                     les lit comme avant. */''}
                <div class="form-group"><span class="form-label" id="rv-rating-lbl">${_isEN ? 'Your rating' : 'Votre note'} *</span>
                  <input type="hidden" id="rv-rating" value="5">
                  <div class="rv-etoiles" role="radiogroup" aria-labelledby="rv-rating-lbl">${[1,2,3,4,5].map(n =>
                    `<button type="button" class="on" data-n="${n}" role="radio" aria-checked="${n === 5}" aria-label="${n} / 5" onclick="rvNote(${n})"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.2 6.1-.8z"/></svg></button>`).join('')}</div></div>
                <div class="form-group"><span class="form-label" id="rv-fit-lbl">${_isEN ? 'How does it fit?' : 'La taille est…'}</span>
                  <input type="hidden" id="rv-fit" value="fidele">
                  <div class="rv-taille" role="radiogroup" aria-labelledby="rv-fit-lbl">${['petit', 'fidele', 'grand'].map(k =>
                    `<button type="button" data-k="${k}" role="radio" aria-checked="${k === 'fidele'}" class="${k === 'fidele' ? 'on' : ''}" onclick="rvTaille('${k}')">${({ petit: _isEN ? 'Runs small' : 'Petite', fidele: _isEN ? 'True to size' : 'Fidèle', grand: _isEN ? 'Runs large' : 'Grande' })[k]}</button>`).join('')}</div></div>
                <div class="form-group"><label class="form-label" for="rv-title">${_isEN ? 'Title' : 'Titre'}</label>
                  <input class="form-control" id="rv-title" maxlength="120"></div>
                ${/* 256 caractères, et le compteur DIT ce qui reste. Un `maxlength`
                     sans compteur cesse simplement d'accepter les touches : on croit
                     à un clavier qui décroche, on efface, on recommence. Le nombre
                     visible transforme une limite subie en contrainte connue — et
                     l'avis se rédige plus court dès le départ. Le serveur applique
                     la même borne : le navigateur informe, il ne décide pas. */''}
                <div class="form-group"><label class="form-label" for="rv-body">${_isEN ? 'Your review' : 'Votre avis'}</label>
                  <textarea class="form-control" id="rv-body" rows="4" maxlength="256" oninput="rvCount()"></textarea>
                  <div id="rv-count" style="font-size:0.78rem;color:var(--c-text-muted);margin-top:0.25rem;text-align:right">${
                    _isEN ? '256 characters left' : '256 caractères restants'}</div></div>
                <div class="form-group">
                  <span class="form-label">${_isEN ? 'Photos (optional, up to 3)' : 'Photos (facultatif, 3 maximum)'}</span>
                  ${/* Le champ fichier natif (« Sélect. fichiers ») est caché : c'est
                       l'étiquette, dessinée en bouton, qui l'ouvre. */''}
                  <label class="btn btn-outline rv-photos-btn" for="rv-photos"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>${_isEN ? 'Add photos' : 'Ajouter des photos'}</label>
                  <input class="rv-photos-input" type="file" id="rv-photos" accept="image/jpeg,image/png,image/webp,image/gif" multiple
                         onchange="prepReviewPhotos(this,'${DB.productRef(p)}')">
                  <div id="rv-photos-prev" style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:0.5rem"></div>
                  <div id="rv-photos-msg" style="font-size:0.8rem;margin-top:0.3rem"></div>
                  <div style="font-size:0.78rem;color:var(--c-text-muted);margin-top:0.3rem">${_isEN
                    ? 'A photo worn shows the real colour and the fall of the fabric better than any description. Photos stay on your device until you send the review, and location data is removed.'
                    : 'Une photo portée montre la couleur réelle et le tombé du tissu mieux que toute description. Vos photos restent sur votre appareil jusqu’à l’envoi de l’avis, et les données de localisation en sont retirées.'}</div>
                </div>
                <div id="rv-msg" style="font-size:0.85rem;margin-bottom:0.5rem"></div>
                <button class="btn btn-primary" onclick="submitReview('${DB.productRef(p)}')">${_isEN ? 'Send my review' : 'Envoyer mon avis'}</button>
              </div>
            </details>`
          // Avis déposé mais pas encore approuvé : il faut le DIRE. Sans ce mot,
          // la cliente ne voit nulle part ce qu'elle a écrit et conclut que son
          // envoi s'est perdu — puis recommence, et le serveur la refuse.
          : (enAttente ? `<div style="margin-top:1rem;padding:0.7rem 0.9rem;border:1px solid var(--c-border);
                 border-radius:var(--radius);font-size:0.87rem;color:var(--c-text-muted)">${_isEN
                 ? 'Thank you — your review has been received and will appear once checked.'
                 : 'Merci — votre avis nous est parvenu et paraîtra après vérification.'}</div>` : '');
        // ── DEUX PRÉSENTATIONS SELON QU'IL Y A DES AVIS OU NON ─────────────────
        // Sans avis et sans droit d'écrire, la section n'a rien à dire : elle
        // devient UNE LIGNE discrète, alignée sur le reste de la page. Le grand
        // titre centré ouvrait un vide de plusieurs écrans sur un produit neuf —
        // c'est ce vide qui donnait l'impression d'une page inachevée.
        /* Pas connecté : le formulaire ne peut pas s'afficher (le serveur exige la session).
           Arriver depuis le courriel « Donner mon avis » sur une fiche muette faisait croire à
           un lien cassé : on propose de se connecter, puis on revient sur CETTE fiche. */
        const connexion = false ? `
          <p class="pdp-avis-connexion" style="margin:0.9rem 0 0;font-size:0.86rem;color:var(--c-text-muted)">${_isEN
            ? 'Received this item?' : 'Vous avez reçu cet article ?'}
            <button type="button" class="btn btn-outline btn-sm" style="margin-left:0.5rem" onclick="Shop.avisSeConnecter()">${_isEN
              ? 'Sign in to leave a review' : 'Connectez-vous pour donner votre avis'}</button></p>` : '';
        const discret = false;
        if (discret) {
          return `
      <div class="container" id="pdp-avis" style="padding-top:2.5rem;padding-bottom:2rem;scroll-margin-top:90px">
        <div style="max-width:820px;padding:1.15rem 0 0;border-top:1px solid var(--c-border);
                    display:flex;flex-wrap:wrap;align-items:baseline;gap:0.2rem 0.6rem;color:var(--c-text-muted);font-size:0.84rem">
          <span style="color:var(--c-text);font-weight:500">${_isEN ? 'No reviews yet' : "Aucun avis pour l'instant"}</span>
          <span style="font-size:0.8rem">${_isEN
            ? 'Reviews come from customers who received the item.'
            : 'Les avis proviennent des clients ayant reçu l\'article.'}</span>
        </div>
        ${connexion}
      </div>`;
        }
        return `
      <div class="container pdp-avis-bloc" style="padding-top:2.5rem;padding-bottom:3rem">
        <div id="pdp-avis" style="max-width:820px;scroll-margin-top:90px">
          <div style="display:flex;align-items:baseline;gap:0.75rem;padding-bottom:0.6rem;
                      border-bottom:2px solid var(--c-accent);margin-bottom:1rem">
            ${/* « Client(e)s » et non « clientes » : la boutique s'adresse d'abord
                 aux femmes, mais un homme qui achète un cadeau et le commente ne
                 doit pas lire un titre qui l'exclut. */''}
            <h2 style="margin:0;font-size:1.25rem">${_isEN ? 'Customer reviews' : 'Avis des clients'}</h2>
            ${st ? `<span style="color:var(--c-text-muted);font-size:0.86rem">${st.count} ${
              st.count > 1 ? (_isEN ? 'reviews' : 'avis') : (_isEN ? 'review' : 'avis')}</span>` : ''}
          </div>
          ${tete}
          ${liste ? `<div class="pdp-avis-fenetre${_avisTries.length > 2 ? ' a-defiler' : ''}">${liste}</div>` : ''}
          ${form}
          ${connexion}
        </div>
          ${/* LES QUESTIONS ET RÉPONSES (8.28.0, sa demande du 2026-11-05) : une question posée sur la fiche, répondue
               par l'équipe, reste visible pour les suivantes. Chargé APRÈS l'affichage (initPdpState → _qrCharger) :
               le serveur ne sert que les questions publiées. Aucun courriel demandé — la réponse paraît ici.
               DANS le bloc des avis : _pdpAvisPlacer le déplace sous la description sur ordinateur, avec eux. */''}
          <div class="pdp-qr-bloc" id="pdp-qr" data-pid="${DB.productRef(p)}">
            <div class="pdp-qr-tete"><h2>${_isEN ? 'Questions and answers' : 'Questions et réponses'}</h2></div>
            <div class="pdp-qr-liste" id="pdp-qr-liste"></div>
            <details class="pdp-qr-form" id="pdp-qr-form">
              <summary>${_isEN ? 'Ask a question about this item' : 'Poser une question sur cet article'}</summary>
              <form onsubmit="Shop._qrEnvoyer(event)" novalidate>
                <label class="form-label" for="pdp-qr-nom">${_isEN ? 'First name' : 'Prénom'}</label>
                <input class="form-control" id="pdp-qr-nom" maxlength="40" autocomplete="given-name" required>
                <label class="form-label" for="pdp-qr-texte">${_isEN ? 'Your question' : 'Votre question'}</label>
                <textarea class="form-control" id="pdp-qr-texte" rows="3" maxlength="500" required placeholder="${_isEN ? 'Is it lined? How does it fit?…' : 'Est-elle doublée ? Comment taille-t-elle ?…'}"></textarea>
            ${/* (8.30.0) Le courriel FACULTATIF : l'avis de la réponse. Connecté, l'adresse du compte suffit (le champ se cache). */''}
            ${(typeof Auth !== 'undefined' && Auth.getCurrentUser && Auth.getCurrentUser()) ? '' : `<label class="form-label" for="pdp-qr-email">${_isEN ? 'Email (optional, to be notified of the answer)' : 'Courriel (facultatif, pour être avisé de la réponse)'}</label>
            <input class="form-control" id="pdp-qr-email" type="email" maxlength="160" autocomplete="email">`}
                <input type="text" name="site" id="pdp-qr-site" tabindex="-1" autocomplete="off" class="pdp-qr-piege" aria-hidden="true">
                <p class="pdp-qr-note">${_isEN ? 'Your question and our answer will appear on this page, with your first name only. Your email is only used to notify you, then deleted.' : 'Votre question et notre réponse paraîtront sur cette page, avec votre prénom seulement. Votre courriel ne sert qu’à vous aviser, puis il est effacé.'}</p>
                <p class="pdp-qr-msg" id="pdp-qr-msg" role="status" hidden></p>
                <button type="submit" class="btn btn-primary" id="pdp-qr-btn">${_isEN ? 'Send my question' : 'Envoyer ma question'}</button>
              </form>
            </details>
          </div>
      </div>`;
      })()}
      ${/* « Complétez le look » a quitté le bas de la fiche (2026-10-11) : il vit sous la zone
           d'achat (lookGrabHtml). Le bloc reste celui du PANIER (lookPanierHtml). */''}
      ${tenueHtml(p, _isEN)}
      ${related.length > 0 ? `
      <hr class="divider" style="margin:3rem 0">
      <div class="section-header"><span class="section-eyebrow">${_isEN ? 'In the same category' : 'Dans la même catégorie'}</span><h2>${t('Vous aimerez aussi')}</h2></div>
      <div class="products-grid">${related.map(pr => renderProductCard(pr)).join('')}</div>` : ''}
      ${window.Recommendations ? (() => { const b = Recommendations.renderBlock(p.id,'product'); return b ? `<hr class="divider" style="margin:3rem 0">${b}` : ''; })() : ''}
    </div>`;
  };
const adjustColor = (hex, amount) => {
    try {
      let r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
      r = Math.max(0,Math.min(255,r+amount)); g = Math.max(0,Math.min(255,g+amount)); b = Math.max(0,Math.min(255,b+amount));
      return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
    } catch { return hex; }
  };
const _COLOR_MAP = {
    // Neutres & bases
    'noir':'#1C1C1E','blanc':'#F5F5F5','blanc cassé':'#FAF8F5','blanc optique':'#F8F8F8','blanc lunaire':'#F4FEFE','ivoire':'#FFFFF0','écru':'#F5F0E8','crème':'#FFF8E7','nude':'#E8C9A0',
    // Gris
    'gris':'#9E9E9E','gris clair':'#E0E0E0','gris chiné':'#BDBDBD','gris perle':'#D3D3D3','gris souris':'#808080','gris foncé':'#616161','gris anthracite':'#424242','gris acier':'#AFAFAF','gris fer':'#7F7F7F','gris de payne':'#677179','anthracite':'#303030','acier':'#71797E','ardoise':'#708090','fumée':'#BBD2E1','tourterelle':'#BBACAC',
    // Blancs & beiges
    'beige':'#E8D5B7','sable':'#C2A47E','champagne':'#F7E7CE','vanille':'#F3E5AB','lin':'#C7B69A','ficelle':'#C3A882','camel':'#C49A6C','paille':'#FEE347','chamois':'#D0C07A','grège':'#BBAE98','mastic':'#B3B191','beurre':'#F0E36B','bisque':'#FFE4C4',"coquille d'œuf":'#FDE9E0','cuisse de nymphe':'#FEE7F0','nacre':'#F0EAD6',
    // Jaunes
    'jaune':'#FDD835','jaune pâle':'#FFF59D','jaune moutarde':'#F9A825','jaune canari':'#E7F00D','jaune citron':'#F7FF3C','jaune de cobalt':'#FDEE00','jaune de mars':'#EED153','jaune de naples':'#FFF0BC','jaune impérial':'#FFE436','jaune mimosa':'#FEF86C',"bouton d'or":'#FCDC12','nankin':'#F7E269','soufre':'#FFFF6B','blé':'#E8D630','maïs':'#FFDE75','topaze':'#FAEA73','orpiment':'#FCD21C',
    // Oranges
    'orange':'#FF9800','orange brûlé':'#BF5700','abricot':'#FBCBA0','mandarine':'#F28500','capucine':'#FF5E4D','carotte':'#F4661B','citrouille':'#DF6D14','aurore':'#FFCB60','isabelle':'#FEA777',
    // Rouges
    'rouge':'#D32F2F','rouge vif':'#F44336','rouge bordeaux':'#722F37','vermillon':'#E34234','vermeil':'#FF0921','carmin':'#960018','cramoisi':'#DC143C','écarlate':'#ED0000','cinabre':'#DB1702','rouge feu':'#FF4901','rouge tomate':'#DE2916','ponceau':'#C60800','garance':'#EE1010','groseille':'#CF0A1D','rouge cerise':'#BB0B0B','rouge sang':'#850606','rouge cardinal':'#B82010','rouge anglais':'#F7230C','rouge indien':'#CD5C5C','rouge de falun':'#801818','rouge tomette':'#AE4A34',"rouge d'andrinople":'#A91101','sanguine':'#850606','nacarat':'#FC5D5D',
    // Roses
    'rose':'#FFB6C1','rose poudré':'#F4C2C2','rose vif':'#E91E8C','rose nude':'#F0C4B0','rose gold':'#D4A0A0','rose bonbon':'#FF69B4','rose mountbatten':'#997A8D','incarnat':'#FF6F7D','pelure d\'oignon':'#D58490',
    // Corail & saumon
    'corail':'#FF7F5E','saumon':'#F88E55','pêche':'#FFCBA4','terracotta':'#E07B54',
    // Bruns & terres
    'marron':'#795548','brun':'#6D4C41','chocolat':'#5D3A1A','noisette':'#9B7721','moka':'#6B3A2A','cognac':'#9B5523','caramel':'#7E3300','cannelle':'#7E5835','fauve':'#AD4F09','acajou':'#884201','tabac':'#9F551E','brou de noix':'#3F2204','cachou':'#2F1B0C','cacao':'#614B3A','café':'#462E01','bistre':'#856D4D','bitume':'#4E3D28','sépia':'#AE8964','taupe':'#967969','lavallière':'#8F5922','poil de chameau':'#B67823',
    // Rouille & brique
    'rouille':'#B7410E','brique':'#CB4154','tomette':'#CC5533','puce':'#4E1609','chaudron':'#85530F','sang de bœuf':'#730800',
    // Ocres & terres
    'ocre jaune':'#DFAF2C','ocre rouge':'#DD985C',"terre d'ombre":'#926D27','basané':'#8B6C42',
    // Bordeaux & vins
    'bordeaux':'#722F37','grenat':'#6E0B14','lie de vin':'#AC1E44','prune':'#5E2D57','aubergine':'#4A235A','rubis':'#E0115F','grenadine':'#E9383F',
    // Roses foncés & framboise
    'framboise':'#C72C48','fraise':'#BF3030','groseille':'#CF0A1D',
    // Mauves & violets
    'violet':'#7B1FA2','mauve':'#9C6B98','lavande':'#9575CD','lilas':'#CE93D8','parme':'#C0A0C0','améthyste':'#9966CC','pourpre':'#800080','zinzolin':'#6C0277','amarante':'#91283B','magenta':'#FF00FF','fuchsia':'#E91E8C','héliotrope':'#DF73FF','orchidée':'#DA70D6','glycine':'#C9A0DC','pervenche':'#CCCCFF','jacinthe':'#514E8A','indigo teinture':'#2E006C',"violet d'évêque":'#723E64',
    // Bleus
    'bleu':'#4A90D9','bleu denim':'#4A6FA5','bleu marine':'#1B2A4A','marine':'#1B2A4A','bleu ciel':'#87CEEB','bleu royal':'#2962FF','bleu nuit':'#1A237E','bleu glacier':'#B0D4E8','bleu pétrole':'#17697A','indigo':'#3F51B5','cobalt':'#0047AB','bleu acier':'#3A8EBA','bleu bleuet':'#5472AE','bleu canard':'#048B9A','bleu charrette':'#8EA2C6','bleu de cobalt':'#22427C','bleu de prusse':'#24445C','bleu électrique':'#2C75FF','bleu givré':'#80D0D0','bleu outremer':'#004787','bleu paon':'#067790','bleu persan':'#4E63CE','bleu roi':'#318CE7','bleu saphir':'#0131B4','bleu turquin':'#425B8A','azur':'#007FFF','safre':'#0131B4','smalt':'#003399','lapis-lazuli':'#26619C','cœruleum':'#357AB7',
    // Verts
    'vert':'#4CAF50','vert foncé':'#1B5E20','émeraude':'#2E7D6E','sauge':'#89A98A','vert kaki':'#6B6B3A','olive':'#808000','kaki':'#6B6B3A','pistache':'#BEF574','anis':'#8DB600','forêt':'#228B22','mousse':'#8A9A5B','vert bouteille':'#096A09','vert céladon':'#83A697',"vert d'eau":'#B0F2B6','vert-de-gris':'#95A595','vert de hooker':'#1B4F08','vert de vessie':'#22780F','vert épinard':'#175732','vert impérial':'#00561B','vert lichen':'#85C17E','vert oxyde de chrome':'#18391E','vert perroquet':'#3AF24B','vert poireau':'#4CA66B','vert pomme':'#34C924','vert prairie':'#57D53B','vert printemps':'#00FF7F','vert sapin':'#095228','vert sauge':'#689D71','vert tilleul':'#A5D152','vert véronèse':'#5A6521','avocat':'#568203','malachite':'#1FA055','jade':'#00A86B','sinople':'#149414','prasin':'#4CA66B','viride':'#40826D','glauque':'#649B88','lime':'#9EFD38','amande':'#82C46C','chartreuse':'#7FFF00',
    // Turquoise & cyan
    'turquoise':'#40E0D0','cyan':'#00BCD4','aqua':'#00BCD4','menthe':'#98D8C8','aigue-marine':'#79F8F8','sarcelle':'#008080','bis':'#766F64',
    // Métaux & brillants
    'or':'#D4AF37','doré':'#D4AF37','argent':'#C0C0C0','argenté':'#C0C0C0','bronze':'#CD7F32','cuivre':'#B87333','safran':'#F4C430','ambre':'#F0C300','flave':'#E6E697',
    // Spéciaux
    'multicolore':'linear-gradient(135deg,#FF6B6B,#4ECDC4,#45B7D1)',
  };
const colorNameToHex = (name) => {
    if (!name) return '#CCC';
    const key = name.toLowerCase();
    if (_COLOR_MAP[key]) return _COLOR_MAP[key];
    if (typeof DB !== 'undefined') {
      const cc = DB.getInvMeta().customColors || {};
      if (cc[key]) return cc[key];
    }
    return '#CCC';
  };
const couleurNom = (c) => {
    const s = String(c == null ? '' : c);
    if (!s || typeof Lang === 'undefined' || !Lang.isEN()) return s;
    const a = Lang.t(s);
    if (a !== s) return a;
    const b = Lang.t(s.toLowerCase());
    return b !== s.toLowerCase() ? b.charAt(0).toUpperCase() + b.slice(1) : s;
  };
return { renderProductCard, renderProductDetail, adjustColor };
})();
return { Lang, Currency, Promo, Shop, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["billing","products","reviews"] };
};
