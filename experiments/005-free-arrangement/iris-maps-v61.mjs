import * as T from 'three';
import {preloadIrisMaps as preloadBase,irisMaps as baseMaps} from './iris-maps-v59.mjs';
const cache=new Map();let pending;
export function preloadIrisMaps(){
 if(pending)return pending;
 const loader=new T.TextureLoader();
 pending=Promise.all([preloadBase(),...['fall-0','fall-1','fall-2','standard','style'].map(async kind=>{
  const maps={};await Promise.all(['map','normalMap','roughnessMap'].map(async channel=>{
   const t=await loader.loadAsync('assets/iris-tissue-v61/'+kind+'-'+channel+'.png');
   t.colorSpace=channel==='map'?T.SRGBColorSpace:T.NoColorSpace;t.flipY=false;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8;maps[channel]=t;
  }));cache.set(kind,maps);
 })]);return pending;
}
export function irisMaps(kind,variant=0){
 const key=kind==='fall'?'fall-'+variant:kind==='bud'?'standard':kind;
 if(['fall-0','fall-1','fall-2','standard','style'].includes(key)){
  const maps=cache.get(key);if(!maps)throw Error('Iris tissue maps not ready: '+key);return maps;
 }
 return baseMaps(kind,variant);
}
