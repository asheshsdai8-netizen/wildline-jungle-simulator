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
 body:mat(0xd45a20,.3,.28), black:mat(0x171b1b,.65), rubber:mat(0x111313,.96),
 metal:mat(0xb8c1c0,.25,.82), glass:mat(0x172c34,.17,.25,{transparent:true,opacity:.82}),
 white:mat(0xf2ead7,.25,.2), red:mat(0x9c2119,.35,.15),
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
ribbon(10,.015,M.trackEdge);ribbon(8.5,.035,M.track);
const centerLine=new THREE.Mesh(new THREE.TubeGeometry(curve,500,.045,6,true),mat(0xc6a46c,.9));
centerLine.position.y=.075;scene.add(centerLine);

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

// Detailed miniature rally buggy: roll cage, windows, lights, bumpers and chunky tires.
const chassis=new CANNON.Body({mass:18,position:new CANNON.Vec3(0,1.25,0),angularDamping:.32,linearDamping:.015,material:tireMat});
chassis.addShape(new CANNON.Box(new CANNON.Vec3(.43,.19,.72)));
world.addBody(chassis);
const vehicle=new CANNON.RaycastVehicle({chassisBody:chassis,indexRightAxis:0,indexUpAxis:1,indexForwardAxis:2});
const wheelOptions={radius:.27,directionLocal:new CANNON.Vec3(0,-1,0),suspensionStiffness:38,suspensionRestLength:.24,frictionSlip:5.2,dampingRelaxation:2.5,dampingCompression:4.8,maxSuspensionForce:9000,rollInfluence:.08,axleLocal:new CANNON.Vec3(-1,0,0),chassisConnectionPointLocal:new CANNON.Vec3(0,0,0),isFrontWheel:false};
for(const [x,z,front] of [[-.39,.49,true],[.39,.49,true],[-.39,-.49,false],[.39,-.49,false]]){
 vehicle.addWheel({...wheelOptions,chassisConnectionPointLocal:new CANNON.Vec3(x,-.08,z),isFrontWheel:front});
}
vehicle.addToWorld(world);
const car=new THREE.Group();scene.add(car);
const shell=new THREE.Group();car.add(shell);
box(shell,.83,.25,1.35,M.body,0,.13,0);
box(shell,.69,.24,.72,M.body,0,.36,-.18);
const cabin=box(shell,.62,.37,.64,M.glass,0,.58,-.2);
box(shell,.68,.07,.69,M.body,0,.79,-.2);
box(shell,.72,.1,.12,M.black,0,.26,.68);
box(shell,.9,.12,.12,M.metal,0,.12,.78);
box(shell,.88,.12,.12,M.metal,0,.12,-.77);
for(const x of [-.34,.34]){
 // Roll cage posts and roof rails.
 const post= new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.66,8),M.black);
 post.position.set(x,.62,-.18);post.rotation.z=x>0?-.18:.18;post.castShadow=true;shell.add(post);
 box(shell,.09,.12,.08,M.white,x,.42,.64);
 box(shell,.12,.13,.08,M.red,x,.35,-.69);
}
for(const x of [-.25,.25]){
 const lamp=new THREE.Mesh(new THREE.SphereGeometry(.075,12,10),mat(0xfff0c9,.25,0,{emissive:0xffd77a,emissiveIntensity:.8}));
 lamp.position.set(x,.28,.69);shell.add(lamp);
}
for(let x of [-.42,.42]){
 const side=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.82,8),M.metal);side.rotation.x=Math.PI/2;side.position.set(x,.13,0);shell.add(side);
}
const wheelMeshes=[];
for(let i=0;i<4;i++){
 const w=new THREE.Group();
 const tire=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.18,24),M.rubber);tire.rotation.z=Math.PI/2;tire.castShadow=true;w.add(tire);
 const rim=new THREE.Mesh(new THREE.CylinderGeometry(.145,.145,.19,16),M.metal);rim.rotation.z=Math.PI/2;w.add(rim);
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.2,12),M.black);hub.rotation.z=Math.PI/2;w.add(hub);
 // Tread blocks around the tire circumference.
 for(let n=0;n<12;n++){const a=n*Math.PI/6;const tread=box(w,.205,.045,.075,M.black,0,Math.cos(a)*.265,Math.sin(a)*.265);tread.rotation.x=a;}
 car.add(w);wheelMeshes.push(w);
}
const shadow=new THREE.Mesh(new THREE.CircleGeometry(.95,32),new THREE.MeshBasicMaterial({color:0x10150e,transparent:true,opacity:.22,depthWrite:false}));
shadow.rotation.x=-Math.PI/2;shadow.position.y=-.11;car.add(shadow);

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
function recover(){chassis.position.set(0,1.4,0);chassis.quaternion.set(0,0,0,1);chassis.velocity.set(0,0,0);chassis.angularVelocity.set(0,0,0);chassis.wakeUp();toast('Buggy reset to the start');}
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
let previous=performance.now(),accumulator=0;
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-previous)/1000,.04);previous=now;drive(dt);accumulator+=dt;while(accumulator>=1/60){world.step(1/60);accumulator-=1/60;}syncCar();followCamera(dt);renderer.render(scene,camera);}
const loading=$('#loading');
async function boot(){
 try{
  for(let i=0;i<=10;i++){if($('#progress'))$('#progress').style.width=(i*10)+'%';if($('#loadmsg'))$('#loadmsg').textContent=['Preparing the mini buggy…','Building the dirt circuit…','Planting the rainforest…','Adding rocks and barriers…','Assembling the roll cage…','Fitting chunky tires…','Tuning the suspension…','Lighting the course…','Checking the controls…','Starting the engine…','Ready to race!'][i];await new Promise(r=>setTimeout(r,65));}
  if(loading){loading.style.opacity=0;setTimeout(()=>loading.remove(),600);}
  toast('WASD / arrow keys to drive · C camera · R reset');requestAnimationFrame(animate);
 }catch(e){console.error(e);if($('#loadmsg'))$('#loadmsg').textContent='Could not start: '+e.message;}
}
boot();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
