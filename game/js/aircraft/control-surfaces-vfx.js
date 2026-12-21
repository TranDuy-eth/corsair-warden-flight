import * as T from 'three';

export function createControlVfx(ag,scene){
  const sf=ag?.userData?.surfaces||{},N=30,wp=new T.Vector3();
  const tr=(sf.wingTips||[]).map(tip=>{
    const l=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3)),new T.LineBasicMaterial({color:0xf8fafc,transparent:true,opacity:.48,depthWrite:false}));
    l.frustumCulled=false;if(scene)scene.add(l);return[tip,l,[]];
  });
  return{update(st){
    if(!st)return;
    sf.flaps?.forEach(f=>f.rotation.x=-(st.flaps||0)*.58);
    sf.ailerons?.forEach(a=>a.pivot.rotation.x=a.side*(st.aileronInput||0)*.42);
    sf.rudders?.forEach(r=>r.rotation.y=-(st.rudderInput||0)*.38);
    if(sf.elevator)sf.elevator.rotation.x=-(st.elevatorInput||0)*.35;
    const g=Math.abs(st.gLoad||1),v=ag.visible&&!st.onGround&&((st.speedKt||0)>92||g>1.35);
    for(const[tip,l,h]of tr){
      l.visible=Boolean(v);if(!v){h.length=0;continue;}
      tip.getWorldPosition(wp);h.unshift(wp.clone());if(h.length>N)h.pop();
      const a=l.geometry.attributes.position;for(let i=0;i<N;i++){const p=h[Math.min(i,h.length-1)]||wp;a.setXYZ(i,p.x,p.y,p.z);}
      a.needsUpdate=true;l.material.opacity=T.MathUtils.clamp(((st.speedKt||120)-85)/130+(g-1)*.18,.2,.62);
    }
  }};
}
