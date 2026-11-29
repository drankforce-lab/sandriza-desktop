'use strict';
/* ══ LE TRAVAIL D'IMAGE DU MOTEUR — exécuté dans une PAGE LOCALE (jamais une adresse web) ══
   Le canevas n'existe que dans un moteur de rendu : ce code tourne dans une page cachée livrée avec l'application
   (contexte.js) et, au banc de parité, dans l'onglet Chrome du banc — les octets produits doivent être IDENTIQUES à ceux
   du site. Chaque fonction est une CHAÎNE évaluée dans la page : elle ne doit rien emprunter au site.

   COMPRESSER — data.js _compressForUpload : une image de plus de 1 400 px est réduite, réencodée en WebP 0,82 (JPEG à
   défaut) ; on garde la plus légère des deux versions. Ce qui n'est pas une image passe tel quel. */
const COMPRESSER = `(dataUrl) => new Promise((resolve) => {
  const mm = /^data:([^;]+);base64,/.exec(dataUrl || '');
  const mime = mm ? mm[1].toLowerCase() : '';
  if (!/^image\\/(jpeg|jpg|png|webp|bmp)$/.test(mime)) { resolve(dataUrl); return; }
  try {
    const img = new Image();
    img.onload = () => {
      let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (!w || !h) { resolve(dataUrl); return; }
      const MAX = 1400;
      if (w > MAX || h > MAX) { const r = Math.min(MAX / w, MAX / h); w = Math.round(w * r); h = Math.round(h * r); }
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      let out = c.toDataURL('image/webp', 0.82);
      if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', 0.82);
      resolve(out.length < (dataUrl || '').length ? out : dataUrl);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  } catch (e) { resolve(dataUrl); }
})`;

/* VERS_JPEG — admin.js _enDataUrl : la photo envoyée à l'IA d'écriture, 1 280 px au plus, sur fond blanc, JPEG 0,86.
   Rend null si l'image ne se lit pas (le moteur en fait « photo_illisible »). */
const VERS_JPEG = `(s) => new Promise((ok) => {
  const im = new Image();
  im.onload = () => {
    const k = Math.min(1, 1280 / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round((im.naturalWidth || 1) * k)); c.height = Math.max(1, Math.round((im.naturalHeight || 1) * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    ok(c.toDataURL('image/jpeg', 0.86));
  };
  im.onerror = () => ok(null);
  im.src = s;
})`;

module.exports = { COMPRESSER, VERS_JPEG };
