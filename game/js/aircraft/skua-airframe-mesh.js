import * as T from 'three';
export function createSkuaAircraft(sc){
  const g=new T.Group(),C=T.Group,M=mk,B=bx,S=sp,CY=cy,SM=(c,r=.3,m=.2)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}),V=a=>a.map(p=>new T.Vector2(...p)),cl=T.MathUtils.clamp,D=1.571,CP=T.CapsuleGeometry,CN=T.ConeGeometry,CR=T.CircleGeometry,TR=T.TorusGeometry;g.rotation.order='YXZ';sc?.add(g);
  const iv=SM(0xf4f6f8,.28,.22),or=SM(0xff5a1f,.32,.15),nv=SM(0x0f2540,.34,.38),mt=SM(0x262f3b,.32,.72),tr=SM(0x181b20,.86,.08),hl=SM(0x1b2430,.36,.35),vs=SM(0x0b1220,.12,.85),BM=c=>new T.MeshBasicMaterial({color:c});
  const gl=new T.MeshStandardMaterial({color:0x7dd3fc,roughness:.08,metalness:.25,transparent:true,opacity:.44}),pD=new T.MeshBasicMaterial({color:0xe2e8f0,transparent:true,opacity:.26,side:2,depthWrite:false}),pT=new T.MeshBasicMaterial({color:0xfacc15,transparent:true,opacity:.72,side:2,depthWrite:false}),iM=new T.MeshStandardMaterial({color:0xe8f4ff,emissive:0xcde7ff,emissiveIntensity:.35,roughness:.22,transparent:true,opacity:0,depthWrite:false});
  const fG=new T.LatheGeometry(V([[0,-3.3],[.22,-3.1],[.46,-2.5],[.64,-1.55],[.7,-.35],[.64,.9],[.46,1.9],[.2,2.55],[0,2.8]]),20).rotateX(D),fu=M(fG,iv),spn=M(CY(.32,.44,3).rotateX(D),nv,0,.36,.55),can=M(new T.SphereGeometry(.56,16,12,0,6.283,0,1.76),gl,0,.38,-.55),bw=M(new TR(.5,.036,8,18,3.14),nv,0,.42,-.55);fG.scale(.94,1.04,1);fu.castShadow=fu.receiveShadow=true;spn.scale.set(1,.52,1);can.scale.set(.86,.88,2.25);bw.scale.set(.95,.92,1);
  g.add(fu,M(new CN(.35,.78,16).rotateX(-D),nv,0,0,-3.12),spn,M(B(1.36,.22,2.8),or,0,-.05,-.45),M(S(.22),mt,0,-.58,-2.05),can,bw,M(S(.17),hl,0,.58,-.82),M(S(.16),hl,0,.6,-.18),M(B(.22,.09,.12),vs,0,.57,-.94),M(B(.21,.08,.12),vs,0,.59,-.3));
  const iG=foil(1.95,1.72,.13),oG=foil(1.56,5.25,.11),ai=[],fl=[],tp=[];let pI=null;
  for(const s of[-1,1]){
    const ip=new C(),op=new C(),fp=new C(),ap=new C(),im=M(iG,iv),om=M(oG,iv),nav=M(S(.11,8,6),BM(s<0?0xff2233:0x1dff6b),s*5.34,.06,-.34);
    ip.position.set(s*.46,.08,-.35);ip.rotation.z=s*-.065;if(s<0)im.scale.x=om.scale.x=-1;im.castShadow=om.castShadow=true;op.position.set(s*1.68,-.1,0);op.rotation.set(0,s*-.055,s*.1);fp.position.set(s*1.4,-.02,.72);fp.add(M(B(1.9,.05,.36),nv,0,0,.16));ap.position.set(s*3.85,-.01,.68);ap.add(M(B(2.1,.05,.34),or,0,0,.15));
    op.add(om,M(B(2.15,.055,1.38),or,s*3.45,.08,.03),M(B(.45,.06,1.4),nv,s*2.15,.08,.03),M(new CP(.12,.92,6,10).rotateX(D),or,s*5.28,.02,.08),nav,fp,ap);
    if(s<0){pI=M(new CP(.11,4.85,5,10).rotateZ(D),iM,-2.72,.04,-.64);pI.scale.set(1,.58,1.25);op.add(pI);}ip.add(im,op);g.add(ip);tp.push(nav);fl.push(fp);ai.push({pivot:ap,side:s});
  }
  const bG=new T.LatheGeometry(V([[0,-2.55],[.25,-2.4],[.37,-1.85],[.34,-.6],[.28,.85],[.21,2.5],[.15,4.2],[.1,5.15],[0,5.3]]),16).rotateX(D),fnG=foil(1.18,1.75,.09).rotateZ(D),pr=[],rd=[];
  for(const s of[-1,1]){
    const x=s*2.15,bm=M(bG,iv,x,-.04),pG=new C(),fg=new C(),rp=new C();bm.castShadow=true;pG.position.set(x,-.04,-2.58);pG.add(M(new CN(.22,.48,12).rotateX(-D),nv),M(new CR(1.02,22),pD,0,0,-.06),M(new T.RingGeometry(.98,1.11,24),pT,0,0,-.05));
    for(let b=0;b<5;b++){const a=b*1.2566,bl=M(B(.12,1.05,.026),mt,Math.cos(a)*.54,Math.sin(a)*.54,-.06);bl.rotation.set(0,.34,a-D);pG.add(bl);}
    fg.position.set(x,.05,4.7);fg.rotation.z=s*-.14;rp.position.set(0,.85,.58);rp.add(M(B(.06,1.38,.34),or,0,0,.16));fg.add(M(fnG,nv),M(B(.15,.42,1.05),or,0,1.62,.12),rp);g.add(bm,M(CY(.36,.38,.82,14).rotateX(D),or,x,-.04,-2),M(B(.34,.18,.56),mt,x,-.35,-1.85),pG,fg);pr.push([pG,s]);rd.push(rp);
  }
  const hs=M(foil(1.05,4.7,.09),iv,-2.35,1.72,4.92),ep=new C(),ts=M(S(.11,8,6),BM(0xffffff),0,1.84,5.56),ft=new C(),gr=[],ng=new C();hs.castShadow=true;ft.visible=false;ep.position.set(0,1.72,5.42);ep.add(M(B(4.3,.05,.34),or,0,0,.15));ng.position.set(0,-.52,-2.15);ng.add(M(CY(.045,.04,.92,8),iv,0,-.45),M(new TR(.18,.075,8,14).rotateY(D),tr,0,-.92));gr.push([ng,1.52]);
  for(const s of[-1,1]){const mg=new C();mg.position.set(s*2.15,-.32,.35);mg.add(M(CY(.06,.05,1.15,8),iv,0,-.56),M(new TR(.27,.1,8,14).rotateY(D),tr,s*.12,-1.12));g.add(mg);gr.push([mg,-1.52]);ft.add(M(new CP(.28,4.1,6,12).rotateX(D),or,s*1.55,-1.28,-.2),M(CY(.05,.05,.95,6),mt,s*1.55,-.75,-.9),M(CY(.05,.05,.95,6),mt,s*1.55,-.75,.55));}
  g.add(hs,ep,ts,ft,ng);let cur='CW9_SKUA',t=0;
  function setAirframeVariant(id){const k=String(id||'CW9_SKUA').toUpperCase(),sr=k==='SV6_AUK'||k==='CW12_OSPREY',n2=k==='NH12_FULMAR'||k==='CW11_GANNET';cur=k;iv.color.setHex(sr?0xfacc15:n2?0x123052:0xf4f6f8);or.color.setHex(sr?0xdc2626:n2?0xf59e0b:0xff5a1f);nv.color.setHex(sr?0x7f1d1d:k==='CW9B_SHEARWATER'?0x0e7490:0x0f2540);ft.visible=sr;}
  g.userData.surfaces={ailerons:ai,flaps:fl,rudders:rd,elevator:ep,wingTips:tp,portIce:pI};
  return{group:g,setAirframeVariant,setVisible:b=>{g.visible=Boolean(b);},update(st,dt=.016){
    if(!st)return;t+=dt;const v=st.airframeId||st.airframe?.id;if(v&&String(v).toUpperCase()!==cur)setAirframeVariant(v);
    g.position.set(st.x,st.y,st.z);g.rotation.set(st.pitch||0,-(st.yaw||0),-(st.roll||0));pr.forEach(([p,d])=>p.rotation.z+=d*(20+(st.throttle||0)*44+(st.wep?18:0))*dt);
    pD.opacity=cl(.14+(st.throttle||0)*.26,.1,.4);const ic=st.wingIcePct??st.iceZones?.portWing??0;iM.opacity=ic>15?cl((ic-12)/70,.22,.82):0;pI.visible=ic>15;
    const gv=cl(st.gear??0,0,1);gr.forEach(([q,a])=>{q.rotation.x=(1-gv)*a;q.visible=!ft.visible&&gv>.04;});ts.scale.setScalar(Math.sin(t*8)>.82?1.65:.88);
  }};
}
function foil(ch,sp2,th=.12){const s=new T.Shape(),u=[],l=[];for(let i=0;i<=12;i++){const x=(1-Math.cos(i*.2618))*.5,y=5*th*(.2969*x**.5-.126*x-.3516*x*x+.2843*x**3-.1015*x**4),c=.02*(x<.4?(.8*x-x*x)/.16:(.2+.8*x-x*x)/.36),p=(.35-x)*ch;u.push([p,(c+y)*ch]);l.push([p,(c-y)*ch]);}s.moveTo(...u[0]);u.slice(1).forEach(p=>s.lineTo(...p));l.reverse().forEach(p=>s.lineTo(...p));return new T.ExtrudeGeometry(s,{depth:sp2,bevelEnabled:true,bevelThickness:.015,bevelSize:.012,bevelSegments:1}).rotateY(1.571);}
function mk(g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);return o;}
function bx(w,h,d){return new T.BoxGeometry(w,h,d);}
function sp(r,w=10,h=8){return new T.SphereGeometry(r,w,h);}
function cy(a,b,h,s=12){return new T.CylinderGeometry(a,b,h,s);}
