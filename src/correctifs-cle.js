'use strict';
/* Les clés PUBLIQUES des correctifs, UNE PAR CANAL (tools/correctif-cle.js). Les privées ne quittent jamais le poste de
   celui qui signe. ⚠ Le canal « production » n'a PAS de clé tant que la bascule n'est pas faite : tout correctif de production
   est alors REFUSÉ — une fuite de la clé d'essai ne peut jamais toucher la vraie caisse. */
module.exports = {
  essai: "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAe/IGHaKBccmVCWuODF6dBZEDMVBYfDh1qSpXn0/cPek=\n-----END PUBLIC KEY-----\n",
  production: "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA26Cpw/L/gbj2RrLXayYARP7rHVb+MDsrmVpSS9L3DLE=\n-----END PUBLIC KEY-----\n",
};
