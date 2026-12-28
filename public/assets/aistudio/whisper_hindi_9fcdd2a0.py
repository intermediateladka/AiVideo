"""Transcribe a local Hindi narration using FFmpeg's whisper.cpp filter."""
import subprocess as sp,sys
from pathlib import Path
def transcribe(source,out,model):
    # Use a simple relative model name to avoid drive-letter escaping in a filter.
    source,out,model=map(lambda p:Path(p).resolve(),(source,out,model))
    result=model.parent/('transcript-'+out.stem+'.srt')
    args=['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-i',str(source),'-vn','-af',
          f'aresample=16000,whisper=model={model.name}:language=hi:queue=25:use_gpu=0:format=srt:destination={result.name}',
          '-f','null','-']
    sp.run(args,cwd=model.parent,check=True)
    assert result.is_file() and result.stat().st_size>0
    out.write_bytes(result.read_bytes())
    result.unlink()
if __name__=='__main__':
    home=Path(__file__).resolve().parent/'christmas'
    sp.run(['ffmpeg','-y','-loglevel','error','-i',str(home/'voice.mp3'),'-ac','1','-ar','16000',str(home/'spoken.wav')],check=True)
    model=Path.home()/'.cache'/'whisper'/('ggml-'+(sys.argv[1] if len(sys.argv)>1 else 'base')+'-q5_1.bin')
    transcribe(home/'spoken.wav',home/'whisper_raw.srt',model)
    print((home/'whisper_raw.srt').read_text(encoding='utf8')[:740])
