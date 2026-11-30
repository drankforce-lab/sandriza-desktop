'use strict';
/* Les témoins des cartes-cadeaux : chaque faute DOIT faire rougir le banc cartescadeaux. */
const D = 'src/moteur/domaines/cartescadeaux.js';
module.exports = [
  { ops: 'cartescadeaux:liste', nom: 'les plus anciennes d’abord', fichier: D, de: '.sort((a, b) => new Date(b.purchasedAt) - new Date(a.purchasedAt));', a: '.sort((a, b) => new Date(a.purchasedAt) - new Date(b.purchasedAt));' },
  { ops: 'cartescadeaux:liste', nom: 'cartes utilisées en circulation', fichier: D, de: "const actives = tout.filter((g) => g.status === 'active');", a: "const actives = tout.filter((g) => g.status !== 'expired');" },
  { ops: 'cartescadeaux:liste', nom: 'tuiles sur la page seulement', fichier: D, de: "    const toutes = d.cartes || [], comptes = { '': toutes.length };", a: "    const toutes = (d.cartes || []).slice(0, 1), comptes = { '': toutes.length };" },
  { ops: 'cartescadeaux:liste', nom: 'recherche sans le courriel', fichier: D, de: 'SD.qTient(f.q, g.code, g.destinataire, g.courriel, g.expediteur)', a: 'SD.qTient(f.q, g.code, g.destinataire, g.expediteur)' },
  { ops: 'cartescadeaux:liste', nom: 'supprimer permis par la modification', fichier: D, de: "peutSupprimer: !!(await ctx.droit('giftcards:delete'))", a: "peutSupprimer: !!(await ctx.droit('giftcards:edit'))" },
  { ops: 'cartescadeaux:lire', nom: 'date « at » du serveur ignorée', fichier: D, de: "const t = new Date(x.at || x.date || x.createdAt || '');", a: "const t = new Date(x.date || x.createdAt || '');" },
  { ops: 'cartescadeaux:lire', nom: '« Invalid Date » montré', fichier: D, de: "return isNaN(t.getTime()) ? '' : t.toLocaleDateString('fr-CA');", a: "return t.toLocaleDateString('fr-CA');" },
  { ops: 'cartescadeaux:creer', nom: 'carte à moins de 1 $', fichier: D, de: "        if (!amt || amt < 1) r = { ok: false, motif: 'montant' };", a: "        if (!amt) r = { ok: false, motif: 'montant' };" },
  { ops: 'cartescadeaux:creer', nom: 'courriel non vérifié', fichier: D, de: "!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(mail)", a: '!mail' },
  { ops: 'cartescadeaux:creer', nom: 'montant non arrondi au cent', fichier: D, de: 'amount: Math.round(amt * 100) / 100,', a: 'amount: amt,' },
  { ops: 'cartescadeaux:creer', nom: 'expéditeur vide au lieu de la marque', fichier: D, de: "senderName: String(s.expediteur || '').trim() || marque(ctx.magasin),", a: "senderName: String(s.expediteur || '').trim()," },
  { ops: 'cartescadeaux:creer', nom: 'refus pris pour une carte', fichier: D, de: "          else if (!rep || !rep.ok || !rep.card) r = { ok: false, motif: 'nuage'", a: "          else if (!rep) r = { ok: false, motif: 'nuage'" },
  { ops: 'cartescadeaux:creer', nom: 'créer avec la lecture', fichier: D, de: "      if (!(await ctx.droit('giftcards:edit'))) r = { ok: false, motif: 'droit' };", a: "      if (false) r = { ok: false, motif: 'droit' };" },
  { ops: 'cartescadeaux:activer', nom: 'refus : carte activée quand même', fichier: D, de: "    if (!ok) { l[i] = avant; poser(ctx, l); return { ok: false, motif: 'echec', detail: 'le serveur n’a pas activé la carte' }; }", a: '' },
  { ops: 'cartescadeaux:activer', nom: 'jeton d’activation gardé', fichier: D, de: "l[i].status = 'active'; l[i].activationToken = null;", a: "l[i].status = 'active';" },
  { ops: 'cartescadeaux:supprimer', nom: 'retirée avant le oui', fichier: D, de: "    if (!ok) return { ok: false, motif: 'echec' };\n    poser(ctx, cartes(ctx.magasin).filter((g) => g.id !== gc.id));", a: "    poser(ctx, cartes(ctx.magasin).filter((g) => g.id !== gc.id));\n    if (!ok) return { ok: false, motif: 'echec' };" },
  { ops: 'cartescadeaux:supprimer', nom: 'supprimer avec la modification', fichier: D, de: "    if (!(await ctx.droit('giftcards:delete'))) return non('droit');\n    const gc", a: "    if (!(await ctx.droit('giftcards:edit'))) return non('droit');\n    const gc" },
  { ops: 'cartescadeaux:recompense', nom: 'pourcentage non borné', fichier: D, de: "      if (type === 'percent' && value > 90) return { ok: false, motif: 'pct_max' };\n", a: '' },
  { ops: 'cartescadeaux:recompense', nom: 'montant fixe non arrondi', fichier: D, de: "      if (type === 'fixed') value = Math.round(value * 100) / 100;\n", a: '' },
  { ops: 'cartescadeaux:recompense', nom: 'récompense non synchronisée', fichier: D, de: "      ECR.ecrireCle(ctx, RECOMP, JSON.stringify(", a: "      ctx.magasin.set(RECOMP, JSON.stringify(" },
];
