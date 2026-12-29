'use strict';
/* LA FINITION REFAITE SANS CRÉDIT (2026-12-27) — le vrai importphotos:refaireFinition, le vrai studio:traiter et le vrai
   tnb-proxy.php (php -S), faux The New Black qui COMPTE les générations. Rien ne sort de 127.0.0.1. */
const { spawn } = require('child_process'), http = require('http'), path = require('path'), fs = require('fs'), os = require('os');
const SITE = process.env.SZ_SITE || path.resolve(__dirname, '..', '..', 'sandriza');
if (!fs.existsSync(path.join(SITE, 'tnb-proxy.php'))) { console.log('· dépôt du site absent : banc sauté'); process.exit(0); }
const PT = 20000 + Math.floor(Math.random() * 20000), PP = PT + 1, PN = PT + 2;
let ko = 0, n = 0; const v = (nom, c, d) => { n++; if (!c) { ko++; console.log('  ✗ ' + nom + ' → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900)); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let recu = null, lances = 0; const lus = [], garde = {}, expires = new Set();
const tnb = http.createServer((q, r) => { if (/^\/seau\//.test(q.url)) { const m = []; q.on('data', (d) => m.push(d)).on('end', () => { if (q.method === 'PUT') { garde[q.url] = Buffer.concat(m); return r.end(); } r.statusCode = garde[q.url] ? 200 : 404; r.end(garde[q.url] || ''); }); return; }
  let b = ''; q.on('data', (d) => { b += d; }).on('end', () => { r.setHeader('Content-Type', 'application/json');
  if (q.url === '/workflows') return r.end('{"workflows":[]}');
  if (q.url === '/media/upload') return r.end('{"url":"https://cloud.thenewblack.ai/storage/v1/object/public/essai/x.png"}');
  if (/^\/generations\//.test(q.url)) { const g = q.url.split('/').pop(); lus.push(g); if (expires.has(g)) return r.end('{"status":"succeeded","expired":true,"result":null}'); return r.end(JSON.stringify({ status: 'succeeded', result: { url: 'http://127.0.0.1:' + PN + '/rendu.png' } })); }
  if (q.url === '/rendu.png') { r.setHeader('Content-Type', 'image/png'); return r.end(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')); }
  if (q.url === '/generate') { lances++; recu = JSON.parse(b); r.statusCode = 422; return r.end('{"error":"banc"}'); }
  r.end('{}'); }); });
const PH = require('../src/moteur/photos-donnees'), I = require('../src/moteur/domaines/import-photos-studio').interne, ST = require('../src/moteur/domaines/studio');
const IMG = 'data:image/png;base64,' + Buffer.alloc(300, 7).toString('base64');
PH.lireAvecMemoire = () => ({ items: [{ id: 'p1', src: IMG }] }); PH.ligneListe = (x) => x;
(async () => {
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'szcons-'));
  const tu = spawn(process.execPath, [path.join(SITE, 'tools/check/banc-fondations-serveur/faux-turso-sabotage.js'), String(PT)], { stdio: 'ignore' });
  await new Promise((f) => tnb.listen(PN, '127.0.0.1', f));
  const env = Object.assign({}, process.env, { TURSO_URL: 'http://127.0.0.1:' + PT, TURSO_TOKEN: 'essai', SZ_TNB_API_ESSAI: 'http://127.0.0.1:' + PN, TEMP: TMP, TMP, TMPDIR: TMP, R2_ENDPOINT: 'http://127.0.0.1:' + PN, R2_BUCKET: 'seau', R2_ACCESS_KEY_ID: 'x', R2_SECRET_ACCESS_KEY: 'y' });
  const ph = spawn(process.env.PHP_BIN || 'php', ['-d', 'display_errors=stderr', '-S', '127.0.0.1:' + PP, '-t', SITE], { env, stdio: ['ignore', 'ignore', 'pipe'] });
  let jp = ''; ph.stderr.on('data', (d) => { jp += d; });
  try {
    await attendre(1500);
    const sql = (q, a) => fetch('http://127.0.0.1:' + PT + '/_sql', { method: 'POST', body: JSON.stringify({ sql: q, args: a }) });
    const poser = (k, x) => sql('INSERT OR REPLACE INTO config (key, value) VALUES (?, ?)', [k, JSON.stringify(x)]);
    let jeton = '';
    const poste = async (u, c) => { const r = await fetch('http://127.0.0.1:' + PP + '/' + u, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: 'elg_adm=' + jeton }, body: JSON.stringify(c) });
      const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {} return { httpOk: r.ok, status: r.status, json: j, illisible: !j, brut: t }; };
    await poser('staff_users', [{ id: 'sa1', username: 'super', email: 's@x.test', role: 'superadmin', active: true, password: 'Pw!12345', mfaExempt: true }]); await poser('tnb_cle', 'cle_essai');
    jeton = (await poste('turso-proxy.php', { op: 'staff_verify_password', identifier: 'super', password: 'Pw!12345' })).json.token;
    await poste('turso-proxy.php', { op: 'session_activate', session: jeton });
    let format = '3:2'; const mem = {};
    const ctx = { session: async () => ({ id: 'sa1', firstName: 'S', lastName: 'P' }), droit: async () => true, maintenant: () => Date.now(), aleatoire: Math.random, etat: {}, post: poste,
      magasin: { get: (k) => mem[k] || null, set: (k, x) => { mem[k] = x; } }, images: { tnbPreparer: async (image) => ({ image, ratio: format }), vignetteFile: async () => null } };
    const envoyer = async (f) => { recu = null; const r = await f(); return { recu, r }; };
    const lotDe = (g, ph) => ({ studio: { fond: 'blanc' }, groupes: [Object.assign({ id: 'g1', genre: 'vetement' }, g)], photos: [Object.assign({ id: 'p1', groupe: 'g1', piece: 0, analyse: {} }, ph)] });
    const texte = (c) => (c ? (c.prompt || (c.fields && (c.fields.garmenttorecreate || c.fields.seg_features)) || '') : '');

    const DOM = require('../src/moteur/domaines/import-photos-studio'), IP = require('../src/moteur/domaines/import-photos').interne;
    const o = { lots: [] }, retires = []; let nr = 0, finis = [];
    Object.assign(IP, { garde: (c, f) => f(), lire: () => o, trouver: (x, id) => x.lots.find((l) => l.id === id), ecrire: () => {}, demander: async () => { throw new Error('IA appelée'); } });
    PH.detourerIA = async (c, d) => d;
    ST['studio:enregistrer'] = async () => ({ ok: true, photo: { id: 'neuf' + (++nr), code: 'N', apercu: IMG } });
    require('../src/moteur/domaines/photos')['photos:supprimer'] = async (c, id) => { retires.push(id); return { ok: true }; };
    let nul = false; ctx.images = Object.assign(ctx.images, { eclaircir: async (d) => (nul ? { nul: true } : { image: d }), finirFantome: async (d, fond, deja, rendu) => { finis.push([fond, !!deja, /^data:image/.test(rendu || '')]); return { image: d, largeur: 10, hauteur: 10 }; }, assortirCouleur: async () => null, versJpeg: async (d) => d });
    const photo = (id, x) => ({ id, nom: id, groupe: 'g1', role: 'face', analyse: {}, studio: Object.assign({ geste: 'fantome', palier: 'standard', palierFait: 'standard', etat: 'fait', choix: 'resultat', qc: { verdict: 'non', controles: [] }, resultat: { id: 'vieux-' + id, apercu: IMG } }, x) });
    PH.lireAvecMemoire = () => ({ items: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'].map((id) => ({ id, src: IMG })) });
    o.lots = [{ id: 'L', nom: 'L', etape: 'studio', studio: { fond: 'blanc' }, groupes: [{ id: 'g1', nom: 'Châle', genre: 'vetement' }], photos: [photo('p1'), photo('p2', { tnbId: 'gen_connu_2' }), photo('p3'), photo('p4', { geste: 'plat' }), photo('p5', { geste: 'humain' }), photo('p6', { geste: 'humain' })] }];
    const op = (id) => DOM['importphotos:refaireFinition'](ctx, 'L', id), P = (id) => o.lots[0].photos.find((x) => x.id === id).studio;
    await op('p3');   // crée les colonnes du journal
    const ev = (ph, id, ok, geste) => sql("INSERT INTO fal_events (au, modele, geste, qui, ms, ok, erreur, cout, detail, photo) VALUES ('2026-12-27', 'tnb/x/standard', ?, 'x', 1, ?, '', 0.07, ?, ?)", [geste || 'fantome', ok, 'tnb:' + id, ph]);
    await ev('p1', 'gen_ancien_1', 1); await ev('p1', 'gen_garde_1', 1); await ev('p1', 'gen_rate_1', 0); await ev('p2', 'gen_autre_2', 1);
    let r = await op('p1');
    v('photo déjà traitée : corrigée depuis SA dernière génération réussie', r.ok && lus[lus.length - 1] === 'gen_garde_1' && P('p1').resultat.id !== 'vieux-p1' && P('p1').finition === 6, { r, lus });
    v('sa décision et son contrôle restent', P('p1').choix === 'resultat' && P('p1').qc.verdict === 'non', P('p1'));
    v('l’ancienne découpe est retirée, le coût est celui du détourage seul', retires.join() === 'vieux-p3,vieux-p1' && o.lots[0].coutStudio === 0.004, [retires, o.lots[0].coutStudio]);
    v('le contour n’est lissé qu’une fois', finis.length === 2 && !finis[0][1] && finis[1][1], finis);
    v('le rendu payé sert à découper les franges', finis[0][2] === true, finis);
    r = await op('p2'); v('numéro connu : utilisé tel quel', r.ok && lus[lus.length - 1] === 'gen_connu_2', { r, lus });
    r = await op('p3'); v('aucun rendu retrouvé : dit, et la luminosité seule est corrigée', !r.ok && r.motif === 'rendu_introuvable' && r.eclaircie === true && P('p3').finition === 6 && P('p3').resultat.id !== 'vieux-p3', r);
    r = await op('p4'); v('un autre traitement n’est pas touché', !r.ok && r.motif === 'rien_a_faire', r);
    v('aucun rendu retrouvé : la photo n’est plus proposée', P('p3').renduPerdu === true, P('p3'));
    v('le rendu payé est gardé chez nous', !!garde['/seau/studio-rendus/gen_garde_1'], Object.keys(garde));
    expires.add('gen_garde_1'); const av = P('p1').resultat.id; r = await op('p1');
    v('effacé chez The New Black, mais gardé chez nous : corrigé quand même', r.ok && P('p1').resultat.id !== av, r);
    expires.add('gen_connu_2'); delete garde['/seau/studio-rendus/gen_connu_2']; const a2 = P('p2').resultat.id; r = await op('p2');
    v('effacé partout : dit clairement, noté, luminosité corrigée', !r.ok && r.motif === 'rendu_expire' && P('p2').renduPerdu === true && P('p2').resultat.id !== a2, r);
    // (2026-12-29, sa capture : le visage de la couleur du vêtement) LE MANNEQUIN VIRTUEL : sa couleur refaite sur le rendu payé
    { const F = require('../src/moteur/fal'), fa = F.falAppel, I0 = Object.assign({}, ctx.images); let mq = 0; F.falAppel = async () => { mq++; return { image: IMG }; };
      Object.assign(ctx.images, { isolerMasque: async (d) => ({ image: d, part: 0.3 }), assortirCouleur: async () => ({ image: IMG, avant: 9, apres: 2 }), poserDessus: async (a) => ({ image: a }) });
      await ev('p5', 'gen_porte_5', 1, 'humain'); await ev('p5', 'gen_fant_5', 1, 'fantome'); const c0 = o.lots[0].coutStudio; r = await op('p5');
      v('mannequin virtuel : couleur refaite sur SON rendu payé, au prix des masques', r.ok && lus[lus.length - 1] === 'gen_porte_5' && mq === 3 && P('p5').mqCouleur === 3 && P('p5').resultat.id !== 'vieux-p5' && Math.abs(o.lots[0].coutStudio - c0 - 0.015) < 1e-9, { r, lus, mq, c: o.lots[0].coutStudio - c0 });
      v('mannequin virtuel : le rendu payé est gardé chez nous', !!garde['/seau/studio-rendus/gen_porte_5'], Object.keys(garde));
      r = await op('p6'); v('mannequin virtuel sans rendu retrouvé : la photo reste telle quelle, notée', !r.ok && P('p6').resultat.id === 'vieux-p6' && P('p6').mqCouleur === 3, r);
      F.falAppel = fa; ctx.images.isolerMasque = I0.isolerMasque; ctx.images.assortirCouleur = I0.assortirCouleur; ctx.images.poserDessus = I0.poserDessus; }
    // (2026-12-29, ses captures : corrigées, toujours de travers, et « acceptées ») LE BRAS PLIÉ : redevient à décider, proposé avec son prix
    { const L = o.lots[0], est0 = ST['studio:estimer'], g = L.groupes; L.groupes = [{ id: 'g1', nom: 'Veste en maille', genre: 'vetement' }];
      let sym = 0.79; ctx.images.accorder = async (d) => ({ motif: 'deja_egale', symetrie: sym, angle: 0 }); ST['studio:estimer'] = async () => ({ ok: true, coutMax: 0.067, credits: 1 });
      P('p1').choix = 'resultat'; P('p1').qc = { verdict: 'ok', controles: [] }; r = await op('p1');
      v('corrigée mais de travers : plus « acceptée », à refaire', r.ok && r.aRedresser === true && !P('p1').choix && P('p1').qc.verdict === 'non', [r, P('p1')]);
      sym = 0.97; P('p3').choix = 'resultat'; P('p3').qc = { verdict: 'ok', controles: [] }; P('p2').qc = { verdict: 'ok', controles: [] }; P('p2').consigne = 2; P('p2').choix = 'resultat';
      let q = await DOM['importphotos:droitesPlan'](ctx, 'L'); v('« Refaire droites » : la photo de travers seule, au prix d’un crédit', q.ok && q.ids.join() === 'p1' && q.credits === 1 && q.total === 0.067 && P('p3').choix === 'resultat', q);
      sym = 0.8; q = await DOM['importphotos:droitesPlan'](ctx, 'L'); v('un ancien rendu jamais mesuré est mesuré ; un rendu de la nouvelle consigne, non', q.ids.join() === 'p1,p3' && P('p3').qc.verdict === 'non' && P('p2').choix === 'resultat', q);
      v('chercher ne lance rien', lances === 0, lances);
      const e1 = await envoyer(() => DOM['importphotos:studioUn'](ctx, 'L', 'p1', '')), t = e1.recu, x = texte(t) || JSON.stringify(e1.r).slice(0, 500);
      v('la reprise : UNE génération, la pose à corriger dite en premier et répétée', lances === 1 && x.indexOf('hanging perfectly STRAIGHT') > 0 && x.indexOf('hanging perfectly STRAIGHT') < 300 && /previous attempt was REJECTED.*bent/.test(x) && !/SAME SILHOUETTE|same camera angle, pose|strictly faithful/.test(x), [lances, x]);
      L.groupes[0].nom = 'Châle'; q = await DOM['importphotos:droitesPlan'](ctx, 'L'); v('un châle garde la pose de sa photo', q.ok && !q.ids.length, q);
      lances = 0; L.groupes = g; ST['studio:estimer'] = est0; delete ctx.images.accorder; }
    // (2026-12-29, sa capture) LA VUE DE CÔTÉ À LA COULEUR DE LA FACE : sans crédit ni détourage, puis à regarder
    { const L = o.lots[0], ph0 = L.photos, s0 = lus.length; L.photos = [photo('p1', { finition: 6, vue: 'face' }), Object.assign(photo('p2', { finition: 6, vue: 'cote' }), { role: 'detail' })]; let n = 0, rep = { image: IMG };
      P('p2').qc = { verdict: 'ok', controles: [] }; ctx.images.accorderVues = async () => { n++; return rep; }; r = await op('p2'); const c = L.coutStudio;
      v('côté accordé à la face : aucun rendu relu, aucun coût, à vérifier', r.ok && r.accordee === true && r.cout === 0 && lus.length === s0 && !P('p2').choix && P('p2').qc.verdict === 'att' && P('p2').vuesDe === 'vieux-p1:2' && P('p1').resultat.id === 'vieux-p1' && L.coutStudio === c, [r, P('p2')]);
      P('p2').choix = 'resultat'; rep = { motif: 'deja_pareilles' }; P('p1').resultat = { id: 'face2', apercu: IMG }; const av2 = P('p2').resultat.id; r = await op('p2');
      v('la face a changé, les couleurs concordent : rien ne bouge, sa décision reste', r.ok && !r.accordee && n === 2 && P('p2').choix === 'resultat' && P('p2').resultat.id === av2 && P('p2').vuesDe === 'face2:2' && !r.laissee, [r, n]);
      rep = { motif: 'trop_loin' }; delete P('p2').vuesDe; r = await op('p2'); v('couleurs trop différentes : laissée, et DIT', r.ok && !r.accordee && r.laissee === 'trop_loin' && P('p2').choix === 'resultat', r);
      rep = { err: 'photo_illisible' }; delete P('p2').vuesDe; r = await op('p2'); v('image illisible : dit, et reproposé', !r.ok && !P('p2').vuesDe, r); L.photos = ph0; delete ctx.images.accorderVues; }
    v('AUCUNE génération lancée : zéro crédit', lances === 0, lances);
    // (2026-12-28) LE VÊTEMENT PLIÉ, par le vrai relais : relu sans crédit, puis UNE génération, à la bonne consigne
    const PLI = require('../src/moteur/domaines/produit-photos'); await ev('plie:pr1', 'gen_plie_1', 1, 'plie'); await ev('plie:pr1', 'gen_fant_9', 1, 'fantome');
    r = await PLI['produit:plierReprendre'](ctx, { image: IMG, produit: 'pr1', cle: 'pr1', nom: 'Blouse Luna' });
    v('plié : son dernier rendu est relu (pas celui du fantôme), sans crédit', r.ok && r.decoupe && lus[lus.length - 1] === 'gen_plie_1' && lances === 0, { r, lus, lances });
    v('plié : le rendu payé est gardé chez nous', !!garde['/seau/studio-rendus/gen_plie_1'], Object.keys(garde));
    r = await PLI['produit:plier'](ctx, { image: IMG, produit: 'pr1', cle: 'pr1', nom: 'Blouse Luna' });
    v('plié : UNE génération, consigne « plié », sans personne', lances === 1 && recu && /neatly FOLDED/.test(recu.prompt) && /Blouse Luna/.test(recu.prompt) && recu.ratio === '1:1', { r, recu });
    // (2026-12-28, sa demande) CHANGER LE FOND SANS FRAIS : la pièce détourée suit la photo, rien ne part chez The New Black ni au détourage
    { const PEc = require('../src/moteur/produits-ecriture'), PHd = require('../src/moteur/photos-donnees'), dep = PEc.deposerSiDonnee, rel = PEc.relireObjet, per = PHd.persister, lir = PHd.lireAvecMemoire, det = PHd.detourerIA, exe = ctx.images.executer;
      const objets = {}, lib = [], g0 = ctx.magasin.get; let nd = 0, no = 0, av = lances, avLus = lus.length, vuPiece = '';
      PHd.detourerIA = async (c, d) => { nd++; return d; }; PHd.persister = async () => true; PHd.lireAvecMemoire = () => ({ items: lib });
      const poste2 = ctx.post; ctx.post = async (f, c) => { if (f === 'r2-upload.php') { if (c.action === 'fetch') return { json: objets[c.url] ? { ok: true, dataUrl: objets[c.url] } : { ok: false, error: 'absent' } }; const d = 'data:' + c.contentType + ';base64,' + c.data, u = 'https://x/phototheque/o' + (++no) + '.png'; objets[u] = d; return { ok: true, status: 200, json: { ok: true, url: u, key: u } }; } return poste2(f, c); };
      ST['studio:enregistrer'] = async () => { const u = 'https://x/phototheque/plie' + (lib.length + 1) + '.webp'; lib.push({ id: 'L' + lib.length, code: 'PH-' + lib.length, src: u }); return { ok: true, url: u, code: 'PH-' + (lib.length - 1) }; };
      ctx.jeton = ctx.jeton || (async () => 'j'); ctx.jeton = ctx.jeton || (async () => 'j'); ctx.images.compresser = async (d) => d; ctx.images.executer = async (src, piece) => { vuPiece = piece; return { image: IMG }; }; ctx.magasin.get = (k) => (k === 'elg_photo_lib' ? JSON.stringify(lib) : g0(k));
      const pose = await PLI['produit:plierPoser'](ctx, { image: IMG, decoupe: IMG, cadre: 'clair', pastilles: false, produit: 'pr1', nom: 'Blouse Luna' });
      lib[0].produitUrl = 'https://x/products/copie.webp';   // la fiche enregistrée garde une copie
      const de = await PLI['produit:plierDe'](ctx, ['https://x/products/copie.webp']);
      v('fiche rouverte : la pièce détourée est retrouvée, avec ses choix', pose.ok && /^https:/.test(de.decoupe) && de.cadre === 'clair' && de.pastilles === false, { pose, de, lib });
      const ca = await PLI['produit:plierCadre'](ctx, { decoupe: de.decoupe, cadre: 'bois' }), p2 = await PLI['produit:plierPoser'](ctx, { image: IMG, decoupe: de.decoupe, cadre: 'bois', produit: 'pr1', nom: 'Blouse Luna' });
      v('changer le fond : 0 génération, 0 détourage, 0 relecture chez The New Black', ca.ok && vuPiece === IMG && p2.ok && lances === av && nd === 0 && lus.length === avLus, { ca, p2, lances, nd });
      v('chaque photo a SA copie de la pièce', lib[1] && lib[1].decoupe && lib[1].decoupe !== lib[0].decoupe && lib[1].plie.cadre === 'bois', lib);
      ctx.post = poste2; ctx.magasin.get = g0; ctx.images.executer = exe; Object.assign(PHd, { persister: per, lireAvecMemoire: lir, detourerIA: det }); }
    lances = 0; r = await ST['studio:traiter'](ctx, { geste: 'humain', image: IMG, imagesEnsemble: [IMG], pieces: [{ nom: 'Blouse Luna', type: 'haut' }, { nom: 'Pantalon Luna', type: 'pantalon' }], options: { pose: 'hasard', age: 42, silhouette: 'ronde' }, preset: 'pro' });
    v('ensemble : deux images, deux pièces nommées, valeurs admises', lances === 1 && recu.product_images.length === 2 && /image 1 = .*Blouse Luna.*image 2 = .*Pantalon Luna/.test(recu.fields.seg_features) && recu.fields.age === '40' && recu.fields.body_shape === 'Plus size' && !/^pro\b/.test(recu.fields.seg_scene), { r, recu });
  } catch (e) { v('déroulement', false, String((e && e.stack) || e)); }
  finally { ph.kill(); tu.kill(); tnb.close(); await attendre(300); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {} }
  const f = jp.split('\n').filter((l) => /Fatal|Warning|Parse/.test(l)); if (f.length) { ko++; console.log(f.slice(0, 4).join('\n')); }
  console.log(ko ? '✗ FINITION GRATUITE : ' + ko + ' faute(s) sur ' + n : '✓ FINITION GRATUITE : ' + n + ' contrôles'); process.exit(ko ? 1 : 0);
})();
