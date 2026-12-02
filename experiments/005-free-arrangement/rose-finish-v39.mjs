import * as T from 'three';

// A small live diffuse contribution gives differently oriented flowers a
// lighting response. Most of the verified thin-tissue transport stays baked.
// This is an artistic hybrid approximation, not a new SSS simulation.
export function configureRoseFinish39(material,source,id){
 if(!source.petal)return;
 material.roughness=.90;material.specularIntensity=.40;
 material.normalScale.set(.36,.36);material.clearcoat=0;
 material.envMapIntensity=.65;material.userData.finishDetailStrength=.40;
 material.userData.roseFinish39={liveDiffuseFraction:.18,originalTissueMaps:true};
}
export function roseFinishUniforms39(source,id){
 const variation=Math.sin(id*2.139);
 return{roseLiveBlend39:{value:source.petal?.18:0},rosePigment39:{value:new T.Vector3(1,1+.018*variation,1+.010*variation)}};
}
export function installRoseFinish39(shader){
 const start='vec3 bakedDiffuse=gl_FrontFacing?vCacheFront:vCacheBack;',end='reflectedLight.indirectDiffuse*=roseFinishDetail;';
 if(!shader.fragmentShader.includes(start)||!shader.fragmentShader.includes(end))throw Error('Rose tissue lighting hook changed');
 shader.fragmentShader='uniform float roseLiveBlend39;uniform vec3 rosePigment39;\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace(start,'vec3 roseLiveDiffuse39=max(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(0.0));\n'+start);
 shader.fragmentShader=shader.fragmentShader.replace(end,end+`
  if(roseLiveBlend39>0.0){
   float roseAO39=clamp(gl_FrontFacing?vCacheVisibility.x:vCacheVisibility.y,0.0,1.0);
   vec3 roseResponsive39=roseLiveDiffuse39*(.20+.80*sqrt(roseAO39));
   reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,roseResponsive39,roseLiveBlend39)*rosePigment39;
  }
 `);
}
