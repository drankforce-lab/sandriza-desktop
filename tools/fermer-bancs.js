'use strict';
/* ══ FERMER TOUS LES BANCS (2026-11-30, sa demande — des Chrome de banc restés ouverts, 7 fois) ══
     node tools/fermer-bancs.js
   Ferme, ARBRE ENTIER : les bancs de parité, les files de témoins, leurs gardes, les `timeout` qui les enveloppent, et
   tout Chrome de banc (profils « sz-parite- » et « sz-ab- », ce dernier ajouté le 2026-12-22 : banc-champs coupé par un délai). À lancer APRÈS CHAQUE ARRÊT d'une tâche de banc : sous Git Bash, arrêter
   la tâche tue un `bash` qui n'est déjà plus relié au banc (émulation d'exec) — `timeout`, le banc et son Chrome
   continuaient en orphelins, et une file de témoins orpheline relançait des Chrome pendant des heures.
   Rend le compte de ce qui reste (0 attendu). */
const { execFileSync } = require('child_process');
if (process.platform !== 'win32') { console.log('rien à faire hors Windows'); process.exit(0); }
const ps = (cmd) => execFileSync('powershell', ['-NoProfile', '-Command', cmd], { encoding: 'utf8', windowsHide: true, timeout: 60000 });
const BANC = "banc-parite-moteur|temoins-moteur|garde-chrome|banc-champs|audit-boutons|banc-clic-droit";
const sortie = ps(
  "$moi = " + process.pid + "; "
  + "$n = @(Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | ? { $_.ProcessId -ne $moi -and $_.CommandLine -match '" + BANC + "' }); "
  + "$t = @(Get-CimInstance Win32_Process -Filter \"Name='timeout.exe'\" | ? { $_.CommandLine -match 'node' }); "
  + "foreach ($x in $n + $t) { & taskkill /PID $x.ProcessId /T /F 2>$null | Out-Null }; "
  + "$c = @(Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | ? { $_.CommandLine -match 'sz-(parite|ab)-' }); "
  + "foreach ($x in $c) { Stop-Process -Id $x.ProcessId -Force -EA SilentlyContinue }; Start-Sleep -Milliseconds 800; "
  + "$rc = @(Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | ? { $_.CommandLine -match 'sz-(parite|ab)-' }).Count; "
  + "$rn = @(Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | ? { $_.ProcessId -ne $moi -and $_.CommandLine -match '" + BANC + "' }).Count; "
  + "'fermés : ' + $n.Count + ' node, ' + $t.Count + ' timeout, ' + $c.Count + ' chrome — restants : ' + $rn + ' node, ' + $rc + ' chrome'");
console.log(String(sortie).trim());
