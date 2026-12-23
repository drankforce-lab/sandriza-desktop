'use strict';
/* BANC DES PROJETS D'IMPORTATION AU SERVEUR (2026-12-22) — sans navigateur, rien hors de 127.0.0.1.
   Le VRAI turso-proxy.php (php -S) sur le faux Turso du site, et le VRAI domaines/import-photos.js joué par DEUX postes :
     · un projet survit à la fin de session (mémoire du poste oubliée) et se voit de l'autre poste ;
     · deux personnes dans le même lot : les deux changements tiennent ; le même champ → refus lot_modifie, rien d'écrasé ;
     · serveur coupé : l'opération est REFUSÉE (jamais un faux « ok ») et part à la reprise ;
     · un projet perdu renaît du dossier du poste et de la Photothèque ; un lot oublié ne renaît pas.
     node tools/banc-import-lots.js [chemin du site] */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const SITE = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza'));
const FAUX = path.join(SITE, 'tools', 'check', 'banc-fondations-serveur', 'faux-turso-sabotage.js');
if (!fs.existsSync(FAUX)) { console.log('dépôt du site absent : banc sauté'); process.exit(0); }
const PT = 20000 + Math.floor(Math.random() * 20000), PP = PT + 1;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'szip-'));
const IP = require('../src/moteur/domaines/import-photos');
let ko = 0;
const acte = (n, ok, d) => { console.log((ok ? '  ✓ ' : '  ✗ ') + n + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 500))); if (!ok) ko++; };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const serveur = async (op, corps) => { const r = await fetch('http://127.0.0.1:' + PP + '/turso-proxy.php', { method: 'POST',
  headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ op }, corps)) });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = { error: t.slice(0, 200) }; }
  if (r.status !== 200) throw new Error(j.error || String(r.status)); return j; };
const sql = async (q, args) => (await fetch('http://127.0.0.1:' + PT + '/_sql', { method: 'POST', body: JSON.stringify({ sql: q, args }) })).json();
const R2 = new Map(); let nR2 = 0;
let horloge = Date.now();
function poste(jeton, photos) {
  const m = new Map([['elg_photo_lib', JSON.stringify(photos || [])]]);
  const ctx = { etat: {}, coupe: false, dossierImportPhotos: path.join(TMP, 'poste' + (++poste.n)), maintenant: () => (horloge += 2000),
    magasin: { get: (k) => (m.has(k) ? m.get(k) : null), set: (k, v) => m.set(k, String(v)), del: (k) => m.delete(k) },
    session: async () => ({ id: 'x' }), droit: async () => true, jeton: async () => jeton,
    images: { normaliser: async (d) => d, compresser: async (d) => d, versJpeg: async (d) => d },
    turso: async (op, p) => { if (ctx.coupe) throw new Error('réseau'); return serveur(op, Object.assign({ session: jeton }, p)); },
    post: async (f, c) => { if (ctx.coupe) throw new Error('réseau');
      if (c.action === 'fetch') return { json: R2.has(c.url) ? { ok: true, dataUrl: R2.get(c.url) } : { ok: false } };
      if (c.action === 'delete') { R2.delete(c.url); return { json: { ok: true } }; }
      const u = 'https://photos.test/' + c.folder + '/o' + (++nR2); R2.set(u, 'data:' + c.contentType + ';base64,' + c.data); return { json: { ok: true, url: u } }; } };
  return ctx;
}
poste.n = 0;
const image = (t) => 'data:image/png;base64,' + Buffer.from(t).toString('base64');
(async () => {
  const env = Object.assign({}, process.env, { TURSO_URL: 'http://127.0.0.1:' + PT, TURSO_TOKEN: 'essai', TEMP: TMP, TMP });
  const tu = spawn(process.execPath, [FAUX, String(PT)], { stdio: 'ignore' });
  const ph = spawn(process.env.PHP_BIN || 'php', ['-d', 'display_errors=stderr', '-S', '127.0.0.1:' + PP, '-t', SITE], { env, stdio: 'ignore' });
  try {
    await attendre(1800);
    const pers = (id, role) => ({ id, username: id, email: id + '@x.test', firstName: id, lastName: 'X', role, active: true, password: 'Pw!12345', mfaEnabled: false, mfaExempt: true });
    await sql('INSERT OR REPLACE INTO config (key, value) VALUES (?, ?)', ['staff_users', JSON.stringify([pers('anne', 'superadmin'), pers('beatrice', 'superadmin'), pers('lea', 'lecture')])]);
    const entrer = async (id) => { const a = await serveur('staff_verify_password', { identifier: id, password: 'Pw!12345' }); await serveur('session_activate', { session: a.token }); return a.token; };
    const A = poste(await entrer('anne')), B = poste(await entrer('beatrice'));
    let r = await IP['importphotos:nouveau'](A, 'Séance');
    acte('un lot neuf est au serveur', r.ok && (await sql('SELECT version FROM import_lots', [])).out.length === 1, r);
    const id = r.lot.id;
    for (const t of ['a', 'b', 'c']) { r = await IP['importphotos:ajouter'](A, id, t + '.png', image(t), 1, image('v' + t)); if (!r.ok) acte('ajouter ' + t, false, r); }
    acte('trois photos : au stockage, aucun fichier au poste', R2.size === 6 && !fs.existsSync(A.dossierImportPhotos), R2.size);
    r = await IP['importphotos:ajouter'](A, id, 'a2.png', image('a'), 1, '');
    acte('la même photo deux fois : dite', r.ok && r.dejaDansLeLot === true);
    // un regroupement (l'IA est hors du banc) posé directement
    const o = IP.interne.lire(A), l = o.lots[0]; l.etape = 'regroupement'; l.seq = 3;
    l.groupes = ['g1', 'g2', 'g3'].map((g, i) => ({ id: g, nom: 'Pièce ' + (i + 1), confiance: 50, raison: 'x', genre: 'vetement' }));
    l.photos.forEach((p, i) => { p.groupe = 'g' + (i + 1); p.role = 'face'; });
    IP.interne.ecrire(A, o); await IP['importphotos:etat'](A, id);
    // la fin de session oublie tout au poste
    const A2 = poste(await entrer('anne'));
    r = await IP['importphotos:etat'](A2, id);
    acte('après la fin de session, le projet et son regroupement sont là', r.ok && r.lot && r.lot.groupes.length === 3 && r.lot.photos.length === 3, r);
    r = await IP['importphotos:etat'](B, id);
    acte('une collègue le voit de son poste', r.ok && r.lot && r.lot.groupes.length === 3);
    // les deux à la fois
    const [x, y] = await Promise.all([IP['importphotos:modifier'](A2, id, { quoi: 'piece', groupe: 'g1', champs: { nom: 'Robe d’Anne' } }),
      IP['importphotos:modifier'](B, id, { quoi: 'piece', groupe: 'g2', champs: { nom: 'Jupe de Béatrice' } })]);
    r = await IP['importphotos:etat'](A2, id);
    acte('deux personnes, deux pièces, au même moment : les deux changements tiennent', x.ok && y.ok && r.lot.groupes[0].nom === 'Robe d’Anne' && r.lot.groupes[1].nom === 'Jupe de Béatrice', [x.motif, y.motif, r.lot.groupes]);
    const [p, q] = await Promise.all([IP['importphotos:modifier'](A2, id, { quoi: 'piece', groupe: 'g3', champs: { nom: 'Un' } }),
      IP['importphotos:modifier'](B, id, { quoi: 'piece', groupe: 'g3', champs: { nom: 'Deux' } })]);
    r = await IP['importphotos:etat'](A2, id);
    const gagne = r.lot.groupes[2].nom, perdant = gagne === 'Un' ? q : p, gagnant = gagne === 'Un' ? p : q;
    acte('le même champ au même moment : un seul passe, l’autre est averti', gagnant.ok && !perdant.ok && perdant.motif === 'lot_modifie', [p.ok, q.ok, gagne]);
    // deux opérations du même poste
    await Promise.all(['g1', 'g2', 'g3'].map((g) => IP['importphotos:modifier'](B, id, { quoi: 'piece', groupe: g, champs: { couleur: 'noir ' + g } })));
    r = await IP['importphotos:etat'](A2, id);
    acte('trois gestes simultanés d’un même poste : les trois tiennent', r.lot.groupes.every((g) => g.couleur === 'noir ' + g.id), r.lot.groupes);
    // coupure pendant le geste
    const t0 = B.turso; B.turso = async (op, c) => { if (c.geste === 'ecrire') throw new Error('réseau'); return t0(op, c); };
    r = await IP['importphotos:modifier'](B, id, { quoi: 'piece', groupe: 'g1', champs: { nom: 'Pendant la coupure' } });
    B.turso = t0;
    acte('serveur coupé : refusé, jamais un faux « ok »', !r.ok && r.motif === 'serveur_injoignable', r);
    await IP['importphotos:etat'](B, id); r = await IP['importphotos:etat'](A2, id);
    acte('… et le geste part à la reprise', r.lot.groupes[0].nom === 'Pendant la coupure', r.lot.groupes[0]);
    // le dépôt en Photothèque
    await IP['importphotos:modifier'](A2, id, { quoi: 'role', photo: r.lot.photos[2].id, role: 'ecarter' });
    await IP['importphotos:modifier'](A2, id, { quoi: 'confirmer' });
    // droits
    const L = poste(await entrer('lea')); r = await IP['importphotos:etat'](L, id);
    acte('la consultation seule n’y touche pas (refus du serveur)', !r.ok, r);
    // oublier
    r = await IP['importphotos:retirerLot'](B, id); const r2 = await IP['importphotos:etat'](A2, id);
    acte('un lot oublié disparaît partout, mais reste en base', r.ok && !r2.lot && r2.lots.length === 0 && (await sql('SELECT id FROM import_lots', [])).out.length === 1, [r, r2]);
    r = await IP['importphotos:modifier'](A2, id, { quoi: 'rouvrir' });
    acte('… et un geste tardif ne le ressuscite pas', !r.ok && r.motif === 'lot_introuvable', r);

    // LE PROJET PERDU : dossier du poste + Photothèque
    const t36 = (horloge - 86400000).toString(36), dossier = 'ip_' + t36 + 'lq', lot = 'lot_' + t36;
    const lib = [{ id: 'ph_1', code: 'PH-000001', name: 'IMG_1.jpg', src: 'https://photos.test/phototheque/1', lotId: lot, ts: 1 },
      { id: 'ph_2', code: 'PH-000002', name: 'IMG_2.jpg', src: 'https://photos.test/phototheque/2', lotId: lot, ts: 2 },
      { id: 'ph_3', code: 'PH-000003', name: 'IMG_1-studio', src: 'https://photos.test/phototheque/3', lotId: lot, ts: 3 },
      { id: 'ph_4', code: 'PH-000004', name: 'IMG_4.jpg', src: 'https://photos.test/phototheque/4', lotId: lot, ts: 4, linkedId: 'p1' },
      { id: 'ph_9', code: 'PH-000009', name: 'autre.jpg', src: 'https://photos.test/phototheque/9', lotId: 'lot_x', ts: 9 }];
    const C = poste(await entrer('beatrice'), lib);
    for (const [d, n] of [[dossier, 'ipl_aaa1'], [id, 'ipl_bbb1']]) { fs.mkdirSync(path.join(C.dossierImportPhotos, d), { recursive: true });
      fs.writeFileSync(path.join(C.dossierImportPhotos, d, n + '.txt'), image('perdue' + n)); fs.writeFileSync(path.join(C.dossierImportPhotos, d, n + '.txt.v'), image('v')); }
    r = await IP['importphotos:etat'](C, dossier);
    const s = r.lot;
    acte('le projet perdu renaît : 2 photos de la Photothèque + 1 du poste, sans celle déjà sur une fiche', !!s && s.photos.length === 3 && s.photos.some((z) => z.id === 'ph_1') && !s.photos.some((z) => z.id === 'ph_4' || z.id === 'ph_9'), r);
    acte('… avec le rendu du Studio déjà payé', !!s && s.photos.find((z) => z.id === 'ph_1').studio.resultat.id === 'ph_3');
    acte('… et le lot oublié ne renaît pas', r.lots.length === 1, r.lots);
    await attendre(1500);
    r = await IP['importphotos:etat'](C, dossier);
    const loc = r.lot.photos.find((z) => z.local);
    acte('la photo restée au poste est montée au serveur, le fichier est parti', !!loc.src && !loc.fichier && !fs.existsSync(path.join(C.dossierImportPhotos, dossier)), loc);
    const g = await IP['importphotos:grande'](A2, dossier, loc.id);
    // le stockage est simulé : chaque adresse rend sa propre image
    const postVrai = C.post; C.post = (u, c) => (u === 'r2-upload.php' && c.action === 'fetch' ? Promise.resolve({ httpOk: true, json: { ok: true, dataUrl: image(c.url) } }) : postVrai(u, c));
    const gr = await IP['importphotos:grande'](C, dossier, 'ph_1', 'resultat'), go = await IP['importphotos:grande'](C, dossier, 'ph_1');
    acte('en grand : le résultat du Studio et l’original sont deux images', gr.ok && go.ok && gr.image === image('https://photos.test/phototheque/3') && go.image === image('https://photos.test/phototheque/1'), [gr, go]);
    acte('… et se lit d’un autre poste', g.ok && g.image === image('perdueipl_aaa1'), g);
  } catch (e) { acte('déroulement', false, String((e && e.stack) || e)); }
  finally { ph.kill(); tu.kill(); await attendre(300); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {} }
  console.log(ko ? '✗ PROJETS D’IMPORTATION : ' + ko + ' faute(s)' : '✓ PROJETS D’IMPORTATION : tout est juste');
  process.exit(ko ? 1 : 0);
})();
