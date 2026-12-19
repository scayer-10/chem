#!/usr/bin/env python3
"""selfcheck-v1 patcher for Explore & Practice engines (run AFTER patch_answers.py).
Adds an unscored, required "Check yourself" card at the end of every stage:
  - How well do you understand this? (1 lost, 2 kinda, 3 got it, 4 could teach it)
  - if 1-2: which part was hardest? (pick one of the stage's steps)
  - last stage also: the big idea in your own words (required sentence)
Ratings are saved with progress and sent to the results sheet as meta rows.
Usage: python3 patch_selfcheck.py FILE [FILE...]
"""
import sys

JS = r"""
/* selfcheck-v1: unscored, required self-rating at the end of each stage (sent to the teacher's sheet) */
const SC_LV=[[1,'😕','I\'m lost'],[2,'🤔','Kinda. I need more help'],[3,'🙂','I\'ve got it'],[4,'🤩','I could teach it']];
function scStyle(){if(document.getElementById('scsty'))return;const s=document.createElement('style');s.id='scsty';s.textContent=`
.selfck{background:linear-gradient(135deg,#fff7d6,#e8f4ff);border-color:#7b2ff7}
.selfck .tag{background:#ead9ff!important;color:#5b21b6!important}
.scr{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}
.scr button{flex:1 1 150px;min-height:78px;font-size:17px;font-weight:800;border:3px solid #14213d;border-radius:14px;background:#fff;cursor:pointer;line-height:1.2}
.scr button .e{display:block;font-size:30px}
.scr button.on{background:#7b2ff7;color:#fff;transform:translateY(-2px);box-shadow:0 4px 0 #14213d}
.scp{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px}
.scp button{border:2px solid #14213d;border-radius:999px;background:#fff;padding:6px 14px;font-weight:700;cursor:pointer}
.scp button.on{background:#ffd23f}
.selfck textarea{width:100%;min-height:64px;font:inherit;font-size:18px;border:3px solid #14213d;border-radius:12px;padding:8px}
.selfck .scq{font-size:19px;font-weight:800;margin-top:10px}`;document.head.appendChild(s);}
function selfCheck(si,el,cont){scStyle();const sg=A.stages[si],last=si+1>=A.stages.length;
  const parts=[];sg.steps.forEach(st=>{if(!countQ(st)&&st.t!=='explore'&&st.t!=='game')return;const t=qtxt(st.title||st.name||({cloze:'Summarize it',sort:'Sort it',mc:st.q}[st.t])||'');if(t&&!parts.includes(t)&&parts.length<8)parts.push(t.slice(0,60));});
  const c=h('div',{class:'card selfck'},`<span class="tag">🧠 CHECK YOURSELF · not scored</span><h3>${last?'How ready do you feel for a quiz on today\'s ideas?':`How well do you understand <u>${sg.name}</u>?`}</h3><p>Be honest. This is <b>not</b> part of your score. It helps your teacher know what to reteach.</p>`);
  el.appendChild(c);const rr=h('div',{class:'scr'});c.appendChild(rr);
  const pw=h('div',{style:'display:none'},`<div class="scq">Which part was hardest? (pick one)</div>`),pp=h('div',{class:'scp'});pw.appendChild(pp);c.appendChild(pw);
  let tw=null,ta=null;if(last){tw=h('div',{},`<div class="scq">✍️ In your own words: what is the BIG idea you learned today? (one sentence)</div>`);ta=h('textarea',{maxlength:'300',placeholder:'Today I learned that…'});tw.appendChild(ta);c.appendChild(tw);}
  const fb=h('div',{class:'fb'}),b=h('button',{class:'pri',disabled:'disabled'},'Done ✓');c.appendChild(h('div',{style:'margin-top:10px'})).appendChild(b);c.appendChild(fb);
  let r=0,part='';
  const ok=()=>{const words=ta?ta.value.trim().split(/\s+/).filter(Boolean).length:9;b.disabled=!(r&&(r>2||part)&&words>=4);
    fb.className='fb';fb.textContent=!r?'':r<=2&&!part?'Pick the part that was hardest.':words<4?'Write at least one full sentence about the big idea.':'';};
  SC_LV.forEach(([v,e,t])=>{const x=h('button',{},`<span class="e">${e}</span>${t}`);x.onclick=()=>{r=v;rr.querySelectorAll('button').forEach(y=>y.classList.toggle('on',y===x));pw.style.display=v<=2&&parts.length?'':'none';if(v>2)part='';ok();};rr.appendChild(x);});
  parts.concat(['Something else']).forEach(t=>{const x=h('button',{},t);x.onclick=()=>{part=t;pp.querySelectorAll('button').forEach(y=>y.classList.toggle('on',y===x));ok();};pp.appendChild(x);});
  if(!parts.length)part='-';if(ta)ta.addEventListener('input',ok);
  const save=m=>{P.meta=P.meta||{};P.meta[si]=m;saveP();c.innerHTML=`<span class="tag">🧠 CHECK YOURSELF · done</span> <b>Thanks, ${S.name}!</b> ${(SC_LV[m.r-1]||[])[1]||''}`;cont();};
  b.onclick=()=>{if(b.disabled)return;save({r,p:part==='-'?'':part,t:ta?ta.value.trim().slice(0,300):''});};
  if(TEST){const tb=h('button',{'data-testdone':'1',style:'opacity:.35;font-size:12px'},'🧪 test: skip self-check');tb.onclick=()=>save({r:3,p:'',t:last?'test reflection about the big idea':''});c.appendChild(tb);}
}
function qMeta(){const M=P.meta||{};return A.stages.map((sg,i)=>M[i]?[sg.name,M[i].r,(SC_LV[M[i].r-1]||[])[2]||'',M[i].p||'',M[i].t||'',i+1>=A.stages.length?'last':'']:null).filter(Boolean);}
"""

REPL = [
 ("else{S.reached=Math.max(S.reached,si+1);",
  "else{if(!(P.meta&&P.meta[si])&&!el.querySelector('.selfck')){selfCheck(si,el,()=>done());return;}S.reached=Math.max(S.reached,si+1);"),
 ("window.SendResults({v:2,answers:qRows(),",
  "window.SendResults({v:2,answers:qRows(),meta:qMeta(),"),
]
ANCHOR = "function qRows(){"

def patch(path):
    s = open(path, encoding='utf-8').read()
    if 'selfcheck-v1' in s:
        a, b = REPL[1]
        if a in s and 'meta:qMeta()' not in s: s = s.replace(a, b)
        open(path, 'w', encoding='utf-8').write(s); print('already patched', path); return True
    if 'answers-v1' not in s or s.count(ANCHOR) != 1:
        print('FAIL: run patch_answers.py first:', path); return False
    s = s.replace(ANCHOR, JS.strip() + "\n" + ANCHOR)
    cnt = []
    for a, b in REPL:
        cnt.append(s.count(a)); s = s.replace(a, b)
    if cnt[0] != 1:
        print('FAIL stage-end anchor', cnt, path); return False
    open(path, 'w', encoding='utf-8').write(s); print('ok', path, cnt); return True

if __name__ == '__main__':
    sys.exit(0 if all([patch(p) for p in sys.argv[1:]]) else 1)
