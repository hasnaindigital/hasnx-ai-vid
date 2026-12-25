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
{name:"Salesman",role:"Salesman",description:"Friendly salesman who welcomes visitors and explains products",color:"#a78bfa"},
{name:"Visitor",role:"Customer",description:"Curious customer who listens, asks questions and reacts",color:"#e87979"}
];
let cast=[...starter];
function material(color){return new THREE.MeshStandardMaterial({color,roughness:.72})}
function makeActor(character,index){
 const root=new THREE.Group(),shirt=material(character.color||"#8b79ff"),skin=material("#d9a17e"),pants=material(index%2?"#253957":"#34445f"),hairMat=material(index%2?"#241b18":"#34251f");
 const profiles=[{scale:1,skin:"#d9a17e",pants:"#34445f",hair:"#34251f",style:"confident"},{scale:1,skin:"#e8b894",pants:"#263d56",hair:"#241b18",style:"curious"},{scale:1,skin:"#b97855",pants:"#3b344d",hair:"#211b20",style:"expressive"},{scale:1,skin:"#c98d6b",pants:"#314a3f",hair:"#493024",style:"shy"}];const profile=profiles[index%profiles.length];skin.color.set(profile.skin);pants.color.set(profile.pants);hairMat.color.set(profile.hair);root.scale.setScalar(1);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(index===2?.35:.31,index===2?.58:.52,7,14),shirt);torso.position.y=1.12;root.add(torso);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.09,.11,.16,12),skin);neck.position.y=1.48;root.add(neck);
 const headPivot=new THREE.Group();headPivot.position.y=1.66;root.add(headPivot);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.32,24,20),skin);head.scale.set(1,1.08,.92);headPivot.add(head);
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.335,20,16,0,Math.PI*2,0,index===1?Math.PI*.85:Math.PI*.62),hairMat);hair.position.y=.1;headPivot.add(hair);
 if(index===1){for(const [x,y,z] of [[-.2,.22,.03],[0,.27,.02],[.2,.22,.03]]){const curl=new THREE.Mesh(new THREE.SphereGeometry(.13,12,10),hairMat);curl.position.set(x,y,z);headPivot.add(curl)}const glassesMat=material("#27364b");for(const x of [-.115,.115]){const rim=new THREE.Mesh(new THREE.TorusGeometry(.075,.012,6,18),glassesMat);rim.position.set(x,.015,.29);headPivot.add(rim)}const bridge=new THREE.Mesh(new THREE.BoxGeometry(.07,.012,.012),glassesMat);bridge.position.set(0,.015,.3);headPivot.add(bridge)}
 if(index===2){const cap=new THREE.Mesh(new THREE.SphereGeometry(.35,18,12,0,Math.PI*2,0,Math.PI*.38),material("#493b76"));cap.position.y=.19;headPivot.add(cap);const brim=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.035,20),material("#493b76"));brim.position.set(0,.15,.12);headPivot.add(brim)}
 if(index===3){const tuft=new THREE.Mesh(new THREE.ConeGeometry(.12,.28,8),hairMat);tuft.position.set(.12,.36,0);tuft.rotation.z=-.35;headPivot.add(tuft)}
 const ears=[];for(const x of [-.31,.31]){const ear=new THREE.Mesh(new THREE.SphereGeometry(.075,12,10),skin);ear.position.set(x,-.02,0);headPivot.add(ear);ears.push(ear)}
 for(const x of [-.115,.115]){const eyeWhite=new THREE.Mesh(new THREE.SphereGeometry(.055,12,10),material("#fffaf0"));eyeWhite.position.set(x,.015,.285);headPivot.add(eyeWhite);const pupil=new THREE.Mesh(new THREE.SphereGeometry(.026,10,8),material("#182337"));pupil.position.set(x,.012,.331);headPivot.add(pupil)}
 const nose=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),skin);nose.position.set(0,-.055,.31);headPivot.add(nose);
 const smile=new THREE.Mesh(new THREE.TorusGeometry(.07,.012,6,18,Math.PI),material("#713f3c"));smile.position.set(0,-.14,.285);smile.rotation.z=Math.PI;headPivot.add(smile);

 // Extra silhouette details: jacket front, collar, belt and expressive brows.
 const jacketEdge=material("#ffffff");
 for(const side of [-1,1]){
  const lapel=new THREE.Mesh(new THREE.BoxGeometry(.09,.42,.055),jacketEdge);
  lapel.position.set(side*.12,1.22,.29);lapel.rotation.z=side*.22;root.add(lapel);
 }
 const belt=new THREE.Mesh(new THREE.CylinderGeometry(.205,.205,.07,24),material("#252b3a"));
 belt.position.y=.82;root.add(belt);

 const arms=[],legs=[];
 for(const x of [-.39,.39]){const pivot=new THREE.Group();pivot.position.set(x,1.34,0);root.add(pivot);const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.3,5,10),shirt);sleeve.position.y=-.13;pivot.add(sleeve);const forearm=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.25,5,10),skin);forearm.position.set(0,-.37,.015);pivot.add(forearm);const hand=new THREE.Mesh(new THREE.SphereGeometry(.09,12,10),skin);hand.position.set(0,-.54,.02);pivot.add(hand);arms.push(pivot)}
 for(const x of [-.16,.16]){const pivot=new THREE.Group();pivot.position.set(x,.82,0);root.add(pivot);const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.48,6,10),pants);leg.position.y=-.29;pivot.add(leg);const shoe=new THREE.Mesh(new THREE.BoxGeometry(.22,.12,.36),material("#20283a"));shoe.position.set(0,-.57,.08);pivot.add(shoe);legs.push(pivot)}
 root.userData={arms,legs,head:headPivot,phase:index*.73,name:character.name,role:character.role,style:profile.style,action:"idle",start:new THREE.Vector3(),target:new THREE.Vector3(),actionAt:0};
 return root;
}
function makeMarket(){
 const wood=material("#805334"),cream=material("#f0d9a8"),red=material("#d65f57"),green=material("#5b9d62"),dark=material("#33445a");
 const stall=new THREE.Group();scene.add(stall);
 const counter=new THREE.Mesh(new THREE.BoxGeometry(3.3,.85,.9),wood);counter.position.set(0,.45,-2);stall.add(counter);
 const top=new THREE.Mesh(new THREE.BoxGeometry(3.6,.12,1.15),cream);top.position.set(0,.94,-2);stall.add(top);
 for(let x of [-1.65,1.65]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,2.1,12),dark);post.position.set(x,1.85,-2.35);stall.add(post)}
 const canopy=new THREE.Mesh(new THREE.BoxGeometry(3.8,.18,1.45),red);canopy.position.set(0,2.85,-2.35);stall.add(canopy);
 for(let x=-1.4;x<=1.41;x+=.7){const fruit=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),material(x>0? "#e5a83b":"#4c9b55"));fruit.position.set(x,1.2,-1.75);fruit.scale.set(1,.9,1);stall.add(fruit)}
 const sign=new THREE.Mesh(new THREE.BoxGeometry(1.45,.42,.08),material("#fff0ce"));sign.position.set(0,2.35,-2.2);stall.add(sign);
 const house=new THREE.Group();scene.add(house);
 const building=new THREE.Mesh(new THREE.BoxGeometry(3.4,2.5,.35),cream);building.position.set(-4,1.25,-4);house.add(building);
 const roof=new THREE.Mesh(new THREE.ConeGeometry(2.5,.95,4),material("#a75b50"));roof.position.set(-4,3,-4);roof.rotation.y=Math.PI/4;house.add(roof);
 const door=new THREE.Mesh(new THREE.BoxGeometry(.7,1.35,.08),wood);door.position.set(-4,.68,-3.78);house.add(door);
 for(let x of [-4.9,-3.1]){const win=new THREE.Mesh(new THREE.BoxGeometry(.65,.65,.08),material("#77b8d0"));win.position.set(x,1.65,-3.78);house.add(win)}
}
makeMarket();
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
let directorOn=false,directorStartedAt=0,lastBeat=-1;
function loop(){
 requestAnimationFrame(loop);const t=clock.getElapsedTime();
 if(playing)directorUpdate(t);
 if(playing)actors.forEach((actor,i)=>{
  const p=actor.userData,phase=t*(p.style==="confident"?6.2:p.style==="curious"?7.8:p.style==="expressive"?8.4:5.6)+p.phase;
  if(p.action==="walk"||p.action==="approach"||p.action==="run"){
   const duration=p.action==="run"?1.3:2.6,progress=Math.min(1,(t-p.actionAt)/duration);
   actor.position.lerpVectors(p.start,p.target,progress);
   actor.rotation.y=Math.atan2(p.target.x-p.start.x,p.target.z-p.start.z);
   if(progress>=1)p.action="idle";
   p.legs[0].rotation.x=Math.sin(phase)*.72*(progress<1?1:0);
   p.legs[1].rotation.x=-Math.sin(phase)*.72*(progress<1?1:0);
   p.arms[0].rotation.x=-Math.sin(phase)*.4;p.arms[1].rotation.x=Math.sin(phase)*.4;
  }else{
   actor.position.y=Math.abs(Math.sin(t*2.2+p.phase))*.025;
   p.legs.forEach(l=>l.rotation.x*=.78);
   p.arms.forEach((a,j)=>{a.rotation.x*=.8;a.rotation.z*=.8});
  }
  if(p.action==="wave"){p.arms[1].rotation.z=-1.7+Math.sin(t*9)*.3}
  if(p.action==="point"){p.arms[1].rotation.z=-1.25;p.head.rotation.y=Math.sin(t*2)*.08}
  if(p.action==="cheer"){p.arms[0].rotation.z=1.9+Math.sin(t*8)*.18;p.arms[1].rotation.z=-1.9-Math.sin(t*8)*.18}
  if(p.action==="laugh"){p.head.rotation.x=Math.sin(t*9)*.11;p.arms.forEach((a,j)=>a.rotation.z=(j===0?.55:-.55)+Math.sin(t*7)*.12)}
  if(p.action==="think"){p.head.rotation.z=.08;p.arms[1].rotation.z=-.9}
  if(p.action==="react"){p.head.rotation.x=-.08+Math.sin(t*5)*.04;p.arms[0].rotation.z=.35;p.arms[1].rotation.z=-.35}
  if(p.action==="talk"||p.action==="explain"){p.arms[0].rotation.z=.7+Math.sin(t*5)*.2;p.arms[1].rotation.z=-.7-Math.sin(t*5)*.2;p.head.rotation.x=Math.sin(t*4)*.035}
  if(p.action==="nod"){p.head.rotation.x=Math.sin(t*8)*.13}
  if(p.action==="idle"){p.head.rotation.y=Math.sin(t*(p.style==="curious"?1.5:.8)+i)*.08;p.head.rotation.x=Math.sin(t*.9+p.phase)*.025}
  if(p.style==="expressive"&&p.action==="talk"){p.arms[1].rotation.z=-1.05-Math.sin(t*7)*.32}
  if(p.style==="shy"&&p.action==="nod"){p.head.rotation.x=Math.sin(t*5)*.08}
 });
 renderer.render(scene,camera)
}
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
function directAction(actor,action,targetX){const p=actor.userData,now=clock.getElapsedTime();p.action=action;p.actionAt=now;p.start.copy(actor.position);p.target.set(targetX??actor.position.x,0,actor.position.z);}
function startDirector(){if(!actors.length)return;clock.start();directorStartedAt=clock.getElapsedTime();lastBeat=-1;directorOn=true;playing=true;window.speechSynthesis?.cancel();$("sceneaction").textContent="Auto Director is staging the story…";}
function directorUpdate(t){
 if(!directorOn||!actors.length)return;
 const scenes=generatedScenes.length?generatedScenes:[{title:"Arrival",text:"The friends walk into the lively town and look around."},{title:"A question",text:"One friend asks a question while the others listen."},{title:"An explanation",text:"The shopkeeper explains with expressive hand gestures."},{title:"A funny surprise",text:"Everyone reacts, laughs and celebrates."}];
 const beat=Math.floor((t-directorStartedAt)/5.8);
 if(beat===lastBeat)return;
 if(beat>=scenes.length){directorOn=false;$("sceneaction").textContent="Preview complete · press Play to watch again";return;}
 lastBeat=beat;
 const s=scenes[beat],line=String(s.text||s.description||""),lower=line.toLowerCase();
 $("scenetitle").textContent=s.title||("Scene "+(beat+1));
 const roleWords=["salesman","shopkeeper","teacher","doctor","guide","host","customer","visitor","friend","hero"];
 let speakerIndex=actors.findIndex(a=>roleWords.some(w=>(a.userData.role+" "+a.userData.name).toLowerCase().includes(w)&&lower.includes(w)));
 if(speakerIndex<0)speakerIndex=beat%actors.length;
 const action=/run|chase|rush/.test(lower)?"run":/walk|enter|arrive|approach|leave/.test(lower)?"walk":/wave|welcome|greet|hello/.test(lower)?"wave":/laugh|joke|funny|giggle/.test(lower)?"laugh":/point|show|present/.test(lower)?"point":/think|wonder|confus|question|curious/.test(lower)?"think":/explain|teach|describe|tell|answer|say|speak|ask/.test(lower)?"talk":/celebrate|cheer|win|excited/.test(lower)?"cheer":"react";
 actors.forEach((actor,i)=>{
  if(i===speakerIndex){directAction(actor,action,[-1.8,-.6,.7,1.7][beat%4]);}
  else if(/listen|watch|hear|question|explain|answer/.test(lower)){directAction(actor,i%2===0?"think":"nod",actor.position.x);}
  else if(/laugh|funny|surprise|shock|wow/.test(lower)){directAction(actor,"laugh",actor.position.x);}
  else if(/walk|enter|arrive|travel|journey/.test(lower)){directAction(actor,"walk",actor.position.x+(i%2?-.55:.55));}
  else{directAction(actor,i%2===0?"react":"idle",actor.position.x);}
 });
 $("sceneaction").textContent=actors[speakerIndex].userData.name+" leads · other characters listen and react";
 if(line&&"speechSynthesis" in window){window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(line);const lang={English:"en-US",Urdu:"ur-PK",Hindi:"hi-IN",Malay:"ms-MY",Arabic:"ar-SA",Spanish:"es-ES",French:"fr-FR",Indonesian:"id-ID"}[$("language").value]||"en-US";u.lang=lang;u.rate=1.02;window.speechSynthesis.speak(u);}
}
$("play").onclick=()=>startDirector();
$("pause").onclick=()=>{playing=false;directorOn=false;window.speechSynthesis?.pause();$("sceneaction").textContent="Preview paused"};
$("reset").onclick=()=>{directorOn=false;window.speechSynthesis?.cancel();actors.forEach((a,i)=>{a.position.set((i-(actors.length-1)/2)*1.45,0,0);a.rotation.set(0,0,0);a.userData.action="idle"});camera.position.set(0,3.5,Math.max(8,Math.min(23,8+actors.length*.35)));camera.lookAt(0,1,0);clock.start();playing=true;$("sceneaction").textContent="Scene reset · press Play for automatic directing"};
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
  $("planstatus").textContent="AI story plan created! "+data.scenes.length+" scenes are ready. Starting automatic directing…";\n  startDirector();
 }catch(error){$("planstatus").textContent="Could not generate the AI story: "+error.message+". Check the story service and try again."}
 finally{$("plan").disabled=false;$("plan").textContent="✦ Generate cartoon"}
};
document.querySelectorAll(".mode").forEach(button=>button.addEventListener("click",()=>{document.querySelectorAll(".mode").forEach(x=>x.classList.remove("active"));button.classList.add("active");const label=button.innerText.toLowerCase();if(label.includes("narrated"))$("narration").scrollIntoView({behavior:"smooth"});else $("prompt").focus()}));

let selectedActor=0;
$("cast").addEventListener("click",event=>{const card=event.target.closest(".character");if(!card)return;selectedActor=[...$("cast").children].indexOf(card);[...$("cast").children].forEach((el,i)=>el.classList.toggle("selected",i===selectedActor));$("sceneaction").textContent=cast[selectedActor]?.name+" selected · unique personality and animation";});
