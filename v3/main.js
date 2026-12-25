import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const $=id=>document.getElementById(id);
const canvas=$("view"),stage=canvas.parentElement;
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color("#a8c8ee");scene.fog=new THREE.Fog("#a8c8ee",12,28);
const camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(0,3.3,10);camera.lookAt(0,1,0);
scene.add(new THREE.HemisphereLight(0xffffff,0x52617b,2));const sun=new THREE.DirectionalLight(0xffffff,2.4);sun.position.set(-4,8,5);scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshStandardMaterial({color:"#6eaa79"}));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;scene.add(floor);
const group=new THREE.Group();scene.add(group);let actors=[],playing=true,clock=new THREE.Clock();
const palettes=[["#f5a623","#f2bd91","#334155"],["#38bdf8","#b87950","#253047"],["#a78bfa","#e8b18b","#365044"],["#fb7185","#d89b72","#3d344e"],["#34d399","#f0c49d","#35435b"],["#facc15","#8e6047","#293c5a"]];
function makeActor(name,index){
 const [shirt,skin,pants]=palettes[index%palettes.length],root=new THREE.Group(),mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.72});
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.48,5,10),mat(shirt));torso.position.y=1.08;root.add(torso);
 const headPivot=new THREE.Group();headPivot.position.y=1.72;root.add(headPivot);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.34,20,16),mat(skin));headPivot.add(head);
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.35,18,12,0,Math.PI*2,0,Math.PI*.55),mat(index%2?"#30231f":"#49352a"));hair.position.y=.09;headPivot.add(hair);
 for(const x of [-.12,.12]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,8,8),mat("#172033"));eye.position.set(x,-.015,.31);headPivot.add(eye)}
 const arms=[],legs=[];
 for(const x of [-.39,.39]){const p=new THREE.Group();p.position.set(x,1.32,0);root.add(p);const limb=new THREE.Mesh(new THREE.CapsuleGeometry(.095,.43,4,8),mat(skin));limb.position.y=-.27;p.add(limb);arms.push(p)}
 for(const x of [-.17,.17]){const p=new THREE.Group();p.position.set(x,.77,0);root.add(p);const limb=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.48,4,8),mat(pants));limb.position.y=-.28;p.add(limb);legs.push(p)}
 root.position.x=(index-(cast.length-1)/2)*1.55;root.userData={arms,legs,head:headPivot,name,phase:index*.9};group.add(root);return root;
}
let cast=[{name:"Ayaan",role:"Main hero"},{name:"Zara",role:"Best friend"},{name:"Shopkeeper",role:"Supporting character"}];
function renderCast(){ $("cast").innerHTML="";cast.forEach((c,i)=>{const el=document.createElement("div");el.className="character";el.innerHTML='<div class="avatar">'+["🧑🏻","👩🏽","🧔🏽","👦🏾","👩🏻","🧑🏽"][i%6]+'</div><div><b></b><small></small></div>';el.querySelector("b").textContent=c.name;el.querySelector("small").textContent=c.role;$("cast").append(el)});group.clear();actors=cast.map((c,i)=>makeActor(c.name,i));}
function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}new ResizeObserver(resize).observe(stage);resize();
function loop(){requestAnimationFrame(loop);const t=clock.getElapsedTime();actors.forEach((a,i)=>{const p=a.userData,phase=t*2.5+p.phase;a.position.y=Math.abs(Math.sin(phase))*0.045;a.rotation.y=Math.sin(t*.8+i)*.12;p.head.rotation.y=Math.sin(t*1.3+i)*.18;p.arms.forEach((arm,j)=>arm.rotation.z=Math.sin(phase+j*Math.PI)*.28);p.legs.forEach((leg,j)=>leg.rotation.x=Math.sin(phase+j*Math.PI)*.18);});if(playing)renderer.render(scene,camera);else renderer.render(scene,camera)}loop();
$("add").onclick=()=>{const n=cast.length+1;cast.push({name:"Character "+n,role:"New original character"});renderCast();$("planstatus").textContent="Character added to the cast. Generated 3D model creation is the next milestone."};
$("play").onclick=()=>{playing=true;$("sceneaction").textContent="Preview playing · character idle motion";clock.start()};$("pause").onclick=()=>{playing=false;$("sceneaction").textContent="Preview paused"};$("reset").onclick=()=>{clock.start();playing=true;camera.position.set(0,3.3,10);camera.lookAt(0,1,0)};
const beats=[["Arrival","The friends enter the lively market together."],["The request","Ayaan asks the shopkeeper about a giant watermelon."],["The mix-up","Zara misunderstands the price and reacts dramatically."],["The punchline","The shopkeeper and nearby customers burst into laughter."]];
function renderBoard(){ $("storyboard").innerHTML="";beats.forEach((b,i)=>{const el=document.createElement("article");el.className="sceneCard";const title=document.createElement("b");title.textContent=String(i+1).padStart(2,"0")+" · "+b[0];const p=document.createElement("p");p.textContent=b[1];el.append(title,p);$("storyboard").append(el)})}
$("plan").onclick=()=>{$("scenetitle").textContent="Market friends";$("sceneaction").textContent="4-beat storyboard created · "+cast.length+" cast members";renderBoard();$("planstatus").textContent="Storyboard preview created locally. AI-powered plot and scene generation will be connected in a later milestone."};
renderCast();renderBoard();