'use strict';
/* ══ LE DOMAINE PHOTOS (étape 3) — RÉÉCRIT d'après pont.js photos* et photos.js (sa décision : réécriture complète) ══ */
const { non } = require('../outils');
const SD = require('../site-data');
const PH = require('../photos-donnees');

// pont.js _photosVue : la photothèque n'est servie qu'aux droits qui ouvrent la fiche produit ou la photothèque.
const vue = async (ctx) => (await ctx.droit('photos')) || (await ctx.droit('products')) || (await ctx.droit('inventory'));

module.exports = {
  /* pont.js photosListe : toute la liste (session: true), ou { page, parPage, q } : la page seule, une adresse https
     telle quelle, sinon une vignette de 160 px (la photo entière se demande avec photos:source). */
  'photos:liste': async (ctx, f) => {
    if (!(await ctx.session())) return non('session');
    if (!(await vue(ctx))) return non('droit');
    const items = PH.lire(ctx.magasin).items.map(PH.ligneListe);
    if (!SD.pageDemandee(f)) return { ok: true, photos: items, session: true };
    const v = items.filter((x) => SD.qTient(f.q, x.code, x.nom, x.rattacheA, x.codeProduit));
    const pg = SD.couper(v, f, 24);
    const ids = pg.lignes.filter((x) => !/^https?:\/\//i.test(String(x.src || ''))).map((x) => x.id);
    let vig = {};
    if (ids.length) { try { vig = ((await PH.vignettes(ctx, { ids, cote: 160, ordre: 'liste' })) || {}).vignettes || {}; } catch (e) { vig = {}; } }
    const lignes = pg.lignes.map((x) => {
      const url = /^https?:\/\//i.test(String(x.src || '')) ? String(x.src) : '';
      return Object.assign({}, x, { src: url, vignette: url || vig[x.id] || '', entiere: !url });
    });
    return Object.assign({ ok: true, session: true }, pg, { lignes, photos: lignes });
  },
  // pont.js photosSource : la photo ENTIÈRE d'une ligne du sélecteur.
  'photos:source': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await vue(ctx))) return non('droit');
    const x = PH.lire(ctx.magasin).items.map(PH.ligneListe).find((p) => String(p.id) === String(id || ''));
    if (!x || !x.src) return non('introuvable');
    return { ok: true, id: x.id, src: x.src };
  },
};
