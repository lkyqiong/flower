// Finite thin-tissue lighting adapted from the validated calla layer; coefficients are appearance parameters.
import * as T from 'three';
import {sunflowerMaps} from './sunflower-maps-v50.mjs';
import {SUNFLOWER_SLAB_GLSL} from './sunflower-optics-v49.mjs';
import {SUNFLOWER_SOFT_SHADOW_GLSL} from './sunflower-shadow-v49.mjs';
export function sunflowerMaterial(part){
 if(part.source?.name?.includes('trichomes'))return new T.MeshStandardMaterial({color:0x9eaf79,roughness:.85,envMapIntensity:.35});
 if(part.kind!=='petal'){
  if(part.kind==='floret'||part.kind==='disc')return new T.MeshPhysicalMaterial({color:part.kind==='disc'?0x292515:0xffffff,vertexColors:part.kind==='floret',roughness:.94,ior:1.38,specularIntensity:.14,envMapIntensity:.30});
  const kind=part.kind==='leaf'?'leaf':part.kind==='calyx'?'bract':part.kind==='receptacle'?'receptacle':'stem',m=new T.MeshPhysicalMaterial({...sunflowerMaps(kind),color:0xffffff,roughness:1,normalScale:new T.Vector2(.70,.70),ior:1.38,specularIntensity:kind==='leaf'?.19:.16,envMapIntensity:.36});
  if(kind==='leaf')m.onBeforeCompile=s=>{s.vertexShader='attribute float sunflowerSide;varying float vLeafSide;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLeafSide=sunflowerSide;');s.fragmentShader='varying float vLeafSide;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.0),vec3(1.15,1.10,1.08),step(0.0,vLeafSide));');};
  if(kind==='bract'){
   m.ior=1.43;m.specularIntensity=.27;m.normalScale.set(.72,.72);m.sheen=.12;m.sheenColor.set(0x929f65);m.sheenRoughness=.9;
   m.onBeforeCompile=s=>{s.vertexShader='attribute float sunflowerSeed;attribute float sunflowerSide;attribute float sunflowerAmbient;attribute float sunflowerBackAmbient;varying float vBractSeed;varying float vBractVisibility;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBractSeed=sunflowerSeed;vBractVisibility=mix(sunflowerBackAmbient,sunflowerAmbient,step(0.0,sunflowerSide));');s.fragmentShader='varying float vBractSeed;varying float vBractVisibility;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.83,.88,.80),vec3(1.10,1.035,.93),vBractSeed);');s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse*=mix(.62,1.0,vBractVisibility);reflectedLight.indirectDiffuse*=vBractVisibility;reflectedLight.indirectSpecular*=sqrt(vBractVisibility);');};m.customProgramCacheKey=()=> 'sunflower-imbricate-bract-visibility-v48';
  }
  return m;
 }
 const {opticalThickness,...maps}=sunflowerMaps('ray'),m=new T.MeshPhysicalMaterial({...maps,color:0xdcdcdc,roughness:1,normalScale:new T.Vector2(.80,.80),ior:1.38,specularIntensity:.12,envMapIntensity:.34,side:T.FrontSide});
 m.userData.sunflowerSoftShadow={value:1};m.userData.sunflowerToneMode={value:1};
 m.onBeforeCompile=s=>{
  s.uniforms.sunflowerToneMode=m.userData.sunflowerToneMode;s.fragmentShader='uniform float sunflowerToneMode;\n'+s.fragmentShader;
  s.uniforms.sunflowerSoftMode=m.userData.sunflowerSoftShadow;s.uniforms.sunflowerOpticalTexture={value:opticalThickness};s.fragmentShader='uniform sampler2D sunflowerOpticalTexture;uniform float sunflowerSoftMode;\n'+s.fragmentShader;
  s.vertexShader='attribute float sunflowerSeed;varying float vSunflowerSeed;\nattribute float sunflowerAmbient;\nattribute float sunflowerBackAmbient;\nvarying float vSunflowerAmbient;\nvarying float vSunflowerBackAmbient;\nattribute float sunflowerSide;\nattribute float sunflowerThickness;\nvarying float vSunflowerSide;\nvarying float vSunflowerThickness;\nvarying vec2 vSunflowerUv;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   #ifdef USE_MAP
   vMapUv.x=vMapUv.x*.84+.02+sunflowerSeed*.12;
   #endif
   #ifdef USE_NORMALMAP
   vNormalMapUv.x=vNormalMapUv.x*.84+.02+sunflowerSeed*.12;
   #endif
   #ifdef USE_ROUGHNESSMAP
   vRoughnessMapUv.x=vRoughnessMapUv.x*.84+.02+sunflowerSeed*.12;
   #endif
   vSunflowerSeed=sunflowerSeed;`);
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSunflowerAmbient=sunflowerAmbient;vSunflowerBackAmbient=sunflowerBackAmbient;vSunflowerSide=sunflowerSide;vSunflowerThickness=sunflowerThickness;vSunflowerUv=uv;');
  s.vertexShader=s.vertexShader.replace('#include <shadowmap_vertex>',`#include <shadowmap_vertex>
   #if defined(USE_SHADOWMAP) && (NUM_DIR_LIGHT_SHADOWS > 0)
   #pragma unroll_loop_start
   for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {vDirectionalShadowCoord[i]+=directionalShadowMatrix[i]*vec4(shadowWorldNormal*max(.00009,sunflowerThickness*.85),0.0);}
   #pragma unroll_loop_end
   #endif`);
  s.fragmentShader='varying float vSunflowerSeed;\nvarying float vSunflowerAmbient;\nvarying float vSunflowerBackAmbient;\nvarying float vSunflowerSide;\nvarying float vSunflowerThickness;\nvarying vec2 vSunflowerUv;\n'+s.fragmentShader;
  // Preserve yellow chromaticity with the built-in neutral display transform.
  // The colour study can switch the same linear material back to scene AgX.
  s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>',`
   #if defined(TONE_MAPPING)
   gl_FragColor.rgb=sunflowerToneMode>.5?NeutralToneMapping(gl_FragColor.rgb):toneMapping(gl_FragColor.rgb);
   #endif
  `);
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.975,.945,.90),vec3(1.015,1.025,1.045),vSunflowerSeed);');
  s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>',`#include <shadowmap_pars_fragment>\n${SUNFLOWER_SLAB_GLSL}\n${SUNFLOWER_SOFT_SHADOW_GLSL}`);
  const original=T.ShaderChunk.lights_fragment_begin,start=original.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'),area=original.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'),indirect=original.indexOf('#if defined( RE_IndirectDiffuse )',area);
  if(start<0||area<0||indirect<area)throw Error('Sunflower lighting shader layout changed');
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
    if(receiveShadow){if(sunflowerSoftMode>.5)visible=callaSoftShadow(directionalShadowMap[i],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,vDirectionalShadowCoord[i]);else visible=getShadow(directionalShadowMap[i],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,vDirectionalShadowCoord[i]);}
    #endif
    vec3 source=directLight.color,beforeDiffuse=reflectedLight.directDiffuse;directLight.color*=visible;
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    reflectedLight.directDiffuse=beforeDiffuse+(reflectedLight.directDiffuse-beforeDiffuse)*sunflowerR;
    reflectedLight.directDiffuse+=source*BRDF_Lambert(material.diffuseColor*sunflowerT)*max(0.0,-dot(nonPerturbedNormal,directLight.direction))*visible;
   } }
   #pragma unroll_loop_end
   #endif
  `;
  const areaLighting=`#if (NUM_RECT_AREA_LIGHTS > 0) && defined(RE_Direct_RectArea)
   RectAreaLight rectAreaLight;
   #pragma unroll_loop_start
   for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) { {
    rectAreaLight=rectAreaLights[i];vec3 beforeDiffuse=reflectedLight.directDiffuse,beforeSpecular=reflectedLight.directSpecular;
    RE_Direct_RectArea(rectAreaLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    reflectedLight.directDiffuse=beforeDiffuse+(reflectedLight.directDiffuse-beforeDiffuse)*sunflowerR*pow(clamp(vSunflowerAmbient,0.0,1.0),.80);
    reflectedLight.directSpecular=beforeSpecular+(reflectedLight.directSpecular-beforeSpecular)*pow(clamp(vSunflowerAmbient,0.0,1.0),.80);
    vec3 corners[4];corners[0]=rectAreaLight.position+rectAreaLight.halfWidth-rectAreaLight.halfHeight;corners[1]=rectAreaLight.position-rectAreaLight.halfWidth-rectAreaLight.halfHeight;corners[2]=rectAreaLight.position-rectAreaLight.halfWidth+rectAreaLight.halfHeight;corners[3]=rectAreaLight.position+rectAreaLight.halfWidth+rectAreaLight.halfHeight;
    reflectedLight.directDiffuse+=rectAreaLight.color*material.diffuseColor*sunflowerT*LTC_Evaluate(-nonPerturbedNormal,geometryViewDir,geometryPosition,mat3(1.0),corners)*pow(clamp(vSunflowerBackAmbient,0.0,1.0),.80);
   } }
   #pragma unroll_loop_end
   #endif
  `;
  let ambient=original.slice(indirect).replace('getAmbientLightIrradiance( ambientLightColor )','getAmbientLightIrradiance(ambientLightColor)*(sunflowerR*vSunflowerAmbient+sunflowerT*vSunflowerBackAmbient)').replace('getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )','(sunflowerR*vSunflowerAmbient*getHemisphereLightIrradiance(hemisphereLights[i],geometryNormal)+sunflowerT*vSunflowerBackAmbient*getHemisphereLightIrradiance(hemisphereLights[i],-geometryNormal))');
  const rootVisibility=code=>code.replaceAll('vSunflowerBackAmbient','sunflowerBackVisibility').replaceAll('vSunflowerAmbient','sunflowerFrontVisibility');
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>','vec3 sunflowerR,sunflowerT;float opticalPath=.72+.52*texture2D(sunflowerOpticalTexture,vec2(vSunflowerUv.x*.84+.02+vSunflowerSeed*.12,vSunflowerUv.y)).r;jasmineSlab(vSunflowerThickness*1000.0*opticalPath,sunflowerR,sunflowerT);float tissueSide=step(0.0,vSunflowerSide);float sunflowerFrontVisibility=mix(vSunflowerBackAmbient,vSunflowerAmbient,tissueSide);float sunflowerBackVisibility=mix(vSunflowerAmbient,vSunflowerBackAmbient,tissueSide);\n'+original.slice(0,start)+direct+rootVisibility(areaLighting+ambient));
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_maps>',T.ShaderChunk.lights_fragment_maps.replace('getIBLIrradiance( geometryNormal )','(sunflowerR*sunflowerFrontVisibility*getIBLIrradiance(geometryNormal)+sunflowerT*sunflowerBackVisibility*getIBLIrradiance(-geometryNormal))'));
  s.fragmentShader=s.fragmentShader.replace('vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;','reflectedLight.indirectSpecular*=sunflowerFrontVisibility;\nvec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;');
 };
 m.customProgramCacheKey=()=> 'sunflower-finite-ray-v50';return m;
}
