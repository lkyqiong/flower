import {CALLA_SOFT_SHADOW_GLSL} from './calla-shadow-v36.mjs';
// Reuse the receiver-plane correction and bilinear depth comparisons. A small
// deterministic blocker search makes the contact edge tight and a separated
// petal's shadow broader. Shadow-camera depth span comes from the shared studio.
// This is an appearance approximation, not tissue-aware transmitted shadowing.
export const SUNFLOWER_SOFT_SHADOW_GLSL=CALLA_SOFT_SHADOW_GLSL
 .replace('float radius=.0009/.64*size.x,sum=0.0;',`
 float separation=0.0,blockers=0.0;
 for(int j=0;j<8;j++){
  vec2 off=callaDisk(j,8.0)*(.0013/.64);
  float receiver=p.z+dot(slope,off)-.00004,depth=callaDepth(map,p.xy+off);
  #ifdef USE_REVERSED_DEPTH_BUFFER
  float gap=depth-receiver;
  #else
  float gap=receiver-depth;
  #endif
  if(gap>.00004){separation+=gap*1.59;blockers+=1.0;}
 }
 float gap=blockers>0.0?separation/blockers:0.0;
 float footprint=clamp(.00048+.14*gap,.00048,.00165);
 float radius=footprint/.64*size.x,sum=0.0;`);
