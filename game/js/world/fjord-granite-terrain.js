import * as T from 'three';
import { getTerrainHeight, ridgedFBM, noise2D } from './fjord-heightfield.js';
export function createFjordTerrain(scene){
  const g=new T.PlaneGeometry(1e4,1e4,196,196).rotateX(-Math.PI/2),p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,getTerrainHeight(p.getX(i),p.getZ(i)));
  paintTerrain(g);
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:.03,flatShading:true});
  const mesh=new T.Mesh(g,m);mesh.receiveShadow=mesh.castShadow=true;scene.add(mesh);
  const sg=new T.RingGeometry(4960,14500,84,6).rotateX(-Math.PI/2),sp=sg.attributes.position;
  for(let i=0;i<sp.count;i++){
    const x=sp.getX(i),z=sp.getZ(i),t=ss(4960,13800,Math.hypot(x,z));
    sp.setY(i,mx(getTerrainHeight(cl(x,-5e3,5e3),cl(z,-5e3,5e3)),Math.max(-22,ridgedFBM(x*.00034,z*.00034,3)*340-45),t));
  }
  paintTerrain(sg);const skirtMesh=new T.Mesh(sg,m);skirtMesh.receiveShadow=true;scene.add(skirtMesh);
  return{mesh,skirtMesh};
}
function cl(v,a,b){return v<a?a:v>b?b:v;}
function ss(a,b,x){const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);}
function mx(a,b,t){return a*(1-t)+b*t;}
function paintTerrain(geo){
  geo.computeVertexNormals();
  const p=geo.attributes.position,nm=geo.attributes.normal,c=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),ny=Math.max(0,nm.getY(i)),n=noise2D(x*.0042,z*.0042)*.5+.5,st=Math.sin(y*.11+n*2.4)*.04;
    const wt=ss(4.2,.8,y),pn=ss(2,10,y)*ss(115,65,y)*ss(.62,.82,ny),tn=ss(70,130,y)*ss(225,165,y)*ss(.6,.8,ny),sn=ss(.62,.76,ny)*ss(195,285,y+(n-.5)*42);
    const sh=ss(1.2,5.5,y)*ss(14,7.5,y)*(1-wt)*.22;
    let r=mx(.21+n*.08+st*.6,.14+n*.05,pn),g=mx(.25+n*.08+st*.55,.32+n*.08,pn),b=mx(.32+n*.09+st*.5,.18+n*.04,pn);
    r=mx(mx(mx(mx(r,.29+n*.07,tn),.34,sh),.12,wt),.95,sn);
    g=mx(mx(mx(mx(g,.33+n*.06,tn),.32,sh),.15,wt),.97,sn);
    b=mx(mx(mx(mx(b,.24+n*.05,tn),.28,sh),.20,wt),1.0,sn);
    c[i*3]=cl(r,0,1);c[i*3+1]=cl(g,0,1);c[i*3+2]=cl(b,0,1);
  }
  geo.setAttribute('color',new T.BufferAttribute(c,3));
}
