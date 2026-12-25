# UNIBUDS — Interactive 3D Tabletop WebAR Brochure

A mobile-first **WebAR Image Tracking** experience built with pure **HTML5, CSS3, Vanilla ES Modules, Three.js (`0.160.0`), and MindAR.js (`1.2.5`)** — **zero bundler required** and ready for instant HTTPS deployment.

Point your smartphone camera at the printed **UNIBUDS** poster (or display it on a laptop screen) to watch a Blender-sculpted 3D **UNIBUDS** pebble charging case plant directly onto the page, hinge open its glossy smoked-black lid, pulse its 4 cyan battery LEDs, and ripple coral-orange 3D soundwave ribbons behind it—with true front, side, and top-down parallax as you move your phone around!

---

## What's Already Built & Ready Out of the Box
- **`assets/product.glb`** — Exterior-only Blender-sculpted UNIBUDS 3D model (matte charcoal pebble case with front thumb notch, hollow concave glossy smoked dome lid, 4 individually animated cyan battery LEDs, pairing button, and two glossy piano-black bean earbuds with matte silicone ear-tips nestled inside deep contoured wells).
- **`assets/unibuds-poster.jpg`** — Your UNIBUDS poster artwork, used both for **3D Preview Mode**'s virtual tabletop card and for Live AR tracking.
- **`assets/targets.mind`** — Pre-compiled MindAR image target generated directly from `assets/unibuds-poster.jpg` so **Start AR Camera** works immediately without extra setup!

---

## Key Features
- **Video-Inspired Clean Recording Viewport:** Minimalist top bar (`Home`, status pill, `Reset`, `3D Preview`) + bright **cyan circular ring with animated orbiting dots** while scanning. Controls stay neatly tucked inside a compact bottom-right **`Highlights & Controls`** pill for ultra-clean TikTok or classroom screen recordings.
- **Stationary Tabletop Anchoring (True Parallax):** The case stays planted flat on the brochure with auto-spin **off** by default—move closer, pan left/right, or tilt overhead just like a real physical object on the table.
- **Living Ambient Animations:**
  - Smooth clamshell lid hinge opening (`0° → 80°`).
  - Sequential breathing pulse across the 4 cyan LED battery dots.
  - 5 flowing **3D coral-orange soundwave ribbons** echoing the poster artwork.
- **Collapsible Highlights & Controls Drawer:**
  - Travel feature cards: *Real-Time Two-Way*, *Share-a-Bud Mode* (automatically floats both earbuds out!), *50+ Languages*, and *24h Charging Case*.
  - Interactive toggles: `Float Buds / Dock Buds`, `Close Lid / Open Lid`, `Spin: Off / On`, and `Replay`.
- **3D Preview Mode (`?mode=preview`):** Test or present anywhere without the printed brochure—renders UNIBUDS planted right on top of the virtual poster with smooth `OrbitControls`.

---

## Quick Deploy Over HTTPS (Required for Smartphone Cameras)
1. **Netlify Drop (Fastest):** Drag and drop the `webar-brochure` folder onto https://app.netlify.com/drop to get an instant live `https://` link.
2. **GitHub Pages:** Upload all files to a GitHub repo and enable **Settings → Pages → `main` / `(root)`**.
3. **Vercel:** Import the repo with framework preset **Other** (no build command).

---

## Updating the Brochure Target or 3D Model Later
- **Swap brochure photo:** Compile a new image at https://hiukim.github.io/mind-ar-js-doc/tools/compile/, download `targets.mind`, and overwrite `assets/targets.mind` (optionally update `assets/unibuds-poster.jpg` so 3D Preview matches).
- **Swap 3D model:** Replace `assets/product.glb` with any `.glb` model under ~5–10 MB. If named `CaseLidPivot`, `EarbudLeft`, `EarbudRight`, and `Led1`–`Led4`, all lid, earbud, and LED animations bind automatically!
