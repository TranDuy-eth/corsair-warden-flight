import * as T from 'three';

export function createCockpitSixGauges(cg){
  const cl=T.MathUtils.clamp,host=cg?.userData?.panelGroup||cg;
  const fg=new T.CircleGeometry(.041,28),bg=new T.TorusGeometry(.0425,.0042,8,28),bm=new T.MeshStandardMaterial({color:0x94a3b8,metalness:.78,roughness:.28}),d={};
  for(const[k,x,y,l]of[['asi',-.124,.052,'ASI KT'],['adi',0,.052,'ADI'],['alt',.124,.052,'ALT M'],['slip',-.124,-.052,'TURN/SLIP'],['hsi',0,-.052,'HSI/ILS'],['eng',.124,-.052,'RPM/FUEL']]){
    const cv=document.createElement('canvas');cv.width=cv.height=256;const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;
    const f=new T.Mesh(fg,new T.MeshBasicMaterial({map:t})),b=new T.Mesh(bg,bm);f.position.set(x,y,.019);b.position.set(x,y,.021);host.add(f,b);d[k]={c:cv.getContext('2d'),t,l};
  }
  let tm=0;
  return{update(st){
    if(!st)return;tm+=.016;const u=cg?.userData;
    if(u?.throttleLever)u.throttleLever.rotation.x=.45-(st.throttle??.5)*.9;
    if(u?.flapLever)u.flapLever.rotation.x=.35-(st.flaps??0)*.7;
    if(u?.propDiscs)u.propDiscs.forEach(p=>p.material.opacity=.08+(st.throttle||0)*.08+Math.sin(tm*28)*.02);
    let g=d.asi,c=g.c,kt=cl(st.speedKt??0,0,260);drawBase(c,g.l);c.lineWidth=9;
    for(const[col,a,b]of[['#22c55e',-2.04,.47],['#facc15',.47,1.41],['#ef4444',1.41,2.04]]){c.strokeStyle=col;arc(c,102,a,b);}
    drawTicks(c,-2.356,4.712,6,12);drawNeedle(c,-2.356+kt/260*4.712,92);txt(c,`${Math.round(kt)}`,190,'#38bdf8',28);g.t.needsUpdate=true;
    g=d.adi;c=g.c;c.clearRect(0,0,256,256);c.save();c.beginPath();c.arc(128,128,114,0,6.283);c.clip();c.translate(128,128);c.rotate(st.roll||0);
    const po=cl((st.pitch||0)*165,-85,85);c.fillStyle='#0284c7';c.fillRect(-160,-180+po,320,180);c.fillStyle='#78350f';c.fillRect(-160,po,320,180);
    c.strokeStyle='#f8fafc';c.lineWidth=4;ln(c,-140,po,140,po);c.lineWidth=2;for(const o of[-50,-25,25,50])ln(c,-24,po+o,24,po+o);
    c.restore();c.strokeStyle='#facc15';c.lineWidth=6;c.beginPath();c.moveTo(82,128);c.lineTo(114,128);c.lineTo(128,140);c.lineTo(142,128);c.lineTo(174,128);c.stroke();c.strokeStyle='#475569';arc(c,114,0,6.283);g.t.needsUpdate=true;
    g=d.alt;c=g.c;const alt=Math.max(0,st.altitudeM??st.y??0);drawBase(c,g.l);drawTicks(c,0,6.283,10,20);drawNeedle(c,(alt%1e4)/1e4*6.283,60,'#f59e0b',7);drawNeedle(c,(alt%1e3)/1e3*6.283,94,'#f8fafc',4);txt(c,`${Math.round(alt)}m`,190,'#fef08a');g.t.needsUpdate=true;
    g=d.slip;c=g.c;drawBase(c,g.l);c.save();c.translate(128,120);c.rotate(cl((st.roll||0)*.7,-.65,.65));c.strokeStyle='#f8fafc';c.lineWidth=6;ln(c,-58,0,58,0);ln(c,0,0,0,-18);ln(c,-16,-12,16,-12);c.restore();c.strokeStyle='#94a3b8';c.lineWidth=2;c.strokeRect(74,168,108,24);c.fillStyle='#facc15';c.beginPath();c.arc(128+cl((st.rudderInput||0)*34+(st.roll||0)*14,-40,40),180,9,0,6.283);c.fill();g.t.needsUpdate=true;
    g=d.hsi;c=g.c;drawBase(c,g.l);c.strokeStyle='#334155';c.lineWidth=2;arc(c,74,0,6.283);const lc=cl(st.ilsLoc??0,-1,1),gs=cl(st.ilsGs??0,-1,1);c.strokeStyle=st.ilsActive?'#e879f9':'#38bdf8';c.lineWidth=5;ln(c,128+lc*52,78,128+lc*52,170);ln(c,78,128+gs*42,178,128+gs*42);txt(c,`${String(Math.round(((st.yaw||0)*57.296+360)%360)).padStart(3,'0')}°`,210,'#38bdf8');g.t.needsUpdate=true;
    g=d.eng;c=g.c;const rpm=cl((st.throttle??0)*(st.wep?115:100),0,120),fl=cl(st.fuelPct??0,0,100);drawBase(c,g.l);drawTicks(c,-2.356,4.712,6,12);drawNeedle(c,-2.356+rpm/120*4.712,88,st.wep?'#f59e0b':'#38bdf8');c.strokeStyle=fl<20?'#ef4444':'#22c55e';c.lineWidth=10;arc(c,62,2.356,2.356+fl/100*4.712);txt(c,st.stallWarn?'STALL':`F ${Math.round(fl)}%`,194,st.stallWarn?'#ef4444':'#f8fafc',20);g.t.needsUpdate=true;
  }};
}
function ln(c,x0,y0,x1,y1){c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();}
function arc(c,r,a0,a1){c.beginPath();c.arc(128,128,r,a0,a1);c.stroke();}
function txt(c,t,y,col,sz=24){c.fillStyle=col;c.font=`bold ${sz}px monospace`;c.textAlign='center';c.fillText(t,128,y);}
function drawBase(c,l){c.clearRect(0,0,256,256);c.fillStyle='#081018';c.beginPath();c.arc(128,128,118,0,6.283);c.fill();c.strokeStyle='#334155';c.lineWidth=4;c.stroke();txt(c,l,70,'#94a3b8',17);}
function drawTicks(c,st,sw,mj,mn){for(let i=0;i<=mn;i++){const a=st+i/mn*sw,m=i%Math.max(1,Math.round(mn/mj))===0,r=m?94:102;c.strokeStyle=m?'#e2e8f0':'#64748b';c.lineWidth=m?3.5:2;ln(c,128+Math.sin(a)*r,128-Math.cos(a)*r,128+Math.sin(a)*112,128-Math.cos(a)*112);}}
function drawNeedle(c,a,l,col='#f8fafc',w=5){c.save();c.translate(128,128);c.rotate(a);c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';ln(c,0,16,0,-l);c.restore();c.fillStyle='#cbd5e1';c.beginPath();c.arc(128,128,8,0,6.283);c.fill();}
