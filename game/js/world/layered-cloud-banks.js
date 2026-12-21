import * as T from 'three';

export function createCloudAndRainSystem(scene){
  const group=new T.Group(),topM=new T.MeshStandardMaterial({color:0xfff9ee,emissive:0x6e85a3,emissiveIntensity:.24,roughness:.92}),baseM=new T.MeshStandardMaterial({color:0x7e95b2,emissive:0x2b3b52,emissiveIntensity:.22,roughness:.96}),pG=new T.SphereGeometry(1,14,10);scene.add(group);
  let sd=4207;const rd=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967295);
  const banks=Array.from({length:26},(_,i)=>{
    const cl=new T.Group(),cnt=6+Math.floor(rd()*4);
    for(let p=0;p<cnt;p++){const hi=p>=cnt-3,m=new T.Mesh(pG,hi?topM:baseM),r=hi?38+rd()*34:46+rd()*38,ag=p/cnt*6.283;m.scale.set(r*(1.1+rd()*.35),r*(hi?.82:.48),r*(.95+rd()*.3));m.position.set(hi?(rd()-.5)*65:Math.cos(ag)*58,hi?26+rd()*28:-6+rd()*12,hi?(rd()-.5)*50:Math.sin(ag)*40);cl.add(m);}
    const a=i/26*6.283+rd()*.25,r=950+rd()*2500;cl.position.set(Math.cos(a)*r,540+rd()*240,Math.sin(a)*r);cl.rotation.y=rd()*6.283;group.add(cl);return[cl,4.5+rd()*6.5];
  });
  const wM=new T.MeshBasicMaterial({map:wispTex(),transparent:true,opacity:.38,depthWrite:false,side:T.DoubleSide}),wG=new T.PlaneGeometry(1150,540).rotateX(-1.571);
  const wisps=Array.from({length:12},(_,i)=>{const m=new T.Mesh(wG,wM),a=i/12*6.283,r=1250+rd()*2500,s=.8+rd()*.8;m.position.set(Math.cos(a)*r,940+rd()*210,Math.sin(a)*r);m.rotation.y=rd()*3.14;m.scale.set(s,1,s);group.add(m);return[m,9+rd()*6];});
  const RC=540,dr=Array.from({length:RC},()=>({x:(rd()-.5)*150,y:(rd()-.5)*85,z:(rd()-.5)*150,v:44+rd()*22})),rG=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(RC*6),3));
  const rain=new T.LineSegments(rG,new T.LineBasicMaterial({color:0xdbeafe,transparent:true,opacity:.38}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
  return{group,update(dt,pos,wp){
    const s=Math.min(dt||.016,.08),rn=wp==='squall-rescue-rain'||wp==='alpine_storm'||wp?.rain>0,dk=wp==='dusk-crosswind-ils'||wp==='dusk_ils',w=wp?.wind||(rn?26:dk?18:11),wr=(v,p,h)=>v-p>h?v-2*h:v-p<-h?v+2*h:v;
    topM.color.setHex(rn?0xb4c0ce:dk?0xffd0a0:0xfffaf0);topM.emissive.setHex(rn?0x3e4c5e:dk?0x6e4452:0x607a9c);baseM.color.setHex(rn?0x566475:dk?0x635775:0x7e96b5);baseM.emissive.setHex(rn?0x222c38:dk?0x302940:0x2b3c54);
    wM.color.setHex(rn?0x9ba9ba:dk?0xffcaa0:0xffffff);wM.opacity=rn?.48:.34;const px=pos?.x??0,py=pos?.y??120,pz=pos?.z??0;
    for(const[cl,v]of banks){cl.position.x=wr(cl.position.x+v*w/12*s,px,3900);cl.position.z=wr(cl.position.z,pz,3900);}
    for(const[m,v]of wisps)m.position.x=wr(m.position.x+v*s,px,4200);
    if((rain.visible=Boolean(rn))){const a=rG.attributes.position.array,wx=w*.3;for(let i=0;i<RC;i++){const d=dr[i];d.y-=d.v*s;d.x+=wx*s;if(d.y<-42)d.y+=85;if(d.x>75)d.x-=150;const k=i*6;a[k]=px+d.x;a[k+1]=py+d.y;a[k+2]=pz+d.z;a[k+3]=px+d.x-wx*.05;a[k+4]=py+d.y+2.6;a[k+5]=pz+d.z;}rG.attributes.position.needsUpdate=true;}
  }};
}
function wispTex(){
  const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
  for(const[cx,cy,r,a]of[[128,66,62,.52],[82,74,46,.44],[176,72,48,.42],[112,52,42,.38],[148,54,40,.36]]){
    const g=x.createRadialGradient(cx,cy,r*.1,cx,cy,r);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(.55,`rgba(244,248,255,${a*.55})`);g.addColorStop(1,'rgba(244,248,255,0)');
    x.fillStyle=g;x.beginPath();x.ellipse(cx,cy,r*1.15,r*.65,0,0,6.283);x.fill();
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
