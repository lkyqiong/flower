import {variant31}from'./leaf-field-v31.mjs';
export function applyTissueDetail31(material,source,textures){
 if(source.petal){material.normalMap=textures.get('petal31-normal');if(!material.normalMap)throw Error('花瓣组织纹理未加载');material.userData.tissueDetail=31;return material;}
 if(!source.leafShellPart)return material;const v=variant31(source.leafParent||source.name);for(const [key,kind]of[['map','colour'],['normalMap','normal'],['roughnessMap','roughness']]){material[key]=textures.get('leaf31-'+kind+'-'+v);if(!material[key])throw Error('叶片组织纹理未加载');}material.userData.tissueDetail=31;return material;
}
export function lockLeafTissueUV31(material,source){if(!source.leafShellPart)return material;for(const key of['map','normalMap','roughnessMap'])if(material[key]){material[key].repeat.set(1,1);material[key].offset.set(0,0);material[key].updateMatrix();}material.userData.geometryAlignedLeafUV=31;return material;}
