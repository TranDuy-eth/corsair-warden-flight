import * as T from 'three';
import { RUNWAYS, getTerrainHeight, fbm2D } from './fjord-heightfield.js';
export function createCoastalProps(scene){
  const g=new T.Group(),M=mk,B=bx,CY=cy,CN=cn,SP=r=>new T.SphereGeometry(r,8,6),sm=(c,r=.7,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}),bm=c=>new T.MeshBasicMaterial({color:c}),mb=(c,o=.56)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:2,depthWrite:false});scene.add(g);
  const rR=sm(0xb4322a,.66),wM=bm(0xfde68a),st=sm(0x4b5968,.52,.55),pd=sm(0x475569,.9),wd=sm(0x6e4f34,.88),cb=sm(0x7dd3fc,.14);cb.emissive.setHex(0x38bdf8);cb.emissiveIntensity=.95;
  [[RUNWAYS[0].x-62,RUNWAYS[0].y,RUNWAYS[0].z-14],[RUNWAYS[1].x-16,RUNWAYS[1].y,RUNWAYS[1].z-62]].forEach(([x,y,z])=>{const t=new T.Group(),s=M(CY(3.2,4.6,25),sm(0xe2e8f0),0,12.5);s.castShadow=true;t.add(M(B(13,26,13),pd,0,-13),s,M(CY(5.8,4.6,4.4),cb,0,26.5),M(CN(6.4,2.4,8),rR,0,29.8),M(CY(6.2,6.2,.6,8),st,0,24.1));t.position.set(x,y,z);g.add(t);});
  const hg=new T.Group(),hb=M(B(18,7.5,24),wd,0,3.75),hr=M(CY(10.5,10.5,25,3),rR,0,9.5);hb.castShadow=hr.castShadow=true;hr.rotation.set(1.571,0,.524);hr.scale.set(1.12,.55,1);hg.add(M(B(20,6,26),pd,0,-2.8),hb,hr,M(B(12,5.2,.5),bm(0x1e293b),0,2.7,12),M(B(18.3,1.2,10),wM,0,4.8));hg.position.set(1352,6.6,-1644);hg.rotation.y=1.571;g.add(hg);
  const wl=[0xf5efe6,0xe8b954,0xc84b3e,0xdbe4ec].map(c=>sm(c,.78));
  [[1280,-1478,.2],[1280,-1452,.1],[1280,-1426,.25],[1306,-1660,1.5],[1306,-1634,1.55],[1332,-1634,1.48],[1332,-1556,1.6],[1306,-1556,1.42],[-404,-648,.3],[-376,-648,.15],[-348,-648,-.2]].forEach(([x,z,r],i)=>{const y=getTerrainHeight(x,z);if(y<2.5||y>48||!flat(x,z))return;const c=new T.Group(),w=M(B(8.5,5.2,11.5),wl[i%4],0,2.6),rf=M(CN(7.8,4.4,4),rR,0,7.2);w.castShadow=rf.castShadow=true;rf.rotation.y=.785;rf.scale.set(.95,1,1.24);c.add(M(B(9,4.5,12),pd,0,-2.1),w,rf,M(B(1.8,1.5,11.7),wM,0,3));c.position.set(x,y,z);c.rotation.y=r;g.add(c);});
  const pr=new T.Group();pr.add(M(B(98,1,10),wd,1257,2.2,-1536),M(B(22,1,22),wd,1208,2.2,-1536));for(let px=1208;px<=1300;px+=18)for(const pz of[-1540,-1532])pr.add(M(CY(.45,.52,9,6),wd,px,-2.2,pz));for(const lx of[1202,1244,1286])pr.add(M(CY(.18,.22,4.2,6),st,lx,4.3,-1531.5),M(SP(.55),bm(0xfef08a),lx,6.5,-1531.5));
  const sockP=new T.Group();sockP.position.set(1395,18.5,-1566);for(let k=0;k<4;k++)sockP.add(M(CY(.88-k*.15,.72-k*.15,1.8,10).rotateZ(1.571),sm(k%2?0xf8fafc:0xff5a1f,.5),1.1+k*1.75));
  const lh=new T.Group(),piv=new T.Group();piv.position.y=24.5;piv.add(M(new T.ConeGeometry(16,145,12,1,true).translate(0,-72.5,0).rotateX(1.571),mb(0xfef08a,.18)));lh.add(M(CY(4.2,5.9,23,12),sm(0xf8fafc),0,11.5),M(CY(4.5,4.9,5.4,12),sm(0xdc2626,.58),0,14.5),M(CY(3.3,3.3,3.6,10),bm(0xfef08a),0,24.5),piv);lh.position.set(-360,getTerrainHeight(-360,-620)-.5,-620);
  const br=new T.Group(),dk=M(B(360,3,14),st,0,32);dk.castShadow=dk.receiveShadow=true;br.add(dk);for(const p of[-96,96])br.add(M(B(4.5,76,4.5),st,p,38,-6.5),M(B(4.5,76,4.5),st,p,38,6.5),M(B(4.2,3.5,16),st,p,72),M(SP(1.1),bm(0xff2b2b),p,77.5));br.position.set(420,0,-950);
  const tw=new T.Group(),hl=M(B(9.5,4.2,34),sm(0x1e3a5f,.58),0,1.6),bw=M(CN(6.8,12,4),sm(0xea580c,.52),0,1.8,-21),wk=M(new T.RingGeometry(12,24,24).rotateX(-1.571),mb(0xe6f4ff),0,.25,12);hl.castShadow=true;bw.rotation.set(-1.571,.785,0);wk.scale.set(.95,1.9,1);
  tw.add(hl,bw,M(B(7.2,6.2,11),sm(0xf8fafc,.6),0,6.2,4),M(CY(.25,.35,11,6),st,0,13.5,2),wk);tw.position.set(435,0,-520);tw.rotation.y=.28;
  const fm=mb(0xfacc15,.9),fr=M(new T.RingGeometry(36,43,36).rotateX(-1.571),fm,435,.6,-520);g.add(pr,M(CY(.22,.28,11),sm(0xf8fafc,.5),1395,13,-1566),sockP,lh,br,buildPines(sm),tw,fr);
  return{group:g,trawlerPos:tw.position,update(t=0){const p=t*.65%1;piv.rotation.y=t*1.15;sockP.rotation.y=.25+Math.sin(t*2.1)*.18;sockP.rotation.z=-.08+Math.sin(t*5.4)*.07;tw.position.y=Math.sin(t*1.35)*.42;tw.rotation.z=Math.sin(t*1.05)*.04;tw.rotation.x=Math.cos(t*.85)*.03;fr.scale.setScalar(.92+p*.38);fm.opacity=Math.max(.22,.92-p*.7);}};
}
function buildPines(sm){
  let sd=1337,tr=0;const rd=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967295),pts=[],G=getTerrainHeight;
  while(pts.length<950&&tr++<15e3){const x=(rd()-.5)*8200,z=(rd()-.5)*8200;if((Math.abs(x)<105&&Math.abs(z)<770)||(Math.abs(z+1600)<105&&Math.abs(x-1800)<710))continue;const e=G(x,z);if(e<=4.5||e>=128||12/Math.hypot(G(x+6,z)-G(x-6,z),12,G(x,z+6)-G(x,z-6))<=.76||fbm2D(x*.0032,z*.0032,2)<-.16)continue;pts.push([x,e-.2,z,.75+rd()*.75,rd()*6.283]);}
  const pg=new T.BufferGeometry(),ps=[],nm=[],cl=[],tp=new T.Color(),A=(k,v)=>pg.setAttribute(k,new T.Float32BufferAttribute(v,3));
  [[cy(.3,.48,4.2,5).translate(0,2.1,0),0x422d1f],[cn(2.8,6.2).translate(0,5.5,0),0x1a3622],[cn(2.2,5.6).translate(0,8.8,0),0x22462b],[cn(1.5,4.8).translate(0,11.8,0),0x2a5634]].forEach(([g0,hx])=>{const ni=g0.toNonIndexed(),p=ni.attributes.position,n=ni.attributes.normal;tp.setHex(hx);for(let i=0;i<p.count;i++){ps.push(p.getX(i),p.getY(i),p.getZ(i));nm.push(n.getX(i),n.getY(i),n.getZ(i));cl.push(tp.r,tp.g,tp.b);}ni.dispose();g0.dispose();});
  A('position',ps);A('normal',nm);A('color',cl);
  const inst=new T.InstancedMesh(pg,sm(0xffffff,.88),pts.length),dm=new T.Object3D();inst.material.vertexColors=true;inst.castShadow=inst.receiveShadow=true;
  pts.forEach(([x,y,z,s,r],i)=>{dm.position.set(x,y,z);dm.rotation.set(0,r,0);dm.scale.setScalar(s);dm.updateMatrix();inst.setMatrixAt(i,dm.matrix);});inst.instanceMatrix.needsUpdate=true;return inst;
}
function flat(x,z){const y=getTerrainHeight(x,z);for(const dx of[-6,0,6])for(const dz of[-6,0,6])if((dx||dz)&&Math.abs(getTerrainHeight(x+dx,z+dz)-y)>=2.2)return false;return true;}
function mk(g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);return o;}
function bx(w,h,d){return new T.BoxGeometry(w,h,d);}
function cy(a,b,h,s=8){return new T.CylinderGeometry(a,b,h,s);}
function cn(r,h,s=6){return new T.ConeGeometry(r,h,s);}
