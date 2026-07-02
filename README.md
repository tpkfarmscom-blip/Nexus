# Mundus Novus

*A living 3D ecosystem for WordPress.*

Visitors click a glowing **Orb**, choose their language, receive a **Seed** (the
"lagniappe" gift), hatch it into a **Nexus**, customize it with colors, textures,
and materials — the sound of the world shifting with every hue — and submit it
to become a permanent part of an infinite, growing **membrane** positioned by a
Fibonacci sphere.

---

## The Laws

This universe is governed by laws, not effects. They live in one place — the
`LAWS` constant in `assets/js/app.js`, mirrored in `radius_for_count()` in
`mundus-novus.php` — and everything derives from them:

1. **The Law of Placement.** Every soul sits at the golden angle
   (`π(3 − √5)`) on a Fibonacci sphere: maximally even distribution, no two
   ever colliding, no matter how many arrive.
2. **The Law of Growth.** The membrane is a recursive fractal. Shell 0 holds
   144 souls (a Fibonacci number) at radius 12. Each next shell is φ times
   wider and holds φ² times more — capacity follows surface area — so the
   organism grows forever without crowding. The server and the client compute
   the same shells from the same law.
3. **The Law of Breath.** One frequency (0.22 Hz) animates every living
   thing — Orb, Seed, nucleus, membrane, and even the audio drone, which
   swells and recedes on the same rhythm through a shared LFO. The world
   inhales as one body.
4. **The Law of Voice.** Color *is* sound: hue maps onto two octaves above
   the 110 Hz root tone, so every palette a visitor chooses is also a chord,
   and the celebration arpeggio rises from the root of their own color.
5. **The Law of Memory.** Every visitor is remembered (localStorage, cookie,
   and the `wp_mn_visitors` table); every creation is preserved forever in
   `wp_mn_nexus`; the universe's own state persists in `wp_mn_state`.
6. **The Law of Healing.** If any GLB fails to arrive, procedural geometry
   grows in its place — the journey can never break, only adapt.

## What's in this repository

| File | Purpose |
| --- | --- |
| `mundus-novus.php` | Main plugin: activation, database tables, REST API, shortcode, admin moderation dashboard, asset enqueuing |
| `assets/js/app.js` | The 3D engine: Three.js scene, Orb → Seed → Hatch → Customize → Submit journey, membrane rendering, Web Audio color-to-sound engine |
| `assets/css/style.css` | Overlay UI: glassmorphism panels, language selection, color tool, celebration, responsive + reduced-motion support |
| `uninstall.php` | Cleanly removes tables and options when the plugin is deleted |
| `htaccess-caching.txt` | Optional Apache/SiteGround caching rules (copy into your root `.htaccess`) |

All 3D assets (GLB models, Orb image) load from their canonical URLs on
`thepkfarms.com` — nothing needs to be uploaded. Three.js r128 and GSAP 3.12.2
load from CDN. If a GLB fails to load, the engine falls back to procedural
geometry (icosahedron Orb, sphere-half egg, octahedron Nexus) so the journey
never breaks.

## Installation

1. Create a folder named `mundus-novus` containing:
   ```
   mundus-novus/
   ├── mundus-novus.php
   ├── uninstall.php
   └── assets/
       ├── js/app.js
       └── css/style.css
   ```
2. Zip the folder and upload it via **Plugins → Add New → Upload Plugin**,
   or copy the folder into `wp-content/plugins/` over SFTP / SiteGround File Manager.
3. Click **Activate**.

## Activation does three things

1. Creates three custom tables: `wp_mn_nexus`, `wp_mn_visitors`, `wp_mn_state`.
2. Seeds the universe state (total Nexuses, current membrane radius).
3. Publishes a page called **Mundus Novus** (`/mundus-novus/`) containing the
   `[mundus_novus_canvas]` shortcode. You can also place the shortcode on any
   page — ideally one with a full-width / blank template.

## The admin panel

**WP Admin → Mundus Novus** shows:

- Live stats: total Nexuses, membrane population, pending submissions, visitors, membrane radius.
- **Auto-approve toggle** — checked by default so submissions land on the
  membrane instantly. Uncheck it to hold every new Nexus for review.
- A moderation table with **Approve / Reject / Delete** for every submission,
  filterable by status. Approving or rejecting recalculates the membrane radius.

## REST API

All under `/wp-json/mn/v1/`. Write endpoints require the `X-WP-Nonce` header
(injected automatically for the front-end via `wp_localize_script`).

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/membrane` | GET | All approved Nexuses + current radius |
| `/state` | GET | Universe state (totals, radius, next index) |
| `/nexus` | POST | Submit a new Nexus (nonce-protected, rate-limited) |
| `/visitor` | POST | Track a visitor's language and visit count (nonce-protected) |

## SiteGround configuration

1. **Speed Optimizer (SG Optimizer):**
   - Exclude the Mundus Novus page from HTML caching — the REST nonce is
     refreshed per page load, and a stale cached nonce (>12h) would block
     submissions. Under **Speed Optimizer → Caching → Exclude URLs**, add
     `/mundus-novus/`.
   - Do **not** enable "Combine JavaScript" / "Defer" for this page; Three.js
     and GSAP must load before `app.js`. Exclude the `mn-three`,
     `mn-gltf-loader`, `mn-gsap`, and `mn-app` handles if you keep JS
     optimization on.
2. **Dynamic cache and the REST API:** SiteGround does not cache `wp-json` by
   default; the rules in `htaccess-caching.txt` add belt-and-suspenders
   `no-cache` headers plus long-cache headers for the GLB/PNG assets. Append
   that block below `# END WordPress` in your root `.htaccess`.
3. **PHP version:** 7.4+ (8.x recommended).

## Accessibility

- The 3D interactions have a mirrored, focusable **action button**
  ("Touch the Orb" / "Touch the Seed") for keyboard and screen-reader users.
- A polite `aria-live` region narrates each stage of the journey.
- All controls are native buttons/inputs with labels and radiogroup semantics.
- `prefers-reduced-motion` shortens every animation.

## Performance notes

- Pixel ratio is capped (1.5 on mobile, 2 on desktop) for 60/30 FPS targets.
- Particles use `BufferGeometry` with typed-array velocities.
- The heavy 3D stack only enqueues on pages that render the shortcode.
- GLB assets load lazily and independently; the experience starts immediately
  with procedural stand-ins that are swapped in place when models arrive.
