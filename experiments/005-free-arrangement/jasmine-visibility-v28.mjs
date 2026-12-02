import * as T from 'three';
const fields=new Map();let loading;
export async function preloadJasmineVisibility(){if(loading)return loading;loading=(async()=>{const m=await fetch('assets/jasmine-v28/visibility.json').then(r=>{if(!r.ok)throw Error('Jasmine visibility manifest unavailable');return r.json();}),b=await fetch('assets/jasmine-v28/visibility.bin').then(r=>{if(!r.ok)throw Error('Jasmine visibility atlas unavailable');return r.arrayBuffer();});for(const e of m.parts){const t=new T.DataTexture(new Uint8Array(b.slice(e.offset,e.offset+e.bytes)),m.width,m.height,T.RedFormat,T.UnsignedByteType);t.colorSpace=T.NoColorSpace;t.magFilter=t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.flipY=false;t.unpackAlignment=1;t.needsUpdate=true;fields.set(e.name,{map:t,positionHash:e.positionHash,sx:m.sx,sy:m.sy,naz:m.naz,nlat:m.nlat,width:m.width,height:m.height});}})().catch(e=>{loading=null;throw e;});return loading;}
export function installJasmineVisibility(shader,part){const field=fields.get(part.source.name);if(!field)return;let h=2166136261;const a=part.geometry.attributes.position.array;for(const b of new Uint8Array(a.buffer,a.byteOffset,a.byteLength)){h^=b;h=Math.imul(h,16777619);}if((h>>>0)!==field.positionHash)throw Error('Jasmine atlas geometry mismatch');shader.uniforms.jasmineVisibility={value:field.map};
 const start=shader.fragmentShader.indexOf('float tulipAreaVisibility(vec3 viewDirection){'),end=shader.fragmentShader.indexOf('#if defined(USE_SHADOWMAP)',start);if(start<0||end<0)throw Error('Jasmine visibility shader anchor changed');
 shader.fragmentShader='uniform sampler2D jasmineVisibility;\n'+shader.fragmentShader;
 // Recalculate indices after prepending the sampler declaration.
 const at=shader.fragmentShader.indexOf('float tulipAreaVisibility(vec3 viewDirection){'),to=shader.fragmentShader.indexOf('#if defined(USE_SHADOWMAP)',at);
 shader.fragmentShader=shader.fragmentShader.slice(0,at)+`float jasmineDirectionTap(vec2 block){
  float side=vTulipTissue.x>0.0?0.0:1.0;
  vec2 p=vec2(mod(block.x+${field.naz}.0,${field.naz}.0)*${field.sx+1}.0, (clamp(block.y,0.0,${field.nlat-1}.0)+side*${field.nlat}.0)*${field.sy+1}.0);
  return texture2D(jasmineVisibility,(p+clamp(vMapUv,0.0,1.0)*vec2(${field.sx}.0,${field.sy}.0)+.5)/vec2(${field.width}.0,${field.height}.0)).r;
 }
 float tulipAreaVisibility(vec3 viewDirection){
  vec3 d=normalize(tulipViewToRest*viewDirection);
  vec2 angle=vec2(fract(atan(d.x,d.z)/6.28318530718+1.0)*${field.naz}.0,(clamp(d.y,-1.0,1.0)*.5+.5)*${field.nlat-1}.0),p=floor(angle),f=fract(angle);
  float a=mix(jasmineDirectionTap(p),jasmineDirectionTap(p+vec2(1.0,0.0)),f.x),b=mix(jasmineDirectionTap(p+vec2(0.0,1.0)),jasmineDirectionTap(p+vec2(1.0,1.0)),f.x);
  return mix(1.0,mix(a,b,f.y),tulipLocalField);
 }
 float jasmineSourceVisibility(vec3 direction){
  vec3 d=normalize(direction),u=normalize(cross(d,abs(d.y)>.9?vec3(1.0,0.0,0.0):vec3(0.0,1.0,0.0))),v=cross(d,u);
  return .40*tulipAreaVisibility(d)+.15*(tulipAreaVisibility(d+.11*u)+tulipAreaVisibility(d-.11*u)+tulipAreaVisibility(d+.11*v)+tulipAreaVisibility(d-.11*v));
 }
 `+shader.fragmentShader.slice(to);
 // Keep live scene shadows, adding the local layered visibility lost below a shadow-map texel.
 const key='getDirectionalLightInfo( directionalLight, directLight );';
 if(!shader.fragmentShader.includes(key))throw Error('Jasmine key-light anchor changed');
 shader.fragmentShader=shader.fragmentShader.replace(key,key+'\nfloat jasmineKeyVisibility=jasmineSourceVisibility(directLight.direction);');
 let replaced=false;shader.fragmentShader=shader.fragmentShader.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? tulipSoftShadow\(([^;]+)\) : 1\.0;/,(_,args)=>{replaced=true;return 'directLight.color *= ( directLight.visible && receiveShadow ) ? min(tulipSoftShadow('+args+'),jasmineKeyVisibility) : jasmineKeyVisibility;';});if(!replaced)throw Error('Jasmine directional shadow hook changed');
 shader.fragmentShader=shader.fragmentShader.replace(/tulipVisibility=\(directLight\.visible&&receiveShadow\)\?tulipTissueShadow\(([^;]+)\):vec3\(1\.0\);/,(_,args)=>'tulipVisibility=(directLight.visible&&receiveShadow)?min(tulipTissueShadow('+args+'),vec3(jasmineKeyVisibility)):vec3(jasmineKeyVisibility);');
}
