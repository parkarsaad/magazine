#!/usr/bin/env python3
"""Builds every page from data/site.json.  Run:  python3 build.py"""
import json, html, pathlib
ROOT = pathlib.Path(__file__).parent
S = json.loads((ROOT / "data/site.json").read_text(encoding="utf-8"))
P = S["projects"]
e = html.escape
NAV = [("work","Work"),("profile","Profile"),("journey","Journey"),("research","Research"),("technology","Technology"),("game","Game"),("contact","Contact")]
DISPLAY_NOTE = {"heat":"Illustrative heat field, not project data","park":"Simulated car park. Click a bay to park or leave","keys":"Illustration, not a screenshot","net":"Abstract illustration, not a screenshot"}

def art(p, cls="", note=True):
    cap = f'<figcaption>{DISPLAY_NOTE[p["art"]]}</figcaption>' if note else ""
    return f'<figure class="art {cls}" style="--c:{p["colour"]}"><canvas data-art="{p["art"]}" role="img" aria-label="{e(DISPLAY_NOTE[p["art"]])}"></canvas>{cap}</figure>'

def split(text):
    """Headline words that rise into place; screen readers get the plain text."""
    words = " ".join(f'<span class="w"><span style="--i:{i}">{e(w)}</span></span>' for i,w in enumerate(text.split()))
    return f'<span class="sr">{e(text)}</span><span aria-hidden="true">{words}</span>'

PAGES = []

def page(path, title, desc, body, key="", theme=""):
    r = "../" * path.count("/")
    if path == "404.html": r = "/magazine/"
    nav = "".join(f'<a href="{r}pages/{k}.html"{" aria-current=page" if k==key else ""}>{n}</a>' for k,n in NAV)
    links = "".join(f'<a href="{e(u)}">{n}</a>' for n,u in [("Email","mailto:"+S["email"] if S["email"] else ""),("GitHub",S["github"]),("LinkedIn",S["linkedin"])] if u)
    url = S["url"] + ("" if path == "index.html" else path)
    name = pathlib.Path(path).stem
    img = f"assets/share/{name}.jpg" if (ROOT/f"assets/share/{name}.jpg").exists() else "assets/og.png"
    if path == "404.html":
        share = '<meta name="robots" content="noindex">'
    else:
        PAGES.append(url)
        share = f'''<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="SXN">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary_large_image">'''
    doc = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{S["url"]}{img}">
<meta name="theme-color" content="#e9ebef">
{share}
<link rel="icon" href="{r}assets/logo/sxn.svg">
<link rel="preload" href="{r}assets/fonts/display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{r}css/style.css">
<script>var s=null;try{{s=localStorage.getItem('sxn-still')}}catch(e){{}}if(s==='1'||(s===null&&matchMedia('(prefers-reduced-motion: reduce)').matches))document.documentElement.classList.add('still');document.documentElement.classList.add('js');var t=null;try{{t=localStorage.getItem('sxn-theme')}}catch(e){{}}if(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')</script>
</head>
<body data-root="{r}"{f' style="--accent:{theme}"' if theme else ""}>
<a class="skip" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"></div>
<header class="top">
  <a class="brand" href="{r}index.html" aria-label="SXN home"><img src="{r}assets/logo/sxn.svg" alt="" width="34" height="34"><b>SXN</b></a>
  <nav aria-label="Main">{nav}</nav>
  <button class="tool" data-theme aria-pressed="false">Dark</button>
  <button class="tool" data-search aria-label="Search the site">Search</button>
  <button class="tool burger" aria-expanded="false">Menu</button>
</header>
<main id="main">
{body}
</main>
<footer class="back">
  <p class="giant" aria-hidden="true">SXN</p>
  <div class="cols">
    <p>A personal perspective. A documented journey.</p>
    <nav aria-label="Footer">{nav}</nav>
    <p class="links">{links or "Contact and social links: to be added."}</p>
  </div>
  <div class="fine"><span>© <span data-year>2026</span> SXN. No cookies or analytics.</span>
  <button class="tool" data-still aria-pressed="false">Pause animation</button><a class="tool" href="#main">Back to top</a></div>
</footer>
<dialog class="search"><form method="dialog"><input type="search" placeholder="Search SXN" aria-label="Search"><button class="tool">Close</button></form><div class="results" aria-live="polite"></div></dialog>
<script src="{r}js/search-index.js" defer></script>
<script src="{r}js/art.js" defer></script>
<script src="{r}js/main.js" defer></script>
</body>
</html>
'''
    f = ROOT / path; f.parent.mkdir(exist_ok=True); f.write_text(doc, encoding="utf-8")

def head(title, lede):
    return f'<section class="masthead"><h1 class="huge" data-stretch>{split(title)}</h1><p class="lede rv">{e(lede)}</p></section>'

def spreads():
    out = ""
    for i,p in enumerate(P):
        out += f'''<article class="spread" style="--c:{p["colour"]};--ci:{p["ink"]};--n:{i}">
  <div class="copy"><h3><a href="{{r}}projects/{p["id"]}.html">{e(p["title"])}</a></h3><p class="stand">{e(p["summary"])}</p>
  <a class="btn magnet" href="{{r}}projects/{p["id"]}.html">Read the {e(p["title"])} feature</a></div>
  {art(p)}
</article>'''
    return out

def journey_track():
    return "".join(f'<li class="stop"><span class="num">{i:02}</span><span class="kind">{e(k)}</span><h3>{e(t)}</h3><p>{e(d)}</p></li>' for i,(k,t,d) in enumerate(S["journey"],1))

def marquee():
    names = [p["title"] for p in P]
    row = "".join(f"<span>{e(x)}</span>" for x in names)
    return f'<div class="marquee" aria-label="Projects: {e(", ".join(names))}"><div aria-hidden="true">{row}{row}</div></div>'

def motto():
    return '<section class="beliefs"><p data-stretch>A personal perspective.</p><p data-stretch>A documented journey.</p></section>'

def empty():
    return '<section class="band"><p class="pending rv">No entries published yet.</p></section>'

# ---------- home ----------
toc = "".join(f'<li><a href="projects/{p["id"]}.html"><i style="background:{p["colour"]}"></i>{e(p["title"])}</a></li>' for p in P)
home = f'''<section class="hero">
  <div class="intro">
    <h1 data-stretch>{split("A documented journey")}</h1>
    <p class="lede rv">SXN records one person’s technical work, research, ideas and development.</p>
    <p class="actions rv"><button class="btn magnet" data-open aria-pressed="false">Open the issue</button><a class="btn ghost magnet" href="pages/work.html">See the work</a><a class="btn ghost magnet" href="pages/game.html">Play the game</a><button class="btn ghost magnet" data-film aria-haspopup="dialog">Watch the film</button></p>
  </div>
  <div class="stage">
    <div class="mag">
      <div class="block" aria-hidden="true"></div>
      <div class="inside"><h2>Inside this issue</h2><ol>{toc}</ol><p><a href="pages/journey.html">Journey</a></p><p><a href="pages/game.html">Play Night Run</a></p></div>
      <div class="leaf">
        <button class="front" data-open aria-label="Open or close the magazine">
          <canvas data-art="heat" data-cover></canvas>
          <span class="mast">SXN</span>
          <span class="coverline a"><b>HeatShield AI</b>Inside this issue</span>
          <span class="coverline b"><b>SmartPark</b>TypeStrike, Ziya, Nexus AI</span>
          <span class="coverline c">A documented journey</span>
          <span class="gloss"></span>
        </button>
        <div class="verso" aria-hidden="true"><p>A personal perspective.</p><span>A documented journey.</span></div>
      </div>
    </div>
    <div class="floor" aria-hidden="true"></div>
  </div>
</section>
<dialog class="film" aria-label="The SXN film"><video controls playsinline preload="none" poster="assets/film/poster.jpg" src="assets/film/sxn-film.mp4"></video><form method="dialog"><button class="tool">Close</button></form></dialog>
{marquee()}
<section class="features"><h2 class="title rv">The features</h2>{spreads().replace("{r}","")}</section>
{motto()}
<section class="cta"><h2 class="huge" data-stretch>Start a conversation.</h2><a class="btn magnet" href="pages/contact.html">Get in touch</a></section>'''
page("index.html", "SXN, a documented journey", "A personal perspective. A documented journey.", home)

# ---------- section pages ----------
page("pages/work.html","Work | SXN","Projects on SXN: "+", ".join(p["title"] for p in P)+".", head("Work","Every project, documented.")+f'<section class="features">{spreads().replace("{r}","../")}</section>',"work")

prof = "".join(f'<details class="topic rv"{" open" if i==0 else ""}><summary>{e(t)}</summary><div><p>{e(d)}</p></div></details>' for i,(t,d) in enumerate(S["profile"]))
page("pages/profile.html","Profile | SXN","The person behind the SXN record.", head("Profile","The person behind the record.")+f'<section class="band">{prof}</section>{motto()}',"profile")

track = f'<ol class="timeline"><span class="spine" aria-hidden="true"></span>{journey_track()}</ol>' if S["journey"] else empty()
page("pages/journey.html","Journey | SXN","Milestones on SXN, in order.", head("Journey","Milestones, in order.")+track,"journey")

res = "".join(f'<details class="topic rv"><summary>{e(t)}</summary><div><p>{e(d)}</p></div></details>' for t,d in S["research"])
page("pages/research.html","Research | SXN","Questions, explorations and observations on SXN.", head("Research","Questions, explorations and observations.")+
 (f'<section class="band">{res}</section>' if res else empty())+f'<section class="band wide">{art(P[4])}</section>',"research")

sk = "".join(f'<section class="shelf"><div><h2>{e(t)}</h2><p>{e(d)}</p></div><ul class="keys">'+"".join(f'<li class="rv" style="--i:{j}">{e(x)}</li>' for j,x in enumerate(items))+'</ul></section>' for t,d,items in S["skills"])
page("pages/technology.html","Technology | SXN","Tools learned through use, on SXN.", head("Technology","Tools learned through use.")+(sk or empty()),"technology")

game = '''<section class="arena">
<h1 class="sr">SXN Night Run</h1>
<div id="game">
  <canvas id="view" tabindex="0" aria-label="SXN Night Run, a 3D driving game"></canvas>
  <div class="hud" aria-hidden="true">
    <div class="hl"><b id="score">0</b><span>score</span><span><i id="dist">0.00</i> km</span><span>best <i id="best">0</i></span></div>
    <div class="hr"><span id="lives">●●●</span></div>
    <div class="hb"><div id="dial"><b id="speed">0</b><span>km/h</span></div><div class="bar"><div id="nitro"></div></div><span>nitro</span></div>
  </div>
  <div id="toast" role="status"></div>
  <div class="gbar"><button id="pause">Pause</button><button id="mute">Sound on</button><button id="gfx">Graphics: high</button><button id="cam">View: chase</button><button id="full">Full screen</button></div>
  <div class="pads"><div><button data-hold="left" aria-label="Steer left">◀</button><button data-hold="right" aria-label="Steer right">▶</button></div><div><button data-hold="down">Brake</button><button data-hold="boost">Nitro</button></div></div>
  <div id="garage" hidden><div class="title"><h2>SXN Apex</h2><p id="pname">Cobalt</p></div>
    <div class="dock"><div id="paints" role="group" aria-label="Paint colour"></div><button id="look">Sit inside</button><button id="leave">Back</button></div>
    <p class="hint">Drag to look around</p></div>
  <dialog id="missions" aria-labelledby="mhead"><h2 id="mhead">Missions</h2><p>Finish one to unlock a new paint.</p><ul id="mlist"></ul><form method="dialog"><button>Close</button></form></dialog>
  <div id="panel"><h2 id="ptitle">Night Run</h2><p id="ptext">Weave through traffic, shave past cars to charge your nitro, and hit the yellow ramps. You have three lives.</p>
    <div id="maps" role="group" aria-label="Choose a map"><button data-map="city"><b>City</b><span>Night highway and rain</span></button><button data-map="desert"><b>Desert</b><span>Dunes and sandstorms</span></button><button data-map="mountain"><b>Mountain</b><span>Winding pass and snow</span></button></div>
    <div class="choices"><button id="play" class="btn">Start engine</button><button id="togarage" class="btn ghost">Showroom</button><button id="tomissions" class="btn ghost">Missions</button></div>
    <p class="how">Arrows or WASD to drive. Space for nitro. C changes the view. P to pause. On a phone, use the buttons.</p></div>
</div>
</section>
<noscript><p class="band">The game needs JavaScript.</p></noscript>
<script src="../js/game.bundle.js" defer></script>'''
page("pages/game.html","Night Run | SXN","A free 3D driving game in your browser, with city, desert and mountain maps.", game,"game")

channels = "".join(f'<a class="channel rv" href="{e(u)}"><b>{n}</b><span>{e(u.replace("mailto:","").replace("https://",""))}</span></a>' for n,u in [("Email","mailto:"+S["email"] if S["email"] else ""),("LinkedIn",S["linkedin"]),("GitHub",S["github"])] if u)
page("pages/contact.html","Contact | SXN","Start a conversation with SXN.", head("Contact","Start a conversation.")+
 (f'<section class="channels">{channels}</section>' if channels else '<section class="band"><p class="pending rv">Email and social links will be listed here.</p></section>'),"contact")

# ---------- project features ----------
for i,p in enumerate(P):
    nxt = P[(i+1)%len(P)]
    body = f'''<section class="feature-head" style="--c:{p["colour"]};--ci:{p["ink"]}">
  <div><h1 data-stretch>{split(p["title"])}</h1><p class="stand rv">{e(p["summary"])}</p></div>{art(p)}
</section>'''
    body += '<section class="band">' + "".join(f'<details class="topic rv"{" open" if j==0 else ""}><summary>{e(s)}</summary><div><p>To be documented.</p></div></details>' for j,s in enumerate(S["sections"])) + "</section>"
    body += f'<a class="next" style="--c:{nxt["colour"]};--ci:{nxt["ink"]}" href="{nxt["id"]}.html"><span>Next feature</span><b data-stretch>{e(nxt["title"])}</b></a>'
    page(f'projects/{p["id"]}.html', f'{p["title"]} | SXN', p["title"]+" on SXN", body, "work", p["colour"])

page("404.html","Page not found | SXN","Page not found", head("This page is missing","It may have moved in the redesign.")+'<section class="band"><a class="btn magnet" href="/magazine/index.html">Go to the cover</a></section>')

# ---------- search index ----------
idx = [[p["title"], f'projects/{p["id"]}.html', p["summary"]] for p in P]
idx += [[t,"pages/profile.html",d] for t,d in S["profile"]]
idx += [[n,f"pages/{k}.html",""] for k,n in NAV]
(ROOT/"js/search-index.js").write_text("window.INDEX="+json.dumps(idx,ensure_ascii=False)+";\n",encoding="utf-8")
(ROOT/"sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+"".join(f"  <url><loc>{u}</loc></url>\n" for u in PAGES)+"</urlset>\n",encoding="utf-8")
print("built")
