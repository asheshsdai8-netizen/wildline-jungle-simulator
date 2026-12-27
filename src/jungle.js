import * as THREE from 'three';

const root=document.querySelector('#view');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9eb9a9);
scene.fog=new THREE.FogExp2(0x9eb9a9,.0062);
const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,700);
camera.position.set(47,34,48);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
root.appendChild(renderer.domElement);
const hemi=new THREE.HemisphereLight(0xc9e9d5,0x293b28,2.1);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe3b4,3.2);sun.position.set(-55,90,40);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-105;sun.shadow.camera.right=105;sun.shadow.camera.top=105;sun.shadow.camera.bottom=-105;sun.shadow.bias=-.00018;scene.add(sun);
const fill=new THREE.DirectionalLight(0x8bb9a4,.7);fill.position.set(70,35,-60);scene.add(fill);
const mat=(c,r=.9,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const groundM=mat(0x46583b,1),mudM=mat(0x46372b,.98),wetM=mat(0x252e27,.24),barkM=mat(0x493526,1),leafMats=[mat(0x183d2a,1),mat(0x245338,1),mat(0x326342,1),mat(0x426d43,1),mat(0x174632,1)],rockMats=[mat(0x666b59,1),mat(0x777865,1),mat(0x484f46,1)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function hash(x,z){const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n)}
function noise(x,z){const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;const u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(ix,iz),hash(ix+1,iz),u),THREE.MathUtils.lerp(hash(ix,iz+1),hash(ix+1,iz+1),u),v)}
function height(x,z){return .65*Math.sin(x*.045)*Math.cos(z*.052)+.42*Math.sin(z*.11+x*.025)+.28*(noise(x*.13,z*.13)-.5)}
function groundY(x,z){return height(x,z)}
// sculpted rainforest floor with vertex colour variation
const N=180,size=220,positions=[],colors=[],indices=[];
for(let iz=0;iz<=N;iz++)for(let ix=0;ix<=N;ix++){const x=(ix/N-.5)*size,z=(iz/N-.5)*size,y=height(x,z);positions.push(x,y,z);const n=noise(x*.21,z*.21),s=noise(x*.055+8,z*.055);const c=new THREE.Color().setRGB(.12+n*.08,.19+s*.13,.105+n*.035);colors.push(c.r,c.g,c.b);}
for(let z=0;z<N;z++)for(let x=0;x<N;x++){const a=z*(N+1)+x,b=a+1,c=a+N+1,d=c+1;indices.push(a,c,b,b,c,d);}
const terrainG=new THREE.BufferGeometry();terrainG.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));terrainG.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));terrainG.setIndex(indices);terrainG.computeVertexNormals();const terrain=new THREE.Mesh(terrainG,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));terrain.receiveShadow=true;scene.add(terrain);
// flowing racing circuit, deliberately broad and smooth for future RC cars
const points=[[-47,-34],[-25,-47],[5,-48],[34,-38],[48,-18],[43,7],[54,28],[34,45],[5,42],[-20,50],[-45,34],[-52,10],[-38,-5],[-49,-20]];
const path=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,groundY(x,z)+.16,z)),true,'catmullrom',.24);
const samples=520,half=3.15,roadPos=[],roadUV=[],roadIdx=[];
for(let i=0;i<=samples;i++){const t=i/samples,p=path.getPointAt(t),tan=path.getTangentAt(t),side=new THREE.Vector3(-tan.z,0,tan.x).normalize();for(const s of [-1,1]){const x=p.x+side.x*half*s,z=p.z+side.z*half*s;roadPos.push(x,groundY(x,z)+.22,z);roadUV.push(t*42,(s+1)*.5);}}
for(let i=0;i<samples;i++){const a=i*2;roadIdx.push(a,a+1,a+2,a+1,a+3,a+2);}
const roadG=new THREE.BufferGeometry();roadG.setAttribute('position',new THREE.Float32BufferAttribute(roadPos,3));roadG.setAttribute('uv',new THREE.Float32BufferAttribute(roadUV,2));roadG.setIndex(roadIdx);roadG.computeVertexNormals();
const roadTex=(()=>{const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');x.fillStyle='#49382b';x.fillRect(0,0,512,512);for(let i=0;i<19000;i++){const a=Math.random()*512,b=Math.random()*512,r=Math.random()*2+0.4;x.fillStyle=['#5a4938','#332c24','#766047','#3b3026'][i%4];x.globalAlpha=.18+Math.random()*.35;x.beginPath();x.ellipse(a,b,r*1.8,r,Math.random()*3,0,Math.PI*2);x.fill();}x.globalAlpha=1;return new THREE.CanvasTexture(c);})();
roadTex.wrapS=roadTex.wrapT=THREE.RepeatWrapping;roadTex.repeat.set(3,1);roadTex.colorSpace=THREE.SRGBColorSpace;
const road=new THREE.Mesh(roadG,new THREE.MeshStandardMaterial({map:roadTex,color:0xc4b69b,roughness:.96,side:THREE.DoubleSide}));road.receiveShadow=true;road.castShadow=false;scene.add(road);
// road shoulders / compacted earth berms
function tube(points,radius,material,segments=500){const curve=new THREE.CatmullRomCurve3(points);const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,segments,radius,7,false),material);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;}
for(const side of [-1,1]){const edge=[];for(let i=0;i<=samples;i+=2){const p=path.getPointAt(i/samples),t=path.getTangentAt(i/samples),n=new THREE.Vector3(-t.z,0,t.x).normalize();const x=p.x+n.x*(half+.16)*side,z=p.z+n.z*(half+.16)*side;edge.push(new THREE.Vector3(x,groundY(x,z)+.25,z));}tube(edge,.12,mat(0x6b5941,1),420);}
// gentle track edge curbs in alternating dark timber sections
const logMat=mat(0x59402b,1);for(let i=0;i<160;i++){const t=i/160,p=path.getPointAt(t),tan=path.getTangentAt(t),n=new THREE.Vector3(-tan.z,0,tan.x).normalize();for(const side of [-1,1])if(i%3!==1){const x=p.x+n.x*(half+.48)*side,z=p.z+n.z*(half+.48)*side;const o=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,.82,7),logMat);o.position.set(x,groundY(x,z)+.25,z);o.rotation.z=Math.PI/2;o.rotation.y=Math.atan2(tan.x,tan.z);o.castShadow=true;scene.add(o);}}
// trees with flared roots and layered crowns
const trunkGeo=new THREE.CylinderGeometry(.18,.32,1,9,3);const crownGeo=new THREE.IcosahedronGeometry(1,1);
function addTree(x,z,scale=1){const y=groundY(x,z),g=new THREE.Group();g.position.set(x,y,z);const h=(5+Math.random()*5)*scale;const trunk=new THREE.Mesh(trunkGeo,barkM);trunk.scale.set(scale,h,scale);trunk.position.y=h*.48;trunk.castShadow=true;trunk.receiveShadow=true;g.add(trunk);
for(let k=0;k<5;k++){const a=k*Math.PI*2/5+.4,root=new THREE.Mesh(new THREE.ConeGeometry(.22*scale,h*.23,5),barkM);root.position.set(Math.cos(a)*.43*scale,.18*scale,Math.sin(a)*.43*scale);root.rotation.z=Math.cos(a)*-.55;root.rotation.x=Math.sin(a)*.55;root.castShadow=true;g.add(root);}
for(let k=0;k<7;k++){const a=k*2.4,r=(1.1+Math.random()*.8)*scale;const crown=new THREE.Mesh(crownGeo,leafMats[Math.floor(Math.random()*leafMats.length)]);crown.scale.set(r*1.25,(1.1+Math.random()*.8)*scale,r);crown.position.set(Math.cos(a)*r*.5,h+(Math.random()-.2)*1.4*scale,Math.sin(a)*r*.5);crown.castShadow=true;g.add(crown);}
scene.add(g);}
let treeCount=0;for(let i=0;i<560;i++){const x=(Math.random()-.5)*206,z=(Math.random()-.5)*206;let near=999;for(let j=0;j<36;j++){const p=path.getPointAt(j/36);near=Math.min(near,Math.hypot(x-p.x,z-p.z));}if(near<8.7)continue;addTree(x,z,.72+Math.random()*.85);treeCount++;}
// palms with curved stems and long pinnate fronds
function addPalm(x,z,s=1){const y=groundY(x,z),g=new THREE.Group();g.position.set(x,y,z);const stem=new THREE.Mesh(new THREE.CylinderGeometry(.11*s,.2*s,5.6*s,9),mat(0x725239,1));stem.position.y=2.8*s;stem.rotation.z=-.08;stem.castShadow=true;g.add(stem);for(let i=0;i<9;i++){const a=i*Math.PI*2/9,frond=new THREE.Group();frond.position.set(Math.cos(a)*.1,5.35*s,Math.sin(a)*.1);frond.rotation.y=a;const mid=new THREE.Mesh(new THREE.CylinderGeometry(.025*s,.045*s,3.4*s,5),mat(0x66834b,1));mid.rotation.x=Math.PI/2;mid.position.z=1.5*s;frond.add(mid);for(let j=0;j<12;j++){const t=j/12,len=(.7*(1-t)+.18)*s;for(const side of [-1,1]){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.07*s,len,4),leafMats[2]);leaf.position.set(side*len*.4,Math.sin(t*Math.PI)*.35*s,1.1*s+t*2.3*s);leaf.rotation.z=side*-.8;leaf.rotation.x=side*.18;frond.add(leaf);}}g.add(frond);}scene.add(g);}
for(let i=0;i<65;i++){const x=(Math.random()-.5)*180,z=(Math.random()-.5)*180;let d=999;for(let j=0;j<30;j++){const p=path.getPointAt(j/30);d=Math.min(d,Math.hypot(x-p.x,z-p.z));}if(d>10)addPalm(x,z,.65+Math.random()*.55);}
// understory broad-leaf plants, ferns, saplings and ground cover
function addPlant(x,z,s=1){const g=new THREE.Group();g.position.set(x,groundY(x,z),z);const stemM=mat(0x355b37,1);for(let i=0;i<7;i++){const a=i*2.4,len=(.6+Math.random()*.6)*s,leaf=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),leafMats[i%leafMats.length]);leaf.scale.set(.16*s,.045*s,len);leaf.position.set(Math.cos(a)*len*.6,.2*s+Math.random()*.2,Math.sin(a)*len*.6);leaf.rotation.y=-a;leaf.rotation.z=(Math.random()-.5)*.65;leaf.castShadow=true;g.add(leaf);}const stalk=new THREE.Mesh(new THREE.CylinderGeometry(.025*s,.04*s,.35*s,5),stemM);stalk.position.y=.16*s;g.add(stalk);scene.add(g);}
for(let i=0;i<1900;i++){const x=(Math.random()-.5)*208,z=(Math.random()-.5)*208;let d=999;for(let j=0;j<26;j++){const p=path.getPointAt(j/26);d=Math.min(d,Math.hypot(x-p.x,z-p.z));}if(d>4.4)addPlant(x,z,.55+Math.random()*1.25);}
// mossy boulders and exposed roots around the track
for(let i=0;i<260;i++){const t=Math.random(),p=path.getPointAt(t),tan=path.getTangentAt(t),side=new THREE.Vector3(-tan.z,0,tan.x).normalize(),s=(Math.random()>.5?1:-1)*(4.5+Math.random()*8),x=p.x+side.x*s,z=p.z+side.z*s;const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.45+Math.random()*1.3,1),rockMats[i%3]);rock.position.set(x,groundY(x,z)+.1,z);rock.scale.set(1+Math.random(),.5+Math.random()*.8,1+Math.random());rock.rotation.set(Math.random(),Math.random()*3,Math.random()*.3);rock.castShadow=true;rock.receiveShadow=true;scene.add(rock);}
// winding stream with shallow reflective water and muddy banks
const streamPts=[[-93,23],[-68,15],[-54,3],[-30,-2],[-12,5],[5,18],[28,15],[47,5],[72,-8],[95,-13]].map(([x,z])=>new THREE.Vector3(x,groundY(x,z)-.02,z));
const streamCurve=new THREE.CatmullRomCurve3(streamPts);const water=new THREE.Mesh(new THREE.TubeGeometry(streamCurve,180,.92,10,false),new THREE.MeshPhysicalMaterial({color:0x4c8981,roughness:.19,metalness:.08,transparent:true,opacity:.78,clearcoat:1,clearcoatRoughness:.12}));water.position.y=.06;scene.add(water);
const waterLine=new THREE.Mesh(new THREE.TubeGeometry(streamCurve,180,1.05,8,false),mat(0x343d2a,1));waterLine.position.y=-.1;scene.add(waterLine);
// fallen logs, roots, trackside jungle dressing
for(let i=0;i<90;i++){const x=(Math.random()-.5)*185,z=(Math.random()-.5)*185;let d=999;for(let j=0;j<20;j++){const p=path.getPointAt(j/20);d=Math.min(d,Math.hypot(x-p.x,z-p.z));}if(d>5&&d<19){const log=new THREE.Mesh(new THREE.CylinderGeometry(.16,.23,2.2+Math.random()*3,8),barkM);log.position.set(x,groundY(x,z)+.25,z);log.rotation.set(Math.random()*.3,Math.random()*3,Math.PI/2+(Math.random()-.5)*.3);log.castShadow=true;scene.add(log);}}
// far canopy silhouette and atmospheric mountain ridge
for(let i=0;i<34;i++){const a=i/34*Math.PI*2,x=Math.cos(a)*116,z=Math.sin(a)*116;const ridge=new THREE.Mesh(new THREE.ConeGeometry(15+Math.random()*12,15+Math.random()*18,7),mat(0x304b37,1));ridge.position.set(x,6,z);ridge.scale.z=1.5;scene.add(ridge);}
// small timber trail bridges at two stream crossings, visual-only track dressing
function bridge(t){const p=path.getPointAt(t),tan=path.getTangentAt(t),g=new THREE.Group();g.position.copy(p);g.position.y=groundY(p.x,p.z)+.38;g.rotation.y=Math.atan2(tan.x,tan.z);for(let i=0;i<13;i++){const plank=new THREE.Mesh(new THREE.BoxGeometry(6.5,.16,.38),mat(i%2?0x765239:0x62442e,1));plank.position.set(0,0,(i-6)*.4);plank.castShadow=true;g.add(plank);}for(const x of [-2.9,2.9]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.16,.45,5.2),logMat);rail.position.set(x,.35,0);g.add(rail);}scene.add(g);}
bridge(.18);bridge(.66);
// soft mist sheets between the distant trunks
for(let i=0;i<12;i++){const mist=new THREE.Mesh(new THREE.PlaneGeometry(45,8),new THREE.MeshBasicMaterial({color:0xd6e8d8,transparent:true,opacity:.045,depthWrite:false,side:THREE.DoubleSide}));mist.position.set((Math.random()-.5)*140,4+Math.random()*9,(Math.random()-.5)*140);mist.rotation.y=Math.random()*Math.PI;scene.add(mist);}
// camera interaction
let target=new THREE.Vector3(0,0,0),distance=66,azimuth=.8,elevation=.42,drag=false,lastX=0,lastY=0;
function updateCamera(){const ce=Math.cos(elevation);camera.position.set(target.x+Math.sin(azimuth)*ce*distance,target.y+Math.sin(elevation)*distance,target.z+Math.cos(azimuth)*ce*distance);camera.lookAt(target);}
updateCamera();
renderer.domElement.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointerup',()=>drag=false);renderer.domElement.addEventListener('pointercancel',()=>drag=false);
renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;azimuth-=(e.clientX-lastX)*.004;elevation=clamp(elevation+(e.clientY-lastY)*.003,-.05,1.1);lastX=e.clientX;lastY=e.clientY;updateCamera();});
renderer.domElement.addEventListener('wheel',e=>{distance=clamp(distance+e.deltaY*.045,22,125);updateCamera();},{passive:true});
document.querySelector('#overview').onclick=()=>{target.set(0,0,0);distance=88;azimuth=.8;elevation=.72;updateCamera();};
document.querySelector('#trackview').onclick=()=>{const p=path.getPointAt(.04);target.set(p.x,0,p.z);distance=30;azimuth=1.4;elevation=.22;updateCamera();};
document.querySelector('#reset').onclick=()=>{target.set(0,0,0);distance=66;azimuth=.8;elevation=.42;updateCamera();};
let weather=0;document.querySelector('#weather').onclick=()=>{weather=(weather+1)%3;const opts=[{sky:0x9eb9a9,fog:0x9eb9a9,sun:3.2,label:'HUMID SUN'},{sky:0x7b9189,fog:0x7b9189,sun:1.65,label:'OVERCAST'},{sky:0x293c3b,fog:0x293c3b,sun:.65,label:'TROPICAL DUSK'}][weather];scene.background.setHex(opts.sky);scene.fog.color.setHex(opts.fog);sun.intensity=opts.sun;document.querySelector('#weather').textContent='WEATHER · '+opts.label;};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));});
let clock=new THREE.Clock();function animate(){requestAnimationFrame(animate);const t=clock.getElapsedTime();scene.children.forEach(o=>{if(o.userData.sway)o.rotation.z=Math.sin(t*.7+o.position.x)*.015;});renderer.render(scene,camera);}animate();
const loading=document.querySelector('#loading');const progress=document.querySelector('#progress');const msg=document.querySelector('#loadtext');let k=0;const labels=['Sculpting rainforest terrain…','Laying the miniature rally trail…','Growing emergent jungle trees…','Adding palms, ferns and giant leaves…','Carving the stream and bridges…','Lighting the canopy…','Environment ready'];const timer=setInterval(()=>{k++;progress.style.width=(k/labels.length*100)+'%';msg.textContent=labels[Math.min(k,labels.length-1)];if(k>=labels.length){clearInterval(timer);loading.style.opacity=0;setTimeout(()=>loading.remove(),750);}},180);
