import * as T from 'three';

export function createSkuaAircraft(scene){
  const group=new T.Group();group.rotation.order='YXZ';if(scene)scene.add(group);
  const iv=sm(0xf4f6f8,.28,.22),or=sm(0xff5a1f,.32,.15),nv=sm(0x0f2540,.34,.38),mt=sm(0x262f3b,.32,.72),tr=sm(0x181b20,.86,.08);
  const hl=sm(0x1b2430,.36,.35),vs=sm(0x0b1220,.12,.85);
  const gl=new T.MeshStandardMaterial({color:0x7dd3fc,roughness:.08,metalness:.25,transparent:true,opacity:.44});
  const pD=new T.MeshBasicMaterial({color:0xe2e8f0,transparent:true,opacity:.24,side:T.DoubleSide,depthWrite:false});
  const fG=new T.LatheGeometry([[0,-3.3],[.22,-3.1],[.46,-2.5],[.64,-1.55],[.7,-.35],[.64,.9],[.46,1.9],[.2,2.55],[0,2.8]].map(p=>new T.Vector2(...p)),20).rotateX(Math.PI/2);fG.scale(.94,1.04,1);
  const fu=M(fG,iv),spn=M(CY(.32,.44,3).rotateX(Math.PI/2),nv,0,.36,.55),can=M(new T.SphereGeometry(.56,16,12,0,6.283,0,1.76),gl,0,.38,-.55),bw=M(new T.TorusGeometry(.5,.036,8,18,Math.PI),nv,0,.42,-.55);
  fu.castShadow=fu.receiveShadow=true;spn.scale.set(1,.52,1);can.scale.set(.86,.88,2.25);bw.scale.set(.95,.92,1);
  const p1=M(S(.17),hl,0,.58,-.82),p2=M(S(.16),hl,0,.60,-.18),v1=M(B(.22,.09,.12),vs,0,.57,-.94),v2=M(B(.21,.08,.12),vs,0,.59,-.30);
  group.add(fu,M(new T.ConeGeometry(.35,.78,16).rotateX(-1.571),nv,0,0,-3.12),spn,M(B(1.36,.22,2.8),or,0,-.05,-.45),M(S(.22),mt,0,-.58,-2.05),can,bw,p1,p2,v1,v2);
  const iG=foil(1.95,1.72,.13),oG=foil(1.56,5.25,.11),ailerons=[],flaps=[],tips=[],C=T.Group,cl=T.MathUtils.clamp;
  for(const s of[-1,1]){
    const ip=new C(),op=new C(),fp=new C(),ap=new C(),im=M(iG,iv),om=M(oG,iv);
    ip.position.set(s*.46,.08,-.35);ip.rotation.z=s*-.065;if(s<0)im.scale.x=om.scale.x=-1;im.castShadow=im.receiveShadow=om.castShadow=om.receiveShadow=true;
    op.position.set(s*1.68,-.1,0);op.rotation.set(0,s*-.055,s*.1);fp.position.set(s*1.4,-.02,.72);fp.add(M(B(1.9,.05,.36),nv,0,0,.16));ap.position.set(s*3.85,-.01,.68);ap.add(M(B(2.1,.05,.34),or,0,0,.15));
    const nav=M(S(.09,8,6),new T.MeshBasicMaterial({color:s<0?0xff2b3a:0x22ff6e}),s*5.34,.06,-.34);
    op.add(om,M(B(2.15,.055,1.38),or,s*3.45,.08,.03),M(B(.45,.06,1.4),nv,s*2.15,.08,.03),M(new T.CapsuleGeometry(.12,.92,6,10).rotateX(1.571),or,s*5.28,.02,.08),nav,fp,ap);
    ip.add(im,op);group.add(ip);tips.push(nav);flaps.push(fp);ailerons.push({pivot:ap,side:s});
  }
  const bG=new T.LatheGeometry([[0,-2.55],[.25,-2.4],[.37,-1.85],[.34,-.6],[.28,.85],[.21,2.5],[.15,4.2],[.1,5.15],[0,5.3]].map(p=>new T.Vector2(...p)),16).rotateX(1.571);
  const fnG=foil(1.18,1.75,.09).rotateZ(1.571),props=[],rudders=[];
  for(const s of[-1,1]){
    const bx=s*2.15,bm=M(bG,iv,bx,-.04),pG=new C(),fg=new C(),rp=new C();bm.castShadow=true;
    pG.position.set(bx,-.04,-2.58);pG.add(M(new T.ConeGeometry(.22,.48,12).rotateX(-1.571),nv),M(new T.CircleGeometry(1.08,20),pD,0,0,-.06));
    for(let b=0;b<5;b++){const a=b*1.2566,bl=M(B(.12,1.05,.026),mt,Math.cos(a)*.54,Math.sin(a)*.54,-.06);bl.rotation.set(0,.34,a-1.571);pG.add(bl);}
    fg.position.set(bx,.05,4.7);fg.rotation.z=s*-.14;rp.position.set(0,.85,.58);rp.add(M(B(.06,1.38,.34),or,0,0,.16));fg.add(M(fnG,nv),M(B(.15,.42,1.05),or,0,1.62,.12),rp);
    group.add(bm,M(CY(.36,.38,.82,14).rotateX(1.571),or,bx,-.04,-2),M(B(.34,.18,.56),mt,bx,-.35,-1.85),pG,fg);props.push([pG,s]);rudders.push(rp);
  }
  const hs=M(foil(1.05,4.7,.09),iv,-2.35,1.72,4.92),ep=new C(),ts=M(S(.1,8,6),new T.MeshBasicMaterial({color:0xffffff}),0,1.84,5.56);hs.castShadow=true;
  ep.position.set(0,1.72,5.42);ep.add(M(B(4.3,.05,.34),or,0,0,.15));group.add(hs,ep,ts);
  const gears=[],ng=new C();ng.position.set(0,-.52,-2.15);ng.add(M(CY(.045,.04,.92,8),iv,0,-.45),M(new T.TorusGeometry(.18,.075,8,14).rotateY(1.571),tr,0,-.92));group.add(ng);gears.push([ng,1.52]);
  for(const s of[-1,1]){const mg=new C();mg.position.set(s*2.15,-.32,.35);mg.add(M(CY(.06,.05,1.15,8),iv,0,-.56),M(new T.TorusGeometry(.27,.1,8,14).rotateY(1.571),tr,s*.12,-1.12));group.add(mg);gears.push([mg,-1.52]);}
  group.userData.surfaces={ailerons,flaps,rudders,elevator:ep,wingTips:tips};let t=0;
  return{group,setVisible:b=>{group.visible=Boolean(b);},update(st,dt=.016){
    if(!st)return;t+=dt;group.position.set(st.x,st.y,st.z);group.rotation.set(st.pitch||0,-(st.yaw||0),-(st.roll||0));
    const rpm=20+(st.throttle||0)*44+(st.wep?18:0);for(const[p,d]of props)p.rotation.z+=d*rpm*dt;pD.opacity=cl(.12+(st.throttle||0)*.24,.1,.38);
    const gv=cl(st.gear??0,0,1);for(const[gp,a]of gears){gp.rotation.x=(1-gv)*a;gp.visible=gv>.04;}ts.scale.setScalar(Math.sin(t*8)>.84?1.5:.85);
  }};
}
function M(g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);return o;}
function sm(c,r=.3,mt=.2){return new T.MeshStandardMaterial({color:c,roughness:r,metalness:mt});}
function B(w,h,d){return new T.BoxGeometry(w,h,d);}
function S(r,w=10,h=8){return new T.SphereGeometry(r,w,h);}
function CY(a,b,h,s=12){return new T.CylinderGeometry(a,b,h,s);}
function foil(ch,sp,th=.12){
  const s=new T.Shape(),u=[],l=[];
  for(let i=0;i<=12;i++){
    const xc=.5*(1-Math.cos(i/12*Math.PI)),yt=5*th*(.2969*Math.sqrt(xc)-.126*xc-.3516*xc*xc+.2843*xc**3-.1015*xc**4);
    const yc=.02*(xc<.4?(.8*xc-xc*xc)/.16:(.2+.8*xc-xc*xc)/.36),x=(.35-xc)*ch;u.push([x,(yc+yt)*ch]);l.push([x,(yc-yt)*ch]);
  }
  s.moveTo(...u[0]);for(let i=1;i<u.length;i++)s.lineTo(...u[i]);for(let i=l.length-1;i>=0;i--)s.lineTo(...l[i]);s.closePath();
  return new T.ExtrudeGeometry(s,{depth:sp,bevelEnabled:true,bevelThickness:.015,bevelSize:.012,bevelSegments:1}).rotateY(Math.PI/2);
}
