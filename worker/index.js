const MODEL = "@cf/zai-org/glm-4.7-flash";
const cors = (origin) => ({
  "Access-Control-Allow-Origin": origin || "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8"
});
function json(data,status,headers){return new Response(JSON.stringify(data),{status,headers})}
export default {
 async fetch(request,env){
  const origin=request.headers.get("Origin")||"*";
  if(request.method==="OPTIONS")return new Response(null,{headers:cors(origin)});
  const url=new URL(request.url);
  if(url.pathname==="/api/health")return json({ok:true,service:"Hasnx AI Vid API"},200,cors(origin));
  if(url.pathname!=="/api/story")return json({error:"Not found"},404,cors(origin));
  if(request.method!=="POST")return json({error:"Method not allowed"},405,cors(origin));
  if(!env.AI)return json({error:"Cloudflare AI binding is missing. Add an AI binding named AI."},500,cors(origin));
  try{
   const body=await request.json();
   const prompt=String(body.prompt||"").slice(0,1200);
   const language=String(body.language||"English").slice(0,40);
   const count=Math.max(3,Math.min(5,Number(body.sceneCount)||4));
   const style=String(body.style||"bright").slice(0,30);
   if(!prompt.trim())return json({error:"A story prompt is required."},400,cors(origin));
   const system=`You are the story director for Hasnx AI Vid, a family-friendly 3D cartoon short-video studio. Return ONLY valid JSON with keys "story" and "scenes". "story" is a concise narration in ${language}. "scenes" is an array of exactly ${count} objects with keys "title", "text", "seconds". Each text is one short sentence suitable for subtitles and narration. seconds must be 5. Keep the same main character and visual continuity. No markdown fences. Avoid violence, frightening details, or adult themes. Style: ${style}.`;
   const response=await env.AI.run(MODEL,{messages:[{role:"system",content:system},{role:"user",content:prompt}],max_tokens:1100,temperature:.75});
   // Normalize common Cloudflare AI response shapes before parsing.
   let raw=response?.response ?? response?.result ?? response?.output_text ?? response?.choices?.[0]?.message?.content ?? response;
   if(raw && typeof raw==="object" && !Array.isArray(raw)){
    raw=raw.text ?? raw.content ?? raw.generated_text ?? JSON.stringify(raw);
   }
   raw=String(raw||"").trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"").trim();
   // Some models wrap the JSON in a short introduction or trailing text.
   const first=raw.indexOf("{");
   const last=raw.lastIndexOf("}");
   if(first>=0 && last>first)raw=raw.slice(first,last+1);
   let parsed;
   try{parsed=JSON.parse(raw)}
   catch{throw new Error("The AI response was not valid JSON. Please try again.")}
   if(!parsed.story||!Array.isArray(parsed.scenes))throw new Error("The AI response was missing story scenes.");
   parsed.scenes=parsed.scenes.slice(0,count).map((s)=>({title:String(s.title||"Story moment").slice(0,90),text:String(s.text||"").slice(0,220),seconds:5}));
   return json(parsed,200,cors(origin));
  }catch(error){return json({error:error.message||"Story generation failed"},502,cors(origin))}
 }
};