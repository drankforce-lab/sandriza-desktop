/* COPIÉ TEL QUEL de assets/js/qr.js par tools/vente-generer.js — NE PAS MODIFIER À LA MAIN. */
/* ============================================================================
   qr.js — UN CODE QR DESSINÉ ICI, ET JAMAIS ENVOYÉ AILLEURS
   ----------------------------------------------------------------------------
   ⚠⚠ POURQUOI CE FICHIER EXISTE. Le code QR de l'authentification à deux
   facteurs était fabriqué par un service TIERS : on construisait l'adresse
   `https://api.qrserver.com/v1/create-qr-code/?data=<URI otpauth>`, et cette
   URI CONTIENT LE SECRET TOTP EN CLAIR. Autrement dit, à chaque configuration
   d'un second facteur, la clé partait telle quelle chez un inconnu — dans son
   journal d'accès, dans ses sauvegardes, et dans tout ce qui se trouve entre
   les deux.

   ⚠ LE SECOND FACTEUR EST CENSÉ PROTÉGER LE COMPTE QUAND LE MOT DE PASSE A
   FUITÉ. Un second facteur dont la clé est communiquée à un tiers ne protège
   plus de grand-chose : il déplace la confiance au lieu de l'ajouter. Le repli
   allait d'ailleurs chercher un SECOND service (quickchart.io) — deux tiers
   pour une même clé.

   ⚠ ET ÇA NE MARCHE PAS HORS LIGNE. L'application est utilisée sur des postes
   de boutique ; configurer son second facteur dépendait d'un service extérieur
   joignable à cet instant précis. Une image manquante sur cet écran-là, c'est
   quelqu'un qui ne peut pas se doter d'un second facteur.

   ➡ ON ENCODE DONC SUR PLACE. Aucune bibliothèque : celles qui existent
   arrivent par un service de distribution, ce qui rendrait à l'extérieur ce
   qu'on vient de lui retirer.

   CE QUI EST COUVERT, ET CE QUI NE L'EST PAS
   ----------------------------------------------------------------------------
   · Mode OCTET uniquement, correction d'erreurs M (15 %), versions 1 à 10.
     Une URI `otpauth://` fait 80 à 160 caractères : la version 6 ou 7 suffit,
     et la 10 laisse une marge confortable. Au-delà, on REFUSE plutôt que de
     rendre une image fausse — voir `qrMatrice`.
   · Les quatre masques de données ne sont pas tous essayés : on les essaie
     TOUS LES HUIT et on garde le moins pénalisé, comme la norme le demande.
     C'est ce qui fait qu'un téléphone lit le code du premier coup.
   ⚠ AUCUN MODE NUMÉRIQUE NI ALPHANUMÉRIQUE : ils compressent mieux, et ils ne
   servent à rien ici. Les écrire aurait ajouté du code que rien n'éprouve.

   Éprouvé par `tools/check/banc-qr.js` : la matrice est décodée à l'envers
   (motifs de repère, information de format, longueur, octets) et comparée au
   texte d'origine. Un encodeur qui rend une image plausible mais fausse est
   exactement le genre de défaut qu'on ne voit qu'avec un téléphone à la main.
   ========================================================================= */
(function () {
  'use strict';

  /* ── Le corps de Galois GF(256), pour la correction d'erreurs ───────────── */
  const EXP = new Array(512);
  const LOG = new Array(256);
  (function () {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x; LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;           // polynôme générateur de la norme
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  }());
  const mul = (a, b) => (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]];

  /** Polynôme générateur de degré `n`. */
  const generateur = (n) => {
    let p = [1];
    for (let i = 0; i < n; i++) {
      const q = [1, EXP[i]];
      const r = new Array(p.length + 1).fill(0);
      for (let j = 0; j < p.length; j++) {
        r[j] ^= mul(p[j], q[0]);
        r[j + 1] ^= mul(p[j], q[1]);
      }
      p = r;
    }
    return p;
  };

  /** Les `n` octets de correction d'un bloc de données. */
  const correction = (donnees, n) => {
    const gen = generateur(n);
    const res = donnees.concat(new Array(n).fill(0));
    for (let i = 0; i < donnees.length; i++) {
      const c = res[i];
      if (c === 0) continue;
      for (let j = 0; j < gen.length; j++) res[i + j] ^= mul(gen[j], c);
    }
    return res.slice(donnees.length);
  };

  /* ── Les tables de la norme, pour la correction M et les versions 1 à 10 ──
     Pour chaque version : [octets de données au total, octets de correction par
     bloc, nombre de blocs du groupe 1, nombre de blocs du groupe 2].
     ⚠ CES CHIFFRES NE SE DEVINENT PAS : ils viennent de la norme ISO/IEC 18004.
     Le banc les vérifie indirectement — un chiffre faux rend un code illisible,
     et le décodage de contrôle échoue. */
  const VERSIONS = {
    1:  { total: 16,  ec: 10, g1: 1, g2: 0 },
    2:  { total: 28,  ec: 16, g1: 1, g2: 0 },
    3:  { total: 44,  ec: 26, g1: 1, g2: 0 },
    4:  { total: 64,  ec: 18, g1: 2, g2: 0 },
    5:  { total: 86,  ec: 24, g1: 2, g2: 0 },
    6:  { total: 108, ec: 16, g1: 4, g2: 0 },
    7:  { total: 124, ec: 18, g1: 4, g2: 0 },
    8:  { total: 154, ec: 22, g1: 2, g2: 2 },
    9:  { total: 182, ec: 22, g1: 3, g2: 2 },
    10: { total: 216, ec: 26, g1: 4, g2: 1 },
  };
  /* Centres des motifs d'alignement, par version (vide pour la version 1). */
  const ALIGN = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
    6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
  };

  const taille = (v) => 17 + 4 * v;

  /* ── Le texte, en octets UTF-8 ───────────────────────────────────────────
     ⚠ `encodeURIComponent` PLUTÔT QU'UNE BOUCLE MAISON : l'URI otpauth peut
     contenir le nom de l'entreprise, donc des accents. Une conversion écrite à
     la main se trompe sur le premier caractère non latin, et le code devient
     illisible pour une raison qu'on ne soupçonne pas. */
  const octets = (txt) => {
    const out = [];
    const s = encodeURIComponent(String(txt));
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '%') { out.push(parseInt(s.substr(i + 1, 2), 16)); i += 2; }
      else out.push(s.charCodeAt(i));
    }
    return out;
  };

  /** La version la plus petite qui contient `n` octets de données. */
  const versionPour = (n) => {
    for (let v = 1; v <= 10; v++) {
      /* ⚠ `total` EST DÉJÀ LE NOMBRE D'OCTETS DE DONNÉES, correction exclue. Mon
         premier jet lui retranchait encore la correction : la capacité tombait à
         six octets pour la version 1, et tout ce qui dépassait « HELLO » était
         refusé. Le banc l'a dit en une ligne — « aucune matrice rendue ». */
      const cap = VERSIONS[v].total;
      /* 4 bits de mode + 8 ou 16 bits de longueur, arrondi à l'octet supérieur. */
      const entete = (v >= 10) ? 3 : 2;
      if (n + entete <= cap) return v;
    }
    return 0;
  };

  /* ── L'assemblage des bits ───────────────────────────────────────────────── */
  const Bits = function () { this.b = []; };
  Bits.prototype.pousser = function (val, n) {
    for (let i = n - 1; i >= 0; i--) this.b.push((val >> i) & 1);
  };

  /* ── La matrice ──────────────────────────────────────────────────────────── */
  const poserRepere = (m, r, c) => {
    for (let i = -1; i <= 7; i++) {
      for (let j = -1; j <= 7; j++) {
        const y = r + i, x = c + j;
        if (y < 0 || x < 0 || y >= m.length || x >= m.length) continue;
        const dedans = (i >= 0 && i <= 6 && (j === 0 || j === 6))
          || (j >= 0 && j <= 6 && (i === 0 || i === 6))
          || (i >= 2 && i <= 4 && j >= 2 && j <= 4);
        m[y][x] = dedans ? 1 : 0;
      }
    }
  };

  const PENALITE = (m) => {
    const n = m.length;
    let p = 0;
    /* Règle 1 : cinq modules de même couleur à la suite, puis un par module. */
    for (let i = 0; i < n; i++) {
      for (const sens of [0, 1]) {
        let suite = 1;
        for (let j = 1; j < n; j++) {
          const a = sens ? m[j - 1][i] : m[i][j - 1];
          const b = sens ? m[j][i] : m[i][j];
          if (a === b) { suite++; } else { if (suite >= 5) p += suite - 2; suite = 1; }
        }
        if (suite >= 5) p += suite - 2;
      }
    }
    /* Règle 2 : chaque carré 2×2 uniforme. */
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < n - 1; j++) {
        const v = m[i][j];
        if (v === m[i][j + 1] && v === m[i + 1][j] && v === m[i + 1][j + 1]) p += 3;
      }
    }
    /* Règle 3 : le motif 1:1:3:1:1 qui imite un repère. */
    const MOT = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const MOT2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j <= n - 11; j++) {
        let ok1 = true, ok2 = true, ok3 = true, ok4 = true;
        for (let k = 0; k < 11; k++) {
          if (m[i][j + k] !== MOT[k]) ok1 = false;
          if (m[i][j + k] !== MOT2[k]) ok2 = false;
          if (m[j + k][i] !== MOT[k]) ok3 = false;
          if (m[j + k][i] !== MOT2[k]) ok4 = false;
        }
        if (ok1) p += 40; if (ok2) p += 40; if (ok3) p += 40; if (ok4) p += 40;
      }
    }
    /* Règle 4 : l'écart à 50 % de modules noirs. */
    let noirs = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (m[i][j]) noirs++;
    p += Math.floor(Math.abs(noirs * 100 / (n * n) - 50) / 5) * 10;
    return p;
  };

  const MASQUE = [
    (i, j) => (i + j) % 2 === 0,
    (i) => i % 2 === 0,
    (i, j) => j % 3 === 0,
    (i, j) => (i + j) % 3 === 0,
    (i, j) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0,
    (i, j) => ((i * j) % 2) + ((i * j) % 3) === 0,
    (i, j) => (((i * j) % 2) + ((i * j) % 3)) % 2 === 0,
    (i, j) => (((i + j) % 2) + ((i * j) % 3)) % 2 === 0,
  ];

  /* L'information de format : 5 bits (niveau + masque) + 10 bits de BCH. */
  const formatBits = (masque) => {
    const donnees = (0 << 3) | masque;           // 0b00 = niveau M
    let v = donnees << 10;
    for (let i = 4; i >= 0; i--) {
      if ((v >> (i + 10)) & 1) v ^= 0x537 << i;
    }
    return ((donnees << 10) | v) ^ 0x5412;
  };

  /**
   * La matrice d'un texte : un tableau de lignes de 0/1, ou `null` si le texte
   * est trop long pour la version 10.
   * ⚠ ON REND `null` PLUTÔT QU'UNE IMAGE APPROXIMATIVE : un code QR faux se
   * photographie sans erreur et ne donne rien, ce qui envoie chercher la panne
   * partout sauf ici.
   */
  const qrMatrice = (texte) => {
    const oct = octets(texte);
    const v = versionPour(oct.length);
    if (!v) return null;

    const V = VERSIONS[v];
    const blocs = V.g1 + V.g2;
    const dataTotal = V.total;   // la table donne deja les octets de DONNEES
    const parBloc1 = Math.floor(dataTotal / blocs);
    const parBloc2 = parBloc1 + 1;
    const n2 = dataTotal - parBloc1 * blocs;     // blocs qui ont un octet de plus
    const n1 = blocs - n2;

    /* Les bits : mode 0100 (octet), longueur, données, terminaison. */
    const bits = new Bits();
    bits.pousser(4, 4);
    bits.pousser(oct.length, v >= 10 ? 16 : 8);
    oct.forEach((o) => bits.pousser(o, 8));
    const capBits = dataTotal * 8;
    for (let i = 0; i < 4 && bits.b.length < capBits; i++) bits.b.push(0);
    while (bits.b.length % 8) bits.b.push(0);
    /* Remplissage : les deux octets que la norme impose, en alternance. */
    const REMP = [0xec, 0x11];
    let k = 0;
    while (bits.b.length < capBits) { bits.pousser(REMP[k++ % 2], 8); }

    const donnees = [];
    for (let i = 0; i < bits.b.length; i += 8) {
      let o = 0;
      for (let j = 0; j < 8; j++) o = (o << 1) | bits.b[i + j];
      donnees.push(o);
    }

    /* Découpe en blocs, correction par bloc, puis ENTRELACEMENT. */
    const dBlocs = [];
    const eBlocs = [];
    let pos = 0;
    for (let i = 0; i < blocs; i++) {
      const len = (i < n1) ? parBloc1 : parBloc2;
      const d = donnees.slice(pos, pos + len);
      pos += len;
      dBlocs.push(d);
      eBlocs.push(correction(d, V.ec));
    }
    const flux = [];
    for (let i = 0; i < parBloc2; i++) {
      for (let b = 0; b < blocs; b++) if (i < dBlocs[b].length) flux.push(dBlocs[b][i]);
    }
    for (let i = 0; i < V.ec; i++) {
      for (let b = 0; b < blocs; b++) flux.push(eBlocs[b][i]);
    }

    /* La trame : repères, séparateurs, alignements, horloges. */
    const n = taille(v);
    const m = []; const reserve = [];
    for (let i = 0; i < n; i++) {
      m.push(new Array(n).fill(0));
      reserve.push(new Array(n).fill(0));
    }
    const marquer = (r, c, h, w) => {
      for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) {
        if (r + i >= 0 && c + j >= 0 && r + i < n && c + j < n) reserve[r + i][c + j] = 1;
      }
    };
    poserRepere(m, 0, 0); marquer(-1, -1, 9, 9);
    poserRepere(m, 0, n - 7); marquer(-1, n - 8, 9, 9);
    poserRepere(m, n - 7, 0); marquer(n - 8, -1, 9, 9);
    for (let i = 8; i < n - 8; i++) {
      m[6][i] = (i % 2 === 0) ? 1 : 0; reserve[6][i] = 1;
      m[i][6] = (i % 2 === 0) ? 1 : 0; reserve[i][6] = 1;
    }
    const centres = ALIGN[v];
    for (const r of centres) for (const c of centres) {
      if ((r <= 8 && c <= 8) || (r <= 8 && c >= n - 9) || (r >= n - 9 && c <= 8)) continue;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        m[r + i][c + j] = (Math.max(Math.abs(i), Math.abs(j)) !== 1) ? 1 : 0;
        reserve[r + i][c + j] = 1;
      }
    }
    /* Le module toujours noir, et les deux bandes de format. */
    m[n - 8][8] = 1; reserve[n - 8][8] = 1;
    for (let i = 0; i < 9; i++) { reserve[8][i] = 1; reserve[i][8] = 1; }
    for (let i = 0; i < 8; i++) { reserve[8][n - 1 - i] = 1; reserve[n - 1 - i][8] = 1; }
    /* 🔴 (2026-10-25, audit — BLOQUANT) L'INFORMATION DE VERSION, OBLIGATOIRE DÈS LA VERSION 7. Elle manquait : les
       adresses du second facteur (108 à 138 caractères) tombent en version 7 ou 8, et sans ces deux blocs de 6 × 3
       la plupart des applications d'authentification ne lisent pas le code. 6 bits de version + 12 bits de BCH
       (générateur 0x1F25), posés en haut à droite ET en bas à gauche (ISO/CEI 18004, 7.10). Jamais masqués. */
    if (v >= 7) {
      let rv = v;
      for (let i = 0; i < 12; i++) rv = (rv << 1) ^ ((rv >> 11) * 0x1F25);
      const vb = (v << 12) | rv;
      for (let i = 0; i < 18; i++) {
        const b = (vb >> i) & 1;
        const a = n - 11 + (i % 3), c2 = Math.floor(i / 3);
        m[c2][a] = b; reserve[c2][a] = 1;
        m[a][c2] = b; reserve[a][c2] = 1;
      }
    }

    /* Le remplissage en zigzag, de droite à gauche, deux colonnes à la fois. */
    let bit = 0; let montant = true;
    const tousBits = [];
    flux.forEach((o) => { for (let i = 7; i >= 0; i--) tousBits.push((o >> i) & 1); });
    for (let col = n - 1; col > 0; col -= 2) {
      if (col === 6) col--;                       // la colonne d'horloge se saute
      for (let t = 0; t < n; t++) {
        const r = montant ? (n - 1 - t) : t;
        for (let s = 0; s < 2; s++) {
          const c = col - s;
          if (reserve[r][c]) continue;
          m[r][c] = (bit < tousBits.length) ? tousBits[bit] : 0;
          bit++;
        }
      }
      montant = !montant;
    }

    /* Les huit masques, et on garde le moins pénalisé — c'est la norme, et
       c'est ce qui fait qu'un téléphone lit du premier coup. */
    let best = null; let bestP = Infinity;
    for (let k2 = 0; k2 < 8; k2++) {
      const c = m.map((l) => l.slice());
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        if (!reserve[i][j] && MASQUE[k2](i, j)) c[i][j] ^= 1;
      }
      /* 🔴 (2026-10-25, audit) LES 15 BITS DE FORMAT À LEUR PLACE (ISO/CEI 18004, 7.9.1). Ils étaient TRANSPOSÉS
         (ligne 8 au lieu de colonne 8, et l'inverse) : seul un lecteur qui retente en miroir s'en sortait. Le banc ne
         le voyait pas — il relisait avec la même erreur. Copie 1 autour du repère du haut à gauche, copie 2 répartie
         sous le repère du haut à droite et à droite de celui du bas à gauche. c[ligne][colonne]. */
      const f = formatBits(k2);
      for (let i = 0; i < 15; i++) {
        const b = (f >> i) & 1;
        if (i < 6) c[i][8] = b;
        else if (i === 6) c[7][8] = b;
        else if (i === 7) c[8][8] = b;
        else if (i === 8) c[8][7] = b;
        else c[8][14 - i] = b;
        if (i < 8) c[8][n - 1 - i] = b; else c[n - 15 + i][8] = b;
      }
      c[n - 8][8] = 1;
      const p = PENALITE(c);
      if (p < bestP) { bestP = p; best = c; }
    }
    return best;
  };

  /**
   * La matrice, en SVG.
   * ⚠ SVG ET NON CANVAS : une chaîne peut voyager par le pont jusqu'à une
   * fenêtre native, elle se met à l'échelle sans flou, et elle ne demande ni
   * contexte de dessin ni image à charger. Un code QR est fait de carrés : le
   * dessiner en carrés est la forme la plus simple qui reste exacte.
   */
  const qrSvg = (texte, opts) => {
    const m = qrMatrice(texte);
    if (!m) return '';
    const o = opts || {};
    const marge = (o.marge === undefined) ? 4 : o.marge;   // la « zone calme »
    const n = m.length;
    const tot = n + marge * 2;
    const fond = o.fond || '#ffffff';
    const encre = o.encre || '#000000';
    let d = '';
    for (let i = 0; i < n; i++) {
      let j = 0;
      while (j < n) {
        if (!m[i][j]) { j++; continue; }
        let l = 1;
        while (j + l < n && m[i][j + l]) l++;   // les carrés voisins font un rectangle
        d += 'M' + (j + marge) + ' ' + (i + marge) + 'h' + l + 'v1h-' + l + 'z';
        j += l;
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + tot + ' ' + tot + '"'
      + ' shape-rendering="crispEdges" role="img" aria-label="Code QR">'
      + '<rect width="' + tot + '" height="' + tot + '" fill="' + fond + '"/>'
      + '<path d="' + d + '" fill="' + encre + '"/></svg>';
  };

  const API = { qrMatrice, qrSvg };
  if (typeof window !== 'undefined') window.QR = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
}());
