'use strict';
/* Scénarios de parité — la configuration (étape 7, sections portables) : chaque section se lit, s'écrit (bornes,
   valeurs nettoyées), se réinitialise ; les refus de droit et du serveur. ⚠ AUCUN SECRET : les « clés » sont des valeurs
   factices qui ne vont qu'au faux serveur ; les gestes qui contactent l'extérieur (tester Square, tester les
   transporteurs, envoyer les invitations VIP) ne sont éprouvés que par le faux serveur ou par leurs refus. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);
const BASE = {
  elg_store_hours: { days: [{ day: 'Lundi', open: '10:00', close: '18:00', closed: false }] },
  elg_footer_cfg: { tagline: 'Mode d’ici', email: 'bonjour@exemple.ca' },
  elg_shipping_config: { international: false, shippingCost: 14.99, freeThreshold: 100 },
  elg_nav_config: [{ id: 'n1', label: 'Robes', href: '#shop?cat=robes', visible: true, children: [] }],
  elg_products: [{ id: 'p1', name: 'Robe Alizé', active: true }],
};
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 29, effets: true, attente: 200 }, extra || {});
const LECTURE = ['config-appearance', 'config-comms', 'config-payments', 'config-shipping', 'config-system', 'payments'];
const RL = { droits: LECTURE };

module.exports = [
  // Heures, pied de page, apparence, marque
  S('config:heures:donnees', 'les heures', []),
  S('config:heures:ecrire', 'des heures (sept jours reconstruits)', [{ days: [{ open: '09:00', close: '17:00' }, { closed: true }, { open: '9h' }] }]),
  S('config:heures:ecrire', 'en lecture seule', [{ days: [] }], RL),
  S('config:footer:donnees', 'le pied de page', []),
  S('config:footer:ecrire', 'nettoyé et borné', [{ tagline: '  Mode d’ici, faite au Québec  ', email: ' info@exemple.ca ', phone: '514-555-0100'.repeat(5) }]),
  S('config:apparence:donnees', 'l’apparence', []),
  S('config:marque:donnees', 'la marque', []),
  S('config:marque:ecrire', 'le nom de la boutique', [{ nom: '  Sandriza  ' }]),
  S('config:marque:reinit', 'les logos par défaut', ['logos']),
  S('config:marque:jeu', 'un jeu de logos inconnu', ['zz']),
  S('config:icones:donnees', 'les icônes', []),
  S('config:icones:supprimer', 'une icône absente', ['zz']),
  // Conformité, taxes, paiements, clés
  S('config:conformite:donnees', 'la conformité', []),
  S('config:conformite:ecrire', 'en lecture seule', [{}], RL),
  S('config:taxes:donnees', 'les taxes', []),
  S('config:taxes:ecrire', 'un nom de taxe', [{ CA: { QC: [{ name: ' TPS ' }] } }]),
  S('config:taxes:reinit', 'les taxes par défaut', []),
  S('config:taxes:reference', 'la référence', []),
  S('config:taxes:revision', 'la révision', []),
  S('config:paiements:donnees', 'les paiements (aucune clé ne ressort)', []),
  S('config:paiements:ecrire', 'en lecture seule', [{}], RL),
  S('config:paiements:options', 'en lecture seule', [{}], RL),
  S('config:paiements:mode', 'un mode inconnu', ['zz']),
  S('config:paiements:tester', 'sans droit', [], { droits: ['orders'] }),
  S('config:cles:donnees', 'les clés (seule leur présence ressort)', []),
  S('config:cles:ecrire', 'vide : rien ne change', [{}]),
  S('config:cles:ecrire', 'un champ laissé vide : la clé enregistrée reste', [{ fal: '  ' }]),
  S('config:cles:ecrire', 'en lecture seule', [{ resend: 'valeur-factice-banc' }], RL),
  S('config:cles:retirer', 'une clé inconnue', ['zz']),
  // Livraison, pays, retours, navigation, transporteurs
  S('config:livraison:donnees', 'la livraison', []),
  S('config:livraison:ecrire', 'des frais', [{ international: true, shippingCost: '12.5', freeThreshold: 'abc', priorityCost: 25 }]),
  S('config:livraison:ecrire', 'le serveur refuse', [{ shippingCost: 10 }], { horloge: HF, serveur: [T('set_config', { error: 'droit_insuffisant' }, 403), OK] }),
  S('config:pays:donnees', 'les pays', []),
  S('config:pays:relire', 'relire', []),
  S('config:pays:exclure', 'exclure la France', ['FR', false]),
  S('config:retours:donnees', 'les retours', []),
  S('config:retours:ecrire', 'la politique', [{ jours: 30, fraisClient: true }]),
  S('config:nav:donnees', 'la navigation', []),
  S('config:nav:ecrire', 'des entrées bornées', [[{ id: 'n1', label: 'Robes et jupes très longues pour l’été', href: '#shop?cat=robes', visible: true, children: [{ label: 'Maxi et longues pour les soirées d’été', href: '#shop?q=maxi' }] }]]),
  S('config:nav:ecrire', 'pas une liste', ['zz']),
  S('config:nav:reinit', 'par défaut', []),
  S('config:transporteurs:donnees', 'les transporteurs', []),
  S('config:transporteurs:ecrire', 'en lecture seule', [{}], RL),
  S('config:transporteurs:reessayer', 'réessayer', []),
  S('config:transporteurs:tester', 'sans droit', [], { droits: ['orders'] }),
  // Modèles, mannequins, gabarits, logothèque, analytique
  S('config:modeles:donnees', 'les modèles', []),
  S('config:modeles:ecrire', 'une vue inconnue', [{ view: 'zz', url: 'https://photos.sandriza.com/m.webp' }]),
  S('config:modeles:retirer', 'une vue inconnue', ['zz']),
  S('config:mannequins:donnees', 'les mannequins', []),
  S('config:mannequins:ajouter', 'sans image', [{ nom: 'Léa' }]),
  S('config:mannequins:retirer', 'introuvable', ['zz']),
  S('config:gabarits:donnees', 'les gabarits', []),
  S('config:gabarits:ecrire', 'un gabarit sans nom', [{ nom: ' ' }]),
  S('config:gabarits:copier', 'introuvable', ['zz']),
  S('config:gabarits:supprimer', 'introuvable', ['zz']),
  S('config:gabarits:attributions', 'en lecture seule', [{}], RL),
  S('config:logotheque:donnees', 'la logothèque', []),
  S('config:logotheque:ajouter', 'sans image', [{ nom: 'X' }]),
  S('config:logotheque:renommer', 'introuvable', [{ id: 'zz', nom: 'Y' }]),
  S('config:logotheque:retirer', 'introuvable', ['zz']),
  S('config:analytics:donnees', 'l’analytique', []),
  S('config:analytics:ecrire', 'un identifiant mal formé', [{ ga4: 'pas-un-id' }]),
  // Base de données, boutique préparée, saisons, VIP
  S('config:bd:donnees', 'la base (lecture)', []),
  S('config:bt:acces', 'l’accès à la boutique préparée', [], { serveur: [T('bt', { ok: true, acces: { motDePasse: false, ips: [] } }), OK] }),
  S('config:bt:accesEcrire', 'en lecture seule', [{}], RL),
  S('config:bt:copie', 'une étape inconnue', ['zz', {}]),
  S('config:bt:journal', 'le journal', [0], { serveur: [T('bt', { ok: true, journal: [] }), OK] }),
  S('config:bt:verrou', 'un verrou inconnu', ['zz', {}]),
  // la publication de la boutique de test (le serveur fait le travail ; une étape, ses paramètres bornés)
  S('config:bt:sync', 'analyser', ['analyser', {}], { serveur: [T('bt', { ok: true, differences: [{ tbl: 'products', cle: 'p1', choix: 'test' }] }), OK] }),
  S('config:bt:sync', 'publier un élément', ['envoyer', { tbl: 'products', cle: 'p1', choix: 'test', lot: 'x'.repeat(60) }], { serveur: [T('bt', { ok: true, envoyes: 1 }), OK] }),
  S('config:bt:sync', 'une publication nommée et planifiée', ['planifier', { nom: 'Hiver', quand: 1798000000, elements: [{ tbl: 'products', cle: 'p1', choix: 'test', titre: 'Robe' }] }], { serveur: [T('bt', { ok: true, planifiee: true }), OK] }),
  S('config:bt:sync', 'le serveur refuse', ['envoyer', { tbl: 'products', cle: 'p1' }], { serveur: [T('bt', { error: 'verrou_production' }, 423), OK] }),
  S('config:saisons:deposer', 'pas une vidéo', ['data:text/plain;base64,QUJD']),
  S('config:vip:donnees', 'le VIP', []),
  S('config:vip:ecrire', 'des bornes', [{ actif: true, titre: '  Accès privé  ', rabaisPct: 95 }]),
  S('config:vip:envoyer', 'en lecture seule', [], RL),
  // l'apparence (thèmes : la valeur au serveur) et un fichier de la marque (le logo lu tel quel, le même fichier des deux côtés)
  ...(() => { const LOGO = 'assets/marque/nouveau/svg/logo-sandriza-fr.svg';
    const F = { [LOGO]: 'data:image/svg+xml;base64,' + require('fs').readFileSync(require('path').resolve(__dirname, '..', '..', '..', 'Sandriza', LOGO)).toString('base64') };
    const RA = { droits: ['config-appearance'] };
    return [
      S('config:apparence:ecrire', 'le thème de l’administration', [{ adm: 'ocean' }], { observer: ['elg_adm_theme'] }),
      S('config:apparence:ecrire', 'un thème inconnu', [{ adm: 'arc-en-ciel' }]),
      S('config:apparence:ecrire', 'rien à écrire', [{}]),
      S('config:apparence:ecrire', 'en lecture seule', [{ adm: 'ocean' }], RA),
      S('config:apparence:ecrire', 'le serveur refuse', [{ adm: 'violet' }], { serveur: [T('set_config', { error: 'droit_insuffisant' }, 403), OK], observer: ['elg_adm_theme'] }),
      S('config:marque:fichier', 'le logo vectoriel', [LOGO], { fichiers: F }),
      S('config:marque:fichier', 'un fichier hors de la liste', ['assets/js/data.js'], { fichiers: F }),
    ]; })(),
  // l'aperçu de l'en-tête animé : la page lit email-gif.php en binaire ; le même GIF, à la même adresse, des deux côtés
  ...(() => { const Q = 'email-gif.php?h1=112233&h2=445566&tc=ffffff&brand=SANDRIZA&sub=Infolettre&w=600&h=150&v=3';
    const GIF = { [Q]: 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==' };
    const P = { h1: '#112233', h2: '#445566', tc: '#ffffff', brand: 'SANDRIZA', sub: 'Infolettre' };
    return [
      S('config:gabarits:gifApercu', 'l’en-tête animé', [P], { fichiers: GIF }),
      S('config:gabarits:gifApercu', 'sans droit', [P], { fichiers: GIF, droits: ['orders'] }),
    ]; })(),
  // les icônes : réduites et détourées dans la page d'images (canevas), déposées au stockage ; le .ico multi-résolution
  ...(() => { const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFUlEQVR4nGP8z8Dwn4GBgYmBgYEBAB0JAgD3wHJ8AAAAAElFTkSuQmCC';
    const R2 = { fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/logos/2026/coeur.png' } };
    const IC = Object.assign({}, BASE, { elg_custom_icons: [{ id: 'ic1', tag: 'coeur', label: 'Cœur', dataUrl: PNG }] });
    const RA = { droits: ['config-appearance'] };
    return [
      S('config:icones:ajouter', 'une icône', [{ nom: 'Étoile filante', image: PNG }], { serveur: [R2, OK], observer: ['elg_custom_icons'], attente: 600 }),
      S('config:icones:ajouter', 'une icône détourée', [{ nom: 'Lune', image: PNG, retirerFond: true }], { serveur: [R2, OK], observer: ['elg_custom_icons'], attente: 600 }),
      S('config:icones:ajouter', 'nom requis', [{ nom: '  ', image: PNG }]),
      S('config:icones:ajouter', 'pas une image', [{ nom: 'Texte', image: 'data:text/plain;base64,QQ==' }]),
      S('config:icones:ajouter', 'en lecture seule', [{ nom: 'Lune', image: PNG }], RA),
      S('config:icones:ico', 'le .ico d’une icône', ['ic1'], { base: IC }),
      S('config:icones:ico', 'introuvable', ['zz'], { base: IC }),
      S('config:icones:convertir', 'une image en .ico', [{ nom: 'Mon logo', image: PNG }]),
      S('config:icones:convertir', 'pas une image', [{ nom: 'x', image: 'https://exemple.ca/a.png' }]),
    ]; })(),
  // la base de données (droit système) : tester, pousser la mémoire, migrer les images en base64 vers le stockage, le
  // stockage — et RESTAURER en lecture seule seulement (une restauration réussie recharge la page du banc)
  ...(() => { const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFUlEQVR4nGP8z8Dwn4GBgYmBgYEBAB0JAgD3wHJ8AAAAAElFTkSuQmCC';
    const RS = { droits: ['config-system'] };
    const MIG = Object.assign({}, BASE, { elg_products: [{ id: 'p1', name: 'Robe', image: PNG, additionalImages: { a: 'https://photos.sandriza.com/products/x.webp' } }, { id: 'p2', name: 'Jupe', image: 'https://photos.sandriza.com/products/j.webp' }] });
    return [
      S('config:bd:tester', 'la connexion répond', [], { serveur: [T('test', { ok: true, tables: 12 }), OK] }),
      S('config:bd:tester', 'la connexion échoue', [], { serveur: [T('test', { error: 'panne' }, 500), OK] }),
      S('config:bd:pousser', 'la mémoire poussée', [], { serveur: [T('push_all', { ok: true }), OK] }),
      S('config:bd:pousser', 'en lecture seule', [], RS),
      S('config:bd:restaurer', 'en lecture seule', [], RS),
      S('config:bd:stockage', 'le stockage', [], { serveur: [{ fichier: 'storage-stats.php', json: { ok: true, turso: { octets: 1200000 }, r2: { octets: 54000000, dossiers: { products: 40000000 } } } }, OK] }),
      S('config:bd:stockage', 'refusé', [], { serveur: [{ fichier: 'storage-stats.php', json: { ok: false } }, OK] }),
      S('config:bd:migrer', 'une image en base64 vers le stockage', [], { base: MIG, serveur: [{ fichier: 'r2-upload.php', json: { ok: true, url: 'https://photos.sandriza.com/products/2026/p1.png' } }, OK], observer: ['elg_products'], attente: 600 }),
      S('config:bd:migrer', 'en lecture seule', [], Object.assign({ base: MIG }, RS)),
    ]; })(),
];
