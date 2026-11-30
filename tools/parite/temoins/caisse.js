'use strict';
/* Les témoins de la caisse (lot 1) : chaque faute DOIT faire rougir le banc caisse. C'est de l'argent : chaque règle de
   calcul a le sien. */
const D = 'src/moteur/domaines/caisse.js', A = 'src/moteur/argent.js';
module.exports = [
  // le calcul
  { ops: 'caisse:totaux', nom: 'virgule décimale ignorée', fichier: D, de: ".replace(',', '.')); return Math.max(0, isFinite(n) ? n : 0); };", a: "); return Math.max(0, isFinite(n) ? n : 0); };" },
  { ops: 'caisse:totaux', nom: 'pourcentage non borné à 100', fichier: D, de: 'return isFinite(n) ? Math.min(100, Math.max(0, n)) : 0; };', a: 'return isFinite(n) ? Math.max(0, n) : 0; };' },
  { ops: 'caisse:totaux', nom: 'rabais de vente non plafonné au sous-total', fichier: D, de: "const _rab = Math.min(sousNet, type === 'pct' ? posArr(sousNet * valeur / 100) : valeur);", a: "const _rab = type === 'pct' ? posArr(sousNet * valeur / 100) : valeur;" },
  { ops: 'caisse:totaux', nom: 'rabais d’article non arrondi au cent', fichier: D, de: 'const net = pct > 0 ? Math.round(brut * (100 - pct)) / 100 : brut;', a: 'const net = pct > 0 ? brut * (100 - pct) / 100 : brut;' },
  { ops: 'caisse:totaux', nom: 'jeton de prix non contrôlé', fichier: D, de: 'const jetonPrix = (j) => /^[a-f0-9]{48}$/.test(String(j || \'\'));', a: 'const jetonPrix = (j) => !!j;' },
  { ops: 'caisse:totaux', nom: 'dispense accordée à tout rôle', fichier: D, de: '(a.superadmin === true && superadmin(ctx))', a: '(a.superadmin === true)' },
  { ops: 'caisse:totaux', nom: 'prix modifié cumulé au pourcentage', fichier: D, de: "Object.assign({}, l, { prixOriginal: brut, rabaisPct: 0, price: prixF,", a: "Object.assign({}, l, { prixOriginal: brut, rabaisPct: posPct(l.rabaisPct), price: prixF," },
  { ops: 'caisse:totaux', nom: 'province par défaut ON', fichier: D, de: "const _prov = String(prov || 'QC');", a: "const _prov = String(prov || 'ON');" },
  { ops: 'caisse:totaux', nom: 'rabais d’articles non séparé', fichier: D, de: 'rabaisArticles: r.rabaisLignes || 0,', a: 'rabaisArticles: 0,' },
  { ops: 'caisse:totaux', nom: 'livraison non taxée', fichier: A, de: 'const taxable = parseFloat((goodsTaxable + shipT).toFixed(2));', a: 'const taxable = goodsTaxable;' },
  { ops: 'caisse:totaux', nom: 'rabais plus grand que le sous-total', fichier: A, de: 'const totalDiscount = parseFloat(Math.min(couponDiscount + autoDiscount, subtotal).toFixed(2));', a: 'const totalDiscount = parseFloat((couponDiscount + autoDiscount).toFixed(2));' },
  { ops: 'caisse:totaux', nom: 'taxes du Québec partout', fichier: D, de: "{ province: _prov, country: 'CA' }", a: "{ province: 'QC', country: 'CA' }" },
  // les promotions
  { ops: 'caisse:article', nom: 'promotion terminée encore appliquée', fichier: A, de: '  if (item.endDate && finMs(item) < maintenant) return false;\n', a: '' },
  { ops: 'caisse:article', nom: 'promotion à venir déjà appliquée', fichier: A, de: '  if (item.startDate && debutMs(item) > maintenant) return false;\n', a: '' },
  { ops: 'caisse:article', nom: 'fin de promotion à minuit (pas à 23 h 59)', fichier: A, de: '+item.endDate.slice(8, 10), 23, 59, 59, 999).getTime()', a: '+item.endDate.slice(8, 10)).getTime()' },
  { ops: 'caisse:article', nom: 'rabais fixe pris pour un %', fichier: A, de: "const amt = d.discountType === 'percent' ? parseFloat((base * d.discountValue / 100).toFixed(2)) : Math.min(parseFloat(d.discountValue), base);", a: 'const amt = parseFloat((base * d.discountValue / 100).toFixed(2));' },
  { ops: 'caisse:article', nom: 'prix soldé ignoré', fichier: A, de: 'const base = product.salePrice || product.price;', a: 'const base = product.price;' },
  { ops: 'caisse:article', nom: 'promotion la moins prioritaire', fichier: A, de: '}).sort((a, b) => (b.priority || 0) - (a.priority || 0));', a: '}).sort((a, b) => (a.priority || 0) - (b.priority || 0));' },
  { ops: 'caisse:article', nom: 'code de variante absent', fichier: D, de: "try { sku = SD.aides(ctx.magasin).variantSku(p, String(taille || ''), String(couleur || '')) || ''; } catch (e) { sku = ''; }", a: '' },
  // la recherche, la cliente
  { ops: 'caisse:chercher', nom: 'articles retirés proposés', fichier: D, de: '.filter((p) => p && p.active !== false); } catch (e) { prods = []; }\n    const vc', a: '.filter((p) => p); } catch (e) { prods = []; }\n    const vc' },
  { ops: 'caisse:chercher', nom: 'code scanné ignoré', fichier: D, de: 'if (vc) return { ok: true, sku: { produitId: vc.p.id, taille: vc.taille, couleur: vc.couleur }, articles: [] };', a: '' },
  { ops: 'caisse:chercher', nom: 'quantités absentes', fichier: D, de: 'quantite: (p.stock || {})[k] || 0 }; }),', a: 'quantite: 0 }; }),' },
  { ops: 'caisse:client', nom: 'personnel proposé comme cliente', fichier: D, de: " && (u.role || 'customer') === 'customer');", a: ');' },
  { ops: 'caisse:client', nom: 'adresse exacte sensible à la casse', fichier: D, de: "const exact = tous.find((u) => String(u.email || '').trim().toLowerCase() === q);", a: "const exact = tous.find((u) => String(u.email || '') === texte);" },
  { ops: 'caisse:client', nom: 'téléphone ignoré', fichier: D, de: '|| (chiffres.length >= 3 && String(u.phone || \'\').replace(/[^0-9]/g, \'\').indexOf(chiffres) >= 0)).slice(0, 6)', a: ').slice(0, 6)' },
  { ops: 'caisse:client', nom: 'facturation « identique » rendue', fichier: D, de: "return (b && !b.identique && b.street) ?", a: 'return (b && b.street) ?' },
  // l'afficheur, les NIP
  { ops: 'caisse:diffuser', nom: 'la remarque interne montrée au public', fichier: D, de: '          prixModifie: !!l.prixForce,\n        })),', a: '          prixModifie: !!l.prixForce, note: l.rabaisNote,\n        })),' },
  { ops: 'caisse:diffuser', nom: 'prix modifié non barré', fichier: D, de: "prixOriginal: (l.rabaisPct > 0 || (l.prixForce && l.prixOriginal > l.price)) ? l.prixOriginal : null,", a: 'prixOriginal: l.rabaisPct > 0 ? l.prixOriginal : null,' },
  { ops: 'caisse:etat', nom: 'logo transparent ignoré', fichier: D, de: "logo: lu('elg_logo_login') || lu('elg_logo_transparent') || '',", a: "logo: lu('elg_logo_login') || ''," },
  { ops: 'caisse:contexte', nom: 'peutVendre avec la lecture', fichier: D, de: "peutVendre: !!(await ctx.droit('orders:edit')),", a: "peutVendre: !!(await ctx.droit('orders'))," },
  { ops: 'caisse:nipVerifier', nom: 'NIP sans droit d’encaisser', fichier: D, de: "    if (!(await ctx.droit('orders:edit'))) return non('droit');\n    const g = (geste", a: '    const g = (geste' },
  { ops: 'caisse:nipVerifier', nom: 'panne prise pour un oui', fichier: D, de: "    } catch (e) { return { ok: false, motif: nipMotif(e) }; }\n  },\n  'caisse:nipLire'", a: "    } catch (e) { return { ok: true, jeton: 'x' }; }\n  },\n  'caisse:nipLire'" },
  { ops: 'caisse:nipVerifier', nom: 'rôle périmé confondu', fichier: D, de: "return m === 'role_perime' ? 'role_perime' :", a: 'return' },
  { ops: 'caisse:nipVerifier', nom: 'essais restants perdus', fichier: D, de: '      if (r && r.restant != null) o.restant = +r.restant || 0;\n', a: '' },
  { ops: 'caisse:nipLire', nom: 'NIP lu : le nombre non converti', fichier: D, de: 'nip: r.nip == null ? null : String(r.nip),', a: 'nip: r.nip,' },
  { ops: 'caisse:nipRetirer', nom: 'retirer : refus pris pour bon', fichier: D, de: "return (r && r.ok === true) ? { ok: true, defini: false } : { ok: false, motif: 'echec' }; }\n    catch (e) { return { ok: false, motif: nipMotif(e) }; }\n  },\n};", a: "return { ok: true, defini: false }; }\n    catch (e) { return { ok: false, motif: nipMotif(e) }; }\n  },\n};" },
];
