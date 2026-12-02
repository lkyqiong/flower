// Paired with the V28 leaf geometry and rebaked lighting, preserving V26 optics elsewhere.
// Pigment variant stays pinned to the per-source diffuse bake across flower instances.
// Instance UV variation still changes its appearance without changing that reference.
export function leafVariant28(source,plantId=0){let s=0;for(const c of source.name)s=(Math.imul(s,31)+c.charCodeAt(0))|0;return(s>>>0)%2;}
export function applyTissueVolume28(material,source,plantId,textures){
 if(source.kind==='leaf'){
  const v=leafVariant28(source,plantId);material.map=textures.get('leaf28-colour-'+v);if(!material.map)throw Error('叶片底色纹理未加载');material.userData.tissueVolumeVersion=28;
 }else if(source.petal){
  material.transmissionMap=textures.get('petal28-transmission');material.roughnessMap=textures.get('petal28-roughness');if(!material.transmissionMap||!material.roughnessMap)throw Error('花瓣薄组织纹理未加载');
  material.normalScale.set(.46,.46);material.specularIntensity=.50;material.userData.tissueVolumeVersion=28;
 }
 return material;
}
