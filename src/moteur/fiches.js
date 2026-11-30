'use strict';
/* ══ LES FICHES PARTAGÉES DU MOTEUR : commandes, factures, clients (portées de data.js _ecrireFiche, updateOrder,
   updateInvoice, updateUser, verdictEcriture) ══
   La copie locale change d'abord ; le personnel n'envoie QUE les champs touchés (upsert patch, à la version attendue
   quand il y en a une) ; un conflit défait la copie et le DIT ; un refus de droit ou un verrou la défait aussi ; le
   VERDICT de chaque écriture est gardé (verdict(table, id)) pour l'opération qui doit l'attendre. */
const PE = require('./produits-ecriture');
const ECR = require('./ecritures');

const CLE = { orders: 'elg_orders', invoices: 'elg_invoices', users: 'elg_users' };
const lire = (ctx, table) => { try { const v = JSON.parse(ctx.magasin.get(CLE[table])); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const poser = (ctx, table, liste) => ctx.magasin.set(CLE[table], JSON.stringify(liste));
const verdictsDe = (ctx) => ctx.etat.__verdictsFiches || (ctx.etat.__verdictsFiches = {});

// data.js _ecrireFiche
function ecrireFiche(ctx, table, id, data, ligne, libelle, defaire, attendu) {
  let p;
  if (!(ctx.personnel && ctx.personnel())) {
    p = PE.upsert(ctx, table, id, ligne).then(() => true).catch(() => false);
  } else {
    p = PE.upsertPatch(ctx, table, id, data, attendu || null).then((r) => {
      if (r && r.absent) return PE.upsert(ctx, table, id, ligne).then(() => true);
      if (r && r.conflit) {
        if (defaire) defaire('conflit');
        try { ctx.avis('⚠ ' + libelle + ' : déjà modifiée ailleurs (' + (r.champs || []).join(', ') + ') — votre changement n’a PAS été appliqué.', 'warning', 11000); } catch (x) {}
        return false;
      }
      if (r && !r.ok) {
        const m = String(r.erreur || '');
        if (defaire && /droit_insuffisant|lecture_seule|forbidden|record_locked/.test(m)) defaire(m);
        ECR.signalerEchec(ctx, libelle, m);
        return false;
      }
      return !r || r.ok !== false;
    }).catch(() => false);
  }
  verdictsDe(ctx)[table + ':' + id] = p;
  return p;
}
const verdict = (ctx, table, id) => verdictsDe(ctx)[table + ':' + id] || Promise.resolve(true);

// La mise à jour générique (updateInvoice / updateUser) : fusion locale, écriture, défaite sur refus.
function maj(ctx, table, id, data, libelle) {
  const l = lire(ctx, table); const i = l.findIndex((x) => x && x.id === id);
  if (i < 0) return null;
  const avant = l[i];
  l[i] = Object.assign({}, l[i], data); poser(ctx, table, l);
  ecrireFiche(ctx, table, id, data, l[i], libelle, () => {
    const cur = lire(ctx, table); const j = cur.findIndex((x) => x && x.id === id); if (j >= 0) { cur[j] = avant; poser(ctx, table, cur); }
  });
  return l[i];
}

// data.js updateOrder : l'avancement du scan s'efface au départ ; le retour avant la préparation la remet à zéro.
function commandeMaj(ctx, id, data, attendu) {
  const l = lire(ctx, 'orders'); const i = l.findIndex((o) => o && o.id === id);
  if (i < 0) return null;
  const avant = l[i];
  if (data && ['shipped', 'delivered', 'cancelled'].includes(data.status) && avant.verifScan) data = Object.assign({}, data, { verifScan: null });
  if (data && ['pending', 'confirmed'].includes(data.status) && ['preparing', 'verification'].includes(avant.status)) {
    let qui = '';
    try { const s = ctx.staff && ctx.staff(); qui = s ? (s.username || [s.firstName, s.lastName].filter(Boolean).join(' ')) : ''; } catch (e) {}
    data = Object.assign({}, data, { verifScan: null, prepRemise: { par: qui, au: new Date(ctx.maintenant()).toISOString(), de: avant.status } });
  }
  l[i] = Object.assign({}, l[i], data); poser(ctx, 'orders', l);
  const defaire = () => { try { const cur = lire(ctx, 'orders'); const j = cur.findIndex((o) => o && o.id === id); if (j >= 0) { cur[j] = avant; poser(ctx, 'orders', cur); } } catch (e) {} };
  if (ctx.personnel && ctx.personnel()) {
    ecrireFiche(ctx, 'orders', id, data, l[i], 'commande ' + (l[i].orderNumber || id), () => defaire(), attendu);
    return l[i];
  }
  PE.upsert(ctx, 'orders', id, l[i]).catch((e) => { if (String((e && e.message) || e).indexOf('record_locked') >= 0) defaire(); });
  return l[i];
}

module.exports = {
  lire, poser, ecrireFiche, verdict, commandeMaj,
  factureMaj: (ctx, id, data) => maj(ctx, 'invoices', id, data, 'facture'),
  clientMaj: (ctx, id, data) => maj(ctx, 'users', id, data, 'fiche client'),
};
