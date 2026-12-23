'use strict';
/* BANC DE L'OMBRE (2026-12-22, audit multi-poste) — sans navigateur, rien hors de 127.0.0.1.
   Le VRAI turso-proxy.php sur le faux Turso du site, et la VRAIE liaison du moteur (serveur.js) tenue par DEUX postes :
   fiches, listes, réglages en bloc — les deux changements tiennent, le même champ est refusé, une fiche supprimée ne
   renaît pas, un formulaire ouvert avant l'enregistrement d'un collègue ne le défait pas, et chacun voit l'autre en direct.
     node tools/banc-ombre.js [chemin du site] */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const SITE = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza'));
const FAUX = path.join(SITE, 'tools', 'check', 'banc-fondations-serveur', 'faux-turso-sabotage.js');
if (!fs.existsSync(FAUX)) { console.log('dépôt du site absent : banc sauté'); process.exit(0); }
const PT = 20000 + Math.floor(Math.random() * 20000), PP = PT + 1, TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'szom-'));
const S = require('../src/moteur/serveur'), { Magasin } = require('../src/moteur/magasin'), MEM = require('../src/moteur/domaines/memoire');
let ko = 0, n = 0;
const acte = (t, ok, d) => { n++; console.log((ok ? '  ✓ ' : '  ✗ ') + t + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 600))); if (!ok) ko++; };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const brut = async (op, c) => { const r = await fetch('http://127.0.0.1:' + PP + '/turso-proxy.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ op }, c)) }); return r.json(); };
const sql = async (q, args) => (await fetch('http://127.0.0.1:' + PT + '/_sql', { method: 'POST', body: JSON.stringify({ sql: q, args }) })).json();
const cfg = async (k) => { const r = (await sql('SELECT value FROM config WHERE key = ?', [k])).out || []; return r[0] ? JSON.parse(r[0].value) : null; };
const poser = (k, v) => sql('INSERT OR REPLACE INTO config (key, value) VALUES (?, ?)', [k, JSON.stringify(v)]);
const ligne = async (t, id) => { const r = (await sql('SELECT data FROM ' + t + ' WHERE id = ?', [id])).out || []; return r[0] ? JSON.parse(r[0].data) : null; };
const mettre = (t, o) => sql('INSERT OR REPLACE INTO ' + t + ' (id, data) VALUES (?, ?)', [o.id, JSON.stringify(o)]);
function poste(jeton) {
  const suivi = new S.Ombre(), refus = [], magasin = new Magasin();
  const transport = (u, i) => fetch(u, i);
  const srv = S.creer({ base: 'http://127.0.0.1:' + PP + '/', transport, jeton: async () => jeton, acteur: async () => 'X', suivi });
  suivi.surRefus = (op, p, d) => refus.push(d.error);
  const fusions = []; suivi.surFusion = (op, p, f) => fusions.push(f);
  const P = { suivi, refus, fusions, magasin, ombre: suivi, etat: {}, session: async () => ({ id: 'x' }), turso: srv.turso };
  P.essai = async (op, p) => { try { const r = await srv.turso(op, p); return Object.assign({ st: 200 }, r); } catch (e) { return { st: e.status || 0, m: e.message, d: e.data }; } };
  P.charger = async () => { magasin.appliquerFetchAll(await srv.turso('fetch_all', {})); await srv.turso('products_fetch_full', {}); magasin.appliquerConfigPrivee(await srv.turso('admin_private_config', {})); const s = await srv.turso('lock_list', { scopes: ['suivi'], rev: -1, suivi: true }); P.etat.__suiviRev = s.rev; };
  P.suivre = () => MEM['memoire:suivre'](P);
  return P;
}
const up = (P, t, o, x) => P.essai('upsert', Object.assign({ table: t, id: o.id, data: JSON.stringify(o) }, x));
const ent = (P, k, item) => P.essai('config_list_upsert', { key: k, item });
(async () => {
  const env = Object.assign({}, process.env, { TURSO_URL: 'http://127.0.0.1:' + PT, TURSO_TOKEN: 'essai', TEMP: TMP, TMP });
  const tu = spawn(process.execPath, [FAUX, String(PT)], { stdio: 'ignore' });
  const ph = spawn(process.env.PHP_BIN || 'php', ['-d', 'display_errors=stderr', '-S', '127.0.0.1:' + PP, '-t', SITE], { env, stdio: ['ignore', 'ignore', 'pipe'] });
  let jp = ''; ph.stderr.on('data', (d) => { jp += d; });
  try {
    await attendre(1800);
    for (const t of ['users', 'products', 'orders', 'invoices', 'refunds', 'store_credits']) await sql('CREATE TABLE IF NOT EXISTS ' + t + ' (id TEXT PRIMARY KEY, data TEXT NOT NULL)', []);
    const pers = (id) => ({ id, username: id, email: id + '@x.test', firstName: id, lastName: 'X', role: 'superadmin', active: true, password: 'Pw!12345', mfaEnabled: false, mfaExempt: true, adminPrefs: { theme: 'clair' } });
    await poser('staff_users', [pers('anne'), pers('beatrice')]);
    await mettre('products', { id: 'prod_0001', name: 'Robe', sku: 'ROB-000001', price: 100, stock: { S: 5, M: { qty: 4, seuil: 1 } }, tags: ['a'], meta: {}, category: 'accessoires', active: true });
    await mettre('orders', { id: 'o1', orderNumber: 'C-1', status: 'confirmed', total: 10, notes: [{ t: 'un' }], shipping: { ville: 'Québec', cp: 'G1' } });
    await mettre('orders', { id: 'o2', orderNumber: 'C-2', status: 'confirmed', total: 10 });
    await mettre('store_credits', { id: 'cr1', userId: 'u1', amount: 100, remaining: 100, usages: [] });
    await poser('vehicules', [{ id: 'v1', nom: 'Camion', km: 10, note: '' }, { id: 'v2', nom: 'Auto', km: 1 }]);
    await poser('ship_cfg', { gratuit: 100, base: 10, zones: [{ id: 'z1', prix: 5 }, { id: 'z2', prix: 6 }] });
    await poser('nl_segments', [{ id: 's1', nom: 'Un' }]);
    await poser('loy_seq', 7);
    const entrer = async (id) => { const a = await brut('staff_verify_password', { identifier: id, password: 'Pw!12345' }); await brut('session_activate', { session: a.token }); return a.token; };
    const A = poste(await entrer('anne')), B = poste(await entrer('beatrice'));
    await A.charger(); await B.charger();
    const lu = (P, t, id) => JSON.parse(P.magasin.get('elg_' + t)).find((x) => x.id === id);

    console.log('— Fiches réécrites en entier');
    let a = Object.assign(lu(A, 'orders', 'o1'), { status: 'processing' }), b = Object.assign(lu(B, 'orders', 'o1'), { trackingNumber: 'SUIVI', shipping: { ville: 'Lévis', cp: 'G1' } });
    let r = await up(A, 'orders', a), r2 = await up(B, 'orders', b), o = await ligne('orders', 'o1');
    acte('deux champs différents : les deux tiennent', r.st === 200 && r2.st === 200 && o.status === 'processing' && o.trackingNumber === 'SUIVI' && o.shipping.ville === 'Lévis', { r, r2, o });
    acte('… et le second poste apprend le changement du premier', B.fusions.length === 1 && B.fusions[0].status === 'processing', B.fusions);
    a = Object.assign({}, a, { status: 'shipped' }); r = await up(A, 'orders', a);
    b = Object.assign({}, b, { status: 'cancelled' });
    B.suivi.poser('t|orders|o1', Object.assign({}, b, { status: 'processing' })); r2 = await up(B, 'orders', b); o = await ligne('orders', 'o1');
    acte('le même champ des deux côtés : refusé, rien d’écrasé, dit', r.st === 200 && r2.st === 409 && r2.d.fields[0] === 'status' && o.status === 'shipped' && B.refus.length === 1, { r, r2, o });
    o = await ligne('orders', 'o1'); a = Object.assign({}, o, { notes: [{ t: 'un' }, { t: 'A' }] }); b = Object.assign({}, o, { notes: [{ t: 'un' }, { t: 'B' }] });
    r = await up(A, 'orders', a); r2 = await up(B, 'orders', b); o = await ligne('orders', 'o1');
    acte('deux notes ajoutées : les deux restent', o.notes.length === 3, { r, r2, o });
    const p1 = lu(A, 'products', 'prod_0001'), p2 = lu(B, 'products', 'prod_0001');
    r = await up(A, 'products', Object.assign({}, p1, { stock: { S: 4, M: { qty: 4, seuil: 1 } }, tags: ['a', 'x'] })); r2 = await up(B, 'products', Object.assign({}, p2, { stock: { S: 3, M: { qty: 2, seuil: 1 } }, tags: ['a', 'y'] }));
    o = await ligne('products', 'prod_0001');
    acte('stock : 5 − 1 − 2 = 2 (par différence), l’autre taille suit', o.stock.S === 2 && o.stock.M.qty === 2 && o.tags.join() === 'a,x,y', { r, r2, o });
    r = await up(A, 'products', { price: 90 , id: 'prod_0001' }, { patch: true }); r2 = await up(B, 'products', { price: 80, id: 'prod_0001' }, { patch: true }); o = await ligne('products', 'prod_0001');
    acte('un prix changé des deux côtés, sans attendu : le second est refusé', r.st === 200 && r2.st === 409 && o.price === 90, { r, r2 });
    const c = lu(A, 'store_credits', 'cr1');
    await Promise.all([up(A, 'store_credits', Object.assign({}, c, { remaining: 70, usages: [{ orderId: 'x', amount: 30 }] })), up(B, 'store_credits', Object.assign({}, c, { remaining: 80, usages: [{ orderId: 'y', amount: 20 }] }))]);
    o = await ligne('store_credits', 'cr1');
    acte('un crédit dépensé à deux caisses AU MÊME MOMENT : 100 − 30 − 20 = 50', o.remaining === 50 && o.usages.length === 2, o);
    r = await A.essai('remove', { table: 'orders', id: 'o2' }); r2 = await up(B, 'orders', Object.assign(lu(B, 'orders', 'o2'), { status: 'shipped' }));
    acte('une commande supprimée par une collègue ne renaît pas', r.st === 200 && r2.st === 404 && r2.m === 'fiche_supprimee' && !(await ligne('orders', 'o2')), { r, r2 });
    r = await up(A, 'orders', { id: 'o2', orderNumber: 'C-2', status: 'confirmed', total: 10 });
    acte('… mais qui l’a retirée peut la remettre', r.st === 200 && !!(await ligne('orders', 'o2')), r);

    console.log('— Deux écritures rapides du même poste');
    a = await ligne('orders', 'o1'); A.suivi.poser('t|orders|o1', a);
    const [w1, w2] = await Promise.all([up(A, 'orders', Object.assign({}, a, { carrier: 'un' })), up(A, 'orders', Object.assign({}, a, { carrier: 'deux' }))]);
    acte('la seconde attend la première, et gagne', w1.st === 200 && w2.st === 200 && (await ligne('orders', 'o1')).carrier === 'deux', [w1, w2]);

    r = await S.auNomDe('', false, async () => { const x = Object.assign({}, a, { carrier: 'deux', prep: 1 }); await up(A, 'orders', x);
      await sql("UPDATE orders SET data = json_set(data, '$.duCollegue', 'oui') WHERE id = 'o1'", []); await up(A, 'orders', Object.assign({}, x, { prep: 2 })); return up(A, 'orders', Object.assign({}, x, { prep: 3 })); }); o = await ligne('orders', 'o1');
    acte('une opération qui réécrit trois fois SON objet n’efface pas le champ d’un collègue', r.st === 200 && o.prep === 3 && o.duCollegue === 'oui', { r, o });
    console.log('— Listes et réglages');
    r = await ent(A, 'vehicules', { id: 'v1', nom: 'Camion', km: 20, note: '' }); r2 = await ent(B, 'vehicules', { id: 'v1', nom: 'Camion', km: 10, note: 'freins' }); o = await cfg('vehicules');
    acte('une entrée de liste : les deux champs tiennent', r2.st === 200 && o[0].km === 20 && o[0].note === 'freins' && o.length === 2, { r, r2, o });
    r = await A.essai('config_list_remove', { key: 'vehicules', id: 'v2' }); r2 = await ent(B, 'vehicules', { id: 'v2', nom: 'Auto', km: 2 });
    acte('une entrée supprimée ne renaît pas', r2.st === 404 && (await cfg('vehicules')).length === 1, { r, r2 });
    r = await ent(A, 'vehicules', { id: 'v3', nom: 'A', createdAt: '2026-01-01' }); r2 = await ent(B, 'vehicules', { id: 'v3', nom: 'B', createdAt: '2026-01-02' });
    acte('le même numéro neuf tiré à deux postes : le second est refusé, pas remplacé', r.st === 200 && r2.st === 409 && r2.m === 'id_existe' && (await cfg('vehicules')).find((x) => x.id === 'v3').nom === 'A', { r, r2 });
    const sc = { gratuit: 100, base: 10, zones: [{ id: 'z1', prix: 5 }, { id: 'z2', prix: 6 }] };
    r = await A.essai('set_config', { key: 'ship_cfg', value: JSON.stringify(Object.assign({}, sc, { gratuit: 150 })) });
    r2 = await B.essai('set_config', { key: 'ship_cfg', value: JSON.stringify(Object.assign({}, sc, { zones: [{ id: 'z1', prix: 5 }, { id: 'z2', prix: 9 }, { id: 'z3', prix: 1 }] })) }); o = await cfg('ship_cfg');
    acte('un réglage en bloc : chacun son changement', r2.st === 200 && o.gratuit === 150 && o.zones.length === 3 && o.zones[1].prix === 9, { r, r2, o });
    await Promise.all([A.essai('set_config', { key: 'nl_segments', value: JSON.stringify([{ id: 's1', nom: 'Un' }, { id: 's2', nom: 'A' }]) }), B.essai('set_config', { key: 'nl_segments', value: JSON.stringify([{ id: 's1', nom: 'Un' }, { id: 's3', nom: 'B' }]) })]);
    acte('deux segments créés au même moment : les deux restent', (await cfg('nl_segments')).length === 3, await cfg('nl_segments'));
    await A.essai('set_config', { key: 'loy_seq', value: 9 }); await B.essai('set_config', { key: 'loy_seq', value: 8 });
    acte('un compteur ne recule pas', Number(await cfg('loy_seq')) === 9, await cfg('loy_seq'));
    const sa = (await A.essai('staff_fetch_full', {})).staff.find((x) => x.id === 'anne'); await B.essai('staff_fetch_full', {});
    r = await ent(A, 'staff_users', Object.assign({}, sa, { adminPrefs: { theme: 'nuit' } })); r2 = await ent(B, 'staff_users', Object.assign({}, sa, { phone: '418' })); o = (await cfg('staff_users'))[0];
    acte('une fiche du personnel : préférences et téléphone tiennent, mot de passe intact, rien de secret rendu', r2.st === 200 && o.adminPrefs.theme === 'nuit' && o.phone === '418' && /^\$2/.test(o.password) && !r2.fusion, { r, r2, o });

    console.log('— Un formulaire ouvert AVANT');
    r = await B.suivre();
    acte('le suivi apporte à B ce qu’Anne a fait', r.ok && r.touche.includes('orders') && lu(B, 'orders', 'o1').carrier === 'deux' && !!lu(B, 'orders', 'o2') && JSON.parse(B.magasin.get('elg_shipping_cfg')).gratuit === 150, [r, lu(B, 'orders', 'o1').carrier, B.magasin.get('elg_shipping_cfg'), (await sql("SELECT name, kind FROM rev_log WHERE kind = 'cfgk'", [])).out]);
    r = await B.suivre();
    acte('… et rien de plus quand rien n’a bougé', r.ok && r.touche.length === 0, r);
    const nom = (P, w, lit, f) => S.auNomDe(w, lit, f);
    // auNomDe marque la lecture sur l'ombre de l'application ; ici, sur celle du poste
    B.suivi.relu('w1'); await attendre(15);
    const forme = Object.assign({}, lu(B, 'orders', 'o1'));                            // le formulaire de B, tel qu'ouvert
    a = await ligne('orders', 'o1'); A.suivi.poser('t|orders|o1', a); await up(A, 'orders', Object.assign({}, a, { internalNote: 'fragile' }));
    await B.suivre();                                                                  // la mémoire de B a la note d'Anne…
    r = await nom(B, 'w1', false, () => up(B, 'orders', Object.assign({}, forme, { carrier: 'trois', internalNote: '' }))); o = await ligne('orders', 'o1');
    acte('B enregistre son vieux formulaire : la note d’Anne reste', r.st === 200 && o.carrier === 'trois' && o.internalNote === 'fragile', { r, o });
    r = await nom(B, 'w1', false, () => up(B, 'orders', Object.assign({}, forme, { carrier: 'quatre', internalNote: '' }))); o = await ligne('orders', 'o1');
    acte('… même au second enregistrement de la même fenêtre', r.st === 200 && o.carrier === 'quatre' && o.internalNote === 'fragile', { r, o });
    r = await A.suivre(); const seq = A.etat.__suiviRev; await poser('vehicules', []); A.etat.__suiviRev = seq;
    acte('les commandes d’Anne suivent aussi', lu(A, 'orders', 'o1').carrier === 'quatre', lu(A, 'orders', 'o1'));
    if (/Fatal|Warning|Deprecated/.test(jp)) acte('aucun avertissement de PHP', false, jp.split('\n').filter((l) => /Fatal|Warning|Deprecated/.test(l)).slice(0, 3));
  } catch (e) { acte('banc interrompu', false, String((e && e.stack) || e)); }
  finally { tu.kill(); ph.kill(); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {} }
  console.log(ko ? '✗ ' + ko + ' en échec sur ' + n : '✓ OMBRE : ' + n + ' actes'); process.exit(ko ? 1 : 0);
})();
