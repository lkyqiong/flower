import {HalfFloatType} from 'three';
// Vary each lamina without allocating new GPU texture layers. Texture clones
// share their source; only their material UV transforms differ. Root/tip stays put.
export function varyLaminaMaps(material,index,plantId=0){
 const seed=Math.sin(index*12.9898+plantId*78.233)*43758.5453,phase=seed-Math.floor(seed),scale=.84+.12*phase,offset=['v13','v14','v16','v26'].includes(material.userData.leafProfile)?(1-scale)*.5:(1-scale)*((phase*.618+.19)%1);
 for(const key of ['map','normalMap','roughnessMap','transmissionMap'])if(material[key]){const map=material[key].clone();map.repeat.x=scale;map.offset.x=offset;map.updateMatrix();material[key]=map;}
 material.userData.laminaVariation={scale,offset};
 return material;
}
export function disposeLaminaMaps(material){if(material.userData.laminaVariation)for(const key of ['map','normalMap','roughnessMap','transmissionMap'])material[key]?.dispose();}
// Set before the first real scene upload; its larger layer count reallocates
// the placeholder array target. Preserve decoded linear colour in dark foliage.
export function setBotanicalTexturePrecision(tracer){const texture=tracer._pathTracer.material.textures;texture.type=HalfFloatType;texture.needsUpdate=true;}
