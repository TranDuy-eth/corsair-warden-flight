import * as T from 'three';
import { RUNWAYS } from './fjord-heightfield.js';

const M=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);return o;};
const bm=c=>new T.MeshBasicMaterial({color:c}),sm=(c,r=.7,mt=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:mt});
const B=(w,h,d)=>new T.BoxGeometry(w,h,d),S=(r,w=8,h=6)=>new T.SphereGeometry(r,w,h);
function rwyTex(a,b){
  const c=document.createElement('canvas');c.width=512;c.height=1024;const x=c.getContext('2d');
  x.fillStyle='#242932';x.fillRect(0,0,512,1024);x.fillStyle='rgba(255,255,255,.03)';x.fillRect(42,0,428,1024);
  x.fillStyle='rgba(10,12,16,.34)';x.fillRect(184,95,144,150);x.fillRect(184,779,144,150);
  x.fillStyle='#e8edf3';x.fillRect(16,12,12,1000);x.fillRect(484,12,12,1000);
  for(let k=0;k<8;k++){x.fillRect(44+k*55,22,30,52);x.fillRect(44+k*55,950,30,52);}
  for(let y=178;y<840;y+=64)x.fillRect(248,y,16,36);
  for(const y of[150,205,780,835]){x.fillRect(120,y,44,22);x.fillRect(348,y,44,22);}
  x.save();x.fillStyle='#f8fafc';x.font='bold 62px monospace';x.textAlign='center';x.textBaseline='middle';
  x.fillText(a,256,114);x.translate(256,910);x.rotate(Math.PI);x.fillText(b,0,0);x.restore();
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function glowTex(){
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,30);
  g.addColorStop(0,'#fff');g.addColorStop(.35,'rgba(255,255,255,.65)');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function papi(grp,rwy,end,gt){
  const Z=rwy.axis==='Z',bg=new T.Group(),bulbs=[],hm=sm(0x1e242c,.72);
  for(let i=0;i<4;i++){
    const o=(i-1.5)*3.8,bM=bm(i<2?0xffffff:0xff2626),gM=new T.SpriteMaterial({map:gt,color:i<2?0xffffff:0xff3333,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending});
    const h=M(B(2.6,1.8,1.8),hm),l=M(B(1.9,1.25,.35),bM),s=new T.Sprite(gM);s.scale.set(7,7,1);
    if(Z){h.position.set(o,1.1,0);l.position.set(o,1.15,end*.95);s.position.set(o,1.15,end*1.4);}
    else{h.rotation.y=l.rotation.y=Math.PI/2;h.position.set(0,1.1,o);l.position.set(end*.95,1.15,o);s.position.set(end*1.4,1.15,o);}
    bg.add(h,l,s);bulbs.push([bM,gM]);
  }
  const ins=rwy.len*.5-110;bg.position.set(Z?rwy.x-36:rwy.x+end*ins,rwy.y+.1,Z?rwy.z+end*ins:rwy.z+(end<0?-35:35));grp.add(bg);return{rwy,end,bulbs};
}
export function createRunwayAndBeacons(scene){
  const group=new T.Group();scene.add(group);
  const gt=glowTex(),papis=[],strobes=[],gm=bm(0x22ff6e),rm=bm(0xff2b3a),eg=S(.65),apM=sm(0x323942,.9),hbM=sm(0x62707f,.65,.3),hrM=sm(0xb8382e,.62);
  for(const[rwy,a,b,ends]of[[RUNWAYS[0],'36','18',[1]],[RUNWAYS[1],'09','27',[-1,1]]]){
    const Z=rwy.axis==='Z',rg=new T.PlaneGeometry(rwy.width,rwy.len).rotateX(-Math.PI/2);if(!Z)rg.rotateY(Math.PI/2);
    const rmsh=M(rg,new T.MeshStandardMaterial({map:rwyTex(a,b),roughness:.86,metalness:.04}),rwy.x,rwy.y+.08,rwy.z);rmsh.receiveShadow=true;group.add(rmsh);
    const ap=M(B(68,.25,118),apM),hg=new T.Group(),bd=M(B(30,10,42),hbM,0,5,0),rf=M(new T.CylinderGeometry(15.5,15.5,43,3),hrM,0,14,0);
    bd.castShadow=bd.receiveShadow=rf.castShadow=true;rf.rotation.set(Math.PI/2,0,Math.PI/6);rf.scale.set(1.15,.65,1);hg.add(bd,rf);
    if(Z){ap.position.set(rwy.x-66,rwy.y+.04,rwy.z-70);hg.position.set(rwy.x-78,rwy.y,rwy.z-72);}else{ap.rotation.y=hg.rotation.y=Math.PI/2;ap.position.set(rwy.x-70,rwy.y+.04,rwy.z-66);hg.position.set(rwy.x-72,rwy.y,rwy.z-78);}
    group.add(ap,hg);
    for(let i=-3;i<=3;i++){const o=i*rwy.width*.14;group.add(M(eg,gm,Z?rwy.x+o:rwy.x-rwy.len*.5,rwy.y+.5,Z?rwy.z+rwy.len*.5:rwy.z+o),M(eg,rm,Z?rwy.x+o:rwy.x+rwy.len*.5,rwy.y+.5,Z?rwy.z-rwy.len*.5:rwy.z+o));}
    for(const e of ends)papis.push(papi(group,rwy,e,gt));
    strobes.push(Array.from({length:6},(_,i)=>{const sM=bm(0xffffff),d=rwy.len*.5+(i+1)*42;group.add(M(S(.95),sM,Z?rwy.x:rwy.x-d,rwy.y+.9,Z?rwy.z+d:rwy.z));return sM;}));
  }
  const rGrp=new T.Group(),rings=[],og=new T.TorusGeometry(28,1.8,10,32),ig=new T.TorusGeometry(24,.5,6,32);group.add(rGrp);
  return{group,update(time,st){
    const t=time||0,ai=Math.floor(t*8)%6;for(const s of strobes)s.forEach((m,i)=>m.color.setHex(5-i===ai?0xffffff:0x263240));
    const px=st?.x??0,py=st?.y??120,pz=st?.z??600;
    for(const b of papis){const ins=b.rwy.len*.5-110,tx=b.rwy.axis==='Z'?b.rwy.x:b.rwy.x+b.end*ins,tz=b.rwy.axis==='Z'?b.rwy.z+b.end*ins:b.rwy.z,deg=Math.atan2(Math.max(0,py-b.rwy.y),Math.max(45,Math.hypot(px-tx,pz-tz)))*57.296,wn=deg>3.5?4:deg>3.15?3:deg>2.75?2:deg>2.35?1:0;b.bulbs.forEach(([m,s],i)=>{const c=i<wn?0xffffff:0xff2626;m.color.setHex(c);s.color.setHex(c);});}
    if(Array.isArray(st?.waypoints)){
      const wps=st.waypoints,nx=wps.findIndex(w=>!w.passed),pl=1+Math.sin(t*3.4)*.045;
      while(rings.length<wps.length){const om=bm(0xf59e0b),im=new T.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:.72}),g=new T.Group();g.add(new T.Mesh(og,om),new T.Mesh(ig,im));rGrp.add(g);rings.push([g,om,im]);}
      rings.forEach(([g,om,im],i)=>{g.visible=i<wps.length;if(!g.visible)return;const w=wps[i];g.position.set(w.x,w.y,w.z);g.rotation.y=w.yaw||0;om.color.setHex(w.passed?0x22c55e:i===nx?0xffa726:0x38bdf8);im.color.setHex(w.passed?0x86efac:0xfef08a);g.scale.setScalar(w.passed?.92:pl);});
    }
  }};
}
