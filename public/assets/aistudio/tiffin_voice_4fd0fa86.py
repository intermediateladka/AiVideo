"""Chintu and the missing paratha. Each bar is a caption boundary."""
from pathlib import Path
import asyncio, json, edge_tts
folder=Path(__file__).resolve().parent/'tiffin'
folder.mkdir(exist_ok=True)
script="""चिंटू के टिफिन से|रोज़ एक पराठा|गायब हो जाता था।
मम्मी पैक करती थीं|आलू के दो पराठे।
लेकिन स्कूल में|डब्बा खोलते ही|मिलता था सिर्फ़ एक।
चिंटू को शक हुआ|अपने बेस्ट फ्रेंड|गोलू पर।
गोलू बोला,|भाई, मैं तो|तेरा अचार चुराता हूँ।|पराठा नहीं!
अब चिंटू बना|जासूस।
अगले दिन|उसने स्कूल के गेट पर ही|टिफिन खोल लिया।
अरे!|एक पराठा|फिर से गायब!
मतलब चोर स्कूल में नहीं,|घर में था।
रात को चिंटू ने|अपनी साइकिल से|एक छोटी सी घंटी निकाली।
सुबह मम्मी ने|जैसे ही टिफिन रखा,|चिंटू ने उसके ढक्कन पर|घंटी बाँध दी।
और खुद|पर्दे के पीछे|छिप गया।
तभी एक हाथ आया।|ढक्कन उठा।|और फिर...
पापा?
पापा के एक हाथ में|ऑफिस का बैग था,|और दूसरे में|गरमागरम पराठा!
पापा बोले,|अरे बेटा,|हम दोनों तो|बेस्ट फ्रेंड हैं ना?
दोस्तों में तो|सब कुछ|आधा आधा होता है।
चिंटू मुस्कुराया।|अगली सुबह|पापा ने ऑफिस में|अपना टिफिन खोला।
अंदर था|एक पराठा,|एक पेंसिल,|और गणित की कॉपी।
ऊपर लिखा था,|प्यारे बेस्ट फ्रेंड,|बीस में से दस सवाल|मैंने कर दिए हैं।
बाकी दस|आप कर देना।|आधा आधा!"""
roman="""Chintu ke tiffin se|roz ek paratha|gayab ho jaata tha.
Mummy pack karti thi|aloo ke 2 parathe.
Lekin school mein|dabba kholte hi|milta tha sirf ek.
Chintu ko shaq hua|apne best friend|Golu par.
Golu bola,|Bhai, main toh|tera achaar churata hoon.|Paratha nahi!
Ab Chintu bana|jasoos.
Agle din|usne school ke gate par hi|tiffin khol liya.
Arre!|Ek paratha|phir se gayab!
Matlab chor school mein nahi,|ghar mein tha.
Raat ko Chintu ne|apni cycle se|ek chhoti si ghanti nikaali.
Subah Mummy ne|jaise hi tiffin rakha,|Chintu ne uske dhakkan par|ghanti baandh di.
Aur khud|parde ke peechhe|chhip gaya.
Tabhi ek haath aaya.|Dhakkan utha.|Aur phir…
Papa?
Papa ke ek haath mein|office ka bag tha,|aur doosre mein|garma garam paratha!
Papa bole,|Arre beta,|hum dono toh|best friends hain na?
Doston mein toh|sab kuch|aadha aadha hota hai.
Chintu muskuraya.|Agli subah|Papa ne office mein|apna tiffin khola.
Andar tha|ek paratha,|ek pencil,|aur Maths ki copy.
Upar likha tha,|Pyaare best friend,|20 mein se 10 sawaal|maine kar diye hain.
Baaki 10|aap kar dena.|Aadha aadha!"""
def groups(text):return [line.split('|') for line in text.splitlines()]
async def speak():
    text=' '.join(script.replace('|',' ').splitlines())
    talk=edge_tts.Communicate(text,'hi-IN-MadhurNeural',rate='+9%',boundary='WordBoundary')
    timed=[]
    with (folder/'voice.mp3').open('wb') as f:
        async for part in talk.stream():
            if part['type']=='audio':f.write(part['data'])
            if part['type']=='WordBoundary':timed.append((part['offset']/1e7,part['duration']/1e7,part['text']))
    (folder/'words.json').write_text(json.dumps(timed,ensure_ascii=False),encoding='utf8')
    print(len(timed),len(text.split()),timed[-1])
if __name__=='__main__':asyncio.run(speak())
