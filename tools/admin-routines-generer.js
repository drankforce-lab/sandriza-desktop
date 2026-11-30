'use strict';
/* ══ LES ROUTINES DE PAGE TIRÉES D'ADMIN.JS (générateur) ══
   Certaines fonctions du site ne vivent que dans la fermeture d'admin.js (non exportées) et dépendent de la page
   (l'infolettre : gabarits et envoi par le relais Resend). En attendant leur migration (étape 5), le moteur les exécute
   DANS LA PAGE, copiées TELLES QUELLES — jamais réécrites à la main. Relancer quand admin.js change :
     node tools/admin-routines-generer.js [chemin du site]
   Sortie : src/moteur/admin-routines.js — une routine par geste, « async function (...args) » autonome. */
const fs = require('fs');
const path = require('path');
const SITE = process.argv[2] || path.join(__dirname, '..', '..', 'Sandriza');
const ADMIN = fs.readFileSync(path.join(SITE, 'assets', 'js', 'admin.js'), 'utf8');

const lireSite = (f) => fs.readFileSync(path.join(SITE, 'assets', 'js', f), 'utf8');
// Une routine peut venir d'un autre fichier du site (`fichier`) : sa définition de premier niveau (deux espaces).
const extraire = (nom, fichier) => (fichier ? require('./extraire-def')(lireSite(fichier), nom, fichier, '  ') : require('./extraire-def')(ADMIN, nom, 'admin.js'));

const ROUTINES = {
  // admin.js _sendStoreCreditEmail : le courriel « un crédit boutique vous a été émis » (après un remboursement en crédit)
  // admin.js _buildReturnLabelPdf : l'étiquette de retour « maison » (PDF jsPDF, dans la langue du client) — rend une data URL
  RETOUR_PDF: { args: ['r', 'order', 'carrierKey', 'lang'], defs: ['CARRIERS', '_jsPDFPromise', '_ensureJsPDF', '_getReturnAddress', '_buildReturnLabelPdf'], appel: '_buildReturnLabelPdf(r, order, carrierKey, lang)' },
  // admin.js _sendCustPwChangedNotice : l'avis « votre mot de passe a été modifié » (fiche client, changement par le personnel)
  AVIS_MDP_CLIENT: { args: ['u'], defs: ['_sendCustPwChangedNotice'], appel: '_sendCustPwChangedNotice(u)' },
  // staff.js _fetchIP : l'adresse IP du poste (ipapi.co, repli ipify) — demandée PAR LA PAGE, comme son journal d'audit
  IP_POSTE: { fichier: 'staff.js', args: [], avant: 'let _ipCache = null;', defs: ['_fetchIP'], appel: '_fetchIP()' },
  // pont.js bcVoeu : le vœu d'onglet des bons de commande (window._bcVoeu, partagé entre les fenêtres) — la session est
  // vérifiée par le moteur avant
  BC_VOEU: { fichier: 'pont.js', args: ['v'], avant: 'const _session = () => true; const _non = (motif) => ({ ok: false, motif });', defs: ['bcVoeu'], appel: 'bcVoeu(v)' },
  // admin.js _sendSupportReplyEmail : le courriel « nous avons répondu à votre demande » (messagerie clients) — rend vrai s'il est parti
  COURRIEL_BILLET: { args: ['tk'], defs: ['_e', '_sendSupportReplyEmail'], appel: '_sendSupportReplyEmail(tk)' },
  COURRIEL_CREDIT: { args: ['credit', 'to', 'name', 'orderRef'], defs: ['_e', '_storeCreditEmailBlock', '_sendStoreCreditEmail'], appel: '_sendStoreCreditEmail(credit, to, name, orderRef)' },
};

let sortie = "'use strict';\n/* GÉNÉRÉ par tools/admin-routines-generer.js depuis admin.js — NE PAS MODIFIER À LA MAIN. */\nmodule.exports = {\n";
for (const [nom, r] of Object.entries(ROUTINES)) {
  const corps = (r.avant ? r.avant + '\n' : '') + r.defs.map((d) => extraire(d, r.fichier)).join('\n');
  const src = 'async function (' + r.args.join(', ') + ') {\n' + corps + '\nreturn ' + r.appel + ';\n}';
  try { new Function('return (' + src + ')'); } catch (e) { throw new Error('la routine ' + nom + ' ne se compile pas : ' + e.message); }
  sortie += '  ' + nom + ': ' + JSON.stringify(src) + ',\n';
}
sortie += '};\n';
fs.writeFileSync(path.join(__dirname, '..', 'src', 'moteur', 'admin-routines.js'), sortie);
console.log('✓ admin-routines.js : ' + Object.keys(ROUTINES).join(', '));
