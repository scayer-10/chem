import numpy as np,json,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
SR=48000;TM=json.load(open('timing.json'));D=TM['dur'];N=int(D*SR)+SR;L={l['id']:l for l in TM['lines']};T=lambda i:L[i]['t0'];E=lambda i:L[i]['t1']
rg=np.random.default_rng(4);mus=np.zeros((N,2));fx=np.zeros((N,2))
def lp(x,f,o=2):return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x,axis=0)
def hp(x,f,o=2):return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x,axis=0)
def put(b,x,t,g=1,pan=0):
    i=int(t*SR);
    if i<0: x=x[-i:];i=0
    n=min(len(x),N-i)
    if n<=0:return
    if x.ndim==1:x=np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)],1)*1.414
    b[i:i+n]+=x[:n]*g
f=lambda m:440*2**((m-69)/12)
def pad(ns,dur,br=900,a=2.2,r=2.6):
    n=int((dur+r)*SR);t=np.arange(n)/SR;o=np.zeros((n,2))
    for m in ns:
        for d in(-.07,.0,.06):
            for c in(0,1):
                ph=rg.random()*6.28;w=f(m+d*(1 if c else -1));s=sum(np.sin(2*np.pi*w*k*t+ph*k)/k**1.5 for k in range(1,9));o[:,c]+=s*(1+.15*np.sin(2*np.pi*(.11+.05*rg.random())*t+ph))
    o=lp(o,br);e=np.clip(t/a,0,1)**1.5*np.clip((dur+r-t)/r,0,1)**1.5;return o*e[:,None]/len(ns)/3
def note(m,dur=3.5,v=1):
    t=np.arange(int(dur*SR))/SR;w=f(m);return v*sum(np.sin(2*np.pi*w*k*(1+.0004*k*k)*t)*np.exp(-t*(1.1+k*.9))/k**1.3 for k in range(1,7))*np.minimum(1,t/.006)
def noise(d):return rg.standard_normal((int(d*SR),2))
def boom(d=4,f0=70,f1=28,g=1):
    t=np.arange(int(d*SR))/SR;ph=2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*6))/SR;s=np.tanh(1.6*np.sin(ph))*np.exp(-t*1.5);n=lp(noise(d),900)*np.exp(-t*4)[:,None]*1.2;return (np.stack([s,s],1)+n)*g
def riser(d,lo=200,hi=3500):
    n=int(d*SR);x=noise(d);t=np.linspace(0,1,n);out=np.zeros_like(x)
    a=lp(x,lo);b=lp(x,hi);k=(t**2)[:,None];out=a*(1-k)+b*k*.5;return out*(t**2.2)[:,None]
def ping(m,d=.5):t=np.arange(int(d*SR))/SR;return np.sin(2*np.pi*f(m)*t)*np.exp(-t*11)*np.minimum(1,t/.003)
TS=T('c4')+.28;TH=E('c2')-.9;tF=T('g5')+2.35;tSl=E('g5')+.35;tFl=E('g8')+.35
# --- harmony by section (D minor family)
def seq(t0,t1,chs,bar,br,g):
    t=t0;i=0
    while t<t1-.5:
        d=min(bar,t1-t);put(mus,pad(chs[i%len(chs)],d,br),t,g);t+=bar;i+=1
Dm=[38,50,57,62,65];Bb=[34,46,58,62,65];F=[41,53,57,60,65];C=[36,48,55,60,64];Gm=[43,50,58,62,67];A=[33,45,52,57,61]
seq(0,E('a2'),[Dm,Bb],6.5,700,.5);put(mus,pad([38,45,50,57,62,66,69],4.3,2200,1.0,2.5),E('a2')+.2,.85)
seq(T('b1'),TH,[Dm,F,Gm,Bb],6.2,850,.45)
put(mus,pad([38,39,50],TS-TH-.4,600,1.5,.2),TH,.55)
seq(TS+1.2,T('d1'),[Bb,F,C,Dm],5.6,950,.45)
seq(T('d1'),T('e1')-.2,[Dm,Bb,Gm,A],4.2,1300,.5)
seq(T('e1'),T('f1'),[Dm,Gm,Bb,C],7.2,750,.42);seq(T('f1'),T('g1')-.2,[F,C,Bb,F],5.0,1200,.5)
seq(T('g1'),tF,[[38,45,50,51],[36,43,50,51],[34,46,50,53],[38,45,50,56]],7,480,.55)
put(mus,pad([38,50,56,57],tFl-tSl-.4,900,3,.25),tSl+.4,.5);put(mus,pad([62,68,69,74],tFl-T('g7')-.3,2600,9,.1),T('g7'),.4)
# after the flash: near silence, then sparse piano
t=E('g8')+4.0;mel=[(0,62),(2.6,65),(5.2,60),(7.8,57),(10.4,62),(12.6,58),(14.6,57)]
for d,m in mel:put(mus,note(m,6),t+d,.16,.1);put(mus,note(m-12,6),t+d,.09,-.1)
put(mus,pad([38,50,57,65],T('i1')-T('h2')+1.2,520,4,3),T('h2'),.38)
seq(T('i2')-.3,D-1.2,[Bb,C,[38,50,57,62,66,69]],5.4,1500,.5)
# pulse: heartbeat ostinato for the chain/build sections
def pulse(t0,t1,step,ns,g0,g1):
    t=t0;i=0
    while t<t1:
        k=(t-t0)/(t1-t0);x=np.arange(int(.35*SR))/SR;w=f(ns[i%len(ns)]);s=np.sin(2*np.pi*w*x+1.2*np.sin(2*np.pi*w*2*x)*np.exp(-x*20))*np.exp(-x*10)*np.minimum(1,x/.004);put(mus,s,t,g0+(g1-g0)*k,.35*(-1)**i);t+=step;i+=1
pulse(T('b1')+.6,TH,.5,[50,57,62,57],.035,.06);pulse(T('d1')+.5,T('e1'),.25,[50,57,62,65,69,65,62,57],.05,.14);pulse(T('e4'),T('g1')-.6,.5,[53,60,65,60],.05,.075)
pulse(T('g3'),tF,1.0,[38,38],.10,.2);pulse(T('g7'),tFl-.35,.25,[50,51,50,56],.06,.2)
# --- effects tied to picture
for tt in(3.3,5.0,6.6,9.3):put(fx,ping(74+rg.integers(0,3)*3,.9),tt,.10,rg.uniform(-.6,.6))
put(fx,riser(E('a2')+.45-T('a2')-3),T('a2')+3.2,.10);put(fx,boom(4,60,30),E('a2')+.4,.42)
for tt in(T('b2'),T('b3')):put(fx,note(74,2),tt,.06)
put(fx,riser(TH-T('c1')-1),T('c1')+1,.12);put(fx,boom(1.2,110,50),TH,.32)
w=np.arange(int((TS-T('c3'))*SR))/SR;put(fx,np.sin(2*np.pi*(46+6*np.sin(2*np.pi*1.35*w))*w)*np.linspace(.2,1,len(w)),T('c3'),.16)
put(fx,riser(TS-T('c3')-.6),T('c3')+.55,.28);put(fx,boom(5,90,26),TS,.75)
for i in range(3):put(fx,ping(81+i*3,1.2),TS+.12+i*.09,.10,(-.6,0,.6)[i])
put(fx,boom(3,55,30),T('c7')+2.6,.25)
th=[T('d2')+1.25,T('d3')+1.35,T('d3')+2.75,T('d3')+4.05]
put(fx,boom(3,85,32),th[0]+.6,.6);put(fx,boom(2.5,95,36),th[1]+.2,.5);put(fx,boom(2.5,100,36),th[2]+.25,.6);put(fx,boom(3.5,110,30),th[3]+.3,.8)
for i in range(110):tt=th[3]+.4+rg.random()**.7*3.2;put(fx,ping(70+rg.integers(0,18),.25),tt,.022,rg.uniform(-.9,.9))
for tt in(T('e2')-.1,T('e2')+.4,T('e2')+1.8,T('e2')+3.4,T('e2')+5.1):put(fx,ping(76,.5),tt,.07,rg.uniform(-.5,.5));put(fx,boom(.8,90,50),tt,.12)
t=T('e4')+2.6
while t<T('f3'):put(fx,ping(rg.choice([72,76,79,84]),.3),t,.028,rg.uniform(-.7,.7));t+=.19
hum=np.arange(int((T('g1')+2-T('f3'))*SR))/SR;put(fx,(np.sin(2*np.pi*60*hum)+.4*np.sin(2*np.pi*120*hum))*np.clip(hum/2,0,1)*np.clip((hum[-1]-hum)/1,0,1),T('f3')+.3,.05)
put(fx,riser(1.9),T('g1')+.1,.3);put(fx,boom(4,60,26),T('g2')-.1,.5)
x=lp(noise(2.0),700)*np.sin(np.linspace(0,np.pi,int(2*SR)))[:,None];put(fx,x,T('g3')+.1,.18)   # casing opens
put(fx,boom(2.5,140,40),tF,.75);d=tSl-tF;put(fx,riser(d,300,2500),tF,.4)
m=np.arange(int(3*SR))/SR;cl=sum(np.sin(2*np.pi*q*m)*np.exp(-m*k) for q,k in((217,3),(549,4.5),(911,6),(1430,8)));put(fx,cl*np.minimum(1,m/.001),tSl,.16);put(fx,boom(4,120,28),tSl,.95)
put(fx,riser(tFl-T('g7')-1.5,150,6000),T('g7')+1.5,.42)
a=lambda i:T('g7')+.2+(tFl-.5-T('g7')-.2)*(1-.86**i)/(1-.86**10)
for i in range(11):
    put(fx,boom(1.2,90+i*6,40),a(i),.18+.03*i)
    for k in range(min(2**i,40)):put(fx,ping(70+rg.integers(0,20),.2),a(i)+rg.random()*.5,.02,rg.uniform(-.9,.9))
# hard cut at the flash, then distant rumble
def cut(b,t0,t1):
    i,j=int(t0*SR),int(t1*SR);b[i:i+960]*=np.linspace(1,0,960)[:,None];b[i+960:j]=0
cut(mus,tFl-.02,E('g8')+3.9);cut(fx,tFl-.02,tFl+1.2)
r=lp(noise(11),95,4);tt=np.arange(len(r))/SR;put(fx,r*(np.clip(tt/1.2,0,1)*np.exp(-tt*.33))[:,None],tFl+1.25,2.6);put(fx,boom(6,45,20),tFl+1.25,.8)
wv=lp(noise(T('i1')-E('h1')+2),420);tt=np.arange(len(wv))/SR;put(fx,wv*((.5+.5*np.sin(2*np.pi*.14*tt))*np.clip(tt/2,0,1)*np.clip((tt[-1]-tt)/2,0,1))[:,None],E('h1'),.09)
put(fx,boom(3,50,25),T('i1')+2.1,.4);ts=T('i2')+2.75;put(fx,riser(1.6),ts-1.6,.18);put(fx,boom(4,80,28),ts,.6)
# reverb
ir=noise(3.2)*np.exp(-np.arange(int(3.2*SR))/SR*2.1)[:,None];ir=lp(hp(ir,180),5200);ir/=np.sqrt((ir**2).sum(0))
def rev(b,w):return b+w*np.stack([fftconvolve(b[:,c],ir[:,c])[:N] for c in(0,1)],1)
mus=rev(mus,.45);fx=rev(fx,.22)
# keep the silence after the flash truly quiet
v,_=sf.read('../tts/vo_af_heart.wav');v=resample_poly(v,2,1);vo=np.zeros(N);vo[:min(N,len(v))]=v[:N]
vo=hp(vo,75);vo=vo+.18*lp(vo,220);  # warmth
env=np.sqrt(np.maximum(lp(vo**2,12,1),1e-9));g=np.minimum(1,(.11/np.maximum(env,.11))**.35);vo=vo*g
vo/=np.sqrt(np.mean(vo[abs(vo)>.01]**2));vs=np.stack([vo,vo],1);vs=vs+.035*np.stack([fftconvolve(vo,ir[:,c])[:N] for c in(0,1)],1)
act=np.zeros(N)
for l in TM['lines']:act[int((l['t0']-.15)*SR):int((l['t1']+.2)*SR)]=1
k=np.hanning(int(.5*SR));k/=k.sum();act=fftconvolve(act,k,'same');duck=(1-.42*act)[:,None]
nm=lambda b:b/np.sqrt(np.mean(b[(abs(b)>1e-4).any(1)]**2))
M=nm(mus)*.050*duck;F_=nm(fx)*.066*(1-.62*act)[:,None];Vv=vs*.125
mix=M+F_+Vv;mix*=np.clip((D-np.arange(N)/SR)/1.2,0,1)[:,None];mix=np.tanh(mix*1.15)/1.15;mix=mix[:int(D*SR)]
sf.write('mix_raw.wav',mix,SR,subtype='PCM_24');sf.write('bed.wav',(M+F_)[:int(D*SR)],SR)
db=lambda x:20*np.log10(np.sqrt(np.mean(x**2))+1e-9)
print('peak',abs(mix).max())
for l in TM['lines']:
    a,b=int(l['t0']*SR),int(l['t1']*SR);print(l['id'],'voice-bed dB %.1f'%(db(Vv[a:b])-db((M+F_)[a:b])),end='  ')
print()
