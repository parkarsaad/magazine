# SXN, the digital magazine

Version 2.0. The release notes are on `pages/whats-new.html`, written from `NOTES` in `build.py`.

A static site. No frameworks and no dependencies.

## Edit
1. Change the words in `data/site.json` (add email, GitHub or LinkedIn there to show them).
2. Run `python3 build.py`. It rewrites the HTML pages and the search index.
3. Commit everything.

Do not edit the generated `.html` files by hand; the next build replaces them.

## Preview and publish
`python3 -m http.server`, then open http://localhost:8000.
GitHub Pages: Settings > Pages > Deploy from a branch > `main`, root.

The artwork on the site is illustration and simulation, not project data.

## Game
Source is `src/game.js`, `src/cars.js`, `src/maps.js` and `src/damage.js` (dents and repair). After changing it, rebuild `js/game.bundle.js`:
`npm i three esbuild && npx esbuild src/game.js --bundle --minify --format=iife --legal-comments=eof --outfile=js/game.bundle.js`

Missions and unlockable paints are in `src/missions.js`. `sitemap.xml` and the page tags come from `build.py`; link preview images are in `assets/share/`.
It uses three.js (MIT, see `js/LICENSE-three.txt`).
Fonts: Bricolage Grotesque and Newsreader (licences in `assets/fonts`).

Phones and tablets get an app-style layout (tab bar, bottom sheets) from `css/app.css` and `js/app.js`; `manifest.webmanifest` and `assets/icons/` allow Add to Home Screen.

The 2.0 front page and page styles are in `css/v2.css`; its looping video is `assets/film/hero.mp4`.
