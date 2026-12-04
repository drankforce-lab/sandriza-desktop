'use strict';
/*
 * LE COLLECTEUR DE L'IMPORT FOURNISSEUR — SES ANALYSEURS PURS (8.33.2, 2026-11-17)
 * =============================================================================
 * Le premier vrai fournisseur essayé (Everful, un site fait sur mesure) a montré trois fautes que rien ne gardait :
 *   1. le prix pris dans le JSON-LD était le lowPrice d'une AggregateOffer — LE PRIX À 30 PIÈCES (6,51 $ US), pas
 *      le prix à l'unité (6,92 $ US) ; la grille des paliers, elle, n'était pas lue du tout ;
 *   2. une page de recherche dessinée en JavaScript ne portait que le décor : un lien « /support/articles/10 »
 *      passait pour un produit et sortait comme seul résultat, à 0 % ;
 *   3. le prix écrit dans une vignette était RETIRÉ du titre, puis perdu.
 * Ce banc rejoue ces trois cas sur des extraits de la page réelle, et provoque deux pannes pour vérifier qu'il
 * les voit. Aucun réseau, aucune fenêtre : seulement `_purs`.
 */
const path = require('path');
const C = require(path.join(__dirname, '..', 'src', 'import-fournisseur.js'))._purs;

// Extrait de la page produit Everful (2026-11-17), réduit à ce qui compte.
const PAGE_EVERFUL = '<html><head><meta property="og:title" content="Wholesale British Style Wool Scarf - Everful"/>'
  + '<meta property="product:price:currency" content="USD"/><meta property="product:price:amount" content="6.51"/>'
  + '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"ProductGroup","name":"British Style 100% Wool Checkered Scarf",'
  + '"image":["https://cdn.everfulwholesale.com/image/1.jpg","https://cdn.everfulwholesale.com/image/2.jpg"],"description":"Wool scarf.",'
  + '"offers":{"@type":"AggregateOffer","priceCurrency":"USD","lowPrice":"6.51","highPrice":"6.92","offerCount":"23"}}]}</script></head><body>'
  + '<div><div><div>1 - 9 Pieces</div><div>$6.92</div></div><div><div>10 - 19 Pieces</div><div>$6.79</div><div>$6.92</div></div>'
  + '<div><div>20 - 29 Pieces</div><div>$6.65</div><div>$6.92</div></div><div><div>≥ 30 Pieces</div><div>$6.51</div><div>$6.92</div></div></div>'
  + '</body></html>';

const actes = [];
const acte = (nom, f) => { let v; try { v = f(); } catch (e) { v = 'exception : ' + e.message; } actes.push({ nom, ok: v === true, detail: v }); };

function jouer(P) {
  actes.length = 0;
  acte('le prix à l’unité et les paliers (Everful)', () => {
    const f = P.analyserProduitHtml(PAGE_EVERFUL, 'https://www.everfulwholesale.com/products/x');
    if (f.prix !== 6.92) return 'prix ' + f.prix + ' (attendu 6,92 : le lowPrice 6,51 est le prix à 30 pièces)';
    if (f.devise !== 'USD') return 'devise ' + f.devise;
    const p = (f.paliers || []).map((x) => x.min + ':' + x.prix).join(' ');
    return p === '1:6.92 10:6.79 20:6.65 30:6.51' || 'paliers : ' + p;
  });
  acte('une grille qui MONTE n’est pas une grille de quantités', () => {
    const g = P.paliersDe('<p>1-9 pcs $5.00</p><p>10-19 pcs $6.00</p>', null);
    return g.length === 0 || 'retenue : ' + JSON.stringify(g);
  });
  acte('les paliers du JSON-LD (eligibleQuantity)', () => {
    const prod = { offers: [{ priceSpecification: [{ price: '12.00', eligibleQuantity: { minValue: 1 } }, { price: '10.50', eligibleQuantity: { minValue: 12 } }] }] };
    const g = P.paliersDe('', prod);
    return (g.length === 2 && g[0].max === 11 && g[1].prix === 10.5) || JSON.stringify(g);
  });
  acte('le prix d’une vignette est GARDÉ (et retiré du titre)', () => {
    const l = P.liensProduits('<a href="/products/robe-mila"><img src="/a.jpg">Robe Mila $42.50 $55.00</a>', 'https://x.com/');
    return (l.length === 1 && l[0].titre === 'Robe Mila' && l[0].prix === 42.5) || JSON.stringify(l);
  });
  acte('une page d’aide n’est pas un produit', () => {
    const l = P.liensProduits('<a href="/support/articles/10">Shipping Information</a><a href="/products/foulard">Foulard</a>', 'https://x.com/');
    return (l.length === 1 && /foulard/.test(l[0].url)) || l.map((x) => x.url).join(', ');
  });
  return actes.filter((a) => !a.ok);
}

const rouges = jouer(C);
actes.forEach((a) => console.log((a.ok ? '  ✓ ' : '  ✗ ') + a.nom + (a.ok ? '' : ' — ' + a.detail)));

// § PANNES : le banc doit les voir.
let vues = 0;
// ① le lowPrice repris comme prix (aucun palier lu)
const sansPaliers = Object.assign({}, C, { analyserProduitHtml: (h, u) => C.analyserProduitHtml(String(h).replace(/≥ 30 Pieces|\d+ - \d+ Pieces/g, ''), u) });
if (jouer(sansPaliers).some((a) => /Everful/.test(a.nom))) vues++; else console.log('  ✗ PANNE NON VUE : le prix à 30 pièces pris pour le prix à l’unité');
// ② le prix de vignette perdu
const sansPrix = Object.assign({}, C, { liensProduits: (h, b) => C.liensProduits(h, b).map((x) => Object.assign({}, x, { prix: null })) });
if (jouer(sansPrix).some((a) => /vignette/.test(a.nom))) vues++; else console.log('  ✗ PANNE NON VUE : le prix de la vignette perdu');

/* (2026-12-03) Les promotions, les variantes et le panier chez le fournisseur — d'après le VRAI site d'Ason Jewelry. */
const echecs2 = [];
const ver = (nom, v) => { if (!v) echecs2.push(nom); };
const sl = C.seuilsLivraison('Free Shipping On First Orders Over $200 | Livraison gratuite dès 75 $', '');
ver('seuil de livraison gratuite lu (200)', sl.some((x) => x.seuil === 200));
ver('seuil en français lu (75)', sl.some((x) => x.seuil === 75));
const cp = C.codesPromo('FREE SHIPPING ON ORDERS OVER $50 | Use code WELCOME10 for 10% off your first order.');
ver('code lu avec son %', cp.length === 1 && cp[0].code === 'WELCOME10' && cp[0].pct === 10);
ver('le minimum d’une autre phrase n’est pas collé au code', cp.length === 1 && cp[0].minimum === null);
ver('« Get 10% off » sans code : aucun code inventé', C.codesPromo('Join now, Get 10% off your first order!').length === 0);
const sh = C.shopifyVersFiche({ id: 1, title: 'X', options: [{ name: 'Color' }, { name: 'Length' }],
  variants: [{ id: 43660967182475, option1: 'Steel', option2: '40cm', price: 268, available: true }, { id: 43660967215243, option1: 'Gold', option2: '40cm', price: 292, compare_at_price: 400, available: false }] }, 'https://a.com/products/x');
ver('variantes Shopify : id, couleur, prix, dispo', sh.variantes.length === 2 && sh.variantes[0].id === '43660967182475' && sh.variantes[0].couleur === 'Steel' && sh.variantes[1].prix === 2.92 && sh.variantes[1].dispo === false);
ver('prix barré = solde', sh.prixAvant === 4);
ver('longueur de chaîne = taille', sh.variantes[0].taille === '40cm');
const sh2 = C.shopifyVersFiche({ id: 2, title: 'Bague', options: [{ name: 'Color' }, { name: 'Color-1' }, { name: 'Size' }],
  variants: [{ id: 1, option1: 'Gold', option2: 'Ruby', option3: '6', price: 100 }, { id: 2, option1: 'Silver', option2: 'Ruby', option3: '7', price: 100 }] }, 'https://a.com/products/b');
ver('deux options de couleur (métal, pierre) : une combinaison', sh2.variantes[0].couleur === 'Gold / Ruby' && sh2.variantes[1].taille === '7' && sh2.couleurs.join('|') === 'Gold / Ruby|Silver / Ruby');
const lp = C.liensPanier({ site: 'https://www.asonjewelry.com', plateforme: 'shopify', lignes: [{ id: '43660967182475', qte: 2 }, { id: '1', qte: 0 }], code: 'WELCOME10' });
ver('lien de panier Shopify', lp.ok && lp.liens[0] === 'https://www.asonjewelry.com/cart/43660967182475:2?discount=WELCOME10');
ver('panier vide refusé', C.liensPanier({ site: 'https://a.com', plateforme: 'shopify', lignes: [{ id: '1', qte: 0 }] }).motif === 'panier_vide');
ver('site inconnu : aucun lien inventé', C.liensPanier({ site: 'https://a.com', plateforme: 'page', lignes: [{ id: '1', qte: 1 }] }).motif === 'panier_impossible');
/* (2026-12-03) Le robot de panier : ce qu'il reconnaît comme option et comme bouton d'ajout, et ce qu'il retient. */
ver('option : « M - épuisé » est M', C.valeurCorrespond('M - épuisé', 'M') >= 2);
ver('option : « 40 cm » est 40cm', C.valeurCorrespond('40 cm', '40cm') >= 2);
ver('option : « Noir » n’est pas « Noir mat »… ni XL n’est L', C.valeurCorrespond('XL', 'L') === 0 && C.valeurCorrespond('Noir mat', 'Noir') === 0);
ver('bouton : « Ajouter au panier » reconnu', C.scoreBoutonAjout({ texte: 'Ajouter au panier' }) >= 10);
ver('bouton : Shopify name="add" reconnu', C.scoreBoutonAjout({ texte: 'Add', nom: 'add' }) >= 4);
ver('bouton : la liste de souhaits écartée', C.scoreBoutonAjout({ texte: 'Ajouter à ma liste de souhaits', classe: 'add-to-cart-wishlist' }) === 0);
ver('bouton : « Acheter maintenant » écarté (il saute le panier)', C.scoreBoutonAjout({ texte: 'Buy it now', classe: 'shopify-payment-button' }) < 4);
ver('sélecteur sage retenu', C.selecteurSage('button.btn-cart.product-add') && C.selecteurSage('button[name="add"]'));
ver('sélecteur hostile refusé', !C.selecteurSage('button,img[src=x onerror=alert(1)]') && !C.selecteurSage('a[href^="javascript"]'));
ver('script injecté bien formé', (() => { try { new Function(C._scriptRobot({ mode: 'agir', valeurs: ['M'], qte: 2 })); return true; } catch (e) { return false; } })());
const sansVar = C.analyserProduitHtml('<html><head><title>Robe</title></head><body><h1>Robe Lina</h1><select name="size"><option>Choisir</option><option>S</option><option>M</option></select>'
  + '<select name="color"><option>Noir</option><option>Rouge</option></select></body></html>', 'https://x.com/p/robe');
ver('site sans variantes : variantes bâties des listes (2 × 2)', sansVar.variantes.length === 4 && sansVar.variantes[3].taille === 'M' && sansVar.variantes[3].couleur === 'Rouge');
echecs2.forEach((n) => console.log('  ✗ ' + n));
if (echecs2.length) rouges.push('promotions/panier');

const ok = rouges.length === 0 && vues === 2;
console.log((ok ? '✓ ' : '✗ ') + (5 - rouges.length) + ' actes verts sur 5, ' + vues + ' pannes vues sur 2');
process.exit(ok ? 0 : 1);
