// Stable, receiver-plane-corrected soft PCF for the Calla tissue only. It samples
// the existing directional depth map; the room/ground and other plants retain
// their existing shadows. World scale follows the shared 0.64 m shadow frustum.
export const CALLA_SOFT_SHADOW_GLSL=/* glsl */`
#if defined(USE_SHADOWMAP) && (NUM_DIR_LIGHT_SHADOWS > 0)
vec2 callaDisk(int i,float count){float r=sqrt((float(i)+.5)/count),a=float(i)*2.39996323;return r*vec2(cos(a),sin(a));}
float callaDepth(sampler2D map,vec2 uv){return unpackRGBAToDepth(textureLod(map,uv,0.0));}
float callaCompare(sampler2D map,vec2 uv,float receiver){
 float depth=callaDepth(map,uv);
 #ifdef USE_REVERSED_DEPTH_BUFFER
 return step(depth,receiver);
 #else
 return step(receiver,depth);
 #endif
}
float callaBilinear(sampler2D map,vec2 uv,vec2 size,float receiver){
 vec2 p=uv*size-.5,f=fract(p),a=(floor(p)+.5)/size,texel=1.0/size;
 return mix(mix(callaCompare(map,a,receiver),callaCompare(map,a+vec2(texel.x,0.0),receiver),f.x),mix(callaCompare(map,a+vec2(0.0,texel.y),receiver),callaCompare(map,a+texel,receiver),f.x),f.y);
}
float callaSoftShadow(sampler2D map,vec2 size,float intensity,float bias,vec4 coordinate){
 vec3 p=coordinate.xyz/coordinate.w;p.z+=bias;
 if(any(lessThan(p.xy,vec2(0.0)))||any(greaterThan(p.xy,vec2(1.0)))||p.z>1.0)return 1.0;
 vec3 dx=dFdx(p),dy=dFdy(p);float det=dx.x*dy.y-dx.y*dy.x;
 vec2 slope=abs(det)>1e-12?vec2(dx.z*dy.y-dy.z*dx.y,dy.z*dx.x-dx.z*dy.x)/det:vec2(0.0);
 slope=clamp(slope,vec2(-2.0),vec2(2.0));
 // A fixed 0.9 mm footprint avoids blocker-search discontinuities on the
 // tightly folded sheet. Bilinear comparisons hide discrete tap boundaries.
 float radius=.0009/.64*size.x,sum=0.0;
 for(int j=0;j<16;j++){vec2 off=callaDisk(j,16.0)*radius/size;float receiver=p.z+dot(slope,off)-.00004;
  sum+=callaBilinear(map,p.xy+off,size,receiver);}
 return mix(1.0,sum/16.0,intensity);
}
#endif
`;
