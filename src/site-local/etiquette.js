/* COPIÉ TEL QUEL de assets/js/etiquette.js par tools/site-local-generer.js — NE PAS MODIFIER À LA MAIN. */
/* ==========================================================================
   etiquette.js — LE VISUEL de l'étiquette de code-barres : une étiquette
   2 po × 1 po (nom, variante, code-barres Code128, SKU) dessinée sur un canvas
   monochrome. UNE SEULE définition, pour que ce qui sort de l'imprimante soit
   ce qu'on a jugé lisible ici même.

   ⚠ CE FICHIER S'APPELAIT `btprint.js` ET EXPOSAIT `window.BtLabelPrint`
   JUSQU'AU 2026-08-21 : il portait AUSSI un transport Web Bluetooth vers les
   thermiques Phomemo (D245BT), demandé le 2026-07-24 pour la tablette Android.
   Ce transport est PARTI, sur décision, pour deux raisons :
     • son seul bouton vivait dans l'écran WEB des codes-barres, retiré au lot 4a
       — la fonction n'avait plus d'appelant, et Web Bluetooth ne peut PAS être
       rappelé d'une fenêtre native (il exige un geste dans la page qui
       l'appelle, ce qui ne traverse pas le pont) ;
     • l'APPAREIL a changé le 2026-07-27 : l'administration se fait depuis une
       Surface Windows, où le Phomemo s'appaire comme imprimante du poste et
       rentre par `stock:etiquettes` / l'agent d'impression. Web Bluetooth
       n'existait que parce qu'Android/Chrome ne voyait pas la thermique comme
       une imprimante.

   ⚠⚠ ET VOICI POURQUOI LE FICHIER EST TOUJOURS LÀ, RENOMMÉ PLUTÔT QUE SUPPRIMÉ.
   La rasterisation ci-dessous n'a JAMAIS été du code Bluetooth : `printagent.js`
   l'appelle (`Etiquette.labelCanvas`) pour l'impression par l'agent du poste —
   la voie VIVANTE, celle qui imprime aujourd'hui. Effacer le fichier avec son
   transport aurait cassé l'impression d'étiquettes en entier ; `printLabels`
   lève d'ailleurs explicitement quand ce module manque. Le nom `btprint` mentait
   donc dans les deux sens : il annonçait du Bluetooth qui n'a plus lieu, et il
   cachait le visuel qui, lui, sert tous les jours.

   ⚠ CE QUI RESTE AILLEURS, ET CE N'EST PAS UN OUBLI : le canal `via:'bluetooth'`
   du journal d'impression (filtre de `staff.js`, documenté dans `printagent.js`).
   PLUS RIEN NE L'ÉCRIT — mais des impressions vivent encore dans la rétention de
   30 jours, et retirer le filtre les rendrait illisibles. C'est un lecteur
   d'archives, pas une voie vivante.

   Retour arrière : mémoire projet « reference_btprint_rollback ».
   ========================================================================== */
window.Etiquette = (() => {
  // Rasterise une étiquette (nom, variante, code-barres Code128, SKU) sur un
  // canvas monochrome w×h.
  //
  // QUALITÉ DU CODE-BARRES — pourquoi les barres sont tracées ICI, une par une :
  // l'ancienne version rasterisait le SVG puis le redimensionnait via drawImage.
  // Le navigateur INTERPOLE alors les bords (dégradés de gris), l'imprimante
  // thermique applique un seuil, et les largeurs de barres ressortent faussées →
  // des étiquettes que le lecteur refuse (constaté en production). On dessine donc
  // les barres en PIXELS ENTIERS : chaque module tombe exactement sur des points
  // d'impression, les bords restent francs.
  // Le résultat est exposé via `lastBarcodeInfo` pour que l'appelant puisse
  // AVERTIR quand un module descend sous 2 points (code alors illisible).
  let _lastBarcodeInfo = null;

  const _labelCanvas = async (it, w, h) => {
    w = Math.round(w); h = Math.round(h);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#000'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    /* (2026-10-25) LA VARIANTE « NUMÉRO SEUL » — l'étiquette TEMPORAIRE d'une analyse de fibres (sa demande : « pas
       besoin de code-barres, juste le numéro de l'analyse »). Même format et même imprimante que les étiquettes de
       produits ; en haut le titre, dessous le numéro EN GROS. Ni code-barres ni nom de produit (sa décision). */
    if (it && it.numeroSeul) {
      _lastBarcodeInfo = null;
      // `size` porte ici la PRESSE (« PRESSE 150 °C / 302 °F · 15 s ») et `compo` la composition : une ligne
      // chacune sous le numéro. Une ligne trop longue RAPETISSE (jamais tassée) pour tenir dans la largeur.
      const pr = String(it.size || ''), cp = String(it.compo || '');
      const ligne = (t, poids, taille, y) => {
        let px = Math.round(h * taille);
        ctx.font = poids + ' ' + px + 'px Arial';
        while (px > 8 && ctx.measureText(t).width > w * 0.94) { px -= 1; ctx.font = poids + ' ' + px + 'px Arial'; }
        ctx.fillText(t, w / 2, h * y);
      };
      if (pr && cp) {
        ligne(String(it.name || ''), '700', 0.11, 0.15);
        ligne(String(it.sku || ''), '800', 0.34, 0.5);
        ligne(cp, '700', 0.11, 0.7);
        ligne(pr, '800', 0.12, 0.91);
      } else {
        ligne(String(it.name || ''), '700', pr ? 0.13 : 0.14, pr ? 0.19 : 0.26);
        ligne(String(it.sku || ''), '800', pr ? 0.40 : 0.46, pr ? 0.63 : 0.8);
        if (pr) ligne(pr, '800', 0.13, 0.91);
      }
      return cv;
    }
    // ── RÉPARTITION VERTICALE (demande du 2026-07-29 : « agrandir le code ») ────
    // La LARGEUR du code est déjà au maximum et ne peut pas bouger : à 203 ppp une
    // étiquette de 2 po fait 406 points, un SKU compact tient en 187 modules, donc
    // 2 points par module = 374 points = 92 % de la largeur. Passer à 3 points par
    // module demanderait 561 points : impossible. (Mesuré, voir Barcode.payload.)
    // Le seul levier est donc la HAUTEUR des barres — et c'est un levier GRATUIT :
    // en Code 128 l'information est dans la LARGEUR des barres, la hauteur ne
    // change rien au décodage et facilite la visée du lecteur. On resserre donc les
    // deux lignes de texte du haut pour donner cette place au code.
    // ⚠ RÉDUIRE LA POLICE NE FAIT PAS ENTRER UN CODE TROP LARGE (2026-08-02).
    // Le texte et le code-barres ne se disputent pas la LARGEUR : le code prend
    // déjà 100 % de l'étiquette (modW = floor(w / totalModules), aucune marge en
    // plus). Une police plus petite ne libère que de la HAUTEUR. C'est un gain
    // réel — des barres plus hautes se visent mieux au lecteur — mais un code de
    // 209 modules restera à 1 point par barre sur 406 points, quelle que soit la
    // taille du texte. Pour CELUI-LÀ, le seul levier est le nombre de modules :
    // code couleur plus court (Inventaire → Attributs → Couleurs), imprimante
    // 300 ppp (600 points sur 2 po, largement assez) ou étiquette plus large.
    // Nom (haut) — 0,112 h au lieu de 0,125
    ctx.font = '700 ' + Math.round(h * 0.112) + 'px Arial';
    ctx.fillText(String(it.name || ''), w / 2, h * 0.128, w * 0.94);
    // Variante — 0,086 h au lieu de 0,095
    const variant = [it.size, it.color].filter(Boolean).join(' · ');
    if (variant) { ctx.font = Math.round(h * 0.086) + 'px Arial'; ctx.fillText(variant, w / 2, h * 0.226, w * 0.94); }

    _lastBarcodeInfo = null;
    if (window.Barcode && it.sku && Barcode.code128Modules) {
      // On encode la forme COMPACTE du SKU (sans les tirets, qui ne portent
      // aucune information) : 12 caracteres au lieu de 15, donc 187 modules au
      // lieu de 220, donc 2 points par barre au lieu d'1 sur une etiquette de
      // 2 po a 203 dpi. Le SKU COMPLET reste imprime en clair sous le code.
      // Voir Barcode.payload pour le detail du calcul.
      const enc = Barcode.payload ? Barcode.payload(it.sku) : it.sku;
      const m = Barcode.code128Modules(enc);
      if (m) {
        // Largeur de module ENTIÈRE : un module fractionnaire produit des barres
        // de largeurs inégales une fois arrondies par le rendu, ce qui suffit à
        // faire échouer le décodage.
        // ⚠ On utilise la largeur PLEINE de l'étiquette : la zone de silence (10
        // modules de chaque côté, déjà comptée dans totalModules) EST la marge.
        // Une marge supplémentaire de 4 % faisait tomber le module de 2 à 1 point
        // pour un SKU standard sur une étiquette 2 po (198 modules × 2 = 396 points,
        // qui tiennent dans 406 — mais pas dans 389). Un module à 1 point vaut
        // 0,125 mm à 203 dpi : sous le seuil de lecture de la plupart des lecteurs.
        // C'est très probablement la cause des étiquettes illisibles constatées.
        const modW = Math.max(1, Math.floor(w / m.totalModules));
        const codeW = modW * m.totalModules;
        const bx = Math.round((w - codeW) / 2);
        // 0,60 h de haut (0,44 à l'origine, 0,565 le 2026-07-29, 0,60 le
        // 2026-08-02 en resserrant les deux lignes du haut) : ~15,2 mm de barres
        // sur une étiquette de 1 po. Le bas des barres ne bouge PAS (0,25 + 0,60
        // = 0,85 h, comme avant) — c'est le blanc de garde sous le code, avant le
        // SKU en clair à 0,99 h, et il ne doit pas se réduire.
        // (2026-10-17, son signalement : « la ligne du bas où tu indiques le produit est un peu coupée ») : le bas
        // des barres remonte à 0,81 h (0,245 + 0,565) pour laisser au SKU en clair sa place sans toucher le bord
        const by = Math.round(h * 0.245);
        const bh = Math.round(h * 0.565);
        // Fond blanc explicite sous le code, zones de silence incluses : une
        // barre voisine ou du texte qui empiète casse la lecture.
        ctx.fillStyle = '#fff'; ctx.fillRect(bx, by, codeW, bh);
        // NOIR PUR, et rectangles alignés sur des points ENTIERS (bx, by et
        // b.x*modW sont tous entiers) : fillRect ne fait alors aucun anticrénelage,
        // donc pas un seul pixel gris à trameriser par le pilote thermique.
        ctx.fillStyle = '#000';
        for (const b of m.bars) {
          ctx.fillRect(bx + b.x * modW, by, b.w * modW, bh);
        }
        // barY/barH sont exposés pour permettre de VÉRIFIER la géométrie du code
        // (bande exacte des barres) sans avoir à la redeviner depuis l'image.
        _lastBarcodeInfo = { moduleDots: modW, totalModules: m.totalModules, codeW, barY: by, barH: bh,
                             sku: String(it.sku || ''), encoded: m.text, labelPx: w, labelPxH: h };
      }
    }
    // SKU en clair (bas) — repli de saisie manuelle si le lecteur échoue quand même.
    // Collé au bas de l'étiquette (0,99 h) pour laisser la hauteur au code ; sans
    // risque de rognage, un SKU n'a ni minuscule ni jambage descendant.
    // ⚠ (2026-10-17) PLUS À 0,99 h : collée au bord, l imprimante thermique la rognait (son signalement). Ligne de
    // base à 0,945 h, police 0,125 h : le texte occupe ~0,855 → 0,945 h, au-dessus de la marge morte de la tête.
    ctx.font = '700 ' + Math.round(h * 0.125) + 'px "Courier New",monospace';
    ctx.fillStyle = '#000';
    ctx.fillText(String(it.sku || ''), w / 2, h * 0.945, w * 0.94);
    return cv;
  };

  const lastBarcodeInfo = () => _lastBarcodeInfo;

  /* ⚠ TROIS CHOSES SONT PARTIES D'ICI LE 2026-08-21, avec le transport Bluetooth
     (détail en tête de fichier) : `_canvasToRaster` (canvas → bitmap 1 bit),
     `_rasterCmd` (la commande GS v 0 des thermiques Phomemo) et `print` /
     `_log` / `disconnect` / `supported` / `_connect` / `_write`.
     ⚠ ELLES NE SERVAIENT QU'AU BLUETOOTH, et il faut savoir pourquoi : l'agent
     du poste n'envoie pas de raster, il reçoit un PNG (`cv.toDataURL`) et laisse
     le pilote de l'imprimante faire le tramage à SA résolution — c'est ce qui
     rend les barres nettes. Le raster 1 bit, lui, n'existait que parce qu'une
     thermique en Bluetooth direct ne comprend rien d'autre.
     ⚠ Le réglage `localStorage.elg_btprint_width` (largeur de tête, défaut 384)
     est parti avec : la largeur vient maintenant de la RÉSOLUTION ANNONCÉE par
     l'imprimante choisie (`printLabels` dans `printagent.js`), ce qui est mieux
     qu'un nombre saisi à la main. Une clé qui traîne dans un navigateur n'a plus
     de lecteur ; elle est inoffensive. */

  // ⚠ `labelCanvas` EST LA RAISON D'ÊTRE DE CE FICHIER, et le seul appelant est
  // `printagent.js` (impression par l'agent du poste). Une seule définition du
  // visuel : le jugement de lisibilité (`lisibiliteEtiquettes`) recalcule la
  // largeur de module EXACTEMENT comme `_labelCanvas` — si l'une change, l'autre
  // doit changer.
  return { labelCanvas: _labelCanvas, lastBarcodeInfo };
})();
