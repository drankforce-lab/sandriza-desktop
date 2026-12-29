'use strict';
/* ══ LA SESSION DE L'APPLICATION, TENUE VIVANTE — ET SA FIN DITE (2026-12-28, en urgence, sa capture : l'Inventaire ouvert,
   « Session requise. Connectez-vous dans la fenêtre principale », sans aucun avis) ══
   Mesuré dans son connexion.log : tout est refusé 12 h pile après la connexion, en plein travail. Trois défauts ensemble :
     1. la session vaut 12 h ; le site la PROLONGE aux 30 min (staff.js _refreshServerSession), l'application ne le faisait pas ;
     2. passé 12 h, l'identité efface la session du poste, et la vérification s'arrêtait là (« pas de jeton : rien à faire ») —
        l'écran gardait l'air connecté ;
     3. rien n'était dit.
   Ici : prolongée tant qu'elle est valide (l'inactivité, elle, ferme toujours : voir inactiviteNatifSurveiller) ; disparue ou
   refusée, l'écran de connexion revient AUSSITÔT avec la raison ; si la prolongation échoue, un avis part 10 min avant la fin.
   ⚠ Une erreur RÉSEAU ne ferme jamais la session. Les dépendances sont passées : banc-session-prolongee.js le joue sans Electron. */
const DUREE = 12 * 3600000, AVANCE = 30 * 60000, PREAVIS = 10 * 60000;
function creer(o) {
  let vue = '', enCours = false, avise = '', dernier = 0;
  const lire = () => { const s = o.lire(); return s && s.token ? s : null; };
  const verifier = async (motif) => {
    if (enCours || !o.allume()) return;
    // un refus « session » d'une opération demande une vérification tout de suite ; pas plus d'une aux 15 s si le jeton est là
    if (motif && lire() && o.maintenant() - dernier < 15000) return;
    enCours = true; dernier = o.maintenant();
    try {
      const s = lire();
      if (!s) {
        if (!vue) return;   // personne n'est connecté : l'écran de connexion est déjà là
        vue = ''; o.dire('session : disparue du poste (échéance de 12 h) — retour à la connexion');
        await o.fermer('expiree', null, false);
        return;
      }
      const tok = s.token; vue = tok;
      let r = null; try { r = await o.appeler('session_validate', tok); } catch (e) { r = null; }
      const encore = lire(); if (!encore || encore.token !== tok) return;   // déconnexion ou autre connexion entre-temps
      if (r && r.ok && r.valid === false) {
        vue = ''; const f = r.fermeture && r.fermeture.raison ? r.fermeture : null;
        o.dire('session : REFUSÉE par le serveur (' + (f ? f.raison : 'expirée ou révoquée') + ') — retour à la connexion');
        await o.fermer(f ? f.raison : 'expiree', f, true);
        return;
      }
      const reste = () => { const x = lire(); return x && x.expiresAt ? x.expiresAt - o.maintenant() : DUREE; };
      if (r && r.ok && r.valid === true) {
        await o.temoin(tok);
        if (reste() < DUREE - AVANCE) {
          let p = null; try { p = await o.appeler('session_activate', tok); } catch (e) { p = null; }
          const x = lire();
          if (p && p.ok && x && x.token === tok) { o.ecrire(Object.assign({}, x, { expiresAt: o.maintenant() + DUREE })); avise = ''; o.dire('session : prolongée de 12 h'); }
          else o.dire('session : prolongation refusée ou sans réponse — nouvel essai dans 2 min');
        }
      }
      if (reste() < PREAVIS && avise !== tok) { avise = tok; o.dire('session : fin dans moins de 10 min, non prolongée — avis affiché'); o.aviser(Math.max(1, Math.round(reste() / 60000))); }
    } finally { enCours = false; }
  };
  return { verifier, oublier: () => { vue = ''; avise = ''; } };
}
module.exports = { creer, DUREE };
