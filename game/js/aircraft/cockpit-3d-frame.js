import * as T from 'three';

export function createCockpitFrame(scene){
  const g=new T.Group(),B=(w,h,d)=>new T.BoxGeometry(w,h,d),CY=(a,b,h,s=8)=>new T.CylinderGeometry(a,b,h,s);if(scene)scene.add(g);
  const fr=sm(0x1d2733,.44,.56),cm=sm(0x121922,.78,.25),pn=sm(0x18212c,.58,.38),sv=sm(0xaab4c0,.28,.72),or=sm(0xff5a1f,.38,.2),iv=sm(0xf1f4f7,.34,.2);
  const arch=M(new T.TorusGeometry(.56,.013,8,30,3.142),fr,0,.16,-.56);arch.scale.set(1.14,.56,1);g.add(arch,M(CY(.02,.023,.03,12),cm,0,.39,-.53));
  for(const s of[-1,1]){const p=M(CY(.011,.014,.56),fr,s*.49,.06,-.56);p.rotation.set(.24,0,s*.26);g.add(p,M(B(.048,.036,.82),fr,s*.48,-.22,-.28));}
  g.add(M(B(.62,.015,.14),cm,0,-.072,-.695),M(B(.6,.004,.006),sv,0,-.079,-.624));
  const panelGroup=new T.Group();panelGroup.position.set(0,-.194,-.64);panelGroup.add(M(B(.54,.222,.032),pn));g.add(panelGroup);
  const throttleLever=new T.Group();throttleLever.position.set(-.32,-.175,-.52);throttleLever.add(M(CY(.006,.006,.085),sv,0,.042),M(CY(.016,.016,.04,10).rotateZ(1.571),or,0,.085));
  const flapLever=new T.Group();flapLever.position.set(.32,-.185,-.52);flapLever.add(M(CY(.005,.005,.072),sv,0,.036),M(B(.028,.016,.022),sv,0,.072));
  g.add(M(B(.075,.11,.18),cm,-.32,-.23,-.52),throttleLever,M(B(.068,.1,.16),cm,.32,-.235,-.52),flapLever);
  const nose=M(CY(.24,.38,1.15,16).rotateX(1.571),iv,0,-.34,-1.35);nose.scale.set(1.15,.55,1);g.add(nose,M(B(.14,.02,1.05),or,0,-.2,-1.35));
  const propDiscs=[-1,1].map(s=>{const d=M(new T.CircleGeometry(.42,20),new T.MeshBasicMaterial({color:0xe2e8f0,transparent:true,opacity:.12,side:T.DoubleSide,depthWrite:false}),s*.96,-.19,-1.68);g.add(d);return d;});
  g.userData={panelGroup,throttleLever,flapLever,propDiscs};return{group:g,setVisible:b=>{g.visible=Boolean(b);}};
}
function M(g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);return o;}
function sm(c,r=.5,mt=.3){return new T.MeshStandardMaterial({color:c,roughness:r,metalness:mt});}
