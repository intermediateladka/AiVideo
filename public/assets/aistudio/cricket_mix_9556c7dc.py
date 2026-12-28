"""Cricket. Same Madhur voice processing as Chintu's first story."""
from tiffin import BASE,sp,np
from cricket import beats as beat,tempo,folder,duration,dst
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
    step=60/124
    for i in range(177):
        t=i*step
        if 47.3<t<53 or 71.9<t<78.5 or 85.7<t:continue
        d=sequence[(i//4)%4]
        if i%2==0:
            note(t,d[0]-12,.046,0,.74,'bass')
            put(t,synth('drum',19),.023)
        else:
            for j,n in enumerate(d[1:]):note(t+j*.009,n,.016,-.28,.7)
        if i%4!=1:note(t+.1,lead[i%16],.019,.22,.76,'marimba')
        if i%4==2:note(t+.26,d[2],.014,-.22,.4)
    for j,n in enumerate([62,66,69,74]):note(85.97+j*.13,n,.059,.1,1.04,'marimba')
def foley():
    for i,k in [(0,1),(0,3),(2,1),(3,3),(4,1),(5,2),(7,3),(8,2),(10,1),(11,2),(13,1),(16,1),(17,2),(19,1),(19,3),(20,1)]:
        cartoon(beat[i,k],318,521,.143,.047)
    for i in (1,4,6,8,9,12,14,17,20):
        put(beat[i,0]-.32,synth('whoosh',i),.032,-.12)
    for t in [4.4,17.49,56.02,81.18]:put(t,synth('shimmer',3),.034)
    for t in [46.63,46.79,51.89,52.06]:
        note(t,86 if t in [46.63,51.89] else 91,.048,.14,.67,'ring')
    for t in [1.24,2.1,22.45,24.38,28.77,31.35,31.82,33.4,48.87,72.43,74.01,75.96,78.36,78.66,81.17]:
        put(t,synth('drum',21),.085)
    for j in range(5):put(73.32+j*.86,synth('click',4),.033,-.36)
    for t in [26.27,28.76]:
        put(t,synth('click',13),.136)
        cartoon(t,414,-244,.072,.112)
        put(t,score.noise(.11,560,7800)*np.exp(-np.arange(5280)/670),.125)
    for t in [29.1,56.21,84.83]:
        put(t,score.noise(1.55,590,2750)*np.sin(np.linspace(0,np.pi,74400))**2,.048)
        cartoon(t+.27,1244,371,.36,.011)
    for j in range(3):cartoon(61.19+j*.29,951,-790,.24,.031)
    cartoon(49.52,404,-269,.5,.041)
def finish():
    music();foley()
    score.bed[-24000:]*=np.linspace(1,0,24000)[:,None]
    voice=sp.check_output(BASE+['-i',str(folder/'voice.mp3'),'-af',f'atempo={tempo},highpass=f=79,acompressor=threshold=0.14:ratio=2.6:attack=8:release=120,aresample=48000','-ac','1','-f','f32le','-'])
    v=np.frombuffer(voice,'<f4')
    assert len(v)<=size
    v=v*(.79/np.max(abs(v)))
    mix=score.bed.copy()
    mix[:len(v)]+=v[:,None]
    print('Seconds',len(v)/rate,'Voice/music RMS',np.sqrt(np.mean(v*v)),np.sqrt(np.mean(score.bed**2)))
    tmp=folder/'master.mp4'
    sp.run(BASE+['-y','-i',str(folder/'picture.mp4'),'-f','f32le','-ac','2','-ar','48000','-i','pipe:0',
        '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','224k','-af',
        'alimiter=limit=0.9:level=false:latency=true','-metadata','title=Chintu - Ek Ball Pe Do Out?',
        '-metadata:s:a:0','language=hin','-movflags','+faststart',str(tmp)],input=mix.astype('<f4').tobytes(),check=True)
    sp.run(BASE+['-i',str(tmp),'-f','null','-'],check=True)
    tmp.replace(dst)
    print(dst,dst.stat().st_size)
if __name__=='__main__':finish()
