# Riddhi Potdar — Portfolio

A static site built from the Figma file **"Portfolio – Riddhi Potdar" → page "Portfolio site"**. It uses plain HTML, CSS and JS, with no build step and no dependencies.

```
index.html                 Home (Portfolio — Home v2)
work/oslet/index.html      Case study (Project — Oslet)
assets/css/style.css       All styles (desktop = Figma 1440 frame; tablet & mobile adapted)
assets/js/config.js        ← ALL external links live here (email, LinkedIn, Behance, resume, Figma)
assets/js/main.js          Interactions: popup, pan/zoom canvases, draggable pinboard, menu
assets/fonts/              Geist + Fraunces (self-hosted, variable)
assets/img/                Every image exported from Figma (WebP)
```

## Deploy (pick one)

**Vercel:** run `npx vercel` in this folder, or drag the folder into vercel.com/new. Then go to Settings → Domains and add the domain.
**Netlify:** drag the folder onto app.netlify.com/drop. Then go to Domain settings and add the custom domain.
**Cloudflare Pages / GitHub Pages:** upload the folder as-is. There's nothing to build.

Preview it locally with `python3 -m http.server` and open http://localhost:8000.

## Things to fill in

1. **Links:** edit `assets/js/config.js`. Until a link is set, clicking it shows a "Link coming soon" toast.
2. **Hero photo:** in `index.html`, find `polaroid__photo` and put an `<img>` inside (210 × 214 crop).
3. **Pinboard photos:** add an `<img>` inside each `pin-photo__img` (130 × 130 crop).
4. **Designing with AI:** the two `ai__media` blocks are empty placeholders, as they are in Figma.
5. **Other case studies:** Inkwell, Cockpit, Heatmaps and Naternal emails have cards but no pages yet. Copy `work/oslet/` to make a new one, then turn the matching `<article class="case case--soon">` into an `<a class="case" href="work/new-page/index.html">`.

## Interactions

- The brand strip scrolls in a loop and pauses on hover.
- The CRO audits card opens the popup. You can drag the audit canvas, zoom with the scroll wheel or buttons, and use ⤢ for full screen. Esc closes it. `/#audits` links straight to the popup.
- Pinboard photos can be dragged ("Try moving things :)"). Tool icons react on hover ("Try hovering :)").
- On the Oslet page, the canvas can be dragged; Ctrl/⌘ + scroll or the buttons zoom it, and ⤢ goes full screen. Clicking a cover thumbnail zooms the canvas to that page.
- Animations are reduced automatically when the visitor's system asks for reduced motion.
