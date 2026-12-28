"""Music analysis and original, sample-timed stereo effects."""
import wave
import subprocess as sp
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, find_peaks

RATE = 48000
ROOT = Path(__file__).resolve().parent.parent
FF = str(next((ROOT/'Sunderkand_01/bin').rglob('ffmpeg*.exe')))
BASE = [FF, '-nostdin', '-v', 'error', '-xerror']
LENGTH = dict(bell=3.2, shimmer=1.7, wind=3.8, whoosh=.72,
              arrow=.54, vinyl=2.6, click=.18, drum=.85)

def analyse(source, start, length):
    cmd = BASE + ['-ss', str(start), '-i', str(source)]
    if length is not None:
        cmd += ['-t', str(length)]
    cmd += ['-map','0:a:0','-ac','1','-ar','12000','-f','f32le','-']
    x = np.frombuffer(sp.check_output(cmd), '<f4')
    if len(x) < 1200:
        raise ValueError('Need at least 0.1 s of audio in this range')
    squares = np.pad(x, (0, -len(x)%400)).reshape(-1,400)**2
    rms = np.sqrt(squares.mean(axis=1))
    level = max(.003, np.percentile(rms, 92))
    energy = np.clip(rms / level, 0, 1)
    strength = np.diff(energy, prepend=0)
    peaks = find_peaks(strength, distance=7, prominence=.1)[0] / 30
    return len(x)/12000, energy, peaks, level

def synth(name, seed):
    rng = np.random.default_rng(seed)
    t = np.arange(round(RATE * LENGTH[name]))/RATE
    def tone(hz):
        return np.sin(2*np.pi*hz*t)
    def noise(lo, hi):
        sos = butter(3, (lo,hi), btype='bandpass', fs=RATE, output='sos')
        return sosfilt(sos, rng.normal(size=t.size))
    if name == 'bell':
        y = sum(a * tone(f) * np.exp(-t*d) for f,a,d in
                [(523,.8,1.35),(525,.3,1.7),(1046,.44,1.85),
                 (1393,.51,2.6),(2054,.28,3),(3279,.17,6.5)])
    elif name == 'shimmer':
        y = np.zeros_like(t)
        for i,hz in enumerate([1318,1568,1976,2637,3136]):
            u = np.maximum(t-i*.077, 0)
            y += np.sin(2*np.pi*hz*u)*np.exp(-4.1*u)*np.minimum(1,u*200)
    elif name in ('wind','whoosh','arrow'):
        u = t/t[-1]
        y = noise(130,1100) + noise(1300,6400)*u*.35
        y *= np.sin(np.pi*u)**(1.5 if name=='wind' else 4)
        if name == 'arrow':
            y += .15*np.sin(2*np.pi*(2000*t-1100*t*t))*np.sin(np.pi*u)**4
    elif name == 'vinyl':
        y = noise(900,6400)*.08
        for j in rng.integers(0,len(y)-96,90):
            y[j:j+96] += rng.uniform(.15,.75)*rng.normal(size=96)*np.exp(-np.arange(96)/12)
    elif name == 'click':
        y = (noise(300,4000)+tone(750)*.3)*np.exp(-t*68)
    elif name == 'drum':
        y = np.sin(2*np.pi*(85*t+3.2*(1-np.exp(-23*t))))*np.exp(-6*t)
    else:
        raise ValueError(name)
    y *= np.minimum(t/.004,1)*np.minimum((t[-1]-t)/.06,1)
    return y / max(1e-6,np.max(np.abs(y)))

def track(path, duration, effects, level):
    # A sparse event list keeps memory independent of the length of the song.
    events = sorted(effects, key=lambda item:item[0])
    total = round(duration*RATE)
    active = []
    j = 0
    with wave.open(str(path),'wb') as out:
        out.setparams((2,2,RATE,0,'NONE','NONE'))
        for pos in range(0,total,RATE):
            end = min(pos+RATE,total)
            mix = np.zeros((end-pos,2))
            while j < len(events) and round(events[j][0]*RATE) < end:
                at,name,db,*extra = events[j]
                pan = extra[0] if extra else 0
                if not 0 <= at < duration or not -60 <= db <= 0 or not -1 <= pan <= 1:
                    raise ValueError(events[j])
                sound = synth(name, j+38)
                scale = min(.4,level*3) * 10**(db/20)
                stereo = sound[:,None] * (scale*np.sqrt([1-pan,1+pan]))
                active.append((round(at*RATE),stereo))
                j += 1
            for start,snd in active:
                a,b = max(start,pos), min(end,start+len(snd))
                mix[a-pos:b-pos] += snd[a-start:b-start]
            active = [(i,s) for i,s in active if i+len(s)>end]
            mix *= np.clip((total-1-np.arange(pos,end))/(.04*RATE),0,1)[:,None]
            out.writeframes(np.rint(np.clip(mix,-1,1)*32767).astype('<i2').tobytes())
