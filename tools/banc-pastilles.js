'use strict';
/* (2026-12-28) LES PASTILLES À PLUSIEURS COULEURS : le nom tapé, la photo lue, l'importation, et l'écriture (pastille + code). */
const P = require('../src/moteur/pastilles'), D = require('../src/moteur/donnees'), C = require('../src/moteur/couleurs'), CLES = require('../src/moteur/cles.json');
const fs = require('fs'), path = require('path');
let n = 0, ko = 0; const dit = (ok, t) => { n++; if (!ok) { ko++; console.log('✗ ' + t); } };
const mag = (o) => { const m = new Map(Object.entries(o)); return { get: (k) => (m.has(k) ? m.get(k) : null), set: (k, v) => m.set(k, v) }; };
const mg = mag({ elg_products: '[]', elg_inv_meta: '{}' });
for (const [t, v] of [['Rouge et blanc', 'rouge et blanc'], ['noir/or', 'noir et or'], ['bleu marine & crème', 'bleu marine et crème'], ['rose, blanc et gris', 'rose, blanc et gris'], ['rouge blanc', 'rouge et blanc'],
  ['Black and White', 'noir et blanc'], ['vert olive et beige', 'vert olive et beige'], ['Rouge / Bleu', 'rouge et bleu'], ['bleu turquoise', null], ['or blanc', null], ['bleu ciel', null], ['vert et licorne', null], ['rouge', null], ['', null]]) {
  const m = P.melange(mg, t); dit((m ? m.nom : null) === v, t + ' → ' + (m && m.nom)); }
dit(D.couleurHex(mg, 'Rouge et blanc') === 'linear-gradient(135deg,' + CLES.COLOR_MAP.rouge + ' 0% 50%,' + CLES.COLOR_MAP.blanc + ' 50% 100%)', 'pastille en deux moitiés, en angle');
dit(D.couleurHex(mg, 'rouge') === CLES.COLOR_MAP.rouge && D.couleurHex(mg, 'licorne') === '#CCC', 'une couleur seule ne change pas');

// la photo : des vêtements dessinés sur fond blanc
const s = require('../src/moteur/images-couleur').COULEURS_LUES;
const groupes = new Function(s.slice(s.indexOf('  const LIN'), s.indexOf('  const im = new Image')) + ';return groupes')();
const photo = (f) => { const W = 240, H = 300, d = new Uint8ClampedArray(W * H * 4).fill(255);
  for (let y = 40; y < 260; y++) for (let x = 50; x < 190; x++) { const c = f(x, y), o = 0.88 + 0.12 * Math.sin(x / 17), i = (y * W + x) * 4; for (let k = 0; k < 3; k++) d[i + k] = c[k] * o; }
  return { width: W, height: H, data: d }; };
const ROUGE = [200, 40, 45], BLANC = [238, 238, 236], NOIR = [28, 28, 30], MARINE = [30, 44, 78], VERT = [70, 160, 80], ANTH = [68, 68, 70];
for (const [t, f, v] of [['rouge uni', () => ROUGE, /^rouge$/], ['noir uni', () => NOIR, /^noir$/], ['anthracite uni', () => ANTH, /^gris (anthracite|foncé)$/], ['rayé rouge et blanc', (x, y) => ((y / 14 | 0) % 2 ? ROUGE : BLANC), /^(rouge et blanc|blanc et rouge)$/],
  ['larges rayures rouge et blanc, sur fond blanc', (x, y) => ((y / 18 | 0) % 2 ? ROUGE : [250, 250, 249]), /^(rouge et blanc|blanc et rouge)$/], ['deux morceaux rouges, un vide entre les deux', (x) => (x > 112 && x < 128 ? [290, 290, 290] : ROUGE), /^rouge$/],
  ['carreaux noir et blanc', (x, y) => (((x / 16 | 0) + (y / 16 | 0)) % 2 ? NOIR : BLANC), /^(noir et blanc|blanc et noir)$/], ['orange à frise noire (teinte de peau)', (x, y) => ((y / 22 | 0) % 3 === 1 ? NOIR : [205, 105, 70]), /^(corail|rouille|orange) et noir$/], ['marine et vert', (x) => (x < 120 ? MARINE : VERT), /^(bleu marine et vert|vert et bleu marine)$/]]) {
  const r = P.lireGroupes(groupes(photo(f))); dit(r && v.test(r.nom), 'photo ' + t + ' → ' + (r && r.nom) + ' ' + JSON.stringify(r && r.parts.slice(0, 4)));
  if (r && / et /.test(r.nom)) dit(/^linear/.test(D.couleurHex(mg, r.nom)), 'le mélange lu a sa pastille : ' + r.nom); }

// de VRAIES photos de la boutique (2026-12-28), à plusieurs couleurs : une seule était nommée
for (const t of JSON.parse(fs.readFileSync(path.join(__dirname, 'pastilles-temoins.json'), 'utf8'))) { const r = P.lireGroupes(t.groupes); dit(r && r.nom === t.nom, 'vraie photo : ' + t.nom + ' → ' + (r && r.nom)); }

// l'importation : le cœur du moteur et le site disent la même chose
const lire = (f) => { const t = fs.readFileSync(f, 'utf8').replace(/\r/g, ''), b = (d, e) => { const i = t.indexOf(d); return t.slice(i, t.indexOf(e, i) + e.length); }; return t.includes("Red and White") ? b('const EN_FR = {', '};') + b('const mapperCouleurs = ', 'inconnues.slice(0, 20) };\n') + '}; return mapperCouleurs;' : ''; };
const noms = Object.keys(CLES.COLOR_MAP).map((nom) => ({ nom }));
for (const f of ['../src/moteur/import-coeur.js', '../../sandriza/assets/js/importfournisseur.js']) { const p = path.join(__dirname, f); if (!fs.existsSync(p)) continue;
  let src = lire(p); src = src.replace(/\};\s*\}; return mapperCouleurs;$/, '}; }; return mapperCouleurs;');
  let map; try { map = new Function('_normal', '_txt', src)((t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), (t, k) => String(t || '').trim().slice(0, k)); } catch (e) { dit(false, f + ' : ' + e.message); continue; }
  for (const [t, v] of [['Red and White', 'rouge et blanc'], ['Black White', 'noir et blanc'], ['Noir/Blanc', 'noir et blanc'], ['Navy & Cream', 'marine et crème'], ['Navy Blue', 'bleu marine'], ['Dark Indigo', 'indigo'], ['Off White', 'blanc cassé'], ['Red', 'rouge']]) {
    const r = map([t], noms).couleurs[0]; dit(r === v, path.basename(p) + ' : ' + t + ' → ' + r); } }

(async () => {
  const envois = [], m2 = mag({ elg_inv_meta: JSON.stringify({ colorCodes: { rouge: 'RO' } }), elg_products: JSON.stringify([{ id: 'a', colors: ['rouge', 'noir et blanc'] }]) });
  const ctx = { magasin: m2, turso: async (op, p) => { envois.push(p); } };
  await P.ecrireMelanges(ctx, ['Rouge et blanc', 'rouge', 'licorne', 'noir et blanc'], null);
  const meta = D.invMeta(m2);
  dit(/^linear/.test(meta.customColors['rouge et blanc'] || '') && /^linear/.test(meta.customColors['noir et blanc'] || '') && Object.keys(meta.customColors).length === 2, 'les deux mélanges sont écrits, rien d’autre');
  dit(meta.colorCodes['rouge et blanc'] === 'RB' && C.code(m2, 'rouge') === 'RO', 'le mélange a son propre code : ' + meta.colorCodes['rouge et blanc']);
  dit(!meta.colorCodes['noir et blanc'], 'une couleur déjà portée par un article garde son code (étiquettes imprimées)');
  dit(envois.map((e) => e.id).join() === 'customColors,colorCodes', 'envoyé au serveur : ' + envois.map((e) => e.id));
  const avant = m2.get('elg_inv_meta'), r = await P.ecrireMelanges({ magasin: m2, turso: async () => { throw new Error('droit_insuffisant'); } }, ['vert et rose'], null);
  dit(r === 0 && m2.get('elg_inv_meta') === avant, 'un refus du serveur remet l’état lu et ne bloque pas la fiche');
  const page = String(require('../src/fenetres/produit').pageProduit({ sombre: true })), i = page.indexOf('var composerMelange = '), g = new Function(page.slice(i, page.indexOf('\n  function melange(', i)) + ';return composerMelange')();
  const x = g('Rouge et blanc', (q) => ({ rouge: '#D32F2F', blanc: '#F5F5F5' })[q] || ''); dit(x && x.nom === 'rouge et blanc', 'la fenêtre porte la même règle');
  console.log(ko ? '✗ ' + ko + ' sur ' + n : '✓ PASTILLES : ' + n + ' vérifications justes'); process.exit(ko ? 1 : 0);
})();
