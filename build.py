#!/usr/bin/env python3
"""Builds every page from data/site.json.  Run:  python3 build.py"""
import json, html, pathlib
ROOT = pathlib.Path(__file__).parent
S = json.loads((ROOT / "data/site.json").read_text(encoding="utf-8"))
P = S["projects"]
e = html.escape
NAV = [("work","Work"),("profile","Profile"),("journey","Journey"),("research","Research"),("technology","Technology"),("experiments","Lab"),("contact","Contact")]
DISPLAY_NOTE = {"heat":"Illustrative heat field, not project data","park":"Simulated car park. Click a bay to park or leave","ledger":"Illustration with sample entries","keys":"Illustration, not a screenshot","net":"Abstract illustration"}

def art(p, cls="", note=True):
    cap = f'<figcaption>{DISPLAY_NOTE[p["art"]]}</figcaption>' if note else ""
    return f'<figure class="art {cls}" style="--c:{p["colour"]}"><canvas data-art="{p["art"]}" role="img" aria-label="{e(DISPLAY_NOTE[p["art"]])}"></canvas>{cap}</figure>'

def split(text):
    """Headline words that rise into place; screen readers get the plain text."""
    words = " ".join(f'<span class="w"><span style="--i:{i}">{e(w)}</span></span>' for i,w in enumerate(text.split()))
    return f'<span class="sr">{e(text)}</span><span aria-hidden="true">{words}</span>'

def page(path, title, desc, body, key="", theme=""):
    r = "../" * path.count("/")
    if path == "404.html": r = "/magazine/"
    nav = "".join(f'<a href="{r}pages/{k}.html"{" aria-current=page" if k==key else ""}>{n}</a>' for k,n in NAV)
    mail = f'<a href="mailto:{e(S["email"])}">Email</a>' if S["email"] else ""
    doc = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{S["url"]}assets/og.png">
<meta name="theme-color" content="#e9ebef">
<link rel="icon" href="{r}assets/logo/sxn.svg">
<link rel="preload" href="{r}assets/fonts/display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{r}css/style.css">
<script>var s=null;try{{s=localStorage.getItem('sxn-still')}}catch(e){{}}if(s==='1'||(s===null&&matchMedia('(prefers-reduced-motion: reduce)').matches))document.documentElement.classList.add('still');document.documentElement.classList.add('js')</script>
</head>
<body data-root="{r}"{f' style="--accent:{theme}"' if theme else ""}>
<a class="skip" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"></div>
<header class="top">
  <a class="brand" href="{r}index.html" aria-label="SXN home"><img src="{r}assets/logo/sxn.svg" alt="" width="34" height="34"><b>SXN</b></a>
  <nav aria-label="Main">{nav}</nav>
  <button class="tool" data-search aria-label="Search the site">Search</button>
  <button class="tool burger" aria-expanded="false">Menu</button>
</header>
<main id="main">
{body}
</main>
<footer class="back">
  <p class="giant" aria-hidden="true">SXN</p>
  <div class="cols">
    <p>The digital magazine of {e(S["name"])}. A personal perspective, a documented journey.</p>
    <nav aria-label="Footer">{nav}</nav>
    <p class="links"><a href="{S["github"]}">GitHub</a><a href="{S["linkedin"]}">LinkedIn</a>{mail}</p>
  </div>
  <div class="fine"><span>© <span data-year>2026</span> {e(S["name"])}. No cookies or analytics.</span>
  <button class="tool" data-still aria-pressed="false">Pause animation</button><a class="tool" href="#main">Back to top</a></div>
</footer>
<dialog class="search"><form method="dialog"><input type="search" placeholder="Search projects, skills, milestones" aria-label="Search"><button class="tool">Close</button></form><div class="results" aria-live="polite"></div></dialog>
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
  <div class="copy"><h3><a href="{{r}}projects/{p["id"]}.html">{e(p["title"])}</a></h3><p class="stand">{e(p["line"])}</p><p>{e(p["summary"])}</p>
  <a class="btn magnet" href="{{r}}projects/{p["id"]}.html">Read the {e(p["title"].split(" /")[0])} feature</a></div>
  {art(p)}
</article>'''
    return out

def journey_track():
    return "".join(f'<li class="stop"><span class="num">{i:02}</span><span class="kind">{e(k)}</span><h3>{e(t)}</h3><p>{e(d)}</p></li>' for i,(k,t,d) in enumerate(S["journey"],1))

def marquee():
    row = "".join(f"<span>{e(x)}</span>" for x in S["interests"])
    return f'<div class="marquee" aria-label="Interests: {e(", ".join(S["interests"]))}"><div aria-hidden="true">{row}{row}</div></div>'

def beliefs():
    return '<section class="beliefs">' + "".join(f'<p data-stretch>{e(b)}</p>' for b in S["beliefs"]) + "</section>"

# ---------- home ----------
toc = "".join(f'<li><a href="projects/{p["id"]}.html"><i style="background:{p["colour"]}"></i>{e(p["title"])}</a></li>' for p in P)
home = f'''<section class="hero">
  <div class="intro">
    <h1 data-stretch>{split(S["name"])}</h1>
    <p class="lede rv">{e(S["role"])} in {e(S["place"])}. I build things at the meeting point of AI, data and software, and this magazine is where I write them down.</p>
    <p class="actions rv"><button class="btn magnet" data-open aria-pressed="false">Open the issue</button><a class="btn ghost magnet" href="pages/work.html">See the work</a></p>
  </div>
  <div class="stage">
    <div class="mag">
      <div class="block" aria-hidden="true"></div>
      <div class="inside"><h2>Inside this issue</h2><ol>{toc}</ol><p><a href="pages/journey.html">The journey so far</a></p><p><a href="pages/experiments.html">Play in the lab</a></p></div>
      <div class="leaf">
        <button class="front" data-open aria-label="Open or close the magazine">
          <canvas data-art="heat" data-cover></canvas>
          <span class="mast">SXN</span>
          <span class="coverline a"><b>Heat, seen from orbit</b>Inside HeatShield AI</span>
          <span class="coverline b"><b>Which bay is free?</b>SmartPark and the ESP32</span>
          <span class="coverline c">The documented journey of {e(S["name"])}</span>
          <span class="gloss"></span>
        </button>
        <div class="verso" aria-hidden="true"><p>“{e(S["beliefs"][1])}”</p><span>From the editor's working philosophy</span></div>
      </div>
    </div>
    <div class="floor" aria-hidden="true"></div>
  </div>
</section>
{marquee()}
<section class="features"><h2 class="title rv">The features</h2>{spreads().replace("{r}","")}</section>
<section class="reel" aria-label="The journey so far"><div class="pin"><h2 class="title">The journey so far</h2><ol class="track">{journey_track()}</ol></div></section>
{beliefs()}
<section class="cta"><h2 class="huge" data-stretch>Let's build something.</h2><a class="btn magnet" href="pages/contact.html">Get in touch</a></section>'''
page("index.html", f'SXN, the digital magazine of {S["name"]}', f'{S["name"]}, {S["role"]}. Projects, journey and experiments.', home)

# ---------- section pages ----------
page("pages/work.html","Work | SXN","Projects by "+S["name"], head("Selected work","Five projects, from urban heat to parking bays. Each has its own feature.")+f'<section class="features">{spreads().replace("{r}","../")}</section>',"work")

about = "".join(f'<p class="rv">{e(x)}</p>' for x in S["about"])
now = "".join(f'<li class="rv">{e(x)}</li>' for x in S["now"])
page("pages/profile.html","Profile | SXN","About "+S["name"], head("Behind the builder", f'{S["role"]} at {S["college"]}.')+
 f'<section class="essay">{about}</section>{marquee()}{beliefs()}<section class="band"><h2 class="title rv">On my desk now</h2><ul class="ruled">{now}</ul></section>',"profile")

future = "".join(f'<li class="rv">{e(x)}</li>' for x in S["future"])
page("pages/journey.html","Journey | SXN","Milestones so far", head("The journey so far","Eight milestones, told in order. Dates will be added once they are checked.")+
 f'<ol class="timeline"><span class="spine" aria-hidden="true"></span>{journey_track()}</ol><section class="band"><h2 class="title rv">Where it is heading</h2><ul class="ruled">{future}</ul></section>',"journey")

res = "".join(f'<details class="topic rv"{" open" if i==0 else ""}><summary>{e(t)}</summary><div><p>{e(d)}</p></div></details>' for i,(t,d) in enumerate(S["research"]))
page("pages/research.html","Research | SXN","Questions and interests", head("What I explore","Four threads that run through the projects and the reading.")+
 f'<section class="band">{res}</section><section class="band wide">{art(P[4])}</section>{marquee()}',"research")

sk = "".join(f'<section class="shelf"><div><h2>{e(t)}</h2><p>{e(d)}</p></div><ul class="keys">'+"".join(f'<li class="rv" style="--i:{j}">{e(x)}</li>' for j,x in enumerate(items))+'</ul></section>' for t,d,items in S["skills"])
page("pages/technology.html","Technology | SXN","Tools and skills", head("Skills and technology","Grouped by how I have actually used them. No percentages and no star ratings.")+sk,"technology")

lab = f'''{head("The lab","Small things to play with. They are built for this site and are separate from the projects themselves.")}
<section class="toy" style="--c:#7b4dff"><h2>Typing test</h2><p>Type the line below. Your speed and accuracy update as you go.</p>
<div class="typer"><p class="target" id="target"></p><input id="typed" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Type the line shown above" placeholder="Start typing here"><p class="score" aria-live="polite"><span><b id="wpm">0</b> words per minute</span><span><b id="acc">100</b>% accuracy</span><button class="tool" id="again">New line</button></p></div></section>
<section class="toy" style="--c:#f4c20d"><h2>Car park</h2><p>Cars come and go. Click a bay to change it yourself.</p><p class="score"><span><b id="free">0</b> bays free</span></p>{art(P[1],"big",False)}</section>
<section class="toy" style="--c:#ff5a1f"><h2>Heat painter</h2><p>Move across the map to add warmth and watch it spread out again. This is a toy, not real temperature data.</p>{art(P[0],"big",False)}</section>
<script src="../js/lab.js" defer></script>'''
page("pages/experiments.html","Lab | SXN","Interactive experiments", lab,"experiments")

email = (f'<a class="channel rv" href="mailto:{e(S["email"])}"><b>Email</b><span>{e(S["email"])}</span></a>' if S["email"] else "")
page("pages/contact.html","Contact | SXN","Get in touch", head("Have an idea?","A project, a collaboration or a conversation about AI, data and engineering. I would like to hear about it.")+
 f'<section class="channels">{email}<a class="channel rv" href="{S["linkedin"]}"><b>LinkedIn</b><span>in/saad-parkar0786</span></a><a class="channel rv" href="{S["github"]}"><b>GitHub</b><span>github.com/parkarsaad</span></a></section>',"contact")

# ---------- project features ----------
for i,p in enumerate(P):
    nxt = P[(i+1)%len(P)]
    body = f'''<section class="feature-head" style="--c:{p["colour"]};--ci:{p["ink"]}">
  <div><h1 data-stretch>{split(p["title"])}</h1><p class="stand rv">{e(p["line"])}</p></div>{art(p)}
</section>
<section class="essay"><h2 class="title rv">What it is</h2><p class="rv">{e(p["summary"])}</p>'''
    if p["why"]: body += f'<h2 class="title rv">The problem</h2><p class="rv">{e(p["why"])}</p>'
    body += "</section>"
    if p["flow"]:
        body += '<section class="band"><h2 class="title rv">How the pieces fit</h2><p class="rv">A simplified sketch of the idea, not a full architecture diagram.</p><ol class="flow">' + "".join(f'<li class="rv" style="--i:{j}">{e(x)}</li>' for j,x in enumerate(p["flow"])) + "</ol></section>"
    if p["focus"]:
        body += '<section class="band"><h2 class="title rv">What it explores</h2><ul class="ruled">' + "".join(f'<li class="rv">{e(x)}</li>' for x in p["focus"]) + "</ul></section>"
    if p["stack"]:
        body += '<section class="band"><h2 class="title rv">Built with</h2>' + "".join(f'<details class="topic rv"><summary>{e(n)}</summary><div><p>{e(d)}</p></div></details>' for n,d in p["stack"]) + "</section>"
    body += f'<section class="band"><p class="pending rv">{e(p["pending"])}</p></section><a class="next" style="--c:{nxt["colour"]};--ci:{nxt["ink"]}" href="{nxt["id"]}.html"><span>Next feature</span><b data-stretch>{e(nxt["title"])}</b></a>'
    page(f'projects/{p["id"]}.html', f'{p["title"]} | SXN', p["summary"], body, "work", p["colour"])

page("404.html","Page not found | SXN","Page not found", head("This page is missing","It may have moved in the redesign.")+'<section class="band"><a class="btn magnet" href="/magazine/index.html">Go to the cover</a></section>')

# ---------- search index ----------
idx = [[p["title"], f'projects/{p["id"]}.html', " ".join([p["summary"],p["line"]]+[x[0] for x in p["stack"]])] for p in P]
idx += [[t,"pages/journey.html",d] for _,t,d in S["journey"]]
idx += [[t,"pages/research.html",d] for t,d in S["research"]]
idx += [[x,"pages/technology.html",g] for g,_,items in S["skills"] for x in items]
idx += [[n,f"pages/{k}.html",""] for k,n in NAV]
(ROOT/"js/search-index.js").write_text("window.INDEX="+json.dumps(idx,ensure_ascii=False)+";\n",encoding="utf-8")
print("built")
