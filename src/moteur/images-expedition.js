'use strict';
/* ══ L'ÉTIQUETTE D'ESSAI (bac à sable) — admin.js _buildSpecimenLabelPdf, en routine de page ══
   Un PDF 4 × 6 (288 × 432 pt) dessiné par jsPDF : bandeau du service, expéditeur, destinataire en grand, code-barres du
   suivi (modules Code 128 calculés par le moteur), la mention SPÉCIMEN et son filigrane. Rend le PDF en base64.
   ⚠ Routine en CHAÎNE (exécutée dans la page des images) : pas de « \/ » à perdre ici. */
const SPECIMEN = `async function (x) {
  if (!(window.jspdf && window.jspdf.jsPDF)) {
    await new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js';
      s.onload = function () { ok(); }; s.onerror = function () { ko(new Error('Impossible de charger la bibliothèque PDF.')); }; document.head.appendChild(s); });
  }
  var jsPDF = window.jspdf.jsPDF;
  var W = 288, H = 432, M = 14;
  var doc = new jsPDF({ unit: 'pt', format: [W, H] });
  doc.setDrawColor(0); doc.setLineWidth(1.4); doc.rect(M - 6, M - 6, W - 2 * (M - 6), H - 2 * (M - 6));
  doc.setFillColor(0); doc.rect(M - 6, M - 6, W - 2 * (M - 6), 30, 'F');
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
  doc.text(String(x.service || 'Colis').toUpperCase(), M, M + 13);
  doc.setFontSize(8); doc.text('SPÉCIMEN', W - M, M + 13, { align: 'right' });
  var y = M + 40;
  doc.setTextColor(0);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.text('DE / FROM', M, y); y += 10;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
  x.exp.forEach(function (l) { if (l) { doc.text(String(l).slice(0, 48), M, y); y += 10; } });
  y += 4; doc.setLineWidth(0.8); doc.line(M - 6, y, W - M + 6, y); y += 14;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.text('À / TO', M, y); y += 14;
  doc.setFontSize(13); doc.text(String(x.nom).toUpperCase().slice(0, 30), M, y); y += 16;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
  doc.text(String(x.rue || '').toUpperCase().slice(0, 34), M, y); y += 14;
  doc.text([String(x.ville || '').toUpperCase(), String(x.province || '').toUpperCase(), String(x.cp || '').toUpperCase()].filter(Boolean).join('  ').slice(0, 34), M, y); y += 14;
  doc.text(String(x.pays || 'CANADA').toUpperCase(), M, y); y += 10;
  doc.setLineWidth(0.8); doc.line(M - 6, y, W - M + 6, y); y += 12;
  var mods = x.modules;
  if (mods) {
    var larg = W - 2 * M, mod = larg / mods.totalModules, hb = 62;
    doc.setFillColor(0);
    mods.bars.forEach(function (b) { doc.rect(M + b.x * mod, y, b.w * mod, hb, 'F'); });
    y += hb + 12;
  }
  doc.setFont('courier', 'bold'); doc.setFontSize(11); doc.text(x.suivi.replace(/(.{4})/g, '$1 ').trim(), W / 2, y, { align: 'center' }); y += 16;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
  doc.text('Commande ' + (x.numero || '') + (x.poids ? '  ·  ' + (+x.poids).toFixed(3).replace('.', ',') + ' kg' : '') + '  ·  ' + new Date().toLocaleDateString('fr-CA'), W / 2, y, { align: 'center' });
  doc.setFillColor(255, 255, 255); doc.setDrawColor(0); doc.setLineWidth(1.2);
  doc.rect(M, H - M - 40, W - 2 * M, 30);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
  doc.text('SPÉCIMEN — NON VALABLE POUR L’EXPÉDITION', W / 2, H - M - 27, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7);
  doc.text('Étiquette d’essai générée par Sandriza (bac à sable) — aucun envoi réel', W / 2, H - M - 16, { align: 'center' });
  try {
    doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity: 0.12 }));
    doc.setFont('helvetica', 'bold'); doc.setFontSize(46); doc.text('SPÉCIMEN', W / 2, H / 2 + 20, { align: 'center', angle: 35 });
    doc.restoreGraphicsState();
  } catch (e) {}
  return doc.output('datauristring').split(',')[1];
}`;
module.exports = { SPECIMEN };
