import * as T from 'three';

export const SKY_PALETTES={
  'golden-patrol':{se:19,sa:218,sunColor:C(1,.9,.68),si:3.55,hs:C(.56,.78,1),hg:C(.16,.2,.24),hi:1.05,zenithColor:C(.11,.34,.74),horizonColor:C(.9,.78,.58),fogDensity:8e-5,rain:0,wind:11},
  'dusk-crosswind-ils':{se:7,sa:248,sunColor:C(1,.62,.32),si:2.85,hs:C(.32,.46,.76),hg:C(.1,.12,.18),hi:.82,zenithColor:C(.07,.16,.44),horizonColor:C(.82,.48,.34),fogDensity:1.25e-4,rain:0,wind:18},
  'squall-rescue-rain':{se:26,sa:188,sunColor:C(.78,.85,.95),si:2.1,hs:C(.42,.52,.64),hg:C(.14,.17,.22),hi:1.02,zenithColor:C(.15,.22,.34),horizonColor:C(.42,.5,.6),fogDensity:2.1e-4,rain:1,wind:26},
  'arctic-noon-harbor':{se:38,sa:162,sunColor:C(1,.98,.92),si:3.7,hs:C(.52,.8,1),hg:C(.18,.24,.28),hi:1.08,zenithColor:C(.08,.34,.78),horizonColor:C(.66,.84,.98),fogDensity:6.6e-5,rain:0,wind:8}
};
export function createSkyAtmosphere(scene){
  const DF=SKY_PALETTES['golden-patrol'],sunDir=new T.Vector3(),u={uSunDir:{value:new T.Vector3(.5,.35,-.8).normalize()},uSunColor:{value:DF.sunColor.clone()},uZenithColor:{value:DF.zenithColor.clone()},uHorizonColor:{value:DF.horizonColor.clone()}};
  const dome=new T.Mesh(new T.SphereGeometry(7500,36,20),skyDomeMat(u));dome.frustumCulled=false;dome.renderOrder=-100;scene.add(dome);
  const fog=new T.FogExp2(0xe6c794,8e-5),sun=new T.DirectionalLight(0xffe6ad,3.55),hemi=new T.HemisphereLight(0x8fc7ff,0x29333d,1.05);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{near:20,far:1500,left:-260,right:260,top:260,bottom:-260});
  sun.shadow.bias=-4e-4;scene.fog=fog;scene.add(sun,sun.target,hemi);let act=DF;
  function applyLights(sc,wp){
    act=pickPalette(wp);const e=(act.se??act.sunElevationDeg??19)*.017453,a=(act.sa??act.sunAzimuthDeg??218)*.017453;
    sunDir.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)).normalize();
    u.uSunDir.value.copy(sunDir);u.uSunColor.value.copy(act.sunColor);u.uZenithColor.value.copy(act.zenithColor);u.uHorizonColor.value.copy(act.horizonColor);
    sun.color.copy(act.sunColor);sun.intensity=act.si??act.sunIntensity??3.4;
    hemi.color.copy(act.hs||act.hemiSkyColor||act.zenithColor);hemi.groundColor.copy(act.hg||act.hemiGroundColor||new T.Color(.18,.22,.26));hemi.intensity=act.hi??act.hemiIntensity??1;
    fog.color.copy(act.horizonColor);fog.density=act.fogDensity;if(sc)sc.fog=fog;
  }
  applyLights(scene,DF);
  return{sunDir,get palette(){return act;},applyLights,update(wp,t=0,f=null){
    if(wp){const n=pickPalette(wp);if(n!==act)applyLights(scene,n);}
    const cx=f?.x??0,cy=f?.y??120,cz=f?.z??0;dome.position.set(cx,cy,cz);
    sun.target.position.set(cx,Math.min(cy,120),cz);sun.position.copy(sun.target.position).addScaledVector(sunDir,680);sun.target.updateMatrixWorld();return act;
  }};
}
function C(r,g,b){return new T.Color(r,g,b);}
function skyDomeMat(u){return new T.ShaderMaterial({side:T.BackSide,depthTest:false,depthWrite:false,fog:false,uniforms:u,vertexShader:`varying vec3 vD;void main(){vD=position;vec4 c=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);gl_Position=vec4(c.xy,c.w*.99998,c.w);}`,fragmentShader:`uniform vec3 uSunDir,uSunColor,uZenithColor,uHorizonColor;varying vec3 vD;void main(){vec3 d=normalize(vD),s=mix(uHorizonColor,uZenithColor,pow(clamp(d.y,0.,1.),.46));if(d.y<0.)s=mix(uHorizonColor,uHorizonColor*.48,clamp(-d.y*3.2,0.,1.));float m=max(dot(d,normalize(uSunDir)),0.);gl_FragColor=vec4(max(s+uSunColor*(pow(m,5.)*.32+pow(m,36.)*.75+pow(m,240.)*1.6+smoothstep(.99965,.99992,m)*7.5),vec3(0.)),1.);}`});}
function pickPalette(p){
  const al={golden_fjord:'golden-patrol',dusk_ils:'dusk-crosswind-ils',alpine_storm:'squall-rescue-rain',clear_harbor:'arctic-noon-harbor'};
  return typeof p==='string'?SKY_PALETTES[p]||SKY_PALETTES[al[p]]||SKY_PALETTES['golden-patrol']:p?.zenithColor?p:SKY_PALETTES['golden-patrol'];
}
