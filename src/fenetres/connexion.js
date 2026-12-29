'use strict';

/*
 * L'ÉCRAN DE CONNEXION — EN NATIF (#57)
 * =============================================================================
 * Sa demande du 2026-09-10 : « fait la page native de connexion, et je veux que
 * tu gardes le plus possible notre interface actuelle mais en natif ».
 *
 * ⚠⚠ LE CSS N'A PAS ÉTÉ RETAPÉ, IL A ÉTÉ EXTRAIT. Les 7 500 caractères de
 * CSS_WEB sortent tels quels de _loginCSS dans assets/js/staff.js, lus par
 * un script qui a évalué la concaténation. Retaper 71 blocs de règles à la main
 * aurait donné une ressemblance, pas l'écran — et sa demande dit « garder LE PLUS
 * POSSIBLE notre interface actuelle ». Halos violets animés, plaque de logo en
 * verre dépoli qui flotte, filet doré de l'eyebrow, panneau beige #faf8f5,
 * animation d'entrée : tout vient de là, au pixel.
 *
 * ⚠ CE QUI EST AJOUTÉ PAR-DESSUS (et pourquoi, sinon on ne saurait pas quoi
 * remettre le jour où le web change) : un rétablissement html/body pour une
 * fenêtre (le web vit dans une page qui défile, ici la fenêtre EST le cadre), et
 * le casse-tête à glissière, qui dans le web est dessiné par des styles en ligne
 * plutôt que par cette feuille.
 *
 * ⚠⚠ ELLE NE DÉCIDE RIEN — même discipline que inactivite.js, et elle compte
 * double ici. La limitation de débit, le verrou de quinze minutes, le TOTP,
 * l'ouverture de session, le contrôle géographique et le journal restent dans la
 * page, derrière les cœurs Staff.connexion*. Cette fenêtre saisit deux champs,
 * peint un message qu'on lui donne, et rend la main. Une seconde
 * implémentation de l'authentification dans la coquille serait une seconde
 * surface à tenir à jour, et celle qu'on oublierait serait celle qui garde la
 * porte.
 *
 * ⚠ MÊME LE TEXTE DU REFUS VIENT DE LA PAGE. « Il vous reste 2 tentatives avant
 * un verrouillage de 15 minutes » se calcule depuis RateLimit ; le composer ici
 * obligerait cette fenêtre à connaître LOCK_MAX et l'état du verrou. On reçoit le
 * texte ET le ton (rouge / orange / sombre), et on peint.
 *
 * ⚠ SIX ÉCRANS, ET AUCUN NE SE RAFRAÎCHIT SOUS LES DOIGTS : connexion, code à
 * six chiffres, mot de passe oublié. C'est la leçon de la 5.3.0 — un formulaire
 * dans un écran qui se redessine perd la frappe en cours. Seule la BANNIÈRE de
 * maintenance se relit (20 s), et elle est hors du formulaire.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit, et un accent grave égaré
 * referme la chaîne. Payé cinq fois sur ce projet.
 */

const { JS_DIRE, TETE } = require('./socle.js');
const POLICE_EPURE = require('../police-epure.js');
const LOGO_ANIME = require('../logo-anime.js');   // (2026-11-26) le reflet, le halo qui respire, la poussière d'or

let SZ_VERSION = '';
try { SZ_VERSION = String(require('../../package.json').version || ''); }
catch (e) { SZ_VERSION = ''; }
// (2026-12-02) la version AFFICHÉE : l'installation plus ses correctifs (9.3.0 + correctif n° 2 → 9.3.2)
try { SZ_VERSION = require('../correctifs-canal').versionAffichee(SZ_VERSION); } catch (e) {}

/* Extrait de _loginCSS (assets/js/staff.js) — ne pas modifier à la main : si
   l'écran web change, réextraire. */
const CSS_WEB = `
.admlogin-root{min-height:100vh;background:var(--al-bg);-webkit-font-smoothing:antialiased}.admlogin-split{display:flex;min-height:100vh;align-items:stretch}.admlogin-brand{position:relative;flex:1 1 46%;display:flex;flex-direction:column;justify-content:center;padding:3.5rem 3.2rem;overflow:hidden;color:var(--al-title)}.admlogin-orb{position:absolute;border-radius:50%;filter:blur(60px);opacity:0.5;z-index:0;pointer-events:none;will-change:transform}.admlogin-orb.o1{width:360px;height:360px;background:var(--al-logoG);top:-80px;left:-60px;animation:al-f1 17s ease-in-out infinite}.admlogin-orb.o2{width:300px;height:300px;opacity:0.42;background:linear-gradient(135deg,#7c5cff,#4338ca);bottom:-70px;right:6%;animation:al-f2 21s ease-in-out infinite}.admlogin-orb.o3{width:220px;height:220px;opacity:0.4;background:linear-gradient(135deg,#a855f7,#6d28d9);top:40%;right:-50px;animation:al-f3 25s ease-in-out infinite}.admlogin-brand::before{content:'';position:absolute;inset:0;z-index:1;background:linear-gradient(115deg,rgba(6,4,16,0.55) 0%,rgba(6,4,16,0.34) 46%,rgba(6,4,16,0.14) 100%);pointer-events:none}.admlogin-brand::after{content:'';position:absolute;inset:0;z-index:1;background:radial-gradient(85% 62% at 16% 12%,rgba(255,255,255,0.10),transparent 55%);pointer-events:none}.admlogin-brand-inner{position:relative;z-index:2;max-width:460px}.admlogin-logo-badge{width:74px;height:74px;border-radius:19px;display:inline-flex;align-items:center;justify-content:center;font:800 2rem/1 Georgia,serif;color:#fff;margin:0 0 1.5rem;box-shadow:0 14px 34px rgba(0,0,0,0.34)}.admlogin-logo-plate{position:relative;display:inline-block;padding:1.8rem 2.4rem;margin:0 0 1.9rem;animation:al-logofloat 7s ease-in-out infinite}.admlogin-logo-plate::before{content:'';position:absolute;inset:0;z-index:0;background:radial-gradient(118% 135% at 50% 48%,rgba(248,242,233,0.55) 0%,rgba(233,219,200,0.32) 42%,rgba(233,219,200,0) 76%);filter:blur(13px)}.admlogin-logo-img{position:relative;z-index:1;display:block;margin:0 auto}.admlogin-brand h1{font-family:Georgia,serif;font-size:2.15rem;font-weight:800;margin:0 0 0.9rem;line-height:1.12;letter-spacing:0.01em}.admlogin-eyebrow{display:flex;align-items:center;gap:0.9rem;margin:0 0 2.4rem;text-transform:uppercase;letter-spacing:0.26em;font-size:0.8rem;font-weight:600;color:var(--al-sub)}.admlogin-eyebrow .al-line{flex:0 0 auto;height:2px;width:42px;border-radius:2px;background:linear-gradient(90deg,#C49A6C,rgba(196,154,108,0.08))}.admlogin-eyebrow span:last-child{white-space:nowrap}.admlogin-feats{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:1.05rem}.admlogin-feat{display:flex;align-items:center;gap:0.9rem;font-size:0.9rem;line-height:1.4;font-weight:500;color:rgba(243,237,227,0.95)}.admlogin-feat .al-ic{flex:0 0 auto;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;color:#fff;background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.28)}.admlogin-form-panel{flex:1 1 54%;display:flex;flex-direction:column;justify-content:center;align-items:center;background:#faf8f5;padding:2.75rem 2rem;overflow-y:auto}.admlogin-formwrap{width:100%;max-width:400px;animation:al-rise 0.6s cubic-bezier(0.16,0.84,0.44,1) both}.admlogin-formwrap input,.admlogin-formwrap select{transition:border-color 0.18s ease,box-shadow 0.18s ease}.admlogin-formwrap button[type=submit]{transition:transform 0.14s ease,box-shadow 0.24s ease,filter 0.2s ease}.admlogin-formwrap button[type=submit]:hover{transform:translateY(-1px);box-shadow:0 12px 28px rgba(26,18,7,0.26);filter:brightness(1.06)}.admlogin-formwrap button[type=submit]:active{transform:translateY(0);filter:brightness(0.98)}.admlogin-back{display:inline-flex;align-items:center;gap:0.45rem;padding:0.5rem 1.1rem;border-radius:99px;background:rgba(196,154,108,0.09);border:1px solid rgba(196,154,108,0.3);color:#7d5f3c;font-family:inherit;font-size:0.8rem;font-weight:600;text-decoration:none;cursor:pointer;transition:background 0.18s ease,border-color 0.18s ease,transform 0.18s ease,box-shadow 0.18s ease}.admlogin-back:hover{background:rgba(196,154,108,0.17);border-color:rgba(196,154,108,0.5);transform:translateX(-3px);box-shadow:0 4px 14px rgba(196,154,108,0.2)}.admlogin-back:active{transform:translateX(0)}.admlogin-forgot{display:inline-flex;align-items:center;gap:0.4rem;padding:0.5rem 1.1rem;border-radius:99px;background:rgba(196,154,108,0.09);border:1px solid rgba(196,154,108,0.3);color:#7d5f3c;font-family:inherit;font-size:0.8rem;font-weight:600;text-decoration:none;cursor:pointer;transition:background 0.18s ease,border-color 0.18s ease,transform 0.18s ease,box-shadow 0.18s ease}.admlogin-forgot:hover{background:rgba(196,154,108,0.17);border-color:rgba(196,154,108,0.5);transform:translateY(-2px);box-shadow:0 6px 16px rgba(196,154,108,0.22)}.admlogin-forgot:active{transform:translateY(0)}@keyframes al-f1{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(36px,46px) scale(1.08)}}@keyframes al-f2{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(-30px,-34px) scale(1.06)}}@keyframes al-f3{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(28px,-30px) scale(1.1)}}@keyframes al-rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}@keyframes al-logofloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}@media (max-width:860px){.admlogin-split{flex-direction:column}.admlogin-brand{flex:0 0 auto;padding:2.5rem 1.5rem 2.1rem;text-align:center;align-items:center}.admlogin-brand-inner{max-width:none;display:flex;flex-direction:column;align-items:center}.admlogin-brand h1{font-size:1.7rem}.admlogin-eyebrow{justify-content:center;margin-bottom:0.4rem}.admlogin-logo-plate{padding:1.2rem 1.5rem}.admlogin-feats{gap:0.65rem;margin-top:0.3rem;align-items:flex-start;text-align:left}.admlogin-feat{font-size:0.82rem}.admlogin-feat .al-ic{width:34px;height:34px;border-radius:10px}.admlogin-form-panel{flex:1 1 auto;padding:2.1rem 1.3rem 2.8rem}}@media (prefers-reduced-motion:reduce){.admlogin-orb,.admlogin-formwrap,.admlogin-logo-plate{animation:none}}.admlogin-maint{width:100%;max-width:400px;margin:0 auto 1.35rem;padding:0.85rem 1rem;border-radius:12px;background:#fdf4e3;border:1px solid rgba(180,120,20,0.3);box-shadow:0 6px 18px rgba(120,80,10,0.1);animation:al-rise 0.5s cubic-bezier(0.16,0.84,0.44,1) both}.admlogin-maint .amt{display:flex;align-items:center;gap:0.5rem;font-size:0.82rem;font-weight:700;color:#6b4a06;margin:0 0 0.3rem}.admlogin-maint .amd{font-size:0.8rem;line-height:1.5;color:#5b4a33}.admlogin-nipbox{width:100%;max-width:400px;margin:0 auto 1.35rem;padding:0.9rem 1rem;border-radius:12px;background:#f3f0ea;border:1px solid rgba(196,154,108,0.4)}.admlogin-nipbox .npt{font-size:0.82rem;font-weight:700;color:#4a3a20;margin:0 0 0.5rem}.admlogin-nipbox .npm{font-size:0.76rem;line-height:1.45;color:#8a5a2a;margin:0.45rem 0 0;min-height:1.05rem}.admlogin-nipbox input{width:100%;padding:0.6rem 0.75rem;border-radius:8px;border:1px solid rgba(196,154,108,0.45);background:#fff;color:#2a2216;font:600 1.05rem/1 ui-monospace,Consolas,monospace;letter-spacing:0.35em;text-align:center}.admlogin-nipbox .npr{display:flex;gap:0.5rem;margin-top:0.6rem}.admlogin-nipbox .npr button{flex:1 1 0;padding:0.5rem 0.7rem;border-radius:8px;border:1px solid rgba(196,154,108,0.4);background:rgba(196,154,108,0.12);color:#6b4a20;font-weight:600;font-size:0.78rem;line-height:1.2;font-family:inherit;cursor:pointer}.admlogin-nipbox .npr button:disabled{opacity:0.5;cursor:default}
`;

/* Ce que la FENÊTRE ajoute au décor du web. */
const CSS_FEN = `
:root{--al-bg:linear-gradient(135deg,#191238 0%,#2b2262 50%,#191238 100%);
  --al-logoG:linear-gradient(135deg,#4f46e5,#7c3aed);
  --al-title:#f5e6d0;--al-sub:rgba(236,229,217,0.92)}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{overflow:hidden;font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
html,body,#corps{height:100%}
.admlogin-root{height:100%;min-height:0;overflow:hidden}
.admlogin-split{height:100%;min-height:0}
.admlogin-brand{min-height:0}
.admlogin-form-panel{min-height:0;overflow-y:auto}
.admlogin-form-panel{justify-content:flex-start}
/* Logo agrandi (2026-11-02, sa demande : « on ne le voit pas assez ») — 340 → jusqu a 480 px, la plaque serrée. */
.admlogin-brand-inner{max-width:560px}
.admlogin-logo-plate{padding:1.2rem 1.4rem}
.admlogin-formwrap{margin:auto 0}
/* Le casse-tete a glissiere. Dans le web il est habille de styles en ligne ;
   ici il a ses regles, et elles disent la meme chose. */
#sl-captcha{margin-bottom:1.25rem}
#cap-stage{position:relative;margin:0 auto;border-radius:8px;overflow:hidden;
  border:1px solid rgba(196,154,108,0.35);touch-action:none;user-select:none}
#cap-bg{display:block}
#cap-piece{position:absolute;top:0;left:0;pointer-events:none}
#cap-flash{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 0.25s}
#cap-track{position:relative;height:40px;margin:0.6rem auto 0;
  background:rgba(196,154,108,0.14);border:1px solid rgba(196,154,108,0.3);
  border-radius:8px;overflow:hidden;touch-action:none;user-select:none}
#cap-fill{position:absolute;top:0;left:0;height:100%;width:0;background:rgba(196,154,108,0.28)}
#cap-hint{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
  font-size:0.74rem;color:#776654;pointer-events:none}
#cap-handle{position:absolute;top:0;left:0;width:44px;height:100%;
  background:linear-gradient(135deg,#1a1207,#3d2810);border-radius:8px;cursor:grab;
  display:flex;align-items:center;justify-content:center;color:#f5e6d0;font-size:1rem;
  box-shadow:0 2px 8px rgba(0,0,0,0.25)}
/* Les champs et les etiquettes : memes valeurs que les styles en ligne du web
   (_inputStyle, _labelStyle, _fpErrStyle, _hTitle, _hSub), rassembles en
   regles parce qu ici on n a pas de raison de les repeter sur chaque balise. */
.cx-lbl{display:block;font-size:0.69rem;font-weight:600;color:#836850;
  margin-bottom:0.4rem;text-transform:uppercase;letter-spacing:0.08em}
.cx-champ{position:relative}
.cx-champ .cx-ic{position:absolute;left:0.95rem;top:50%;transform:translateY(-50%);
  pointer-events:none;opacity:0.5;display:flex}
input[type=text],input[type=password],input[type=email]{width:100%;box-sizing:border-box;
  padding:0.7rem 1rem;background:rgba(255,255,255,0.82);
  border:1.5px solid rgba(196,154,108,0.35);border-radius:8px;color:#1a1207;
  font-size:0.9rem;line-height:1.5;font-family:inherit;outline:none;transition:border-color 0.18s,box-shadow 0.18s}
input.pad{padding-left:2.7rem}
input.padd{padding-right:2.6rem}
input:focus{border-color:#C49A6C;box-shadow:0 0 0 3px rgba(196,154,108,0.18)}
.cx-oeil{position:absolute;right:0.55rem;top:50%;transform:translateY(-50%);
  background:none;border:none;padding:0.2rem;cursor:pointer;display:inline-flex;
  align-items:center;color:#776654;opacity:0.75}
.cx-titre{font-size:1.5rem;font-weight:800;color:#1a1207;font-family:Georgia,serif;
  letter-spacing:0.01em;line-height:1.2}
.cx-sous{font-size:0.8rem;color:#7a6652;line-height:1.5;margin-top:0.35rem}
.cx-err{display:none;background:rgba(254,226,226,0.92);border:1px solid #fca5a5;
  border-radius:8px;padding:0.55rem 0.8rem;font-size:0.8rem;color:#b91c1c;
  margin-bottom:0.75rem;line-height:1.5}
.cx-err.on{display:block}
/* (2026-10-20) Pourquoi la session precedente a ete fermee (connexion sur un autre poste) : un avis, pas un refus. */
.cx-ferme{background:#fff7ed;border:1px solid #fdba74;border-radius:8px;padding:0.6rem 0.8rem;font-size:0.8rem;
  color:#7c2d12;margin-bottom:1rem;line-height:1.5}
.cx-ferme b{display:block}
/* Les trois tons que la page peut demander. L orange previent PENDANT qu on
   peut encore agir ; le sombre annonce un courriel parti, pas un refus. */
.cx-err.orange{background:#fff7ed;border-color:#fdba74;color:#9a3412}
.cx-err.sombre{background:#172033;border-color:#C49A6C;color:#f5e6d0}
.cx-ou{display:flex;align-items:center;gap:.7rem;margin:1.1rem 0 .8rem;font-size:.74rem;color:#6b5c48;text-transform:uppercase;letter-spacing:.12em}
.cx-ou::before,.cx-ou::after{content:'';flex:1 1 auto;height:1px;background:rgba(196,154,108,.3)}
.cx-btn{width:100%;min-height:46px;padding:0.78rem 1rem;border-radius:12px;
  display:inline-flex;align-items:center;justify-content:center;gap:0.5rem;
  font-weight:600;font-size:0.92rem;line-height:1.2;font-family:inherit;cursor:pointer;letter-spacing:0.01em;
  box-shadow:inset 0 1px 0 rgba(255,255,255,0.16);
  transition:background-color .16s cubic-bezier(.2,.8,.2,1),
    box-shadow .16s cubic-bezier(.2,.8,.2,1),transform .11s cubic-bezier(.2,.8,.2,1)}
.cx-btn:hover:not(:disabled){box-shadow:inset 0 1px 0 rgba(255,255,255,0.16),
  0 4px 16px var(--cx-lueur,rgba(196,154,108,0.30))}
.cx-btn:active:not(:disabled){transform:scale(.985);
  box-shadow:inset 0 2px 6px rgba(0,0,0,0.30)}
.cx-btn:disabled{opacity:0.5;cursor:default;box-shadow:none;transform:none}
.cx-btn:focus-visible{outline:2px solid #C49A6C;outline-offset:3px}
.cx-spin{width:16px;height:16px;border-radius:50%;flex:0 0 auto;
  border:2px solid currentColor;border-right-color:transparent;
  animation:cx-tourne .7s linear infinite;opacity:.9}
@keyframes cx-tourne{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.cx-spin{animation-duration:2.4s}
  .cx-btn{transition:none}.cx-btn:active:not(:disabled){transform:none}}
.admlogin-formwrap button[type=submit],
.admlogin-formwrap button[type=submit]:hover{transform:none;
  box-shadow:inset 0 1px 0 rgba(255,255,255,0.14);filter:none}
.admlogin-formwrap button[type=submit]:active{transform:none;filter:none;
  box-shadow:inset 0 2px 5px rgba(0,0,0,0.32)}
.cx-souvenir{margin:-0.25rem 0 1rem;display:flex;align-items:center;gap:0.45rem}
.cx-souvenir input{width:15px;height:15px;cursor:pointer;accent-color:#C49A6C;color-scheme:light}
.cx-souvenir label{font-size:0.76rem;color:#7a6652;cursor:pointer;user-select:none}
.admlogin-forgot,.admlogin-back{border:none;border-radius:10px;
  padding:0.55rem 1rem;background:rgba(196,154,108,0.13);color:#5a4527;
  font-weight:600;font-size:0.8rem;line-height:1.2;font-family:inherit;box-shadow:none;
  transition:background-color .16s cubic-bezier(.2,.8,.2,1),
    transform .11s cubic-bezier(.2,.8,.2,1)}
.admlogin-forgot:hover,.admlogin-back:hover{background:rgba(196,154,108,0.22);
  transform:none;box-shadow:none}
.admlogin-forgot:active,.admlogin-back:active{transform:scale(.97);
  background:rgba(196,154,108,0.30);box-shadow:none}
.admlogin-forgot:focus-visible,.admlogin-back:focus-visible{
  outline:2px solid #C49A6C;outline-offset:3px}
input[type=text],input[type=password],input[type=email]{border-radius:10px;
  min-height:46px;border-width:1px;background:#fff}
input:focus{border-color:#C49A6C;box-shadow:0 0 0 2px rgba(196,154,108,0.28)}
.cx-souvenir input{appearance:none;-webkit-appearance:none;width:18px;height:18px;
  border-radius:5px;border:1.5px solid rgba(131,104,80,0.45);background:#fff;
  cursor:pointer;position:relative;flex:0 0 auto;margin:0;
  transition:background-color .14s cubic-bezier(.2,.8,.2,1),
    border-color .14s cubic-bezier(.2,.8,.2,1)}
.cx-souvenir input:hover{border-color:rgba(196,154,108,0.85)}
.cx-souvenir input:checked{background:#8a6a44;border-color:#8a6a44}
.cx-souvenir input:checked::after{content:'';position:absolute;left:5px;top:1.5px;
  width:5px;height:9px;border:solid #fff;border-width:0 2px 2px 0;
  transform:rotate(42deg)}
.cx-souvenir input:focus-visible{outline:2px solid #C49A6C;outline-offset:3px}
.cx-barre{position:fixed;top:0;left:0;right:0;height:32px;display:flex;
  align-items:center;gap:2px;padding:0 6px;z-index:50;
  background:var(--cxb-fond,#2a2118);backdrop-filter:blur(6px);
  border-bottom:1px solid var(--cxb-trait,rgba(255,255,255,0.08))}
.cx-barre button{border:0;background:none;color:var(--cxb-txt,#f3ede3);
  font-weight:500;font-size:0.78rem;line-height:1;font-family:inherit;padding:0.42rem 0.7rem;border-radius:7px;
  cursor:pointer;transition:background-color .13s ease,color .13s ease}
.cx-barre button:hover{background:var(--cxb-surv,rgba(255,255,255,0.12))}
.cx-barre button.on{background:var(--cxb-surv,rgba(255,255,255,0.12))}
.cx-barre button:focus-visible{outline:2px solid rgba(196,154,108,0.85);
  outline-offset:2px}
body.cx-abarre #corps{padding-top:32px;box-sizing:border-box}
.cx-langue{display:flex;justify-content:flex-end;gap:0;margin:0 0 1.1rem;
  align-self:stretch}
.cx-langue .grp{display:inline-flex;border-radius:9px;overflow:hidden;
  background:rgba(120,95,66,0.10)}
.cx-langue button{border:0;background:none;color:#6b5842;cursor:pointer;
  font-weight:600;font-size:0.72rem;line-height:1;font-family:inherit;letter-spacing:0.05em;padding:0.4rem 0.72rem;
  transition:background-color .14s ease,color .14s ease}
.cx-langue button:hover{background:rgba(120,95,66,0.10)}
.cx-langue button.on{background:#7d5f3c;color:#f6f1e9}
.cx-langue button:focus-visible{outline:2px solid rgba(196,154,108,0.9);
  outline-offset:-2px}
.cx-centre{text-align:center;margin-top:0.85rem}
.cx-recours{transition:opacity .32s cubic-bezier(.2,.8,.2,1),
  max-height .32s cubic-bezier(.2,.8,.2,1),margin-top .32s cubic-bezier(.2,.8,.2,1);
  max-height:120px}
.cx-recours.cx-voile{opacity:0;visibility:hidden;margin-top:0;
  max-height:0;overflow:hidden;pointer-events:none}
@media (prefers-reduced-motion:reduce){.cx-recours{transition:none}}
.cx-chrono{font-size:0.72rem;color:#776654;margin-top:0.5rem}
.cx-chrono strong{color:#b45309}
.cx-chrono strong.presse{color:#dc2626}
#sl-mfa-code{font-size:1.8rem;font-family:monospace;letter-spacing:0.35em;text-align:center}
/* La verite sur << mot de passe oublie >> : une liste de ce qui MARCHE. */
.cx-voies{list-style:none;padding:0;margin:0.9rem 0 0;display:flex;
  flex-direction:column;gap:0.75rem}
.cx-voie{display:flex;gap:0.7rem;align-items:flex-start;padding:0.8rem 0.9rem;
  border-radius:10px;background:rgba(196,154,108,0.08);
  border:1px solid rgba(196,154,108,0.22)}
.cx-voie b{display:block;font-size:0.82rem;color:#6b4a20;margin-bottom:0.15rem}
.cx-voie span{font-size:0.78rem;color:#7a6652;line-height:1.5}
/* ⚠⚠ LE NUMÉRO EST SOMBRE SUR L OR, PAS BLANC — #122, mesuré au rendu le
   2026-09-17. Blanc sur #C49A6C donne 2,57 : le chiffre s efface dans sa
   pastille, et c est le repère qui dit à quelle étape on en est. #1a1208 donne
   7,22, et c est exactement le couple que la charte emploie déjà pour son
   bouton principal (fond or, texte presque noir) — on ne change pas la couleur
   de la pastille, on rend son chiffre lisible.
   ⚠ C est l un des DEUX vrais défauts sur les dix relevés : les huit autres
   étaient des faux positifs, mesurés contre un fond qu ils n ont jamais. */
.cx-voie .n{flex:0 0 auto;width:22px;height:22px;border-radius:50%;
  background:#C49A6C;color:#1a1208;font-weight:700;font-size:0.72rem;line-height:22px;font-family:inherit;text-align:center}
.cx-ver{margin-top:1.6rem;font-size:0.72rem;letter-spacing:0.06em;
  color:rgba(243,237,227,0.62)}
.cx-msg{width:100%;max-width:400px;margin:0.9rem auto 0;min-height:1.1rem;text-align:center}
.cx-msg .msg{font-size:0.76rem;color:#7a6652;line-height:1.4}
.cx-msg .msg.err{color:#b91c1c}.cx-msg .msg.bon{color:#166534}.cx-msg .msg.att{color:#9a3412}
/* Les trois ecrans de la SUITE : code a six chiffres, mot de passe impose,
   questions de securite. */
.cx-etape{background:#faf6f0;border:1px solid rgba(196,154,108,0.25);
  border-radius:10px;padding:1rem;margin-bottom:1rem}
.cx-etl{font-size:0.7rem;font-weight:700;text-transform:uppercase;
  letter-spacing:0.08em;color:#836850;margin-bottom:0.5rem}
.cx-etc{font-size:0.8rem;color:#5a4a3a;line-height:1.6}
.cx-qr{text-align:center;margin:0.5rem 0 0.4rem}
.cx-qr img{width:164px;height:164px;border-radius:8px;
  border:2px solid rgba(196,154,108,0.35)}
.cx-cle{background:rgba(196,154,108,0.08);border:1px solid rgba(196,154,108,0.3);
  border-radius:6px;padding:0.6rem;text-align:center}
.cx-cle code{font:0.88rem/1.4 ui-monospace,Consolas,monospace;letter-spacing:0.15em;
  color:#3d2810;word-break:break-all}
.cx-cle .fine{font-size:.6875rem;color:#6b5a48;margin-top:0.25rem;line-height:1.4}
.cx-cle button{margin-top:0.5rem;padding:0.35rem 0.8rem;border-radius:99px;
  border:1px solid rgba(196,154,108,0.45);background:rgba(196,154,108,0.14);
  color:#6b4a20;font-weight:600;font-size:0.74rem;line-height:1.2;font-family:inherit;cursor:pointer}
.cx-exig{list-style:none;padding:0;margin:0.5rem 0 0;display:flex;
  flex-wrap:wrap;gap:0.35rem}
.cx-exig li{font-size:0.7rem;color:#6b5a48;background:rgba(196,154,108,0.1);
  border:1px solid rgba(196,154,108,0.25);border-radius:99px;padding:0.15rem 0.55rem}
select{width:100%;box-sizing:border-box;padding:0.7rem 1rem;
  background:rgba(255,255,255,0.82);border:1.5px solid rgba(196,154,108,0.35);
  border-radius:8px;color:#1a1207;font-size:0.9rem;line-height:1.5;font-family:inherit;outline:none;cursor:pointer}
select:focus{border-color:#C49A6C;box-shadow:0 0 0 3px rgba(196,154,108,0.18)}
.cx-bloc{margin-bottom:1rem}
.admlogin-formwrap.large{max-width:460px}
/* LA CLE D IDENTIFICATION (2026-09-30). Sa demande : << un plus beau visuel au
   moment de la creation >>, et << si une cle est creee on ne devrait plus avoir
   besoin du mot de passe >> : le champ se replie, et revient si la cle echoue.
   ⚠ LE CHAMP SE REPLIE, IL NE DISPARAIT PAS DU DOCUMENT : le gestionnaire de
   mots de passe et le retour au champ gardent la meme balise. */
.cx-mdp{overflow:hidden;max-height:140px;opacity:1;
  transition:max-height .32s cubic-bezier(.2,.8,.2,1),opacity .22s ease,margin .32s cubic-bezier(.2,.8,.2,1)}
.cx-mdp.cache{max-height:0;opacity:0;margin-bottom:0!important;pointer-events:none}
.cx-clepret{display:none;align-items:center;gap:0.75rem;padding:0.6rem 0.7rem 0.6rem 0.6rem;
  margin-bottom:1.1rem;border-radius:10px;background:#fff;
  border:1px solid rgba(125,95,60,0.16);box-shadow:0 1px 2px rgba(61,40,16,0.05),0 4px 14px rgba(61,40,16,0.05)}
.cx-clepret.on{display:flex;animation:cx-apparait .3s cubic-bezier(.2,.8,.2,1)}
.cx-clepret .em{position:relative;flex:0 0 auto;width:36px;height:36px;border-radius:9px;
  display:flex;align-items:center;justify-content:center;color:#fff;
  background:linear-gradient(145deg,#c49a6c,#8f6a40);box-shadow:inset 0 1px 0 rgba(255,255,255,0.25)}
.cx-clepret .tx{flex:1 1 auto;min-width:0}
.cx-clepret b{display:block;font-size:0.82rem;font-weight:600;color:#2b1d0e;letter-spacing:0.005em}
.cx-clepret span.t{display:block;font-size:0.72rem;color:#7a6a58;margin-top:0.05rem}
.cx-clepret .etat{flex:0 0 auto;display:inline-flex;align-items:center;gap:0.3rem;padding:0.2rem 0.55rem;
  border-radius:999px;font-size:.6875rem;font-weight:600;letter-spacing:0.02em;
  color:#1f6b3d;background:#e9f5ee;border:1px solid rgba(79,154,106,0.35)}
.cx-clepret .etat::before{content:'';width:6px;height:6px;border-radius:50%;background:#2f8a52}
/* (2026-11-19, sa demande « retire le petit halo derrière le signe de doigt ») L'onde d'attente ne vit plus que sur
   l'emblème de l'écran de création ; la carte « Clé d'accès active » garde son icône nette. */
.cx-embleme.attente::after{content:'';position:absolute;
  inset:-5px;border-radius:inherit;border:2px solid rgba(196,154,108,0.55);
  animation:cx-onde 1.4s cubic-bezier(.2,.8,.2,1) infinite}
.cx-bascule{display:block;margin:0.85rem auto 0}
.cx-nom{overflow:hidden;max-height:180px;opacity:1;
  transition:max-height .32s cubic-bezier(.2,.8,.2,1),opacity .22s ease}
.cx-nom.cache{max-height:0;opacity:0;pointer-events:none}
.cx-accueil[hidden],.cx-ac-pied[hidden],#sl-entete[hidden]{display:none!important}
.cx-accueil{display:flex;flex-direction:column;align-items:center;text-align:center;margin-bottom:1.9rem}
.cx-ac-marque{font-family:Georgia,serif;letter-spacing:.32em;font-size:.8rem;color:#8a5a2b;margin-bottom:1.6rem}
.cx-ac-marque small{display:block;margin-top:.4rem;font-family:inherit;letter-spacing:.22em;font-size:.6rem;color:#7a6652;text-transform:uppercase}
.cx-ac-em{position:relative;width:88px;height:88px;display:grid;place-items:center;margin-bottom:1.4rem}
.cx-ac-em .rond{position:absolute;inset:0;border-radius:50%;border:1px solid rgba(196,154,108,.7);background:radial-gradient(circle at 50% 40%,rgba(196,154,108,.18),rgba(196,154,108,.03))}
.cx-ac-em .onde{position:absolute;inset:0;border-radius:50%;border:1px solid rgba(196,154,108,.55);animation:cx-ac-onde 3.2s ease-out infinite}
.cx-ac-em .onde.b{animation-delay:1.6s}
/* (2026-11-29) Son PROPRE nom : un second @keyframes cx-onde (l emblème de création, plus bas) écrasait celui-ci — les ondes ne s ouvraient qu à 1,25 au lieu de 1,65 comme au portail RH. */
@keyframes cx-ac-onde{from{transform:scale(1);opacity:.9}to{transform:scale(1.65);opacity:0}}
.cx-ac-em svg{position:relative;width:40px;height:40px}
.cx-ac-em svg path{fill:none;stroke:#8a5a2b;stroke-width:1.4;stroke-linecap:round;stroke-dasharray:60;stroke-dashoffset:60;animation:cx-trace 2.2s ease forwards}
.cx-ac-em svg path:nth-child(2){animation-delay:.25s}.cx-ac-em svg path:nth-child(3){animation-delay:.5s}.cx-ac-em svg path:nth-child(4){animation-delay:.75s}.cx-ac-em svg path:nth-child(5){animation-delay:1s}
@keyframes cx-trace{to{stroke-dashoffset:0}}
.cx-ac-bonjour{font-family:Georgia,serif;font-size:1.9rem;line-height:1.15;color:#1a1207;font-weight:600}
.cx-ac-bonjour em{font-style:italic;font-weight:500;color:#8a5a2b}
.cx-ac-sous{margin-top:.55rem;font-size:.86rem;color:#6b5844;max-width:30ch}
.cx-ac-pied{display:flex;justify-content:center;align-items:center;gap:.4rem;margin-top:1.6rem;font-size:.72rem;color:#6b5844;letter-spacing:.03em}
.cx-ac-pied svg{width:13px;height:13px}
html[data-sz-theme="epure"] .cx-ac-marque{color:var(--cx-a,#8a5a2b)}
html[data-sz-theme="epure"] .cx-ac-marque small,html[data-sz-theme="epure"] .cx-ac-sous,html[data-sz-theme="epure"] .cx-ac-pied{color:#5b6273}
html[data-sz-theme="epure"] .cx-ac-bonjour{font-family:"SzEpure",system-ui,sans-serif;font-weight:800;letter-spacing:-.02em;color:#1f2533}
html[data-sz-theme="epure"] .cx-ac-bonjour em{font-family:Georgia,serif;font-weight:500;letter-spacing:0;color:var(--cx-a,#8a5a2b)}
html[data-sz-theme="epure"] .cx-ac-em svg path{stroke:var(--cx-a,#8a5a2b)}
html[data-sz-theme="epure"]:not(.jour) .cx-ac-marque{color:var(--cx-a,#c9a27a)}
html[data-sz-theme="epure"]:not(.jour) .cx-ac-marque small,html[data-sz-theme="epure"]:not(.jour) .cx-ac-sous,html[data-sz-theme="epure"]:not(.jour) .cx-ac-pied{color:#9aa4b5}
html[data-sz-theme="epure"]:not(.jour) .cx-ac-bonjour{color:#e8ecf2}
html[data-sz-theme="epure"]:not(.jour) .cx-ac-bonjour em{color:var(--cx-a,#c9a27a)}
html[data-sz-theme="epure"]:not(.jour) .cx-ac-em svg path{stroke:var(--cx-a,#c9a27a)}
/* (2026-11-29, « anime aussi le cercle ici comme pour le portail RH ») Ce poste a les EFFETS D ANIMATION de Windows
   coupés (SPI_GETCLIENTAREAANIMATION = faux) : Chromium annonce alors prefers-reduced-motion et le cercle restait FIGÉ
   (l anneau fixe à 1,25 de sa capture). Il le veut vivant : l onde reste animée, plus lente et plus douce, même ainsi. */
@media (prefers-reduced-motion:reduce){.cx-ac-em .onde{animation-duration:4.4s}.cx-ac-em .onde.b{animation-delay:2.2s}}
.cx-compte{display:flex;justify-content:center;align-items:baseline;gap:0.5rem;flex-wrap:wrap;margin-top:0.8rem;font-size:0.78rem;color:#7a6652}
.cx-compte span{font-weight:600}
.cx-lien{background:none;border:0;padding:0;font:inherit;font-weight:600;color:#7d5f3c;text-decoration:underline;text-underline-offset:2px;cursor:pointer}
.cx-lien:focus-visible{outline:2px solid #C49A6C;outline-offset:3px;border-radius:3px}
html[data-sz-theme="epure"] .cx-compte{color:#5b6273}
html[data-sz-theme="epure"] .cx-lien{color:#3d4456}
html[data-sz-theme="epure"]:not(.jour) .cx-compte{color:#9aa4b5}
html[data-sz-theme="epure"]:not(.jour) .cx-lien{color:#c9d1dd}
@keyframes cx-apparait{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
@keyframes cx-onde{from{opacity:1;transform:scale(.92)}to{opacity:0;transform:scale(1.25)}}
/* L ecran de creation : un embleme, trois facons de faire, un nom, un geste. */
.cx-embleme{position:relative;width:78px;height:78px;margin:0 auto 1rem;border-radius:50%;
  display:flex;align-items:center;justify-content:center;color:#7d5f3c;
  background:radial-gradient(circle at 32% 26%,#ffffff 0%,#f7eee2 62%,#efe1cd 100%);
  border:1.5px solid rgba(196,154,108,0.6);
  box-shadow:0 10px 26px rgba(125,95,60,0.18),inset 0 1px 0 #fff;
  transition:background .3s ease,border-color .3s ease,color .3s ease}
.cx-embleme.bon{background:radial-gradient(circle at 32% 26%,#ffffff 0%,#e9f7ee 70%);
  border-color:#4f9a6a;color:#1f6b3d}
.cx-embleme.bon svg{animation:cx-apparait .35s cubic-bezier(.2,.8,.2,1)}
.cx-cle-tete{text-align:center;margin-bottom:1.15rem}
.cx-cle-tete .cx-sous{max-width:330px;margin-left:auto;margin-right:auto}
.cx-methodes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0.5rem;margin:0 0 1.15rem}
.cx-methode{text-align:center;padding:0.7rem 0.4rem 0.6rem;border-radius:11px;background:#fff;
  border:1px solid rgba(196,154,108,0.3);color:#7d5f3c}
.cx-methode svg{display:block;margin:0 auto 0.35rem}
.cx-methode b{display:block;font-size:0.74rem;color:#3d2810;line-height:1.25}
.cx-methode span{display:block;font-size:.6875rem;color:#6b5a48;line-height:1.3;margin-top:0.1rem}
.cx-cle-plus{display:flex;align-items:flex-start;gap:0.5rem;font-size:0.76rem;color:#5a4a3a;
  line-height:1.45;margin:0 0 1.05rem;padding:0.55rem 0.7rem;border-radius:9px;
  background:rgba(79,154,106,0.08);border:1px solid rgba(79,154,106,0.25)}
.cx-cle-plus svg{flex:0 0 auto;color:#1f6b3d;margin-top:1px}
@media (prefers-reduced-motion:reduce){.cx-embleme.attente::after{animation:none}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/* ══ L'ÉCRAN DE CONNEXION EN « ÉPURÉ » (2026-11-18, sa demande : « on refait tout … en look épuré ») ══════════
   Le jeu du poste arrive dans la balise <html> (TETE). Panneau de marque blanc à filet, carré « S » brun, police
   Plus Jakarta Sans, formulaire sur le gris bleuté des maquettes, bouton principal brun ; halos et voiles retirés.
   Trois tons ; la nuit reprend les jetons nuit d'Épuré. Les autres jeux gardent l'écran d'avant. */
/* (2026-11-19) Les THÈMES du look (src/teintes.js) sur l'écran de connexion : accent, page, carte de nuit, fond en image. */
const CSS_TEINTES_CNX = (() => {
  try {
    const T = require('../teintes');
    const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)).join(',');
    return T.TEINTES.filter((t) => t.prim).map((t) => {
      const s = 'html[data-sz-theme="epure"][data-sz-teinte="' + t.id + '"]';
      return s + '.jour{--cx-a:' + t.prim + ';--cx-a-rgb:' + rgb(t.prim) + ';--cx-page:' + t.page + ';--cx-fond:' + t.fond + '}\n'
        + s + ':not(.jour){--cx-a:' + t.primN + ';--cx-a-rgb:' + rgb(t.primN) + ';--cx-page:' + t.pageN + ';--cx-fond:' + t.fondN + ';--cx-carte:' + T.carteNuit(t, 0) + '}\n';
    }).join('');
  } catch (e) { return ''; }
})();
const CSS_EPURE_CNX = `
html[data-sz-theme="epure"] body,html[data-sz-theme="epure"] button,html[data-sz-theme="epure"] input,html[data-sz-theme="epure"] select{font-family:"SzEpure","Segoe UI",system-ui,sans-serif}
html[data-sz-theme="epure"] .admlogin-root{background:var(--cx-page,#f4f5f9)!important;--cx-lueur:rgba(138,90,43,.25)}
html[data-sz-theme="epure"] .admlogin-orb,html[data-sz-theme="epure"] .admlogin-brand::before,html[data-sz-theme="epure"] .admlogin-brand::after{display:none!important}
html[data-sz-theme="epure"] .admlogin-brand{background:#ffffff;border-right:1px solid #e4e7ee;color:#1f2533}
html[data-sz-theme="epure"] .admlogin-logo-badge{background:var(--cx-a,#8a5a2b)!important;border-radius:14px;font:800 2rem/1 "SzEpure",system-ui,sans-serif;box-shadow:none}
html[data-sz-theme="epure"] .admlogin-logo-plate{animation:none}
html[data-sz-theme="epure"] .admlogin-brand h1{font-family:"SzEpure",system-ui,sans-serif;font-weight:800;letter-spacing:-.02em;color:#1f2533}
html[data-sz-theme="epure"] .admlogin-eyebrow{color:#5b6273;letter-spacing:.14em}
html[data-sz-theme="epure"] .admlogin-eyebrow .al-line{background:var(--cx-a,#8a5a2b)}
html[data-sz-theme="epure"] .admlogin-feat{color:#3d4456}
html[data-sz-theme="epure"] .admlogin-feat .al-ic{background:#eef0f4;border:0;color:#3d4456}
html[data-sz-theme="epure"] .admlogin-form-panel{background:var(--cx-page,#f4f5f9)}
html[data-sz-theme="epure"] .cx-titre{font-family:"SzEpure",system-ui,sans-serif;font-weight:800;letter-spacing:-.02em;color:#1f2533}
html[data-sz-theme="epure"] .cx-sous,html[data-sz-theme="epure"] .cx-lbl{color:#5b6273}
html[data-sz-theme="epure"] input[type=text],html[data-sz-theme="epure"] input[type=password],html[data-sz-theme="epure"] input[type=email]{background:#ffffff;border:1px solid #d9dde6;border-radius:10px;color:#1f2533}
html[data-sz-theme="epure"] input:focus{border-color:var(--cx-a,#8a5a2b);box-shadow:0 0 0 3px rgba(138,90,43,.14)}
html[data-sz-theme="epure"] .cx-btn{background:var(--cx-a,#8a5a2b)!important;color:#ffffff!important;border:0!important;border-radius:10px;font-weight:700;box-shadow:none}
html[data-sz-theme="epure"] .cx-btn:focus-visible{outline-color:var(--cx-a,#8a5a2b)}
html[data-sz-theme="epure"] .admlogin-back,html[data-sz-theme="epure"] .admlogin-forgot{background:#ffffff;border:1px solid #d9dde6;color:#3d4456;border-radius:10px}
html[data-sz-theme="epure"] .admlogin-back:hover,html[data-sz-theme="epure"] .admlogin-forgot:hover{background:#eef0f4;border-color:#d9dde6;box-shadow:none}
html[data-sz-theme="epure"] .admlogin-maint{background:#fdebd3;border-color:#f2c99a;box-shadow:none}
html[data-sz-theme="epure"] .admlogin-maint .amt,html[data-sz-theme="epure"] .admlogin-maint .amd{color:#8a3f00}
html[data-sz-theme="epure"] .admlogin-nipbox{background:#ffffff;border-color:#e4e7ee}
html[data-sz-theme="epure"] .admlogin-nipbox .npt{color:#1f2533}
html[data-sz-theme="epure"] .admlogin-nipbox .npm{color:#8a3f00}
html[data-sz-theme="epure"] .admlogin-nipbox input{border-color:#d9dde6;color:#1f2533}
html[data-sz-theme="epure"] .admlogin-nipbox .npr button{background:#eef0f4;border-color:#d9dde6;color:#3d4456}
html[data-sz-theme="epure"] .cx-barre{--cxb-fond:#ffffff!important;--cxb-trait:#e4e7ee!important;--cxb-txt:#1f2533!important;--cxb-surv:#eef0f4!important;background:#ffffff!important}
html[data-sz-theme="epure"] .cx-barre button{color:#1f2533!important}
html[data-sz-theme="epure"] .cx-ver{color:#5b6273!important}
html[data-sz-theme="epure"] .cx-clepret{background:#ffffff;border:1px solid #e4e7ee;box-shadow:none}
html[data-sz-theme="epure"] .cx-clepret .em{background:var(--cx-a,#8a5a2b);box-shadow:none}
html[data-sz-theme="epure"] .cx-clepret b{color:#1f2533}
html[data-sz-theme="epure"] .cx-clepret span.t{color:#5b6273}
html[data-sz-theme="epure"] .cx-clepret .etat{background:#eef0f4;border:0;color:#3d4456}
html[data-sz-theme="epure"] .cx-clepret .etat::before{display:none}
html[data-sz-theme="epure"] .cx-btn:focus-visible,html[data-sz-theme="epure"] .cx-btn:focus{outline:2px solid rgba(138,90,43,.35);outline-offset:3px}
/* La nuit */
html[data-sz-theme="epure"]:not(.jour) .cx-barre{--cxb-fond:#181e29!important;--cxb-trait:#2a3240!important;--cxb-txt:#e8ecf2!important;--cxb-surv:#252d3b!important;background:#181e29!important}
html[data-sz-theme="epure"]:not(.jour) .cx-barre button{color:#e8ecf2!important}
html[data-sz-theme="epure"]:not(.jour) .cx-ver{color:#9aa4b5!important}
html[data-sz-theme="epure"]:not(.jour) .cx-clepret{background:#181e29;border-color:#2a3240}
html[data-sz-theme="epure"]:not(.jour) .cx-clepret .em{background:var(--cx-a,#c9a27a);color:#1a1208}
html[data-sz-theme="epure"]:not(.jour) .cx-clepret b{color:#e8ecf2}
html[data-sz-theme="epure"]:not(.jour) .cx-clepret span.t{color:#9aa4b5}
html[data-sz-theme="epure"]:not(.jour) .cx-clepret .etat{background:#252d3b;color:#c9d1dd}
html[data-sz-theme="epure"]:not(.jour) .cx-btn:focus-visible,html[data-sz-theme="epure"]:not(.jour) .cx-btn:focus{outline-color:rgba(201,162,122,.35)}
html[data-sz-theme="epure"]:not(.jour) .admlogin-logo-img{filter:invert(1) hue-rotate(180deg)}
html[data-sz-theme="epure"]:not(.jour) .admlogin-root,html[data-sz-theme="epure"]:not(.jour) .admlogin-form-panel{background:var(--cx-page,#11151d)!important}
html[data-sz-theme="epure"]:not(.jour) .admlogin-brand{background:var(--cx-carte,#181e29);border-right-color:#2a3240;color:#e8ecf2}
html[data-sz-theme="epure"]:not(.jour) .admlogin-logo-badge{background:var(--cx-a,#c9a27a)!important;color:#1a1208}
html[data-sz-theme="epure"]:not(.jour) .admlogin-brand h1,html[data-sz-theme="epure"]:not(.jour) .cx-titre{color:#e8ecf2}
html[data-sz-theme="epure"]:not(.jour) .admlogin-eyebrow,html[data-sz-theme="epure"]:not(.jour) .cx-sous,html[data-sz-theme="epure"]:not(.jour) .cx-lbl{color:#9aa4b5}
html[data-sz-theme="epure"]:not(.jour) .admlogin-eyebrow .al-line{background:var(--cx-a,#c9a27a)}
html[data-sz-theme="epure"]:not(.jour) .admlogin-feat{color:#c9d1dd}
html[data-sz-theme="epure"]:not(.jour) .admlogin-feat .al-ic{background:#252d3b;color:#c9d1dd}
html[data-sz-theme="epure"]:not(.jour) input[type=text],html[data-sz-theme="epure"]:not(.jour) input[type=password],html[data-sz-theme="epure"]:not(.jour) input[type=email]{background:#131822;border-color:#2a3240;color:#e8ecf2}
html[data-sz-theme="epure"]:not(.jour) .cx-btn{background:var(--cx-a,#c9a27a)!important;color:#1a1208!important}
html[data-sz-theme="epure"]:not(.jour) .admlogin-back,html[data-sz-theme="epure"]:not(.jour) .admlogin-forgot{background:#181e29;border-color:#2a3240;color:#c9d1dd}
html[data-sz-theme="epure"]:not(.jour) .admlogin-nipbox{background:#181e29;border-color:#2a3240}
html[data-sz-theme="epure"]:not(.jour) .admlogin-nipbox .npt{color:#e8ecf2}
html[data-sz-theme="epure"]:not(.jour) .admlogin-nipbox input{background:#131822;border-color:#2a3240;color:#e8ecf2}
html[data-sz-theme="epure"]:not(.jour) .admlogin-nipbox .npr button{background:#252d3b;border-color:#2a3240;color:#c9d1dd}
html[data-sz-theme="epure"]:not(.jour) .admlogin-maint{background:#33270f;border-color:#5a4520}
html[data-sz-theme="epure"]:not(.jour) .admlogin-maint .amt,html[data-sz-theme="epure"]:not(.jour) .admlogin-maint .amd{color:#f2c27e}
/* (2026-11-19, sa demande : « je n'ai plus mon halo derrière mon logo, je le veux, adapte-le ») Le halo revient, à la manière
   d'Épuré : une lueur douce de l'accent du thème le jour, une lumière claire teintée la nuit — sans animation.
   (2026-11-22, « le halo n'apparaît pas assez ») Intensité doublée, jour comme nuit. */
html[data-sz-theme="epure"] .admlogin-logo-plate::before{display:block!important;filter:blur(18px);
  background:radial-gradient(60% 70% at 50% 50%,rgba(var(--cx-a-rgb,138,90,43),.34) 0%,rgba(var(--cx-a-rgb,138,90,43),.17) 45%,transparent 78%)!important}
html[data-sz-theme="epure"]:not(.jour) .admlogin-logo-plate::before{
  background:radial-gradient(60% 70% at 50% 50%,rgba(255,255,255,.18) 0%,rgba(var(--cx-a-rgb,201,162,122),.20) 40%,transparent 78%)!important}
/* (2026-11-19, banc des contrastes au rendu) Le libellé « Se souvenir… » et le sélecteur FR/EN gardaient les bruns de l'ancien écran. */
html[data-sz-theme="epure"] .cx-souvenir label{color:#5b6273}
html[data-sz-theme="epure"]:not(.jour) .cx-souvenir label{color:#9aa4b5}
html[data-sz-theme="epure"] .cx-langue .grp{background:var(--ep-pill,#eef0f4);border-color:transparent}
html[data-sz-theme="epure"]:not(.jour) .cx-langue .grp{background:#222a38}
html[data-sz-theme="epure"] .cx-langue button{color:#5b6273}
html[data-sz-theme="epure"]:not(.jour) .cx-langue button{color:#c9d1dd}
html[data-sz-theme="epure"] .cx-langue button.on{background:var(--cx-a,#8a5a2b);color:#ffffff}
html[data-sz-theme="epure"]:not(.jour) .cx-langue button.on{background:var(--cx-a,#c9a27a);color:#1a1208}
/* Le fond en image du thème, derrière le formulaire. */
html[data-sz-theme="epure"] .admlogin-form-panel{background-image:var(--cx-fond,none)!important;background-size:cover}
`;

function pageConnexion(depart) {
  var _dep = String(depart || '').replace(/[^a-zA-Z]/g, '');
  return `${TETE()}
<title>Connexion</title>
<style>${CSS_WEB}${CSS_FEN}${POLICE_EPURE}${CSS_EPURE_CNX}${CSS_TEINTES_CNX}${LOGO_ANIME.css('.admlogin-logo-plate', '.admlogin-brand')}</style></head><body>
<div id="corps"></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_DIRE()}

  var CTX = null;          // le contexte de dessin, lu UNE fois
  var ECRAN = 'login';     // login | mfa | oubli
  var CAPTCHA_OK = false;
  /* ⚠ UN ÉTAT DE MODULE, PAS UN ÉTAT DU DOM : dessiner('login') refait
     l écran entier (retour d une étape, échec d un chargement), et tout ce
     qui vivait dans le HTML disparaît avec lui. C est exactement le défaut
     du sélecteur de date de la 5.3.0 — un état posé dans un écran qui se
     redessine n est pas un état. */
  var DEJA_RATE = false;
  var ECRAN_DONNEE = null;
  /* La proposition de cle (2026-10-19, plusieurs cles) : combien le compte en a
     deja AILLEURS, et le nom de ce poste (propose, modifiable). */
  var CLE_PROP = { autres: 0, nom: '' };
  var LANGUE = 'fr';

  /* ══ LES DEUX LANGUES DE CET ÉCRAN ═══════════════════════════════════
     ⚠ UN DICTIONNAIRE PLAT, PAS DES PHRASES DÉCOUPÉES. La tentation est de
     traduire morceau par morceau pour réutiliser les bouts ; en anglais
     l ordre des mots change, et on obtient des phrases qui n en sont pas.
     Chaque phrase entière porte sa clé, et les valeurs variables passent
     par {0}.
     ⚠ CE QUI N EST PAS TRADUIT, ET IL FAUT LE DIRE : le sous-titre du
     panneau de marque vient de VOS réglages (c est votre texte, pas le
     nôtre), les intitulés du menu viennent du site, et les refus renvoyés
     par le serveur sont traduits PAR MOTIF quand le motif est connu — le
     texte du serveur reste sinon, en français. Un écran à moitié traduit
     qui le CACHE serait pire qu un écran qui l assume. */
  var DICT = {
    en: {
      "Connexion sécurisée": "Secure sign-in",
      "Réservé au personnel autorisé uniquement": "Authorized staff only",
      "Nom d’utilisateur": "Username",
      "Se souvenir de mon nom d’utilisateur": "Remember my username",
      "Mot de passe": "Password",
      "Afficher le mot de passe": "Show password",
      "Masquer le mot de passe": "Hide password",
      "Se connecter": "Sign in",
      "Connexion…": "Signing in…",
      "Mot de passe oublié ?": "Forgot your password?",
      "Connexion chiffrée de bout en bout (HTTPS)": "End-to-end encrypted connection (HTTPS)",
      "Accès renforcé par mot de passe et authentification MFA": "Password and multi-factor authentication",
      "Chaque tentative journalisée (adresse IP et pays)": "Every attempt logged (IP address and country)",
      "Version ": "Version ",
      "Vérification en deux étapes": "Two-step verification",
      "ou": "or",
      "Utiliser ma clé d’identification": "Use my passkey",
      "En attente de la clé…": "Waiting for the passkey…",
      "Une clé d’identification ?": "A passkey?",
      "Nom de la clé": "Passkey name",
      "Ce poste": "This computer",
      "Ajouter une clé": "Add a passkey",
      "Plus tard": "Later",
      "Clé d’identification ajoutée.": "Passkey added.",
      "Une clé pour ce poste ?": "A passkey for this computer?",
      "Votre compte a déjà une clé sur un autre poste. Ajoutez-en une ici pour entrer aussi d’un seul geste sur ce poste-ci.": "Your account already has a passkey on another computer. Add one here to sign in with a single gesture on this computer too.",
      "Votre compte a déjà {0} clés sur d’autres postes. Ajoutez-en une ici pour entrer aussi d’un seul geste sur ce poste-ci.": "Your account already has {0} passkeys on other computers. Add one here to sign in with a single gesture on this computer too.",
      "Ajouter une clé pour ce poste": "Add a passkey for this computer",
      "« Plus tard » ne vaut que pour ce poste : la question reviendra dans 30 jours, et Mon profil permet d’en ajouter une à tout moment.": "“Later” applies to this computer only: the question will come back in 30 days, and My profile lets you add one at any time.",
      "Entrez le code de votre application d’authentification": "Enter the code from your authenticator app",
      "⏱ Temps restant : ": "⏱ Time remaining: ",
      "Code à 6 chiffres": "6-digit code",
      "Vérifier": "Verify",
      "Vérification…": "Verifying…",
      "Mot de passe oublié": "Forgot password",
      "← Retour à la connexion": "← Back to sign-in",
      "un administrateur général": "a general administrator",
      "Vérification de sécurité": "Security check",
      "Faites glisser la pièce pour compléter l’image.": "Drag the piece to complete the image.",
      "Glissez vers la droite →": "Slide to the right →",
      "Vérifié": "Verified",
      "Maintenance en cours": "Maintenance in progress",
      "Désactivation d’urgence": "Emergency override",
      "NIP de désactivation": "Override PIN",
      "Lever la maintenance": "Lift maintenance",
      "Annuler": "Cancel",
      "Authentification à deux facteurs": "Two-factor authentication",
      "Copier la clé": "Copy the key",
      "Ou scannez le code ci-dessous.": "Or scan the code below.",
      "Code QR indisponible — utilisez la clé ci-dessus.": "QR code unavailable — use the key above.",
      "← Annuler": "← Cancel",
      "Activer et accéder au panneau": "Enable and continue",
      "Changement de mot de passe requis": "Password change required",
      "Nouveau mot de passe": "New password",
      "Confirmer le mot de passe": "Confirm password",
      "Enregistrer et accéder": "Save and continue",
      "Enregistrement…": "Saving…",
      "Questions de sécurité": "Security questions",
      "Question 1": "Question 1",
      "Question 2": "Question 2",
      "Réponse 1": "Answer 1",
      "Réponse 2": "Answer 2",
      "— Choisir une question —": "— Choose a question —",
      "Entrez votre nom d’utilisateur et votre mot de passe.": "Enter your username and your password.",
      "Entrez le code à six chiffres.": "Enter the six-digit code.",
      "Entrez le code à six chiffres affiché par votre application.": "Enter the six-digit code shown by your app.",
      "Remplissez les deux champs.": "Fill in both fields.",
      "Choisissez les deux questions et écrivez leurs réponses.": "Choose both questions and write their answers.",
      "Délai de vérification dépassé — veuillez vous reconnecter.": "Verification timed out — please sign in again.",
      "Décor par défaut — la fenêtre principale n’a pas répondu.": "Default appearance — the main window did not answer.",
      "La fenêtre principale ne répond pas.": "The main window is not answering.",
      "Clé copiée (sans les espaces).": "Key copied (without the spaces).",
      "La copie a échoué — recopiez la clé à la main.": "Copy failed — type the key by hand.",
      "L’opération a échoué.": "The operation failed.",
      "Attention — il vous reste <strong>{0}</strong> tentative avant un verrouillage de 15 minutes.": "Careful — you have <strong>{0}</strong> attempt left before a 15-minute lockout.",
      "Attention — il vous reste <strong>{0}</strong> tentatives avant un verrouillage de 15 minutes.": "Careful — you have <strong>{0}</strong> attempts left before a 15-minute lockout.",
      "Se connecter avec ma clé": "Sign in with my passkey",
      "Changer de compte": "Switch account",
      "Bon retour": "Welcome back",
      "Ce n’est pas vous ?": "Not you?",
      "Connexion sécurisée, réservée au personnel autorisé.": "Secure sign-in, for authorized staff only.",
      "Windows Hello ou clé de sécurité": "Windows Hello or security key",
      "Revenir à la connexion par clé": "Back to passkey sign-in",
      "Utiliser mon mot de passe": "Use my password",
      "Entrez votre nom d’utilisateur.": "Enter your username.",
      "Entrez d’un seul geste, sans mot de passe ni code. Facultatif — le mot de passe reste toujours possible.": "Sign in with a single gesture, no password or code. Optional — your password always remains available.",
      "Visage, empreinte ou NIP": "Face, fingerprint or PIN",
      "Téléphone": "Phone",
      "Par code QR": "With a QR code",
      "Clé de sécurité": "Security key",
      "USB ou sans contact": "USB or contactless",
      "La prochaine fois, votre nom d’utilisateur suffira : le champ du mot de passe se retire de lui-même.": "Next time, your username is enough: the password field steps aside on its own.",
      "Clé ajoutée": "Passkey added",
      "motif.cleVide": "Enter your username.",
      "motif.cleAnnule": "Cancelled, or timed out. You can also enter your password.",
      "motif.cleRefus": "This passkey was not accepted. Enter your password.",
      "motif.vide": "Username and password are required.",
      "motif.captcha": "Please complete the security check.",
      "motif.verrou": "Account locked — try again in a few minutes.",
      "motif.refus": "Incorrect username or password.",
      "motif.forme": "Enter the 6-digit code.",
      "motif.panne": "Verification failed. Please try again.",
      "motif.expire": "Session expired — please sign in again.",
      "motif.echec": "The operation could not be completed.",
      "motif.inconnu": "Unknown screen.",
      "motif.discordance": "The passwords do not match.",
      "motif.memeq": "The two questions must be different.",
      "motif.memea": "The two answers must be different.",
      "motif.q1": "Please choose question 1.",
      "motif.q2": "Please choose question 2.",
      "motif.a1": "Answer 1 must be at least 3 characters long.",
      "motif.a2": "Answer 2 must be at least 3 characters long.",
      "motif.a1nom": "Answer 1: cannot contain your name or username.",
      "motif.a2nom": "Answer 2: cannot contain your name or username.",
      "Panneau d’administration": "Administration panel",
      "Déconnecté : connexion à un autre poste": "Signed out: signed in on another computer",
      "Session fermée pour inactivité": "Session closed due to inactivity",
      "Session expirée : reconnectez-vous": "Session expired: please sign in again",
      "Le {d} à {h}": "On {d} at {h}",
      /* (2026-10-25, audit) Les refus par CONTEXTE (voir TM) et les textes sortis des littéraux. */
      "motif.mfa.refus": "Invalid code.",
      "motif.mfa.forme": "Enter the 6-digit code.",
      "motif.cle.refus": "Passkey rejected.",
      "motif.cle.annule": "Cancelled, or timed out. You can also enter the code.",
      "motif.cleAjout.annule": "Cancelled — no passkey was created.",
      "motif.cleAjout.indisponible": "This computer does not offer passkeys.",
      "motif.nip.forme": "The PIN is too short.",
      "motif.nip.refus": "PIN rejected.",
      "motif.annule": "Cancelled.",
      "Deux chemins fonctionnent, et les voici. La récupération par questions de sécurité n’est pas disponible : les réponses sont chiffrées côté serveur et cet écran n’a pas de session pour les vérifier.": "Two ways work, and here they are. Recovery through security questions is not available: the answers are encrypted on the server and this screen has no session to check them.",
      "Le lien de renouvellement": "The renewal link",
      "Si votre mot de passe a expiré, un courriel part automatiquement à votre adresse à la prochaine tentative. Le lien vaut 24 heures.": "If your password has expired, an email is sent to your address automatically on the next attempt. The link is valid for 24 hours.",
      "Un accès réémis": "A reissued access",
      "Demandez à {0} de vous réémettre un mot de passe temporaire depuis la fiche du personnel. Il vous sera demandé de le changer à la première connexion.": "Ask {0} to reissue a temporary password from your staff record. You will be asked to change it when you first sign in.",
      "Bonjour {0} — votre administrateur exige cette configuration avant l’accès au panneau.": "Hello {0} — your administrator requires this setup before you can open the panel.",
      "Étape 1 — une application TOTP": "Step 1 — a TOTP app",
      "Installez <strong>Google Authenticator</strong>, <strong>Authy</strong> ou toute application TOTP sur votre téléphone.": "Install <strong>Google Authenticator</strong>, <strong>Authy</strong> or any TOTP app on your phone.",
      "Étape 2 — la clé": "Step 2 — the key",
      "SHA-1 · 6 chiffres · 30 s — cette clé ne quitte pas ce poste.": "SHA-1 · 6 digits · 30 s — this key never leaves this computer.",
      "Étape 3 — confirmez": "Step 3 — confirm",
      "Bienvenue {0} — définissez votre mot de passe avant d’accéder au panneau.": "Welcome {0} — set your password before you open the panel.",
      "{0}, choisissez deux questions. Elles servent à confirmer votre identité auprès d’un administrateur si vous perdez votre accès.": "{0}, choose two questions. They confirm your identity to an administrator if you lose your access.",
      "Bienvenue.": "Welcome.",
      "Bienvenue, {0}.": "Welcome, {0}.",
      "Vérification visuelle indisponible sur ce poste — le verrou de sécurité reste actif.": "Visual check unavailable on this computer — the security lock remains active.",
      "Entrez le NIP posé à l’activation du mode exclusif.": "Enter the PIN set when exclusive mode was turned on.",
      "NIP": "PIN",
      "Maintenance levée. Vous pouvez vous connecter.": "Maintenance lifted. You can sign in.",
    }
  };
  function T(k, a){
    var d = (LANGUE !== 'fr' && DICT[LANGUE]) ? DICT[LANGUE] : null;
    var v = (d && Object.prototype.hasOwnProperty.call(d, k)) ? d[k] : k;
    return (a === undefined) ? v : String(v).split('{0}').join(String(a));
  }
  /* ⚠ LES REFUS DU SERVEUR SE TRADUISENT PAR LEUR MOTIF, pas par leur
     texte : comparer des phrases françaises pour retrouver leur sens est
     un piège qui casse au premier mot changé côté serveur. Motif inconnu
     = on garde la phrase du serveur, telle quelle. */
  /* ⚠ ET PAR CONTEXTE (2026-10-25, audit) : les cœurs réemploient « refus » et « forme » pour le
     code à six chiffres, la clé et le NIP — traduits par le seul motif, un code faux disait
     « Incorrect username or password. ». Un écran qui n est pas celui du mot de passe passe son
     contexte ; sans entrée « motif.<contexte>.<motif> », un refus ou une forme y garde la phrase
     du serveur plutôt que celle du mot de passe. */
  function TM(r, ctx){
    var mo = r && r.motif ? String(r.motif) : '';
    if (LANGUE === 'fr' || !mo) return (r && r.message) || '';
    var d = DICT[LANGUE] || {}, a = Object.prototype.hasOwnProperty;
    if (ctx && a.call(d, 'motif.' + ctx + '.' + mo)) return d['motif.' + ctx + '.' + mo];
    if (ctx && (mo === 'refus' || mo === 'forme' || mo === 'annule')) return (r && r.message) || '';
    return a.call(d, 'motif.' + mo) ? d['motif.' + mo] : ((r && r.message) || '');
  }
  var MAINT = null;        // dernier etat de maintenance connu
  var MAINT_T = null;
  var MFA_T = null, MFA_FIN = 0;
  // La clé d'identification est-elle offerte pour ce compte ? (réponse de connexion:entrer)
  var MFA_CLE = false;
  var CTX_Q = null;        // les questions de securite, pour les listes croisees
  var DEPART = '${_dep}';
  var VERSION = '${SZ_VERSION}';

  function esc(v){
    return String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function el(id){ return document.getElementById(id); }

  /* ⚠ UN APPEL QUI N EST PAS UNE PROMESSE N EST PAS UN APPEL. Si la fenetre
     principale ne repond pas, P.appeler peut rendre autre chose ; on le
     transforme en refus nomme plutot que de laisser un .then exploser sans
     que personne ne voie rien. */
  function appeler(op, args){
    var pr;
    try { pr = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { pr = null; }
    if (!pr || typeof pr.then !== 'function') {
      return Promise.resolve({ ok: false, motif: 'muet',
        message: T('La fenêtre principale ne répond pas.') });
    }
    return pr.then(function(r){ return r || { ok: false, motif: 'vide' }; })
      .catch(function(e){ return { ok: false, motif: 'echec',
        message: String((e && e.message) || e) }; });
  }

  var IC = {
    personne: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7a6652" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/></svg>',
    cadenas:  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7a6652" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    oeil:     '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
    oeilBarre:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-10-8-10-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="m2 2 20 20"/></svg>',
    verrouSm: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>',
    bouclier: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
    epingle:  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    empreinte: function(t){ return '<svg width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/></svg>'; },
    visage:   '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01"/><path d="M15 9h.01"/></svg>',
    telephone:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/></svg>',
    cleUsb:   '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/></svg>',
    coche:    '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>'
  };

  /* ══ LE PANNEAU DE MARQUE — la moitie gauche, identique au web ═══════════
     ⚠ IL NE SE REDESSINE JAMAIS. Les trois halos portent des animations de 17,
     21 et 25 secondes ; les redessiner a chaque changement d ecran les
     RELANCERAIT depuis zero, et le fond sauterait a chaque fois qu on passe au
     code a six chiffres. */
  function marquePanneau(){
    var m = CTX.marque, t = CTX.theme;
    var logo = m.logo
      ? '<div class="admlogin-logo-plate"><span class="sz-logo"><img src="' + esc(m.logo) + '" alt="' + esc(m.nom)
        + '" class="admlogin-logo-img" style="width:min(480px,calc(46vw - 7rem),80vw);height:auto">'
        /* (2026-11-26) le reflet doré du portail RH, MASQUÉ PAR LE LOGO : il ne colore que les lettres (src/logo-anime.js) */
        + '<span class="sz-reflet" style="-webkit-mask-image:url(&quot;' + esc(m.logo) + '&quot;);mask-image:url(&quot;' + esc(m.logo) + '&quot;)"></span></span></div>'
      : '<div class="admlogin-logo-badge" style="background:linear-gradient(135deg,'
        + t.logoFrom + ',' + t.logoTo + ')">' + esc(m.lettre) + '</div>';
    var nom = m.logo ? '' : '<h1>' + esc(m.nom) + '</h1>';
    var f = function(ic, txt){
      return '<li class="admlogin-feat"><span class="al-ic">' + ic + '</span><span>' + txt + '</span></li>';
    };
    return '<aside class="admlogin-brand">'
      + '<span class="admlogin-orb o1"></span><span class="admlogin-orb o2"></span>'
      + '<span class="admlogin-orb o3"></span>'
      + '${LOGO_ANIME.POUSSIERE}'
      + '<div class="admlogin-brand-inner">' + logo + nom
      + '<div class="admlogin-eyebrow"><span class="al-line"></span><span>'
      /* Le sous-titre par DEFAUT du site se traduit ; un sous-titre personnalise
         (absent du dictionnaire) passe tel quel. */
      + esc(T(t.sousTexte || '')) + '</span></div>'
      + '<ul class="admlogin-feats">'
      + f(IC.verrouSm, T('Connexion chiffrée de bout en bout (HTTPS)'))
      + f(IC.bouclier, T('Accès renforcé par mot de passe et authentification MFA'))
      + f(IC.epingle,  T('Chaque tentative journalisée (adresse IP et pays)'))
      + '</ul>'
      + (VERSION ? ('<div class="cx-ver">' + T('Version ') + esc(VERSION) + '</div>') : '')
      + '</div></aside>';
  }

  /* ⚠ LES ETATS SE CALCULENT, ils ne sont pas choisis : ecrits en dur, ils
     cesseraient de suivre le theme des la premiere fois qu il change de
     couleur. k positif eclaircit, negatif assombrit. */
  function melanger(hex, k){
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return hex;
    var n = parseInt(m[1], 16);
    var c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    return '#' + c.map(function(x){
      var y = k >= 0 ? x + (255 - x) * k : x * (1 + k);
      y = Math.max(0, Math.min(255, Math.round(y)));
      return (y < 16 ? '0' : '') + y.toString(16);
    }).join('');
  }
  function lumi(hex){
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return 0.5;
    var n = parseInt(m[1], 16);
    return (((n >> 16) & 255) * 0.2126 + ((n >> 8) & 255) * 0.7152
      + (n & 255) * 0.0722) / 255;
  }
  /* ⚠⚠ UN APLAT PRIS SUR CELLE DES DEUX COULEURS DU THEME QUI CONTRASTE LE
     MIEUX avec le texte du bouton — pas la premiere, pas la seconde : celle
     qui rend le texte lisible. Son theme rend noir → creme, et le texte clair
     devenait invisible sur la moitie droite (sa capture du 2026-09-10). C est
     le CONTRASTE qui decide, pas l ordre dans lequel elles arrivent. */
  /* ⚠ LE CONTRASTE SE CALCULE, il ne s estime pas. Trois lignes de plus, et
     plus jamais un bouton dont le texte se devine. */
  function contraste(x, y){
    var f = function(h){
      var m = /^#?([0-9a-f]{6})$/i.exec(String(h || ''));
      if (!m) return 0.5;
      var n = parseInt(m[1], 16);
      var v = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function(c){
        c = c / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    };
    var A = f(x), B = f(y);
    return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05);
  }
  /* La part de COULEUR d une teinte : 0 pour un gris, un noir ou un blanc. */
  function couleur(hex){
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return 0;
    var n = parseInt(m[1], 16);
    var c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    var mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]);
    return mx === 0 ? 0 : (mx - mn) / mx;
  }
  /* ══ LA COULEUR DU BOUTON — ET POURQUOI CE N EST PLUS << LA PLUS SOMBRE >>
     ⚠⚠ SES MOTS DU 2026-09-11 : << le bouton noir de connexion est affreux >>.
     Il avait raison. Ma regle prenait la plus SOMBRE des deux couleurs du
     theme pour garantir le contraste avec le texte clair ; son degrade va du
     NOIR au creme, donc j obtenais un rectangle noir pur. Un contraste de
     16:1, parfaitement lisible, et parfaitement laid.
     ⚠ LA LECON : une regle qui n optimise qu UN critere (ici la lisibilite)
     produit des resultats corrects et indefendables. Il fallait un second
     critere — que la couleur en SOIT une.
     ⚠ ON PREND DONC LA PLUS COLOREE DES DEUX, pas la plus sombre. Et si le
     theme n en offre aucune (deux tons quasi neutres, comme le noir et le
     creme de son degrade), on retombe sur le BRONZE DE LA MARQUE — celui de
     la case a cocher et des pastilles, deja present partout sur cet ecran.
     Un degrade a deux extremes n a pas de couleur de bouton : ses bouts n ont
     jamais ete choisis pour etre vus en aplat.
     ⚠ PUIS ON AJUSTE JUSQU AU CONTRASTE, par pas de 6 % : on ne choisit pas
     une valeur en esperant qu elle passe, on l amene la ou elle doit etre. */
  function btnFond(){
    var t = CTX.theme;
    var a = t.btnFrom, b = t.btnTo;
    var ca = couleur(a), cb = couleur(b);
    var fond = (ca >= cb) ? a : b;
    if (Math.max(ca, cb) < 0.30) fond = '#7d5f3c';   // le bronze de la marque
    var clair = lumi(t.btnTexte) > 0.5;
    var n = 0;
    while (contraste(t.btnTexte, fond) < 4.6 && n < 24) {
      fond = melanger(fond, clair ? -0.06 : 0.06);
      n++;
    }
    return fond;
  }
  function btnStyle(){
    var t = CTX.theme;
    var fond = btnFond();
    var clair = lumi(t.btnTexte) > 0.5;
    /* ⚠ LA LUEUR DU SURVOL EST CELLE DU BOUTON, à faible opacité — pas un
       gris, pas un noir. Une ombre noire sous un bouton coloré est la
       signature de 2015 ; une lueur de sa PROPRE couleur donne l impression
       qu il éclaire ce qu il touche, et c est ce qui date 2026.
       ⚠ Elle passe par une variable CSS parce que la règle :hover ne peut
          pas connaître le thème : on la pose sur l élément, la feuille s en
          sert. --cx-lueur a un repli dans le CSS, donc un bouton sans style
          en ligne reste correct. */
    var rv = parseInt(fond.slice(1, 3), 16), gv = parseInt(fond.slice(3, 5), 16);
    var bv = parseInt(fond.slice(5, 7), 16);
    var lueur = isNaN(rv) ? 'rgba(196,154,108,0.30)'
      : ('rgba(' + rv + ',' + gv + ',' + bv + ',0.34)');
    return 'background-color:' + fond
      + ';border:1px solid ' + melanger(fond, clair ? 0.12 : -0.14)
      + ';--cx-lueur:' + lueur
      + ';color:' + t.btnTexte;
  }
  /* Le survol eclaircit un fond sombre et assombrit un fond clair. En JS et
     non en CSS parce que la couleur vient du theme : une regle :hover ne
     saurait pas quelle valeur viser sans la recopier. */
  function btnSurvol(z){
    if (!z) return;
    var fond = btnFond();
    var clair = lumi(CTX.theme.btnTexte) > 0.5;
    var haut = melanger(fond, clair ? 0.10 : -0.08);
    z.addEventListener('mouseenter', function(){
      if (!z.disabled) z.style.backgroundColor = haut;
    });
    z.addEventListener('mouseleave', function(){ z.style.backgroundColor = fond; });
  }

  /* ══ L ECRAN DE CONNEXION ════════════════════════════════════════════════ */
  /* (2026-10-20, sa demande) La session de ce poste a ete fermee par une connexion du meme compte sur un AUTRE
     poste : on le dit, avec la date et l heure (le serveur les a notees, la page les a transmises). */
  function avisFermeture(){
    var f = CTX && CTX.fermeture;
    if (!f || !f.raison) return '';
    // (2026-12-28) la fin de session se dit toujours : echeance, inactivite, ou connexion ailleurs
    var titre = f.raison === 'autre_poste' ? T('Déconnecté : connexion à un autre poste')
      : f.raison === 'inactivite' ? T('Session fermée pour inactivité') : T('Session expirée : reconnectez-vous');
    var quand = '';
    try {
      var d = new Date(f.le), loc = (LANGUE === 'en') ? 'en-CA' : 'fr-CA';
      quand = T('Le {d} à {h}').replace('{d}', d.toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' }))
        .replace('{h}', d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' }));
    } catch (e) {}
    return '<div class="cx-ferme" role="status"><b>' + titre + '</b>' + esc(quand) + '</div>';
  }
  function ecranLogin(){
    return '<div>'
      // (2026-11-28, maquette approuvée « Application · connexion par clé ») L'ACCUEIL du compte retenu qui a sa clé.
      + '<div class="cx-accueil" id="sl-accueil" hidden>'
      + ''   // (2026-11-28, sa capture : « retire ça ») plus de « SANDRIZA / ADMINISTRATION » au-dessus de l'emblème
      + '<div class="cx-ac-em" aria-hidden="true"><span class="onde"></span><span class="onde b"></span><span class="rond"></span>'
      + '<svg viewBox="0 0 24 24"><path d="M12 11v4"/><path d="M8.5 13.5c0-2 1.6-3.5 3.5-3.5s3.5 1.5 3.5 3.5V15"/><path d="M6 12a6 6 0 0 1 12 0v1.5"/><path d="M4 10a8 8 0 0 1 14.5-4.5"/><path d="M9 18.5c.6-.8 1-2 1-3.5"/></svg></div>'
      + '<div class="cx-ac-bonjour" id="sl-bonjour"></div>'
      + '<div class="cx-ac-sous">' + T('Connexion sécurisée, réservée au personnel autorisé.') + '</div>'
      + '</div>'
      + '<div id="sl-entete" style="margin-bottom:1.75rem">'
      + '<div class="cx-titre">' + T('Connexion sécurisée') + '</div>'
      + '<div class="cx-sous">' + T('Réservé au personnel autorisé uniquement') + '</div>'
      + '</div>'
      + avisFermeture()
      + '<form id="cx-form" novalidate>'
      + '<div class="cx-nom" id="sl-nom-bloc">'
      + '<div style="margin-bottom:1rem">'
      + '<label class="cx-lbl" for="sl-email">' + T('Nom d’utilisateur') + '</label>'
      + '<div class="cx-champ"><span class="cx-ic">' + IC.personne + '</span>'
      + '<input type="text" id="sl-email" class="pad" autocomplete="username" value="'
      + esc(CTX.prefill) + '"></div>'
      + '</div>'
      + '<div class="cx-souvenir">'
      + '<input type="checkbox" id="sl-remember"' + (CTX.souvenir ? ' checked' : '') + '>'
      + '<label for="sl-remember">' + T('Se souvenir de mon nom d’utilisateur') + '</label>'
      + '</div>'
      + '</div>'
      + '<div class="cx-mdp" id="sl-mdp-bloc" style="margin-bottom:1.25rem">'
      + '<label class="cx-lbl" for="sl-password">' + T('Mot de passe') + '</label>'
      + '<div class="cx-champ"><span class="cx-ic">' + IC.cadenas + '</span>'
      + '<input type="password" id="sl-password" class="pad padd" autocomplete="current-password">'
      + '<button type="button" class="cx-oeil" id="sl-oeil" aria-label="' + T('Afficher le mot de passe') + '">'
      + IC.oeil + '</button></div>'
      + '</div>'
      + '<div class="cx-err" id="sl-error"></div>'
      + '<div id="cap-zone"></div>'
      + '<button type="submit" class="cx-btn" id="sl-btn" style="' + btnStyle() + '">' + T('Se connecter') + '</button>'
      + '<div class="cx-compte" id="sl-compte" style="display:none"><span id="sl-compte-nom"></span>'
      + '<button type="button" class="cx-lien" id="sl-changer">' + T('Changer de compte') + '</button></div>'
      + '<div class="cx-ac-pied" id="sl-ac-pied" hidden>' + IC.cadenas + '<span>' + T('Windows Hello ou clé de sécurité') + '</span></div>'
      + '<button type="button" class="admlogin-back cx-bascule" id="sl-bascule" style="display:none"></button>'
      + '</form>'
      + '<div class="cx-centre cx-recours' + (DEJA_RATE ? '' : ' cx-voile') + '">'
      + '<button type="button" class="admlogin-forgot" id="sl-oubli">' + T('Mot de passe oublié ?') + '</button>'
      + '</div></div>';
  }

  /* ══ LE CODE A SIX CHIFFRES ══════════════════════════════════════════════ */
  function ecranMfa(sec){
    return '<div>'
      + '<div style="margin-bottom:1.75rem">'
      + '<div class="cx-titre">' + T('Vérification en deux étapes') + '</div>'
      + '<div class="cx-sous">' + T('Entrez le code de votre application d’authentification') + '</div>'
      + '<div class="cx-chrono">' + T('⏱ Temps restant : ') + '<strong id="sl-mfa-timer">' + sec + ' s</strong></div>'
      + '</div>'
      + '<form id="cx-form-mfa" novalidate>'
      + '<div style="margin-bottom:1.25rem">'
      + '<label class="cx-lbl" for="sl-mfa-code">' + T('Code à 6 chiffres') + '</label>'
      + '<input type="text" id="sl-mfa-code" inputmode="numeric" maxlength="6"'
      + ' autocomplete="one-time-code" placeholder="000000">'
      + '</div>'
      + '<div class="cx-err" id="sl-mfa-error"></div>'
      + '<button type="submit" class="cx-btn" id="sl-mfa-btn" style="' + btnStyle() + '">' + T('Vérifier') + '</button>'
      + '</form>'
      /* 2026-09-29 — « activée, tu dois permettre le choix entre le code ou une
         autre méthode (clé d identification) ». Le code reste là, toujours : la
         clé est un second chemin, pas un remplacement. */
      + (MFA_CLE ? '<div class="cx-ou">' + T('ou') + '</div>'
          + '<div style="text-align:center"><button type="button" class="admlogin-back" id="sl-mfa-cle">'
          + T('Utiliser ma clé d’identification') + '</button></div>' : '')
      + '</div>';
  }

  /* ══ LA PROPOSITION DE CLÉ — juste après le code ══════════════════════════
     « optionnelle mais proposée lors de l enrôlement une fois ». Depuis le
     2026-10-19 (plusieurs clés) : proposée à chaque POSTE qui n en a pas, et
     « Plus tard » ne vaut que pour ce poste, 30 jours (staff.js, _cleRefusPoste). */
  /* 2026-09-30 — << un plus beau visuel au moment de la creation >> : un
     embleme qui respire pendant que Windows attend et passe au vert quand la
     cle est prise, les trois facons de faire nommees par ce qu on a sous la
     main, et ce que la cle change, dit en une ligne. */
  function ecranCle(prenom){
    /* 2026-10-19 — << je me connecte sur deux postes differents, je veux
       pouvoir utiliser plus d une cle >>. Le compte a deja une cle ailleurs :
       la meme boite, qui dit qu il s agit de CE poste, et le nom de l ordinateur
       propose (modifiable). */
    var autres = (CLE_PROP && CLE_PROP.autres) || 0;
    var nomDefaut = (CLE_PROP && CLE_PROP.nom) || T('Ce poste');
    return '<div>'
      + '<div class="cx-cle-tete">'
      + '<div class="cx-embleme" id="sl-cle-em">' + IC.empreinte(38) + '</div>'
      + '<div class="cx-titre">' + (autres ? T('Une clé pour ce poste ?') : T('Une clé d’identification ?')) + '</div>'
      + '<div class="cx-sous">' + (autres > 1
          ? T('Votre compte a déjà {0} clés sur d’autres postes. Ajoutez-en une ici pour entrer aussi d’un seul geste sur ce poste-ci.', autres)
          : (autres ? T('Votre compte a déjà une clé sur un autre poste. Ajoutez-en une ici pour entrer aussi d’un seul geste sur ce poste-ci.')
                    : T('Entrez d’un seul geste, sans mot de passe ni code. Facultatif — le mot de passe reste toujours possible.'))) + '</div>'
      + '</div>'
      + '<div class="cx-methodes">'
      + '<div class="cx-methode">' + IC.visage + '<b>Windows Hello</b><span>' + T('Visage, empreinte ou NIP') + '</span></div>'
      + '<div class="cx-methode">' + IC.telephone + '<b>' + T('Téléphone') + '</b><span>' + T('Par code QR') + '</span></div>'
      + '<div class="cx-methode">' + IC.cleUsb + '<b>' + T('Clé de sécurité') + '</b><span>' + T('USB ou sans contact') + '</span></div>'
      + '</div>'
      + '<div class="cx-cle-plus">' + IC.bouclier + '<div>' + T('La prochaine fois, votre nom d’utilisateur suffira : le champ du mot de passe se retire de lui-même.') + '</div></div>'
      + '<div style="margin-bottom:1.1rem">'
      + '<label class="cx-lbl" for="sl-cle-nom">' + T('Nom de la clé') + '</label>'
      + '<input type="text" id="sl-cle-nom" maxlength="60" value="' + esc(nomDefaut) + '">'
      + '</div>'
      + '<div class="cx-err" id="sl-cle-error"></div>'
      + '<button type="button" class="cx-btn" id="sl-cle-oui" style="' + btnStyle() + '">' + (autres ? T('Ajouter une clé pour ce poste') : T('Ajouter une clé')) + '</button>'
      + '<div style="margin-top:.9rem;text-align:center"><button type="button" class="admlogin-back" id="sl-cle-non">' + T('Plus tard') + '</button></div>'
      + '<div class="cx-cle-plus" style="margin-top:.8rem;margin-bottom:0">' + IC.bouclier + '<div>' + T('« Plus tard » ne vaut que pour ce poste : la question reviendra dans 30 jours, et Mon profil permet d’en ajouter une à tout moment.') + '</div></div>'
      + '</div>';
  }

  /* ══ MOT DE PASSE OUBLIE — CE QUI MARCHE VRAIMENT ════════════════════════
     ⚠⚠ CE N EST PAS LE PARCOURS WEB, ET C EST DELIBERE. Le web pose deux
     questions de securite puis un nouveau mot de passe. Ce parcours NE
     FONCTIONNE PAS : il tourne sur l ecran de connexion, donc sans session ; les
     reponses sont hachees cote serveur, et toute ecriture de staff_users exige
     une session. Les commentaires de submitForgotStep2 et submitForgotStep3
     le disent depuis des semaines - l etape 2 refuse tout le monde, et l etape 3
     n ecrivait que dans le cache du poste en annoncant << Mot de passe
     reinitialise >>. Porter trois ecrans pour arriver a un mur aurait ete porter
     le mur. On rend ce qui marche, en un ecran. */
  function ecranOubli(d){
    var contact = (d && d.contact)
      ? ('<a href="mailto:' + esc(d.contact) + '" style="color:#8a6a44">' + esc(d.contact) + '</a>')
      : T('un administrateur général');
    return '<div>'
      + '<div style="margin-bottom:1.2rem">'
      + '<div class="cx-titre">' + T('Mot de passe oublié') + '</div>'
      + '<div class="cx-sous">' + T('Deux chemins fonctionnent, et les voici. La récupération par questions de sécurité n’est pas disponible : les réponses sont chiffrées côté serveur et cet écran n’a pas de session pour les vérifier.') + '</div>'
      + '</div>'
      + '<ul class="cx-voies">'
      + '<li class="cx-voie"><span class="n">1</span><div>'
      + '<b>' + T('Le lien de renouvellement') + '</b>'
      + '<span>' + T('Si votre mot de passe a expiré, un courriel part automatiquement à votre adresse à la prochaine tentative. Le lien vaut 24 heures.') + '</span>'
      + '</div></li>'
      + '<li class="cx-voie"><span class="n">2</span><div>'
      + '<b>' + T('Un accès réémis') + '</b>'
      + '<span>' + T('Demandez à {0} de vous réémettre un mot de passe temporaire depuis la fiche du personnel. Il vous sera demandé de le changer à la première connexion.', contact) + '</span>'
      + '</div></li>'
      + '</ul>'
      + '<div class="cx-centre" style="margin-top:1.4rem">'
      + '<button type="button" class="admlogin-back" id="sl-oubli-retour">' + T('← Retour à la connexion') + '</button>'
      + '</div></div>';
  }

  /* ══ ① LA CONFIGURATION DU CODE A SIX CHIFFRES ═════════════════════════════
     ⚠⚠ LA CLE MANUELLE EST MISE EN AVANT, PAS EN REPLI, ET C EST DELIBERE.
     Jusqu au 2026-09-11, le QR etait construit par un service TIERS avec l URI
     otpauth COMPLETE dans l adresse — donc le secret TOTP en clair chez quelqu un
     d autre, a chaque configuration d un second facteur. Il est desormais dessine
     SUR LE POSTE et arrive tout fait par le pont (assets/js/qr.js, eprouve par
     tools/check/banc-qr.js qui decode la matrice a l envers).
     ⚠ LA CLE RESTE DEVANT MALGRE TOUT, et ce n est plus une precaution mais un
     choix : elle se tape sans camera, elle marche quand le dessin manque, et
     c est la seule chose que la personne peut verifier de ses yeux. Un QR est un
     confort, pas la voie principale. */
  function ecranMfaConfig(d){
    return '<div>'
      + '<div style="margin-bottom:1.3rem">'
      + '<div class="cx-titre">' + T('Authentification à deux facteurs') + '</div>'
      + '<div class="cx-sous">' + T('Bonjour {0} — votre administrateur exige cette configuration avant l’accès au panneau.', esc(d.prenom)) + '</div>'
      + '</div>'
      + '<div class="cx-etape">'
      + '<div class="cx-etl">' + T('Étape 1 — une application TOTP') + '</div>'
      + '<div class="cx-etc">' + T('Installez <strong>Google Authenticator</strong>, <strong>Authy</strong> ou toute application TOTP sur votre téléphone.') + '</div>'
      + '</div>'
      + '<div class="cx-etape">'
      + '<div class="cx-etl">' + T('Étape 2 — la clé') + '</div>'
      + '<div class="cx-cle"><code id="wz-cle">' + esc(d.secretGroupe) + '</code>'
      + '<div class="fine">' + T('SHA-1 · 6 chiffres · 30 s — cette clé ne quitte pas ce poste.') + '</div>'
      + '<button type="button" id="wz-copier">' + T('Copier la clé') + '</button></div>'
      + '<div class="cx-etc" style="margin-top:0.7rem">' + T('Ou scannez le code ci-dessous.') + '</div>'
      /* ⚠⚠ LE DESSIN ARRIVE TOUT FAIT, IL N EST PLUS ALLE LE CHERCHER. Jusqu au
         2026-09-11, cette ligne posait une <img> vers api.qrserver.com avec l URI
         otpauth COMPLETE dans l adresse — donc le secret TOTP en clair chez un
         tiers, a chaque configuration d un second facteur.
         ⚠ ON INSERE DU SVG RECU DU PONT, sans esc() : << esc >> echapperait les
         chevrons et afficherait le code source du dessin au lieu du dessin. Ce
         n est pas un trou : ce SVG n est pas une saisie, il est ENGENDRE par
         << assets/js/qr.js >> a partir d une URI que nous avons construite nous-memes,
         et le banc << banc-qr >> verifie qu il ne contient que <svg>, <rect> et
         <path>. Une chaine vide (encodeur absent) laisse simplement la case vide,
         et la cle a recopier reste au-dessus. */
      + '<div class="cx-qr" id="wz-qr">' + (d.qrSvg || '') + '</div>'
      + '<div class="cx-err" id="wz-qr-err">' + T('Code QR indisponible — utilisez la clé ci-dessus.') + '</div>'
      + '</div>'
      + '<div class="cx-etape">'
      + '<div class="cx-etl">' + T('Étape 3 — confirmez') + '</div>'
      + '<form id="cx-form-wz" novalidate>'
      + '<div class="cx-bloc">'
      + '<label class="cx-lbl" for="wz-code">' + T('Code à 6 chiffres') + '</label>'
      + '<input type="text" id="wz-code" inputmode="numeric" maxlength="6" '
      + 'autocomplete="one-time-code" placeholder="000000">'
      + '</div>'
      + '<div class="cx-err" id="wz-err"></div>'
      + '<button type="submit" class="cx-btn" id="wz-btn" style="' + btnStyle() + '">'
      + T('Activer et accéder au panneau') + '</button>'
      + '</form></div>'
      + '<div class="cx-centre">'
      + '<button type="button" class="admlogin-back" id="wz-annuler">' + T('← Annuler') + '</button>'
      + '</div></div>';
  }

  /* ══ ② LE CHANGEMENT DE MOT DE PASSE IMPOSE ════════════════════════════════
     ⚠ LES EXIGENCES VIENNENT DE LA POLITIQUE, pas d un texte fige : elle est
     configurable, et une liste ecrite en dur mentirait des qu on la change. */
  function ecranMdp(d){
    var ex = (d.exigences || []).map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('');
    return '<div>'
      + '<div style="margin-bottom:1.5rem">'
      + '<div class="cx-titre">' + T('Changement de mot de passe requis') + '</div>'
      + '<div class="cx-sous">' + T('Bienvenue {0} — définissez votre mot de passe avant d’accéder au panneau.', esc(d.prenom)) + '</div>'
      + (ex ? ('<ul class="cx-exig">' + ex + '</ul>') : '')
      + '</div>'
      + '<form id="cx-form-mdp" novalidate>'
      + '<div class="cx-bloc">'
      + '<label class="cx-lbl" for="pc-pw1">' + T('Nouveau mot de passe') + '</label>'
      + '<input type="password" id="pc-pw1" class="padd" autocomplete="new-password">'
      + '</div>'
      + '<div class="cx-bloc">'
      + '<label class="cx-lbl" for="pc-pw2">' + T('Confirmer le mot de passe') + '</label>'
      + '<input type="password" id="pc-pw2" autocomplete="new-password">'
      + '</div>'
      + '<div class="cx-err" id="pc-err"></div>'
      + '<button type="submit" class="cx-btn" id="pc-btn" style="' + btnStyle() + '">'
      + T('Enregistrer et accéder') + '</button>'
      + '</form>'
      + '<div class="cx-centre">'
      + '<button type="button" class="admlogin-back" id="pc-annuler">' + T('← Retour à la connexion') + '</button>'
      + '</div></div>';
  }

  /* ══ ③ LES QUESTIONS DE SECURITE ═══════════════════════════════════════════
     ⚠ LES DEUX LISTES S EXCLUENT L UNE L AUTRE, ET SE LIBERENT. La question
     choisie d un cote disparait de l autre, et REAPPARAIT des qu on la relache.
     Sans ce second temps, changer d avis laisserait une question introuvable. */
  function ecranQuestions(d){
    var qs = d.questions || [];
    var opts = function(exclu, sel){
      var o = '<option value="">' + T('— Choisir une question —') + '</option>';
      for (var i = 0; i < qs.length; i++) {
        if (exclu && qs[i] === exclu) continue;
        o += '<option value="' + esc(qs[i]) + '"'
          + (qs[i] === sel ? ' selected' : '') + '>' + esc(qs[i]) + '</option>';
      }
      return o;
    };
    return '<div>'
      + '<div style="margin-bottom:1.4rem">'
      + '<div class="cx-titre">' + T('Questions de sécurité') + '</div>'
      + '<div class="cx-sous">' + T('{0}, choisissez deux questions. Elles servent à confirmer votre identité auprès d’un administrateur si vous perdez votre accès.', esc(d.prenom)) + '</div>'
      + '</div>'
      + '<form id="cx-form-q" novalidate>'
      + '<div class="cx-bloc">'
      + '<label class="cx-lbl" for="sq-q1">' + T('Question 1') + '</label>'
      + '<select id="sq-q1">' + opts('', '') + '</select>'
      + '</div>'
      + '<div class="cx-bloc">'
      + '<label class="cx-lbl" for="sq-a1">' + T('Réponse 1') + '</label>'
      + '<input type="text" id="sq-a1" autocomplete="off">'
      + '</div>'
      + '<div class="cx-bloc">'
      + '<label class="cx-lbl" for="sq-q2">' + T('Question 2') + '</label>'
      + '<select id="sq-q2">' + opts('', '') + '</select>'
      + '</div>'
      + '<div class="cx-bloc">'
      + '<label class="cx-lbl" for="sq-a2">' + T('Réponse 2') + '</label>'
      + '<input type="text" id="sq-a2" autocomplete="off">'
      + '</div>'
      + '<div class="cx-err" id="sq-err"></div>'
      + '<button type="submit" class="cx-btn" id="sq-btn" style="' + btnStyle() + '">'
      + T('Enregistrer et accéder') + '</button>'
      + '</form>'
      + '<div class="cx-centre">'
      + '<button type="button" class="admlogin-back" id="sq-annuler">' + T('← Retour à la connexion') + '</button>'
      + '</div></div>';
  }

  /* Les listes s excluent : appele a chaque changement, dans les deux sens. */
  function questionsAccorder(){
    var s1 = el('sq-q1'), s2 = el('sq-q2');
    if (!s1 || !s2) return;
    var refaire = function(cible, autre){
      var garde = cible.value;
      var exclu = autre.value;
      var o = '<option value="">' + T('— Choisir une question —') + '</option>';
      var qs = (CTX_Q && CTX_Q.questions) || [];
      for (var i = 0; i < qs.length; i++) {
        if (exclu && qs[i] === exclu) continue;
        o += '<option value="' + esc(qs[i]) + '"'
          + (qs[i] === garde ? ' selected' : '') + '>' + esc(qs[i]) + '</option>';
      }
      cible.innerHTML = o;
      cible.value = garde;
    };
    refaire(s1, s2);
    refaire(s2, s1);
  }

  /* ══ LES TROIS ENVOIS ══════════════════════════════════════════════════════
     ⚠ CHACUN REND UN suite NOMME, et c est ce qui permet d enchainer les trois
     ecrans SANS quitter cette fenetre — sa demande du 2026-09-10 : << il faut
     integrer ca dans la meme fenetre >>. Le mot de passe peut mener aux
     questions, les questions aux deux facteurs, et n importe lequel au panneau :
     un seul aiguillage, suivre, plutot que trois enchainements ecrits a la
     main qui finiraient par diverger. */
  function suivre(r){
    if (r.suite === 'questions')  { chargerQuestions(); return; }
    if (r.suite === 'mfaConfig')  { chargerMfaConfig(); return; }
    if (r.suite === 'motdepasse') { chargerMdp(); return; }
    /* 2026-09-29 : le mot de passe imposé et les questions menaient au panneau
       SANS le code, pour un compte qui en a un. Le serveur l exige maintenant. */
    if (r.suite === 'mfa')        { MFA_CLE = !!r.cle; mfaDemarrer(r.secondes || 60); return; }
    finir(r);
  }

  function chargerMfaConfig(){
    appeler('connexion:mfaConfig').then(function(r){
      if (!r || !r.ok) { dessiner('login'); apresLogin(); faute('sl-error', r); return; }
      dessiner('mfaConfig', r);
    });
  }
  function chargerMdp(){
    appeler('connexion:mdpDonnees').then(function(r){
      if (!r || !r.ok) { dessiner('login'); apresLogin(); faute('sl-error', r); return; }
      dessiner('mdp', r);
    });
  }
  function chargerQuestions(){
    appeler('connexion:questionsDonnees').then(function(r){
      if (!r || !r.ok) { dessiner('login'); apresLogin(); faute('sl-error', r); return; }
      CTX_Q = r;
      dessiner('questions', r);
    });
  }

  function mfaConfigEnvoyer(){
    var c = el('wz-code'), b = el('wz-btn');
    if (!c || !b) return;
    fauteEffacer('wz-err');
    if (manque(['wz-code'])) {
      faute('wz-err', { message: T('Entrez le code à six chiffres affiché par votre application.') });
      return;
    }
    b.disabled = true;
    b.innerHTML = '<span class="cx-spin"></span><span>' + T('Vérification…') + '</span>';
    c.disabled = true;
    appeler('connexion:mfaConfigConfirmer', [c.value]).then(function(r){
      if (r.ok) { suivre(r); return; }
      var c2 = el('wz-code'), b2 = el('wz-btn');
      if (b2) { b2.disabled = false; b2.textContent = T('Activer et accéder au panneau'); }
      if (c2) { c2.disabled = false; c2.value = ''; c2.focus(); }
      faute('wz-err', r, 'mfa');
    });
  }

  function mdpEnvoyer(){
    var a = el('pc-pw1'), b = el('pc-pw2'), bt = el('pc-btn');
    if (!a || !b || !bt) return;
    fauteEffacer('pc-err');
    if (manque(['pc-pw1', 'pc-pw2'])) {
      faute('pc-err', { message: T('Remplissez les deux champs.') });
      return;
    }
    bt.disabled = true;
    bt.innerHTML = '<span class="cx-spin"></span><span>' + T('Enregistrement…') + '</span>';
    appeler('connexion:mdpEcrire', [a.value, b.value]).then(function(r){
      if (r.ok) { suivre(r); return; }
      var bt2 = el('pc-btn');
      if (bt2) { bt2.disabled = false; bt2.textContent = T('Enregistrer et accéder'); }
      faute('pc-err', r);
      /* ⚠ ON NE VIDE QUE LA CONFIRMATION sur une discordance : effacer les deux
         obligerait a retaper un mot de passe peut-etre bon. Sur un refus de
         politique, on ne vide RIEN — la personne doit voir ce qu elle a ecrit
         pour le corriger. */
      if (r.motif === 'discordance') { var b3 = el('pc-pw2'); if (b3) { b3.value = ''; b3.focus(); } }
    });
  }

  function questionsEnvoyer(){
    var q1 = el('sq-q1'), a1 = el('sq-a1'), q2 = el('sq-q2'), a2 = el('sq-a2'), b = el('sq-btn');
    if (!q1 || !a1 || !q2 || !a2 || !b) return;
    fauteEffacer('sq-err');
    if (manque(['sq-q1', 'sq-a1', 'sq-q2', 'sq-a2'])) {
      faute('sq-err', { message: T('Choisissez les deux questions et écrivez leurs réponses.') });
      return;
    }
    b.disabled = true;
    b.innerHTML = '<span class="cx-spin"></span><span>' + T('Enregistrement…') + '</span>';
    appeler('connexion:questionsEcrire', [q1.value, a1.value, q2.value, a2.value])
      .then(function(r){
        if (r.ok) { suivre(r); return; }
        var b2 = el('sq-btn');
        if (b2) { b2.disabled = false; b2.textContent = T('Enregistrer et accéder'); }
        faute('sq-err', r);
      });
  }


  /* ══ LE DESSIN ═══════════════════════════════════════════════════════════
     ⚠ SEUL LE PANNEAU DE DROITE CHANGE. La racine et le panneau de marque sont
     ecrits UNE fois (voir marquePanneau) ; ensuite on ne remplace que
     #cx-corps. C est ce qui garde les halos en mouvement continu et evite
     qu un changement d ecran fasse clignoter la moitie de la fenetre. */
  function socle(){
    var t = CTX.theme;
    var bg = 'linear-gradient(135deg,' + t.bgFrom + ' 0%,' + t.bgMid + ' 50%,' + t.bgFrom + ' 100%)';
    var lg = 'linear-gradient(135deg,' + t.logoFrom + ',' + t.logoTo + ')';
    el('corps').innerHTML =
      '<div class="admlogin-root" style="--al-bg:' + bg + ';--al-logoG:' + lg
      + ';--al-title:' + t.titre + ';--al-sub:' + t.sous + '">'
      + '<div class="admlogin-split">' + marquePanneau()
      + '<main class="admlogin-form-panel">'
      + '<div class="cx-langue"><div class="grp">'
      + '<button type="button" id="lg-fr" class="' + (LANGUE === 'fr' ? 'on' : '')
      + '" aria-pressed="' + (LANGUE === 'fr') + '">FR</button>'
      + '<button type="button" id="lg-en" class="' + (LANGUE === 'en' ? 'on' : '')
      + '" aria-pressed="' + (LANGUE === 'en') + '">EN</button>'
      + '</div></div>'
      + '<div id="al-maint"></div><div id="al-nipbox"></div>'
      + '<div class="admlogin-formwrap" id="cx-corps"></div>'
      + '<div class="cx-msg"><span class="msg" id="msg"></span></div>'
      + '</main></div></div>';
  }

  function dessiner(quoi, donnee){
    ECRAN = quoi;
    /* ⚠ ON RETIENT LA DONNÉE : changer de langue redessine l écran COURANT,
       et sans elle l assistant repartirait vide — questions de sécurité sans
       questions, clé TOTP sans clé. */
    ECRAN_DONNEE = donnee;
    var z = el('cx-corps');
    if (!z) { socle(); z = el('cx-corps'); }
    /* ⚠ LA LARGEUR SUIT L ECRAN : les trois assistants sont plus hauts et
       plus denses que la connexion. */
    var large = (quoi === 'mfaConfig' || quoi === 'questions');
    z.className = 'admlogin-formwrap' + (large ? ' large' : '');
    if (quoi === 'mfa')            z.innerHTML = ecranMfa(donnee || 60);
    else if (quoi === 'oubli')     z.innerHTML = ecranOubli(donnee);
    else if (quoi === 'mfaConfig') z.innerHTML = ecranMfaConfig(donnee || {});
    else if (quoi === 'mdp')       z.innerHTML = ecranMdp(donnee || {});
    else if (quoi === 'questions') z.innerHTML = ecranQuestions(donnee || {});
    else if (quoi === 'cle')       z.innerHTML = ecranCle(donnee || '');
    else                           z.innerHTML = ecranLogin();
    brancher();
  }

  /* ══ LE CASSE-TETE A GLISSIERE ═══════════════════════════════════════════
     ⚠ IL NE GARDE PAS LA PORTE, ET IL FAUT LE SAVOIR POUR NE PAS SUR-INVESTIR.
     Ce qui garde la porte, c est le verrou de quinze minutes apres cinq echecs,
     cote RateLimit, dans la page. Le casse-tete ralentit un bourrage a la
     main. Dans le web il tient dans une variable de module de la page ; ici dans
     une variable de la fenetre - aussi peu verifiable dans les deux cas, donc le
     deplacer ne retire aucune garantie parce qu il n en apportait aucune. */
  function captchaPoser(){
    var z = el('cap-zone');
    if (!z) return;
    CAPTCHA_OK = false;
    z.innerHTML = '<div id="sl-captcha">'
      + '<label class="cx-lbl">' + T('Vérification de sécurité') + '</label>'
      + '<div style="font-size:0.72rem;color:#7a6652;margin:-0.1rem 0 0.5rem">'
      + T('Faites glisser la pièce pour compléter l’image.') + '</div>'
      + '<div id="cap-stage"><canvas id="cap-bg"></canvas>'
      + '<canvas id="cap-piece"></canvas><div id="cap-flash"></div></div>'
      + '<div id="cap-track"><div id="cap-fill"></div>'
      + '<div id="cap-hint">' + T('Glissez vers la droite →') + '</div>'
      + '<div id="cap-handle">⇢</div></div></div>';
    captchaArmer();
  }

  function captchaRetirer(){
    var z = el('cap-zone');
    if (z) z.innerHTML = '';
    CAPTCHA_OK = false;
  }

  function captchaArmer(){
    var stage = el('cap-stage'), bg = el('cap-bg'), pc = el('cap-piece');
    var track = el('cap-track'), handle = el('cap-handle');
    var fill = el('cap-fill'), hint = el('cap-hint'), flash = el('cap-flash');
    if (!stage || !bg || !pc || !track || !handle) return;
    var W = Math.max(240, Math.min(360, stage.clientWidth || 320));
    var H = 96, T = 42;                        // taille de la piece
    bg.width = W; bg.height = H; pc.width = W; pc.height = H;
    stage.style.height = H + 'px';
    /* La cible reste loin des deux bords : collee au bord, la piece serait
       trouvee sans chercher, et hors du cadre elle serait introuvable. */
    var cx = Math.round(W * 0.45 + Math.random() * W * 0.3);
    var cy = Math.round((H - T) / 2);
    var c = null, q = null;
    try { c = bg.getContext('2d'); q = pc.getContext('2d'); } catch (e) {}
    if (!c || !q) {
      var zc = el('cap-zone');
      if (zc) zc.innerHTML = '';
      CAPTCHA_OK = true;          // sinon la tentative serait refusee sans recours
      szDire(T('Vérification visuelle indisponible sur ce poste — le verrou de sécurité reste actif.'), 'att');
      return;
    }
    /* Un fond DESSINE, pas une image telechargee : une fenetre native ne doit
       rien aller chercher sur le reseau pour afficher sa propre porte. */
    var g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#2b2262'); g.addColorStop(0.5, '#4f46e5'); g.addColorStop(1, '#191238');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (var i = 0; i < 26; i++) {
      c.beginPath();
      c.arc(Math.random() * W, Math.random() * H, 4 + Math.random() * 26, 0, 6.284);
      c.fillStyle = 'rgba(255,255,255,' + (0.02 + Math.random() * 0.07) + ')';
      c.fill();
    }
    var img = c.getImageData(cx, cy, T, T);
    q.putImageData(img, 0, cy);                 // la piece part a gauche
    q.strokeStyle = 'rgba(255,255,255,0.8)'; q.lineWidth = 2;
    q.strokeRect(1, cy + 1, T - 2, T - 2);
    c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(cx, cy, T, T);
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2;
    c.strokeRect(cx + 1, cy + 1, T - 2, T - 2);

    var max = track.clientWidth - handle.offsetWidth;
    var pris = false, x0 = 0, dx = 0;
    var poser = function(v){
      dx = Math.max(0, Math.min(max, v));
      handle.style.left = dx + 'px';
      fill.style.width = (dx + handle.offsetWidth) + 'px';
      q.clearRect(0, 0, W, H);
      var px = Math.round(dx / Math.max(1, max) * (W - T));
      q.putImageData(img, px, cy);
      q.strokeStyle = 'rgba(255,255,255,0.8)'; q.lineWidth = 2;
      q.strokeRect(px + 1, cy + 1, T - 2, T - 2);
    };
    var relacher = function(){
      if (!pris) return;
      pris = false; handle.style.cursor = 'grab';
      var px = Math.round(dx / Math.max(1, max) * (W - T));
      /* Six pixels de tolerance : au pixel pres, la souris ne suffirait pas et
         un ecran tactile serait impossible. */
      if (Math.abs(px - cx) <= 6) {
        CAPTCHA_OK = true;
        if (hint) hint.textContent = T('Vérifié');
        if (flash) { flash.style.background = 'rgba(74,222,128,0.28)'; flash.style.opacity = '1'; }
        handle.textContent = 'OK';
        handle.style.pointerEvents = 'none';
        var mp = el('sl-password'); if (mp) mp.focus();
      } else {
        CAPTCHA_OK = false;
        if (flash) { flash.style.background = 'rgba(248,113,113,0.3)'; flash.style.opacity = '1'; }
        setTimeout(function(){
          if (flash) flash.style.opacity = '0';
          poser(0);
          if (hint) hint.textContent = T('Glissez vers la droite →');
        }, 350);
      }
    };
    handle.addEventListener('pointerdown', function(e){
      pris = true; x0 = e.clientX - dx; handle.style.cursor = 'grabbing';
      try { handle.setPointerCapture(e.pointerId); } catch (er) {}
    });
    handle.addEventListener('pointermove', function(e){ if (pris) poser(e.clientX - x0); });
    handle.addEventListener('pointerup', relacher);
    handle.addEventListener('pointercancel', relacher);
    poser(0);
  }

  /* ══ LES MESSAGES D ERREUR — LE TEXTE ET LE TON VIENNENT DE LA PAGE ══════ */
  function faute(id, r, ctx){
    var z = el(id);
    if (!z) return;
    z.className = 'cx-err on' + (r && r.ton === 'orange' ? ' orange' : (r && r.ton === 'sombre' ? ' sombre' : ''));
    var txt = esc(TM(r, ctx) || T('L’opération a échoué.'));
    if (r && typeof r.restant === 'number' && r.restant > 0) {
      txt += '<br><span style="font-size:0.78rem">'
        + (r.restant > 1
            ? T('Attention — il vous reste <strong>{0}</strong> tentatives avant un verrouillage de 15 minutes.')
            : T('Attention — il vous reste <strong>{0}</strong> tentative avant un verrouillage de 15 minutes.')
          ).split('{0}').join(r.restant)
        + '</span>';
    }
    z.innerHTML = txt;
  }
  /* ⚠ ON NE TOUCHE À RIEN SI C EST DÉJÀ FAIT : la fonction est appelée à
     chaque échec, et réécrire la classe à chaque fois relancerait la
     transition — le bouton clignoterait à la troisième tentative. */
  function devoilerOubli(){
    if (DEJA_RATE) return;
    DEJA_RATE = true;
    var z = document.querySelector('.cx-recours.cx-voile');
    if (z) z.className = 'cx-centre cx-recours';
  }
  /* ══ CE QUI REMPLACE LA BULLE DU NAVIGATEUR ═════════════════════════
     ⚠⚠ SA DEMANDE DU 2026-09-11 : << retire le texte de survol au-dessus du
     champ de mot de passe, ça ne sert à rien >>. C était la bulle native de
     Chromium, celle que << required >> fait apparaître à la soumission. Il a
     raison : dans une fenêtre qui cherche à ne plus avoir l air d une page
     web, une info-bulle grise du moteur est exactement ce qui trahit — elle
     ne suit ni le thème, ni la police, ni la langue de l application.
     ⚠ MAIS ON NE RETIRE PAS LA VÉRIFICATION, ON LA RAPATRIE. Sans elle, un
     formulaire vide partirait au réseau pour revenir avec un refus — un
     aller-retour, une attente, et un message venu d ailleurs. Ici : premier
     champ vide, on le met au foyer et on écrit dans la MÊME zone que tous
     les autres refus de cet écran. Une seule voix.
     ⚠ ET LE BOUTON RESTE CLIQUABLE. Le griser tant que les champs sont vides
     serait plus net — et le jour où cette règle a un trou, plus personne ne
     peut se connecter. Sur l écran qui OUVRE l application, on ne pose pas un
     verrou dont la panne se solde par une porte fermée.
     ⚠ << novalidate >> EN PLUS de retirer << required >> : les deux disent la même
     chose, et c est voulu. Un champ auquel on rendrait << required >> demain
     ferait revenir la bulle sans que personne ne comprenne d où elle sort ;
     l attribut sur le formulaire, lui, la tient fermée quoi qu il arrive. */
  function manque(ids){
    for (var i = 0; i < ids.length; i++) {
      var c = el(ids[i]);
      if (c && !String(c.value == null ? '' : c.value).trim()) { try { c.focus(); } catch (e) {} return true; }
    }
    return false;
  }
  function fauteEffacer(id){
    var z = el(id);
    if (z) { z.className = 'cx-err'; z.innerHTML = ''; }
  }

  /* ══ LA TENTATIVE ════════════════════════════════════════════════════════ */
  function entrer(){
    var idc = el('sl-email'), pwc = el('sl-password'), b = el('sl-btn');
    if (!idc || !pwc || !b) return;
    fauteEffacer('sl-error');
    if (manque(['sl-email', 'sl-password'])) {
      faute('sl-error', { message: T('Entrez votre nom d’utilisateur et votre mot de passe.') });
      return;
    }
    /* ⚠ LE DISQUE REMPLACE LE TEXTE SANS CHANGER LA TAILLE DU BOUTON : sa
       hauteur est fixée (min-height) et son contenu est centré. Un bouton qui
       rétrécit pendant qu on attend fait sauter tout le formulaire — c est la
       chose la plus datée qu une commande puisse faire. */
    b.disabled = true;
    b.innerHTML = '<span class="cx-spin"></span><span>' + T('Connexion…') + '</span>';
    var sv = el('sl-remember');
    appeler('connexion:entrer', [idc.value.trim(), pwc.value, !!(sv && sv.checked), CAPTCHA_OK])
      .then(function(r){
        var b2 = el('sl-btn');
        if (!r.ok) {
          if (b2) { b2.disabled = false; b2.textContent = T('Se connecter'); }
          faute('sl-error', r);
          /* ⚠ ICI ET NULLE PART AILLEURS. Les autres échecs de cet écran —
             un code à six chiffres refusé, un chargement d étape qui rate —
             ne sont PAS des mots de passe oubliés, et offrir le recours à ce
             moment-là enverrait quelqu un réinitialiser un mot de passe qui
             était bon. Un compte verrouillé, lui, compte : c est justement là
             qu on a besoin de la porte de sortie. */
          devoilerOubli();
          /* Un echec peut FAIRE APPARAITRE le casse-tete (seuil atteint) ou le
             rendre inutile (compte verrouille : il n y a plus rien a ralentir). */
          if (r.captchaRequis) captchaPoser(); else if (r.motif === 'verrou') captchaRetirer();
          var pw = el('sl-password'); if (pw) { pw.value = ''; pw.focus(); }
          return;
        }
        if (r.suite === 'mfa')   { MFA_CLE = !!r.cle; mfaDemarrer(r.secondes || 60); return; }
        if (r.suite === 'expire') {
          if (b2) { b2.disabled = false; b2.textContent = T('Se connecter'); }
          faute('sl-error', { message: r.message, ton: 'sombre' });
          return;
        }
        /* ⚠⚠ TOUT SE PASSE DANS CETTE FENETRE — sa demande du 2026-09-10 :
           << il faut integrer ca dans la meme fenetre >>. En 5.9.0 ces deux
           suites partaient vers la fenetre principale, et j avais ecrit qu un
           assistant a moitie porte s arreterait au milieu. C etait le cas : on
           entrait ici et on ressortait ailleurs.
           ⚠ ET IL Y EN AVAIT TROIS, pas deux : le mot de passe impose peut
           mener aux questions de securite. suivre est le seul aiguillage.
           ⚠ ON NE FERME PAS LA FENETRE ICI : partir() n arrive plus qu a la
           reussite finale, dans reussi. La fermer entre deux etapes aurait
           laisse l assistant sans ecran. */
        suivre(r);
      });
  }

  /* ══ LA CLE SANS MOT DE PASSE (2026-09-30) ════════════════════════════════
     Sa demande : << si un compte est detecte en tapant le username ou en
     memoire il devrait retirer le champ mot de passe et le ramener si jamais
     la cle ne passe pas >>.
     ⚠ C EST LE POSTE QUI SAIT, PAS LE SERVEUR : la page retient les comptes
     qui ont cree ou utilise une cle ICI (voir clePosteConnue dans staff.js).
     Demander au serveur a chaque frappe laisserait sonder les noms du
     personnel depuis cet ecran.
     ⚠ LE CHOIX DE LA PERSONNE TIENT : apres << Utiliser mon mot de passe >>,
     la frappe suivante ne replie pas le champ sous ses doigts. */
  /* (2026-11-28, sa demande) LE NOM SE RETIRE AUSSI. Le compte retenu a une clé : l'écran ne montre plus que le
     bouton de la clé et, dessous, le nom en petit avec « Changer de compte ». L'encart « Clé d'accès active » est parti
     (trop de place pour ce qu'il disait). « Changer de compte » rend le nom et le mot de passe ; « Revenir à la
     connexion par clé » ramène le compte retenu. ⚠ Le nom ne se replie QUE pour le compte retenu, jamais sous les
     doigts de quelqu'un qui tape. */
  var CLE_CONNUE = false, MODE_CLE = false, MDP_CHOISI = '', NOM_T = null, NOM_N = 0, NOM_MASQUE = false;
  function modeCle(connue, actif){
    CLE_CONNUE = !!connue;
    MODE_CLE = CLE_CONNUE && actif !== false;
    if (!MODE_CLE) NOM_MASQUE = false;
    var masque = MODE_CLE && NOM_MASQUE;
    var m = el('sl-mdp-bloc'), b = el('sl-btn'), bs = el('sl-bascule'), pw = el('sl-password');
    var nb = el('sl-nom-bloc'), nm = el('sl-email'), cp = el('sl-compte'), cpn = el('sl-compte-nom');
    if (m) m.className = 'cx-mdp' + (MODE_CLE ? ' cache' : '');
    if (pw) pw.tabIndex = MODE_CLE ? -1 : 0;
    if (nb) nb.className = 'cx-nom' + (masque ? ' cache' : '');
    if (nm) nm.tabIndex = masque ? -1 : 0;
    if (cp) cp.style.display = masque ? '' : 'none';
    if (cpn) cpn.textContent = masque ? T('Ce n’est pas vous ?') : '';
    var ac = el('sl-accueil'), et = el('sl-entete'), pd = el('sl-ac-pied'), bj = el('sl-bonjour');
    if (ac) ac.hidden = !masque;
    if (et) et.hidden = masque;
    if (pd) pd.hidden = !masque;
    // « Bon retour, Prénom » : le prénom vient du POSTE (retenu à la connexion), jamais demandé au serveur ; sinon « Bon retour ».
    if (bj) bj.innerHTML = T('Bon retour') + (CTX.prenom ? ', <em>' + esc(CTX.prenom) + '</em>' : '');
    if (b && !b.disabled) b.innerHTML = MODE_CLE ? (IC.empreinte(18) + '<span>' + T('Se connecter avec ma clé') + '</span>') : T('Se connecter');
    if (bs) {
      var retour = !CLE_CONNUE && !!(CTX.cle && CTX.prefill);
      bs.style.display = masque ? 'none' : ((CLE_CONNUE || retour) ? '' : 'none');
      bs.setAttribute('data-retour', retour ? '1' : '');
      bs.textContent = retour ? T('Revenir à la connexion par clé') : (MODE_CLE ? T('Utiliser mon mot de passe') : T('Utiliser ma clé d’identification'));
    }
  }
  function compteChanger(){
    var nn = el('sl-email'), pw = el('sl-password');
    fauteEffacer('sl-error');
    NOM_MASQUE = false; MDP_CHOISI = ''; NOM_N++;
    if (nn) nn.value = '';
    if (pw) pw.value = '';
    modeCle(false);
    if (nn) nn.focus();
  }
  function compteRetenu(){
    var nn = el('sl-email');
    fauteEffacer('sl-error');
    if (nn) nn.value = CTX.prefill;
    NOM_MASQUE = true; MDP_CHOISI = ''; NOM_N++;
    modeCle(true, true);
    var b = el('sl-btn'); if (b) b.focus();
  }
  function nomVerifier(){
    var idc = el('sl-email');
    if (!idc) return;
    var v = idc.value.trim(), n = ++NOM_N;
    if (!v) { modeCle(false); captchaRetirer(); return; }
    appeler('connexion:captcha', [v]).then(function(r){
      if (n !== NOM_N || !r || !r.ok) return;   // une frappe plus recente a gagne
      /* Déjà posé : on n y touche pas (2026-10-25, audit). Le refaire remettait la glissière à zéro
         et changeait la cible quand le nom perdait le foyer au moment de saisir la poignée. */
      if (r.requis && !r.verrouille) { if (!el('sl-captcha')) captchaPoser(); } else captchaRetirer();
      modeCle(!!r.cle, MDP_CHOISI !== v.toLowerCase());
    });
  }
  function cleEntrer(){
    var idc = el('sl-email'), b = el('sl-btn');
    if (!idc || !b) return;
    fauteEffacer('sl-error');
    if (manque(['sl-email'])) { faute('sl-error', { message: T('Entrez votre nom d’utilisateur.') }); return; }
    b.disabled = true;
    b.innerHTML = '<span class="cx-spin"></span><span>' + T('En attente de la clé…') + '</span>';
    var c = el('sl-clepret'); if (c) c.className = 'cx-clepret on attente';
    var sv = el('sl-remember'), v = idc.value.trim();
    appeler('connexion:cleEntrer', [v, !!(sv && sv.checked)]).then(function(r){
      var b2 = el('sl-btn');
      if (r && r.ok) { suivre(r); return; }
      if (b2) b2.disabled = false;
      /* La cle n a pas passe : le mot de passe REVIENT, le curseur dedans. */
      MDP_CHOISI = v.toLowerCase();
      NOM_MASQUE = false;
      modeCle(true, false);
      faute('sl-error', r || {});
      var pw = el('sl-password'); if (pw) pw.focus();
    });
  }

  /* ══ LE CODE A SIX CHIFFRES ══════════════════════════════════════════════
     ⚠ LE DECOMPTE EST DESSINE ICI, MAIS L ECHEANCE RESTE CELLE DE LA PAGE.
     _mfaTimeout y revoque le jeton en attente et purge le sessionStorage. Si
     ce chrono arrive a zero avant, il ne ferme rien lui-meme : il appelle
     connexion:mfaAbandon et laisse la page faire le menage. Deux horloges qui
     decident, c est une qui se trompe. */
  function mfaDemarrer(sec){
    dessiner('mfa', sec);
    MFA_FIN = Date.now() + sec * 1000;
    if (MFA_T) clearInterval(MFA_T);
    MFA_T = setInterval(function(){
      var reste = Math.max(0, Math.ceil((MFA_FIN - Date.now()) / 1000));
      var z = el('sl-mfa-timer');
      if (z) { z.textContent = reste + ' s'; if (reste <= 5) z.className = 'presse'; }
      if (reste <= 0) { clearInterval(MFA_T); MFA_T = null; mfaExpire(); }
    }, 250);
    var c = el('sl-mfa-code'); if (c) c.focus();
  }
  function mfaExpire(){
    appeler('connexion:mfaAbandon').then(function(){
      // apresLogin() comme tous les autres retours (2026-10-25, audit) : casse-tête, mode clé, curseur.
      dessiner('login'); apresLogin();
      faute('sl-error', { message: T('Délai de vérification dépassé — veuillez vous reconnecter.') });
    });
  }
  function mfaEnvoyer(){
    var c = el('sl-mfa-code'), b = el('sl-mfa-btn');
    if (!c || !b) return;
    fauteEffacer('sl-mfa-error');
    if (manque(['sl-mfa-code'])) {
      faute('sl-mfa-error', { message: T('Entrez le code à six chiffres.') });
      return;
    }
    /* On arrete le chrono PENDANT la verification : sinon un << delai depasse >>
       tomberait au milieu de l attente reseau, et le bouton resterait cliquable
       pour un second envoi. */
    if (MFA_T) { clearInterval(MFA_T); MFA_T = null; }
    var ch = el('sl-mfa-timer');
    if (ch && ch.parentElement) ch.parentElement.style.display = 'none';
    b.disabled = true;
    b.innerHTML = '<span class="cx-spin"></span><span>' + T('Vérification…') + '</span>';
    c.disabled = true;
    appeler('connexion:mfa', [c.value]).then(function(r){
      if (r.ok) { finir(r); return; }
      var c2 = el('sl-mfa-code'), b2 = el('sl-mfa-btn');
      if (b2) { b2.disabled = false; b2.textContent = T('Vérifier'); }
      if (c2) { c2.disabled = false; c2.value = ''; c2.focus(); }
      var ch2 = el('sl-mfa-timer');
      if (ch2 && ch2.parentElement) ch2.parentElement.style.display = '';
      faute('sl-mfa-error', r, 'mfa');
      mfaReprendre();
    });
  }
  /* Le chrono reprend la ou il en etait : le remettre a soixante offrirait
     du temps que la page n accorde pas, et le laisser mort ferait attendre
     un delai qui ne viendrait jamais. (Mis en commun le 2026-10-25, audit :
     la cle refusee ou annulee le laissait MORT — plus de chrono, plus
     d expiration, alors que le serveur, lui, expirait.) */
  function mfaReprendre(){
    var ch2 = el('sl-mfa-timer');
    if (ch2 && ch2.parentElement) ch2.parentElement.style.display = '';
    var reste = Math.max(0, Math.ceil((MFA_FIN - Date.now()) / 1000));
    if (reste <= 0) { mfaExpire(); return; }
    if (MFA_T) clearInterval(MFA_T);
    MFA_T = setInterval(function(){
      var x = Math.max(0, Math.ceil((MFA_FIN - Date.now()) / 1000));
      var zz = el('sl-mfa-timer');
      if (zz) { zz.textContent = x + ' s'; if (x <= 5) zz.className = 'presse'; }
      if (x <= 0) { clearInterval(MFA_T); MFA_T = null; mfaExpire(); }
    }, 250);
  }

  /* ══ LA REUSSITE ═════════════════════════════════════════════════════════
     ⚠ L ORDRE EST LE SUJET. connexion:ouvrir leve le voile de chargement dans
     la page AVANT App.render(), puis dessine le tableau de bord. On ne ferme
     cette fenetre QU APRES : la fermer d abord laisserait voir l ecran de
     connexion web une fraction de seconde, juste avant le panneau - exactement
     le clignotement du #38, mais a l entree. */
  function finir(r){
    if (r && r.proposerCle) {
      if (MFA_T) { clearInterval(MFA_T); MFA_T = null; }
      CLE_PROP = { autres: +r.cleAutres || 0, nom: String(r.cleNom || '').slice(0, 60) };
      dessiner('cle', r.prenom || ''); return;
    }
    reussi(r && r.prenom);
  }
  function cleProposee(ajouter){
    var b = el('sl-cle-oui'), n = el('sl-cle-non'), prenom = ECRAN_DONNEE || '';
    fauteEffacer('sl-cle-error');
    if (!ajouter) {
      if (n) n.disabled = true;
      appeler('connexion:cleDecliner').then(function(){ reussi(prenom); });
      return;
    }
    if (b) { b.disabled = true; b.innerHTML = '<span class="cx-spin"></span><span>' + T('En attente de la clé…') + '</span>'; }
    if (n) n.disabled = true;
    var em = el('sl-cle-em'); if (em) em.className = 'cx-embleme attente';
    var nom = (el('sl-cle-nom') && el('sl-cle-nom').value) || '';
    appeler('connexion:cleAjouter', [nom]).then(function(r){
      var em2 = el('sl-cle-em');
      if (r && r.ok) {
        /* Le vert se VOIT avant que la fenetre parte : sans ce temps, la
           reussite ne serait qu un message qu on n a pas eu le temps de lire. */
        if (em2) { em2.className = 'cx-embleme bon'; em2.innerHTML = IC.coche; }
        if (b) { b.style.opacity = '1'; b.innerHTML = '<span style="display:inline-flex;transform:scale(.55);margin:-8px -6px">' + IC.coche + '</span><span>' + T('Clé ajoutée') + '</span>'; }
        if (n) n.style.visibility = 'hidden';
        szDire(T('Clé d’identification ajoutée.'), 'bon');
        setTimeout(function(){ reussi(prenom); }, 900);
        return;
      }
      if (em2) em2.className = 'cx-embleme';
      // Le même libellé qu au dessin (2026-10-25, audit) : il redevenait « Ajouter une clé » tout court.
      if (b) { b.disabled = false; b.textContent = (CLE_PROP && CLE_PROP.autres) ? T('Ajouter une clé pour ce poste') : T('Ajouter une clé'); }
      if (n) n.disabled = false;
      faute('sl-cle-error', r || {}, 'cleAjout');
    });
  }
  function mfaCle(){
    var b = el('sl-mfa-cle');
    fauteEffacer('sl-mfa-error');
    // Le chrono s'arrête : la boîte de Windows peut prendre plus que ce qui reste.
    if (MFA_T) { clearInterval(MFA_T); MFA_T = null; }
    var ch = el('sl-mfa-timer'); if (ch && ch.parentElement) ch.parentElement.style.display = 'none';
    if (b) { b.disabled = true; b.textContent = T('En attente de la clé…'); }
    appeler('connexion:cle').then(function(r){
      if (r && r.ok) { reussi(r.prenom); return; }
      if (b) { b.disabled = false; b.textContent = T('Utiliser ma clé d’identification'); }
      faute('sl-mfa-error', r || {}, 'cle');
      mfaReprendre();
    });
  }
  function reussi(prenom){
    szDire(prenom ? T('Bienvenue, {0}.', prenom) : T('Bienvenue.'), 'bon');
    appeler('connexion:ouvrir').then(function(){ setTimeout(partir, 220); });
  }
  function partir(){
    if (MAINT_T) { clearInterval(MAINT_T); MAINT_T = null; }
    if (MFA_T) { clearInterval(MFA_T); MFA_T = null; }
    try { window.close(); } catch (e) {}
  }

  /* ══ LA BANNIERE DE MAINTENANCE ══════════════════════════════════════════
     ⚠ ELLE SE RELIT, ET C EST LE DEFAUT CORRIGE EN 5.7.0 : lue une fois, elle
     restait apres la levee, et la boite du NIP avec. Un ecran qui annonce un
     blocage deja leve empeche de se connecter alors que plus rien n empeche.
     ⚠ UN APPEL QUI ECHOUE NE CHANGE RIEN : effacer la banniere sur une coupure
     reseau ferait croire la maintenance levee alors qu on n en sait rien.
     ⚠ ON NE REECRIT QUE SI LA PHRASE A CHANGE : sinon elle clignote sous les
     doigts toutes les vingt secondes. */
  function maintLire(){
    appeler('connexion:maintenance').then(function(r){
      if (!r || !r.ok) return;
      var avant = MAINT;
      MAINT = { actif: !!r.actif, phrase: r.phrase || '' };
      if (avant && avant.actif === MAINT.actif && avant.phrase === MAINT.phrase) return;
      maintPeindre();
    });
  }
  function maintPeindre(){
    var z = el('al-maint'), n = el('al-nipbox');
    if (!z) return;
    if (!MAINT || !MAINT.actif) {
      z.innerHTML = '';
      /* La boite du NIP part AVEC la banniere : une porte devant un mur se
         retire, et c est la seule surface qu un inconnu peut marteler. */
      if (n) n.innerHTML = '';
      return;
    }
    /* .amt / .amd : les classes que CSS_WEB style (titre ambré à pictogramme, texte) — un <strong>
       nu ne prenait rien (2026-10-25, audit). Le pictogramme est celui de l écran web. */
    z.innerHTML = '<div class="admlogin-maint"><div class="amt">'
      + '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
      + '<span>' + T('Maintenance en cours') + '</span></div>'
      + '<div class="amd">' + esc(MAINT.phrase) + '</div></div>';
  }

  /* ══ LE NIP D URGENCE — Ctrl + Maj + 0 ═══════════════════════════════════
     ⚠ IL N EXISTE QUE PENDANT UNE MAINTENANCE ACTIVE. Hors maintenance, le
     raccourci ne dessine rien : le serveur refusait deja, donc rien ne cassait,
     mais offrir une porte devant un mur RETIRE des tentatives possibles au lieu
     d en compter. */
  function nipOuvrir(){
    if (!MAINT || !MAINT.actif) return;
    var n = el('al-nipbox');
    if (!n || n.firstChild) return;
    n.innerHTML = '<div class="admlogin-nipbox">'
      // .npt / .npm : les classes de CSS_WEB (2026-10-25, audit) ; le texte passe par T().
      + '<div class="npt">' + T('Désactivation d’urgence') + '</div>'
      + '<div class="npm" style="margin:0 0 0.5rem">' + T('Entrez le NIP posé à l’activation du mode exclusif.') + '</div>'
      + '<label class="cx-lbl" for="nip-champ">' + T('NIP de désactivation') + '</label>'
      + '<input type="password" id="nip-champ" inputmode="numeric" maxlength="12" '
      + 'autocomplete="off" placeholder="' + T('NIP') + '">'
      + '<div class="cx-err" id="nip-err"></div>'
      + '<div class="npr"><button type="button" id="nip-ok">' + T('Lever la maintenance') + '</button>'
      + '<button type="button" id="nip-non">' + T('Annuler') + '</button></div></div>';
    var c = el('nip-champ'); if (c) c.focus();
    var ok = el('nip-ok'); if (ok) ok.onclick = nipEnvoyer;
    var no = el('nip-non');
    if (no) no.onclick = function(){ var b = el('al-nipbox'); if (b) b.innerHTML = ''; };
    if (c) c.onkeydown = function(e){ if (e.key === 'Enter') nipEnvoyer(); };
  }
  function nipEnvoyer(){
    var c = el('nip-champ'), b = el('nip-ok');
    if (!c || !b) return;
    fauteEffacer('nip-err');
    b.disabled = true;
    appeler('connexion:nip', [c.value]).then(function(r){
      var b2 = el('nip-ok');
      if (b2) b2.disabled = false;
      if (!r.ok) { faute('nip-err', r, 'nip'); var cc = el('nip-champ'); if (cc) { cc.value = ''; cc.focus(); } return; }
      // Le message du cœur est français : on le traduit s il est connu (2026-10-25, audit).
      // Le site ne rend qu'une phrase ici (staff.js) : on l'écrit en toutes lettres, pour que le dictionnaire la voie.
      szDire(T('Maintenance levée. Vous pouvez vous connecter.'), 'bon');
      MAINT = { actif: false, phrase: '' };
      maintPeindre();
    });
  }

  /* ══ LE BRANCHEMENT ══════════════════════════════════════════════════════
     ⚠ APPELE APRES CHAQUE DESSIN, et il ne suppose rien : chaque element est
     cherche, et son absence est normale (l ecran du code n a pas de case << se
     souvenir >>). C est le banc verifier-appels-fenetres qui garantit que les
     fonctions citees ici existent - une fenetre dont un bouton appelle un nom
     absent << ne fait rien >> au clic, et rien d autre ne l attrape. */
  function brancher(){
    /* ⚠ LE SURVOL DES BOUTONS PRINCIPAUX SE BRANCHE ICI, apres chaque dessin.
       La couleur du survol se calcule depuis le theme, donc elle ne peut pas
       vivre dans une regle CSS : une regle :hover ne saurait pas quelle valeur
       viser sans la recopier — et une couleur recopiee cesse de suivre le
       theme des la premiere fois qu il change.
       ⚠ TOUS les boutons principaux de TOUS les ecrans : la liste est un
       selecteur, pas une enumeration, sinon un ecran ajoute demain aurait un
       bouton qui ne reagit plus au survol sans que rien ne le dise. */
    var prims = document.querySelectorAll('.cx-btn');
    for (var pi = 0; pi < prims.length; pi++) btnSurvol(prims[pi]);
    var f = el('cx-form');
    if (f) f.onsubmit = function(e){ e.preventDefault(); if (MODE_CLE) cleEntrer(); else entrer(); };
    var chg = el('sl-changer'); if (chg) chg.onclick = compteChanger;
    var bsc = el('sl-bascule');
    if (bsc) bsc.onclick = function(){
      if (bsc.getAttribute('data-retour') === '1') { compteRetenu(); return; }
      var nn = el('sl-email'), vv = nn ? nn.value.trim().toLowerCase() : '';
      fauteEffacer('sl-error');
      MDP_CHOISI = MODE_CLE ? vv : '';
      modeCle(true, !MODE_CLE);
      var zz = el(MODE_CLE ? 'sl-btn' : 'sl-password'); if (zz) zz.focus();
    };
    var fm = el('cx-form-mfa');
    if (fm) fm.onsubmit = function(e){ e.preventDefault(); mfaEnvoyer(); };
    var mc = el('sl-mfa-cle'); if (mc) mc.onclick = mfaCle;
    var co = el('sl-cle-oui'); if (co) co.onclick = function(){ cleProposee(true); };
    var cn = el('sl-cle-non'); if (cn) cn.onclick = function(){ cleProposee(false); };
    var oeil = el('sl-oeil');
    if (oeil) oeil.onclick = function(){
      var p2 = el('sl-password');
      if (!p2) return;
      var cache = p2.type === 'password';
      p2.type = cache ? 'text' : 'password';
      oeil.innerHTML = cache ? IC.oeilBarre : IC.oeil;
      /* ⚠ LES DEUX ÉTIQUETTES PASSENT PAR T(). Un lecteur d écran lit CETTE
         phrase-là et rien d autre ; la laisser en dur, c est un écran anglais
         qui parle français à la seule personne qui ne voit pas l écran. Trou
         trouvé par << banc-langue-connexion >> — pas par la relecture. */
      oeil.setAttribute('aria-label',
        cache ? T('Masquer le mot de passe') : T('Afficher le mot de passe'));
      p2.focus();
    };
    var lgf = el('lg-fr'); if (lgf) lgf.onclick = function(){ langueMettre('fr'); };
    var lge = el('lg-en'); if (lge) lge.onclick = function(){ langueMettre('en'); };
    var ou = el('sl-oubli');
    if (ou) ou.onclick = function(){
      appeler('connexion:oubli').then(function(r){ dessiner('oubli', r); });
    };
    var our = el('sl-oubli-retour');
    if (our) our.onclick = function(){ dessiner('login'); apresLogin(); };
    var code = el('sl-mfa-code');
    if (code) code.oninput = function(){ code.value = code.value.replace(/\\D/g, '').slice(0, 6); };
    /* Le seuil du casse-tete depend du NOM D UTILISATEUR : deux comptes sur le
       meme poste n ont pas le meme compte d echecs, et exiger le casse-tete a
       l un parce que l autre s est trompe serait faux dans les deux sens. */
    /* Les trois assistants de la suite. Chaque element est cherche, et son
       absence est normale : brancher est appele apres CHAQUE dessin. */
    var fw = el('cx-form-wz');
    if (fw) fw.onsubmit = function(e){ e.preventDefault(); mfaConfigEnvoyer(); };
    var wc = el('wz-code');
    if (wc) wc.oninput = function(){ wc.value = wc.value.replace(/\\D/g, '').slice(0, 6); };
    var wcp = el('wz-copier');
    if (wcp) wcp.onclick = function(){
      var z = el('wz-cle');
      if (!z) return;
      /* ⚠ LA CLE SE COPIE SANS LES ESPACES : ils sont la pour la LIRE (groupes
         de quatre), et les applications TOTP refusent la plupart du temps une
         cle qui en contient. Copier ce qu on voit aurait fait echouer le
         collage sans dire pourquoi. */
      var v = String(z.textContent || '').replace(/\\s+/g, '');
      try { navigator.clipboard.writeText(v); szDire(T('Clé copiée (sans les espaces).'), 'bon'); }
      catch (e) { szDire(T('La copie a échoué — recopiez la clé à la main.'), 'att'); }
    };
    /* ⚠⚠ LE CODE QR NE SE CHARGE PLUS, IL EST DÉJÀ DESSINÉ (2026-09-11).
       Il venait d un service externe, avec le secret TOTP en clair dans
       l adresse ; il est maintenant encodé sur le poste et arrive par le pont.
       Il n y a donc plus d image à charger, donc plus d échec de chargement à
       guetter — << onerror >> n avait de sens que pour une image distante.
       ⚠ CE QUI REMPLACE LE REPLI : si la case est vide (encodeur absent), on
       le DIT, au lieu de laisser un carré blanc que personne ne sait lire. La
       clé à recopier reste juste au-dessus, et c est elle la voie sûre. */
    var wq = el('wz-qr');
    if (wq && !wq.firstChild) {
      var z = el('wz-qr-err');
      if (z) z.className = 'cx-err on';
    }
    var wa = el('wz-annuler');
    if (wa) wa.onclick = function(){ dessiner('login'); apresLogin(); };

    var fmdp = el('cx-form-mdp');
    if (fmdp) fmdp.onsubmit = function(e){ e.preventDefault(); mdpEnvoyer(); };
    var pca = el('pc-annuler');
    if (pca) pca.onclick = function(){ dessiner('login'); apresLogin(); };

    var fq = el('cx-form-q');
    if (fq) fq.onsubmit = function(e){ e.preventDefault(); questionsEnvoyer(); };
    var sq1 = el('sq-q1'), sq2 = el('sq-q2');
    if (sq1) sq1.onchange = questionsAccorder;
    if (sq2) sq2.onchange = questionsAccorder;
    var sqa = el('sq-annuler');
    if (sqa) sqa.onclick = function(){ dessiner('login'); apresLogin(); };

    var idc = el('sl-email');
    if (idc) {
      idc.onchange = nomVerifier;
      /* A la frappe aussi, et pas seulement en quittant le champ : sinon le mot
         de passe ne se retirerait qu apres qu on a deja clique dedans. */
      idc.oninput = function(){ if (NOM_T) clearTimeout(NOM_T); NOM_T = setTimeout(nomVerifier, 280); };
    }
  }

  /* Le curseur va DIRECTEMENT au mot de passe quand le nom est deja connu :
     l y renvoyer serait lui faire retaper ce que le poste a retenu. */
  /* ══ CHANGER DE LANGUE ════════════════════════════════════════════════
     ⚠ ON REDESSINE TOUT, panneau de marque compris : ses trois lignes de
     sécurité sont du texte, elles aussi. Les halos repartent de zéro — c est
     le seul endroit du parcours où on l accepte, parce que c est un geste
     DEMANDÉ, une fois, et qu il vaut mieux qu une moitié d écran reste dans
     l autre langue.
     ⚠ LE NOM D UTILISATEUR DÉJÀ TAPÉ EST RENDU. Perdre une saisie parce
     qu on a cliqué sur EN serait une punition pour avoir lu l écran.
     ⚠ LE MOT DE PASSE, LUI, N EST PAS REPORTÉ : le remettre dans le document
     n apporte rien qu un aller-retour de plus pour une valeur secrète, et le
     curseur revient dessus. */
  function langueMettre(l){
    l = (l === 'en') ? 'en' : 'fr';
    if (l === LANGUE) return;
    LANGUE = l;
    try { if (P && P.langueEcrire) P.langueEcrire(l); } catch (e) {}
    var idc = el('sl-email');
    var garde = idc ? idc.value : null;
    var reste = (ECRAN === 'mfa' && MFA_FIN)
      ? Math.max(0, Math.ceil((MFA_FIN - Date.now()) / 1000)) : null;
    socle();
    dessiner(ECRAN, (reste === null) ? ECRAN_DONNEE : reste);
    if (ECRAN === 'login') {
      var n = el('sl-email');
      if (n && garde !== null) n.value = garde;
      apresLogin();
    }
    /* ══⚠⚠ LA BARRE DE MENUS SE REFAIT, ET C EST LE DÉFAUT DE LA 5.28.0.
       Ses mots : << le menu est en anglais, quand je change la langue la
       langue du menu ne change pas, et le menu n est plus cliquable, rien
       ne s ouvre >>. UN SEUL DÉFAUT, DEUX SYMPTÔMES.
       La barre est posée sur le CORPS, pas dans #cx-corps : << socle() >> ne la
       touche donc pas, et << BARRE_FAITE >> l empêchait d être rebâtie. Elle
       gardait ses intitulés d origine.
       ⚠ ET C EST CE QUI CASSAIT LE CLIC : la coquille retrouve le menu
       demandé PAR SON INTITULÉ. Panneau reconstruit en anglais, barre restée
       en français — plus aucune correspondance, donc plus rien qui s ouvre.
       ⚠ LA LEÇON : deux copies d une même donnée dans deux endroits qui ne
       se rafraîchissent pas ensemble finissent par diverger, et la panne ne
       ressemble JAMAIS à sa cause — ici, une traduction incomplète s est
       manifestée par un menu mort. */
    BARRE_FAITE = false;
    barreEteindre();
    var vieille = document.querySelector('.cx-barre');
    if (vieille && vieille.parentNode) vieille.parentNode.removeChild(vieille);
    barrePoser();
    try { document.documentElement.lang = LANGUE; } catch (e) {}
    maintLire();
  }

  function apresLogin(){
    if (CTX.captchaRequis && !CTX.verrouille) captchaPoser();
    var n = el('sl-email'), v = n ? n.value.trim() : '';
    /* Le nom retenu a une cle : replie TOUT DE SUITE, sans aller-retour, pour
       que le champ ne paraisse pas une fraction de seconde puis s en aille. */
    if (v && v === CTX.prefill && CTX.cle) { NOM_MASQUE = MDP_CHOISI !== v.toLowerCase(); modeCle(true, NOM_MASQUE); }
    else if (v) nomVerifier();
    var z = el(MODE_CLE ? 'sl-btn' : (v ? 'sl-password' : 'sl-email'));
    if (z) z.focus();
  }

  /* ══ LE RACCOURCI ════════════════════════════════════════════════════════ */
  window.addEventListener('keydown', function(e){
    if (e.ctrlKey && e.shiftKey && (e.key === '0' || e.code === 'Digit0' || e.code === 'Numpad0')) {
      e.preventDefault();
      nipOuvrir();
    }
  });

  /* ══ LE CHARGEMENT ═══════════════════════════════════════════════════════
     ⚠ SI LE CONTEXTE NE VIENT PAS, ON DESSINE QUAND MEME. Un ecran de connexion
     qui refuserait de s afficher parce qu il n a pas pu lire la couleur d un
     halo serait une panne bien pire que celle qu il evite - et il n y aurait
     plus aucun moyen d entrer. D ou les valeurs de repli. */
  var REPLI = {
    ok: true,
    theme: { bgFrom: '#191238', bgMid: '#2b2262', logoFrom: '#4f46e5', logoTo: '#7c3aed',
      titre: '#f5e6d0', sous: 'rgba(236,229,217,0.92)', sousTexte: T('Panneau d’administration'),
      btnFrom: '#1a1207', btnTo: '#3d2810', btnTexte: '#f5e6d0' },
    marque: { nom: 'SANDRIZA', lettre: 'É', logo: '' },
    prefill: '', souvenir: false, captchaRequis: false, verrouille: false, cle: false
  };

  /* ══ LES INTITULÉS ARRIVENT DE LA COQUILLE, LE POPUP AUSSI ══════════════
     ⚠ SI LA COQUILLE N EN DONNE AUCUN, ON NE DESSINE RIEN. Une barre vide,
     c est une bande sombre de trente pixels qui ne sert à rien et qui mange
     le haut de l écran — pire que pas de barre. Le modèle peut aussi arriver
     en retard (il vient de la page principale) : on redemande une fois à
     deux secondes, et une seule — un sondage permanent pour une barre de
     menus serait hors de proportion.
     ⚠ ET ON N EN FAIT PAS UN PRÉALABLE : la barre se pose quand elle peut,
     l écran de connexion n attend jamais après elle. */
  var BARRE_FAITE = false;
  var BARRE_OUVERT = null;
  function barreMontrer(b){
    if (!b || !P || !P.menuPanneau) return;
    if (BARRE_OUVERT === b) return;
    barreEteindre();
    BARRE_OUVERT = b;
    b.className = 'on';
    /* ⚠ SOUS LE BOUTON, pas sous le pointeur : un panneau qui s ouvre à deux
       pixels près de là où on a cliqué a l air de flotter. */
    var r = b.getBoundingClientRect();
    P.menuPanneau(b.textContent, Math.round(r.left), Math.round(r.bottom));
  }
  function barreEteindre(){
    if (BARRE_OUVERT) { BARRE_OUVERT.className = ''; BARRE_OUVERT = null; }
  }
  /* ⚠ LA COQUILLE APPELLE CECI quand le panneau se referme — après un clic
     dedans, ou parce que la souris est partie. Sans ce retour, l intitulé
     resterait allumé au-dessus d un menu fermé. */
  window.szBarreFermee = function(){ barreEteindre(); };
  /* ⚠ LE FOND PART DU HAUT DU DÉGRADÉ — c est ce qu on recouvre — puis on le
     POUSSE franchement dans son propre sens : une barre doit se détacher du
     panneau, pas s y fondre. Ensuite le texte prend le clair ou le foncé selon
     ce fond-là, et on l amène au seuil par pas de 6 %. Le même calcul que le
     bouton principal, et pour la même raison : on ne CHOISIT pas une couleur en
     espérant qu elle passe, on l amène où elle doit être. */
  function barreTeindre(z){
    var t = (CTX && CTX.theme) ? CTX.theme : {};
    var base = t.bgFrom || '#2a2118';
    var sombre = lumi(base) <= 0.5;
    var fond = melanger(base, sombre ? -0.22 : 0.22);
    var txt = sombre ? '#f3ede3' : '#2a2118';
    var n = 0;
    while (contraste(txt, fond) < 4.6 && n < 24) {
      fond = melanger(fond, sombre ? -0.06 : 0.06);
      n++;
    }
    z.style.setProperty('--cxb-fond', fond);
    z.style.setProperty('--cxb-txt', txt);
    z.style.setProperty('--cxb-surv', sombre ? 'rgba(255,255,255,0.13)'
      : 'rgba(0,0,0,0.10)');
    z.style.setProperty('--cxb-trait', sombre ? 'rgba(255,255,255,0.09)'
      : 'rgba(0,0,0,0.10)');
  }
  /* ══ TIRER LA BARRE DÉPLACE LA FENÊTRE (2026-11-29, sa demande) ═══════════════
     La vue de connexion couvre toute la fenêtre : sans ceci, aucune zone ne la
     déplaçait. Le vide de la barre (pas ses boutons) se tire, comme la barre du
     site ; le double-clic agrandit ou restaure. -webkit-app-region n est pas
     honoré par cette coquille : on passe par le pont (début / bouge / fin). */
  function barreGlisser(z){
    if (!P || !P.fenetreGlisserDebut) return;
    var glisse = false, raf = 0;
    var vide = function(ev){ return !(ev.target && ev.target.closest && ev.target.closest('button,a,input,select')); };
    z.addEventListener('pointerdown', function(ev){
      if (ev.button !== 0 || !vide(ev)) return;
      ev.preventDefault(); glisse = true;
      try { P.fenetreGlisserDebut(); } catch (e) {}
      try { z.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    z.addEventListener('pointermove', function(){
      if (!glisse || raf) return;
      raf = requestAnimationFrame(function(){ raf = 0; if (glisse) { try { P.fenetreGlisserBouge(); } catch (e) {} } });
    });
    var fin = function(ev){
      if (!glisse) return; glisse = false;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      try { P.fenetreGlisserFin(); } catch (e) {}
      try { z.releasePointerCapture(ev.pointerId); } catch (e) {}
    };
    z.addEventListener('pointerup', fin); z.addEventListener('pointercancel', fin);
    z.addEventListener('dblclick', function(ev){ if (vide(ev) && P.fenetreBasculerMax) { try { P.fenetreBasculerMax(); } catch (e) {} } });
  }

  function barrePoser(){
    if (BARRE_FAITE || !P || !P.menuLabels) return;
    P.menuLabels().then(function(noms){
      if (BARRE_FAITE || !noms || !noms.length) return;
      BARRE_FAITE = true;
      var z = document.createElement('div');
      z.className = 'cx-barre';
      z.setAttribute('role', 'menubar');
      barreTeindre(z);
      for (var i = 0; i < noms.length; i++) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = noms[i];
        b.setAttribute('data-i', String(i));
        /* ══ CLIC POUR OUVRIR, SURVOL POUR CHANGER ═══════════════════════
           ⚠⚠ SES MOTS DU 2026-09-11 : << si je glisse la souris sur un autre
           menu, le menu ne se déroule pas >>. C est le comportement que TOUTE
           barre de menus promet, et il manquait parce que la 5.23.0 passait
           par le menu du SYSTÈME — qui prend la souris et ne la rend qu à la
           fermeture.
           ⚠ LE PANNEAU FLOTTANT, LUI, S AFFICHE SANS PRENDRE LE FOYER : le
           survol continue d arriver ici. Il ne reste qu à ne réagir QUE si un
           menu est déjà ouvert — sinon un simple passage de souris au-dessus
           de la barre ferait déplier des menus qu on ne demandait pas.
           ⚠ ET LE BOUTON ALLUMÉ EST L ÉTAT, pas une décoration : c est lui qui
           dit quel menu est ouvert, et << szBarreFermee >> (appelée par la
           coquille) l éteint quand le panneau se referme. */
        b.onclick = function(){ barreMontrer(this); };
        b.onmouseenter = function(){ if (BARRE_OUVERT) barreMontrer(this); };
        z.appendChild(b);
      }
      /* ⚠ SORTIR DE LA BARRE REFERME — mais la coquille attend un court
         instant avant de retirer le panneau (elle sait si la souris est
         passée DEDANS). Sans ce délai de son côté, descendre du bouton vers
         le panneau le ferait disparaître en chemin. */
      z.onmouseleave = function(){
        if (P && P.menuPanneauFermer) P.menuPanneauFermer();
        barreEteindre();
      };
      document.body.appendChild(z);
      document.body.className = (document.body.className + ' cx-abarre').replace(/^ /, '');
      barreGlisser(z);
    }).catch(function(){});
  }

  /* ══ LA LANGUE SE LIT AVANT LE PREMIER DESSIN ═════════════════════
     ⚠ ET SON ÉCHEC NE BLOQUE RIEN : sans réponse on reste en français, et
     l écran s ouvre. Un écran de CONNEXION qui attendrait après un réglage
     d affichage serait un écran qui ne s ouvre pas le jour où ce réglage
     manque : on troquerait un confort contre la porte d entrée.
     ⚠ << charger >> NE FAIT QUE ÇA, et passe la main à << chargerSuite >>. Insérer
     cette attente AU MILIEU de l ancien corps aurait mêlé deux suites de
     promesses, et c est l empilement qui fait qu un jour l une avale
     l erreur de l autre. */
  function charger(){
    var fini = function(){ chargerSuite(); };
    var pl = null;
    try { pl = (P && P.langue) ? P.langue() : null; } catch (e) { pl = null; }
    if (pl && typeof pl.then === 'function') {
      pl.then(function(l){ LANGUE = (l === 'en') ? 'en' : 'fr'; })
        .catch(function(){})
        .then(fini, fini);
    } else { fini(); }
  }

  function chargerSuite(){
    /* ⚠⚠ LA PAGE DECLARE SA LANGUE DES LE PREMIER DESSIN. Le changement de
       langue le faisait deja (basculerLangue), mais pas l OUVERTURE : un poste
       regle en anglais ouvrait donc un ecran anglais annonce << fr >> aux
       lecteurs d ecran, et le restait tant que personne ne cliquait FR/EN.
       ⚠ C est ici et pas dans << charger >>, pour couvrir AUSSI le cas ou le
       reglage ne repond pas — on reste en francais, et on le declare. */
    try { document.documentElement.lang = LANGUE; } catch (e) {}
    appeler('connexion:contexte').then(function(r){
      CTX = (r && r.ok && r.theme && r.marque) ? r : REPLI;
      if (CTX === REPLI) szDire(T('Décor par défaut — la fenêtre principale n’a pas répondu.'), 'att');
      socle();
      /* ⚠ LE DEPART EST HONORE APRES LE SOCLE, PAS AVANT : les assistants ont
         besoin du panneau de marque et de la zone de message deja en place. */
      if (DEPART === 'mfa')            { mfaDemarrer(60); }
      else if (DEPART === 'mfaCle')    { MFA_CLE = true; mfaDemarrer(60); }
      else if (DEPART === 'cle')       { dessiner('cle', 'Bob'); }
      else if (DEPART === 'mfaConfig') { chargerMfaConfig(); }
      else if (DEPART === 'mdp')       { chargerMdp(); }
      else if (DEPART === 'questions') { chargerQuestions(); }
      else if (DEPART === 'oubli')     {
        appeler('connexion:oubli').then(function(x){ dessiner('oubli', x); });
      } else {
        dessiner('login');
        apresLogin();
      }
      /* La banniere se lit tout de suite, puis toutes les vingt secondes :
         assez pour qu une levee se voie dans le temps qu on met a retaper un mot
         de passe, assez lent pour ne peser sur rien. */
      /* ⚠ SIX TENTATIVES ESPACÉES, PAS DEUX. Les intitulés viennent du
         modèle que la PAGE PRINCIPALE envoie à la coquille, et rien ne
         garantit qu il soit arrivé quand cet écran s ouvre — c est tout le
         sujet du défaut #38, << le menu apparaît trois secondes après le
         tableau de bord >>. Mon premier jet réessayait UNE fois à deux
         secondes : un démarrage un peu lent et la barre ne venait jamais,
         sans que rien ne le dise.
         ⚠ ON S ARRÊTE DÈS QU ON A LA RÉPONSE (barrePoser sort sur
         BARRE_FAITE), donc le cas normal ne coûte qu un appel. Et on
         s arrête TOUT COURT au bout de dix secondes : une barre de menus ne
         vaut pas un sondage perpétuel. */
      barrePoser();
      var _bT = [600, 1500, 3000, 6000, 10000];
      for (var _bi = 0; _bi < _bT.length; _bi++) setTimeout(barrePoser, _bT[_bi]);
      maintLire();
      MAINT_T = setInterval(maintLire, 20000);
    });
  }

  window.addEventListener('beforeunload', function(){
    if (MAINT_T) clearInterval(MAINT_T);
    if (MFA_T) clearInterval(MFA_T);
  });

  charger();
})();
</script></body></html>`;
}

module.exports = { pageConnexion };
