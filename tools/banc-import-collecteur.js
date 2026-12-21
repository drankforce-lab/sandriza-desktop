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
/* (2026-12-13) La recherche par photo et la lecture des fichiers de produits (Excel, CSV, PDF). Le classeur est bâti
   ici, octet par octet (un zip « deflate » : un en-tête, une photo ancrée en ligne 4 SANS préfixe xdr:, comme l'écrit
   openpyxl — la 1re version cherchait « <xdr:twoCellAnchor » et ne trouvait aucune photo). */
/* (2026-12-13, essai réel chez Everful) une carte à « lien étiré » : la photo est AVANT le lien, et les vignettes des
   variantes de la carte précédente (alt de l'autre produit) ne doivent pas être prises. */
const etire = C.liensProduits('<div><img src="https://cdn.x.com/480/a.webp" alt="Robe satin noire longue"><a href="/products/robe-satin">Robe satin noire longue</a>'
  + '<img src="https://cdn.x.com/120/a-rouge.webp" alt="Robe satin noire longue - Rouge"><img src="/_next/like.svg" alt="like"></div>'
  + '<div><img src="https://cdn.x.com/480/b.webp" alt="Jupe plissée verte"><a href="/products/jupe-plissee">Jupe plissée verte</a></div>'
  + '<div><img src="https://cdn.x.com/480/c.webp" alt="Bannière soldes"><a href="/products/foulard">Foulard laine</a></div>', 'https://x.com/search?q=robe');
ver('lien étiré : la photo AVANT le lien, la bonne pour chaque carte, aucune photo prise au hasard',
  etire.length === 3 && /480\/a\.webp/.test(etire[0].image) && /480\/b\.webp/.test(etire[1].image) && etire[2].image === '');
const zipDe = (fichiers) => {
  const zlib = require('zlib'); const locs = [], cent = []; let off = 0;
  Object.keys(fichiers).forEach((nom) => {
    const brut = Buffer.from(fichiers[nom]), d = zlib.deflateRawSync(brut), n = Buffer.from(nom);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8); l.writeUInt32LE(d.length, 18); l.writeUInt32LE(brut.length, 22); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(brut.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
    locs.push(l, n, d); cent.push(c, n); off += 30 + n.length + d.length;
  });
  const cd = Buffer.concat(cent), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(cent.length / 2, 8); e.writeUInt16LE(cent.length / 2, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...locs, cd, e]);
};
const cellule = (ref, v) => '<c r="' + ref + '" t="inlineStr"><is><t>' + v + '</t></is></c>';
const xlsx = zipDe({
  '[Content_Types].xml': '<Types/>',
  'xl/workbook.xml': '<workbook><sheets><sheet name="Liste" sheetId="1" r:id="rId1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
  'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1">' + cellule('A1', 'Catalogue printemps') + '</row>'
    + '<row r="3">' + cellule('A3', 'Photo') + cellule('B3', 'Item No.') + cellule('C3', 'Product Name') + cellule('D3', 'Unit Price (USD)') + cellule('E3', 'MOQ') + '</row>'
    + '<row r="4">' + cellule('B4', 'KH33E5893') + cellule('C4', 'Pendant necklace &amp; chain') + '<c r="D4"><v>6.92</v></c><c r="E4"><v>10</v></c></row>'
    + '<row r="5">' + cellule('B5', 'AB-1002') + cellule('C5', 'Wool scarf') + cellule('D5', '$4.50') + '</row>'
    + '<row r="6">' + cellule('C6', 'Total') + '<c r="D6"><v>11.42</v></c></row></sheetData><drawing r:id="rId1"/></worksheet>',
  'xl/worksheets/_rels/sheet1.xml.rels': '<Relationships><Relationship Id="rId1" Target="/xl/drawings/drawing1.xml"/></Relationships>',
  'xl/drawings/drawing1.xml': '<wsDr><oneCellAnchor><from><col>0</col><row>3</row></from><pic><blipFill><a:blip r:embed="rId1"/></blipFill></pic></oneCellAnchor></wsDr>',
  'xl/drawings/_rels/drawing1.xml.rels': '<Relationships><Relationship Id="rId1" Target="../media/image1.png"/></Relationships>',
  'xl/media/image1.png': 'PNG',
});
const gx = C.lireXlsx(xlsx), lx = gx.ok ? C.lignesDeGrille(gx.grille, gx.images) : [];
ver('Excel : en-tête trouvé sous un titre, 2 produits (la ligne Total écartée)', lx.length === 2 && lx[0].nom === 'Pendant necklace & chain' && lx[1].ref === 'AB-1002');
ver('Excel : prix, devise de l’en-tête, quantité', lx[0] && lx[0].prix === 6.92 && lx[0].devise === 'USD' && lx[0].qte === 10 && lx[1].prix === 4.5);
ver('Excel : la photo ancrée va à SA ligne (sans préfixe xdr:)', lx[0] && lx[0]._img && lx[0]._img.chemin === 'xl/media/image1.png' && !lx[1]._img);
/* (2026-12-20, « Cmd 01-Vrai.xlsx ») Un BUDGET en première feuille, les produits sur la troisième : le résumé montrait
   « 250 », « 1.45 », « 295.07499… » comme produits. La feuille la plus riche gagne, la colonne Catégorie est lue. */
const xlsx3 = zipDe({
  '[Content_Types].xml': '<Types/>',
  'xl/workbook.xml': '<workbook><sheets><sheet name="Budget" sheetId="1" r:id="rId1"/><sheet name="Cache" sheetId="3" state="hidden" r:id="rId3"/><sheet name="Catalogue" sheetId="2" r:id="rId2"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Target="worksheets/sheet3.xml"/></Relationships>',
  'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1">' + cellule('A1', 'Budget de lancement') + '</row>'
    + '<row r="2">' + cellule('A2', 'Budget CAD') + '<c r="B2"><v>250</v></c></row><row r="3">' + cellule('A3', 'Achat marchandises CAD') + '<c r="B3"><v>295.07499999999959</v></c></row></sheetData></worksheet>',
  'xl/worksheets/sheet3.xml': '<worksheet><sheetData><row r="1">' + cellule('A1', 'Nom') + cellule('B1', 'Prix') + '</row></sheetData></worksheet>',
  'xl/worksheets/sheet2.xml': '<worksheet><sheetData><row r="1">' + cellule('A1', 'Photo originale') + cellule('B1', 'Référence') + cellule('C1', 'Catégorie') + cellule('D1', 'Description') + cellule('E1', 'Prix affiché (devise à confirmer)') + cellule('F1', 'Qté') + '</row>'
    + '<row r="2">' + cellule('B2', '4603221') + cellule('C2', 'Bague') + cellule('D2', 'Bague ouverte sculpturale') + '<c r="E2"><v>1.2</v></c><c r="F2"><v>2</v></c></row>'
    + '<row r="3">' + cellule('B3', '1610018') + cellule('C3', 'Boucles') + cellule('D3', 'Ovale noir') + '<c r="E3"><v>0.8</v></c><c r="F3"><v>1</v></c></row></sheetData></worksheet>',
});
const lf3 = require(path.join(__dirname, '..', 'src', 'import-fournisseur.js')).lireFichier({ nom: 'cmd.xlsx', data: 'data:application/octet-stream;base64,' + xlsx3.toString('base64') });
ver('Excel à plusieurs feuilles : la feuille des produits est choisie (pas le budget de la première)',
  lf3.ok && lf3.feuille === 'Catalogue' && lf3.lignes.length === 2 && lf3.lignes[0].nom === 'Bague ouverte sculpturale' && lf3.lignes[0].ref === '4603221'
  && lf3.lignes[0].prix === 1.2 && lf3.lignes[0].qte === 2 && lf3.lignes[1].categorie === 'Boucles');
const gb = C.lireXlsx(xlsx3, 0), lb = C.lignesDeGrille(gb.grille, gb.images);
ver('un chiffre seul (250, 295.07499…) n’est jamais un nom de produit', lb.every((x) => /[A-Za-z]/.test(x.nom) || !x.nom));
/* (2026-12-20) La vitrine Alibaba : « productList » dans un JSON ENCODÉ (%22…), titres à crochets, liens en //, plusieurs photos. */
const pl = [{ subject: 'Open Ring [18K] "Gold" {PVD}', url: '//www.alibaba.com/product-detail/Open-Ring_1601.html?spm=x', priceFrom: '1.2',
  imageUrls: { x350: '//sc04.alicdn.com/kf/A/ring.jpg_350x350.jpg' }, imageUrlList: [{ x350: '//sc04.alicdn.com/kf/A/ring.jpg_350x350.jpg' }, { x350: '//sc04.alicdn.com/kf/B/ring2.jpg_350x350.jpg' }] },
  { subject: 'Sans photo', url: '//www.alibaba.com/product-detail/X_1.html' }];
const pa = C.produitsAlibaba('<script>window.x="' + encodeURIComponent(JSON.stringify({ autre: [1], productList: pl, fin: true })) + '";</script>');
ver('vitrine Alibaba : productList encodé lu, lien absolu sans paramètres, 2 photos distinctes, produit sans photo écarté',
  Array.isArray(pa) && pa.length === 1 && pa[0].url === 'https://www.alibaba.com/product-detail/Open-Ring_1601.html' && pa[0].titre.indexOf('[18K]') >= 0
  && pa[0].images.length === 2 && pa[0].image === 'https://sc04.alicdn.com/kf/A/ring.jpg_350x350.jpg' && pa[0].prix === 1.2);
ver('une page sans productList ne donne pas de catalogue', C.produitsAlibaba('<html>rien</html>') === null);
/* (2026-12-20) Les VARIANTES d une fiche Alibaba (« 4603221 » = la couleur n° 1 d une fiche de douze) : nom + photo en grand. */
const va = C.variantesAlibaba('<script>x={"skuAttrs":[{"name":"Couleur","type":"IMAGE","values":[{"color":"","name":"4603221","originImage":"https://sc04.alicdn.com/kf/A1.jpg","largeImage":"https://sc04.alicdn.com/kf/A1.jpg_250x250.jpg"},'
  + '{"name":"4603222","largeImage":"//sc04.alicdn.com/kf/A2.jpg_250x250.jpg"},{"name":"4603221","originImage":"https://sc04.alicdn.com/kf/A1.jpg"},{"name":"Sans photo"}]}]}</script>');
ver('variantes Alibaba : nom et photo de chaque variante, en grand, sans doublon ni variante sans photo',
  va.length === 2 && va[0].nom === '4603221' && va[0].image === 'https://sc04.alicdn.com/kf/A1.jpg' && va[1].image === 'https://sc04.alicdn.com/kf/A2.jpg_250x250.jpg');
/* (2026-12-20) Les caractéristiques d une fiche Alibaba : les lignes pour la rédaction (sans marque ni origine) et la
   composition DÉCLARÉE, en français, telle quelle — « à vérifier » si une matière n est pas reconnue. */
const ca = C.caracteristiquesAlibaba('x={"productBasicProperties":[{"attrName":"Brand Name","attrValue":"Dazgirl"},{"attrName":"Jewelry Main Material","attrValue":"Stainless Steel"},'
  + '{"attrName":"Plating","attrValue":"18K Gold Plated"},{"attrName":"Main Stone","attrValue":"no stone"},{"attrName":"Place of Origin","attrValue":"Guangdong, China"},{"attrName":"Style","attrValue":"Punk"}]}');
ver('caractéristiques Alibaba : composition « Acier inoxydable, plaqué or 18 carats » (sûre), sans marque ni origine dans les lignes',
  ca.composition === 'Acier inoxydable, plaqué or 18 carats' && ca.compositionSure === true && ca.lignes.length === 4
  && !ca.lignes.some((l) => /Dazgirl|Guangdong/.test(l)) && ca.lignes.indexOf('Style: Punk') >= 0);
ver('une matière inconnue reste telle quelle et la composition est « à vérifier »',
  C.matiereFr('Polymer clay').sur === false && C.matiereFr('925 Sterling Silver').texte === 'argent sterling 925' && C.matiereFr('no stone') === null);
const lc = C.lignesDeGrille(C.lireCsv('Nom;Prix;Qté\r\nRobe Lina;29,99 $;5\r\n"Jupe ""satin""; longue";12.5;\r\n').grille, {});
ver('CSV : point-virgule, guillemets doublés, virgule décimale', lc.length === 2 && lc[0].prix === 29.99 && lc[0].qte === 5 && lc[1].nom === 'Jupe "satin"; longue');
const Tx = (t, x, y) => ({ t, x, y, h: 10, l: t.length * 5 });
const lp2 = C.lignesDePdf([{ l: 600, h: 800, textes: [Tx('Pendant necklace', 50, 260), Tx('Item #KH33E5893', 50, 275), Tx('USD 6.92', 50, 290), Tx('Wool scarf', 330, 260), Tx('$4.50 / MOQ 30 pcs', 330, 290)],
  images: [{ x: 50, y: 60, l: 180, h: 180 }, { x: 330, y: 60, l: 180, h: 180 }] },
  { l: 600, h: 800, textes: [Tx('Ref', 40, 50), Tx('Price', 400, 50), Tx('A-100', 40, 70), Tx('Robe satin noire', 120, 70), Tx('29,99 $', 400, 70)], images: [] }]);
ver('PDF catalogue : chaque texte à SA photo (nom, référence, prix, quantité)', lp2.length === 3 && lp2[0].ref === 'KH33E5893' && lp2[0].prix === 6.92 && lp2[1].nom === 'Wool scarf' && lp2[1].qte === 30);
ver('PDF tableau : une rangée entière (colonnes éloignées) = un produit', lp2[2] && lp2[2].nom === 'Robe satin noire' && lp2[2].ref === 'A-100' && lp2[2].prix === 29.99);
const bmp = (f) => { const px = Buffer.alloc(32 * 32 * 4); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const c = f(x, y), i = (y * 32 + x) * 4; px[i] = c[2]; px[i + 1] = c[1]; px[i + 2] = c[0]; px[i + 3] = 255; } return px; };
const emp = (px) => ({ hist: C.empreinteBitmap(px, 32, 32).hist, hash: C.dHash(px, 32, 32) });
const robeR = emp(bmp((x, y) => (x > 8 && x < 24 && y > 6 && y < 28 ? [200, 30, 40] : [255, 255, 255])));
const robeR2 = emp(bmp((x, y) => (x > 4 && x < 28 && y > 2 && y < 30 ? [185, 40, 50] : [248, 248, 248])));
const robeB = emp(bmp((x, y) => (x > 8 && x < 24 && y > 6 && y < 28 ? [30, 60, 200] : [255, 255, 255])));
ver('photos : le même produit rouge (fond écarté) ressemble plus qu’un produit bleu', C.ressemblance(robeR, robeR2) >= 0.8 && C.ressemblance(robeR, robeB) <= 0.5);
echecs2.forEach((n) => console.log('  ✗ ' + n));
if (echecs2.length) rouges.push('promotions/panier');

const ok = rouges.length === 0 && vues === 2;
console.log((ok ? '✓ ' : '✗ ') + (5 - rouges.length) + ' actes verts sur 5, ' + vues + ' pannes vues sur 2');
process.exit(ok ? 0 : 1);
