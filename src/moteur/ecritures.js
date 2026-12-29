'use strict';
/* ══ LES ÉCRITURES FIABLES DU MOTEUR (portées de assets/js/data.js et de SzPont.executer, pont.js) ══════════════════
   Mise au jour par le banc de parité le 2026-11-29 : écrire le brouillon d'une fiche POUSSE la clé au serveur
   (elg_pf_draft ↔ pf_draft), et l'opération ÉCHOUE si le serveur ne confirme pas. Trois mécanismes du site, ici à l'identique :
     1. l'appel fiable (_reliableCall0) : un second essai 0,9 s après une panne passagère — jamais après un refus de
        droit, un verrou, un refus nommé ou un 413 lisible ;
     2. le VERDICT de chaque écriture (_reliableCall / _jvNoter) : vrai, le texte lisible d'un refus, ou faux — noté dans
        le journal de l'opération en cours (ctx.journalEcritures) ;
     3. l'opération qui attend ses verdicts (SzPont.executer + _OP_VERDICT/_OP_LECTURE/_OP_EFFET) : un « ok » ne sort
        que si TOUTES ses écritures ont été prises par le serveur.
   Et la clé SYNCHRONISÉE du magasin (le remplacement de localStorage.setItem) : écrite, puis poussée par set_config,
   sauf les clés que le serveur tient entrée par entrée (SANS_BLOC) ; un refus de DROIT remet la valeur d'avant. */
const CLES = require('./cles.json');

const msg = (e) => String((e && e.message) || e);
const estDroit = (e) => /droit_insuffisant|lecture_seule|forbidden|gc_par_serveur|argent_par_entree/.test(msg(e));
const estVerrou = (e) => msg(e).indexOf('record_locked') >= 0;
const estRefus = (e) => {
  const m = msg(e);
  return m.indexOf('last_superadmin') >= 0 || m.indexOf('password_reused') >= 0 || m.indexOf('staff_droit') >= 0
    || m.indexOf('photos_nip_') >= 0
    || m === 'numero_pris' || m === 'id_existe' || m === 'sku_pris'
    || m === 'cabine_requise'
    || m === 'conflit' || m === 'conflict' || m === 'fiche_supprimee' || m === 'entree_supprimee'
    || m === 'modele_modifie' || m === 'modele_absent';
};
// data.js refusLisible — les textes du site, mot pour mot.
const refusLisible = (e) => {
  const d = (e && e.data) || {}, code = d.error || String((e && e.message) || '');
  if (code === 'plafond_atteint') return d.message || ('La liste « ' + (d.cle || '?') + ' » est pleine (' + (d.plafond || '?') + ' entrées) : rien n’a été ajouté ni effacé. Faites le ménage des anciennes entrées, puis recommencez.');
  if (d.fusion || code === 'conflict') return 'Information modifiée par un autre utilisateur. Rouvrez la fiche et reprenez votre changement.';
  if (code === 'fiche_supprimee' || code === 'entree_supprimee') return 'Fiche supprimée par un autre utilisateur.';
  if (code === 'conflit') return 'Liste modifiée par un autre utilisateur. Réessayez.';
  if (code === 'numero_pris') return 'Ce numéro venait d’être attribué ailleurs : rien n’a été écrasé. Recommencez.';
  if (code === 'id_existe') return 'Cet identifiant existe déjà : la fiche existante n’a pas été remplacée.';
  if (code === 'cabine_requise') return d.motif === 'essayages_manquants'
    ? 'La cabine d’essayage de cet article n’est pas prête : préparez-la dans la fiche (étape Photos), puis enregistrez. Rien n’a été enregistré.'
    : 'La cabine d’essayage est obligatoire pour cet article : la face et le dos doivent être des photos « sans mannequin » faites au Studio. Rien n’a été enregistré.';
  if (code === 'sku_pris') return 'Le SKU ' + (d.sku || '') + ' est déjà porté par un autre article' + (d.libre ? ' (premier libre : ' + d.libre + ')' : '') + ' : rien n’a été enregistré.';
  return '';
};
const JV_HORS = new Set(['sync_seq', 'product_history']);
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));

// data.js _notifyDroit / _notifySyncFailure : les avis du site, mot pour mot, avec leur anti-répétition (8 s, 15 s).
function avisDroit(ctx, libelle) {
  const t = ctx.maintenant(), e = ctx.etat; if (t >= (e.dernierAvisDroit || 0) && t - (e.dernierAvisDroit || 0) < 8000) return; e.dernierAvisDroit = t;
  if (ctx.avis) ctx.avis('⛔ Refusé par le serveur (' + libelle + ') : votre rôle ne permet pas cette modification. Rien n’a été enregistré.', 'error', 11000);
}
function avisPanne(ctx, libelle) {
  const t = ctx.maintenant(), e = ctx.etat;
  // La caisse hors ligne a constaté la coupure (window.__szCaisseHorsLigne) : ses écritures (commandes, factures,
  // numéros) sont gardées dans sa file — l'alerte se tait le temps de la coupure, pour elles seulement.
  if ((e.__szCaisseHorsLigne || 0) > t && /order|invoice|commande|facture|seq/i.test(String(libelle || ''))) return;
  if (t >= (e.dernierAvisPanne || 0) && t - (e.dernierAvisPanne || 0) < 15000) return; e.dernierAvisPanne = t; // une heure qui RECULE ne fait pas taire l'alerte (data.js)
  if (!ctx.personnel || !ctx.personnel()) return;
  if (ctx.avis) ctx.avis('⚠ Sauvegarde dans le nuage échouée (' + libelle + ') — vos changements récents ne sont PAS à l\'abri. Vérifiez la connexion ou reconnectez-vous.', 'error', 13000);
}
// data.js _notifyLocked : la fiche est prise par un collègue (mot pour mot).
function avisVerrou(ctx, table, e) {
  const quoi = { orders: 'Cette commande', refunds: 'Ce remboursement', users: 'Cette fiche client',
    products: 'Ce produit', invoices: 'Cette facture', store_credits: 'Ce crédit' }[table] || 'Cet enregistrement';
  if (ctx.avis) ctx.avis('🔒 ' + quoi + ' : ouvert par un autre utilisateur. Modification non enregistrée. '
    + 'Réessayez dans un moment.', 'warning', 11000);
}
// data.js signalerEchec : l'avis d'un lot dont des écritures n'ont pas été confirmées (droit, ou panne ; jamais un verrou).
function signalerEchec(ctx, libelle, motif) {
  const e = { message: String(motif || '') };
  if (estDroit(e)) avisDroit(ctx, libelle); else if (!estVerrou(e)) avisPanne(ctx, libelle);
}
// (2026-12-29) main.js fermerSessionNatif : pendant la fermeture, l'entrée d'audit ne part pas si le serveur a déjà fermé la
// session ('morte'), et son échec n'alerte jamais : la personne s'en va, aucune donnée n'est en jeu.
const auditFermeture = (ctx, op, params) => (op === 'config_list_upsert' && params && params.key === 'audit_logs' && ctx.etat && ctx.etat.__szFermeture) || '';
async function fiable0(ctx, op, params, libelle) {
  const fin = auditFermeture(ctx, op, params);
  if (fin === 'morte') return { ok: true, ignore: true };
  try { return await ctx.turso(op, params); }
  catch (e1) {
    if (estDroit(e1)) { avisDroit(ctx, libelle); throw e1; }
    if (estVerrou(e1) || estRefus(e1)) throw e1;
    if (e1 && e1.status === 413 && refusLisible(e1)) { if (ctx.avis) ctx.avis('⛔ ' + refusLisible(e1), 'error', 13000); throw e1; }
    await attendre(900);
    try { return await ctx.turso(op, params); }
    catch (e2) {
      if (estVerrou(e2) || estRefus(e2)) throw e2;
      if (!fin) avisPanne(ctx, libelle); throw e2;
    }
  }
}
/** data.js _reliableCall : l'écriture, et son verdict noté au journal de l'opération en cours.
    `libelle` : ce que l'avis nomme (« table products », « configuration : pf_draft », « stock »…). */
function fiable(ctx, op, params, libelle) {
  const p = fiable0(ctx, op, params, libelle);
  if (!JV_HORS.has(op) && Array.isArray(ctx.journalEcritures)) ctx.journalEcritures.push(p.then(() => true, (e) => refusLisible(e) || false));
  return p;
}

// La clé du magasin → la clé du serveur (l'inverse de _CFG_MAP), comme _lsToTurso.
const LS_VERS_SERVEUR = {};
Object.entries(CLES.CFG_MAP).forEach(([tk, lsk]) => { LS_VERS_SERVEUR[lsk] = tk; });
const SANS_BLOC = new Set(CLES.SANS_BLOC);

/** Le remplacement de localStorage.setItem (data.js) : écrire, puis pousser la clé synchronisée. */
function ecrireCle(ctx, cle, valeur) {
  const tk = LS_VERS_SERVEUR[cle];
  const avant = tk ? ctx.magasin.get(cle) : null;
  ctx.magasin.set(cle, String(valeur));   // le stockage garde du TEXTE (localStorage)…
  if (!tk || SANS_BLOC.has(tk)) return;
  // …mais le serveur reçoit la valeur TELLE QUE l'appelant l'a donnée (data.js : TursoDB.setConfig(tk, value)) — un
  // nombre reste un nombre (promo.js pose elg_pr_seq en nombre).
  // data.js _verdictsCfg : le verdict de CHAQUE clé est retenu — un écran l'attend par TursoDB.verdictConfig(clé)
  const v = fiable(ctx, 'set_config', { key: tk, value: valeur }, 'configuration : ' + tk).then(() => true).catch((e) => {
    if (/droit_insuffisant|lecture_seule|forbidden/.test(msg(e))) { if (avant === null) ctx.magasin.del(cle); else ctx.magasin.set(cle, avant); }
    return false;
  });
  if (ctx.etat) (ctx.etat.__verdictsCfg || (ctx.etat.__verdictsCfg = {}))[cle] = v;
}
/** data.js TursoDB.verdictConfig : le verdict de la dernière écriture de cette clé (vrai si aucune). */
const verdictConfig = (ctx, cle) => ((ctx.etat && ctx.etat.__verdictsCfg) || {})[cle] || Promise.resolve(true);

// SzPont.executer : quelles opérations attendent le verdict de leurs écritures.
const OP_LECTURE = new RegExp(CLES.OP_LECTURE), OP_EFFET = new RegExp(CLES.OP_EFFET), OP_VERDICT = new Set(CLES.OP_VERDICT);
const garderVerdict = (nom) => OP_VERDICT.has(nom) || (!OP_LECTURE.test(nom) && !OP_EFFET.test(nom));
async function verdicts(ps) {
  if (!ps.length) return { ok: true, refus: '' };
  const rs = await Promise.all(ps.map((p) => Promise.resolve(p).catch(() => false)));
  return { ok: rs.every((v) => v === true), refus: rs.find((v) => typeof v === 'string' && v) || '' };
}

module.exports = { fiable, ecrireCle, verdictConfig, signalerEchec, avisVerrou, refusLisible, estDroit, estVerrou, estRefus, garderVerdict, verdicts, LS_VERS_SERVEUR };
