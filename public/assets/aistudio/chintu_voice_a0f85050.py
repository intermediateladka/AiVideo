"""Original Hindi story. Bars separate on-screen phrases."""
from pathlib import Path
import asyncio, json, edge_tts
folder=Path(__file__).resolve().parent/'chintu'
folder.mkdir(exist_ok=True)
script="""चिंटू रोज़|स्कूल में|ठीक पाँच मिनट|लेट आता था।
सबको लगता था|कि ये लड़का|बहुत आलसी है।
लेकिन असल में|चिंटू अपनी क्लास के|उनतालीस बच्चों के लिए|एक बहुत बड़ी|कुर्बानी दे रहा था।
उसका हिसाब|बिल्कुल साफ़ था।
पहला पीरियड|मैथ्स का था।|पूरे चालीस मिनट।
चिंटू दरवाज़े पर|आकर बोलता,|मैम, अंदर आ जाऊँ?
मैम पूछतीं,|आज फिर लेट?|अब क्या हुआ?
चिंटू कहता,|मैम, रास्ते में|बोर्ड लगा था।|आगे स्कूल है,|धीरे चलें।
अब आप ही बताओ,|मैं कैसे दौड़ता?
पाँच मिनट|तो ऐसे ही गए।
फिर मैम|दस मिनट तक समझातीं,|बच्चों, वक़्त बर्बाद|नहीं करना चाहिए।
और जब तक|पूरी क्लास की|हँसी रुकती,|आधा पीरियड ख़त्म!
चिंटू को लगता था,|वो जीनियस है।
लेकिन शुक्रवार को|मैम ने मुस्कुराकर कहा,
चिंटू, सोमवार से|पहला पीरियड|मैथ्स का नहीं,|गेम्स का होगा।
सोमवार को|सुबह छह बजे|स्कूल के बाहर|कोई गेट पीट रहा था।
चौकीदार ने पूछा,|कौन है भाई?
अंदर से नहीं,|बाहर से आवाज़ आई।
अरे अंकल,|जल्दी खोलो!|पाँच मिनट से|मैं लेट नहीं हूँ,|आप लेट हो!"""
roman="""Chintu roz|school mein|theek 5 minute|late aata tha.
Sabko lagta tha|ki ye ladka|bahut aalsi hai.
Lekin asal mein|Chintu apni class ke|39 bachchon ke liye|ek bahut badi|kurbani de raha tha.
Uska hisaab|bilkul saaf tha.
Pehla period|Maths ka tha.|Poore 40 minute.
Chintu darwaaze par|aakar bolta,|Ma'am, andar aa jaaun?
Ma'am poochhtin,|Aaj phir late?|Ab kya hua?
Chintu kehta,|Ma'am, raaste mein|board laga tha.|Aage school hai,|dheere chalein.
Ab aap hi batao,|main kaise daudta?
5 minute|toh aise hi gaye.
Phir ma'am|10 minute tak samjhatin,|Bachcho, waqt barbaad|nahi karna chahiye.
Aur jab tak|poori class ki|hansi rukti,|aadha period khatam!
Chintu ko lagta tha,|woh genius hai.
Lekin Friday ko|ma'am ne muskuraakar kaha,
Chintu, Monday se|pehla period|Maths ka nahi,|Games ka hoga.
Monday ko|subah 6 baje|school ke bahar|koi gate peet raha tha.
Chowkidar ne poochha,|Kaun hai bhai?
Andar se nahi,|bahar se awaaz aayi.
Arre uncle,|jaldi kholo!|5 minute se|main late nahi hoon,|aap late ho!"""
def groups(txt):return [row.split('|') for row in txt.splitlines()]
async def speak():
    text=' '.join(script.replace('|',' ').splitlines())
    voice=edge_tts.Communicate(text,'hi-IN-MadhurNeural',rate='+9%',boundary='WordBoundary')
    words=[]
    with (folder/'voice.mp3').open('wb') as f:
        async for chunk in voice.stream():
            if chunk['type']=='audio':f.write(chunk['data'])
            elif chunk['type']=='WordBoundary':words.append([chunk['offset']/1e7,chunk['duration']/1e7,chunk['text']])
    (folder/'words.json').write_text(json.dumps(words,ensure_ascii=False),encoding='utf8')
    print('Words',len(words),'expected',len(text.split()),words[-1])
if __name__=='__main__':asyncio.run(speak())
