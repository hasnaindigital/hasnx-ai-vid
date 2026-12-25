const MODEL = "@cf/zai-org/glm-4.7-flash";
const cors = origin => ({
  "Access-Control-Allow-Origin": origin || "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8"
});
const json = (data,status,headers) => new Response(JSON.stringify(data),{status,headers});

function modelText(v){
  if(typeof v==="string") return v;
  if(Array.isArray(v)) return v.map(modelText).filter(Boolean).join("\n");
  if(!v || typeof v!=="object") return "";
  if(v.choices?.[0]?.message){
    const message=v.choices[0].message;
    const content=modelText(message.content);
    if(content) return content;
    if(message.tool_calls?.length){
      const args=message.tool_calls.find(x=>x.function?.arguments)?.function?.arguments;
      if(args) return args;
    }
  }
  if(v.message){
    const content=modelText(v.message.content??v.message);
    if(content) return content;
  }
  for(const key of ["response","result","output_text","generated_text","text","content","output"]){
    if(v[key]!==undefined && v[key]!==v){
      const content=modelText(v[key]);
      if(content) return content;
    }
  }
  return "";
}
function parseJson(text){
  const raw=String(text||"").replace(/^\uFEFF/,"").trim();
  const start=raw.indexOf("{");
  if(start<0) throw new Error("No JSON object was returned.");
  let depth=0,quoted=false,escaped=false,end=-1;
  for(let i=start;i<raw.length;i++){
    const c=raw[i];
    if(quoted){if(escaped)escaped=false;else if(c==="\\")escaped=true;else if(c==='"')quoted=false;continue;}
    if(c==='"'){quoted=true;continue;}
    if(c==="{")depth++;
    if(c==="}"&&--depth===0){end=i+1;break;}
  }
  if(end<0)throw new Error("The JSON response was incomplete.");
  return JSON.parse(raw.slice(start,end).replace(/,\s*([}\]])/g,"$1"));
}
function validate(data,count){
  if(!data||typeof data.story!=="string"||!data.story.trim())throw new Error("Missing story narration.");
  if(!Array.isArray(data.characters)||data.characters.length<2)throw new Error("The story did not include a character cast.");
  if(!Array.isArray(data.scenes)||data.scenes.length<3)throw new Error("The story did not include enough scenes.");
  const characters=data.characters.slice(0,7).map((c,i)=>({
    name:String(c.name||"Character "+(i+1)).slice(0,32),
    role:String(c.role||"Friend").slice(0,50),
    personality:String(c.personality||"").slice(0,160),
    appearance:{
      skinTone:String(c.appearance?.skinTone||["#d9a17e","#e8b894","#b97855","#c98d6b"][i%4]),
      hair:String(c.appearance?.hair||["curly","short","long","spiky"][i%4]).slice(0,30),
      hairColor:String(c.appearance?.hairColor||"#34251f"),
      outfitColor:String(c.appearance?.outfitColor||["#f5a623","#38bdf8","#a78bfa","#e87979"][i%4]),
      accessory:String(c.appearance?.accessory||"none").slice(0,40),
      headwear:String(c.appearance?.headwear||"none").slice(0,40),
      headwearColor:String(c.appearance?.headwearColor||"#f3eee3"),
      bandColor:String(c.appearance?.bandColor||"#262329"),
      beard:String(c.appearance?.beard||"none").slice(0,30),
      eyeColor:String(c.appearance?.eyeColor||"#70452f"),
      eyeShape:String(c.appearance?.eyeShape||"almond").slice(0,24),
      headShape:String(c.appearance?.headShape||"soft oval").slice(0,32),
      bodyType:String(c.appearance?.bodyType||["athletic","slim","round","compact"][i%4]).slice(0,24),
      pantsColor:String(c.appearance?.pantsColor||"#34445f"),
      accentColor:String(c.appearance?.accentColor||"#f6d365"),
      accessoryColor:String(c.appearance?.accessoryColor||"#b85d43"),
      outfitStyle:String(c.appearance?.outfitStyle||"jacket").slice(0,40)
    }
  }));
  const names=new Set(characters.map(c=>c.name.toLowerCase()));
  const scenes=data.scenes.slice(0,count).map((s,i)=>{
    const blocking=Array.isArray(s.blocking)?s.blocking.slice(0,7).map(b=>({
      character:String(b.character||""),
      position:["left","center","right","foreground","background"].includes(b.position)?b.position:"center",
      action:String(b.action||"idle").slice(0,40)
    })).filter(b=>names.has(b.character.toLowerCase())):[];
    const dialogue=s.dialogue&&typeof s.dialogue==="object"?{
      character:String(s.dialogue.character||""),
      line:String(s.dialogue.line||"").slice(0,180)
    }:null;
    return {
      title:String(s.title||"Story moment").slice(0,80),
      text:String(s.text||"").slice(0,240),
      seconds:Math.max(4,Math.min(8,Number(s.seconds)||5)),
      environment:String(s.environment||"").slice(0,100),
      shot:String(s.shot||"wide").slice(0,40),
      mood:String(s.mood||"playful").slice(0,40),
      action:String(s.action||"").slice(0,100),
      participants:Array.isArray(s.participants)?s.participants.map(String).filter(n=>names.has(n.toLowerCase())).slice(0,7):[],
      blocking,
      dialogue,
      effects:Array.isArray(s.effects)?s.effects.map(String).slice(0,3):[]
    };
  }).filter(s=>s.text);
  if(scenes.length<3)throw new Error("The scene plan was incomplete.");
  return {story:data.story.trim().slice(0,5000),characters,scenes};
}
export default {
 async fetch(request,env){
  const origin=request.headers.get("Origin")||"*";
  if(request.method==="OPTIONS")return new Response(null,{headers:cors(origin)});
  const url=new URL(request.url);
  if(url.pathname==="/api/health")return json({ok:true,service:"Hasnx AI Vid Story Director",version:"3.0"},200,cors(origin));
  if(url.pathname!=="/api/story")return json({error:"Not found"},404,cors(origin));
  if(request.method!=="POST")return json({error:"Method not allowed"},405,cors(origin));
  if(!env.AI)return json({error:"Cloudflare AI binding is missing."},500,cors(origin));
  try{
   const body=await request.json();
   const prompt=String(body.prompt||"").slice(0,1400);
   const language=String(body.language||"English").slice(0,40);
   const count=Math.max(6,Math.min(8,Number(body.sceneCount)||6));
   const style=String(body.style||"cinematic 3D family cartoon").slice(0,60);
   if(!prompt.trim())return json({error:"A story idea is required."},400,cors(origin));
   const system=`You are the film director and character designer for Hasnx AI Vid, an original family-friendly 3D cartoon studio.
Return ONLY one complete valid JSON object. No markdown, no code fences, no preface.
Required top-level keys: story, characters, scenes.
story: short narration in ${language}.
characters: 3 to 5 ORIGINAL named characters created specifically for this story. Each has name, role, personality, and appearance. appearance must have skinTone (hex), hair (short/long/curly/spiky/bun/bald), hairColor (hex), outfitColor (hex), pantsColor (hex), accentColor (hex), accessoryColor (hex), eyeColor (hex), eyeShape (almond/round), headShape (soft oval/round/square/heart), bodyType (slim/athletic/round/compact/tall), beard (none/light/full/short), headwear (none/turban/keffiyeh/cap/hat), headwearColor (hex), bandColor (hex), outfitStyle (robe/thobe/tunic/jacket/dress/hoodie/shirt), and accessory (brief string or none). Match the user's supplied 3D cartoon portrait reference as the shared visual art direction for the entire cast: polished feature-animation character rendering, expressive oversized but proportionate eyes with clear irises and bright catchlights, sculpted eyelids and brows, softly rounded cheeks, defined jaw and chin, carefully modelled nose, natural smiling mouth and lips, detailed individual hair locks or curls, optional groomed facial hair, softly modelled ears, dimensional skin shading, subtle subsurface warmth, tailored clothing with visible seams and fabric folds, warm cinematic key light, gentle fill light, soft contact shadows and clean high-quality render. Characters should look like appealing, premium 3D animated-film people rather than plastic toy figures, emoji mascots, low-poly figures or simple primitive assemblies. Preserve this same rendering style while varying each character's face shape, facial proportions, hairstyle, skin tone, outfit silhouette and palette. When culturally appropriate to the story, use a wrapped white headscarf/keffiyeh with a dark double band and flowing side cloth inspired by the user's supplied visual reference; do not put this on every character. Give every character a distinct face, head shape, hairstyle or headwear, outfit silhouette, palette, and personality. Never clone one face across the cast. For the first/main hero, closely follow the supplied portrait's specific design language: warm medium skin, very large round brown eyes, thick expressive dark eyebrows, softly rounded cheeks, a broad friendly nose, a neat full dark beard and moustache, a white flowing ghutra/headscarf with two thick dark agal bands, and a clean white thobe with subtle fabric folds. Keep this hero's face, beard, headwear and outfit consistent in every scene. Other characters should share the same polished 3D animated-film rendering quality but have their own distinct faces and outfits. Keep all identities consistent across all scenes.
scenes: exactly ${count} scenes, each with title, text, seconds, environment, shot, mood, action, participants, blocking, dialogue, effects.
environment: name one precise, filmable location for THIS scene, not a vague category. Examples: "Ayaan's apartment bedroom", "Ayaan's apartment living room", "apartment kitchen", "company office reception", "glass meeting room", "open-plan company workspace", "office elevator lobby", "street outside the company", "small neighbourhood cafe". If the story says apartment/home, show a private residential interior with the correct room and furniture; include a properly furnished dining room or kitchen with a full-height dining table, several chairs, plates, bowls, cutlery, cups and food props whenever a meal is mentioned; include sofa, coffee table and shelves in a living room, and bed, bedside tables, lamps and wardrobe in a bedroom. Never show a shop, market, village street or generic public hall. If the story says company/job/interview/work, place it inside a believable company office with reception desk, company signage, glass meeting rooms, workstations, proper office desks, adjustable office chairs, computers with monitors, keyboards, desk lamps, filing cabinets and professional staff; use the street only when the scene explicitly happens outside. For office meetings or meals, include a conference table and suitable chairs. Every scene must specify its own exact location and physical set. Scenes at the same address should preserve recognizable layout and furnishings; different addresses must look visibly different. Never reuse one generic backdrop for every scene.
shot: choose wide, medium, close-up, over-shoulder, low-angle, tracking, or overhead.
action: describe a physical event with interaction, not merely standing or walking. Include cause and reaction. If a character eats any food, explicitly use action "eat food" and blocking action "eat food"; show them holding food or a utensil, bringing it to their mouth, taking a bite, chewing with visible jaw/head movement, swallowing and repeating naturally. Include the actual food, tableware and dining surface. Apply this to all foods and cuisines, including rice, bread, noodles, fruit, vegetables, meat, snacks, desserts and soup. Never substitute idle standing, talking or waving for eating. For drinking, use action "drink" and show a cup or bottle lifted to the mouth.
participants: array of character names present in this scene.
blocking: array of objects {character,position,action}; position is left, center, right, foreground, or background. Give each present character a distinct position and a specific action. Characters should interact with props and each other.
dialogue: object {character,line} for one speaking character. Use a short line in ${language}.
effects: array chosen from water-splash, dust-puff, sparkles, confetti, leaves, bubbles, none when suitable.
seconds: 5 or 6.
The scenes must form a connected mini-film with a hook, escalation, payoff and ending. Write an original mini screenplay, not a sequence of generic image captions. Give every character a stable personality expressed through word choice, humour, confidence, nervous habits, decisions and reactions; keep behaviour consistent from scene to scene. Let characters make choices and respond to each other with natural short dialogue and visible emotional acting. Make physical actions literal and stageable: if someone says "sit on the chair", the character must be assigned action "sit on chair", the scene environment must explicitly include a chair, and the blocking must place that character directly in front of the chair. Do not substitute standing, talking or gesturing for sitting. When a character eats, assign the literal action "eat food" in both scene.action and that character blocking.action; describe the exact food, utensil or hand-held bite, dining table, plate or bowl, and a natural sequence of lifting food, biting, chewing and swallowing. Do not assign "talk" or "idle" to a character who is eating. When someone drinks, use action "drink" and show the cup or bottle at their mouth. Likewise, when a character opens a door, picks up an object, uses a desk, enters a room or shakes hands, describe the object and the matching physical action in the scene. Give the story a clear beginning, middle and ending. Use varied camera shots and locations. High-end feature-animation 3D cartoon art direction with highly detailed believable locations: describe each scene background as a complete physical place with foreground, middle ground and distant background; real architectural proportions, layered facades, window frames, doors, roofs, balconies, pavement, road markings, vegetation, furniture and small story props where appropriate. Use tactile material descriptions (paint, brick, wood grain, stone, glass, fabric, soil, leaves, water), natural daylight or motivated interior lighting, contact shadows, ambient occlusion, atmospheric perspective and cinematic depth of field. Backgrounds must be rich, specific and visually interesting, not empty gradients or a few primitive shapes. Characters remain expressive and stylized 3D animated-film quality. Avoid static lineup shots. Do not copy existing copyrighted characters or shows. Keep family friendly.
All JSON strings must be correctly escaped; use double quotes and no trailing commas.`;
   const user=`Create a cinematic 3D cartoon mini-film from this idea. Keep it visually exciting and easy to animate.\nIDEA: ${prompt}`;
   let result=null,lastError=null;
   for(let attempt=0;attempt<2;attempt++){
    const out=await env.AI.run(MODEL,{messages:[
      {role:"system",content:system},
      {role:"user",content:attempt?user+" Make the JSON shorter but keep all required fields. Output one valid JSON object.":user}
    ],
      response_format:{type:"json_object"},
      chat_template_kwargs:{enable_thinking:false,clear_thinking:true},
      max_completion_tokens:5000,
      temperature:attempt?.1:.25
    });
    try{result=validate(parseJson(modelText(out)),count);break;}
    catch(e){lastError=e;}
   }
   if(!result)throw new Error("The director could not complete the structured film plan. "+(lastError?.message||"Try again."));
   return json(result,200,cors(origin));
  }catch(e){return json({error:e.message||"Story generation failed"},502,cors(origin));}
 }
};
