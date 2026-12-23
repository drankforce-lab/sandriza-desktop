'use strict';
/* BANC DES GESTES À DEUX POSTES (2026-12-22, audit multi-poste) — le VRAI moteur, un serveur doublé qui accepte ou refuse.
   Rien ne sort du poste, aucun navigateur : ce qui part (courriel, publication) n'est jamais déclenché avant le « oui » du serveur.
     node tools/banc-gestes-deux-postes.js */
const { Magasin } = require('../src/moteur/magasin');
const dom = (n) => require('../src/moteur/domaines/' + n);
let n = 0, ko = 0;
const acte = (t, ok, d) => { n++; if (!ok) ko++; console.log((ok ? '  ✓ ' : '  ✗ ') + t + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 700))); };
const refus = (status, error, x) => Object.assign(new Error(error), { status, data: Object.assign({ error }, x) });
function poste(donnees, regle) {
  const magasin = new Magasin(), appels = [], avis = [], effets = [];
  Object.entries(donnees || {}).forEach(([k, v]) => magasin.set(k, JSON.stringify(v)));
  let h = Date.parse('2026-12-22T15:00:00Z');
  const note = (nom) => (...a) => { effets.push([nom, ...a]); };
  const ctx = { magasin, appels, avis2: avis, effets2: effets, etat: {}, maintenant: () => h, avancer: (ms) => { h += ms; }, aleatoire: Math.random,
    aleaOctets: (o) => o.fill(7), session: async () => ({ id: 's1', firstName: 'A', lastName: 'B' }), droit: async () => true, personnel: () => true, staff: () => ({ id: 's1', firstName: 'A', lastName: 'B' }),
    jeton: async () => 'j', avis: (m) => avis.push(m), journalEcritures: null,
    effets: { social: note('social'), courrielExpedition: note('courriel'), badgesMenu() {}, journalPersonnel() {}, pageLieu: async () => ({}) },
    turso: async (op, p) => { appels.push([op, p]); const r = regle ? await regle(op, p, ctx) : null; if (r instanceof Error) throw r; return r || { ok: true }; } };
  ctx.verrous = require('../src/moteur/verrous').creer();
  return ctx;
}
const lu = (c, k) => JSON.parse(c.magasin.get(k) || '[]');
const vus = (c, op) => c.appels.filter((a) => a[0] === op).map((a) => a[1]);
(async () => {
  const AN = dom('analytique');
  const camp = [{ id: 'cp1', name: 'X', status: 'draft', message: 'm', channels: ['facebook'] }];
  let c = poste({ elg_campaigns: camp }, (op) => (op === 'set_config' || /config_/.test(op) ? refus(409, 'conflict', { fusion: true }) : null));
  let r = await AN['analytics:campLaunch'](c, { id: 'cp1' });
  acte('campagne : lancée au même moment par un collègue → refusée, RIEN n’est publié', r.ok === false && !c.effets2.length, { r, e: c.effets2, a: c.appels });
  c = poste({ elg_campaigns: camp });
  const [x, y] = await Promise.all([AN['analytics:campLaunch'](c, { id: 'cp1' }), AN['analytics:campLaunch'](c, { id: 'cp1' })]);
  acte('campagne : acceptée → publiée une fois, même en double clic', x.ok === true && y.ok === false && c.effets2.filter((e) => e[0] === 'social').length === 1, { x, y, e: c.effets2 });

  const ST = dom('stock');
  c = poste({ elg_products: [{ id: 'p1', name: 'Robe', category: 'robes' }] }, (op) => (op === 'upsert' ? refus(409, 'sku_pris') : null));
  r = await ST['stock:skuUn'](c, 'p1');
  acte('SKU pris par un collègue : refusé, et il ne reste pas affiché ici', (r.ok === false && !lu(c, 'elg_products')[0].sku), { r, p: lu(c, 'elg_products') });

  const EX = dom('expedition'), op = Object.keys(EX).find((k) => k === 'expedition:confirmer' || k === 'commande:expedier');
  const cmd = { id: 'o1', orderNumber: 'O1', status: 'preparing', items: [], total: 40, userId: 'u1' };
  const conflit = (o, p) => (o === 'upsert' && p.expect && 'status' in p.expect ? refus(409, 'conflict', { fields: ['status'], current: { status: 'shipped' } }) : null);
  c = poste({ elg_orders: [cmd] }, conflit); r = await EX[op](c, 'o1', { tracking: 'T1', carrier: 'autre' });
  acte('expédition (' + op + ') : déjà expédiée ailleurs → refusée, aucun second courriel', r && r.ok === false && !c.effets2.length && vus(c, 'upsert')[0].expect.status === 'preparing', { r, e: c.effets2, a: c.appels });

  const CO = dom('commandes');
  const base = { elg_orders: [Object.assign({}, cmd, { items: [{ productId: 'p1', size: 'M', color: 'Noir', quantity: 2 }] })], elg_products: [{ id: 'p1', name: 'Robe', stock: { 'M-Noir': 1 } }],
    elg_store_credits: [{ id: 'k1', creditNumber: 'K1', remaining: 0, usages: [{ orderId: 'o1', amount: 15 }] }] };
  const srv = (extra) => (o, p, ctx) => { const e = extra && extra(o, p); if (e) return e;
    if (o === 'admin_private_config') return { config: { orders_corbeille: '[]' } };
    if (o === 'credit_rendre') return { ok: true, credit: { id: 'k1', creditNumber: 'K1', remaining: 27, usages: [] } };
    return { ok: true }; };
  c = poste(base, srv((o) => (o === 'commande_suppression_reserver' ? refus(409, 'suppression_en_cours') : null)));
  r = await CO['commandes:supprimerEcrire'](c, 'o1');
  acte('suppression à deux : le second s’arrête, ni stock ni crédit touchés, et on dit pourquoi', r.ok === false && /collègue/.test(r.detail || '') && !vus(c, 'stock_ajuster').length && !vus(c, 'credit_rendre').length, { r, a: c.appels.map((a) => a[0]) });
  c = poste(base, srv()); r = await CO['commandes:supprimerEcrire'](c, 'o1');
  const sj = vus(c, 'stock_ajuster')[0];
  acte('suppression : stock rendu sous un nom unique, crédit rendu PAR le serveur (son solde s’affiche)', r.ok === true && sj && sj.geste === 'suppr:o1:p1' && vus(c, 'credit_rendre').length === 1
    && !vus(c, 'upsert').some((p) => p.table === 'store_credits') && lu(c, 'elg_store_credits')[0].remaining === 27, { r, a: c.appels, k: lu(c, 'elg_store_credits') });

  const RE = dom('retours');
  const vieux = { id: 'r1', orderId: 'o1', status: 'completed', items: [], createdAt: '2026-01-01T00:00:00Z', processedAt: '2026-01-05T00:00:00Z' };
  const lister = Object.keys(RE).find((k) => k === 'retours:liste');
  c = poste({ elg_return_requests: [vieux], elg_orders: [cmd] }, (o, p) => (o === 'config_list_upsert' && p.key === 'return_reqs_archive' ? refus(403, 'forbidden') : null));
  await RE[lister](c, {}); await new Promise((q) => setTimeout(q, 60));
  acte('archivage refusé : le dossier N’EST PAS retiré des retours actifs', vus(c, 'config_list_upsert').length === 1 && !vus(c, 'config_list_remove').length && lu(c, 'elg_return_requests').length === 1, c.appels);
  c = poste({ elg_return_requests: [vieux], elg_orders: [cmd] }); await RE[lister](c, {}); await new Promise((q) => setTimeout(q, 60));
  const suite = c.appels.map((a) => a[0]).filter((o) => /config_list/.test(o));
  acte('archivage : l’archive d’abord, le retrait ensuite', suite.join() === 'config_list_upsert,config_list_remove' && !lu(c, 'elg_return_requests').length, c.appels);
  c = poste({ elg_return_requests: [{ id: 'r2', orderId: 'o1', status: 'received', items: [{ productId: 'p1', size: 'M', color: 'Noir', quantity: 1 }] }], elg_orders: [cmd], elg_products: base.elg_products });
  r = await RE['retour:finaliser'](c, 'r2', { decisions: [{ productId: 'p1', backToStock: true }], statutFinal: 'completed' });
  acte('retour finalisé : la remise en stock porte son nom unique', r.ok === true && (vus(c, 'stock_ajuster')[0] || {}).geste === 'retour:r2:0', { r, a: c.appels });

  let aQui = 'moi';
  c = poste({}, (o) => (o === 'lock_acquire' ? (aQui === 'moi' ? { ok: true } : { ok: false, heldBy: { staffId: 'z', staffName: 'Zoé' } }) : null));
  await c.verrous.prendre(c, 'orders', 'o1'); r = await c.verrous.prendre(c, 'orders', 'o1');
  acte('verrou tout juste pris : pas redemandé', r.obtenu === true && vus(c, 'lock_acquire').length === 1, c.appels);
  aQui = 'autre'; c.avancer(10 * 60000); r = await c.verrous.prendre(c, 'orders', 'o1');
  acte('après une veille : redemandé, et il est au collègue', r.obtenu === false && r.parQui === 'Zoé', r);
  console.log(ko ? '✗ GESTES À DEUX : ' + ko + ' faute(s) sur ' + n : '✓ GESTES À DEUX : ' + n + ' actes');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
