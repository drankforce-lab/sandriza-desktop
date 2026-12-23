'use strict';
/* ══ CE QUI PART VRAIMENT À L'IA, POUR CHAQUE CHOIX (2026-12-22, sa demande : « assure-toi que les consignes à l'IA soient envoyées
   correctement peu importe les choix effectués, on perd des crédits à cause de cela ») ══
   Le vrai moteur (traiterPhoto, studio:traiter) → les vrais tnb-proxy.php et photoroom-proxy.php → un FAUX The New Black en boucle
   locale, qui garde le corps reçu puis refuse. Aucun crédit, aucun navigateur, aucun appel hors de 127.0.0.1.
     node tools/banc-consignes-ia.js   (PHP dans le PATH ; SZ_SITE=… pour un autre dossier du site) */
const { spawn } = require('child_process'), http = require('http'), path = require('path'), fs = require('fs'), os = require('os');
const SITE = process.env.SZ_SITE || path.resolve(__dirname, '..', '..', 'sandriza');
if (!fs.existsSync(path.join(SITE, 'tnb-proxy.php'))) { console.log('· dépôt du site absent : banc sauté'); process.exit(0); }
const PT = 20000 + Math.floor(Math.random() * 20000), PP = PT + 1, PN = PT + 2;
let ko = 0, n = 0; const v = (nom, c, d) => { n++; if (!c) { ko++; console.log('  ✗ ' + nom + ' → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900)); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let recu = null;
const tnb = http.createServer((q, r) => { let b = ''; q.on('data', (d) => { b += d; }).on('end', () => { r.setHeader('Content-Type', 'application/json');
  if (q.url === '/workflows') return r.end('{"workflows":[]}');
  if (q.url === '/media/upload') return r.end('{"url":"https://cloud.thenewblack.ai/storage/v1/object/public/essai/x.png"}');
  if (q.url === '/generate') { recu = JSON.parse(b); r.statusCode = 422; return r.end('{"error":"banc"}'); }
  r.end('{}'); }); });
const PH = require('../src/moteur/photos-donnees'), I = require('../src/moteur/domaines/import-photos-studio').interne, ST = require('../src/moteur/domaines/studio');
const IMG = 'data:image/png;base64,' + Buffer.alloc(300, 7).toString('base64');
PH.lireAvecMemoire = () => ({ items: [{ id: 'p1', src: IMG }] }); PH.ligneListe = (x) => x;
(async () => {
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'szcons-'));
  const tu = spawn(process.execPath, [path.join(SITE, 'tools/check/banc-fondations-serveur/faux-turso-sabotage.js'), String(PT)], { stdio: 'ignore' });
  await new Promise((f) => tnb.listen(PN, '127.0.0.1', f));
  const env = Object.assign({}, process.env, { TURSO_URL: 'http://127.0.0.1:' + PT, TURSO_TOKEN: 'essai', SZ_TNB_API_ESSAI: 'http://127.0.0.1:' + PN, TEMP: TMP, TMP, TMPDIR: TMP });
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

    // ── l'importation : chaque pièce × chaque traitement × chaque angle × chaque palier ──
    const PIECES = [['châle, nom de vente muet', { nom: 'Nuit de velours' }, { analyse: { piece: 'châle bordé de fourrure' } }, /shawl/, true], ['poncho', { nom: 'Poncho imprimé léopard' }, {}, /poncho/, true],
      ['robe à manches cape', { nom: 'Robe à manches cape' }, {}, /dress/, false], ['pantalon', { nom: 'Élégance du soir' }, { analyse: { piece: 'pantalon large' } }, /pants/, false],
      ['ensemble entier', { nom: 'Duo lin', ensemble: { pieces: [{ nom: 'haut' }, { nom: 'jupe' }] } }, {}, /set of 2 matching pieces.*top.*skirt.*keep ALL/, false],
      ['une pièce de l’ensemble', { nom: 'Duo lin', ensemble: { pieces: [{ nom: 'haut' }, { nom: 'jupe' }] } }, { piece: 2 }, /skirt \(jupe\) ONLY/, false]];
    const ANGLE = { face: /FRONT VIEW, exactly the same camera angle/, cote: /SIDE VIEW/, trois_quarts: /THREE-QUARTER VIEW/, dos: /BACK VIEW/ };
    for (const [nom, g, p, type, drape] of PIECES) {
      for (const vue of Object.keys(ANGLE)) for (const palier of ['standard', 'pro', 'ultra']) {
        const x = lotDe(g, p); x.photos[0].studio = { geste: 'fantome', vue, palier };
        const { recu: c, r } = await envoyer(() => I.traiterPhoto(ctx, x, x.photos[0], null)), t = texte(c), q = nom + ' · isoler · ' + vue + ' · ' + palier;
        v(q + ' : part', !!c, r); if (!c) continue;
        v(q + ' : voie qui écoute, palier', c.workflow === 'freeform_image-v1' && c.tier === palier && c.reference_images.length === 1, c);
        v(q + ' : la pièce', type.test(t), t); v(q + ' : l’angle', ANGLE[vue].test(t), t);
        v(q + ' : silhouette, motif, couleur', /SAME SILHOUETTE/.test(t) && /Copy the print/.test(t) && /do NOT neutralize/.test(t) && !/hangs naturally/.test(t), t);
        v(q + ' : pièce drapée dite (et elle seule)', /open DRAPED piece/.test(t) === drape, t);
      }
      for (const vue of ['face', 'dos']) {
        let x = lotDe(g, p); x.photos[0].studio = { geste: 'plat', vue };
        let { recu: c, r } = await envoyer(() => I.traiterPhoto(ctx, x, x.photos[0], null)), t = texte(c);
        v(nom + ' · à plat · ' + vue, !!c && c.workflow === 'image_to_flat_lay-v1' && type.test(t) && /Same shape, proportions/.test(t) && /BACK side/.test(t) === (vue === 'dos') && /DRAPED/.test(t) === drape, c || r);
        x = lotDe(g, p); x.photos[0].studio = { geste: 'humain', vue, correction: 'c'.repeat(390),
          mannequin: { genre: 'homme', age: 52, silhouette: 'ronde', origine: 'moyen_orient', cheveux: 'h'.repeat(80), pose: vue === 'dos' ? 'back' : 'seated', decor: 'plage', expression: 'neutre', extra: 'e'.repeat(240) } };
        ({ recu: c, r } = await envoyer(() => I.traiterPhoto(ctx, x, x.photos[0], null))); t = texte(c);
        v(nom + ' · mannequin virtuel · ' + vue + ' : pièce et fidélité, même tout rempli', !!c && c.workflow === 'product_to_model-v1' && type.test(t.replace(/$/, ' ')) | /set of 2/.test(t) && /EXACT product/.test(t) && /redesign nothing/.test(t), c || r);
        v(nom + ' · mannequin virtuel · ' + vue + ' : les choix', !!c && c.fields.gender === 'Man' && c.fields.age === '52' && /beach/.test(c.fields.seg_scene) && /neutral/.test(t) && (vue === 'dos' ? /Back view/ : /Seated/).test(t) && /curvy/.test(t), c);
      }
    }
    // ── le cadre, le second essai, le Studio et la fiche ──
    for (const [f, att] of [['3:2', '1:1'], ['4:3', '1:1'], ['1:1', '1:1'], ['3:4', '3:4'], ['2:3', '3:4']]) { format = f; const x = lotDe({ nom: 'Poncho' }, {}); x.photos[0].studio = { geste: 'fantome', vue: 'face' };
      const { recu: c } = await envoyer(() => I.traiterPhoto(ctx, x, x.photos[0], null)); v('photo ' + f + ' → cadre ' + att, c && c.ratio === att, c); }
    const corr = I.correctionDe({ controles: [{ cle: 'silhouette', r: 'non', v: { ecart: 49, etroit: true } }, { cle: 'motif', r: 'non' }, { cle: 'fond', r: 'ok' }] });
    for (const geste of ['fantome', 'plat', 'humain']) { const x = lotDe({ nom: 'Poncho' }, {}); x.photos[0].studio = { geste, vue: 'face', mannequin: {}, correction: corr };
      const { recu: c } = await envoyer(() => I.traiterPhoto(ctx, x, x.photos[0], null)); v('second essai · ' + geste + ' : ce qui a été refusé est dit', /REJECTED.*too narrow and too long/.test(texte(c)), texte(c)); }
    for (const defroisser of [true, false]) { const { recu: c, r } = await envoyer(() => ST['studio:traiter'](ctx, { image: IMG, geste: 'fantome', role: 'dos', produitNom: 'Manteau Aurore', defroisser })); v('Studio et fiche · photo du dos : son angle et la pièce', /BACK VIEW/.test(texte(c)) && /coat \(Manteau Aurore\)/.test(texte(c)), c || r); }
    { const { recu: c, r } = await envoyer(() => ST['studio:traiter'](ctx, { image: IMG, geste: 'fantome', role: 'devant', produitNom: 'Manteau Aurore' })); v('Studio · face, sans défroissage : la voie historique dit la pièce et la silhouette', !!c && /coat/.test(texte(c)) && /SAME SILHOUETTE/.test(texte(c)), c || r); }
    { const { recu: c, r } = await envoyer(() => ST['studio:traiter'](ctx, { image: IMG, geste: 'humain', produitNom: 'Jupe Iris', options: { pose: 'standing' } })); v('Studio · mannequin virtuel : la pièce', /skirt/.test(texte(c)), c || r); }
  } catch (e) { v('déroulement', false, String((e && e.stack) || e)); }
  finally { ph.kill(); tu.kill(); tnb.close(); await attendre(300); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {} }
  const f = jp.split('\n').filter((l) => /Fatal|Warning|Parse/.test(l)); if (f.length) { ko++; console.log(f.slice(0, 4).join('\n')); }
  console.log(ko ? '✗ CONSIGNES IA : ' + ko + ' faute(s) sur ' + n : '✓ CONSIGNES IA : ' + n + ' contrôles'); process.exit(ko ? 1 : 0);
})();
