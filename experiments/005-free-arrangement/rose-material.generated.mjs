import * as T from 'three';
import{isLeafBlade,applyLeafProfile}from'../004-living-rose/leaf-surface-v13.mjs';
import{applySurfaceFinish}from'../004-living-rose/surface-finish-v26.mjs';
import{applyLeafEdgeSurface}from'../004-living-rose/leaf-edge-normals-v27.mjs';
import{applyTissueVolume28}from'../004-living-rose/tissue-volume-v28.mjs';
import{applySolidLeaf30}from'../004-living-rose/solid-leaf-v30.mjs';
import{applyTissueDetail31,lockLeafTissueUV31}from'../004-living-rose/tissue-detail-v31.mjs';
import{varyLaminaMaps}from'../004-living-rose/material-variation-v10.mjs';
const state={surface:'botanical-v11',leafSurface:'v26',finish:'v26',finishRelief:true,leafEdges:'v27',tissueVolume:'v28',laminaShape:'v32',leafLayer:0};let cache;
function makeMaterial(source,plantId){const shellSource=source;if(source.leafParent)source={...source,name:source.leafParent,kind:'leaf'};const tex=name=>cache.get(name),modern=state.surface!=='legacy';let m;
 if(source.petal){const outer=(1-Math.max(0,Math.min(1,source.fraction)))**1.7,tint=new T.Color(1+.08*outer,.96+.72*outer,.98+.42*outer);tint.multiplyScalar(1+.018*Math.sin(source.index*9.132+plantId*1.7));m=new T.MeshPhysicalMaterial({color:tint,map:tex('petal-colour'),normalMap:tex('petal-normal'),normalScale:new T.Vector2(.7,.7),roughnessMap:tex('petal-roughness'),roughness:.93+.018*Math.sin(source.index*4.3),ior:1.38,specularIntensity:1,side:T.DoubleSide,transmission:1,transmissionMap:tex('petal-transmission'),thickness:0,iridescence:0,iridescenceIOR:1.731,clearcoatMap:tex('wet-patches'),clearcoatRoughness:.16});}
 else if(source.name.startsWith('Reflexed sepal'))m=new T.MeshPhysicalMaterial({color:new T.Color(1.05,1.3,.85),map:tex('leaf-colour'),normalMap:tex('leaf-normal'),normalScale:new T.Vector2(.35,.35),roughnessMap:tex('leaf-roughness'),roughness:1.02,ior:1.42,specularIntensity:.4,side:T.DoubleSide,transmission:.10,thickness:0,iridescence:0,iridescenceIOR:1.731});
 else if(source.kind==='leaf'||source.kind==='stipule')m=new T.MeshPhysicalMaterial({color:new T.Color(.93,1,.88),map:tex('leaf-colour'),normalMap:tex('leaf-normal'),normalScale:new T.Vector2(.8,.8),roughnessMap:tex('leaf-roughness'),roughness:1.03,ior:1.46,specularIntensity:1,side:T.DoubleSide,transmission:.15,thickness:0,iridescence:0,iridescenceIOR:1.731,clearcoatMap:tex('wet-patches'),clearcoatRoughness:.2});
 else if(source.kind==='vein')m=new T.MeshStandardMaterial({color:0x35492a,roughness:.88});
 else if(source.kind==='prickle')m=new T.MeshPhysicalMaterial({map:tex('prickle-colour'),roughness:.8,specularIntensity:.35});
 else m=new T.MeshPhysicalMaterial({map:tex('stem-colour'),normalMap:tex('stem-normal'),normalScale:new T.Vector2(.5,.5),roughnessMap:tex('stem-roughness'),roughness:1,ior:1.42,specularIntensity:.4});
 if(modern){if(source.petal){m.roughness=.99+.012*Math.sin(source.index*4.3);m.normalScale.set(.8,.8);}else if(isLeafBlade(source)){m.normalScale.set(.92,.92);m.roughness=.99;if(state.leafSurface!=='legacy')applyLeafProfile(m,source,plantId,cache,state.leafSurface);}if(state.finish==='v26')applySurfaceFinish(m,source,cache,state.finishRelief!==false);if(state.leafEdges==='v27')applyLeafEdgeSurface(m,source,plantId,cache);if(state.tissueVolume==='v28')applyTissueVolume28(m,source,plantId,cache);if(['v30','v31','v32'].includes(state.laminaShape))applySolidLeaf30(m,shellSource,cache);if(['v31','v32'].includes(state.laminaShape))applyTissueDetail31(m,shellSource,cache);if(source.petal||isLeafBlade(source))varyLaminaMaps(m,source.index??[...source.name].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))|0,0),plantId);if(['v31','v32'].includes(state.laminaShape))lockLeafTissueUV31(m,shellSource);}
 if(isLeafBlade(source))m.userData.leafDiagnosticLayer=state.leafLayer;
 m.userData.dryRoughness=m.roughness;m.userData.dryColor=m.color.clone();m.userData.drySpecular=m.specularIntensity;return m;
}

export function roseMaterial(source,id,textures){cache=textures;return makeMaterial(source,id);}
