import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const $ = id => document.getElementById(id);
const canvas = $("view");
const stage = $("stage");
let renderer = null;
let rendererError = "";
try {
 renderer = new THREE.WebGLRenderer({canvas, antialias:false, alpha:false, powerPreference:"low-power"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
 renderer.outputColorSpace = THREE.SRGBColorSpace;
 renderer.toneMapping = THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure = 1.05;
} catch (error) {
 rendererError = error?.message || "WebGL could not be initialised.";
 console.error("Hasnx AI Vid V4 renderer startup failed:", error);
 canvas?.classList.add("rendererUnavailable");
}
const scene = new THREE.Scene();
scene.background = new THREE.Color("#9bb8d2");
scene.fog = new THREE.Fog("#9bb8d2", 45, 150);
const camera = new THREE.PerspectiveCamera(42, 1, .1, 300);
camera.position.set(0, 10, 24);
const hemi = new THREE.HemisphereLight(0xeaf4ff, 0x35485b, 1.6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe3bf, 2.1); sun.position.set(-15,24,12); scene.add(sun);
const fill = new THREE.DirectionalLight(0xb5d4ff,.65); fill.position.set(16,10,-18); scene.add(fill);
const world = new THREE.Group(); scene.add(world);
const characterLayer = new THREE.Group(); scene.add(characterLayer);
const clock = new THREE.Clock();
const loader = new GLTFLoader();
let currentPlan = null, activeScene = 0, isPlaying = false, elapsed = 0, lastFrame = 0;
const importedCharacters = [];\n
const autoCastLayer = new THREE.Group(); characterLayer.add(autoCastLayer);
const autoCharacters = [];
function clearAutoCast(){while(autoCastLayer.children.length){const o=autoCastLayer.children.pop();o.traverse(n=>{if(n.geometry)n.geometry.dispose();});}autoCharacters.length=0;}
function makePart(parent,geo,material,pos,scale){const m=new THREE.Mesh(geo,material);m.position.set(...pos);if(scale)m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function buildAutoCharacter(c,index,total=1){
 const a=c.appearance||{}, root=new THREE.Group();
 const skin=mat(a.skinTone||["#e6b994","#c98e69","#f0c6a0"][index%3],.72);
 const outfit=mat(a.outfitColor||["#d84c43","#4b86c6","#8b65b5","#d69a38"][index%4],.78);
 const pants=mat(a.pantsColor||"#34445f",.82), hair=mat(a.hairColor||"#3b2923",.86);
 const shoes=mat("#242b35",.65), white=mat("#fff5e9",.35), iris=mat(a.eyeColor||"#4d7890",.35), dark=mat("#28242a",.4);
 // Smooth, proportioned stylised human silhouette; all parts are actual 3D meshes.
 makePart(root,new THREE.SphereGeometry(.48,24,20),skin,[0,2.72,0],[.82,1.05,.72]);
 makePart(root,new THREE.SphereGeometry(.53,24,20),outfit,[0,1.72,0],[.83,1.05,.48]);
 makePart(root,new THREE.SphereGeometry(.28,20,16),outfit,[-.67,2.12,0],[.55,1.45,.55]).rotation.z=-.22;
 makePart(root,new THREE.SphereGeometry(.28,20,16),outfit,[.67,2.12,0],[.55,1.45,.55]).rotation.z=.22;
 makePart(root,new THREE.SphereGeometry(.17,18,14),skin,[-.82,1.18,0],[.9,1.25,.9]);
 makePart(root,new THREE.SphereGeometry(.17,18,14),skin,[.82,1.18,0],[.9,1.25,.9]);
 for(const side of [-1,1]){
  makePart(root,new THREE.CapsuleGeometry(.17,.78,5,10),pants,[side*.25,.68,0],[1,1,1]);
  makePart(root,new THREE.SphereGeometry(.19,16,12),shoes,[side*.27,.13,.12],[1.25,.55,1.7]);
 }
 // Face details, ears, eyes, brows and a shaped hairstyle.
 makePart(root,new THREE.SphereGeometry(.13,16,12),skin,[-.43,2.75,0],[.55,1, .65]);
 makePart(root,new THREE.SphereGeometry(.13,16,12),skin,[.43,2.75,0],[.55,1,.65]);
 for(const side of [-1,1]){
  makePart(root,new THREE.SphereGeometry(.095,16,12),white,[side*.19,2.79,.58],[.82,1.12,.42]);
  makePart(root,new THREE.SphereGeometry(.052,14,12),iris,[side*.19,2.79,.625],[.9,1.05,.5]);
  makePart(root,new THREE.SphereGeometry(.026,12,10),dark,[side*.19,2.79,.65],[1,1,1]);
  makePart(root,new THREE.SphereGeometry(.105,14,8),hair,[side*.19,2.96,.55],[1.15,.32,.5]);
 }
 makePart(root,new THREE.SphereGeometry(.48,24,18),hair,[0,3.12,-.02],[1.02,.48,.82]);
 const hairType=String(a.hair||"").toLowerCase();
 if(/long|curly|bun|ponytail/.test(hairType)){
  makePart(root,new THREE.SphereGeometry(.27,18,14),hair,[0,2.72,-.39],[1.1,1.65,.72]);
  if(/bun|ponytail/.test(hairType))makePart(root,new THREE.SphereGeometry(.2,16,12),hair,[.3,3.32,-.42],[1,1,1]);
  for(let k=0;k<5;k++)makePart(root,new THREE.SphereGeometry(.13,12,10),hair,[-.35+k*.17,3.36+(k%2)*.05,.18],[1,1,1]);
 } else {
  for(let k=0;k<4;k++)makePart(root,new THREE.SphereGeometry(.15,12,10),hair,[-.3+k*.2,3.34+(k%2)*.08,.18],[1,1,1]);
 }
 // Small nose and smile curve approximation.
 makePart(root,new THREE.SphereGeometry(.07,12,10),skin,[0,2.65,.68],[.75,.8,.7]);
 const smile=makePart(root,new THREE.TorusGeometry(.105,.018,6,18,Math.PI),dark,[0,2.51,.66],[1,.48,1]);smile.rotation.z=Math.PI;
 root.position.set((index-(total-1)/2)*2.15,0,2.3);
 root.userData.phase=index*.9;root.userData.baseX=root.position.x;
 root.userData.name=c.name||("Character "+(index+1));
 return root;
}
function renderAutoCast(plan,sceneData){
 clearAutoCast();
 const cast=Array.isArray(plan?.characters)?plan.characters:[];
 const participants=Array.isArray(sceneData?.participants)?sceneData.participants:[];
 const visible=cast.filter(c=>!participants.length||participants.some(n=>String(n).toLowerCase()===String(c.name).toLowerCase()));
 const list=visible.length?visible:cast;
 list.slice(0,6).forEach((c,i)=>{const model=buildAutoCharacter(c,i,Math.min(list.length,6));autoCastLayer.add(model);autoCharacters.push(model);});
 const names=list.slice(0,6).map(c=>c.name).join(", ");
 $("modelCount").textContent=list.length+" in scene";
 $("characterList").innerHTML="";
 if(!cast.length){$("characterList").textContent="No cast data was returned. Try naming characters in your prompt.";}
 else cast.forEach(c=>{const item=document.createElement("div");item.className="characterItem";const name=document.createElement("b");name.textContent=c.name;const detail=document.createElement("span");detail.textContent=(c.role||"Story character")+" · "+(c.appearance?.hair||"custom hair")+" · "+(c.appearance?.outfit||c.appearance?.outfitStyle||"custom outfit");item.append(name,detail);$("characterList").append(item);});
 $("status").textContent=cast.length+" original character(s) created from your prompt: "+names+". Automatic 3D preview cast; no model upload required.";
}
function animateAutoCast(dt){
 autoCharacters.forEach((c,i)=>{const moving=/walk|run|explor|approach|travel/i.test(String(currentPlan?.scenes?.[activeScene]?.action||""));const t=clock.elapsedTime+c.userData.phase;c.position.x=c.userData.baseX+(isPlaying&&moving?Math.sin(t*2)*.13:0);c.position.y=isPlaying&&moving?Math.abs(Math.sin(t*3))*.035:0;c.rotation.y=isPlaying&&moving?Math.sin(t*1.3)*.08:0;});
}

const mats = {};
function mat(color, roughness=.85, metalness=0){const key=color+roughness+metalness;if(!mats[key])mats[key]=new THREE.MeshStandardMaterial({color,roughness,metalness});return mats[key];}
function mesh(geo, material, parent=world, x=0,y=0,z=0){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=false;m.receiveShadow=true;parent.add(m);return m;}
function clearWorld(){while(world.children.length){const o=world.children.pop();o.traverse?.(n=>{if(n.geometry)n.geometry.dispose();if(n.material){const ms=Array.isArray(n.material)?n.material:[n.material];ms.forEach(m=>{m.map?.dispose();});}});}}
function resize(){
 const w=stage.clientWidth,h=stage.clientHeight;
 if(renderer && w>0 && h>0){renderer.setSize(w,h,false);}
 if(w>0 && h>0){camera.aspect=w/h;camera.updateProjectionMatrix();}
}
if("ResizeObserver" in window){new ResizeObserver(resize).observe(stage);}
window.addEventListener("resize",resize);
resize();

function addTree(x,z,scale=1){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale);world.add(g);mesh(new THREE.CylinderGeometry(.16,.23,2.5,8),mat("#74513b"),g,0,1.25,0);for(let i=0;i<3;i++){const crown=mesh(new THREE.IcosahedronGeometry(1.35-i*.16,2),mat(i%2?"#397b58":"#4b9166"),g,0,2.8+i*.65,0);crown.scale.set(1,.85,1);} }
function addCloud(x,y,z,s=1){const g=new THREE.Group();g.position.set(x,y,z);world.add(g);for(let i=0;i<5;i++){const p=mesh(new THREE.SphereGeometry(1.2,12,9),mat("#f3f6f7"),g,(i-2)*.8,(i%2)*.3,0);p.scale.set(1.1,.65,.7);}g.scale.setScalar(s);}
function addRoad(){mesh(new THREE.PlaneGeometry(120,18),mat("#424a54"),world,0,.025,0).rotation.x=-Math.PI/2;for(let x=-55;x<60;x+=9)mesh(new THREE.PlaneGeometry(4,.18),mat("#f3e8bd"),world,x,.04,0).rotation.x=-Math.PI/2;}
function addCar(x=0,z=0,color="#b52d36"){const g=new THREE.Group();g.position.set(x,.05,z);world.add(g);mesh(new THREE.BoxGeometry(4.5,1.1,2.05),mat(color,.4,.18),g,0,.9,0);mesh(new THREE.BoxGeometry(2.5,.9,1.7),mat("#a9c8d9",.28,.1),g,-.15,1.75,0);for(const sx of [-1,1])for(const sz of [-1,1]){const w=mesh(new THREE.CylinderGeometry(.43,.43,.22,20),mat("#171c23",.75),g,sx*1.45,.48,sz*.98);w.rotation.z=Math.PI/2;}return g;}
function addPlane(x=0,z=0){const g=new THREE.Group();g.position.set(x,4,z);world.add(g);const body=mesh(new THREE.CylinderGeometry(.42,.5,8,18),mat("#e9edf2",.36,.22),g,0,0,0);body.rotation.z=Math.PI/2;const nose=mesh(new THREE.ConeGeometry(.43,1.4,18),mat("#e9edf2",.35,.2),g,4.55,0,0);nose.rotation.z=-Math.PI/2;const wing=mesh(new THREE.BoxGeometry(2.3,.16,10),mat("#d5dce5",.45,.2),g,0,.1,0);wing.rotation.x=.02;mesh(new THREE.BoxGeometry(1.5,.13,3),mat("#d5dce5",.45,.2),g,-3.1,.1,0);for(const side of [-1,1]){const engine=mesh(new THREE.CylinderGeometry(.36,.36,1.2,16),mat("#68798c",.35,.45),g,-.2,-.55,side*2.2);engine.rotation.z=Math.PI/2;}return g;}
function buildBeach(){scene.background.set("#83b9df");scene.fog.color.set("#83b9df");mesh(new THREE.PlaneGeometry(160,160),mat("#dfc58f"),world,0,-.15,0).rotation.x=-Math.PI/2;mesh(new THREE.PlaneGeometry(160,55),mat("#168eb4",.32),world,0,-.08,-48).rotation.x=-Math.PI/2;for(let i=0;i<12;i++)addTree(-48+i*9,-14+(i%3)*7,.85+(i%3)*.12);addCloud(-22,24,-35,1.4);addCloud(28,27,-45,1.1);addRoad();addCar(-16,12,"#b52d36");}
function buildRoad(){scene.background.set("#9bbbd2");scene.fog.color.set("#9bbbd2");mesh(new THREE.PlaneGeometry(160,160),mat("#668d5c"),world,0,-.15,0).rotation.x=-Math.PI/2;addRoad();for(let i=0;i<16;i++){const side=i%2?1:-1;addTree(side*(13+Math.random()*8),-65+i*9,.8+Math.random()*.4);}addCloud(-25,22,-35,1.2);addCloud(27,25,-42,1.3);addCar(-8,0,"#b52d36");}
function buildAirport(){scene.background.set("#a8c3dc");scene.fog.color.set("#a8c3dc");mesh(new THREE.PlaneGeometry(180,180),mat("#7d8993"),world,0,-.2,0).rotation.x=-Math.PI/2;mesh(new THREE.BoxGeometry(36,9,13),mat("#c9d6df"),world,-20,4.5,-22);for(let x=-34;x<0;x+=5)mesh(new THREE.BoxGeometry(3.8,5,.2),mat("#6b9eb9",.3,.1),world,x,4.2,-15.35);mesh(new THREE.BoxGeometry(110,.25,22),mat("#454e59"),world,25,-.03,5);addPlane(22,3);addCloud(-15,23,-40,1.5);}
function buildDubai(){scene.background.set("#87b4d9");scene.fog.color.set("#87b4d9");mesh(new THREE.PlaneGeometry(180,180),mat("#c6a779"),world,0,-.2,0).rotation.x=-Math.PI/2;mesh(new THREE.PlaneGeometry(180,50),mat("#1592b3",.3),world,0,-.1,-60).rotation.x=-Math.PI/2;for(let i=0;i<15;i++){const x=-48+i*7;const h=10+(i*17%31);const b=mesh(new THREE.BoxGeometry(4+(i%3),h,4+(i%2)*2),mat(i%2?"#9daeb7":"#d2c8b5",.4,.18),world,x,h/2,-15-(i%4)*4);if(i%4===0){const tip=mesh(new THREE.ConeGeometry(.7,5,4),mat("#d7dce0",.4,.2),world,x,h+2.5,-15-(i%4)*4);tip.rotation.y=Math.PI/4;}}const tower=mesh(new THREE.BoxGeometry(5,46,5),mat("#b9cbd4",.28,.28),world,20,23,-30);tower.scale.set(.8,1,.8);mesh(new THREE.ConeGeometry(1.7,12,4),mat("#dce7eb",.3,.3),world,20,52,-30);addCloud(-24,28,-40,1.4);addCar(-18,0,"#d7dce3");}
function buildGeneric(){scene.background.set("#9bb8d2");scene.fog.color.set("#9bb8d2");mesh(new THREE.PlaneGeometry(160,160),mat("#7d9a76"),world,0,-.15,0).rotation.x=-Math.PI/2;for(let i=0;i<12;i++)addTree(-42+i*8,-22-(i%3)*8,.9);addCloud(-20,20,-35,1.2);addCloud(25,24,-45,1.1);addRoad();}
function addImageBackdrop(dataURI){
 if(!dataURI)return;
 const texture=new THREE.TextureLoader().load(dataURI);
 texture.colorSpace=THREE.SRGBColorSpace;
 const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,depthWrite:false});
 const plane=new THREE.Mesh(new THREE.PlaneGeometry(110,62),material);
 const direction=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
 plane.position.copy(camera.position).add(direction.multiplyScalar(88));
 plane.quaternion.copy(camera.quaternion);
 plane.renderOrder=-100;
 world.add(plane);
}
function renderEnvironment(sceneData){clearWorld();const env=(sceneData.environment||"").toLowerCase();if(/beach|coast|sea|ocean/.test(env)||sceneData.kind==="beach")buildBeach();else if(/airport|terminal|runway/.test(env)||sceneData.kind==="airport")buildAirport();else if(/dubai|city|downtown|skyline/.test(env)||sceneData.kind==="city")buildDubai();else if(/road|drive|street|highway/.test(env)||sceneData.kind==="road")buildRoad();else buildGeneric();camera.position.set(0,10,25);camera.lookAt(0,2,-14);addImageBackdrop(sceneData.image);}

function inferKind(text,index){const t=text.toLowerCase();if(/beach|coast|ocean|sea/.test(t))return "beach";if(/airport|boarding|terminal|plane|aircraft|flight|take.?off/.test(t))return "airport";if(/dubai|burj|city|downtown|skyscraper/.test(t))return "city";if(/drive|car|road|highway|journey/.test(t))return "road";return index===0?"road":"generic";}
function inferPromptCast(prompt){
 const found=[];const add=(name,gender)=>{if(name&&!found.some(c=>c.name.toLowerCase()===name.toLowerCase()))found.push({name,gender,role:"Story character",personality:"An original character in this story.",appearance:{skinTone:gender==="girl"?"#e7b895":"#c98e69",hair:gender==="girl"?"long":"short",hairColor:gender==="girl"?"#4a2d24":"#3b2923",eyeColor:"#4d7890",outfitColor:gender==="girl"?"#bd78a8":"#4b86c6",pantsColor:"#34445f",outfitStyle:gender==="girl"?"casual outfit":"hoodie and trousers"}});};
 for(const m of prompt.matchAll(/\b(girl|boy|woman|man|female|male)\s+(?:character\s+)?(?:named|called|name\s+is)\s+([A-Z][a-z]{1,20})/gi))add(m[2],/girl|woman|female/i.test(m[1])?"girl":"boy");
 for(const m of prompt.matchAll(/\bname\s+([A-Z][a-z]{1,20})/g))add(m[1],"unspecified");
 if(!found.length)add("Alex","unspecified");
 return found.slice(0,6);
}
function localPlan(prompt){const t=prompt.toLowerCase();const fly=/plane|airplane|aeroplane|flight|fly|airport|another country|travel to/.test(t);const drive=/drive|driving|car|road trip/.test(t);const beach=/beach|sea|coast|ocean/.test(t);const dubai=/dubai|uae/.test(t);let scenes=[];
if(fly){scenes=[{title:"The journey begins",environment:"Home and departure preparations",kind:"generic",action:"The character prepares for the trip.",shot:"Wide establishing shot",seconds:5},{title:"Airport arrival",environment:"International airport terminal",kind:"airport",action:"The character arrives at the airport and checks in.",shot:"Tracking shot",seconds:6},{title:"Boarding the aircraft",environment:"Airport boarding gate and passenger aircraft",kind:"airport",action:"The character boards the aeroplane.",shot:"Cinematic medium shot",seconds:6},{title:"Above the clouds",environment:"Aircraft in the sky",kind:"airport",action:"The plane travels above the clouds.",shot:"Wide aerial shot",seconds:6},{title:"Arriving in "+(dubai?"Dubai":"the destination"),environment:dubai?"Dubai international airport":"Destination airport",kind:dubai?"city":"airport",action:"The character arrives in the destination.",shot:"Arrival tracking shot",seconds:5},{title:"Explore the destination",environment:dubai?"Dubai city skyline and landmark district":"A famous local district",kind:"city",action:"The character explores the new city.",shot:"Grand cinematic wide shot",seconds:7}];}
else if(drive&&beach){scenes=[{title:"Get ready to go",environment:"A bright home driveway",kind:"generic",action:"The character gets ready for a coastal trip.",shot:"Establishing shot",seconds:5},{title:"Start the drive",environment:"A quiet neighbourhood road",kind:"road",action:"The character gets into the car and starts the journey.",shot:"Car interior to exterior",seconds:6},{title:"Coastal road",environment:"A scenic coastal highway",kind:"road",action:"The car travels along a beautiful coastal road.",shot:"Moving tracking shot",seconds:7},{title:"Reach the beach",environment:"A tropical sandy beach beside the ocean",kind:"beach",action:"The car arrives and parks at the beach.",shot:"Wide reveal",seconds:6},{title:"Enjoy the shore",environment:"A tropical beach at golden hour",kind:"beach",action:"The character walks along the shore and enjoys the view.",shot:"Cinematic close and wide shots",seconds:7}];}
else {const destination=dubai?"Dubai":beach?"a beautiful beach":"the chosen destination";scenes=[{title:"Opening scene",environment:"A welcoming starting location",kind:"generic",action:"Introduce the character and the goal.",shot:"Wide establishing shot",seconds:5},{title:"The journey",environment:drive?"A scenic road":"A connected travel route",kind:drive?"road":"generic",action:"The character begins travelling.",shot:"Tracking shot",seconds:7},{title:"Arrival",environment:destination,kind:beach?"beach":dubai?"city":"generic",action:"The character reaches the destination.",shot:"Wide reveal",seconds:7},{title:"Explore the world",environment:destination,kind:beach?"beach":dubai?"city":"generic",action:"The character explores the location.",shot:"Cinematic sequence",seconds:7}];}
const characters=inferPromptCast(prompt);scenes.forEach(s=>s.participants=characters.map(c=>c.name));return {title:fly?(dubai?"A journey to Dubai":"A journey abroad"):drive&&beach?"A coastal road trip":"Your story journey",story:prompt,characters,scenes,assets:[...(drive?["Car model","Road environment"]:[]),...(fly?["Passenger aircraft","Airport environment"]:[]),...(beach?["Beach environment","Ocean and shoreline"]:[]),...(dubai?["Dubai city environment","Landmark skyline"]:[]),"Rigged character model","Animation clips","Cinematic camera"]};}
function apiBase(){return (localStorage.getItem("hasnx_v4_api_base")||"https://hasnx-ai-vid-api.whitemoon482.workers.dev").replace(/\/$/,"");}
async function requestImage(sceneData){
 const style=document.querySelector(".styleChoice.active")?.dataset.style||"feature3d";
 const prompt=[
 "A breathtaking premium cinematic environment concept frame for a high-end 3D animated feature film.",
 "Show the environment only, absolutely no people or characters, no text, no logos, no watermarks.",
 "Detailed physically believable architecture and set dressing, realistic materials, layered foreground middle distance and background, natural cinematic lighting, atmospheric depth, beautiful composition, rich but tasteful colour grading.",
 "Visual direction: "+style+".",
 "Location: "+(sceneData.environment||"story location")+".",
 "Story action context: "+(sceneData.action||"").slice(0,260)+".",
 "Camera: "+(sceneData.shot||"wide cinematic establishing shot")+".",
 "Wide landscape 16:9 composition, polished production design."
 ].join(" ");
 const response=await fetch(apiBase()+"/api/v4/image",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt})});
 if(!response.ok){let message="Image generation failed ("+response.status+")";try{message=(await response.json()).error||message;}catch{}throw new Error(message);}
 const data=await response.json();if(!data.image)throw new Error("No image returned by the image model.");return data.image;
}
async function requestPlan(prompt){const endpoint=apiBase();if(endpoint){const response=await fetch(endpoint.replace(/\/$/,"")+"/api/v4/plan",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt,language:$("language").value,format:$("format").value,style:document.querySelector(".styleChoice.active")?.dataset.style||"feature3d"})});if(!response.ok)throw new Error("AI planner returned "+response.status);return await response.json();}return localPlan(prompt);}
function showPlan(plan){currentPlan=plan;activeScene=0;isPlaying=false;const scenes=plan.scenes||[];$("stageTitle").textContent=plan.title||"Your planned journey";$("sceneCount").textContent=scenes.length+" scenes";$("overlayTitle").textContent=scenes[0]?.title||"Journey ready";$("overlaySub").textContent=scenes[0]?.environment||"";$("stageHint").textContent="Select a storyboard card to preview each location.";renderEnvironment(scenes[0]||{});renderAutoCast(plan,scenes[0]||{});playCharacterForScene(scenes[0]||{});$("storyboard").innerHTML="";scenes.forEach((s,i)=>{const card=document.createElement("button");card.className="sceneCard"+(i===0?" active":"");card.type="button";card.innerHTML='<span class="sceneNum">SCENE '+String(i+1).padStart(2,"0")+'</span><b></b><p></p><small></small>';card.querySelector("b").textContent=s.title||"Scene "+(i+1);card.querySelector("p").textContent=s.action||s.text||"";card.querySelector("small").textContent="⌖ "+(s.environment||"Location")+(s.seconds?" · "+s.seconds+" sec":"");card.addEventListener("click",()=>selectScene(i));$("storyboard").append(card);});const p=$("productionPlan");p.innerHTML="";const intro=document.createElement("p");intro.textContent="The director has split your prompt into "+scenes.length+" connected scenes. Each scene has a location, action and camera direction.";p.append(intro);const ul=document.createElement("ul");(plan.assets||[]).forEach(a=>{const li=document.createElement("li");li.textContent=a;ul.append(li);});p.append(ul);$("status").textContent="Journey plan created with an automatic character cast.";}
function playCharacterForScene(sceneData){
 const action=String(sceneData.action||"").toLowerCase();
 let wanted=/run|sprint/.test(action)?"run":/walk|explor|approach/.test(action)?"walk":/jump/.test(action)?"jump":/sit|board|passenger|drive/.test(action)?"sit":/wave|greet/.test(action)?"wave":"idle";
 for(const c of importedCharacters){
  if(!c.mixer||!c.clips?.length)continue;
  const clip=c.clips.find(x=>x.name.toLowerCase().includes(wanted))||c.clips.find(x=>/idle|stand|rest/i.test(x.name))||c.clips[0];
  c.mixer.stopAllAction();
  c.mixer.timeScale=1;
  c.mixer.clipAction(clip).reset().play();
 }
}
function selectScene(i){if(!currentPlan)return;activeScene=i;const s=currentPlan.scenes[i];renderEnvironment(s);renderAutoCast(currentPlan,s);playCharacterForScene(s);$("overlayTitle").textContent=s.title||"Scene";$("overlaySub").textContent=s.environment||"";$("stageTitle").textContent=s.title||currentPlan.title;$("storyboard").querySelectorAll(".sceneCard").forEach((c,n)=>c.classList.toggle("active",n===i));elapsed=0;}
// Build a visible starting environment immediately instead of leaving the canvas empty.
renderEnvironment({kind:"road",environment:"A sunny scenic road with trees and clouds",action:"Opening establishing view"});
if(rendererError){$("status").textContent="3D preview unavailable in this browser: "+rendererError+" You can still plan a journey and use the storyboard controls.";}
$("planBtn").addEventListener("click",async()=>{const prompt=$("prompt").value.trim();if(!prompt){$("status").textContent="Write a story idea first.";return;}const b=$("planBtn");b.disabled=true;b.textContent="Planning your world…";$("status").textContent="Breaking your idea into locations, actions, transport and shots…";try{const plan=await requestPlan(prompt);showPlan(plan);}catch(e){$("status").textContent="AI connection unavailable: "+e.message+". Showing the local journey plan instead." ;showPlan(localPlan(prompt));}finally{b.disabled=false;b.textContent="✦ Plan my world";}});
document.querySelectorAll(".styleChoice").forEach(btn=>btn.addEventListener("click",()=>{document.querySelectorAll(".styleChoice").forEach(b=>b.classList.toggle("active",b===btn));}));
$("playBtn").addEventListener("click",()=>{if(!currentPlan){$("status").textContent="Plan a journey first.";return;}isPlaying=true;for(const c of importedCharacters)if(c.mixer)c.mixer.timeScale=1;playCharacterForScene(currentPlan.scenes[activeScene]||{});lastFrame=clock.elapsedTime;});
$("pauseBtn").addEventListener("click",()=>{isPlaying=false;for(const c of importedCharacters)if(c.mixer)c.mixer.timeScale=0;});
$("resetBtn").addEventListener("click",()=>{isPlaying=false;selectScene(0);});
$("imageBtn").addEventListener("click",async()=>{
 if(!currentPlan){$("exportStatus").textContent="Plan a journey first.";return;}
 const button=$("imageBtn"),s=currentPlan.scenes[activeScene];
 button.disabled=true;button.textContent="Generating…";
 $("exportStatus").textContent="Creating a cinematic environment image for: "+(s.title||"this scene")+"…";
 try{s.image=await requestImage(s);renderEnvironment(s);$("exportStatus").textContent="Scene image generated and added to the 3D preview. Generate another scene image by selecting a different storyboard scene."; }
 catch(e){$("exportStatus").textContent="Could not generate scene image: "+e.message;}
 finally{button.disabled=false;button.textContent="✦ Generate scene image";}
});
$("exportBtn").addEventListener("click",()=>{try{if(!renderer)throw new Error("3D rendering is unavailable in this browser.");const stream=renderer.domElement.captureStream(30);const recorder=new MediaRecorder(stream,{mimeType:"video/webm"});const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=()=>{const url=URL.createObjectURL(new Blob(chunks,{type:"video/webm"}));const a=document.createElement("a");a.href=url;a.download="hasnx-ai-vid-v4-preview.webm";a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);$("exportStatus").textContent="Preview video exported. This is the current 3D stage only, not the complete multi-scene film.";};recorder.start();$("exportStatus").textContent="Recording preview for 8 seconds…";setTimeout(()=>recorder.stop(),8000);}catch(e){$("exportStatus").textContent="Video export is not supported in this browser: "+e.message;}});
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);if(isPlaying&&currentPlan){elapsed+=dt;if(elapsed>(currentPlan.scenes[activeScene]?.seconds||6)){elapsed=0;const next=activeScene+1;if(next<currentPlan.scenes.length)selectScene(next);else{isPlaying=false;}}}for(const c of importedCharacters)c.mixer?.update(dt);animateAutoCast(dt);if(renderer)renderer.render(scene,camera);}
animate();
