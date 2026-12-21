import * as T from 'three';
export function createCockpitFrame(sc){
  const g=new T.Group(),M=mk,B=(w,h,d)=>new T.BoxGeometry(w,h,d),CY=(a,b,h,s=8)=>new T.CylinderGeometry(a,b,h,s),SM=(c,r=.5,m=.3)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}),C=T.Group;sc?.add(g);
  const fr=SM(0x1f2a37,.4,.62),gm=SM(0x28323f,.52,.65),cm=SM(0x111720,.76,.32),sv=SM(0xb5c0cc,.24,.78),or=SM(0xff5a1f,.36,.22),ar=M(new T.TorusGeometry(.56,.013,8,30,3.14),fr,0,.16,-.56);ar.scale.set(1.14,.56,1);g.add(ar,M(CY(.02,.023,.03,12),cm,0,.39,-.53));
  for(const s of[-1,1]){const p=M(CY(.011,.014,.56),fr,s*.49,.06,-.56);p.rotation.set(.24,0,s*.26);g.add(p,M(B(.048,.036,.82),fr,s*.48,-.22,-.28));}
  g.add(M(B(.64,.018,.15),gm,0,-.0705,-.695),M(B(.66,.009,.022),cm,0,-.076,-.622),M(B(.61,.003,.005),sv,0,-.08,-.615));
  const lamps={};[['loc',-.124,'ILS LOC','#22c55e'],['gs',0,'GS CAPT','#38bdf8'],['ice',.124,'ICE WARN','#f59e0b']].forEach(([k,x,l,c])=>{const[m,f]=lamp(l,c);m.position.set(x,-.067,-.61);g.add(m);lamps[k]=f;});
  const pg=new C(),yk=new C(),lv=(x,c)=>{const q=new C();q.position.set(x,-.18,-.53);q.add(M(CY(.005,.005,.076),sv,0,.038),M(CY(.012,.012,.024,10).rotateZ(1.571),c,0,.076));return q;};
  pg.position.set(0,-.194,-.64);pg.add(M(B(.54,.222,.032),SM(0x18212c,.54,.44)));yk.position.set(0,-.325,-.545);yk.add(M(B(.39,.024,.024),cm),M(CY(.02,.022,.09,10).rotateX(1.571),gm,0,0,-.05),M(B(.056,.032,.028),sv,0,0,.008));
  for(const s of[-1,1]){const h=M(new T.CapsuleGeometry(.016,.085,6,10),cm,s*.195,.052);h.rotation.z=s*.16;yk.add(h);}
  const tL=lv(.268,or),pL=lv(.295,SM(0x2563eb,.36,.25)),fL=lv(.322,sv),ns=M(CY(.24,.38,1.15,16).rotateX(1.571),SM(0xf1f4f7,.34,.2),0,-.34,-1.35);ns.scale.set(1.15,.55,1);
  g.add(pg,yk,M(B(.095,.12,.19),cm,.295,-.24,-.53),tL,pL,fL,ns,M(B(.14,.02,1.05),or,0,-.2,-1.35));
  const propDiscs=[-1,1].map(s=>{const d=M(new T.CircleGeometry(.42,20),new T.MeshBasicMaterial({color:0xe2e8f0,transparent:true,opacity:.12,side:2,depthWrite:false}),s*.96,-.19,-1.68);g.add(d);return d;});
  g.userData={panelGroup:pg,throttleLever:tL,propLever:pL,flapLever:fL,yoke:yk,lamps,propDiscs};return{group:g,setVisible:b=>{g.visible=Boolean(b);}};
}
function lamp(lb,hx){const cv=document.createElement('canvas');cv.width=128;cv.height=36;const c=cv.getContext('2d'),tx=new T.CanvasTexture(cv),f=on=>{c.fillStyle=on?hx:'#1e293b';c.fillRect(0,0,128,36);c.strokeStyle='#0f172a';c.lineWidth=4;c.strokeRect(2,2,124,32);c.fillStyle=on?'#050a10':'#64748b';c.font='bold 20px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(lb,64,19);tx.needsUpdate=true;};tx.colorSpace='srgb';f(false);return[new T.Mesh(new T.PlaneGeometry(.078,.02),new T.MeshBasicMaterial({map:tx})),f];}
function mk(g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);return o;}
