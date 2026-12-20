import * as T from 'three';
import { getTerrainHeight } from '../world/fjord-heightfield.js';

function chuteTex(){
  const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
  for(let i=0;i<8;i++){x.fillStyle=i%2?'#f8fafc':'#ff5a1f';x.fillRect(i*32,0,32,64);}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
export function createCargoDropSystem(scene){
  const drops=[],splashes=[],crM=new T.MeshStandardMaterial({color:0xff5a1f,roughness:.45}),stM=new T.MeshBasicMaterial({color:0xf8fafc});
  const chM=new T.MeshStandardMaterial({map:chuteTex(),roughness:.65,side:T.DoubleSide}),lnM=new T.LineBasicMaterial({color:0xe2e8f0});
  const sG=new T.RingGeometry(1.4,2.2,24).rotateX(-Math.PI/2),cG=new T.SphereGeometry(2.1,14,10,0,6.283,0,1.63);
  function spawnDrop(x,y,z,w={x:0,z:0}){
    const g=new T.Group(),cr=new T.Mesh(new T.BoxGeometry(1.15,.9,1.15),crM),ch=new T.Group(),rp=[];
    cr.castShadow=true;g.add(cr,new T.Mesh(new T.BoxGeometry(1.2,.22,1.2),stM));
    ch.position.y=3.2;ch.add(new T.Mesh(cG,chM));
    for(let i=0;i<4;i++){const a=i*Math.PI*.5;rp.push(new T.Vector3(0,-2.75,0),new T.Vector3(Math.cos(a)*1.95,0,Math.sin(a)*1.95));}
    ch.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(rp),lnM));ch.scale.setScalar(.18);g.add(ch);g.position.set(x,y-1.2,z);scene.add(g);
    drops.push({g,ch,vx:(w.x||0)*.5,vz:(w.z||0)*.5,vy:-3.2,age:0,ok:false});
  }
  function update(dt){
    const s=Math.min(dt||.016,.08);
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i];d.age+=s;
      if(!d.ok){
        d.ch.scale.setScalar(T.MathUtils.clamp(d.age*1.8,.18,1));d.vy=Math.max(-7.5,d.vy-3.14*s);
        d.g.position.set(d.g.position.x+d.vx*s,d.g.position.y+d.vy*s,d.g.position.z+d.vz*s);d.g.rotation.z=Math.sin(d.age*3.1)*.16;
        const gy=Math.max(0,getTerrainHeight(d.g.position.x,d.g.position.z));
        if(d.g.position.y<=gy+.45){
          d.g.position.y=gy+.45;d.g.rotation.z=0;d.ch.visible=false;d.ok=true;
          const m=new T.MeshBasicMaterial({color:0xe6f6ff,transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false}),r=new T.Mesh(sG,m);
          r.position.set(d.g.position.x,gy+.35,d.g.position.z);scene.add(r);splashes.push([r,m,0]);
        }
      }
      if(d.age>22){scene.remove(d.g);drops.splice(i,1);}
    }
    for(let i=splashes.length-1;i>=0;i--){const sp=splashes[i];sp[2]+=s;sp[0].scale.setScalar(1+sp[2]*6.5);sp[1].opacity=Math.max(0,.85-sp[2]*.55);if(sp[2]>1.6){scene.remove(sp[0]);splashes.splice(i,1);}}
  }
  return{spawnDrop,update,clearDrops(){while(drops.length)scene.remove(drops.pop().g);while(splashes.length)scene.remove(splashes.pop()[0]);}};
}
