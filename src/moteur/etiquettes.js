'use strict';
/* ══ LES ÉTIQUETTES DE TRANSPORTEUR (portées de admin.js createCPLabel, createFedExLabel et leurs gardes) ══
   ⚠ UNE ÉTIQUETTE EST FACTURÉE DÈS SA CRÉATION. Trois gardes ne sautent jamais :
     • ne jamais payer deux fois (_blockLabelIfExists) : une étiquette existe → l'historique est rendu, et l'on ne rachète
       qu'avec l'aveu explicite (saisie.forcer) ;
     • les transporteurs rechargés AVANT l'appel (_ensureCarrierSecrets) — la page n'a que la TRACE des clés, les relais
       reprennent les vraies (« serveur ») et choisissent eux-mêmes le jeu actif ;
     • CRÉER ≠ EXPÉDIER : l'étiquette créée n'expédie rien ; la confirmation, après impression réelle, est un autre geste.
   Les gardes du SERVEUR voyagent dans les en-têtes : la commande, le PRIX AFFICHÉ en cents (re-coté au cent près par le
   relais : un cent d'écart et rien ne part), la cotation, le remplacement. Le moteur ne parle qu'en mode natif (compte
   rendu, aucune fenêtre du site). */
const zlib = require('zlib');
const PE = require('./produits-ecriture');
const F = require('./fiches');
const CB = require('./codebarre');

const CLE_SERVEUR = 'serveur';
const config = (mg) => { try { const r = mg.get('elg_carriers_cfg'); return r ? JSON.parse(r) : {}; } catch (e) { return {}; } };
const commande = (mg, id) => { try { return (JSON.parse(mg.get('elg_orders')) || []).find((o) => o.id === id); } catch (e) { return undefined; } };
const PREFIXE_CP = 'PC';
const CP_SERVICES = [['DOM.EP', '⚡ Colis accéléré (DOM.EP)'], ['DOM.RP', '📦 Colis régulier (DOM.RP)'], ['DOM.XP', '🚀 Xpresspost (DOM.XP)'], ['DOM.PC', '🔝 Priorité (DOM.PC)']];
const journal = (ctx, texte) => { try { if (ctx.effets && ctx.effets.journalPersonnel) ctx.effets.journalPersonnel('action', texte, { section: 'orders' }); } catch (e) {} };

// _blockLabelIfExists (mode natif) : l'HISTORIQUE des étiquettes facturées (les annulées ne comptent plus), sinon false.
function historique(o) {
  let hist = Array.isArray(o && o.labelHistory) ? o.labelHistory.filter((h) => h && !h.annuleeLe) : [];
  if (!hist.length && o && o.carrier && (o.trackingNumber || o.labelR2Url || o.cpLabelPdf)) hist = [{ carrier: o.carrier, at: o.labelGeneratedAt || o.shippedAt || null, tracking: o.trackingNumber }];
  return hist.length ? hist : false;
}
// _ensureCarrierSecrets : la configuration des transporteurs relue au serveur, à CHAQUE geste (la base fait foi).
async function recharger(ctx) {
  try {
    const json = await ctx.turso('carriers_fetch_full', {});
    const c = (json && json.carriers && typeof json.carriers === 'object') ? json.carriers : {};
    ctx.magasin.set('elg_carriers_cfg', JSON.stringify(c));
    ctx.magasin.transporteursComplets = true;
    return { ok: true };
  } catch (e) {
    if (ctx.magasin.transporteursComplets && (e && e.message) !== 'unauthorized') return { ok: true, local: true };
    const why = ((e && e.message) === 'unauthorized')
      ? 'votre session du personnel a expiré — déconnectez-vous puis reconnectez-vous au panneau, et réessayez'
      : ('rechargement impossible (' + ((e && e.message) || 'motif inconnu') + ')');
    return { ok: false, reason: why };
  }
}
// _expediteurEtiquette : sur le colis, l'adresse des RETOURS (sa décision « A ») ; incomplète, l'origine des transporteurs.
function expediteur(mg, cp) {
  let r = {}; try { r = JSON.parse(mg.get('elg_return_address') || '{}') || {}; } catch (e) {}
  const pc = String(r.postal || '').replace(/\s/g, '').toUpperCase();
  if (r.street && r.city && /^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(pc)) return { nom: String(r.name || mg.get('elg_brand_name') || 'SANDRIZA'), ligne1: String(r.street), ville: String(r.city), prov: r.province || 'QC', cp: pc };
  return { nom: String(cp.originName || mg.get('elg_brand_name') || 'SANDRIZA'), ligne1: cp.originAddress || '', ville: cp.originCity || '', prov: cp.originProvince || 'QC',
    cp: String(cp.originPostal || '').replace(/\s/g, '').toUpperCase() };
}
const cpOauth = (cp) => !!cp && (cp.api === 'oauth' || (cp.api !== 'soa' && String(cp.apiUsername || '').trim().length >= 32 && String(cp.apiPassword || '').trim().length >= 32));
const cpTransporteur = (cp) => cpOauth(cp) ? 'canadapost-oauth' : 'canadapost-' + (cp.mode || 'sandbox');
function cpEnvoiJson(e) {
  const adr = (a) => ({ addressLine1: a.ligne1, city: a.ville, provState: a.prov, countryCode: 'CA', postalZipCode: a.cp });
  return {
    transmitShipment: true, requestedShippingPoint: e.origineCp,
    deliverySpec: {
      serviceCode: e.service,
      sender: { name: e.expNom, company: e.expNom, contactPhone: e.expTel, addressDetails: adr(e.exp) },
      destination: { name: e.destNom, addressDetails: adr(e.dest) },
      parcelCharacteristics: Object.assign({ weight: Math.round(e.poids * 1000) / 1000 }, e.dims ? { dimensions: { length: +e.dims.l, width: +e.dims.w, height: +e.dims.h } } : {}),
      printPreferences: { outputFormat: '4x6', encoding: 'PDF' },
      preferences: { showPackingInstructions: false },
      settlementInfo: e.contrat ? { contractId: String(e.contrat), intendedMethodOfPayment: 'Account' } : { intendedMethodOfPayment: 'CreditCard' },
    },
  };
}
// Le XML de l'ancienne API : le premier élément d'un nom (texte décodé), comme querySelector(...).textContent.
const decoder = (t) => String(t).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const xmlTexte = (xml, nom) => { const m = new RegExp('<(?:[\\w-]+:)?' + nom + '(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?' + nom + '>').exec(String(xml || '')); return m ? decoder(m[1].replace(/<[^>]*>/g, '')) : null; };
// _cpErrMsg : le message de Postes Canada LISIBLE ; les codes AA* désignent toujours les identifiants.
function cpErrMsg(mg, texte, http) {
  let code = '', desc = '';
  try {
    const j = JSON.parse(String(texte || ''));
    if (j && (j.errorMessage || j.errorDescription || j.error)) { code = String(j.errorCode || ''); desc = [j.errorMessage, j.errorDescription, j.error].filter(Boolean).join(' — '); }
  } catch (e) {}
  if (!code && !desc) {
    const msg = /<(?:[\w-]+:)?message(?:\s[^>]*)?>([\s\S]*?)<\/(?:[\w-]+:)?message>/.exec(String(texte || ''));
    if (msg) {
      code = (xmlTexte(msg[1], 'code') || '').trim(); desc = (xmlTexte(msg[1], 'description') || '').trim();
      if (!code && !desc) desc = decoder(msg[1].replace(/<[^>]*>/g, '')).trim();
    }
  }
  let m = [code, desc].filter(Boolean).join(' — ') || ('HTTP ' + http);
  if (/^AA/i.test(code) || http === 401 || http === 403) {
    const cp = config(mg)['postes-canada'] || {};
    const env = (cp.mode === 'production') ? 'production' : 'test (sandbox)';
    m += ' → Postes Canada refuse les identifiants. Dans Configuration → Transporteurs, vérifiez : '
      + '(1) l\'environnement sélectionné est « ' + env + ' » et la clé API collée est bien celle de CET environnement '
      + '— une clé de développement ne fonctionne pas en production, ni l\'inverse ; '
      + '(2) la clé est complète, au format identifiant:motdepasse ; '
      + '(3) le numéro de client (' + (cp.customerNumber || 'non renseigné') + ') est bien celui rattaché à cette clé.';
  }
  return m;
}
// _uploadLabelToR2 : l'étiquette déposée COMPRESSÉE (gzip), sinon brute ; { url, gzip } ou null.
async function deposer(ctx, b64) {
  if (!b64) return null;
  try {
    let gz = null;
    try { gz = zlib.gzipSync(Buffer.from(b64, 'base64')); } catch (e) { gz = null; }   // même zlib que CompressionStream (Chromium, Windows) : octet pour octet
    if (gz) return { url: await PE.deposer(ctx, 'data:application/gzip;base64,' + gz.toString('base64'), 'docs'), gzip: true };
    return { url: await PE.deposer(ctx, 'data:application/pdf;base64,' + b64, 'docs'), gzip: false };
  } catch (e) { return null; }
}
const ranger = (ctx, id, b64) => {
  deposer(ctx, b64).then((r2) => { F.commandeMaj(ctx, id, r2 ? { labelR2Url: r2.url, labelR2Gzip: r2.gzip, cpLabelPdf: null } : { cpLabelPdf: b64 }); })
    .catch(() => { try { F.commandeMaj(ctx, id, { cpLabelPdf: b64 }); } catch (e) {} });
};
// _recordLabel : la génération notée dans l'historique de la commande.
const noter = (ctx, id, cle, suivi) => { const at = new Date(ctx.maintenant()).toISOString(); return { at, hist: [...((commande(ctx.magasin, id) || {}).labelHistory || []), { carrier: cle, at, tracking: suivi }] }; };
const refus = (motif, detail) => ({ ok: false, motif, detail });

/* ══ POSTES CANADA ══ */
async function creerCP(ctx, id, saisie) {
  const mg = ctx.magasin;
  if (!(await ctx.droit('shipping:edit'))) return refus('droit', '👁 Lecture seule — vous ne pouvez pas générer d\'étiquette.');
  const o = commande(mg, id);
  if (!o) return refus('introuvable', 'Commande introuvable.');
  if (!(saisie && saisie.forcer)) { const h = historique(o); if (h) return { ok: false, motif: 'deja_etiquetee', historique: h }; }
  const sec = await recharger(ctx);
  if (!sec.ok) return refus('secrets', 'Identifiants Postes Canada indisponibles : ' + sec.reason + '.');
  const cp = config(mg)['postes-canada'] || {};
  if (!cp.enabled || !cp.apiUsername || !cp.apiPassword || !cp.customerNumber || !cp.originPostal) {
    const manque = [!cp.enabled && 'transporteur désactivé', !cp.apiUsername && 'identifiant API', !cp.apiPassword && 'mot de passe API',
      !cp.customerNumber && 'numéro de client', !cp.originPostal && 'code postal d\'expédition'].filter(Boolean).join(', ');
    return refus('config', 'Configuration Postes Canada incomplète (' + manque + ') — Configuration → Transporteurs.');
  }
  const xmlEsc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const originPostal = (cp.originPostal || '').replace(/\s/g, '').toUpperCase();
  const originPhone = (cp.originPhone || '').replace(/\D/g, '').substring(0, 10);
  const ad = (o.shipping && o.shipping.address) || {};
  const destZip = (ad.postalCode || '').replace(/\s/g, '').toUpperCase();
  const destName = [o.shipping && o.shipping.firstName, o.shipping && o.shipping.lastName].filter(Boolean).join(' ') || 'Client';
  if (!originPostal || originPostal.length < 6) return refus('origine', 'Code postal expéditeur invalide — Configuration → Transporteurs.');
  if (!destZip || destZip.length < 6) return refus('destination', 'Code postal destinataire manquant dans la commande.');
  if (!cp.originAddress || !cp.originCity) return refus('origine', 'Adresse expéditeur incomplète — Configuration → Transporteurs.');
  if (!originPhone || originPhone.length < 10) return refus('origine', 'Téléphone expéditeur requis (10 chiffres) — Configuration → Transporteurs.');
  const carrier = cpTransporteur(cp);
  const service = String((saisie && saisie.service) || '') || 'DOM.EP';
  const weight = (saisie && parseFloat(saisie.poidsKg) > 0) ? parseFloat(saisie.poidsKg) : 0.5;
  const cn = cp.customerNumber;
  const ex = expediteur(mg, cp);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<shipment xmlns="http://www.canadapost.ca/ws/shipment-v8">
  <transmit-shipment/>
  <requested-shipping-point>${originPostal}</requested-shipping-point>
  <delivery-spec>
    <service-code>${service}</service-code>
    <sender>
      <name>${xmlEsc(ex.nom.substring(0, 44))}</name>
      <company>${xmlEsc(ex.nom.substring(0, 44))}</company>
      <contact-phone>${originPhone}</contact-phone>
      <address-details>
        <address-line-1>${xmlEsc(ex.ligne1.substring(0, 44))}</address-line-1>
        <city>${xmlEsc((ex.ville || 'Montreal').substring(0, 40))}</city>
        <prov-state>${ex.prov}</prov-state>
        <country-code>CA</country-code>
        <postal-zip-code>${ex.cp || originPostal}</postal-zip-code>
      </address-details>
    </sender>
    <destination>
      <name>${xmlEsc(destName.substring(0, 44))}</name>
      <address-details>
        <address-line-1>${xmlEsc((ad.street || '').substring(0, 44))}</address-line-1>
        <city>${xmlEsc((ad.city || 'Montreal').substring(0, 40))}</city>
        <prov-state>${ad.province || 'QC'}</prov-state>
        <country-code>CA</country-code>
        <postal-zip-code>${destZip}</postal-zip-code>
      </address-details>
    </destination>
    <parcel-characteristics>
      <weight>${weight.toFixed(3)}</weight>
    </parcel-characteristics>
    <print-preferences>
      <output-format>4x6</output-format>
    </print-preferences>
    <preferences>
      <show-packing-instructions>false</show-packing-instructions>
    </preferences>
    ${cp.contractId
    ? `<settlement-info><contract-id>${xmlEsc(cp.contractId)}</contract-id><intended-method-of-payment>Account</intended-method-of-payment></settlement-info>`
    : '<settlement-info><intended-method-of-payment>CreditCard</intended-method-of-payment></settlement-info>'}
  </delivery-spec>
</shipment>`;
  const garde = { 'X-SZ-Commande': String(id), 'X-SZ-Prix': (saisie && saisie.prixCents != null) ? String(saisie.prixCents) : '',
    'X-SZ-Cotation': String((saisie && saisie.quoteId) || ''), 'X-SZ-Remplacer': (saisie && saisie.forcer) ? '1' : '' };
  const relais = (chemin) => '/carrier-proxy.php?p=' + encodeURIComponent(chemin);
  let shipmentId = null, trackingPin = null, labelHref = null, sz = null;
  const oa = carrier === 'canadapost-oauth';
  try {
    const resp = oa
      ? await ctx.brut(relais(`/shipping/v1/${cn}/${cn}/shipments`), { method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/json', Accept: 'application/json', 'X-Carrier': carrier, 'X-Carrier-Auth': CLE_SERVEUR }, garde),
        body: JSON.stringify(cpEnvoiJson({ dims: (saisie && saisie.dims) || null, service, origineCp: originPostal, poids: weight, contrat: cp.contractId || '',
          expNom: ex.nom.substring(0, 44), expTel: originPhone, exp: { ligne1: ex.ligne1.substring(0, 44), ville: (ex.ville || 'Montreal').substring(0, 40), prov: ex.prov, cp: ex.cp || originPostal },
          destNom: destName.substring(0, 44), dest: { ligne1: (ad.street || '').substring(0, 44), ville: (ad.city || 'Montreal').substring(0, 40), prov: ad.province || 'QC', cp: destZip } })) })
      : await ctx.brut(relais(`/rs/${cn}/${cn}/shipment`), { method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/vnd.cpc.shipment-v8+xml', Accept: 'application/vnd.cpc.shipment-v8+xml', 'X-Carrier': carrier, 'X-Carrier-Auth': CLE_SERVEUR }, garde),
        body: xml });
    let text = resp.texte;
    // REPRISE : un envoi déjà créé chez Postes Canada mais jamais noté sur la commande — relu, rien n'est racheté.
    let jr0 = null; if (!resp.ok) { try { jr0 = JSON.parse(text); } catch (e) {} }
    if (!resp.ok && jr0 && jr0.motif === 'etiquette_a_reprendre' && jr0.envoi) {
      const ch = oa ? `/shipping/v1/${cn}/${cn}/shipments/${encodeURIComponent(jr0.envoi)}` : `/rs/${cn}/${cn}/shipment/${encodeURIComponent(jr0.envoi)}`;
      const rr = await ctx.brut(relais(ch), { headers: { 'X-Carrier': carrier, 'X-Carrier-Auth': CLE_SERVEUR, Accept: oa ? 'application/json' : 'application/vnd.cpc.shipment-v8+xml' } });
      if (!rr.ok) return refus('reprise_impossible', 'L’étiquette existe chez Postes Canada (envoi ' + jr0.envoi + ') mais n’a pas pu être relue : ' + cpErrMsg(mg, rr.texte, rr.status));
      text = rr.texte;
      try { ctx.avis('Étiquette déjà créée chez Postes Canada : elle est récupérée, rien n’est racheté.', 'info', 8000); } catch (e) {}
    } else if (!resp.ok) {
      let jr = null; try { jr = JSON.parse(text); } catch (e) {}
      if (jr && jr.motif) return refus(jr.motif, String(jr.error || jr.motif));
      return refus('refus_transporteur', 'Postes Canada : ' + cpErrMsg(mg, text, resp.status));
    }
    if (oa) {
      const j = JSON.parse(text);
      sz = j._sz || null; shipmentId = j.shipmentId || null; trackingPin = j.trackingPin || null;
      labelHref = ((j.links || []).find((l) => l && l.rel === 'label') || {}).href || null;
    } else {
      shipmentId = xmlTexte(text, 'shipment-id'); trackingPin = xmlTexte(text, 'tracking-pin');
      const lnk = /<(?:[\w-]+:)?link\b[^>]*\brel="label"[^>]*>/.exec(text) || /<(?:[\w-]+:)?link\b[^>]*\brel='label'[^>]*>/.exec(text);
      const hr = lnk && /\bhref=(["'])(.*?)\1/.exec(lnk[0]);
      labelHref = hr ? decoder(hr[2]) : null;
    }
  } catch (e) { return refus('reseau', 'Erreur réseau : ' + ((e && e.message) || e)); }
  let pdfSaved = false, pdfB64 = null, pdfRefus = '';
  const bloque = (sz && sz.bloque) ? String(sz.bloque) : '';
  // EN BAC À SABLE : NOTRE étiquette d'essai (le manifeste d'exemple de Postes Canada n'est jamais une étiquette).
  if (cp.mode !== 'production' && !bloque) {
    try {
      const svcNom = String((CP_SERVICES.find(([k]) => k === service) || [])[1] || service).replace(/[^ -ɏ]/g, '').replace(/\([^)]*\)/g, '').trim() || service;
      const b64 = await specimen(ctx, { o, ex, service, serviceNom: svcNom, poids: weight, suivi: trackingPin || shipmentId || '' });
      if (b64) { pdfB64 = b64; ranger(ctx, id, b64); pdfSaved = true; }
    } catch (e) {}
  }
  if (labelHref && !pdfSaved) {
    try {
      const lr = await ctx.brut(relais(labelHref.replace(/^https?:\/\/[^/]+/, '')), { headers: { 'X-Carrier': carrier, 'X-Carrier-Auth': CLE_SERVEUR, 'X-Accept': 'application/pdf', 'X-SZ-Commande': String(id) } });
      if (!lr.ok) { try { const e = JSON.parse(lr.texte); if (e && e.motif === 'pas_4x6') pdfRefus = String(e.error || 'pas une étiquette 4×6'); } catch (e2) {} }
      if (lr.ok && !bloque) {
        const data = JSON.parse(lr.texte);
        if (data.pdf) { pdfB64 = data.pdf; ranger(ctx, id, data.pdf); pdfSaved = true; }
      }
    } catch (e) {}
  }
  const tracking = trackingPin || shipmentId || (PREFIXE_CP + '-' + String(ctx.maintenant()).slice(-8));
  const rec = noter(ctx, id, 'postes-canada', tracking);
  F.commandeMaj(ctx, id, { carrier: 'postes-canada', trackingNumber: tracking, cpShipmentId: shipmentId, labelGeneratedAt: rec.at, labelHistory: rec.hist,
    etiquettePrix: (sz && sz.avantTaxes != null) ? +sz.avantTaxes : null, etiquetteBloquee: bloque || (pdfRefus ? pdfRefus : null) });
  journal(ctx, 'Commande ' + o.orderNumber + ' : étiquette Postes Canada créée (suivi ' + tracking + ') — en attente de confirmation d\'impression');
  return { ok: true, transporteur: 'postes-canada', suivi: tracking, pdf: pdfB64 || null, pdfEnregistre: pdfSaved,
    prixFacture: (sz && sz.avantTaxes != null) ? +sz.avantTaxes : null, serviceFacture: (sz && sz.service) || '', bloque: bloque || '', pdfRefus: pdfRefus || '', jeu: (sz && sz.jeu) || '' };
}

/* ══ FEDEX ══ (le relais rend du JSON ; 35 s au plus) */
async function creerFedEx(ctx, id, saisie) {
  const mg = ctx.magasin;
  if (!(await ctx.droit('shipping:edit'))) return refus('droit', '👁 Lecture seule — vous ne pouvez pas générer d\'étiquette.');
  const o = commande(mg, id);
  if (!o) return refus('introuvable', 'Commande introuvable.');
  if (!(saisie && saisie.forcer)) { const h = historique(o); if (h) return { ok: false, motif: 'deja_etiquetee', historique: h }; }
  const fx = config(mg).fedex || {};
  const cp = config(mg)['postes-canada'] || {};
  if (!fx.enabled || !fx.clientId || !fx.clientSecret || !fx.accountNumber) return refus('config', 'Configuration FedEx incomplète — Configuration → Transporteurs.');
  const ex = expediteur(mg, cp);
  const shipper = { name: ex.nom, phone: cp.originPhone || '', street: ex.ligne1, city: ex.ville, province: ex.prov, postal: ex.cp, country: 'CA' };
  if (!shipper.street || !shipper.postal) return refus('origine', 'Adresse expéditeur incomplète — Configuration → Transporteurs.');
  if (!(shipper.phone || '').replace(/\D/g, '').length) return refus('origine', 'Téléphone expéditeur requis — Configuration → Transporteurs.');
  const sh = o.shipping || {}, ad = sh.address || {};
  const recipient = { name: [sh.firstName, sh.lastName].filter(Boolean).join(' ') || 'Client', phone: sh.phone || '', street: ad.street || '', city: ad.city || '',
    province: ad.province || 'QC', postal: ad.postalCode || '', country: ad.country || 'CA' };
  if (!recipient.postal) return refus('destination', 'Code postal destinataire manquant.');
  const service = String((saisie && saisie.service) || '') || 'FEDEX_GROUND';
  const weight = (saisie && parseFloat(saisie.poidsKg) > 0) ? parseFloat(saisie.poidsKg) : 0.5;
  try {
    const resp = await ctx.brut('/fedex-proxy.php', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: fx.mode || 'sandbox', clientSecret: CLE_SERVEUR, service, weightKg: weight, shipper, recipient, reference: o.orderNumber,
        commande: String(id), prixCents: (saisie && saisie.prixCents != null) ? saisie.prixCents : null, quoteId: (saisie && saisie.quoteId) || '',
        dims: (saisie && saisie.dims) || null, options: [], remplacer: !!(saisie && saisie.forcer) }) }, 35000);
    let data = null; const raw = resp.texte;
    try { data = JSON.parse(raw); } catch (e) { data = null; }
    if (!resp.ok || !data || !data.ok) {
      const msg = (data && data.error) || (raw ? raw.slice(0, 400) : ('HTTP ' + resp.status + ' — réponse vide'));
      return refus((data && data.motif) || 'refus_transporteur', (data && data.motif) ? String(msg) : ('FedEx : ' + msg));
    }
    // Le suivi et l'historique tout de suite (ne jamais perdre un suivi facturé) ; le dépôt R2 complète la fiche ensuite.
    const rec = noter(ctx, id, 'fedex', data.trackingNumber);
    F.commandeMaj(ctx, id, { carrier: 'fedex', trackingNumber: data.trackingNumber, cpLabelPdf: data.labelPdf || null, cpShipmentId: null, labelGeneratedAt: rec.at, labelHistory: rec.hist,
      etiquettePrix: data.prixFacture != null ? data.prixFacture / 100 : null, etiquetteBloquee: data.bloque || data.pdfRefuse || null });
    deposer(ctx, data.labelPdf).then((r2) => { if (r2) F.commandeMaj(ctx, id, { labelR2Url: r2.url, labelR2Gzip: r2.gzip, cpLabelPdf: null }); }).catch(() => {});
    journal(ctx, 'Commande ' + o.orderNumber + ' : étiquette FedEx créée (suivi ' + data.trackingNumber + ') — en attente de confirmation d\'impression');
    return { ok: true, transporteur: 'fedex', suivi: data.trackingNumber, pdf: data.labelPdf || null, pdfEnregistre: !!data.labelPdf,
      prixFacture: data.prixFacture != null ? data.prixFacture / 100 : null, bloque: data.bloque || '', pdfRefus: data.pdfRefuse || '' };
  } catch (e) {
    const emsg = e.name === 'AbortError' ? 'FedEx n\'a pas répondu en 35 s (délai dépassé). Vérifiez les identifiants / l\'environnement (test vs production).' : ('Erreur réseau : ' + e.message);
    return refus(e.name === 'AbortError' ? 'delai' : 'reseau', 'FedEx — ' + emsg);
  }
}

/* L'étiquette d'ESSAI (bac à sable) : un PDF 4 × 6 dessiné par jsPDF dans la page des images (admin.js
   _buildSpecimenLabelPdf) ; le code-barres du suivi est calculé ici. */
async function specimen(ctx, x) {
  const o = x.o || {}, a = (o.shipping && o.shipping.address) || {}, ex = x.ex;
  const suivi = String(x.suivi || '').replace(/\s/g, '') || 'ESSAI';
  return ctx.images.executer(require('./images-expedition').SPECIMEN, {
    nom: [o.shipping && o.shipping.firstName, o.shipping && o.shipping.lastName].filter(Boolean).join(' ') || o.customerName || '',
    exp: [ex.nom, ex.ligne1, [ex.ville, ex.prov, ex.cp].filter(Boolean).join(' ')],
    rue: a.street || '', ville: a.city || '', province: a.province || '', cp: a.postalCode || '', pays: a.country || 'CANADA',
    service: x.serviceNom || x.service || 'Colis', suivi, modules: CB.modules(suivi), numero: o.orderNumber || '', poids: x.poids || 0,
  });
}


/* ══ LES ÉTIQUETTES DE RETOUR (admin.js _getReturnAddress, _createReturnLabelCP, _cpCheminEtiquette,
   _retourReprendreEtiquetteCoeur) ══
   ⚠ FACTURÉE elle aussi : le même relais que l'expédition, expéditeur (le client) et destinataire (l'adresse de retour)
   inversés ; le serveur réserve « retour:<id> » (X-SZ-Retour) — une étiquette de retour par demande. */
function adresseRetour(mg) {
  let r = {}; try { r = JSON.parse(mg.get('elg_return_address') || '{}') || {}; } catch (e) { r = {}; }
  const b = (k) => mg.get('elg_biz_' + k) || '';
  let w = parseInt(r.windowDays) || 30; if (w % 2 !== 0) w += 1;
  return { name: r.name || b('name') || 'SANDRIZA', street: r.street || b('address'), city: r.city || b('city'), province: r.province || b('province') || 'QC',
    postal: r.postal || b('postal'), country: r.country || 'Canada', windowDays: w, halfDays: w / 2, splitRefundEnabled: r.splitRefundEnabled !== false };
}
// Mute `r` (cpLabelPdf, cpShipmentId, trackingNumber) ; LÈVE avec un message lisible en cas d'échec — comme le site.
async function creerRetourCP(ctx, r, order, service, weight) {
  const mg = ctx.magasin;
  const cp = config(mg)['postes-canada'] || {};
  if (!cp.enabled || !cp.apiUsername || !cp.customerNumber) throw new Error('Configuration Postes Canada incomplète — Configuration → Transporteurs.');
  const xmlEsc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const sh = (order && order.shipping) || {}, ca = sh.address || {};
  const custZip = (ca.postalCode || '').replace(/\s/g, '').toUpperCase();
  const custName = [sh.firstName, sh.lastName].filter(Boolean).join(' ') || r.customerName || 'Client';
  const custPhone = (sh.phone || '').replace(/\D/g, '').substring(0, 10);
  const ra = adresseRetour(mg);
  const raZip = (ra.postal || '').replace(/\s/g, '').toUpperCase();
  if (!custZip || custZip.length < 6) throw new Error('Code postal du client manquant ou invalide.');
  if (!custPhone || custPhone.length < 10) throw new Error('Téléphone du client manquant ou invalide.');
  if (!raZip || raZip.length < 6 || !ra.street || !ra.city) throw new Error('Adresse de retour incomplète — configurez-la dans Gestion des retours.');
  const carrier = cpTransporteur(cp), cn = cp.customerNumber, oa = carrier === 'canadapost-oauth';
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<shipment xmlns="http://www.canadapost.ca/ws/shipment-v8">
  <transmit-shipment/>
  <requested-shipping-point>${custZip}</requested-shipping-point>
  <delivery-spec>
    <service-code>${service}</service-code>
    <sender>
      <name>${xmlEsc(custName.substring(0, 44))}</name>
      <company>${xmlEsc(custName.substring(0, 44))}</company>
      <contact-phone>${custPhone}</contact-phone>
      <address-details>
        <address-line-1>${xmlEsc((ca.street || '').substring(0, 44))}</address-line-1>
        <city>${xmlEsc((ca.city || 'Montreal').substring(0, 40))}</city>
        <prov-state>${ca.province || 'QC'}</prov-state>
        <country-code>CA</country-code>
        <postal-zip-code>${custZip}</postal-zip-code>
      </address-details>
    </sender>
    <destination>
      <name>${xmlEsc((ra.name || '').substring(0, 44))}</name>
      <address-details>
        <address-line-1>${xmlEsc((ra.street || '').substring(0, 44))}</address-line-1>
        <city>${xmlEsc((ra.city || 'Montreal').substring(0, 40))}</city>
        <prov-state>${ra.province || 'QC'}</prov-state>
        <country-code>CA</country-code>
        <postal-zip-code>${raZip}</postal-zip-code>
      </address-details>
    </destination>
    <parcel-characteristics>
      <weight>${weight.toFixed(3)}</weight>
    </parcel-characteristics>
    <print-preferences>
      <output-format>4x6</output-format>
    </print-preferences>
    <preferences>
      <show-packing-instructions>false</show-packing-instructions>
    </preferences>
    ${cp.contractId
    ? `<settlement-info><contract-id>${xmlEsc(cp.contractId)}</contract-id><intended-method-of-payment>Account</intended-method-of-payment></settlement-info>`
    : '<settlement-info><intended-method-of-payment>CreditCard</intended-method-of-payment></settlement-info>'}
  </delivery-spec>
</shipment>`;
  const relais = (ch) => '/carrier-proxy.php?p=' + encodeURIComponent(ch);
  const resp = oa
    ? await ctx.brut(relais(`/shipping/v1/${cn}/${cn}/shipments`), { method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Carrier': carrier, 'X-Carrier-Auth': CLE_SERVEUR, 'X-SZ-Retour': String(r.id || '') },
      body: JSON.stringify(cpEnvoiJson({ service, origineCp: custZip, poids: weight, contrat: cp.contractId || '', expNom: custName.substring(0, 44), expTel: custPhone,
        exp: { ligne1: (ca.street || '').substring(0, 44), ville: (ca.city || 'Montreal').substring(0, 40), prov: ca.province || 'QC', cp: custZip },
        destNom: (ra.name || '').substring(0, 44), dest: { ligne1: (ra.street || '').substring(0, 44), ville: (ra.city || 'Montreal').substring(0, 40), prov: ra.province || 'QC', cp: raZip } })) })
    : await ctx.brut(relais(`/rs/${cn}/${cn}/shipment`), { method: 'POST',
      headers: { 'Content-Type': 'application/vnd.cpc.shipment-v8+xml', Accept: 'application/vnd.cpc.shipment-v8+xml', 'X-Carrier': carrier, 'X-Carrier-Auth': CLE_SERVEUR, 'X-SZ-Retour': String(r.id || '') },
      body: xml });
  const text = resp.texte;
  if (!resp.ok) {
    let m = oa ? cpErrMsg(mg, text, resp.status) : null;
    if (!oa) { const mm = /<(?:[\w-]+:)?message(?:\s[^>]*)?>([\s\S]*?)<\/(?:[\w-]+:)?message>/.exec(String(text || '')); m = mm ? decoder(mm[1].replace(/<[^>]*>/g, '')) : ('HTTP ' + resp.status); }
    throw new Error('Postes Canada : ' + m);
  }
  let shipmentId = null, trackingPin = null, labelHref = null;
  if (oa) {
    const j = JSON.parse(text);
    shipmentId = j.shipmentId || null; trackingPin = j.trackingPin || null;
    labelHref = ((j.links || []).find((l) => l && l.rel === 'label') || {}).href || null;
  } else {
    shipmentId = xmlTexte(text, 'shipment-id'); trackingPin = xmlTexte(text, 'tracking-pin');
    const lnk = /<(?:[\w-]+:)?link\b[^>]*\brel=["']label["'][^>]*>/.exec(text);
    const hr = lnk && /\bhref=(["'])(.*?)\1/.exec(lnk[0]);
    labelHref = hr ? decoder(hr[2]) : null;
  }
  if (!labelHref) throw new Error('Étiquette non fournie par Postes Canada.');
  const lr = await ctx.brut(relais(labelHref.replace(/^https?:\/\/[^/]+/, '')), { headers: { 'X-Carrier': carrier, 'X-Carrier-Auth': CLE_SERVEUR, 'X-Accept': 'application/pdf' } });
  if (!lr.ok) throw new Error("Impossible de récupérer le PDF de l'étiquette.");
  const data = JSON.parse(lr.texte);
  if (!data.pdf) throw new Error("PDF de l'étiquette introuvable dans la réponse.");
  r.cpLabelPdf = data.pdf;
  r.cpShipmentId = shipmentId;
  r.trackingNumber = trackingPin || shipmentId || r.trackingNumber;
  r.labelPdfDataUrl = null;   // priorité au vrai PDF de Postes Canada
}
// _cpCheminEtiquette : le chemin du PDF d'un envoi DÉJÀ créé (ancienne API : fixe ; nouvelle : le lien `label` de la fiche).
async function cheminEtiquette(ctx, carrier, cn, shipId) {
  if (carrier !== 'canadapost-oauth') return `/rs/${cn}/${cn}/shipment/${shipId}/artifact`;
  const r = await ctx.brut('/carrier-proxy.php?p=' + encodeURIComponent(`/shipping/v1/${cn}/${cn}/shipments/${shipId}`), { headers: { 'X-Carrier': carrier, 'X-Carrier-Auth': CLE_SERVEUR, Accept: 'application/json' } });
  if (!r.ok) throw new Error(cpErrMsg(ctx.magasin, r.texte, r.status));
  let href = null;
  try { href = ((JSON.parse(r.texte).links || []).find((l) => l && l.rel === 'label') || {}).href || null; } catch (e) {}
  if (!href) throw new Error('Postes Canada ne donne pas de lien d’étiquette pour cet envoi.');
  return href.replace(/^https?:\/\/[^/]+/, '');
}
/* LE RECOURS : le PDF d'une étiquette de retour dont l'ENVOI EXISTE (cpShipmentId), redemandé SANS le recréer —
   régénérer commanderait un SECOND envoi facturé. La liste est relue APRÈS l'appel (des secondes chez Postes Canada). */
async function reprendreRetour(ctx, id, ecrireListe) {
  const lireRet = () => { try { const v = JSON.parse(ctx.magasin.get('elg_return_requests')); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const cle = String(id || '');
  const r = lireRet().find((x) => x.id === cle);
  if (!r) return { ok: false, motif: 'introuvable' };
  if (!r.cpShipmentId) return { ok: false, motif: 'envoi_absent' };
  const sec = await recharger(ctx);
  if (!sec.ok) return { ok: false, motif: 'identifiants', detail: sec.reason || '' };
  const cp = config(ctx.magasin)['postes-canada'] || {};
  if (!cp.apiUsername || !cp.apiPassword || !cp.customerNumber) return { ok: false, motif: 'config', detail: [!cp.apiUsername && 'identifiant API', !cp.apiPassword && 'mot de passe API', !cp.customerNumber && 'numéro de client'].filter(Boolean).join(', ') };
  const carrier = cpTransporteur(cp), cn = cp.customerNumber;
  try {
    const ch = await cheminEtiquette(ctx, carrier, cn, r.cpShipmentId);
    const lr = await ctx.brut('/carrier-proxy.php?p=' + encodeURIComponent(ch), { headers: { 'X-Carrier': carrier, 'X-Carrier-Auth': CLE_SERVEUR, 'X-Accept': 'application/pdf' } });
    if (!lr.ok) return { ok: false, motif: 'cp_refus', detail: cpErrMsg(ctx.magasin, lr.texte || '', lr.status) };
    const data = JSON.parse(lr.texte);
    if (!data.pdf) return { ok: false, motif: 'pdf_absent' };
    const frais = lireRet(), cible = frais.find((x) => x.id === cle);
    if (!cible) return { ok: false, motif: 'introuvable' };
    cible.cpLabelPdf = data.pdf;
    const enr = (await ecrireListe(frais)) !== false;
    return { ok: true, pdf: data.pdf, enregistre: enr };
  } catch (e) { return { ok: false, motif: 'reseau', detail: String((e && e.message) || e) }; }
}
module.exports = { creerCP, creerFedEx, historique, recharger, expediteur, cpErrMsg, deposer, adresseRetour, creerRetourCP, reprendreRetour };
