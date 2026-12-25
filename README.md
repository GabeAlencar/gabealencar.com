# gabealencar.com

Personal homepage and portfolio for Gabe Alencar. Plain HTML, CSS and JavaScript with no build step, served by GitHub Pages.

The site has separate pages (Home, Projects, Experience, Resume, About, Contact) in one `index.html`. Each page has its own address, like gabealencar.com/#projects, so links and the back button work. The small script at the end of `index.html` shows the page that matches the address.

- `index.html`: all page content
- `styles.css`: styling
- `bg.js`: the background animation (a close-up of a silicon die with three layers of metal wiring and moving signals) drawn with three.js. It holds still under reduced-motion settings and falls back to a plain grid without WebGL.
- `vendor/three.min.js`: three.js r128, MIT licensed (license in `vendor/three-LICENSE.txt`)
- `images/`: project photos and the logo
- `fonts/`: CMU Serif (Computer Modern), used on the Resume page, under the SIL Open Font License (`fonts/CMU-Serif-OFL.txt`)
- `CNAME`: serves the site at gabealencar.com

## Preview locally

Run `python3 -m http.server` in this folder and open http://localhost:8000.
