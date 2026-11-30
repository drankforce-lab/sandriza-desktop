'use strict';
/* ══ DES ROUTINES QUI NE PEUVENT TOURNER QUE DANS LA PAGE (le contexte de l'application ET le banc les emploient) ══
   Une seule définition pour les deux : le banc exécute la MÊME routine que l'application, dans la même page que le site. */
module.exports = {
  /* pont.js factureLire : la facture telle que billing.js la compose (_renderInvoiceHTML — gabarit, taxes, marque, langue
     du client) et les règles .invoice-* telles que servies, avec la PALETTE PAPIER FIXE (une facture s'imprime sur du
     blanc, ses couleurs n'ont pas de thème). Rend { html, css } ou null. */
  FACTURE_HTML: `async function (invId) {
    if (typeof Billing === 'undefined' || !Billing._renderInvoiceHTML || typeof DB === 'undefined') return null;
    var inv = null; try { inv = DB.getInvoiceById(String(invId || '')) || null; } catch (e) { inv = null; }
    if (!inv) return null;
    var html = ''; try { html = Billing._renderInvoiceHTML(inv) || ''; } catch (e) { html = ''; }
    if (!html) return null;
    var debut = html.indexOf('<div class="modal-body'); if (debut >= 0) html = html.slice(debut);
    var css = '';
    try {
      for (var f = 0; f < document.styleSheets.length; f++) {
        var regles = null; try { regles = document.styleSheets[f].cssRules; } catch (e) { continue; }
        if (!regles) continue;
        for (var i = 0; i < regles.length; i++) { var r = regles[i]; if (r.selectorText && r.selectorText.indexOf('.invoice') >= 0) css += r.cssText + ' '; }
      }
      var rac = getComputedStyle(document.documentElement);
      var accent = (rac.getPropertyValue('--c-accent') || '').trim() || '#b45309';
      var police = (rac.getPropertyValue('--font-heading') || '').trim() || 'Georgia, serif';
      css += ':root{--c-border:#e2e0da;--c-black:#111;--c-accent:' + accent + ';--c-text:#1a1a1a;--c-text-muted:#6b7280;--c-error:#b91c1c;--c-success:#15803d'
        + ';--radius:8px;--radius-lg:12px;--font-heading:' + police + '}';
    } catch (e) { css = ''; }
    return { html: html, css: css };
  }`,
};
