import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const $ = (id)=>document.getElementById(id);
const canvas=$("view"), stage=$("stage");
let renderer,scene,camera,clock=new THREE.Clock(),actor,props=[],current=0,scenes=[],playing=false,elapsed=0,raf=0;
let characterParts={head:null,arms:[],legs:[],torso:null};
let overlay=document.createElement("canvas"),overlayCtx=overlay.getContext("2d");
let format="portrait",style="bright",duration=4;
const API_BASE=localStorage.getItem("hasnx_api_base")||"";
function setStatus(t){$("status").textContent=t}
function setExportStatus(t){$("exportStatus").textContent=t}
function init3D(){
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene=new THREE.Scene();scene.background=new THREE.Color("#a8d9ff");scene.fog=new THREE.Fog("#a8d9ff",12,30);
  camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(0,2.7,8);
  scene.add(new THREE.HemisphereLight(0xffffff,0x607080,2));
  const key=new THREE.DirectionalLight(0xffffff,2.4);key.position.set(-4,8,5);scene.add(key);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:"#70b77e"}));ground.rotation.x=-Math.PI/2;ground.position.y=-1.25;scene.add(ground);
  actor=makeCharacter();scene.add(actor);
  resize();window.addEventListener("resize",resize);renderLoop();
}
function makeCharacter(){
 const g=new THREE.Group();
 const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.78});
 const skin=mat("#f2bd91"),shirt=mat("#f59e0b"),pants=mat("#334155"),hair=mat("#34251e"),black=mat("#172033");
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.62,5,10),shirt);torso.position.y=-.1;g.add(torso);
 const headPivot=new THREE.Group();headPivot.position.set(0,.62,0);g.add(headPivot);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.48,24,18),skin);head.position.y=.23;headPivot.add(head);
 const cap=new THREE.Mesh(new THREE.SphereGeometry(.49,20,12,0,Math.PI*2,0,Math.PI*.58),hair);cap.position.y=.41;headPivot.add(cap);
 for(const x of [-.17,.17]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.055,12,10),black);eye.position.set(x,.28,.425);headPivot.add(eye)}
 const smile=new THREE.Mesh(new THREE.TorusGeometry(.12,.018,6,16,Math.PI),mat("#9b4b40"));smile.position.set(0,.06,.44);smile.rotation.z=Math.PI;headPivot.add(smile);
 const arms=[],legs=[];
 for(const x of [-.24,.24]){
  const pivot=new THREE.Group();pivot.position.set(x,-.38,0);g.add(pivot);
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.52,4,8),pants);leg.position.y=-.39;pivot.add(leg);
  const shoe=new THREE.Mesh(new THREE.BoxGeometry(.3,.13,.42),black);shoe.position.set(0,-.73,.08);pivot.add(shoe);legs.push(pivot);
 }
 for(const x of [-.57,.57]){
  const pivot=new THREE.Group();pivot.position.set(x,.08,0);g.add(pivot);
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.55,4,8),skin);arm.position.y=-.28;pivot.add(arm);arms.push(pivot);
 }
 characterParts={head:headPivot,arms,legs,torso};
 return g;
}
function clearProps(){for(const p of props){scene.remove(p);p.traverse?.(o=>{o.geometry?.dispose?.();o.material?.dispose?.()})}props=[]}
function addTree(x,z,color="#23865c"){
 const group=new THREE.Group();const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,.8,8),new THREE.MeshStandardMaterial({color:"#805333"}));trunk.position.y=-.8;group.add(trunk);
 const top=new THREE.Mesh(new THREE.SphereGeometry(.72,16,12),new THREE.MeshStandardMaterial({color}));top.position.y=-.05;group.add(top);group.position.set(x,0,z);scene.add(group);props.push(group);
}
function addCloud(x,y,z){const m=new THREE.Group();for(let i=0;i<4;i++){let s=new THREE.Mesh(new THREE.SphereGeometry(.32+Math.random()*.12,12,10),new THREE.MeshStandardMaterial({color:"#fff"}));s.position.set(i*.38,Math.random()*.15,0);m.add(s)}m.position.set(x,y,z);scene.add(m);props.push(m)}
function buildScene(index){
 clearProps();const item=scenes[index]||scenes[0];if(!item)return;
 const palettes={bright:["#a8d9ff","#70b77e"],fantasy:["#7565b5","#3c756a"],cozy:["#f3c58c","#a5b77b"]};
 const pal=palettes[style]||palettes.bright;scene.background=new THREE.Color(pal[0]);scene.fog.color.set(pal[0]);
 const ground=scene.children.find(o=>o.geometry?.type==="PlaneGeometry");if(ground)ground.material.color.set(pal[1]);
 for(let i=0;i<5;i++){addTree(-5+i*2.5,-3-(i%2),style==="fantasy"?"#426b91":"#23865c")}
 addCloud(-3,3,-3);addCloud(2.5,3.7,-4);
 const orb=new THREE.Mesh(new THREE.SphereGeometry(.42,20,16),new THREE.MeshStandardMaterial({color: index%2?"#facc15":"#fb7185",emissive:index%2?"#8a5a00":"#7f1d1d",emissiveIntensity:.18}));orb.position.set(1.45,.2,-.5);scene.add(orb);props.push(orb);
 actor.position.set(-.9,-.02,0);actor.rotation.y=index%2?.12:-.12;
 camera.position.set(index%2?-.2:0,2.45,7.2);camera.lookAt(0,.3,0);
 current=index;elapsed=0;renderSceneList();drawCaption(item.text||item.title||"");
}
function resize(){
 if(!renderer)return;const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 overlay.width=Math.max(1,Math.floor(w*devicePixelRatio));overlay.height=Math.max(1,Math.floor(h*devicePixelRatio));
}
function drawCaption(text){
 const w=overlay.width,h=overlay.height;if(!w||!h)return;overlayCtx.clearRect(0,0,w,h);
 const scale=devicePixelRatio||1;overlayCtx.font=`bold ${Math.round(18*scale)}px system-ui`;overlayCtx.textAlign="center";overlayCtx.textBaseline="middle";
 const words=(text||"").split(/\s+/);let lines=[],line="";
 for(const word of words){const test=line?line+" "+word:word;if(overlayCtx.measureText(test).width>w*.82&&line){lines.push(line);line=word}else line=test}
 if(line)lines.push(line);lines=lines.slice(0,3);const lineH=26*scale,boxH=lines.length*lineH+24*scale,y=h-28*scale-boxH;
 overlayCtx.fillStyle="rgba(5,8,18,.72)";roundRect(overlayCtx,w*.07,y,w*.86,boxH,14*scale);overlayCtx.fill();
 overlayCtx.fillStyle="#fff";lines.forEach((l,i)=>overlayCtx.fillText(l,w/2,y+boxH/2+(i-(lines.length-1)/2)*lineH,w*.8));
}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function renderLoop(){
 raf=requestAnimationFrame(renderLoop);
 const dt=Math.min(clock.getDelta(),.05),t=performance.now()*.001;
 if(playing&&scenes.length){
  elapsed+=dt;
  if(elapsed>(Number(scenes[current].seconds)||5)){
   if(current<scenes.length-1)buildScene(current+1);
   else{playing=false;elapsed=0;setStatus("Animation finished. Press Play to watch again.");}
  }
 }
 const active=playing?1:0.28;
 actor.position.y=-.02+Math.sin(t*3.2)*(.025+.035*active);
 actor.rotation.y=Math.sin(t*1.15)*(.07+.06*active);
 if(characterParts.head)characterParts.head.rotation.y=Math.sin(t*1.4)*.16;
 if(characterParts.torso)characterParts.torso.rotation.z=Math.sin(t*2.1)*.025;
 characterParts.arms.forEach((arm,i)=>{
  const side=i===0?-1:1;
  arm.rotation.z=side*(.10+Math.sin(t*(playing?7:2.2)+i*Math.PI)* (playing?.48:.12));
  arm.rotation.x=Math.sin(t*2+i)*.08;
 });
 characterParts.legs.forEach((leg,i)=>{
  leg.rotation.x=Math.sin(t*(playing?7:2.2)+i*Math.PI)* (playing?.42:.035);
 });
 renderer.render(scene,camera);
}
function renderSceneList(){
 $("scenes").innerHTML="";scenes.forEach((s,i)=>{const el=document.createElement("div");el.className="scene"+(i===current?" active":"");el.innerHTML=`<b>Scene ${i+1}</b><small>${escapeHtml(s.title||"Story moment")}</small>`;el.onclick=()=>buildScene(i);$("scenes").appendChild(el)})
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function sampleScenes(prompt){
 return [
 {title:"A surprising discovery",text:"One quiet morning, a curious boy noticed something unusual.",seconds:5},
 {title:"The mystery",text:"A tiny glowing robot appeared and beeped a friendly hello.",seconds:5},
 {title:"A new friend",text:"Together, they explored the garden and found a hidden little world.",seconds:5},
 {title:"The happy ending",text:"The boy smiled. The greatest adventures begin with kindness.",seconds:5}
 ];
}
async function generate(){
 const prompt=$("prompt").value.trim();if(!prompt){setStatus("Please enter a story idea first.");return}
 format=$("format").value;style=$("style").value;duration=Number($("duration").value);
 $("generate").disabled=true;setStatus("Creating your story...");
 try{
  let result=null;
  if(API_BASE){
   const res=await fetch(API_BASE.replace(/\/$/,"")+"/api/story",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt,language:$("language").value,sceneCount:duration,style})});
   if(!res.ok)throw new Error(`AI service returned ${res.status}: ${await res.text()}`);
   result=await res.json();
  }else{result={story:`A short animated story inspired by: ${prompt}`,scenes:sampleScenes(prompt)}}
  scenes=Array.isArray(result.scenes)&&result.scenes.length?result.scenes:sampleScenes(prompt);
  $("story").textContent=result.story||scenes.map(s=>s.text).join("\n\n");
  buildScene(0);setStatus(API_BASE?"AI story created. Preview your scenes!":"Sample mode: connect the Cloudflare Worker to enable AI story generation.");
 }catch(e){setStatus("Could not generate with AI: "+e.message+" — using sample scenes.");scenes=sampleScenes(prompt);$("story").textContent=scenes.map(s=>s.text).join("\n\n");buildScene(0)}
 finally{$("generate").disabled=false}
}
function speak(){if(!("speechSynthesis"in window)){setStatus("Speech narration isn't supported in this browser.");return}speechSynthesis.cancel();const utter=new SpeechSynthesisUtterance(scenes.map(s=>s.text).join(" "));utter.lang=({"English":"en-US","Malay":"ms-MY","Urdu":"ur-PK","Arabic":"ar-SA","Hindi":"hi-IN","Spanish":"es-ES","French":"fr-FR","Indonesian":"id-ID"})[$("language").value]||"en-US";utter.rate=.92;speechSynthesis.speak(utter)}
function play(){if(!scenes.length)return;playing=true;setStatus("Playing animation...")}
async function exportVideo(){
 if(!scenes.length){setExportStatus("Generate a story first.");return}
 const out=document.createElement("canvas");const w=format==="portrait"?720:format==="square"?720:1280,h=format==="portrait"?1280:format==="square"?720:720;out.width=w;out.height=h;
 const ctx=out.getContext("2d");const stream=out.captureStream(30);let mime="video/webm;codecs=vp9";if(!MediaRecorder.isTypeSupported(mime))mime="video/webm";
 if(!MediaRecorder.isTypeSupported(mime)){setExportStatus("This browser cannot export WebM. Try a recent desktop Chrome or Edge.");return}
 const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4500000}),chunks=[];
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
 recorder.onstop=()=>{const blob=new Blob(chunks,{type:mime}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="hasnx-ai-vid.webm";a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);setExportStatus("Export complete! Your WebM download should begin.")};
 setExportStatus("Rendering video... keep this tab open.");recorder.start();let idx=0,frame=0;buildScene(0);
 const fps=30,perScene=5,total= scenes.length*perScene*fps;
 const draw=()=>{const cw=renderer.domElement.width,ch=renderer.domElement.height;ctx.fillStyle="#080b14";ctx.fillRect(0,0,w,h);const scale=Math.min(w/cw,h/ch),dw=cw*scale,dh=ch*scale;ctx.drawImage(renderer.domElement,(w-dw)/2,(h-dh)/2,dw,dh);
  const cap=overlay;ctx.drawImage(cap,(w-dw)/2,(h-dh)/2,dw,dh);
  frame++;const newIdx=Math.min(scenes.length-1,Math.floor(frame/(perScene*fps)));if(newIdx!==idx){idx=newIdx;buildScene(idx)}
  if(frame>=total){recorder.stop();return}requestAnimationFrame(draw)};
 draw();
}
$("generate").onclick=generate;$("sample").onclick=()=>{$("prompt").value="A young explorer meets a friendly robot in a magical garden";generate()};
$("play").onclick=play;$("pause").onclick=()=>{playing=false};$("prev").onclick=()=>buildScene(Math.max(0,current-1));$("next").onclick=()=>buildScene(Math.min(scenes.length-1,current+1));
$("voice").onclick=speak;$("stopVoice").onclick=()=>speechSynthesis?.cancel();$("export").onclick=exportVideo;
init3D();scenes=sampleScenes("");buildScene(0);$("story").textContent="Sample story preview. Enter your own idea and generate scenes.";
