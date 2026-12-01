'use strict';
/* ESSAI DE tableau:ouvrir EN MODE NATIF (sans navigateur) — l'opération est NATIF SEULEMENT : le banc de parité ne peut pas la
   comparer (sa page n'est pas une administration ouverte, son renderSection s'arrête avant la vue native). Ici, un contexte
   FACTICE de mode natif (la coquille répond : appelCoquille ; versionApp ; dockOuvrir enregistré) et ce qu'on attend du site :
     · une tuile dont la section a une vue native → dockOuvrir(vue, état retenu) ;
     · le réassort → le vœu « reappro » posé pour l'Inventaire, puis sa vue ;
     · l'état DÉTACHÉ retenu (préférence dock_etats) est rendu tel quel ;
     · chaque cible du tableau de bord a sa vue native (sinon : « pas_encore_natif », jamais muet) ; une cible inconnue → refus.
   node tools/essai-tableau-ouvrir.js */
const MOTEUR = require('../src/moteur');
const { Magasin } = require('../src/moteur/magasin');

let fautes = 0;
const acte = (nom, ok, detail) => { console.log((ok ? '  ✓ ' : '  ✗ ') + nom + (ok ? '' : '  — ' + detail)); if (!ok) fautes++; };

function ctxFactice(prefs) {
  const staff = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin', active: true,
    adminPrefs: prefs || {} };
  const magasin = new Magasin();
  magasin.set('elg_staff_session', JSON.stringify({ token: 'jeton', id: 's1', staffId: 's1', expiresAt: 9999999999999 }));
  magasin.set('elg_staff_users', JSON.stringify([staff]));
  const docks = [];
  const ctx = {
    session: async () => ({ token: 'jeton', id: 's1' }), droit: async () => true, jeton: async () => 'jeton',
    staff: () => staff, personnel: () => true, acteurNom: () => 'Bobby Banc',
    magasin, etat: {}, maintenant: () => Date.UTC(2026, 11, 1, 12), aleatoire: Math.random,
    turso: async () => ({ ok: true }), brut: async () => ({ ok: true, status: 200, texte: '{}' }),
    avis: () => {},
    effets: {
      appelCoquille: async () => true,          // mode natif : la coquille répond
      versionApp: () => '9.9.0',
      dockOuvrir: async (vue, mode) => { docks.push([vue, mode]); return 'ok'; },
      ouvrirFenetre: async () => ({ ok: true }),
      pageLieu: async () => ({ origin: 'https://test.sandriza.com' }),
    },
  };
  return { ctx, docks };
}

(async () => {
  const op = (ctx, cible) => MOTEUR.executer('tableau:ouvrir', [cible], ctx);
  {
    const { ctx, docks } = ctxFactice();
    const r = await op(ctx, 'inventory');
    acte('l’inventaire : sa vue native, ancrée', r && r.ok === true && docks.length === 1 && docks[0][0] === 'inventaire' && docks[0][1] === 'ancre', JSON.stringify([r, docks]));
  }
  {
    const { ctx, docks } = ctxFactice();
    const r = await op(ctx, 'inventory-reappro');
    const v = await ctx.etat.__voeuInv;
    acte('le réassort : le vœu posé, puis la vue', r && r.ok === true && v === 'reappro' && docks.length === 1 && docks[0][0] === 'inventaire', JSON.stringify([r, v, docks]));
  }
  {
    const { ctx, docks } = ctxFactice({ dock_etats: { commandes: 'detache' } });
    const r = await op(ctx, 'orders');
    acte('les commandes : l’état DÉTACHÉ retenu est rendu', r && r.ok === true && docks.length === 1 && docks[0][0] === 'commandes' && docks[0][1] === 'detache', JSON.stringify([r, docks]));
  }
  {
    // CHAQUE cible du tableau de bord (pont.js tableauOuvrir, liste blanche) a sa vue native : aucune ne tombe dans le vide
    const cibles = ['products', 'customers', 'support-mgmt', 'returns-pending', 'returns-expiring', 'returns', 'inventory', 'reviews', 'chat',
      'objectifs', 'employes', 'security-incidents', 'sauvegarde', 'fal-suivi', 'tnb-suivi', 'compta-rapports', 'ia-couts', 'fiabilite',
      'bons-commande', 'config-telephonie', 'pos', 'inventory-rupture', 'inventory-low'];
    const ratees = [];
    for (const c of cibles) { const { ctx, docks } = ctxFactice(); const r = await op(ctx, c); if (!(r && r.ok === true && docks.length === 1)) ratees.push(c + ' ' + JSON.stringify(r)); }
    acte('chaque cible du tableau de bord ouvre sa vue native (' + cibles.length + ')', ratees.length === 0, ratees.join(' ; '));
  }
  {
    const { ctx } = ctxFactice();
    const r = await op(ctx, 'zz');
    acte('une cible inconnue : refusée', r && r.ok === false, JSON.stringify(r));
  }
  console.log(fautes ? '✗ ESSAI tableau:ouvrir : ' + fautes + ' faute(s)' : '✓ ESSAI tableau:ouvrir : tout est juste');
  process.exit(fautes ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
