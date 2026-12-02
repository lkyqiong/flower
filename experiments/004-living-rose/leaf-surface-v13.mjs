import * as T from 'three';
import profile from './leaf-profile-v13.json';
import currentProfile from './leaf-profile-v14.json';
import reflectionProfile from './leaf-profile-v16.json';
import finishProfile from './leaf-profile-v26.json';
export {profile as leafProfile};
export const leafProfileFor=version=>version==='v26'?finishProfile:version==='v16'?reflectionProfile:version==='v14'?currentProfile:profile;
export const isLeafBlade=source=>source.kind==='leaf'||source.kind==='stipule';
export function applyLeafProfile(material,source,plantId,textures,version='v13'){
 if(!isLeafBlade(source))return material;
 const profile=leafProfileFor(version);
 const seed=[...source.name].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))|0,0),variation=1+profile.variation*Math.sin(seed*.00017+plantId*2.13);
 material.color.setRGB(...profile.frontTint).multiplyScalar(variation);material.specularIntensity=profile.frontSpecularIntensity;
 material.ior=profile.ior;material.transmission=profile.transmission;material.roughness=profile.roughnessFactor*(1+.025*Math.sin(seed*.00013));material.normalScale.set(profile.normalScale,profile.normalScale);
 material.normalMap=textures.get('foliage-normal');material.roughnessMap=textures.get('foliage-roughness');
 if(!material.normalMap||!material.roughnessMap)throw Error('叶片表皮纹理加载不完整');
 // Existing disabled iridescence channels carry the botanical material tags.
 // Leave the shared 1.731 tissue tag intact so the tissue-shadow path stays valid.
 material.iridescence=0;material.iridescenceIOR=1.731;material.iridescenceThicknessRange=[profile.tag,profile.tag];
 material.userData.leafProfile=version;material.userData.leafVariation=variation;return material;
}
export function leafUniforms(sourceMaterial){const version=sourceMaterial?.userData?.leafProfile,p=leafProfileFor(version);return {leafForcedBack:{value:sourceMaterial?.userData?.volumeLeafBack?1:0},leafProfileEnabled:{value:['v13','v14','v16','v26'].includes(version)?1:0},leafBackTint:{value:new T.Vector3(...p.backReflectionTintRatio)},leafBackRoughness:{value:p.backRoughnessAdd},leafBackRoughnessScale:{value:p.backRoughnessScale??1},leafBackSpecular:{value:p.backSpecularScale},leafDiagnosticLayer:{value:sourceMaterial?.userData?.leafDiagnosticLayer||0}};}
export function installLeafShader(shader){
 shader.fragmentShader='uniform float leafProfileEnabled,leafForcedBack,leafBackRoughness,leafBackRoughnessScale,leafBackSpecular,leafDiagnosticLayer;uniform vec3 leafBackTint;\n'+shader.fragmentShader;
 const rough='#include <roughnessmap_fragment>',physical='#include <lights_physical_fragment>',cached='reflectedLight.indirectDiffuse=max(vec3(0.0),bakedDiffuse)*cacheTintRatio;';
 for(const anchor of [rough,physical,cached])if(!shader.fragmentShader.includes(anchor))throw Error('Leaf surface shader hook changed: '+anchor);
 shader.fragmentShader=shader.fragmentShader.replace(rough,rough+`
  float roseLeafBack=leafProfileEnabled>.5&&(!gl_FrontFacing||leafForcedBack>.5)?1.0:0.0;
  if(roseLeafBack>.5)roughnessFactor=clamp(roughnessFactor*leafBackRoughnessScale+leafBackRoughness,.04,1.0);
 `);
 shader.fragmentShader=shader.fragmentShader.replace(physical,physical+`
  #ifdef USE_SPECULAR
   float roseLeafSpecular=mix(1.0,leafBackSpecular,roseLeafBack);
   material.specularColor*=roseLeafSpecular;
   material.specularF90*=roseLeafSpecular;
  #endif
 `);
 shader.fragmentShader=shader.fragmentShader.replace(cached,cached+'\nreflectedLight.indirectDiffuse*=mix(vec3(1.0),leafBackTint,roseLeafBack);');
 const accumulated='vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;';if(!shader.fragmentShader.includes(accumulated))throw Error('Leaf diagnostic hook changed');
 shader.fragmentShader=shader.fragmentShader.replace(accumulated,`
  // Optional preview-only decomposition, applied after environment occlusion.
  if(leafProfileEnabled>.5&&leafDiagnosticLayer>.5){
   if(leafDiagnosticLayer<1.5){
    reflectedLight.directSpecular=vec3(0.0);reflectedLight.indirectSpecular=vec3(0.0);
    #ifdef USE_CLEARCOAT
     clearcoatSpecularDirect=vec3(0.0);clearcoatSpecularIndirect=vec3(0.0);
    #endif
   }else{reflectedLight.directDiffuse=vec3(0.0);reflectedLight.indirectDiffuse=vec3(0.0);}
  }
 `+accumulated);
 return shader;
}
