'use strict';
/* La CONSIGNE de l'analyse des fibres par l'IA — sa consigne, mot pour mot (2026-10-25, « 1200x » corrigé le 2026-11-01).
   Recopiée une fois dans le moteur (2026-11-30, réécriture) : le banc compare le corps envoyé au relais, une dérive se voit. */
const T = require('./cles.json').FIBRES;

const consigneAnalyse = (nbPhotos) => [
    'Agis comme un expert scientifique en microscopie textile. Je te soumets une image prise avec un microscope numérique grand public : '
      + 'le grossissement annoncé (1200x) est un chiffre commercial, le réel est bien moindre — on y voit des fils entiers, pas une fibre seule ; '
      + 'la photo peut avoir été prise sur l’écran de l’appareil (quadrillage de pixels, cadre, heure : à ignorer). '
      + 'Ne devine pas la matière au hasard. Procède par étapes : '
      + '1) Analyse la morphologie de la fibre (Est-elle lisse, striée, tordue comme un ruban, ou présente-t-elle des écailles ?). '
      + '2) Observe les parois et le diamètre. '
      + '3) Compare ces critères morphologiques aux standards microscopiques connus (Coton, Lin, Laine, Cachemire, Soie, '
      + 'Viscose, Modal, Lyocell, Acétate, Polyester, Nylon, Acrylique, Élasthanne). '
      + '4) Donne-moi ton estimation finale de la matière principale visible.',
    '',
    'Contexte : ' + (nbPhotos > 1 ? 'ces ' + nbPhotos + ' photos montrent' : 'la photo montre')
      + ' la SURFACE d’un vêtement fini (fils tissés ou tricotés), pas une fibre isolée et préparée sur lame : '
      + 'on n’abîme pas le vêtement. Dis franchement ce que la surface ne permet pas de trancher '
      + '(par exemple polyester contre nylon). Si une fibre secondaire est visible, nomme-la sans inventer de pourcentage.',
    /* (2026-11-01, sa demande) PLUSIEURS ASSEMBLAGES SUR UNE MÊME LAME : un poignet, un amas qui diffère du reste… elle
       prélève une fibre de chaque partie et les écrase ensemble dans la glycérine. Deux types de fibres vus ne doivent
       NI faire baisser la certitude NI faire conclure « mixte » : chacun est identifié pour lui-même. */
    'La préparation peut aussi porter, VOLONTAIREMENT, des fibres prélevées à plusieurs endroits du vêtement '
      + '(par exemple le corps et un poignet, ou un amas de fibres qui semble différer du reste), écrasées ensemble dans la glycérine. '
      + 'Si tu vois deux types de fibres (ou plus) nettement distincts, ce n’est PAS une raison de baisser ta certitude ni de '
      + 'conclure à un mélange indéterminé : identifie CHAQUE type séparément, avec sa propre certitude, dans « fibres_distinctes ». '
      + 'La certitude globale est alors celle du type que tu identifies le moins bien.',
    '',
    'Réponds en français, uniquement par un objet JSON de cette forme :',
    '{"morphologie": "étape 1, 2 à 4 phrases", "parois_diametre": "étape 2, 2 à 3 phrases", '
      + '"comparaison": "étape 3, 2 à 4 phrases", "estimation": "étape 4, 1 à 3 phrases", '
      + '"fibre_principale": "une clé parmi : ' + T.LISTE_FIBRES.filter((f) => f.cle !== 'mixte').map((f) => f.cle).join(', ') + ', inconnue", '
      + '"confiance": "faible | moyenne | elevee", '
      + '"certitude": "un NOMBRE de 0 à 100 — ta certitude honnête que la matière principale est la bonne", '
      + '"raison": "si certitude < ' + T.SEUIL_CERTITUDE + ' : pourquoi tu ne peux pas conclure, en une ou deux phrases ; sinon vide", '
      + '"conseil": "si certitude < ' + T.SEUIL_CERTITUDE + ' : quelle prise de vue permettrait de trancher (fibre isolée dans la glycérine, ruban adhésif, lumière rasante ou polarisée…) ; sinon vide", '
      + '"fibres_possibles": ["clés des fibres secondaires vues, même liste, ou liste vide"], '
      + '"fibres_distinctes": [{"fibre": "clé, même liste", "certitude": "NOMBRE 0 à 100 pour CE type", '
      + '"indice": "à quoi tu le reconnais et où il est sur la photo, une phrase"}] — un élément par type de fibre nettement distinct '
      + '(le principal compris) ; un seul élément s’il n’y en a qu’un, '
      + '"a_corriger": [{"geste": "UN geste concret sur la préparation ou la prise de vue, à l’impératif", '
      + '"pourquoi": "ce que ce geste permettra de voir, une phrase"}] — si certitude < ' + T.SEUIL_CERTITUDE + ' : de 1 à 5 gestes, '
      + 'le plus utile d’abord ; sinon liste vide}',
    '',
    /* (2026-11-01, sa demande) CE QUI MANQUE POUR ATTEINDRE LE SEUIL : pas un conseil général, des GESTES qu'elle
       peut faire tout de suite — sa préparation : une fibre écrasée dans la glycérine entre deux lames de verre. */
    'Pour « a_corriger » : la préparation habituelle est une fibre écrasée dans une goutte de glycérine entre deux lames de verre. '
      + 'Regarde CE QUI MANQUE sur CETTE photo pour atteindre ' + T.SEUIL_CERTITUDE + ' % et donne les gestes précis, par exemple : '
      + 'centrer la fibre dans le champ ; faire la mise au point sur la fibre (pas sur la lame ou une poussière) ; '
      + 'isoler une seule fibre ou mieux l’étaler (fibres qui se chevauchent) ; couper la fibre net au rasoir pour montrer sa '
      + 'coupe transversale ou son extrémité ; montrer une plus grande longueur de fibre ; mettre moins (ou plus) de glycérine ; '
      + 'chasser les bulles d’air en appuyant sur la lame ; plus (ou moins) de lumière, ou une lumière par-dessous ; '
      + 'passer en lumière polarisée ; prendre aussi une vue de la surface ou du fil entier. '
      + 'Ne donne que les gestes qui manquent VRAIMENT ici, pas toute la liste.',
  ].join('\n');

module.exports = { consigneAnalyse };
