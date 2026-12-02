// Finite thin-tissue lighting adapted from the validated calla layer; coefficients are appearance parameters.
import * as T from 'three';
import {chamomileMaps as sunflowerMaps} from './chamomile-maps-v55.mjs';
import {CHAMOMILE_SLAB_GLSL as SUNFLOWER_SLAB_GLSL} from './chamomile-optics-v51.mjs';
import {SUNFLOWER_SOFT_SHADOW_GLSL} from './sunflower-shadow-v49.mjs';
export function chamomileMaterial(part){
 if(part.kind!=='petal'){
  if(part.kind==='floret'){const m=new T.MeshPhysicalMaterial({color:0xe7e7e7,vertexColors:true,roughness:.93,ior:1.38,specularIntensity:.10,envMapIntensity:.30});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>','#if defined(TONE_MAPPING)\ngl_FragColor.rgb=NeutralToneMapping(gl_FragColor.rgb);\n#endif');};m.customProgramCacheKey=()=> 'chamomile-yellow-florets-v55';return m;}
  return new T.MeshPhysicalMaterial({...sunflowerMaps(part.kind==='leaf'?'leaf':'stem'),color:0xffffff,vertexColors:!!part.geometry.attributes.color,roughness:1,normalScale:new T.Vector2(.5,.5),ior:1.38,specularIntensity:.16,envMapIntensity:.38});
 }
 const {opticalThickness,...maps}=sunflowerMaps('ray'),m=new T.MeshPhysicalMaterial({...maps,color:0xe8e8e2,roughness:1,normalScale:new T.Vector2(.48,.48),ior:1.38,specularIntensity:.11,envMapIntensity:.34,side:T.FrontSide});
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
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.985,.982,.972),vec3(1.008,1.006,1.0),vSunflowerSeed);');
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
 m.customProgramCacheKey=()=> 'chamomile-finite-ray-v55';return m;
}
