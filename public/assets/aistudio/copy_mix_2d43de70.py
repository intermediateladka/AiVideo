"""Episode three. Same Madhur voice processing as Chintu's first story."""
from tiffin import BASE,sp,np
from copy_case import beats as beat,tempo,folder,duration,dst
import chintu_mix as score
from audio import synth
rate=score.rate
size=round(duration*rate)
score.size=size
score.bed=np.zeros((size,2),np.float32)
note,put,cartoon=score.note,score.put,score.cartoon

def music():
    sequence=[[50,57,62,66,69],[47,54,62,66,71],[43,55,59,62,67],[45,52,57,61,64]]
    lead=[66,69,74,78,76,74,71,66,67,71,74,79,76,73,69,64]
    step=60/112
    for i in range(132):
        t=i*step
        if 34.8<t<39.5 or 65.5<t:continue
        d=sequence[(i//4)%4]
        if i%2==0:
            note(t,d[0]-12,.046,0,.74,'bass')
            put(t,synth('drum',19),.023)
        else:
            for j,n in enumerate(d[1:]):note(t+j*.009,n,.016,-.28,.7)
        if i%4!=1:note(t+.1,lead[i%16],.019,.22,.76,'marimba')
        if i%4==2:note(t+.26,d[2],.014,-.22,.4)
    for j,n in enumerate([62,66,69,74]):note(70.69+j*.13,n,.059,.1,1.04,'marimba')
def foley():
    for i,k in [(0,2),(1,2),(2,1),(3,1),(5,2),(6,2),(7,2),(8,2),(9,1),(10,2),(11,2),(13,2),(14,0),(17,2),(19,2),(21,2)]:
        cartoon(beat[i,k],335,500,.13,.052)
    for i in (2,4,6,9,12,14,16,20):
        put(beat[i,0]-.32,synth('whoosh',i),.035,-.12)
    for i in (5,14):put(beat[i,0]+.08,synth('shimmer',i),.043)
    for i in (4,9,10,11,16,19):
        at=beat[i,0]
        for j in range(3):
            put(at+j*.11,score.noise(.14,1200,4500)*np.sin(np.linspace(0,np.pi,6720)),.025)
        put(at+.24,synth('click',i),.069)
    for t in [18.54,18.74,18.95,43.8,64.85]:
        note(t,91,.052,.14,.88,'ring')
        note(t+.022,95,.033,-.14,.81,'ring')
    for t in [2.75,35.82,36.4,37.5,38.2,66.2,67.2,68.4,69.1,70.19]:
        put(t,synth('drum',21),.088)
    for t in [38.25,38.40,38.55]:note(t,54,.061,0,.7,'bass')
    cartoon(38.63,470,132,.44,.046)
    for j in range(6):put(51.68+.43*j,synth('click',4),.032,-.36)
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
        'alimiter=limit=0.9:level=false:latency=true','-metadata','title=Chintu Aur Papa Ki Cheating',
        '-metadata:s:a:0','language=hin','-movflags','+faststart',str(tmp)],input=mix.astype('<f4').tobytes(),check=True)
    sp.run(BASE+['-i',str(tmp),'-f','null','-'],check=True)
    tmp.replace(dst)
    print(dst,dst.stat().st_size)
if __name__=='__main__':finish()
