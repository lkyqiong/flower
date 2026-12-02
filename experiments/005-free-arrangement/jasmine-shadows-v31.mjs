import * as T from 'three';
// A separate zero-energy key supplies opaque external shadows. The original key
// continues to cast every petal onto the ground and the rest of the arrangement.
export function installJasmineShadows(scene){
 if(scene.userData.jasmineShadowInstalled)return;scene.userData.jasmineShadowInstalled=true;
 const previous=scene.onBeforeRender;let external;
 scene.onBeforeRender=function(renderer,s,c,target){previous?.call(this,renderer,s,c,target);let hasPetals=false;
  scene.traverse(mesh=>{if(!mesh.isMesh)return;
   for(const material of (Array.isArray(mesh.material)?mesh.material:[mesh.material])){
    if(!material?.isMeshStandardMaterial||material.userData.jasmineThinPetal31||material.userData.jasmineLightScope31)continue;
    const compile=material.onBeforeCompile,originalKey=material.customProgramCacheKey.call(material);
    material.onBeforeCompile=function(shader,renderer){compile.call(this,shader,renderer);const at=shader.fragmentShader.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'),start=shader.fragmentShader.indexOf('#pragma unroll_loop_start',at),end=shader.fragmentShader.indexOf('#pragma unroll_loop_end',start);if(at<0||start<0||end<0)return;let block=shader.fragmentShader.slice(start,end),open=block.indexOf('{'),close=block.lastIndexOf('}');if(open<0||close<open)return;block=block.slice(0,open+1)+' {'+block.slice(open+1,close)+'} '+block.slice(close);shader.fragmentShader=shader.fragmentShader.slice(0,start)+block+shader.fragmentShader.slice(end);};
    material.customProgramCacheKey=function(){return originalKey+'-directional-scope31';};material.userData.jasmineLightScope31=true;material.needsUpdate=true;
   }
   if(!mesh.material?.userData?.jasmineThinPetal31)return;let visible=true;for(let p=mesh;p;p=p.parent)visible&&=p.visible;if(visible)hasPetals=true;if(mesh.userData.jasmineShadowDepth31)return;
   const skip={value:0},depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});depth.onBeforeCompile=shader=>{shader.uniforms.jasmineShadowSkip=skip;shader.fragmentShader='uniform float jasmineShadowSkip;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('void main() {','void main() { if(jasmineShadowSkip>.5)discard;');};depth.customProgramCacheKey=()=> 'jasmine-separated-shadow-depth-v31';mesh.customDepthMaterial=depth;
   const before=mesh.onBeforeShadow;mesh.onBeforeShadow=function(r,o,c,shadowCamera,...args){before?.call(this,r,o,c,shadowCamera,...args);skip.value=shadowCamera.userData.jasmineExternal31?1:0;};mesh.userData.jasmineShadowDepth31=true;
  });
  if(hasPetals&&!external){const key=scene.children.find(l=>l.isDirectionalLight&&l.castShadow);if(!key)return;external=new T.DirectionalLight(0x000000,1);external.name='jasmine opaque external-shadow channel';external.position.copy(key.position);external.target=key.target;external.castShadow=true;external.shadow.mapSize.set(2048,2048);for(const k of ['left','right','top','bottom','near','far'])external.shadow.camera[k]=key.shadow.camera[k];external.shadow.camera.updateProjectionMatrix();external.shadow.bias=key.shadow.bias;external.shadow.normalBias=key.shadow.normalBias;external.shadow.camera.userData.jasmineExternal31=true;scene.add(external);renderer.shadowMap.needsUpdate=true;}
  if(external&&external.visible!==hasPetals){external.visible=hasPetals;renderer.shadowMap.needsUpdate=true;}
 };
}
