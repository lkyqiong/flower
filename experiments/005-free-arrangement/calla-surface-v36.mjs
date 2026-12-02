import * as T from 'three';
import {callaMaps} from './calla-maps-v36.mjs';
import {JASMINE_SLAB_GLSL} from './jasmine-optics-v29.mjs';
import {CALLA_SOFT_SHADOW_GLSL} from './calla-shadow-v36.mjs';
export function callaMaterial(part){
 if(part.kind!=='petal'){
  const kind=part.kind==='throat'?'spadix':'stem',m=new T.MeshPhysicalMaterial({...callaMaps(kind),color:0xffffff,roughness:1,normalScale:new T.Vector2(kind==='spadix'?.75:.55,kind==='spadix'?.75:.55),ior:1.39,specularIntensity:kind==='spadix'?.15:.27,envMapIntensity:.42});
  return m;
 }
 const m=new T.MeshPhysicalMaterial({...callaMaps('spathe'),color:0xffffff,roughness:1,normalScale:new T.Vector2(.83,.83),ior:1.38,specularIntensity:.26,envMapIntensity:.44,side:T.FrontSide});
 m.userData.callaSoftShadow={value:1};
 m.onBeforeCompile=s=>{
  s.uniforms.callaSoftMode=m.userData.callaSoftShadow;s.fragmentShader='uniform float callaSoftMode;\n'+s.fragmentShader;
  s.vertexShader='attribute float callaAmbient;\nattribute float callaBackAmbient;\nvarying float vCallaAmbient;\nvarying float vCallaBackAmbient;\nattribute float callaSide;\nattribute float callaThickness;\nvarying float vCallaSide;\nvarying float vCallaThickness;\nvarying vec2 vCallaUv;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCallaAmbient=callaAmbient;vCallaBackAmbient=callaBackAmbient;vCallaSide=callaSide;vCallaThickness=callaThickness;vCallaUv=uv;');
  s.vertexShader=s.vertexShader.replace('#include <shadowmap_vertex>',`#include <shadowmap_vertex>
   #if defined(USE_SHADOWMAP) && (NUM_DIR_LIGHT_SHADOWS > 0)
   #pragma unroll_loop_start
   for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {vDirectionalShadowCoord[i]+=directionalShadowMatrix[i]*vec4(shadowWorldNormal*max(.00025,callaThickness*.85),0.0);}
   #pragma unroll_loop_end
   #endif`);
  s.fragmentShader='varying float vCallaAmbient;\nvarying float vCallaBackAmbient;\nvarying float vCallaSide;\nvarying float vCallaThickness;\nvarying vec2 vCallaUv;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>',`#include <shadowmap_pars_fragment>\n${JASMINE_SLAB_GLSL}\n${CALLA_SOFT_SHADOW_GLSL}`);
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 basal=mix(vec3(.83,.86,.60),vec3(.168,.298,.066),step(0.0,vCallaSide));
   float green=smoothstep(.12,.35,vCallaUv.y);
   diffuseColor.rgb*=mix(basal,vec3(1.0),green);
   diffuseColor.rgb*=mix(vec3(.992,.993,.970),vec3(1.0),smoothstep(.30,.90,vCallaUv.y));
   float greenTip=smoothstep(.94,1.0,vCallaUv.y)*exp(-pow((vCallaUv.x-.5)/.045,2.0));
   diffuseColor.rgb*=mix(vec3(1.0),vec3(.72,.83,.49),greenTip*.55);`);
  const original=T.ShaderChunk.lights_fragment_begin,start=original.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'),area=original.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'),indirect=original.indexOf('#if defined( RE_IndirectDiffuse )',area);
  if(start<0||area<0||indirect<area)throw Error('Calla lighting shader layout changed');
  const direct=`#if (NUM_DIR_LIGHTS > 0) && defined(RE_Direct)
   DirectionalLight directionalLight;
   #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
   DirectionalLightShadow directionalLightShadow;
   #endif
   #pragma unroll_loop_start
   for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) { {
    directionalLight=directionalLights[i];getDirectionalLightInfo(directionalLight,directLight);
    float visible=1.0;
    #if defined(USE_SHADOWMAP) && (UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS)
    directionalLightShadow=directionalLightShadows[i];
    if(receiveShadow){if(callaSoftMode>.5)visible=callaSoftShadow(directionalShadowMap[i],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,vDirectionalShadowCoord[i]);else visible=getShadow(directionalShadowMap[i],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,vDirectionalShadowCoord[i]);}
    #endif
    vec3 source=directLight.color,beforeDiffuse=reflectedLight.directDiffuse;directLight.color*=visible;
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    reflectedLight.directDiffuse=beforeDiffuse+(reflectedLight.directDiffuse-beforeDiffuse)*callaR;
    reflectedLight.directDiffuse+=source*BRDF_Lambert(material.diffuseColor*callaT)*max(0.0,-dot(nonPerturbedNormal,directLight.direction))*visible;
   } }
   #pragma unroll_loop_end
   #endif
  `;
  const areaLighting=`#if (NUM_RECT_AREA_LIGHTS > 0) && defined(RE_Direct_RectArea)
   RectAreaLight rectAreaLight;
   #pragma unroll_loop_start
   for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) { {
    rectAreaLight=rectAreaLights[i];vec3 beforeDiffuse=reflectedLight.directDiffuse;
    RE_Direct_RectArea(rectAreaLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    reflectedLight.directDiffuse=beforeDiffuse+(reflectedLight.directDiffuse-beforeDiffuse)*callaR*pow(clamp(vCallaAmbient,0.0,1.0),.35);
    vec3 corners[4];corners[0]=rectAreaLight.position+rectAreaLight.halfWidth-rectAreaLight.halfHeight;corners[1]=rectAreaLight.position-rectAreaLight.halfWidth-rectAreaLight.halfHeight;corners[2]=rectAreaLight.position-rectAreaLight.halfWidth+rectAreaLight.halfHeight;corners[3]=rectAreaLight.position+rectAreaLight.halfWidth+rectAreaLight.halfHeight;
    reflectedLight.directDiffuse+=rectAreaLight.color*material.diffuseColor*callaT*LTC_Evaluate(-nonPerturbedNormal,geometryViewDir,geometryPosition,mat3(1.0),corners)*pow(clamp(vCallaBackAmbient,0.0,1.0),.35);
   } }
   #pragma unroll_loop_end
   #endif
  `;
  let ambient=original.slice(indirect).replace('getAmbientLightIrradiance( ambientLightColor )','getAmbientLightIrradiance(ambientLightColor)*(callaR*vCallaAmbient+callaT*vCallaBackAmbient)').replace('getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )','(callaR*vCallaAmbient*getHemisphereLightIrradiance(hemisphereLights[i],geometryNormal)+callaT*vCallaBackAmbient*getHemisphereLightIrradiance(hemisphereLights[i],-geometryNormal))');
  const rootVisibility=code=>code.replaceAll('vCallaBackAmbient','callaBackVisibility').replaceAll('vCallaAmbient','callaFrontVisibility');
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>','vec3 callaR,callaT;jasmineSlab(vCallaThickness*1000.0,callaR,callaT);float rootOpaque=1.0-smoothstep(.12,.27,vCallaUv.y);callaR=mix(callaR,vec3(1.0),rootOpaque);callaT*=1.0-rootOpaque;float callaFrontVisibility=mix(vCallaAmbient,1.0,rootOpaque);float callaBackVisibility=mix(vCallaBackAmbient,1.0,rootOpaque);\n'+original.slice(0,start)+direct+rootVisibility(areaLighting+ambient));
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_maps>',T.ShaderChunk.lights_fragment_maps.replace('getIBLIrradiance( geometryNormal )','(callaR*callaFrontVisibility*getIBLIrradiance(geometryNormal)+callaT*callaBackVisibility*getIBLIrradiance(-geometryNormal))'));
  s.fragmentShader=s.fragmentShader.replace('vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;','reflectedLight.indirectSpecular*=callaFrontVisibility;\nvec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;');
 };
 m.customProgramCacheKey=()=> 'calla-convolute-finite-bract-v36';return m;
}
