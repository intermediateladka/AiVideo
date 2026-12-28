"""Natural-speed Madhur dialogue. Existing series score and timed foley."""
from tiffin import BASE,sp,np
from christmas import T,tempo,folder,duration,dst
import chintu_mix as score
from audio import synth
rate=score.rate
size=round(duration*rate)
score.size=size
score.bed=np.zeros((size,2),np.float32)
note,put,cartoon=score.note,score.put,score.cartoon

def music():
    sequence=[[50,57,62,66,69],[47,54,62,66,71],[43,55,59,62,67],[45,52,57,61,64]]
    lead=[74,78,81,78,71,74,78,71,79,74,71,74,76,73,69,73]
    step=60/113
    for i in range(158):
        t=i*step
        if 32.5<t<40.5 or 69.2<t<72.7 or 82.0<t:continue
        d=sequence[(i//4)%4]
        if i%2==0:
            note(t,d[0]-12,.046,0,.74,'bass')
            put(t,synth('drum',19),.023)
        else:
            for j,n in enumerate(d[1:]):note(t+j*.009,n,.016,-.28,.7)
        if i%4!=1:note(t+.1,lead[i%16],.019,.22,.76,'marimba')
        if i%4==2:note(t+.26,d[2],.014,-.22,.4)
    for j,n in enumerate([62,66,69,74]):note(82.85+j*.13,n,.059,.1,1.04,'marimba')
def foley():
    for n in (8,20,30,40,51,78,111,121,125,129,137,149,161,170,174,189):
        cartoon(T[n],332,434,.12,.037)
    for n in (16,37,60,89,111,142,164,177):
        put(T[n]-.37,synth('whoosh',n),.026,-.14)
    for n in (0,11,65,118,142,193):
        put(T[n],synth('shimmer',n+12),.026)
    for n in (5,86,180):
        for i in range(2 if n!=180 else 4):
            when=T[n]+i*.172
            note(when,87 if not i%2 else 92,.037,.14,.56,'ring')
            note(when+.023,80,.021,.12,.38,'ring')
    for n in (9,30,51,95,111,129,149,161,171,174):
        put(T[n],synth('drum',21),.078)
    for t in (T[70]+2.52,T[118]+1.31,T[123]+1.12,T[126]+1.68):
        put(t,synth('click',13),.11)
        cartoon(t,414,-244,.072,.091)
        put(t,score.noise(.11,560,7800)*np.exp(-np.arange(5280)/670),.106)
    for n in (44,164):
        for j in range(3):put(T[n]+.14*j,synth('click',4),.035,-.3)
    for n in (129,193):
        put(T[n],score.noise(1.25,590,2750)*np.sin(np.linspace(0,np.pi,60000))**2,.032)
def finish():
    music();foley()
    score.bed[-24000:]*=np.linspace(1,0,24000)[:,None]
    voice=sp.check_output(BASE+['-i',str(folder/'voice.mp3'),'-af',f'highpass=f=79,acompressor=threshold=0.14:ratio=2.6:attack=8:release=120,aresample=48000','-ac','1','-f','f32le','-'])
    v=np.frombuffer(voice,'<f4')
    assert len(v)<=size
    v=v*(.79/np.max(abs(v)))
    mix=score.bed.copy()*.78
    mix[:len(v)]+=v[:,None]
    print('Seconds',len(v)/rate,'Voice/music RMS',np.sqrt(np.mean(v*v)),np.sqrt(np.mean(score.bed**2)))
    # The standalone voice track is kept free of foley and background music.
    sp.run(BASE+['-y','-f','f32le','-ac','1','-ar',str(rate),'-i','pipe:0','-c:a','libmp3lame','-b:a','160k','-metadata','title=Chintu - Hindi Narration',str(dst.with_suffix('.mp3'))],input=v.astype('<f4').tobytes(),check=True)
    tmp=folder/'master.mp4'
    sp.run(BASE+['-y','-i',str(folder/'picture.mp4'),'-f','f32le','-ac','2','-ar','48000','-i','pipe:0',
        '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','224k','-af',
        'alimiter=limit=0.9:level=false:latency=true','-metadata','title=Chintu - Santa Aur Adhura Over',
        '-metadata:s:a:0','language=hin','-movflags','+faststart',str(tmp)],input=mix.astype('<f4').tobytes(),check=True)
    sp.run(BASE+['-i',str(tmp),'-f','null','-'],check=True)
    tmp.replace(dst)
    print(dst,dst.stat().st_size)
if __name__=='__main__':finish()
