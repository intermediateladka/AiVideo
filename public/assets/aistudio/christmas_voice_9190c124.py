from pathlib import Path
import asyncio,json,time
import cricket_voice as engine
folder=Path(__file__).resolve().parent/'christmas'
folder.mkdir(exist_ok=True)
script=(folder.parents[1]/'output/Story/Chintu-Christmas-Hindi.txt').read_text(encoding='utf8').strip()
if __name__=='__main__':
    engine.folder=folder
    engine.pairs=[(' '.join(script.split()),'')]
    for attempt in range(4):
        try:
            asyncio.run(engine.speak())
            break
        except Exception as exc:
            print(str(exc)[:135],flush=True)
            if attempt==3:raise
            time.sleep(2)
