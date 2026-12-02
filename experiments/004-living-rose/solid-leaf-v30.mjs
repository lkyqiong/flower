// Closed geometry, one tissue interaction on entry. Exit faces are skipped, not a second tissue layer.
import * as T from 'three';import {fairLeafEdgeNormals} from './leaf-edge-normals-v27.mjs';
export function fairShellNormals30(array,source){const n=source.leafSurfaceVertexCount;if(source.leafShellPart==='back'&&n) return fairLeafEdgeNormals(array.subarray(0,n*3),source.uvArray.subarray(0,n*2));return fairLeafEdgeNormals(array,source.uvArray);}
export function bindLeafShell30(asset){for(const m of asset.meshes)if(m.leafParent){const parent=asset.meshes.find(s=>s.name===m.leafParent);if(!parent?.leafFlex)throw Error('Leaf shell parent is missing');m.leafFlex=parent.leafFlex;if(parent.contactBinding)m.contactBinding={...parent.contactBinding,parameter:Float32Array.from({length:m.restPosition.length/3},(_,i)=>m.uvArray[i*2+1])};}}
export function applySolidLeaf30(material,source,textures){
 if(source.petal){material.transmissionMap=textures.get('petal30-transmission');material.normalMap=textures.get('petal30-normal');if(!material.transmissionMap||!material.normalMap)throw Error('薄瓣透光纹理未加载');return material;}
 if(!source.leafShellPart)return material;
 material.side=T.FrontSide;material.thickness=0;material.iridescenceThicknessRange=source.leafShellPart==='back'?[31,31]:[30,30];material.userData.volumeLeafBack=source.leafShellPart==='back';material.userData.leafShellVersion=30;return material;
}
