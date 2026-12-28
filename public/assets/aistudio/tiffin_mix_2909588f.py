"""Episode two. Same Madhur voice processing as Chintu's first story."""
from tiffin import beat,tempo,folder,duration,dst,BASE,sp,np
import chintu_mix as score
from audio import synth
rate=score.rate
size=round(duration*rate)
score.size=size
score.bed=np.zeros((size,2),np.float32)
note,put,cartoon=score.note,score.put,score.cartoon

def music():
    sequence=[[50,57,62,66,69],[47,54,62,66,71],[43,55,59,62,67],[45,52,57,61,64]]
    lead=[74,73,69,66,71,74,78,74,67,71,74,76,73,69,64,69]
    step=60/114
    for i in range(132):
        t=i*step
        if 38.35<t<43.8 or 68.3<t:continue
        d=sequence[(i//4)%4]
        if i%2==0:
            note(t,d[0]-12,.046,0,.74,'bass')
            put(t,synth('drum',19),.023)
        else:
            for j,n in enumerate(d[1:]):note(t+j*.009,n,.016,-.28,.7)
        if i%4!=1:note(t+.1,lead[i%16],.019,.22,.76,'marimba')
        if i%4==2:note(t+.26,d[2],.014,-.22,.4)
    for j,n in enumerate([62,66,69,74]):note(71.28+j*.13,n,.059,.1,1.04,'marimba')
def foley():
    for i,k in [(0,2),(1,1),(2,2),(3,2),(4,2),(5,1),(7,2),(8,1),(10,3),
                (13,0),(14,3),(16,2),(17,0),(18,1),(18,2),(18,3),(19,3),(20,2)]:
        cartoon(beat[i,k],340,470,.124,.045)
    for i in [1,3,5,6,9,10,12,15,17,19]:
        put(beat[i,0]-.37,synth('whoosh',i),.036,-.12)
    for i in [5,17]:put(beat[i,0]+.03,synth('shimmer',i),.046)
    for i,k in [(2,1),(6,2),(10,1),(12,1),(17,3)]:
        at=beat[i,k]
        for j in [0,1]:
            put(at+j*.105,synth('click',i*4+j),.082)
            cartoon(at+j*.105,365,235,.064,.038)
    for t in [29.84,35.02,42.13,42.26,42.52,42.65]:
        note(t,91,.052,.14,.88,'ring')
        note(t+.022,95,.033,-.14,.81,'ring')
    for t in [38.82,39.49,40.1,40.6,41.17,41.64,43.08,68.73,69.8]:
        put(t,synth('drum',21),.097)
    for t in [43.08,43.18,43.28]:note(t,54,.061,0,.7,'bass')
    for j in range(7):put(27.75+.44*j,synth('click',4),.028,-.36)
    for j in range(3):
        put(63.78+j*.15,score.noise(.14,1200,4500)*np.sin(np.linspace(0,np.pi,6720)),.028)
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
        'alimiter=limit=0.9:level=false:latency=true','-metadata','title=Chintu Aur Tiffin Chor',
        '-metadata:s:a:0','language=hin','-movflags','+faststart',str(tmp)],input=mix.astype('<f4').tobytes(),check=True)
    sp.run(BASE+['-i',str(tmp),'-f','null','-'],check=True)
    tmp.replace(dst)
    print(dst,dst.stat().st_size)
if __name__=='__main__':finish()
