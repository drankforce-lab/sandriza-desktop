'use strict';
/* LES FONDS DES BIJOUX (2027-01-02) — six fonds au choix, et un seul par produit. Vrais modules, relais simulés : aucun appel payant, aucun navigateur. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const FB = require('../src/moteur/fonds-bijoux'), ST = require('../src/moteur/domaines/studio'), PD = require('../src/moteur/photos-donnees');
let ko = 0; const v = (n, c, d) => { console.log((c ? '  ✓ ' : '  ✗ ') + n + (c ? '' : ' → ' + String(JSON.stringify(d)).slice(0, 500))); if (!c) ko++; };
const D = 'data:image/png;base64,', ORIG = D + 'T1JJRw==', P1 = D + 'UFJFVQ==', P2 = D + 'UFJFRA==';
const monter = (items) => { const gens = []; let enCours = 0, max = 0, k = 0; const seuils = [];
  const ctx = { etat: {}, session: async () => true, droit: async () => true, maintenant: () => Date.now(), aleatoire: () => 0.5, magasin: { get: () => null, set() {} },
    images: { bijouPreparer: async () => ({ image: D + 'UFJFVA==' }), versJpeg: async (x) => x, bijouAccorder: async (d, r, s) => { seuils.push(s); return { image: r, largeur: 2048, hauteur: 2048, avant: 5, apres: 1 }; } },
    post: async (ch, c) => { let j = { ok: true, image: ORIG }; if (ch === 'photoroom-proxy.php') j = { ok: true, geste: 'bijou', coutMax: 0.152 };
      else if (/nano-banana/.test(c.modele)) { enCours++; max = Math.max(max, enCours); await new Promise((o) => setTimeout(o, 5)); enCours--; gens.push(c.entree); j = { ok: true, image: k++ ? P2 : P1 }; } return { json: j, httpOk: true, status: 200 }; } };
  PD.lire = () => ({ items: items || [] }); PD.lireAvecMemoire = PD.lire; PD.persister = async () => {};
  return { ctx, gens, seuils, max: () => max, T: (o) => ST['studio:traiter'](ctx, Object.assign({ geste: 'bijou', image: ORIG, produitNom: 'Bague', prixAnnonce: 0.152 }, o)) }; };
(async () => {
  const noms = Object.keys(FB.FONDS); v('six fonds', noms.length === 6, noms);
  const socle = fs.readFileSync(path.join(__dirname, '../src/fenetres/socle.js'), 'utf8'), liste = [...socle.slice(socle.indexOf('var SZ_FONDS_BIJOU'), socle.indexOf('function szFondsBijou')).matchAll(/\['([a-z]+)', /g)].map((x) => x[1]);
  v('la liste affichée est celle du moteur', liste.slice().sort().join() === noms.slice().sort().join(), liste);
  for (const f of noms) { const m = monter(), r = await m.T({ fond: f }), q = m.gens[0].prompt;
    v(f + ' : consigne complète et fidèle', r.ok && r.fond === f && r.decor === 'bijou_' + f && q.includes(FB.FONDS[f]) && (q.match(/Background:|Pure white background/g) || []).length === 1 && /line for line/.test(q) && /ONE metal colour/.test(q) && /coloured marker/.test(q) && q.length < 4000 && m.seuils[0] === (f === 'blanc' ? 0 : 24), [q.length, m.seuils]); }
  { const m = monter(); const a = await m.T({ fond: 'marbre', produit: 'p1' }), b = await m.T({ fond: 'marbre', produit: 'p1' });
    v('2e photo : la 1re part en image de fond', a.ok && b.ok && m.gens[0].image_urls.length === 1 && m.gens[1].image_urls.length === 2 && m.gens[1].image_urls[1] === P1 && /reproduce ONLY its background/.test(m.gens[1].prompt) && m.gens[1].prompt.length < 4000, m.gens[1]);
    const c = await m.T({ fond: 'ardoise', produit: 'p1' }); v('autre fond demandé : celui du produit est gardé, et dit', c.fond === 'marbre' && c.fondGarde === true, c);
    const d = await m.T({ fond: 'ardoise', produit: 'p1', fondForce: true }); v('changé exprès : nouveau fond, sans l’ancienne image', d.fond === 'ardoise' && m.gens[3].image_urls.length === 1 && /charcoal slate/.test(m.gens[3].prompt), d);
    const e = await m.T({ fond: 'ardoise', produit: 'p1', fondForce: true }); v('… et les suivantes suivent le nouveau', e.fond === 'ardoise' && m.gens[4].image_urls.length === 2, e);
    const g = await m.T({ fond: 'satin', produit: 'p2' }); v('un autre produit garde son choix', g.fond === 'satin' && m.gens[5].image_urls.length === 1, g); }
  { const m = monter(), l = await Promise.all([m.T({ fond: 'pierre', produit: 'p1' }), m.T({ fond: 'beige', produit: 'p1' })]); v('deux photos lancées ensemble : l’une après l’autre, même fond', m.max() === 1 && l.every((x) => x.fond === 'pierre') && m.gens[1].image_urls.length === 2, l); }
  { const m = monter([{ id: 'i1', linkedId: 'p9', decor: 'bijou_satin', src: P1 }, { id: 'i2', linkedId: 'p9', decor: 'set_rose', src: P2 }]), r = await m.T({ fond: 'pierre', produit: 'p9' });
    v('photo faite un autre jour : son fond est repris', r.fond === 'satin' && m.gens[0].image_urls[1] === P1, r); v('la fiche connaît ce fond', (await ST['studio:fondBijou'](m.ctx, 'p9')).fond === 'satin');
    v('un décor de mannequin n’est pas un fond de bijou', FB.duDecor('set_rose') === '' && FB.duDecor('bijou_xxx') === ''); }
  { const m = monter(), r = await m.T({ fond: 'pierre', produit: 'p1', correction: 'trop jaune', precedent: P2 }); v('correction : l’essai précédent, jamais trois images', r.ok && m.gens[0].image_urls.length === 2 && /polish and background/.test(m.gens[0].prompt), m.gens[0]); }
  { const m = monter(), r = await m.T({ fond: 'blanc', produit: 'p1' }); await m.T({ fond: 'blanc', produit: 'p1' }); v('fond blanc : aucune image de fond à envoyer', r.ok && m.gens[1].image_urls.length === 1); }
  { const L = [{ id: 'a', linkedId: 'n1', src: P1 }, { id: 'b', linkedId: 'n2', src: P1 }], m = monter(L), r = await ST['studio:fondLier'](m.ctx, { fond: 'marbre', produit: 'n1' }); v('produit créé de l’import : ses photos portent le fond', r.ok && r.photos === 1 && L[0].decor === 'bijou_marbre' && !L[1].decor, [r, L]); }
  // le contrôle de qualité n'exige pas un fond uni derrière un bijou posé sur un décor
  const IS = require('../src/moteur/domaines/import-photos-studio').interne || {};
  if (IS.juger) { const px = { largeur: 2048, hauteur: 2048, fondUni: 20, hauteurRel: 99, largeurRel: 99, coupe: true, nettete: 1, netteteOrig: 9 };
    v('décor : ni fond uni ni cadrage exigés ; blanc : toujours', !IS.juger(px, null, null, null, 'bijou', null, true).controles.some((c) => /fond|cadrage|nettete/.test(c.cle)) && IS.juger(px, null, null, null, 'bijou', null, false).controles.some((c) => c.cle === 'fond')); } else v('juger exporté', false);
  // les quatre fenêtres : leur script se lit, et la liste y est
  for (const f of ['import', 'studio', 'produit', 'import-photos']) { const fab = Object.values(require('../src/fenetres/' + f + '.js')).find((x) => typeof x === 'function'); let h = '', e = ''; try { h = String(fab('')); } catch (x) { e = String(x); }
    for (const s of h.matchAll(/<script>([\s\S]*?)<\/script>/g)) try { new vm.Script(s[1]); } catch (x) { e = String(x); }
    v('fenêtre ' + f + ' : script lisible, fonds présents', !e && /function szFondsBijou/.test(h), e); }
  const main = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8'); v('opérations permises par la coquille', /'studio:fondBijou'/.test(main) && /'studio:fondLier'/.test(main));
  console.log(ko ? '\n✗ ' + ko + ' ÉCHEC(S)' : '\nTOUT EST BON'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
