import * as T from 'three';
export const SKY_PALETTES={
  'golden-patrol':{se:16,sa:214,sunColor:c3(1,.86,.6),si:3.75,hs:c3(.54,.78,1),hg:c3(.15,.19,.24),hi:1.05,zenithColor:c3(.1,.34,.76),horizonColor:c3(.94,.76,.52),fogDensity:7.6e-5,rain:0,wind:11},
  'dusk-crosswind-ils':{se:6,sa:248,sunColor:c3(1,.58,.28),si:3.1,hs:c3(.3,.44,.78),hg:c3(.09,.11,.18),hi:.82,zenithColor:c3(.06,.14,.42),horizonColor:c3(.88,.48,.3),fogDensity:1.18e-4,rain:0,wind:18},
  'squall-rescue-rain':{se:26,sa:188,sunColor:c3(.78,.85,.95),si:2.15,hs:c3(.42,.52,.64),hg:c3(.14,.17,.22),hi:1.02,zenithColor:c3(.15,.22,.34),horizonColor:c3(.42,.5,.6),fogDensity:2.1e-4,rain:1,wind:26},
  'arctic-noon-harbor':{se:38,sa:162,sunColor:c3(1,.98,.92),si:3.8,hs:c3(.52,.8,1),hg:c3(.18,.24,.28),hi:1.08,zenithColor:c3(.08,.34,.78),horizonColor:c3(.66,.84,.98),fogDensity:6.4e-5,rain:0,wind:8}
};
export function createSkyAtmosphere(scene){
  const df=SKY_PALETTES['golden-patrol'],sunDir=new T.Vector3(),u={uSunDir:{value:new T.Vector3(.5,.35,-.8).normalize()},uSunColor:{value:df.sunColor.clone()},uZenithColor:{value:df.zenithColor.clone()},uHorizonColor:{value:df.horizonColor.clone()}};
  const dome=new T.Mesh(new T.SphereGeometry(7500,32,18),new T.ShaderMaterial({side:1,depthTest:false,depthWrite:false,fog:false,uniforms:u,vertexShader:`varying vec3 vD;void main(){vD=position;vec4 c=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);gl_Position=vec4(c.xy,c.w*.99998,c.w);}`,fragmentShader:`uniform vec3 uSunDir,uSunColor,uZenithColor,uHorizonColor;varying vec3 vD;void main(){vec3 d=normalize(vD),s=mix(uHorizonColor,uZenithColor,pow(clamp(d.y,0.,1.),.44));if(d.y<0.)s=mix(uHorizonColor,uHorizonColor*.46,clamp(-d.y*3.2,0.,1.));float m=max(dot(d,normalize(uSunDir)),0.);gl_FragColor=vec4(max(s+uSunColor*(pow(m,4.)*.36+pow(m,28.)*.92+pow(m,190.)*2.1+smoothstep(.9995,.9999,m)*9.5+exp(-abs(d.y)*11.)*.22),vec3(0.)),1.);}`}));
  dome.frustumCulled=false;dome.renderOrder=-100;
  const fog=new T.FogExp2(0xefc285,7.6e-5),sun=new T.DirectionalLight(0xffdb99,3.75),hemi=new T.HemisphereLight(0x8ac7ff,0x26303d,1.05);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{near:20,far:1500,left:-260,right:260,top:260,bottom:-260});
  sun.shadow.bias=-4e-4;scene.fog=fog;scene.add(dome,sun,sun.target,hemi);let act=df;
  function applyLights(sc,wp){act=pickPal(wp);const e=(act.se??act.sunElevationDeg??16)*.017453,a=(act.sa??act.sunAzimuthDeg??214)*.017453;sunDir.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)).normalize();u.uSunDir.value.copy(sunDir);u.uSunColor.value.copy(act.sunColor);u.uZenithColor.value.copy(act.zenithColor);u.uHorizonColor.value.copy(act.horizonColor);sun.color.copy(act.sunColor);sun.intensity=act.si??act.sunIntensity??3.6;hemi.color.copy(act.hs||act.hemiSkyColor||act.zenithColor);hemi.groundColor.copy(act.hg||act.hemiGroundColor||c3(.18,.22,.26));hemi.intensity=act.hi??act.hemiIntensity??1;fog.color.copy(act.horizonColor);fog.density=act.fogDensity;if(sc)sc.fog=fog;}
  applyLights(scene,df);
  return{sunDir,get palette(){return act;},applyLights,update(wp,t=0,f=null){if(wp){const n=pickPal(wp);n!==act&&applyLights(scene,n);}const x=f?.x??0,y=f?.y??120,z=f?.z??0;dome.position.set(x,y,z);sun.target.position.set(x,Math.min(y,120),z);sun.position.copy(sun.target.position).addScaledVector(sunDir,680);sun.target.updateMatrixWorld();return act;}};
}
function c3(r,g,b){return new T.Color(r,g,b);}
function pickPal(p){const m={golden_fjord:'golden-patrol',dusk_ils:'dusk-crosswind-ils',alpine_storm:'squall-rescue-rain',clear_harbor:'arctic-noon-harbor'};return typeof p==='string'?SKY_PALETTES[p]||SKY_PALETTES[m[p]]||SKY_PALETTES['golden-patrol']:p?.zenithColor?p:SKY_PALETTES['golden-patrol'];}
