'use strict';
/* Les témoins de la facturation : chaque faute DOIT faire rougir le banc factures. Le cœur est GÉNÉRÉ
   (facturation-coeur.js, de billing.js et data.js) ; l'environnement et les portes sont dans domaines/factures.js. */
const K = 'src/moteur/facturation-coeur.js', D = 'src/moteur/domaines/factures.js';
module.exports = [
  // l'environnement et les portes
  { ops: 'factures:liste', nom: 'en retard selon l’heure du système', fichier: D, de: "new Date(i.dueDate) < new Date(maint)) ? 'overdue'", a: "new Date(i.dueDate) < new Date(0)) ? 'overdue'" },
  { ops: 'factures:liste', nom: 'archivées listées', fichier: D, de: "const lignes = factures(ctx.magasin).filter((i) => !i.archived)", a: 'const lignes = factures(ctx.magasin).filter(() => true)' },
  { ops: 'factures:liste', nom: 'recherche sans le courriel', fichier: D, de: "+ String(r.client) + ' ' + String(r.courriel || '')).toLowerCase()", a: "+ String(r.client)).toLowerCase()" },
  { ops: 'factures:liste', nom: 'la liste sans le droit « billing »', fichier: D, de: "(!((await cmdDroit(ctx)) || (await ctx.droit('billing'))) ? non('droit') : null)", a: "(!(await cmdDroit(ctx)) ? non('droit') : null)" },
  { ops: 'factures:clients', nom: 'plus de 20 clients', fichier: D, de: 'return { ok: true, clients: l.slice(0, 20), total: l.length };', a: 'return { ok: true, clients: l, total: l.length };' },
  { ops: 'factures:payer', nom: 'droit d’encaisser lu ailleurs', fichier: D, de: "const DROITS = ['billing:edit', 'billing:delete'];", a: "const DROITS = ['billing', 'billing:delete'];" },
  { ops: 'factures:payer', nom: 'verdict du serveur non attendu', fichier: D, de: 'verdictEcriture: (table, id) => F.verdict(C(), table, id)', a: 'verdictEcriture: () => true' },
  { ops: 'factures:supprimer', nom: 'facture retirée du poste seulement', fichier: D, de: "remove: (table, id) => ECR.fiable(C(), 'remove', { table, id }, 'table ' + table)", a: 'remove: () => Promise.resolve(true)' },
  { ops: 'factures:ouvrir', nom: 'mauvaise fenêtre', fichier: D, de: "const r = await ouvrir(ctx, 'facture', inv.id);", a: "const r = await ouvrir(ctx, 'commande', inv.id);" },
  { ops: 'facture:imprimer', nom: 'imprimer sans droit', fichier: D, de: "  'facture:imprimer': async (ctx, invId) => {\n    const g = await lecture(ctx); if (g) return g;", a: "  'facture:imprimer': async (ctx, invId) => {" },
  // le cœur
  { ops: 'factures:liste', nom: 'les annulées dans le total', fichier: K, de: "total: invoices.reduce((s, i) => s + (i.status !== 'cancelled' ? i.total : 0), 0),", a: 'total: invoices.reduce((s, i) => s + i.total, 0),' },
  { ops: 'factures:liste', nom: 'l’âge des comptes décalé', fichier: K, de: "const k = j <= 0 ? 'courant' : j <= 30 ? 'j30' : j <= 60 ? 'j60' : 'plus';", a: "const k = j <= 0 ? 'courant' : j <= 60 ? 'j30' : 'plus';" },
  { ops: 'factures:liste', nom: 'démonstration non encaissée', fichier: K, de: "encaisse: invoices.filter(i => i.status === 'paid' || i.status === 'demo')", a: "encaisse: invoices.filter(i => i.status === 'paid')" },
  { ops: 'factures:clients', nom: 'le personnel parmi les clients', fichier: K, de: "clients: DB.getUsers().filter(u => u.role === 'customer')", a: 'clients: DB.getUsers().filter(u => true)' },
  { ops: 'factures:payer', nom: '« payée » sans le serveur', fichier: K, de: "if (DB.verdictEcriture && !(await DB.verdictEcriture('invoices', invId))) return", a: "if (false) return" },
  { ops: 'factures:supprimer', nom: 'points gagnés gardés', fichier: K, de: "if (_cmd && _cmd.userId && typeof TursoDB !== 'undefined' && TursoDB.pointsSupprimer) {", a: 'if (false) {' },
  { ops: 'factures:supprimer', nom: 'le lien d’une autre facture effacé', fichier: K, de: 'if (oi >= 0 && orders[oi].invoiceId === id) {', a: 'if (oi >= 0) {' },
  { ops: 'factures:supprimer', nom: 'supprimer sans billing:delete', fichier: K, de: "if (typeof Staff !== 'undefined' && !Staff.can('billing:delete')) return", a: "if (false) return" },
];
