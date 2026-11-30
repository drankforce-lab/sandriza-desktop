'use strict';
/* ══ BANC : LE CONTEXTE DU MOTEUR DANS L'APPLICATION (src/moteur/contexte.js) RESPECTE LE CONTRAT DU BANC DE PARITÉ ══
   Le banc de parité fabrique son PROPRE contexte : un écart du contexte de l'application (un membre absent, une
   signature différente) ne s'y voit pas — et l'opération échoue dans l'application seulement. Constaté le 2026-11-30 :
   `aleaOctets` attendait une LONGUEUR là où le moteur passe un TABLEAU à remplir (comme crypto.getRandomValues) ; une
   création de produit aurait échoué sur la boutique de test. Ce banc ouvre le vrai contexte devant une fausse page et
   éprouve chaque membre dont le moteur se sert. Sans navigateur, sans réseau. */
const path = require('path');
const assert = require('assert');
const C = require(path.join(__dirname, '..', 'src', 'moteur', 'contexte.js'));

const ls = { elg_products: JSON.stringify([{ id: 'p1', name: 'Robe' }]), sz_generations: '[]' };
const ecrits = [];
const fausseWC = {
  executeJavaScript: async (code) => {
    if (code.indexOf('localStorage.length') >= 0) return { ls: Object.assign({}, ls), staff: { firstName: 'Bobby', lastName: 'Banc', email: 'b@x.ca' } };
    if (code.indexOf('Staff.getSession') >= 0) return { token: 'jeton', id: 's1', firstName: 'Bobby', lastName: 'Banc' };
    if (code.indexOf('Staff.can') >= 0) return true;
    if (code.indexOf('setLocalOnly') >= 0) { ecrits.push(code); return true; }
    return null;
  },
  session: { fetch: async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) }) },
};
const ctxApp = C.creer({ siteWC: () => fausseWC, appUrl: () => 'https://admtest.sandriza.com/', BrowserWindow: function () { throw new Error('pas de fenêtre au banc'); } });

const fautes = [];
const verifier = async (nom, f) => { try { await f(); console.log('  ✓ ' + nom); } catch (e) { fautes.push(nom); console.log('  ✗ ' + nom + ' — ' + (e && e.message)); } };

(async () => {
  const ctx = await ctxApp.ouvrir();
  // Les membres dont le moteur se sert (grep ctx.* dans src/moteur) — tous présents.
  const membres = ['session', 'droit', 'jeton', 'magasin', 'etat', 'verrous', 'images', 'effets', 'maintenant', 'aleatoire', 'aleaOctets',
    'personnel', 'acteurNom', 'turso', 'post', 'avis', 'generations', 'siteRafraichir', 'fermer'];
  await verifier('tous les membres du contrat sont là', () => { const m = membres.filter((k) => !(k in ctx)); assert.deepStrictEqual(m, []); });
  await verifier('aleaOctets REMPLIT le tableau reçu (Uint8Array)', () => { const t = new Uint8Array(16); const r = ctx.aleaOctets(t); assert.strictEqual(r, t); assert.ok(t.some((x) => x !== 0)); });
  await verifier('aleaOctets REMPLIT le tableau reçu (Uint32Array)', () => { const t = new Uint32Array(12); const r = ctx.aleaOctets(t); assert.strictEqual(r.length, 12); assert.ok(r instanceof Uint32Array); });
  await verifier('maintenant() est un nombre de millisecondes', () => { const t = ctx.maintenant(); assert.ok(Number.isFinite(t) && Math.abs(t - Date.now()) < 5000); });
  await verifier('aleatoire() est dans [0, 1)', () => { const x = ctx.aleatoire(); assert.ok(x >= 0 && x < 1); });
  await verifier('personnel() et acteurNom() sont synchrones', () => { assert.strictEqual(ctx.personnel(), true); assert.strictEqual(ctx.acteurNom(), 'Bobby Banc'); });
  await verifier('le magasin est la copie du stockage de la page', () => { assert.strictEqual(JSON.parse(ctx.magasin.get('elg_products'))[0].id, 'p1'); });
  await verifier('une écriture du magasin est reposée dans la page', async () => { ctx.magasin.set('elg_x', '1'); await ctx.fermer(); assert.ok(ecrits.some((c) => c.indexOf('elg_x') >= 0)); });
  await verifier('l’état est PARTAGÉ d’une opération à l’autre', async () => { ctx.etat.marque = 42; const c2 = await ctxApp.ouvrir(); assert.strictEqual(c2.etat.marque, 42); });
  await verifier('les verrous sont partagés', async () => { const c2 = await ctxApp.ouvrir(); assert.strictEqual(c2.verrous, ctx.verrous); });
  await verifier('session() et droit() répondent', async () => { assert.strictEqual((await ctx.session()).token, 'jeton'); assert.strictEqual(await ctx.droit('products'), true); });
  await verifier('turso() part par la liaison serveur', async () => { assert.deepStrictEqual(await ctx.turso('ping', {}), { ok: true }); });
  await verifier('post() rend { httpOk, status, json, illisible }', async () => { const r = await ctx.post('x.php', {}); assert.deepStrictEqual(Object.keys(r).sort(), ['httpOk', 'illisible', 'json', 'status']); });
  await verifier('generations() lit le stockage de la page', async () => { assert.deepStrictEqual(await ctx.generations(), []); });
  const effets = ['traduire', 'attacherOrigines', 'photosLiees', 'importFinaliser', 'grosPlanRanger', 'courrielsRetourStock', 'imprimer', 'ouvrirFenetre', 'retirerPhotoApresProduit', 'agentEtiquettes', 'voeuInventaire', 'prefEcrire', 'journalPersonnel', 'agentPrevol', 'agentImprimer'];
  await verifier('tous les effets du contrat sont là', () => { const m = effets.filter((k) => typeof ctx.effets[k] !== 'function'); assert.deepStrictEqual(m, []); });
  const imgs = ['compresser', 'versJpeg', 'retirerFond', 'partTransparente', 'poserFond', 'zoneTissu', 'gpRecadrer', 'gpFinir', 'teinter', 'normaliser', 'vignette'];
  await verifier('toutes les routines d’image du contrat sont là', () => { const m = imgs.filter((k) => typeof ctx.images[k] !== 'function'); assert.deepStrictEqual(m, []); });
  console.log(fautes.length ? '✗ CONTEXTE : ' + fautes.length + ' faute(s)' : '✓ CONTEXTE : le contexte de l’application respecte le contrat du banc');
  process.exit(fautes.length ? 1 : 0);
})();
