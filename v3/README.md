# Hasnx AI Vid V3 — Foundation

This is a separate V3 development area. The existing V2 website and root files remain untouched.

## Open locally / publish preview
The V3 files live in the `v3/` folder. GitHub Pages can serve the preview at:
`https://hasnaindigital.github.io/hasnx-ai-vid/v3/`

## Current milestone
- Responsive V3 studio interface
- Procedural Three.js multi-character stage
- Add-character cast control
- Animated idle character previews
- Starter storyboard beats
- V2 backup link

## Honest current limitations
This is a foundation prototype, not yet a complete AI text-to-video generator. Character previews are procedural placeholders. No generative 3D model API, skeletal motion-capture library, voice assignment, lip-sync, AI story backend, or final video export is connected yet.

## Planned architecture
1. Story planner: multilingual story and structured scene JSON.
2. Character creator: prompt-to-character generation, identity profile and reusable GLB assets.
3. Scene director: cast placement, props, blocking, shot list and continuity.
4. Animation: rigged GLB characters, reusable clips, locomotion, gestures, facial expressions and interactions.
5. Dialogue: per-character lines, voice assignment, timing and lip-sync.
6. Renderer: browser preview, audio mixing, subtitles and WebM export.

Character count is logically unbounded in the project data model; simultaneous rendering will use performance-aware limits, level of detail and scene loading based on device capability.

## Tech
HTML, CSS, JavaScript, Three.js via jsDelivr. No paid API keys are required for this foundation preview.