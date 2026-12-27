"""Builds netlify-preview/: one page with a tab per design, for the client. Run again after changing a landing page."""
import re, shutil, json, html
from pathlib import Path
R = Path(__file__).resolve().parent
O = R / 'netlify-preview'
shutil.rmtree(O, ignore_errors=True)
(O / 'designs').mkdir(parents=True); (O / 'img').mkdir()

D = [
 dict(src='2-dawn-to-dusk', id='dawn-to-dusk', name='Dawn to dusk', short='The page follows one day, from sunrise to 3 am and back to morning light.',
  idea="The page moves through one day. Talking is the morning, breath and movement is midday, and energy medicine is dusk. They read as parts of one day with you, so nobody sees three separate services.",
  asked=[("One idea that ties everything together", "The day itself. A small sun crosses the menu as you scroll."),
         ("Energy medicine in words that speak to everybody", "Each traditional term sits beside a feeling people already know."),
         ("Natural light and nature", "Sunrise, misty hills, and colours that change like the sky."),
         ("Easy booking everywhere", "The \"Free chat\" button follows people down the page.")],
  ours="Your notes suggested one main palette with a colour for each approach. Here the colours follow the sky instead. The evening part is a deep purple, so tell us if it feels too mystical.",
  ask="Are the everyday words for heavy energy, imprints, clearing and soul retrieval true to how you were taught?"),
 dict(src='3-gentle-guide', id='gentle-guide', name='Gentle guide', short='The page asks what\'s been going on, then suggests a gentle first step.',
  idea="Many people don't know which kind of help they need. So the page asks how they've been feeling, suggests one place to start, and answers the thing that worries them most. Try tapping a few answers.",
  asked=[("\"Not sure which approach is right for you? Let's talk.\"", "We liked that line so much that we built the whole page around it."),
         ("Let people go straight to what they came for", "They choose what fits, or compare all three approaches side by side."),
         ("Therapy as evidence-based, energy work as complementary", "The comparison says so plainly. Addiction, trauma and low mood always lead to talk therapy first."),
         ("Calm colours", "These come from the \"Ocean calm\" palette in your notes.")],
  ours="Your notes suggested soft serif headings. We used a rounder, plainer font here because it's easy to read when you're stressed. The colours lean blue-green, so tell us if it feels clinical.",
  ask="Tap through some answers the way a client might. Are you happy with what it suggests?"),
 dict(src='6-before-you-trust-me', id='before-you-trust-me', name='Before you trust me', short='The page answers what nervous people really want to ask.',
  idea="This one is for someone who needs you but is scared to book. It answers their private questions in the order they'd come up: who will find out, what happens in the room, what if I slip, and can I check you're qualified?",
  asked=[("Healing from addictions", "It's the very first line of the page."),
         ("A hand-drawn line and soft shapes", "One line starts as a tangle and loosens as you scroll."),
         ("Soft serif headings and lots of space", "Both are here, on white with deep greens."),
         ("A colour for each approach", "Green for talk, terracotta for breath, plum for energy medicine. Tap between them under \"What actually happens in the room?\"")],
  ours="It's the most direct of the three. It says who you can't help, and explains why there are no client reviews. It also makes promises in your name, and those are only drafts.",
  ask="Which of the promises would you not make, or say differently?"),
]
TOAST = '''<script>document.addEventListener('click',e=>{const a=e.target.closest('a[data-soon]');if(!a)return;e.preventDefault();let t=document.getElementById('tst');if(!t){t=document.createElement('div');t.id='tst';t.setAttribute('role','status');t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1c1c1c;color:#fff;font:500 16px/1.4 system-ui;padding:14px 20px;border-radius:14px;z-index:99;width:max-content;max-width:88vw';document.body.append(t)}t.textContent="This page comes next, once you've picked a direction.";clearTimeout(t.x);t.hidden=false;t.x=setTimeout(()=>t.hidden=true,2800)})</script>'''
used = set()
for n, d in enumerate(D, 1):
    s = (R / f"landing-pages/{d['src']}.html").read_text()
    a = s.index('<!-- Review bar'); s = s[:a] + s[s.index('</nav>', s.index('<nav class="rv"')) + 6:]
    s = re.sub(r'href="\.\./mockup/[^"]+"', 'href="#" data-soon', s)
    s = s.replace('<a href="https://', '<a target="_blank" href="https://')
    s = re.sub(r'<title>.*?</title>', f"<title>{d['name']}</title>\n<meta name=\"robots\" content=\"noindex,nofollow\">", s, flags=re.S)
    s = s.replace('</body>', TOAST + '</body>')
    assert 'class="rv"' not in s and '../mockup' not in s
    used |= set(re.findall(r'\.\./img/([\w-]+\.jpg)', s))
    (O / f"designs/{d['id']}.html").write_text(s)
    shutil.copy(R / f"landing-pages/previews/{d['src'][0]}.jpg", O / f'img/preview-{n}.jpg')
for u in used: shutil.copy(R / 'img' / u, O / 'img' / u)
(O / '_headers').write_text('/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n')

e = html.escape
tabs = ''.join(f'<button role="tab" id="t-{d["id"]}" aria-controls="p-{d["id"]}" aria-selected="false" tabindex="-1" data-id="{d["id"]}">{d["name"]}</button>' for d in D)
frames = ''.join(f'<div class="pane" role="tabpanel" id="p-{d["id"]}" aria-labelledby="t-{d["id"]}"><iframe title="{d["name"]} design" data-src="designs/{d["id"]}.html"></iframe></div>' for d in D)
cards = ''.join(f'<button class="card" data-id="{d["id"]}"><img src="img/preview-{n}.jpg" alt=""><strong>{d["name"]}</strong><span>{e(d["short"])}</span></button>' for n, d in enumerate(D, 1))
notes = ''.join(f'<div class="nt" data-note="{d["id"]}" hidden><p class="idea">{e(d["idea"])}</p><h3>What you asked for, and where it is</h3><dl>' + ''.join(f'<div><dt>{e(q)}</dt><dd>{e(w)}</dd></div>' for q, w in d['asked']) + f'</dl><h3>Where we tried something different</h3><p>{e(d["ours"])}</p><div class="ask"><h3>One question for you</h3><p>{e(d["ask"])}</p></div></div>' for d in D)
(O / 'index.html').write_text('''<!DOCTYPE html>
<html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Three home page designs</title><meta name="robots" content="noindex,nofollow">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Petrona:wght@350..500&family=Mulish:wght@400;600;700&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light;--ink:#26332e;--soft:#53615b;--clay:#a8472c;--leaf:#dde8da;--line:#d3ddd1;--serif:"Petrona",Georgia,serif}
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
html,body{height:100%}body{margin:0;display:flex;flex-direction:column;height:100vh;height:100dvh;overflow:hidden;background:#fff;color:var(--ink);font:17px/1.6 "Mulish",system-ui,sans-serif}
h1,h2{font-family:var(--serif);font-weight:400;letter-spacing:-.015em;line-height:1.1;margin:0;text-wrap:balance}h3{font-size:17px;line-height:1.35;margin:28px 0 8px}p{margin:0}button{font:inherit;color:inherit;cursor:pointer}
:focus-visible{outline:3px solid var(--clay);outline-offset:3px;border-radius:12px}
.bar{flex:none;display:flex;align-items:center;gap:14px;padding:8px 16px;background:#fff;border-bottom:1px solid var(--line);position:relative;z-index:3}
.bar [role=tablist]{display:flex;gap:4px;background:var(--leaf);border-radius:99px;padding:4px;margin:auto}
.bar [role=tab]{text-wrap:balance;border:0;background:none;border-radius:99px;min-height:44px;padding:6px 22px;font-weight:600;line-height:1.15}.bar [role=tab]:hover{background:#c9d8c5}.bar [aria-selected=true],.bar [aria-selected=true]:hover{background:var(--ink);color:#fff}
.home,.why{border:0;background:none;min-height:44px;font-weight:700;padding:6px 12px;width:180px}.home{text-align:left}.home:hover{text-decoration:underline;text-underline-offset:4px}.why{background:var(--clay);color:#fff;border-radius:99px}.why:hover{background:#87351e}.why[hidden]{display:block!important;visibility:hidden}.why .s{display:none}
.stage{flex:1;position:relative;overflow:hidden}.pane{position:absolute;inset:0;visibility:hidden}.pane.on{visibility:visible}iframe{display:block;width:100%;height:100%;border:0;background:#fff}
.hi{position:absolute;inset:0;overflow:auto;background:#fff;z-index:1}.hi>div{max-width:1160px;margin:auto;padding:clamp(28px,5vw,68px) clamp(18px,4vw,44px) 48px}.hi h1{font-size:clamp(34px,4.5vw,58px);max-width:15em}.hi .in{font-size:18px;color:var(--soft);max-width:37em;margin-top:16px}
.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px;margin:clamp(28px,4vw,48px) 0}.card{border:0;background:none;padding:0;text-align:left;display:flex;flex-direction:column;gap:6px}.card img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;object-position:top;border-radius:20px;box-shadow:0 14px 36px -14px rgba(20,40,30,.4);margin-bottom:12px;transition:transform .25s}.card:hover img{transform:translateY(-4px)}.card strong{font:400 27px/1.15 var(--serif)}.card span{color:var(--soft)}.card:hover strong{text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:1px}
.how{background:var(--leaf);border-radius:26px;padding:clamp(22px,3vw,38px);display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 48px}.how h2{font-size:26px;margin-bottom:8px}.how ul{margin:0;padding-left:20px}.how li{margin-bottom:4px}
.note{position:absolute;z-index:2;top:0;right:0;bottom:0;width:min(450px,100%);background:#fff;box-shadow:-18px 0 50px -18px rgba(20,40,30,.4);display:flex;flex-direction:column;visibility:hidden;transform:translateX(100%);transition:transform .28s,visibility 0s .28s}.note.on{visibility:visible;transform:none;transition:transform .28s}
.nh{flex:none;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:20px 24px 14px 30px}.nb{flex:1;overflow:auto;padding:0 30px 34px}.bk{border:0;background:none;padding:10px 0;font-weight:700;text-decoration:underline;text-underline-offset:4px;min-height:44px}.note h2{font-size:34px;outline:0}.note .idea{font-size:18px}.note dl{margin:0;border-top:1px solid var(--line)}.note dl div{padding:12px 0;border-bottom:1px solid var(--line)}.note dt{font-weight:700;line-height:1.4}.note dd{margin:2px 0 0;color:var(--soft)}.ask{background:var(--leaf);border-radius:20px;padding:18px 20px;margin-top:28px}.ask h3{margin:0 0 4px}.fine{font-size:15px;color:var(--soft);margin-top:22px}
.x{flex:none;width:46px;height:46px;border:0;border-radius:50%;background:var(--leaf);display:grid;place-items:center}.x:hover{background:#c9d8c5}
@media(max-width:820px){.home{display:none}.bar{padding:6px 8px;gap:6px}.bar [role=tablist]{flex:1;border-radius:18px;margin:0;padding:3px;gap:2px}.bar [role=tab]{flex:1;padding:4px 5px;font-size:14px;border-radius:15px}.why{width:auto;flex:none;padding:6px 14px;font-size:15px}.why[hidden]{display:none!important}.why .l{display:none}.why .s{display:inline}
.cards,.how{grid-template-columns:minmax(0,1fr)}.card{display:grid;grid-template-columns:118px minmax(0,1fr);gap:2px 16px;align-items:start}.card img{grid-row:1/3;margin:0;border-radius:14px;aspect-ratio:1}.card strong{font-size:23px;align-self:end}.cards{gap:20px}
.note{top:auto;height:84%;width:100%;border-radius:26px 26px 0 0;transform:translateY(100%);box-shadow:0 -18px 50px -10px rgba(20,40,30,.45)}.nh{padding:16px 16px 10px 20px}.nb{padding:0 20px 34px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style></head>
<body>
<header class="bar"><button class="home" id="home" type="button">Welcome page</button><div role="tablist" aria-label="Designs">''' + tabs + '''</div><button class="why" id="why" type="button" aria-expanded="false" aria-controls="note" aria-label="Why this design?" hidden><span class="l">Why this design?</span><span class="s">Why?</span></button></header>
<main class="stage">
<section class="hi" id="hi"><div><h1>Hi Petra, here are three ideas for your home page</h1><p class="in">Pick one and scroll slowly, as if you were visiting for the first time. Go with your first feeling. When you're curious, tap <strong>Why</strong> at the top to read what we were thinking.</p>
<div class="cards">''' + cards + '''</div>
<div class="how"><div><h2>While you look</h2><ul><li>Which one feels most like you?</li><li>Does anything feel wrong, or not like you?</li><li>Is there a part you'd like to keep from another one?</li></ul></div><div><h2>Still to come</h2><ul><li>All photos are placeholders, including the portrait.</li><li>Dotted underlines mark details we need from you.</li><li>Promises in the text are drafts for you to change.</li><li>The forms don't send anything yet.</li></ul></div></div></div></section>
''' + frames + '''
<aside class="note" id="note" aria-label="Why this design?"><div class="nh"><h2 id="nt" tabindex="-1"></h2><button class="x" id="x" type="button" aria-label="Close"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg></button></div><div class="nb" id="nb">''' + notes + '''<p class="fine">Photos, prices and dotted text are placeholders.</p><button class="bk" id="bk" type="button">Back to the welcome page</button></div></aside>
</main>
<script>{
const $=i=>document.getElementById(i),tabs=[...document.querySelectorAll('[role=tab]')],ids=tabs.map(t=>t.dataset.id);let cur='';
const note=on=>{$('note').classList.toggle('on',on);$('why').setAttribute('aria-expanded',on);if(on)$('nt').focus({preventScroll:true})};
const show=id=>{if(!ids.includes(id))id='';cur=id;$('hi').hidden=!!id;$('why').hidden=!id;if(!id)note(false);
for(const t of tabs){const on=t.dataset.id===id;t.setAttribute('aria-selected',on);t.tabIndex=on||(!id&&t===tabs[0])?0:-1;const p=$('p-'+t.dataset.id);p.classList.toggle('on',on);const f=p.firstElementChild;if(on&&!f.src)f.src=f.dataset.src}
for(const n of document.querySelectorAll('.nt'))n.hidden=n.dataset.note!==id;$('nt').textContent=id?$('t-'+id).textContent:'';$('nb').scrollTop=0};
const esc=e=>{if(e.key==='Escape'&&$('note').classList.contains('on')){note(false);$('why').focus()}};
for(const f of document.querySelectorAll('iframe'))f.addEventListener('load',()=>{try{f.contentWindow.addEventListener('keydown',esc)}catch{}});
const go=id=>{if(id===cur)return;history.pushState(null,'',id?'#'+id:location.pathname+location.search);show(id)};
const read=()=>show(location.hash.slice(1));addEventListener('popstate',read);addEventListener('hashchange',read);read();
for(const b of document.querySelectorAll('[data-id]'))b.addEventListener('click',()=>go(b.dataset.id));
$('home').addEventListener('click',()=>go(''));$('why').addEventListener('click',()=>note(!$('note').classList.contains('on')));
$('x').addEventListener('click',()=>{note(false);$('why').focus()});addEventListener('keydown',esc);$('bk').addEventListener('click',()=>go(''));
document.querySelector('[role=tablist]').addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d)return;const i=(tabs.indexOf(document.activeElement)+d+tabs.length)%tabs.length;tabs[i].focus();go(ids[i])});
}</script></body></html>''')
print('built', sorted(str(p.relative_to(O)) for p in O.rglob('*') if p.is_file()))
