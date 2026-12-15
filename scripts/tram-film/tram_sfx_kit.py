import numpy as np, sys, subprocess
SR=44100
rng=np.random.default_rng(5)
def buf(sec): return np.zeros((2,int(SR*sec)))
def env(n,att,dec):
    t=np.arange(n)/SR; a=np.minimum(t/max(att,1e-4),1); return a*np.exp(-np.maximum(t-att,0)/dec)
def band(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0; return np.fft.irfft(X,len(x))
def put(b,at,sig,gain=1,pan=0):
    i=int(at*SR); n=min(len(sig),b.shape[1]-i)
    if n<=0: return
    l=np.cos((pan+1)*np.pi/4); r=np.sin((pan+1)*np.pi/4)
    b[0,i:i+n]+=sig[:n]*gain*l*1.414; b[1,i:i+n]+=sig[:n]*gain*r*1.414
def tone(freqs,length,att=0.003,dec=0.3,glide=1.0):
    n=int(SR*length); t=np.arange(n)/SR; s=np.zeros(n)
    for f,a in freqs:
        ff=f*glide**(t/length); s+=a*np.sin(2*np.pi*np.cumsum(ff)/SR)
    return s*env(n,att,dec)
def noise(length,lo,hi,att=0.003,dec=0.1):
    n=int(SR*length); return band(rng.standard_normal(n),lo,hi)*env(n,att,dec)
def swell(length,lo,hi,peak=0.5):
    n=int(SR*length); t=np.linspace(0,1,n); e=np.sin(np.pi*t)**2
    return band(rng.standard_normal(n),lo,hi)*e
def reverb(b,wet=0.18,sec=1.6):
    n=int(SR*sec); ir=rng.standard_normal(n)*np.exp(-np.arange(n)/SR/ (sec/5)); ir/=np.sqrt((ir**2).sum())
    out=b.copy()
    for ch in range(2):
        L=b.shape[1]+n; out[ch]+=wet*np.fft.irfft(np.fft.rfft(b[ch],L)*np.fft.rfft(ir,L),L)[:b.shape[1]]
    return out
def save(b,path):
    b=reverb(b); peak=np.abs(b).max(); b=np.tanh(b/peak*1.3)*0.9
    raw=(b.T.astype(np.float32)).tobytes()
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','aac','-b:a','128k','-f','adts',path],input=raw,check=True)
