'use strict';
/* ══ LE DOMAINE DIVERS (étape 7) — le reste de l'administration ══
   RIEN N'EST RÉÉCRIT : divers-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/divers.js) depuis pont.js (les portes)
   et ce qu'elles emploient (admin.js, secondevie.js, assistante.js, cart.js…). La téléphonie et l'assistante passent par le
   serveur ; une adresse externe (les suggestions d'adresse : Mapbox, Nominatim) est demandée par la page.
   RESTENT À LA PAGE : décrire et enregistrer une collection, ouvrir l'assistante ; la session, les imprimantes, les
   étiquettes, la traduction automatique. La mécanique « temps réel » de la page reste la sienne. */
module.exports = require('../porte-pont').domaine('divers', (env) => require('../divers-coeur')(env), {
  'incidents:donnees': 'incidentsDonnees',
  'incidents:ecrire': 'incidentEcrire',
  'incidents:supprimer': 'incidentSupprimer',
  'collection:contexte': 'collectionContexte',
  'collection:lire': 'collectionLire',
  'tel:ia:journal': 'telIaJournal',
  'tel:resume': 'telResume',
  'tel:sms:envoyer': 'telSmsEnvoyer',
  'tel:sms:lu': 'telSmsLu',
  'tel:sms:suppr': 'telSmsSuppr',
  'tel:sms:page': 'telSmsPage',
  'tel:vm:lu': 'telVmLu',
  'tel:vm:suppr': 'telVmSuppr',
  'assistante:demander': 'assistanteDemander',
  'courriels:exemples': 'courrielsExemples',
  'brouillon:lire': 'brouillonLire',
  'brouillon:ecrire': 'brouillonEcrire',
  'brouillon:jeter': 'brouillonJeter',
  'nip:etat': 'nipEtat',
  'nip:ecrire': 'nipEcrire',
  'nip:retirer': 'nipRetirer',
  'produits:liste': 'produitsListe',
  'produits:ouvrir': 'produitsOuvrir',
  'produits:nouveau': 'produitsNouveau',
  'collections:liste': 'collectionsListe',
  'collections:ouvrir': 'collectionsOuvrir',
  'collections:nouvelle': 'collectionsNouvelle',
  'codesbarres:liste': 'codesbarresListe',
  'codesbarres:produit': 'codesbarresProduit',
  'stats:ga': 'statsGa',
  'stats:telephonie': 'statsTelephonie',
  'archives:liste': 'archivesListe',
  'archives:reactiver': 'archivesReactiver',
  'archives:ouvrir': 'archivesOuvrir',
  'secondevie:donnees': 'secondeVieDonnees',
  'secondevie:traiter': 'secondeVieTraiter',
  'secondevie:regler': 'secondeVieRegler',
  'recherche:partout': 'recherchePartout',
  'produits:lot': 'produitsLot',
  'veilleur:annonces': 'veilleurAnnonces',
  'verrous:liste': 'verrousListe',
  'adresse:suggerer': 'adresseSuggerer',
  'ui:repli': 'uiRepli',
  // (2026-12-01) enregistrer une collection : verrou du moteur, image au stockage, publication sociale et chaîne d'infolettre
  'collection:enregistrer': 'collectionEnregistrer',
  // le nom et le rôle de la personne connectée (la session du personnel)
  'identite': 'identite',
}, (env) => {
  const fx = () => env.C().effets || {};
  return {
    // pont.js verrouPrendre : la fiche tenue par le moteur (verrou au serveur), même verdict { ok, obtenu, parQui }
    verrouPrendre: async (portee, id) => env.C().verrous.prendre(env.C(), String(portee || ''), String(id || '')),
    _rafraichirSiSection: (l) => { if (fx().rafraichirSections) fx().rafraichirSections(l); },
    _lockRenewStop: (...a) => { if (fx().appelPage) fx().appelPage('Admin', '_lockRenewStop', a).catch(() => {}); },
    // social.js triggerPattern (« nouvelle collection ») et Lang.autoTranslate : les effets du moteur, comme ailleurs
    Social: { triggerPattern: (type, c) => { if (fx().social) fx().social(type, c); } },
    Lang: { autoTranslate: (t) => (fx().traduireTexte ? fx().traduireTexte(t) : Promise.resolve('')) },
  };
});
