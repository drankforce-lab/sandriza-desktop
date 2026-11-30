'use strict';
/* Les témoins des clients : chaque faute DOIT faire rougir le banc clients. Le cœur est GÉNÉRÉ (clients-coeur.js) et
   clientele.js repris mot pour mot ; l'environnement et les portes sont dans domaines/clients.js. */
const K = 'src/moteur/clients-coeur.js', D = 'src/moteur/domaines/clients.js', V = 'src/moteur/clientele.js';
module.exports = [
  // l'environnement et les portes
  { ops: 'client:lire', nom: 'mesures du client exposées', fichier: D, de: "note: String(u.noteInterne || ''),", a: "note: String(u.noteInterne || ''), mesures: u.mesures || null," },
  { ops: 'client:lire', nom: 'commandes annulées dans le profil', fichier: D, de: "const cmds = (A.DB.getOrders() || []).filter((o) => o && o.status !== 'cancelled'", a: "const cmds = (A.DB.getOrders() || []).filter((o) => o" },
  { ops: 'client:note', nom: 'note sans limite', fichier: D, de: ".replace(/\\s+$/, '').slice(0, 500);", a: ".replace(/\\s+$/, '');" },
  { ops: 'client:ecrire', nom: 'écrire sans le verrou', fichier: D, de: "    const g = await tenir(ctx, id); if (g) return g;   // le MÊME verrou que l'écran du site\n", a: '' },
  { ops: 'client:ecrire', nom: 'avis du mot de passe non envoyé', fichier: D, de: 'return c.effets.avisMdpClient(u); };', a: 'return true; };' },
  { ops: 'client:purger', nom: 'purge avec une commande au courriel', fichier: D, de: "const nb = A.DB.getOrders().filter((o) => o.userId === u.id || (ce && o.shipping && nc(o.shipping.email) === ce)).length;", a: 'const nb = A.DB.getOrders().filter((o) => o.userId === u.id).length;' },
  { ops: 'client:purger', nom: 'retiré du poste avant le serveur', fichier: D, de: "      await ECR.fiable(ctx, 'remove', { table: 'users', id: u.id }, 'table users').catch((e) => { if (ECR.estVerrou(e)) ECR.avisVerrou(ctx, 'users', e); throw e; });\n      A.DB.saveUsers(A.DB.getUsers().filter((x) => x.id !== u.id));",
    a: "      A.DB.saveUsers(A.DB.getUsers().filter((x) => x.id !== u.id));\n      await ECR.fiable(ctx, 'remove', { table: 'users', id: u.id }, 'table users').catch((e) => { if (ECR.estVerrou(e)) ECR.avisVerrou(ctx, 'users', e); throw e; });" },
  { ops: 'client:corbeille', nom: 'corbeille sans customers:delete', fichier: D, de: "  'client:corbeille': async (ctx, id) => {\n    if (!(await ctx.session())) return non('session');\n    if (!(await ctx.droit('customers:delete'))) return non('droit');", a: "  'client:corbeille': async (ctx, id) => {\n    if (!(await ctx.session())) return non('session');" },
  // le cœur
  { ops: 'clients:liste', nom: 'les supprimés parmi les actifs', fichier: K, de: 'const active = all.filter(u => !u.deleted && u.active);', a: 'const active = all.filter(u => u.active);' },
  { ops: 'clients:liste', nom: 'recherche sans le courriel', fichier: K, de: "const shown = q ? pool.filter(u => (u.firstName + ' ' + u.lastName + ' ' + u.email).toLowerCase().includes(q)) : pool;", a: "const shown = q ? pool.filter(u => (u.firstName + ' ' + u.lastName).toLowerCase().includes(q)) : pool;" },
  { ops: 'clients:liste', nom: 'achats par courriel oubliés', fichier: K, de: 'const cmds = (allOrders || []).filter(o => o.userId === u.id || (o.shipping && o.shipping.email === u.email));', a: 'const cmds = (allOrders || []).filter(o => o.userId === u.id);' },
  { ops: 'clients:liste', nom: 'seuil VIP déplacé', fichier: K, de: ": (totalSpent >= 500 || orderCount >= 5)   ? 'vip'", a: ": (totalSpent >= 5000 || orderCount >= 5)   ? 'vip'" },
  { ops: 'client:lire', nom: 'purgeable malgré des commandes', fichier: K, de: 'purgeable: !!u.deleted && orders.length === 0,', a: 'purgeable: !!u.deleted,' },
  { ops: 'client:ecrire', nom: 'courriel d’un compte supprimé réutilisable', fichier: K, de: 'const dup = DB.getUsers().find(x => x.email.toLowerCase() === email && x.id !== id);', a: 'const dup = DB.getUsers().find(x => !x.deleted && x.email.toLowerCase() === email && x.id !== id);' },
  { ops: 'client:ecrire', nom: 'téléphone non validé', fichier: K, de: "if (phone && typeof Phone !== 'undefined' && !Phone.isValid(phone)) return { ok: false, motif: 'tel_invalide' };", a: '' },
  { ops: 'client:ecrire', nom: 'mot de passe à 6', fichier: K, de: "if (newPw && newPw.length < 8) return { ok: false, motif: 'mdp_court' };", a: "if (newPw && newPw.length < 6) return { ok: false, motif: 'mdp_court' };" },
  { ops: 'client:ecrire', nom: '« enregistrée » sans le serveur', fichier: K, de: "if (DB.verdictEcriture && !(await DB.verdictEcriture('users', id))) return", a: 'if (false) return' },
  { ops: 'client:ecrire', nom: 'échecs de connexion gardés', fichier: K, de: "RateLimit.clearFailures('customer_login', email);", a: '' },
  { ops: 'client:ecrire', nom: 'mot de passe en clair gardé', fichier: K, de: 'delete users[i].password;', a: '' },
  { ops: 'client:corbeille', nom: 'corbeille sans date', fichier: K, de: 'const softDeleteUser = (id) => updateUser(id, { deleted: true,  deletedAt: new Date().toISOString() });', a: 'const softDeleteUser = (id) => updateUser(id, { deleted: true });' },
  { ops: 'client:vue360', nom: 'vue 360 : commandes d’essai comptées', fichier: V, de: "filter((o) => o && !o.essai && (o.userId === u.id || est(o)))", a: "filter((o) => o && (o.userId === u.id || est(o)))" },
];
