import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const $=id=>document.getElementById(id);
const canvas=$("view"),stage=canvas.parentElement;
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color("#a8c8ee");scene.fog=new THREE.Fog("#a8c8ee",14,36);
const camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(0,3.5,11);camera.lookAt(0,1,0);
scene.add(new THREE.HemisphereLight(0xffffff,0x52617b,2));
const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(-4,8,5);scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshStandardMaterial({color:"#6eaa79"}));floor.rotation.x=-Math.PI/2;floor.position.y=-.05;scene.add(floor);
const group=new THREE.Group();scene.add(group);
let actors=[],playing=true,clock=new THREE.Clock(),objectUrls=[];
const starter=[
{name:"Ayaan",role:"Main hero",description:"Cheerful young hero",color:"#f5a623"},
{name:"Zara",role:"Friend",description:"Curious and clever friend",color:"#38bdf8"},
{name:"Shopkeeper",role:"Shopkeeper",description:"Friendly market shopkeeper",color:"#a78bfa"}
];
let cast=[...starter];
function material(color){return new THREE.MeshStandardMaterial({color,roughness:.72})}
function makeActor(character,index){
 const root=new THREE.Group(),shirt=material(character.color||"#8b79ff"),skin=material("#d9a17e"),pants=material("#334155"),hairMat=material("#30231f");
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.48,5,10),shirt);torso.position.y=1.08;root.add(torso);
 const headPivot=new THREE.Group();headPivot.position.y=1.72;root.add(headPivot);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.34,18,14),skin);headPivot.add(head);
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.35,16,12,0,Math.PI*2,0,Math.PI*.55),hairMat);hair.position.y=.09;headPivot.add(hair);
 for(const x of [-.12,.12]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,8,8),material("#172033"));eye.position.set(x,-.015,.31);headPivot.add(eye)}
 const arms=[],legs=[];
 for(const x of [-.39,.39]){const pivot=new THREE.Group();pivot.position.set(x,1.32,0);root.add(pivot);const limb=new THREE.Mesh(new THREE.CapsuleGeometry(.095,.43,4,8),skin);limb.position.y=-.27;pivot.add(limb);arms.push(pivot)}
 for(const x of [-.17,.17]){const pivot=new THREE.Group();pivot.position.set(x,.77,0);root.add(pivot);const limb=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.48,4,8),pants);limb.position.y=-.28;pivot.add(limb);legs.push(pivot)}
 root.userData={arms,legs,head:headPivot,phase:index*.73,name:character.name};
 return root;
}
function arrangeActors(){
 actors.forEach((actor,i)=>{const spacing=Math.min(1.45,8/Math.max(actors.length-1,1));actor.position.x=(i-(actors.length-1)/2)*spacing;});
 camera.position.z=Math.max(8,Math.min(23,8+actors.length*.35));camera.lookAt(0,1,0);
}
function renderCast(){
 $("cast").replaceChildren();
 cast.forEach((character,i)=>{
  const card=document.createElement("div");card.className="character";
  const avatar=document.createElement("div");avatar.className="avatar";
  if(character.referenceUrl){const img=document.createElement("img");img.src=character.referenceUrl;img.alt="Reference for "+character.name;avatar.append(img)}
  else avatar.textContent=["🧑🏻","👩🏽","🧔🏽","👦🏾","👩🏻","🧑🏽"][i%6];
  const meta=document.createElement("div");meta.className="meta";
  const name=document.createElement("b");name.textContent=character.name;
  const role=document.createElement("small");role.textContent=character.role+" · original preview";
  meta.append(name,role);card.append(avatar,meta);$("cast").append(card);
 });
 group.clear();actors=cast.map((character,i)=>{const actor=makeActor(character,i);group.add(actor);return actor});arrangeActors();
}
function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe(stage);resize();
function loop(){requestAnimationFrame(loop);const t=clock.getElapsedTime();if(playing){actors.forEach((actor,i)=>{const p=actor.userData,phase=t*2.5+p.phase;actor.position.y=Math.abs(Math.sin(phase))*.045;actor.rotation.y=Math.sin(t*.8+i)*.12;p.head.rotation.y=Math.sin(t*1.3+i)*.18;p.arms.forEach((arm,j)=>arm.rotation.z=Math.sin(phase+j*Math.PI)*.28);p.legs.forEach((leg,j)=>leg.rotation.x=Math.sin(phase+j*Math.PI)*.18)})}renderer.render(scene,camera)}
loop();
const dialog=$("characterDialog");
$("add").onclick=()=>{ $("charName").value="";$("charDescription").value="";$("referenceImage").value="";dialog.showModal() };
$("closeDialog").onclick=()=>dialog.close();
$("characterForm").addEventListener("submit",event=>{
 event.preventDefault();
 const file=$("referenceImage").files[0];let referenceUrl=null;
 if(file){if(!["image/png","image/jpeg","image/webp"].includes(file.type)){alert("Please choose a PNG, JPG or WebP image.");return}if(file.size>5*1024*1024){alert("Please use an image smaller than 5 MB.");return}referenceUrl=URL.createObjectURL(file);objectUrls.push(referenceUrl)}
 const name=$("charName").value.trim();if(!name)return;
 cast.push({name,role:$("charRole").value,description:$("charDescription").value.trim(),color:$("charColor").value,referenceUrl});
 renderCast();dialog.close();
 $("planstatus").textContent=name+" added to your cast. "+cast.length+" characters are now in this project.";
 $("sceneaction").textContent=cast.length+" cast members · live procedural 3D preview";
});
$("play").onclick=()=>{playing=true;clock.start();$("sceneaction").textContent="Preview playing · character idle motion"};
$("pause").onclick=()=>{playing=false;$("sceneaction").textContent="Preview paused"};
$("reset").onclick=()=>{clock.start();playing=true;camera.position.set(0,3.5,Math.max(8,Math.min(23,8+actors.length*.35)));camera.lookAt(0,1,0)};
const beats=[["Arrival","The friends enter the lively market together."],["The request","Ayaan asks the shopkeeper about a giant watermelon."],["The mix-up","Zara misunderstands the price and reacts dramatically."],["The punchline","The shopkeeper and nearby customers laugh together."]];
function renderBoard(){ $("storyboard").replaceChildren();beats.forEach((beat,i)=>{const card=document.createElement("article");card.className="sceneCard";const title=document.createElement("b");title.textContent=String(i+1).padStart(2,"0")+" · "+beat[0];const description=document.createElement("p");description.textContent=beat[1];card.append(title,description);$("storyboard").append(card)})}
$("plan").onclick=()=>{$("scenetitle").textContent="Market friends";$("sceneaction").textContent="4-beat storyboard · "+cast.length+" characters";renderBoard();$("planstatus").textContent="Local storyboard preview created. The AI story director and scene-specific animation will be connected in upcoming milestones."};
renderCast();renderBoard();
