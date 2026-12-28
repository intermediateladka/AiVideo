"""Original instrumental underscore, Foley and final voice mix."""
from chintu import folder,dst,tempo,duration,BASE
import numpy as np
import subprocess as sp
from scipy.signal import butter,sosfilt
from audio import synth

rate=48000
size=round(duration*rate)
bed=np.zeros((size,2),np.float32)
rng=np.random.default_rng(119)
def put(at,wave,gain,pan=0):
    j=round(at*rate)
    z=wave[:max(0,size-j)]
    if len(z):bed[j:j+len(z)]+=z[:,None]*gain*np.sqrt([1-pan,1+pan])
def note(at,midi,gain,pan=0,d=1.1,kind='pluck'):
    f=440*2**((midi-69)/12)
    t=np.arange(round(d*rate))/rate
    p=2*np.pi*t*f
    if kind=='pluck':
        y=(np.sin(p)+.47*np.sin(p*2.001)+.18*np.sin(p*3.002)+.09*np.sin(p*4))*np.exp(-5.5*t)
    elif kind=='bass':
        y=(np.sin(p)+.24*np.sin(2*p))*np.exp(-3.4*t)
    elif kind=='marimba':
        y=(np.sin(p)*np.exp(-4*t)+.28*np.sin(p*4.04)*np.exp(-16*t))
    elif kind=='ring':
        y=(np.sin(p)+.62*np.sin(p*2.72)+.3*np.sin(p*4.66))*np.exp(-4.3*t)
    y*=np.clip(t*280,0,1)*np.clip((d-t)*30,0,1)
    put(at,y,gain,pan)
def noise(d,lo,hi):
    s=sosfilt(butter(2,[lo,hi],fs=rate,btype='band',output='sos'),rng.standard_normal(round(d*rate)))
    return s/np.max(np.abs(s))
def cartoon(t0,f,delta,d,amp):
    t=np.arange(round(d*rate))/rate
    put(t0,np.sin(2*np.pi*(t*f+.5*t*t*delta/d))*np.sin(np.pi*t/d)**1.25,amp)
def music():
    step=60/114
    chords=[[50,57,62,66,69],[47,54,62,66,71],[43,55,59,62,67],[45,52,57,61,64],
            [50,57,62,66,69],[54,57,61,66,69],[43,55,59,62,67],[45,52,57,62,64]]
    tune=[69,73,74,76,74,73,71,69,67,69,71,74,73,71,69,64]
    for bar in range(31):
        chord=chords[bar%8]
        for beat in range(4):
            t=(bar*4+beat)*step
            if 52.25<t<55.92 or 63.1<t<65.1:continue
            if beat in (0,2):note(t,chord[0]-12,.049,0,.82,'bass')
            if beat in (1,3):
                for j,n in enumerate(chord[1:]):note(t+j*.009,n,.017,-.34,.7)
                put(t,noise(.15,950,6400)*np.exp(-np.arange(7200)/1520),.02,.3)
            if beat==0 or beat==2:
                put(t,synth('drum',19),.028)
            if bar%4!=2:
                note(t+(.25*step if beat==3 else 0),tune[(bar*4+beat)%16],.018,.28,.78,'marimba')
            if beat in [0,2]:
                note(t+.5*step,chord[3],.014,-.2,.42)
    for i,n in enumerate([62,66,69,74]):note(66.04+i*.115,n,.059,-.3+i*.2,1.1,'marimba')
def foley():
    for t in [.06,.35,50.89,51.19]:note(t,86,.047,.18,1.1,'ring')
    for t in [1.02,4.85,8.6,10.5,15.12,22.24,28,32.75,41.46,44.2,50.88,59.56,65.18]:
        cartoon(t,340,480,.126,.044)
    for t in [6.58,12.03,18,24.84,30.08,34.68,45.93,52.09,58.63]:
        put(t,synth('whoosh',101)[:],.034,-.13)
    for t in [10.47,44.17]:put(t,synth('shimmer',21),.044)
    for t in [*np.arange(34.9,39.2,.41),*np.arange(52.5,54.3,.5)]:
        put(t,synth('click',10),.036,-.28)
    for t in [54.48,54.77,55.04,55.65,55.96,60.19,60.49]:
        x=np.arange(13440)/rate
        y=(.73*np.sin(2*np.pi*172*x)+np.sin(2*np.pi*478*x)+.64*np.sin(2*np.pi*611*x)+noise(.28,1200,6000))*np.exp(-28*x)
        put(t,y,.076,.1)
    for t in [51.03,51.78]:cartoon(t,328,-201,.15,.046)
    for t in [39.94,40.19,40.44,40.62,40.88]:
        cartoon(t,488,-166,.115,.026)
    for t in [65.25,65.52]:put(t,synth('drum',21),.072)
def finish():
    music();foley()
    bed[-24000:]*=np.linspace(1,0,24000)[:,None]
    voice=sp.check_output(BASE+['-i',str(folder/'voice.mp3'),'-af',f'atempo={tempo},highpass=f=79,acompressor=threshold=0.14:ratio=2.6:attack=8:release=120,aresample=48000','-ac','1','-f','f32le','-'])
    v=np.frombuffer(voice,'<f4')[:size]
    v=v*(.79/np.max(abs(v)))
    mix=bed.copy()
    mix[:len(v)]+=v[:,None]
    print('Voice and music RMS',np.sqrt(np.mean(v*v)),np.sqrt(np.mean(bed*bed)),np.max(abs(mix)))
    scratch=folder/'story.tmp.mp4'
    args=BASE+['-y','-i',str(folder/'picture.mp4'),'-f','f32le','-ac','2','-ar','48000','-i','pipe:0',
         '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','224k','-af',
         'alimiter=limit=0.9:level=false:latency=true','-metadata','title=Chintu Roz Late Kyun Aata Hai?',
         '-metadata:s:a:0','language=hin','-movflags','+faststart',str(scratch)]
    sp.run(args,input=mix.astype('<f4').tobytes(),check=True)
    sp.run(BASE+['-i',str(scratch),'-f','null','-'],check=True)
    scratch.replace(dst)
    print(dst,dst.stat().st_size)
if __name__=='__main__':finish()
