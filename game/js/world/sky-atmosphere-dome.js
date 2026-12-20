import * as T from 'three';

const C=(r,g,b)=>new T.Color(r,g,b);
export const SKY_PALETTES={
  'golden-patrol':{se:20,sa:218,sunColor:C(1,.9,.7),si:3.1,hs:C(.62,.78,.96),hg:C(.22,.24,.25),hi:1.15,zenithColor:C(.18,.42,.76),horizonColor:C(.88,.76,.58),fogDensity:8.8e-5,rain:0,wind:11},
  'dusk-crosswind-ils':{se:6.5,sa:248,sunColor:C(1,.64,.36),si:2.35,hs:C(.36,.46,.7),hg:C(.12,.13,.18),hi:.85,zenithColor:C(.1,.2,.44),horizonColor:C(.76,.48,.36),fogDensity:1.35e-4,rain:0,wind:18},
  'squall-rescue-rain':{se:26,sa:188,sunColor:C(.74,.8,.88),si:1.65,hs:C(.42,.49,.58),hg:C(.16,.19,.22),hi:1.05,zenithColor:C(.19,.25,.34),horizonColor:C(.44,.51,.58),fogDensity:2.3e-4,rain:1,wind:26},
  'arctic-noon-harbor':{se:38,sa:162,sunColor:C(1,.98,.93),si:3.35,hs:C(.58,.82,1),hg:C(.24,.28,.3),hi:1.2,zenithColor:C(.12,.4,.78),horizonColor:C(.68,.84,.96),fogDensity:7.2e-5,rain:0,wind:8}
};
const AL={golden_fjord:'golden-patrol',dusk_ils:'dusk-crosswind-ils',alpine_storm:'squall-rescue-rain',clear_harbor:'arctic-noon-harbor'},DF=SKY_PALETTES['golden-patrol'];
const pk=p=>typeof p==='string'?SKY_PALETTES[p]||SKY_PALETTES[AL[p]]||DF:p?.zenithColor?p:DF;
export function createSkyAtmosphere(scene){
  const sunDir=new T.Vector3(),u={uSunDir:{value:new T.Vector3(.5,.35,-.8).normalize()},uSunColor:{value:C(1,.9,.7)},uZenithColor:{value:C(.18,.42,.76)},uHorizonColor:{value:C(.88,.76,.58)}};
  const dome=new T.Mesh(new T.SphereGeometry(7500,36,20),new T.ShaderMaterial({side:T.BackSide,depthTest:false,depthWrite:false,fog:false,uniforms:u,
    vertexShader:`varying vec3 vD;void main(){vD=position;vec4 c=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);gl_Position=vec4(c.xy,c.w*.99998,c.w);}`,
    fragmentShader:`uniform vec3 uSunDir,uSunColor,uZenithColor,uHorizonColor;varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 s=mix(uHorizonColor,uZenithColor,pow(clamp(d.y,0.,1.),.5));if(d.y<0.)s=mix(uHorizonColor,uHorizonColor*.52,clamp(-d.y*3.5,0.,1.));float m=max(dot(d,normalize(uSunDir)),0.);gl_FragColor=vec4(max(s+uSunColor*(pow(m,6.)*.28+pow(m,64.)*.65+smoothstep(.99985,.99997,m)*5.5),vec3(0.)),1.);}`}));
  dome.frustumCulled=false;dome.renderOrder=-100;scene.add(dome);
  const fog=new T.FogExp2(0xe0c294,8.8e-5),sun=new T.DirectionalLight(0xffe6b3,3.1),hemi=new T.HemisphereLight(0x9ec7f5,0x383d40,1.15);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{near:20,far:1500,left:-260,right:260,top:260,bottom:-260});
  sun.shadow.bias=-4.5e-4;scene.fog=fog;scene.add(sun,sun.target,hemi);
  let act=DF;
  function applyLights(sc,wp){
    act=pk(wp);const e=(act.se??act.sunElevationDeg??20)*.017453,a=(act.sa??act.sunAzimuthDeg??218)*.017453;
    sunDir.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)).normalize();
    u.uSunDir.value.copy(sunDir);u.uSunColor.value.copy(act.sunColor);u.uZenithColor.value.copy(act.zenithColor);u.uHorizonColor.value.copy(act.horizonColor);
    sun.color.copy(act.sunColor);sun.intensity=act.si??act.sunIntensity??3;
    hemi.color.copy(act.hs||act.hemiSkyColor||act.zenithColor);hemi.groundColor.copy(act.hg||act.hemiGroundColor||C(.2,.22,.24));hemi.intensity=act.hi??act.hemiIntensity??1;
    fog.color.copy(act.horizonColor);fog.density=act.fogDensity;if(sc)sc.fog=fog;
  }
  applyLights(scene,DF);
  return{sunDir,get palette(){return act;},applyLights,update(wp,t=0,f=null){
    if(wp){const n=pk(wp);if(n!==act)applyLights(scene,n);}
    const cx=f?.x??0,cy=f?.y??120,cz=f?.z??0;dome.position.set(cx,cy,cz);
    sun.target.position.set(cx,Math.min(cy,120),cz);sun.position.copy(sun.target.position).addScaledVector(sunDir,680);sun.target.updateMatrixWorld();return act;
  }};
}
