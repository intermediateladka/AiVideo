"""Join chapters without video re-encoding, mix the full song once, check timing."""
import subprocess as sp
import time
import sys
import av
import numpy as np
from scipy.signal import correlate
from bhajans import audio, song, work, out, duration, bounds, chapters, read_chapter

# Preserve the spoken prelude and leave the storm's own thunder intact.
effects=[
    (6.6,'bell',-20), (19,'shimmer',-22,-.18), (59,'wind',-23,.15),
    (110,'bell',-24), (171,'wind',-25,-.23), (230,'shimmer',-22),
    (251.85,'drum',-23), (284,'wind',-25,.2), (369,'shimmer',-24,-.2),
    (426,'wind',-25), (526.28,'bell',-21), (559,'wind',-26,.15),
    (641,'shimmer',-20), (690.65,'whoosh',-26,-.2), (751,'shimmer',-24,.15),
    (793.65,'bell',-22), (855,'shimmer',-22), (916,'wind',-25),
    (1003,'bell',-22), (1114.85,'wind',-24), (1183,'shimmer',-23),
    (1229,'bell',-20)
]

def mix():
    fx=work/'accent.wav'
    audio.track(fx,duration,effects,.105)
    target=work/'music.m4a'
    filters=('[0:a]aresample=48000,asetpts=N/SR/TB[m];'
             '[m][1:a]amix=inputs=2:normalize=0:duration=first,'
             'alimiter=limit=0.85:level=false:latency=true[out]')
    sp.run(audio.BASE+['-y','-i',str(song),'-i',str(fx),'-filter_complex',filters,
        '-map','[out]','-t',str(duration),'-c:a','aac','-b:a','256k',str(target)],check=True)
    fx.unlink()
    validate_sound(target)

def validate_sound(path):
    times=[0,49,251,524,790,1003,1033,1114,1229]
    def samples(src):
        # Decode in order to include AAC priming and edit-list handling.
        cmd=audio.BASE+['-i',str(src),'-map','0:a:0','-ar','12000','-ac','1','-f','f32le','-']
        chunks={}
        with sp.Popen(cmd,stdout=sp.PIPE) as proc:
            for second in range(1238):
                data=proc.stdout.read(12000*4)
                if any(at<=second<at+6 for at in times):
                    chunks[second]=np.frombuffer(data,dtype='<f4')
            proc.stdout.read()
            assert proc.wait()==0
        return [np.concatenate([chunks[t] for t in range(at,at+6)]) for at in times]
    for at,a,b in zip(times,samples(song),samples(path)):
        lag=correlate(b,a).argmax()-(len(a)-1)
        r=np.corrcoef(a,b)[0,1]
        print(f'{at}s offset {lag/12:.2f} ms, correlation {r:.4f}',flush=True)
        assert abs(lag)<12 and r>.96

def join():
    playlist=[]
    meta=[';FFMETADATA1','title=रामायण • रवीन्द्र जैन • भजनावली भाग २','artist=रवीन्द्र जैन']
    for n,title in enumerate(chapters):
        part=work/f'part{n}.mp4'
        count=2*(round(bounds[n+1]*15)-round(bounds[n]*15))
        with av.open(str(part)) as f:
            v=f.streams.video[0]
            print(n,v.frames,count,len(read_chapter(n)),flush=True)
            assert v.frames==count and (v.width,v.height)==(1080,1920)
            assert v.average_rate==30
        playlist.extend([f"file '{part.name}'",f'duration {count/30:.9f}'])
        meta.extend(['[CHAPTER]','TIMEBASE=1/1000',f'START={round(bounds[n]*1000)}',
            f'END={round(bounds[n+1]*1000)}',f'title={title}'])
    (work/'join.txt').write_text('\n'.join(playlist)+'\n',encoding='utf8')
    (work/'chapters.txt').write_text('\n'.join(meta)+'\n',encoding='utf8')
    tmp=work/'final.tmp.mp4'
    sp.run(audio.BASE+['-y','-f','concat','-safe','1','-i',str(work/'join.txt'),
        '-i',str(work/'music.m4a'),'-f','ffmetadata','-i',str(work/'chapters.txt'),
        '-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2',
        '-metadata:s:a:0','language=hin','-c','copy','-movflags','+faststart',str(tmp)],check=True)
    with av.open(str(tmp)) as f:
        v,a=f.streams.video[0],f.streams.audio[0]
        assert v.frames==2*round(duration*15) and v.average_rate==30
        assert v.codec_context.name=='h264' and a.codec_context.name=='aac'
        assert (a.channels,a.sample_rate)==(2,48000) and len(f.chapters())==6
        assert abs(float(v.duration*v.time_base)-duration)<.034
        assert abs(float(a.duration*a.time_base)-duration)<.025
        assert v.start_time==a.start_time==0
        print('Verified',v.frames,'frames',len(f.chapters()),'chapters',flush=True)
    validate_sound(tmp)
    sp.run(audio.BASE+['-i',str(tmp),'-map','0:v:0','-map','0:a:0','-f','null','-'],check=True)
    tmp.rename(out)
    print(out,out.stat().st_size,flush=True)

if __name__=='__main__':
    if 'mix' in sys.argv:mix()
    if 'join' in sys.argv:join()
