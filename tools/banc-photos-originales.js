'use strict';
/* (2026-12-28) L'écran Photos : une ORIGINALE (rendue au Studio, absente de la fiche) se distingue d'une photo attachée. */
const PH=require('../src/moteur/photos-donnees');
const u=n=>'https://photos.sandriza.com/'+n+'.webp',I=(id,name,lot,src,o)=>Object.assign({id,code:id,name,lotId:lot,src:u(src),fiches:['p'],linkedId:'p'},o);
const items=[I('a','IMG_0405.JPG','L','a'),I('b','IMG_0405-studio.png','L','b',{produitUrl:u('fiche1')}),I('c','IMG_0406.JPG','L','c'),I('d','IMG_0407.JPG','L','d',{produitUrl:u('fiche2')}),I('e','IMG_0407-studio.png','L','e'),I('f','IMG_0405.JPG','M','f'),I('g','IMG_0408.JPG','L','g'),I('h','IMG_0408-studio.png','L','h',{fiches:[],linkedId:''})];
const ix=PH.indexFiches([{id:'p',name:'Cape',image:u('fiche1'),photoDos:u('fiche2')}]),o=PH.originales(items,ix);const bon = [...o].join() === 'a' && PH.ligne(items[0], ix, o).originale && !PH.ligne(items[1], ix, o).originale && PH.fichesDe(items[0], ix).length === 1;
console.log(bon ? '✓ PHOTOS ORIGINALES : la photo de départ d’un rendu n’est plus dite attachée, seule elle se supprime (rendu gardé dans la même fiche)' : '✗ PHOTOS ORIGINALES : ' + [...o]);
process.exit(bon ? 0 : 1);
