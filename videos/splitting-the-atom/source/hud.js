import {clamp,ss,lerp,win} from './lib.js';
export const RED='#ff5a4d',YEL='#ffc933',ORG='#ff9a3d',BLU='#8cc4ff',WHITE='#fff';
export function hud(x){
 const tx=(s,X,Y,size,{f='Sans',w=500,c='#fff',a=1,al='left',ls=0,sh=true}={})=>{if(a<=.003)return;x.save();x.globalAlpha=clamp(a);x.font=`${w} ${size}px ${f}`;x.letterSpacing=ls+'px';x.textAlign=al;x.textBaseline='alphabetic';if(sh){x.shadowColor='rgba(0,0,0,.75)';x.shadowBlur=size*.45}x.fillStyle=c;x.fillText(s,X,Y);x.restore()};
 const H={x,tx,
 // key term: big serif, thin rule, short definition
 term(t,a,b,s,defs,o={}){const{X=120,Y=850,c='#fff',size=92}=o;const k=win(t,a,b,.7,.5);if(k<=0)return;const u=ss(a,a+.9,t);x.save();x.globalAlpha=k;const w=(x.font=`600 ${size}px Doc`,x.measureText(s).width);
  const g=x.createLinearGradient(X-120,0,X+Math.max(w,900)+160,0);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.filter='blur(30px)';x.fillStyle=g;x.fillRect(X-160,Y-size-20,Math.max(w,900)+260,size+70+defs.length*46);x.filter='none';x.restore();
  tx(s,X+(1-u)*-26,Y,size,{f:'Doc',w:600,c,a:k});x.save();x.globalAlpha=k;x.fillStyle=o.rule||YEL;x.fillRect(X+2,Y+24,120*u,5);x.restore();
  defs.forEach((d,i)=>tx(d,X,Y+80+i*46,37,{a:k*ss(a+.35+i*.12,a+1+i*.12,t),c:'#e9eef6'}))},
 // label with leader line to a projected 3D point
 label(t,a,b,P,s,o={}){const k=win(t,a,b,.45,.4);if(k<=0||!P)return;const{dx=170,dy=-120,c='#fff',sub,size=40,dot=true}=o;const u=ss(a,a+.6,t),X=P[0]+dx,Y=P[1]+dy,L=dx>=0;x.save();x.globalAlpha=k;x.strokeStyle=c;x.lineWidth=2.5;x.shadowColor='rgba(0,0,0,.8)';x.shadowBlur=8;x.beginPath();x.moveTo(P[0],P[1]);x.lineTo(lerp(P[0],X,u),lerp(P[1],Y,u));x.stroke();if(dot){x.beginPath();x.arc(P[0],P[1],6,0,7);x.fillStyle=c;x.fill()}x.restore();
  tx(s,X+(L?14:-14),Y+(sub?-2:size*.34),size,{w:600,c,a:k*u,al:L?'left':'right'});if(sub)tx(sub,X+(L?14:-14),Y+36,30,{a:k*u,c:'#dfe6f0',al:L?'left':'right'})},
 // recurring motif: how many fissions per step
 strip(t,a,b,rows,title,c,o={}){const k=win(t,a,b,.5,.5);if(k<=0)return;const X=o.X??1290,Y=o.Y??840,step=o.step??135;tx(title,X-8,Y-(o.up??92),32,{w:600,a:k,c:'#e9eef6'});rows.forEach((n,i)=>{const at=o.times?o.times[i]:a+.4+i*.7;const q=ss(at,at+.35,t)*k;if(q<=0)return;const cx=X+i*step+36;x.save();x.globalAlpha=q;x.fillStyle=c;x.shadowColor=c;x.shadowBlur=22;const pop=1+.5*(1-ss(at,at+.5,t));x.beginPath();x.arc(cx,Y,42*pop,0,7);x.globalAlpha=q*.22;x.fill();x.globalAlpha=q;x.lineWidth=3;x.strokeStyle=c;x.stroke();x.restore();tx(String(n),cx,Y+15,44,{f:'Doc',w:600,a:q,al:'center'});if(i<rows.length-1&&t>at+.3){x.save();x.globalAlpha=k*.8*ss(at+.3,at+.6,t);x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.moveTo(cx+52,Y);x.lineTo(cx+step-54,Y);x.moveTo(cx+step-64,Y-8);x.lineTo(cx+step-54,Y);x.lineTo(cx+step-64,Y+8);x.stroke();x.restore()}})}};
 return H}
