"""Assemble recorded HindiStory Plus dialogue, generated music and foley."""
import re,json,sys,subprocess
import numpy as np
from pathlib import Path
from scipy.io import wavfile
from scipy import signal
folder=Path(__file__).resolve().parent/'dhakkan'
out=folder.parents[1]/'output'/'Story'
base='Chintu-Dus-Dhakkan'
def file(ext):return out/(base+ext)
chunks="""गली की क्रिकेट नीलामी में|आखिरी खिलाड़ी की बोली लगी।
चिंटू ने अपने दसों ढक्कन|मीना पर लगा दिए।
गोलू बोला, “ये तो हर मैच|बीच में छोड़कर भाग जाती है!”
चिंटू ने कहा,|“इसीलिए तो ली है।”
हर शाम पाँच बजे|मीना की मम्मी बालकनी से|आवाज़ लगाती थीं।
“मीना, दूध वाला आ गया!”
मम्मी जब तक छुट्टे पैसे ढूँढतीं,|मीना तीन मंज़िल चढ़कर|दूध का पैकेट फ्रिज में|रख चुकी होती।
और आज तो मम्मी खुद|मैच देखने आई थीं।
आखिरी गेंद पर|दो रन चाहिए थे।
बल्ला चिंटू के हाथ में था।
दूसरे छोर पर मीना थी।
गोलू ने गेंद फेंकी।
चिंटू ने मारा ज़ोर से।
गेंद गई बस दो कदम दूर।
मीना चिल्लाई, “भाग!”
पहला रन पूरा हुआ।
चिंटू ने मुड़कर देखा।
मीना वापस आधी पिच तक|आ चुकी थी।
“अरे दूसरा भी?”
चिंटू ने पूरी ताकत लगा दी।
बल्ला लकीर के पार पहुँचा|और पीछे से गिल्लियाँ उड़ गईं।
अंपायर दीदी ने|दोनों हाथ फैला दिए।
गोलू चिल्लाया, “वाइड कैसे?
बैट से लगी थी!”
दीदी हँस पड़ीं।
“अरे, मैं तो मीना को|गले लगा रही हूँ।
दोनों रन पूरे हो गए!”
तभी दूध वाले की|साइकिल की घंटी बजी।
मीना उठी तो मम्मी ने|उसे वापस बिठा लिया।
“आज दूध चिंटू लाएगा।”
चिंटू ने तीन मंज़िल ऊपर देखा|और हाँफते हुए बोला,
“आंटी, दूध तो मैं ले जाऊँगा।
मुझे ऊपर कौन ले जाएगा?”""".splitlines()
assert ' '.join(' '.join(chunks).replace('|',' ').split())==' '.join(file('-Hindi.txt').read_text(encoding='utf-8-sig').split())
rate=24000
def read(p):
    sr,x=wavfile.read(p)
    x=x.astype(float)/32768
    if x.ndim>1:x=x.mean(axis=1)
    if sr!=rate:x=signal.resample_poly(x,rate,sr)
    return x
def stamp(t):
    m,ms=divmod(round(t*1000),60000);s,ms=divmod(ms,1000)
    return f'00:{m:02}:{s:02},{ms:03}'
def run(preview):
    src=read(file('-Preview-HindiStory-Plus.wav'))
    selected=folder/'selected.json'
    takes=json.loads(selected.read_text(encoding='utf8')) if selected.exists() else {}
    track=[];cues=[];t=0.;points=[];missing=[]
    for i,chunk in enumerate(chunks):
        f=folder/takes.get(str(i),f'{i:02}.wav')
        if i==0:x=src[:round(3.206*rate)]
        elif i==1:x=src[round(3.206*rate):]
        elif f.exists():x=read(f)
        elif preview:
            x=np.zeros(round(rate*max(1.35,len(chunk.split())*.31)))
            missing.append(i)
        else: raise RuntimeError('Missing line '+str(i))
        if len(x) and np.max(abs(x))>.01:
            x=x*np.clip(.15/np.sqrt(np.mean(x*x)),.65,1.22)
        if i>1:
            ramp=np.linspace(0,1,168);x[:168]*=ramp;x[-168:]*=ramp[::-1]
        points.append(t)
        audio_len=len(x)/rate
        gap={0:0,1:.12,3:.34,5:.22,7:.3,8:.36,10:.16,12:.35,13:.28,14:.27,17:.24,18:.28,20:.4,21:.24,23:.24,26:.42,27:.42,29:.36,30:.22,31:.32,32:1.08}.get(i,.15)
        phrases=chunk.split('|')
        weights=np.array([max(1,len(re.sub('[^ऀ-ॿ]','',label))*.42+len(label.split())*2) for label in phrases])
        times=np.r_[0,np.cumsum(weights)/sum(weights)]*audio_len
        if i==6:times=audio_len*np.array([0,.31,.55,.81,1])
        for j,label in enumerate(phrases):
            cues.append((t+times[j],t+times[j+1]+(min(.29,gap) if j+1==len(phrases) else 0),label))
        track.extend([x,np.zeros(round(gap*rate))])
        t+=audio_len+gap
    points.append(t)
    voice=np.concatenate(track)
    amp=[min(1,float(np.sqrt(np.mean(y*y))/.15)) for y in np.array_split(voice,round(t*30))]
    timeline=dict(cues=cues,points=points,amp=amp,missing=missing)
    print('Duration',t,'Missing',missing,flush=True)
    (folder/'timing.json').write_text(json.dumps(timeline,ensure_ascii=False),encoding='utf8')
    if preview:return
    file('.hi.srt').write_text('\n'.join(f'{j+1}\n{stamp(a)} --> {stamp(b)}\n{s}\n' for j,(a,b,s) in enumerate(cues)),encoding='utf-8-sig')
    wavfile.write(folder/'voice.wav',rate,(np.clip(voice,-.97,.97)*32767).astype(np.int16))
    def effect(pattern):
        y=read(next(folder.glob('music-'+pattern+'*.wav')))
        return y/np.max(abs(y))
    music=effect('78s')
    music*=.026/np.sqrt(np.mean(music**2))
    if len(voice)>len(music)+3*rate:
        # Repeat a middle phrase of the recorded score with a short overlap.
        overlap=rate//5
        extension=music[19*rate:45*rate].copy()
        fade=np.linspace(0,1,overlap)
        j=33*rate
        extension[:overlap]*=fade;extension[:overlap]+=music[j-overlap:j]*(1-fade)
        extension[-overlap:]*=(1-fade);extension[-overlap:]+=music[j:j+overlap]*fade
        music=np.r_[music[:j-overlap],extension,music[j+overlap:]]
    music[-round(rate*.55):]*=np.linspace(1,0,round(rate*.55))
    music=np.pad(music,(0,max(0,len(voice)-len(music))))[:len(voice)]
    music*=np.interp(np.arange(len(voice))/rate,[0,.22,points[20],points[21],points[22],points[24],points[26],points[31],t-1.1,t-.06],[0,1,1,.35,.35,1,1.1,.5,1.25,0])
    mix=voice+music
    def put(y,at,vol):
        a=round(at*rate);n=min(len(y),len(mix)-a)
        mix[a:a+n]+=vol*y[:n]
    def on(i,frac):return points[i]+(points[i+1]-points[i])*frac
    knock=effect('2.3s')
    knock=knock[np.argmax(abs(knock)>.16)-150:]
    put(knock[:int(rate*.3)],on(12,.5),.39)
    put(knock[:int(rate*.65)],on(20,.69),.21)
    put(effect('2.5s'),on(27,.55),.18)
    wavfile.write(folder/'sound.wav',rate,(mix*31200/np.max(abs(mix))).astype(np.int16))
    subprocess.run(['ffmpeg','-y','-v','error','-i',str(folder/'voice.wav'),'-c:a','libmp3lame','-b:a','160k',str(file('-HindiStory-Plus.mp3'))],check=True)
if __name__=='__main__':run('preview' in sys.argv)
