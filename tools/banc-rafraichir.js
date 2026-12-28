'use strict';
/* (2026-12-28) UNE ÉCRITURE MENÉE PAR LE MOTEUR PRÉVIENT LES FENÊTRES TOUT DE SUITE — on joue le vrai executerOpSite0 et le vrai
   prevenirFenetres de src/main.js. Sans l'avis, les listes attendaient le suivi des collègues (12 s). */
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8').replace(/\r/g, '');
const bloc = (d, f) => { const i = src.indexOf(d); if (i < 0) throw new Error('introuvable : ' + d); return src.slice(i, src.indexOf(f, i) + f.length); };
const code = bloc('const OPS_QUI_CHANGENT_L_INVENTAIRE', '\n]);\n') + bloc('const OPS_QUI_CHANGENT_LE_TABLEAU', '\n]);\n')
  + bloc('function prevenirFenetres(', '\n}\n') + bloc('async function executerOpSite0(', '\n}\n');
let ko = 0; const dire = (ok, t) => { console.log((ok ? '✓ ' : '✗ ') + t); if (!ok) ko++; };
async function jouer(nom, rep, enRoute) {
  const vus = [], t0 = Date.now();
  const E = { vus, moteurReglages() {}, natifAllume: () => true, _OP_LIT: /:lire$/, _executerOpSite0Corps: null, fenetresNatives: new Map(), ancrees: new Map(),
    actualiserFenetres: (l, s) => vus.push({ l, s, t: Date.now() - t0 }), ctxMoteur: () => ({ ouvrir: async () => ({ fermer: async () => {} }) }),
    MOTEUR: { actif: () => true, executer: async (n, a, ctx) => { if (enRoute) ctx.surEcrit(); await new Promise((o) => setTimeout(o, 300)); return rep; } } };
  const f = new Function('E', 'require', 'let _opsSiteEnVol=0,_memEnCharge=false;const {vus,moteurReglages,natifAllume,_OP_LIT,fenetresNatives,ancrees,actualiserFenetres,ctxMoteur,MOTEUR}=E;const _executerOpSite0Corps=null;'
    + code + 'return executerOpSite0;')(E, () => ({ auNomDe: (q, l, g) => g() }));
  const r = await f(nom, [], { id: 7, isDestroyed: () => false }); return { vus, r };
}
(async () => {
  let x = await jouer('produit:enregistrer', { ok: true }, true);
  dire(x.vus.length === 2 && x.vus[0].l.includes('inventaire') && x.vus[0].t < 200, 'fiche enregistrée : l’inventaire est prévenu avant la fin de l’opération (' + (x.vus[0] || {}).t + ' ms), puis à la fin');
  dire(x.r.ok === true && x.vus[0].s && x.vus[0].s.id === 7, 'la réponse passe, et la fenêtre qui a écrit est écartée');
  for (const [n, f] of [['stock:enregistrer', 'inventaire'], ['collection:enregistrer', 'collections'], ['fournisseur:enregistrer', 'fournisseurs'], ['client:ecrire', 'clients'], ['commande:statut', 'tableau']]) {
    x = await jouer(n, { ok: true }); dire(x.vus.length === 1 && x.vus[0].l.includes(f), n + ' → ' + f); }
  x = await jouer('produit:enregistrer', { ok: false }); dire(x.vus.length === 0, 'un refus ne prévient personne');
  x = await jouer('produit:lire', { ok: true }); dire(x.vus.length === 0, 'une lecture ne prévient personne');
  const pe = fs.readFileSync(path.join(__dirname, '../src/moteur/domaines/produit-enregistrer.js'), 'utf8');
  dire((pe.match(/if \(ctx\.surEcrit\) ctx\.surEcrit\(\);\r?\n\s*await coutsRattacher/g) || []).length === 2, 'l’avis part avant le rattachement des coûts');
  process.exit(ko ? 1 : 0);
})();
