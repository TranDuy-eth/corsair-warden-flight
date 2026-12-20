import * as T from 'three';
import { RUNWAYS, getTerrainHeight, fbm2D } from './fjord-heightfield.js';

const M=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);return o;};
const sm=(c,r=.7,mt=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:mt}),bm=c=>new T.MeshBasicMaterial({color:c});
const B=(w,h,d)=>new T.BoxGeometry(w,h,d),CY=(a,b,h,s=8)=>new T.CylinderGeometry(a,b,h,s),CN=(r,h,s=6)=>new T.ConeGeometry(r,h,s);
function spruceGeo(){
  const parts=[[CY(.3,.48,4.2,5).translate(0,2.1,0),0x422d1f]];
  for(const[r,h,y,c]of[[2.8,6.2,5.5,0x1a3622],[2.2,5.6,8.8,0x22462b],[1.5,4.8,11.8,0x2a5634]])parts.push([CN(r,h).translate(0,y,0),c]);
  const ps=[],nm=[],cl=[],tp=new T.Color();
  for(const[g0,hx]of parts){const g=g0.toNonIndexed(),p=g.attributes.position,n=g.attributes.normal;tp.setHex(hx);for(let i=0;i<p.count;i++){ps.push(p.getX(i),p.getY(i),p.getZ(i));nm.push(n.getX(i),n.getY(i),n.getZ(i));cl.push(tp.r,tp.g,tp.b);}g.dispose();g0.dispose();}
  const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(ps,3));o.setAttribute('normal',new T.Float32BufferAttribute(nm,3));o.setAttribute('color',new T.Float32BufferAttribute(cl,3));return o;
}
export function createCoastalProps(scene){
  const group=new T.Group();scene.add(group);
  const redR=sm(0xb4322a,.66),winM=bm(0xfde68a),st=sm(0x4b5968,.52,.55),cabM=sm(0x7dd3fc,.16);cabM.emissive.setHex(0x38bdf8);cabM.emissiveIntensity=.75;
  for(const[x,y,z]of[[RUNWAYS[0].x-62,RUNWAYS[0].y,RUNWAYS[0].z-14],[RUNWAYS[1].x-16,RUNWAYS[1].y,RUNWAYS[1].z-62]]){
    const t=new T.Group(),s=M(CY(3.2,4.6,25),sm(0xe2e8f0),0,12.5);s.castShadow=true;
    t.add(s,M(CY(5.8,4.6,4.4),cabM,0,26.5),M(CN(6.4,2.4,8),redR,0,29.8));t.position.set(x,y,z);group.add(t);
  }
  const walls=[0xf5efe6,0xe8b954,0xc84b3e,0xdbe4ec].map(c=>sm(c,.78));
  [[-115,-140,.2],[-138,-110,.15],[-108,-185,.3],[-145,-165,-.1],[-125,110,.05],[-152,138,.22],[1740,-1720,1.4],[1785,-1742,1.55],[1830,-1715,1.48],[1695,-1690,1.6],[1905,-1725,1.52],[1950,-1700,1.4]].forEach(([x,z,r],i)=>{
    const y=getTerrainHeight(x,z);if(y<2.5||y>48)return;
    const c=new T.Group(),w=M(B(8.5,5.2,11.5),walls[i%4],0,2.6),rf=M(CN(7.8,4.4,4),redR,0,7.2);
    w.castShadow=w.receiveShadow=rf.castShadow=true;rf.rotation.y=Math.PI/4;rf.scale.set(.95,1,1.24);
    c.add(w,rf,M(B(1.8,1.5,11.7),winM,0,3));c.position.set(x,y-.3,z);c.rotation.y=r;group.add(c);
  });
  const lh=new T.Group(),piv=new T.Group();piv.position.y=24.5;
  piv.add(M(new T.ConeGeometry(16,145,12,1,true).translate(0,-72.5,0).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0xfef08a,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false})));
  lh.add(M(CY(4.2,5.9,23,12),sm(0xf8fafc),0,11.5),M(CY(4.5,4.9,5.4,12),sm(0xdc2626,.58),0,14.5),M(CY(3.3,3.3,3.6,10),bm(0xfef08a),0,24.5),piv);
  lh.position.set(-360,getTerrainHeight(-360,-620)-.5,-620);group.add(lh);
  const br=new T.Group(),dk=M(B(360,3,14),st,0,32);dk.castShadow=dk.receiveShadow=true;br.add(dk);
  for(const p of[-96,96])br.add(M(B(4.5,76,4.5),st,p,38,-6.5),M(B(4.5,76,4.5),st,p,38,6.5),M(B(4.2,3.5,16),st,p,72),M(new T.SphereGeometry(1.1,8,6),bm(0xff2b2b),p,77.5));
  br.position.set(420,0,-950);group.add(br);
  let sd=1337,tr=0;const rd=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967295),pts=[];
  while(pts.length<950&&tr++<14e3){
    const x=(rd()-.5)*8200,z=(rd()-.5)*8200;if((Math.abs(x)<105&&Math.abs(z)<770)||(Math.abs(z+1600)<105&&Math.abs(x-1800)<710))continue;
    const e=getTerrainHeight(x,z);if(e<=4.5||e>=125)continue;
    const hx=getTerrainHeight(x+6,z)-getTerrainHeight(x-6,z),hz=getTerrainHeight(x,z+6)-getTerrainHeight(x,z-6);
    if(12/Math.hypot(hx,12,hz)<=.78||fbm2D(x*.0032,z*.0032,2)<-.14)continue;pts.push([x,e-.2,z,.75+rd()*.75,rd()*6.283]);
  }
  const inst=new T.InstancedMesh(spruceGeo(),sm(0xffffff,.88),pts.length),dm=new T.Object3D();inst.material.vertexColors=true;inst.castShadow=inst.receiveShadow=true;
  pts.forEach(([x,y,z,s,ry],i)=>{dm.position.set(x,y,z);dm.rotation.set(0,ry,0);dm.scale.setScalar(s);dm.updateMatrix();inst.setMatrixAt(i,dm.matrix);});inst.instanceMatrix.needsUpdate=true;group.add(inst);
  const tw=new T.Group(),hl=M(B(9.5,4.2,34),sm(0x1e3a5f,.58),0,1.6),bw=M(CN(6.8,12,4),sm(0xea580c,.52),0,1.8,-21);hl.castShadow=true;bw.rotation.set(-Math.PI/2,Math.PI/4,0);
  const wk=M(new T.RingGeometry(12,24,24),new T.MeshBasicMaterial({color:0xe6f4ff,transparent:true,opacity:.52,side:T.DoubleSide,depthWrite:false}),0,.25,12);wk.rotation.x=-Math.PI/2;wk.scale.set(.95,1.9,1);
  tw.add(hl,bw,M(B(7.2,6.2,11),sm(0xf8fafc,.6),0,6.2,4),M(CY(.25,.35,11,6),st,0,13.5,2),wk);tw.position.set(435,0,-520);tw.rotation.y=.28;group.add(tw);
  const fm=new T.MeshBasicMaterial({color:0xfacc15,transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false}),fr=M(new T.RingGeometry(36,42,36),fm,435,.6,-520);fr.rotation.x=-Math.PI/2;group.add(fr);
  return{group,trawlerPos:tw.position,update(t=0){
    const p=t*.65%1;piv.rotation.y=t*1.15;tw.position.y=Math.sin(t*1.35)*.42;tw.rotation.z=Math.sin(t*1.05)*.04;tw.rotation.x=Math.cos(t*.85)*.03;
    fr.scale.setScalar(.92+p*.38);fm.opacity=Math.max(.18,.92-p*.72);
  }};
}
