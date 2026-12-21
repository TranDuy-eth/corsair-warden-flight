import * as T from 'three';
export function createControlVfx(ag,sc){
  const sf=ag?.userData?.surfaces||{},N=30,wp=new T.Vector3(),pf=[],pG=new T.SphereGeometry(.75,8,6);
  const tr=(sf.wingTips||[]).map(t=>{const l=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3)),new T.LineBasicMaterial({color:0xf8fafc,transparent:true,opacity:.52,depthWrite:false}));l.frustumCulled=false;sc?.add(l);return[t,l,[]];});
  let air=true,cd=0;
  return{update(st,dt=.016){
    if(!st)return;cd-=dt;sf.flaps?.forEach(f=>f.rotation.x=-(st.flaps||0)*.58);sf.ailerons?.forEach(a=>a.pivot.rotation.x=a.side*(st.aileronInput||0)*.42);
    sf.rudders?.forEach(r=>r.rotation.y=-(st.rudderInput||0)*.38);if(sf.elevator)sf.elevator.rotation.x=-(st.elevatorInput||0)*.35;
    const g=Math.abs(st.gLoad||1),bk=Math.abs(st.roll||0),v=ag.visible&&!st.onGround&&((st.speedKt||0)>88||bk>.18||g>1.25);
    for(const[t,l,h]of tr){l.visible=v;if(!v){h.length=0;continue;}t.getWorldPosition(wp);h.unshift(wp.clone());h.length>N&&h.pop();const a=l.geometry.attributes.position;for(let i=0;i<N;i++){const p=h[Math.min(i,h.length-1)]||wp;a.setXYZ(i,p.x,p.y,p.z);}a.needsUpdate=true;l.material.opacity=T.MathUtils.clamp(((st.speedKt||115)-80)/130+bk*.45+(g-1)*.2,.22,.68);}
    if(sc&&st.onGround&&(air||((st.speedKt||0)>28&&cd<=0))){cd=.14;const c=Math.cos(st.yaw||0),s=Math.sin(st.yaw||0);for(const d of[-2.15,2.15]){const pm=new T.MeshBasicMaterial({color:0xf1f5f9,transparent:true,opacity:.68,depthWrite:false}),m=new T.Mesh(pG,pm);m.position.set(st.x+d*c,Math.max(.4,(st.y||1)-1.2),st.z+d*s);sc.add(m);pf.push([m,pm,0]);}}
    air=!st.onGround;for(let i=pf.length-1;i>=0;i--){const p=pf[i];p[2]+=dt;p[0].position.y+=1.5*dt;p[0].scale.setScalar(1+p[2]*2.8);p[1].opacity=Math.max(0,.68-p[2]*.38);if(p[2]>1.8){sc?.remove(p[0]);pf.splice(i,1);}}
  }};
}
