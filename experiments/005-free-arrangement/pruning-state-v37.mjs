// One pruning rule is shared by rendering and retained-piece extraction.
export function pruningState(template,item,part){let visible=true,clip=null;
 if(part.kind==='stem'&&item.cut>0)clip={threshold:item.cut};
 if(item.cut>0&&part.attachY!=null&&part.attachY<item.cut+.0001)visible=false;
 if(part.kind==='prickle'&&item.cut>0){const p=part.geometry.attributes.position;let high=-Infinity;for(let k=0;k<p.count;k++)high=Math.max(high,p.getY(k));if(high<item.cut+.0001)visible=false;}
 if(part.parent!=null){const cut=item.branchCuts['branch:'+part.parent];if(cut!==undefined){if(part.primary)clip={threshold:cut,axis:'uv',keepAbove:false};else if(part.leafKey&&(template.leafInfo.get(part.leafKey)?.t??0)>cut)visible=false;}}
 if(part.leafKey&&item.branchCuts[part.leafKey]!==undefined){if(part.kind==='rachis')clip={threshold:item.branchCuts[part.leafKey],axis:'uv',keepAbove:false};else visible=false;}
 if(item.removed.includes(part.leafKey))visible=false;
 return{visible,clip};
}
