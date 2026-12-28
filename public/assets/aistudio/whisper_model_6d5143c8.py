"""Download a multilingual Whisper model with resumable HTTP ranges."""
import requests,time,hashlib
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
root=Path.home()/'.cache'/'whisper'
name='ggml-tiny-q5_1.bin'
url='https://huggingface.co/ggerganov/whisper.cpp/resolve/main/'+name+'?download=true'
size=32152673
chunk=524288
def get(i):
    start=i*chunk
    stop=min(size,start+chunk)-1
    part=root/(name+f'.part{i}')
    if part.is_file() and part.stat().st_size==stop-start+1:return part
    for attempt in range(5):
        try:
            with requests.get(url,headers={'Range':f'bytes={start}-{stop}'},timeout=(12,26),stream=True) as r:
                r.raise_for_status()
                if r.status_code!=206:raise RuntimeError('Range unsupported')
                assert r.headers.get('Content-Range','').startswith(f'bytes {start}-{stop}/')
                data=r.content
                assert len(data)==stop-start+1
                part.write_bytes(data)
                print(i,end=' ',flush=True);return part
        except Exception as e:
            if i==0:print(str(e)[:115],flush=True)
            time.sleep(attempt+1)
    raise RuntimeError(str(i))
with ThreadPoolExecutor(5) as pool:
    paths=list(pool.map(get,range((size+chunk-1)//chunk)))
data=b''.join(p.read_bytes() for p in paths)
assert len(data)==size and data[:4]==b'lmgg'
print('sha256',hashlib.sha256(data).hexdigest())
(root/name).write_bytes(data)
for p in paths:p.unlink()
