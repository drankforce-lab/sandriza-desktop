'use strict';
/* Les témoins de l'infolettre : chaque faute DOIT faire rougir le banc newsletter. Le cœur est GÉNÉRÉ
   (newsletter-coeur.js) ; l'environnement (dont l'extraction du texte d'un HTML) est dans domaines/newsletter.js. */
const K = 'src/moteur/newsletter-coeur.js', D = 'src/moteur/domaines/newsletter.js';
module.exports = [
  // l'environnement et les portes
  { ops: 'nl:apercu', nom: 'entités non décodées dans l’aperçu', fichier: D, de: "    return Object.prototype.hasOwnProperty.call(ENT, e) ? ENT[e] : m;", a: '    return m;' },
  { ops: 'nl:apercu', nom: 'balises gardées dans l’aperçu', fichier: D, de: ".replace(/<!--[\\s\\S]*?-->/g, '').replace(/<[^>]*>/g, '')", a: ".replace(/<!--[\\s\\S]*?-->/g, '')" },
  { ops: 'abonnes:liste', nom: 'liste sans le droit', fichier: D, de: "(!(await ctx.droit('newsletter')) ? non('droit') : null)", a: 'null' },
  { ops: 'abonnes:basculer', nom: 'écrire avec la lecture', fichier: D, de: "const DROITS = ['newsletter', 'newsletter:edit', 'newsletter:add', 'promotions:edit'];", a: "const DROITS = ['newsletter', 'newsletter:add', 'promotions:edit'];" },
  { ops: 'nl:epingleDonnees', nom: 'adresse du site sans la page', fichier: D, de: "get origin() { return st.lieu.origin || ''; }", a: "get origin() { return ''; }" },
  // le cœur
  { ops: 'campagnes:ecrire', nom: 'campagne sans sujet', fichier: K, de: "if (!sujet) return { ok: false, motif: 'sujet_requis' };", a: '' },
  { ops: 'campagnes:ecrire', nom: 'texto vide accepté', fichier: K, de: "if ((canal === 'sms' || canal === 'both') && !sms) return { ok: false, motif: 'sms_requis' };", a: '' },
  { ops: 'campagnes:envoyer', nom: 'campagne renvoyée deux fois', fichier: K, de: "if (camp.status === 'sent') return { ok: false, motif: 'deja_envoyee' };", a: '' },
  { ops: 'campagnes:envoyer', nom: 'envoi sans configuration', fichier: K, de: "if ((canal === 'email' || canal === 'both') && !c.apiKey) return { ok: false, motif: 'resend_absent' };", a: '' },
  { ops: 'segments:ecrire', nom: 'segment sans critère', fichier: K, de: "if (!crits.length) return { ok: false, motif: 'aucun_critere' };", a: '' },
  { ops: 'chaines:ecrire', nom: 'chaîne sans étape', fichier: K, de: "if (!brutes.length) return { ok: false, motif: 'aucune_etape' };", a: '' },
  { ops: 'chaines:ecrire', nom: 'étape sans sujet', fichier: K, de: "if (brutes.some((s) => !String((s && s.sujet) || '').trim())) return { ok: false, motif: 'sujet_etape_requis' };", a: '' },
  { ops: 'relance:reglages', nom: 'relance : seuil non borné', fichier: K, de: 'seuil: n(s.seuil, 30, 720, DEF.seuil)', a: 'seuil: n(s.seuil, 1, 720, DEF.seuil)' },
  { ops: 'relance:envoyer', nom: 'relance sans configuration d’envoi', fichier: K, de: "if (!envoiPossible()) return { ok: false, motif: 'resend' };", a: '' },
  { ops: 'newsletter:cfgDonnees', nom: 'la clé sort vers la fenêtre', fichier: K, de: "        apiKey: '', hasKey: !!c.apiKey,", a: "        apiKey: c.apiKey || 'cle', hasKey: !!c.apiKey," },
  { ops: 'relance:donnees', nom: 'relance : droit d’envoyer jamais lu', fichier: D, de: "const DROITS = ['newsletter', 'newsletter:edit', 'newsletter:add', 'promotions:edit'];", a: "const DROITS = ['newsletter', 'promotions:edit'];" },
  { ops: 'nl:apercu', nom: 'aperçu non tronqué', fichier: K, de: "return t.length > 120 ? t.slice(0, 117).trimEnd() + '…' : t;", a: 'return t;' },
  { ops: 'journal:vider', nom: 'journal vidé en lecture seule', fichier: K, de: "if (typeof Staff !== 'undefined' && !Staff.can('newsletter:edit')) return { ok: false, motif: 'droit' };\n    const n = getLogs().length;", a: 'const n = getLogs().length;' },
  { ops: 'journal:liste', nom: 'échecs comptés comme envois', fichier: K, de: "echecs: tous.filter((l) => l.status !== 'sent').length,", a: 'echecs: 0,' },
];
