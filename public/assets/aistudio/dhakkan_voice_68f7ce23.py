"""Record lines separately, keeping the two approved lines untouched."""
from voice_clone import HindiStory, OUT, sentences, RATE
from voice_tone import match_voice
from pathlib import Path
import numpy as np
from scipy.io import wavfile
import sys,time
folder=Path(__file__).resolve().parent/'dhakkan'
folder.mkdir(exist_ok=True)
script=(OUT/'Chintu-Dus-Dhakkan-Hindi.txt').read_text(encoding='utf-8-sig')
rows=list(sentences(script))
assert len(rows)==33
if __name__=='__main__':
    model=HindiStory()
    for i in (list(map(int,sys.argv[1:])) or range(2,len(rows))):
        dest=folder/f'{i:02}.wav'
        if dest.exists() and not sys.argv[1:]: continue
        start=time.monotonic()
        for attempt in range(3):
            model.rng=np.random.default_rng(107+i*3+attempt+len(sys.argv)*321)
            print(i,rows[i],flush=True)
            try:
                audio=model.speech(rows[i])
                audio=match_voice(audio*.89/np.max(np.abs(audio)))
                length=len(audio)/RATE
                if length < len(rows[i].split())*.143 or length>1.5+len(rows[i].split())*.57:
                    raise ValueError('Outside normal pace')
                wavfile.write(dest,RATE,np.round(audio*29000/np.max(np.abs(audio))).astype(np.int16))
                print('Saved',i,round(length,2),round(time.monotonic()-start,1),flush=True)
                break
            except (RuntimeError,ValueError) as exc:
                print('Retry',i,exc,flush=True)
