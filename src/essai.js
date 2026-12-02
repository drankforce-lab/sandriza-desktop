'use strict';
/* ══ L'APPLICATION D'ESSAI DU MODE NATIF (2026-12-02, sa demande : « pourquoi pas simplement me créer une autre version de
   l'application indépendante ») ══
   Une construction « essai natif » (workflow Construire, case essai_natif → tools/essai-preparer.js) porte un AUTRE nom et un
   AUTRE identifiant : elle s'installe À CÔTÉ de l'application normale, avec son propre dossier de données, et dépose ici
   src/essai-natif.json. Quand ce fichier existe :
     · les réglages renvoient d'office la boutique de TEST, le mode natif et le cadre natif (reglages.js) ;
     · la mise à jour automatique est COUPÉE (main.js checkForUpdates) — elle installerait l'application normale par-dessus.
   Sans ce fichier (toute construction normale), rien ne change. */
let essai = null;
try { essai = require('./essai-natif.json'); } catch (e) { essai = null; }
module.exports = { essai, actif: !!essai, reglages: (essai && essai.reglages) || {} };
