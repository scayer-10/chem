import soundfile as sf,json,numpy as np,sys
from kokoro_onnx import Kokoro
from script import L
k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin'); V=sys.argv[1]; out=[]; t=0; parts=[]
for id,x,g in L:
    if x:
        s,r=k.create(x,voice=V,speed=.92,lang='en-us')
        i=np.where(abs(s)>.008)[0]; s=s[max(0,i[0]-600):i[-1]+2400]; n=len(s); s[-600:]*=np.linspace(1,0,600)
        parts.append(s); out.append(dict(id=id,text=x,t0=round(t,3),t1=round(t+n/r,3))); t+=n/r
        print(id,round(out[-1]['t0'],2),round(n/r,2), k.tokenizer.phonemize(x)[:110])
    parts.append(np.zeros(int(g*24000),dtype=np.float32)); t+=int(g*24000)/24000
sf.write(f'vo_{V}.wav',np.concatenate(parts),24000); json.dump(dict(dur=t,lines=out),open('timing.json','w'),indent=1); print(t)
