"""Cricket. Hindi and Hinglish phrases, in matching pairs."""
from pathlib import Path
import asyncio,json,edge_tts
folder=Path(__file__).resolve().parent/'cricket'
folder.mkdir(exist_ok=True)
lines="""चिंटू की एक गेंद पर|दो लोग आउट हुए।|और बैटिंग करने वाली दीदी,|वो तो नॉट आउट थीं!/Chintu ki ek ball par|2 log out hue!|Aur batting karne wali Didi?|Woh toh NOT OUT thi!
रविवार को मम्मी ने|पापा से कहा,|मैं बाज़ार जा रही हूँ।/Ravivaar ko Mummy ne|Papa se kaha,|main bazaar ja rahi hoon.
मेरे आने तक|चिंटू को पहाड़े|याद करवा देना।/Mere aane tak|Chintu ko pahaade|yaad karwa dena.
पापा बोले,|बिल्कुल!|फिर धीरे से पूछा,|बैट कहाँ है?/Papa bole,|bilkul!|Phir dheere se poochha,|bat kahaan hai?
पाँच मिनट बाद,|गली में फाइनल चल रहा था।/5 minute baad...|Gali mein final chal raha tha!
दीदी को जीतने के लिए|एक गेंद पर|छह रन चाहिए थे।/Didi ko jeetne ke liye|ek ball par|6 run chahiye the.
चिंटू ने गेंद फेंकी।|दीदी ने बल्ला घुमाया।|और पापा ने,|कैच पकड़ लिया!/Chintu ne ball phenki.|Didi ne bat ghumaya.|Aur Papa ne...|catch pakad liya!
पापा और चिंटू|नाचने लगे।|तभी दीदी चिल्लाईं,|रुको!/Papa aur Chintu|naachne lage.|Tabhi Didi chillayi,|Ruko!
पापा का पैर|बाउंड्री के बाहर था।|मुझे रिव्यू चाहिए!/Papa ka pair|boundary ke baahar tha.|Mujhe review chahiye!
गोलू ने पूरा मैच|फ़ोन पर रिकॉर्ड किया था।/Golu ne poora match|phone par record kiya tha.
चिंटू बोला,|वीडियो किसी बड़े को भेज।|वही फ़ैसला करेगा।/Chintu bola,|video kisi bade ko bhej.|Wahi faisla karega.
गोलू बोला,|भेज दिया।|किसको?|तेरी मम्मी को।/Golu bola,|bhej diya.|Kisko?|Teri Mummy ko!
एकदम सन्नाटा।|फिर मम्मी का|वॉइस मैसेज आया।/Ekdam sannaata.|Phir Mummy ka|voice message aaya.
पैर बाहर है।|छक्का!|दीदी जीत गई।/Pair baahar hai.|Chhakka!|Didi jeet gayi!
और हाँ,|वीडियो थोड़ा पीछे करना।/Aur haan,|video thoda peechhe karna.
चिंटू ने पीछे किया।|पापा की आवाज़ आई।/Chintu ne peechhe kiya.|Papa ki awaaz aayi.
बेटा, मम्मी पूछें तो|बोलना, सत्रह का पहाड़ा|हो गया है।/Beta, Mummy poochhein toh|bolna, 17 ka pahaada|ho gaya hai.
दरवाज़े पर मम्मी खड़ी थीं।|बोलीं, शाबाश!|सत्रह गुना नौ?/Darwaaze par Mummy khadi thi.|Bolin, shabaash!|17 guna 9?
चिंटू ने पापा को देखा।|पापा ने चिंटू को।/Chintu ne Papa ko dekha.|Papa ne Chintu ko.
मम्मी बोलीं,|दोनों आउट!|तभी पीछे से आवाज़ आई,|एक सौ तिरपन!/Mummy bolin,|dono OUT!|Tabhi peechhe se awaaz aayi,|153!
दीदी बोलीं,|अब बैट दो।|अगली पारी भी मेरी है!/Didi boli,|ab bat do.|Agli paari bhi meri hai!"""
pairs=[line.split('/') for line in lines.splitlines()]
async def speak():
    text=' '.join(h.replace('|',' ') for h,r in pairs)
    voice=edge_tts.Communicate(text,'hi-IN-MadhurNeural',rate='+9%',boundary='WordBoundary')
    words=[]
    data=bytearray()
    async for part in voice.stream():
        if part['type']=='audio':data.extend(part['data'])
        if part['type']=='WordBoundary':words.append([part['offset']/1e7,part['duration']/1e7,part['text']])
    print(len(words),len(text.split()),words[-1])
    (folder/'voice.mp3').write_bytes(data)
    (folder/'words.json').write_text(json.dumps(words,ensure_ascii=False),encoding='utf8')
if __name__=='__main__':asyncio.run(speak())
