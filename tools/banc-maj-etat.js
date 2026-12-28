'use strict';
/* BANC (2026-12-28) : « Vous êtes à jour » reste affiché tant qu'aucune version n'est annoncée — et seulement après une vérification
   réussie. Rejoue les vraies fonctions de src/main.js. Aucun navigateur. node tools/banc-maj-etat.js */
const s = require('fs').readFileSync(require('path').join(__dirname, '../src/main.js'), 'utf8').replace(/\r\n/g, '\n');
const pris = (re) => { const m = re.exec(s); if (!m) throw new Error('introuvable : ' + re); return m[0]; };
const code = pris(/let _majEtape = null;/) + '\n' + pris(/let _correctifPret = null;\n/) + pris(/let _majAJour = false;\nconst majEtat = [\s\S]*?\n\};/)
  + '\n' + pris(/const _majVerifCorrectifs = async[\s\S]*?\n\};/)
  + '\nconst rien = () => { ' + pris(/_majAJour = true; if \(_majEtape !== 'verif'\) majEtat\(null\);/) + ' };'
  + '\nreturn { majEtat, verif: _majVerifCorrectifs, rien, trouvee: () => { _majAJour = false; majEtat({ etape: "disponible", version: "9.9" }); }, correctif: (c) => { _correctifPret = c; majEtat(null); } };';
let ko = 0; const dire = (o, t) => { if (!o) ko++; console.log((o ? '  ok ' : '  ✗  ') + t); };
const monter = (canal) => { const vus = [], minuteurs = [];
  const f = new Function('siteWC', 'versCadre', 'versionVue', '_canalCorrectifs', 'proposerCorrectif', '_correctifDemande', 'setTimeout', code)(
    () => null, (c, e) => vus.push(e), () => '9.4.45', canal, async () => {}, false, (g) => minuteurs.push(g));
  return Object.assign(f, { vu: () => { const e = vus[vus.length - 1]; return e ? e.etape : null; }, plusTard: () => minuteurs.splice(0).forEach((g) => g()) }); };
(async () => {
  let m = monter({ chercher: async () => ({}) });
  m.majEtat(null); dire(m.vu() === null, 'avant toute vérification : rien n’est affirmé');
  m.rien(); dire(m.vu() === 'ajour', 'vérification du démarrage sans nouveauté : « Vous êtes à jour »');
  m.majEtat({ etape: 'verif' }); await m.verif(); m.plusTard(); dire(m.vu() === 'ajour', 'vérification demandée : le message reste après dix secondes');
  m.trouvee(); dire(m.vu() === 'disponible', 'une version trouvée remplace le message');
  m.majEtat(null); dire(m.vu() === null, 'et il ne revient pas tant qu’elle attend');
  m = monter({ chercher: async () => ({}) }); m.rien(); m.correctif({ version: '9.4.46' }); dire(m.vu() === 'disponible', 'un correctif prêt remplace le message');
  m = monter({ chercher: async () => ({ erreur: 'x' }) }); m.rien(); await m.verif(); dire(m.vu() === 'injoignable', 'serveur injoignable : dit');
  m.plusTard(); dire(m.vu() === null, 'puis la barre se vide, sans affirmer qu’on est à jour');
  process.exitCode = ko ? 1 : 0;
})();
