import * as T from 'three';
import { RUNWAYS } from './fjord-heightfield.js';
export function createRunwayAndBeacons(sc){
  const g=new T.Group(),rg=new T.Group(),gt=glow(),papis=[],strobes=[],rings=[],M=mk,B=bx,BM=c=>new T.MeshBasicMaterial({color:c}),SM=(c,r=.7,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}),spM=(c,o=.95)=>new T.SpriteMaterial({map:gt,color:c,transparent:true,opacity:o,depthWrite:false,blending:2}),SG=r=>new T.SphereGeometry(r,8,6);
  const gm=BM(0x22ff6e),rm=BM(0xff1e2d),am=BM(0xffd56a),wm=BM(0xffffff),eg=SG(.82),cg=SG(.52),og=new T.TorusGeometry(28,1.9,10,32),ig=new T.TorusGeometry(24,.55,6,32);g.add(rg);sc.add(g);
  for(const[rw,a,b,ends]of[[RUNWAYS[0],'36','18',[1]],[RUNWAYS[1],'09','27',[-1,1]]]){
    const Z=rw.axis==='Z',pg=new T.PlaneGeometry(rw.width,rw.len).rotateX(-1.571);if(!Z)pg.rotateY(1.571);
    const ms=M(pg,new T.MeshStandardMaterial({map:rwyTex(a,b),roughness:.86,metalness:.04}),rw.x,rw.y+.08,rw.z),ap=M(B(68,26,118),SM(0x323942,.9)),hg=new T.Group(),bd=M(B(30,10,42),SM(0x62707f,.65,.3),0,5),rf=M(new T.CylinderGeometry(15.5,15.5,43,3),SM(0xb8382e,.62),0,14);
    ms.receiveShadow=bd.castShadow=rf.castShadow=true;rf.rotation.set(1.571,0,.524);rf.scale.set(1.15,.65,1);hg.add(bd,rf,M(B(32,12,44),SM(0x475569,.92),0,-6));
    if(Z){ap.position.set(rw.x-66,rw.y-12.9,rw.z-70);hg.position.set(rw.x-78,rw.y,rw.z-72);}else{ap.rotation.y=hg.rotation.y=1.571;ap.position.set(rw.x-70,rw.y-12.9,rw.z-66);hg.position.set(rw.x-72,rw.y,rw.z-78);}
    g.add(ms,ap,hg);for(let i=-3;i<=3;i++){const o=i*rw.width*.14;g.add(M(eg,gm,Z?rw.x+o:rw.x-rw.len*.5,rw.y+.58,Z?rw.z+rw.len*.5:rw.z+o),M(eg,rm,Z?rw.x+o:rw.x+rw.len*.5,rw.y+.58,Z?rw.z-rw.len*.5:rw.z+o));}
    for(let d=-rw.len*.46;d<=rw.len*.46;d+=110){for(const s of[-1,1]){const x=Z?rw.x+s*(rw.width*.5+1.4):rw.x+d,z=Z?rw.z+d:rw.z+s*(rw.width*.5+1.4),sp=new T.Sprite(spM(0xffd56a,.7));sp.scale.set(6.5,6.5,1);sp.position.set(x,rw.y+.9,z);g.add(M(cg,am,x,rw.y+.6,z),sp);}g.add(M(cg,wm,Z?rw.x:rw.x+d,rw.y+.28,Z?rw.z+d:rw.z));}
    for(const e of ends)papis.push(papiBank(g,rw,e,BM,SM,spM));
    strobes.push(Array.from({length:7},(_,i)=>{const sM=BM(0xffffff),gM=spM(0xe0f2fe),sp=new T.Sprite(gM),d=rw.len*.5+(i+1)*52,x=Z?rw.x:rw.x-d,z=Z?rw.z+d:rw.z;sp.scale.set(16,16,1);sp.position.set(x,rw.y+1.5,z);g.add(M(SG(1.3),sM,x,rw.y+1.2,z),sp);if(i&1)for(const s of[-2,-1,1,2]){const o=s*(i===3?9:5.5),bx2=Z?x+o:x,bz2=Z?z:z+o,bs=new T.Sprite(spM(0xfff1c4,.88));bs.scale.set(9,9,1);bs.position.set(bx2,rw.y+1.3,bz2);g.add(M(cg,am,bx2,rw.y+1,bz2),bs);}return[sM,gM];}));
  }
  return{group:g,update(t=0,st){
    const ai=Math.floor(t*8)%7;strobes.forEach(s=>s.forEach(([m,g2],i)=>{const on=6-i===ai;m.color.setHex(on?0xffffff:0x2b3a4d);g2.opacity=on?.98:.16;}));
    const px=st?.x??0,py=st?.y??120,pz=st?.z??600;
    for(const b of papis){const ins=b.rw.len*.5-110,tx=b.rw.axis==='Z'?b.rw.x:b.rw.x+b.e*ins,tz=b.rw.axis==='Z'?b.rw.z+b.e*ins:b.rw.z,dt=Math.hypot(px-tx,pz-tz),dg=Math.atan2(Math.max(0,py-b.rw.y),Math.max(45,dt))*57.296,wn=dg>3.5?4:dg>3.15?3:dg>2.75?2:dg>2.35?1:0,sc=T.MathUtils.clamp(dt/75,12,24);b.b.forEach(([m,s,sp],i)=>{const c=i<wn?0xffffff:0xff1a24;m.color.setHex(c);s.color.setHex(c);sp.scale.set(sc,sc,1);});}
    if(Array.isArray(st?.waypoints)){const wps=st.waypoints,nx=wps.findIndex(w=>!w.passed),pl=1+Math.sin(t*3.4)*.045;while(rings.length<wps.length){const om=BM(0xf59e0b),im=new T.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:.72}),r2=new T.Group();r2.add(new T.Mesh(og,om),new T.Mesh(ig,im));rg.add(r2);rings.push([r2,om,im]);}rings.forEach(([r2,om,im],i)=>{r2.visible=i<wps.length;if(!r2.visible)return;const w=wps[i];r2.position.set(w.x,w.y,w.z);r2.rotation.y=w.yaw||0;om.color.setHex(w.passed?0x22c55e:i===nx?0xffa726:0x38bdf8);im.color.setHex(w.passed?0x86efac:0xfef08a);r2.scale.setScalar(w.passed?.92:pl);});}
  }};
}
function papiBank(g,rw,e,BM,SM,spM){
  const Z=rw.axis==='Z',bg=new T.Group(),b=[],hm=SM(0x1b2129,.72),ins=rw.len*.5-110;
  for(let i=0;i<4;i++){const o=(i-1.5)*4.5,c=i<2?0xffffff:0xff1a24,bM=BM(c),gM=spM(c,1),sp=new T.Sprite(gM),h=mk(bx(3.2,2.2,2.1),hm),l=mk(bx(2.5,1.7,.45),bM);sp.scale.set(13,13,1);if(Z){h.position.set(o,1.25,0);l.position.set(o,1.3,e*1.1);sp.position.set(o,1.3,e*1.9);}else{h.rotation.y=l.rotation.y=1.571;h.position.set(0,1.25,o);l.position.set(e*1.1,1.3,o);sp.position.set(e*1.9,1.3,o);}bg.add(h,l,sp);b.push([bM,gM,sp]);}
  bg.position.set(Z?rw.x-36:rw.x+e*ins,rw.y+.1,Z?rw.z+e*ins:rw.z+(e<0?-36:36));g.add(bg);return{rw,e,b};
}
function rwyTex(a,b){const c=document.createElement('canvas');c.width=512;c.height=1024;const x=c.getContext('2d'),R=(p,q,w,h)=>x.fillRect(p,q,w,h),F=s=>x.fillStyle=s;F('#242932');R(0,0,512,1024);F('#ffffff08');R(42,0,428,1024);F('#0a0c1057');R(184,95,144,150);R(184,779,144,150);F('#e8edf3');R(16,12,12,1e3);R(484,12,12,1e3);for(let k=0;k<8;k++){R(44+k*55,22,30,52);R(44+k*55,950,30,52);}for(let y=178;y<840;y+=64)R(248,y,16,36);[150,205,780,835].forEach(y=>{R(120,y,44,22);R(348,y,44,22);});x.save();F('#f8fafc');x.font='bold 62px monospace';x.textAlign='center';x.textBaseline='middle';x.fillText(a,256,114);x.translate(256,910);x.rotate(3.14);x.fillText(b,0,0);x.restore();const t=new T.CanvasTexture(c);t.colorSpace='srgb';t.anisotropy=4;return t;}
function glow(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'#fff');g.addColorStop(.34,'#ffffffe0');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace='srgb';return t;}
function mk(g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);return o;}
function bx(w,h,d){return new T.BoxGeometry(w,h,d);}
