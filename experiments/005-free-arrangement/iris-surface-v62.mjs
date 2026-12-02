import * as T from 'three';
import {irisMaterial as baseMaterial} from './iris-surface-v61.mjs';
export function irisMaterial(part){
 if(part.source.organ==='stigma')return baseMaterial({...part,source:{...part.source,organ:'style'}});
 if(part.kind==='anther')return new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.96,ior:1.38,specularIntensity:.10,envMapIntensity:.30});
 return baseMaterial(part);
}
