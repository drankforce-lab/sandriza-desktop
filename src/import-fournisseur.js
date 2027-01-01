'use strict';

/*
 * LE COLLECTEUR DES SITES FOURNISSEURS (8.33.0, sa demande du 2026-11-17)
 * =============================================================================
 * « On choisit un site de nos fournisseurs ; selon le nom du produit, le module
 *   fait une recherche sur le site, récupère les informations et les photos, et
 *   prépare des fiches produit. »
 *
 * ⚠ POURQUOI ICI, DANS LE PROCESSUS PRINCIPAL, ET PAS DANS LE SITE NI AU SERVEUR.
 *   · Le site (la page) ne peut pas lire une page d'un autre domaine (CORS).
 *   · Le serveur (Render, en Oregon) se ferait refuser par les protections
 *     anti-robots de bien des boutiques, et chaque recherche passerait par lui.
 *   · L'application, elle, lit la page comme le ferait le navigateur du poste.
 *
 * ⚠ TROIS FAÇONS DE TROUVER, DE LA PLUS FIABLE À LA PLUS GÉNÉRALE :
 *   1. SHOPIFY : /search/suggest.json (recherche) et /products/<poignée>.js (la
 *      fiche complète : photos, variantes, tailles, couleurs, prix).
 *   2. WOOCOMMERCE : l'API publique « Store » (/wp-json/wc/store/v1/products).
 *   3. N'IMPORTE QUEL AUTRE SITE : la page de recherche (gabarit réglé dans la
 *      fiche du fournisseur, sinon les adresses usuelles), puis la page du
 *      produit, lue par ses données structurées (JSON-LD schema.org, OpenGraph)
 *      et, en dernier recours, par sa structure (titre, galerie, listes de tailles).
 *      Une page dessinée par JavaScript est RENDUE dans une fenêtre cachée,
 *      cloisonnée (voir rendre()).
 *
 * ⚠ LES ANALYSEURS SONT PURS (des chaînes en entrée, des objets en sortie) : le
 *   banc tools/banc-import-fournisseur.js les éprouve sur des pages d'essai, sans
 *   réseau. Electron n'est chargé qu'au moment de rendre ou de décoder une image.
 *
 * ⚠ SÉCURITÉ.
 *   · Une page de fournisseur est du contenu ÉTRANGER : rendue dans une session
 *     à part (« fournisseurs », jamais celle de l'administration), bac à sable,
 *     sans Node, sans aperçu, sans fenêtres surgissantes ni téléchargements, sans
 *     permission (caméra, notifications…). Rien de ce qu'elle contient n'est
 *     affiché tel quel : on en extrait du TEXTE, que les fenêtres échappent.
 *   · Aucune adresse locale ou privée (localhost, 10.x, 192.168.x…) n'est lue :
 *     une page piégée ne peut pas faire sonder le réseau de la boutique.
 *   · Les liens de produit doivent rester sur le site du fournisseur ; seules
 *     les images peuvent venir d'ailleurs (leurs CDN).
 *   · Aucun renseignement de la boutique ne part vers le fournisseur : on
 *     n'envoie que le nom cherché.
 */

const AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const MAX_HTML = 6 * 1024 * 1024;
const MAX_IMAGE = 15 * 1024 * 1024;
const MAX_IMAGES = 12;
const COTE_MAX = 1600;   // côté le plus long d'une photo rapportée (la boutique la réduit encore)

/* ══ OUTILS PURS ══════════════════════════════════════════════════════════ */

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê',
  agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', ucirc: 'û', ugrave: 'ù', icirc: 'î', iuml: 'ï', euml: 'ë',
  rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', ndash: '–', mdash: '—', laquo: '«', raquo: '»',
  deg: '°', reg: '®', trade: '™', copy: '©', times: '×', middot: '·', bull: '•', Eacute: 'É', Agrave: 'À' };
function decoder(s) {
  return String(s == null ? '' : s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return (n > 0 && n < 0x110000) ? String.fromCodePoint(n) : '';
    }
    return Object.prototype.hasOwnProperty.call(ENTITES, e) ? ENTITES[e] : m;
  });
}

/** Du HTML vers un texte lisible : paragraphes et puces gardés, balises et scripts retirés. */
function texteDeHtml(html, max) {
  let s = String(html || '');
  s = s.replace(/<(script|style|noscript|template|svg|iframe)[\s\S]*?<\/\1>/gi, ' ');
  s = s.replace(/<!--[\s\S]*?-->/g, ' ');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<li[^>]*>/gi, '\n• ');
  s = s.replace(/<\/(p|div|li|ul|ol|h[1-6]|tr|section|article|table)>/gi, '\n');
  s = s.replace(/<[^>]+>/g, ' ');
  s = decoder(s);
  s = s.replace(/[ \t\f\v ]+/g, ' ');
  const lignes = s.split('\n').map((l) => l.trim()).filter((l) => l && l !== '•');
  // Les lignes répétées (un texte rendu deux fois, version mobile et ordinateur) n'apparaissent qu'une fois.
  const vues = new Set(), out = [];
  lignes.forEach((l) => { const k = l.toLowerCase(); if (!vues.has(k)) { vues.add(k); out.push(l); } });
  const t = out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return max ? t.slice(0, max) : t;
}

function attributs(balise) {
  const a = {};
  String(balise || '').replace(/([\w:.-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>"']+))/g, (m, k, v, d, s2, n) => {
    a[k.toLowerCase()] = decoder(d != null ? d : (s2 != null ? s2 : n));
    return m;
  });
  return a;
}

/** Une adresse absolue, http(s), publique — sinon null. */
function urlSure(brut, base) {
  let u;
  try { u = new URL(String(brut || '').trim(), base || undefined); } catch (e) { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (u.username || u.password) return null;
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!h || h === 'localhost' || /\.(local|localhost|internal|lan|home)$/.test(h) || h.indexOf('.') < 0 && h.indexOf(':') < 0) return null;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) {
    const p = h.split('.').map(Number);
    if (p[0] === 10 || p[0] === 127 || p[0] === 0 || (p[0] === 169 && p[1] === 254) || (p[0] === 192 && p[1] === 168)
      || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || p[0] >= 224) return null;
  }
  if (h.indexOf(':') >= 0) return null;   // les adresses IPv6 littérales : aucun fournisseur n'en sert
  u.hash = '';
  return u;
}

/** Le domaine « de base » (boutique.exemple.com → exemple.com), pour garder les liens sur le site. */
function domaineDe(h) {
  const p = String(h || '').toLowerCase().replace(/^www\./, '').split('.');
  if (p.length <= 2) return p.join('.');
  // co.uk, com.au, qc.ca… : on garde trois morceaux quand l'avant-dernier est court.
  return (p[p.length - 2].length <= 3 && p[p.length - 1].length === 2) ? p.slice(-3).join('.') : p.slice(-2).join('.');
}
function memeSite(u, base) {
  try { return domaineDe(new URL(u).hostname) === domaineDe(new URL(base).hostname); } catch (e) { return false; }
}

/* ── LA RESSEMBLANCE ENTRE LE NOM CHERCHÉ ET UN RÉSULTAT ──────────────────── */
function normal(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim();
}
const MOTS_VIDES = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'en', 'et', 'a', 'au', 'pour', 'the', 'and', 'of', 'with', 'avec', 'un', 'une']);
function mots(s) { return normal(s).split(' ').filter((m) => m && !MOTS_VIDES.has(m)); }
/** 0 à 1 : la part des mots cherchés présents dans le résultat, tempérée par la longueur du résultat. */
function similarite(cherche, titre) {
  const a = mots(cherche), b = mots(titre);
  if (!a.length || !b.length) return 0;
  const sb = new Set(b);
  let communs = 0;
  a.forEach((m) => {
    if (sb.has(m)) communs += 1;
    else if (m.length >= 4 && b.some((x) => x.indexOf(m) === 0 || m.indexOf(x) === 0 && x.length >= 4)) communs += 0.7;
  });
  const rappel = communs / a.length;
  const precision = Math.min(1, communs / b.length);
  let s = 0.75 * rappel + 0.25 * precision;
  if (normal(titre).indexOf(normal(cherche)) >= 0) s = Math.max(s, 0.95);
  // une référence (sku) cherchée telle quelle et retrouvée : certitude
  if (/\d/.test(cherche) && normal(cherche).replace(/ /g, '').length >= 4 && normal(titre).replace(/ /g, '').indexOf(normal(cherche).replace(/ /g, '')) >= 0) s = 1;
  return Math.round(Math.min(1, s) * 100) / 100;
}

/* ── LES PHOTOS : une seule par image, dans sa plus grande version ──────────── */
function imageGrande(u) {
  let s = String(u || '');
  if (!s) return '';
  if (s.indexOf('//') === 0) s = 'https:' + s;
  // Shopify : …/photo_300x300.jpg?v=1 ou ?width=300 → la grande, bornée à COTE_MAX
  if (/cdn\.shopify\.com|\/cdn\/shop\//i.test(s)) {
    s = s.replace(/_(\d+x\d*|\d*x\d+|small|medium|large|grande|compact|thumb|pico|icon|master)(@2x)?(?=\.(jpe?g|png|webp|gif))/i, '');
    s = s.replace(/([?&])(width|height|crop)=[^&]*/gi, '$1').replace(/[?&]+$/, '').replace(/\?&/, '?');
    // format=jpg : sans lui le CDN sert du WebP, que l'application ne sait ni mesurer ni réduire (nativeImage)
    s = s.replace(/([?&])format=[^&]*/gi, '$1').replace(/[?&]+$/, '');
    s += (s.indexOf('?') >= 0 ? '&' : '?') + 'width=' + COTE_MAX + '&format=jpg';
  }
  // WordPress : photo-300x400.jpg → photo.jpg
  s = s.replace(/-\d{2,4}x\d{2,4}(?=\.(jpe?g|png|webp)(\?|$))/i, '');
  return s;
}
function cleImage(u) {
  return String(u || '').replace(/^https?:/, '').replace(/[?#].*$/, '')
    .replace(/_(\d+x\d*|\d*x\d+)(?=\.\w+$)/, '').replace(/-\d{2,4}x\d{2,4}(?=\.\w+$)/, '').toLowerCase();
}
function imagesUniques(liste, base) {
  const vues = new Set(), out = [];
  (liste || []).forEach((x) => {
    const src = typeof x === 'string' ? x : (x && (x.src || x.url || x.contentUrl || x['@id'])) || '';
    if (!src || /^data:/i.test(src)) return;
    const u = urlSure(imageGrande(src), base);
    if (!u) return;
    if (/\.(svg|gif)(\?|$)/i.test(u.pathname) || /(logo|icon|sprite|placeholder|spinner|loader|badge|flag|payment)/i.test(u.pathname)) return;
    const k = cleImage(u.href);
    if (vues.has(k)) return;
    vues.add(k); out.push(u.href);
  });
  return out.slice(0, MAX_IMAGES);
}

/* ── LES VARIANTES : quelles options sont des tailles, lesquelles des couleurs ── */
const RX_TAILLE = /^(taille|tailles|size|sizes|grandeur|pointure|talla|gr[oö]sse)s?$/i;
const RX_COULEUR = /^(couleur|couleurs|color|colour|colors|colours|coloris|teinte|farbe)s?$/i;
function nomOption(n) { return normal(n).replace(/\s+/g, ''); }
function estTaille(n) { return RX_TAILLE.test(nomOption(n)) || /taille|size|pointure/.test(normal(n)); }
function estCouleur(n) { return RX_COULEUR.test(nomOption(n)) || /couleur|colou?r|coloris/.test(normal(n)); }
function uniques(l) {
  const v = new Set(), o = [];
  (l || []).forEach((x) => { const s = String(x == null ? '' : x).trim(); const k = s.toLowerCase(); if (s && s.length <= 40 && !v.has(k)) { v.add(k); o.push(s); } });
  return o.slice(0, 40);
}

function prixNombre(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : null;
  let s = String(v).replace(/[^\d.,-]/g, '');
  if (/,\d{2}$/.test(s) && s.indexOf('.') < 0) s = s.replace(',', '.');
  s = s.replace(/,(?=\d{3}\b)/g, '').replace(/,/g, '.');
  const n = parseFloat(s);
  return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

/* ══ LES PRIX EN QUANTITÉ (paliers) ═══════════════════════════════════════
   Sa demande (2026-11-17) : « si tu vois que le prix en quantité est moins cher, alerte-moi ».
   Mesuré chez Everful : la grille « 1 - 9 Pieces $6.92 / 10 - 19 Pieces $6.79 / … / ≥ 30 Pieces $6.51 », et le
   JSON-LD n'en donne que lowPrice (6.51) — LE PRIX À 30 PIÈCES, que l'on prenait pour le prix unitaire.
   Deux sources : priceSpecification + eligibleQuantity (JSON-LD), puis la grille écrite dans la page.
   Rend [{ min, max, prix }] trié par quantité, ou [] — une grille n'est retenue que si elle a ≥ 2 paliers et que
   le prix ne MONTE jamais avec la quantité (sinon ce n'est pas une grille de quantités, c'est autre chose). */
const RX_UNITE = '(?:pi[eè]ces?|pieces?|pcs?|units?|unit[eé]s?|items?|articles?|morceaux|qty|qt[eé]s?)';
const RX_PRIX_TXT = '(?:(?:US|CA|C|AU)?\\s?\\$\\s?(\\d+(?:[.,]\\d{1,2})?)|(\\d+(?:[.,]\\d{1,2})?)\\s?\\$|(?:€|£|¥|USD|CAD|EUR)\\s?(\\d+(?:[.,]\\d{1,2})?))';
function grilleValide(l) {
  const p = l.filter((x) => x && x.min >= 1 && x.prix > 0).sort((a, b) => a.min - b.min);
  const u = [];
  p.forEach((x) => { if (!u.length || u[u.length - 1].min !== x.min) u.push(x); });
  if (u.length < 2) return [];
  for (let i = 1; i < u.length; i++) if (u[i].prix > u[i - 1].prix + 0.001) return [];
  if (!(u[u.length - 1].prix < u[0].prix)) return [];
  return u.slice(0, 8).map((x, i) => ({ min: x.min, max: x.max || (u[i + 1] ? u[i + 1].min - 1 : null), prix: x.prix }));
}
function paliersDe(html, prod) {
  // ① JSON-LD : offers[].priceSpecification[] avec eligibleQuantity.minValue
  const ld = [];
  const offres = prod ? [].concat(prod.offers || []) : [];
  if (prod) [].concat(prod.hasVariant || []).forEach((v) => { if (v && typeof v === 'object') [].concat(v.offers || []).forEach((o) => offres.push(o)); });
  offres.forEach((o) => {
    [].concat((o && o.priceSpecification) || []).forEach((ps) => {
      const q = ps && ps.eligibleQuantity;
      const min = q ? parseInt(q.minValue != null ? q.minValue : q.value, 10) : NaN;
      const prix = prixNombre(ps && ps.price);
      if (min >= 1 && prix) ld.push({ min, max: q && q.maxValue ? parseInt(q.maxValue, 10) || null : null, prix });
    });
  });
  const g1 = grilleValide(ld);
  if (g1.length) return g1;
  // ② la grille écrite : « 1 - 9 Pieces $6.92 », « 10-19 pcs : 6,79 $ », « ≥ 30 Pieces $6.51 », « 50+ units $5.90 »
  const t = texteDeHtml(String(html || '').replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' '), 200000).replace(/\s+/g, ' ');
  const rx = new RegExp('(?:(\\d{1,5})\\s?(?:-|–|~|à|to)\\s?(\\d{1,5})|(?:≥|>=|plus de|over|min\\.?)\\s?(\\d{1,5})|(\\d{1,5})\\s?\\+)\\s?' + RX_UNITE + '\\+?\\s?[:=]?\\s?' + RX_PRIX_TXT, 'gi');
  const brut = [];
  let m;
  while ((m = rx.exec(t)) && brut.length < 40) {
    const min = parseInt(m[1] || m[3] || m[4], 10);
    const max = m[2] ? parseInt(m[2], 10) : null;
    const prix = prixNombre(m[5] || m[6] || m[7]);
    if (min >= 1 && prix && (!max || max >= min)) brut.push({ min, max, prix });
  }
  // une même grille répétée (vignette + tableau) : la première série croissante suffit
  const serie = [];
  brut.forEach((x) => { if (!serie.length || x.min > serie[serie.length - 1].min) serie.push(x); });
  return grilleValide(serie);
}

/* ══ ANALYSEURS DE PAGE ═══════════════════════════════════════════════════ */

/** Les blocs JSON-LD d'une page, à plat (les @graph dépliés). */
function jsonLd(html) {
  const out = [];
  const rx = /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = rx.exec(String(html || '')))) {
    let t = m[1].trim().replace(/^<!\[CDATA\[|\]\]>$/g, '').replace(/^\s*<!--|-->\s*$/g, '');
    let o = null;
    try { o = JSON.parse(t); } catch (e) {
      try { o = JSON.parse(t.replace(/[\u0000-\u001f]+/g, ' ')); } catch (e2) { o = null; }
    }
    if (!o) continue;
    const pile = Array.isArray(o) ? o.slice() : [o];
    while (pile.length) {
      const x = pile.shift();
      if (!x || typeof x !== 'object') continue;
      if (Array.isArray(x)) { pile.push(...x); continue; }
      out.push(x);
      if (Array.isArray(x['@graph'])) pile.push(...x['@graph']);
      if (x.mainEntity && typeof x.mainEntity === 'object') pile.push(x.mainEntity);
    }
  }
  return out;
}
function aType(o, t) {
  const v = o && o['@type'];
  return Array.isArray(v) ? v.some((x) => String(x).toLowerCase() === t) : String(v || '').toLowerCase() === t;
}

function metas(html) {
  const m = {};
  String(html || '').replace(/<meta\b[^>]*>/gi, (b) => {
    const a = attributs(b);
    const k = (a.property || a.name || a.itemprop || '').toLowerCase();
    if (k && a.content != null && !(k in m)) m[k] = a.content;
    return b;
  });
  return m;
}

/** Une page de produit (HTML) → la fiche brute. `url` : l'adresse de la page (base des liens relatifs). */
function analyserProduitHtml(html, url) {
  const h = String(html || '');
  const blocs = jsonLd(h);
  const groupe = blocs.find((o) => aType(o, 'productgroup'));
  const prod = groupe || blocs.find((o) => aType(o, 'product'));
  const mt = metas(h);
  const f = { url: String(url || ''), plateforme: 'page', titre: '', description: '', marque: '', sku: '', prix: null, devise: '',
    images: [], tailles: [], couleurs: [], composition: '', source: [], paliers: [] };

  if (prod) {
    f.source.push('json-ld');
    f.titre = texteDeHtml(prod.name || '');
    f.description = texteDeHtml(prod.description || '', 4000);
    const br = prod.brand;
    f.marque = texteDeHtml(typeof br === 'string' ? br : (br && br.name) || '');
    f.sku = String(prod.sku || prod.mpn || prod.productGroupID || '').slice(0, 60);
    f.composition = texteDeHtml(prod.material || '', 200);
    let imgs = [].concat(prod.image || []);
    const variantes = [].concat(prod.hasVariant || []);
    const offres = [].concat(prod.offers || []);
    f.variantes = [];
    variantes.forEach((v, k) => {
      if (!v || typeof v !== 'object') return;
      imgs = imgs.concat(v.image || []);
      // (2026-12-03) la variante elle-même : sa taille, sa couleur, son prix et sa disponibilité (quantités à commander)
      const vo = [].concat(v.offers || [])[0] || {};
      let vt = v.size ? (typeof v.size === 'object' ? v.size.name : v.size) : '', vc = v.color || '';
      (v.additionalProperty || []).forEach((p) => { if (p && estTaille(p.name) && !vt) vt = p.value; else if (p && estCouleur(p.name) && !vc) vc = p.value; });
      f.variantes.push({ id: String(v.sku || v['@id'] || ('v' + k)).slice(0, 60), taille: texteDeHtml(String(vt || '')), couleur: texteDeHtml(String(vc || '')),
        titre: texteDeHtml(v.name || '').slice(0, 80), prix: prixNombre(vo.price), avant: null,
        dispo: !/OutOfStock|SoldOut|Discontinued/i.test(String(vo.availability || '')), sku: String(v.sku || '').slice(0, 60) });
      if (v.size) f.tailles.push(typeof v.size === 'object' ? v.size.name : v.size);
      if (v.color) f.couleurs.push(v.color);
      [].concat(v.offers || []).forEach((o) => offres.push(o));
      (v.additionalProperty || []).forEach((p) => {
        if (p && estTaille(p.name)) f.tailles.push(p.value);
        else if (p && estCouleur(p.name)) f.couleurs.push(p.value);
      });
    });
    if (prod.size) f.tailles = f.tailles.concat(prod.size);
    if (prod.color) f.couleurs = f.couleurs.concat(prod.color);
    f.images = imagesUniques(imgs, url);
    const o = offres.map((x) => (x && x['@type'] === 'AggregateOffer') ? Object.assign({}, x, { price: x.lowPrice || x.price }) : x)
      .find((x) => x && prixNombre(x.price != null ? x.price : (x.priceSpecification && x.priceSpecification.price)) != null);
    if (o) { f.prix = prixNombre(o.price != null ? o.price : o.priceSpecification.price); f.devise = String(o.priceCurrency || (o.priceSpecification && o.priceSpecification.priceCurrency) || ''); }
  }
  // OpenGraph et métadonnées : complètent ce qui manque.
  if (!f.titre) f.titre = texteDeHtml(mt['og:title'] || mt['twitter:title'] || '');
  if (!f.description) f.description = texteDeHtml(mt['og:description'] || mt.description || '', 4000);
  if (!f.marque) f.marque = texteDeHtml(mt['product:brand'] || mt['og:brand'] || '');
  if (f.prix == null) {
    f.prix = prixNombre(mt['product:price:amount'] || mt['og:price:amount'] || mt.price);
    if (f.prix != null) f.devise = mt['product:price:currency'] || mt['og:price:currency'] || f.devise;
  }
  if (mt['og:title']) f.source.push('opengraph');
  const ogImgs = [];
  String(h).replace(/<meta\b[^>]*>/gi, (b) => { const a = attributs(b); if (/^(og:image(:secure_url)?|twitter:image)$/i.test(a.property || a.name || '') && a.content) ogImgs.push(a.content); return b; });
  // Le titre de la page en dernier recours : le <h1>, sinon <title> sans le nom du site.
  if (!f.titre) {
    const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(h);
    f.titre = h1 ? texteDeHtml(h1[1]) : texteDeHtml(((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(h) || [])[1] || '').split(/\s[|–—-]\s/)[0]);
    if (f.titre) f.source.push('structure');
  }
  // Les photos : celles des données structurées d'abord, puis la galerie de la page.
  if (f.images.length < 2) {
    const gal = [];
    String(h).replace(/<img\b[^>]*>/gi, (b) => {
      const a = attributs(b);
      const cands = [a['data-zoom-image'], a['data-large_image'], a['data-zoom'], a['data-full'], a['data-src-large'], a['data-original'], a['data-src'], a.src];
      if (a.srcset || a['data-srcset']) {
        const plus = String(a.srcset || a['data-srcset']).split(',').map((x) => x.trim().split(/\s+/))
          .sort((x, y) => (parseInt(y[1], 10) || 0) - (parseInt(x[1], 10) || 0))[0];
        if (plus && plus[0]) cands.unshift(plus[0]);
      }
      const src = cands.find((x) => x && !/^data:/i.test(x));
      const cl = String((a.class || '') + ' ' + (a.alt || '') + ' ' + (a.id || '')).toLowerCase();
      const larg = parseInt(a.width, 10) || 0;
      if (src && (/(product|produit|gallery|galerie|zoom|main|primary|wp-post-image|featured|slide)/.test(cl) || /\/(products?|produits?|catalog|media\/catalog|uploads)\//i.test(src) || larg >= 400)) gal.push(src);
      return b;
    });
    f.images = imagesUniques(f.images.concat(ogImgs, gal), url);
  } else {
    f.images = imagesUniques(f.images.concat(ogImgs), url);
  }
  // Les tailles et couleurs d'une liste déroulante de variantes.
  String(h).replace(/<select\b([^>]*)>([\s\S]*?)<\/select>/gi, (m, at, corps) => {
    const a = attributs(at);
    const etiq = [a.name, a.id, a['aria-label'], a['data-option-name'], a['data-attribute_name']].filter(Boolean).join(' ');
    const valeurs = [];
    corps.replace(/<option\b([^>]*)>([\s\S]*?)<\/option>/gi, (mm, oa, t) => {
      const v = texteDeHtml(t);
      if (v && !/^(choisir|choose|select|s[eé]lectionne|--|taille|size|couleur|colou?r)/i.test(v)) valeurs.push(v.replace(/\s*[-–(].*(epuis|sold|rupture|indispon).*$/i, '').trim());
      return mm;
    });
    if (estTaille(etiq)) f.tailles = f.tailles.concat(valeurs);
    else if (estCouleur(etiq)) f.couleurs = f.couleurs.concat(valeurs);
    return m;
  });
  f.tailles = uniques(f.tailles.map((x) => texteDeHtml(String(x))));
  f.couleurs = uniques(f.couleurs.map((x) => texteDeHtml(String(x))));
  /* LES PALIERS : le prix de la fiche devient celui du PLUS PETIT palier (l'achat à l'unité ou au minimum de
     commande). ⚠ Sans eux, le lowPrice d'une AggregateOffer était pris — chez Everful, le prix à 30 pièces. */
  f.paliers = paliersDe(h, prod);
  if (f.paliers.length) {
    f.prix = f.paliers[0].prix;
    f.qteMin = f.paliers[0].min;
    if (!f.devise) f.devise = mt['product:price:currency'] || mt['og:price:currency'] || '';
  }
  /* (2026-12-03) Un site sans variantes publiées : les variantes se BÂTISSENT de ses listes de tailles et couleurs (une
     par combinaison), sinon une seule — pour que les quantités se choisissent quand même, et que le robot de panier
     sache quoi choisir sur la page. */
  if (!f.variantes || !f.variantes.length) {
    const tl = f.tailles.length ? f.tailles : [''], cl = f.couleurs.length ? f.couleurs : [''];
    f.variantes = [];
    tl.forEach((t) => cl.forEach((c) => { if (f.variantes.length < 120) f.variantes.push({ id: 'c' + f.variantes.length, taille: t, couleur: c, titre: '', prix: f.prix, avant: null, dispo: true, sku: '' }); }));
  }
  f.titre = f.titre.slice(0, 160);
  f.marque = f.marque.slice(0, 60);
  return f;
}

/** La fiche d'un produit Shopify (/products/<poignée>.js) → la fiche brute. */
function shopifyVersFiche(p, url) {
  const f = { url: String(url || ''), plateforme: 'shopify', titre: '', description: '', marque: '', sku: '', prix: null, devise: '',
    images: [], tailles: [], couleurs: [], composition: '', source: ['shopify'] };
  if (!p || typeof p !== 'object') return f;
  f.titre = texteDeHtml(p.title || '').slice(0, 160);
  f.description = texteDeHtml(p.description || p.body_html || '', 4000);
  f.marque = texteDeHtml(p.vendor || '').slice(0, 60);
  const vars = Array.isArray(p.variants) ? p.variants : [];
  f.sku = String((vars.find((v) => v && v.sku) || {}).sku || '').slice(0, 60);
  // /products/x.js donne le prix en CENTS ; /products/x.json, en dollars (chaîne « 49.00 »).
  const v0 = vars.find((v) => v && v.price != null);
  if (v0) f.prix = typeof v0.price === 'number' ? prixNombre(v0.price / 100) : prixNombre(v0.price);
  const opts = Array.isArray(p.options) ? p.options : [];
  opts.forEach((o, i) => {
    const nom = typeof o === 'string' ? o : (o && o.name) || '';
    let valeurs = (o && Array.isArray(o.values)) ? o.values : vars.map((v) => v && v['option' + (i + 1)]);
    valeurs = valeurs.map((x) => (x && typeof x === 'object') ? x.name || x.value : x);
    if (estTaille(nom)) f.tailles = f.tailles.concat(valeurs);
    else if (estCouleur(nom)) f.couleurs = f.couleurs.concat(valeurs);
  });
  f.tailles = uniques(f.tailles); f.couleurs = uniques(f.couleurs);
  /* (2026-12-03, sa demande : quantités par taille et couleur, panier chez le fournisseur) LES VARIANTES : l'identifiant
     Shopify sert au lien de panier (/cart/<id>:<qte>), le prix barré (compare_at_price) dit une SOLDE. Une option qui
     n'est ni taille ni couleur (« Style », « Stone ») tient lieu de couleur. */
  const nomsOpt = opts.map((o) => typeof o === 'string' ? o : (o && o.name) || '');
  let iT = nomsOpt.findIndex(estTaille), iC = nomsOpt.findIndex(estCouleur);
  // (2026-12-03) un bijou : la LONGUEUR de la chaîne tient lieu de taille quand il n'y a pas de taille
  if (iT < 0) iT = nomsOpt.findIndex((n) => /length|longueur/i.test(n));
  if (iC < 0) iC = nomsOpt.findIndex((n, i) => i !== iT && n && !/^title$/i.test(n));
  /* (2026-12-03, sa réponse : « le métal et la pierre, ce sont des choix ») DEUX options de couleur ou plus (Ason :
     « Color » le métal, « Color-1 » la pierre) : chaque combinaison devient UNE couleur de la fiche, « Gold / Ruby »,
     pour que la cliente retrouve les deux choix et que les quantités se posent par combinaison. */
  const iCs = nomsOpt.map((n, i) => (i !== iT && estCouleur(n)) ? i : -1).filter((i) => i >= 0);
  const coulDe = (v) => iCs.length > 1
    ? iCs.map((i) => String(v['option' + (i + 1)] || '').trim()).filter(Boolean).join(' / ')
    : (iC >= 0 ? String(v['option' + (iC + 1)] || '') : '');
  if (iCs.length > 1) f.couleurs = uniques(vars.filter(Boolean).map(coulDe).filter(Boolean));
  const px = (v) => v == null ? null : (typeof v === 'number' ? prixNombre(v / 100) : prixNombre(v));
  f.idProduit = String(p.id || '');
  f.variantes = vars.slice(0, 120).filter((v) => v && v.id).map((v) => ({
    id: String(v.id), taille: iT >= 0 ? String(v['option' + (iT + 1)] || '') : '', couleur: coulDe(v),
    titre: String(v.title || '').slice(0, 80), prix: px(v.price), avant: px(v.compare_at_price), dispo: v.available !== false, sku: String(v.sku || '').slice(0, 60) }));
  const solde = f.variantes.find((v) => v.avant && v.prix && v.avant > v.prix);
  if (solde) f.prixAvant = solde.avant;
  /* (2026-12-03, ses demandes) LA PHOTO DE CHAQUE COULEUR (la photo d'une variante, par valeur de chaque option de
     couleur — « Color » ET « Color-1 » chez Ason : le métal et la pierre) et LE POIDS d'une pièce (grammes). */
  f.imagesCouleur = {};
  const optsC = nomsOpt.map((n, i) => (estCouleur(n) || i === iC) ? i : -1).filter((i) => i >= 0);
  vars.forEach((v) => {
    const img = v && v.featured_image && (v.featured_image.src || v.featured_image.url);
    if (!img) return;
    optsC.forEach((i) => { const val = String(v['option' + (i + 1)] || '').trim(); if (val && !f.imagesCouleur[val]) f.imagesCouleur[val] = urlSure(img, url) ? urlSure(img, url).href : ''; });
    const cb = iCs.length > 1 ? coulDe(v) : '';
    if (cb && !f.imagesCouleur[cb]) f.imagesCouleur[cb] = urlSure(img, url) ? urlSure(img, url).href : '';
  });
  const g0 = vars.map((v) => Number(v && (v.grams != null ? v.grams : v.weight))).find((n) => n > 0 && n < 100000);
  if (g0) f.poidsG = g0;
  const imgs = [].concat(p.images || [], (p.media || []).filter((m) => m && (m.media_type === 'image' || !m.media_type)).map((m) => m.src || (m.preview_image && m.preview_image.src)));
  if (p.featured_image) imgs.unshift(p.featured_image);
  f.images = imagesUniques(imgs, url);
  // La composition est souvent écrite dans les étiquettes (« matiere:coton ») — le site la lit aussi dans la description.
  return f;
}

/** Un produit de l'API « Store » de WooCommerce → la fiche brute. */
function wooVersFiche(p) {
  const f = { url: String((p && p.permalink) || ''), plateforme: 'woocommerce', titre: '', description: '', marque: '', sku: '', prix: null, devise: '',
    images: [], tailles: [], couleurs: [], composition: '', source: ['woocommerce'] };
  if (!p || typeof p !== 'object') return f;
  f.titre = texteDeHtml(p.name || '').slice(0, 160);
  f.description = texteDeHtml([p.short_description, p.description].filter(Boolean).join('\n'), 4000);
  f.sku = String(p.sku || '').slice(0, 60);
  const pr = p.prices || {};
  const unite = parseInt(pr.currency_minor_unit, 10);
  if (pr.price != null) f.prix = prixNombre((parseInt(pr.price, 10) || 0) / Math.pow(10, isFinite(unite) ? unite : 2));
  f.devise = String(pr.currency_code || '');
  (p.attributes || []).forEach((a) => {
    const vals = (a.terms || []).map((t) => t && t.name);
    if (estTaille(a.name || a.taxonomy || '')) f.tailles = f.tailles.concat(vals);
    else if (estCouleur(a.name || a.taxonomy || '')) f.couleurs = f.couleurs.concat(vals);
  });
  f.tailles = uniques(f.tailles.map((x) => texteDeHtml(x))); f.couleurs = uniques(f.couleurs.map((x) => texteDeHtml(x)));
  f.images = imagesUniques((p.images || []).map((i) => i && i.src), f.url);
  // (2026-12-03) les variantes (l'API Store ne donne pas leur prix : celui du produit) ; un produit simple = une variante
  f.idProduit = String(p.id || '');
  const reg = pr.regular_price != null ? prixNombre((parseInt(pr.regular_price, 10) || 0) / Math.pow(10, isFinite(unite) ? unite : 2)) : null;
  if (reg && f.prix && reg > f.prix) f.prixAvant = reg;
  const vrs = Array.isArray(p.variations) ? p.variations : [];
  f.variantes = (vrs.length ? vrs : [{ id: p.id, attributes: [] }]).slice(0, 120).filter((v) => v && v.id).map((v) => {
    // (2026-12-03) deux attributs de couleur ou plus (le métal et la pierre) : une combinaison, « Gold / Ruby »
    let vt = '', vcs = [], autres = [];
    (v.attributes || []).forEach((a) => { if (estTaille(a.name || '')) vt = a.value; else if (a.value && estCouleur(a.name || '')) vcs.push(a.value); else if (a.value) autres.push(a.value); });
    const vc = vcs.length ? vcs.join(' / ') : (autres[0] || '');
    return { id: String(v.id), taille: texteDeHtml(String(vt || '')), couleur: texteDeHtml(String(vc || '')), titre: '', prix: f.prix, avant: f.prixAvant || null,
      dispo: vrs.length ? true : p.is_in_stock !== false, sku: '' };
  });
  if (f.variantes.some((v) => v.couleur.indexOf(' / ') > 0)) f.couleurs = uniques(f.variantes.map((v) => v.couleur).filter(Boolean));
  const marque = (p.brands || [])[0];
  if (marque) f.marque = texteDeHtml(marque.name || '').slice(0, 60);
  return f;
}

/* Les chemins qui ressemblent à une page de produit, toutes plateformes confondues. */
const RX_CHEMIN_PRODUIT = /\/(products?|produits?|product-page|p|item|items|article|articles|shop|boutique|catalogue|catalog|collections\/[^/]+\/products)\/[^/?#]{2,}|-p-\d+|\/\d+-[\w-]+\.html$|\/[\w-]+-\d{3,}\.html$|\.html$/i;
const RX_CHEMIN_EXCLU = /\/(cart|panier|account|compte|login|connexion|search|recherche|blog|blogs|pages?|policies|policy|contact|faq|collections\/?$|tag|categor(y|ie)s?\/?$|wishlist|support|help|aide|help-center)(\/|\?|$)/i;

/** Les liens de produit d'une page de résultats. Rend [{ url, titre, image }], dans l'ordre de la page. */
function liensProduits(html, base) {
  const out = [], vus = new Set();
  const rx = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let m;
  const h = String(html || '').replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ');
  /* (2026-12-13, essai réel de la recherche par photo chez Everful : 8 résultats, AUCUNE photo — la comparaison ne
     comparait rien) une carte à « lien étiré » met sa photo AVANT le lien, hors de lui. La photo d'un lien qui n'en
     porte pas : parmi les images placées entre le lien produit précédent et lui, celle dont le texte alternatif
     ressemble le plus au titre (les vignettes des variantes de la carte précédente ont l'alt de l'AUTRE produit). */
  let finPrec = 0;
  const photoAvant = (debut, titre) => {
    if (!titre) return '';
    const rxi = /<img\b[^>]*>/gi, zone = h.slice(Math.max(finPrec, debut - 15000), debut);
    let mi, meilleure = '', sMax = 0;
    while ((mi = rxi.exec(zone))) {
      const at = attributs(mi[0]), src = at['data-src'] || at.src || '';
      if (!src || /^data:|\.svg(\?|$)/i.test(src)) continue;
      const sc = similarite(titre, at.alt || '');
      if (sc > sMax) { sMax = sc; meilleure = src; }
    }
    return sMax >= 0.5 ? meilleure : '';
  };
  while ((m = rx.exec(h)) && out.length < 80) {
    const a = attributs(m[1]);
    const u = urlSure(a.href, base);
    if (!u || !memeSite(u.href, base)) continue;
    if (!RX_CHEMIN_PRODUIT.test(u.pathname) || RX_CHEMIN_EXCLU.test(u.pathname)) continue;
    u.search = u.search.replace(/[?&](variant|_pos|_sid|_ss|srsltid|utm_[a-z]+)=[^&]*/g, '');
    if (u.search === '?') u.search = '';
    const k = u.origin + u.pathname.replace(/\/$/, '');
    const img = /<img\b[^>]*>/i.exec(m[2]);
    const ia = img ? attributs(img[0]) : {};
    let titre = texteDeHtml(m[2]).replace(/\n+/g, ' ').trim() || a.title || a['aria-label'] || ia.alt || '';
    // Le prix collé au titre dans une vignette (« Robe Mila 49,99 $ ») : retiré.
    titre = titre.replace(/\s+/g, ' ');
    /* Le prix d'une vignette (sa demande : voir les prix AU MOMENT DE LA RECHERCHE) : le PREMIER montant du texte
       du lien (le second est souvent le prix barré), puis les montants sont retirés du titre. */
    const pm = /(?:(?:CA|US|C)?\s?\$\s?(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d\s]*(?:,\d{1,2})?)\s?\$)/.exec(titre);
    const prixV = pm ? prixNombre(pm[1] || pm[2]) : null;
    titre = titre.replace(/\s*(?:(?:CA|US|C)?\s?\$\s?\d[\d\s.,]*|\d[\d\s.,]*\s?\$)(?:\s*(?:CAD|USD))?/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
    let image = ia['data-src'] || ia.src || (ia.srcset ? String(ia.srcset).split(',').pop().trim().split(/\s+/)[0] : '');
    if (!image) image = photoAvant(m.index, titre);
    finPrec = m.index + m[0].length;
    if (vus.has(k)) {
      // le même produit lié deux fois (photo puis titre) : on complète ce qui manquait
      const d = out.find((x) => x.cle === k);
      if (d && !d.titre && titre) d.titre = titre;
      if (d && !d.image && image) d.image = image;
      if (d && d.prix == null && prixV) d.prix = prixV;
      continue;
    }
    vus.add(k);
    out.push({ cle: k, url: u.href, titre, image, prix: prixV });
  }
  // un titre vide se déduit de l'adresse (…/products/robe-mila-fleurie → « robe mila fleurie »)
  return out.map((x) => ({ url: x.url, titre: x.titre || decodeURIComponent(x.url.split('?')[0].replace(/\/$/, '').split('/').pop()).replace(/\.html$/, '').replace(/[-_]+/g, ' '),
    image: (x.image && !/^data:/i.test(x.image)) ? ((urlSure(imageGrande(x.image), base) || {}).href || '') : '', prix: x.prix || null }));
}

/** L'adresse de recherche d'un gabarit réglé (« https://…/recherche?q={q} »). */
function adresseRecherche(gabarit, nom) {
  const g = String(gabarit || '').trim();
  if (!g) return '';
  const q = encodeURIComponent(String(nom || '').trim());
  return g.indexOf('{q}') >= 0 ? g.split('{q}').join(q) : (g + (g.indexOf('?') >= 0 ? '&' : '?') + 'q=' + q);
}

/* ══ RÉSEAU (processus principal) ═════════════════════════════════════════ */

const _platformes = new Map();     // origine → 'shopify' | 'woocommerce' | 'page'
const _gabarits = new Map();       // origine → le gabarit de recherche qui a donné des résultats
const _derniers = new Map();       // hôte → instant de la dernière requête (politesse)

async function attendreTour(hote) {
  const t = _derniers.get(hote) || 0, now = Date.now();
  // Un CDN d'images (alicdn, Shopify) n'est pas la boutique : 60 ms y suffisent (une photo de catalogue après l'autre).
  const d = Math.max(0, t + (/(^|\.)(alicdn\.com|cdn\.shopify\.com|shopifycdn\.com|wp\.com)$/i.test(hote) ? 150 : 350) - now);
  _derniers.set(hote, now + d);
  if (d) await new Promise((r) => setTimeout(r, d));
}

async function lire(url, opts) {
  const o = opts || {};
  const u = urlSure(url);
  if (!u) throw Object.assign(new Error('adresse refusée'), { motif: 'adresse' });
  await attendreTour(u.hostname);
  const r = await fetch(u.href, {
    redirect: 'follow',
    signal: AbortSignal.timeout(o.delai || 15000),
    headers: Object.assign({ 'User-Agent': AGENT, 'Accept-Language': 'fr-CA,fr;q=0.9,en;q=0.7',
      Accept: o.json ? 'application/json,text/javascript;q=0.9,*/*;q=0.5' : 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8' }, o.entetes || {}),
  });
  // Une redirection vers une adresse privée : refusée après coup (fetch suit les redirections).
  if (!urlSure(r.url || u.href)) throw Object.assign(new Error('redirection refusée'), { motif: 'adresse' });
  const longueur = parseInt(r.headers.get('content-length'), 10) || 0;
  if (longueur > MAX_HTML) throw Object.assign(new Error('page trop lourde'), { motif: 'trop_lourd' });
  const texte = await r.text();
  return { ok: r.ok, statut: r.status, url: r.url || u.href, type: String(r.headers.get('content-type') || ''), texte: texte.slice(0, MAX_HTML) };
}
async function lireJson(url) {
  try {
    const r = await lire(url, { json: true, delai: 12000 });
    if (!r.ok || !/json|javascript/i.test(r.type) && !/^\s*[[{]/.test(r.texte)) return null;
    return JSON.parse(r.texte);
  } catch (e) { return null; }
}

/* LA FENÊTRE CACHÉE, pour une page dessinée par JavaScript. Une à la fois (_file). */
let _file = Promise.resolve();
let _sessionPrete = false;
function rendre(url, attenteMs) {
  const tache = _file.then(() => _rendre(url, attenteMs));
  _file = tache.catch(() => {});
  return tache;
}
async function _rendre(url, attenteMs) {
  const u = urlSure(url);
  if (!u) return null;
  const { BrowserWindow, session } = require('electron');
  const ses = session.fromPartition('fournisseurs');   // ⚠ PAS « persist: » : rien n'en reste à la fermeture
  if (!_sessionPrete) {
    _sessionPrete = true;
    ses.setPermissionRequestHandler((wc, perm, cb) => cb(false));
    try { ses.setPermissionCheckHandler(() => false); } catch (e) {}
    ses.on('will-download', (ev, item) => { try { item.cancel(); } catch (e) {} ev.preventDefault(); });
    ses.setUserAgent(AGENT, 'fr-CA,fr;q=0.9,en;q=0.7');
    // Rien d'une adresse privée, même demandé par la page (image, script, iframe).
    ses.webRequest.onBeforeRequest((det, cb) => {
      if (/^(data|blob|about):/i.test(det.url)) return cb({});
      cb({ cancel: !urlSure(det.url) || /\.(mp4|webm|mov|m3u8|woff2?|ttf)(\?|$)/i.test(det.url) });
    });
  }
  const w = new BrowserWindow({
    show: false, width: 1280, height: 900, skipTaskbar: true, focusable: false,
    webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false, nodeIntegrationInSubFrames: false,
      webviewTag: false, images: false, spellcheck: false, backgroundThrottling: false, autoplayPolicy: 'user-gesture-required', javascript: true },
  });
  try {
    w.webContents.setAudioMuted(true);
    w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    w.webContents.on('will-navigate', (ev, dest) => { if (!urlSure(dest)) ev.preventDefault(); });
    const charge = w.loadURL(u.href, { userAgent: AGENT }).catch(() => {});
    await Promise.race([charge, new Promise((r) => setTimeout(r, 25000))]);
    /* ⚠ PAS UNE ATTENTE FIXE (Everful, 2026-11-17) : la première recherche d'une session a rendu une page encore
       vide après 2,2 s — 0 résultat, alors que la même adresse en donnait 60 l'instant d'après. On attend que le
       nombre de liens de la page CESSE DE CROÎTRE (deux relevés égaux à 600 ms d'écart), entre 1,5 s et 9 s. */
    const compter = () => w.webContents.executeJavaScript('document.links ? document.links.length : 0', true).catch(() => 0);
    const debut = Date.now(), plafond = Math.max(attenteMs || 0, 9000);
    await new Promise((r) => setTimeout(r, 1500));
    let avant = -1, stables = 0;
    while (Date.now() - debut < plafond) {
      const n = await compter();
      if (n === avant && n > 0) { if (++stables >= 2) break; } else stables = 0;
      avant = n;
      await new Promise((r) => setTimeout(r, 600));
    }
    // Un défilement réveille les listes et galeries « paresseuses ».
    await w.webContents.executeJavaScript('window.scrollTo(0, document.body ? document.body.scrollHeight / 2 : 0); 1', true).catch(() => 0);
    await new Promise((r) => setTimeout(r, 900));
    const html = await Promise.race([
      w.webContents.executeJavaScript('document.documentElement ? document.documentElement.outerHTML : ""', true),
      new Promise((r) => setTimeout(() => r(''), 8000)),
    ]).catch(() => '');
    return { html: String(html || '').slice(0, MAX_HTML), url: w.webContents.getURL() || u.href };
  } finally {
    try { w.destroy(); } catch (e) {}
  }
}

/* ══ CHERCHER ═════════════════════════════════════════════════════════════ */

function origineDe(site) {
  const u = urlSure(/^https?:\/\//i.test(String(site || '')) ? site : 'https://' + String(site || '').trim());
  return u ? u.origin : '';
}

async function chercherShopify(origine, nom) {
  const j = await lireJson(origine + '/search/suggest.json?q=' + encodeURIComponent(nom) + '&resources[type]=product&resources[limit]=10&resources[options][unavailable_products]=last');
  const prods = j && j.resources && j.resources.results && j.resources.results.products;
  if (!Array.isArray(prods)) return null;
  return prods.map((p) => {
    const u = urlSure(p.url, origine);
    return { url: u ? u.href.replace(/\?.*$/, '') : '', titre: texteDeHtml(p.title || ''), image: imageGrande(p.image || (p.featured_image && p.featured_image.url) || ''),
      prix: prixNombre(p.price), marque: texteDeHtml(p.vendor || '') };
  }).filter((x) => x.url && memeSite(x.url, origine));
}
async function chercherWoo(origine, nom) {
  const j = await lireJson(origine + '/wp-json/wc/store/v1/products?search=' + encodeURIComponent(nom) + '&per_page=10');
  if (!Array.isArray(j)) return null;
  return j.map((p) => {
    const f = wooVersFiche(p);
    return { url: f.url, titre: f.titre, image: f.images[0] || '', prix: f.prix, marque: f.marque, _woo: p };
  }).filter((x) => x.url && urlSure(x.url) && memeSite(x.url, origine));
}
const GABARITS_USUELS = ['/search?q={q}&type=product', '/search?q={q}', '/recherche?q={q}', '/?s={q}&post_type=product',
  '/catalogsearch/result/?q={q}', '/recherche?controller=search&s={q}', '/search?search_query={q}', '/fr/search?q={q}'];

async function chercherPage(origine, nom, gabarit) {
  const gabs = gabarit ? [gabarit] : GABARITS_USUELS.map((g) => origine + g);
  // Le gabarit qui a marché la dernière fois pour ce site passe en premier (une recherche de 20 noms n'essaie pas 8 adresses 20 fois).
  const connu = _gabarits.get(origine);
  if (connu && !gabarit) gabs.sort((a, b) => (b === connu) - (a === connu));
  let rendus = 0;
  for (const g of gabs) {
    const adr = adresseRecherche(g, nom);
    if (!urlSure(adr)) continue;
    let liens = [];
    let r = null;
    try { r = await lire(adr); } catch (e) { r = null; }
    /* ⚠ Everful (2026-11-17) : la page reçue n'a que le décor (la liste se dessine en JavaScript) ; un lien
       « /support/articles/10 » passait pour un produit et sortait seul résultat, à 0 %. Un lien qui ne partage
       AUCUN mot avec le nom cherché n'est pas un résultat : on l'écarte, et la page « vide » se rend. */
    const pertinents = (l) => l.filter((x) => similarite(nom, x.titre) > 0);
    if (r && r.ok) liens = pertinents(liensProduits(r.texte, r.url));
    /* Rien dans la page reçue : elle est peut-être dessinée par JavaScript, ou le site refuse les lectures directes
       (401/403/429/503, une protection anti-robots) — on la REND dans la fenêtre cachée, comme un navigateur.
       ⚠ Trois rendus au plus par recherche : chacun coûte quelques secondes. Une page introuvable (404) ne se rend pas. */
    const bloque = r && [401, 403, 429, 503].indexOf(r.statut) >= 0;
    if (!liens.length && rendus < 3 && (gabarit || (r && r.ok) || bloque || !r)) {
      rendus++;
      const rendu = await rendre(adr).catch(() => null);
      if (rendu && rendu.html) {
        const tous = liensProduits(rendu.html, rendu.url);
        liens = pertinents(tous);
        /* La page rendue MONTRE des produits, mais aucun ne ressemble au nom : l'adresse de recherche est la bonne,
           c'est le mot qui ne donne rien (« foulard laine » sur un site anglais). Inutile d'essayer les autres
           adresses (15 s mesurées chez Everful) : on rend « rien », et la fenêtre réessaie le nom en anglais. */
        if (!liens.length && tous.length >= 3) { _gabarits.set(origine, g); return { liens: [], gabarit: g }; }
      }
    }
    if (liens.length) { _gabarits.set(origine, g); return { liens, gabarit: g }; }
  }
  return { liens: [], gabarit: '' };
}

/**
 * Chercher un produit par son nom sur le site d'un fournisseur.
 * `o` : { site, recherche (gabarit facultatif, avec {q}), nom, plateforme (indice, facultatif) }.
 * Rend { ok, plateforme, candidats: [{ url, titre, image, prix, score }] } — le meilleur d'abord.
 */
async function chercher(o) {
  const d = o || {};
  const nom = String(d.nom || '').trim().slice(0, 120);
  if (nom.length < 2) return { ok: false, motif: 'nom_requis' };
  const origine = origineDe(d.site);
  if (!origine) return { ok: false, motif: 'site_invalide' };
  const gab = String(d.recherche || '').trim();
  if (gab && !urlSure(adresseRecherche(gab, 'x'))) return { ok: false, motif: 'recherche_invalide' };
  let plate = _platformes.get(origine) || '';
  let cands = null;
  try {
    if (!gab && (!plate || plate === 'shopify')) { cands = await chercherShopify(origine, nom); if (cands) plate = 'shopify'; }
    if (!cands && !gab && (!plate || plate === 'woocommerce')) { cands = await chercherWoo(origine, nom); if (cands) plate = 'woocommerce'; }
    if (!cands) { const r = await chercherPage(origine, nom, gab); cands = r.liens; plate = 'page'; }
  } catch (e) {
    return { ok: false, motif: 'site_injoignable', detail: String((e && e.message) || e).slice(0, 200) };
  }
  _platformes.set(origine, plate);
  const liste = (cands || []).map((c) => Object.assign({}, c, { score: similarite(nom, c.titre) }))
    .sort((a, b) => b.score - a.score).slice(0, 8);
  // L'API Woo donne déjà la fiche entière : on la garde pour l'extraction (aucune seconde requête).
  liste.forEach((c) => { if (c._woo) { c.brut = wooVersFiche(c._woo); delete c._woo; } });
  return { ok: true, plateforme: plate, origine, candidats: liste };
}

/* ══ EXTRAIRE ═════════════════════════════════════════════════════════════ */

/* Les fiches lues récemment : la carte est enrichie (prix, paliers) dès la recherche, puis « Préparer la fiche »
   reprend la MÊME lecture sans retourner chez le fournisseur. 15 minutes, 80 fiches au plus. */
const _lues = new Map();
async function extraire(o) {
  const cle = String((o || {}).url || '');
  const m = _lues.get(cle);
  if (m && Date.now() - m.t < 15 * 60000) return JSON.parse(JSON.stringify(m.r));
  const r = await _extraire(o);
  if (r && r.ok) {
    _lues.set(cle, { t: Date.now(), r: JSON.parse(JSON.stringify(r)) });
    if (_lues.size > 80) _lues.delete(_lues.keys().next().value);
  }
  return r;
}
/** La fiche brute d'une page de produit du fournisseur. `site` : l'adresse du fournisseur (les liens doivent y rester). */
async function _extraire(o) {
  const d = o || {};
  const u = urlSure(d.url);
  if (!u) return { ok: false, motif: 'adresse' };
  if (d.site && !memeSite(u.href, origineDe(d.site))) return { ok: false, motif: 'hors_site' };
  const origine = u.origin;
  try {
    // Shopify : la fiche complète en JSON (cents) — la meilleure source.
    const m = /\/products\/([^/?#]+)/.exec(u.pathname);
    if (m && _platformes.get(origineDe(d.site) || origine) !== 'woocommerce') {
      const j = await lireJson(origine + u.pathname.replace(/\/$/, '').replace(/\.(js|json)$/, '') + '.js');
      if (j && j.title && Array.isArray(j.variants)) {
        const f = shopifyVersFiche(j, u.href);
        // La page complète la matière (souvent dans un onglet « Composition » hors description).
        if (!/\d{1,3}\s?%/.test(f.description)) {
          try {
            const r = await lire(u.href);
            if (r.ok) { const p = analyserProduitHtml(r.texte, r.url); if (p.composition) f.composition = p.composition; f.extrait = composition(texteDeHtml(r.texte)); }
          } catch (e) {}
        }
        return { ok: true, fiche: f };
      }
    }
    let r = await lire(u.href);
    let f = r.ok ? analyserProduitHtml(r.texte, r.url) : null;
    // Une page qui ne dit presque rien (dessinée par JavaScript) : on la rend.
    if (!f || !f.titre || !f.images.length) {
      const rendu = await rendre(u.href).catch(() => null);
      if (rendu && rendu.html) {
        const f2 = analyserProduitHtml(rendu.html, rendu.url);
        if (!f || (f2.titre && f2.images.length >= f.images.length)) f = f2;
        f.source.push('rendu');
        if (!f.extrait) f.extrait = composition(texteDeHtml(rendu.html));
      }
    } else if (!/\d{1,3}\s?%/.test(f.description)) f.extrait = composition(texteDeHtml(r.texte));
    if (!f || !f.titre) return { ok: false, motif: 'page_illisible', statut: r && r.statut };
    // (2026-12-20) Alibaba : ses caractéristiques (matière, placage, pierre…) complètent la description, et la composition.
    if (/(^|\.)alibaba\.com$/i.test(u.hostname)) {
      const ca = caracteristiquesAlibaba((r && r.ok && r.texte) || '');
      if (ca.lignes.length) f.description = (f.description ? f.description + '\n\n' : '') + ca.lignes.join('\n');
      if (ca.composition && !f.composition) { f.compositionMatiere = ca.composition; f.compositionMatiereSure = ca.compositionSure; }
    }
    return { ok: true, fiche: f };
  } catch (e) {
    return { ok: false, motif: (e && e.motif) || 'site_injoignable', detail: String((e && e.message) || e).slice(0, 200) };
  }
}

/** Une ligne de composition dans un texte (« 95 % coton, 5 % élasthanne »), ou ''. */
function composition(texte) {
  const t = String(texte || '');
  const rx = /(\d{1,3}(?:[.,]\d+)?\s?%\s?[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’ -]{1,24}?)(?:\s*(?:,|\/|;|\+|et|and|&)\s*\d{1,3}(?:[.,]\d+)?\s?%\s?[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’ -]{1,24}?)*(?=[.\n,;)]|$)/g;
  let m, meilleur = '';
  while ((m = rx.exec(t))) {
    const s = m[0].trim();
    const total = (s.match(/\d{1,3}(?:[.,]\d+)?(?=\s?%)/g) || []).reduce((n, x) => n + parseFloat(x.replace(',', '.')), 0);
    if (total >= 95 && total <= 101 && s.length > meilleur.length) meilleur = s;
  }
  return meilleur.slice(0, 200);
}

/* ══ LES PHOTOS ═══════════════════════════════════════════════════════════ */

/** Télécharge des photos : [{ url, ok, data, largeur, hauteur, octets, motif }]. ≤ 12, une à la fois. */
async function telechargerImages(urls) {
  const liste = (Array.isArray(urls) ? urls : []).slice(0, MAX_IMAGES);
  const out = [];
  for (const brut of liste) {
    const u = urlSure(brut);
    if (!u) { out.push({ url: String(brut || ''), ok: false, motif: 'adresse' }); continue; }
    try {
      await attendreTour(u.hostname);
      // On demande du JPEG ou du PNG SEULEMENT : dès que « webp » figure dans Accept, même à q=0.5, le CDN de Shopify sert du WebP (mesuré).
      const r = await fetch(u.href, { redirect: 'follow', signal: AbortSignal.timeout(20000),
        headers: { 'User-Agent': AGENT, Accept: 'image/jpeg,image/png;q=0.9' } });
      if (!urlSure(r.url || u.href)) { out.push({ url: u.href, ok: false, motif: 'adresse' }); continue; }
      const type = String(r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!r.ok || !/^image\/(jpeg|jpg|png|webp|avif|gif)$/.test(type)) { out.push({ url: u.href, ok: false, motif: r.ok ? 'pas_une_image' : 'http_' + r.status }); continue; }
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > MAX_IMAGE) { out.push({ url: u.href, ok: false, motif: 'trop_lourde' }); continue; }
      out.push(Object.assign({ url: u.href }, preparerImage(buf, type)));
    } catch (e) {
      out.push({ url: u.href, ok: false, motif: 'injoignable' });
    }
  }
  return out;
}

/** Réduit à COTE_MAX et réencode en JPEG (PNG si transparente). Une image que Chromium seul sait lire passe telle quelle. */
function preparerImage(buf, type) {
  let img = null;
  try { img = require('electron').nativeImage.createFromBuffer(buf); } catch (e) { img = null; }
  if (!img || img.isEmpty()) {
    if (buf.length > 8 * 1024 * 1024) return { ok: false, motif: 'trop_lourde' };
    return { ok: true, data: 'data:' + type + ';base64,' + buf.toString('base64'), octets: buf.length, largeur: 0, hauteur: 0 };
  }
  let { width: l, height: h } = img.getSize();
  if (l < 200 || h < 200) return { ok: false, motif: 'trop_petite', largeur: l, hauteur: h };
  if (Math.max(l, h) > COTE_MAX) {
    const k = COTE_MAX / Math.max(l, h);
    img = img.resize({ width: Math.round(l * k), height: Math.round(h * k), quality: 'best' });
    ({ width: l, height: h } = img.getSize());
  }
  const png = type === 'image/png' && buf.length < 2.5 * 1024 * 1024;
  const sortie = png ? img.toPNG() : img.toJPEG(90);
  return { ok: true, data: 'data:image/' + (png ? 'png' : 'jpeg') + ';base64,' + sortie.toString('base64'), octets: sortie.length, largeur: l, hauteur: h };
}

/* ══ LES PROMOTIONS DU FOURNISSEUR (2026-12-03, sa demande : « rechercher les promotions sur le fournisseur pour nous
   donner le maximum d'avantage, et le palier à atteindre pour la livraison gratuite ») ══════════════════════════════
   On lit sa page d'accueil (la bande d'annonce, les bannières) et, chez Shopify, la collection des soldes. On rend :
     · les PHRASES qui parlent d'offres (le pont les fait lire au modèle de langue, qui en tire des chiffres) ;
     · ce que les motifs reconnaissent seuls : le seuil de livraison gratuite (texte ou réglage du thème), les codes.
   ⚠ Rien n'est inventé : un code n'est retenu que s'il est écrit en MAJUSCULES après « code », « coupon » ou « promo ». */
const RX_OFFRE = /(free\s+(?:standard\s+|express\s+)?shipping|ships?\s+free|livraison\s+(?:standard\s+)?gratuite|envoi\s+gratuit|exp[ée]dition\s+gratuite|\bcode\b|coupon|promo|% ?off|\boff\b|rabais|r[ée]duction|\bsale\b|solde|discount|clearance|bulk|wholesale|buy \d|achetez \d|bundle|\bdeal)/i;
function seuilsLivraison(texte, html) {
  const out = [];
  const t = String(texte || '');
  const NB = '([$€£]|USD|CAD|US\\$|C\\$)?\\s?(\\d{1,4}(?:[.,]\\d{1,2})?)\\s?([$€£]|USD|CAD|\\$)?';
  const rx = [
    new RegExp('(?:free\\s+(?:standard\\s+|express\\s+)?shipping|ships?\\s+free|livraison\\s+(?:standard\\s+)?gratuite|envoi\\s+gratuit|exp[ée]dition\\s+gratuite)[^.!\\n]{0,50}?(?:over|above|on orders (?:over|above|of)|orders \\$?|from|dès|des|à partir de|sur les commandes de plus de|au-dessus de|\\+)\\s*' + NB, 'gi'),
    new RegExp('(?:orders?|commandes?)\\s+(?:over|above|of|de plus de|dès)\\s*' + NB + '[^.!\\n]{0,30}?(?:free\\s+shipping|ship\\s+free|livraison\\s+gratuite)', 'gi'),
  ];
  rx.forEach((r) => { let m; while ((m = r.exec(t))) { const n = prixNombre(m[2]); if (n && n >= 5 && n <= 5000) out.push({ seuil: n, texte: m[0].trim().slice(0, 160), devise: /CAD|C\$/i.test(m[1] + m[3]) ? 'CAD' : /€/.test(m[1] + m[3]) ? 'EUR' : /£/.test(m[1] + m[3]) ? 'GBP' : '' }); } });
  // Le réglage du thème (Shopify et autres) : « free_shipping_threshold": "50" », « freeShippingMinimum = 75 »…
  const rh = /free[_-]?shipping[_-]?(?:threshold|amount|limit|minimum|min|goal|bar[_-]?amount)["']?\s*[:=]\s*["']?(\d{1,5}(?:\.\d{1,2})?)/gi;
  let m; while ((m = rh.exec(String(html || '')))) { let n = Number(m[1]); if (n > 5000) n = n / 100; if (n >= 5 && n <= 5000) out.push({ seuil: n, texte: 'réglage du thème : ' + m[0].slice(0, 80), devise: '' }); }
  return out;
}
function codesPromo(texte) {
  const out = [], vus = new Set();
  const rx = /(?:code|coupon|promo(?:\s*code)?|use|utilisez|avec le code)\s*[:：-]?\s*["“«'‘]?\s*([A-Z][A-Z0-9]{2,19})\b/g;
  String(texte || '').split(/(?<=[.!?\n])|\s\|\s|\s{3,}/).forEach((ph) => {
    let m; rx.lastIndex = 0;
    while ((m = rx.exec(ph))) {
      const c = m[1]; if (vus.has(c) || /^(CODE|COUPON|PROMO|USD|CAD|FREE|OFF|SALE|NEW|SHOP|NOW)$/.test(c)) continue;
      vus.add(c);
      const pc = /(\d{1,2})\s?%/.exec(ph), mt = /[$€£]\s?(\d{1,4})\s*(?:off|de rabais)/i.exec(ph), mn = /(?:over|above|orders? of|dès|de plus de)\s*[$€£]?\s?(\d{1,4})/i.exec(ph);
      out.push({ code: c, pct: pc ? Number(pc[1]) : null, montant: mt ? Number(mt[1]) : null, minimum: mn ? Number(mn[1]) : null, texte: ph.trim().slice(0, 200) });
    }
  });
  return out.slice(0, 10);
}
function phrasesOffres(texte) {
  const vus = new Set(), out = [];
  String(texte || '').split(/(?<=[.!?])\s+|\n+|\s{3,}| \| /).forEach((x) => {
    const p = x.replace(/\s+/g, ' ').trim();
    if (p.length < 6 || p.length > 220 || !RX_OFFRE.test(p)) return;
    const k = p.toLowerCase(); if (vus.has(k)) return; vus.add(k); out.push(p);
  });
  return out.slice(0, 30);
}
async function promotions(o) {
  const origine = origineDe((o || {}).site);
  if (!origine) return { ok: false, motif: 'site_invalide' };
  try {
    let r = await lire(origine + '/');
    let html = r.ok ? r.texte : '';
    if (!html || html.length < 2000) { const x = await rendre(origine + '/').catch(() => null); if (x && x.html) html = x.html; }
    if (!html) return { ok: false, motif: 'site_injoignable', statut: r && r.statut };
    // Le texte visible, ligne par ligne (les bandes d'annonce sont de courts blocs).
    const brut = String(html).replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<\/(p|div|li|span|a|h\d|section|button)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n');
    const texte = decoder(brut.replace(/<[^>]+>/g, ' ')).replace(/[ \t]+/g, ' ');
    const phrases = phrasesOffres(texte);
    // Chez Shopify : la collection des soldes, si elle existe (combien d'articles, la plus forte baisse).
    let soldes = null;
    if (_platformes.get(origine) === 'shopify' || /cdn\.shopify\.com|Shopify\.theme/.test(html)) {
      const j = await lireJson(origine + '/collections/sale/products.json?limit=50').catch(() => null);
      if (j && Array.isArray(j.products) && j.products.length) {
        let max = 0;
        j.products.forEach((p) => (p.variants || []).forEach((v) => { const a = Number(v.compare_at_price), b = Number(v.price); if (a > b && b > 0) max = Math.max(max, Math.round((1 - b / a) * 100)); }));
        soldes = { n: j.products.length, maxPct: max, url: origine + '/collections/sale' };
      }
    }
    return { ok: true, origine, phrases, livraison: seuilsLivraison(texte, html), codes: codesPromo(texte), soldes };
  } catch (e) {
    return { ok: false, motif: (e && e.motif) || 'site_injoignable', detail: String((e && e.message) || e).slice(0, 200) };
  }
}

/* ══ LE PANIER CHEZ LE FOURNISSEUR (2026-12-03, sa demande : « créer un panier de commande sur le site du fournisseur
   directement, où il ne nous resterait qu'à passer la commande avec les bonnes quantités ») ══════════════════════
   Shopify : un SEUL lien remplit le panier (/cart/<variante>:<qte>,…) et peut porter le code (?discount=CODE).
   WooCommerce : un lien par article (?add-to-cart=<id>&quantity=<qte>) — le navigateur garde le panier entre eux.
   Ailleurs : aucun lien ne remplit un panier ; la fenêtre donne la liste à recopier. Rend les adresses ; c'est le
   processus principal qui les ouvre dans le navigateur, après avoir vérifié qu'elles restent chez le fournisseur. */
function liensPanier(o) {
  const d = o || {};
  const origine = origineDe(d.site);
  if (!origine) return { ok: false, motif: 'site_invalide' };
  const lignes = (Array.isArray(d.lignes) ? d.lignes : []).map((l) => ({ id: String((l && l.id) || '').replace(/[^\w-]/g, '').slice(0, 40),
    qte: Math.max(0, Math.min(9999, parseInt(l && l.qte, 10) || 0)) })).filter((l) => l.id && l.qte > 0).slice(0, 100);
  if (!lignes.length) return { ok: false, motif: 'panier_vide' };
  const code = String(d.code || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 30);
  const plate = d.plateforme || _platformes.get(origine) || '';
  if (plate === 'shopify') {
    if (!lignes.every((l) => /^\d+$/.test(l.id))) return { ok: false, motif: 'panier_impossible' };
    return { ok: true, plateforme: 'shopify', liens: [origine + '/cart/' + lignes.map((l) => l.id + ':' + l.qte).join(',') + (code ? '?discount=' + encodeURIComponent(code) : '')] };
  }
  if (plate === 'woocommerce') {
    return { ok: true, plateforme: 'woocommerce', liens: lignes.map((l) => origine + '/?add-to-cart=' + encodeURIComponent(l.id) + '&quantity=' + l.qte)
      .concat([origine + '/cart/' + (code ? '?coupon_code=' + encodeURIComponent(code) : '')]) };
  }
  return { ok: false, motif: 'panier_impossible' };
}

/* ══ LE ROBOT DE PANIER — LES SITES QUI NE SE REMPLISSENT PAS PAR UN LIEN (2026-12-03, sa demande : « tu peux pas
   coder pour t'adapter aux différents fournisseurs ? ») ═══════════════════════════════════════════════════════════
   Hors Shopify et WooCommerce, aucun lien ne remplit un panier. Le robot fait donc ce qu'une personne ferait, dans une
   fenêtre VISIBLE de l'application : il ouvre chaque produit, choisit la taille et la couleur (liste, bouton radio,
   pastille), pose la quantité, clique « Ajouter au panier », vérifie que le site l'a pris (requête du panier, compteur
   qui monte, page du panier), puis ouvre le panier et y pose le meilleur code.
   ➡ IL APPREND : s'il ne trouve pas le bouton d'un site, il le dit dans un bandeau et attend qu'on clique UNE fois
     sur le bon bouton ; le sélecteur est retenu pour ce fournisseur (la « recette »), et la fois suivante il passe seul.
   ⚠ La session est « persist:panier-fournisseurs » : le panier ET la connexion au compte du fournisseur restent d'une
     fois à l'autre — c'est dans cette fenêtre qu'on passe la commande. Aucune permission, aucun téléchargement,
     aucune adresse privée.
   Les quatre fonctions ci-dessous sont INJECTÉES telles quelles dans la page du fournisseur (toString) : elles ne
   doivent rien appeler d'autre qu'elles-mêmes. Les deux premières sont pures et gardées par le banc. */
function _rbNorm(s) {
  return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[\s ]+/g, ' ').trim();
}
/** Une valeur d'option affichée par le site correspond-elle à celle voulue ? 3 = exacte, 2 = au décor près, 0 = non. */
function valeurCorrespond(texte, voulu) {
  const n = _rbNorm(texte), w = _rbNorm(voulu);
  if (!n || !w) return 0;
  if (n === w) return 3;
  // « M - épuisé », « Noir (+2 $) », « 40cm / Gold » contre « 40 cm »
  if (n.replace(/\s*[-–(\[:].*$/, '').trim() === w) return 2;
  const c = (x) => x.replace(/[^a-z0-9]/g, '');
  if (c(n) && c(n) === c(w)) return 2;
  return 0;
}
/** La note d'un élément comme bouton « Ajouter au panier » : 0 = surtout pas, ≥ 4 = candidat. */
function scoreBoutonAjout(d) {
  const t = _rbNorm((d.texte || '') + ' ' + (d.valeur || '') + ' ' + (d.aria || '')).slice(0, 120);
  const at = _rbNorm((d.nom || '') + ' ' + (d.id || '') + ' ' + (d.classe || ''));
  if (/wish|souhait|favori|compare|notify|avertir|alerte|subscribe|abonn|quick ?view|apercu|share|partag|size guide|guide des tailles/.test(t + ' ' + at)) return 0;
  let s = 0;
  if (/(add to (cart|bag|basket|trolley|order)|ajouter au (panier|sac)|ajout au panier|mettre au panier|in den (warenkorb|einkaufswagen)|anadir al (carrito|cesta)|aggiungi al carrello|toevoegen aan winkelwagen|adicionar ao carrinho)/.test(t)) s += 10;
  else if (/^(ajouter|add|add to|commander|order|acheter|buy|pre-?order|precommander)$/.test(t)) s += 6;
  if (/add-?to-?(cart|bag|basket)|addto(cart|bag)|add_to_cart|btn-?cart|cart-?btn|single_add_to_cart|product-form__submit|button--add|ajout-?panier|buy-button|btn-addtocart|productform-submit/.test(at)) s += 6;
  if (/(^| )add( |$)/.test(_rbNorm(d.nom))) s += 4;   // Shopify : name="add"
  if (t.length > 60) s -= 4;                            // une phrase entière n'est pas un bouton
  if (/acheter maintenant|buy (it )?now|checkout|passer (a la )?(caisse|commande)|paypal|apple pay|google pay|shop pay/.test(t)) s = Math.min(s, 1);
  return s;
}
/* Le côté PAGE. `p.mode` : compter | agir | lienPanier | code | bandeau. Rend un petit rapport. */
async function robotPage(p) {
  const N = _rbNorm;
  const dodo = (ms) => new Promise((r) => setTimeout(r, ms));
  const vis = (el) => {
    if (!el || !el.getClientRects || !el.getClientRects().length) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity || '1') > 0.05;
  };
  const poser = (el, v) => {
    const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const d = Object.getOwnPropertyDescriptor(proto, 'value');
    if (d && d.set) d.set.call(el, v); else el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const classes = (el) => (typeof el.className === 'string' ? el.className : '');
  const chemin = (el) => {
    const tag = el.tagName.toLowerCase();
    if (el.id && !/\d{3,}/.test(el.id) && /^[A-Za-z][\w-]*$/.test(el.id) && document.querySelectorAll('#' + el.id).length === 1) return tag + '#' + el.id;
    const nm = el.getAttribute('name');
    if (nm && /^[\w-]{1,40}$/.test(nm) && !/\d{3,}/.test(nm)) return tag + '[name="' + nm + '"]';
    const cls = classes(el).split(/\s+/).filter((c) => c && /^[A-Za-z_-][\w-]*$/.test(c) && !/\d{3,}|^(is-|has-|js-)|active|disabled|loading|hover|focus|selected/.test(c)).slice(0, 3);
    if (cls.length) return tag + '.' + cls.join('.');
    return '';
  };
  const DANS_PANIER = 'header,nav,footer,[class*="drawer" i],[class*="mini-cart" i],[class*="minicart" i],[id*="drawer" i],[class*="cart-popup" i]';
  const compteur = () => {
    let best = null;
    document.querySelectorAll('[class*="cart" i],[id*="cart" i],[class*="panier" i],[id*="panier" i],[class*="basket" i],[class*="bag" i],[data-cart-count]').forEach((el) => {
      const k = (classes(el) + ' ' + el.id).toLowerCase();
      if (!el.hasAttribute('data-cart-count') && !/count|qty|quantity|badge|bubble|number|nombre|items/.test(k)) return;
      const t = (el.textContent || '').trim();
      if (/^\(?\d{1,4}\)?$/.test(t)) { const n = parseInt(t.replace(/\D/g, ''), 10); if (best == null || n > best) best = n; }
    });
    return best;
  };

  if (p.mode === 'compter') return { compte: compteur() };

  if (p.mode === 'lienPanier') {
    const RX = /\/(cart|panier|basket|bag|shopping-?cart|shoppingcart|checkout\/cart|cart\.php|warenkorb|carrito|carrello)(\/|\.html?|$)/i;
    const a = Array.from(document.querySelectorAll('a[href]')).find((x) => {
      try { const u = new URL(x.href, location.href); return u.origin === location.origin && RX.test(u.pathname); } catch (e) { return false; }
    });
    return { lien: a ? a.href : '', estPanier: RX.test(location.pathname) };
  }

  if (p.mode === 'code') {
    const champ = Array.from(document.querySelectorAll('input')).find((i) => vis(i) && i.type !== 'hidden'
      && /coupon|discount|promo|voucher|reduction|rabais/i.test([i.name, i.id, i.placeholder, i.getAttribute('aria-label')].join(' '))
      && !/email|courriel|zip|postal|search|recherche|gift ?card|carte[- ]cadeau/i.test([i.name, i.id, i.type, i.placeholder].join(' ')));
    if (!champ) return { code: 'absent' };
    poser(champ, p.code);
    const zone = champ.closest('form') || (champ.parentElement && champ.parentElement.parentElement) || document;
    const bt = Array.from(zone.querySelectorAll('button,input[type=submit],a,[role=button]'))
      .find((x) => vis(x) && /apply|appliquer|valider|utiliser|redeem|^ok$/i.test(N((x.textContent || '') + ' ' + (x.value || '')) + ' ' + (x.name || '')));
    if (bt) bt.click(); else champ.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
    return { code: bt ? 'applique' : 'saisi' };
  }

  if (p.mode === 'bandeau') {
    let hote = document.getElementById('sz-robot-bandeau');
    if (!hote) {
      hote = document.createElement('div');
      hote.id = 'sz-robot-bandeau';
      hote.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483647;all:initial;position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483647';
      (document.body || document.documentElement).appendChild(hote);
      hote.attachShadow({ mode: 'open' });
      // Le clic qu'on fait soi-même sur la page : son sélecteur part au robot (qui retient celui qui a rempli le panier).
      if (!window.__szRobotEcoute) {
        window.__szRobotEcoute = true;
        document.addEventListener('click', (e) => {
          const h = document.getElementById('sz-robot-bandeau');
          if (h && e.composedPath().indexOf(h) >= 0) return;
          const el = e.target && e.target.closest && e.target.closest('button,input[type=submit],input[type=button],a,[role=button]');
          if (el) console.log('__szrobot:' + JSON.stringify({ clic: chemin(el), t: Date.now() }));
        }, true);
      }
    }
    const r = hote.shadowRoot;
    r.innerHTML = '<style>.b{font:14px/1.45 system-ui,Segoe UI,sans-serif;background:#1d1b22;color:#fff;border-radius:10px;padding:12px 16px;'
      + 'box-shadow:0 6px 24px rgba(0,0,0,.35);display:flex;gap:12px;align-items:center;flex-wrap:wrap}.t{flex:1;min-width:240px;white-space:pre-line}'
      + 'button{font:inherit;border:0;border-radius:7px;padding:7px 14px;cursor:pointer;background:#fff;color:#1d1b22}.s{font-weight:600;color:#f3c9d8}</style>'
      + '<div class="b" role="status"><span class="s">Sandriza</span><span class="t"></span></div>';
    r.querySelector('.t').textContent = String(p.texte || '');
    (p.boutons || []).forEach((b) => {
      const x = document.createElement('button');
      x.type = 'button'; x.textContent = b.lib;
      x.onclick = () => console.log('__szrobot:' + JSON.stringify({ action: b.id }));
      r.querySelector('.b').appendChild(x);
    });
    return { ok: true };
  }

  // ── agir : les options, la quantité, le bouton ──
  const rapport = { valeurs: [], qte: 'sans', bouton: 'absent', selecteur: '', champQte: '' };
  for (const w of (p.valeurs || [])) {
    let fait = '';
    for (const s of Array.from(document.querySelectorAll('select'))) {
      if (/qty|quantit|country|pays|province|state|currency|devise|langu|sort|tri|order ?by/i.test((s.name || '') + ' ' + (s.id || ''))) continue;
      let best = null, bs = 0;
      for (const o of Array.from(s.options)) {
        if (o.disabled) continue;
        const sc = Math.max(valeurCorrespond(o.textContent, w), valeurCorrespond(o.value, w));
        if (sc > bs) { bs = sc; best = o; }
      }
      if (best) { if (s.value !== best.value) poser(s, best.value); fait = 'liste'; break; }
    }
    if (!fait) {
      for (const ra of Array.from(document.querySelectorAll('input[type=radio]'))) {
        if (ra.disabled) continue;
        const lab = (ra.id && document.querySelector('label[for="' + CSS.escape(ra.id) + '"]')) || ra.closest('label');
        const sc = Math.max(valeurCorrespond(ra.value, w), valeurCorrespond(ra.getAttribute('aria-label'), w),
          lab ? Math.max(valeurCorrespond(lab.textContent, w), valeurCorrespond(lab.getAttribute('title'), w), valeurCorrespond(lab.getAttribute('data-value'), w)) : 0);
        if (sc >= 2) { if (!ra.checked) (lab && vis(lab) ? lab : ra).click(); fait = 'choix'; break; }
      }
    }
    if (!fait) {
      let best = null, bs = 0;
      const tous = document.querySelectorAll('button,[role=radio],[role=option],[data-value],[data-option-value],[data-swatch],label,li,a,span,div');
      for (let i = 0; i < tous.length && i < 8000; i++) {
        const el = tous[i];
        const tx = (el.textContent || '').trim();
        if (tx.length > 40 || !vis(el) || el.closest(DANS_PANIER)) continue;
        let sc = Math.max(valeurCorrespond(tx, w), valeurCorrespond(el.getAttribute('data-value'), w), valeurCorrespond(el.getAttribute('data-option-value'), w),
          valeurCorrespond(el.getAttribute('aria-label'), w), valeurCorrespond(el.getAttribute('title'), w));
        if (!sc) continue;
        if (/^(BUTTON|LABEL|A)$/.test(el.tagName) || el.getAttribute('role') || el.hasAttribute('data-value') || el.hasAttribute('data-option-value')) sc += 2;
        if (getComputedStyle(el).cursor === 'pointer') sc += 1;
        if (sc > bs) { bs = sc; best = el; }
      }
      if (best && bs >= 4) { best.click(); fait = 'pastille'; }
    }
    rapport.valeurs.push({ v: w, ok: !!fait });
    if (fait) await dodo(450);
  }
  // ⚠ Une option introuvable : on NE clique PAS (le site prendrait sa variante par défaut — la mauvaise).
  if (rapport.valeurs.some((v) => !v.ok)) { rapport.bouton = 'option_absente'; return rapport; }
  // la quantité
  if (p.qte > 0) {
    let q = null;
    if (p.champQte) { try { q = Array.from(document.querySelectorAll(p.champQte)).find(vis) || null; } catch (e) { q = null; } }
    if (!q) {
      const ins = Array.from(document.querySelectorAll('input')).filter((i) => vis(i) && !i.closest(DANS_PANIER) && !/updates|cart\[/i.test(i.name || ''));
      q = ins.find((i) => /quantit|qty|qte|amount/i.test((i.name || '') + ' ' + (i.id || '') + ' ' + (i.getAttribute('aria-label') || '') + ' ' + classes(i)))
        || ins.find((i) => i.type === 'number') || null;
    }
    if (q) { poser(q, String(p.qte)); rapport.qte = 'ok'; rapport.champQte = chemin(q); await dodo(250); }
  }
  // le bouton
  let b = null;
  if (p.bouton) { try { b = Array.from(document.querySelectorAll(p.bouton)).find(vis) || null; } catch (e) { b = null; } }
  if (!b) {
    let bs = 0;
    document.querySelectorAll('button,input[type=submit],input[type=button],a,[role=button]').forEach((el) => {
      if (!vis(el) || el.closest(DANS_PANIER)) return;
      const s = scoreBoutonAjout({ texte: el.textContent, valeur: el.value, aria: el.getAttribute('aria-label'), nom: el.getAttribute('name'), id: el.id, classe: classes(el) });
      if (s > bs) { bs = s; b = el; }
    });
    if (bs < 4) b = null;
  }
  if (!b) return rapport;
  for (let i = 0; i < 12 && (b.disabled || b.getAttribute('aria-disabled') === 'true'); i++) await dodo(300);
  rapport.selecteur = chemin(b);
  if (b.disabled || b.getAttribute('aria-disabled') === 'true') { rapport.bouton = 'desactive'; return rapport; }
  b.click();
  rapport.bouton = 'clic';
  return rapport;
}
function _scriptRobot(p) {
  return '(function(){' + _rbNorm.toString() + valeurCorrespond.toString() + scoreBoutonAjout.toString() + robotPage.toString()
    + 'return robotPage(' + JSON.stringify(p) + ');})()';
}
/** Un sélecteur appris est-il assez sage pour être gardé et réinjecté ? */
function selecteurSage(s) {
  const x = String(s || '');
  return x.length > 0 && x.length <= 160 && /^[A-Za-z][\w-]*([#.][A-Za-z_-][\w-]*|\[name="[\w-]+"\])*$/.test(x);
}

let _robotWin = null;
let _robotPret = false;
let _signalPanier = 0;
let _robotOrigine = '';
/* (2026-12-20) La session du robot du panier — ta connexion aux comptes des fournisseurs — préparée UNE fois, pour le robot
   ET pour le volet de recherche par image (un second onBeforeRequest remplacerait le premier). */
function _sessionRobot() {
  const { session } = require('electron');
  const ses = session.fromPartition('persist:panier-fournisseurs');
  if (!_robotPret) {
    _robotPret = true;
    ses.setPermissionRequestHandler((wc, perm, cb) => cb(false));
    try { ses.setPermissionCheckHandler(() => false); } catch (e) {}
    ses.on('will-download', (ev, item) => { try { item.cancel(); } catch (e) {} ev.preventDefault(); });
    ses.webRequest.onBeforeRequest((det, cb) => {
      if (/^(data|blob|about|chrome-extension):/i.test(det.url)) return cb({});
      if (!urlSure(det.url)) return cb({ cancel: true });
      // Le SIGNAL : une requête du site lui-même qui touche son panier (ajout par formulaire, par fetch, par XHR).
      if (_robotOrigine && memeSite(det.url, _robotOrigine) && ((det.method === 'POST' && /cart|panier|basket|bag|add|ajout|commande|order|checkout/i.test(det.url))
        || /add-?to-?cart|add_to_cart|addtocart|cart\/add|cart\.php\?action=add|\?add-to-cart=/i.test(det.url))) _signalPanier = Date.now();
      cb({});
    });
  }
  return ses;
}
/**
 * `o` : { site, nom, code, lignes: [{ url, qte, valeurs[], nom }] }.
 * `opts` : { recette: { bouton, champQte, panier }, apprendre(patch), T(fr, ...a) }.
 * Rend tout de suite { ok, n } ; le robot travaille ensuite dans sa fenêtre, et le dit dans un bandeau.
 */
function remplirPanierRobot(o, opts) {
  const d = o || {}, op = opts || {};
  const TK = typeof op.T === 'function' ? op.T : ((fr, ...a) => a.reduce((s, v, i) => s.split('{' + i + '}').join(String(v)), fr));
  const origine = origineDe(d.site);
  if (!origine) return { ok: false, motif: 'site_invalide' };
  const lignes = (Array.isArray(d.lignes) ? d.lignes : []).slice(0, 100).map((l) => {
    const u = urlSure(l && l.url);
    return { url: u && memeSite(u.href, origine) ? u.href : '', qte: Math.max(0, Math.min(999, parseInt(l && l.qte, 10) || 0)),
      valeurs: [].concat((l && l.valeurs) || []).map((v) => String(v || '').slice(0, 60)).filter((v) => v && !/^default title$/i.test(v)).slice(0, 4),
      nom: String((l && l.nom) || '').slice(0, 120) };
  }).filter((l) => l.url && l.qte > 0);
  if (!lignes.length) return { ok: false, motif: 'panier_vide' };
  if (_robotWin && !_robotWin.isDestroyed()) { try { _robotWin.show(); _robotWin.focus(); } catch (e) {} return { ok: false, motif: 'robot_occupe' }; }
  const recette = Object.assign({}, op.recette || {});
  ['bouton', 'champQte'].forEach((k) => { if (recette[k] && !selecteurSage(recette[k])) delete recette[k]; });
  const apprendre = (patch) => { Object.assign(recette, patch); try { if (op.apprendre) op.apprendre(patch); } catch (e) {} };
  const { BrowserWindow } = require('electron');
  const ses = _sessionRobot();
  const w = new BrowserWindow({
    width: 1240, height: 900, show: true, autoHideMenuBar: true, title: TK('Panier chez {0} — Sandriza', d.nom || origine.replace(/^https?:\/\//, '')),
    webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false, nodeIntegrationInSubFrames: false, webviewTag: false, spellcheck: false, backgroundThrottling: false },
  });
  _robotWin = w; _robotOrigine = origine;
  w.on('page-title-updated', (ev) => ev.preventDefault());
  // Les fenêtres de paiement (PayPal, 3-D Secure) s'ouvrent, dans la même session étanche.
  w.webContents.setWindowOpenHandler((det) => urlSure(det.url) ? { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true,
    webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false } } } : { action: 'deny' });
  w.webContents.on('will-navigate', (ev, dest) => { if (!urlSure(dest)) ev.preventDefault(); });
  w.on('closed', () => { if (_robotWin === w) { _robotWin = null; _robotOrigine = ''; } });
  const vivant = () => !w.isDestroyed();
  const dodo = (ms) => new Promise((r) => setTimeout(r, ms));
  const exec = (p) => vivant() ? Promise.race([w.webContents.executeJavaScript(_scriptRobot(p), true), dodo(20000).then(() => null)]).catch(() => null) : Promise.resolve(null);
  let bandeauCourant = null;
  const bandeau = (texte, boutons) => { bandeauCourant = { mode: 'bandeau', texte, boutons: boutons || [] }; return exec(bandeauCourant); };
  w.webContents.on('did-finish-load', () => { if (bandeauCourant) exec(bandeauCourant); });
  const evts = [];
  w.webContents.on('console-message', (ev, niveau, message) => {
    const m = String((typeof message === 'string' ? message : ev && ev.message) || '');
    if (m.indexOf('__szrobot:') !== 0) return;
    try { const x = JSON.parse(m.slice(10)); if (x && typeof x === 'object') evts.push(Object.assign(x, { recu: Date.now() })); } catch (e) {}
  });
  const charger = async (url) => {
    if (!vivant()) return;
    await Promise.race([w.loadURL(url, { userAgent: AGENT }).catch(() => {}), dodo(30000)]);
    let avant = -1, stables = 0;
    const debut = Date.now();
    await dodo(1200);
    while (vivant() && Date.now() - debut < 12000) {
      const n = await (vivant() ? w.webContents.executeJavaScript('document.querySelectorAll("button,input,select,a").length', true).catch(() => 0) : 0);
      if (n === avant && n > 0) { if (++stables >= 2) break; } else stables = 0;
      avant = n; await dodo(500);
    }
  };
  const RX_PANIER = /\/(cart|panier|basket|bag|shopping-?cart|checkout\/cart|cart\.php|warenkorb|carrito|carrello)(\/|\.html?|$)/i;
  const confirmer = async (t0, compteAvant) => {
    for (let i = 0; i < 16 && vivant(); i++) {
      await dodo(400);
      if (_signalPanier > t0) return true;
      try { if (RX_PANIER.test(new URL(w.webContents.getURL()).pathname)) return true; } catch (e) {}
    }
    const c = await exec({ mode: 'compter' });
    return !!(c && c.compte != null && compteAvant != null && c.compte > compteAvant);
  };
  // L'apprentissage : on attend que la personne fasse l'ajout elle-même ; le dernier clic avant le signal est le bouton.
  const apprentissage = async (l, i) => {
    evts.length = 0;
    const choix = l.valeurs.length ? l.valeurs.join(' / ') : TK('les options voulues');
    await bandeau(TK('Article {0} sur {1} : « {2} » non ajouté.', i + 1, lignes.length, l.nom) + '\n'
      + TK('Sélectionnez {0}, quantité {1}, puis cliquez le bouton d’ajout du site.', choix, l.qte), [{ id: 'passer', lib: TK('Passer cet article') }]);
    const t0 = Date.now();
    while (vivant() && Date.now() - t0 < 10 * 60000) {
      await dodo(500);
      if (evts.some((e) => e.action === 'passer')) return false;
      if (_signalPanier > t0) {
        const clic = evts.filter((e) => e.clic && e.recu <= _signalPanier + 1500).pop();
        if (clic && selecteurSage(clic.clic)) apprendre({ bouton: clic.clic });
        await dodo(800);
        return true;
      }
    }
    return false;
  };

  (async () => {
    const faits = [], manques = [];
    try {
      for (let i = 0; i < lignes.length && vivant(); i++) {
        const l = lignes[i];
        await bandeau(TK('Article {0} sur {1} — « {2} » : j’ouvre la page…', i + 1, lignes.length, l.nom), []);
        await charger(l.url);
        await bandeau(TK('Article {0} sur {1} : « {2} », {3}, quantité {4}', i + 1, lignes.length, l.nom, l.valeurs.join(' / ') || '—', l.qte), []);
        const c0 = await exec({ mode: 'compter' });
        const t0 = Date.now();
        const r = await exec({ mode: 'agir', valeurs: l.valeurs, qte: l.qte, bouton: recette.bouton || '', champQte: recette.champQte || '' });
        let ok = !!(r && r.bouton === 'clic' && r.valeurs.every((v) => v.ok)) && await confirmer(t0, c0 && c0.compte);
        if (ok) {
          if (selecteurSage(r.selecteur) && r.selecteur !== recette.bouton) apprendre({ bouton: r.selecteur });
          if (r.qte === 'ok' && selecteurSage(r.champQte) && r.champQte !== recette.champQte) apprendre({ champQte: r.champQte });
          // Aucun champ de quantité : on ajoute autant de fois qu'il faut (la page est rouverte à chaque fois).
          if (r.qte !== 'ok' && l.qte > 1) {
            for (let k = 1; k < l.qte && k < 50 && vivant(); k++) {
              await bandeau(TK('Article {0} sur {1} — « {2} » : ajout {3} sur {4}…', i + 1, lignes.length, l.nom, k + 1, l.qte), []);
              await charger(l.url);
              const t1 = Date.now();
              const rr = await exec({ mode: 'agir', valeurs: l.valeurs, qte: 0, bouton: recette.bouton || '', champQte: '' });
              if (!(rr && rr.bouton === 'clic') || !(await confirmer(t1, null))) { ok = false; break; }
            }
          }
        } else if (vivant()) {
          ok = await apprentissage(l, i);
        }
        (ok ? faits : manques).push(l);
      }
      if (!vivant()) return;
      // Le panier : la recette, sinon le lien du site, sinon /cart.
      bandeauCourant = null;
      const lp = await exec({ mode: 'lienPanier' });
      const cible = recette.panier || (lp && lp.lien) || (origine + '/cart');
      await charger(cible);
      const lp2 = await exec({ mode: 'lienPanier' });
      if (lp2 && lp2.estPanier && !recette.panier) { try { apprendre({ panier: new URL(w.webContents.getURL()).origin + new URL(w.webContents.getURL()).pathname }); } catch (e) {} }
      let codeTxt = '';
      if (d.code) {
        const rc = await exec({ mode: 'code', code: String(d.code).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 30) });
        codeTxt = (rc && rc.code !== 'absent') ? TK('Code {0} posé dans le panier.', d.code) : TK('Code {0} à saisir à la caisse.', d.code);
      }
      const lignesTxt = [TK('{0} article(s) ajouté(s) sur {1}.', faits.length, lignes.length)];
      if (manques.length) lignesTxt.push(TK('À ajouter vous-même : {0}', manques.map((l) => l.nom + (l.valeurs.length ? ' (' + l.valeurs.join(' / ') + ')' : '') + ' × ' + l.qte).join(' ; ')));
      if (codeTxt) lignesTxt.push(codeTxt);
      lignesTxt.push(TK('Vérifiez le panier, connectez-vous si besoin, puis passez la commande dans cette fenêtre.'));
      await bandeau(lignesTxt.join('\n'), [{ id: 'masquer', lib: TK('Masquer ce bandeau') }]);
      while (vivant()) {
        await dodo(700);
        if (evts.some((e) => e.action === 'masquer')) { bandeauCourant = null; exec({ mode: 'bandeau', texte: '', boutons: [] }).then(() => vivant() && w.webContents.executeJavaScript('var h=document.getElementById("sz-robot-bandeau");h&&h.remove();1', true).catch(() => 0)); break; }
      }
    } catch (e) { /* la fenêtre fermée en route : rien à faire */ }
  })();
  return { ok: true, robot: true, n: lignes.length };
}

/* ══ LE LOGO DU FOURNISSEUR (2026-12-03, sa capture du rail replié) ══════════════════════════════════════════════════
   L'icône déclarée par sa page d'accueil (<link rel="icon|apple-touch-icon">, la plus proche de 96 px), sinon
   /favicon.ico. Rendue en data: (200 Ko au plus) : la fenêtre ne va jamais elle-même sur son site. */
function iconesDe(html) {
  const l = [];
  String(html || '').replace(/<link\b[^>]*>/gi, (b) => {
    const a = attributs(b);
    const rel = String(a.rel || '').toLowerCase();
    if (!/(^|\s)(icon|apple-touch-icon|apple-touch-icon-precomposed)(\s|$)/.test(rel) || !a.href || /^data:/i.test(a.href)) return b;
    const t = parseInt(String(a.sizes || '').split(/x/i)[0], 10) || (/apple/.test(rel) ? 180 : (/\.svg(\?|$)/i.test(a.href) ? 96 : 32));
    l.push({ href: a.href, t });
    return b;
  });
  return l.sort((x, y) => Math.abs(x.t - 96) - Math.abs(y.t - 96));
}
async function logo(o) {
  const origine = origineDe((o || {}).site);
  if (!origine) return { ok: false, motif: 'site_invalide' };
  const r0 = await logoDe(origine);
  if (r0.ok) return r0;
  /* (2026-12-20, « il n'a pas cherché le logo du fournisseur » — Liberty Gifts sur libertygifts.en.alibaba.com) La vitrine
     d'un fournisseur sur une PLATEFORME (Alibaba, AliExpress, Etsy…) est un sous-domaine qui refuse les lectures directes :
     on prend alors l'icône du domaine parent, celle de la plateforme. */
  const h = new URL(origine).hostname.split('.');
  const n = (h.length >= 3 && h[h.length - 1].length === 2 && /^(co|com|net|org)$/.test(h[h.length - 2])) ? 3 : 2;
  if (h.length > n && !(h.length === n + 1 && h[0] === 'www')) {
    const r1 = await logoDe('https://www.' + h.slice(-n).join('.'));
    if (r1.ok) return r1;
  }
  return r0;
}
async function logoDe(origine) {
  let cands = [];
  try { const r = await lire(origine + '/'); if (r.ok) cands = iconesDe(r.texte); } catch (e) { cands = []; }
  cands.push({ href: '/favicon.ico', t: 16 });
  for (const c of cands.slice(0, 5)) {
    const u = urlSure(c.href, origine + '/');
    if (!u) continue;
    try {
      const r = await fetch(u.href, { redirect: 'follow', signal: AbortSignal.timeout(10000), headers: { 'User-Agent': AGENT, Accept: 'image/*' } });
      if (!r.ok || !urlSure(r.url || u.href)) continue;
      let type = String(r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (type === 'image/jpg') type = 'image/jpeg';
      if (!/^image\/(png|jpeg|gif|webp|x-icon|vnd\.microsoft\.icon|svg\+xml)$/.test(type)) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (!buf.length || buf.length > 200 * 1024) continue;
      return { ok: true, src: 'data:' + type + ';base64,' + buf.toString('base64') };
    } catch (e) { /* l'icône suivante */ }
  }
  return { ok: false, motif: 'aucun_logo' };
}

/** Vérifier un site (le bouton « Vérifier » de la fiche fournisseur) : joignable ? quelle plateforme ? */
async function detecter(o) {
  const origine = origineDe((o || {}).site);
  if (!origine) return { ok: false, motif: 'site_invalide' };
  try {
    const s = await lireJson(origine + '/search/suggest.json?q=a&resources[type]=product&resources[limit]=1');
    if (s && s.resources) { _platformes.set(origine, 'shopify'); return { ok: true, plateforme: 'shopify', origine }; }
    const w = await lireJson(origine + '/wp-json/wc/store/v1/products?per_page=1');
    if (Array.isArray(w)) { _platformes.set(origine, 'woocommerce'); return { ok: true, plateforme: 'woocommerce', origine }; }
    const r = await lire(origine + '/');
    /* 401/403/429 : le site refuse les lectures directes (protection anti-robots). La recherche passera par la
       fenêtre cachée, qui lit la page comme un navigateur — plus lente, mais c'est la seule porte. */
    if (r.statut === 401 || r.statut === 403 || r.statut === 429 || r.statut === 503) { _platformes.set(origine, 'page'); return { ok: true, plateforme: 'page', origine, protege: true }; }
    if (!r.ok) return { ok: false, motif: 'site_injoignable', statut: r.statut };
    _platformes.delete(origine);
    return { ok: true, plateforme: 'page', origine };
  } catch (e) {
    return { ok: false, motif: 'site_injoignable', detail: String((e && e.message) || e).slice(0, 200) };
  }
}

/* ══ RECHERCHE PAR PHOTO ET LECTURE DE FICHIERS (2026-12-13, sa demande : « une fonction qui rechercherait par photo à
   travers tous les fournisseurs enregistrés dans l'importateur, et une fonction pour lire les informations photo et nom
   de produit à partir d'un fichier Excel ou PDF, faire un résumé des fiches à créer et les générer automatiquement ») ══

   ⚠ LA RESSEMBLANCE DE DEUX PHOTOS SE CALCULE ICI, PAS DANS LA FENÊTRE : les photos des fournisseurs viennent d'autres
     domaines, et une page ne peut pas lire les pixels d'une image étrangère (canevas « sali »). Ici, on la télécharge
     (mêmes règles que les photos de fiche : aucune adresse locale, une à la fois par site) et on la réduit à une
     EMPREINTE : la répartition des couleurs du sujet (le fond clair écarté) et la forme en 64 bits (dHash).
     Deux photos différentes du même produit (autre angle, autre mannequin) gardent surtout les couleurs : elles
     pèsent le plus. L'empreinte ne garde rien de la photo.
   ⚠ UN FICHIER NE CRÉE RIEN : il donne des LIGNES (nom, référence, prix, quantité, photo), que la fenêtre montre en
     résumé ; chaque ligne est ensuite cherchée chez les fournisseurs, et c'est la fiche lue chez le fournisseur qui
     devient le produit, par la seule porte de création qui existe (import:preparer → fiche Produit).
   ⚠ PUR et sans dépendance : le .xlsx est un zip (zlib de Node), le CSV du texte ; le PDF est lu par pdf.js DANS LA
     FENÊTRE (texte, positions, images découpées) et seul le regroupement en produits se fait ici (lignesDePdf). */

const MAX_FICHIER = 25 * 1024 * 1024;
const MAX_LIGNES = 500;
const MAX_IMAGES_FICHIER = 300;

/* ── Le zip (un .xlsx) : le répertoire central, puis chaque entrée (stockée ou « deflate »). ── */
function dezipper(buf) {
  const zlib = require('zlib');
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  let fin = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 70000); i--) { if (b.readUInt32LE(i) === 0x06054b50) { fin = i; break; } }
  if (fin < 0) return null;
  const n = b.readUInt16LE(fin + 10), debut = b.readUInt32LE(fin + 16);
  const out = new Map();
  let p = debut;
  for (let k = 0; k < n && p + 46 <= b.length; k++) {
    if (b.readUInt32LE(p) !== 0x02014b50) break;
    const meth = b.readUInt16LE(p + 10), taille = b.readUInt32LE(p + 20), brute = b.readUInt32LE(p + 24);
    const ln = b.readUInt16LE(p + 28), lx = b.readUInt16LE(p + 30), lc = b.readUInt16LE(p + 32), loc = b.readUInt32LE(p + 42);
    const nom = b.slice(p + 46, p + 46 + ln).toString('utf8');
    p += 46 + ln + lx + lc;
    if (brute > MAX_FICHIER * 4 || loc + 30 > b.length || b.readUInt32LE(loc) !== 0x04034b50) continue;
    const d0 = loc + 30 + b.readUInt16LE(loc + 26) + b.readUInt16LE(loc + 28);
    const brut = b.slice(d0, d0 + taille);
    try { out.set(nom, meth === 0 ? brut : (meth === 8 ? zlib.inflateRawSync(brut) : null)); } catch (e) { /* entrée illisible : ignorée */ }
  }
  return out;
}
function xmlDecoder(s) {
  return String(s || '').replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}
/** Le texte d'un élément riche (<si>, <is>) : tous ses <t>, bout à bout (les annotations phonétiques <rPh> écartées). */
function texteRiche(x) {
  const s = String(x || '').replace(/<rPh\b[\s\S]*?<\/rPh>/g, '');
  let t = '', m; const rx = /<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g;
  while ((m = rx.exec(s))) t += m[1];
  return xmlDecoder(t);
}
function relsDe(xml) {
  const o = {}; let m; const rx = /<Relationship\b([^>]*)\/?>/g;
  while ((m = rx.exec(String(xml || '')))) {
    const a = m[1], id = /\bId="([^"]+)"/.exec(a), t = /\bTarget="([^"]+)"/.exec(a);
    if (id && t) o[id[1]] = xmlDecoder(t[1]);
  }
  return o;
}
/** Un chemin relatif d'une relation (« ../media/image1.png » depuis « xl/drawings/ ») → chemin dans le zip. */
function cheminRel(dossier, cible) {
  if (/^\//.test(cible)) return cible.slice(1);
  const p = (dossier ? dossier.split('/') : []).filter(Boolean);
  cible.split('/').forEach((x) => { if (x === '..') p.pop(); else if (x && x !== '.') p.push(x); });
  return p.join('/');
}
function dossierDe(chemin) { return chemin.split('/').slice(0, -1).join('/'); }
function relsChemin(chemin) { return dossierDe(chemin) + '/_rels/' + chemin.split('/').pop() + '.rels'; }
function colIndex(ref) { const m = /^([A-Z]+)/.exec(String(ref || '')); if (!m) return -1; let n = 0; for (const c of m[1]) n = n * 26 + (c.charCodeAt(0) - 64); return n - 1; }
function typeImage(chemin) {
  const e = String(chemin || '').split('.').pop().toLowerCase();
  return ({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp' })[e] || '';
}

/** Un classeur .xlsx → { grille: [[texte]], images: { ligne (0-based) : [{ data(Buffer), type }] } } de sa PREMIÈRE feuille. */
/** Les feuilles du classeur, dans l'ordre des onglets : [{ nom, chemin }]. */
function feuillesXlsx(z) {
  const txt = (p) => (z.has(p) && z.get(p) ? z.get(p).toString('utf8') : '');
  const wbRels = relsDe(txt('xl/_rels/workbook.xml.rels'));
  const out = [];
  let m; const rx = /<sheet\b([^>]*)>/g; const wb = txt('xl/workbook.xml');
  while ((m = rx.exec(wb))) {
    const id = (/\br:id="([^"]+)"/.exec(m[1]) || /\bid="([^"]+)"/.exec(m[1]) || [])[1];
    const nom = xmlDecoder((/\bname="([^"]*)"/.exec(m[1]) || [])[1] || '');
    const ch = id && wbRels[id] ? cheminRel('xl', wbRels[id]) : '';
    if (ch && z.has(ch) && !/\bstate="(?:very)?[hH]idden"/.test(m[1])) out.push({ nom, chemin: ch });
  }
  if (!out.length) [...z.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort().forEach((k) => out.push({ nom: '', chemin: k }));
  return out;
}
/** Une feuille du classeur (la n-ième onglet visible ; la première par défaut) → { ok, grille, images, feuille, feuilles }. */
function lireXlsx(buf, n) {
  const z = dezipper(buf);
  if (!z || !z.has('[Content_Types].xml')) return { ok: false, motif: 'fichier_illisible' };
  const txt = (p) => (z.has(p) && z.get(p) ? z.get(p).toString('utf8') : '');
  // Les chaînes partagées
  const partagees = [];
  { let m; const rx = /<si\b[^>]*>([\s\S]*?)<\/si>/g; const s = txt('xl/sharedStrings.xml'); while ((m = rx.exec(s))) partagees.push(texteRiche(m[1])); }
  // (2026-12-20) La feuille demandée, par sa relation — un classeur « Budget / Sommaire / Catalogue » met ses produits
  // sur la TROISIÈME : lireFichier les essaie toutes et garde celle qui donne le plus de produits.
  const fs_ = feuillesXlsx(z);
  const choisie = fs_[n || 0];
  const feuille = choisie ? choisie.chemin : '';
  if (!feuille) return { ok: false, motif: 'fichier_vide' };
  const sx = txt(feuille);
  const grille = [];
  const cellImg = {};   // ligne → [index d'image de cellule (« placée dans la cellule ») ou id DISPIMG]
  let m; const rxL = /<row\b([^>]*)>([\s\S]*?)<\/row>/g;
  let rang = 0;
  while ((m = rxL.exec(sx)) && grille.length < MAX_LIGNES + 40) {
    const rr = /\br="(\d+)"/.exec(m[1]); const r = rr ? parseInt(rr[1], 10) - 1 : rang;
    rang = r + 1;
    const ligne = [];
    let c; const rxC = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    while ((c = rxC.exec(m[2]))) {
      const a = c[1], corpsC = c[2] || '';
      const ref = /\br="([A-Z]+)\d+"/.exec(a); const k = ref ? colIndex(ref[1]) : ligne.length;
      if (k < 0 || k > 60) continue;
      const t = (/\bt="(\w+)"/.exec(a) || [])[1] || '';
      const v = /<v>([\s\S]*?)<\/v>/.exec(corpsC);
      let val = '';
      if (t === 's') val = partagees[parseInt(v && v[1], 10)] || '';
      else if (t === 'inlineStr') val = texteRiche((/<is>([\s\S]*?)<\/is>/.exec(corpsC) || [])[1] || '');
      else val = v ? xmlDecoder(v[1]) : '';
      const vm = /\bvm="(\d+)"/.exec(a);
      if (vm) (cellImg[r] = cellImg[r] || []).push({ vm: parseInt(vm[1], 10) });
      const f = /<f\b[^>]*>([\s\S]*?)<\/f>/.exec(corpsC);
      const di = f && /DISPIMG\(\s*(?:&quot;|")([^"&]+)(?:&quot;|")/.exec(f[1]);
      if (di) { (cellImg[r] = cellImg[r] || []).push({ id: di[1] }); val = ''; }
      if (/^#VALUE!|^#REF!/.test(val)) val = '';
      ligne[k] = String(val).trim();
    }
    grille[r] = ligne;
  }
  for (let i = 0; i < grille.length; i++) if (!grille[i]) grille[i] = [];
  const images = {};
  const ajouter = (r, chemin) => {
    if (!z.has(chemin) || !z.get(chemin)) return;
    const type = typeImage(chemin); if (!type) return;
    (images[r] = images[r] || []).push({ data: z.get(chemin), type, chemin });
  };
  // 1. Les images FLOTTANTES ancrées sur une cellule (le dessin de la feuille)
  const fRels = relsDe(txt(relsChemin(feuille)));
  Object.keys(fRels).forEach((id) => {
    if (!/drawings\/drawing\d+\.xml$/.test(fRels[id])) return;
    const dessin = cheminRel(dossierDe(feuille), fRels[id]);
    const dx = txt(dessin), dRels = relsDe(txt(relsChemin(dessin)));
    let a; const rxA = /<(?:\w+:)?(twoCellAnchor|oneCellAnchor)\b[\s\S]*?<\/(?:\w+:)?\1>/g;
    while ((a = rxA.exec(dx))) {
      const de = /<(?:\w+:)?from>[\s\S]*?<(?:\w+:)?row>(\d+)<\/(?:\w+:)?row>/.exec(a[0]);
      const jusque = /<(?:\w+:)?to>[\s\S]*?<(?:\w+:)?row>(\d+)<\/(?:\w+:)?row>/.exec(a[0]);
      const bl = /<(?:\w+:)?blip\b[^>]*\br:embed="([^"]+)"/.exec(a[0]);
      if (!de || !bl || !dRels[bl[1]]) continue;
      // Une photo qui déborde sur la ligne suivante appartient à la ligne où elle occupe le plus de place : son départ
      // (la marge du haut la fait souvent commencer à la ligne d'avant quand elle est centrée) — on prend le milieu.
      const r0 = parseInt(de[1], 10), r1 = jusque ? parseInt(jusque[1], 10) : r0;
      ajouter(r1 > r0 + 1 ? Math.round((r0 + r1) / 2) : r0, cheminRel(dossierDe(dessin), dRels[bl[1]]));
    }
  });
  // 2. Les images PLACÉES DANS LA CELLULE (Excel 365) : vm → valeur riche → relation → média
  if (Object.keys(cellImg).length) {
    const rv = []; { let x; const rx = /<rv\b[^>]*>([\s\S]*?)<\/rv>/g; const s = txt('xl/richData/rdrichvalue.xml'); while ((x = rx.exec(s))) { const v = /<v>(\d+)<\/v>/.exec(x[1]); rv.push(v ? parseInt(v[1], 10) : -1); } }
    const rels = []; { let x; const rx = /<rel\b[^>]*\br:id="([^"]+)"/g; const s = txt('xl/richData/richValueRel.xml'); while ((x = rx.exec(s))) rels.push(x[1]); }
    const rvRels = relsDe(txt('xl/richData/_rels/richValueRel.xml.rels'));
    // 3. Et celles de WPS (=DISPIMG("ID_…")), très courantes chez les fournisseurs chinois
    const wps = {}; {
      const s = txt('xl/cellimages.xml'), wr = relsDe(txt('xl/_rels/cellimages.xml.rels'));
      let x; const rx = /<(?:\w+:)?cellImage\b[\s\S]*?<\/(?:\w+:)?cellImage>/g;
      while ((x = rx.exec(s))) { const nm = /\bname="([^"]+)"/.exec(x[0]), bl = /r:embed="([^"]+)"/.exec(x[0]); if (nm && bl && wr[bl[1]]) wps[nm[1]] = cheminRel('xl', wr[bl[1]]); }
    }
    Object.keys(cellImg).forEach((r) => cellImg[r].forEach((ci) => {
      if (ci.id) { if (wps[ci.id]) ajouter(+r, wps[ci.id]); return; }
      const iRel = rv[ci.vm - 1]; const rid = iRel >= 0 ? rels[iRel] : null;
      if (rid && rvRels[rid]) ajouter(+r, cheminRel('xl/richData', rvRels[rid]));
    }));
  }
  return { ok: true, grille, images, feuille: choisie.nom, feuilles: fs_.length };
}

/** Un texte CSV (séparateur deviné : « ; », « , » ou tabulation ; guillemets doublés) → grille. */
function lireCsv(texte) {
  const s = String(texte || '').replace(/^﻿/, '');
  const l1 = s.split(/\r?\n/).slice(0, 5).join('\n');
  const sep = [';', '\t', ','].map((c) => [c, (l1.match(new RegExp(c === '\t' ? '\t' : '\\' + c, 'g')) || []).length]).sort((a, b) => b[1] - a[1])[0][0];
  const grille = []; let ligne = [], champ = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { champ += '"'; i++; } else q = false; } else champ += c; continue; }
    if (c === '"' && champ === '') { q = true; continue; }
    if (c === sep) { ligne.push(champ.trim()); champ = ''; continue; }
    if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; ligne.push(champ.trim()); grille.push(ligne); ligne = []; champ = ''; if (grille.length > MAX_LIGNES + 40) break; continue; }
    champ += c;
  }
  if (champ !== '' || ligne.length) { ligne.push(champ.trim()); grille.push(ligne); }
  return { ok: true, grille, images: {} };
}
/** Les octets d'un CSV : UTF-8, sinon windows-1252 (Excel sous Windows écrit en ANSI). */
function texteCsv(buf) {
  const u = buf.toString('utf8');
  if (u.indexOf('�') < 0) return u;
  try { return new TextDecoder('windows-1252').decode(buf); } catch (e) { return buf.toString('latin1'); }
}

/* ── Les colonnes : on reconnaît l'en-tête par ses mots (français, anglais, quelques mots chinois courants). ── */
const ROLES = [
  ['image', /^(image|images|photo|photos|picture|pic|img|visuel|图片|照片)\b|^(image|photo)\s*(url|lien|link)?$/i],
  ['url', /^(url|lien|link|product\s*(url|link)|page|lien\s*produit|链接)/i],
  ['ref', /^(r[ée]f(\.|[ée]rence)?|sku|code|item\s*(no|n[o°]|#|number|code)|article\s*(no|n[o°]|#)|style\s*(no|#)?|mod[eè]le|model(\s*no)?|n[o°]\s*(d['’]?article)?|#|货号|款号|编号)\b/i],
  ['nom', /^(nom|name|product(\s*name)?|produit|titre|title|description|desc|article|d[ée]signation|libell[ée]|item(\s*name)?|品名|名称|产品)\b/i],
  ['prix', /^(prix|price|unit\s*price|co[uû]t|cost|fob|wholesale|tarif|montant|amount|pv|prix\s*unitaire|单价|价格)\b/i],
  ['qte', /^(qt[ée]?|qty|quantit[ée]s?|quantity|pcs|pieces|pi[eè]ces|moq|units?|nombre|数量)\b/i],
  ['couleur', /^(couleurs?|colou?rs?|coloris|颜色)\b/i],
  ['taille', /^(tailles?|sizes?|pointure|grandeur|尺码|尺寸)\b/i],
  ['devise', /^(devise|currency|monnaie)\b/i],
  ['categorie', /^(cat[ée]gories?|category|categories|famille|类别|分类)\b/i],
];
function roleDe(texte) {
  const t = String(texte || '').trim().replace(/\s+/g, ' ');
  if (!t || t.length > 40) return '';
  for (const [r, rx] of ROLES) if (rx.test(t)) return r;
  return '';
}
/** La ligne d'en-tête parmi les 15 premières : celle qui reconnaît le plus de colonnes (dont un nom ou une référence). */
function entete(grille) {
  let best = { i: -1, n: 0, roles: {} };
  for (let i = 0; i < Math.min(15, grille.length); i++) {
    const roles = {}; let n = 0;
    (grille[i] || []).forEach((v, k) => { const r = roleDe(v); if (r && !(r in roles)) { roles[r] = k; n++; } });
    if (n > best.n && ('nom' in roles || 'ref' in roles)) best = { i, n, roles };
  }
  return best.n >= 2 ? best : null;
}
const RX_DEVISE = /(US\$|USD|CA\$|CAD|C\$|EUR|€|RMB|CNY|¥|£|GBP|\$)/i;
function deviseDe(s) {
  const m = RX_DEVISE.exec(String(s || '')); if (!m) return '';
  const d = m[1].toUpperCase();
  const DEV = { 'US$': 'USD', 'CA$': 'CAD', 'C$': 'CAD', '€': 'EUR', RMB: 'CNY', '¥': 'CNY', '£': 'GBP', $: '' };
  return d in DEV ? DEV[d] : d;
}
function nombre(s) {
  const t = String(s == null ? '' : s).replace(/[^\d.,-]/g, '');
  if (!t) return null;
  let x = t;
  if (/,\d{1,2}$/.test(x) && x.indexOf('.') < 0) x = x.replace(/\./g, '').replace(',', '.');
  else x = x.replace(/,/g, '');
  const n = parseFloat(x);
  return isFinite(n) && n >= 0 && n < 1e6 ? Math.round(n * 100) / 100 : null;
}
const RX_URL = /https?:\/\/[^\s"'<>]+/i;
/** La grille (et ses images par ligne) → les lignes de produits. */
function lignesDeGrille(grille, images) {
  const imgs = images || {};
  const e = entete(grille);
  let roles = e ? e.roles : null, debut = e ? e.i + 1 : 0;
  if (!roles) {
    // Sans en-tête : la colonne au texte le plus long est le nom, celle qui ressemble à un prix est le prix.
    const score = {};
    grille.slice(0, 40).forEach((l) => (l || []).forEach((v, k) => {
      const s = score[k] = score[k] || { lettres: 0, prix: 0, url: 0 };
      if (/[A-Za-zÀ-ÿ一-鿿]{3}/.test(v) && !RX_URL.test(v)) s.lettres += Math.min(60, v.length);
      if (/^\s*[$€¥£]?\s*\d+([.,]\d{1,2})?\s*(\$|€|usd|cad)?\s*$/i.test(v)) s.prix++;
      if (RX_URL.test(v)) s.url++;
    }));
    const ks = Object.keys(score).map(Number);
    const nomK = ks.sort((a, b) => score[b].lettres - score[a].lettres)[0];
    if (nomK == null || !score[nomK].lettres) return [];
    roles = { nom: nomK };
    const pk = ks.filter((k) => k !== nomK).sort((a, b) => score[b].prix - score[a].prix)[0];
    if (pk != null && score[pk].prix) roles.prix = pk;
    const uk = ks.sort((a, b) => score[b].url - score[a].url)[0];
    if (uk != null && score[uk].url) roles.url = uk;
  }
  const devEnTete = e ? deviseDe((grille[e.i] || [])[roles.prix]) : '';
  const out = [];
  for (let i = debut; i < grille.length && out.length < MAX_LIGNES; i++) {
    const l = grille[i] || [];
    const val = (r) => (r in roles ? String(l[roles[r]] || '').trim() : '');
    let nom = val('nom'), ref = val('ref');
    const im = imgs[i] || [];
    // (2026-12-20) Un « nom » sans une lettre (250, 295.07499…) n est pas un produit : c est un chiffre de sommaire.
    if (nom && !/[A-Za-zÀ-ÿ一-鿿]/.test(nom)) { if (!ref && /^[A-Z0-9-]{3,}$/i.test(nom) && im.length) ref = nom; nom = ''; }
    if (!nom && !ref && !im.length) continue;
    if (/^(total|sous-total|subtotal|grand total|合计)\b/i.test(nom || ref)) continue;
    const urlP = (RX_URL.exec(val('url')) || [])[0] || '';
    const urlI = (RX_URL.exec(val('image')) || [])[0] || '';
    const pr = val('prix');
    out.push({
      n: out.length + 1, ligne: i + 1,
      nom: nom.replace(/\s+/g, ' ').slice(0, 160), ref: ref.replace(/\s+/g, ' ').slice(0, 60),
      prix: nombre(pr), devise: deviseDe(val('devise')) || deviseDe(pr) || devEnTete || '',
      qte: (() => { const q = nombre(val('qte')); return q != null && q >= 1 ? Math.min(9999, Math.round(q)) : null; })(),
      couleur: val('couleur').slice(0, 60), taille: val('taille').slice(0, 60), categorie: val('categorie').slice(0, 60),
      url: urlP.slice(0, 1000), imageUrl: urlI.slice(0, 1000), _img: im[0] || null,
    });
  }
  return out;
}

/* ── LE PDF (lu par pdf.js dans la fenêtre) : des pages de textes et d'images positionnés → des produits. ──
   Un catalogue de fournisseur met une photo, et son nom / sa référence / son prix SOUS elle ou À CÔTÉ (tableau).
   Chaque ligne de texte va à l'image la plus proche ; une page sans image est lue comme un tableau (une ligne qui
   porte un prix et des lettres = un produit). Les images répétées sur 3 pages au même endroit (logo, pied) sont
   écartées, comme les toutes petites et celles qui couvrent la page (un fond). */
const RX_PRIX_T = /(?:US\$|USD|CA\$|CAD|C\$|EUR|€|\$|¥|RMB|£)\s?\d{1,5}(?:[.,]\d{1,2})?|\d{1,5}(?:[.,]\d{1,2})?\s?(?:\$|€|USD|CAD|EUR|RMB|¥)/i;
const RX_REF_T = /(?:\b(?:r[ée]f(?:[ée]rence)?|sku|item(?:\s*(?:no|#))?|style(?:\s*(?:no|#))?|code|mod[eè]le|model|art(?:icle)?(?:\s*(?:no|#))?)\s*[:#.]?\s*|#)([A-Z0-9][A-Z0-9._/-]{2,24})/i;
const RX_REF_SEUL = /\b(?=[A-Z0-9-]*\d)(?=[A-Z0-9-]*[A-Z])[A-Z0-9][A-Z0-9-]{3,20}\b/;
const RX_QTE_T = /(?:qt[ée]?|qty|quantit[ée]|moq|min(?:imum)?)\s*[:x]?\s*(\d{1,5})|(\d{1,5})\s*(?:pcs|pi[eè]ces|pieces|units?)\b/i;
function lignesTexte(textes, parRangee) {
  const l = (textes || []).filter((t) => t && String(t.t || '').trim()).map((t) => ({ t: String(t.t), x: +t.x || 0, y: +t.y || 0, h: Math.max(4, +t.h || 10), l: +t.l || 0 }))
    .sort((a, b) => a.y - b.y || a.x - b.x);
  const out = [];
  l.forEach((t) => {
    const d = out[out.length - 1];
    // Même ligne : même hauteur, et pas un trou de plus de 4 fois la taille du caractère (deux colonnes restent deux lignes)
    if (d && Math.abs(d.y - t.y) <= Math.min(d.h, t.h) * 0.5 && (parRangee || t.x - (d.x + d.l) < t.h * 4)) {
      d.t += (t.x - (d.x + d.l) > t.h * 0.15 ? ' ' : '') + t.t; d.l = Math.max(d.l, t.x + t.l - d.x); d.h = Math.max(d.h, t.h);
    } else out.push(Object.assign({}, t));
  });
  return out.map((x) => Object.assign(x, { t: x.t.replace(/\s+/g, ' ').trim() })).filter((x) => x.t);
}
function produitDeLignes(ls) {
  const tout = ls.map((x) => x.t).join(' \n ');
  const px = RX_PRIX_T.exec(tout);
  const rf = RX_REF_T.exec(tout) || RX_REF_SEUL.exec(tout);
  const qt = RX_QTE_T.exec(tout);
  let nom = '';
  for (const x of ls) {
    let t = x.t.replace(RX_PRIX_T, ' ').replace(RX_REF_T, ' ').replace(RX_QTE_T, ' ').replace(/\b(prix|price|unit price|fob)\s*[:]?/ig, ' ')
      .replace(/\s+/g, ' ').replace(/^[\s:•·,;-]+|[\s:•·,;-]+$/g, '').trim();
    if (rf && rf[1] === undefined) t = t.replace(rf[0], '').trim();
    if ((t.match(/[A-Za-zÀ-ÿ一-鿿]/g) || []).length >= 3) { nom = t; break; }
  }
  return {
    nom: nom.slice(0, 160), ref: rf ? String(rf[1] || rf[0]).slice(0, 60) : '',
    prix: px ? nombre(px[0]) : null, devise: px ? deviseDe(px[0]) : '',
    qte: qt ? Math.min(9999, parseInt(qt[1] || qt[2], 10) || 0) || null : null,
  };
}
function lignesDePdf(pages) {
  const P = (Array.isArray(pages) ? pages : []).slice(0, 60);
  // Les images répétées (logo, bandeau) : même taille, même place, sur 3 pages ou plus
  const cles = {};
  const cleImg = (im) => [Math.round(im.x / 8), Math.round(im.y / 8), Math.round(im.l / 8), Math.round(im.h / 8)].join(',');
  P.forEach((p) => (p.images || []).forEach((im) => { cles[cleImg(im)] = (cles[cleImg(im)] || 0) + 1; }));
  const out = [];
  P.forEach((p, ip) => {
    const L = +p.l || 600, H = +p.h || 800;
    const imgs = (p.images || []).filter((im) => im && im.l >= 40 && im.h >= 40 && im.l * im.h < L * H * 0.6 && !((cles[cleImg(im)] || 0) >= 3 && P.length >= 3));
    const ls = lignesTexte(p.textes);
    if (!imgs.length) {
      // Un tableau : une RANGÉE (toutes colonnes) qui porte un prix ET des lettres est un produit
      lignesTexte(p.textes, true).forEach((x) => {
        if (!RX_PRIX_T.test(x.t)) return;
        const pr = produitDeLignes([x]);
        if (pr.nom) out.push(Object.assign({ page: ip + 1, _img: null }, pr));
      });
      return;
    }
    // Chaque ligne de texte va à l'image la plus proche (dessous ou à droite), à distance raisonnable
    const groupes = imgs.map(() => []);
    ls.forEach((x) => {
      let best = -1, bd = Infinity;
      imgs.forEach((im, k) => {
        const cx = x.x + x.l / 2, cy = x.y;
        let d = Infinity;
        const dessous = cy >= im.y + im.h * 0.6 && cy <= im.y + im.h + Math.max(im.h * 0.9, 90) && cx >= im.x - im.l * 0.35 && cx <= im.x + im.l * 1.35;
        const cote = cy >= im.y - 6 && cy <= im.y + im.h + 6 && x.x >= im.x + im.l * 0.8 && x.x <= im.x + im.l + Math.max(L * 0.6, im.l * 4);
        if (dessous) d = (cy - (im.y + im.h)) + Math.abs(cx - (im.x + im.l / 2)) * 0.3;
        else if (cote) d = (x.x - (im.x + im.l)) * 0.5 + Math.abs(cy - im.y) * 0.2;
        if (d < bd) { bd = d; best = k; }
      });
      if (best >= 0) groupes[best].push(x);
    });
    imgs.forEach((im, k) => {
      const g = groupes[k].sort((a, b) => a.y - b.y || a.x - b.x);
      const pr = produitDeLignes(g);
      if (!pr.nom && !pr.ref) return;
      out.push(Object.assign({ page: ip + 1, _img: im.data ? { dataUrl: String(im.data) } : null }, pr));
    });
  });
  return out.slice(0, MAX_LIGNES).map((x, i) => Object.assign({ n: i + 1, couleur: '', taille: '', url: '', imageUrl: '' }, x));
}

/** Une image d'un fichier → { data: data: JPEG entre 400 et 800 px, px: son côté d'origine } ; null si illisible.
    ⚠ UNE MINIATURE D'EXCEL EST AGRANDIE À 400 px : la création télécharge la photo et refuse sous 200 px (preparerImage).
    Le résumé dit « photo basse résolution » sous 400 px d'origine. */
function imageFichier(buf, type) {
  let img = null;
  try { img = require('electron').nativeImage.createFromBuffer(buf); } catch (e) { img = null; }
  if (!img || img.isEmpty()) return (buf.length < 1.5 * 1024 * 1024 && /png|jpe?g/.test(type || '')) ? { data: 'data:' + type + ';base64,' + buf.toString('base64'), px: 0 } : null;
  const { width: l, height: h } = img.getSize();
  if (l < 24 || h < 24) return null;
  const px = Math.max(l, h);
  const k = px > 800 ? 800 / px : (px < 400 ? 400 / px : 1);
  if (k !== 1) img = img.resize({ width: Math.round(l * k), height: Math.round(h * k), quality: 'best' });
  return { data: 'data:image/jpeg;base64,' + img.toJPEG(88).toString('base64'), px };
}
function bufDeData(s) {
  const m = /^data:([\w/+.-]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(String(s || ''));
  return m ? { type: m[1].toLowerCase(), buf: Buffer.from(m[2], 'base64') } : null;
}
/**
 * Lire un fichier de produits. `o` : { nom, data (data:…;base64) } pour .xlsx / .csv ; { nom, pages } pour un PDF
 * déjà lu par la fenêtre. Rend { ok, lignes: [{ n, nom, ref, prix, devise, qte, couleur, taille, url, imageUrl, image }], colonnes }.
 */
function lireFichier(o) {
  const d = o || {};
  const nom = String(d.nom || '').toLowerCase();
  let lignes = [], feuilleLue = '';
  if (Array.isArray(d.pages)) lignes = lignesDePdf(d.pages);
  else {
    const b = bufDeData(d.data);
    if (!b) return { ok: false, motif: 'fichier_illisible' };
    if (b.buf.length > MAX_FICHIER) return { ok: false, motif: 'fichier_trop_lourd' };
    let g;
    if (/\.xlsx$|\.xlsm$/.test(nom) || b.buf.readUInt32LE(0) === 0x04034b50) {
      /* (2026-12-20, « Cmd 01-Vrai.xlsx » : Budget / Sommaire / Catalogue) Les produits ne sont pas toujours sur la
         PREMIÈRE feuille : un budget en tête donnait « 250 », « 1.45 », « 295.07499… » comme produits. Chaque feuille
         visible est lue et la plus riche gagne — une ligne compte par son nom, sa référence, son prix et sa photo,
         et une feuille dont l en-tête est reconnu passe devant. */
      g = lireXlsx(b.buf, 0);
      if (!g.ok) return g;
      let best = null;
      for (let k = 0; k < Math.min(g.feuilles || 1, 12); k++) {
        const gk = k === 0 ? g : lireXlsx(b.buf, k);
        if (!gk.ok) continue;
        const lk = lignesDeGrille(gk.grille, gk.images);
        const pts = lk.reduce((t, x) => t + (x.nom ? 1 : 0) + (x.ref ? 1 : 0) + (x.prix != null ? 1 : 0) + (x._img ? 1 : 0), 0)
          * (entete(gk.grille) ? 2 : 1);
        if (!best || pts > best.pts) best = { pts, lignes: lk, feuille: gk.feuille };
      }
      lignes = best ? best.lignes : [];
      feuilleLue = best ? best.feuille : '';
    } else if (/\.xls$/.test(nom) || b.buf.readUInt32LE(0) === 0xe011cfd0) return { ok: false, motif: 'xls_ancien' };
    else {
      g = lireCsv(texteCsv(b.buf));
      if (!g.ok) return g;
      lignes = lignesDeGrille(g.grille, g.images);
    }
  }
  let n = 0;
  lignes.forEach((l) => {
    const im = l._img; delete l._img;
    l.image = '';
    if (!im || n >= MAX_IMAGES_FICHIER) return;
    const r = im.dataUrl ? (() => { const b = bufDeData(im.dataUrl); return b ? imageFichier(b.buf, b.type) : null; })() : (im.data ? imageFichier(im.data, im.type) : null);
    if (r) { l.image = r.data; l.photoPx = r.px; }
    if (l.image) n++;
  });
  return { ok: true, lignes, avecPhotos: n, feuille: feuilleLue };
}

/* ── L'EMPREINTE D'UNE PHOTO, et la ressemblance de deux empreintes (0 à 1) ── */
const HUES = 12;
function empreinteBitmap(px, l, h) {
  // px : BGRA (nativeImage.toBitmap). Le fond = la couleur des coins, ou un blanc / gris très clair.
  const at = (x, y) => { const i = (y * l + x) * 4; return [px[i + 2], px[i + 1], px[i]]; };
  const coins = [at(0, 0), at(l - 1, 0), at(0, h - 1), at(l - 1, h - 1)];
  const fond = [0, 1, 2].map((c) => coins.reduce((s, x) => s + x[c], 0) / 4);
  const hist = new Array(HUES + 4).fill(0);
  let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
    const [r, g, b] = at(x, y);
    const dFond = Math.abs(r - fond[0]) + Math.abs(g - fond[1]) + Math.abs(b - fond[2]);
    if (dFond < 36 || (r > 238 && g > 238 && b > 238)) continue;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx / 255, s = mx ? (mx - mn) / mx : 0;
    if (s < 0.18 || v < 0.16) { hist[HUES + Math.min(3, Math.floor(v * 4))] += 1; n++; continue; }
    let hu;
    if (mx === r) hu = ((g - b) / (mx - mn)) % 6; else if (mx === g) hu = (b - r) / (mx - mn) + 2; else hu = (r - g) / (mx - mn) + 4;
    hu = ((hu * 60) + 360) % 360;
    hist[Math.floor(hu / (360 / HUES)) % HUES] += 1; n++;
  }
  return { hist: n ? hist.map((x) => x / n) : null, part: n / (l * h) };
}
function dHash(px, l, h) {
  // px : BGRA 9 × 8 → 64 bits (chaque pixel comparé à son voisin de droite)
  const gris = (x, y) => { const i = (y * l + x) * 4; return px[i + 2] * 0.299 + px[i + 1] * 0.587 + px[i] * 0.114; };
  const bits = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits.push(gris(x, y) > gris(x + 1, y) ? 1 : 0);
  return bits;
}
/** L'empreinte d'une image (Buffer) : { hist, part, hash } — ou null. */
/* (2026-12-13, essai réel : les photos d'Everful sont en WebP, et nativeImage ne lit que PNG/JPEG — chaque
   comparaison donnait « aucune empreinte ») le format d'après les OCTETS, puis un décodage de REPLI dans une page
   cachée et locale (data:, aucune adresse chargée), comme la page d'images du moteur. Créée au premier besoin,
   détruite après une minute sans usage : aucun processus ne reste derrière une recherche. */
function typeOctets(buf) {
  if (!buf || buf.length < 12) return '';
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  if (buf.toString('latin1', 0, 4) === 'GIF8') return 'image/gif';
  if (buf.toString('latin1', 4, 12) === 'ftypavif') return 'image/avif';
  if (buf[0] === 0x42 && buf[1] === 0x4d) return 'image/bmp';
  return '';
}
let _pageDec = null, _pageDecPrete = null, _pageDecFin = null;
async function decoderParPage(buf, cote) {
  const type = typeOctets(buf);
  if (!type || buf.length > MAX_IMAGE) return null;
  try {
    const { BrowserWindow, nativeImage } = require('electron');
    if (!_pageDec || _pageDec.isDestroyed()) {
      _pageDec = new BrowserWindow({ show: false, width: 64, height: 64, webPreferences: { sandbox: true, contextIsolation: true, backgroundThrottling: false } });
      _pageDecPrete = _pageDec.loadURL('data:text/html;charset=utf-8,<!doctype html><meta charset=utf-8><title>decodage</title>');
    }
    await _pageDecPrete;
    clearTimeout(_pageDecFin);
    _pageDecFin = setTimeout(() => { try { if (_pageDec && !_pageDec.isDestroyed()) _pageDec.destroy(); } catch (e) {} _pageDec = null; }, 60000);
    const src = 'data:' + type + ';base64,' + buf.toString('base64');
    const png = await _pageDec.webContents.executeJavaScript('new Promise(function(ok){var i=new Image();i.onload=function(){'
      + 'var k=Math.min(1,' + Number(cote) + '/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement("canvas");'
      + 'c.width=Math.max(1,Math.round(i.naturalWidth*k));c.height=Math.max(1,Math.round(i.naturalHeight*k));'
      + 'c.getContext("2d").drawImage(i,0,0,c.width,c.height);ok(c.toDataURL("image/png"));};'
      + 'i.onerror=function(){ok("");};i.src=' + JSON.stringify(src) + ';})', true);
    const im = png ? nativeImage.createFromDataURL(png) : null;
    return (im && !im.isEmpty()) ? im : null;
  } catch (e) { return null; }
}
async function empreinte(buf) {
  let img = null;
  try { img = require('electron').nativeImage.createFromBuffer(buf); } catch (e) { img = null; }
  if (!img || img.isEmpty()) img = await decoderParPage(buf, 128);
  if (!img || img.isEmpty()) return null;
  const a = img.resize({ width: 32, height: 32, quality: 'good' }), b = img.resize({ width: 9, height: 8, quality: 'good' });
  const e = empreinteBitmap(a.toBitmap(), 32, 32);
  return { hist: e.hist, part: e.part, hash: dHash(b.toBitmap(), 9, 8) };
}
function ressemblance(a, b) {
  if (!a || !b) return null;
  let couleurs = 0;
  if (a.hist && b.hist) for (let i = 0; i < a.hist.length; i++) couleurs += Math.min(a.hist[i], b.hist[i]);
  let diff = 0; for (let i = 0; i < 64; i++) if (a.hash[i] !== b.hash[i]) diff++;
  const forme = Math.max(0, 1 - diff / 32);   // deux images sans rapport diffèrent d'environ 32 bits sur 64
  return Math.round((0.7 * couleurs + 0.3 * forme) * 100) / 100;
}
const _empreintes = new Map();
async function empreinteUrl(url) {
  const k = String(url || '');
  if (_empreintes.has(k)) return _empreintes.get(k);
  const u = urlSure(k);
  let e = null;
  if (u) {
    try {
      await attendreTour(u.hostname);
      const r = await fetch(u.href, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': AGENT, Accept: 'image/jpeg,image/png;q=0.9' } });
      const type = String(r.headers.get('content-type') || '').toLowerCase();
      if (r.ok && urlSure(r.url || u.href) && /^image\//.test(type)) {
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length <= MAX_IMAGE) e = await empreinte(buf);
      }
    } catch (er) { e = null; }
  }
  if (e) _empreintes.set(k, e);   // un échec (429 d'un CDN) n'est pas gardé : la prochaine fois, on réessaie
  if (_empreintes.size > 5000) _empreintes.delete(_empreintes.keys().next().value);
  return e;
}
/**
 * Comparer une photo (data:) à des photos de fournisseurs (adresses). Rend { ok, scores: [{ url, score|null }] }.
 * Une à la fois par site (attendreTour) ; 40 adresses au plus par appel.
 */
async function comparerPhotos(o) {
  const d = o || {};
  const b = bufDeData(d.photo);
  if (!b) return { ok: false, motif: 'photo_invalide' };
  const ref = await empreinte(b.buf);
  if (!ref) return { ok: false, motif: 'photo_invalide' };
  const urls = (Array.isArray(d.urls) ? d.urls : []).slice(0, 40).map((u) => String(u || '').slice(0, 1000));
  const scores = [];
  for (const u of urls) scores.push({ url: u, score: ressemblance(ref, await empreinteUrl(u)) });
  return { ok: true, scores };
}

/* ══ LE CATALOGUE ENTIER D'UN FOURNISSEUR, ET LA PHOTO COMPARÉE À LUI SEUL (2026-12-20) ══════════════════════════════
   Sa demande, après « la bague des Knicks » proposée pour une bague du fichier : « construis la comparaison au catalogue ».
   Chercher « Bague ouverte sculpturale » sur Alibaba ramène n'importe quoi ; la bonne bague est parmi les QUELQUES
   CENTAINES de produits de SON fournisseur. On lit donc toute sa vitrine une fois (6 h en mémoire), puis chaque photo du
   fichier n'est comparée qu'aux produits de ce fournisseur, et du même type (bague ↔ « ring ») quand le titre le dit.
   · Alibaba (vitrine <nom>.en.alibaba.com) : productlist.html, productlist-2.html… — les produits sont dans un JSON
     encodé (« productList ») : titre, lien product-detail, prix, et PLUSIEURS photos (un autre angle peut être celui du
     fichier). Lu directement ; la fenêtre cachée si la page refuse.
   · Shopify : /products.json ; WooCommerce : l'API du magasin. Les autres sites : pas de catalogue (motif dit). */
function tableauJsonApres(t, cle) {
  const i = t.indexOf('"' + cle + '":[');
  if (i < 0) return null;
  const k = t.indexOf('[', i);
  let d = 0, q = false;
  for (let j = k; j < t.length && j - k < 4000000; j++) {
    const c = t[j];
    if (q) { if (c === '\\') { j++; continue; } if (c === '"') q = false; continue; }
    if (c === '"') q = true;
    else if (c === '[' || c === '{') d++;
    else if (c === ']' || c === '}') { d--; if (!d) { try { return JSON.parse(t.slice(k, j + 1)); } catch (e) { return null; } } }
  }
  return null;
}
function decoderPourcents(t) { return String(t || '').replace(/(%[0-9A-Fa-f]{2})+/g, (m) => { try { return decodeURIComponent(m); } catch (e) { return m; } }); }
const _abs = (u) => { const s = String(u || '').trim(); return /^\/\//.test(s) ? 'https:' + s : s; };
function produitsAlibaba(html) {
  const l = tableauJsonApres(decoderPourcents(html), 'productList');
  if (!Array.isArray(l)) return null;
  return l.map((p) => {
    if (!p || typeof p !== 'object') return null;
    const ims = [];
    const pousser = (v) => { const u = urlSure(_abs(v)); if (u && ims.indexOf(u.href) < 0) ims.push(u.href); };
    if (p.imageUrls) pousser(p.imageUrls.x350 || p.imageUrls.original || p.imageUrls.x220);
    (Array.isArray(p.imageUrlList) ? p.imageUrlList : []).forEach((x) => { if (x) pousser(x.x350 || x.x220 || x.original); });
    const u = urlSure(_abs(p.url));
    if (!u || !ims.length) return null;
    return { url: u.href.replace(/\?.*$/, ''), titre: texteDeHtml(String(p.subject || '')).slice(0, 200), image: ims[0], images: ims.slice(0, 4),
      prix: Number(p.priceFrom) > 0 ? Number(p.priceFrom) : null };
  }).filter(Boolean);
}
const _catalogues = new Map();   // origine → { t, produits }
async function catalogue(o) {
  const d = o || {};
  const origine = origineDe(d.site);
  if (!origine) return { ok: false, motif: 'site_invalide' };
  const c = _catalogues.get(origine);
  if (c && Date.now() - c.t < 6 * 3600000 && !d.relire) return { ok: true, produits: c.produits, n: c.produits.length, origine };
  const vus = new Map();
  const ajouter = (l) => { let n = 0; (l || []).forEach((p) => { if (p && p.url && p.image && !vus.has(p.url)) { vus.set(p.url, p); n++; } }); return n; };
  const hote = new URL(origine).hostname;
  try {
    if (/\.alibaba\.com$/i.test(hote) && !/^(www|m|s)\./i.test(hote)) {
      for (let n = 1; n <= 60 && vus.size < 1500; n++) {
        const adr = origine + (n === 1 ? '/productlist.html' : '/productlist-' + n + '.html');
        let l = null;
        try { const r = await lire(adr); if (r.ok) l = produitsAlibaba(r.texte); } catch (e) { l = null; }
        if (!l) { const rd = await rendre(adr).catch(() => null); l = rd && rd.html ? produitsAlibaba(rd.html) : null; }
        if (!l || !ajouter(l)) break;
      }
    } else {
      for (let n = 1; n <= 8; n++) {
        const j = await lireJson(origine + '/products.json?limit=250&page=' + n).catch(() => null);
        const ps = j && Array.isArray(j.products) ? j.products : null;
        if (!ps || !ajouter(ps.map((p) => {
          const ims = (Array.isArray(p.images) ? p.images : []).map((i) => imageGrande(_abs(i && i.src))).filter((x) => urlSure(x)).slice(0, 4);
          return { url: origine + '/products/' + encodeURIComponent(String(p.handle || '')), titre: texteDeHtml(String(p.title || '')).slice(0, 200),
            image: ims[0] || '', images: ims, prix: Number(p.variants && p.variants[0] && p.variants[0].price) || null };
        }))) break;
      }
      if (!vus.size) for (let n = 1; n <= 15; n++) {
        const j = await lireJson(origine + '/wp-json/wc/store/v1/products?per_page=100&page=' + n).catch(() => null);
        if (!Array.isArray(j) || !ajouter(j.map((p) => {
          const ims = (Array.isArray(p.images) ? p.images : []).map((i) => _abs(i && i.src)).filter((x) => urlSure(x)).slice(0, 4);
          const pr = p.prices ? Number(p.prices.price) / Math.pow(10, Number(p.prices.currency_minor_unit) || 2) : null;
          return { url: String(p.permalink || ''), titre: texteDeHtml(String(p.name || '')).slice(0, 200), image: ims[0] || '', images: ims, prix: pr > 0 ? pr : null };
        }))) break;
      }
    }
  } catch (e) { /* ce qui a été lu reste */ }
  const produits = [...vus.values()].slice(0, 1500);
  if (!produits.length) return { ok: false, motif: 'catalogue_illisible' };
  _catalogues.set(origine, { t: Date.now(), produits });
  return { ok: true, produits, n: produits.length, origine };
}
/**
 * La photo d'une ligne de fichier comparée au catalogue d'UN fournisseur. `o` : { photo (data:), site, mots[] (le type,
 * en anglais et en français : ring, bague…) }. Rend { ok, total, compares, candidats: [{ url, titre, image, prix, vis }] }.
 */
async function comparerCatalogue(o) {
  const d = o || {};
  const b = bufDeData(d.photo);
  if (!b) return { ok: false, motif: 'photo_invalide' };
  const ref = await empreinte(b.buf);
  if (!ref) return { ok: false, motif: 'photo_invalide' };
  const cat = await catalogue({ site: d.site });
  if (!cat.ok) return cat;
  const mots = (Array.isArray(d.mots) ? d.mots : []).map((m) => normal(m)).filter((m) => m.length >= 3).slice(0, 16);
  let l = cat.produits;
  if (mots.length) {
    const f = l.filter((p) => { const t = ' ' + normal(p.titre) + ' '; return mots.some((m) => t.indexOf(' ' + m) >= 0); });
    if (f.length >= 3) l = f;
  }
  l = l.slice(0, 500);
  const res = [];
  // Six téléchargements à la fois (chacun attend son tour par hôte : attendreTour) — 60 photos en ~10 s au lieu d'une minute.
  let k = 0;
  const ouvrier = async () => { while (k < l.length) { const p = l[k++]; const s = ressemblance(ref, await empreinteUrl(p.image)); if (s != null) res.push({ p, vis: s, image: p.image }); } };
  await Promise.all([1, 2, 3].map(ouvrier));
  // Le CDN refuse les photos (429) : des résultats sur une fraction du catalogue seraient faux — on le DIT, sans proposer.
  if (l.length >= 6 && res.length < l.length * 0.6) return { ok: false, motif: 'photos_refusees', compares: res.length, total: l.length };
  res.sort((x, y) => y.vis - x.vis);
  // Les huit premiers : leurs AUTRES photos aussi (le fichier montre souvent un autre angle que la photo principale).
  await Promise.all(res.slice(0, 8).map(async (r) => {
    for (const im of (r.p.images || []).slice(1, 4)) { const s = ressemblance(ref, await empreinteUrl(im)); if (s != null && s > r.vis) { r.vis = s; r.image = im; } }
  }));
  res.sort((x, y) => y.vis - x.vis);
  return { ok: true, total: cat.n, compares: l.length,
    candidats: res.slice(0, 6).map((r) => ({ url: r.p.url, titre: r.p.titre, image: r.image, prix: r.p.prix, vis: r.vis })) };
}

/* ══ LA RECHERCHE PAR IMAGE D'ALIBABA, DANS UN VOLET — C'EST ELLE QUI CLIQUE (2026-12-20) ══════════════════════════════
   Alibaba.com n'offre aucune API de recherche par image, et la piloter en robot risque le compte acheteur (captchas,
   blocage). Le volet ouvre donc la VRAIE page d'Alibaba, dans la session du robot du panier (sa connexion reste), avec la
   photo du fichier DÉPOSÉE si la page le permet (champ de fichier trouvé), sinon COPIÉE (Ctrl+V sur l'appareil photo).
   Elle reconnaît le bon produit à l'œil, l'ouvre, et clique « C'est celui-ci » dans le bandeau : la fenêtre d'import
   reçoit le lien (import:rechercheImageChoix). Le volet ne clique jamais rien d'autre que l'appareil photo. */
let _imgWin = null, _imgChoix = null, _imgTextes = null, _imgEnCours = 0;
/* (2026-12-31, sa capture : « quand je sélectionne un produit la photo reste blanche ») Le choix ne lisait que og:image, que
   les fiches d'Alibaba n'ont pas toujours : adresse vide, carré blanc. On relève donc aussi les données de la fiche et les
   photos AFFICHÉES (la plus grande du haut de page d'abord). S'exécute DANS la page : aucune dépendance. */
function photosDeLaPage() {
  const out = [], prendre = (u) => { if (u && typeof u === 'object') u = u.url || u.contentUrl; if (typeof u === 'string' && u.trim()) out.push(u.trim()); };
  document.querySelectorAll('meta[property="og:image"],meta[name="og:image"],meta[name="twitter:image"]').forEach((e) => prendre(e.content));
  document.querySelectorAll('script[type="application/ld+json"]').forEach((e) => {
    try { [].concat(JSON.parse(e.textContent)).forEach((p) => { if (p && /Product/.test(String(p['@type']))) [].concat(p.image || []).forEach(prendre); }); } catch (x) { /* illisible */ }
  });
  [].slice.call(document.images).map((e) => { const b = e.getBoundingClientRect(); return { u: e.currentSrc || e.src, a: b.width * b.height, l: b.width, y: b.top + window.scrollY }; })
    .filter((x) => x.l >= 40 && x.y < 1400 && /alicdn[.]com[/].*kf[/]/i.test(x.u)).sort((x, y) => y.a - x.a).slice(0, 8).forEach((x) => prendre(x.u));
  return out.slice(0, 20);
}
/** Les adresses relevées, en pleine taille (sans « _80x80.jpg » ni « _.webp »), sans doublon ; les photos de produit (/kf/) d'abord. */
function photosPropres(l) {
  const vus = {}, out = [];
  (Array.isArray(l) ? l : []).forEach((x) => {
    const u = urlSure(_abs(x)); if (!u) return;
    const h = /(^|\.)alicdn\.com$/i.test(u.hostname) ? u.href.replace(/(\.(?:jpe?g|png|webp))_.*$/i, '$1') : u.href;
    if (!vus[h]) { vus[h] = 1; out.push(h); }
  });
  const kf = (h) => (/\/kf\//i.test(h) ? 0 : 1);
  return out.sort((a, b) => kf(a) - kf(b));
}
/** La première qui se télécharge vraiment (« No Photo » fait ~1 Ko) ; 12 s au plus en tout, sinon la première relevée. */
async function photoQuiRepond(l) {
  const fin = Date.now() + 12000;
  for (const a of l.slice(0, 5)) {
    const reste = fin - Date.now(); if (reste < 500) break;
    try {
      const r = await fetch(a, { redirect: 'follow', signal: AbortSignal.timeout(Math.min(5000, reste)), headers: { 'User-Agent': AGENT, Referer: 'https://www.alibaba.com/', Accept: 'image/jpeg,image/png,image/webp;q=0.9' } });
      if (r.ok && /^image\//i.test(r.headers.get('content-type') || '') && (await r.arrayBuffer()).byteLength >= 4000) return a;
    } catch (e) { /* la suivante */ }
  }
  return l[0] || '';
}
function _imgBandeau(texte, boutons) {
  const w = _imgWin;
  if (!w || w.isDestroyed()) return Promise.resolve(null);
  w.__szBandeau = { mode: 'bandeau', texte, boutons: boutons || [] };
  return Promise.race([w.webContents.executeJavaScript(_scriptRobot(w.__szBandeau), true), new Promise((r) => setTimeout(() => r(null), 8000))]).catch(() => null);
}
async function _imgDeposer(w, fichier) {
  const dbg = w.webContents.debugger;
  try { if (!dbg.isAttached()) dbg.attach('1.3'); } catch (e) { return false; }
  try {
    for (let essai = 0; essai < 3; essai++) {
      try {
        const doc = await dbg.sendCommand('DOM.getDocument', { depth: -1, pierce: true });
        const q = await dbg.sendCommand('DOM.querySelectorAll', { nodeId: doc.root.nodeId, selector: 'input[type=file]' });
        for (const id of (q && q.nodeIds) || []) {
          try { await dbg.sendCommand('DOM.setFileInputFiles', { nodeId: id, files: [fichier] }); return true; } catch (e) { /* le suivant */ }
        }
      } catch (e) { /* la page change encore */ }
      // Le champ n'existe souvent qu'après un clic sur l'appareil photo de la barre de recherche.
      await w.webContents.executeJavaScript('(function(){var c=[].slice.call(document.querySelectorAll(\'[class*="camera" i],[class*="image-search" i],[class*="img-search" i],[class*="imagesearch" i],[class*="picture-search" i],[aria-label*="image" i],[title*="image" i]\'));'
        + 'var e=c.filter(function(x){return x.offsetWidth>0&&x.offsetHeight>0&&x.offsetWidth<200})[0];if(e){e.click();return 1}return 0})()', true).catch(() => 0);
      await new Promise((r) => setTimeout(r, 1500));
    }
  } finally { try { dbg.detach(); } catch (e) {} }
  return false;
}
async function rechercheImage(o, opts) {
  const d = o || {}, op = opts || {};
  const TK = typeof op.T === 'function' ? op.T : ((fr) => fr);
  const b = bufDeData(d.photo);
  if (!b || !/^image\/(png|jpe?g|webp)$/.test(b.type)) return { ok: false, motif: 'photo_invalide' };
  const tx = d.textes || {};
  _imgTextes = { attente: String(tx.attente || '').slice(0, 400), pasProduit: String(tx.pasProduit || '').slice(0, 300),
    retenu: String(tx.retenu || '').slice(0, 300), bouton: String(tx.bouton || 'OK').slice(0, 40) };
  _imgChoix = null;
  const { BrowserWindow, clipboard, nativeImage } = require('electron');
  const os = require('os'), fs = require('fs'), path = require('path');
  const fichier = path.join(os.tmpdir(), 'sz-recherche-image.' + (b.type === 'image/png' ? 'png' : b.type === 'image/webp' ? 'webp' : 'jpg'));
  try { fs.writeFileSync(fichier, b.buf); } catch (e) { return { ok: false, motif: 'echec' }; }
  try { const im = nativeImage.createFromBuffer(b.buf); if (!im.isEmpty()) clipboard.writeImage(im); } catch (e) {}
  if (!_imgWin || _imgWin.isDestroyed()) {
    const ses = _sessionRobot();
    const w = _imgWin = new BrowserWindow({
      width: 1280, height: 920, show: true, autoHideMenuBar: true, title: TK('Recherche par image — Sandriza'),
      webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false, nodeIntegrationInSubFrames: false, webviewTag: false, spellcheck: false },
    });
    w.on('page-title-updated', (ev) => ev.preventDefault());
    // Un produit s'ouvre dans un nouvel onglet chez Alibaba : ici, dans le volet même (une seule fenêtre).
    w.webContents.setWindowOpenHandler((det) => { if (urlSure(det.url)) setImmediate(() => { if (!w.isDestroyed()) w.loadURL(det.url, { userAgent: AGENT }).catch(() => {}); }); return { action: 'deny' }; });
    w.webContents.on('will-navigate', (ev, dest) => { if (!urlSure(dest)) ev.preventDefault(); });
    w.webContents.on('did-finish-load', () => { if (w.__szBandeau) _imgBandeau(w.__szBandeau.texte, w.__szBandeau.boutons); });
    w.webContents.on('console-message', (ev, niveau, message) => {
      const m = String((typeof message === 'string' ? message : ev && ev.message) || '');
      if (m.indexOf('__szrobot:') !== 0) return;
      let x = null; try { x = JSON.parse(m.slice(10)); } catch (e) { x = null; }
      if (!x || x.action !== 'retenir') return;
      const u = urlSure(w.webContents.getURL());
      if (!u || !/\/product-detail\/|\/product\/|\/item\//i.test(u.pathname)) { _imgBandeau(_imgTextes.pasProduit, [{ id: 'retenir', lib: _imgTextes.bouton }]); return; }
      _imgEnCours++;
      w.webContents.executeJavaScript('(function(){var m=function(p){var e=document.querySelector(\'meta[property="\'+p+\'"]\');return e?e.content:""};'
        + 'return {t:m("og:title")||document.title||"",i:(' + photosDeLaPage.toString() + ')()}})()', true).catch(() => ({})).then(async (r) => {
        const image = await photoQuiRepond(photosPropres(r && r.i));
        _imgChoix = { url: u.href.replace(/[?#].*$/, ''), titre: texteDeHtml(String((r && r.t) || '')).slice(0, 200), image, t: Date.now() };
        _imgBandeau(_imgTextes.retenu.replace('{0}', _imgChoix.titre.slice(0, 80)), [{ id: 'retenir', lib: _imgTextes.bouton }]);
      }).finally(() => { _imgEnCours--; });
    });
    w.on('closed', () => { if (_imgWin === w) _imgWin = null; });
  }
  const w = _imgWin;
  await Promise.race([w.loadURL('https://www.alibaba.com/', { userAgent: AGENT }).catch(() => {}), new Promise((r) => setTimeout(r, 30000))]);
  if (w.isDestroyed()) return { ok: false, motif: 'ferme' };
  await new Promise((r) => setTimeout(r, 1500));
  const depose = await _imgDeposer(w, fichier).catch(() => false);
  await _imgBandeau(_imgTextes.attente, [{ id: 'retenir', lib: _imgTextes.bouton }]);
  try { if (w.isMinimized()) w.restore(); w.show(); w.focus(); } catch (e) {}
  return { ok: true, depose };
}
/** Ce qu'elle a retenu dans le volet (une fois : le choix est rendu puis oublié). */
function rechercheImageChoix() {
  const c = _imgChoix; _imgChoix = null;
  // Volet refermé pendant que la photo se vérifie : le choix arrive encore, la fenêtre d'import continue de le demander.
  return { ok: true, ouvert: _imgEnCours > 0 || !!(_imgWin && !_imgWin.isDestroyed()), choix: c };
}

/* ══ LA RÉFÉRENCE DU FICHIER = UNE VARIANTE CHEZ LE FOURNISSEUR (2026-12-20) ══════════════════════════════════════════
   Sa capture : « 4603221 » n'est pas un produit d'Alibaba, c'est la COULEUR n° 1 d'une fiche « Popular Multiple Styles
   Ring » qui en regroupe douze (4603221 → 4603232), et dont la photo principale est une planche de toutes les bagues —
   ni la liste du catalogue ni la comparaison de photos ne pouvaient la trouver. Chaque fiche porte ses variantes dans
   un JSON (« values » : name, originImage — la photo de LA variante, en grand). On lit donc les fiches du fournisseur,
   celles du même type d'abord, on indexe chaque nom de variante, et on s'arrête dès que la référence y est. L'index reste
   (6 h, comme le catalogue) : les onze autres bagues de la même fiche sont trouvées sans rien relire. */
function variantesAlibaba(html) {
  const t = String(html || ''), out = [], vus = {};
  let i = 0;
  for (let n = 0; n < 40 && (i = t.indexOf('"values":[', i)) >= 0; n++) {
    const l = tableauJsonApres(t.slice(i, i + 600000), 'values'); i += 10;
    if (!Array.isArray(l)) continue;
    l.forEach((v) => {
      if (!v || typeof v !== 'object' || v.name == null) return;
      const nom = String(v.name).trim().slice(0, 80), u = urlSure(_abs(v.originImage || v.largeImage || ''));
      if (!nom || !u || vus[nom]) return;
      vus[nom] = 1; out.push({ nom, image: u.href });
    });
  }
  return out;
}
const _cleRef = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const _refs = new Map();   // origine → { t, vus: Set(url), idx: Map(cle → { url, titre, prix, image, variante }) }
/* L'index est GARDÉ SUR LE DISQUE (30 jours) : Alibaba bloque une adresse qui lit trop de fiches d'affilée (vu le
   2026-12-20 : la page « punish » après ~70 fiches) — une fiche lue ne se relit donc jamais, même après un redémarrage. */
const _fichierRefs = () => { try { return require('path').join(require('electron').app.getPath('userData'), 'refs-fournisseurs.json'); } catch (e) { return ''; } };
let _refsLues = false;
function _chargerRefs() {
  if (_refsLues) return; _refsLues = true;
  const f = _fichierRefs(); if (!f) return;
  try {
    const j = JSON.parse(require('fs').readFileSync(f, 'utf8'));
    Object.keys(j || {}).forEach((o) => { const x = j[o]; if (!x || Date.now() - x.t > 30 * 86400000) return;
      _refs.set(o, { t: x.t, vus: new Set(x.vus || []), idx: new Map(Object.entries(x.idx || {})), carac: new Map(Object.entries(x.carac || {})), bloque: 0 }); });
  } catch (e) { /* pas encore d'index */ }
}
function _garderRefs() {
  const f = _fichierRefs(); if (!f) return;
  const j = {}; _refs.forEach((x, o) => { j[o] = { t: x.t, vus: [...x.vus].slice(-5000), idx: Object.fromEntries([...x.idx].slice(-20000)), carac: Object.fromEntries([...x.carac].slice(-5000)) }; });
  try { require('fs').writeFileSync(f, JSON.stringify(j)); } catch (e) {}
}
/* (2026-12-20, sa capture : « No Photo » sur la variante trouvée) Le CDN d'Alibaba répond 429 quand on lui demande trop
   de photos, avec une image de remplacement de 1 080 octets (« No Photo ») — dans la fenêtre ET, pire, sur la boutique
   si la fiche gardait le LIEN. La photo de la variante est donc téléchargée ici (réessais espacés sur 429, l'autre
   adresse du même fichier — s.alicdn.com/@sc04/… —, l'image de remplacement refusée) et rendue en data: : la fiche la
   dépose dans le stockage de la boutique comme une photo du fichier. */
async function photoSure(url) {
  const u = urlSure(url);
  if (!u) return null;
  const autres = [u.href];
  const m = /^https:\/\/(sc\d+)\.alicdn\.com\/(kf\/.+)$/i.exec(u.href);
  if (m) autres.push('https://s.alicdn.com/@' + m[1] + '/' + m[2]);
  for (let essai = 0; essai < 4; essai++) {
    for (const a of autres) {
      try {
        await attendreTour(new URL(a).hostname);
        const r = await fetch(a, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'User-Agent': AGENT, Referer: 'https://www.alibaba.com/', Accept: 'image/jpeg,image/png,image/webp;q=0.9' } });
        const type = String(r.headers.get('content-type') || '').toLowerCase().split(';')[0];
        if (r.status === 429) continue;
        if (!r.ok || !/^image\/(jpeg|png|webp)$/.test(type)) continue;
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length < 4000 || buf.length > 2000000) continue;   // ≤ 2 Mo : la fiche refuse plus de 3 M caractères en base64   // l'image « No Photo » fait ~1 Ko
        return 'data:' + type + ';base64,' + buf.toString('base64');
      } catch (e) { /* l'adresse suivante */ }
    }
    await new Promise((r) => setTimeout(r, 2500 * (essai + 1)));
  }
  return null;
}
/* (2026-12-20, « après seulement 2 recherches ça a commencé à être imprécis… même si Alibaba bloque, tu n'arrêtes pas »)
   1. Les fiches se lisent avec la SESSION DU NAVIGATEUR (celle du robot du panier : sa connexion Alibaba, et le cookie de
      la vérification une fois faite) — une lecture brute sans cookies se fait bloquer après ~60 fiches.
   2. Une vérification demandée (« punish », glisser le curseur) ARRÊTE la lecture : motif « verification », jamais de
      repli sur des photos à moitié bloquées. verifierAlibaba() ouvre la page dans une fenêtre, elle glisse le curseur,
      la fenêtre se ferme d'elle-même et la recherche reprend. */
const _PUNIT = /punish|captcha|slide to verify|_____tmd_____|baxia-punish|nocaptcha/i;
async function lireFicheAlibaba(url) {
  try {
    const ses = _sessionRobot();
    if (ses && typeof ses.fetch === 'function') {
      await attendreTour(new URL(url).hostname);
      const r = await ses.fetch(url, { headers: { 'User-Agent': AGENT, 'Accept-Language': 'en-US,en;q=0.9', Accept: 'text/html' }, signal: AbortSignal.timeout(25000) });
      return { ok: r.ok, texte: await r.text(), statut: r.status };
    }
  } catch (e) { /* hors de l'application (banc) : la lecture ordinaire */ }
  return lire(url);
}
let _verifWin = null;
async function verifierAlibaba(o, opts) {
  const d = o || {}, op = opts || {};
  const TK = typeof op.T === 'function' ? op.T : ((fr) => fr);
  const u = urlSure(d.url);
  if (!u || !/(^|\.)alibaba\.com$/i.test(u.hostname)) return { ok: false, motif: 'adresse' };
  const { BrowserWindow } = require('electron');
  if (_verifWin && !_verifWin.isDestroyed()) { try { _verifWin.close(); } catch (e) {} }
  const w = _verifWin = new BrowserWindow({ width: 900, height: 760, show: true, autoHideMenuBar: true, title: TK('Vérification Alibaba — Sandriza'),
    webPreferences: { session: _sessionRobot(), sandbox: true, contextIsolation: true, nodeIntegration: false, webviewTag: false, spellcheck: false } });
  w.on('page-title-updated', (ev) => ev.preventDefault());
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  w.loadURL(u.href, { userAgent: AGENT }).catch(() => {});
  const fin = Date.now() + 10 * 60000;
  let vu = false;
  while (Date.now() < fin && !w.isDestroyed()) {
    await new Promise((r) => setTimeout(r, 2000));
    if (w.isDestroyed()) break;
    const h = await w.webContents.executeJavaScript('document.documentElement.outerHTML.length > 150000 ? document.documentElement.outerHTML : document.documentElement.outerHTML', true).catch(() => '');
    if (h && !_PUNIT.test(h.slice(0, 200000)) && (variantesAlibaba(h).length || /productBasicProperties|product-detail/i.test(h)) && h.length > 120000) { vu = true; break; }
  }
  if (!w.isDestroyed()) { try { w.close(); } catch (e) {} }
  if (!vu) return { ok: false, motif: 'verification' };
  _refs.forEach((e) => { e.bloque = 0; });
  return { ok: true };
}
/**
 * Trouver une RÉFÉRENCE du fichier chez un fournisseur Alibaba : `o` = { site, ref, mots[] }. Rend { ok, trouve, url,
 * titre, image, prix, variante, lues } ; trouve:false si la référence n'est dans aucune fiche lue (lues = combien).
 */
/* (2026-12-31, sa capture : 144 lignes, 2 trouvées, puis la vérification d'Alibaba) LES RÉFÉRENCES DÉJÀ CONNUES, sans rien demander à Alibaba : la
   fenêtre les passe en premier, et chaque fiche lue pour une ligne sert ainsi à toutes les autres. */
function refsConnues(o) {
  const d = o || {}, origine = origineDe(d.site);
  if (!origine) return { ok: false, motif: 'site_invalide' };
  _chargerRefs();
  const e = _refs.get(origine), c = _catalogues.get(origine);
  return { ok: true, connues: e ? (Array.isArray(d.refs) ? d.refs : []).slice(0, 2000).map((r) => String(r)).filter((r) => e.idx.has(_cleRef(r))) : [],
    lues: e ? e.vus.size : 0, total: c ? c.produits.length : 0 };
}
/* (2026-12-31, sa capture : « encore en recherche depuis 3 minutes sur la première fiche ») QUELLES FICHES LIRE, ET DANS QUEL ORDRE. Une bague était
   cherchée jusque dans les colliers. Mesuré sur 134 fiches de Liberty Gifts : les 13 qui portent des numéros comme les siens ont été mises en ligne à la même
   période (numéros de fiche Alibaba voisins), et aucune des 67 « Dazgirl / Liberty » n'en porte. Donc : seulement son type (et les titres qui ne disent pas
   leur type), les voisines des bonnes d'abord, puis les autres ; et 40 fiches de suite sans un seul numéro de cette forme : on n'insiste pas. PURE. */
const TYPES_BIJOU = ['ring', 'rings', 'bague', 'bagues', 'earring', 'earrings', 'hoop', 'hoops', 'stud', 'studs', 'necklace', 'necklaces', 'pendant', 'pendants', 'bracelet', 'bracelets', 'bangle', 'bangles',
  'anklet', 'anklets', 'brooch', 'brooches', 'chain', 'chains', 'keychain', 'watch', 'watches', 'collier', 'boucle', 'pendientes', 'collana'];
const formeRef = (c) => String(c).replace(/[0-9]/g, '9').replace(/[a-z]/g, 'a');
const numFiche = (u) => { const m = /[_/](\d{6,})\.html/.exec(String(u || '')); return m ? Number(m[1]) : 0; };
function ordreFiches(produits, e, cle, mots) {
  const forme = formeRef(cle), bonnes = new Set();
  e.idx.forEach((v, c) => { if (formeRef(c) === forme) bonnes.add(v.url); });
  const nums = [...bonnes].map(numFiche).filter(Boolean);
  const loin = (p) => { const n = numFiche(p.url); return n && nums.length ? Math.min(...nums.map((x) => Math.abs(x - n))) : Infinity; };
  const a = (p, l) => { const t = ' ' + normal(p.titre) + ' '; return l.some((m) => t.indexOf(' ' + m) >= 0); };
  const rang = (p) => (!mots.length || a(p, mots) ? 0 : a(p, TYPES_BIJOU) ? 2 : 1);
  const file = produits.filter((p) => !e.vus.has(p.url)).map((p, i) => ({ p, i, r: rang(p), d: loin(p) })).filter((x) => x.r < 2)
    .sort((x, y) => x.r - y.r || (x.d === y.d ? 0 : x.d - y.d) || x.i - y.i).map((x) => x.p);
  return { file, forme, appris: bonnes.size >= 5 };
}
async function chercherRef(o) {
  const d = o || {};
  if (Array.isArray(d.refs)) return refsConnues(d);
  const cle = _cleRef(d.ref);
  if (cle.length < 4) return { ok: false, motif: 'ref_courte' };
  // une référence connue ne relit pas la vitrine (une quarantaine de pages après chaque démarrage)
  _chargerRefs();
  const og = origineDe(d.site), dejaLa = og && _refs.has(og) && _refs.get(og).idx.has(cle);
  const cat = dejaLa ? { ok: true, origine: og, produits: [] } : await catalogue({ site: d.site });
  if (!cat.ok) return cat;
  if (!/\.alibaba\.com$/i.test(new URL(cat.origine).hostname)) return { ok: false, motif: 'non_alibaba' };
  _chargerRefs();
  let e = _refs.get(cat.origine);
  if (!e || Date.now() - e.t > 30 * 86400000) { e = { t: Date.now(), vus: new Set(), idx: new Map(), carac: new Map(), bloque: 0 }; _refs.set(cat.origine, e); }
  const rendre = async (x) => ({ ok: true, trouve: true, url: x.url, titre: x.titre, image: x.image, prix: x.prix, variante: x.variante, lues: e.vus.size,
    carac: e.carac.get(x.url) || null, photo: await photoSure(x.image).catch(() => null) });
  if (e.idx.has(cle)) {
    const x = e.idx.get(cle);
    // Indexée avant que les caractéristiques soient gardées : sa fiche, une seule fois.
    if (!e.carac.has(x.url)) { try { const r = await lireFicheAlibaba(x.url); if (r.ok && variantesAlibaba(r.texte).length) { e.carac.set(x.url, caracteristiquesAlibaba(r.texte)); _garderRefs(); } } catch (er) {} }
    return rendre(x);
  }
  if (e.bloque) return { ok: false, motif: 'verification', url: e.bloqueUrl || '', lues: e.vus.size, total: cat.produits.length };
  const mots = (Array.isArray(d.mots) ? d.mots : []).map((m) => normal(m)).filter((m) => m.length >= 3);
  const { file, forme, appris } = ordreFiches(cat.produits, e, cle, mots), type = forme + '|' + mots.join();
  e.secs = e.secs || {}; e.n = e.n || 0;
  // une tranche de 45 s, puis la fenêtre reprend la main : les lignes trouvées en chemin s'affichent, et celle-ci continue
  const fin = Date.now() + 45000, assez = () => appris && (e.secs[type] || 0) >= 40;
  let k = 0, trouve = null;
  // UNE fiche à la fois, 1,5 s entre deux : lire comme une personne pressée, pas comme un robot (voir plus haut).
  const ouvrier = async () => {
    while (!trouve && !e.bloque && k < file.length && !assez() && Date.now() < fin) {
      const p = file[k++];
      if (e.n++) await new Promise((r) => setTimeout(r, e.n % 20 === 0 ? 20000 : 2000));   // une pause toutes les 20 fiches, comptées d'un appel à l'autre
      let h = '';
      try { const r = await lireFicheAlibaba(p.url); h = String((r && r.texte) || ''); if (r && !r.ok && !_PUNIT.test(h)) h = ''; } catch (er) { h = ''; }
      const vs = variantesAlibaba(h);
      if (!vs.length && _PUNIT.test(h)) { e.bloque = Date.now(); e.bloqueUrl = p.url; k--; return; }   // cette fiche sera relue après la vérification
      e.vus.add(p.url);
      if (h) e.carac.set(p.url, caracteristiquesAlibaba(h));
      vs.forEach((v) => { const c = _cleRef(v.nom); if (c.length >= 4 && !e.idx.has(c)) e.idx.set(c, { url: p.url, titre: p.titre, prix: p.prix, image: v.image, variante: v.nom }); });
      e.secs[type] = vs.some((v) => formeRef(_cleRef(v.nom)) === forme) ? 0 : (e.secs[type] || 0) + 1;
      if (e.n % 10 === 0) _garderRefs();
      if (e.idx.has(cle)) { trouve = e.idx.get(cle); return; }
      // La référence écrite ailleurs dans la fiche (modèle, description) : le produit, avec sa photo principale.
      if (h && new RegExp('(^|[^0-9A-Za-z])' + String(d.ref).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^0-9A-Za-z]|$)').test(texteDeHtml(h).slice(0, 400000))) {
        trouve = { url: p.url, titre: p.titre, prix: p.prix, image: p.image, variante: '' }; return;
      }
    }
  };
  await ouvrier();
  _garderRefs();
  if (trouve) return rendre(trouve);
  if (e.bloque) { _garderRefs(); return { ok: false, motif: 'verification', url: e.bloqueUrl || '', lues: e.vus.size, total: cat.produits.length }; }
  return { ok: true, trouve: false, suite: k < file.length && !assez(), reste: file.length - k, lues: e.vus.size, total: cat.produits.length };
}

/* ══ LES CARACTÉRISTIQUES D'UNE FICHE ALIBABA → DESCRIPTION ET COMPOSITION (2026-12-20) ════════════════════════════════
   Sa demande : « les descriptions des produits sont trop limitées ; récupère ce que tu peux dans la fiche et compose une
   belle description, pour chaque fiche — chaque fiche indique la composition, il faut la respecter ». La fiche Alibaba
   porte ses caractéristiques dans un JSON (productBasicProperties… : attrName / attrValue — « Jewelry Main Material :
   Stainless Steel », « Plating : 18K Gold Plated »). On en fait : des lignes (le texte de départ de la rédaction, qui
   garde chaque fait et chaque nombre), et la COMPOSITION en français, telle que déclarée (matière, placage, pierre). */
const ATTRS_ECARTES = /brand|place of origin|model( number)?|supply type|customi[sz]|moq|minimum|sample|logo|oem|odm|packag|packing|delivery|lead time|certific|port|payment|shipping|warranty|after.?sale|feature$/i;
const ATTRS_COMPO = /^(jewelry )?(main )?material( type)?$|^metals?( type| purity)?$|^plating$|^(main )?stones?( type)?$|^inlay material$|^surface (finish|treatment)$/i;
const MATIERES = [
  [/\b(\d{2})\s?k\s+(?:real\s+)?gold\s+plated\b/gi, 'plaqué or $1 carats'], [/\bpvd\s+gold\s+plated\b/gi, 'plaqué or PVD'],
  [/\brose\s+gold\s+plated\b/gi, 'plaqué or rose'], [/\bgold\s+plated\b/gi, 'plaqué or'], [/\bsilver\s+plated\b/gi, 'plaqué argent'],
  [/\brhodium\s+plated\b/gi, 'plaqué rhodium'], [/\bgold\s+filled\b/gi, 'gold-filled (or laminé)'], [/\b(\d{2})\s?k\s+gold\b/gi, 'or $1 carats'],
  [/\b(\d{3})l?\s+stainless\s+steel\b/gi, 'acier inoxydable $1L'], [/\bstainless\s+steel\b/gi, 'acier inoxydable'], [/\btitanium\s+steel\b/gi, 'acier titane'],
  [/\bsurgical\s+steel\b/gi, 'acier chirurgical'], [/\btitanium\b/gi, 'titane'], [/\b(925\s+)?sterling\s+silver\b/gi, 'argent sterling 925'],
  [/\b925\s+silver\b/gi, 'argent 925'], [/\bsilver\b/gi, 'argent'], [/\bbrass\b/gi, 'laiton'], [/\bcopper\b/gi, 'cuivre'],
  [/\bzinc\s+alloy\b/gi, 'alliage de zinc'], [/\balloy\b/gi, 'alliage'], [/\bfreshwater\s+pearls?\b/gi, 'perle d’eau douce'], [/\bpearls?\b/gi, 'perle'],
  [/\bcubic\s+zirconia\b|\bzircons?\b|\bcz\b/gi, 'zircon'], [/\brhinestones?\b/gi, 'strass'], [/\bcrystals?\b/gi, 'cristal'], [/\bacrylic\b/gi, 'acrylique'],
  [/\bresin\b/gi, 'résine'], [/\benamel\b/gi, 'émail'], [/\bleather\b/gi, 'cuir'], [/\bshells?\b/gi, 'nacre'], [/\bglass\b/gi, 'verre'],
  [/\bnatural\s+stones?\b/gi, 'pierre naturelle'], [/\bturquoise\b/gi, 'turquoise'], [/\bopal\b/gi, 'opale'], [/\bjade\b/gi, 'jade'],
  [/\bgold\b/gi, 'or'], [/\bsteel\b/gi, 'acier'], [/\bcotton\b/gi, 'coton'], [/\bpolyester\b/gi, 'polyester'], [/\bsilk\b/gi, 'soie'],
];
function matiereFr(v) {
  let t = String(v || '').trim(), sur = true;
  if (!t || /^(no|none|no stone|without|n\/a|other)$/i.test(t)) return null;
  const parts = t.split(/\s*[,;/&+]\s*|\s+and\s+/i).filter(Boolean).map((p) => {
    let q = p, touche = false;
    MATIERES.forEach(([rx, fr]) => { const avant = q; q = q.replace(rx, fr); if (q !== avant) touche = true; });
    if (!touche || /[a-z]{3,}/i.test(q.replace(/plaqué|carats|acier|inoxydable|titane|argent|sterling|laiton|cuivre|alliage|zinc|perle|eau|douce|zircon|strass|cristal|acrylique|résine|émail|cuir|nacre|verre|pierre|naturelle|turquoise|opale|jade|rose|rhodium|chirurgical|laminé|coton|polyester|soie|gold-filled|or|de|PVD|d’/gi, ''))) sur = false;
    return q.trim();
  });
  return { texte: parts.join(', '), sur };
}
function caracteristiquesAlibaba(html) {
  const t = String(html || ''), vus = {}, lignes = [], compo = [];
  let sur = true;
  ['productBasicProperties', 'productKeyIndustryProperties', 'productOtherProperties', 'productSortedProperties'].forEach((k) => {
    const l = tableauJsonApres(t, k);
    (Array.isArray(l) ? l : []).forEach((a) => {
      if (!a || typeof a !== 'object') return;
      const n = texteDeHtml(String(a.attrName || '')).trim().slice(0, 60), v = texteDeHtml(String(a.attrValue || '')).trim().slice(0, 200);
      if (!n || !v || vus[n.toLowerCase()] || ATTRS_ECARTES.test(n)) return;
      vus[n.toLowerCase()] = 1;
      lignes.push(n + ': ' + v);
      if (ATTRS_COMPO.test(n)) { const m = matiereFr(v); if (m && m.texte) { if (compo.indexOf(m.texte) < 0) compo.push(m.texte); if (!m.sur) sur = false; } }
    });
  });
  const c = compo.join(', ');
  return { lignes: lignes.slice(0, 20), composition: (c.charAt(0).toUpperCase() + c.slice(1)).slice(0, 200), compositionSure: !!compo.length && sur };
}

module.exports = { ordreFiches,
  chercher, extraire, telechargerImages, detecter, rendre, promotions, liensPanier, remplirPanierRobot, logo,
  // (2026-12-13) la recherche par photo et la lecture des fichiers de produits
  comparerPhotos, lireFichier,
  // (2026-12-20) le catalogue d'un fournisseur, et la recherche par image d'Alibaba dans un volet
  catalogue, comparerCatalogue, rechercheImage, rechercheImageChoix, photosDeLaPage, photosPropres, photoQuiRepond, chercherRef, verifierAlibaba,
  // Les pièces pures, pour le banc.
  _purs: { texteDeHtml, decoder, attributs, urlSure, memeSite, domaineDe, similarite, imageGrande, imagesUniques, jsonLd,
    analyserProduitHtml, shopifyVersFiche, wooVersFiche, liensProduits, adresseRecherche, prixNombre, composition, origineDe, paliersDe, seuilsLivraison, codesPromo, phrasesOffres, liensPanier, valeurCorrespond, scoreBoutonAjout, selecteurSage, _scriptRobot, iconesDe,
    typeOctets, decoderParPage, produitsAlibaba, tableauJsonApres, decoderPourcents, variantesAlibaba, caracteristiquesAlibaba, matiereFr, photoSure, dezipper, lireXlsx, lireCsv, lignesDeGrille, lignesDePdf, lignesTexte, entete, nombre, deviseDe, empreinteBitmap, dHash, ressemblance },
};
