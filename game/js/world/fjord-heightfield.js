export const RUNWAYS=[
{id:'RWY36',name:'North Sound RWY 36/18',x:0,y:8,z:0,len:900,width:46,headingDeg:0,axis:'Z'},
{id:'RWY09',name:'Harbor Island RWY 09/27',x:1800,y:7.5,z:-1600,len:780,width:44,headingDeg:90,axis:'X'}
];
export function getTerrainHeight(x,z){
  const md=Math.abs(x-(430+(Math.sin(z*.0014)*190+Math.cos(z*.00055)*140)*.55));
  const ed=Math.abs(z+1150-(x-420)*.32+Math.sin(x*.0022)*120);
  const cm=Math.min(ss(cl((md-185)/360,0,1)),ss(cl((ed-140)/320,0,1)));
  const wx=x+fbm2D(x*.0008,z*.0008)*320,wz=z+fbm2D(x*.0008+17.3,z*.0008+9.1)*320;
  let h=ridgedFBM(wx*.00058+3.1,wz*.00058-1.7)*540+ridgedFBM(wx*.0021-5.4,wz*.0021+2.8,3)*82+fbm2D(x*.00022,z*.00022)*120-92;
  h=lp(-48-24*(1-cm),h,cm);
  if(z>470&&Math.abs(x)<300)h=lp(h,Math.min(h,-12),ss(cl((z-470)/180,0,1))*ss(cl(1-Math.abs(x)/300,0,1))*.9);
  const dH=Math.hypot(x-1800,z+1600),dM=Math.hypot(x-1240,z+1520)*.56;
  if(dH<980)h=lp(h,Math.max(h*.34,11.2),ss(cl(1-(dH-440)/460,0,1))*.86);
  if(dM<220&&dH>520)h=lp(h,-26,ss(cl(1-dM/220,0,1))*.75);
  const dC=Math.hypot(x+360,z+620),dK=Math.hypot(x+680,z+1450);
  if(dC<185)h=lp(h,19.5,ss(cl(1-dC/185,0,1)));
  if(dK<420){h=Math.max(h,lp(h,290,ss(cl(1-dK/420,0,1))));if(dK<55)h=lp(h,292,ss(cl(1-(dK-22)/33,0,1)));}
  const bz=Math.abs(z+950),bx=Math.abs(x-420);
  if(bz<140){const wb=ss(cl(1-bz/140,0,1));if(bx<130)h=lp(h,-24,ss(cl(1-bx/130,0,1))*wb);else if(bx>=155&&bx<280)h=lp(h,24,ss(cl(1-Math.abs(bx-210)/70,0,1))*wb);}
  return terrace(x,z,terrace(x,z,h,RUNWAYS[0],36,495),RUNWAYS[1],36,440);
}
export function getRunwaySurfaceInfo(x,z){
  for(const r of RUNWAYS){
    const c=r.axis==='Z'?x-r.x:z-r.z,a=r.axis==='Z'?z-r.z:x-r.x;
    if(Math.abs(c)<=r.width*.5&&Math.abs(a)<=r.len*.5)return{onRunway:true,runway:r,elevation:r.y,centerOffset:c,alongOffset:a};
  }
  return{onRunway:false,runway:null,elevation:getTerrainHeight(x,z),centerOffset:0,alongOffset:0};
}
export function noise2D(x,z){const i=Math.floor(x),j=Math.floor(z),u=ss(x-i),v=ss(z-j);return lp(lp(h2(i,j),h2(i+1,j),u),lp(h2(i,j+1),h2(i+1,j+1),u),v)*2-1;}
export function fbm2D(x,z,o=3){let s=0,a=.5,f=1,k=0;for(;o-->0;a*=.5,f*=2.03){s+=noise2D(x*f,z*f)*a;k+=a;}return s/k;}
export function ridgedFBM(x,z,o=5){
  let s=0,a=.52,f=1,w=1,k=0;
  for(;o-->0;a*=.48,f*=2.08){
    const rx=(x-z)*.7071,rz=(x+z)*.7071;let n=1-Math.abs(noise2D(rx*f,rz*f));
    n=n*n*Math.sqrt(Math.max(0,n))*w;w=cl(n*2.1,.14,1);s+=n*a;k+=a;x=rx;z=rz;
  }return s/k;
}
function cl(v,a,b){return v<a?a:v>b?b:v;}
function lp(a,b,t){return a+(b-a)*t;}
function ss(t){return t*t*(3-2*t);}
function h2(x,z){let n=Math.imul(x,374761393)+Math.imul(z,668265263);n=(n^(n>>>13))*1274126177;return((n^(n>>>16))>>>0)/4294967295;}
function terrace(x,z,h,r,hw,hl){
  const dx=Math.abs(r.axis==='Z'?x-r.x:z-r.z),dz=Math.abs(r.axis==='Z'?z-r.z:x-r.x);
  if(dx<=hw&&dz<=hl)return r.y;
  const eo=Math.max(0,dz-hl),fl=hw+eo*.4;
  const w=(dx<=fl?1:dx<fl+115?1-ss((dx-fl)/115):0)*(dz<=hl?1:dz<hl+260?1-ss((dz-hl)/260):0);
  return w>0?lp(h,dz>hl?Math.min(h,r.y-1.5+eo*.038):r.y,w):h;
}
