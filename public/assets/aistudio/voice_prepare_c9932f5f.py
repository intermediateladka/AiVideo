"""Build the approved Hindi storyteller profile locally, without uploading audio."""
from pathlib import Path
import os,subprocess,json
import numpy as np
from scipy import signal
from scipy.io import wavfile
import onnxruntime as ort

base=Path(os.environ["LOCALAPPDATA"])/'ChintuHindi'
models=base/'models'
speaker=base/'voices'/'HindiStory'
src=Path(__file__).resolve().parents[1]/'Refrencevideo'/'Video_by_storyfable_.mp4'
def loadmodel(name):
    o=ort.SessionOptions()
    o.intra_op_num_threads=3
    o.inter_op_num_threads=1
    o.add_session_config_entry("session.intra_op.allow_spinning","0")
    o.enable_cpu_mem_arena=False
    o.enable_mem_pattern=False
    o.log_severity_level=3
    return ort.InferenceSession(str(models/name),sess_options=o,providers=['CPUExecutionProvider'])
def separatespeech(x):
    model=loadmodel('Kim_Vocal_2.onnx')
    ident=model.get_inputs()[0].name
    nfft,hop=7680,1024
    frames=255*hop
    window=signal.windows.hann(nfft,sym=False).astype(np.float32)
    step=frames-2*24576
    width=24576
    padded=np.pad(x,((0,0),(width,frames)),mode='reflect')
    out=[]
    for start in range(0,x.shape[1],step):
        block=padded[:,start:start+frames]
        _,_,y=signal.stft(block,44100,window=window,nperseg=nfft,noverlap=nfft-hop,axis=-1)
        y=y[:,:3072]*window.sum()
        data=np.stack((y.real,y.imag),axis=1).reshape(1,4,3072,256).astype(np.float32)
        vox=model.run(None,{ident:data})[0].reshape(2,2,3072,256)
        z=np.zeros((2,nfft//2+1,256),np.complex64)
        z[:,:3072]=(vox[:,0]+1j*vox[:,1])/window.sum()
        _,audio=signal.istft(z,44100,window=window,nperseg=nfft,noverlap=nfft-hop)
        out.append(audio[:,width:width+step].mean(axis=0))
        print('Cleaned reference block',len(out),flush=True)
    return np.concatenate(out)[:x.shape[1]]
def clean():
    speaker.mkdir(parents=True,exist_ok=True)
    b=subprocess.check_output(['ffmpeg','-v','error','-t','24','-i',str(src),'-vn','-ac','2','-ar','44100','-f','f32le','-'])
    x=np.frombuffer(b,'<f4').reshape(-1,2).T.copy()
    voice=separatespeech(x)
    voice=signal.sosfilt(signal.butter(2,70,'highpass',fs=44100,output='sos'),voice)
    voice=signal.resample_poly(voice,80,147)
    assert np.max(abs(voice))>.01
    voice=voice*(.91/np.max(abs(voice)))
    wavfile.write(speaker/'clean.wav',24000,(voice*32767).astype(np.int16))
def encode(start,end):
    rate,x=wavfile.read(speaker/'clean.wav')
    ref=x[round(start*rate):round(end*rate)].astype(np.float32)/32768
    assert rate==24000 and 4*rate<len(ref)<14*rate
    ref*=min(3.,.93/max(.01,np.max(abs(ref))))
    enc=loadmodel('speech_encoder.onnx')
    values=enc.run(None,{enc.get_inputs()[0].name:ref[None,:]})
    print([(item.name,data.shape) for item,data in zip(enc.get_outputs(),values)])
    assert len(values)==4 and all(np.isfinite(data).all() for data in values)
    np.savez(speaker/'profile.npz',cond=values[0],tokens=values[1],vector=values[2],features=values[3])
    wavfile.write(speaker/'reference.wav',24000,(ref*32767).astype(np.int16))
    (speaker/'profile.json').write_text(json.dumps(dict(name='HindiStory',source=src.name,start=start,end=end,language='hi',speaker_permission='Confirmed by user for future video voiceovers',engine='Chatterbox Multilingual ONNX Q4'),indent=2),encoding='utf8')
if __name__=='__main__':
    import sys
    if not (speaker/'clean.wav').exists():clean()
    if len(sys.argv)==3:encode(float(sys.argv[1]),float(sys.argv[2]))
