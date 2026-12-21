export function bootCorsairWarden(){initEngine();requestAnimationFrame(renderLoop);}
import * as T from '../vendor/three.module.min.js';
import {createFlightSimulation,stepFlightSimulation,applyCargoDrop,applyTacticalChoice} from './flight/flight-sim-step.js';
import {updateFlightCamera} from './flight/chase-and-cockpit-camera.js';
import {createSkyAtmosphere} from './world/sky-atmosphere-dome.js';
import {RUNWAYS,getTerrainHeight,getRunwaySurfaceInfo} from './world/fjord-heightfield.js';
import {createFjordTerrain} from './world/fjord-granite-terrain.js';
import {createFjordWater} from './world/fjord-water-surface.js';
import {createCloudAndRainSystem} from './world/layered-cloud-banks.js';
import {createRunwayAndBeacons} from './world/runway-papi-beacons.js';
import {createCoastalProps} from './world/coastal-villages-ships.js';
import {createSkuaAircraft} from './aircraft/skua-airframe-mesh.js';
import {createControlVfx} from './aircraft/control-surfaces-vfx.js';
import {createCargoDropSystem} from './aircraft/cargo-parachute-drop.js';
import {createCockpitFrame} from './aircraft/cockpit-3d-frame.js';
import {createCockpitSixGauges} from './aircraft/cockpit-six-gauges.js';
import {CAMPAIGN_SORTIES} from './missions/campaign-24-sorties.js';
import {initSortie,stepSortieDirector,answerTacticalCall} from './missions/sortie-director.js';
import {applyShowcasePreset} from './missions/showcase-shot-presets.js';
import {computeCrosswindAndTideStripMargin} from './missions/wind-and-tide-runway-clock.js';
import {applyRefitOrRepair} from './hangar/refit-and-field-repair.js';
import {applyBorrowedPartHandlingQuirk} from './hangar/borrowed-part-quirks.js';
import {recordSortieResult} from './hangar/debrief-logbook.js';
import {recordApproachTrajectoryRibbon} from './landing/touchdown-replay-ribbon.js';
import {evaluateApproachCommitOrGoAround} from './landing/go-around-commit-law.js';
import {stepAsymmetricEngineOutAndFeather} from './systems/single-engine-feather-trim.js';
import {sampleWarmFjordLayerAndShedIce} from './systems/deice-thermal-vent-updraft.js';
import {renderAnalogInstrumentStrip} from './ui/analog-instrument-strip.js';
import {renderPrimaryFlightTapes} from './ui/primary-flight-tapes.js';
import {renderAirframeDamageDiagram} from './ui/airframe-damage-diagram.js';
import {renderTacticalCallCard} from './ui/tactical-call-card.js';
import {renderDebriefAndHangar} from './ui/debrief-hangar-overlay.js';
import {createFlightAudio} from './audio/turboprop-and-radio-audio.js';

function syncCameraDom(mode){const c=mode==='cockpit';document.body.classList.toggle('cockpit-view',c);document.body.dataset.camera=c?'cockpit':'chase';}
function syncHudState(){
  const z=S.zones||{},ic=S.wingIcePct??0,ci=S.carbIcePct??0,vm=S.viewMode||'chase',fe=S.featheredEngine||'none';
  syncCameraDom(vm);
  Object.assign(H,pk(S,HUD_SYNC_FIELDS),{
    aoaDeg:S.aoaDeg,wep:S.wep,rudderInput:S.rudderInput,stallWarn:S.stallWarn,
    cameraMode:vm,viewMode:vm,featheredEngine:fe,approachDecision:S.approachDecision||'COMMIT',
    tideMargin:S.tideMargin||H.tideMargin,cargoDrops:H.cargoDrops??0,massDropKg:H.massDropKg??0,stallBeforeKt:H.stallBeforeKt??63,
    approachRibbon:(S.approachRibbon||H.approachRibbon||[]).map(v=>typeof v==='number'?v:v.altFt),
    massKg:S.totalMassKg??H.massKg,stallKt:S.stallSpeedKts??H.stallKt,score:S.score??H.score??0,
    bingoFuelWarn:!!(S.bingoWarning||H.bingoFuelWarn),carbIceWarn:!!(ci>=20||H.carbIceWarn),deiceActive:!!S.deIceBootsOn,
    zones:{nose:z.engine?.health??100,portWing:z.leftWing?.health??100,stbdWing:z.rightWing?.health??100,fuselage:z.avionics?.health??100,tail:z.tail?.health??100,gear:z.gear?.health??100},
    iceZones:{portWing:ic,stbdWing:ic*.75,tail:ic*.45,carb:ci},
    papiDots:S.ils?.papiLamps?S.ils.papiLamps.map(c=>c==='white'?1:0):[1,1,0,0],
    bingoFuelPct:S.maxFuelKg?Math.round(((S.bingoFuelKg||120)/S.maxFuelKg)*100):20,
    trimHint:fe!=='none'?`FEATHER ${fe.toUpperCase()} · [E]`:S.damageTrim?.activeFaults?.length?S.damageTrim.summary:ic>=18?'PORT WING ICE · [H] BOOTS':ci>=20?'CARB ICE · [B] HEAT':S.bingoWarning?'BINGO FUEL · RTB RWY 09':'TRIM NOMINAL',
  });
  Object.assign(S,{activeCall:H.activeCall,ilsLoc:S.ils?.locDev??0,ilsGs:S.ils?.gsDev??0,ilsActive:!!S.ils?.active});
}
function setViewMode(m){
  const vm=m==='cockpit'?'cockpit':'chase';
  S.viewMode=S.cameraMode=H.viewMode=H.cameraMode=vm;syncCameraDom(vm);
  cf.setVisible(vm==='cockpit');ac.setVisible(vm!=='cockpit');
  tx('mission-camera-badge',vm==='cockpit'?'3D COCKPIT':'CHASE CAM');
}
function setBriefing(v){ps=!!v;$('briefing-overlay')?.classList.toggle('hidden',!ps);}
function updateHud(force=0){
  const sr=sc?H:S,s=sr.sortie||CAMPAIGN_SORTIES[ai],nx=(S.waypoints||[]).find(w=>!w.passed),t=Math.floor(el);
  tx('mission-tag',s.tag);tx('mission-title',s.title);
  tx('mission-objective',nx?`${nx.label} — ${Math.round(Math.hypot(sr.x-nx.x,sr.z-nx.z))} m`:sr.lastTouchdown?`TOUCHDOWN GRADE ${sr.lastTouchdown.grade}`:`RTB ${s.ilsRunwayId||'RWY09'} · PODS ${S.dropsLeft??0}`);
  tx('mission-timer',`T+ ${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`);
  tx('score-readout',String(sr.score??0).padStart(4,'0'));
  tx('rwy-dist-label',`${s.ilsRunwayId||'RWY 09'}: ${(Math.min(...RUNWAYS.map(r=>Math.hypot(sr.x-r.x,sr.z-r.z)))/1e3).toFixed(1)} km`);
  const on=!!(sc?SH==='2':S.ils?.active),ig=$('ils-crossbars');
  tx('ils-status-label',on?'ILS LOCK':(sr.approachDecision||'ILS STBY'));
  if(ig){ig.setAttribute('visibility',on?'visible':'hidden');if(on){const lx=400+(sc?0:(S.ils?.locDev||0)*65),gy=260+(sc?0:(S.ils?.gsDev||0)*65);$('ils-loc-bar')?.setAttribute('x1',lx);$('ils-loc-bar')?.setAttribute('x2',lx);$('ils-gs-bar')?.setAttribute('y1',gy);$('ils-gs-bar')?.setAttribute('y2',gy);}}
  if(force||!sc)[renderPrimaryFlightTapes,renderAnalogInstrumentStrip,renderAirframeDamageDiagram,renderTacticalCallCard,renderDebriefAndHangar].forEach(f=>f(H));
}
function loadSortie(i){
  ai=((i%24)+24)%24;const s=CAMPAIGN_SORTIES[ai],aid=AIRFRAME_CODES[s.airframe?.id]||'CW9_SKUA';H={};initSortie(H,ai);drp.clearDrops();
  S=createFlightSimulation({airframeId:aid,...s.spawn,weatherPreset:s.weatherKey,windDirDeg:s.windDirDeg,windKt:s.windKt,viewMode:S.viewMode||'chase'});
  Object.assign(S,{score:0,sortieIndex:ai,sortie:s,snapCamera:1,waypoints:(s.gates||[]).map(g=>({...g,passed:0}))});
  ac.setAirframeVariant?.(aid);computeCrosswindAndTideStripMargin(S,st);
  fi=FLAP_STOPS.reduce((b,v,j)=>Math.abs(v-s.spawn.flaps)<Math.abs(FLAP_STOPS[b]-s.spawn.flaps)?j:b,0);S.flapsTarget=FLAP_STOPS[fi];
  sky.applyLights(scn,s.weatherKey);syncHudState();updateHud(1);
  if($('briefing-mission-list'))$('briefing-mission-list').innerHTML=CAMPAIGN_SORTIES.slice(0,6).map(m=>`<button type="button" class="mission-card-btn${m.index===ai?' active':''}" data-sortie="${m.index}"><strong>${m.tag}</strong> — ${m.title}<div style="font-size:10px;color:#94a3b8">${m.shortDesc}</div></button>`).join('');
}
function handleTacticalCall(i){
  aud.playRadioSquelch();const o=answerTacticalCall(H,i);if(!o)return;
  Object.assign(S,pk(H,['score','fuelPct','radioResolved','lastCallOutcome','activeCall']));
  if(S.maxFuelKg)S.fuelKg=(S.fuelPct/100)*S.maxFuelKg;
  if(o.mass===0)applyTacticalChoice(S,String(i+1));updateHud(1);
}
function handleCargoDrop(){
  H.stallBeforeKt??=Math.round(S.stallSpeedKts||63);if(!applyCargoDrop(S).dropped)return;
  H.cargoDrops=(H.cargoDrops||0)+1;H.massDropKg=H.cargoDrops*120;
  drp.spawnDrop(S.x,S.y-1,S.z,{x:S.vx*.2,z:S.vz*.2});aud.playDropRelease();S.score=(S.score??0)+150;syncHudState();updateHud(1);
}
function handleHangarRefit(k){
  H.score=S.score??H.score??0;if(!applyRefitOrRepair(H,k).ok)return;S.score=H.score;
  if(k==='F2'||k==='borrowed-slat')applyBorrowedPartHandlingQuirk(S,'BORROWED_PORT_SLAT');
  if(k==='F3'||k==='deice-refit'){S.deIceBootsOn=1;S.wingIcePct=S.carbIcePct=0;}
  aud.playGateChime();updateHud(1);
}
function applyShowcaseShot(id){
  sc=1;setBriefing(0);aud.setMuted(1);drp.clearDrops();H={};applyShowcasePreset(H,id,drp);
  if(id==='3')drp.spawnDrop(H.x+14,H.y-2,H.z-22);
  const wK=id==='4'?'clear_harbor':(H.sortie?.weatherKey||'golden_fjord');sky.applyLights(scn,wK);
  Object.assign(S,pk(H,HUD_SYNC_FIELDS),{airframeId:H.airframeId||'CW9_SKUA',airframeName:H.airframeName||'CW-9 Skua',wingIcePct:H.wingIcePct??0,iceZones:H.iceZones,weatherPreset:wK,totalMassKg:H.massKg,stallSpeedKts:H.stallKt,ilsLoc:0,ilsGs:0,ilsActive:id==='2',approachRibbon:H.approachRibbon||[],tideMargin:H.tideMargin,waypoints:(H.sortie?.gates||[]).map(g=>({...g,passed:0}))});
  ac.setAirframeVariant?.(S.airframeId);setViewMode(H.cameraMode||(id==='2'?'cockpit':'chase'));updateHud(1);
}
function initEngine(){
  ren=new T.WebGLRenderer({canvas:$('flight-canvas'),antialias:true,powerPreference:'high-performance'});
  ren.setPixelRatio(Math.min(devicePixelRatio||1,2));ren.setSize(innerWidth,innerHeight);
  ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.08;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
  scn=new T.Scene();cam=new T.PerspectiveCamera(62,innerWidth/innerHeight,.25,35e3);scn.add(cam);
  sky=createSkyAtmosphere(scn);createFjordTerrain(scn);
  wtr=createFjordWater(scn);cld=createCloudAndRainSystem(scn);bcn=createRunwayAndBeacons(scn);cst=createCoastalProps(scn);
  ac=createSkuaAircraft(scn);vfx=createControlVfx(ac.group,scn);drp=createCargoDropSystem(scn);
  cf=createCockpitFrame(cam);cg=createCockpitSixGauges(cf.group);aud=createFlightAudio();
  if($('pitch-ladder'))$('pitch-ladder').innerHTML=[-20,-15,-10,-5,0,5,10,15,20].map(d=>{const y=-d*4.8,da=d<0?' stroke-dasharray="6 4"':'';return d?`<line x1="-56" y1="${y}" x2="-18" y2="${y}" stroke="#4ade80" stroke-width="1.3"${da}/><line x1="18" y1="${y}" x2="56" y2="${y}" stroke="#4ade80" stroke-width="1.3"${da}/><text x="-66" y="${y+4}" text-anchor="end" fill="#4ade80" font-size="10">${Math.abs(d)}</text><text x="66" y="${y+4}" fill="#4ade80" font-size="10">${Math.abs(d)}</text>`:'<line x1="-115" y1="0" x2="-24" y2="0" stroke="#4ade80" stroke-width="1.8"/><line x1="24" y1="0" x2="115" y2="0" stroke="#4ade80" stroke-width="1.8"/>';}).join('');
  $('btn-launch')?.addEventListener('click',()=>{aud.unlock();setBriefing(0);});
  $('briefing-mission-list')?.addEventListener('click',e=>{const b=e.target.closest('[data-sortie]');if(b){loadSortie(+b.dataset.sortie);aud.unlock();setBriefing(0);}});
  $('tactical-call-card')?.addEventListener('click',e=>{const b=e.target.closest('[data-call-key]');if(b)handleTacticalCall(+b.dataset.callKey-1);});
  $('debrief-hangar-overlay')?.addEventListener('click',e=>{const b=e.target.closest('[data-refit-id]');if(b)handleHangarRefit(b.dataset.refitId);});
  $('flight-canvas')?.addEventListener('mousedown',()=>{dg=1;aud.unlock();});
  addEventListener('mouseup',()=>{dg=mP=mR=0;});
  addEventListener('mousemove',e=>{if(dg&&!ps){mR=Math.max(-1,Math.min(1,(e.clientX/innerWidth-.5)*2.2));mP=Math.max(-1,Math.min(1,(e.clientY/innerHeight-.5)*2.2));}});
  addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();ren.setSize(innerWidth,innerHeight);});
  addEventListener('keydown',e=>{
    const c=e.code;if(c==='Tab'||c==='Space'||c.startsWith('Arrow')||/^F[1-3]$/.test(c))e.preventDefault();aud.unlock();
    if(!e.repeat){
      if(c==='KeyP')setBriefing(!ps);else if(c==='KeyC')setViewMode(S.viewMode==='chase'?'cockpit':'chase');
      else if(c==='KeyG')S.gearTarget=S.gearTarget>.5?0:1;
      else if(c==='KeyF'){fi=(fi+1)%FLAP_STOPS.length;S.flapsTarget=FLAP_STOPS[fi];}
      else if(c==='KeyE'){pf=1;S.pendingFeatherToggle=1;}
      else if(c==='Space'&&!ps&&!sc)handleCargoDrop();
      else if(c==='KeyH'){S.deIceBootsOn=!S.deIceBootsOn;H.deiceActive=S.deIceBootsOn;}
      else if(c==='KeyB')S.carbHeatOn=!S.carbHeatOn;
      else if(/^Digit[1-3]$/.test(c))handleTacticalCall(+c.slice(-1)-1);else if(/^F[1-3]$/.test(c))handleHangarRefit(c);
      else if(c==='KeyN'){loadSortie(ai+1);setBriefing(0);}else if(c==='KeyR')loadSortie(ai);
    }
    K.add(c);
  });
  addEventListener('keyup',e=>K.delete(e.code));
  if(SH&&['1','2','3','4'].includes(SH))applyShowcaseShot(SH);else{loadSortie(0);setViewMode('chase');setBriefing(1);}
  window.__FLIGHT_READY=false;window.__FLIGHT_DEBUG={getState:()=>S,getHudState:()=>H};lt=performance.now();
}
function renderLoop(now){
  requestAnimationFrame(renderLoop);const dt=Math.min(.05,Math.max(.001,(now-lt)/1e3));lt=now;st+=dt;
  if(!ps&&!sc){
    el+=dt;
    const res=stepFlightSimulation(S,{
      pitchInput:(K.has('KeyS')||K.has('ArrowDown')?1:0)-(K.has('KeyW')||K.has('ArrowUp')?1:0)+mP*.65,
      rollInput:(K.has('KeyD')||K.has('ArrowRight')?1:0)-(K.has('KeyA')||K.has('ArrowLeft')?1:0)+mR*.65,
      yawInput:(K.has('KeyE')?1:0)-(K.has('KeyQ')?1:0),
      throttleDelta:(K.has('ShiftLeft')||K.has('ShiftRight')?.55:0)-(K.has('ControlLeft')||K.has('ControlRight')?.55:0),
      wep:K.has('Tab'),toggleFeather:pf,gearTarget:S.gearTarget,flapsTarget:FLAP_STOPS[fi],runways:RUNWAYS,
    },getTerrainHeight,getRunwaySurfaceInfo,dt);
    pf=0;computeCrosswindAndTideStripMargin(S,st);sampleWarmFjordLayerAndShedIce(S,dt);stepAsymmetricEngineOutAndFeather(S,0);evaluateApproachCommitOrGoAround(S);recordApproachTrajectoryRibbon(S,dt);
    if(res.touchdownGrade){S.lastTouchdown={...res.touchdownGrade,runwayId:S.ils?.runwayId||'RWY 27',usableRunwayM:S.tideMargin?.usableRunwayM};S.debriefOpen=1;S.score=(S.score??0)+(res.touchdownGrade.score||0);aud.playTouchdown(res.touchdownGrade.grade);recordSortieResult(S);}
    for(const w of S.waypoints||[])if(!w.passed&&Math.hypot(S.x-w.x,S.y-w.y,S.z-w.z)<=(w.radius||46)){w.passed=1;S.score=(S.score??0)+250;aud.playGateChime();}
    stepSortieDirector(H,dt);syncHudState();
  }
  syncCameraDom(S.cameraMode||S.viewMode);
  const pal=sky.update(S.weatherPreset,st,S);
  wtr.update(st,sky.sunDir,pal);cld.update(dt,S,pal);bcn.update(st,S);cst.update(st);
  ac.update(S,dt);vfx.update(S,dt);drp.update(dt);
  if(sc&&SH==='1'){_e.set(S.pitch,-S.yaw,-S.roll,'YXZ');_f.set(0,0,-1).applyEuler(_e).normalize();_r.set(1,0,0).applyEuler(_e).normalize();cam.position.set(S.x,S.y,S.z).addScaledVector(_f,-21).addScaledVector(_r,-10.5);cam.position.y=Math.max(cam.position.y+3.6,getTerrainHeight(cam.position.x,cam.position.z)+12);cam.lookAt(S.x+_f.x*22,S.y+_f.y*22,S.z+_f.z*22);}
  else if(sc&&SH==='2'){updateFlightCamera(cam,S,getTerrainHeight,0);cam.lookAt(1580,7.5,-1600);}
  else updateFlightCamera(cam,S,getTerrainHeight,sc?0:dt);
  if(S.viewMode==='cockpit')cg.update(S);
  aud.updateEngine(S.throttle,S.wep,S.stallWarn,ps||sc,st);
  if(now-lh>=65){lh=now;updateHud(0);}
  ren.render(scn,cam);
  if(++fr>=3&&!window.__FLIGHT_READY)window.__FLIGHT_READY=true;
}
const FLAP_STOPS=[0,.33,.67,1],AIRFRAME_CODES={skua:'CW9_SKUA',shearwater:'CW9B_SHEARWATER',gannet:'CW11_GANNET',osprey:'CW12_OSPREY'};
const HUD_SYNC_FIELDS=['x','y','z','yaw','pitch','roll','speedKt','altitudeM','vsiFpm','throttle','gear','flaps','flapsDeg','fuelPct','windDirDeg','windKt','score','onGround','lastTouchdown','debriefOpen'];
const $=id=>document.getElementById(id),tx=(id,v)=>{const e=$(id);if(e)e.textContent=v;},pk=(o,ks)=>Object.fromEntries(ks.map(k=>[k,o[k]]));
const _e=new T.Euler(0,0,0,'YXZ'),_f=new T.Vector3(),_r=new T.Vector3(),K=new Set(),SH=new URLSearchParams(location.search).get('shot');
let ren,scn,cam,sky,wtr,cld,bcn,cst,ac,vfx,drp,cf,cg,aud,sc=0,ps=1,ai=0,fi=1,el=0,st=0,lh=0,fr=0,mP=0,mR=0,dg=0,lt=0,pf=0;
let S=createFlightSimulation(),H={};
bootCorsairWarden();
