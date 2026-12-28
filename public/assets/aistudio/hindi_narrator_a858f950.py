"""Read a UTF-8 Hindi text file with the same narrator as the Christmas short.
Usage: py -X utf8 VideoStudio/hindi_narrator.py story.txt
The text is sent to the online Microsoft Edge TTS service.
"""
import argparse,asyncio,json,re
from pathlib import Path
import edge_tts
def ts(t):
    h,ms=divmod(round(t*1000),3600000)
    m,ms=divmod(ms,60000)
    s,ms=divmod(ms,1000)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'
def captions(text,marks):
    words=text.split()
    if len(words)!=len(marks):words=[w[2] for w in marks]
    start=0
    subs=[]
    for i,w in enumerate(words):
        if i+1<len(words) and i-start<5 and (i==start or not re.search('[।?!,;…]',w)) and marks[i][0]-marks[start][0]<2.45:
            continue
        a=marks[start][0];b=marks[i][0]+marks[i][1]+.21
        if i+1<len(words):b=min(b,marks[i+1][0])
        subs.append(f'{len(subs)+1}\n{ts(a)} --> {ts(b)}\n'+' '.join(words[start:i+1])+'\n')
        start=i+1
    return '\n'.join(subs)
async def generate(text):
    voice=edge_tts.Communicate(text,'hi-IN-MadhurNeural',rate='+9%',boundary='WordBoundary')
    data=bytearray();marks=[]
    async for event in voice.stream():
        if event['type']=='audio':data.extend(event['data'])
        if event['type']=='WordBoundary':marks.append([event['offset']/1e7,event['duration']/1e7,event['text']])
    if not data or not marks:raise RuntimeError('Incomplete narration. No output saved.')
    return data,marks
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    args=parser.parse_args()
    if args.source.suffix.lower()!='.txt':parser.error('Select a UTF-8 .txt file.')
    text=args.source.read_text(encoding='utf-8-sig').strip()
    if not text:parser.error('The file is empty.')
    out=Path(__file__).resolve().parents[1]/'output'/'Story'
    out.mkdir(parents=True,exist_ok=True)
    stem=args.source.stem+'-Hindi-Voice'
    suffixes=['.mp3','.hi.srt','.words.json']
    n=1
    while any((out/(stem+('' if n==1 else f'-{n}')+e)).exists() for e in suffixes):n+=1
    audio,sub,timing=[out/(stem+('' if n==1 else f'-{n}')+e) for e in suffixes]
    data,marks=asyncio.run(generate(text))
    audio.write_bytes(data)
    sub.write_text(captions(text,marks),encoding='utf-8-sig')
    timing.write_text(json.dumps(marks,ensure_ascii=False),encoding='utf8')
    print(audio,sub,sep='\n')
