'use strict';
/* ══ LE MOTEUR NATIF (chantier « application 100 % autonome », décidé le 2026-11-29) ══════════════════════════════════
   Sa décision : « l'application ne doit plus passer aucunement par le web, elle doit être 100 % autonome » — réécriture
   complète, « avec vérification granulaire de chaque action et fonctionnalité, et sauvegarde aussi ».
   Plan et avancement : .claude/memory/project_application_autonome.md (dépôt du site).

   AUJOURD'HUI les 820 opérations s'exécutent dans la page cachée adm.sandriza.com (SzPont.executer, via
   executerOpSite0 dans main.js). Ce module les reprend UNE PAR UNE :
     · une opération présente ici ET non renvoyée à l'ancien moteur (réglage du poste « moteurRetour ») s'exécute ici ;
     · toutes les autres continuent de passer par la page — rien ne casse pendant la migration ;
     · aucune opération n'entre ici sans son banc de PARITÉ vert (tools/banc-parite-moteur.js) : la même opération,
       ancien et nouveau moteur, mêmes réponses du serveur → même résultat ET mêmes appels au serveur.

   Une opération native reçoit (ctx, ...args). `ctx` (voir contexte.js) donne : session(), droit(perm), turso(op, params),
   post(fichier, corps), et siteRafraichir(tables) tant que des opérations vivent encore dans la page (son miroir local
   doit voir ce que le moteur a écrit). */

const OPS = Object.create(null);
let _retour = new Set();

const { non } = require('./outils');

function enregistrer(domaine) {
  for (const [nom, f] of Object.entries(domaine || {})) {
    if (typeof f !== 'function') throw new Error('moteur : ' + nom + ' n\'est pas une fonction');
    if (OPS[nom]) throw new Error('moteur : ' + nom + ' enregistrée deux fois');
    OPS[nom] = f;
  }
}

/** L'interrupteur de retour : les opérations listées repartent par l'ancien moteur (la page), sans relivrer. */
function retour(liste) { _retour = new Set((Array.isArray(liste) ? liste : []).map(String)); }

/* DEUX NIVEAUX. « migrée » = écrite ici ET prouvée au banc de parité. « basculée » = réellement exécutée ici dans
   l'application (bascule.js). Une opération qui lit le MAGASIN de données (le miroir local) n'est basculée qu'une fois
   le chargement natif de ce magasin porté et prouvé à son tour : migrer n'est pas basculer. */
const BASCULE = require('./bascule');
const a = (nom) => typeof OPS[nom] === 'function';
/* L'ESSAI SUR LA BOUTIQUE DE TEST (étape 3 de la méthode) : des opérations migrées, actives sur CE poste seulement, et
   seulement quand l'application est sur la boutique de test (main.js ne passe la liste qu'en environnement « test »).
   Rien de livré : la production garde bascule.js. */
let _essai = new Set();
function essai(liste) { _essai = new Set((Array.isArray(liste) ? liste : []).map(String)); }
/* NATIF SEULEMENT (étape 8.3) : des opérations que le moteur ne peut tenir QUE sans la page du site — les verrous que les
   fenêtres prennent : avec la page vivante, ses verrous et ceux du moteur se croiseraient. Actives quand main.js a dit
   « mode natif » (natif(true)), jamais par l'essai ni par la bascule. */
const NATIF_SEUL = new Set(['memoire:suivre', 'verrou:prendre', 'verrou:rendre', 'imprimantes:choisir', 'tableau:ouvrir']);
let _natif = false;
function natif(v) { _natif = !!v; }
const actif = (nom) => a(nom) && (NATIF_SEUL.has(String(nom)) ? _natif : (BASCULE.has(String(nom)) || _essai.has(String(nom)))) && !_retour.has(String(nom));
const liste = () => Object.keys(OPS).sort();

/* SzPont.executer, à l'identique : une opération d'ÉCRITURE ouvre son journal ; son « ok » ne sort que si toutes ses
   écritures ont été prises par le serveur (ecritures.js). Une exception rend « erreur », comme la page. */
const ECR = require('./ecritures');
const AUT = require('./auteur');
// Un refus nomme l'autre personne quand le serveur la connaît (auteur.js) ; la demande à part, en mode natif seulement.
const executer = (nom, args, ctx) => AUT.suivre(async () => AUT.completer(await executer0(nom, args, ctx), args,
  _natif && ctx && ctx.turso ? (ids) => ctx.turso('suivi_auteur', { ids }) : null));
async function executer0(nom, args, ctx) {
  const f = OPS[nom];
  if (!f) return non('operation_inconnue');
  const garder = ECR.garderVerdict(nom);
  const journal = [];
  const c = Object.assign(Object.create(ctx), { journalEcritures: journal });
  try { if (ctx.magasin) require('./donnees').majCategories(ctx.magasin); } catch (e) { /* la liste d'avant reste */ }
  let r;
  try { r = await f(c, ...(Array.isArray(args) ? args : [])); }
  catch (e) { return non('erreur'); }
  if (garder && r && r.ok === true) {
    let v = { ok: true, refus: '' };
    try { v = await ECR.verdicts(journal); } catch (e) { v = { ok: false, refus: '' }; }
    if (!v.ok) return { ok: false, motif: 'echec', detail: v.refus || 'le serveur a refusé ou n’a pas confirmé l’enregistrement — vérifiez avant de recommencer' };
  }
  return r;
}

// Les domaines migrés (un fichier par domaine, dans l'ordre du plan).
enregistrer(require('./domaines/config'));
enregistrer(require('./domaines/produit'));
enregistrer(require('./domaines/produit-enregistrer'));
enregistrer(require('./domaines/apercu'));   // (2026-12-01) l'aperçu d'une fiche produit (carte et page, styles du site)
enregistrer(require('./domaines/produit-decrire'));
enregistrer(require('./domaines/produit-photos'));
enregistrer(require('./domaines/produit-refaire'));   // (2026-12-29) les photos d'une fiche repassées aux contrôles de l'importation
enregistrer(require('./domaines/stock'));
enregistrer(require('./domaines/invmeta'));
enregistrer(require('./domaines/transfert'));
enregistrer(require('./domaines/fibres'));
enregistrer(require('./domaines/photos'));
enregistrer(require('./domaines/studio'));
enregistrer(require('./domaines/cabine'));
enregistrer(require('./domaines/imagesboutique'));
enregistrer(require('./domaines/generations'));
enregistrer(require('./domaines/atelier'));
enregistrer(require('./domaines/photos-suite'));
enregistrer(require('./domaines/caisse'));
enregistrer(require('./domaines/commandes'));
enregistrer(require('./domaines/expedition'));
enregistrer(require('./domaines/retours'));
enregistrer(require('./domaines/paiements'));
enregistrer(require('./domaines/cartescadeaux'));
enregistrer(require('./domaines/banque'));
enregistrer(require('./domaines/compta'));
enregistrer(require('./domaines/vente'));
enregistrer(require('./domaines/factures'));
enregistrer(require('./domaines/clients'));
enregistrer(require('./domaines/fidelisation'));
enregistrer(require('./domaines/promotions'));
enregistrer(require('./domaines/promoprint'));
enregistrer(require('./domaines/newsletter'));
enregistrer(require('./domaines/reco'));
enregistrer(require('./domaines/avis'));
enregistrer(require('./domaines/sociaux'));
enregistrer(require('./domaines/analytique'));
enregistrer(require('./domaines/moderation'));
enregistrer(require('./domaines/chat'));
enregistrer(require('./domaines/messagerie'));
enregistrer(require('./domaines/occasions'));
enregistrer(require('./domaines/rappels'));
enregistrer(require('./domaines/journal'));
enregistrer(require('./domaines/securite'));
enregistrer(require('./domaines/employes'));
enregistrer(require('./domaines/profil'));
enregistrer(require('./domaines/gestion'));
enregistrer(require('./domaines/achats'));
enregistrer(require('./domaines/import'));
enregistrer(require('./domaines/import-photos'));
enregistrer(require('./domaines/import-photos-studio'));
enregistrer(require('./domaines/import-photos-fiche'));
enregistrer(require('./domaines/import-photos-publier'));  // (2026-12-07) lot 4 : rendu, vérification, création, revérification en ligne, résumé    // (2026-12-07) lot 3 : la fiche construite et validée   // (2026-12-07) lot 2 : le Studio à sa demande, le contrôle de qualité   // (2026-12-07) l'importation de photos : dépôt, analyse, regroupement
enregistrer(require('./domaines/configuration'));
enregistrer(require('./domaines/pages'));
enregistrer(require('./domaines/catalogue'));
enregistrer(require('./domaines/finances'));
enregistrer(require('./domaines/divers'));
enregistrer(require('./domaines/poste'));
enregistrer(require('./domaines/sauvegarde'));
enregistrer(require('./domaines/langue'));
enregistrer(require('./domaines/memoire'));
enregistrer(require('./domaines/connexion'));
enregistrer(require('./domaines/impression'));
enregistrer(require('./domaines/verrou'));
enregistrer(require('./domaines/reglages'));
enregistrer(require('./domaines/impotdoc'));
enregistrer(require('./domaines/petits'));

module.exports = { enregistrer, retour, essai, natif, NATIF_SEUL, a, actif, liste, executer, non, basculees: () => [...BASCULE].filter(a).sort() };
