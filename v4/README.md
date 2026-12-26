# Hasnx AI Vid V4 — World Journey Studio

V4 is a separate development build. V3 remains untouched.

## Product direction
Turn a natural-language prompt into a connected sequence of locations, transport, actions, characters and camera shots. Example journeys:
- Drive from a neighbourhood to a beach.
- Travel through an airport, board an aircraft and arrive in Dubai.
- Explore a city with connected streets, buildings and transport.

## Current foundation
- Separate V4 interface and Three.js scene renderer.
- Journey planner with local fallback templates for driving, beaches, airports, flights and Dubai/city scenes.
- Storyboard cards with per-scene environment previews.
- Initial environment builders for roads, beach, airport, aircraft and a stylised Dubai skyline.
- Rigged GLB/GLTF character import with detected animation clips.
- Browser WebM capture of the current preview stage.

## Important limits — this is not yet a finished AI video generator
- The current planner uses local rules unless a V4 Cloudflare endpoint is configured.
- The V4 endpoint expected by the frontend is `/api/v4/plan`. It is not deployed by this repository change.
- Current environment and vehicle meshes are prototype stand-ins, not production-grade licensed asset packs.
- A rigged GLB character must be supplied by the user; a normal photo is not converted into a 3D character.
- Character-to-vehicle interaction, boarding, driving, walking, facial acting, lip sync, real-world map accuracy, multi-shot film rendering and final audio mixing are not implemented yet.
- Export currently captures the active 3D stage only, not a fully rendered multi-scene film.

## Performance
Designed with conservative WebGL settings for low-end integrated graphics. Large GLB models may still be slow or exceed available memory.

## Next engineering milestones
1. Deploy and test the dedicated V4 Cloudflare journey-planning endpoint.
2. Replace prototype props/environments with curated, properly licensed rigged assets and PBR environments.
3. Add character placement, retargetable animation clips, and vehicle/aircraft interaction states.
4. Add real scene timeline rendering, camera choreography, sound and narration mixing.
5. Add accurate location/landmark asset packs and project save/load.
6. Test on low-end hardware and only then decide whether V4 is ready for public beta.

Never describe the current build as producing unlimited, photorealistic AI videos.
