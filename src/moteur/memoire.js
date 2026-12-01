'use strict';
/* ══ LA MÉMOIRE NATIVE DE L'APPLICATION (étape 8.1 — sa décision du 2026-11-30 : tout en natif) ══
   Ce que le stockage local de la page est aujourd'hui pour le moteur : les clés du site (elg_products, elg_orders,
   elg_<config>…), en CHAÎNES, sous les mêmes noms — mais tenues par l'application elle-même, sur son disque, sans page.
   Remplie par memoire:charger (data.js fetchAll, généré), puis tenue à jour par les écritures des opérations.

   ⚠ CHIFFRÉE AU REPOS. Le fichier contient des clients, des commandes, des adresses : il est chiffré par le coffre du
     système (Electron safeStorage — DPAPI sous Windows, le trousseau sous macOS) et lié à la session Windows de la
     personne. Sans coffre disponible (machine sans session, essai hors d'Electron), RIEN n'est écrit sur le disque :
     la mémoire vit en mémoire vive, et se recharge du serveur au démarrage suivant. Jamais de clair sur le disque.
   ⚠ ÉCRITURE ATOMIQUE : un fichier temporaire, puis un renommage — une coupure au milieu laisse l'ancienne version
     entière, jamais un fichier à moitié écrit.
   ⚠ REGROUPÉE : une rafale d'écritures (un chargement complet pose des dizaines de clés) donne UNE écriture disque,
     au plus tard `delai` ms après la première ; `vider()` force l'écriture (fermeture de l'application). */
const fs = require('fs');
const path = require('path');
const { Magasin } = require('./magasin');

const VERSION = 1;

class MemoireNative extends Magasin {
  /**
   * @param {object} o
   * @param {string} o.fichier   le chemin du fichier (dans le dossier de l'application)
   * @param {{chiffrer:(t:string)=>Buffer, dechiffrer:(b:Buffer)=>string, disponible:()=>boolean}} [o.coffre]
   * @param {number} [o.delai]   le regroupement des écritures, en ms (300 par défaut)
   */
  constructor(o) {
    super();
    this.fichier = o.fichier;
    this.coffre = o.coffre || null;
    this.delai = o.delai == null ? 300 : o.delai;
    this.minuterie = null;
    this.sale = false;
    this.etatDisque = 'jamais';   // 'jamais' | 'lu' | 'illisible' | 'sans_coffre' | 'ecrit' | 'echec'
  }

  coffreDispo() { try { return !!(this.coffre && this.coffre.disponible()); } catch (e) { return false; } }

  /** Relire le fichier (au démarrage). Rend le nombre de clés lues ; un fichier illisible est écarté, jamais à moitié lu. */
  charger() {
    if (!this.coffreDispo()) { this.etatDisque = 'sans_coffre'; return 0; }
    let brut;
    try { brut = fs.readFileSync(this.fichier); } catch (e) { this.etatDisque = 'jamais'; return 0; }
    let o;
    try { o = JSON.parse(this.coffre.dechiffrer(brut)); } catch (e) { this.etatDisque = 'illisible'; return 0; }
    if (!o || o.v !== VERSION || !o.cles || typeof o.cles !== 'object') { this.etatDisque = 'illisible'; return 0; }
    this.m = new Map(Object.entries(o.cles).filter(([, v]) => typeof v === 'string'));
    this.produitsComplets = !!o.produitsComplets;
    this.transporteursComplets = !!o.transporteursComplets;
    this.etatDisque = 'lu';
    return this.m.size;
  }

  set(k, v) { super.set(k, v); this.planifier(); }
  del(k) { const avait = this.m.has(k); super.del(k); if (avait) this.planifier(); }

  planifier() {
    this.sale = true;
    if (this.minuterie) return;
    this.minuterie = setTimeout(() => { this.minuterie = null; this.vider(); }, this.delai);
    if (this.minuterie.unref) this.minuterie.unref();
  }

  /** Écrire maintenant (si quelque chose a changé). Rend vrai si le disque est à jour. */
  vider() {
    if (this.minuterie) { clearTimeout(this.minuterie); this.minuterie = null; }
    if (!this.sale) return true;
    if (!this.coffreDispo()) { this.etatDisque = 'sans_coffre'; return false; }
    const o = { v: VERSION, produitsComplets: this.produitsComplets, transporteursComplets: this.transporteursComplets, cles: Object.fromEntries(this.m) };
    const tmp = this.fichier + '.tmp';
    try {
      fs.mkdirSync(path.dirname(this.fichier), { recursive: true });
      fs.writeFileSync(tmp, this.coffre.chiffrer(JSON.stringify(o)));
      fs.renameSync(tmp, this.fichier);
      this.sale = false;
      this.etatDisque = 'ecrit';
      return true;
    } catch (e) {
      try { fs.unlinkSync(tmp); } catch (x) {}
      this.etatDisque = 'echec';
      return false;
    }
  }

  /** À la DÉCONNEXION (revue de sécurité du 2026-12-01) : oublier les données — clients, commandes, configuration — et ne
      garder que ce que l'écran de connexion affiche (le nom retenu, la marque, le logo, le thème). Écrit tout de suite. */
  oublierSauf(cles) {
    const garder = new Set(cles || []);
    const garde = new Map([...this.m].filter(([k]) => garder.has(k)));
    this.m = garde; this.produitsComplets = false; this.transporteursComplets = false;
    this.sale = true;
    if (!this.vider() && this.m.size === 0) { try { fs.unlinkSync(this.fichier); } catch (e) {} }
  }

  /** Tout oublier (déconnexion, autre personne) : la mémoire ET le fichier. */
  oublier() {
    if (this.minuterie) { clearTimeout(this.minuterie); this.minuterie = null; }
    this.m = new Map(); this.produitsComplets = false; this.transporteursComplets = false; this.sale = false;
    try { fs.unlinkSync(this.fichier); } catch (e) {}
    this.etatDisque = 'jamais';
  }
}

/** Le coffre d'Electron (safeStorage), disponible après app.whenReady(). */
function coffreElectron(safeStorage) {
  return {
    disponible: () => !!(safeStorage && safeStorage.isEncryptionAvailable()),
    chiffrer: (t) => safeStorage.encryptString(t),
    dechiffrer: (b) => safeStorage.decryptString(b),
  };
}

module.exports = { MemoireNative, coffreElectron, VERSION };
