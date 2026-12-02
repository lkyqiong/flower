import * as T from 'three';
import {jasmineMaterial as previousMaterial} from './jasmine-surface-v28.mjs';
import {jasmineMaps} from './jasmine-maps-v32.mjs';
import {preloadJasmineCalyces} from './jasmine-calyx-v29.mjs';
import {preloadJasmineVisibility,installJasmineVisibility} from './jasmine-visibility-v32.mjs';
import {JASMINE_SLAB_GLSL} from './jasmine-optics-v29.mjs';
export async function preloadJasmineMaps(){await Promise.all([preloadJasmineCalyces(),preloadJasmineVisibility()]);}
const opposite=`#if defined(USE_SHADOWMAP) && (NUM_DIR_LIGHT_SHADOWS > 0)
 varying vec4 vJasmineOppositeShadow[NUM_DIR_LIGHT_SHADOWS];
 #endif
`;
export function jasmineMaterial(part){
 if(part.kind==='corolla'){
  const m=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.72,ior:1.36,specularIntensity:.13,envMapIntensity:.35});
  m.onBeforeCompile=s=>{s.vertexShader='varying vec2 jasmineCorollaUv;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\njasmineCorollaUv=uv;');s.fragmentShader='varying vec2 jasmineCorollaUv;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float h=clamp(jasmineCorollaUv.y,0.0,1.0),a=jasmineCorollaUv.x*6.2831853;
   float fibre=.003*sin(a*19.0+.7*sin(h*13.0))+.002*sin(a*47.0-h*7.0);
   vec3 root=mix(vec3(.42,.53,.25),vec3(.91,.92,.84),smoothstep(.01,.35,h));
   diffuseColor.rgb*=mix(root,vec3(.935,.935,.905),smoothstep(.30,.71,h))*(1.0+fibre);`);};
  m.customProgramCacheKey=()=> 'jasmine-smooth-corolla-tissue32';return m;
 }
 if(part.kind!=='petal')return previousMaterial(part);
 const {thinMap,...maps}=jasmineMaps('petal',part.source.surfaceVariant||0),m=new T.MeshPhysicalMaterial({...maps,color:0xffffff,roughness:1,normalScale:new T.Vector2(.80,.80),ior:1.36,specularIntensity:.18,envMapIntensity:.35,side:T.FrontSide});
 const uniforms={tulipViewToRest:{value:new T.Matrix3()},tulipLocalField:{value:1},jasmineDepthMatching:{value:1}},cameraToWorld=new T.Matrix3();m.userData.tulipUniforms=uniforms;m.userData.jasmineThinPetal31=true;
 m.onBeforeRender=(_r,_s,c,_g,o)=>{uniforms.tulipViewToRest.value.setFromMatrix4(o.matrixWorld).invert().multiply(cameraToWorld.setFromMatrix4(c.matrixWorld));};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);s.vertexShader=opposite+'attribute vec2 tulipTissue;\nattribute float tulipAmbient;\nattribute float jasmineBackAmbient;\nattribute float jasmineThickness;\nvarying vec2 vTulipTissue;\nvarying float vTulipAmbient;\nvarying float vJasmineBackAmbient;\nvarying float vJasmineThickness;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTulipTissue=tulipTissue;vTulipAmbient=tulipAmbient;vJasmineBackAmbient=jasmineBackAmbient;vJasmineThickness=jasmineThickness;');
  s.vertexShader=s.vertexShader.replace('#include <shadowmap_vertex>',`#include <shadowmap_vertex>
   #if defined(USE_SHADOWMAP) && (NUM_DIR_LIGHT_SHADOWS > 0)
   vec4 otherSkin=worldPosition-vec4(shadowWorldNormal*(jasmineThickness+.000025),0.0);
   #pragma unroll_loop_start
   for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {vJasmineOppositeShadow[i]=directionalShadowMatrix[i]*otherSkin;}
   #pragma unroll_loop_end
   #endif`);
  s.fragmentShader=opposite+'varying vec2 vTulipTissue;\nvarying float vTulipAmbient;\nvarying float vJasmineBackAmbient;\nvarying float vJasmineThickness;\nuniform mat3 tulipViewToRest;\nuniform float tulipLocalField;\nuniform float jasmineDepthMatching;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>',`#include <shadowmap_pars_fragment>
   ${JASMINE_SLAB_GLSL}
   float tulipAreaVisibility(vec3 viewDirection){return 1.0;}
   #if defined(USE_SHADOWMAP)
   float jasmineLiveShadow(sampler2D map,vec2 size,float intensity,float bias,float radius,vec4 coord){
    vec2 delta=vec2(.00055)*coord.w;
    return .40*getShadow(map,size,intensity,bias,radius,coord)+.15*(getShadow(map,size,intensity,bias,radius,coord+vec4(delta.x,0.0,0.0,0.0))+getShadow(map,size,intensity,bias,radius,coord-vec4(delta.x,0.0,0.0,0.0))+getShadow(map,size,intensity,bias,radius,coord+vec4(0.0,delta.y,0.0,0.0))+getShadow(map,size,intensity,bias,radius,coord-vec4(0.0,delta.y,0.0,0.0)));
   }
   float jasmineSeparatedShadow(sampler2D map,vec2 size,float intensity,float bias,float radius,vec4 coord,float localVisibility){
    float original=jasmineLiveShadow(map,size,intensity,bias,radius,coord);
    #if NUM_DIR_LIGHT_SHADOWS > 1
    DirectionalLightShadow outsideSource=directionalLightShadows[1];
    float outside=jasmineLiveShadow(directionalShadowMap[1],outsideSource.shadowMapSize,outsideSource.shadowIntensity,outsideSource.shadowBias,outsideSource.shadowRadius,coord);
    return mix(min(localVisibility,original),min(localVisibility,outside),jasmineDepthMatching);
    #else
    return min(localVisibility,original);
    #endif
   }
   #endif`);
  const original=T.ShaderChunk.lights_fragment_begin,start=original.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'),area=original.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'),env=original.indexOf('#if defined( RE_IndirectDiffuse )',area);if(start<0||env<area)throw Error('Jasmine lighting chunks changed');
  const direct=`#if (NUM_DIR_LIGHTS > 0) && defined(RE_Direct)
   DirectionalLight directionalLight;
   #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
   DirectionalLightShadow directionalLightShadow;
   #endif
   #pragma unroll_loop_start
   for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) { {
    directionalLight=directionalLights[i];getDirectionalLightInfo(directionalLight,directLight);
    float visible=jasmineSourceVisibility(directLight.direction),backVisible=visible;
    #if defined(USE_SHADOWMAP) && (UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS)
    directionalLightShadow=directionalLightShadows[i];
    if(receiveShadow){visible=jasmineSeparatedShadow(directionalShadowMap[i],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,vDirectionalShadowCoord[i],visible);backVisible=jasmineSeparatedShadow(directionalShadowMap[i],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,vJasmineOppositeShadow[i],backVisible);}
    #endif
    vec3 originalColour=directLight.color,beforeDiffuse=reflectedLight.directDiffuse;directLight.color*=visible;
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    reflectedLight.directDiffuse=beforeDiffuse+(reflectedLight.directDiffuse-beforeDiffuse)*jasmineR;
    float backCos=max(0.0,-dot(nonPerturbedNormal,directLight.direction));
    reflectedLight.directDiffuse+=originalColour*BRDF_Lambert(material.diffuseColor*jasmineT)*backCos*backVisible; }
   }
   #pragma unroll_loop_end
   #endif
  `;
  const areaLighting=`#if (NUM_RECT_AREA_LIGHTS > 0) && defined(RE_Direct_RectArea)
   RectAreaLight rectAreaLight;
   #pragma unroll_loop_start
   for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) { {
    rectAreaLight=rectAreaLights[i];vec3 centre=rectAreaLight.position-geometryPosition,U=rectAreaLight.halfWidth*.68,V=rectAreaLight.halfHeight*.68;
    float visibility=.32*tulipAreaVisibility(centre)+.17*(tulipAreaVisibility(centre+U+V)+tulipAreaVisibility(centre+U-V)+tulipAreaVisibility(centre-U+V)+tulipAreaVisibility(centre-U-V));
    vec3 beforeDiffuse=reflectedLight.directDiffuse,beforeSpecular=reflectedLight.directSpecular;
    RE_Direct_RectArea(rectAreaLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    reflectedLight.directDiffuse=beforeDiffuse+(reflectedLight.directDiffuse-beforeDiffuse)*jasmineR*visibility;
    reflectedLight.directSpecular=beforeSpecular+(reflectedLight.directSpecular-beforeSpecular)*visibility;
    vec3 corners[4];corners[0]=rectAreaLight.position+rectAreaLight.halfWidth-rectAreaLight.halfHeight;corners[1]=rectAreaLight.position-rectAreaLight.halfWidth-rectAreaLight.halfHeight;corners[2]=rectAreaLight.position-rectAreaLight.halfWidth+rectAreaLight.halfHeight;corners[3]=rectAreaLight.position+rectAreaLight.halfWidth+rectAreaLight.halfHeight;
    reflectedLight.directDiffuse+=rectAreaLight.color*material.diffuseColor*jasmineT*LTC_Evaluate(-nonPerturbedNormal,geometryViewDir,geometryPosition,mat3(1.0),corners)*visibility; }
   }
   #pragma unroll_loop_end
   #endif
  `;
  let indirect=original.slice(env).replace('getAmbientLightIrradiance( ambientLightColor )','getAmbientLightIrradiance(ambientLightColor)*(jasmineR*frontVisibility+jasmineT*backVisibility)').replace('getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )','(jasmineR*frontVisibility*getHemisphereLightIrradiance(hemisphereLights[i],geometryNormal)+jasmineT*backVisibility*getHemisphereLightIrradiance(hemisphereLights[i],-geometryNormal))');
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',`vec3 jasmineR,jasmineT;jasmineSlab(vJasmineThickness*1000.0,jasmineR,jasmineT);float frontVisibility=clamp(vTulipAmbient,.015,1.0),backVisibility=clamp(vJasmineBackAmbient,.015,1.0);\n`+original.slice(0,start)+direct+areaLighting+indirect);
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_maps>',T.ShaderChunk.lights_fragment_maps.replace('getIBLIrradiance( geometryNormal )','(jasmineR*frontVisibility*getIBLIrradiance(geometryNormal)+jasmineT*backVisibility*getIBLIrradiance(-geometryNormal))'));
  s.fragmentShader=s.fragmentShader.replace('vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;','reflectedLight.indirectSpecular*=frontVisibility;\nvec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;');
  installJasmineVisibility(s,part);
 };m.customProgramCacheKey=()=> 'jasmine-finite-thin-layer-reflect-transmit-v32';return m;
}
