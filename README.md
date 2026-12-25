# Hasnx AI Vid V2 — starter build

A fresh, modular browser-based 3D cartoon studio.

## What works in this build
- Responsive creator interface
- Procedural Three.js cartoon character and scene props
- AI story + scene generation through Cloudflare Workers AI
- Sample mode if the AI endpoint is not configured
- Browser speech narration (device voices)
- Scene selection and playback
- WebM video export from the rendered 3D preview

## Important limitation
This is a **procedural 3D cartoon animation studio**, not a text-to-video diffusion model. The AI creates the story and scene plan; Three.js renders reusable 3D characters and environments. It does not yet generate unique 3D meshes, lip-sync, or cinematic AI video footage. WebM export records the visual canvas; browser speech synthesis is preview narration and is not mixed into the exported video yet.

## 1. Deploy the frontend
Upload `index.html` and the `src` folder to a GitHub Pages repository (or any static host).

## 2. Deploy the AI Worker
In Cloudflare:
1. Create a Worker named `hasnx-ai-vid-api`.
2. Paste `worker/index.js` into the Worker editor, or deploy with Wrangler.
3. Add a Workers AI binding named `AI` pointing to Workers AI.
4. Deploy. The Worker uses `@cf/zai-org/glm-4.7-flash`, which Cloudflare currently lists among models available on the Free plan.
5. Test `https://YOUR-WORKER.workers.dev/api/health`.

Cloudflare Workers AI currently includes a free allocation of 10,000 Neurons/day; usage beyond the free allocation may require a paid plan. Check the current dashboard and model limits before public launch.

## 3. Connect frontend to Worker
Open the deployed frontend, then in browser developer console run:

```js
localStorage.setItem("hasnx_api_base", "https://YOUR-WORKER.workers.dev");
location.reload();
```

Do not put Cloudflare account secrets or API tokens in frontend code. The Worker binding keeps inference credentials server-side.

## 4. Run locally
Because the app uses ES modules, serve the folder with a local static server. Opening `index.html` directly with `file://` may block imports.

## Next milestones
1. Add a proper character library and saved character identity.
2. Add camera choreography, multiple character rigs, and scene-specific environments.
3. Generate downloadable narration audio and mix it into WebM.
4. Add a render queue and project save/load.
5. Add optional AI image assets and a real 3D asset pipeline.
6. Add MP4 conversion only through a suitable server-side renderer or local FFmpeg workflow.

## Project structure

```text
hasnx-ai-vid-v2/
  index.html
  src/
    app.js
  worker/
    index.js
  wrangler.toml
  README.md
```
