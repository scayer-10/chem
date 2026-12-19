#!/usr/bin/env python3
"""answers-v1 patcher for Explore & Practice engines (built HTML or engine .js).
Adds: per-question answer log (stage, step, question, correct answer, wrong answers tried,
tries, points) sent to the results sheet at finish, and 2-choice scoring (2nd try = 0).
Usage: python3 patch_answers.py [--mode bin0|keep|strict] FILE [FILE...]   (edits in place; already-patched files only get the mode updated)
"""
import sys

OLD_MKQ = ("function mkQ(prefix){let n=0;return function(label){const id=prefix+':'+(label!=null?label:n++);const rec=P.qs[id]||[0,null];let tries=rec[0],locked=false;const prev=rec[1];return{\n"
"  attempt(ok){if(locked)return 0;tries++;if(ok){locked=true;const p=prev!=null?prev:(tries===1?2:tries===2?1:0);if(prev==null)addScore(p);P.qs[id]=[tries,p];saveP();return p===0?'0':p;}P.qs[id]=[tries,prev];saveP();return false;},\n"
"  get locked(){return locked;},get tries(){return tries;}};};}")

NEW_MKQ = r"""/* answers-v1: every scored answer is logged (stage, step, question, correct answer, wrong answers tried, tries, points)
   and sent to the teacher's sheet at finish. QMODE sets 2nd-try scoring (see below). */
let QCTX={s:'',t:''};const QMODE='keep'; /* 2nd-try scoring: 'bin0' = 2-choice questions earn 0 on try 2, others 1; 'keep' = always 1; 'strict' = always 0 */
/* for custom explores that call attempt(ok) with no answer: remember the last choice clicked or box typed in */
const QLAST={};document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button,[data-s],[data-c],[data-g],[data-b],.mc,.chip,.ch41');if(b&&!b.matches('.pri,.go,.next,#cp,#backBtn'))QLAST.k={v:b.textContent,t:Date.now()};},true);
['input','change'].forEach(ev=>document.addEventListener(ev,e=>{if(e.target.matches&&e.target.matches('input,select'))QLAST.i={v:e.target.value,t:Date.now()};},true));
const qGuess=()=>{const n=Date.now(),k=QLAST.k,i=QLAST.i;if(k&&n-k.t<1500)return k.v;if(i&&n-i.t<120000)return i.v;return null;};
const qtxt=v=>String(v==null?'':v).replace(/<sub>(.*?)<\/sub>/g,'$1').replace(/<sup>(.*?)<\/sup>/g,'^$1').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim().slice(0,160);
const qlab=v=>{const t=qtxt(v);if(t)return t;const m=String(v||'').match(/data-s(?:ym)?="([^"]+)"/)||String(v||'').match(/(?:alt|title|aria-label)="([^"]+)"/);return m?m[1]:'(picture)';};
function mkQ(prefix){let n=0;return function(label){const id=prefix+':'+(label!=null?label:n++);const rec=P.qs[id]||[0,null];let tries=rec[0],locked=false;const prev=rec[1];const ctx=QCTX;return{
  attempt(ok,inf){if(locked)return 0;tries++;inf=inf||{};
    const L=P.log||(P.log={}),g=L[id]||(L[id]={s:ctx.s,t:ctx.t,w:[]});if(inf.q)g.q=qtxt(inf.q);if(inf.c!=null)g.c=qtxt(inf.c).slice(0,80);if(inf.n)g.k=inf.n;
    if(!ok&&g.w.length<6){const a=inf.a!=null?inf.a:qGuess();g.w.push(a!=null?(qtxt(a).slice(0,60)||'(blank)'):'✗');}g.n=tries;
    if(ok){locked=true;const one=QMODE==='keep'||(QMODE==='bin0'&&inf.n!==2);const p=prev!=null?prev:(tries===1?2:(tries===2&&one)?1:0);if(prev==null)addScore(p);P.qs[id]=[tries,p];g.p=p;saveP();return p===0?'0':p;}
    P.qs[id]=[tries,prev];saveP();return false;},
  get locked(){return locked;},get tries(){return tries;}};};}
function qRows(){const L=P.log||{},key=id=>id.split(':').slice(0,2).map(Number);
  return Object.keys(P.qs).map((id,i)=>({id,i})).sort((a,b)=>{const x=key(a.id),y=key(b.id);return (x[0]-y[0])||(x[1]-y[1])||(a.i-b.i);}).slice(0,150)
   .map(({id})=>{const r=P.qs[id],g=L[id]||{},st=(A.stages[+id.split(':')[0]]||{}).name||'';
     return [g.s||st,g.t||'',g.q||'',g.c||'',(g.w||[]).join(' / '),r[0]||0,r[1]==null?'':r[1],g.k===2?'2-choice':''];});}"""

REPL = [
 # step context for the log
 ("Q=mkQ(sk);(R[st.t]||R.info)(card,st,done);",
  "QCTX={s:sg.name,t:qtxt(st.title||st.q||st.name||({cloze:'Summarize it',sort:'Sort it'})[st.t]||st.t)};Q=mkQ(sk);(R[st.t]||R.info)(card,st,done);"),
 # cloze: remember the sentence around each blank and the number of choices
 ("p.innerHTML=st.text.replace(/\\[\\[(.*?)\\]\\]/g,(m,g)=>{const o=g.split('|');qs.push({ans:o[0],q:Q()});",
  "p.innerHTML=st.text.replace(/\\[\\[(.*?)\\]\\]/g,(m,g,off)=>{const o=g.split('|');const tx=st.text,b0=Math.max(tx.lastIndexOf('. ',off),tx.lastIndexOf('? ',off),tx.lastIndexOf('! ',off)),e1=tx.slice(off+m.length).search(/[.?!](\\s|$)/),s0=b0<0?0:b0+2,sen=tx.slice(s0,e1<0?tx.length:off+m.length+e1+1).replace(/\\[\\[(.*?)\\]\\]/g,(mm,g2,o2)=>s0+o2===off?'___':g2.split('|')[0]);qs.push({ans:o[0],n:o.length,sen,q:Q()});"),
 ("const r=o.q.attempt(s.value===o.ans);",
  "const r=o.q.attempt(s.value===o.ans,{a:s.value,c:o.ans,n:o.n,q:o.sen});"),
 # multiple choice
 ("const r=q.attempt(i===0);",
  "const r=q.attempt(i===0,{a:t,c:st.opts[0],n:st.opts.length,q:st.q});"),
 # half-life table questions
 ("numOK(v,+a));const r=o.q.attempt(ok);",
  "numOK(v,+a));const r=o.q.attempt(ok,{a:v,c:[].concat(o.f.ans)[0],n:o.f.opts?o.f.opts.length:0,q:o.f.label});"),
 # fields (typed boxes / dropdowns)
 ("[].concat(o.f.ans).some(a=>normal(a)===normal(v));const r=o.q.attempt(ok);",
  "[].concat(o.f.ans).some(a=>normal(a)===normal(v));const r=o.q.attempt(ok,{a:v,c:[].concat(o.f.ans)[0],n:o.f.opts?o.f.opts.length:0,q:(st.q?qtxt(st.q).slice(0,90)+' | ':'')+o.f.label});"),
 # boxes (one scored item)
 ("const r=q.attempt(!miss);",
  "const r=q.attempt(!miss,{a:miss?cells.map(x=>x.value||'?').join(' '):null,c:cells.map(x=>x.dataset.v.split('|')[0]).join(' '),q:st.q||st.title});"),
 # scored sort
 ("chip._q.attempt(true)",
  "chip._q.attempt(true,{c:qlab(st.buckets[it[1]]),n:st.buckets.length,q:'Sort: '+qlab(it[0])})"),
 ("chip._q.attempt(false)",
  "chip._q.attempt(false,{a:qlab(st.buckets[bi]),c:qlab(st.buckets[it[1]]),n:st.buckets.length,q:'Sort: '+qlab(it[0])})"),
 # send the log with the results
 ("window.SendResults({activity:window.RESULTS_ACTIVITY,",
  "window.SendResults({v:2,answers:qRows(),activity:window.RESULTS_ACTIVITY,"),
]

import re
MODE = 'keep'
def setmode(s):
    return re.sub(r"const QMODE='\w+';", "const QMODE='%s';" % MODE, s)
def patch(path):
    s = open(path, encoding='utf-8').read()
    if 'answers-v1' in s:
        # engine was pre-patched: make sure the results hook (added later by the builder) sends the answers
        a, b = REPL[-1]
        if a in s and 'answers:qRows()' not in s: s = s.replace(a, b)
        open(path, 'w', encoding='utf-8').write(setmode(s))
        print('already patched, mode set to', MODE, path); return True
    if s.count(OLD_MKQ) != 1:
        print('FAIL no mkQ:', path); return False
    s = s.replace(OLD_MKQ, NEW_MKQ)
    applied = []
    for a, b in REPL:
        c = s.count(a)
        if c:
            s = s.replace(a, b); applied.append(c)
        else:
            applied.append(0)
    open(path, 'w', encoding='utf-8').write(setmode(s))
    print('ok', path, applied); return True

if __name__ == '__main__':
    args = sys.argv[1:]
    if args[:1] == ['--mode']:
        MODE = args[1]; args = args[2:]
        assert MODE in ('bin0', 'keep', 'strict')
    ok = all([patch(p) for p in args])
    sys.exit(0 if ok else 1)
