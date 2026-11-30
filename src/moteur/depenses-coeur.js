'use strict';
/* GÉNÉRÉ par tools/depenses-generer.js depuis expenses.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Vehicules } = env;
const LS = 'elg_expenses';
const CATS = [
    { key:'pub',        label:'Publicité',                         line:'8521', labelEn:'Advertising' },
    { key:'repas',      label:'Repas et représentation (50 %)',    line:'8523', labelEn:'Meals and entertainment (50%)', part: 0.5 },
    { key:'creances',   label:'Créances irrécouvrables',           line:'8590', labelEn:'Bad debts', taxes: false },
    { key:'assurance',  label:'Assurances',                        line:'8690', labelEn:'Insurance', taxes: false },
    { key:'interets',   label:'Intérêts et frais bancaires',       line:'8710', labelEn:'Interest and bank charges', taxes: false },
    { key:'permis',     label:'Taxes d\'affaires, permis et cotisations', line:'8760', labelEn:'Business taxes, licences and memberships' },
    { key:'bureau',     label:'Frais de bureau (petits articles)', line:'8810', labelEn:'Office expenses' },
    { key:'honoraires', label:'Honoraires professionnels',         line:'8860', labelEn:'Professional fees' },
    { key:'gestion',    label:'Frais de gestion et administration',line:'8871', labelEn:'Management and administration fees' },
    { key:'loyer',      label:'Loyer',                             line:'8910', labelEn:'Rent' },
    { key:'entretien',  label:'Entretien et réparations',          line:'8960', labelEn:'Maintenance and repairs' },
    { key:'salaires',   label:'Salaires et avantages',             line:'9060', labelEn:'Salaries and benefits', taxes: false },
    { key:'deplacement',label:'Frais de déplacement (hébergement, transport)', line:'9200', labelEn:'Travel expenses (lodging, transport)' },
    { key:'telecom',    label:'Télécom, électricité (services)',   line:'9220', labelEn:'Telephone and utilities' },
    { key:'livraison',  label:'Livraison, transport, messagerie',  line:'9275', labelEn:'Delivery, freight and courier' },
    { key:'vehicule',   label:'Frais de véhicule à moteur',        line:'9281', labelEn:'Motor vehicle expenses' },
    { key:'emballage',  label:'Emballage et fournitures d\'expédition', line:'8811', labelEn:'Packaging and shipping supplies' },
    { key:'web',        label:'Site web, logiciels (SaaS)',        line:'9270', labelEn:'Website and software (SaaS)' },
    { key:'stock',      label:'Achats de marchandise (stock)',     line:'8320', labelEn:'Merchandise purchases (inventory)' },
    { key:'domicile',   label:'Bureau à domicile (part d\'affaires)', line:'9945', labelEn:'Business-use-of-home (business share)' },
    { key:'autre',      label:'Autres dépenses',                   line:'9270', labelEn:'Other expenses' },
  ];
const CAT_MAP = Object.fromEntries(CATS.map(c => [c.key, c]));
const _get = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch { return []; } };
const getExpenses       = () => _get();
const getExpensesByYear = (y) => _get().filter(e => String(e.date || '').slice(0, 4) === String(y));
const _partSaisie = (e) => {
    const v = parseFloat(e && e.partAffaires);
    return (isFinite(v) && v >= 0 && v < 100) ? v / 100 : 1;
  };
const partDeductible = (e) => {
    if (!e) return 1;
    if (e.category !== 'vehicule') return _partCategorie(e) * _partSaisie(e);
    return _partCategorie(e);
  };
const _partCategorie = (e) => {
    const c = CAT_MAP[e.category];
    if (c && typeof c.part === 'number') return c.part;
    if (e.category === 'vehicule' && typeof Vehicules !== 'undefined' && Vehicules.partDepense) {
      try { return Vehicules.partDepense(e).facteur; } catch (x) { return 1; }
    }
    return 1;
  };
const montantDeductible = (e) => (parseFloat(e && e.amount) || 0) * partDeductible(e);
const taxesRecuperables = (e) => !(e && CAT_MAP[e.category] && CAT_MAP[e.category].taxes === false);
const tpsAdmissible = (e) => taxesRecuperables(e) ? (parseFloat(e && e.tps) || 0) * partDeductible(e) : 0;
const tvqAdmissible = (e) => taxesRecuperables(e) ? (parseFloat(e && e.tvq) || 0) * partDeductible(e) : 0;
const total    = (y) => getExpensesByYear(y).reduce((s, e) => s + montantDeductible(e), 0);
const totalBrut = (y) => getExpensesByYear(y).reduce((s, e) => s + (parseFloat(e.amount) || 0), 0);
return { CATS, CAT_MAP, getExpenses, getExpensesByYear, partDeductible, montantDeductible, taxesRecuperables, tpsAdmissible, tvqAdmissible, total, totalBrut };
};
