# Hasnx AI Vid V5 — Story Studio

V5 is a separate, mobile-friendly development track. V3 and V4 remain unchanged.

## Live preview
https://hasnaindigital.github.io/hasnx-ai-vid/v5/

## What works in this release
- Responsive studio UI for phones, tablets and desktop.
- Natural-language story prompt.
- Calls the existing Hasnx Cloudflare Worker `/api/v4/plan` endpoint.
- Automatically creates named characters and a connected multi-scene film blueprint.
- Displays character bible, locations, shot directions and scene actions.
- Exports the production plan as JSON.

## Important: video rendering is not enabled
This release does **not** claim to render a finished video. The connected fal account currently reports no free image/video models, and no paid generation has been authorised. The app therefore does not submit video-generation jobs or spend credits. A real renderer requires a secure server-side provider integration and a supported account/API entitlement. Never put provider API keys in browser JavaScript.

## Deploy
GitHub Pages publishes the `v5/` folder from the main branch. The V5 files are isolated from `v3/` and `v4/`.

## Test
1. Open the live preview on your phone and laptop.
2. Enter a story prompt or tap **Use example prompt**.
3. Tap **Create my film plan**.
4. Check the generated cast and scene sequence.
5. Tap **Export JSON** to save the plan.

If the page does not update immediately after the commit, hard-refresh the browser.