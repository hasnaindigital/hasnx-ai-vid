import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const $=id=>document.getElementById(id);
const canvas=$("view"),stage=canvas.parentElement;
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color("#a8c8ee");scene.fog=new THREE.Fog("#a8c8ee",14,36);
const camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(0,3.5,11);camera.lookAt(0,1,0);
scene.add(new THREE.HemisphereLight(0xffffff,0x52617b,2));
const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(-4,8,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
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
 const look=character.appearance||{},root=new THREE.Group();
 const skin=material(look.skinTone||["#d9a17e","#e8b894","#b97855","#c98d6b"][index%4]);
 const shirt=material(look.outfitColor||character.color||["#f5a623","#38bdf8","#a78bfa","#e87979"][index%4]);
 const pants=material(["#34445f","#263d56","#3b344d","#314a3f"][index%4]);
 const hairMat=material(look.hairColor||"#34251f");
 const hairStyle=String(look.hair||"short").toLowerCase();
 const personality=String(character.personality||"friendly").toLowerCase();
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.56,8,18),shirt);torso.position.y=1.12;root.add(torso);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.095,.12,.16,16),skin);neck.position.y=1.48;root.add(neck);
 const headPivot=new THREE.Group();headPivot.position.y=1.68;root.add(headPivot);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.36,32,24),skin);head.scale.set(1,1.08,.94);headPivot.add(head);
 const hairCap=new THREE.Mesh(new THREE.SphereGeometry(.375,24,18,0,Math.PI*2,0,hairStyle==="bald"?.12:Math.PI*.66),hairMat);hairCap.position.y=.12;headPivot.add(hairCap);
 if(hairStyle==="curly"||hairStyle==="spiky"){for(let n=0;n<5;n++){const a=n*Math.PI*2/5,x=Math.cos(a)*.23,z=Math.sin(a)*.12;const tuft=new THREE.Mesh(hairStyle==="spiky"?new THREE.ConeGeometry(.105,.28,8):new THREE.SphereGeometry(.14,12,10),hairMat);tuft.position.set(x,.28,z);if(hairStyle==="spiky")tuft.rotation.z=-Math.cos(a)*.45;headPivot.add(tuft);}}
 else if(hairStyle==="long"){for(const side of [-1,1]){const lock=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.38,5,10),hairMat);lock.position.set(side*.29,-.13,-.02);headPivot.add(lock);}}
 else if(hairStyle==="bun"){const bun=new THREE.Mesh(new THREE.SphereGeometry(.17,16,12),hairMat);bun.position.set(0,.38,-.15);headPivot.add(bun);}
 for(const x of [-.125,.125]){const white=new THREE.Mesh(new THREE.SphereGeometry(.075,16,12),material("#fffaf0"));white.position.set(x,.025,.323);headPivot.add(white);const pupil=new THREE.Mesh(new THREE.SphereGeometry(.036,12,10),material("#182337"));pupil.position.set(x,.02,.38);headPivot.add(pupil);}
 const nose=new THREE.Mesh(new THREE.SphereGeometry(.05,12,10),skin);nose.position.set(0,-.07,.34);headPivot.add(nose);
 const smile=new THREE.Mesh(new THREE.TorusGeometry(.085,.014,8,20,Math.PI),material("#713f3c"));smile.position.set(0,-.16,.315);smile.rotation.z=Math.PI;headPivot.add(smile);
 const brows=material(look.hairColor||"#34251f");for(const x of [-.13,.13]){const brow=new THREE.Mesh(new THREE.BoxGeometry(.105,.025,.025),brows);brow.position.set(x,.145,.34);headPivot.add(brow);}
 const arms=[],legs=[];
 for(const x of [-.42,.42]){const pivot=new THREE.Group();pivot.position.set(x,1.34,0);root.add(pivot);const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.31,6,12),shirt);sleeve.position.y=-.13;pivot.add(sleeve);const forearm=new THREE.Mesh(new THREE.CapsuleGeometry(.078,.25,6,12),skin);forearm.position.set(0,-.37,.015);pivot.add(forearm);const hand=new THREE.Mesh(new THREE.SphereGeometry(.095,14,12),skin);hand.position.set(0,-.54,.02);pivot.add(hand);arms.push(pivot);}
 for(const x of [-.17,.17]){const pivot=new THREE.Group();pivot.position.set(x,.82,0);root.add(pivot);const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.48,7,12),pants);leg.position.y=-.29;pivot.add(leg);const shoe=new THREE.Mesh(new THREE.BoxGeometry(.23,.13,.37),material("#20283a"));shoe.position.set(0,-.57,.08);pivot.add(shoe);legs.push(pivot);}
 const accessory=String(look.accessory||"").toLowerCase();
 if(accessory.includes("glass")){const frame=material("#26364b");for(const x of [-.13,.13]){const rim=new THREE.Mesh(new THREE.TorusGeometry(.085,.012,7,20),frame);rim.position.set(x,.025,.34);headPivot.add(rim);}const bridge=new THREE.Mesh(new THREE.BoxGeometry(.07,.012,.012),frame);bridge.position.set(0,.025,.35);headPivot.add(bridge);}
 else if(accessory.includes("cap")||accessory.includes("hat")){const cap=new THREE.Mesh(new THREE.SphereGeometry(.39,22,14,0,Math.PI*2,0,Math.PI*.38),material("#344b77"));cap.position.y=.2;headPivot.add(cap);const brim=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.04,24),material("#344b77"));brim.position.set(0,.16,.12);headPivot.add(brim);}
 else if(accessory.includes("scarf")){const scarf=new THREE.Mesh(new THREE.TorusGeometry(.22,.075,8,24),material("#f0c24f"));scarf.position.y=1.43;root.add(scarf);}
 root.userData={arms,legs,head:headPivot,phase:index*.91,name:character.name,role:character.role,personality,style:/brave|bold|confident/.test(personality)?"confident":/curious|clever|smart/.test(personality)?"curious":/funny|playful|energetic/.test(personality)?"expressive":/shy|quiet|gentle/.test(personality)?"shy":"friendly",action:"idle",start:new THREE.Vector3(),target:new THREE.Vector3(),actionAt:0};
 return root;
}
let environmentGroup=null;
function makeMarket(promptText="market"){
 if(environmentGroup){scene.remove(environmentGroup);environmentGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});}
 environmentGroup=new THREE.Group();scene.add(environmentGroup);
 const p=String(promptText||"").toLowerCase();
 let kind="town",sky="#a8c8ee",grass="#6eaa79",wall="#f0d9a8",roof="#a75b50";
 if(/beach|sea|ocean|island/.test(p)){kind="beach";sky="#83c9e8";grass="#e5cf91";}
 else if(/school|classroom|teacher|student/.test(p)){kind="school";sky="#b9d3ef";wall="#e7e2d3";}
 else if(/space|planet|rocket|moon/.test(p)){kind="space";sky="#101936";grass="#30334f";}
 else if(/forest|jungle|camp|woods/.test(p)){kind="forest";sky="#a4c99c";grass="#477d50";}
 else if(/castle|kingdom|princess|dragon/.test(p)){kind="castle";sky="#aebde5";wall="#d9d0c2";roof="#77718f";}
 else if(/restaurant|cafe|coffee|pizza|food|shop|market|store/.test(p)){kind="market";}
 else if(/house|home|family|living room|bedroom/.test(p)){kind="home";}
 scene.background=new THREE.Color(sky);scene.fog=new THREE.Fog(sky,18,48);floor.material.color.set(grass);
 const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.8});
 const add=(geo,color,x,y,z,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(geo,mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;environmentGroup.add(m);return m;};
 add(new THREE.BoxGeometry(30,.12,14),kind==="beach"?"#d9c18a":"#b7a98d",0,-.14,-5);
 // A row of varied buildings creates a world instead of a single prop.
 for(let i=0;i<5;i++){const x=-9+i*4.5,h=2.3+(i%3)*.65;add(new THREE.BoxGeometry(3.3,h,.5),wall,x,h/2,-8);const r=add(new THREE.ConeGeometry(2.45,.85,4),roof,x,h+.4,-8);r.rotation.y=Math.PI/4;for(const wx of [-.8,.8])add(new THREE.BoxGeometry(.48,.55,.08),"#80b9d3",x+wx,1.25,-7.7);}
 if(kind==="market"||kind==="home"||kind==="school"){
  add(new THREE.BoxGeometry(3.2,.82,.85),kind==="school"?"#71839a":"#805334",0,.43,-2);
  add(new THREE.BoxGeometry(3.55,.13,1.05),kind==="school"?"#f5f0df":"#f0d9a8",0,.91,-2);
  for(const x of [-1.6,1.6])add(new THREE.CylinderGeometry(.065,.065,2.05,16),"#43536a",x,1.8,-2.35);
  add(new THREE.BoxGeometry(3.8,.18,1.4),kind==="school"?"#4c85b7":"#d65f57",0,2.78,-2.35);
  for(let x=-1.3;x<=1.31;x+=.65)add(new THREE.SphereGeometry(.2,20,16),["#e65d4f","#e6b13e","#4b9c58","#c85d9b"][Math.floor((x+1.3)*2)%4],x,1.18,-1.7);
  if(kind==="school")add(new THREE.BoxGeometry(1.3,.45,.08),"#f6f0d9",0,2.22,-2.1);
 }else if(kind==="beach"){
  add(new THREE.CylinderGeometry(.12,.2,2.5,12),"#8a6039",-5,1.25,-3);add(new THREE.SphereGeometry(1.5,20,16),"#39a96b",-5,2.45,-3,1,.8,1);add(new THREE.ConeGeometry(1.5,2.4,10),"#21865a",-5,3.55,-3);
  for(let x=-3;x<=5;x+=2)add(new THREE.ConeGeometry(.25,1.2,8),"#fff0d1",x,.6,-5);
 }else if(kind==="forest"){
  for(let x=-8;x<=8;x+=2.4){add(new THREE.CylinderGeometry(.13,.2,1.4,10),"#765038",x,.7,-4);add(new THREE.ConeGeometry(1.15,2.4,10),"#347b4d",x,2.2,-4);}
 }else if(kind==="space"){
  for(let i=0;i<25;i++){const x=((i*37)%19)-9,z=-4-((i*13)%9);add(new THREE.SphereGeometry(.045,8,8),"#ffffff",x,2+(i%5)*.8,z);}
  add(new THREE.SphereGeometry(2,32,24),"#7b83bb",5,3,-9);const ring=add(new THREE.TorusGeometry(2.8,.12,8,48),"#d9c58c",5,3,-9,1,.3,1);ring.rotation.x=.5;
 }else if(kind==="castle"){
  for(const x of [-6,6]){add(new THREE.BoxGeometry(1.5,5,1.5),"#c8c0b5",x,2.5,-6);add(new THREE.ConeGeometry(1.3,1.8,8),roof,x,5.7,-6);}
 }else{
  add(new THREE.BoxGeometry(3.4,2.5,.35),wall,-4,1.25,-4);const r=add(new THREE.ConeGeometry(2.5,.95,4),roof,-4,3,-4);r.rotation.y=Math.PI/4;add(new THREE.BoxGeometry(.7,1.35,.08),"#805334",-4,.68,-3.78);
 }
 for(const x of [-8,8]){add(new THREE.CylinderGeometry(.045,.06,2.4,10),"#3a4658",x,1.2,-1);add(new THREE.SphereGeometry(.16,12,10),"#ffe5a2",x,2.45,-1);}
 if(kind!=="space"&&kind!=="beach"&&kind!=="forest"){for(const x of [-7,7]){add(new THREE.CylinderGeometry(.12,.16,1.1,10),"#765038",x,.55,-3);add(new THREE.SphereGeometry(.85,18,14),"#4e9959",x,1.65,-3);}}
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
 makeMarket(line+" "+(s.title||""));
 camera.position.x=Math.sin(beat*.9)*.7;camera.position.y=3.5+(beat%2)*.18;camera.lookAt(0,1,0);
 $("scenetitle").textContent=s.title||("Scene "+(beat+1));
 const roleWords=["salesman","shopkeeper","teacher","doctor","guide","host","customer","visitor","friend","hero"];
 let speakerIndex=actors.findIndex(a=>{const role=(a.userData.role+" "+a.userData.name).toLowerCase();if(lower.includes(a.userData.name.toLowerCase()))return true;if(/sales|shop|vendor|seller/.test(role)&&/salesman|shopkeeper|vendor|seller|shop/.test(lower))return true;if(/customer|visitor|guest/.test(role)&&/customer|visitor|guest|buyer/.test(lower))return true;if(/teacher|student/.test(role)&&/teacher|student|class/.test(lower))return true;return roleWords.some(w=>role.includes(w)&&lower.includes(w));});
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
  makeMarket(prompt);
  $("narrationText").value=data.story;
  $("storyboard").replaceChildren();
  data.scenes.forEach((s,i)=>{const card=document.createElement("article");card.className="sceneCard";const title=document.createElement("b");title.textContent=String(i+1).padStart(2,"0")+" · "+s.title;const p=document.createElement("p");p.textContent=s.text;card.append(title,p);$("storyboard").append(card)});
  $("sceneTotal")?.replaceChildren(document.createTextNode(String(data.scenes.length).padStart(2,"0")));
  $("scenetitle").textContent=data.scenes[0]?.title||"Your cartoon";
  $("sceneaction").textContent=data.scenes[0]?.text||"AI story plan ready";
  $("planstatus").textContent="AI story plan created! "+data.scenes.length+" scenes are ready. Starting automatic directing…";
  startDirector();
 }catch(error){$("planstatus").textContent="Could not generate the AI story: "+error.message+". Check the story service and try again."}
 finally{$("plan").disabled=false;$("plan").textContent="✦ Generate cartoon"}
};
document.querySelectorAll(".mode").forEach(button=>button.addEventListener("click",()=>{document.querySelectorAll(".mode").forEach(x=>x.classList.remove("active"));button.classList.add("active");const label=button.innerText.toLowerCase();if(label.includes("narrated"))$("narration").scrollIntoView({behavior:"smooth"});else $("prompt").focus()}));

let selectedActor=0;
$("cast").addEventListener("click",event=>{const card=event.target.closest(".character");if(!card)return;selectedActor=[...$("cast").children].indexOf(card);[...$("cast").children].forEach((el,i)=>el.classList.toggle("selected",i===selectedActor));$("sceneaction").textContent=cast[selectedActor]?.name+" selected · unique personality and animation";});
