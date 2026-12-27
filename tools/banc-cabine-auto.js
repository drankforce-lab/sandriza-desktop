'use strict';
/* LE DOS ET LA CABINE, TOUT SEULS (2026-12-27) — le vrai moteur et le vrai code de l'écran, un faux serveur : aucun crédit, aucun navigateur. */
const fs = require('fs'), path = require('path'), vm = require('vm');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + String(JSON.stringify(d)).slice(0, 500))); if (!c) ko++; };
const IP = require('../src/moteur/domaines/import-photos').interne, OP = require('../src/moteur/domaines/import-photos-publier');
const ph = (id, g, role, geste) => ({ id, role, groupe: g, ordre: 1, apercu: 'https://x/' + id, studio: { choix: 'resultat', geste: geste || 'fantome', tnbId: 'T' + id, resultat: { apercu: 'https://x/r' + id } } });
const fi = (g, id, cat) => ({ groupe: g, nom: g, categorie: cat || 'manteaux', produitId: id, stock: {}, tailles: [], couleurs: [], publication: { ok: true } });
const lot = { id: 'L', etape: 'publication', groupes: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'n' }],
  photos: [ph('af', 'a', 'face'), ph('ad', 'a', 'dos'), ph('bf', 'b', 'face'), ph('bd', 'b', 'dos', 'detourage'), ph('cf', 'c', 'face'), ph('cd', 'c', 'dos'), ph('nf', 'n', 'face'), ph('nd', 'n', 'dos')],
  fiches: { a: fi('a', 'Pa'), b: fi('b', 'Pb'), c: fi('c', 'Pc', 'accessoires'), n: fi('n', '') } };
Object.assign(IP, { garde: (c, f) => f(), lire: () => ({ lots: [lot] }), trouver: (o, id) => o.lots.find((l) => l.id === id) });
const m = new Map(), pr = (id, cat) => ({ id, name: id, category: cat || 'manteaux', image: 'https://p/' + id + 'f', additionalImages: ['https://p/' + id + 'd'], active: true, stock: { 'TU-noir': 3 }, price: 49.99 });
let S, ecrits;
const neuf = (o) => { m.clear(); m.set('elg_products', JSON.stringify([pr('Pa'), pr('Pb'), pr('Pc', 'accessoires')])); ecrits = [];
  S = Object.assign({ ouverte: true, reconnus: new Set(), a: { a000: 'a_faire', a180: 'a_faire' }, essais: [], suivis: 0, fin: 'reussi', calques: 0, refus: null }, o); };
const mk = () => ({ etat: {}, maintenant: () => Date.now(), aleatoire: Math.random, droit: async () => true, jeton: async () => 'x', session: async () => ({ id: 'x' }), images: {},
  magasin: { get: (k) => m.get(k), set: (k, x) => { m.set(k, x); }, del: () => {} },
  turso: async (op, c) => { ecrits.push([op, c]); if (S.dosRefuse) throw Object.assign(new Error('cabine'), { status: 422, data: { error: 'cabine' } }); return {}; },
  post: async (u, c) => { const R = (j) => ({ status: 200, json: j }), act = c.action;
    if (act === 'cabineFiliation') { S.reconnus.add(c.image); return R({ ok: true }); }
    if (act === 'cabineEtat') { if (!S.ouverte) return R({ ok: false, motif: 'mannequin_absente' });
      const n = Object.values(S.a).filter((x) => x === 'a_faire').length;
      return R({ ok: true, face: { reconnue: S.reconnus.has(c.face) }, dos: { reconnue: S.reconnus.has(c.dos) }, identiques: false, pret: Object.values(S.a).every((x) => x === 'reussi'),
        angles: Object.keys(S.a).map((k) => ({ angle: k, etat: S.a[k], tnb: 'gen_' + k, exige: true })), creditsParEssai: 3, prixParEssai: 0.195, resteCredits: n * 3 }); }
    if (act === 'cabineEssayer') { if (S.refus) return R({ ok: false, motif: S.refus }); S.essais.push(c); S.a[c.angle] = 'cours'; return R({ ok: true, id: 'gen_' + c.angle }); }
    if (act === 'etat') { S.suivis++; S.a[c.id.slice(4)] = S.fin; return R({ ok: true, etat: 'succeeded' }); }
    throw new Error('appel imprévu : ' + act); } });
const calq = require('../src/moteur/domaines/cabine'); calq['cabine:calquer'] = async () => { S.calques++; return { ok: true }; };
(async () => {
  const P = OP['importphotos:cabinePiece'], DV = OP['importphotos:cabineDevis']; let ctx, r;
  neuf(); ctx = mk(); r = await DV(ctx, 'L', true);
  v('devis : les fiches créées, au prix du serveur, rien de lancé', r.pieces.join() === 'a' && r.credits === 6 && r.prix === 0.195 && r.sans.join() === 'b' && !S.essais.length && !ecrits.length, r);
  r = await DV(ctx, 'L'); v('devis avant « Créer » : les fiches pas encore créées', r.pieces.join() === 'n' && r.credits === 6, r);
  r = await P(ctx, 'L', 'a', { lancer: true, prix: 0.195 });
  v('face et dos partent, au prix annoncé', r.etat === 'cours' && S.essais.map((x) => x.angle + x.prixAnnonce + x.produit).join() === 'a0000.195Pa,a1800.195Pa' && !ecrits.length, [r, S.essais]);
  r = await P(ctx, 'L', 'a', { lancer: false, prix: 0.195 });
  v('finis : le dos est désigné, calques faits', r.etat === 'faite' && S.essais.length === 2 && S.calques === 1 && ecrits.length === 1, [r, ecrits]);
  const e = ecrits[0][1]; v('seul le dos est écrit : ni prix, ni stock', e.table === 'products' && e.id === 'Pa' && e.patch === true && e.data === JSON.stringify({ photoDos: 'https://p/Pad' }), e);
  r = await P(mk(), 'L', 'a', { lancer: true, prix: 0.195 }); v('relancée : rien n’est repayé', r.etat === 'faite' && S.essais.length === 2, r);
  v('le résumé le dit', OP.interne.resumeDe(mk(), lot).lignes.map((l) => l.cabine).join() === 'faite,a_faire,,', OP.interne.resumeDe(mk(), lot).lignes);
  neuf({ fin: 'rejete' }); ctx = mk(); await P(ctx, 'L', 'a', { lancer: true, prix: 0.195 }); r = await P(ctx, 'L', 'a', {});
  const r2 = await P(ctx, 'L', 'a', { lancer: true, prix: 0.195 }); v('essayage raté : dit, jamais repris tout seul', r.etat === 'ratee' && r2.etat === 'ratee' && S.essais.length === 2 && !ecrits.length, [r, r2]);
  neuf({ fin: 'a_faire' }); ctx = mk(); await P(ctx, 'L', 'a', { lancer: true, prix: 0.195 }); r = await P(ctx, 'L', 'a', {});
  v('essayage échoué : pas relancé pendant le suivi', r.etat === 'echouee' && S.essais.length === 2, r);
  neuf({ refus: 'prix_change' }); r = await P(mk(), 'L', 'a', { lancer: true, prix: 0.1 }); v('prix changé : refusé, rien écrit', !r.ok && r.motif === 'prix_change' && !ecrits.length, r);
  neuf(); r = await P(mk(), 'L', 'b', { lancer: true, prix: 0.195 }); v('dos hors Studio : rien de lancé', r.etat === 'non_reconnue' && !S.essais.length, r);
  neuf(); r = await P(mk(), 'L', 'c', { lancer: true }); v('accessoire : le dos placé, sans essayage', r.etat === 'faite' && !S.essais.length && ecrits.length === 1, r);
  neuf({ ouverte: false }); r = await P(mk(), 'L', 'a', { lancer: true }); v('cabine fermée : le dos placé, sans essayage', r.etat === 'faite' && !S.essais.length, r);
  neuf({ ouverte: false, dosRefuse: true }); r = await P(mk(), 'L', 'a', { lancer: true }); v('dos refusé par le serveur : dit', r.motif === 'dos_refuse', r);

  // L'ÉCRAN
  const src = fs.readFileSync(path.join(__dirname, '../src/fenetres/import-photos.js'), 'utf8').replace(/\r\n/g, '\n');
  const i = src.indexOf('  function finPublication('), k = src.indexOf('  // relue sur le site démo ; une relecture d', i);
  const code = src.slice(i, k).replace(/\$\{T\("([^"]*)"\)\}/g, '$1');
  const F = {}; for (let n = 0; n < 7; n++) F['g' + n] = { produitId: 'P' + n };
  const E = { OCCUPE: true, ARRET: false, PROG: null, VUE_P: 'verif', LOT: { id: 'L' }, MOTIFS: {}, ops: [], msgs: [], max: 0, vol: 0, demandes: [], fiches: () => F, gardeesP: () => Object.keys(F), relueF: () => null,
    dessiner: () => {}, dire: (t, c) => { if (t) E.msgs.push([t, c]); }, expliquer: (x) => x.motif, szNombre: String, dollars: String, chargerPU: async () => {}, relireEnLigne: (x, f) => f(),
    setTimeout: (f) => setImmediate(f), szConfirmer: async (o) => { E.demandes.push(o); return true; },
    appeler: async (op, a) => { E.ops.push([op, a[1], a[2]]); if (op === 'importphotos:cabineDevis') return { ok: true, pieces: ['g0'], sans: [], prix: 0.195, credits: 6, dollars: 0.39 };
      const id = a[1], o = a[2]; if (o.lancer) { E.vol++; E.max = Math.max(E.max, E.vol); if (E.casse) { E.vol--; return { ok: false, motif: 'budget' }; } return { ok: true, etat: 'cours' }; }
      E.t[id] = (E.t[id] || 0) + 1; if (E.t[id] === 1) return { ok: false, motif: 'cabine_injoignable' }; E.vol--; return { ok: true, etat: 'faite' }; }, t: {} };
  vm.createContext(E); vm.runInContext(code, E); const attendre = () => new Promise((x) => setTimeout(x, 120));
  vm.runInContext("CAB_PRIX = { pieces: Object.keys(fiches()), prix: 0.195 }; finPublication(null);", E); await attendre();
  const L = E.ops.filter((o) => o[2] && o[2].lancer);
  v('après « Créer » : chaque pièce lancée UNE fois, trois à la fois au plus', L.length === 7 && new Set(L.map((o) => o[1])).size === 7 && E.max === 3, [L.length, E.max]);
  v('une panne passagère du suivi n’arrête rien', !E.OCCUPE && E.VUE_P === 'resume' && E.msgs.pop()[1] === 'bon', E.msgs);
  Object.assign(E, { ops: [], msgs: [], t: {}, vol: 0, casse: true, OCCUPE: true }); vm.runInContext("CAB_PRIX = { pieces: Object.keys(fiches()), prix: 0.195 }; finPublication(null);", E); await attendre();
  v('plafond atteint : plus rien ne part', E.ops.length === 3 && !E.OCCUPE && E.msgs[0][1] === 'err', [E.ops, E.msgs]);
  Object.assign(E, { ops: [], msgs: [], casse: false, OCCUPE: true }); vm.runInContext('CAB_PRIX = null; finPublication(null);', E); await attendre();
  v('case décochée : aucun essayage', !E.ops.length && !E.OCCUPE, E.ops);
  Object.assign(E, { ops: [], t: {}, vol: 0 }); vm.runInContext('cabineReprendre(); cabineReprendre();', E); await attendre();
  v('fiches déjà créées : le coût est montré avant, un seul devis', E.demandes.length === 1 && /6 crédits/.test(E.demandes[0].texte) && E.ops.filter((o) => /Devis/.test(o[0])).length === 1 && E.ops.length > 1, [E.demandes, E.ops]);
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ CABINE AUTOMATIQUE : tout est juste'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('✗ ' + e.stack); process.exit(1); });
