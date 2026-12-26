import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";
const $=id=>document.getElementById(id);
const canvas=$("view"),stage=canvas.parentElement;
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
// Conservative defaults for integrated graphics and 8 GB RAM laptops.
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=false;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
const scene=new THREE.Scene();scene.background=new THREE.Color("#a8c8ee");scene.fog=new THREE.Fog("#a8c8ee",24,62);
const camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(0,3.5,11);camera.lookAt(0,1,0);
scene.add(new THREE.HemisphereLight(0xf2f6ff,0x485344,1.65));
const fillLight=new THREE.DirectionalLight(0xd7e7ff,.8);fillLight.position.set(7,5,-5);scene.add(fillLight);
const sun=new THREE.DirectionalLight(0xffedcf,2.0);sun.position.set(-6,11,7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-16;sun.shadow.camera.right=16;sun.shadow.camera.top=16;sun.shadow.camera.bottom=-16;sun.shadow.bias=-0.00015;scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100),material("#6eaa79"));floor.rotation.x=-Math.PI/2;floor.position.y=-.05;scene.add(floor);
const group=new THREE.Group();scene.add(group);
let actors=[],playing=true,clock=new THREE.Clock(),objectUrls=[],effectObjects=[];
const starter=[
{name:"Ayaan",role:"Main hero",description:"Cheerful young hero",color:"#f5a623"},
{name:"Zara",role:"Friend",description:"Curious and clever friend",color:"#38bdf8"},
{name:"Salesman",role:"Salesman",description:"Friendly salesman who welcomes visitors and explains products",color:"#a78bfa"},
{name:"Visitor",role:"Customer",description:"Curious customer who listens, asks questions and reacts",color:"#e87979"}
];
let cast=[...starter];
function material(color){return new THREE.MeshStandardMaterial({color,roughness:.62,metalness:0})}
function surfaceTexture(base){
 const canvas=document.createElement("canvas");canvas.width=canvas.height=256;
 const ctx=canvas.getContext("2d");ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
 let seed=[...base].reduce((n,ch)=>(n*33+ch.charCodeAt(0))>>>0,11);
 const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<6500;i++){const x=rand()*256,y=rand()*256,r=.3+rand()*1.4,a=.025+rand()*.08;ctx.fillStyle=rand()>.5?("rgba(255,255,255,"+a+")"):("rgba(25,22,18,"+a+")");ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=renderer.capabilities.getMaxAnisotropy();return tex;
}
const surfaceMaterials=new Map();
function texturedMaterial(color,roughness=.88){const key=String(color);if(surfaceMaterials.has(key))return surfaceMaterials.get(key);const m=new THREE.MeshStandardMaterial({color:0xffffff,map:surfaceTexture(key),roughness,metalness:0});surfaceMaterials.set(key,m);return m;}
function makeActor(character,index){
 const look=character.appearance||{},root=new THREE.Group();
 const identity=(String(character.name||"toon")+" "+String(character.description||"")+" "+String(character.personality||"")).toLowerCase();
 const hash=[...identity].reduce((n,ch)=>(n*31+ch.charCodeAt(0))>>>0,7);
 const pick=(arr)=>arr[hash%arr.length];
 const skin=material(look.skinTone||pick(["#d9a17e","#e8b894","#b97855","#c98d6b","#f0c6a1"]));
 const shirt=material(look.outfitColor||character.color||pick(["#e7a34b","#3c9fc4","#a47bc4","#d96f68","#4c9b79"]));
 const pants=material(look.pantsColor||pick(["#34445f","#263d56","#3b344d","#314a3f"]));
 const hairMat=material(look.hairColor||pick(["#34251f","#211b1a","#513629","#2c2535","#70452f"]));
 const accent=material(look.accentColor||pick(["#f6d365","#f08b72","#77c9bc","#c4a2f5"]));
 const dark=material("#33252a"),eyeWhite=material("#fffaf4"),irisMat=material(look.eyeColor||pick(["#70452f","#426d78","#4b5940","#4c3a70"]));
 const hairStyle=String(look.hair||pick(["short swept","curly","wavy","long","spiky","bun"])).toLowerCase();
 const personality=String(character.personality||"friendly").toLowerCase();
 const silhouette=String(look.bodyType||character.bodyType||(/chubby|round|stocky|big build/.test(identity)?"round":/strong|athletic|hero|sporty/.test(identity)?"athletic":/tall|slim|thin/.test(identity)?"tall":pick(["round","slim","athletic","compact"]))).toLowerCase();
 const groupMesh=(geo,mat,parent= root)=>{const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 // Tailored body silhouette with layered clothing rather than a single capsule.
 const torso=groupMesh(new THREE.SphereGeometry(1,32,24),shirt);
 torso.scale.set(silhouette==="round"?.53:silhouette==="slim"?.38:.46,.62,.31);torso.position.set(0,1.12,0);
 const lowerHem=groupMesh(new THREE.CylinderGeometry(.39,.43,.13,32),shirt);lowerHem.position.set(0,.78,0);
 const neck=groupMesh(new THREE.CylinderGeometry(.105,.13,.19,20),skin);neck.position.y=1.53;
 const collar=groupMesh(new THREE.TorusGeometry(.145,.035,10,28),accent);collar.position.set(0,1.47,.015);collar.rotation.x=Math.PI/2;
 // Head and cheeks use a soft sculpted silhouette with a slightly tapered jaw.
 const headPivot=new THREE.Group();headPivot.position.y=1.94;root.add(headPivot);
 const headShape=String(look.headShape||"soft oval").toLowerCase();
 const head=groupMesh(new THREE.SphereGeometry(.51,64,48),skin,headPivot);
 const headWidth=headShape.includes("square")?1.06:headShape.includes("heart")?.96:silhouette==="round"?1.08:1;
 const headHeight=headShape.includes("round")?.94:silhouette==="tall"?1.06:1;
 head.scale.set(headWidth*1.04,headHeight*1.02,.91);
 const jaw=groupMesh(new THREE.SphereGeometry(.34,40,28),skin,headPivot);
 jaw.scale.set(headShape.includes("square")?1.05:headShape.includes("heart")?.84:.94,headShape.includes("round")?.76:.72,.86);
 jaw.position.set(0,-.19,.075);
 for(const x of [-1,1]){
  const ear=groupMesh(new THREE.SphereGeometry(.105,20,16),skin,headPivot);ear.scale.set(.68,1,.58);ear.position.set(x*.405,-.015,0);
  const inner=groupMesh(new THREE.SphereGeometry(.052,16,12),material("#b97870"),headPivot);inner.scale.set(.55,1,.35);inner.position.set(x*.432,-.01,.035);
  const cheek=groupMesh(new THREE.SphereGeometry(.105,20,16),material("#e99a8c"),headPivot);cheek.scale.set(1,.58,.22);cheek.position.set(x*.235,-.13,.315);
 }
 // Large layered eyes, pupils and catchlights give the face a feature-animation expression.
 const eyeScale=look.eyeShape==="round"?1.12:1;
 for(const x of [-.155,.155]){
  const socket=groupMesh(new THREE.SphereGeometry(.15,32,24),dark,headPivot);socket.scale.set(1.02,1.12,.36);socket.position.set(x,.075,.337);
  const white=groupMesh(new THREE.SphereGeometry(.132,36,28),eyeWhite,headPivot);white.scale.set(1,1.13*eyeScale,.52);white.position.set(x,.078,.36);
  const iris=groupMesh(new THREE.SphereGeometry(.078,32,24),irisMat,headPivot);iris.position.set(x+.008,.07,.412);
  const pupil=groupMesh(new THREE.SphereGeometry(.046,24,18),dark,headPivot);pupil.position.set(x+.009,.07,.445);
  const shine=groupMesh(new THREE.SphereGeometry(.018,12,10),eyeWhite,headPivot);shine.position.set(x-.012,.098,.469);
  const brow=groupMesh(new THREE.SphereGeometry(.105,20,12),hairMat,headPivot);brow.scale.set(1,.22,.18);brow.position.set(x,.225,.337);brow.rotation.z=x<0?.12:-.12;
 }
 const nose=groupMesh(new THREE.SphereGeometry(.085,28,20),skin,headPivot);nose.scale.set(.82,.72,.9);nose.position.set(0,-.045,.445);
 const muzzle=groupMesh(new THREE.SphereGeometry(.12,20,14),skin,headPivot);muzzle.scale.set(1,.55,.32);muzzle.position.set(0,-.19,.34);
 const mouth=groupMesh(new THREE.SphereGeometry(.073,20,12),material("#713f3c"),headPivot);mouth.scale.set(1,.24,.18);mouth.position.set(0,-.235,.416);
 const lowerLip=groupMesh(new THREE.SphereGeometry(.055,16,12),material("#c97870"),headPivot);lowerLip.scale.set(1,.28,.16);lowerLip.position.set(0,-.258,.423);
 // Distinct hairstyles built from a cap plus individually shaped locks/curls.
 if(!/bald|none/.test(hairStyle)){
  const cap=groupMesh(new THREE.SphereGeometry(.435,32,20,0,Math.PI*2,0,Math.PI*.58),hairMat,headPivot);cap.position.set(0,.115,-.025);
  if(/curl|afro|wavy/.test(hairStyle)){
   for(let n=0;n<17;n++){const a=n*2.399,r=.12+(n%4)*.052;const curl=groupMesh(new THREE.SphereGeometry(.105+(n%3)*.009,14,12),hairMat,headPivot);curl.position.set(Math.cos(a)*r,.27+((n*7)%4)*.018,Math.sin(a)*r-.015);}
  }else if(/long|bun|ponytail/.test(hairStyle)){
   for(const side of [-1,1]){const lock=groupMesh(new THREE.CapsuleGeometry(.105,.48,8,16),hairMat,headPivot);lock.position.set(side*.32,-.16,-.015);lock.rotation.z=side*-.08;}
   if(/bun|ponytail/.test(hairStyle)){const bun=groupMesh(new THREE.SphereGeometry(.17,20,16),hairMat,headPivot);bun.position.set(.02,.37,-.23);}
   for(let n=0;n<5;n++){const strand=groupMesh(new THREE.CapsuleGeometry(.018,.35,4,8),material("#594033"),headPivot);strand.position.set(-.32+n*.16,-.18,.055);}
  }else{
   for(let n=0;n<7;n++){const x=-.29+n*.095;const lock=groupMesh(new THREE.SphereGeometry(.105,16,12),hairMat,headPivot);lock.scale.set(1,.8,.8);lock.position.set(x,.29+Math.sin(n*1.4)*.045,.025);}
   if(/spiky/.test(hairStyle))for(let n=0;n<4;n++){const spike=groupMesh(new THREE.ConeGeometry(.075,.22,10),hairMat,headPivot);spike.position.set(-.22+n*.14,.39,.01);spike.rotation.z=(n-1.5)*-.18;}
  }
 }
 const beardStyle=String(look.beard||(/beard|bearded/.test(identity)?"short":"none")).toLowerCase();
 if(!/none|clean-shaven/.test(beardStyle)){
  const beard=groupMesh(new THREE.SphereGeometry(.29,32,24),hairMat,headPivot);beard.scale.set(1.02,.62,.62);beard.position.set(0,-.28,.245);
  const moustache=groupMesh(new THREE.SphereGeometry(.105,18,14),hairMat,headPivot);moustache.scale.set(1.7,.48,.48);moustache.position.set(0,-.155,.405);
 }
 // Costume layers, seams, buttons and sleeves.
 const outfitStyle=String(look.outfitStyle||"").toLowerCase();
 if(/robe|thobe|tunic|long shirt/.test(outfitStyle)){
  const robe=groupMesh(new THREE.CylinderGeometry(.34,.48,.98,32),shirt);robe.position.y=1.02;
  const placket=groupMesh(new THREE.BoxGeometry(.025,.62,.018),accent);placket.position.set(0,1.19,.323);
 }else{
  const jacket=groupMesh(new THREE.SphereGeometry(1,24,18),shirt);jacket.scale.set(.475,.38,.315);jacket.position.set(0,1.16,-.005);
  const stripe=groupMesh(new THREE.BoxGeometry(.025,.47,.018),accent);stripe.position.set(0,1.14,.306);
 }
 for(let n=0;n<3;n++){const button=groupMesh(new THREE.SphereGeometry(.022,10,8),accent);button.position.set(.055,1.32-n*.14,.319);}
 const arms=[],legs=[],hands=[],armSpread=silhouette==="round"?.51:silhouette==="slim"?.39:.45;
 for(const x of [-armSpread,armSpread]){
  const pivot=new THREE.Group();pivot.position.set(x,1.38,0);root.add(pivot);
  const sleeve=groupMesh(new THREE.CapsuleGeometry(.135,.3,8,16),shirt,pivot);sleeve.position.y=-.15;sleeve.rotation.z=x<0?-.12:.12;
  const cuff=groupMesh(new THREE.TorusGeometry(.083,.018,8,18),accent,pivot);cuff.position.set(0,-.32,.01);cuff.rotation.x=Math.PI/2;
  const forearm=groupMesh(new THREE.CapsuleGeometry(.083,.25,8,14),skin,pivot);forearm.position.set(0,-.39,.015);
  const hand=groupMesh(new THREE.SphereGeometry(.105,18,14),skin,pivot);hand.scale.set(.9,1,.72);hand.position.set(0,-.56,.035);hands.push(hand);
  for(let f=0;f<3;f++){const finger=groupMesh(new THREE.CapsuleGeometry(.022,.07,4,8),skin,pivot);finger.position.set((f-1)*.045,-.625,.07);finger.rotation.z=(f-1)*-.13;}
  arms.push(pivot);
 }
 for(const x of [-.18,.18]){
  const pivot=new THREE.Group();pivot.position.set(x,silhouette==="tall"?.88:.82,0);root.add(pivot);
  const leg=groupMesh(new THREE.CapsuleGeometry(.13,.48,8,14),pants,pivot);leg.position.y=-.29;
  const cuff=groupMesh(new THREE.TorusGeometry(.12,.018,8,20),accent,pivot);cuff.position.set(0,-.5,0);cuff.rotation.x=Math.PI/2;
  const shoe=groupMesh(new THREE.SphereGeometry(.16,20,14),material("#263044"),pivot);shoe.scale.set(1,.48,1.35);shoe.position.set(0,-.57,.09);
  const sole=groupMesh(new THREE.BoxGeometry(.27,.035,.35),material("#e8e3d8"),pivot);sole.position.set(0,-.635,.09);
  legs.push(pivot);
 }
 const accessory=String(look.accessory||"").toLowerCase();
 if(accessory.includes("glass")){
  const frame=material("#26364b");for(const x of [-.155,.155]){const rim=groupMesh(new THREE.TorusGeometry(.105,.014,8,24),frame,headPivot);rim.position.set(x,.075,.39);}
  const bridge=groupMesh(new THREE.BoxGeometry(.08,.018,.018),frame,headPivot);bridge.position.set(0,.075,.405);
 }else if(accessory.includes("scarf")){
  const scarf=groupMesh(new THREE.TorusGeometry(.22,.07,10,28),accent);scarf.position.set(0,1.48,.015);
 }else if(accessory.includes("backpack")||accessory.includes("bag")){
  const bag=groupMesh(new THREE.BoxGeometry(.42,.53,.22),material(look.accessoryColor||"#b85d43"));bag.position.set(0,1.12,-.3);
  for(const x of [-.17,.17]){const strap=groupMesh(new THREE.CapsuleGeometry(.025,.42,4,8),accent);strap.position.set(x,1.2,-.19);}
 }
 const headwear=String(look.headwear||"").toLowerCase();
 if(/turban|keffiyeh|headscarf|ghutra/.test(headwear)){
  const cloth=material(look.headwearColor||"#f3eee3");const wrap=groupMesh(new THREE.SphereGeometry(.46,32,22,0,Math.PI*2,0,Math.PI*.72),cloth,headPivot);wrap.position.set(0,.12,-.025);
  const band=groupMesh(new THREE.TorusGeometry(.46,.038,12,48),material(look.bandColor||"#29242a"),headPivot);band.position.set(0,.25,.015);
  const secondBand=groupMesh(new THREE.TorusGeometry(.46,.034,12,48),material(look.bandColor||"#29242a"),headPivot);secondBand.position.set(0,.33,.015);
  for(const side of [-1,1]){const drape=groupMesh(new THREE.CapsuleGeometry(.105,.42,8,14),cloth,headPivot);drape.position.set(side*.31,-.13,-.025);}
 }
 const food=new THREE.Group();
 const foodBase=new THREE.Mesh(new THREE.SphereGeometry(.105,18,14),material("#d79b4d"));foodBase.scale.set(1.15,.78,.9);food.add(foodBase);
 const foodTop=new THREE.Mesh(new THREE.SphereGeometry(.072,14,10),material("#7ca64f"));foodTop.position.set(0,.065,.015);foodTop.scale.set(.9,.35,.8);food.add(foodTop);
 food.position.set(0,-.68,.18);food.visible=false;arms[1].add(food);
 root.userData={arms,legs,hands,food,head:headPivot,mouth,phase:(hash%100)/100*6.28,name:character.name,role:character.role,personality,style:/brave|bold|confident/.test(personality)?"confident":/curious|clever|smart/.test(personality)?"curious":/funny|playful|energetic/.test(personality)?"expressive":/shy|quiet|gentle/.test(personality)?"shy":"friendly",action:"idle",start:new THREE.Vector3(),target:new THREE.Vector3(),actionAt:0};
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
 else if(/forest|jungle|camp|woods|waterfall|river|lake|garden/.test(p)){kind="forest";sky="#a4c99c";grass="#477d50";}
 else if(/company|office|job interview|interview|reception|corporate|workplace|meeting room/.test(p)){kind="office";sky="#dce5ed";wall="#d9e0e6";}
 else if(/apartment|bedroom|living room|kitchen|inside|interior|home|house/.test(p)){kind="home";sky="#dce6ed";wall="#f1dfc2";}
 else if(/street|city|rooftop|downtown|road/.test(p)){kind="town";sky="#a8c8ee";wall="#d8dce6";roof="#53627c";}
 else if(/castle|kingdom|princess|dragon/.test(p)){kind="castle";sky="#aebde5";wall="#d9d0c2";roof="#77718f";}
 else if(/restaurant|cafe|coffee|pizza|food|shop|market|store/.test(p)){kind="market";}
 else if(/house|home|family|living room|bedroom/.test(p)){kind="home";}
 scene.background=new THREE.Color(sky);scene.fog=new THREE.Fog(sky,18,48);floor.material.color.set(grass);
 const mat=c=>texturedMaterial(c,kind==="space"?.62:.88);
 const add=(geo,color,x,y,z,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(geo,mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;environmentGroup.add(m);return m;};
 // Dedicated indoor sets: keep apartments and company interiors separate from outdoor scenery.
 if(kind==="home"||kind==="office"){
  scene.background=new THREE.Color(kind==="office"?"#cbd8e4":"#d8dce3");
  scene.fog=new THREE.Fog(scene.background,30,70);
  floor.material.color.set(kind==="office"?"#777f89":"#9a7659");
  add(new THREE.BoxGeometry(18,.18,15),kind==="office"?"#777f89":"#9a7659",0,-.12,-1);
  add(new THREE.BoxGeometry(18,8,.22),kind==="office"?"#d7e0e7":"#f0dfc8",0,3.9,-7.1);
  add(new THREE.BoxGeometry(.22,8,15),kind==="office"?"#c5d1db":"#e7d4ba",-8.9,3.9,-.1);
  add(new THREE.BoxGeometry(.22,8,15),kind==="office"?"#c5d1db":"#e7d4ba",8.9,3.9,-.1);
  add(new THREE.BoxGeometry(18,.22,15),kind==="office"?"#d5dce3":"#eadbc5",0,7.95,-.1);
  add(new THREE.BoxGeometry(18,.22,.22),kind==="office"?"#aab7c3":"#b99877",0,.08,-6.92);
  add(new THREE.BoxGeometry(4.2,2.65,.12),"#5b7182",-5.25,4.25,-6.94);
  add(new THREE.BoxGeometry(3.92,2.38,.05),kind==="office"?"#9fc8df":"#91c5df",-5.25,4.25,-6.84);
  add(new THREE.BoxGeometry(.09,2.5,.1),"#f2eee6",-5.25,4.25,-6.75);
  add(new THREE.BoxGeometry(4.05,.09,.1),"#f2eee6",-5.25,4.25,-6.75);
  add(new THREE.BoxGeometry(1.35,2.8,.16),kind==="office"?"#526b80":"#805a42",7.55,1.42,-6.88);
  add(new THREE.BoxGeometry(.08,.08,.12),"#d8bd79",7.05,1.45,-6.76);
  if(/chair|sit|seat|interview|meeting|desk/.test(p)||kind==="office"){
  // Reusable physical chairs with visible seats, backs and four legs, aligned to actor staging lanes.
  for(const x of [-3.16,-1.58,0,1.58,3.16]){
   add(new THREE.BoxGeometry(.92,.13,.88),"#805b43",x,.79,-.34);
   add(new THREE.BoxGeometry(.88,1.02,.13),"#526b80",x,1.28,-.73);
   for(const dx of [-.34,.34])for(const dz of [-.3,.3])add(new THREE.BoxGeometry(.075,.78,.075),"#454c53",x+dx,.39,-.34+dz);
  }
 }
 if(kind==="office"){
   // Modern company reception, workstations, glass partitions and meeting-room details.
   add(new THREE.BoxGeometry(5.1,1.15,1.2),"#566d80",0,.68,-3.65);
   add(new THREE.BoxGeometry(5.25,.16,1.3),"#d7e0e7",0,1.3,-3.65);
   add(new THREE.BoxGeometry(3.2,.72,.08),"#f5f7f8",0,4.9,-6.94);
   add(new THREE.BoxGeometry(2.85,.12,.1),"#4b718c",0,4.62,-6.82);
   for(const x of [-5.9,5.9]){add(new THREE.BoxGeometry(2.4,2.6,.12),"#8fb5c9",x,2.8,-4.9);add(new THREE.BoxGeometry(.09,2.75,.15),"#e5edf1",x,2.8,-4.78);}
   for(const x of [-3.4,3.4]){
    add(new THREE.BoxGeometry(2.3,.16,1.1),"#9a7659",x,1.55,-.6);
    add(new THREE.BoxGeometry(2.15,.72,.1),"#526b80",x,1.15,-.1);
    add(new THREE.BoxGeometry(.78,.06,.52),"#303a45",x,1.7,-.55);
    add(new THREE.BoxGeometry(.12,.7,.12),"#454e57",x,1.05,.05);
   }
   add(new THREE.BoxGeometry(1.2,.08,.75),"#343d47",-.9,1.85,-3.3);
   add(new THREE.BoxGeometry(.08,.72,.08),"#a7b2ba",-.9,1.45,-3.3);
   // Complete workstations with monitors, keyboards, desk lamps and task chairs.
   for(const x of [-3.4,3.4]){
    add(new THREE.BoxGeometry(.78,.52,.08),"#202a35",x,2.02,-.88);
    add(new THREE.BoxGeometry(.68,.39,.025),"#79b4d0",x,2.03,-.82);
    add(new THREE.BoxGeometry(.62,.045,.28),"#d7dce0",x,1.66,-.28);
    add(new THREE.CylinderGeometry(.055,.055,.48,12),"#555e68",x,1.25,-.6);
    add(new THREE.BoxGeometry(.62,.12,.62),"#364655",x,1.03,-.22);
   }
   if(/meeting|conference/.test(p)){
    add(new THREE.BoxGeometry(5.2,.18,2.1),"#8c674d",0,1.12,-2.4);
    for(const x of [-2.1,-.7,.7,2.1])for(const z of [-3.45,-1.35]){
     add(new THREE.BoxGeometry(.78,.12,.72),"#40566b",x,.78,z);
     add(new THREE.BoxGeometry(.72,.85,.12),"#526b80",x,1.18,z-.28);
    }
   }
   if(/food|eat|dining|meal|breakfast|lunch|dinner/.test(p)){
    add(new THREE.BoxGeometry(3.6,.16,1.8),"#8a674f",0,1.05,-2.35);
    for(const x of [-1.25,1.25])for(const z of [-2.95,-1.75])add(new THREE.BoxGeometry(.1,.85,.1),"#4e5964",x,.52,z);
    for(const x of [-1,0,1])add(new THREE.CylinderGeometry(.28,.28,.035,20),"#f3eee4",x,1.16,-2.35);
    add(new THREE.CylinderGeometry(.12,.12,.3,16),"#e8edf0",1.15,1.32,-1.95);
   }
  }else{
   // Apartment bedroom with a real bed, wardrobe, bedside lamp, rug and sofa.
   add(new THREE.BoxGeometry(3.8,.42,2.7),"#805a42",-2.5,.65,-2.7);
   add(new THREE.BoxGeometry(3.65,.28,2.5),"#f2eee6",-2.5,.98,-2.7);
   add(new THREE.BoxGeometry(1.15,.2,.78),"#d9e3e8",-3.35,1.2,-3.25);
   add(new THREE.BoxGeometry(1.15,.2,.78),"#d9e3e8",-1.65,1.2,-3.25);
   add(new THREE.BoxGeometry(3.75,.14,1.0),"#6f8da5",-2.5,1.18,-1.95);
   add(new THREE.BoxGeometry(1.25,3.3,1.25),"#8a6046",5.4,1.7,-4.9);
   add(new THREE.BoxGeometry(1.12,3.05,.08),"#c89d76",5.4,1.7,-4.2);
   add(new THREE.BoxGeometry(1.2,.12,.9),"#805a42",2.6,.72,-2.7);
   add(new THREE.CylinderGeometry(.055,.08,1.15,12),"#80684f",2.6,1.32,-2.7);
   add(new THREE.SphereGeometry(.22,16,12),"#ffe6a8",2.6,1.98,-2.7);
   add(new THREE.BoxGeometry(3.2,.08,2.3),"#b87962",2.0,.08,1.8);
   add(new THREE.BoxGeometry(2.6,.65,1.0),"#b87962",3.8,.55,.4);
   add(new THREE.BoxGeometry(2.5,.16,1.0),"#e6c6a9",3.8,.96,.4);
   for(const x of [-6.8,6.8]){add(new THREE.BoxGeometry(.12,2.8,.12),"#8b684d",x,1.4,-6.8);}
  }
  return;
 }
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
 // Cinematic depth layers, soft clouds and detailed set dressing.
 if(kind!=="space"){
  for(let i=0;i<7;i++){
   const hx=-13+i*4.3;
   add(new THREE.SphereGeometry(2.8,18,12),kind==="forest"?"#789b79":"#8da9a2",hx,-.3,-17,1.8,.72,1);
  }
  for(let i=0;i<5;i++){
   const cx=-10+i*5.2,cy=5.8+(i%2)*1.1,cz=-18-(i%3);
   const cloud=add(new THREE.SphereGeometry(.72,16,12),"#f7fbff",cx,cy,cz,1.6,.52,.72);
   add(new THREE.SphereGeometry(.56,16,12),"#ffffff",cx-.65,cy-.08,cz,1.1,.55,.8);
   add(new THREE.SphereGeometry(.55,16,12),"#eef5ff",cx+.62,cy-.1,cz,1.12,.5,.8);
  }
 }
 if(kind==="town"||kind==="market"||kind==="school"||kind==="home"){
  // Windows, frames, doors and balconies make the buildings read as real cartoon homes.
  for(let b=0;b<5;b++){
   const bx=-9+b*4.5,h=2.3+(b%3)*.65;
   for(const wx of [-.82,.82]){
    add(new THREE.BoxGeometry(.62,.7,.09),"#f7e7bd",bx+wx,1.25,-7.69);
    add(new THREE.BoxGeometry(.045,.72,.11),"#765b4b",bx+wx,1.25,-7.62);
    add(new THREE.BoxGeometry(.66,.045,.11),"#765b4b",bx+wx,1.25,-7.62);
   }
   add(new THREE.BoxGeometry(.72,1.15,.12),"#76513b",bx,h*.38,-7.65);
   add(new THREE.BoxGeometry(.82,.12,.18),"#d7b88d",bx,h*.38+.6,-7.58);
   // Roof trim, chimney, flower-box and a tiny balcony rail on alternating homes.
   add(new THREE.BoxGeometry(3.42,.12,.62),"#f4e8d1",bx,h+.06,-7.72);
   if(b%2===0){
    add(new THREE.BoxGeometry(.42,.85,.42),"#a86f55",bx+1.05,h+.55,-8.02);
    add(new THREE.BoxGeometry(1.12,.12,.42),"#805b46",bx,h*.56,-7.46);
    for(const rx of [-.48,-.16,.16,.48])add(new THREE.CylinderGeometry(.025,.025,.28,8),"#d8c7aa",bx+rx,h*.56+.16,-7.45);
   }else{
    add(new THREE.BoxGeometry(.72,.16,.22),"#a46e4c",bx,h*.38-.45,-7.48);
    for(const fx of [-.2,0,.2])add(new THREE.SphereGeometry(.09,10,8),["#e67e8a","#f1c65b","#8dbf77"][Math.round((fx+.2)*5)%3],bx+fx,h*.38-.29,-7.47);
   }
  }
  // Street furniture and layered road details make the foreground feel inhabited.
  for(const lx of [-8.5,8.5]){
   add(new THREE.CylinderGeometry(.055,.07,2.6,10),"#4b5360",lx,1.3,.9);
   add(new THREE.BoxGeometry(.42,.12,.3),"#384456",lx,2.58,.9);
   add(new THREE.SphereGeometry(.19,16,12),"#ffe6a6",lx,2.45,.9);
  }
  add(new THREE.BoxGeometry(1.5,.12,.42),"#805b46",-4,.58,1.15);
  for(const bx of [-4.65,-3.35])add(new THREE.BoxGeometry(.12,.55,.12),"#76513b",bx,.32,1.15);
  // A curving village lane and garden beds in front of the houses.
  add(new THREE.BoxGeometry(23,.035,2.6),kind==="school"?"#aab3b5":"#c2b7a2",0,.015,1.8);
  add(new THREE.BoxGeometry(23,.045,.22),"#e8dfcc",0,.04,.48);
  for(let i=0;i<12;i++){
   const px=-10+i*1.8;
   add(new THREE.SphereGeometry(.22,12,10),["#e8a0a0","#f0d27c","#c5a3e8"][i%3],px,.42,.15,.9,.75,.9);
   add(new THREE.CylinderGeometry(.035,.05,.38,8),"#4f8753",px,.2,.15);
  }
 }
 if(kind==="forest"||kind==="beach"){
  for(let i=0;i<18;i++){
   const px=-11+(i*13%22),pz=-2-(i%5)*2.1;
   if(kind==="forest"){
    add(new THREE.CylinderGeometry(.07,.12,.8,8),"#765038",px,.4,pz);
    add(new THREE.SphereGeometry(.34,12,10),"#a5c96d",px,.92,pz,1.3,.75,1.1);
   }else{
    add(new THREE.SphereGeometry(.13,10,8),"#fff4d5",px,.12,pz,1.8,.25,1);
   }
  }
 }
 // Location-specific hero scenery: distinct waterfall, forest, beach, home and school sets.
 if(/waterfall|river|lake|mountain|jungle|forest/.test(p)){
  for(const x of [-10,-6,6,10]){const peak=add(new THREE.ConeGeometry(3.4,5.5,5),x<0?"#688a78":"#789b82",x,3.1,-19);peak.rotation.z=(x%2)*.025;}
  if(/waterfall/.test(p)){
   add(new THREE.BoxGeometry(5.4,5.2,.9),"#777f70",0,2.5,-9);
   for(const x of [-2.35,2.35])add(new THREE.SphereGeometry(.85,16,12),"#6e846d",x,4.6,-8.8,1.4,.8,1);
   const fall=add(new THREE.PlaneGeometry(2.25,4.3),"#68c9e8",0,2.15,-8.35);
   fall.material=new THREE.MeshPhysicalMaterial({color:"#75d9f4",transparent:true,opacity:.82,roughness:.16,metalness:.08,side:THREE.DoubleSide});
   add(new THREE.CylinderGeometry(1.35,1.8,.12,32),"#55b9d7",0,.08,-6.8);
   for(let i=0;i<9;i++)add(new THREE.SphereGeometry(.28,12,10),"#d4f5ff",-1.25+i*.31,.18,-6.55,1.3,.55,1);
   for(const x of [-3.4,3.3])add(new THREE.DodecahedronGeometry(1.1,0),"#777b70",x,.45,-7.1,1.2,.8,1);
  }else{
   const water=add(new THREE.PlaneGeometry(18,5),"#4fa9c7",0,.08,-5);water.rotation.x=-Math.PI/2;
   for(let i=0;i<18;i++)add(new THREE.SphereGeometry(.045,8,8),"#d8f5ff",-8+(i*17%16),.14,-7+(i%4)*.65,2.4,.35,1);
  }
 }
 if(kind==="beach"){
  const sea=add(new THREE.PlaneGeometry(34,12),"#3eafd0",0,.015,-12);sea.rotation.x=-Math.PI/2;
  for(let i=0;i<12;i++)add(new THREE.BoxGeometry(2.2,.025,.07),"#e9fbff",-10+i*1.8,.045,-6.8+(i%3)*.55);
  add(new THREE.CylinderGeometry(.1,.16,2.5,12),"#8b603c",6,1.25,-4);
  add(new THREE.SphereGeometry(1.35,20,16),"#39a96b",6,2.45,-4,1.25,.85,1);
 }
 if(kind==="home"){
  add(new THREE.BoxGeometry(18,8,.25),"#eadcc7",0,3.8,-5.5);
  add(new THREE.BoxGeometry(18,.18,12),"#b58d68",0,.02,-2);
  for(let x=-7;x<=7;x+=2){add(new THREE.BoxGeometry(1.85,.035,11),"#d5b99a",x,.12,-2);add(new THREE.BoxGeometry(.035,.02,11),"#8e725e",x,.14,-2);}
  add(new THREE.BoxGeometry(2.6,2.1,.12),"#8bc4df",-5,3.3,-5.28);
  add(new THREE.BoxGeometry(.12,2.2,.16),"#f6ead6",-5,3.3,-5.18);
  add(new THREE.BoxGeometry(2.8,.12,.18),"#f6ead6",-5,3.3,-5.18);
  add(new THREE.BoxGeometry(1.8,1.15,.5),"#c77956",4,.62,-2.6);
  add(new THREE.BoxGeometry(1.9,.16,.62),"#e2a27c",4,1.22,-2.6);
 }
 // Dining furniture and tableware appear whenever a home scene includes a meal.
 if(kind==="home"&&/food|eat|dining|meal|breakfast|lunch|dinner|kitchen/.test(p)){
  add(new THREE.BoxGeometry(3.5,.16,2.0),"#8a5b3d",0,1.05,-1.15);
  for(const x of [-1.35,1.35])for(const z of [-1.8,-.5])add(new THREE.BoxGeometry(.12,.9,.12),"#62432f",x,.52,z);
  for(const x of [-1.2,0,1.2]){
   add(new THREE.CylinderGeometry(.32,.32,.035,24),"#f3eee4",x,1.16,-1.15);
   add(new THREE.CylinderGeometry(.12,.12,.08,20),"#c66d48",x,1.22,-1.15);
  }
  add(new THREE.CylinderGeometry(.13,.13,.32,18),"#e7ecee",1.0,1.34,-.75);
  add(new THREE.CylinderGeometry(.15,.15,.035,18),"#d9e3e8",1.0,1.51,-.75);
  add(new THREE.BoxGeometry(.32,.04,.22),"#d9e3e8",-1.0,1.2,-.75);
 }
 if(kind==="market"&&/food|eat|dining|meal|restaurant|cafe|breakfast|lunch|dinner/.test(p)){
  add(new THREE.BoxGeometry(3.0,.14,1.5),"#8b6044",0,.95,-1.7);
  for(const x of [-1.1,1.1])for(const z of [-2.15,-1.25])add(new THREE.BoxGeometry(.1,.78,.1),"#57463a",x,.42,z);
  for(const x of [-.85,.0,.85])add(new THREE.CylinderGeometry(.27,.27,.035,20),"#f4eee4",x,1.04,-1.7);
  add(new THREE.CylinderGeometry(.12,.12,.28,16),"#e5ecef",1.15,1.2,-1.3);
 }
 if(kind==="school"){
  add(new THREE.BoxGeometry(3.8,1.1,.15),"#f8f0dc",0,3.8,-7.6);
  add(new THREE.BoxGeometry(3.5,.62,.12),"#4f7eaa",0,3.8,-7.48);
  add(new THREE.BoxGeometry(.08,.75,.1),"#f3e8ce",-1.1,3.8,-7.36);
  add(new THREE.BoxGeometry(.08,.75,.1),"#f3e8ce",1.1,3.8,-7.36);
 }
 if(kind==="town"||kind==="market"){
  for(let i=0;i<6;i++){
   add(new THREE.BoxGeometry(1.05,.12,.72),i%2?"#e66c5d":"#f1c66b",-8+i*3.2,2.05,-6.9);
   for(let j=0;j<3;j++)add(new THREE.BoxGeometry(.34,.035,.76),j%2?"#fff0d6":"#d95e56",-8.35+i*3.2+j*.34,2.13,-6.9);
  }
 }
 for(const x of [-8,8]){add(new THREE.CylinderGeometry(.045,.06,2.4,10),"#3a4658",x,1.2,-1);add(new THREE.SphereGeometry(.16,12,10),"#ffe5a2",x,2.45,-1);}
 if(kind!=="space"&&kind!=="beach"&&kind!=="forest"){for(const x of [-7,7]){add(new THREE.CylinderGeometry(.12,.16,1.1,10),"#765038",x,.55,-3);add(new THREE.SphereGeometry(.85,18,14),"#4e9959",x,1.65,-3);}}
 // Detailed environment pass: architectural depth, believable street surfaces and natural set dressing.
 if(["town","market","school","home"].includes(kind)){
  // Asphalt road with lane paint, curb stones and individual pavement slabs.
  add(new THREE.BoxGeometry(34,.075,5.2),"#555b60",0,-.035,4.8);
  add(new THREE.BoxGeometry(34,.16,.42),"#b9b4a8",0,.02,2.05);
  add(new THREE.BoxGeometry(34,.16,.42),"#b9b4a8",0,.02,7.48);
  for(let i=0;i<18;i++){
   const x=-16+i*1.9;
   add(new THREE.BoxGeometry(1.05,.018,.12),"#e8dfc6",x,.012,4.8);
   add(new THREE.BoxGeometry(1.65,.025,.42),"#d0c9bb",x,.11,1.82);
   add(new THREE.BoxGeometry(1.65,.025,.42),"#d0c9bb",x,.11,7.72);
  }
  // Layered facade trim, recessed windows, glass highlights and rooftop details.
  for(let i=0;i<5;i++){
   const x=-9+i*4.5,h=2.3+(i%3)*.65;
   add(new THREE.BoxGeometry(3.38,.16,.66),"#eee3d1",x,h+.13,-7.72);
   add(new THREE.BoxGeometry(3.42,.09,.66),"#8b7562",x,.12,-7.72);
   for(const wx of [-.82,.82]){
    add(new THREE.BoxGeometry(.72,.82,.12),"#4d6574",x+wx,1.28,-7.57);
    add(new THREE.BoxGeometry(.57,.67,.035),"#91c8dc",x+wx,1.3,-7.48);
    add(new THREE.BoxGeometry(.055,.82,.15),"#e8d8c1",x+wx-.37,1.28,-7.48);
    add(new THREE.BoxGeometry(.055,.82,.15),"#e8d8c1",x+wx+.37,1.28,-7.48);
    add(new THREE.BoxGeometry(.78,.07,.2),"#d8c6ad",x+wx, .86,-7.43);
    add(new THREE.BoxGeometry(.035,.7,.04),"#f5eee1",x+wx,1.28,-7.43);
   }
   // Rooftop parapet and a small water tank / vent make silhouettes less toy-like.
   add(new THREE.BoxGeometry(3.3,.18,.55),"#d8d0c4",x,h+.3,-8);
   if(i%2===0){
    add(new THREE.CylinderGeometry(.28,.28,.48,16),"#8a969a",x+.95,h+.62,-8.1);
    add(new THREE.CylinderGeometry(.3,.3,.07,16),"#c4c9c7",x+.95,h+.88,-8.1);
   }else{
    add(new THREE.BoxGeometry(.55,.35,.42),"#aeb7b6",x-.95,h+.5,-8.05);
    add(new THREE.BoxGeometry(.62,.08,.48),"#68767c",x-.95,h+.7,-8.05);
   }
  }
  // Shopfront awnings and signboards with layered trim.
  for(let i=0;i<4;i++){
   const x=-7.2+i*4.8;
   add(new THREE.BoxGeometry(2.35,.16,.82),i%2?"#b84e42":"#d49b45",x,2.1,-2.55);
   for(let k=0;k<7;k++)add(new THREE.BoxGeometry(.32,.18,.86),k%2?"#f2dfc0":"#b84e42",x-1.02+k*.34,1.96,-2.55);
   add(new THREE.BoxGeometry(1.55,.55,.14),"#f3e7d2",x,2.92,-2.68);
   add(new THREE.BoxGeometry(1.37,.36,.05),"#536b70",x,2.92,-2.58);
   add(new THREE.BoxGeometry(.08,.68,.1),"#725947",x-.82,2.53,-2.6);
   add(new THREE.BoxGeometry(.08,.68,.1),"#725947",x+.82,2.53,-2.6);
  }
  // Planters, shrubs and varied tree crowns add foreground/background depth.
  for(let i=0;i<10;i++){
   const x=-10+i*2.2,z=i%2?-.2:8.2;
   add(new THREE.BoxGeometry(.72,.34,.62),"#9b8065",x,.22,z);
   for(let j=0;j<3;j++)add(new THREE.SphereGeometry(.25,12,10),["#54865a","#6b9b5f","#3f754c"][j],x-.2+j*.2,.55,z,.9,1.1,.9);
  }
  for(const x of [-11,11]){
   add(new THREE.CylinderGeometry(.16,.23,2.8,12),"#70513a",x,1.4,-1.8);
   for(const [dx,dy,dz,scale] of [[0,3.1,0,1.05],[-.55,2.85,.12,.72],[.58,2.9,-.08,.78],[0,3.65,-.12,.72]]){
    add(new THREE.IcosahedronGeometry(.78,2),"#4d8953",x+dx,dy,-1.8+dz,scale,scale*.9,scale);
   }
  }
 }
 if(kind==="forest"){
  // Dense layered woodland: bark trunks, branching limbs, clustered foliage, stones and ground cover.
  for(let i=0;i<24;i++){
   const x=-13+(i*17%26),z=-3-(i%7)*2.25,scale=.75+(i%4)*.16;
   add(new THREE.CylinderGeometry(.12*scale,.2*scale,2.1*scale,12),"#68452f",x,1.05*scale,z);
   for(const side of [-1,1]){
    const branch=add(new THREE.CylinderGeometry(.045,.075,.95*scale,8),"#765038",x+side*.28,1.8*scale,z);
    branch.rotation.z=side*.62;
   }
   for(let j=0;j<7;j++){
    const angle=j*Math.PI*2/7,rad=.42+(j%2)*.13;
    add(new THREE.IcosahedronGeometry(.68,2),["#397b49","#4b9050","#5b9a55","#347346"][j%4],x+Math.cos(angle)*rad,2.45*scale+(j%3)*.18,z+Math.sin(angle)*rad,.85*scale,1.02*scale,.88*scale);
   }
   for(let j=0;j<3;j++)add(new THREE.DodecahedronGeometry(.22,0),"#8b8979",x-.35+j*.34,.18,z+.25,1.3,.65,1);
  }
  // Fern-like plants and patches of grass close to the camera.
  for(let i=0;i<38;i++){
   const x=-13+(i*19%26),z=.2+(i%6)*.42;
   for(let j=0;j<3;j++){
    const leaf=add(new THREE.ConeGeometry(.09,.52,6),j%2?"#4f914e":"#6eaa58",x+(j-1)*.13,.27,z);
    leaf.rotation.z=(j-1)*.42;
   }
  }
 }
 if(kind==="beach"){
  // A layered shoreline with wet sand, foam bands and scattered smooth stones.
  add(new THREE.BoxGeometry(34,.025,1.1),"#d5c18f",0,.025,-5.5);
  for(let i=0;i<9;i++){
   const z=-7.2-i*.62;
   const wave=add(new THREE.BoxGeometry(30,.025,.055),"#d8f5f5",0,.045,z);
   wave.rotation.y=(i%2?-.025:.025);
  }
  for(let i=0;i<22;i++){
   const x=-12+(i*11%24),z=-2-(i%5)*.7;
   add(new THREE.DodecahedronGeometry(.13,1),i%2?"#a99c85":"#d0c2a6",x,.12,z,1.6,.55,1);
  }
 }
 if(kind==="home"||kind==="school"){
  // Interior furnishing: skirting, wall frames, lamps, desks and grounded furniture.
  add(new THREE.BoxGeometry(18,.16,.22),"#a77c59",0,.18,-5.28);
  for(const x of [-6,0,6]){
   add(new THREE.BoxGeometry(1.8,1.25,.08),"#8b6248",x,3.7,-5.28);
   add(new THREE.BoxGeometry(1.58,1.04,.035),"#9fc7d2",x,3.7,-5.22);
  }
  for(const x of [-6.5,6.5]){
   add(new THREE.CylinderGeometry(.045,.06,2.1,10),"#5b5149",x,1.05,-1.2);
   add(new THREE.CylinderGeometry(.32,.28,.08,16),"#d8b77f",x,2.15,-1.2);
   add(new THREE.SphereGeometry(.22,14,10),"#f7d99a",x,2.34,-1.2);
  }
 }

}
function arrangeActors(){
 actors.forEach((actor,i)=>{const spacing=Math.min(1.45,8/Math.max(actors.length-1,1));actor.position.x=(i-(actors.length-1)/2)*spacing;});
 camera.position.z=Math.max(8,Math.min(23,8+actors.length*.35));camera.lookAt(0,1,0);
}

const gltfLoader=new GLTFLoader();
function animationForClip(clips,action){
 const patterns={idle:/idle|stand|breath/i,walk:/walk/i,run:/run|jog|sprint/i,jump:/jump|leap/i,fall:/fall|trip/i,wave:/wave|greet/i,dance:/dance/i,talk:/talk|gesture|explain/i,cheer:/cheer|celebrat/i,nod:/nod|yes/i,react:/surprise|react|hit/i};
 const re=patterns[action]||patterns.idle;
 return clips.find(c=>re.test(c.name))||clips.find(c=>/idle|stand/i.test(c.name))||clips[0]||null;
}
function playImportedAnimation(actor,action){
 const p=actor.userData;if(!p?.imported||!p.mixer)return;
 const clip=animationForClip(p.clips,action);if(!clip)return;
 const next=p.mixer.clipAction(clip);if(p.currentAction!==next){next.reset().fadeIn(.18);p.currentAction?.fadeOut(.18);p.currentAction=next;}
 next.setLoop(THREE.LoopRepeat,Infinity);next.play();
}
async function replaceWithImportedModel(character,index,placeholder){
 if(!character.modelUrl)return;
 try{
  const gltf=await gltfLoader.loadAsync(character.modelUrl);
  if(actors[index]!==placeholder)return;
  const model=gltf.scene;
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>{if(m.map)m.map.colorSpace=THREE.SRGBColorSpace;m.roughness=Math.max(.42,m.roughness??.7);});}}});
  const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  const height=Math.max(size.y,.01),scale=2.85/height;
  model.scale.setScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
  const root=new THREE.Group();root.add(model);root.position.copy(placeholder.position);
  const clips=Array.isArray(gltf.animations)?gltf.animations:[];
  const mixer=new THREE.AnimationMixer(model);
  root.userData={imported:true,mixer,clips,currentAction:null,name:character.name,role:character.role,action:"idle",actionAt:clock.getElapsedTime(),start:new THREE.Vector3(),target:new THREE.Vector3(),phase:index*.7,style:"imported"};
  group.remove(placeholder);group.add(root);actors[index]=root;
  playImportedAnimation(root,"idle");arrangeActors();
  $("planstatus").textContent=character.name+" loaded as a rigged 3D character · "+clips.length+" animation clips found.";
 }catch(error){
  console.error("Could not load character model",error);
  $("planstatus").textContent="Could not load "+character.name+" .glb model: "+error.message+". Use a rigged GLB with embedded textures.";
 }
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
 group.traverse(o=>{if(o.isMesh){o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}});group.clear();actors=cast.map((character,i)=>{const actor=makeActor(character,i);group.add(actor);if(character.modelUrl)replaceWithImportedModel(character,i,actor);return actor});arrangeActors();
}
function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe(stage);resize();
let directorOn=false,directorStartedAt=0,lastBeat=-1;
// Export state must exist before loop() starts and reads recordingExport.
let activeRecorder=null,recordedChunks=[],recordingExport=false,exportObjectUrl=null;
function loop(){
 requestAnimationFrame(loop);const t=clock.getElapsedTime();const delta=Math.min(.05,Math.max(0,t-(loop.lastTime??t)));loop.lastTime=t;
 updateEffects(t);
 if(playing)directorUpdate(t);if(recordingExport&&!directorOn&&activeRecorder?.state==="recording")finishExport();
 if(playing)actors.forEach((actor,i)=>{
  const p=actor.userData,phase=t*(p.style==="confident"?6.2:p.style==="curious"?7.8:p.style==="expressive"?8.4:5.6)+p.phase;
  if(p.imported){
   p.mixer.update(delta);
   if(["walk","approach","run","jump","fall"].includes(p.action)){
    const duration=p.action==="run"?2.1:p.action==="jump"?1.15:p.action==="fall"?1.5:3.2;
    const progress=Math.min(1,(t-p.actionAt)/duration);
    actor.position.lerpVectors(p.start,p.target,progress);
    if(p.action==="jump")actor.position.y=Math.sin(progress*Math.PI)*.85;
    actor.rotation.y=Math.atan2(p.target.x-p.start.x,p.target.z-p.start.z);
    if(progress>=1){p.action="idle";playImportedAnimation(actor,"idle");}
   }
   return;
  }
  if(p.action==="eat"){
   // Continuous hand-to-mouth eating cycle with visible food and chewing motion.
   actor.position.y=0;actor.rotation.z=0;
   const cycle=((t-p.actionAt)%2.35)/2.35;
   const lift=Math.max(0,Math.sin(cycle*Math.PI*2));
   p.food.visible=true;
   p.arms[1].rotation.z=-2.05-lift*.18;
   p.arms[1].rotation.x=-.28-lift*.18;
   p.arms[0].rotation.z=.22;
   p.head.rotation.x=cycle>.28&&cycle<.72?Math.sin(t*12)*.035:.015;
   p.mouth.scale.y=.24+(cycle>.2&&cycle<.7?.08:.015);
   p.head.rotation.y=Math.sin(t*2.2+p.phase)*.025;
   p.legs.forEach(l=>l.rotation.x=0);
  }else if(p.action==="sit"){
   p.food.visible=false;
   // Seated pose: keep the character planted at chair height and bend both legs forward.
   actor.position.y=0;
   actor.rotation.z=0;
   p.legs[0].rotation.x=-1.18;
   p.legs[1].rotation.x=-1.18;
   p.arms[0].rotation.x=-.08;
   p.arms[1].rotation.x=-.08;
   p.arms[0].rotation.z=.08;
   p.arms[1].rotation.z=-.08;
  }else if(p.action==="walk"||p.action==="approach"||p.action==="run"||p.action==="jump"||p.action==="splash"||p.action==="fall"){
   const duration=p.action==="run"?1.3:p.action==="jump"?1.1:p.action==="fall"?1.6:2.6,progress=Math.min(1,(t-p.actionAt)/duration);
   actor.position.lerpVectors(p.start,p.target,progress);if(p.action==="jump")actor.position.y=Math.sin(progress*Math.PI)*1.25;if(p.action==="fall")actor.rotation.z=Math.sin(progress*Math.PI)*.65;
   actor.rotation.y=Math.atan2(p.target.x-p.start.x,p.target.z-p.start.z);
   if(progress>=1)p.action="idle";
   p.legs[0].rotation.x=Math.sin(phase)*.72*(progress<1?1:0);
   p.legs[1].rotation.x=-Math.sin(phase)*.72*(progress<1?1:0);
   p.arms[0].rotation.x=-Math.sin(phase)*.4;p.arms[1].rotation.x=Math.sin(phase)*.4;
  }else{
   p.food.visible=false;p.mouth.scale.y=.24;
   actor.position.y=Math.abs(Math.sin(t*2.2+p.phase))*.025;
   p.legs.forEach(l=>l.rotation.x*=.78);
   p.arms.forEach((a,j)=>{a.rotation.x*=.8;a.rotation.z*=.8});
  }
  if(p.action==="dance"){p.arms[0].rotation.z=1.25+Math.sin(t*9)*.35;p.arms[1].rotation.z=-1.25-Math.sin(t*9)*.35;actor.rotation.y=Math.sin(t*5)*.2}
  if(p.action==="splash"){p.arms[0].rotation.z=.9+Math.sin(t*12)*.35;p.arms[1].rotation.z=-.9-Math.sin(t*12)*.35;actor.position.y=Math.abs(Math.sin(t*9))*.16}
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

$("importCharacter")?.addEventListener("change",event=>{
 const files=[...(event.target.files||[])];event.target.value="";
 files.forEach(file=>{
  if(!/\.glb$/i.test(file.name)){ $("planstatus").textContent="Please import a .glb file with its model, textures and rig embedded.";return; }
  if(file.size>35*1024*1024){$("planstatus").textContent="That model is over 35 MB. Please use a smaller optimised GLB for this computer.";return;}
  const name=(file.name.replace(/\.glb$/i,"").replace(/[_-]+/g," ").trim()||"Imported character").slice(0,32);
  const modelUrl=URL.createObjectURL(file);objectUrls.push(modelUrl);
  cast.push({name,role:"Imported 3D character",description:"User supplied rigged GLB model",color:"#8b79ff",modelUrl,modelFileName:file.name});
  renderCast();$("planstatus").textContent="Importing "+name+"… Checking its skeleton and animation clips.";
 });
});

function spawnEffect(type,origin){
 const colors={"water-splash":0x78d9ff,dust:0xc8a47b,confetti:0xffc857,sparkles:0xfff2a6,leaves:0x65ad68,bubbles:0x8de6ff};
 const count=type==="water-splash"?34:24,positions=new Float32Array(count*3),velocities=[];
 for(let i=0;i<count;i++){
  positions[i*3]=origin.x;positions[i*3+1]=origin.y+.8;positions[i*3+2]=origin.z;
  const a=(i/count)*Math.PI*2,speed=.7+((i*17)%9)/10;
  velocities.push(new THREE.Vector3(Math.cos(a)*speed,.8+((i*7)%10)/8,Math.sin(a)*speed));
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
 const materialFx=new THREE.PointsMaterial({color:colors[type]||0xffffff,size:type==="water-splash"?.16:.12,transparent:true,opacity:.95,depthWrite:false});
 const points=new THREE.Points(geometry,materialFx);points.userData={velocities,started:clock.getElapsedTime(),kind:type};scene.add(points);effectObjects.push(points);
}
function updateEffects(t){
 effectObjects=effectObjects.filter(points=>{
  const age=t-points.userData.started;
  if(age>1.35){scene.remove(points);points.geometry.dispose();points.material.dispose();return false;}
  const attr=points.geometry.attributes.position,vel=points.userData.velocities;
  for(let i=0;i<vel.length;i++){attr.array[i*3]+=vel[i].x*.035;attr.array[i*3+1]+=vel[i].y*.035;attr.array[i*3+2]+=vel[i].z*.035;vel[i].y-=.045;}
  attr.needsUpdate=true;points.material.opacity=Math.max(0,1-age/1.35);return true;
 });
}
function directAction(actor,action,targetX,targetZ){const p=actor.userData,now=clock.getElapsedTime();p.action=action;p.actionAt=now;p.start.copy(actor.position);p.target.set(targetX??actor.position.x,0,targetZ??actor.position.z);if(p.imported){playImportedAnimation(actor,action);return;}if(action!=="eat"&&p.food)p.food.visible=false;if(action!=="sit"){p.legs.forEach(l=>l.rotation.x=0);p.arms.forEach(a=>{a.rotation.x=0;a.rotation.z=0});if(p.head){p.head.rotation.set(0,0,0);}actor.rotation.z=0;}}
function startDirector(){if(!actors.length)return;clock.start();directorStartedAt=clock.getElapsedTime();lastBeat=-1;directorOn=true;playing=true;window.speechSynthesis?.cancel();$("sceneaction").textContent="Auto Director is staging the story…";}
function normalizeAction(value){
 const v=String(value||"").toLowerCase();
 if(/sit|sitting|take a seat|settle into.*chair|on the chair/.test(v))return "sit";
 if(/eat|eating|bite|chew|dine|having food|snack|feed/.test(v))return "eat";
 if(/splash|swim/.test(v))return "splash";
 if(/fall|trip|slip/.test(v))return "fall";
 if(/jump|leap/.test(v))return "jump";
 if(/run|chase|rush/.test(v))return "run";
 if(/walk|enter|arrive|approach|leave|move/.test(v))return "walk";
 if(/wave|welcome|greet/.test(v))return "wave";
 if(/laugh|joke|giggle/.test(v))return "laugh";
 if(/dance/.test(v))return "dance";
 if(/point|show/.test(v))return "point";
 if(/think|wonder|confus|question/.test(v))return "think";
 if(/explain|teach|tell|answer|speak|ask|talk/.test(v))return "talk";
 if(/celebrate|cheer|win/.test(v))return "cheer";
 if(/nod|listen/.test(v))return "nod";
 if(/react|surprise|shock/.test(v))return "react";
 return "idle";
}
function positionFor(label,index,total){
 const map={left:-2.7,center:0,right:2.7,foreground:1.4,background:-1.5};
 const x=map[String(label||"").toLowerCase()];
 return Number.isFinite(x)?x:(index-(total-1)/2)*1.5;
}
function sceneDuration(s){
 const spoken=String(s.dialogue?.line||s.text||"").trim();
 const words=spoken?spoken.split(/\s+/).filter(Boolean).length:0;
 return Math.max(Number(s.seconds)||5.5,Math.min(35,2.2+words/1.7));
}
function speakInChunks(text,lang,voice,rate=1){
 if(!("speechSynthesis" in window)||!text)return;
 const sentences=String(text).match(/[^.!?؟۔]+[.!?؟۔]?/gu)||[String(text)];
 const chunks=[];
 sentences.forEach(sentence=>{
  let rest=sentence.trim();
  while(rest.length>150){let cut=rest.lastIndexOf(" ",150);if(cut<60)cut=150;chunks.push(rest.slice(0,cut).trim());rest=rest.slice(cut).trim();}
  if(rest)chunks.push(rest);
 });
 chunks.forEach(part=>{const u=new SpeechSynthesisUtterance(part);u.lang=lang||"en-US";u.rate=rate;if(voice)u.voice=voice;window.speechSynthesis.speak(u)});
}
function directorUpdate(t){
 if(!directorOn||!actors.length||!generatedScenes.length)return;
 const elapsed=t-directorStartedAt;
 let beat=0,acc=0;
 for(let i=0;i<generatedScenes.length;i++){
  const duration=sceneDuration(generatedScenes[i]);
  if(elapsed<acc+duration){beat=i;break;}
  acc+=duration;
  if(i===generatedScenes.length-1)beat=generatedScenes.length;
 }
 if(beat===lastBeat)return;
 if(beat>=generatedScenes.length){directorOn=false;$("sceneaction").textContent="Film preview complete · replay to watch again";return;}
 lastBeat=beat;
 const s=generatedScenes[beat],line=String(s.text||s.action||"");
 const environment=String(s.environment||line+" "+(s.title||""));
 makeMarket(environment+" "+line);
 const shots={wide:[0,4.2,12],medium:[0,3.2,8.8],"close-up":[0,2.7,6.2],"over-shoulder":[2.6,3.2,7.8],"low-angle":[0,2.1,9],tracking:[-3,3.3,9],overhead:[0,10,7]};
 const cp=shots[String(s.shot||"wide").toLowerCase()]||shots.wide;
 camera.position.set(cp[0]+Math.sin(beat*.8)*.3,cp[1],cp[2]);camera.lookAt(0,1,0);
 $("scenetitle").textContent=s.title||("Scene "+(beat+1));
 const blocking=Array.isArray(s.blocking)?s.blocking:[];
 const participants=Array.isArray(s.participants)&&s.participants.length?s.participants:actors.map(a=>a.userData.name);
 let lead=0;
 if(s.dialogue?.character){const found=actors.findIndex(a=>a.userData.name.toLowerCase()===String(s.dialogue.character).toLowerCase());if(found>=0)lead=found;}
 else if(blocking.length){const found=actors.findIndex(a=>a.userData.name.toLowerCase()===String(blocking[0].character).toLowerCase());if(found>=0)lead=found;}
 // Collision-safe staging: every visible character receives a unique lane.
 const visibleActors=actors.filter(a=>participants.some(n=>String(n).toLowerCase()===a.userData.name.toLowerCase()));
 const gap=visibleActors.length>5?1.38:1.58;
 const spread=(visibleActors.length-1)*gap;
 const stageScale=visibleActors.length>6?Math.min(1,8.8/spread):1;
 visibleActors.forEach((actor,slotIndex)=>{
  const i=actors.indexOf(actor),name=actor.userData.name;
  const block=blocking.find(b=>String(b.character||"").toLowerCase()===name.toLowerCase());
  actor.visible=true;
  const x=(slotIndex-(visibleActors.length-1)/2)*gap*stageScale;
  const preferred=String(block?.position||"").toLowerCase();
  const z=preferred==="foreground"?1.05:preferred==="background"?-1.05:(slotIndex%2===0?.12:-.28);
  const action=normalizeAction(block?.action||(i===lead?(s.action||"talk"):"react"));
  directAction(actor,action,x,z);
  actor.rotation.z=0;
  actor.rotation.y=x<actor.position.x?-.22:x>actor.position.x?.22:0;
 });
 actors.forEach(actor=>{if(!visibleActors.includes(actor)){actor.visible=false;directAction(actor,"idle",actor.position.x,actor.position.z);}});
 camera.position.z=Math.max(8.8,Math.min(18,8.8+visibleActors.length*.42));
 camera.lookAt(0,1,0);
 if(Array.isArray(s.effects)){const source=actors[lead]||actors[0];s.effects.filter(e=>e!=="none").forEach(type=>spawnEffect(String(type),source.position));}
 $("sceneaction").textContent=(s.environment||"New location")+" · "+(s.mood||"cinematic")+" · "+participants.join(", ");
 const spoken=s.dialogue?.line||line;
 if(spoken&&"speechSynthesis" in window){
  const lang={English:"en-US",Urdu:"ur-PK",Hindi:"hi-IN",Malay:"ms-MY",Arabic:"ar-SA",Spanish:"es-ES",French:"fr-FR",Indonesian:"id-ID"}[$("language").value]||"en-US";
  const voice=window.speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith(lang.slice(0,2)));
  speakInChunks(spoken,lang,voice,1.0);
 }
}
$("play").onclick=()=>startDirector();
$("pause").onclick=()=>{playing=false;directorOn=false;window.speechSynthesis?.pause();$("sceneaction").textContent="Preview paused"};

function finishExport(){if(activeRecorder&&activeRecorder.state!=="inactive")activeRecorder.stop();}
$("exportVideo").onclick=()=>{
 const status=$("exportStatus"),button=$("exportVideo"),download=$("downloadVideo");
 if(!generatedScenes.length){status.textContent="Generate a cartoon first, then export the finished scene sequence.";return;}
 if(!canvas.captureStream||typeof MediaRecorder==="undefined"){status.textContent="This browser cannot record the 3D canvas. Try the latest Chrome on Android or desktop.";return;}
 if(recordingExport)return;
 let stream;try{stream=canvas.captureStream(30)}catch(error){status.textContent="Could not start recording: "+error.message;return;}
 const mimeTypes=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm","video/mp4"];
 const mimeType=mimeTypes.find(type=>MediaRecorder.isTypeSupported?.(type));
 try{activeRecorder=mimeType?new MediaRecorder(stream,{mimeType}):new MediaRecorder(stream)}
 catch(error){stream.getTracks().forEach(track=>track.stop());status.textContent="This phone browser does not support video recording: "+error.message;return;}
 recordedChunks=[];recordingExport=true;button.disabled=true;download.hidden=true;
 activeRecorder.ondataavailable=event=>{if(event.data&&event.data.size)recordedChunks.push(event.data)};
 activeRecorder.onerror=()=>{recordingExport=false;button.disabled=false;status.textContent="Video recording failed. Try the latest Chrome or close other apps.";stream.getTracks().forEach(track=>track.stop())};
 activeRecorder.onstop=()=>{
  recordingExport=false;button.disabled=false;stream.getTracks().forEach(track=>track.stop());
  const type=activeRecorder.mimeType||"video/webm",blob=new Blob(recordedChunks,{type});
  if(!blob.size){status.textContent="The recording was empty. Please try again.";return;}
  if(exportObjectUrl)URL.revokeObjectURL(exportObjectUrl);
  exportObjectUrl=URL.createObjectURL(blob);
  const ext=type.includes("mp4")?"mp4":"webm";
  download.href=exportObjectUrl;download.download="hasnx-ai-vid-cartoon."+ext;download.textContent="⬇ Download video ("+ext.toUpperCase()+")";download.hidden=false;
  status.textContent="Your video is ready. Tap Download video to save it. This export contains the 3D animation; voice audio is not embedded yet.";
  activeRecorder=null;
 };
 try{activeRecorder.start(1000);status.textContent="Recording your cartoon… Keep this page open until it finishes.";startDirector()}
 catch(error){recordingExport=false;button.disabled=false;stream.getTracks().forEach(track=>track.stop());status.textContent="Could not begin recording: "+error.message}
};
$("reset").onclick=()=>{directorOn=false;window.speechSynthesis?.cancel();actors.forEach((a,i)=>{a.position.set((i-(actors.length-1)/2)*1.45,0,0);a.rotation.set(0,0,0);a.userData.action="idle"});camera.position.set(0,3.5,Math.max(8,Math.min(23,8+actors.length*.35)));camera.lookAt(0,1,0);clock.start();playing=true;$("sceneaction").textContent="Scene reset · press Play for automatic directing"};
const beats=[["Arrival","The friends enter the lively market together."],["The request","Ayaan asks the shopkeeper about a giant watermelon."],["The mix-up","Zara misunderstands the price and reacts dramatically."],["The punchline","The shopkeeper and nearby customers laugh together."]];
function renderBoard(){ $("storyboard").replaceChildren();beats.forEach((beat,i)=>{const card=document.createElement("article");card.className="sceneCard";const title=document.createElement("b");title.textContent=String(i+1).padStart(2,"0")+" · "+beat[0];const description=document.createElement("p");description.textContent=beat[1];card.append(title,description);$("storyboard").append(card)})}
$("plan").onclick=()=>{$("scenetitle").textContent="Market friends";$("sceneaction").textContent="4-beat storyboard · "+cast.length+" characters";renderBoard();$("planstatus").textContent="Local storyboard preview created. The AI story director and scene-specific animation will be connected in upcoming milestones."};
renderCast();renderBoard();


const STORY_API="https://hasnx-ai-vid-api.whitemoon482.workers.dev/api/story";

// Lightweight project save/load: projects stay on the user's device.
function downloadProject(){
 const project={format:"hasnx-ai-vid-project",version:1,createdAt:new Date().toISOString(),prompt:$("prompt").value,language:$("language").value,videoFormat:$("format").value,style:$("style").value,sceneCount:$("sceneCount").value,cast,story:generatedStoryText,scenes:generatedScenes,narration:$("narrationText").value};
 const blob=new Blob([JSON.stringify(project,null,2)],{type:"application/json"});
 const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="hasnx-ai-vid-project.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 $("projectStatus").textContent="Project saved to your device as a JSON file.";
}
function loadProjectFile(file){
 if(!file)return;
 const reader=new FileReader();
 reader.onload=()=>{
  try{
   const p=JSON.parse(String(reader.result||""));
   if(p.format!=="hasnx-ai-vid-project"||!Array.isArray(p.cast)||!Array.isArray(p.scenes))throw new Error("This is not a Hasnx AI Vid project file.");
   cast=p.cast.slice(0,7);generatedScenes=p.scenes.slice(0,8);generatedStoryText=String(p.story||"");
   $("prompt").value=String(p.prompt||"");$("language").value=p.language||"English";$("format").value=p.videoFormat||"portrait";$("style").value=p.style||"3d";$("sceneCount").value=String(p.sceneCount||6);$("narrationText").value=String(p.narration||generatedStoryText);
   renderCast();makeMarket($("prompt").value);renderLoadedStoryboard();startDirector();
   $("projectStatus").textContent="Project loaded. Your cast and storyboard are ready.";
  }catch(error){$("projectStatus").textContent="Could not load project: "+error.message}
 };
 reader.onerror=()=>{$("projectStatus").textContent="Could not read that project file."};
 reader.readAsText(file);
}
function renderLoadedStoryboard(){
 $("storyboard").replaceChildren();
 generatedScenes.forEach((s,i)=>{const card=document.createElement("article");card.className="sceneCard";const title=document.createElement("b");title.textContent=String(i+1).padStart(2,"0")+" · "+String(s.title||"Scene");const p=document.createElement("p");p.textContent=String(s.text||"");const meta=document.createElement("small");meta.textContent=String(s.environment||"Location")+" · "+String(s.shot||"wide")+" shot";card.append(title,p,meta);$("storyboard").append(card)});
 $("scenetitle").textContent=generatedScenes[0]?.title||"Your cartoon";
 $("sceneaction").textContent=generatedScenes[0]?.text||"Project loaded";
}
$("saveProject")?.addEventListener("click",downloadProject);
$("loadProject")?.addEventListener("click",()=>$("projectFile")?.click());
$("projectFile")?.addEventListener("change",event=>{loadProjectFile(event.target.files?.[0]);event.target.value=""});


let generatedScenes=[],generatedStoryText="";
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
 const voice=window.speechSynthesis.getVoices().find(v=>v.name===$("voiceSelect").value);
 const lang=voice?.lang||({English:"en-US",Urdu:"ur-PK",Hindi:"hi-IN",Malay:"ms-MY",Arabic:"ar-SA",Spanish:"es-ES",French:"fr-FR",Indonesian:"id-ID"}[$("language").value]||"en-US");
 $("voiceStatus").textContent="Narration preview is playing in short connected sections…";
 speakInChunks(text,lang,voice,Number($("voiceRate").value)||1);
 const estimated=Math.max(2500,text.split(/\s+/).length*420);
 window.setTimeout(()=>{if(!window.speechSynthesis.speaking)$("voiceStatus").textContent="Narration preview finished. Choose another voice or edit the script."},estimated);
};
$("stopSpeak").onclick=()=>{window.speechSynthesis?.cancel();$("voiceStatus").textContent="Narration stopped."};
$("plan").onclick=async()=>{
 const prompt=$("prompt").value.trim();if(!prompt){$("planstatus").textContent="Please describe your cartoon idea first.";return}
 $("plan").disabled=true;$("plan").textContent="Creating story…";$("planstatus").textContent="Connecting to Hasnx AI story director…";
 try{
  const response=await fetch(STORY_API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:prompt+(cast.some(c=>c.modelUrl)?"\nIMPORTANT: Include these exact named imported 3D cast members as characters in the story: "+cast.filter(c=>c.modelUrl).map(c=>c.name).join(", ")+". Preserve their names exactly.":"") ,language:$("language").value,sceneCount:Number($("sceneCount").value)||4,style:"high-detail cinematic 3D animated cartoon"})});
  const data=await response.json();if(!response.ok)throw new Error(data.error||"Story service unavailable");
  if(!data.story||!Array.isArray(data.characters)||data.characters.length<2||!Array.isArray(data.scenes)||data.scenes.length<6)throw new Error("The story director returned an incomplete film plan. Please generate again.");
  generatedScenes=data.scenes;generatedStoryText=data.story||"";
  if(Array.isArray(data.characters)&&data.characters.length){const imported=cast.filter(c=>c.modelUrl);const generated=data.characters.map(c=>({...c,description:c.personality,color:c.appearance?.outfitColor}));const generatedNames=new Set(generated.map(c=>String(c.name).toLowerCase()));cast=[...generated,...imported.filter(c=>!generatedNames.has(String(c.name).toLowerCase()))];renderCast();}
  makeMarket(prompt);
  $("narrationText").value=data.story;
  $("storyboard").replaceChildren();
  data.scenes.forEach((s,i)=>{const card=document.createElement("article");card.className="sceneCard";const title=document.createElement("b");title.textContent=String(i+1).padStart(2,"0")+" · "+s.title;const p=document.createElement("p");p.textContent=s.text;const meta=document.createElement("small");meta.textContent=(s.environment||"Location")+" · "+(s.shot||"wide")+" shot · "+(s.mood||"cinematic");card.append(title,p,meta);$("storyboard").append(card)});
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
