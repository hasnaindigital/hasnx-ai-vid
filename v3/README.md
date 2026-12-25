# Hasnx AI Vid V3 — Development

V3 is being built on the isolated `v3-dev` branch. The V2 production site remains on `main` and is not changed by V3 commits.

## Current character-workshop milestone
- Responsive V3 studio interface and Three.js stage.
- Add as many character records as the project needs.
- Create character profiles with a name, description, role and outfit color.
- Optional PNG/JPG/WebP reference image upload (up to 5 MB).
- Uploaded reference picture appears on the character card; in this prototype it is a visual reference only, not an automatic 3D reconstruction.
- Procedural 3D placeholder actors are created for each cast member.
- Starter storyboard and preview controls.

## Honest limitations
This is an early browser prototype, not yet a complete text-to-video generator. Character meshes are procedural placeholders; prompts and reference pictures do not yet generate production-quality 3D assets. The preview animation is basic idle motion. AI story generation, scene-specific actions, rigged GLB assets, voice casting, lip-sync, audio mixing, subtitles and final video export remain to be implemented.

The character data model can hold an unbounded cast. The number of characters simultaneously rendered is limited by the user's device, so the eventual renderer must use level-of-detail, culling and scene-by-scene loading.

## Planned architecture
1. **Story planner** — multilingual story outline, character bible, dialogue and structured scene JSON.
2. **Character generation** — prompt + optional image reference, generated original 3D asset, reusable identity profile and GLB export.
3. **Scene director** — locations, props, cast blocking, continuity and shot list.
4. **Animation** — rigged GLB characters, locomotion, gestures, facial expressions and interactions.
5. **Dialogue** — per-character voices, language selection, timing, subtitles and lip-sync.
6. **Renderer** — camera cuts, lighting, audio mix and downloadable WebM/MP4 where supported.

## Tech foundation
HTML, CSS, JavaScript and Three.js via jsDelivr. No paid API keys are needed for this prototype. A real text-to-3D generation model and video rendering pipeline still need to be selected and integrated.

## Preview and deployment
The V3 files are on the `v3-dev` branch, not the GitHub Pages production branch. Do not switch Pages to `v3-dev`, because that would replace the V2 site. V3 should be tested separately and only deployed to a separate repository or deployment target when ready.
