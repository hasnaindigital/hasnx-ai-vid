const API_BASE="https://hasnx-ai-vid-api.whitemoon482.workers.dev";
const $=id=>document.getElementById(id);
let currentPlan=null;
const prompt=$("storyPrompt"),createBtn=$("createBtn"),statusBox=$("status");
prompt.addEventListener("input",()=>$("charCount").textContent=prompt.value.length+" / 1800");
$("exampleBtn").addEventListener("click",()=>{prompt.value="Zara is a curious girl with curly brown hair, bright expressive eyes and a yellow jacket. She finds a tiny glowing map and asks her friend Adam to join her. They travel by train to a beautiful seaside town, follow the map through a colourful harbour and discover an old lighthouse with a surprising secret. Create a warm, exciting family adventure with a happy ending.";prompt.dispatchEvent(new Event("input"));prompt.focus()});
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function render(plan){
 currentPlan=plan;$("filmTitle").textContent=plan.title||"Untitled adventure";$("storyText").textContent=plan.story||"";
 $("characters").innerHTML=(plan.characters||[]).map((c,i)=>{const a=c.appearance||{};const color=a.outfitColor||["#d58b70","#77a9d8","#a68bd7"][i%3];return '<article class="character-card"><div class="character-top"><div class="avatar" style="background:'+esc(color)+'">'+esc((c.name||"?").slice(0,1).toUpperCase())+'</div><div><h4>'+esc(c.name)+'</h4><small>'+esc(c.role||"Story character")+'</small></div></div><p>'+esc(c.personality||"")+' '+esc([a.hair,a.hairColor,a.outfitStyle].filter(Boolean).join(" · "))+'</p></article>'}).join("");
 const scenes=plan.scenes||[];$("sceneCount").textContent=scenes.length+" SCENES";
 $("scenes").innerHTML=scenes.map((s,i)=>'<article class="scene-card"><span class="scene-number">SCENE '+String(i+1).padStart(2,"0")+'</span><h4>'+esc(s.title)+'</h4><p>'+esc(s.action||s.text||"")+'</p><div class="scene-meta"><span>'+esc(s.environment||s.location||"Location TBD")+'</span><span>'+esc(s.shot||"Cinematic shot")+'</span><span>'+esc(s.seconds||6)+' sec</span></div></article>').join("");
 $("results").classList.remove("hidden");$("results").scrollIntoView({behavior:"smooth",block:"start"});
}
createBtn.addEventListener("click",async()=>{
 const idea=prompt.value.trim();if(!idea){statusBox.textContent="Add a story idea first.";prompt.focus();return}
 createBtn.disabled=true;createBtn.innerHTML="<span>✦</span> Directing your story…";statusBox.textContent="Creating original characters and connecting the scenes…";
 try{
  const response=await fetch(API_BASE+"/api/v4/plan",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:idea,style:$("visualStyle").value,language:$("language").value})});
  const data=await response.json();if(!response.ok)throw new Error(data.error||"The story director could not complete this request.");
  if(!Array.isArray(data.characters)||!Array.isArray(data.scenes))throw new Error("The story director returned an incomplete plan.");
  render(data);statusBox.textContent="Your film blueprint is ready.";
 }catch(err){statusBox.textContent="Could not create the plan: "+err.message+" — please try again."; }
 finally{createBtn.disabled=false;createBtn.innerHTML="<span>✦</span> Create my film plan <b>→</b>"}
});
$("downloadBtn").addEventListener("click",()=>{if(!currentPlan)return;const blob=new Blob([JSON.stringify(currentPlan,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=(currentPlan.title||"hasnx-film-plan").toLowerCase().replace(/[^a-z0-9]+/g,"-")+".json";a.click();URL.revokeObjectURL(url)});
$("newBtn").addEventListener("click",()=>{$("results").classList.add("hidden");currentPlan=null;window.scrollTo({top:0,behavior:"smooth"})});
