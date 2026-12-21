import * as T from 'three';
import { getTerrainHeight, ridgedFBM, noise2D } from './fjord-heightfield.js';
export function createFjordTerrain(scene){
  const g=new T.PlaneGeometry(1e4,1e4,268,268).rotateX(-1.571),p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,getTerrainHeight(p.getX(i),p.getZ(i)));
  paintBiomes(g);
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:.03,flatShading:true});
  const mesh=new T.Mesh(g,m);mesh.receiveShadow=mesh.castShadow=true;scene.add(mesh);
  const sg=new T.RingGeometry(4960,14500,96,8).rotateX(-1.571),sp=sg.attributes.position;
  for(let i=0;i<sp.count;i++){const x=sp.getX(i),z=sp.getZ(i);sp.setY(i,mx(getTerrainHeight(cl(x,-5e3,5e3),cl(z,-5e3,5e3)),Math.max(-22,ridgedFBM(x*.00034,z*.00034,3)*360-42),ss(4960,13800,Math.hypot(x,z))));}
  paintBiomes(sg);const skirtMesh=new T.Mesh(sg,m);skirtMesh.receiveShadow=true;scene.add(skirtMesh);
  return{mesh,skirtMesh};
}
function paintBiomes(geo){
  geo.computeVertexNormals();const p=geo.attributes.position,nm=geo.attributes.normal,c=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),ny=Math.max(0,nm.getY(i)),n=noise2D(x*.0045,z*.0045)*.5+.5,st=Math.sin(y*.13+n*2.6)*.045;
    const wt=ss(2.4,-.5,y),bc=ss(0,2.5,y)*ss(9.5,3.2,y)*ss(.55,.8,ny)*.75,pn=ss(3,12,y)*ss(125,68,y)*ss(.62,.82,ny),tn=ss(78,136,y)*ss(230,170,y)*ss(.58,.8,ny),sn=ss(.58,.74,ny)*ss(185,270,y+(n-.5)*44),bd=ss(.65,.88,Math.sin(y*.095+n*3.1))*sn*.12;
    c[i*3]=cl(mx(mx(mx(mx(mx(.22+n*.08+st*.6,.13+n*.05,pn),.3+n*.07,tn),.4+n*.08,bc),.15,wt),.96-bd,sn),0,1);
    c[i*3+1]=cl(mx(mx(mx(mx(mx(.26+n*.08+st*.55,.33+n*.08,pn),.34+n*.06,tn),.36+n*.06,bc),.19,wt),.98-bd*.6,sn),0,1);
    c[i*3+2]=cl(mx(mx(mx(mx(mx(.33+n*.09+st*.5,.18+n*.04,pn),.24+n*.05,tn),.29+n*.05,bc),.24,wt),1,sn),0,1);
  }
  geo.setAttribute('color',new T.BufferAttribute(c,3));
}
function cl(v,a,b){return v<a?a:v>b?b:v;}
function ss(a,b,x){const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);}
function mx(a,b,t){return a*(1-t)+b*t;}
