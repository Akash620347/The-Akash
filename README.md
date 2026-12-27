# Akash Kumar portfolio

Static site built with Vite, GSAP, Lenis and Three.js.

    npm install
    npm run dev      # local preview
    npm run build    # output in dist/

- `index.html`: all text
- `src/main.js`: scroll choreography, section by section
- `src/stage.js`: the 3D stage (portrait, particles, and the shapes they build)
- `src/style.css`: layout. Rules under `.motion` apply to the animated version; visitors who ask for reduced motion get a plain, readable page
- `public/img/portrait.webp`: the portrait, with a real transparent background

To update the résumé, replace `public/Akash_Kumar_Resume.pdf` and keep the file name.

Vercel detects Vite automatically. Set `SITE_URL` (for example `https://example.com`) if you use a custom domain, so link previews use it.
