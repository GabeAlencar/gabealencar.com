# gabealencar.com

Personal homepage and portfolio for Gabe Alencar. Plain HTML, CSS and JavaScript with no build step, served by GitHub Pages.

The site has separate pages (Home, Projects, Experience, Resume, About, Contact) in one `index.html`. Each page has its own address, like gabealencar.com/#projects, so links and the back button work. The small script at the end of `index.html` shows the page that matches the address.

- `index.html`: all page content
- `styles.css`: styling
- `bg.js` and `bg/`: the background. `bg/wide.webp` and `bg/tall.webp` are still renders of a silicon die close-up, and `bg.js` animates small light pulses along its wires on a 2D canvas (paths in `bg/*.json`). It holds still under reduced-motion settings.
- `tools/`: `scene3d.js` is the three.js scene the renders come from; `node tools/render.js <out> <width> <height> <supersample>` re-renders it offline (needs the npm packages three@0.128, gl and @napi-rs/canvas, and an X display such as xvfb-run).
- `images/`: project photos and the logo
- `resume/alencarResume.pdf`: the downloadable resume (public copy, no phone number)
- `fonts/`: CMU Serif (Computer Modern), used on the Resume page, under the SIL Open Font License (`fonts/CMU-Serif-OFL.txt`)
- `CNAME`: serves the site at gabealencar.com

## Preview locally

Run `python3 -m http.server` in this folder and open http://localhost:8000.
