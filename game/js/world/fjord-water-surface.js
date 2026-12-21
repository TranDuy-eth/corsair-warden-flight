import * as T from 'three';
import { getTerrainHeight } from './fjord-heightfield.js';
export function createFjordWater(scene){
  const u={uTime:{value:0},uSunDir:{value:new T.Vector3(.55,.35,-.75).normalize()},uSunColor:{value:new T.Color(1,.9,.72)},uSkyHorizon:{value:new T.Color(.84,.74,.62)},uSkyZenith:{value:new T.Color(.16,.44,.82)},uFogColor:{value:new T.Color(.76,.78,.82)},uFogDensity:{value:8.8e-5},uHeightTex:{value:buildHeightTex()},uWorldSpan:{value:1e4}};
  const mat=new T.ShaderMaterial({uniforms:u,
    vertexShader:`uniform float uTime;varying vec3 vWP;void main(){vec4 w=modelMatrix*vec4(position,1.);w.y+=sin(w.x*.01+w.z*.008-uTime*.8)*.12;vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform float uTime,uFogDensity,uWorldSpan;uniform vec3 uSunDir,uSunColor,uSkyHorizon,uSkyZenith,uFogColor;uniform sampler2D uHeightTex;varying vec3 vWP;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float sw(vec2 p,float t){return n2(p*.0055+vec2(t*.07,-t*.05))*.5+n2(p*.0115+vec2(-t*.05,t*.08))*.28+n2(p*.0026+vec2(t*.03,t*.04))*.22;}void main(){vec3 V=normalize(cameraPosition-vWP);float d=length(cameraPosition-vWP);vec2 p=vWP.xz;float s0=sw(p,uTime),fd=exp(-d*.00085);vec3 N=normalize(vec3(-(sw(p+vec2(8,0),uTime)-s0)*.62*fd,1.,-(sw(p+vec2(0,8),uTime)-s0)*.62*fd));float fr=min(.56,.08+.52*pow(1.-clamp(dot(N,V),0.,1.),3.2));vec3 sky=mix(uSkyHorizon,uSkyZenith,pow(clamp(reflect(-V,N).y,0.,1.),.48));vec2 uv=p/uWorldSpan+.5;float ib=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);float dp=max(0.,-(texture2D(uHeightTex,clamp(uv,0.,1.)).r*560.-80.));vec3 dpC=vec3(.051,.231,.369),wb=mix(dpC,vec3(.098,.447,.576),(1.-smoothstep(0.,24.,dp))*ib);vec3 L=normalize(uSunDir);float nh=max(dot(N,normalize(L+V)),0.);vec3 c=mix(wb,mix(dpC*1.15,sky,.72),fr)+uSunColor*(pow(nh,32.)*.26+pow(nh,160.)*1.25)*max(L.y,.08);float fm=smoothstep(6.2+n2(p*.038+uTime*.18)*2.2,.25,dp)*ib*exp(-d*.0005);c=mix(c,vec3(.93,.97,1.),clamp(fm*.88,0.,.88));gl_FragColor=vec4(mix(c,uFogColor,clamp(1.-exp(-uFogDensity*uFogDensity*d*d),0.,1.)),1.);}`});
  const mesh=new T.Mesh(new T.PlaneGeometry(29e3,29e3,72,72).rotateX(-Math.PI/2),mat);scene.add(mesh);
  return{mesh,update(time,sunDir,wp){
    u.uTime.value=time||0;if(sunDir)u.uSunDir.value.copy(sunDir);
    if(wp){if(wp.sunColor)u.uSunColor.value.copy(wp.sunColor);if(wp.horizonColor){u.uSkyHorizon.value.copy(wp.horizonColor);u.uFogColor.value.copy(wp.horizonColor);}if(wp.zenithColor)u.uSkyZenith.value.copy(wp.zenithColor);if(wp.fogDensity!==undefined)u.uFogDensity.value=wp.fogDensity;}
  }};
}
function buildHeightTex(sz=192,sp=1e4){
  const d=new Uint8Array(sz*sz*4),hf=sp*.5;
  for(let j=0;j<sz;j++)for(let i=0;i<sz;i++){
    const b=Math.round(Math.max(0,Math.min(1,(getTerrainHeight(-hf+i/(sz-1)*sp,-hf+j/(sz-1)*sp)+80)/560))*255),k=(j*sz+i)*4;
    d[k]=d[k+1]=d[k+2]=b;d[k+3]=255;
  }
  const t=new T.DataTexture(d,sz,sz,T.RGBAFormat);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
