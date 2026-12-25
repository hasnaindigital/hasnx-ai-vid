const MODEL = "@cf/zai-org/glm-4.7-flash";

const cors = (origin) => ({
  "Access-Control-Allow-Origin": origin || "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8"
});

function json(data,status,headers){
  return new Response(JSON.stringify(data),{status,headers});
}

// Cloudflare models can return text in several response shapes.
function getModelText(value){
  if(typeof value==="string") return value;
  if(Array.isArray(value)) return value.map(getModelText).filter(Boolean).join("\n");
  if(!value || typeof value!=="object") return "";
  const direct=value.response ?? value.result ?? value.output_text ??
    value.generated_text ?? value.text ?? value.content;
  if(direct!==undefined && direct!==value) return getModelText(direct);
  const message=value.choices?.[0]?.message;
  if(message) return getModelText(message.content ?? message);
  if(value.message) return getModelText(value.message.content ?? value.message);
  if(value.completion) return getModelText(value.completion);
  return "";
}

// Extract the first complete JSON object, even if the model adds prose or fences.
function extractJsonObject(text){
  let raw=String(text||"").trim()
    .replace(/^\uFEFF/,"")
    .replace(/^```(?:json)?\s*/i,"")
    .replace(/\s*```$/,"")
    .trim();

  const start=raw.indexOf("{");
  if(start<0) throw new Error("The AI did not return a JSON story.");
  let depth=0, inString=false, escaped=false, end=-1;
  for(let i=start;i<raw.length;i++){
    const ch=raw[i];
    if(inString){
      if(escaped) escaped=false;
      else if(ch==="\\\\") escaped=true;
      else if(ch==='"') inString=false;
      continue;
    }
    if(ch==='"'){inString=true;continue;}
    if(ch==="{") depth++;
    if(ch==="}"){
      depth--;
      if(depth===0){end=i+1;break;}
    }
  }
  if(end<0) throw new Error("The AI story JSON was incomplete.");
  let candidate=raw.slice(start,end).replace(/,\s*([}\]])/g,"$1");
  return JSON.parse(candidate);
}

function validateStory(parsed,count){
  if(!parsed || typeof parsed.story!=="string" || !parsed.story.trim() || !Array.isArray(parsed.scenes) || !parsed.scenes.length){
    throw new Error("The AI response was missing story scenes.");
  }
  const scenes=parsed.scenes.slice(0,count).map((s)=>({
    title:String(s?.title||"Story moment").slice(0,90),
    text:String(s?.text||s?.description||"").slice(0,260),
    seconds:5
  })).filter(s=>s.text);
  if(!scenes.length) throw new Error("The AI story did not contain any usable scenes.");
  return {story:parsed.story.trim().slice(0,5000),scenes};
}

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

   const system=`You are the story director for Hasnx AI Vid, a family-friendly 3D cartoon short-video studio.
Return one valid JSON object only. Do not use Markdown, code fences, explanations, or text before or after the JSON.
The object must have exactly these top-level keys:
"story": a concise narration in ${language}.
"scenes": an array of exactly ${count} objects. Every scene object has "title" (string), "text" (one short sentence, string), and "seconds" (number 5).
Use double quotes for all JSON keys and string values. Escape quotation marks inside strings. Do not include trailing commas.
Keep the same characters and visual continuity. Give characters clear actions and reactions. Make the setting fit the user's prompt.
Keep it family-friendly and avoid graphic violence or adult themes. Visual style: ${style}.`;

   const user=`Create a cartoon story from this idea. The response must be complete JSON and must fit within the output limit.\nSTORY IDEA: ${prompt}`;
   let parsed=null,lastError=null;

   // Retry once with a stricter, shorter request if the model produces malformed output.
   for(let attempt=0;attempt<2;attempt++){
    const response=await env.AI.run(MODEL,{
      messages:[
        {role:"system",content:system},
        {role:"user",content:attempt===0?user:user+" Return a shorter story. Output JSON only, with no extra text."}
      ],
      max_tokens:attempt===0?1800:2200,
      temperature:attempt===0?.35:.1
    });
    try{
      const text=getModelText(response);
      parsed=validateStory(extractJsonObject(text),count);
      break;
    }catch(error){lastError=error;}
   }
   if(!parsed)throw new Error("The story model could not produce valid structured output after retry. "+(lastError?.message||"Please try again."));
   return json(parsed,200,cors(origin));
  }catch(error){
   return json({error:error.message||"Story generation failed"},502,cors(origin));
  }
 }
};
