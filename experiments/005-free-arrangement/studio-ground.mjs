import * as T from 'three';
import {AREA_LIGHT_RIG,AREA_LIGHT_TARGET} from './still-life-materials.mjs';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';

export function createStudioGround(){
 const paper=new T.Color(0xe9e5dc),material=new T.ShadowMaterial({color:0x706b63,opacity:1,transparent:false,depthWrite:true,side:T.DoubleSide});
 material.toneMapped=false;material.userData.paperUniforms={paperColour:{value:paper},paperContactRadius:{value:.0525}};
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,material.userData.paperUniforms);
  shader.vertexShader='varying vec3 vPaperPosition;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvPaperPosition=(modelMatrix*vec4(transformed,1.0)).xyz;');
  shader.fragmentShader='uniform vec3 paperColour;\nuniform float paperContactRadius;\nvarying vec3 vPaperPosition;\n'+shader.fragmentShader;
  const anchor='gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );';
  if(!shader.fragmentShader.includes(anchor))throw Error('Paper shadow shader hook changed');
  shader.fragmentShader=shader.fragmentShader.replace(anchor,`float radius=length(vPaperPosition.xz)/paperContactRadius;
   float contact=.24*exp(-radius*radius*4.4)*clamp((1.0-radius)*5.0,0.0,1.0);
   float castShade=.20*(1.0-getShadowMask());
   float shade=1.0-(1.0-castShade)*(1.0-contact);
   gl_FragColor=vec4(mix(paperColour,color,shade),1.0);`);
 };material.customProgramCacheKey=()=> 'single-opaque-paper-shadow-v07';
 const plane=new T.Mesh(new T.PlaneGeometry(4,4),material);plane.rotation.x=-Math.PI/2;plane.position.y=-.00005;plane.receiveShadow=true;plane.name='single opaque paper and shadows';return plane;
}
export function setStudioContact(ground,hasVase){ground.material.userData.paperUniforms.paperContactRadius.value=hasVase?.0525:.004;}

export function addStudioLights(scene){
 scene.add(new T.HemisphereLight(0xfffcf5,0xaca79a,.33));
 const key=new T.DirectionalLight(0xfff5ea,2);key.position.set(-.38,.48,.25);key.castShadow=true;key.shadow.mapSize.set(4096,4096);
 Object.assign(key.shadow.camera,{left:-.32,right:.32,top:.42,bottom:-.22,near:.01,far:1.6});key.shadow.bias=-.000018;key.shadow.normalBias=.000035;key.target.position.set(0,.10,0);scene.add(key,key.target);
 RectAreaLightUniformsLib.init();for(const config of AREA_LIGHT_RIG){const light=new T.RectAreaLight(config.color,config.intensity,config.width,config.height);light.position.set(...config.position);light.lookAt(...AREA_LIGHT_TARGET);scene.add(light);}
 return key;
}
