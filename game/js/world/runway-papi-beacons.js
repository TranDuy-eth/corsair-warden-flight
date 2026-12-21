import * as T from 'three';
import { RUNWAYS } from './fjord-heightfield.js';
export function createRunwayAndBeacons(scene){
  const group=new T.Group();scene.add(group);
  const gt=glowTex(),papis=[],strobes=[],gm=bm(0x22ff6e),rm=bm(0xff1e2d),eg=S(.78),apM=sm(0x323942,.9),hbM=sm(0x62707f,.65,.3),hrM=sm(0xb8382e,.62),pdM=sm(0x475569,.92),D2R=57.296,spM=c=>new T.SpriteMaterial({map:gt,color:c,transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending});
  for(const[rwy,a,b,ends]of[[RUNWAYS[0],'36','18',[1]],[RUNWAYS[1],'09','27',[-1,1]]]){
    const Z=rwy.axis==='Z',rg=new T.PlaneGeometry(rwy.width,rwy.len).rotateX(-1.571);if(!Z)rg.rotateY(1.571);
    const rmsh=M(rg,new T.MeshStandardMaterial({map:rwyTex(a,b),roughness:.86,metalness:.04}),rwy.x,rwy.y+.08,rwy.z);rmsh.receiveShadow=true;
    const ap=M(B(68,26,118),apM),hg=new T.Group(),bd=M(B(30,10,42),hbM,0,5),rf=M(new T.CylinderGeometry(15.5,15.5,43,3),hrM,0,14);
    bd.castShadow=bd.receiveShadow=rf.castShadow=true;rf.rotation.set(1.571,0,.524);rf.scale.set(1.15,.65,1);hg.add(bd,rf,M(B(32,12,44),pdM,0,-6));
    if(Z){ap.position.set(rwy.x-66,rwy.y-12.9,rwy.z-70);hg.position.set(rwy.x-78,rwy.y,rwy.z-72);}else{ap.rotation.y=hg.rotation.y=1.571;ap.position.set(rwy.x-70,rwy.y-12.9,rwy.z-66);hg.position.set(rwy.x-72,rwy.y,rwy.z-78);}
    group.add(rmsh,ap,hg);
    for(let i=-3;i<=3;i++){const o=i*rwy.width*.14;group.add(M(eg,gm,Z?rwy.x+o:rwy.x-rwy.len*.5,rwy.y+.55,Z?rwy.z+rwy.len*.5:rwy.z+o),M(eg,rm,Z?rwy.x+o:rwy.x+rwy.len*.5,rwy.y+.55,Z?rwy.z-rwy.len*.5:rwy.z+o));}
    for(const e of ends)papis.push(papiBank(group,rwy,e,gt));
    strobes.push(Array.from({length:6},(_,i)=>{const sM=bm(0xffffff),gM=spM(0xe0f2fe),sp=new T.Sprite(gM),d=rwy.len*.5+(i+1)*48,sx=Z?rwy.x:rwy.x-d,sz=Z?rwy.z+d:rwy.z;sp.scale.set(14,14,1);sp.position.set(sx,rwy.y+1.4,sz);group.add(M(S(1.25),sM,sx,rwy.y+1.2,sz),sp);return[sM,gM];}));
  }
  const rGrp=new T.Group(),rings=[],og=new T.TorusGeometry(28,1.9,10,32),ig=new T.TorusGeometry(24,.55,6,32);group.add(rGrp);
  return{group,update(t=0,st){
    const ai=Math.floor(t*8)%6;for(const s of strobes)s.forEach(([m,g],i)=>{const on=5-i===ai;m.color.setHex(on?0xffffff:0x2b3a4d);g.opacity=on?.98:.12;});
    const px=st?.x??0,py=st?.y??120,pz=st?.z??600;
    for(const b of papis){
      const ins=b.rwy.len*.5-110,tx=b.rwy.axis==='Z'?b.rwy.x:b.rwy.x+b.end*ins,tz=b.rwy.axis==='Z'?b.rwy.z+b.end*ins:b.rwy.z,dt=Math.hypot(px-tx,pz-tz),dg=Math.atan2(Math.max(0,py-b.rwy.y),Math.max(45,dt))*D2R,wn=dg>3.5?4:dg>3.15?3:dg>2.75?2:dg>2.35?1:0,sc=T.MathUtils.clamp(dt/85,10,22);
      b.bulbs.forEach(([m,s,sp],i)=>{const c=i<wn?0xffffff:0xff1a24;m.color.setHex(c);s.color.setHex(c);sp.scale.set(sc,sc,1);});
    }
    if(Array.isArray(st?.waypoints)){
      const wps=st.waypoints,nx=wps.findIndex(w=>!w.passed),pl=1+Math.sin(t*3.4)*.045;
      while(rings.length<wps.length){const om=bm(0xf59e0b),im=new T.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:.72}),g=new T.Group();g.add(new T.Mesh(og,om),new T.Mesh(ig,im));rGrp.add(g);rings.push([g,om,im]);}
      rings.forEach(([g,om,im],i)=>{g.visible=i<wps.length;if(!g.visible)return;const w=wps[i];g.position.set(w.x,w.y,w.z);g.rotation.y=w.yaw||0;om.color.setHex(w.passed?0x22c55e:i===nx?0xffa726:0x38bdf8);im.color.setHex(w.passed?0x86efac:0xfef08a);g.scale.setScalar(w.passed?.92:pl);});
    }
  }};
}
function M(g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);return o;}
function bm(c){return new T.MeshBasicMaterial({color:c});}
function sm(c,r=.7,mt=0){return new T.MeshStandardMaterial({color:c,roughness:r,metalness:mt});}
function B(w,h,d){return new T.BoxGeometry(w,h,d);}
function S(r,w=8,h=6){return new T.SphereGeometry(r,w,h);}
function rwyTex(a,b){
  const c=document.createElement('canvas');c.width=512;c.height=1024;const x=c.getContext('2d'),R=(p,q,w,h)=>x.fillRect(p,q,w,h);
  x.fillStyle='#242932';R(0,0,512,1024);x.fillStyle='rgba(255,255,255,.03)';R(42,0,428,1024);
  x.fillStyle='rgba(10,12,16,.34)';R(184,95,144,150);R(184,779,144,150);x.fillStyle='#e8edf3';R(16,12,12,1000);R(484,12,12,1000);
  for(let k=0;k<8;k++){R(44+k*55,22,30,52);R(44+k*55,950,30,52);}for(let y=178;y<840;y+=64)R(248,y,16,36);
  for(const y of[150,205,780,835]){R(120,y,44,22);R(348,y,44,22);}
  x.save();x.fillStyle='#f8fafc';x.font='bold 62px monospace';x.textAlign='center';x.textBaseline='middle';
  x.fillText(a,256,114);x.translate(256,910);x.rotate(3.1416);x.fillText(b,0,0);x.restore();
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function glowTex(){
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31);
  g.addColorStop(0,'#fff');g.addColorStop(.32,'rgba(255,255,255,.85)');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function papiBank(grp,rwy,end,gt){
  const Z=rwy.axis==='Z',bg=new T.Group(),bulbs=[],hm=sm(0x1b2129,.72),ins=rwy.len*.5-110;
  for(let i=0;i<4;i++){
    const o=(i-1.5)*4.4,c=i<2?0xffffff:0xff1a24,bM=bm(c),gM=new T.SpriteMaterial({map:gt,color:c,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending});
    const h=M(B(3.1,2.2,2.1),hm),l=M(B(2.4,1.65,.45),bM),sp=new T.Sprite(gM);sp.scale.set(12,12,1);
    if(Z){h.position.set(o,1.25,0);l.position.set(o,1.3,end*1.1);sp.position.set(o,1.3,end*1.8);}else{h.rotation.y=l.rotation.y=1.571;h.position.set(0,1.25,o);l.position.set(end*1.1,1.3,o);sp.position.set(end*1.8,1.3,o);}
    bg.add(h,l,sp);bulbs.push([bM,gM,sp]);
  }
  bg.position.set(Z?rwy.x-36:rwy.x+end*ins,rwy.y+.1,Z?rwy.z+end*ins:rwy.z+(end<0?-36:36));grp.add(bg);return{rwy,end,bulbs};
}
