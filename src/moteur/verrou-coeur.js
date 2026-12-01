'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/verrou.js) depuis pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { Admin, Staff, Date, Math, console } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;

return Object.assign({}, env.turso, { setLocalOnly,  });
})();
const DB = env.db;
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const verrouPrendre = env.verrouPrendre;
const _VERROU_DROITS = {
    orders: ['orders:edit', 'shipping:edit', 'refunds:add', 'returns-mgmt:edit'],
    users: ['customers:edit'], products: ['products:edit', 'inventory:edit'],
    collections: ['collections:edit', 'collections:add'], suppliers: ['suppliers:edit', 'suppliers:add'],
    return_reqs: ['returns-mgmt:edit'], expense_vendors: ['expenses:edit', 'expenses:add'],
  };
const verrouPrendreOp = async (portee, id) => {
    if (!_session()) return _non('session');
    const p = String(portee || '');
    if (PORTEES_VERROU.indexOf(p) < 0) return _non('portee_inconnue');
    if (!(_VERROU_DROITS[p] || []).some((d) => _droit(d))) return _non('droit');
    return verrouPrendre(p, id);
  };
const verrouRendre = async (portee, id) => {
    if (!_session()) return _non('session');
    if (typeof Admin === 'undefined') return _non('indisponible');
    if (!portee || id === undefined || id === null || String(id) === '') return _non('portee_requise');
    try {
      if (Admin._lockDrop) { Admin._lockDrop(String(portee), String(id)); return { ok: true }; }
      // Cache mêlé (vieil admin.js, pont neuf) : on fait au moins ce qu'on faisait.
      if (Admin._lockRenewStop) { Admin._lockRenewStop(String(portee), String(id)); return { ok: true }; }
      return _non('indisponible');
    } catch { return _non('echec'); }
  };
const PORTEES_VERROU = ['orders', 'users', 'products', 'collections',
    'suppliers', 'return_reqs', 'expense_vendors'];
return { verrouPrendreOp, verrouRendre };
})();
return { Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["collections","collections:add","collections:edit","customers:edit","expenses:add","expenses:edit","inventory:edit","orders","orders:edit","products","products:edit","refunds:add","shipping:edit","suppliers","suppliers:add","suppliers:edit"] };
};
