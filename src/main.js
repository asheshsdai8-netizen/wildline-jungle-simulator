import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js';
import * as CANNON from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js';

const $=s=>document.querySelector(s), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9bb8c2);
scene.fog=new THREE.Fog(0x9bb8c2,65,240);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,500);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
$('#game').appendChild(renderer.domElement);

const world=new CANNON.World({gravity:new CANNON.Vec3(0,-9.82,0)});
world.broadphase=new CANNON.SAPBroadphase(world);
world.allowSleep=true;
world.defaultContactMaterial.friction=.7;
const groundMat=new CANNON.Material('ground'), tireMat=new CANNON.Material('tires');
world.addContactMaterial(new CANNON.ContactMaterial(groundMat,tireMat,{friction:1.15,restitution:.02}));

scene.add(new THREE.HemisphereLight(0xdff4ff,0x4b5939,1.45));
const sun=new THREE.DirectionalLight(0xffedcf,3.1);
sun.position.set(-45,75,35);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-90;sun.shadow.camera.right=90;
sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;
sun.shadow.bias=-.00018;scene.add(sun);

const mat=(color,roughness=.8,metalness=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
const M={
 grass:mat(0x527c42,1), grass2:mat(0x78944b,1), dirt:mat(0x806044,1),
 track:mat(0x574330,1), trackEdge:mat(0x9b7950,1), bark:mat(0x59402a,1),
 leaf:mat(0x245337,1), leaf2:mat(0x397448,1), rock:mat(0x777b70,1),
 body:mat(0x1267ad,.24,.42), black:mat(0x111719,.62), rubber:mat(0x101212,.98),
 metal:mat(0xb9c5c9,.2,.86), glass:mat(0x102a38,.12,.32,{transparent:true,opacity:.78}),
 white:mat(0xf5f0dc,.2,.25), red:mat(0xa51f19,.28,.22),
 chrome:mat(0xd5e0e2,.16,.9), grille:mat(0x090f12,.5,.25), mud:mat(0x493322,1),
};
function box(parent,w,h,d,material,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function cylinder(parent,r1,r2,h,material,x,y,z,segments=12){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o;}

// Large grassy practice area and a winding miniature rally course.
const floor=new THREE.Mesh(new THREE.PlaneGeometry(420,420),M.grass);
floor.rotation.x=-Math.PI/2;floor.position.y=-.16;floor.receiveShadow=true;scene.add(floor);
const groundBody=new CANNON.Body({mass:0,material:groundMat,shape:new CANNON.Plane()});
groundBody.quaternion.setFromEuler(-Math.PI/2,0,0);groundBody.position.y=-.16;world.addBody(groundBody);

function trackPoint(t){
 const a=t*Math.PI*2;
 return new THREE.Vector3(Math.sin(a)*34+Math.sin(a*2)*5,0,Math.cos(a)*25);
}
const trackPoints=[];
for(let i=0;i<180;i++)trackPoints.push(trackPoint(i/180));
const curve=new THREE.CatmullRomCurve3(trackPoints,true,'catmullrom',.22);
function ribbon(width,y,material){
 const verts=[],indices=[],steps=500;
 for(let i=0;i<=steps;i++){
  const t=i/steps,p=curve.getPointAt(t),tan=curve.getTangentAt(t);
  const side=new THREE.Vector3(-tan.z,0,tan.x).normalize();
  const l=p.clone().addScaledVector(side,width/2),r=p.clone().addScaledVector(side,-width/2);
  verts.push(l.x,y,l.z,r.x,y,r.z);
  if(i<steps){const n=i*2;indices.push(n,n+1,n+2,n+1,n+3,n+2);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();
 const mesh=new THREE.Mesh(g,material);mesh.receiveShadow=true;scene.add(mesh);
}
ribbon(11,.015,M.trackEdge);ribbon(8.8,.035,M.track);
// Wet wheel ruts and reflective puddles along the muddy jungle route.
const rutMat=mat(0x34291f,.72,.02);
for(const offset of [-1.35,1.35]){
 const pts=[];for(let i=0;i<=420;i++){const p=curve.getPointAt(i/420),tan=curve.getTangentAt(i/420),side=new THREE.Vector3(-tan.z,0,tan.x);p.addScaledVector(side,offset);pts.push(p);}
 const rutCurve=new THREE.CatmullRomCurve3(pts);
 const rut=new THREE.Mesh(new THREE.TubeGeometry(rutCurve,420,.23,5,false),rutMat);rut.position.y=.052;scene.add(rut);
}
for(let i=0;i<52;i++){
 const p=curve.getPointAt((i+.35)/52),tan=curve.getTangentAt((i+.35)/52),side=new THREE.Vector3(-tan.z,0,tan.x);p.addScaledVector(side,(Math.random()-.5)*7.1);
 const puddle=new THREE.Mesh(new THREE.CircleGeometry(.25+Math.random()*.9,20),new THREE.MeshPhysicalMaterial({color:0x293b37,roughness:.12,metalness:.2,clearcoat:1,clearcoatRoughness:.08,transparent:true,opacity:.76}));
 puddle.rotation.x=-Math.PI/2;puddle.position.set(p.x,.064,p.z);puddle.scale.y=.45;scene.add(puddle);
}
const centerLine=new THREE.Mesh(new THREE.TubeGeometry(curve,500,.025,6,true),mat(0x806448,.95));
centerLine.position.y=.078;scene.add(centerLine);

// Course-side stones, tire barriers, small flags and scenery.
for(let i=0;i<115;i++){
 const t=i/115,p=curve.getPointAt(t),tan=curve.getTangentAt(t),side=new THREE.Vector3(-tan.z,0,tan.x);
 for(const s of [-1,1]){
  if(i%2===0){const pos=p.clone().addScaledVector(side,s*(6.2+Math.random()*1.2));
   const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.35+Math.random()*.45,1),M.rock);
   rock.position.set(pos.x,.18,pos.z);rock.scale.y=.6;rock.rotation.set(Math.random(),Math.random(),Math.random());rock.castShadow=true;scene.add(rock);
  }
 }
}
for(let i=0;i<42;i++){
 const t=i/42,p=curve.getPointAt(t),tan=curve.getTangentAt(t),side=new THREE.Vector3(-tan.z,0,tan.x);
 const pos=p.clone().addScaledVector(side,(i%2?1:-1)*6.1);
 const tire=new THREE.Mesh(new THREE.TorusGeometry(.42,.16,8,14),M.black);
 tire.position.set(pos.x,.42,pos.z);tire.rotation.y=Math.atan2(tan.x,tan.z);tire.castShadow=true;scene.add(tire);
}
function tree(x,z,s=1){
 const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);scene.add(g);
 cylinder(g,.25,.38,3.8,M.bark,0,1.9,0,8);
 for(let j=0;j<4;j++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.55+Math.random()*.6,1),Math.random()>.5?M.leaf:M.leaf2);crown.position.set((Math.random()-.5)*1.3,3.4+j*.38,(Math.random()-.5)*1.3);crown.scale.set(1,1.15,1);crown.castShadow=true;g.add(crown);}
}
for(let i=0;i<190;i++){
 const x=(Math.random()-.5)*190,z=(Math.random()-.5)*170;
 // Leave a clear safety margin around the racing circuit.
 if(Math.abs(x)<48&&Math.abs(z)<39)continue;
 tree(x,z,.65+Math.random()*.85);
}
for(let i=0;i<340;i++){
 const x=(Math.random()-.5)*180,z=(Math.random()-.5)*160;
 if(Math.abs(x)<46&&Math.abs(z)<37)continue;
 const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(.55+Math.random()*.55,1),M.leaf2);
 bush.position.set(x,.35,z);bush.scale.y=.65;bush.castShadow=true;scene.add(bush);
}
for(let i=0;i<95;i++){
 const x=(Math.random()-.5)*170,z=(Math.random()-.5)*150;
 if(Math.abs(x)<45&&Math.abs(z)<35)continue;
 const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.3+Math.random()*.8,1),M.rock);
 rock.position.set(x,.22,z);rock.scale.y=.6;rock.castShadow=true;scene.add(rock);
}

// Tiny-scale blue off-road Jeep with recognizable Wrangler grille and expedition details.
const chassis=new CANNON.Body({mass:18,position:new CANNON.Vec3(0,1.25,0),angularDamping:.32,linearDamping:.015,material:tireMat});
chassis.addShape(new CANNON.Box(new CANNON.Vec3(.43,.19,.72)));world.addBody(chassis);
const vehicle=new CANNON.RaycastVehicle({chassisBody:chassis,indexRightAxis:0,indexUpAxis:1,indexForwardAxis:2});
const wheelOptions={radius:.29,directionLocal:new CANNON.Vec3(0,-1,0),suspensionStiffness:42,suspensionRestLength:.26,frictionSlip:5.6,dampingRelaxation:2.5,dampingCompression:4.8,maxSuspensionForce:9500,rollInfluence:.075,axleLocal:new CANNON.Vec3(-1,0,0),chassisConnectionPointLocal:new CANNON.Vec3(0,0,0),isFrontWheel:false};
for(const [x,z,front] of [[-.43,.51,true],[.43,.51,true],[-.43,-.51,false],[.43,-.51,false]])vehicle.addWheel({...wheelOptions,chassisConnectionPointLocal:new CANNON.Vec3(x,-.08,z),isFrontWheel:front});
vehicle.addToWorld(world);
const car=new THREE.Group();scene.add(car);const shell=new THREE.Group();car.add(shell);
const blue=mat(0x0874c5,.2,.48),blueDark=mat(0x07518b,.26,.45),trim=mat(0x101719,.72),chrome=M.chrome;
box(shell,.91,.24,1.48,blue,0,.16,-.015);
box(shell,.88,.12,.49,blue,0,.29,.47);box(shell,.88,.11,.43,blue,0,.28,-.49);
box(shell,.77,.44,.72,blueDark,0,.55,-.22);
box(shell,.73,.31,.035,M.glass,0,.59,.155);box(shell,.72,.31,.035,M.glass,0,.59,-.59);
box(shell,.08,.34,.035,blue,0,.58,.17);box(shell,.08,.34,.035,blue,0,.58,-.61);
box(shell,.93,.09,.78,blue,0,.79,-.22);
for(const x of [-.31,.31]){box(shell,.035,.014,.43,blueDark,x,.353,.45);box(shell,.06,.025,.1,chrome,x,.33,.19);}
box(shell,.58,.205,.035,chrome,0,.29,.735);box(shell,.535,.17,.025,M.grille,0,.29,.758);
for(let i=-3;i<=3;i++)box(shell,.035,.15,.018,chrome,i*.073,.29,.777);
for(const x of [-.365,.365]){
 const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.055,24),chrome);lamp.rotation.x=Math.PI/2;lamp.position.set(x,.34,.755);shell.add(lamp);
 const lens=new THREE.Mesh(new THREE.CircleGeometry(.085,24),new THREE.MeshStandardMaterial({color:0xfff5d9,emissive:0xffe7a1,emissiveIntensity:.85,roughness:.18}));lens.position.set(x,.34,.787);shell.add(lens);
 box(shell,.12,.055,.025,mat(0xffa22c,.25,0,{emissive:0x6b3100}),x,.2,.77);
}
box(shell,1.04,.13,.16,trim,0,.12,.82);box(shell,1.04,.12,.16,trim,0,.12,-.81);
for(const x of [-.34,.34]){
 const hook=cylinder(shell,.035,.035,.12,chrome,x,.08,.9,10);hook.rotation.x=Math.PI/2;
 box(shell,.1,.09,.17,trim,x,.48,.05);box(shell,.11,.09,.025,chrome,x*1.4,.67,.205);
 box(shell,.08,.07,.9,trim,x*1.1,.11,-.08);
}
for(const x of [-.461,.461]){
 box(shell,.018,.28,.48,blueDark,x,.48,-.22);box(shell,.026,.025,.13,chrome,x*1.03,.56,-.36);
 for(const z of [-.48,.04])box(shell,.025,.025,.36,trim,x,.78,z);
}
const spare=new THREE.Group();spare.position.set(0,.46,-.68);spare.rotation.x=Math.PI/2;shell.add(spare);
const spareTire=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.14,24),M.rubber);spareTire.rotation.x=Math.PI/2;spare.add(spareTire);
const spareRim=new THREE.Mesh(new THREE.CylinderGeometry(.115,.115,.15,16),chrome);spareRim.rotation.x=Math.PI/2;spare.add(spareRim);
for(const x of [-.46,.46])for(const z of [-.51,.51]){const arch=new THREE.Mesh(new THREE.TorusGeometry(.31,.055,8,24,Math.PI),trim);arch.rotation.y=Math.PI/2;arch.position.set(x,.19,z);shell.add(arch);}
for(const z of [-.48,.08])box(shell,.035,.045,.78,trim,0,.86,z);
for(const x of [-.32,.32]){box(shell,.045,.045,.82,chrome,x,.88,-.2);const l=new THREE.Mesh(new THREE.SphereGeometry(.045,12,10),new THREE.MeshStandardMaterial({color:0xffefc7,emissive:0xffd47a,emissiveIntensity:.55}));l.position.set(x,.91,.24);shell.add(l);}
const wheelMeshes=[];
for(let i=0;i<4;i++){
 const w=new THREE.Group();const tire=new THREE.Mesh(new THREE.CylinderGeometry(.29,.29,.2,32),M.rubber);tire.rotation.z=Math.PI/2;tire.castShadow=true;w.add(tire);
 const sidewall=new THREE.Mesh(new THREE.TorusGeometry(.235,.018,8,28),mat(0x292e2c,.95));sidewall.rotation.y=Math.PI/2;w.add(sidewall);
 const rim=new THREE.Mesh(new THREE.CylinderGeometry(.155,.155,.21,20),chrome);rim.rotation.z=Math.PI/2;w.add(rim);
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.22,16),trim);hub.rotation.z=Math.PI/2;w.add(hub);
 for(let n=0;n<24;n++){const a=n*Math.PI/12,t=box(w,.19,.055,.09,trim,0,Math.cos(a)*.285,Math.sin(a)*.285);t.rotation.x=a;}
 for(let n=0;n<8;n++){const a=n*Math.PI/4,t=box(w,.025,.12,.025,chrome,0,Math.cos(a)*.09,Math.sin(a)*.09);t.rotation.x=a;}
 car.add(w);wheelMeshes.push(w);
}
const shadow=new THREE.Mesh(new THREE.CircleGeometry(1.05,32),new THREE.MeshBasicMaterial({color:0x10150e,transparent:true,opacity:.25,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-.11;car.add(shadow);

let camMode=0,weather=0,lightsOn=false,steer=0,trip=0,fuel=100,lastX=0,lastZ=0;
let orbitX=0,orbitY=.22,zoom=1,mouse=false,lastMouse=[0,0];
const keys={},touch={};
addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.code==='KeyC')cycleCam();if(e.code==='KeyH')toggleLights();if(e.code==='KeyR')recover();});
addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('pointerdown',e=>{mouse=true;lastMouse=[e.clientX,e.clientY];});
addEventListener('pointerup',()=>mouse=false);
addEventListener('pointermove',e=>{if(mouse){orbitX-=(e.clientX-lastMouse[0])*.004;orbitY=clamp(orbitY+(e.clientY-lastMouse[1])*.003,-.1,.9);lastMouse=[e.clientX,e.clientY];}});
addEventListener('wheel',e=>zoom=clamp(zoom+e.deltaY*.001,.65,1.7),{passive:true});
document.querySelectorAll('.touchbtn').forEach(el=>{const k=el.dataset.key;el.addEventListener('pointerdown',e=>{e.preventDefault();touch[k]=true;el.setPointerCapture(e.pointerId);});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>el.addEventListener(ev,()=>touch[k]=false));});

function toast(t){const el=$('#toast');if(!el)return;el.textContent=t;el.style.opacity=1;clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.opacity=0,1700);}
function cycleCam(){camMode=(camMode+1)%3;$('#cam').textContent='CAM · '+['CHASE','LOW','HOOD'][camMode];}
function toggleLights(){lightsOn=!lightsOn;$('#lights').textContent='LIGHTS · '+(lightsOn?'ON':'OFF');}
function recover(){chassis.position.set(0,1.4,0);chassis.quaternion.set(0,0,0,1);chassis.velocity.set(0,0,0);chassis.angularVelocity.set(0,0,0);chassis.wakeUp();toast('Jeep recovered to the trail');}
$('#cam').onclick=cycleCam;$('#lights').onclick=toggleLights;$('#reset').onclick=recover;
$('#weather').onclick=()=>{weather=(weather+1)%3;const colors=[0x9bb8c2,0x84949a,0x596c79];scene.background.setHex(colors[weather]);scene.fog.color.setHex(colors[weather]);sun.intensity=[3.1,1.7,.8][weather];$('#weather').textContent='WEATHER · '+['CLEAR','CLOUDY','DUSK'][weather];toast('Weather changed');};
$('#settingsbtn').onclick=()=>$('#settings').style.display=$('#settings').style.display==='block'?'none':'block';
$('#closeSettings').onclick=()=>$('#settings').style.display='none';
$('#quality').onchange=e=>{const q=e.target.value;renderer.shadowMap.enabled=q!=='Low';renderer.setPixelRatio(Math.min(devicePixelRatio,q==='High'?2:q==='Medium'?1.5:1));toast(q+' graphics');};
$('#time').onchange=e=>{const v=e.target.value;sun.intensity=v==='night'?.22:v==='sunset'?1.45:3.1;scene.background.setHex(v==='night'?0x172433:v==='sunset'?0xc18a68:0x9bb8c2);scene.fog.color.copy(scene.background);if(v==='night'&&!lightsOn)toggleLights();toast('Time: '+v);};
$('#volume').oninput=()=>{};

let audioCtx,osc,gain;
function startAudio(){if(audioCtx)return;audioCtx=new (window.AudioContext||window.webkitAudioContext)();osc=audioCtx.createOscillator();gain=audioCtx.createGain();const filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=260;osc.type='sawtooth';osc.frequency.value=55;gain.gain.value=0;osc.connect(filter).connect(gain).connect(audioCtx.destination);osc.start();renderer.domElement.addEventListener('pointerdown',()=>audioCtx.resume(),{once:true});}
startAudio();

function drive(dt){
 const down=k=>keys[k];
 const gas=down('KeyW')||down('ArrowUp')||touch.gas;
 const reverse=down('KeyS')||down('ArrowDown')||touch.brake;
 const left=down('KeyA')||down('ArrowLeft')||touch.left;
 const right=down('KeyD')||down('ArrowRight')||touch.right;
 const hand=down('Space');
 steer+=( ((left?1:0)-(right?1:0))-steer)*Math.min(1,dt*7);
 const speed=chassis.velocity.length();
 const forward=chassis.vectorToWorldFrame(new CANNON.Vec3(0,0,1));
 const longitudinal=chassis.velocity.dot(forward);
 const force=gas?(longitudinal<-.3?0:-250):reverse?(longitudinal>1?0:150):0;
 for(let i=0;i<4;i++){vehicle.applyEngineForce(force,i);vehicle.setBrake(hand?12:reverse&&longitudinal>1?10:0,i);}
 vehicle.setSteeringValue(steer*.43,0);vehicle.setSteeringValue(steer*.43,1);
 if(speed>22)chassis.velocity.scale(22/speed,chassis.velocity);
 fuel=Math.max(0,fuel-dt*(gas?.008:.0002));
 if(chassis.position.y< -4||Math.abs(chassis.position.x)>190||Math.abs(chassis.position.z)>190)recover();
 const dx=chassis.position.x-lastX,dz=chassis.position.z-lastZ;trip+=Math.hypot(dx,dz);lastX=chassis.position.x;lastZ=chassis.position.z;
 if(audioCtx){osc.frequency.setTargetAtTime(48+Math.abs(longitudinal)*13+(gas?38:0),audioCtx.currentTime,.08);gain.gain.setTargetAtTime($('#volume')?Number($('#volume').value)*.055:0,audioCtx.currentTime,.1);}
 $('#speed').textContent=Math.round(Math.abs(longitudinal)*3.6);
 $('#gear').textContent=longitudinal<-.3?'R':speed<.35?'N':'D';
 $('#rpmbar').style.width=clamp((48+Math.abs(longitudinal)*13+(gas?38:0))/180*100,8,100)+'%';
 $('#fuelbar').style.width=fuel+'%';$('#damage').textContent='0%';$('#trip').textContent=(trip/1000).toFixed(2)+' km';
 $('#surface').textContent='DIRT';const heading=(Math.atan2(forward.x,forward.z)*180/Math.PI+360)%360;
 $('#heading').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(heading/45)%8];
}
function syncCar(){
 const p=chassis.position,q=chassis.quaternion;
 car.position.set(p.x,p.y,p.z);car.quaternion.set(q.x,q.y,q.z,q.w);
 const inv=new THREE.Quaternion(q.x,q.y,q.z,q.w).invert();
 for(let i=0;i<4;i++){
  vehicle.updateWheelTransform(i);const t=vehicle.wheelInfos[i].worldTransform;
  const local=new THREE.Vector3(t.position.x-p.x,t.position.y-p.y,t.position.z-p.z).applyQuaternion(inv);
  wheelMeshes[i].position.copy(local);
  wheelMeshes[i].quaternion.copy(inv).multiply(new THREE.Quaternion(t.quaternion.x,t.quaternion.y,t.quaternion.z,t.quaternion.w));
 }
}
function followCamera(dt){
 const p=chassis.position,q=chassis.quaternion;
 const f=new CANNON.Vec3(0,0,-1);q.vmult(f,f);
 let target,desired;
 if(camMode===2){target=new THREE.Vector3(p.x,p.y+.7,p.z);desired=new THREE.Vector3(p.x+f.x*.75,p.y+.66,p.z+f.z*.75);}
 else{const back=new THREE.Vector3(-f.x,0,-f.z);back.applyEuler(new THREE.Euler(orbitY,orbitX,0,'YXZ'));const dist=(camMode===1?5.5:7.2)*zoom;target=new THREE.Vector3(p.x,p.y+.45,p.z);desired=target.clone().add(back.multiplyScalar(dist)).add(new THREE.Vector3(0,(camMode===1?2.1:3.1)*zoom,0));}
 camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target);
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

const raceUI={lap:document.querySelector('#lap'),time:document.querySelector('#racetime'),pos:document.querySelector('#position'),order:document.querySelector('#order'),panel:document.querySelector('#raceactions'),count:document.querySelector('#countdown')};
const race={state:'grid',lap:0,cp:0,elapsed:0,count:3,finished:false};const totalLaps=3,checkpointCount=8,aiDrivers=[];
const aiColors=[0xe6a72e,0xd94b35,0x5c9cdb,0x78bd75,0xd6d0c2];
function trackPose(t,side=0){const p=curve.getPointAt((t%1+1)%1),tan=curve.getTangentAt((t%1+1)%1),n=new THREE.Vector3(-tan.z,0,tan.x).normalize();p.addScaledVector(n,side);return{p,tan,angle:Math.atan2(tan.x,tan.z)};}
function makeAICar(color){const g=car.clone(true);g.traverse(o=>{if(o.isMesh&&o.material&&o.material.color&&o.material!==M.rubber&&o.material!==M.black){o.material=o.material.clone();o.material.color.setHex(color);}});scene.add(g);return g;}
for(let i=0;i<5;i++)aiDrivers.push({mesh:makeAICar(aiColors[i]),t:.965-i*.014,speed:.032+i*.001,lap:0,finished:false,name:['MUDSPIN','FERN FOX','RIDGEBACK','WILDCARD','NIGHTJAR'][i]});
function placeOnGrid(){const q=trackPose(.985);chassis.position.set(q.p.x,.8,q.p.z);chassis.quaternion.setFromAxisAngle(new CANNON.Vec3(0,1,0),q.angle);chassis.velocity.set(0,0,0);chassis.angularVelocity.set(0,0,0);aiDrivers.forEach((a,i)=>{const p=trackPose(.965-i*.018,(i%2?1:-1)*1.2);a.t=.965-i*.018;a.lap=0;a.finished=false;a.mesh.position.set(p.p.x,.42,p.p.z);a.mesh.rotation.y=p.angle;});syncCar();}
function makeGate(t){const p=curve.getPointAt(t),tan=curve.getTangentAt(t),g=new THREE.Group();g.position.set(p.x,0,p.z);g.rotation.y=Math.atan2(tan.x,tan.z);scene.add(g);const gold=mat(0xe5bd67,.4,.3);for(const x of [-5.15,5.15]){const post=new THREE.Mesh(new THREE.BoxGeometry(.22,2.8,.22),gold);post.position.set(x,1.4,0);post.castShadow=true;g.add(post);}const beam=new THREE.Mesh(new THREE.BoxGeometry(10.5,.24,.3),gold);beam.position.y=2.8;g.add(beam);}
makeGate(0);for(let i=1;i<checkpointCount;i++){const p=curve.getPointAt(i/checkpointCount),r=new THREE.Mesh(new THREE.TorusGeometry(5.3,.04,6,48),new THREE.MeshBasicMaterial({color:0x9bd6b2,transparent:true,opacity:.2}));r.position.set(p.x,.16,p.z);r.rotation.x=Math.PI/2;scene.add(r);}
function startRace(){race.state='countdown';race.lap=0;race.cp=0;race.elapsed=0;race.count=3;race.finished=false;placeOnGrid();raceUI.panel.style.display='none';raceUI.count.textContent='3';}
document.querySelector('#startRace').onclick=startRace;
function formatRaceTime(t){const m=Math.floor(t/60),s=t%60;return String(m).padStart(2,'0')+':'+s.toFixed(1).padStart(4,'0');}
function updateRace(dt){
 if(race.state==='countdown'){race.count-=dt;raceUI.count.textContent=race.count>0?String(Math.ceil(race.count)):'GO!';if(race.count<=-.65){race.state='racing';raceUI.count.textContent='';}}
 if(race.state==='racing'){race.elapsed+=dt;const next=curve.getPointAt(((race.cp+1)/checkpointCount)%1);if(Math.hypot(chassis.position.x-next.x,chassis.position.z-next.z)<4.5){race.cp++;if(race.cp>=checkpointCount){race.cp=0;race.lap++;if(race.lap>=totalLaps){race.state='finished';race.finished=true;raceUI.panel.style.display='block';raceUI.panel.innerHTML='<div class="brand">RACE COMPLETE</div><h1>FINISH!</h1><p>TIME '+formatRaceTime(race.elapsed)+'<br>Race complete!</p><button onclick="location.reload()">RACE AGAIN</button>';}}}
 aiDrivers.forEach(a=>{if(a.finished)return;a.t+=a.speed*dt;if(a.t>=1){a.t-=1;a.lap++;if(a.lap>=totalLaps)a.finished=true;}const q=trackPose(a.t,(aiDrivers.indexOf(a)%2?1:-1)*1.25);a.mesh.position.set(q.p.x,.42,q.p.z);a.mesh.rotation.y=q.angle;});}
 const standings=[{name:'YOU',progress:race.lap+race.cp/checkpointCount,you:true},...aiDrivers.map(a=>({name:a.name,progress:a.lap+a.t,you:false}))].sort((a,b)=>b.progress-a.progress);
 raceUI.lap.textContent=Math.min(race.lap+1,totalLaps)+'/'+totalLaps;raceUI.time.textContent=formatRaceTime(race.elapsed);raceUI.pos.textContent=(standings.findIndex(x=>x.you)+1)+'/6';raceUI.order.innerHTML=standings.map((x,i)=>'<div class="'+(x.you?'you':'')+'">'+(i+1)+'. '+x.name+'</div>').join('');
}
placeOnGrid();

let previous=performance.now(),accumulator=0;
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-previous)/1000,.04);previous=now;drive(dt);updateRace(dt);accumulator+=dt;while(accumulator>=1/60){world.step(1/60);accumulator-=1/60;}syncCar();followCamera(dt);renderer.render(scene,camera);}
const loading=$('#loading');
async function boot(){
 try{
  for(let i=0;i<=10;i++){if($('#progress'))$('#progress').style.width=(i*10)+'%';if($('#loadmsg'))$('#loadmsg').textContent=['Preparing the mini buggy…','Building the dirt circuit…','Planting the rainforest…','Adding rocks and barriers…','Assembling the roll cage…','Fitting chunky tires…','Tuning the suspension…','Lighting the course…','Checking the controls…','Starting the engine…','Ready to race!'][i];await new Promise(r=>setTimeout(r,65));}
  if(loading){loading.style.opacity=0;setTimeout(()=>loading.remove(),600);}
  toast('Mini Jeep ready · WASD / arrows to drive · C camera · R reset');requestAnimationFrame(animate);
 }catch(e){console.error(e);if($('#loadmsg'))$('#loadmsg').textContent='Could not start: '+e.message;}
}
boot();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
