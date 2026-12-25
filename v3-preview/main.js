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

const STORY_API="https://hasnx-ai-vid-api.whitemoon482.workers.dev/api/story";
let generatedScenes=[];
function loadVoices(){
 const select=$("voiceSelect");if(!select)return;
 const voices=window.speechSynthesis?.getVoices?.()||[];
 const langMap={English:"en",Urdu:"ur",Hindi:"hi",Malay:"ms",Arabic:"ar",Spanish:"es",French:"fr",Indonesian:"id"};
 const lang=(langMap[$("language")?.value]||"en").toLowerCase();
 const matching=voices.filter(v=>v.lang.toLowerCase().startsWith(lang));
 const list=matching.length?matching:voices;
 select.replaceChildren();
 if(!list.length){const o=document.createElement("option");o.textContent="No system voices found";select.append(o);return}
 list.forEach(v=>{const o=document.createElement("option");o.value=v.name;o.textContent=v.name+" ("+v.lang+")";select.append(o)});
}
if("speechSynthesis" in window){loadVoices();window.speechSynthesis.onvoiceschanged=loadVoices}
$("language").addEventListener("change",loadVoices);
$("speak").onclick=()=>{
 const text=$("narrationText").value.trim();
 if(!text){$("voiceStatus").textContent="Add or generate a narration script first.";return}
 if(!("speechSynthesis" in window)){$("voiceStatus").textContent="Speech narration is not supported in this browser.";return}
 window.speechSynthesis.cancel();
 const utterance=new SpeechSynthesisUtterance(text);
 const voice=window.speechSynthesis.getVoices().find(v=>v.name===$("voiceSelect").value);
 if(voice){utterance.voice=voice;utterance.lang=voice.lang}
 utterance.rate=Number($("voiceRate").value)||1;
 utterance.onstart=()=>{$("voiceStatus").textContent="Narration preview is playing."};
 utterance.onend=()=>{$("voiceStatus").textContent="Narration preview finished. Choose another voice or edit the script."};
 utterance.onerror=()=>{$("voiceStatus").textContent="This voice could not play. Try another available voice."};
 window.speechSynthesis.speak(utterance);
};
$("stopSpeak").onclick=()=>{window.speechSynthesis?.cancel();$("voiceStatus").textContent="Narration stopped."};
$("plan").onclick=async()=>{
 const prompt=$("prompt").value.trim();if(!prompt){$("planstatus").textContent="Please describe your cartoon idea first.";return}
 $("plan").disabled=true;$("plan").textContent="Creating story…";$("planstatus").textContent="Connecting to Hasnx AI story director…";
 try{
  const response=await fetch(STORY_API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt,language:$("language").value,sceneCount:Number($("sceneCount").value)||4,style:$("style").value})});
  const data=await response.json();if(!response.ok)throw new Error(data.error||"Story service unavailable");
  if(!data.story||!Array.isArray(data.scenes))throw new Error("The story service returned an incomplete plan.");
  generatedScenes=data.scenes;
  $("narrationText").value=data.story;
  $("storyboard").replaceChildren();
  data.scenes.forEach((s,i)=>{const card=document.createElement("article");card.className="sceneCard";const title=document.createElement("b");title.textContent=String(i+1).padStart(2,"0")+" · "+s.title;const p=document.createElement("p");p.textContent=s.text;card.append(title,p);$("storyboard").append(card)});
  $("sceneTotal")?.replaceChildren(document.createTextNode(String(data.scenes.length).padStart(2,"0")));
  $("scenetitle").textContent=data.scenes[0]?.title||"Your cartoon";
  $("sceneaction").textContent=data.scenes[0]?.text||"AI story plan ready";
  $("planstatus").textContent="AI story plan created! Your narration script and "+data.scenes.length+" scenes are ready. Preview the narration below.";
 }catch(error){$("planstatus").textContent="Could not generate the AI story: "+error.message+". Check the story service and try again."}
 finally{$("plan").disabled=false;$("plan").textContent="✦ Generate AI story plan"}
};
document.querySelectorAll(".mode").forEach(button=>button.addEventListener("click",()=>{document.querySelectorAll(".mode").forEach(x=>x.classList.remove("active"));button.classList.add("active");const label=button.innerText.toLowerCase();if(label.includes("narrated"))$("narration").scrollIntoView({behavior:"smooth"});else $("prompt").focus()}));
