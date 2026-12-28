"""Write original Hindi timed subtitles from narration cues."""
from pathlib import Path
import copy_case,cricket,chintu,tiffin
def stamp(t):
    m,ms=divmod(round(t*1000),1000)
    h,m=divmod(m,3600)
    m,s=divmod(m,60)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'
for ep in (cricket,copy_case,chintu,tiffin):
    entries=[]
    lines=[h for h,_ in ep.pairs] if hasattr(ep,'pairs') else ep.script.splitlines()
    beats={(i,k):t for t,i,k,_ in ep.cues}
    for i,h in enumerate(lines):
        a=beats[i,0]
        b=beats.get((i+1,0),ep.duration)
        l=h.split('|')
        spil=len(l)>2 and b-a>3.6 and len(h)>46
        parts=[(a,beats[i,2],l[:2]),(beats[i,2],b,l[2:])] if spil else [(a,b,l)]
        for t0,t1,p in parts:
            body=' '.join(p)
            if len(body)>34:
                cut=min([n for n,c in enumerate(body) if c==' '],key=lambda n:abs(n-len(body)/2))
                body=body[:cut]+'\n'+body[cut+1:]
            entries.append(f'{len(entries)+1}\n{stamp(t0)} --> {stamp(t1)}\n{body}\n')
    out=ep.dst.with_suffix('.hi.srt')
    body='\n'.join(entries)
    if not out.exists() or out.read_text(encoding='utf-8-sig')!=body:
        out.write_text(body,encoding='utf-8-sig')
    print(ep.dst.name,len(entries),stamp(ep.duration))
