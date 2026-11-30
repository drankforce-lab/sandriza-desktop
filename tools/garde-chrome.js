'use strict';
/* ══ LE CHIEN DE GARDE DES BANCS (2026-11-30, sa demande — la 7ᵉ fois qu'il trouvait des Chrome de banc restés ouverts) ══
   Lancé DÉTACHÉ par un banc : node tools/garde-chrome.js <profil> <pid du banc>
   Il relève lui-même la chaîne des ancêtres du banc (timeout, bash… jusqu'à l'hôte qui les a lancés, exclu) et attend.
   Dès que le banc OU l'un de ces ancêtres disparaît (tâche arrêtée, coupure faute de mémoire, Ctrl+C, file des témoins
   tuée), il ferme le Chrome de CE profil et le banc lui-même.
   Pourquoi la chaîne : arrêter une tâche tue le shell, pas `timeout` ni le banc en dessous — le banc survivait en orphelin
   avec son Chrome. Un processus tué n'exécute aucun gestionnaire de sortie : la garde est à part, détachée. */
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const [profil, banc] = process.argv.slice(2);
const pidBanc = Number(banc);
if (!profil || !(pidBanc > 0)) process.exit(0);
const journal = path.join(os.tmpdir(), 'sz-garde-' + profil + '.log');
const noter = (t) => { try { fs.appendFileSync(journal, new Date().toISOString() + ' ' + t + '\n'); } catch (e) {} };
const ps = (cmd) => execFileSync('powershell', ['-NoProfile', '-Command', cmd], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
// La chaîne : du banc vers le haut, en s'arrêtant à l'hôte (claude, Code, explorer, services…) qui, lui, vit longtemps.
let chaine = [pidBanc];
if (process.platform === 'win32') {
  try {
    const sortie = ps("$id=" + pidBanc + "; $l=@(); for ($i=0; $i -lt 10 -and $id; $i++) { $q = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $id); if (-not $q) { break }; "
      + "if ($q.Name -match '^(claude|Code|explorer|services|wininit|svchost|WindowsTerminal|conhost|cmd)') { break }; $l += ($q.ProcessId.ToString() + ':' + $q.Name); $id = $q.ParentProcessId }; $l -join ' '");
    const vus = String(sortie || '').trim().split(/\s+/).filter(Boolean);
    chaine = vus.map((x) => Number(x.split(':')[0])).filter((n) => n > 0);
    noter('chaîne surveillée : ' + vus.join(' '));
  } catch (e) { noter('chaîne illisible : ' + e.message); }
}
if (!chaine.includes(pidBanc)) chaine.unshift(pidBanc);
const vivant = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
function nettoyer(mort) {
  noter('disparu : ' + mort + ' — fermeture du Chrome ' + profil + ' et du banc ' + pidBanc);
  try {
    if (process.platform === 'win32') ps("Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | ? { $_.CommandLine -like '*" + profil + "*' } | % { Stop-Process -Id $_.ProcessId -Force -EA SilentlyContinue }");
  } catch (e) {}
  try { process.kill(pidBanc, 'SIGKILL'); } catch (e) {}
  process.exit(0);
}
setInterval(() => { const m = chaine.find((p) => !vivant(p)); if (m) nettoyer(m); }, 2000);
