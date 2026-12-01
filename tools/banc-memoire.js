'use strict';
/* Banc de la mémoire native (src/moteur/memoire.js) — sans Electron : un coffre FACTICE (inversion d'octets) tient lieu
   de safeStorage. Chaque acte est une promesse de memoire.js ; un acte qui échoue fait sortir en 1.
     node tools/banc-memoire.js */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { MemoireNative } = require('../src/moteur/memoire');

const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'sz-banc-memoire-'));
const fichier = path.join(dossier, 'memoire', 'donnees.bin');
const coffre = (dispo) => ({
  disponible: () => dispo,
  chiffrer: (t) => Buffer.from(Buffer.from(t, 'utf8').map((o) => o ^ 0xA5)),
  dechiffrer: (b) => Buffer.from(b.map((o) => o ^ 0xA5)).toString('utf8'),
});
let fautes = 0;
const acte = (nom, ok) => { console.log((ok ? '  ✓ ' : '  ✗ ') + nom); if (!ok) fautes++; };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  try {
    // 1. sans coffre : rien sur le disque, jamais
    const a = new MemoireNative({ fichier, coffre: coffre(false), delai: 10 });
    a.set('elg_users', '[{"id":"u1","email":"lea@exemple.ca"}]');
    await attendre(40);
    acte('sans coffre : aucun fichier écrit', !fs.existsSync(fichier) && a.etatDisque === 'sans_coffre');
    acte('sans coffre : la mémoire vive garde la valeur', a.get('elg_users').includes('u1'));

    // 2. avec coffre : une rafale → une écriture, chiffrée, atomique
    const b = new MemoireNative({ fichier, coffre: coffre(true), delai: 20 });
    let ecritures = 0; const ecrire = fs.writeFileSync; fs.writeFileSync = (...x) => { ecritures++; return ecrire(...x); };
    for (let i = 0; i < 50; i++) b.set('elg_k' + i, 'v' + i);
    b.produitsComplets = true;
    b.set('elg_orders', '[{"id":"o1","email":"lea@exemple.ca"}]');
    await attendre(80);
    fs.writeFileSync = ecrire;
    acte('rafale de 51 écritures → une seule écriture disque', ecritures === 1);
    const brut = fs.readFileSync(fichier);
    acte('le fichier ne contient aucun clair', !brut.toString('utf8').includes('lea@exemple.ca') && !brut.toString('latin1').includes('elg_orders'));
    acte('aucun fichier temporaire laissé', !fs.existsSync(fichier + '.tmp'));

    // 3. relecture
    const c = new MemoireNative({ fichier, coffre: coffre(true) });
    const n = c.charger();
    acte('relecture : 51 clés et l’état des produits', n === 51 && c.get('elg_k49') === 'v49' && c.produitsComplets === true && c.etatDisque === 'lu');

    // 4. supprimer une clé absente : pas d'écriture
    const d = new MemoireNative({ fichier, coffre: coffre(true), delai: 10 }); d.charger();
    d.del('elg_absente');
    acte('supprimer une clé absente ne salit rien', d.sale === false);
    d.del('elg_k0'); d.vider();
    const e = new MemoireNative({ fichier, coffre: coffre(true) }); e.charger();
    acte('supprimer une clé présente : elle disparaît du disque', e.get('elg_k0') === null && e.get('elg_k1') === 'v1');

    // 5. un fichier illisible (autre session, coffre changé) est écarté, jamais à moitié lu
    fs.writeFileSync(fichier, Buffer.from('n’importe quoi'));
    const f = new MemoireNative({ fichier, coffre: coffre(true) });
    acte('fichier illisible : 0 clé, état « illisible »', f.charger() === 0 && f.etatDisque === 'illisible' && f.cles().length === 0);

    // 6. une écriture qui échoue laisse l'ancienne version entière
    const g = new MemoireNative({ fichier, coffre: coffre(true), delai: 10 });
    g.set('elg_a', '1'); g.vider();
    const avant = fs.readFileSync(fichier);
    const renommer = fs.renameSync; fs.renameSync = () => { throw new Error('disque plein'); };
    g.set('elg_a', '2'); const ok = g.vider();
    fs.renameSync = renommer;
    acte('échec d’écriture : signalé, ancienne version intacte, pas de temporaire', ok === false && g.etatDisque === 'echec'
      && Buffer.compare(avant, fs.readFileSync(fichier)) === 0 && !fs.existsSync(fichier + '.tmp'));

    // 6b. À LA DÉCONNEXION : les données oubliées, l'écran de connexion garde le sien — sur le disque aussi
    const h = new MemoireNative({ fichier, coffre: coffre(true), delai: 10 });
    h.set('elg_orders', '[{"id":"o1","email":"lea@exemple.ca"}]'); h.set('elg_staff_remember_user', 'bobby'); h.set('elg_brand_name', 'SANDRIZA'); h.vider();
    h.oublierSauf(['elg_staff_remember_user', 'elg_brand_name']);
    const h2 = new MemoireNative({ fichier, coffre: coffre(true) }); h2.charger();
    acte('déconnexion : les commandes oubliées (mémoire ET disque), le nom retenu et la marque gardés', h.get('elg_orders') === null && h2.get('elg_orders') === null
      && h2.get('elg_staff_remember_user') === 'bobby' && h2.get('elg_brand_name') === 'SANDRIZA');
    // 7. oublier : mémoire et fichier
    g.oublier();
    acte('oublier : mémoire vide et fichier retiré', g.cles().length === 0 && !fs.existsSync(fichier));
  } finally {
    try { fs.rmSync(dossier, { recursive: true, force: true }); } catch (e) {}
  }
  console.log(fautes ? '✗ MÉMOIRE NATIVE : ' + fautes + ' faute(s)' : '✓ MÉMOIRE NATIVE : tous les actes tiennent');
  process.exit(fautes ? 1 : 0);
})();
