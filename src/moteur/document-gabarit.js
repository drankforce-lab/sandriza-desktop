'use strict';
/* (2026-12-01) LE document DU MOTEUR pour les cœurs qui ne s'en servent que pour LIRE LE TEXTE d'un HTML
   (document.createElement('template') → innerHTML → content.textContent) — tiré de domaines/newsletter.js, partagé.
   Tout autre élément lève : il n'y a pas de page dans le moteur. */
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â',
  ccedil: 'ç', ocirc: 'ô', icirc: 'î', ucirc: 'û', ugrave: 'ù', euml: 'ë', iuml: 'ï', Eacute: 'É', Egrave: 'È', Agrave: 'À', Ccedil: 'Ç',
  laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…', ndash: '–', mdash: '—', middot: '·', copy: '©', reg: '®', euro: '€' };
const texteDeHtml = (h) => String(h == null ? '' : h)
  .replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, '')
  .replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') { const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return isFinite(n) ? String.fromCodePoint(n) : m; }
    return Object.prototype.hasOwnProperty.call(ENT, e) ? ENT[e] : m;
  });
const document = {
  createElement: (t) => {
    if (t !== 'template') throw new Error('document.createElement(' + t + ') : pas de page dans le moteur');
    const o = { content: { textContent: '' } };
    Object.defineProperty(o, 'innerHTML', { set: (v) => { o.content.textContent = texteDeHtml(v); }, get: () => '' });
    return o;
  },
};
module.exports = { document, texteDeHtml };
