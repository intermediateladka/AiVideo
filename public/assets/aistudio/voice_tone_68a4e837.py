"""Adjust pitch and presence for the approved HindiStory reference only."""
import numpy as np
import parselmouth as pm
from scipy import signal
from parselmouth.praat import call

SR = 24000

def pitch_stats(sound):
    p = sound.to_pitch(.01, 73., 290.).selected_array['frequency']
    return np.percentile(p[p>0], [10,50,90]) if np.count_nonzero(p)>10 else None

def match_voice(x, target=112., formant=.975, amount=1.):
    x = np.asarray(x, dtype=np.float64).reshape(-1)
    sound = pm.Sound(x, sampling_frequency=SR)
    stats = pitch_stats(sound)
    if stats is not None:
        median = stats[1]
        new_pitch = np.clip(target, median*.79, median*1.04)
        corrected = call(sound, 'Change gender', 73., 290., formant, new_pitch, 1.13, 1.)
        x = corrected.values[0][:len(x)]
        if len(x) < sound.n_samples:
            x = np.pad(x, (0, sound.n_samples-len(x)))
    freq = [0,45,75,120,175,235,300,450,680,1100,1600,2100,3000,4300,6000,8000,10000,11500,12000]
    db = [-24,-13,-1,3.7,3.7,2.3,-.6,-1.9,-4.1,-5.1,-.4,.2,-.4,1.1,3.5,5.8,6.2,2,0]
    h = signal.firwin2(1025, freq, 10**(np.array(db)*amount/20),fs=SR)
    x = signal.fftconvolve(x,h,mode='same')
    # Soft level control with a short lookahead to leave consonants intact.
    env = np.sqrt(np.maximum(0, signal.fftconvolve(x*x, signal.windows.hann(2401)/1200, mode='same')))
    x *= np.clip((.115/np.maximum(env,.015))**.24,.62,1.18)
    return (.90*np.tanh(x*1.25/.90)).astype(np.float32)
