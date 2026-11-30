'use strict';
/* ══ LE REMBOURSEMENT PAR LE SERVEUR (porté de admin.js _rbServeur et data.js refleterRemboursement) ══
   rb_ecrire écrit la fiche, le crédit et la commande en tout-ou-rien, vérifie le droit fin, borne le montant et
   rembourse Square avec une clé tirée de la fiche. `demande` est STABLE pour un même geste (même commande, même nombre de
   remboursements déjà faits, même montant, mêmes articles) : un double clic ou un nouvel essai retombe sur le même. */
const ECR = require('./ecritures');

const lire = (ctx, k) => { try { const v = JSON.parse(ctx.magasin.get(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };

// data.js refleterRemboursement : le miroir suit ce que le serveur a écrit.
function refleter(ctx, r, c, ordre) {
  if (r && r.id) { const all = lire(ctx, 'elg_refunds'); const i = all.findIndex((x) => x.id === r.id); if (i >= 0) all[i] = r; else all.push(r); ECR.ecrireCle(ctx, 'elg_refunds', JSON.stringify(all)); }
  if (c && c.id) { const all = lire(ctx, 'elg_store_credits'); const i = all.findIndex((x) => x.id === c.id); if (i >= 0) all[i] = c; else all.push(c); ECR.ecrireCle(ctx, 'elg_store_credits', JSON.stringify(all)); }
  if (ordre && ordre.id) {
    const all = lire(ctx, 'elg_orders'); const i = all.findIndex((x) => x.id === ordre.id);
    if (i >= 0) { all[i] = Object.assign({}, all[i], { refunds: ordre.refunds || [] }, ordre.fullyRefunded ? { fullyRefunded: true } : {}); ECR.ecrireCle(ctx, 'elg_orders', JSON.stringify(all)); }
  }
}

async function rbServeur(ctx, genre, o, refund, motifSquare) {
  const n = Array.isArray(o.refunds) ? o.refunds.length : 0;
  const emp = (() => {
    const s = (Array.isArray(refund.items) ? refund.items : []).map((i) => [i.productId, i.size, i.color, i.qty].join(':')).sort().join('|');
    let h = 0; for (let i = 0; i < s.length; i++) h = ((h * 31) + s.charCodeAt(i)) >>> 0;
    return s ? h.toString(36) : '';
  })();
  const demande = ('rb-' + genre + '-' + o.id + '-' + n + '-' + Math.round((refund.total || 0) * 100)
    + (refund.returnRequestId ? '-' + refund.returnRequestId : '') + (emp ? '-' + emp : '')).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80);
  try {
    const r = await ctx.turso('rb_ecrire', { genre, orderId: o.id, demande, refund, motifSquare: String(motifSquare || '').slice(0, 190) });
    if (!r || !r.ok) return { ok: false, motif: (r && r.error) || 'echec' };
    refleter(ctx, r.refund, r.credit, r.order);
    return { ok: true, refund: r.refund, credit: r.credit, squareErreur: r.squareErreur || '', deja: !!r.deja };
  } catch (e) {
    return { ok: false, motif: String((e && e.message) || 'echec') };
  }
}

module.exports = { rbServeur, refleter };
