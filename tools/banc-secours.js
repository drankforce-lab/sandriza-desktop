#!/usr/bin/env node
'use strict';
/* Banc du SECOURS (src/secours.js) : de vrais petits serveurs HTTP locaux imitent Render et Cloud Run dans tous leurs
   états — en forme, base débranchée (503 jeton_absent), page d'erreur de l'hébergeur (502 HTML), page « 200 » de
   maintenance, trop lent, éteint — et l'on vérifie le choix fait. Puis les adresses permises, le suiveur (pas de bascule
   sur un hoquet), et les TÉMOINS : une copie faussée du module doit faire échouer le banc.
     node tools/banc-secours.js */
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SRC = path.join(__dirname, '..', 'src', 'secours.js');

function serveur(comportement) {
  return new Promise((ok) => {
    const s = http.createServer((req, res) => {
      let corps = '';
      req.on('data', (c) => { corps += c; });
      req.on('end', () => {
        const rep = (code, texte, type) => { res.writeHead(code, { 'Content-Type': type || 'application/json' }); res.end(texte); };
        if (comportement === 'enforme') {
          let op = ''; try { op = JSON.parse(corps).op; } catch (e) { /* */ }
          if (req.url !== '/turso-proxy.php') return rep(404, '{"error":"introuvable"}');
          return op === 'sonde_secours_op_inexistante' || op ? rep(400, '{"error":"unknown_op"}') : rep(400, '{"error":"bad_request"}');
        }
        if (comportement === 'sansjeton') return rep(503, '{"error":"jeton_absent"}');
        if (comportement === 'html502') return rep(502, '<html>Bad gateway</html>', 'text/html');
        if (comportement === 'maintenance200') return rep(200, '<html>Maintenance</html>', 'text/html');
        if (comportement === 'json200') return rep(200, '{"ok":true}');
        if (comportement === 'autre400') return rep(400, '<html>400 Bad Request (relais)</html>', 'text/html');
        if (comportement === 'lent') return setTimeout(() => rep(400, '{"error":"unknown_op"}'), 1500);
        return rep(500, '{}');
      });
    });
    s.listen(0, '127.0.0.1', () => ok({ base: 'http://127.0.0.1:' + s.address().port + '/', fermer: () => new Promise((f) => s.close(f)) }));
  });
}
const ETEINT = 'http://127.0.0.1:1/';

async function jouer(S) {
  const fautes = [];
  const attendu = (nom, obtenu, voulu) => { const a = JSON.stringify(obtenu), b = JSON.stringify(voulu); if (a !== b) fautes.push(nom + ' : obtenu ' + a + ', attendu ' + b); };
  const srv = {};
  for (const k of ['enforme', 'enforme2', 'sansjeton', 'html502', 'maintenance200', 'json200', 'autre400', 'lent']) srv[k] = await serveur(k.replace(/2$/, ''));
  const ch = (u, o) => fetch(u, o);
  try {
    // Sonde
    for (const [k, etat] of [['enforme', 'vivant'], ['sansjeton', 'mort'], ['html502', 'mort'], ['maintenance200', 'mort'], ['json200', 'mort'], ['autre400', 'mort']]) {
      attendu('sonde ' + k, (await S.sonder(srv[k].base, ch, 800)).etat, etat);
    }
    attendu('sonde lente (délai 800 ms)', await S.sonder(srv.lent.base, ch, 800), { etat: 'mort', raison: 'delai' });
    attendu('sonde éteint', (await S.sonder(ETEINT, ch, 800)).raison, 'reseau');
    attendu('sonde sans adresse', (await S.sonder('', ch, 800)).etat, 'mort');
    attendu('raison 503', (await S.sonder(srv.sansjeton.base, ch, 800)).raison, 'http_503_jeton_absent');
    // Choix
    const c = (p, s) => S.choisir({ principal: p, secours: s, chercher: ch, delaiMs: 800 }).then((r) => r.mode + '@' + (r.base === p ? 'P' : r.base === s ? 'S' : '?'));
    attendu('principal en forme', await c(srv.enforme.base, srv.enforme2.base), 'principal@P');
    attendu('principal sans jeton → secours', await c(srv.sansjeton.base, srv.enforme2.base), 'secours@S');
    attendu('principal 502 → secours', await c(srv.html502.base, srv.enforme2.base), 'secours@S');
    attendu('principal « maintenance 200 » → secours', await c(srv.maintenance200.base, srv.enforme2.base), 'secours@S');
    attendu('principal éteint → secours', await c(ETEINT, srv.enforme2.base), 'secours@S');
    attendu('principal lent → secours', await c(srv.lent.base, srv.enforme2.base), 'secours@S');
    attendu('les deux morts → principal', await c(ETEINT, srv.html502.base), 'principal@P');
    attendu('pas de secours → principal sans sonder', await c(ETEINT, ''), 'principal@P');
    // Adresses
    const A = S.adresse;
    attendu('adresse run.app', A('https://sandriza-secours-abc-nn.a.run.app'), 'https://sandriza-secours-abc-nn.a.run.app/');
    attendu('adresse chemin retiré', A('https://x.a.run.app/foo?b=1'), 'https://x.a.run.app/');
    attendu('adresse sous-domaine sandriza', A('https://secours.sandriza.com/'), 'https://secours.sandriza.com/');
    for (const mauvaise of ['http://x.a.run.app/', 'https://evil.com/', 'https://run.app.evil.com/', 'https://adm.sandriza.com/', 'https://www.sandriza.com/',
      'https://x.a.run.app:8443/', 'https://u:p@x.a.run.app/', 'pas une adresse', '', null, 'https://sandriza.com.evil.run.app.io/']) {
      attendu('adresse refusée ' + mauvaise, A(mauvaise), '');
    }
    attendu('configurée : variable avant réglage', S.configuree({ ELG_SECOURS_URL: 'https://a.run.app' }, 'https://b.run.app'), 'https://a.run.app/');
    attendu('configurée : réglage', S.configuree({}, 'https://b.run.app'), 'https://b.run.app/');
    // Suiveur
    const f = S.suiveur();
    attendu('un hoquet ne fait pas partir', f.noter('principal', 'mort', true), null);
    attendu('deux morts d’affilée → partir', f.noter('principal', 'mort', true), 'partir');
    const g = S.suiveur();
    g.noter('principal', 'mort', true);
    attendu('vivant entre deux → remis à zéro', g.noter('principal', 'vivant', true), null);
    attendu('… donc un seul mort ne suffit pas', g.noter('principal', 'mort', true), null);
    const h = S.suiveur();
    h.noter('principal', 'mort', false);
    attendu('secours mort → on reste', h.noter('principal', 'mort', false), null);
    const r = S.suiveur();
    attendu('en secours, un vivant ne suffit pas', r.noter('secours', 'vivant', true), null);
    attendu('en secours, deux vivants → revenir', r.noter('secours', 'vivant', true), 'revenir');
  } finally {
    for (const k of Object.keys(srv)) await srv[k].fermer();
  }
  return fautes;
}

const TEMOINS = [
  ['un 200 passe pour vivant', "if (r.status === 400 && j && j.error === 'unknown_op')", "if (r.status === 200 || (r.status === 400 && j && j.error === 'unknown_op'))"],
  ['tout 400 passe pour vivant', "if (r.status === 400 && j && j.error === 'unknown_op')", 'if (r.status === 400)'],
  ['http accepté', "if (u.protocol !== 'https:' ||", "if (u.protocol === 'ftp:' ||"],
  ['hôte non borné', 'const permis = /^[a-z0-9-]+(\\.[a-z0-9-]+)*\\.run\\.app$/.test(h)', 'const permis = /run\\.app/.test(h)'],
  ['adm accepté comme secours', "['www.sandriza.com', 'adm.sandriza.com',", "['www.sandriza.com',"],
  ['bascule au premier hoquet', 'mortsDeSuite >= 2 && secoursVivant', 'mortsDeSuite >= 1 && secoursVivant'],
  ['bascule vers un secours mort', 'mortsDeSuite >= 2 && secoursVivant', 'mortsDeSuite >= 2'],
  ['sans délai', 'const minuteur = setTimeout(() => ctl.abort(), delaiMs);', 'const minuteur = 0;'],
  ['les deux morts → secours', "return { base: principal, mode: 'principal', raison: 'tous_morts:'", "return { base: secours, mode: 'secours', raison: 'tous_morts:'"],
];

(async () => {
  const fautes = await jouer(require(SRC));
  if (fautes.length) { console.log('✗ banc-secours : ' + fautes.length + ' faute(s)\n  ' + fautes.join('\n  ')); process.exit(1); }
  console.log('✓ banc-secours : sonde, choix, adresses et suiveur justes');
  const texte = fs.readFileSync(SRC, 'utf8');
  let muets = 0;
  for (const [nom, de, a] of TEMOINS) {
    if (!texte.includes(de)) { console.log('  ✗ témoin « ' + nom + ' » : texte introuvable'); muets++; continue; }
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'secours-')), 'secours.js');
    fs.writeFileSync(f, texte.replace(de, a));
    const ec = await jouer(require(f));
    fs.rmSync(path.dirname(f), { recursive: true, force: true });
    if (ec.length) console.log('  ✓ témoin « ' + nom + ' » attrapé');
    else { console.log('  ✗ témoin « ' + nom + ' » RESTÉ VERT'); muets++; }
  }
  if (muets) { console.log('✗ ' + muets + ' témoin(s) muet(s)'); process.exit(1); }
  console.log('✓ ' + TEMOINS.length + ' témoins attrapés');
})().catch((e) => { console.error(e); process.exit(2); });
