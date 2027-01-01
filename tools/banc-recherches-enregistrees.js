'use strict';
/* LES RECHERCHES DE L'IMPORT PAR FICHIER, ENREGISTRÉES (2027-01-01) — sans navigateur, rien hors de 127.0.0.1 : le VRAI turso-proxy.php
   sur le faux Turso, le VRAI domaine, les VRAIES fonctions de la fenêtre ; et la page du site démo qui redirige. */
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const SITE = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza'));
const FAUX = path.join(SITE, 'tools/check/banc-fondations-serveur/faux-turso-sabotage.js');
if (!fs.existsSync(FAUX)) { console.log('dépôt du site absent : banc sauté'); process.exit(0); }
const PT = 20000 + Math.floor(Math.random() * 20000), PP = PT + 1, TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'szre-'));
const D = require('../src/moteur/domaines/import');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + (JSON.stringify(d) || '').slice(0, 500))); if (!c) ko++; };
const serveur = async (op, c) => { const r = await fetch('http://127.0.0.1:' + PP + '/turso-proxy.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ op }, c)) });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = { error: t.slice(0, 200) }; } if (r.status !== 200) throw new Error(j.error || String(r.status)); return j; };
const R2 = new Map(); let nR2 = 0, coupe = false;
const poste = (jeton) => ({ etat: {}, session: async () => ({ id: 'x' }), jeton: async () => jeton, images: { compresser: async (d) => d },
  turso: async (op, p) => { if (coupe) throw new Error('réseau'); return serveur(op, Object.assign({ session: jeton }, p)); },
  post: async (f, c) => { if (coupe) throw new Error('réseau'); c.session = await c.session; if (c.action === 'fetch') return { json: R2.has(c.url) ? { ok: true, dataUrl: R2.get(c.url) } : { ok: false } };
    if (c.action === 'delete') { R2.delete(c.url); return { json: { ok: true } }; }
    const u = 'https://photos.test/' + c.folder + '/o' + (++nR2); R2.set(u, 'data:' + c.contentType + ';base64,' + c.data); return { json: { ok: true, url: u } }; } });
const src = fs.readFileSync(path.join(__dirname, '../src/fenetres/import.js'), 'utf8').replace(/\r\n/g, '\n');
const a = src.indexOf('  var G_T = null, G_EN'), z = src.indexOf('  function fiLireNeuf(fichier){', a);
function fenetre(ctx) {   // une fenêtre ouverte sur un poste
  const s = { Map, Set, Promise, JSON, Date, Math, Object, Array, setTimeout, clearTimeout, console, PAUSE_T: null, ONGLET: 'fichier', dits: [], neufs: 0, esc: String, quandH: String, expliquer: (r) => 'erreur ' + (r && r.motif),
    FI: { nom: '', lignes: [], gen: 0 }, dessiner() {}, fiEtat() {}, fiDoublons: async () => 0, fiDitDoublons: () => '', szConfirmer: async () => true, appels: [],
    appeler: async (op, p) => { s.appels.push(op); return JSON.parse(JSON.stringify(await D[op](ctx, ...(p || [])))); } };
  s.dire = (t) => s.dits.push(t); s.fiLireNeuf = () => { s.neufs++; };
  return vm.runInNewContext(src.slice(a, z).replace(/\$\{T\("([^"]*)"\)\}/g, '$1'), s), s;
}
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const jusqua = async (f) => { for (let i = 0; i < 100 && !f(); i++) await attendre(50); return f(); };
const image = (t) => 'data:image/png;base64,' + Buffer.from(t).toString('base64');
(async () => {
  const env = Object.assign({}, process.env, { TURSO_URL: 'http://127.0.0.1:' + PT, TURSO_TOKEN: 'essai', TEMP: TMP, TMP });
  const tu = spawn(process.execPath, [FAUX, String(PT)], { stdio: 'ignore' }), ph = spawn(process.env.PHP_BIN || 'php', ['-d', 'display_errors=stderr', '-S', '127.0.0.1:' + PP, '-t', SITE], { env, stdio: 'ignore' });
  try {
    await attendre(1800);
    const pers = (id, role) => ({ id, username: id, email: id + '@x.test', firstName: id, lastName: 'X', role, active: true, password: 'Pw!12345', mfaEnabled: false, mfaExempt: true });
    await fetch('http://127.0.0.1:' + PT + '/_sql', { method: 'POST', body: JSON.stringify({ sql: 'INSERT OR REPLACE INTO config (key, value) VALUES (?, ?)', args: ['staff_users', JSON.stringify([pers('anne', 'superadmin'), pers('lea', 'lecture')])] }) });
    const entrer = async (id) => { const x = await serveur('staff_verify_password', { identifier: id, password: 'Pw!12345' }); await serveur('session_activate', { session: x.token }); return x.token; };
    const anne = await entrer('anne'), A = fenetre(poste(anne));
    A.FI = { nom: 'liste.xlsx', taille: 99, src: 'lib', fid: '', cat: 'accessoires', seul: true, gen: 1, lignes: [
      { n: 1, nom: 'Bague “ondulée”', ref: '4603214', image: image('a'), sel: true, etat: 'trouve', choix: 0, cands: [{ url: 'https://www.alibaba.com/product-detail/x_1.html', titre: 'Bague', image: image('v'), photo: image('v'), parRef: true }] },
      { n: 2, nom: 'Ovale', ref: '1610018', image: image('b'), sel: false, etat: 'choisir', choix: null, cands: [{ url: 'https://www.alibaba.com/product-detail/x_2.html', image: 'https://s.alicdn.com/a.jpg' }] },
      { n: 3, nom: 'Reste', image: image('a'), sel: true, etat: 'cherche', choix: null, cands: [] }] };
    const avant = JSON.parse(JSON.stringify(A.FI));
    v('enregistrée au serveur', await A.fiEnvoyer() === true && A.FI.g.version === 1, A.dits);
    v('chaque photo déposée UNE fois', R2.size === 3, R2.size);
    const n0 = A.appels.length; await A.fiEnvoyer(); v('rien de changé : rien n’est renvoyé', A.appels.length === n0);
    const B = fenetre(poste(anne));
    let l = await B.fiListe(); v('listée sur un autre poste, avec son résumé', l.length === 1 && l[0].nom === 'liste.xlsx' && l[0].trouves === 1 && l[0].choisir === 1 && l[0].reste === 1, l);
    v('la liste se dessine', /liste\.xlsx/.test(B.vueRecherches()) && /data-frep="if_/.test(B.vueRecherches()));
    B.fiReprise(l[0].id); await jusqua(() => B.FI.g);
    avant.lignes[2].etat = '';
    v('reprise à l’identique : lignes, choix, propositions, photos', JSON.stringify(B.FI.lignes) === JSON.stringify(avant.lignes) && B.FI.src === 'lib' && B.FI.seul === true, [B.dits, B.FI.lignes]);
    B.FI.lignes[1].choix = 0; B.FI.lignes[1].etat = 'trouve'; v('le choix suivant s’enregistre, sans redéposer les photos', await B.fiEnvoyer() === true && B.FI.g.version === 2 && R2.size === 3, [B.dits, R2.size]);
    A.FI.lignes[0].sel = false; v('l’autre poste, en retard : averti, rien d’écrasé', await A.fiEnvoyer() === false && A.FI.g.stop && /autre poste/.test(A.dits.join()), A.dits);
    const C = fenetre(poste(anne));
    C.fiLire({ name: 'liste.xlsx', size: 99 }); await jusqua(() => C.FI.g); v('le même fichier redéposé : sa recherche reprend', C.FI.g && C.neufs === 0 && C.FI.lignes[1].etat === 'trouve', C.dits);
    C.fiLire({ name: 'autre.xlsx', size: 5 }); await jusqua(() => C.neufs); v('un autre fichier : lu normalement', C.neufs === 1 && !C.FI.g);
    coupe = true; B.FI.lignes[0].sel = false; B.fiFermer(); await attendre(200);
    v('serveur coupé : dit, et la recherche reste ouverte', B.FI.lignes.length === 3 && /pas encore enregistrée/.test(B.dits.join()), B.dits);
    const E = fenetre(poste('x')); E.fiReprise(l[0].id); await attendre(200); v('serveur coupé : la reprise le dit', /erreur serveur_injoignable/.test(E.dits.join()), E.dits);
    coupe = false; B.fiFermer(); await jusqua(() => !B.FI.lignes.length); v('serveur revenu : enregistrée, puis retour à la liste', !B.FI.lignes.length);
    const L = poste(await entrer('lea')); let r = await D['import:recherches'](L); v('la consultation seule : refusée', !r.ok && r.motif === 'droit', r);
    await B.fiListe(); B.fiRetirer(l[0].id); await jusqua(() => !(B.G_LISTE || [1]).length); await jusqua(() => !R2.size);
    r = await D['import:recherches'](poste(anne)); v('retirée : hors de la liste, ses photos à la corbeille', r.ok && !r.recherches.length && R2.size === 0, [r, R2.size]);
    clearTimeout(A.G_T); clearTimeout(B.G_T);
    // LE SITE DÉMO QUI REDIRIGE
    const V = require('../src/moteur/domaines/import-photos-publier').interne.verifierEnLigne, vrai = global.fetch, vus = [];
    const rep = (status, loc, t) => ({ status, headers: { get: () => loc || null }, text: async () => t || '' });
    const p = { id: '12', name: 'Gilet Pampero', price: 40, image: '' }; let but = 'http://test.sandriza.com/produit/SZ-AB';
    global.fetch = async (u) => { vus.push(u); return /\/12$/.test(u) ? rep(301, but) : rep(200, '', '<meta property="og:image" content="x">Gilet Pampero 40.00'); };
    let e = (await V({ maintenant: () => 1 }, p)).domaines['test.sandriza.com']; v('301 vers la référence publique : suivie, page bonne', e.page === 'ok' && e.nom === 'ok' && e.prix === 'ok' && vus[1] === 'https://test.sandriza.com/produit/SZ-AB', [e, vus]);
    but = 'https://www.sandriza.com/produit/SZ-AB'; vus.length = 0; e = (await V({ maintenant: () => 1 }, p)).domaines['test.sandriza.com']; v('renvoi vers la vraie boutique : pas suivi, signalé', e.page === 'non' && vus.length === 1, [e, vus]);
    global.fetch = vrai;
  } catch (e) { v('banc', false, String(e && e.stack)); }
  finally { tu.kill(); ph.kill(); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {} }
  console.log(ko ? '✗ ' + ko + ' faute(s)' : '✓ RECHERCHES ENREGISTRÉES ET SITE DÉMO : tout est juste'); process.exit(ko ? 1 : 0);
})();
