# HASNX AI VID V5 — PRODUCT & DEVELOPMENT DOCUMENT

**Release:** V5.0.0 preview  
**Route:** `/v5/`  
**Status:** Published story-planning preview; video rendering not enabled.

## Product vision
A prompt-first animated-film creation studio. The creator describes a story in natural language. The system should automatically invent and maintain a cast, design the world, divide the story into connected shots, generate the shots, and assemble a finished video.

## Current working scope
1. Prompt intake and visual/language settings.
2. Story Director request to the existing Cloudflare Worker.
3. Automatic character roster and appearance descriptions.
4. Connected scene plan with environments, actions, shot directions and duration.
5. Character/scene review UI.
6. JSON production-plan export.
7. Responsive layout for phone and laptop.

## Not included in V5.0.0 preview
- Actual AI-generated video clips.
- Rigged editable 3D character assets.
- Guaranteed identity consistency in generated footage.
- Voice acting, lip sync, music, or final timeline rendering.

The V5 preview explicitly communicates these limitations and does not pretend a storyboard is a finished video.

## Rendering architecture for a later release
- Keep provider credentials on a server-side Worker or backend.
- Create a character bible and approved reference images.
- Generate each shot with a supported image/reference-to-video endpoint.
- Pass consistent reference images and locked character descriptions across shots.
- Store job IDs and poll completion without duplicate submissions.
- Assemble clips, audio, captions and transitions server-side.
- Check provider pricing and free-use eligibility before every job; never submit paid jobs without explicit approval.
- Never expose secrets in GitHub Pages frontend code.

## Safety, privacy and cost
- Family-friendly original stories only.
- No secret/API token in public files.
- No paid video generation enabled in this release.
- User prompts are sent to the Hasnx Worker for planning.
- Do not promise unlimited free generation.

## Test checklist
- [ ] Open on Android/iPhone browser.
- [ ] Open on desktop browser.
- [ ] Generate a story plan.
- [ ] Confirm cast is automatically populated.
- [ ] Confirm scenes form a connected sequence.
- [ ] Export JSON.
- [ ] Confirm V3 and V4 routes still work.
