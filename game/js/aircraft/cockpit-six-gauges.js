import * as T from 'three';
export function createCockpitSixGauges(cg){
  const cl=T.MathUtils.clamp,h=cg?.userData?.panelGroup||cg,fg=new T.CircleGeometry(.04,26),bg=new T.TorusGeometry(.0425,.0045,8,26),bm=new T.MeshStandardMaterial({color:0xb6c2cf,metalness:.86,roughness:.24}),rg=new T.TorusGeometry(.0455,.0022,6,26),rm=new T.MeshStandardMaterial({color:0x0c1118,metalness:.5,roughness:.5}),d={};
  for(const[k,x,y,l]of[['asi',-.124,.052,'ASI KT'],['adi',0,.052,'ADI'],['alt',.124,.052,'ALT M'],['slip',-.124,-.052,'TURN/SLIP'],['hsi',0,-.052,'HSI/ILS'],['eng',.124,-.052,'RPM/FUEL']]){
    const cv=document.createElement('canvas');cv.width=cv.height=256;const t=new T.CanvasTexture(cv);t.colorSpace='srgb';
    const f=new T.Mesh(fg,new T.MeshBasicMaterial({map:t})),b=new T.Mesh(bg,bm),r=new T.Mesh(rg,rm);f.position.set(x,y,.019);b.position.set(x,y,.021);r.position.set(x,y,.018);h.add(r,f,b);d[k]={c:cv.getContext('2d'),t,l};
  }
  let tm=0;
  return{update(st){
    if(!st)return;tm+=.016;const u=cg?.userData,on=!!st.ilsActive,kt=cl(st.speedKt??0,0,260),al=Math.max(0,st.altitudeM??st.y??0),rp=cl((st.throttle??0)*(st.wep?115:100),0,120),fl=cl(st.fuelPct??0,0,100),rl=st.roll||0;
    if(u){u.throttleLever&&(u.throttleLever.rotation.x=.45-(st.throttle??.5)*.9);u.propLever&&(u.propLever.rotation.x=.28-(st.wep?.45:.22));u.flapLever&&(u.flapLever.rotation.x=.35-(st.flaps??0)*.7);if(u.yoke){u.yoke.rotation.z=cl(-rl*.65,-.55,.55);u.yoke.position.z=-.545+cl((st.pitch||0)*.04,-.016,.016);}if(u.lamps){u.lamps.loc(on&&Math.abs(st.ilsLoc??0)<.45);u.lamps.gs(on&&Math.abs(st.ilsGs??0)<.45);u.lamps.ice((st.wingIcePct??st.iceZones?.portWing??0)>15);}u.propDiscs?.forEach(p=>p.material.opacity=.08+(st.throttle||0)*.08+Math.sin(tm*28)*.02);}
    let g=d.asi,c=g.c,U=t=>t.needsUpdate=true;dial(c,g.l);c.lineWidth=9;[['#22c55e',-2.04,.47],['#facc15',.47,1.41],['#ef4444',1.41,2.04]].forEach(([k,a,b])=>{c.strokeStyle=k;ar(c,102,a,b);});ticks(c,-2.356,4.712,6,12);needle(c,-2.356+kt/260*4.712,92);lb(c,kt|0,190,'#38bdf8',28);U(g.t);
    g=d.adi;c=g.c;c.clearRect(0,0,256,256);c.save();c.beginPath();c.arc(128,128,114,0,6.283);c.clip();c.translate(128,128);c.rotate(rl);const po=cl((st.pitch||0)*165,-85,85);c.fillStyle='#0284c7';c.fillRect(-160,-180+po,320,180);c.fillStyle='#78350f';c.fillRect(-160,po,320,180);c.strokeStyle='#f8fafc';c.lineWidth=4;ln(c,-140,po,140,po);c.lineWidth=2;[-50,-25,25,50].forEach(o=>ln(c,-24,po+o,24,po+o));c.restore();c.strokeStyle='#facc15';c.lineWidth=6;ln(c,82,128,114,128);ln(c,142,128,174,128);ln(c,114,128,128,140);ln(c,128,140,142,128);c.strokeStyle='#475569';ar(c,114,0,6.283);U(g.t);
    g=d.alt;c=g.c;dial(c,g.l);ticks(c,0,6.283,10,20);needle(c,(al%1e4)/1e4*6.283,60,'#f59e0b',7);needle(c,al%1e3/1e3*6.283,94);lb(c,(al|0)+'m',190,'#fef08a');U(g.t);
    g=d.slip;c=g.c;dial(c,g.l);c.save();c.translate(128,120);c.rotate(cl(rl*.7,-.65,.65));c.strokeStyle='#f8fafc';c.lineWidth=6;ln(c,-58,0,58,0);ln(c,0,0,0,-18);ln(c,-16,-12,16,-12);c.restore();c.strokeStyle='#94a3b8';c.lineWidth=2;c.strokeRect(74,168,108,24);c.fillStyle='#facc15';c.beginPath();c.arc(128+cl((st.rudderInput||0)*34+rl*14,-40,40),180,9,0,6.283);c.fill();U(g.t);
    g=d.hsi;c=g.c;dial(c,g.l);c.strokeStyle='#334155';c.lineWidth=2;ar(c,74,0,6.283);const lc=cl(st.ilsLoc??0,-1,1),gs=cl(st.ilsGs??0,-1,1);c.strokeStyle=on?'#e879f9':'#38bdf8';c.lineWidth=5;ln(c,128+lc*52,78,128+lc*52,170);ln(c,78,128+gs*42,178,128+gs*42);lb(c,String(((st.yaw||0)*57.296+360)%360|0).padStart(3,'0')+'°',210,'#38bdf8');U(g.t);
    g=d.eng;c=g.c;dial(c,g.l);ticks(c,-2.356,4.712,6,12);needle(c,-2.356+rp/120*4.712,88,st.wep?'#f59e0b':'#38bdf8');c.strokeStyle=fl<20?'#ef4444':'#22c55e';c.lineWidth=10;ar(c,62,2.356,2.356+fl/100*4.712);lb(c,st.stallWarn?'STALL':'F '+(fl|0)+'%',194,st.stallWarn?'#ef4444':'#f8fafc',20);U(g.t);
  }};
}
function dial(c,l){c.clearRect(0,0,256,256);c.fillStyle='#070f18';c.beginPath();c.arc(128,128,118,0,6.283);c.fill();c.strokeStyle='#334155';c.lineWidth=4;c.stroke();lb(c,l,70,'#94a3b8',17);}
function ticks(c,s,w,j,n){for(let i=0;i<=n;i++){const a=s+i/n*w,m=i%Math.max(1,n/j|0)<1,r=m?94:102;c.strokeStyle=m?'#e2e8f0':'#64748b';c.lineWidth=m?3.5:2;ln(c,128+Math.sin(a)*r,128-Math.cos(a)*r,128+Math.sin(a)*112,128-Math.cos(a)*112);}}
function needle(c,a,l,k='#f8fafc',w=5){c.save();c.translate(128,128);c.rotate(a);c.strokeStyle=k;c.lineWidth=w;c.lineCap='round';ln(c,0,16,0,-l);c.restore();c.fillStyle='#cbd5e1';c.beginPath();c.arc(128,128,8,0,6.283);c.fill();}
function ln(c,x,y,p,q){c.beginPath();c.moveTo(x,y);c.lineTo(p,q);c.stroke();}
function ar(c,r,a,b){c.beginPath();c.arc(128,128,r,a,b);c.stroke();}
function lb(c,t,y,k,z=24){c.fillStyle=k;c.font=`bold ${z}px monospace`;c.textAlign='center';c.fillText(t,128,y);}
