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
    on = lambda k: ' aria-current="page"' if (k == key or (k == "home" and path == "index.html")) else ""
    rows = "".join(f'<li><a class="row" href="{r}pages/{k}.html"><i style="--c:{c}"></i>{n}</a></li>' for (k,n),c in zip([x for x in NAV if x[0] not in ("work","game")], ["#ff5a1f","#f4a10d","#7b4dff","#0796b8","#2f9e44"]))
    tabbar = f'''<nav class="tabbar" aria-label="Tabs">
  <a href="{r}index.html"{on("home")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11 12 4l8 7v8.5a.5.5 0 0 1-.5.5H15v-6H9v6H4.5a.5.5 0 0 1-.5-.5z"/></svg><span>Home</span></a>
  <a href="{r}pages/work.html"{on("work")}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="7.5" height="10" rx="2"/><rect x="13" y="4" width="7.5" height="6" rx="2"/><rect x="3.5" y="16" width="7.5" height="4" rx="1.5"/><rect x="13" y="12" width="7.5" height="8" rx="2"/></svg><span>Work</span></a>
  <a href="{r}pages/game.html"{on("game")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8h10a4.5 4.5 0 0 1 4.400 5.400l-.7 3.400a2.2 2.2 0 0 1-3.800 1L15 16H9l-1.9 1.800a2.2 2.2 0 0 1-3.800-1l-.7-3.400A4.500 4.500 0 0 1 7 8zm1 2.500v4m-2-2h4m6-.8h.1m1.800 2h.1"/></svg><span>Play</span></a>
  <button type="button" data-tab="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.500"/><path d="m15.500 15.500 5 5"/></svg><span>Search</span></button>
  <button type="button" data-tab="more" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.600"/><circle cx="12" cy="12" r="1.600"/><circle cx="19" cy="12" r="1.600"/></svg><span>More</span></button>
</nav>
<dialog class="sheet" id="more" aria-label="More">
  <div class="grab"><i></i><h2>More</h2><button class="done" data-close>Done</button></div>
  <div class="scroll">
    <ul class="group">{rows}</ul>
    <ul class="group">
      <li><button type="button" class="row" data-dark role="switch" aria-checked="false"><i style="--c:#4b4f66"></i>Dark mode<em class="switch"></em></button></li>
      <li><button type="button" class="row" data-motion role="switch" aria-checked="true"><i style="--c:#12855f"></i>Animation<em class="switch"></em></button></li>
    </ul>
    <ul class="group"><li><a class="row" href="{r}index.html#film"><i style="--c:#e8202f"></i>Watch the film</a></li>
      <li><button type="button" class="row" data-install><i style="--c:#2436e8"></i>Add to Home Screen</button></li></ul>
    <p class="note" id="install-note" hidden>On iPhone or iPad, open this site in Safari, tap Share, then Add to Home Screen. On Android, open the browser menu and choose Install app or Add to Home screen.</p>
  </div>
</dialog>
<dialog class="sheet" id="peek" aria-labelledby="peek-t">
  <div class="grab"><i></i><h2 class="sr">Project preview</h2><button class="done" data-close>Done</button></div>
  <div class="scroll"><canvas width="800" height="500" aria-hidden="true"></canvas><h3 id="peek-t"></h3><p></p><a class="btn">Open feature</a></div>
</dialog>'''
    doc = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="SXN">
<link rel="apple-touch-icon" href="{r}assets/icons/180.png">
<link rel="manifest" href="{r}manifest.webmanifest">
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
<link rel="stylesheet" href="{r}css/app.css">
<link rel="stylesheet" href="{r}css/v2.css">
<script>var s=null;try{{s=localStorage.getItem('sxn-still')}}catch(e){{}}if(s==='1'||(s===null&&matchMedia('(prefers-reduced-motion: reduce)').matches))document.documentElement.classList.add('still');document.documentElement.classList.add('js');var t=null;try{{t=localStorage.getItem('sxn-theme')}}catch(e){{}}if(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')</script>
</head>
<body data-root="{r}" data-page="{name}"{f' style="--accent:{theme}"' if theme else ""}>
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
    <p>A personal perspective. A documented journey.<br><a href="{r}pages/whats-new.html">Version 2.0</a></p>
    <nav aria-label="Footer">{nav}</nav>
    <p class="links">{links or "Contact and social links: to be added."}</p>
  </div>
  <div class="fine"><span>© <span data-year>2026</span> SXN. No cookies or analytics.</span>
  <button class="tool" data-still aria-pressed="false">Pause animation</button><a class="tool" href="#main">Back to top</a></div>
</footer>
{tabbar}
<dialog class="search" aria-label="Search"><form method="dialog"><input type="search" placeholder="Search SXN" aria-label="Search"><button class="tool">Close</button></form><div class="results" aria-live="polite"></div></dialog>
<script src="{r}js/search-index.js" defer></script>
<script src="{r}js/art.js" defer></script>
<script src="{r}js/main.js" defer></script>
<script src="{r}js/app.js" defer></script>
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
index = "".join(f'<li style="--c:{p["colour"]}"{" class=on" if i==0 else ""}><a href="projects/{p["id"]}.html"><b>{e(p["title"])}</b><span>{e(p["summary"])}</span></a></li>' for i,p in enumerate(P))
previews = "".join(art(p,"on" if i==0 else "") for i,p in enumerate(P))
home = f'''<section class="cine">
  <video muted loop playsinline preload="metadata" poster="assets/film/hero.jpg" src="assets/film/hero.mp4" aria-hidden="true"></video>
  <div class="cine-words">
    <a class="badge" href="pages/whats-new.html">Version 2.0. See what changed</a>
    <h1>{split("A documented journey")}</h1>
    <p>SXN records one person’s technical work, research, ideas and development.</p>
    <p class="cine-actions"><a class="btn magnet" href="pages/game.html">Play Night Run</a><button class="btn ghost magnet" data-film aria-haspopup="dialog">Watch the film</button><a class="btn ghost magnet" href="pages/work.html">See the work</a></p>
  </div>
  <button class="tool cine-pause" type="button" aria-pressed="false">Pause video</button>
</section>
<dialog class="film" aria-label="The SXN film"><video controls playsinline preload="none" poster="assets/film/poster.jpg" src="assets/film/sxn-film.mp4"></video><form method="dialog"><button class="tool">Close</button></form></dialog>
<section class="index" aria-labelledby="index-h"><h2 id="index-h" class="title rv">Inside this issue</h2>
  <div class="index-body"><ul>{index}</ul><div class="previews">{previews}</div></div></section>
<section class="today" aria-labelledby="today-h">
  <h2 id="today-h" class="title rv">Start here</h2>
  <div class="bento">
    <a class="card game rv" href="pages/game.html" style="--bg:url(../assets/icons/card-game.jpg)"><span class="words"><b>Night Run</b><span>Three maps, five paint missions</span></span><span class="pill">Play</span></a>
    <button class="card movie rv" type="button" data-film aria-haspopup="dialog" id="film" style="--bg:url(../assets/icons/card-film.jpg)"><span class="words"><b>The film</b><span>SXN in 54 seconds</span></span><span class="pill">Watch</span></button>
    <a class="card work rv" href="pages/work.html"><span class="dots">{"".join(f'<i style="--c:{p["colour"]}"></i>' for p in P)}</span><span class="words"><b>Five projects</b><span>{", ".join(p["title"] for p in P)}</span></span></a>
    <a class="card me rv" href="pages/profile.html"><span class="words"><b>The record</b><span>One person’s technical work and ideas</span></span></a>
  </div>
</section>
<section class="hero issue">
  <div class="intro"><h2 class="title">The printed cover, without the print</h2><p class="lede rv">Open it to see what is inside.</p>
    <p class="actions rv"><button class="btn magnet" data-open aria-pressed="false">Open the issue</button></p></div>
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
{motto()}
<section class="cta"><h2 class="huge" data-stretch>Start a conversation.</h2><a class="btn magnet" href="pages/contact.html">Get in touch</a></section>'''
page("index.html", "SXN, a documented journey", "A personal perspective. A documented journey.", home)

# ---------- section pages ----------
page("pages/work.html","Work | SXN","Projects on SXN: "+", ".join(p["title"] for p in P)+".", head("Work","Every project, documented.")+'<div class="segment" role="group" aria-label="Layout"><button type="button" data-view="cards" aria-pressed="true">Cards</button><button type="button" data-view="list" aria-pressed="false">List</button></div>'+f'<section class="features">{spreads().replace("{r}","../")}</section>',"work")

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
    <div class="hr"><div id="cond"><span>Condition <b id="health">100%</b></span><i></i></div></div>
    <div class="hb"><div id="dial"><b id="speed">0</b><span>km/h</span></div><div class="bar"><div id="nitro"></div></div><span>nitro</span></div>
  </div>
  <div id="toast" role="status"></div>
  <div class="gbar"><button id="pause">Pause</button><button id="mute">Sound on</button><button id="gfx">Graphics: high</button><button id="cam">View: chase</button><button id="full">Full screen</button></div>
  <div class="pads"><div><button data-hold="left" aria-label="Steer left">◀</button><button data-hold="right" aria-label="Steer right">▶</button></div><div><button data-hold="down">Brake</button><button data-hold="boost">Nitro</button></div></div>
  <div id="garage" hidden><div class="title"><h2>SXN Apex</h2><p id="pname">Cobalt</p></div>
    <div class="dock"><div id="paints" role="group" aria-label="Paint colour"></div><button id="look">Sit inside</button><button id="leave">Back</button></div>
    <p class="hint">Drag to look around</p></div>
  <dialog id="missions" aria-labelledby="mhead"><h2 id="mhead">Missions</h2><p>Finish one to unlock a new paint.</p><ul id="mlist"></ul><form method="dialog"><button>Close</button></form></dialog>
  <div id="panel"><h2 id="ptitle">Night Run</h2><p id="ptext">Weave through traffic, shave past cars to charge your nitro, and hit the yellow ramps. Hits dent your car, and enough damage breaks it down.</p>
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
    body += '<nav class="chips" aria-label="Sections">'+"".join(f'<button type="button" data-jump="{j}">{e(x)}</button>' for j,x in enumerate(S["sections"]))+'</nav>'
    body += '<section class="band sections">' + "".join(f'<details class="topic rv"{" open" if j==0 else ""}><summary>{e(s)}</summary><div><p>To be documented.</p></div></details>' for j,s in enumerate(S["sections"])) + "</section>"
    body += f'<a class="next" style="--c:{nxt["colour"]};--ci:{nxt["ink"]}" href="{nxt["id"]}.html"><span>Next feature</span><b data-stretch>{e(nxt["title"])}</b></a>'
    page(f'projects/{p["id"]}.html', f'{p["title"]} | SXN', p["title"]+" on SXN", body, "work", p["colour"])

page("404.html","Page not found | SXN","Page not found", head("This page is missing","It may have moved in the redesign.")+'<section class="band"><a class="btn magnet" href="/magazine/index.html">Go to the cover</a></section>')

NOTES = [("Night Run: damage", ["Hits now dent the car and lower its condition.", "Side hits, crashes and the barrier each do different damage.", "A badly damaged car loses speed, smokes and finally breaks down.", "Glowing pickups repair a little."]),
 ("Night Run: fixes", ["The car no longer disappears after a hit.", "The barrier now stops and slows the car.", "Left alone, the car steers back to the middle of the road.", "Cars no longer drive through each other after a crash.", "The Start button is reachable on a phone held sideways."]),
 ("The website", ["A new moving front page.", "An index of projects with live previews.", "Section shortcuts on every project page."])]
page("pages/whats-new.html","What’s new in 2.0 | SXN","What changed in SXN version 2.0.", head("Version 2.0","What changed.")+'<section class="band notes">'+"".join(f'<div class="rv"><h2>{e(t)}</h2><ul>'+"".join(f"<li>{e(x)}</li>" for x in l)+"</ul></div>" for t,l in NOTES)+'</section>')

# ---------- search index ----------
idx = [[p["title"], f'projects/{p["id"]}.html', p["summary"]] for p in P]
idx += [[t,"pages/profile.html",d] for t,d in S["profile"]]
idx += [[n,f"pages/{k}.html",""] for k,n in NAV]
(ROOT/"js/search-index.js").write_text("window.INDEX="+json.dumps(idx,ensure_ascii=False)+";\n",encoding="utf-8")
(ROOT/"sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+"".join(f"  <url><loc>{u}</loc></url>\n" for u in PAGES)+"</urlset>\n",encoding="utf-8")
print("built")
