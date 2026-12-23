'use strict';
/* ══ LE DOMAINE EXPÉDITION (étape 4) — RÉÉCRIT d'après pont.js expedition*, ramassages*, expeditionsRapport,
   commandeContexte et admin.js CARRIERS_PONT, _orderWeightInfo, _comparerTransporteurs, _ramassage*Donnees,
   _rapportTransporteursDonnees ══
   ⚠ CET ÉCRAN ENGAGE DE L'ARGENT : une étiquette est facturée dès sa création. Lot 1 : ce qui ne coûte rien — les
   transporteurs et leurs services, la commande à expédier et son poids NET, la comparaison des tarifs (une cotation ne
   coûte rien), l'annulation d'étiquette (décidée au serveur), le rapport et les ramassages (lecture). */
const { non } = require('../outils');
const D = require('../donnees');
const F = require('../fiches');
const ETQ = require('../etiquettes');

const liste = (mg, k) => { try { const v = JSON.parse(mg.get(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const commande = (mg, id) => liste(mg, 'elg_orders').find((o) => o.id === id);
const config = (mg) => { try { const r = mg.get('elg_carriers_cfg'); return r ? JSON.parse(r) : {}; } catch (e) { return {}; } };

// admin.js : la SEULE source des transporteurs et de leurs services.
const CARRIERS = {
  'postes-canada': { name: 'Postes Canada', logo: '📮' }, purolator: { name: 'Purolator', logo: '🟡' }, intelcom: { name: 'Intelcom', logo: '🟣' },
  canpar: { name: 'Canpar', logo: '🟠' }, fedex: { name: 'FedEx', logo: '🟣' }, ups: { name: 'UPS', logo: '🟤' },
};
const CP_SERVICES = [['DOM.EP', '⚡ Colis accéléré (DOM.EP)'], ['DOM.RP', '📦 Colis régulier (DOM.RP)'], ['DOM.XP', '🚀 Xpresspost (DOM.XP)'], ['DOM.PC', '🔝 Priorité (DOM.PC)']];
const FEDEX_SERVICES = [['FEDEX_GROUND', '📦 FedEx Ground'], ['GROUND_HOME_DELIVERY', '🏠 FedEx Home Delivery'], ['FEDEX_EXPRESS_SAVER', 'FedEx Express Saver'],
  ['FEDEX_2_DAY', 'FedEx 2Day'], ['STANDARD_OVERNIGHT', 'Standard Overnight'], ['PRIORITY_OVERNIGHT', '🚀 Priority Overnight']];
const cpPret = (mg) => { const cp = config(mg)['postes-canada'] || {}; return !!(cp.enabled && cp.apiUsername && cp.customerNumber && cp.originPostal); };
const fedexPret = (mg) => { const fx = config(mg).fedex || {}; return !!(fx.enabled && fx.clientId && fx.clientSecret && fx.accountNumber); };
// Les transporteurs à COTER : activés ET avec des identifiants dans le jeu lu (la même règle que le serveur, tl_cotable).
const COTE_REQUIS = { 'postes-canada': ['apiUsername', 'apiPassword'], fedex: ['clientId', 'clientSecret'],
  purolator: ['apiUsername', 'apiPassword', 'apiKey'], intelcom: ['apiKey'], eshipper: ['apiUsername', 'apiPassword'] };
function cotables(mg) {
  const cfg = config(mg) || {};
  return Object.keys(COTE_REQUIS).filter((t) => {
    const c = cfg[t];
    if (!c || !c.enabled) return false;
    const e = c.jeuxEtat;
    if (e && typeof e === 'object') {
      const mode = c.mode === 'production' ? 'production' : 'sandbox';
      return !!((e.production && e.production.complet) || (e[mode] && e[mode].complet));
    }
    return COTE_REQUIS[t].every((f) => String(c[f] || '').trim() !== '');
  });
}
function carriersPont(mg) {
  return {
    transporteurs: Object.entries(CARRIERS).map(([cle, v]) => ({
      cle, nom: v.name,
      pret: cle === 'postes-canada' ? cpPret(mg) : (cle === 'fedex' ? fedexPret(mg) : false),
      mode: ((config(mg)[cle] || {}).mode === 'production') ? 'production' : 'sandbox',
      etiquette: cle === 'postes-canada' || cle === 'fedex',
      services: cle === 'postes-canada' ? CP_SERVICES.map(([k, l]) => ({ cle: k, libelle: l })) : cle === 'fedex' ? FEDEX_SERVICES.map(([k, l]) => ({ cle: k, libelle: l })) : [],
    })),
    cotables: cotables(mg),
    dernier: mg.get('elg_last_ship_carrier') || mg.get('elg_default_carrier') || 'postes-canada',
  };
}
// _orderWeightInfo : le poids NET (articles moins remboursés) ; un article sans poids est estimé au poids de sa catégorie (300 g à défaut), et le DIT.
function poidsNet(mg, o) {
  const remb = liste(mg, 'elg_refunds').filter((r) => r.orderId === o.id && r.type !== 'fees_refund');
  const rq = {};
  remb.forEach((r) => (r.items || []).forEach((ri) => { const k = ri.productId + '-' + ri.size + '-' + ri.color; rq[k] = (rq[k] || 0) + ri.qty; }));
  let poids = 0, estime = false, ensEstime = false, pieces = 0, ensembles = 0;
  (o.items || []).forEach((item) => {
    const k = item.productId + '-' + item.size + '-' + item.color;
    const net = Math.max(0, (item.quantity || 1) - (rq[k] || 0));
    if (net === 0) return;
    const p = D.produit(mg, item.productId);
    // (2026-12-08) un ensemble : ses pièces comptent chacune (vêtements dans le colis)
    const nPc = Array.isArray(item.ensemble) && item.ensemble.length >= 2 ? item.ensemble.length : D.piecesEnsemble(p).length;
    if (nPc >= 2) { ensembles += net; pieces += net * nPc; } else pieces += net;
    if (p && p.weight > 0) poids += net * p.weight;
    else { estime = true; if (nPc >= 2) ensEstime = true; poids += net * D.poidsDefaut(mg, p); }
  });
  return { poids: parseFloat(poids.toFixed(3)), estime, ensEstime, pieces, ensembles, remboursements: remb.length };
}
const expLire = async (ctx) => (await ctx.droit('shipping')) || (await ctx.droit('shipping:edit')) || (await ctx.droit('orders'));
// Le coût RÉEL d'une cotation (tarifs-livraison.php, « reel ») : une panne rend null, jamais une erreur.
async function coutReel(ctx, quoteId) {
  if (!quoteId) return null;
  try {
    const r = await ctx.post('tarifs-livraison.php', { action: 'reel', quoteIds: [quoteId] });
    if (r.illisible) return null;
    const j = r.json, c = j && j.ok && j.couts && j.couts[quoteId];
    return c ? { reel: c.reel, facture: c.facture } : null;
  } catch (e) { return null; }
}
const codePays = (v) => {
  const t = String(v || '').trim();
  if (!t || /^canada$/i.test(t)) return 'CA';
  if (/^(us|usa|é?tats[- ]unis|etats[- ]unis|united states)/i.test(t)) return 'US';
  return /^[A-Za-z]{2}$/.test(t) ? t.toUpperCase() : t;
};
// Le n-ième jour OUVRABLE (samedi et dimanche sautés), à l'heure locale du poste.
const isoLocal = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const jourOuvrable = (ctx, n) => { const d = new Date(ctx.maintenant()); let k = 0; while (k < n) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) k++; } return isoLocal(d); };

// ── Lot 2a : EXPÉDIER (admin.js _expedierEcrire) — le serveur d'abord, le courriel ensuite ──
const ORDER_STATUS = { pending: 'En attente', confirmed: 'Confirmée', preparing: 'En préparation', verification: 'Vérification', shipped: 'En livraison', delivered: 'Livrée', cancelled: 'Annulée' };
async function expedierEcrire(ctx, id, saisie) {
  if (!(await ctx.droit('shipping:edit'))) return { ok: false, motif: 'droit' };
  const o0 = commande(ctx.magasin, id);
  if (!o0) return { ok: false, motif: 'introuvable' };
  // DÉJÀ EXPÉDIÉE = REFUS : un second geste enverrait au client un second courriel « en route ».
  if (o0.status === 'shipped' || o0.status === 'delivered') return { ok: false, motif: 'deja_expediee' };
  const d = (saisie && typeof saisie === 'object') ? saisie : {};
  const carrier = String(d.carrier || 'postes-canada');
  const tracking = String(d.tracking || '').trim();
  if (!tracking && !d.sansNumero) return { ok: false, motif: 'suivi_requis' };
  const avant = o0.status;
  const st = ctx.staff ? ctx.staff() : null;
  const par = st ? ((st.firstName || '') + ' ' + (st.lastName || '')).trim() : '';
  const maint = new Date(ctx.maintenant()).toISOString();
  const o = F.commandeMaj(ctx, id, { status: 'shipped', carrier, trackingNumber: tracking, shippedAt: maint, completedAt: maint, completedBy: par },
    { status: avant, trackingNumber: o0.trackingNumber === undefined ? null : o0.trackingNumber });   // (2026-12-22) deux postes : un seul expédie, un seul courriel part
  if (!(await F.verdict(ctx, 'orders', id))) {
    try { const cur = F.lire(ctx, 'orders'); const j = cur.findIndex((x) => x.id === id); if (j >= 0) { cur[j] = o0; F.poser(ctx, 'orders', cur); } } catch (e) {}
    return { ok: false, motif: 'nuage' };
  }
  journal(ctx, 'Commande ' + ((o && o.orderNumber) || id) + ' : statut changé de "' + (ORDER_STATUS[avant] || avant) + '" à "' + ORDER_STATUS.shipped + '" (complétée par ' + (par || 'le personnel') + ')', { section: 'orders' });
  // Le courriel « en route » ne bloque pas : la commande est déjà expédiée. Il est composé par la page (étape 5 : infolettre).
  try { if (ctx.effets && ctx.effets.courrielExpedition) ctx.effets.courrielExpedition(id); } catch (e) {}
  return { ok: true, numero: (o && o.orderNumber) || id, transporteur: carrier, suivi: tracking };
}
const journal = (ctx, texte, extra) => { try { if (ctx.effets && ctx.effets.journalPersonnel) ctx.effets.journalPersonnel('action', texte, extra); } catch (e) {} };
// Le verrou des COMMANDES (le même que l'écran du site) : deux personnes qui expédient la même commande, c'est deux
// étiquettes et deux courriels.
async function tenir(ctx, id) {
  const v = await ctx.verrous.prendre(ctx, 'orders', String(id || ''));
  if (!v.ok) return v;
  if (!v.obtenu) return { ok: false, motif: 'verrou', parQui: v.parQui || '' };
  return null;
}

// ── Lot 2c : LES RAMASSAGES (admin.js _ramassagePlanifierCoeur, _ramassageAnnulerCoeur, _cpRamassageDemander, _cpPickup*) ──
const ECR = require('../ecritures');
const CLE_SERVEUR = 'serveur';
const relais = (chemin) => '/carrier-proxy.php?p=' + encodeURIComponent(chemin);
const xmlDec = (t) => String(t).replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
// querySelector(noms).textContent : le PREMIER élément (dans l'ordre du document) parmi ces noms
function xmlPremier(xml, noms) {
  let best = null;
  noms.forEach((n) => { const m = new RegExp('<(?:[\\w-]+:)?' + n + '(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?' + n + '>').exec(String(xml || '')); if (m && (!best || m.index < best.index)) best = m; });
  return best ? xmlDec(best[1]) : null;
}
function pickupXml(mg, cp, opt) {
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const ph = (cp.originPhone || '').replace(/\D/g, '').substring(0, 10);
  const phoneFmt = ph.length === 10 ? `${ph.slice(0, 3)}-${ph.slice(3, 6)}-${ph.slice(6)}` : ph;
  const company = cp.originName || (mg.get('elg_brand_name') || 'SANDRIZA');
  const email = cp.originEmail || mg.get('elg_biz_email') || 'support@sandriza.com';
  return `<?xml version="1.0" encoding="UTF-8"?>
<pickup-request-details xmlns="http://www.canadapost.ca/ws/pickuprequest">
  <pickup-type>OnDemand</pickup-type>
  <pickup-location>
    <business-address-flag>true</business-address-flag>
    <alternate-address>
      <company>${esc(company)}</company>
      <address-line-1>${esc(cp.originAddress || '')}</address-line-1>
      <city>${esc(cp.originCity || 'Montréal')}</city>
      <province>${esc(cp.originProvince || 'QC')}</province>
      <postal-code>${esc((cp.originPostal || '').replace(/\s/g, '').toUpperCase())}</postal-code>
    </alternate-address>
  </pickup-location>
  <contact-info>
    <contact-name>${esc(company)}</contact-name>
    <email>${esc(email)}</email>
    <contact-phone>${esc(phoneFmt)}</contact-phone>
    <receive-email-updates-flag>false</receive-email-updates-flag>
  </contact-info>
  <location-details>
    <five-ton-flag>false</five-ton-flag>
    <loading-dock-flag>false</loading-dock-flag>
    <pickup-instructions>${esc(opt.instructions || 'Porte principale')}</pickup-instructions>
  </location-details>
  <items-characteristics>
    <pww-flag>false</pww-flag>
    <priority-flag>false</priority-flag>
    <returns-flag>false</returns-flag>
    <heavy-item-flag>false</heavy-item-flag>
  </items-characteristics>
  <pickup-volume>${parseInt(opt.parcels, 10) || 1}</pickup-volume>
  <pickup-times>
    <on-demand-pickup-time>
      <date>${esc(opt.date)}</date>
      <preferred-time>${esc(opt.from || '09:00')}</preferred-time>
      <closing-time>${esc(opt.to || '17:00')}</closing-time>
    </on-demand-pickup-time>
  </pickup-times>
</pickup-request-details>`;
}
function pickupJson(mg, cp, opt) {
  const ph = (cp.originPhone || '').replace(/\D/g, '').substring(0, 10);
  const company = cp.originName || (mg.get('elg_brand_name') || 'SANDRIZA');
  const email = cp.originEmail || mg.get('elg_biz_email') || 'support@sandriza.com';
  const corps = {
    pickupType: 'OnDemand',
    pickupLocation: { businessAddressFlag: false, alternateAddress: { company, addressLine1: cp.originAddress || '', city: cp.originCity || 'Montréal',
      province: cp.originProvince || 'QC', postalCode: (cp.originPostal || '').replace(/\s/g, '').toUpperCase() } },
    contactInfo: { contactName: company, email, contactPhone: ph.length === 10 ? `${ph.slice(0, 3)}-${ph.slice(3, 6)}-${ph.slice(6)}` : ph, receiveEmailUpdatesFlag: false, lang: 'f' },
    locationDetails: { fiveTonFlag: false, loadingDockFlag: false, pickupInstructions: opt.instructions || 'Porte principale' },
    itemCharacteristics: { priorityFlag: false, returnsFlag: false, heavyItemFlag: false },
    pickupVolume: String(parseInt(opt.parcels, 10) || 1),
    pickupTimes: { onDemandPickupTime: { date: opt.date, preferredTime: opt.from || '09:00', closingTime: opt.to || '17:00' } },
  };
  if (cp.contractId) corps.paymentInfo = { contractId: String(cp.contractId), methodOfPayment: 'Account' };
  return corps;
}
const cpOauthR = (cp) => !!cp && (cp.api === 'oauth' || (cp.api !== 'soa' && String(cp.apiUsername || '').trim().length >= 32 && String(cp.apiPassword || '').trim().length >= 32));
const cpTransp = (cp) => cpOauthR(cp) ? 'canadapost-oauth' : 'canadapost-' + (cp.mode || 'sandbox');
async function cpRamassage(ctx, cp, opt) {
  const carrier = cpTransp(cp), oa = carrier === 'canadapost-oauth';
  const resp = oa
    ? await ctx.brut(relais(`/pickup/v1/${cp.customerNumber}/pickup-request`), { method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Carrier': carrier, 'X-Carrier-Auth': CLE_SERVEUR }, body: JSON.stringify(pickupJson(ctx.magasin, cp, opt)) })
    : await ctx.brut(relais(`/enab/${cp.customerNumber}/pickuprequest`), { method: 'POST',
      headers: { 'Content-Type': 'application/vnd.cpc.pickuprequest-v3+xml', Accept: 'application/vnd.cpc.pickuprequest-v3+xml', 'X-Carrier': carrier, 'X-Carrier-Auth': CLE_SERVEUR }, body: pickupXml(ctx.magasin, cp, opt) });
  const text = resp.texte;
  if (!resp.ok) return { ok: false, err: oa ? ETQ.cpErrMsg(ctx.magasin, text, resp.status) : (xmlPremier(text, ['message']) || ('HTTP ' + resp.status)) };
  let ref = '';
  if (oa) { try { ref = String((JSON.parse(text).pickupRequestHeader || {}).requestId || ''); } catch (e) {} }
  else ref = xmlPremier(text, ['pickup-request-id', 'request-id']) || '';
  return { ok: true, ref };
}
// DB.addPickup / updatePickup : la liste locale posée, puis L'ENTRÉE seule au serveur (en tête de liste).
const ramassages = (mg) => liste(mg, 'elg_pickups');
/* (2026-12-22) L'ÉCHEC SE DIT : le transporteur a pris (ou annulé) le ramassage, mais les collègues ne le verraient pas. */
const ramassageEcrire = (ctx, l, rec) => {
  ctx.magasin.set('elg_pickups', JSON.stringify(l));
  return ECR.fiable(ctx, 'config_list_upsert', { key: 'pickups', item: rec, position: 'prepend' }, 'liste : pickups').then(() => true, () => {
    try { ctx.avis('⚠ Le ramassage' + (rec.confirmationCode ? ' ' + rec.confirmationCode : '') + (rec.status === 'cancelled' ? ' est annulé' : ' est confirmé') + ' chez le transporteur, mais il n’a pas pu être enregistré pour vos collègues : notez-le.', 'error', 15000); } catch (e) {}
    return false;
  });
};
const parQui = (ctx) => { const s = ctx.staff ? ctx.staff() : null; return s ? ((s.firstName || '') + ' ' + (s.lastName || '')).trim() : ''; };
async function lireJson(r) { try { return JSON.parse(r.texte); } catch (e) { return null; } }

async function planifier(ctx, saisie) {
  saisie = saisie || {};
  const mg = ctx.magasin;
  const cp = config(mg)['postes-canada'] || {};
  const cpReady = !!(cp.enabled && cp.apiUsername && cp.customerNumber);
  // RECALCULÉES ici : une commande marquée entre l'ouverture du formulaire et l'envoi ne part pas.
  let prets = liste(mg, 'elg_orders').filter((o) => o.status === 'shipped' && o.trackingNumber && !o.pickupRequestedAt);
  if (Array.isArray(saisie.transporteurs) && saisie.transporteurs.length) { const tr = new Set(saisie.transporteurs.map(String)); prets = prets.filter((o) => tr.has(o.carrier || 'postes-canada')); }
  if (Array.isArray(saisie.commandes) && saisie.commandes.length) { const cm = new Set(saisie.commandes.map(String)); prets = prets.filter((o) => cm.has(String(o.id))); }
  if (!prets.length) return { ok: false, motif: 'aucun_colis' };
  // RÉSERVÉES AU SERVEUR AVANT LE TRANSPORTEUR : un autre poste n'obtient pas les mêmes colis.
  const now = new Date(ctx.maintenant()).toISOString();
  let rsv;
  try { rsv = await ctx.turso('ramassage_reserver', { orderIds: prets.map((o) => o.id), jeton: now }); } catch (e) { return { ok: false, motif: 'reseau' }; }
  const obtenus = new Set((rsv && rsv.ids) || []);
  prets = prets.filter((o) => obtenus.has(o.id));
  if (!prets.length) return { ok: false, motif: 'deja_en_cours' };
  const groupes = {};
  prets.forEach((o) => { const ck = o.carrier || 'postes-canada'; if (!groupes[ck]) groupes[ck] = []; groupes[ck].push(o); });
  const poids = parseFloat(saisie.poids) || 0.5;
  const endroit = String(saisie.endroit || '').trim() || 'Porte principale';
  const dOk = /^\d{4}-\d{2}-\d{2}$/.test(String(saisie.date || '')) && saisie.date >= isoLocal(new Date(ctx.maintenant())) && saisie.date <= jourOuvrable(ctx, 10);
  const date = dOk ? String(saisie.date) : jourOuvrable(ctx, 1);
  const hOk = (h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(h || ''));
  let de = hOk(saisie.de) ? String(saisie.de) : '09:00', a = hOk(saisie.a) ? String(saisie.a) : '17:00';
  const mn = (h) => +h.slice(0, 2) * 60 + +h.slice(3);
  if (mn(a) - mn(de) < 120) { de = '09:00'; a = '17:00'; }
  let cpOk = false, cpRef = '', cpErr = '';
  const cpCmd = groupes['postes-canada'] || [];
  if (cpCmd.length && cpReady) {
    try { const rr = await cpRamassage(ctx, cp, { date, from: de, to: a, parcels: cpCmd.length, instructions: endroit }); if (rr.ok) { cpOk = true; cpRef = rr.ref; } else cpErr = rr.err; }
    catch (e) { cpErr = e.message; }
  }
  let fxOk = false, fxRef = '', fxErr = '';
  const fx = config(mg).fedex || {};
  const fxReady = !!(fx.enabled && fx.clientId && fx.clientSecret && fx.accountNumber);
  const fxCmd = groupes.fedex || [];
  if (fxCmd.length && fxReady) {
    const off = -new Date(ctx.maintenant()).getTimezoneOffset(), sg = off >= 0 ? '+' : '-', ab = Math.abs(off);
    const offStr = sg + String(Math.floor(ab / 60)).padStart(2, '0') + ':' + String(ab % 60).padStart(2, '0');
    try {
      const resp = await ctx.brut('/fedex-proxy.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        op: 'pickup', mode: fx.mode || 'sandbox', clientSecret: CLE_SERVEUR,
        pickup: { carrierCode: 'FDXG', readyTimestamp: `${date}T${de}:00${offStr}`, closeTime: a, packageCount: fxCmd.length,
          totalWeightKg: parseFloat((fxCmd.length * poids).toFixed(2)), location: endroit, remarks: 'Ramassage boutique',
          address: { name: cp.originName || (mg.get('elg_brand_name') || 'SANDRIZA'), phone: cp.originPhone || '', street: cp.originAddress || '', city: cp.originCity || '',
            province: cp.originProvince || 'QC', postal: cp.originPostal || '', country: 'CA' } } }) });
      const d = await lireJson(resp);
      if (d && d.ok) { fxOk = true; fxRef = d.confirmationCode || ''; } else fxErr = (d && d.error) || ('HTTP ' + resp.status);
    } catch (e) { fxErr = e.message; }
  }
  const par = parQui(ctx);
  const pkId = () => 'pk_' + ctx.maintenant().toString(36) + ctx.aleatoire().toString(36).slice(2, 6);
  const ajouter = (rec) => { const l = ramassages(mg); l.unshift(rec); ramassageEcrire(ctx, l, rec); };
  if (cpCmd.length && cpReady && cpOk) ajouter({ id: pkId(), carrier: 'postes-canada', confirmationCode: cpRef, date, readyTime: de, closeTime: a, packageCount: cpCmd.length,
    orderIds: cpCmd.map((o) => o.id), orderNumbers: cpCmd.map((o) => o.orderNumber), cpCustomerNumber: cp.customerNumber, status: 'scheduled', createdAt: now, createdBy: par });
  if (fxCmd.length && fxReady && fxOk) ajouter({ id: pkId(), carrier: 'fedex', confirmationCode: fxRef, date, readyTime: de, closeTime: a, carrierCode: 'FDXG', packageCount: fxCmd.length,
    orderIds: fxCmd.map((o) => o.id), orderNumbers: fxCmd.map((o) => o.orderNumber), originPostal: (cp.originPostal || '').replace(/\s/g, '').toUpperCase(), originCountry: 'CA',
    status: 'scheduled', createdAt: now, createdBy: par });
  // « Ramassage demandé » seulement là où la planification a abouti ; refusée, la réservation est rendue.
  Object.entries(groupes).forEach(([ck, ords]) => {
    const okT = ck === 'postes-canada' ? (!cpReady || cpOk) : ck === 'fedex' ? (!fxReady || fxOk) : true;
    if (!okT) { ctx.turso('ramassage_liberer', { orderIds: ords.map((o) => o.id), jeton: now }).catch(() => {}); return; }
    ords.forEach((o) => F.commandeMaj(ctx, o.id, { pickupRequestedAt: now, pickupDate: date }));
  });
  const total = Object.values(groupes).flat().length;
  const parties = [];
  if (cpCmd.length) parties.push(cpOk ? 'Postes Canada ✓' + (cpRef ? ' (réf ' + cpRef + ')' : '') : 'Postes Canada : ' + (cpErr || 'manuel'));
  if (fxCmd.length) parties.push(fxOk ? 'FedEx ✓' + (fxRef ? ' (conf. ' + fxRef + ')' : '') : 'FedEx : ' + (fxErr || 'manuel'));
  const echec = (cpCmd.length && !cpOk && cpReady) || (fxCmd.length && !fxOk && fxReady);
  return { ok: true, date, de, a, total, parties, echec };
}
async function annulerRamassage(ctx, id) {
  const mg = ctx.magasin;
  const pk = ramassages(mg).find((p) => p.id === id);
  if (!pk) return { ok: false, detail: 'Ce ramassage n’existe plus.' };
  if (pk.status === 'cancelled') return { ok: false, detail: 'Ce ramassage est déjà annulé.' };
  let ok = false, err = '';
  try {
    if (pk.carrier === 'fedex') {
      const fx = config(mg).fedex || {};
      const resp = await ctx.brut('/fedex-proxy.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        op: 'pickup-cancel', mode: fx.mode || 'sandbox', clientSecret: CLE_SERVEUR, pickup: { confirmationCode: pk.confirmationCode, scheduledDate: pk.date, carrierCode: pk.carrierCode || 'FDXG' } }) });
      const d = await lireJson(resp);
      if (d && d.ok) ok = true; else err = (d && d.error) || ('HTTP ' + resp.status);
    } else if (pk.carrier === 'postes-canada') {
      const cp = config(mg)['postes-canada'] || {};
      const carrier = cpTransp(cp), cn = pk.cpCustomerNumber || cp.customerNumber, oa = carrier === 'canadapost-oauth';
      const resp = oa
        ? await ctx.brut(relais(`/pickup/v1/${cn}/pickup-request/${pk.confirmationCode}`), { method: 'DELETE', headers: { 'X-Carrier': carrier, 'X-Carrier-Auth': CLE_SERVEUR, Accept: 'application/json' } })
        : await ctx.brut(relais(`/enab/${cn}/pickuprequest/${pk.confirmationCode}`), { method: 'DELETE', headers: { 'X-Carrier': carrier, 'X-Carrier-Auth': CLE_SERVEUR, Accept: 'application/vnd.cpc.pickuprequest-v3+xml' } });
      if (resp.ok || resp.status === 204) ok = true;
      else err = oa ? ETQ.cpErrMsg(mg, resp.texte, resp.status) : (xmlPremier(resp.texte, ['message']) || ('HTTP ' + resp.status));
    } else err = 'Transporteur sans API d\'annulation.';
  } catch (e) { err = e.message; }
  if (!ok) return { ok: false, detail: err };
  const now = new Date(ctx.maintenant()).toISOString();
  const l = ramassages(mg); const i = l.findIndex((p) => p.id === id);
  if (i >= 0) { l[i] = Object.assign({}, l[i], { status: 'cancelled', cancelledAt: now, cancelledBy: parQui(ctx) }); ramassageEcrire(ctx, l, l[i]); }
  (pk.orderIds || []).forEach((oid) => F.commandeMaj(ctx, oid, { pickupRequestedAt: null, pickupDate: null }));
  return { ok: true };
}

// ── Lot 3 : L'IMPRESSION — le PDF relu ici ; l'agent d'impression et les gabarits du site, par la page ──
const zlibE = require('zlib');
const PEx = require('../produits-ecriture');
// admin.js _labelSrcAsync : le PDF de l'étiquette, relu par NOTRE relais (jamais une adresse R2 directe), décompressé.
async function lirePdf(ctx, o) {
  try {
    let octets = null;
    if (o && o.labelR2Url) {
      let brut = null;
      try { const du = await PEx.relireObjet(ctx, o.labelR2Url); brut = Buffer.from(String(du || '').replace(/^data:[^;]*;base64,/, ''), 'base64'); } catch (e) { brut = null; }
      if (!brut || !brut.length) return { err: 'le fichier stocké n\'a pas pu être relu (relais indisponible)' };
      octets = o.labelR2Gzip ? zlibE.gunzipSync(brut) : brut;
    } else if (o && o.cpLabelPdf) octets = Buffer.from(o.cpLabelPdf, 'base64');
    if (!octets || !octets.length) return { err: null };
    return { b64: octets.toString('base64') };
  } catch (e) { return { err: (e && e.message) || 'erreur inattendue à la lecture de l\'étiquette' }; }
}
const etiquetteEssai = (mg, o) => { try { return !!(o && o.carrier && (config(mg)[o.carrier] || {}).mode !== 'production'); } catch (e) { return false; } };

module.exports = {
  'expedition:contexte': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await expLire(ctx))) return non('droit');
    return Object.assign({ ok: true, peutExpedier: !!(await ctx.droit('shipping:edit')) }, carriersPont(ctx.magasin));
  },
  'commande:contexte': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders'))) return non('droit');
    const c = carriersPont(ctx.magasin);
    const transporteurs = c.transporteurs.map((t) => ({ cle: t.cle, nom: t.nom, pret: !!t.pret, mode: t.mode === 'production' ? 'production' : 'sandbox', etiquette: !!t.etiquette }));
    if (!transporteurs.length) return non('indisponible');
    return { ok: true, transporteurs, cotables: (c.cotables || []).slice(), peutPreparer: !!(await ctx.droit('orders:edit')), peutExpedier: !!(await ctx.droit('shipping:edit')) };
  },
  'expedition:lire': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await expLire(ctx))) return non('droit');
    const o = commande(ctx.magasin, String(id || '')) || null;
    if (!o) return non('introuvable');
    const pw = poidsNet(ctx.magasin, o);
    const a = (o.shipping && o.shipping.address) || {};
    return {
      ok: true,
      commande: {
        id: o.id, numero: o.orderNumber || '', statut: o.status || '', transporteur: o.carrier || '', suivi: o.trackingNumber || '',
        service: o.shipService || '', payeClient: Math.max(0, +o.shippingCost || 0),
        choixClient: o.shipQuote ? { transporteur: o.shipQuote.transporteur || '', service: o.shipQuote.service || '', nomService: o.shipQuote.nomService || '',
          prix: o.shipQuote.prix || 0, coutReel: await coutReel(ctx, o.shipQuote.quoteId) } : null,
        etiquetteLe: o.labelGeneratedAt || '', aUneEtiquette: !!(o.labelR2Url || o.cpLabelPdf), articles: (o.items || []).length,
      },
      destinataire: {
        nom: [o.shipping && o.shipping.firstName, o.shipping && o.shipping.lastName].filter(Boolean).join(' '),
        rue: a.street || '', ville: a.city || '', province: a.province || '', codePostal: a.postalCode || '', pays: a.country || 'CA',
        tel: (o.shipping && o.shipping.phone) || '',
      },
      poids: { calcule: pw.poids, estime: !!pw.estime, ensEstime: !!pw.ensEstime, remboursements: pw.remboursements },
      contenu: { pieces: pw.pieces || 0, ensembles: pw.ensembles || 0 },
    };
  },
  // Tous les transporteurs actifs, pour CETTE commande et ce poids, du moins cher au plus cher. Rien n'est facturé.
  'expedition:comparer': async (ctx, id, poidsKg, opts) => {
    if (!(await ctx.session())) return non('session');
    if (!(await expLire(ctx))) return non('droit');
    const x = (opts && typeof opts === 'object') ? opts : {};
    const o = commande(ctx.magasin, String(id || ''));
    if (!o) return { ok: false, motif: 'introuvable' };
    const a = (o.shipping && o.shipping.address) || {};
    const poids = parseFloat(poidsKg) > 0 ? parseFloat(poidsKg) : poidsNet(ctx.magasin, o).poids;
    try {
      const r = await ctx.brut('tarifs-livraison.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'comparer', poidsKg: poids,
        valeur: +o.subtotal || +o.total || 0, transporteurs: Array.isArray(x.transporteurs) ? x.transporteurs.slice(0, 8) : undefined, dims: x.dims || undefined,
        jeu: x.jeu === 'actif' ? 'actif' : undefined,
        dest: { country: codePays(a.country), postal: a.postalCode || '', province: a.province || '', city: a.city || '' } }) });
      let j;   // le message même de Response.json() (Chromium) quand le corps n'est pas du JSON
      try { j = JSON.parse(r.texte); } catch (e) { throw new Error("Failed to execute 'json' on 'Response': " + e.message); }
      if (!j || !j.ok) return { ok: false, motif: (j && j.motif) || 'echec' };
      return { ok: true, resultats: j.resultats || [], poidsKg: j.poidsKg, livraisonOfferte: !(+o.shippingCost > 0) };
    } catch (e) { return { ok: false, motif: 'reseau', detail: String((e && e.message) || e) }; }
  },
  /* Annuler l'étiquette : tout se décide AU SERVEUR (annulée chez le transporteur, PUIS la commande nettoyée) ; la copie
     locale prend la fiche que le serveur rend — jamais réécrite d'ici. */
  'expedition:annulerEtiquette': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('shipping:edit'))) return non('droit');
    let r;
    try { r = await ctx.turso('etiquette_annuler', { orderId: String(id || '') }); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    if (!r || !r.ok) return { ok: false, motif: (r && r.motif) || 'echec', detail: (r && r.detail) || '' };
    try {
      if (r.commande && r.commande.id) {
        const t = liste(ctx.magasin, 'elg_orders'); const i = t.findIndex((o) => o.id === r.commande.id);
        if (i >= 0) { t[i] = r.commande; ctx.magasin.set('elg_orders', JSON.stringify(t)); }
      }
    } catch (e) {}
    return { ok: true, detail: r.detail || '', remboursement: r.remboursement || null };
  },
  // Le rapport par transporteur : les sommes, et les 60 dernières expéditions.
  'expeditions:rapport': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('shipping'))) return non('droit');
    try {
      const orders = liste(ctx.magasin, 'elg_orders').filter((o) => ['shipped', 'delivered'].includes(o.status));
      const par = {};
      orders.forEach((o) => { const ck = o.carrier || 'postes-canada'; if (!par[ck]) par[ck] = { count: 0, cost: 0 }; par[ck].count++; par[ck].cost += parseFloat(o.shippingCost || 0); });
      const nomDe = (ck) => (CARRIERS[ck] || {}).name, logoDe = (ck) => (CARRIERS[ck] || {}).logo;
      return {
        ok: true, total: orders.length,
        totalFrais: parseFloat(orders.reduce((s, o) => s + parseFloat(o.shippingCost || 0), 0).toFixed(2)),
        transporteurs: Object.entries(par).sort((a, b) => b[1].count - a[1].count).map(([ck, d]) => ({
          cle: ck, nom: nomDe(ck) || ck, logo: logoDe(ck) || '📦', colis: d.count, frais: parseFloat(d.cost.toFixed(2)), moyen: d.count ? parseFloat((d.cost / d.count).toFixed(2)) : 0 })),
        expeditions: orders.slice().sort((a, b) => new Date(b.shippedAt || b.createdAt) - new Date(a.shippedAt || a.createdAt)).slice(0, 60).map((o) => ({
          numero: o.orderNumber || '', date: o.shippedAt || o.createdAt || '', transporteur: nomDe(o.carrier || 'postes-canada') || '—', logo: logoDe(o.carrier || 'postes-canada') || '📦',
          suivi: o.trackingNumber || '', frais: parseFloat(o.shippingCost || 0) || 0, livree: o.status === 'delivered', ramasse: !!o.pickupRequestedAt })),
      };
    } catch (e) { return non('echec'); }
  },
  'ramassages:liste': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('shipping'))) return non('droit');
    try {
      return { ok: true, lignes: liste(ctx.magasin, 'elg_pickups').map((pk) => ({
        id: pk.id, transporteur: (CARRIERS[pk.carrier] || {}).name || pk.carrier, logo: (CARRIERS[pk.carrier] || {}).logo || '📦',
        date: pk.date || '', colis: pk.packageCount || 0, annule: pk.status === 'cancelled', confirmation: pk.confirmationCode || '',
        par: pk.createdBy || '', annulePar: pk.cancelledBy || '', commandes: pk.orderNumbers || [] })) };
    } catch (e) { return non('echec'); }
  },
  // Les colis prêts au ramassage, par transporteur ; le prochain jour OUVRABLE par défaut, 9 h – 17 h.
  'ramassages:preparer': async (ctx) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('shipping'))) return non('droit');
    try {
      const mg = ctx.magasin;
      const cp = config(mg)['postes-canada'] || {};
      const cpReady = !!(cp.enabled && cp.apiUsername && cp.customerNumber);
      const prets = liste(mg, 'elg_orders').filter((o) => o.status === 'shipped' && o.trackingNumber && !o.pickupRequestedAt);
      const groupes = {};
      prets.forEach((o) => { const ck = o.carrier || 'postes-canada'; if (!groupes[ck]) groupes[ck] = []; groupes[ck].push(o); });
      return {
        ok: true, date: jourOuvrable(ctx, 1), aujourdhui: isoLocal(new Date(ctx.maintenant())), max: jourOuvrable(ctx, 10), de: '09:00', a: '17:00',
        adresse: [cp.originAddress || '', cp.originCity || '', cp.originProvince || 'QC'].filter(Boolean).join(', '),
        total: prets.length,
        groupes: Object.entries(groupes).map(([ck, orders]) => ({
          cle: ck, nom: (CARRIERS[ck] || {}).name || ck, logo: (CARRIERS[ck] || {}).logo || '📦', colis: orders.length, commandes: orders.map((o) => o.orderNumber),
          detail: orders.map((o) => ({ id: o.id, numero: o.orderNumber || o.id, client: [((o.shipping || {}).firstName || ''), ((o.shipping || {}).lastName || '')].join(' ').trim(),
            ville: ((o.shipping || {}).address || {}).city || '' })),
          api: (ck === 'postes-canada' && cpReady) || (ck === 'fedex' && fedexPret(mg)),
        })),
      };
    } catch (e) { return non('echec'); }
  },
  /* L'ÉTIQUETTE — FACTURÉE. Seuls Postes Canada et FedEx la créent (un autre transporteur aurait commandé une étiquette
     Postes Canada à sa place) ; le poids s'arrondit comme à la cotation (décimal, au centième) ; `forcer` est l'aveu
     explicite de racheter ; `extra` porte le PRIX AFFICHÉ en cents, la cotation et les dimensions mesurées. */
  'expedition:etiquette': async (ctx, id, transporteur, service, poidsKg, forcer, extra) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('shipping:edit'))) return non('droit');
    const t = String(transporteur || 'postes-canada');
    const x = (extra && typeof extra === 'object') ? extra : {};
    const dims = (x.dims && typeof x.dims === 'object') ? { l: +x.dims.l || 0, w: +x.dims.w || 0, h: +x.dims.h || 0 } : null;
    const pk = parseFloat(poidsKg) || 0;
    const saisie = { service: String(service || ''), poidsKg: Number(Math.round(Number(pk + 'e2')) + 'e-2') || 0, natif: true, forcer: !!forcer,
      prixCents: (x.prixCents != null && isFinite(+x.prixCents)) ? Math.round(+x.prixCents) : null, quoteId: String(x.quoteId || ''), dims };
    if (!(saisie.poidsKg > 0)) return non('poids_invalide');
    if (t !== 'postes-canada' && t !== 'fedex') return { ok: false, motif: 'config', detail: 'la création d’étiquette n’est pas branchée pour ce transporteur (cotation seulement)' };
    try {
      const r = await (t === 'fedex' ? ETQ.creerFedEx : ETQ.creerCP)(ctx, String(id || ''), saisie);
      return (r && r.ok) ? Object.assign({ ok: true }, r) : (r || non('echec'));
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  // ⚠ PLANIFIE AUPRÈS DES TRANSPORTEURS. Sans saisie (vieilles coquilles) : l'assistant du site, comme avant.
  'ramassages:planifier': async (ctx, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('shipping:edit'))) return non('droit');
    if (!saisie || typeof saisie !== 'object') {
      try { if (ctx.effets && ctx.effets.planificationWeb) ctx.effets.planificationWeb(); return { ok: true, web: true }; } catch (e) { return non('echec'); }
    }
    try {
      const r = await planifier(ctx, saisie);
      if (r && r.ok) return { ok: true, date: r.date, de: r.de, a: r.a, total: r.total, parties: r.parties, echec: !!r.echec };
      return { ok: false, motif: (r && r.motif) || 'echec' };
    } catch (e) { return non('echec'); }
  },
  // ⚠ ANNULE AUPRÈS DU TRANSPORTEUR (FedEx ou Postes Canada), puis le registre et les commandes.
  'ramassages:annuler': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('shipping:edit'))) return non('droit');
    try {
      const r = await annulerRamassage(ctx, String(id || ''));
      if (r && r.ok) return { ok: true };
      return { ok: false, motif: 'annulation', detail: (r && r.detail) || '' };
    } catch (e) { return non('echec'); }
  },
  // L'étiquette à imprimer, EN CLAIR (base64) — jamais une adresse R2 (sans CORS, le bouton mourrait sans message).
  'expedition:pdf': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await expLire(ctx))) return non('droit');
    const o = commande(ctx.magasin, String(id || '')) || null;
    if (!o) return non('introuvable');
    const r = await lirePdf(ctx, o);
    if (!r.b64) return { ok: false, motif: 'etiquette_absente', detail: r.err || '' };
    return { ok: true, pdf: r.b64 };
  },
  // La VRAIE étiquette en images (pdf.js, 150 ppp), une par page ; refusée si ce n'est pas un 4 × 6 (sauf en bac à sable).
  'expedition:vignettes': async (ctx, id, pdfB64) => {
    if (!(await ctx.session())) return non('session');
    if (!(await expLire(ctx))) return non('droit');
    if (!ctx.effets || !ctx.effets.pdfEnImages) return non('indisponible');
    let b64 = pdfB64 ? String(pdfB64) : '';
    if (!b64) { const r = await module.exports['expedition:pdf'](ctx, id); if (!r || !r.ok) return r || non('etiquette_absente'); b64 = r.pdf; }
    try {
      const pages = await ctx.effets.pdfEnImages(b64, 150);
      if (pages && pages.absent) return non('indisponible');
      if (!pages || !pages.length) return { ok: false, motif: 'echec', detail: 'aucune page dans le PDF' };
      const mauv = pages.find((p) => p.est4x6 === false);
      const essai = etiquetteEssai(ctx.magasin, commande(ctx.magasin, String(id || '')));
      if (mauv && !essai) return { ok: false, motif: 'pas_4x6', detail: 'ce document n’est pas une étiquette 4 × 6 (' + pages.length + ' page(s) de ' + mauv.widthIn + ' × ' + mauv.heightIn + ' po)' };
      return { ok: true, essai: !!(mauv && essai), pages: pages.map((p) => ({ src: 'data:image/png;base64,' + p.b64, widthIn: p.widthIn, heightIn: p.heightIn })) };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  // L'étiquette et le bordereau, par l'application ; une étiquette BLOQUÉE ne s'imprime pas ; le verdict RÉEL.
  'expedition:imprimer': async (ctx, id, pdfB64) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('shipping:edit'))) return non('droit');
    if (!ctx.effets || !ctx.effets.imprimerEtiquette) return non('indisponible');
    try { const o = commande(ctx.magasin, String(id || '')); if (o && o.etiquetteBloquee) return { ok: false, motif: 'etiquette_bloquee', detail: String(o.etiquetteBloquee) }; } catch (e) {}
    try {
      const r = await ctx.effets.imprimerEtiquette(String(id || ''), pdfB64 || null);
      if (r && r.ok === false) return { ok: false, motif: 'impression', detail: r.detail || '' };
      if (!r) return { ok: false, motif: 'impression', detail: 'aucun verdict rendu par l’impression' };
      return { ok: true, etat: r.etat || 'ok', imprimante: r.imprimante || '', bordereau: r.bordereau !== false, bordereauMotif: r.bordereauMotif || '' };
    } catch (e) { return { ok: false, motif: 'impression', detail: String((e && e.message) || e) }; }
  },
  'expedition:bordereau': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('shipping:edit'))) return non('droit');
    if (!ctx.effets || !ctx.effets.imprimerDoc) return non('indisponible');
    try { await ctx.effets.imprimerDoc('colisage', String(id || '')); return { ok: true }; }
    catch (e) { return { ok: false, motif: 'impression', detail: String((e && e.message) || e) }; }
  },
  // Le bon de prélèvement ou le bordereau de colisage, depuis la préparation : le VERDICT et le MOTIF exact.
  'commande:bon': async (ctx, id, genre) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:edit'))) return non('droit');
    if (!ctx.effets || !ctx.effets.imprimerDoc) return non('indisponible');
    try {
      const colis = genre === 'colisage';
      const r = await ctx.effets.imprimerDoc(colis ? 'colisage' : 'prelevement', String(id));
      if (r && r.ok === false) return { ok: false, motif: 'impression', detail: r.motif || (colis ? 'le bordereau n’a pas été imprimé (aucun motif rendu)' : 'le bon de commande n’a pas été imprimé (aucun motif rendu)') };
      return { ok: true };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  // L'étiquette « maison » (ou l'aperçu de celle du transporteur) — puis on RELIT la commande : le vrai numéro, pas un espoir.
  'commande:etiquette': async (ctx, id, transporteur) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('shipping:edit'))) return non('droit');
    if (!ctx.effets || !ctx.effets.etiquetteMaison) return non('indisponible');
    try { await ctx.effets.etiquetteMaison(String(id), String(transporteur || '')); } catch (e) { return non('echec'); }
    const o = commande(ctx.magasin, String(id)) || null;
    return { ok: true, suivi: (o && o.trackingNumber) || '', transporteur: (o && o.carrier) || '' };
  },
  'expedition:confirmer': async (ctx, id, donnees) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('shipping:edit'))) return non('droit');
    const refus = await tenir(ctx, id); if (refus) return refus;
    try {
      const r = await expedierEcrire(ctx, String(id || ''), donnees || {});
      if (r && r.motif === 'nuage') return { ok: false, motif: 'echec', detail: 'le serveur n’a pas confirmé l’expédition — aucun courriel envoyé' };
      return r || non('echec');
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  /* Expédier depuis la fenêtre Commande : JAMAIS sans numéro par défaut ni par accident (un numéro inventé ferait chercher
     la cliente chez un transporteur qui ne le connaît pas) ; une étiquette BLOQUÉE n'expédie pas. */
  'commande:expedier': async (ctx, id, transporteur, suivi, sansSuivi) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('shipping:edit'))) return non('droit');
    const num = String(suivi || '').trim();
    if (!num && !sansSuivi) return non('suivi_requis');
    try { const o = commande(ctx.magasin, String(id || '')); if (o && o.etiquetteBloquee && num) return { ok: false, motif: 'etiquette_bloquee', detail: String(o.etiquetteBloquee) }; } catch (e) {}
    const refus = await tenir(ctx, id); if (refus) return refus;
    let r0;
    try { r0 = await expedierEcrire(ctx, String(id), { carrier: String(transporteur || ''), tracking: num, sansNumero: !!sansSuivi }); }
    catch (e) { return non('echec'); }
    if (r0 && r0.motif === 'nuage') return { ok: false, motif: 'echec', detail: 'le serveur n’a pas confirmé l’expédition — aucun courriel envoyé' };
    if (!r0 || !r0.ok) return r0 || non('echec');
    journal(ctx, 'Commande ' + (r0.numero || id) + ' expédiée depuis l\'application' + (num ? ' (suivi ' + num + ')' : ' (sans numéro de suivi)'));
    try { if (ctx.effets && ctx.effets.rafraichirSections) ctx.effets.rafraichirSections(['shipping', 'orders']); } catch (e) {}
    try { ctx.verrous.arreterRenouvellement(); } catch (e) {}
    return { ok: true, sansSuivi: !num };
  },
};
Object.defineProperty(module.exports, 'interne', { value: { carriersPont, poidsNet, cotables, cpPret, fedexPret, CARRIERS }, enumerable: false });
