import * as T from 'three';

const M=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);return o;};
const sm=(c,r=.5,mt=.3)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:mt});
export function createCockpitFrame(scene){
  const group=new T.Group();if(scene)scene.add(group);
  const fr=sm(0x1d2733,.44,.56),cm=sm(0x121922,.78,.25),pn=sm(0x18212c,.58,.38),sv=sm(0xaab4c0,.28,.72),or=sm(0xff5a1f,.38,.2),iv=sm(0xf1f4f7,.34,.2);
  const arch=M(new T.TorusGeometry(.56,.013,8,30,Math.PI),fr,0,.16,-.56);arch.scale.set(1.14,.56,1);
  group.add(arch,M(new T.CylinderGeometry(.02,.023,.03,12),cm,0,.39,-.53));
  for(const s of[-1,1]){const p=M(new T.CylinderGeometry(.011,.014,.56,8),fr,s*.49,.06,-.56);p.rotation.set(.24,0,s*.26);group.add(p,M(new T.BoxGeometry(.048,.036,.82),fr,s*.48,-.22,-.28));}
  // Glareshield strictly ABOVE all 6 gauges (bottom y=-0.0795 at z=-0.625)
  group.add(M(new T.BoxGeometry(.62,.015,.14),cm,0,-.072,-.695),M(new T.BoxGeometry(.6,.004,.006),sv,0,-.079,-.624));
  const panelGroup=new T.Group();panelGroup.position.set(0,-.194,-.64);panelGroup.add(M(new T.BoxGeometry(.54,.222,.032),pn));group.add(panelGroup);
  const throttleLever=new T.Group();throttleLever.position.set(-.32,-.175,-.52);
  throttleLever.add(M(new T.CylinderGeometry(.006,.006,.085,8),sv,0,.042,0),M(new T.CylinderGeometry(.016,.016,.04,10).rotateZ(Math.PI/2),or,0,.085,0));
  const flapLever=new T.Group();flapLever.position.set(.32,-.185,-.52);
  flapLever.add(M(new T.CylinderGeometry(.005,.005,.072,8),sv,0,.036,0),M(new T.BoxGeometry(.028,.016,.022),sv,0,.072,0));
  group.add(M(new T.BoxGeometry(.075,.11,.18),cm,-.32,-.23,-.52),throttleLever,M(new T.BoxGeometry(.068,.1,.16),cm,.32,-.235,-.52),flapLever);
  const nose=M(new T.CylinderGeometry(.24,.38,1.15,16).rotateX(Math.PI/2),iv,0,-.34,-1.35);nose.scale.set(1.15,.55,1);
  group.add(nose,M(new T.BoxGeometry(.14,.02,1.05),or,0,-.2,-1.35));
  const propDiscs=[-1,1].map(s=>{const d=M(new T.CircleGeometry(.42,20),new T.MeshBasicMaterial({color:0xe2e8f0,transparent:true,opacity:.12,side:T.DoubleSide,depthWrite:false}),s*.96,-.19,-1.68);group.add(d);return d;});
  group.userData={panelGroup,throttleLever,flapLever,propDiscs};
  return{group,setVisible:b=>{group.visible=Boolean(b);}};
}
