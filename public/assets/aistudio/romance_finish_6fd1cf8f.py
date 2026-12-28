"""Assemble the songbook with an original AAC track and a vinyl mix."""
import sys
import subprocess as sp
import numpy as np
from scipy.signal import correlate
import av
import audio
from romance import src,dst,work,cuts,titles,FPS,RATE

def mix():
    fx=work/'vinyl.wav'
    events=[]
    for n,at in enumerate(cuts[:-1]):
        at=max(0,at-.23)
        events.extend([(at,'click',-24),(at,'vinyl',-17 if n else -14)])
    audio.track(fx,cuts[-1],events,.11)
    filt=('[0:a]aresample=48000,asetpts=N/SR/TB[m];'
          '[m][1:a]amix=inputs=2:normalize=0:duration=first,'
          'alimiter=limit=0.89:level=false:latency=true[a]')
    sp.run(audio.BASE+['-y','-i',str(src),'-i',str(fx),'-filter_complex',filt,
        '-map','[a]','-t',str(cuts[-1]),'-c:a','aac','-b:a','224k',str(work/'mixed.m4a')],check=True)
    fx.unlink()
    print('Stereo mix ready',flush=True)

def verify_alignment(movie):
    times=[int(v)+6 for v in cuts[:-1]]+[2666]
    def sample(path):
        cmd=audio.BASE+['-i',str(path),'-map','0:a:0','-ar','12000','-ac','1','-f','f32le','-']
        chunks={}
        with sp.Popen(cmd,stdout=sp.PIPE) as proc:
            for s in range(2675):
                block=proc.stdout.read(48000)
                if any(t<=s<t+5 for t in times):
                    chunks[s]=np.frombuffer(block,dtype='<f4')
            proc.stdout.read()
            if proc.wait():raise RuntimeError('decode error')
        return [np.concatenate([chunks[i] for i in range(t,t+5)]) for t in times]
    for t,x,y in zip(times,sample(src),sample(movie)):
        lag=correlate(y,x).argmax()-(len(x)-1)
        quality=np.corrcoef(x,y)[0,1]
        print(f'{t}s offset {lag/12:.2f} ms, correlation {quality:.4f}',flush=True)
        assert abs(lag)<12 and quality>.965

def join():
    playlist=[]
    tags=[';FFMETADATA1','title=सुनहरे नग़मे • 50s and 60s']
    for n,title in enumerate(titles):
        filename=f'roll{n}.mp4'
        count=(round(cuts[n+1]*RATE)-round(cuts[n]*RATE))*2
        with av.open(str(work/filename)) as f:
            v=f.streams.video[0]
            assert (v.width,v.height,v.average_rate,v.frames)==(1080,1920,FPS,count)
        playlist.extend([f"file '{filename}'",f'duration {count/FPS:.9f}'])
        tags.extend(['[CHAPTER]','TIMEBASE=1/1000',f'START={round(cuts[n]*1000)}',
               f'END={round(cuts[n+1]*1000)}',f'title={title}'])
    (work/'list.txt').write_text('\n'.join(playlist)+'\n',encoding='utf8')
    (work/'chapters.txt').write_text('\n'.join(tags)+'\n',encoding='utf8')
    tmp=work/'master.mp4'
    sp.run(audio.BASE+['-y','-f','concat','-safe','1','-i',str(work/'list.txt'),
          '-i',str(work/'mixed.m4a'),'-i',str(src),'-f','ffmetadata','-i',str(work/'chapters.txt'),
          '-map','0:v:0','-map','1:a:0','-map','2:a:0','-map_metadata','3','-map_chapters','3',
          '-metadata:s:a:0','handler_name=Vinyl mix','-metadata:s:a:1','handler_name=Original',
          '-metadata:s:a:0','language=hin','-metadata:s:a:1','language=hin',
          '-disposition:a:0','default','-disposition:a:1','0','-c','copy',
          '-movie_timescale','48000','-movflags','+faststart',str(tmp)],check=True)
    with av.open(str(tmp)) as f:
        v=f.streams.video[0]
        assert v.frames==round(cuts[-1]*RATE)*2 and v.average_rate==FPS
        assert len(f.chapters())==len(titles) and len(f.streams.audio)==2
        for a in [v,*f.streams.audio]:
            print(a.type,a.frames,float(a.duration*a.time_base),a.start_time,flush=True)
            assert abs(float(a.duration*a.time_base)-cuts[-1])<.042 and a.start_time==0
    verify_alignment(tmp)
    sp.run(audio.BASE+['-i',str(tmp),'-map','0:v:0','-map','0:a','-f','null','-'],check=True)
    tmp.replace(dst)
    print(dst,dst.stat().st_size,flush=True)

if __name__=='__main__':
    if 'mix' in sys.argv:mix()
    if 'join' in sys.argv:join()
