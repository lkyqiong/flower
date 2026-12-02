import profile from './surface-profile-v26.json';
export {profile as surfaceProfile};
export function applySurfaceFinish(material,source,textures,relief=true){
 if(source.petal){const p=profile.petal;material.specularIntensity=p.specularIntensity;material.normalScale.set(p.normalScale,p.normalScale);material.roughness=p.roughness+.012*Math.sin(source.index*4.3);material.roughnessMap=textures.get('petal-finish26');if(!material.roughnessMap)throw Error('花瓣表皮纹理加载不完整');material.clearcoatRoughness=p.wetCoatRoughness;material.userData.surfaceFinish=26;}
 else if(material.userData.leafProfile==='v26'){material.clearcoatRoughness=profile.leaf.wetCoatRoughness;material.userData.surfaceFinish=26;}
 if(material.userData.surfaceFinish===26)material.userData.finishDetailStrength=relief?.55:0;
 return material;
}
export function applyWetFinish(material,source,wet){const p=material.userData.surfaceFinish===26?(source.petal?profile.petal:profile.leaf):null;material.roughness=material.userData.dryRoughness*(1-wet*(p?.wetRoughnessReduction??(source.petal?.12:.08)));if(source.petal||source.kind==='leaf'||source.leafParent)material.clearcoat=wet*(p?.wetCoat??(source.petal?.85:.65));}
