"""Get only model weights and JSON for the offline Hindi voice tool."""
import requests, time, hashlib, os, concurrent.futures as cf
import threading
from pathlib import Path
home=Path(os.environ.get("LOCALAPPDATA",Path.home()))/"ChintuHindi"/"models"
worker=threading.local()

def transfer(url, path, start, stop, length):
    if not hasattr(worker, 'http'):
        worker.http=requests.Session()
    for attempt in range(30):
        pos=start+(path.stat().st_size if path.exists() else 0)
        if pos==stop+1:return
        try:
            headers={'Range':f'bytes={pos}-{stop}','Accept-Encoding':'identity'}
            with worker.http.get(url,headers=headers,stream=True,timeout=(24,100)) as response:
                response.raise_for_status()
                if response.status_code!=206 or response.headers.get('Content-Range')!=f'bytes {pos}-{stop}/{length}':
                    raise IOError('Unexpected file range')
                with path.open('ab') as out:
                    for block in response.iter_content(32768):
                        out.write(block)
            if path.stat().st_size==stop-start+1:return
        except (requests.RequestException, IOError) as exc:
            if attempt%4==0:print('Resuming',path.name,type(exc).__name__,flush=True)
            time.sleep(min(30,2+attempt))
    raise RuntimeError('Could not fetch '+path.name)
def request(url,headers=None):
    for i in range(6):
        try:
            resp=requests.get(url,headers=headers,timeout=(14,42))
            resp.raise_for_status()
            return resp
        except requests.RequestException as e:
            print('retry',url.split('/')[-1][:34],type(e).__name__,flush=True)
            if i==5: raise RuntimeError('Cannot fetch '+url.split('/')[-1]) from None
            time.sleep(i+1)
def fetch(repo,names):
    info=request('https://huggingface.co/api/models/'+repo+'?blobs=true').json()
    for name in names:
        item=next(s for s in info['siblings'] if s['rfilename']==name)
        length=item['size'];checksum=item.get('lfs',{}).get('sha256')
        dest=home/name.split('/')[-1]
        if dest.is_file() and dest.stat().st_size==length and (not checksum or hashlib.sha256(dest.read_bytes()).hexdigest()==checksum):continue
        dest.parent.mkdir(parents=True,exist_ok=True)
        url='https://huggingface.co/'+repo+'/resolve/'+info['sha']+'/'+name+'?download=true'
        chunk=2*1024*1024
        def part(i):
            start=i*chunk;stop=min(length,start+chunk)-1
            out=dest.with_name(dest.name+f'.{i:04}.part')
            if out.is_file() and out.stat().st_size==stop-start+1:return out
            if length>chunk:
                transfer(url,out,start,stop,length)
            else:
                r=request(url)
                assert len(r.content)==length
                out.write_bytes(r.content)
            if i%10==0:print(name,i*2,'MB /',length//1048576,flush=True)
            return out
        with cf.ThreadPoolExecutor(5) as pool:parts=list(pool.map(part,range((length+chunk-1)//chunk)))
        tmp=dest.with_suffix(dest.suffix+'.new')
        h=hashlib.sha256()
        with tmp.open('wb') as f:
            for partfile in parts:
                d=partfile.read_bytes()
                f.write(d);h.update(d)
        if checksum and h.hexdigest()!=checksum:raise RuntimeError('Model integrity check failed')
        tmp.replace(dest)
        for partfile in parts:partfile.unlink()
        print('Ready',name,flush=True)
if __name__=='__main__':
    with cf.ThreadPoolExecutor(2) as p:
        one=p.submit(fetch,'aaatmy/uvr-mdx-net-onnx',['manifest.json','Kim_Vocal_2.onnx'])
        two=p.submit(fetch,'BricksDisplay/chatterbox-multilingual-ONNX-q4',['tokenizer.json','config.json','onnx/speech_encoder.onnx','onnx/embed_tokens.onnx','onnx/language_model.onnx','onnx/conditional_decoder.onnx'])
        one.result();two.result()
