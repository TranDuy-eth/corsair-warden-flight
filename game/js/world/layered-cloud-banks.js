import * as T from 'three';

function wispTex(){
  const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
  for(const[cx,cy,r,a]of[[128,66,62,.52],[82,74,46,.44],[176,72,48,.42],[112,52,42,.38],[148,54,40,.36]]){
    const g=x.createRadialGradient(cx,cy,r*.1,cx,cy,r);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(.55,`rgba(244,248,255,${a*.55})`);g.addColorStop(1,'rgba(244,248,255,0)');
    x.fillStyle=g;x.beginPath();x.ellipse(cx,cy,r*1.15,r*.65,0,0,6.283);x.fill();
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
export function createCloudAndRainSystem(scene){
  const group=new T.Group();scene.add(group);
  const cM=new T.MeshStandardMaterial({color:0xf8fbff,emissive:0x4b627f,emissiveIntensity:.26,roughness:.96});
  const pG=new T.IcosahedronGeometry(1,2);let sd=4207;const rd=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967295);
  const banks=Array.from({length:28},(_,i)=>{
    const cl=new T.Group(),n=4+Math.floor(rd()*3);
    for(let p=0;p<n;p++){const m=new T.Mesh(pG,cM);m.scale.set(55+rd()*75,22+rd()*24,48+rd()*62);m.position.set((p-(n-1)*.5)*62+(rd()-.5)*28,(rd()-.3)*18,(rd()-.5)*52);cl.add(m);}
    const a=i/28*6.283+rd()*.3,r=950+rd()*2600;cl.position.set(Math.cos(a)*r,560+rd()*260,Math.sin(a)*r);cl.rotation.y=rd()*3.14;group.add(cl);return[cl,4.5+rd()*6.5];
  });
  const wM=new T.MeshBasicMaterial({map:wispTex(),transparent:true,opacity:.4,depthWrite:false,side:T.DoubleSide});
  const wG=new T.PlaneGeometry(1100,520).rotateX(-Math.PI/2);
  const wisps=Array.from({length:14},(_,i)=>{
    const m=new T.Mesh(wG,wM),a=i/14*6.283,r=1200+rd()*2600,s=.8+rd()*.9;m.position.set(Math.cos(a)*r,920+rd()*220,Math.sin(a)*r);m.rotation.y=rd()*3.14;m.scale.set(s,1,s);group.add(m);return[m,9+rd()*6];
  });
  const RC=560,drops=Array.from({length:RC},()=>({x:(rd()-.5)*150,y:(rd()-.5)*85,z:(rd()-.5)*150,v:44+rd()*22}));
  const rG=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(RC*6),3));
  const rain=new T.LineSegments(rG,new T.LineBasicMaterial({color:0xdbeafe,transparent:true,opacity:.36}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
  return{group,update(dt,pos,wp){
    const s=Math.min(dt||.016,.08),rn=wp==='squall-rescue-rain'||wp==='alpine_storm'||wp?.rain>0,dk=wp==='dusk-crosswind-ils'||wp==='dusk_ils',w=wp?.wind||(rn?26:dk?18:11);
    cM.color.setHex(rn?0x9aa6b5:dk?0xffd2ae:0xfafcff);cM.emissive.setHex(rn?0x364152:dk?0x5c3c4c:0x4b627f);
    wM.color.setHex(rn?0x9ba9ba:dk?0xffcaa0:0xffffff);wM.opacity=rn?.5:.36;
    const px=pos?.x??0,py=pos?.y??120,pz=pos?.z??0,wr=(v,p,h)=>v-p>h?v-2*h:v-p<-h?v+2*h:v;
    for(const[cl,v]of banks){cl.position.x=wr(cl.position.x+v*w/12*s,px,3900);cl.position.z=wr(cl.position.z,pz,3900);}
    for(const[m,v]of wisps)m.position.x=wr(m.position.x+v*s,px,4200);
    rain.visible=Boolean(rn);
    if(rain.visible){const a=rG.attributes.position.array,wx=w*.3;for(let i=0;i<RC;i++){const d=drops[i];d.y-=d.v*s;d.x+=wx*s;if(d.y<-42)d.y+=85;if(d.x>75)d.x-=150;const k=i*6;a[k]=px+d.x;a[k+1]=py+d.y;a[k+2]=pz+d.z;a[k+3]=px+d.x-wx*.05;a[k+4]=py+d.y+2.6;a[k+5]=pz+d.z;}rG.attributes.position.needsUpdate=true;}
  }};
}
