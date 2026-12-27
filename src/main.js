import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js';
import * as CANNON from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js';

const $=s=>document.querySelector(s), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const loading=$('#loading'), progress=$('#progress'), loadmsg=$('#loadmsg');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x9bb7a1); scene.fog=new THREE.FogExp2(0x9bb7a1,.008);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,900);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7)); renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
$('#game').appendChild(renderer.domElement);

const world=new CANNON.World({gravity:new CANNON.Vec3(0,-9.82,0)}); world.broadphase=new CANNON.SAPBroadphase(world); world.allowSleep=true;
world.defaultContactMaterial.friction=.55; world.defaultContactMaterial.restitution=.02;
const matGround=new CANNON.Material('ground'), matTire=new CANNON.Material('tire');
world.addContactMaterial(new CANNON.ContactMaterial(matGround,matTire,{friction:.85,restitution:0}));
const ambient=new THREE.HemisphereLight(0xd9f2e1,0x263c2c,1.25);scene.add(ambient);
const sun=new THREE.DirectionalLight(0xffe5b8,3.0);sun.position.set(-90,140,60);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-110;sun.shadow.camera.right=110;sun.shadow.camera.top=110;sun.shadow.camera.bottom=-110;sun.shadow.bias=-.00025;scene.add(sun);

const mats={
 dirt:new THREE.MeshStandardMaterial({color:0x66503a,roughness:1}), mud:new THREE.MeshStandardMaterial({color:0x493b2d,roughness:.94}),
 grass:new THREE.MeshStandardMaterial({color:0x365d39,roughness:1}), leaf:new THREE.MeshStandardMaterial({color:0x28543a,roughness:.9}),
 leaf2:new THREE.MeshStandardMaterial({color:0x47764a,roughness:.9}), trunk:new THREE.MeshStandardMaterial({color:0x59422e,roughness:1}),
 rock:new THREE.MeshStandardMaterial({color:0x666d60,roughness:.95}), water:new THREE.MeshPhysicalMaterial({color:0x2c8290,roughness:.17,metalness:.12,transparent:true,opacity:.83,clearcoat:1}),
 glass:new THREE.MeshPhysicalMaterial({color:0x253a36,metalness:.3,roughness:.18,transparent:true,opacity:.48}),
 body:new THREE.MeshStandardMaterial({color:0x657c50,metalness:.42,roughness:.34}), rubber:new THREE.MeshStandardMaterial({color:0x171a18,roughness:.96}),
 metal:new THREE.MeshStandardMaterial({color:0x9ba59b,metalness:.8,roughness:.25}), light:new THREE.MeshStandardMaterial({color:0xffedc2,emissive:0xffd98a,emissiveIntensity:0}),
};
function box(parent,w,h,d,mat,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function terrainY(x,z){return 1.2*Math.sin(x*.035)*Math.cos(z*.028)+.55*Math.sin(z*.07+x*.02)+.18*Math.sin(x*.17)*Math.cos(z*.14)}
function makeTerrain(){
 const n=150,size=520,geo=new THREE.PlaneGeometry(size,size,n,n);geo.rotateX(-Math.PI/2);
 const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,terrainY(x,z));}geo.computeVertexNormals();
 const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x426a43,roughness:1}));mesh.receiveShadow=true;scene.add(mesh);
 const body=new CANNON.Body({mass:0,material:matGround,shape:new CANNON.Plane()});body.quaternion.setFromEuler(-Math.PI/2,0,0);body.position.y=-.12;world.addBody(body);
}
function roadPath(t){return new THREE.Vector3(Math.sin(t*.44)*36+Math.sin(t*.13)*17,terrainY(Math.sin(t*.44)*36+Math.sin(t*.13)*17,-t*15)+.12,-t*15)}
function makeRoad(){
 const pts=[];for(let i=0;i<=150;i++)pts.push(roadPath(i*.5));
 const curve=new THREE.CatmullRomCurve3(pts);const geo=new THREE.TubeGeometry(curve,950,3.6,8,false);
 const road=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x58432f,roughness:1}));road.receiveShadow=true;scene.add(road);
 // rough shoulders and occasional gravel strips
 const gravel=new THREE.MeshStandardMaterial({color:0x777363,roughness:1});
 for(let i=0;i<260;i++){const t=i*.29,p=roadPath(t),r=(Math.random()-.5)*10;const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.12+Math.random()*.3,0),gravel);rock.position.set(p.x+r,terrainY(p.x+r,p.z)+.1,p.z);rock.rotation.set(Math.random(),Math.random(),Math.random());rock.castShadow=true;scene.add(rock);}
}
function addTree(x,z,s=1){
 const y=terrainY(x,z),g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);scene.add(g);
 const h=4+Math.random()*5;const trunk= new THREE.Mesh(new THREE.CylinderGeometry(.22,.38,h,7),mats.trunk);trunk.position.y=h/2;trunk.castShadow=true;g.add(trunk);
 const crownY=h*.72;
 for(let i=0;i<5;i++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.6+Math.random()*.8,1),Math.random()>.45?mats.leaf:mats.leaf2);crown.position.set((Math.random()-.5)*2,crownY+Math.random()*2,(Math.random()-.5)*2);crown.scale.set(1.1,.9,1);crown.castShadow=true;g.add(crown);}
 // buttress roots
 for(let i=0;i<4;i++){const root=new THREE.Mesh(new THREE.ConeGeometry(.25,2,5),mats.trunk);root.position.set(Math.sin(i*Math.PI/2)*.5,.65,Math.cos(i*Math.PI/2)*.5);root.rotation.z=Math.sin(i*Math.PI/2)*.45;root.rotation.x=Math.cos(i*Math.PI/2)*.45;g.add(root);}
}
function addPalm(x,z,s=1){const y=terrainY(x,z),g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);scene.add(g);const tr=new THREE.Mesh(new THREE.CylinderGeometry(.13,.25,8,8),mats.trunk);tr.position.y=4;tr.rotation.z=.08;tr.castShadow=true;g.add(tr);for(let i=0;i<9;i++){const a=i*Math.PI*2/9,leaf=new THREE.Mesh(new THREE.ConeGeometry(.34,5,5),mats.leaf2);leaf.position.set(Math.cos(a)*1.8,7.3+Math.sin(i*2)*.25,Math.sin(a)*1.8);leaf.rotation.z=-Math.cos(a)*.85;leaf.rotation.x=Math.sin(a)*.85;leaf.castShadow=true;g.add(leaf);}}
function makeVegetation(){
 for(let i=0;i<520;i++){let x=(Math.random()-.5)*440,z=(Math.random()-.5)*440;if(Math.abs(x-roadPath(Math.abs(z)/15).x)<9)continue;addTree(x,z,.65+Math.random()*.8);}
 for(let i=0;i<90;i++){let x=(Math.random()-.5)*420,z=(Math.random()-.5)*420;addPalm(x,z,.65+Math.random()*.6);}
 const bushGeo=new THREE.IcosahedronGeometry(.8,1);const bushMat=mats.leaf2;
 for(let i=0;i<650;i++){let x=(Math.random()-.5)*440,z=(Math.random()-.5)*440;if(Math.abs(x-roadPath(Math.abs(z)/15).x)<6)continue;const b=new THREE.Mesh(bushGeo,bushMat);b.position.set(x,terrainY(x,z)+.35,z);b.scale.set(.8+Math.random(),.5+Math.random()*.6,.8+Math.random());b.castShadow=true;scene.add(b);}
}
function makeWater(){
 const river=new THREE.Mesh(new THREE.PlaneGeometry(25,190),mats.water);river.rotation.x=-Math.PI/2;river.position.set(67,.1,-125);scene.add(river);
 const bankMat=new THREE.MeshStandardMaterial({color:0x514a36,roughness:1});
 for(let i=0;i<24;i++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.7+Math.random()*1.5,1),mats.rock);rock.position.set(54+Math.random()*26,terrainY(60,-125)+.3,-35-i*8);rock.scale.y=.6;rock.castShadow=true;scene.add(rock);}
 // waterfall curtain and cliff
 const cliff=new THREE.Mesh(new THREE.BoxGeometry(17,13,5),mats.rock);cliff.position.set(80,6,-205);cliff.castShadow=true;scene.add(cliff);
 const fall=new THREE.Mesh(new THREE.PlaneGeometry(8,12),new THREE.MeshPhysicalMaterial({color:0x91d5dc,transparent:true,opacity:.65,roughness:.1,metalness:.1}));fall.position.set(73,5,-202.3);scene.add(fall);
}
function makeBridge(){const g=new THREE.Group();g.position.set(66,.5,-115);g.rotation.y=Math.PI/2;scene.add(g);const wood=new THREE.MeshStandardMaterial({color:0x62472f,roughness:1});for(let i=0;i<15;i++){const p=box(g,5,.22,.7,wood,0,0,(i-7)*.72);p.receiveShadow=true;}for(let side of [-1,1]){box(g,.22,.6,11,wood,side*2.35,.45,0);for(let i=0;i<5;i++)box(g,.18,1.5,.18,wood,side*2.35,.9,(i-2)*2.5);}}
function makeSUV(){
 const chassis=new CANNON.Body({mass:1250,position:new CANNON.Vec3(0,2.4,0),angularDamping:.42,linearDamping:.04,material:matTire});
 chassis.addShape(new CANNON.Box(new CANNON.Vec3(1.05,.42,2.05)),new CANNON.Vec3(0,0,0));world.addBody(chassis);
 const vehicle=new CANNON.RaycastVehicle({chassisBody:chassis,indexRightAxis:0,indexUpAxis:1,indexForwardAxis:2});
 const wheelOptions={radius:.48,directionLocal:new CANNON.Vec3(0,-1,0),suspensionStiffness:32,suspensionRestLength:.42,frictionSlip:4.2,dampingRelaxation:2.3,dampingCompression:4.5,maxSuspensionForce:100000,rollInfluence:.08, axleLocal:new CANNON.Vec3(-1,0,0),chassisConnectionPointLocal:new CANNON.Vec3(0,0,0),isFrontWheel:false};
 for(const [x,z,front] of [[-0.92,1.38,true],[.92,1.38,true],[-.92,-1.38,false],[.92,-1.38,false]]){
  vehicle.addWheel({...wheelOptions,chassisConnectionPointLocal:new CANNON.Vec3(x,-.18,z),isFrontWheel:front});
 }
 vehicle.addToWorld(world);
 const visual=new THREE.Group();scene.add(visual);
 const shell=new THREE.Group();visual.add(shell);
 box(shell,2.05,.75,4.0,mats.body,0,.25,0);
 box(shell,1.8,.78,2.0,mats.body,0,.93,-.25);
 const cabin=box(shell,1.67,.85,1.85,mats.glass,0,1.05,-.25);cabin.castShadow=false;
 box(shell,1.9,.13,2.05,mats.body,0,1.53,-.25);
 box(shell,.12,.22,3.65,mats.metal,-1.04,.28,0);box(shell,.12,.22,3.65,mats.metal,1.04,.28,0);
 box(shell,1.5,.12,.18,mats.metal,0,-.03,2.02);
 for(let x of [-.68,.68]){const head=box(shell,.42,.22,.08,mats.light,x,.48,2.04);head.userData.headlight=true;const tail=box(shell,.34,.25,.08,new THREE.MeshStandardMaterial({color:0x671d15,emissive:0x7b1008,emissiveIntensity:.2}),x,.43,-2.04);}
 // interior silhouettes and dashboard
 box(shell,1.45,.12,.35,new THREE.MeshStandardMaterial({color:0x171d1a,roughness:.8}),0,.62,.72);
 for(let x of [-.48,.48]){box(shell,.42,.58,.4,new THREE.MeshStandardMaterial({color:0x292f2a}),x,.45,-.3);box(shell,.42,.12,.4,new THREE.MeshStandardMaterial({color:0x292f2a}),x,.78,-.3);}
 const wheels=[];
 for(let i=0;i<4;i++){const wg=new THREE.Group();const tire=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.32,24),mats.rubber);tire.rotation.z=Math.PI/2;tire.castShadow=true;wg.add(tire);const rim=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.34,16),mats.metal);rim.rotation.z=Math.PI/2;wg.add(rim);visual.add(wg);wheels.push(wg);}
 const lightL=new THREE.SpotLight(0xffe8b4,0,48,Math.PI/6,.5,1.2);lightL.position.set(-.65,.6,2);lightL.target.position.set(-.65,-.1,18);visual.add(lightL,lightL.target);
 const lightR=lightL.clone();lightR.position.x=.65;lightR.target.position.x=.65;visual.add(lightR,lightR.target);
 return {chassis,vehicle,visual,shell,wheels,lights:[lightL,lightR]};
}
function makeRocks(){for(let i=0;i<180;i++){const x=(Math.random()-.5)*380,z=(Math.random()-.5)*380;if(Math.abs(x-roadPath(Math.abs(z)/15).x)<7)continue;const r=new THREE.Mesh(new THREE.DodecahedronGeometry(.5+Math.random()*1.5,0),mats.rock);r.position.set(x,terrainY(x,z)+.3,z);r.scale.y=.55+Math.random()*.6;r.rotation.set(Math.random(),Math.random(),Math.random());r.castShadow=true;r.receiveShadow=true;scene.add(r);}}
makeTerrain();makeRoad();makeWater();makeBridge();makeVegetation();makeRocks();
const suv=makeSUV();
let cameraMode=0,weatherMode=0,headlights=false,trip=0,lastPos=new THREE.Vector3(),fuel=100,damage=0,steer=0,throttle=0,brake=0;
const cameraNames=['CHASE','COCKPIT','HOOD','CINEMATIC'];
const weatherNames=['CLEAR','CLOUDY','RAIN','FOG','STORM'];
const keys={};let mouseDown=false,lastMouse=[0,0],orbitX=0,orbitY=.25,zoom=1;
addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.code==='KeyC')cycleCamera();if(e.code==='KeyH')toggleLights();if(e.code==='KeyR')recover();});
addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('pointerdown',e=>{mouseDown=true;lastMouse=[e.clientX,e.clientY];});
addEventListener('pointerup',()=>mouseDown=false);
addEventListener('pointermove',e=>{if(mouseDown){orbitX-=(e.clientX-lastMouse[0])*.005;orbitY=clamp(orbitY+(e.clientY-lastMouse[1])*.004,-.15,1.05);lastMouse=[e.clientX,e.clientY];}});
addEventListener('wheel',e=>zoom=clamp(zoom+e.deltaY*.001,.65,1.8),{passive:true});
function cycleCamera(){cameraMode=(cameraMode+1)%4;$('#cam').textContent='CAM · '+cameraNames[cameraMode];}
function toggleLights(){headlights=!headlights;suv.lights.forEach(l=>l.intensity=headlights?3.5:0);mats.light.emissiveIntensity=headlights?2:0;$('#lights').textContent='LIGHTS · '+(headlights?'ON':'OFF');}
function recover(){suv.chassis.position.set(0,3,0);suv.chassis.quaternion.set(0,0,0,1);suv.chassis.velocity.set(0,0,0);suv.chassis.angularVelocity.set(0,0,0);suv.chassis.wakeUp();damage=Math.max(0,damage-10);toast('Vehicle recovered at the trailhead');}
function toast(t){const el=$('#toast');el.textContent=t;el.style.opacity=1;clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.opacity=0,1800);}
$('#cam').onclick=cycleCamera;$('#lights').onclick=toggleLights;$('#reset').onclick=recover;
$('#weather').onclick=()=>{weatherMode=(weatherMode+1)%weatherNames.length;setWeather();};
function setWeather(){const w=weatherMode;const bg=[0x9bb7a1,0x7f9588,0x687c78,0x75827e,0x465b60][w];scene.background.setHex(bg);scene.fog.color.setHex(bg);scene.fog.density=[.008,.011,.012,.025,.017][w];sun.intensity=[3,1.8,1.1,.9,.55][w];ambient.intensity=[1.25,.9,.65,.8,.55][w];$('#weather').textContent='WEATHER · '+weatherNames[w];toast('Weather: '+weatherNames[w]);}
$('#settingsbtn').onclick=()=>$('#settings').style.display=$('#settings').style.display==='block'?'none':'block';$('#closeSettings').onclick=()=>$('#settings').style.display='none';
$('#quality').onchange=e=>{const q=e.target.value;renderer.shadowMap.enabled=q!=='Low';renderer.setPixelRatio(Math.min(devicePixelRatio,q==='High'?2:q==='Medium'?1.5:1));toast(q+' graphics enabled');localStorage.setItem('wildline-quality',q);};
$('#time').onchange=e=>{const v=e.target.value;sun.position.set(v==='sunset'?80:-90, v==='night'?25:140,60);sun.intensity=v==='night'?.12:v==='sunset'?1.3:3;scene.background.setHex(v==='night'?0x101c28:v==='sunset'?0xc17c5c:0x9bb7a1);ambient.intensity=v==='night'?.3:v==='sunset'?.8:1.25;if(v==='night'&&!headlights)toggleLights();toast('Time: '+v);localStorage.setItem('wildline-time',v);};
$('#volume').oninput=e=>{engineGain.gain.value=+e.target.value;};
const touchState={};document.querySelectorAll('.touchbtn').forEach(el=>{const k=el.dataset.key;el.addEventListener('pointerdown',e=>{e.preventDefault();touchState[k]=true;el.setPointerCapture(e.pointerId);});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>el.addEventListener(ev,()=>touchState[k]=false));});
let audioCtx,engineOsc,engineGain;
function initAudio(){if(audioCtx)return;audioCtx=new (window.AudioContext||window.webkitAudioContext)();engineOsc=audioCtx.createOscillator();engineGain=audioCtx.createGain();const filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=240;engineOsc.type='sawtooth';engineOsc.frequency.value=45;engineGain.gain.value=0;engineOsc.connect(filter).connect(engineGain).connect(audioCtx.destination);engineOsc.start();renderer.domElement.addEventListener('pointerdown',()=>audioCtx.resume(),{once:true});}
initAudio();
function updateDriving(dt){
 const k=(code)=>keys[code];
 const gas=k('KeyW')||k('ArrowUp')||touchState.gas, rev=k('KeyS')||k('ArrowDown')||touchState.brake, left=k('KeyA')||k('ArrowLeft')||touchState.left,right=k('KeyD')||k('ArrowRight')||touchState.right,hand=k('Space');
 throttle=gas?1:0;brake=rev?1:0;
 const speed=suv.chassis.velocity.length();
 const surface=weatherMode===2||weatherMode===4?'WET MUD':Math.abs(suv.chassis.position.x-roadPath(Math.abs(suv.chassis.position.z)/15).x)<6?'DIRT':'GRASS';
 const grip=surface==='WET MUD'?.62:surface==='DIRT'?.9:.72;
 steer+=( (left?1:0)-(right?1:0) - steer)*Math.min(1,dt*5);
 const maxSteer=.48;vehicleSteer(steer*maxSteer);
 const forward=suv.chassis.vectorToWorldFrame(new CANNON.Vec3(0,0,1));
 const longitudinal=suv.chassis.velocity.dot(forward);
 let engineForce=gas?(longitudinal<-.5?0:-3700):0;
 if(rev){if(longitudinal>1)engineForce=0;else engineForce=2200;}
 for(let i=0;i<4;i++){suv.vehicle.applyEngineForce(i>=2?engineForce*.88:engineForce*.72,i);suv.vehicle.setBrake(hand?65:rev&&longitudinal>1?45:0,i);}
 if(hand){for(let i=2;i<4;i++)suv.vehicle.setBrake(75,i);}
 if(speed>38)suv.chassis.velocity.scale(38/speed,suv.chassis.velocity);
 if(surface==='WET MUD')suv.chassis.velocity.scale(.999, suv.chassis.velocity);
 const p=suv.chassis.position;
 if(p.y< -5||Math.abs(p.x)>245||Math.abs(p.z)>245)recover();
 if(suv.chassis.quaternion.y>0.72||suv.chassis.quaternion.y<-.72){} // rollover is recoverable with R
 const pos=new THREE.Vector3(p.x,p.y,p.z);trip+=pos.distanceTo(lastPos);lastPos.copy(pos);
 fuel=Math.max(0,fuel-dt*(gas?.018:.001));if(fuel===0)toast('Fuel depleted — recover vehicle');
 if(audioCtx){engineOsc.frequency.setTargetAtTime(42+Math.abs(longitudinal)*3.1+throttle*65,audioCtx.currentTime,.08);engineGain.gain.setTargetAtTime(.018+(throttle*.035),audioCtx.currentTime,.12);}
 $('#speed').textContent=Math.round(Math.abs(longitudinal)*3.6);$('#gear').textContent=longitudinal<-.5?'R':speed<.5?'N':'D';$('#rpmbar').style.width=clamp((42+Math.abs(longitudinal)*3+throttle*65)/110*100,8,100)+'%';$('#fuelbar').style.width=fuel+'%';$('#damage').textContent=Math.round(damage)+'%';$('#trip').textContent=(trip/1000).toFixed(2)+' km';$('#surface').textContent=surface;const deg=(Math.atan2(forward.x,forward.z)*180/Math.PI+360)%360;$('#heading').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45)%8];
}
function vehicleSteer(v){suv.vehicle.wheelInfos[0].steering=v;suv.vehicle.wheelInfos[1].steering=v;}
function updateVehicleVisual(){
 const b=suv.chassis;suv.visual.position.set(b.position.x,b.position.y,b.position.z);suv.visual.quaternion.set(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w);
 for(let i=0;i<4;i++){suv.vehicle.updateWheelTransform(i);const t=suv.vehicle.wheelInfos[i].worldTransform;suv.wheels[i].position.set(t.position.x,t.position.y,t.position.z);suv.wheels[i].quaternion.set(t.quaternion.x,t.quaternion.y,t.quaternion.z,t.quaternion.w);}
}
function updateCamera(dt){
 const p=suv.chassis.position,q=suv.chassis.quaternion;const f=new CANNON.Vec3(0,0,-1);q.vmult(f,f);
 let target,desired;
 if(cameraMode===1){target=new THREE.Vector3(p.x,p.y+1.45,p.z);desired=new THREE.Vector3(p.x+f.x*1.1,p.y+1.4,p.z+f.z*1.1);}
 else if(cameraMode===2){target=new THREE.Vector3(p.x,p.y+1.15,p.z);desired=new THREE.Vector3(p.x+f.x*5,p.y+1.05,p.z+f.z*5);}
 else {const dist=(cameraMode===3?11:8.5)*zoom;const height=(cameraMode===3?5.3:3.4)*zoom;const back=new THREE.Vector3(-f.x,0,-f.z);const rot=new THREE.Euler(orbitY,orbitX,0,'YXZ');back.applyEuler(rot);target=new THREE.Vector3(p.x,p.y+.9,p.z);desired=target.clone().add(back.multiplyScalar(dist)).add(new THREE.Vector3(0,height,0));}
 camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target);
}
let last=performance.now(),acc=0,frame=0;
function animate(now){requestAnimationFrame(animate);let dt=Math.min((now-last)/1000,.04);last=now;acc+=dt;updateDriving(dt);while(acc>=1/60){world.step(1/60);acc-=1/60;}updateVehicleVisual();updateCamera(dt);
 // subtle water movement and distant canopy shimmer
 frame+=dt;renderer.render(scene,camera);
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
async function boot(){
 try{
  for(let i=0;i<=10;i++){progress.style.width=(i*9)+'%';loadmsg.textContent=['Preparing the trailhead…','Shaping the valley…','Growing canopy layers…','Placing palms and undergrowth…','Carving the river…','Building the vehicle…','Tuning suspension…','Setting the atmosphere…','Preparing controls…','Warming the engine…','Ready to explore.'][i];await new Promise(r=>setTimeout(r,90));}
  const savedQ=localStorage.getItem('wildline-quality');if(savedQ)$('#quality').value=savedQ;const savedT=localStorage.getItem('wildline-time');if(savedT)$('#time').value=savedT;
  loading.style.opacity=0;setTimeout(()=>loading.remove(),650);toast('WASD to drive · C to change camera');requestAnimationFrame(animate);
 }catch(err){loadmsg.textContent='Unable to start: '+err.message;console.error(err);}
}
boot();
if('serviceWorker' in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline cache unavailable',e));
