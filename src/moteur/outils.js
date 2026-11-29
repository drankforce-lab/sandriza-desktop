'use strict';
// Petits outils partagés par les domaines du moteur natif (sans dépendance : ils tournent aussi au banc de parité).
const non = (motif, extra) => Object.assign({ ok: false, motif }, extra || {});
module.exports = { non };
