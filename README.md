# SXN, the digital magazine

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
Fonts: Bricolage Grotesque and Newsreader (licences in `assets/fonts`).
