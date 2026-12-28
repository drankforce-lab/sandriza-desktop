'use strict';
/* Les témoins de la sécurité des accès : chaque faute DOIT faire rougir le banc securite. Le cœur est GÉNÉRÉ
   (securite-coeur.js). Ce sont les gardes qui protègent les comptes : aucune ne doit pouvoir tomber en silence. */
const K = 'src/moteur/securite-coeur.js';
module.exports = [
  { ops: 'securite:compte:supprimer', nom: 'suppression de son propre compte', fichier: K, de: "if (me && s.id === me.id) return { ok:false, motif:'refus', detail:'Vous ne pouvez pas supprimer votre propre compte.' };", a: '' },
  { ops: 'securite:compte:supprimer', nom: 'dernier administrateur général supprimé', fichier: K, de: "if (s.role === 'superadmin' && users.filter(u => u.role==='superadmin' && u.active).length <= 1)", a: 'if (false)' },
  { ops: 'securite:compte:actif', nom: 'réécriture sans changement', fichier: K, de: 'if (!!s.active === vise) return { ok:true, active: vise };', a: '' },
  { ops: 'securite:compte:actif', nom: 'désactivation de son propre compte', fichier: K, de: '      if (me && s.id === me.id) {', a: '      if (false) {' },
  { ops: 'securite:geo:ecrire', nom: 'aucun pays permis', fichier: K, de: "allowedCountries: pays.length ? pays : ['CA'],", a: 'allowedCountries: pays,' },
  { ops: 'securite:geo:ecrire', nom: 'codes de pays non normalisés', fichier: K, de: ".map(s => String(s || '').trim().toUpperCase()).filter(Boolean);", a: '.map(s => String(s || \'\')).filter(Boolean);' },
  { ops: 'securite:inactivite:ecrire', nom: 'champ vidé : défaut au lieu du réglage', fichier: K, de: 'staffDays: _secBorne(d.staffDays, 30, 730, c0.staffDays || 180),', a: 'staffDays: _secBorne(d.staffDays, 30, 730, 180),' },
  { ops: 'securite:pwpolicy:ecrire', nom: 'historique des mots de passe non borné', fichier: K, de: 'historyCount: _secBorne(d.historyCount, 0, 24, 5),', a: 'historyCount: parseInt(d.historyCount, 10) || 5,' },
  { ops: 'gardien:deverrouiller', nom: 'déverrouiller son propre compte', fichier: K, de: "if (me && String(me.id) === String(uid)) return Promise.resolve({ ok:false, motif:'soi' });", a: '' },
];
