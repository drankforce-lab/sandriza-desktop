/* COPIÉ TEL QUEL de assets/js/barcode.js par tools/site-local-generer.js — NE PAS MODIFIER À LA MAIN. */
// ============================================================================
//  barcode.js — Générateur de codes-barres Code 128 (SVG vectoriel, autonome)
// ----------------------------------------------------------------------------
//  Aucune dépendance externe (cohérent avec le reste du site, sans CDN).
//  Utilisé pour les étiquettes SKU de variante (ex. ROB-0001-XL-R) : lisibles
//  par tout lecteur code-barres USB courant (qui se comporte comme un clavier).
//
//  API :  Barcode.code128Svg(texte, { height, moduleWidth, quiet, displayValue })
//           → chaîne SVG (rects noirs = barres). viewBox en « modules » + width
//             en % → l'étiquette CSS fixe la largeur physique (ex. 1.8po).
//         Barcode.isEncodable(texte) → true si tous les caractères sont dans
//           la plage Code 128 B (ASCII 32–126 : lettres, chiffres, tiret…).
// ============================================================================
window.Barcode = (() => {
  // Table des motifs Code 128 (indices 0..106). Chaque motif = 6 largeurs de
  // modules alternées barre/espace (commence par une barre), sauf le motif
  // d'arrêt (index 106) qui en a 7 (barre finale). Somme = 11 modules (13 pour
  // l'arrêt). Table standard ISO/IEC 15417.
  const PATTERNS = [
    '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
    '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
    '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
    '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
    '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
    '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
    '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
    '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
    '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
    '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
    '114131','311141','411131','211412','211214','211232','2331112'
  ];
  const START_B = 104; // jeu B : ASCII 32–126 (lettres, chiffres, ponctuation)
  const START_C = 105; // jeu C : DEUX chiffres par symbole
  const CODE_B  = 100; // bascule vers le jeu B
  const CODE_C  =  99; // bascule vers le jeu C
  const STOP    = 106;

  const isEncodable = (text) => {
    const s = String(text == null ? '' : text);
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c < 32 || c > 126) return false;
    }
    return s.length > 0;
  };

  // Longueur de la suite de chiffres qui commence à l'indice i.
  const _digitRun = (s, i) => {
    let n = 0;
    while (i + n < s.length && s[i + n] >= '0' && s[i + n] <= '9') n++;
    return n;
  };

  // Suite des valeurs Code 128 pour un texte, avec BASCULE AUTOMATIQUE vers le
  // JEU C sur les suites de chiffres (somme de contrôle + arrêt inclus).
  //
  // POURQUOI LE JEU C : il encode DEUX chiffres par symbole (11 modules pour
  // deux chiffres au lieu de 22). C'est devenu indispensable quand les numéros
  // de produit sont passés de 4 à 6 chiffres (jusqu'à 999999) : « ROB123456XSROU »
  // coûte 14 symboles en jeu B (209 modules → 1 point par barre sur une étiquette
  // de 2 po, illisible) contre 13 avec le jeu C (198 modules → 2 points, lisible).
  //
  // QUAND BASCULER : chaque bascule coûte un symbole, et il en faut une pour
  // entrer dans C puis une pour en ressortir. En MILIEU de chaîne il faut donc
  // ≥ 6 chiffres pour y gagner (2 bascules contre 3 symboles économisés) ; en FIN
  // de chaîne, 4 suffisent (une seule bascule). Basculer trop tôt RALLONGERAIT le
  // code — c'est pour cette raison qu'une suite de 4 chiffres au milieu (l'ancien
  // format « ROB0001… ») reste volontairement en jeu B.
  const _encodeValues = (text) => {
    const s = String(text);
    const values = [];
    let mode, i = 0;
    const r0 = _digitRun(s, 0);
    // Démarrer en C si la chaîne commence par ≥ 4 chiffres, ou si elle est
    // entièrement numérique et de longueur paire.
    if ((r0 === s.length && r0 >= 2 && r0 % 2 === 0) || r0 >= 4) { mode = 'C'; values.push(START_C); }
    else { mode = 'B'; values.push(START_B); }

    while (i < s.length) {
      if (mode === 'C') {
        const r = _digitRun(s, i);
        const take = r - (r % 2);          // le jeu C va par PAIRES de chiffres
        for (let k = 0; k < take; k += 2) values.push(parseInt(s.substr(i + k, 2), 10));
        i += take;
        // Chiffre isolé restant, ou caractère non numérique : retour au jeu B.
        if (i < s.length) { values.push(CODE_B); mode = 'B'; }
      } else {
        const r = _digitRun(s, i);
        const atEnd = (i + r === s.length);
        if ((atEnd && r >= 4) || r >= 6) { values.push(CODE_C); mode = 'C'; continue; }
        values.push(s.charCodeAt(i) - 32); // ASCII 32 → valeur 0
        i++;
      }
    }
    // Somme de contrôle : départ (poids 1 implicite) + chaque symbole × sa position.
    let checksum = values[0];
    for (let k = 1; k < values.length; k++) checksum += values[k] * k;
    values.push(checksum % 103);
    values.push(STOP);
    return values;
  };

  // Construit le SVG. viewBox en unités « module » (1 module = 1 unité) ; la
  // largeur physique est imposée par le CSS de l'étiquette (width:...po).
  const code128Svg = (text, opts = {}) => {
    const raw = String(text == null ? '' : text).toUpperCase().trim();
    const height       = opts.height       != null ? opts.height       : 60; // hauteur des barres (unités module)
    const quiet        = opts.quiet        != null ? opts.quiet        : 10; // zone de silence (gauche/droite)
    const displayValue = opts.displayValue !== false;                        // texte lisible sous le code
    const fontSize     = opts.fontSize     != null ? opts.fontSize     : 12;
    const textGap      = 4;

    if (!isEncodable(raw)) {
      // Repli lisible : on n'émet pas un faux code-barre potentiellement scannable.
      return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 100 ${height}" preserveAspectRatio="xMidYMid meet"><text x="50" y="${height/2}" text-anchor="middle" dominant-baseline="middle" font-family="monospace" font-size="10" fill="#c00">code invalide</text></svg>`;
    }

    const values = _encodeValues(raw);
    const rects = [];
    let x = quiet;
    for (const v of values) {
      const pattern = PATTERNS[v];
      for (let k = 0; k < pattern.length; k++) {
        const w = parseInt(pattern[k], 10);
        if (k % 2 === 0) { // indices pairs = barres (noir)
          rects.push(`<rect x="${x}" y="0" width="${w}" height="${height}" fill="#000"/>`);
        }
        x += w;
      }
    }
    const totalW = x + quiet;
    const textH  = displayValue ? (fontSize + textGap) : 0;
    const vbH    = height + textH;
    const label  = displayValue
      ? `<text x="${totalW/2}" y="${height + textGap + fontSize*0.8}" text-anchor="middle" font-family="'Courier New',monospace" font-size="${fontSize}" letter-spacing="1" fill="#000">${_esc(raw)}</text>`
      : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 ${totalW} ${vbH}" preserveAspectRatio="none" shape-rendering="crispEdges">${rects.join('')}${label}</svg>`;
  };

  const _esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));

  // ── Modules BRUTS, pour un tracé direct sur canvas ────────────────────────
  // Pourquoi : rasteriser le SVG puis le redimensionner (drawImage) interpole les
  // bords des barres — elles ressortent floues, avec des dégradés de gris. Une
  // imprimante thermique applique ensuite un seuil : les largeurs de barres s'en
  // trouvent faussées et le lecteur échoue. En dessinant les barres nous-mêmes,
  // en pixels ENTIERS, chaque module tombe exactement sur des points d'impression.
  //   → { bars: [{ x, w }] en modules, totalModules, quiet }
  // `x` inclut la zone de silence de gauche ; totalModules la compte des deux
  // côtés (la zone de silence n'est pas décorative : Code 128 exige ≥ 10 modules
  // blancs de chaque côté, sans quoi beaucoup de lecteurs refusent le code).
  const code128Modules = (text, opts = {}) => {
    const raw = String(text == null ? '' : text).toUpperCase().trim();
    if (!isEncodable(raw)) return null;
    const quiet = opts.quiet != null ? opts.quiet : 10;
    const values = _encodeValues(raw);
    const bars = [];
    let x = quiet;
    for (const v of values) {
      const pattern = PATTERNS[v];
      for (let k = 0; k < pattern.length; k++) {
        const w = parseInt(pattern[k], 10);
        if (k % 2 === 0) bars.push({ x, w });   // indices pairs = barres noires
        x += w;
      }
    }
    return { bars, totalModules: x + quiet, quiet, text: raw };
  };

  // ── Charge utile COMPACTE d'un SKU de variante ────────────────────────────
  // POURQUOI : en Code 128, chaque caractère coûte 11 modules. Un SKU complet
  // « ROB-0001-XS-ROU » (15 caractères) exige 220 modules ; sur une étiquette de
  // 2 po à 203 dpi (406 points) il ne reste qu'UN point par module — soit
  // 0,125 mm par barre, sous le seuil de lecture de la plupart des lecteurs, donc
  // un code qui s'imprime joliment mais ne se scanne pas.
  // Les DEUX tirets ne portent aucune information : on ne les encode pas.
  // « ROB0001XSROU » = 12 caractères → 187 modules → 2 points par barre : lisible.
  // Le SKU complet reste imprimé EN CLAIR sous le code (saisie manuelle possible),
  // et la comparaison au scan se fait sur cette même forme compacte (voir
  // Admin._verifApplyScan) — le lecteur peut donc renvoyer l'une ou l'autre forme.
  // BUDGET EXACT (à retenir avant de rallonger un SKU) : il faut ≥ 2 points par
  // module, or une étiquette de 2 po à 203 dpi fait 406 points, et un code de
  // n symboles mesure 11n + 55 modules (départ 11 + contrôle 11 + arrêt 13 +
  // silences 20). Donc 11n + 55 ≤ 203 → **n ≤ 13 symboles**.
  // Avec le jeu C sur le numéro (voir _encodeValues), un SKU « CCCnnnnnn » + taille
  // + couleur coûte 3 + 5 + taille + couleur symboles → il passe tant que
  // **taille + couleur ≤ 5 caractères** (XL+ROU, 36+BLE, XXL+R…), y compris avec un
  // numéro à 6 chiffres. Seul XXL + code couleur de 3 lettres déborde : raccourcir
  // le code couleur (Inventaire → Couleurs) ou élargir l'étiquette à 2,2 po.
  const payload = (text) => {
    const raw = String(text == null ? '' : text).toUpperCase().trim();
    const compact = raw.replace(/[^A-Z0-9]/g, '');
    return compact || raw;   // jamais de charge utile vide
  };

  /* LA CLÉ DE COMPARAISON (2026-10-17, son signalement : « les codes-barres ne sont reconnus nulle part ; le
     scanneur reçoit HAU000002MBR »). La forme compacte, ET les zéros de tête de chaque suite de chiffres
     retirés : les numéros sont passés de 4 à 6 chiffres, et une étiquette « HAU000002 » doit retrouver une
     fiche « HAU-0002 » (et l'inverse). « HAU-000002-M-BR », « hau000002mbr » et « HAU0002MBR » → « HAU2MBR ». */
  const cle = (text) => payload(text).replace(/\d+/g, (d) => String(parseInt(d, 10)));

  // Deux SKU désignent-ils la même variante ? (insensible aux séparateurs, à la casse et aux zéros de tête :
  // le lecteur renvoie la forme compacte, l'écran la forme longue)
  const sameSku = (a, b) => {
    const pa = cle(a), pb = cle(b);
    return !!pa && pa === pb;
  };

  return { code128Svg, isEncodable, code128Modules, payload, sameSku, cle };
})();
