'use strict';
/* Scénarios de parité — produit:decrire (« Rédiger avec l'IA ») : la photo relue et ramenée en JPEG dans la page
   d'images, la consigne recopiée mot pour mot, la seconde demande quand une fibre ou un anglicisme passe. Le relais
   est le faux serveur : aucun appel payant. */
const SESSION = { token: 'jeton-banc', staffId: 's1', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFUlEQVR4nGP8z8Dwn4GBgYmBgYEBAB0JAgD3wHJ8AAAAAElFTkSuQmCC';
const IA = (json, max, status) => ({ fichier: 'ia-texte-proxy.php', json, max, status });
const D = (o) => Object.assign({ nom: 'Chandail Kamouraska', categorie: 'hauts', couleurs: ['camel', 'noir'], imageDataUrl: PNG }, o || {});
const S = (nom, donnees, serveur, extra) => Object.assign({ nom, op: 'produit:decrire', args: [donnees], session: SESSION, staff: STAFF,
  base: { elg_brand_name: 'SANDRIZA TEST' }, serveur }, extra || {});
const OK = IA({ ok: true, texte: '« Un chandail doux et enveloppant, parfait pour les soirées fraîches. »' });

module.exports = [
  S('sans session', D(), [], { session: null, staff: null }),
  S('sans droit', D(), [], { droits: ['products'] }),
  S('photo absente', D({ imageDataUrl: '' }), []),
  S('données absentes', null, []),
  S('description, ton par défaut', D(), [OK]),
  S('description, ton sobre, couleurs en texte', D({ ton: 'sobre', couleurs: 'camel' }), [OK]),
  S('ton inconnu, sans marque', D({ ton: 'joyeux', categorie: '' }), [OK], { base: {} }),
  S('nom et description', D({ avecNom: true }), [IA({ ok: true, structure: { nom: '« Chandail Margaux. »', description: 'Une maille douce et légère.' } })]),
  S('nom seul rendu', D({ avecNom: true }), [IA({ ok: true, structure: { nom: 'Veste Tadoussac' } })]),
  S('photo R2 relue', D({ imageDataUrl: 'https://photos.sandriza.com/products/2026/decrire-a.webp' }),
    [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: true, dataUrl: PNG } }, OK]),
  S('photo R2 introuvable', D({ imageDataUrl: 'https://photos.sandriza.com/products/2026/decrire-b.webp' }),
    [{ fichier: 'r2-upload.php', action: 'fetch', json: { ok: false, error: 'absent' } }]),
  S('photo illisible', D({ imageDataUrl: 'data:image/png;base64,AAAA' }), []),
  S('fibre nommée : seconde demande propre', D(), [IA({ ok: true, texte: 'Un chandail en coton doux.' }, 1), OK]),
  S('fibre et anglicisme restés', D({ avecNom: true }), [IA({ ok: true, structure: { nom: 'Top Margaux', description: 'Un look casual en laine.' } })]),
  S('clé absente', D(), [IA({ ok: false, motif: 'cle_absente' }, undefined, 500)]),
  S('clé manquante (dans le message)', D(), [IA({ ok: false, error: 'Clé API manquante' })]),
  S('relais : corps JSON null', D(), [IA(null, undefined, 502)]),
  S('relais : page d’erreur (pas du JSON)', D(), [Object.assign(IA(null, undefined, 502), { brut: '<html>Bad gateway</html>' })]),
  S('refus du relais', D(), [IA({ ok: false, error: 'plafond de dépense atteint' }, undefined, 429)]),
  S('réponse vide', D(), [IA({ ok: true, texte: '  «  » ' })]),
  S('nom et description vides', D({ avecNom: true }), [IA({ ok: true, structure: {} })]),
  // collection:decrire (admin.js _redigerDescription : la même rédaction, « collection de mode », sans nom)
  ...(() => { const C = (nom, donnees, serveur, extra) => Object.assign(S(nom, donnees, serveur, extra), { op: 'collection:decrire' });
    return [
      C('collection : sans droit', { nom: 'Hiver doux', imageDataUrl: PNG }, [], { droits: ['products'] }),
      C('collection : photo absente', { nom: 'Hiver doux' }, []),
      C('collection : la description', { nom: 'Hiver doux', imageDataUrl: PNG }, [OK]),
      C('collection : clé absente', { nom: 'Hiver doux', imageDataUrl: PNG }, [IA({ ok: false, error: 'cle_absente' }, undefined, 412)]),
    ]; })(),
];
